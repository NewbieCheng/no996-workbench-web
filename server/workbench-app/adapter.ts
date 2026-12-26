/**
 * 官方 DSH Web 运行时适配器（P1.1 / P3）。
 *
 * 把 SpaceManager 注入的 SpaceRuntimeFactory 接到 server/native 的官方 Host 启动器：
 * - 每个空间独占 DSH_HOME、workspace、官方进程、回环 IP 与认证；
 * - 官方 Host 只加载项目既有的 L0 配置覆盖层与自有插件，不修改 node_modules；
 * - 含凭据的 loginUrl 只保留在内存，经 SpaceInstance.issueEntry 交给控制面激活响应。
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { createSpaceStartFailure, normalizeDisabledPlugins } from '../../shared/space-contract.ts'
import type { ControlEntryGrant, SpaceInstance, SpaceRuntimeFactory, SpaceStartRequest } from '../../shared/space-contract.ts'
import { startOfficialHost } from '../native/index.ts'
import { seedLocalDevModels } from './dev-models-seed.ts'
import {
  ensureManagedBundles,
  WORKBENCH_BUNDLE_PLUGIN_IDS,
} from './bundle-registration.ts'
import type {
  BundleRegistrationOutcome,
  ManagedBundleEntry,
  OfficialPluginAddRunner,
} from './bundle-registration.ts'

export interface WorkbenchPluginSpec {
  readonly id: string
  readonly dir?: string
  /** Optional npm package name resolved from root node_modules (e.g. pre-installed third-party DSH bundles). */
  readonly packageName?: string
}

/**
 * 正式版默认装载的插件；自有目录必须存在并已构建（Host 入口 main，Client 入口 lib/client.js），
 * 预装外部 npm DSH 插件从根 node_modules 解析。
 * 记忆 / 知识库 / 团队预设 / Codex / 视频创作台只以官方 profile bundle 登记到每个空间；
 * 品牌 / 侧栏 / 业务仍由 runtime overlay 注入。
 *
 * 开发预览包 @no996/workbench-views（27 个离线预览资产）不在生产默认列表中：
 * 仅当调用方显式传入 pluginSpecs 进行开发验收时才装载，默认菜单不暴露预览入口。
 */
export const DEFAULT_WORKBENCH_PLUGINS: readonly WorkbenchPluginSpec[] = [
  { id: 'no996-workbench-sidebar', dir: 'plugins/workbench-sidebar' },
  { id: 'no996-workbench-brand', dir: 'plugins/workbench-brand' },
  { id: 'no996-workbench-memory', dir: 'plugins/workbench-memory' },
  { id: 'no996-workbench-knowledge', dir: 'plugins/workbench-knowledge' },
  { id: 'no996-workbench-business', dir: 'plugins/workbench-business' },
  { id: 'no996-workbench-team-presets', dir: 'plugins/workbench-team-presets' },
  { id: 'no996-codex-subscription', packageName: 'dsh-codex-subscription' },
  { id: 'no996-video-editor', packageName: '@newbiecheng/dsh-no996-editor' },
]

export interface OfficialRuntimeFactoryOptions {
  readonly repoRoot: string
  readonly basePatches?: readonly string[]
  readonly pluginSpecs?: readonly WorkbenchPluginSpec[]
  /** 停用的插件 id，用于升级复演、故障定位和回退。 */
  readonly disabledPlugins?: readonly string[]
  /** 完全关闭自有插件覆盖层（只跑官方原版，用于 P1.5 基线对照）。 */
  readonly disableAllPlugins?: boolean
  /** 额外以官方 profile bundle 登记的插件 id；自带的三包不能切回 overlay。 */
  readonly bundlePluginIds?: readonly string[]
  /** 官方 `dsh plugin --profile web add` 超时预算（毫秒）。 */
  readonly bundleRegistrationTimeoutMs?: number
  /** 可注入的官方 CLI 执行器（隔离测试用）；默认启动项目内官方 DSH CLI。 */
  readonly runPluginAdd?: OfficialPluginAddRunner
  /** 可注入的官方 Host 启动器（隔离单测用）；默认 server/native 的 startOfficialHost。 */
  readonly startHost?: typeof startOfficialHost
  readonly extraPatches?: readonly string[]
  /** 每个空间额外注入的环境变量；只允许普通配置值，不能含密钥（由启动器保证）。 */
  readonly envForSpace?: (request: SpaceStartRequest) => Readonly<Record<string, string | undefined>>
  readonly onEvent?: (event: RuntimeAdapterEvent) => void
}

