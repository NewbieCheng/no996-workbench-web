/** P4-20 插件准入核验与成片文件回读（只接受合成描述与注入的探针）。 */
import { digest } from './video-storyboard-model.ts'
/* ---------- 3. 插件准入核验（只接受合成描述） ---------- */
export const VIDEO_PLUGIN_CAPABILITIES = ['project.read', 'draft.readback', 'export.request', 'export.status', 'file.read'] as const
export type VideoPluginCapability = (typeof VIDEO_PLUGIN_CAPABILITIES)[number]
export type VideoPluginState = 'not-installed' | 'disabled' | 'native-only' | 'linkable' | 'needs-review'
export interface VideoAdapterContract {
  readonly pluginId: string; readonly adapterVersion: string
  readonly minPluginVersion: string; readonly maxPluginVersion?: string
  readonly requiredTools: readonly string[]; readonly requiredPermissions: readonly string[]
  readonly requiredCapabilities: readonly VideoPluginCapability[]; readonly configScope: 'space'
}
export interface VideoPluginInstallation {
  readonly pluginId: string; readonly version: string
  readonly installed: boolean; readonly enabled: boolean
  readonly spaceId: string; readonly configScope: 'space' | 'user' | 'global' | 'none'
  readonly adapterVersion: string; readonly tools: readonly string[]; readonly permissions: readonly string[]
  readonly capabilities: readonly VideoPluginCapability[]
}
export interface PluginVerification {
  readonly state: VideoPluginState; readonly pluginId: string; readonly spaceId: string
  readonly version: string | null; readonly fingerprint: string; readonly checkedAt: string
  readonly reasons: readonly string[]; readonly autoCallAllowed: boolean
}
type Semver = readonly [number, number, number]
function parseSemver(version: string): Semver | null {
  const match = /^(\d+)\.(\d+)\.(\d+)(?:[-+][0-9A-Za-z.-]+)?$/.exec(version.trim())
  return match ? [Number(match[1]), Number(match[2]), Number(match[3])] : null
}
function compareSemver(a: Semver, b: Semver): number {
  for (let index = 0; index < 3; index += 1) if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1
  return 0
}
function versionInRange(version: string, min: string, max?: string): boolean {
  const current = parseSemver(version); const lower = parseSemver(min); const upper = max === undefined ? null : parseSemver(max)
  if (!current || !lower || (max !== undefined && !upper)) return false
  return compareSemver(current, lower) >= 0 && (!upper || compareSemver(current, upper) <= 0)
}
/** 安装配置指纹：升级、切换空间或作用域变化即变化；仅停用/恢复不改变指纹。 */
export function videoPluginFingerprint(installation: VideoPluginInstallation): string {
  return digest('plugin', {
    pluginId: installation.pluginId, version: installation.version, adapterVersion: installation.adapterVersion,
    spaceId: installation.spaceId, configScope: installation.configScope,
    tools: [...installation.tools].sort(), permissions: [...installation.permissions].sort(), capabilities: [...installation.capabilities].sort(),
  })
}
export function verifyVideoPlugin(installation: VideoPluginInstallation | null | undefined, contract: VideoAdapterContract, expectedSpaceId: string, checkedAt: string): PluginVerification {
  if (!installation || !installation.installed) {
    return { state: 'not-installed', pluginId: contract.pluginId, spaceId: expectedSpaceId, version: installation?.version ?? null, fingerprint: 'plugin-none', checkedAt, reasons: ['插件未安装。'], autoCallAllowed: false }
  }
  const fingerprint = videoPluginFingerprint(installation)
  const base = { pluginId: contract.pluginId, spaceId: expectedSpaceId, version: installation.version, fingerprint, checkedAt }
  if (installation.pluginId !== contract.pluginId) {
    return { ...base, state: 'not-installed', reasons: [`插件身份不符：需要 ${contract.pluginId}，实际 ${installation.pluginId}。`], autoCallAllowed: false }
  }
  if (!installation.enabled) {
    return { ...base, state: 'disabled', reasons: ['插件已停用：只禁止新调用，保留原工程与交付引用。'], autoCallAllowed: false }
  }
  const reviewReasons: string[] = []
  if (installation.spaceId !== expectedSpaceId) reviewReasons.push('空间不一致，需在当前空间重新核验。')
  if (installation.configScope !== contract.configScope) reviewReasons.push('配置作用域不是当前空间。')
  if (installation.adapterVersion !== contract.adapterVersion) reviewReasons.push('适配版本与契约不一致。')
  if (!versionInRange(installation.version, contract.minPluginVersion, contract.maxPluginVersion)) reviewReasons.push('插件版本不在已验证范围内。')
  if (reviewReasons.length > 0) return { ...base, state: 'needs-review', reasons: reviewReasons, autoCallAllowed: false }
  const missingTools = contract.requiredTools.filter((tool) => !installation.tools.includes(tool))
  const missingCapabilities = contract.requiredCapabilities.filter((capability) => !installation.capabilities.includes(capability))
  if (missingTools.length > 0 || missingCapabilities.length > 0) {
    const reasons = [
      ...(missingTools.length ? [`缺少工具：${missingTools.join('、')}`] : []),
      ...(missingCapabilities.length ? [`缺少公开能力：${missingCapabilities.join('、')}`] : []),
      '仅原生可用；找不到公开能力时停止自动核验，不猜接口。',
    ]
    return { ...base, state: 'native-only', reasons, autoCallAllowed: false }
  }
  const missingPermissions = contract.requiredPermissions.filter((permission) => !installation.permissions.includes(permission))
  if (missingPermissions.length > 0) return { ...base, state: 'needs-review', reasons: [`缺少权限：${missingPermissions.join('、')}`], autoCallAllowed: false }
  return { ...base, state: 'linkable', reasons: [], autoCallAllowed: true }
}