export interface RuntimeAdapterEvent {
  readonly type:
    | 'plugin-overlay'
    | 'plugin-skipped'
    | 'bundle-registered'
    | 'bundle-enabled'
    | 'bundle-disabled'
    | 'bundle-failed'
    | 'host-started'
    | 'host-stopping'
    | 'host-error'
  readonly spaceId: string
  readonly detail?: string
}

function yamlSingle(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

const REQUIRED_BUNDLE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  'no996-workbench-memory': '记忆',
  'no996-workbench-knowledge': '知识库',
  'no996-workbench-team-presets': '团队预设',
  'no996-codex-subscription': 'Codex 订阅',
  'no996-video-editor': '视频创作台',
})

const BUNDLE_FAILURE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  'registration-cli-failed': '插件登记命令失败',
  'registration-timeout': '插件登记超时',
  'registration-cli-not-found': '插件登记工具不可用',
  'registration-exception': '插件登记异常',
  'bundle-not-registered': '登记后仍未生效',
  'dependency-missing': '插件依赖未登记',
  'not-installed': '插件资源缺失',
  'not-built-or-missing-entry': '插件入口未构建',
  'invalid-package-json': '插件清单无效',
})

interface RequiredBundleFailure {
  readonly id: string
  readonly code: string
}

/** 生成可读且脱敏的核心插件不可用原因：只含固定 id/短码/中文说明，不含路径或命令输出。 */
function describeRequiredBundleFailures(failures: readonly RequiredBundleFailure[]): string {
  const parts = failures.map(({ id, code }) => {
    const label = REQUIRED_BUNDLE_LABELS[id] ?? id
    return `${label}（${id}，${code}：${BUNDLE_FAILURE_LABELS[code] ?? '插件暂不可用'}）`
  })
  return `工作台核心插件暂不可用：${parts.join('、')}。已停止进入该空间，请稍后重试；若持续失败，请查看工作台日志，或在官方插件页停用不需要的插件后重试。`
}

export interface ResolvedPluginRow {
  readonly id: string
  readonly dir: string
  readonly hostEntry: string
  /** 插件自己的官方 bundle 覆盖层（用于校验/说明）；运行时另有绝对入口 overlay。 */
  readonly patchPaths: readonly string[]
  readonly packageName: string | null
}

function resolveSpecDir(repoRoot: string, spec: WorkbenchPluginSpec): string | null {
  if (typeof spec.dir === 'string' && spec.dir.trim() !== '') {
    return resolve(repoRoot, spec.dir)
  }
  if (typeof spec.packageName === 'string' && spec.packageName.trim() !== '') {
    const pkgName = spec.packageName.trim()
    try {
      const req = createRequire(join(repoRoot, 'package.json'))
      return dirname(req.resolve(`${pkgName}/package.json`))
    } catch {
      const fallback = join(repoRoot, 'node_modules', ...pkgName.split('/'))
      return existsSync(join(fallback, 'package.json')) ? fallback : null
    }
  }
  return null
}

function resolveManifestMainEntry(manifest: { main?: unknown; exports?: unknown }): string | null {
  if (typeof manifest.main === 'string' && manifest.main.trim() !== '') return manifest.main
  const exp = manifest.exports
  if (typeof exp === 'string' && exp.trim() !== '') return exp
  if (exp !== null && typeof exp === 'object' && !Array.isArray(exp)) {
    const root = (exp as Record<string, unknown>)['.']
    if (typeof root === 'string' && root.trim() !== '') return root
    if (root !== null && typeof root === 'object' && !Array.isArray(root)) {
      const obj = root as Record<string, unknown>
      if (typeof obj.import === 'string' && obj.import.trim() !== '') return obj.import
      if (typeof obj.default === 'string' && obj.default.trim() !== '') return obj.default
    }
  }
  return null
}

/** 查找可加载的自有及预装插件；不猜测、不扫描无关目录。缺少目录视为未安装并明确跳过。 */
export function discoverPluginRows(repoRoot: string, specs: readonly WorkbenchPluginSpec[], disabled: readonly string[]): {
  rows: ResolvedPluginRow[]
  skipped: { id: string; reason: string }[]
} {
  const disabledSet = new Set(disabled)
  const rows: ResolvedPluginRow[] = []
  const skipped: { id: string; reason: string }[] = []
  for (const spec of specs) {
    if (disabledSet.has(spec.id)) {
      skipped.push({ id: spec.id, reason: 'disabled' })
      continue
    }
    const dir = resolveSpecDir(repoRoot, spec)
    if (dir === null) {
      skipped.push({ id: spec.id, reason: 'not-installed' })
      continue
    }
    const manifestPath = join(dir, 'package.json')
    if (!existsSync(manifestPath)) {
      skipped.push({ id: spec.id, reason: 'not-installed' })
      continue
    }
    let packageName: string | null = null
    let mainRelative: string | null = null
    let patchRelative: string[] = []
    try {
      const parsed: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'))
      if (parsed !== null && typeof parsed === 'object') {
        const manifest = parsed as { name?: unknown; main?: unknown; exports?: unknown; dsh?: { bundle?: { patch?: unknown } } }
        if (typeof manifest.name === 'string') packageName = manifest.name
        mainRelative = resolveManifestMainEntry(manifest)
        const declared = manifest.dsh?.bundle?.patch
        if (typeof declared === 'string') patchRelative = [declared]
        else if (Array.isArray(declared) && declared.every((item) => typeof item === 'string')) patchRelative = declared
      }
    } catch {
      skipped.push({ id: spec.id, reason: 'invalid-package-json' })
      continue
    }
    const hostEntry = mainRelative ? resolve(dir, mainRelative) : resolve(dir, 'src', 'index.js')
    const patchPaths = (patchRelative.length > 0 ? patchRelative : ['cordis.patch.yml']).map((item) => resolve(dir, item))
    if (!existsSync(hostEntry) || patchPaths.some((patch) => !existsSync(patch))) {
      skipped.push({ id: spec.id, reason: 'not-built-or-missing-entry' })
      continue
    }
    rows.push({ id: spec.id, dir, hostEntry, patchPaths, packageName })
  }
  return { rows, skipped }
}

/** 生成官方 Loader overlay 文本：绝对入口路径，避免依赖 profile 安装或子进程 cwd。 */
export function renderPluginOverlay(rows: readonly ResolvedPluginRow[]): string {
  const lines = [
    '# 由不加班工作台启动器生成的运行时插件覆盖层（勿手工编辑）',
    '- insert:',
  ]
  for (const row of rows) {
    lines.push(`    - id: ${row.id}`)
    // Loader 从绝对路径入口查找最近的 package.json，并把 package.client 暴露为客户端 bundle。
    lines.push(`      name: ${yamlSingle(row.hostEntry.replace(/\\/g, '/'))}`)
  }
  return `${lines.join('\n')}\n`
}

export interface OfficialRuntimeFactoryResult {
  readonly runtimeFactory: SpaceRuntimeFactory
  /**
   * 进程级基线摘要（按构造时的全局 disabledPlugins / disableAllPlugins 计算，不含任何空间策略；
   * 仅用于启动日志/概览与兼容旧调用，不代表某个空间实际装配的插件集合）。
   * 实际每空间生效集合在 runtimeFactory.start(request) 时按 request.disabledPlugins 计算。
   */
  readonly pluginSummary: {
    rows: readonly ResolvedPluginRow[]
    skipped: readonly { id: string; reason: string }[]
    managedBundles: readonly string[]
  }
}

const PLUGIN_POLICY_STATE_FILE = 'plugin-policy.json'

/**
 * 读取本空间上一次由空间策略主动停用的受管 bundle id。
 * 仅用于在空间策略解除禁用时恢复“是我们关掉的” bundle；用户通过官方插件页停用的选择不在其中。
 */