/* ---------- 4. 文件回读：存在、可读、非空、目标格式 ---------- */
export type VideoTargetFormat = 'mp4' | 'webm'
export interface VideoFileProbe {
  readonly realpath: (path: string) => Promise<string>
  readonly stat: (path: string) => Promise<{ readonly isFile: boolean; readonly size: number }>
  readonly readFile: (path: string) => Promise<Uint8Array>
}
export interface VideoFileCheckRequest { readonly filePath: string; readonly targetFormat: VideoTargetFormat; readonly authorizedRoots: readonly string[] }
export type VideoFileFailureCode = 'invalid-path' | 'not-found' | 'not-readable' | 'outside-authorized-root' | 'not-a-file' | 'empty' | 'format-mismatch'
export type VideoFileCheck =
  | { readonly ok: true; readonly resolvedPath: string; readonly format: VideoTargetFormat; readonly byteSize: number }
  | { readonly ok: false; readonly code: VideoFileFailureCode; readonly message: string }
function errorCodeOf(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = (error as { readonly code?: unknown }).code
    return typeof code === 'string' ? code : undefined
  }
  return undefined
}
function normalizePath(path: string): string {
  let normalized = path.trim().replace(/\\/g, '/').replace(/\/+/g, '/')
  if (/^[A-Za-z]:\//.test(normalized)) normalized = normalized[0].toLowerCase() + normalized.slice(1)
  if (normalized.length > 1 && normalized.endsWith('/') && !/^[A-Za-z]:\/$/.test(normalized)) normalized = normalized.slice(0, -1)
  return normalized
}
function isInsideRoot(root: string, target: string): boolean {
  const windows = /^[A-Za-z]:\//.test(root) || /^[A-Za-z]:\//.test(target)
  const left = windows ? root.toLowerCase() : root
  const right = windows ? target.toLowerCase() : target
  if (right === left) return true
  return right.startsWith(left.endsWith('/') ? left : `${left}/`)
}
/** 按文件头魔数识别容器格式；仅用于登记前核验，不解析视频内容。 */
export function sniffVideoFormat(bytes: Uint8Array): VideoTargetFormat | null {
  if (bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) return 'mp4'
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'webm'
  return null
}
/**
 * 真实文件回读（探针由调用方注入 fs）：解析真实路径 → 必须位于获准目录内 →
 * 必须是普通文件、非空、可完整读取，且文件头符合目标格式。
 */
export async function inspectVideoFile(probe: VideoFileProbe, request: VideoFileCheckRequest): Promise<VideoFileCheck> {
  const rawPath = request.filePath.trim()
  if (!rawPath || !(/^[A-Za-z]:[\\/]/.test(rawPath) || rawPath.startsWith('/'))) return { ok: false, code: 'invalid-path', message: '成片路径必须为绝对路径。' }
  if (!Array.isArray(request.authorizedRoots) || request.authorizedRoots.length === 0) return { ok: false, code: 'outside-authorized-root', message: '未获准任何可读目录，拒绝读取成片。' }
  const roots: string[] = []
  for (const root of request.authorizedRoots) {
    try { roots.push(normalizePath(await probe.realpath(root))) } catch { /* 不可解析的目录不能作为授权依据。 */ }
  }
  if (roots.length === 0) return { ok: false, code: 'outside-authorized-root', message: '获准目录均不可解析，拒绝读取成片。' }
  let resolvedPath: string
  try { resolvedPath = normalizePath(await probe.realpath(rawPath)) } catch (error) {
    const code = errorCodeOf(error)
    return code === 'ENOENT' || code === 'ENOTDIR'
      ? { ok: false, code: 'not-found', message: '成片文件不存在。' }
      : { ok: false, code: 'not-readable', message: '成片路径不可解析或无权访问。' }
  }
  if (!roots.some((root) => isInsideRoot(root, resolvedPath))) return { ok: false, code: 'outside-authorized-root', message: '成片真实路径不在获准读取目录内，拒绝越权读取。' }
  let stat: { readonly isFile: boolean; readonly size: number }
  try { stat = await probe.stat(resolvedPath) } catch (error) {
    const code = errorCodeOf(error)
    return code === 'ENOENT' || code === 'ENOTDIR'
      ? { ok: false, code: 'not-found', message: '成片文件不存在。' }
      : { ok: false, code: 'not-readable', message: '无法读取成片文件属性。' }
  }
  if (!stat.isFile) return { ok: false, code: 'not-a-file', message: '成片路径不是普通文件。' }
  if (!(stat.size > 0)) return { ok: false, code: 'empty', message: '成片文件为空。' }
  let bytes: Uint8Array
  try { bytes = await probe.readFile(resolvedPath) } catch { return { ok: false, code: 'not-readable', message: '成片文件不可读。' } }
  if (!bytes || bytes.byteLength === 0) return { ok: false, code: 'empty', message: '成片文件为空。' }
  const format = sniffVideoFormat(bytes)
  if (format !== request.targetFormat) return { ok: false, code: 'format-mismatch', message: `成片文件头为 ${format ?? '未知格式'}，与目标格式 ${request.targetFormat} 不一致。` }
  return { ok: true, resolvedPath, format, byteSize: bytes.byteLength }
}