function readPolicyDisabledBundles(stateDir: string, managedBundleIds: ReadonlySet<string>): string[] {
  try {
    const parsed: unknown = JSON.parse(readFileSync(join(stateDir, PLUGIN_POLICY_STATE_FILE), 'utf8'))
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return []
    const raw = (parsed as { policyDisabled?: unknown }).policyDisabled
    const normalized = normalizeDisabledPlugins(Array.isArray(raw) ? raw : [])
    if (!normalized.ok) return []
    return normalized.value.filter((id) => managedBundleIds.has(id))
  } catch {
    return []
  }
}

function writePolicyDisabledBundles(stateDir: string, ids: readonly string[]): void {
  mkdirSync(stateDir, { recursive: true, mode: 0o700 })
  writeFileSync(
    join(stateDir, PLUGIN_POLICY_STATE_FILE),
    `${JSON.stringify({ version: 1, policyDisabled: [...ids] }, null, 2)}\n`,
    { encoding: 'utf8', mode: 0o600 },
  )
}

export function createOfficialRuntimeFactory(options: OfficialRuntimeFactoryOptions): OfficialRuntimeFactoryResult {
  const repoRoot = resolve(options.repoRoot)
  const basePatches = (options.basePatches ?? [resolve(repoRoot, 'config', 'workbench-web.patch.yml')]).map((item) => resolve(repoRoot, item))
  const specs = options.pluginSpecs ?? DEFAULT_WORKBENCH_PLUGINS
  const globalDisabledIds = [...new Set(options.disabledPlugins ?? [])]
  const globalDisabledSet = new Set(globalDisabledIds)
  const disableAll = options.disableAllPlugins === true
  const managedIds = new Set([...WORKBENCH_BUNDLE_PLUGIN_IDS, ...(options.bundlePluginIds ?? [])])
  const requiredIds = new Set(WORKBENCH_BUNDLE_PLUGIN_IDS)
  // 必装判定只覆盖本次显式装配的默认核心插件；调用方额外传入的 bundlePluginIds 属可选扩展。
  const requiredSpecIds = new Set(specs.map((spec) => spec.id).filter((id) => requiredIds.has(id)))

  // 同步基线摘要/兼容视图：只看全局选项（disabled 记为 skipped），不随空间策略变化。
  const discovered = disableAll
    ? { rows: [], skipped: specs.map((spec) => ({ id: spec.id, reason: 'all-disabled' })) }
    : discoverPluginRows(repoRoot, specs, globalDisabledIds)

  // 插件发现只依赖仓库文件，构造时算一次；禁用/overlay 过滤在每次 start 内按空间策略计算。
  const resolvedAll = discoverPluginRows(repoRoot, specs, [])

  // 受管 bundle 候选：已构建完成的记忆 / 知识库 / 团队预设（基线模式也用于取消既有登记的选择）。
  const bundleCandidates: ManagedBundleEntry[] = []
  const managedPatches = new Set<string>()
  for (const row of resolvedAll.rows) {
    // 预览配置可能使用旧别名；以实际包名归一，避免同一 Host 从两个入口激活。
    if (row.packageName && WORKBENCH_BUNDLE_PLUGIN_IDS.includes(row.packageName)) managedIds.add(row.id)
    if (managedIds.has(row.id) && row.packageName !== null) {
      // 与下方 patch 比较统一用 native 解析：同一 patch 可能经 Windows junction
      // 传入，JS 版 realpathSync 会保留链接自身导致集合比对落空、重复装载受管 patch。
      for (const patch of row.patchPaths) managedPatches.add(realpathSync.native(patch))
      if (bundleCandidates.some(entry => entry.packageName === row.packageName)) continue
      const id = WORKBENCH_BUNDLE_PLUGIN_IDS.includes(row.packageName) ? row.packageName : row.id
      bundleCandidates.push({ id, packageName: row.packageName, pluginDir: row.dir })
    }
  }
  const managedBundleIds = new Set(bundleCandidates.map((entry) => entry.id))

  const runtimeFactory: SpaceRuntimeFactory = {
    async start(request: SpaceStartRequest): Promise<SpaceInstance> {
      const startedAt = new Date().toISOString()
      // 有效禁用集合 = 全局 disabledPlugins ∪ 本空间 disabledPlugins（规范化别名 + 原样 id）。
      const effectiveDisabled = new Set<string>(globalDisabledSet)
      const requestPolicyRaw = request.disabledPlugins ?? []
      for (const raw of requestPolicyRaw) {
        if (typeof raw === 'string') effectiveDisabled.add(raw.trim())
      }
      const requestPolicy = normalizeDisabledPlugins(requestPolicyRaw)
      if (requestPolicy.ok) {
        for (const id of requestPolicy.value) effectiveDisabled.add(id)
      }
      const spacePolicyManaged = new Set<string>()
      for (const raw of requestPolicyRaw) {
        if (typeof raw === 'string' && managedBundleIds.has(raw.trim())) spacePolicyManaged.add(raw.trim())
      }
      if (requestPolicy.ok) {
        for (const id of requestPolicy.value) {
          if (managedBundleIds.has(id)) spacePolicyManaged.add(id)
        }
      }

      const runtimeSkipped = disableAll
        ? specs.map((spec) => ({ id: spec.id, reason: 'all-disabled' }))
        : [
            ...resolvedAll.skipped,
            ...resolvedAll.rows
              .filter((row) => effectiveDisabled.has(row.id) && !(managedIds.has(row.id) && row.packageName !== null))
              .map((row) => ({ id: row.id, reason: 'disabled' })),
          ]
      for (const skipped of runtimeSkipped) {
        options.onEvent?.({ type: 'plugin-skipped', spaceId: request.spaceId, detail: `${skipped.id}:${skipped.reason}` })
      }
      if (request.signal.aborted) throw new Error('PNP_NATIVE_START_ABORTED')

      // 在启动官方 Host 之前，把受管 bundle 登记/停用到当前空间独占的 DSH_HOME。
      const previousPolicyDisabled = disableAll ? [] : readPolicyDisabledBundles(request.state, managedBundleIds)
      const previousPolicySet = new Set(previousPolicyDisabled)
      // 之前由空间策略停用、现在不再被任何策略禁用的 bundle 才尝试恢复；
      // 官方插件页里用户自己停用的 bundle 不在记录中，不会被重新启用。
      const restoreIds = previousPolicyDisabled.filter((id) => !effectiveDisabled.has(id))
      const disabledByPolicyThisRun = new Set<string>()
      let outcomes: BundleRegistrationOutcome[] = []
      if (bundleCandidates.length > 0) {
        try {
          outcomes = await ensureManagedBundles({
            repoRoot,
            dshHome: request.dshHome,
            entries: bundleCandidates,
            disabledIds: [...effectiveDisabled],
            restoreIds,
            disableAll,
            timeoutMs: options.bundleRegistrationTimeoutMs,
            runAdd: options.runPluginAdd,
            onEvent: (event) => {
              const suffix = event.detail === undefined ? '' : `:${event.detail}`
              if (event.type === 'bundle-disabled' && event.detail === 'disabled-by-option' && !disableAll
                && spacePolicyManaged.has(event.id)) {
                disabledByPolicyThisRun.add(event.id)
              }
              if (event.type === 'bundle-registered') {
                options.onEvent?.({ type: 'bundle-registered', spaceId: request.spaceId, detail: `${event.id}:${event.packageName}${suffix}` })
              } else if (event.type === 'bundle-enabled') {
                options.onEvent?.({ type: 'bundle-enabled', spaceId: request.spaceId, detail: `${event.id}:${event.packageName}${suffix}` })
              } else if (event.type === 'bundle-disabled') {
                options.onEvent?.({ type: 'bundle-disabled', spaceId: request.spaceId, detail: `${event.id}:${event.packageName}${suffix}` })
              } else {
                options.onEvent?.({ type: 'bundle-failed', spaceId: request.spaceId, detail: `${event.id}:${event.packageName}${suffix}`.slice(0, 640) })
              }
            },
          })
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error)
          options.onEvent?.({ type: 'bundle-failed', spaceId: request.spaceId, detail: `bundle-registration-exception: ${message}`.slice(0, 320) })
          outcomes = bundleCandidates.map((entry) => ({
            id: entry.id,
            packageName: entry.packageName,
            action: 'failed' as const,
            installed: false,
            enabled: false,
            overlayFallback: false,
            reason: 'registration-exception',
          }))
        }
      }
      if (request.signal.aborted) throw new Error('PNP_NATIVE_START_ABORTED')
      if (!disableAll) {
        // 记录“由空间策略主动停用”的受管 bundle：上一轮已记录且策略仍禁用，或本轮确实被策略从启用改为停用。
        // 用户先停用、策略后禁用同一 bundle 时本轮不会主动改写选择，因此不纳入可自动恢复集合。
        const nextTracked = bundleCandidates
          .map((entry) => entry.id)
          .filter((id) => spacePolicyManaged.has(id) && (previousPolicySet.has(id) || disabledByPolicyThisRun.has(id)))
        const same = nextTracked.length === previousPolicyDisabled.length
          && nextTracked.every((id, index) => id === previousPolicyDisabled[index])
        if (!same) writePolicyDisabledBundles(request.state, nextTracked)
      }

      for (const outcome of outcomes) {
        if (outcome.action === 'failed') {
          // 仅附带内部短码 reason（如 bundle-not-registered/registration-exception）便于诊断；
          // 长串 addFailure（含路径/命令输出）不写入此 detail，避免本机路径外泄。
          const reasonCode = outcome.failureCode
            ?? (outcome.reason !== undefined && /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(outcome.reason) ? outcome.reason : null)
          options.onEvent?.({ type: 'plugin-skipped', spaceId: request.spaceId, detail: `${outcome.id}:bundle-registration-failed${reasonCode === null ? '' : `:${reasonCode}`}` })
        }
      }
      if (!disableAll) {
        const requiredFailures: RequiredBundleFailure[] = []
        for (const skipped of resolvedAll.skipped) {
          if (requiredSpecIds.has(skipped.id) && !effectiveDisabled.has(skipped.id)) {
            requiredFailures.push({ id: skipped.id, code: skipped.reason })
          }
        }
        const outcomeById = new Map(outcomes.map((outcome) => [outcome.id, outcome]))
        for (const entry of bundleCandidates) {
          if (!requiredIds.has(entry.id) || effectiveDisabled.has(entry.id)) continue
          const outcome = outcomeById.get(entry.id)
          if (outcome === undefined) {
            requiredFailures.push({ id: entry.id, code: 'registration-exception' })
          } else if (outcome.action === 'failed') {
            if (outcome.ignoredFailure === undefined) {
              requiredFailures.push({ id: entry.id, code: outcome.failureCode ?? 'registration-exception' })
            }
          } else if (!outcome.installed) {
            requiredFailures.push({ id: entry.id, code: outcome.failureCode ?? 'dependency-missing' })
          }
        }
        if (requiredFailures.length > 0) {
          const summary = requiredFailures.map(({ id, code }) => `${id}:${code}`).join(',')
          options.onEvent?.({ type: 'bundle-failed', spaceId: request.spaceId, detail: `startup-blocked:${summary}`.slice(0, 640) })
          // 不启动半残官方 Host：控制面激活会收到可读、脱敏、可重试的启动失败。
          throw createSpaceStartFailure({ code: 'SPACE_START_FAILED', message: describeRequiredBundleFailures(requiredFailures) })
        }
      }
      // CLI 失败也可能已部分写入 profile。绝不再用绝对路径加载受管包。
      const overlayRows = disableAll
        ? []
        : resolvedAll.rows.filter(row => !effectiveDisabled.has(row.id) && !managedIds.has(row.id))

      const patches: string[] = []
      for (const patch of basePatches) {
        if (!existsSync(patch)) throw new Error(`PNP_NATIVE_BASE_PATCH_MISSING: ${patch}`)
        if (!managedPatches.has(realpathSync.native(patch))) patches.push(patch)
      }
      const runtimeDir = join(request.workbench, '.runtime', request.spaceId.replace(/[^A-Za-z0-9._-]/g, '_'))
      if (overlayRows.length > 0) {
        // 每空间独立 workbench，再按空间 id 分子目录，避免不同空间并发启动互相覆盖/读到对方 overlay。
        mkdirSync(runtimeDir, { recursive: true })
        const overlayPath = join(runtimeDir, 'plugins.patch.yml')
        writeFileSync(overlayPath, renderPluginOverlay(overlayRows), { encoding: 'utf8', mode: 0o600 })
        patches.push(overlayPath)
        for (const row of overlayRows) {
          options.onEvent?.({ type: 'plugin-overlay', spaceId: request.spaceId, detail: row.id })
        }
      }
      const devModelsPatch = seedLocalDevModels(repoRoot, request.dshHome, runtimeDir)
      if (devModelsPatch) {
        patches.push(devModelsPatch)
      }
      for (const extra of options.extraPatches ?? []) {
        const resolved = resolve(repoRoot, extra)
        if (!existsSync(resolved)) throw new Error(`PNP_NATIVE_EXTRA_PATCH_MISSING: ${resolved}`)
        if (!managedPatches.has(realpathSync.native(resolved))) patches.push(resolved)
      }

      const extraEnv = options.envForSpace?.(request) ?? {}
      const host = await (options.startHost ?? startOfficialHost)({
        repoRoot,
        dshHome: request.dshHome,
        workspaceDir: request.workspace,
        patches,
        port: 0,
        host: request.loopbackHost ?? '127.0.0.1',
        env: {
          ...extraEnv,
          NO996_SPACE_ID: request.spaceId,
          NO996_SPACE_LABEL: request.label ?? request.spaceId,
          NO996_WORKBENCH_LAYOUT: 'v2',
          NO996_WORKBENCH_DATA_ROOT: request.workbench,
          // 仅用于读取随仓库发布的演示图片副本；正式业务写入仍只去 request.workbench。
          NO996_WORKBENCH_REPO_ROOT: repoRoot,
          // 与旧工作台数据根等价：request.workbench 下直接包含 MyBrain/ 与 workbench/，
          // 迁移旧记忆时只复制数据、不改变正式库身份或内部布局。
          WORKBENCH_MEMORY_DATA_ROOT: request.workbench,
          WORKBENCH_DATA_ROOT: request.workbench,
        },
        onLog: (entry) => {
          // 默认静默：官方日志可能含路径/诊断；需要时由启动器通过独立事件挂接脱敏日志。
          if (entry.stream === 'stderr' && /fatal|uncaught/i.test(entry.line)) {
            options.onEvent?.({ type: 'host-error', spaceId: request.spaceId, detail: entry.line.slice(0, 300) })
          }
        },
      })
      // request.signal 由 SpaceManager 在取消启动时中止；若启动刚完成而信号已中止则立刻回收。
      if (request.signal.aborted) {
        await host.stop().catch(() => {})
        throw new Error('PNP_NATIVE_START_ABORTED')
      }
      let closed = false
      const abort = () => {
        if (closed) return
        closed = true
        void host.stop().catch(() => {})
      }
      request.signal.addEventListener('abort', abort, { once: true })
      options.onEvent?.({ type: 'host-started', spaceId: request.spaceId, detail: `${host.host}:${host.port} pid=${host.pid}` })
      const endpoint = { host: host.host, port: host.port, origin: host.origin }
      return {
        endpoint,
        pid: host.pid,
        startedAt,
        issueEntry(_context: { readonly windowId: string; readonly epoch: number }): ControlEntryGrant {
          if (closed || host.stopped) throw new Error('PNP_NATIVE_HOST_STOPPED')
          return { url: host.loginUrl, expiresAt: null }
        },
        async close(): Promise<void> {
          if (closed) return
          closed = true
          request.signal.removeEventListener('abort', abort)
          options.onEvent?.({ type: 'host-stopping', spaceId: request.spaceId })
          await host.stop()
        },
      }
    },
  }
  return {
    runtimeFactory,
    pluginSummary: { rows: discovered.rows, skipped: discovered.skipped, managedBundles: [...managedIds] },
  }
}

/** 默认产品数据根：显式环境变量优先；Windows 默认 LOCALAPPDATA\No996Workbench。 */
export function resolveDefaultDataRoot(env: NodeJS.ProcessEnv = process.env, platform: NodeJS.Platform = process.platform): string {
  const explicit = env.WORKBENCH_HOME?.trim() || env.NO996_WORKBENCH_HOME?.trim()
  if (explicit) return resolve(explicit)
  if (platform === 'win32') {
    const local = env.LOCALAPPDATA?.trim() || env.USERPROFILE?.trim()
    if (local) return resolve(local, 'No996Workbench')
  }
  const home = env.HOME?.trim() || env.USERPROFILE?.trim()
  if (home) return resolve(home, '.no996-workbench')
  return resolve(process.cwd(), '.no996-workbench-data')
}
