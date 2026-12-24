/**
 * 工作台受管 bundle 的官方 profile 登记（阶段一 T2/T3）。
 *
 * 记忆 / 知识库的核心目标之一是「在官方 DSH『插件 → 已安装』里能看到、查看、停用和启用」。
 * 官方列表与开关只认空间自己的 `<DSH_HOME>/profiles/web/package.json`：
 *  - `dependencies[<包名>]` 存在 → installed=true；
 *  - `dsh.profile.bundles` 包含 `<包名>` → enabled=true，启动时加载该 bundle 的 patch 层；
 *  - 官方 UI 开关调用 pluginManager.setBundleEnabled → 仅增删 `dsh.profile.bundles`，保留依赖与链接。
 *
 * 因此这里复用官方 `dsh plugin --profile web add <插件目录>`，由 CLI 初始化 profile、写入
 * link 依赖并登记到 `dsh.profile.bundles`；不手写 node_modules，不伪造列表。
 * 受管插件一旦以 bundle 方式登记，就不再写入 runtime `--patch` overlay，避免重复加载。
 * 停用等价于官方 setBundleEnabled(false)：保留依赖/链接（仍显示在已安装列表），仅移出
 * `dsh.profile.bundles`，被禁插件的 Host / Client 都不会加载，数据目录不受影响。
 */
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** 默认走官方 bundle 登记的自有与预装核心插件 id（其余 brand / views / business 保持 runtime overlay）。 */
export const WORKBENCH_BUNDLE_PLUGIN_IDS: readonly string[] = Object.freeze([
  'no996-workbench-memory',
  'no996-workbench-knowledge',
  'no996-workbench-team-presets',
  'no996-codex-subscription',
  'no996-video-editor',
])

/** 官方 Web profile 名（与 server/native/official-host.ts 的 `--profile web` 一致）。 */
export const OFFICIAL_WEB_PROFILE = 'web'

/** 单次 `dsh plugin --profile web add` 的时间预算，与官方 profile 写锁等待上限一致。 */
export const DEFAULT_PLUGIN_ADD_TIMEOUT_MS = 120_000

const MAX_OUTPUT_CHARS = 16_000

export interface ManagedBundleEntry {
  readonly id: string
  readonly packageName: string
  readonly pluginDir: string
}

export interface ProfileBundleState {
  readonly profileDir: string
  readonly packageName: string
  /** profile package.json 的 dependencies 是否记录了该包（官方「已安装」依据）。 */
  readonly installed: boolean
  readonly dependencySpec: string | null
  /** 是否在 dsh.profile.bundles 中（官方「已启用」依据）。 */
  readonly enabled: boolean
  /** node_modules 链接可解析且指向当前插件目录、包名一致。 */
  readonly linkValid: boolean
  readonly linkTarget: string | null
}

export interface OfficialPluginAddResult {
  readonly ok: boolean
  readonly exitCode: number | null
  readonly timedOut: boolean
  readonly output: string
  readonly error?: string
}

export interface OfficialPluginAddInput {
  readonly repoRoot: string
  readonly dshHome: string
  readonly pluginDirs: readonly string[]
  readonly timeoutMs: number
}

/** 可注入的官方 CLI 执行器；默认用项目内 Node 启动 `@deepseek-ai/dsh/lib/bin.js`。 */
export type OfficialPluginAddRunner = (input: OfficialPluginAddInput) => Promise<OfficialPluginAddResult>

export interface ManagedBundleEvent {
  readonly type: 'bundle-registered' | 'bundle-enabled' | 'bundle-disabled' | 'bundle-failed'
  readonly id: string
  readonly packageName: string
  readonly detail?: string
}

export interface BundleRegistrationOutcome {
  readonly id: string
  readonly packageName: string
  /** added=新登记；repaired=依赖/链接失效后重新登记；none=已登记未执行 CLI；failed=未登记成功。 */
  readonly action: 'added' | 'repaired' | 'none' | 'failed'
  readonly installed: boolean
  readonly enabled: boolean
  /** 保留原有诊断字段；受管包不允许从 overlay 二次加载。 */
  readonly overlayFallback: false
  readonly reason?: string
}

export interface EnsureManagedBundlesInput {
  readonly repoRoot: string
  readonly dshHome: string
  readonly entries: readonly ManagedBundleEntry[]
  readonly disabledIds: readonly string[]
  /**
   * 之前由调用方的空间策略停用、现在策略已解除且不再被禁用的受管 bundle id：
   * 仅当已安装且链接健康、当前未启用时重新加入 `dsh.profile.bundles`（保留依赖）。
   * 不在该列表中的已停用 bundle 保持原选择（尊重用户通过官方插件页停用）。
   */
  readonly restoreIds?: readonly string[]
  /** `--baseline`：不登记新 bundle；仅对已登记的受管 bundle 取消选择，回到官方原版启动。 */
  readonly disableAll: boolean
  readonly timeoutMs?: number
  readonly runAdd?: OfficialPluginAddRunner
  readonly onEvent?: (event: ManagedBundleEvent) => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function normalizePathKey(path: string): string {
  const absolute = resolve(path)
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute
}

function samePath(a: string, b: string): boolean {
  return normalizePathKey(a) === normalizePathKey(b)
}

/** 按包名拆路径，兼容 `@scope/name`。 */
function packageNodeModulesPath(profileDir: string, packageName: string): string {
  return join(profileDir, 'node_modules', ...packageName.split('/'))
}

function readProfileManifest(profileDir: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(readFileSync(join(profileDir, 'package.json'), 'utf8'))
    return isRecord(parsed) ? parsed : null
  } catch {
    return null
  }
}

function readBundleSelection(manifest: Record<string, unknown> | null): readonly string[] {
  if (manifest === null) return []
  const dsh = isRecord(manifest.dsh) ? manifest.dsh : undefined
  const profile = dsh !== undefined && isRecord(dsh.profile) ? dsh.profile : undefined
  const bundles = profile !== undefined && Array.isArray(profile.bundles) ? profile.bundles : []
  return bundles.filter((item): item is string => typeof item === 'string')
}

/** 只读检查：空间 profile 是否已登记该 bundle，且 node_modules 链接是否健康。 */
export function inspectProfileBundle(profileDir: string, entry: ManagedBundleEntry): ProfileBundleState {
  const manifest = readProfileManifest(profileDir)
  const dependencies = manifest !== null && isRecord(manifest.dependencies) ? manifest.dependencies : {}
  const spec = Object.prototype.hasOwnProperty.call(dependencies, entry.packageName) ? dependencies[entry.packageName] : undefined
  const dependencySpec = typeof spec === 'string' ? spec : null
  const installed = manifest !== null && dependencySpec !== null
  const enabled = readBundleSelection(manifest).includes(entry.packageName)

  let linkTarget: string | null = null
  let linkValid = false
  try {
    const moduleDir = packageNodeModulesPath(profileDir, entry.packageName)
    const manifestPath = join(moduleDir, 'package.json')
    if (existsSync(manifestPath)) {
      linkTarget = realpathSync(moduleDir)
      const installedManifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'))
      const nameMatches = isRecord(installedManifest) && installedManifest.name === entry.packageName
      // Respect user-installed npm registry versions (e.g. dsh-codex-subscription 3.5.1)
      // instead of downgrading or overwriting them with a local link spec.
      const isLocalSpec = dependencySpec !== null && /^(link|file):/i.test(dependencySpec)
      if (!isLocalSpec && dependencySpec !== null) {
        linkValid = nameMatches
      } else {
        const expected = realpathSync(entry.pluginDir)
        linkValid = samePath(linkTarget, expected) && nameMatches
      }
    }
  } catch {
    linkValid = false
  }
  return { profileDir, packageName: entry.packageName, installed, dependencySpec, enabled, linkValid, linkTarget }
}

function writeJsonAtomic(path: string, value: unknown): void {
  const text = `${JSON.stringify(value, null, 2)}\n`
  const temp = `${path}.${process.pid}.${Date.now().toString(36)}.tmp`
  writeFileSync(temp, text, { encoding: 'utf8', mode: 0o600 })
  try {
    renameSync(temp, path)
  } catch (error) {
    try {
      rmSync(temp, { force: true })
    } catch {
      // 清理失败不掩盖原始写入错误
    }
    throw error
  }
}

/**
 * 等价于官方 setBundleEnabled：只增删 profile package.json 的 `dsh.profile.bundles`，
 * 保留 dependencies 与 node_modules 链接。返回是否实际改写。
 */
export function writeProfileBundleSelection(profileDir: string, packageName: string, enabled: boolean): boolean {
  const manifestPath = join(profileDir, 'package.json')
  const manifest = readProfileManifest(profileDir)
  if (manifest === null) return false
  const dsh = isRecord(manifest.dsh) ? manifest.dsh : {}
  const profile = isRecord(dsh.profile) ? dsh.profile : {}
  const current: unknown[] = Array.isArray(profile.bundles) ? [...profile.bundles] : []
  const present = current.includes(packageName)
  if (enabled ? present : !present) return false
  const next = enabled ? [...current, packageName] : current.filter((item) => item !== packageName)
  manifest.dsh = { ...dsh, profile: { ...profile, bundles: next } }
  writeJsonAtomic(manifestPath, manifest)
  return true
}

/** 去掉 ANSI 控制序列并压成单行，避免事件/错误串带终端转义。 */
export function sanitizeProcessOutput(text: string): string {
  return text
    .replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\r/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function sanitizeForEvent(text: string, dshHome: string, repoRoot: string): string {
  let output = sanitizeProcessOutput(text)
  for (const [secretPath, placeholder] of [[dshHome, '<DSH_HOME>'], [repoRoot, '<REPO_ROOT>']] as const) {
    if (secretPath === '') continue
    const absolute = resolve(secretPath)
    const variants = [secretPath, absolute, absolute.replace(/\\/g, '/'), absolute.replace(/\//g, '\\')]
    for (const variant of variants) {
      if (variant === '') continue
      output = output.replace(new RegExp(variant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), placeholder)
    }
  }
  return output
}

function describeAddFailure(result: OfficialPluginAddResult, dshHome: string, repoRoot: string): string {
  const parts: string[] = [`exit=${result.exitCode === null ? 'null' : String(result.exitCode)}`]
  if (result.timedOut) parts.push('timeout')
  if (result.error !== undefined && result.error !== '') parts.push(result.error)
  const tail = sanitizeForEvent(result.output, dshHome, repoRoot)
  if (tail !== '') parts.push(tail.length > 420 ? `…${tail.slice(-420)}` : tail)
  return parts.join(' ').slice(0, 600)
}

/**
 * 官方 `dsh plugin --profile web add <dir...>` 执行器。
 * 子进程只继承非 DSH_* 环境变量并强制注入当前空间独占的 DSH_HOME，不会触碰真实用户 profile。
 */
export const runOfficialPluginAdd: OfficialPluginAddRunner = (input) =>
  new Promise<OfficialPluginAddResult>((resolveRun) => {
    const repoRoot = resolve(input.repoRoot)
    const dshHome = resolve(input.dshHome)
    const nodePath = join(repoRoot, process.platform === 'win32' ? 'node_modules/node/bin/node.exe' : 'node_modules/node/bin/node')
    const cliPath = join(repoRoot, 'node_modules/@deepseek-ai/dsh/lib/bin.js')
    if (!existsSync(nodePath) || !existsSync(cliPath)) {
      resolveRun({ ok: false, exitCode: null, timedOut: false, output: '', error: 'OFFICIAL_CLI_NOT_FOUND' })
      return
    }
    const env: NodeJS.ProcessEnv = {}
    for (const [key, value] of Object.entries(process.env)) {
      if (value === undefined) continue
      if (/^DSH_/i.test(key)) continue
      env[key] = value
    }
    env.DSH_HOME = dshHome

    const args = [cliPath, 'plugin', '--profile', OFFICIAL_WEB_PROFILE, 'add', ...input.pluginDirs.map((dir) => resolve(dir))]
    let child
    try {
      child = spawn(nodePath, args, {
        cwd: repoRoot,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true,
        detached: process.platform !== 'win32',
      })
    } catch (error) {
      resolveRun({ ok: false, exitCode: null, timedOut: false, output: '', error: `SPAWN_FAILED: ${error instanceof Error ? error.message : String(error)}` })
      return
    }

    let output = ''
    let settled = false
    let timedOut = false
    const append = (chunk: Buffer | string) => {
      output += typeof chunk === 'string' ? chunk : chunk.toString('utf8')
      if (output.length > MAX_OUTPUT_CHARS) output = output.slice(-MAX_OUTPUT_CHARS)
    }
    child.stdout?.on('data', append)
    child.stderr?.on('data', append)

    const killTree = () => {
      const pid = child.pid
      if (pid === undefined) return
      if (process.platform === 'win32') {
        try {
          const killer = spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true })
          killer.on('error', () => undefined)
          killer.unref()
        } catch {
          try { child.kill('SIGKILL') } catch { /* ignore */ }
        }
      } else {
        try { process.kill(-pid, 'SIGKILL') } catch {
          try { child.kill('SIGKILL') } catch { /* ignore */ }
        }
      }
    }

    const timer = setTimeout(() => {
      timedOut = true
      killTree()
    }, Math.max(1, input.timeoutMs))

    const finish = (result: OfficialPluginAddResult) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolveRun({ ...result, timedOut, output })
    }
    child.on('error', (error) => finish({ ok: false, exitCode: null, timedOut, output, error: `SPAWN_FAILED: ${error.message}` }))
    child.on('close', (code) => finish({ ok: code === 0 && !timedOut, exitCode: code, timedOut, output }))
  })

/** 同一 DSH_HOME 的登记/停用在本进程内串行，避免并发启动同时改写 profile；跨进程由官方 CLI 的 profile 锁兜底。 */
const profileHomeTails = new Map<string, Promise<unknown>>()

async function withProfileHomeLock<T>(dshHome: string, task: () => Promise<T>): Promise<T> {
  const key = normalizePathKey(dshHome)
  const previous = profileHomeTails.get(key) ?? Promise.resolve()
  const run = previous.catch(() => undefined).then(task)
  const tail = run.then(() => undefined, () => undefined)
  profileHomeTails.set(key, tail)
  try {
    return await run
  } finally {
    if (profileHomeTails.get(key) === tail) profileHomeTails.delete(key)
  }
}

/**
 * 确保受管 bundle 已在每个空间自己的 DSH_HOME 登记，并落实启动期禁用/基线。
 * - 仅在依赖缺失或 node_modules 链接失效时调用官方 CLI（可一次 add 多个目录）；
 * - 已登记且健康的插件不改写选择状态：用户通过官方 UI 停用的状态在重启后保持；
 * - `disabledIds` / `disableAll` 命中的受管 bundle 保留安装但移出 `dsh.profile.bundles`；
 * - CLI 失败或异常时不伪造登记，也不注入第二个 Host 入口。
 */
export async function ensureManagedBundles(input: EnsureManagedBundlesInput): Promise<BundleRegistrationOutcome[]> {
  if (input.entries.length === 0) return []
  const dshHome = resolve(input.dshHome)
  const repoRoot = resolve(input.repoRoot)
  const entries = [...input.entries]
  const timeoutMs = input.timeoutMs ?? DEFAULT_PLUGIN_ADD_TIMEOUT_MS
  return withProfileHomeLock(dshHome, async () => {
    const profileDir = join(dshHome, 'profiles', OFFICIAL_WEB_PROFILE)
    const disabled = new Set(input.disabledIds)
    const restore = new Set(input.restoreIds ?? [])
    const runAdd = input.runAdd ?? runOfficialPluginAdd

    // 第一轮：只读检查；仅缺失依赖或链接失效的条目需要官方 CLI。
    const initialStates = new Map<string, ProfileBundleState>()
    const toAdd: ManagedBundleEntry[] = []
    for (const entry of entries) {
      const state = inspectProfileBundle(profileDir, entry)
      initialStates.set(entry.id, state)
      if (!input.disableAll && (!state.installed || !state.linkValid)) toAdd.push(entry)
    }

    let addFailure: string | null = null
    if (toAdd.length > 0) {
      let result: OfficialPluginAddResult
      try {
        result = await runAdd({ repoRoot, dshHome, pluginDirs: toAdd.map((entry) => entry.pluginDir), timeoutMs })
      } catch (error) {
        result = {
          ok: false,
          exitCode: null,
          timedOut: false,
          output: '',
          error: `RUNNER_ERROR: ${error instanceof Error ? error.message : String(error)}`,
        }
      }
      if (!result.ok && toAdd.length > 1) {
        // 批量登记失败时降级为逐包重试，避免单个外部包异常阻断记忆/知识库/预设等核心包。
        const perEntryFailures: string[] = []
        for (const entry of toAdd) {
          let single: OfficialPluginAddResult
          try {
            single = await runAdd({ repoRoot, dshHome, pluginDirs: [entry.pluginDir], timeoutMs })
          } catch (error) {
            single = {
              ok: false,
              exitCode: null,
              timedOut: false,
              output: '',
              error: `RUNNER_ERROR: ${error instanceof Error ? error.message : String(error)}`,
            }
          }
          if (!single.ok) {
            const detail = describeAddFailure(single, dshHome, repoRoot)
            perEntryFailures.push(`${entry.id}: ${detail}`)
            input.onEvent?.({
              type: 'bundle-failed',
              id: entry.id,
              packageName: entry.packageName,
              detail,
            })
          }
        }
        if (perEntryFailures.length > 0) {
          addFailure = perEntryFailures.join(' | ').slice(0, 600)
        }
      } else if (!result.ok) {
        addFailure = describeAddFailure(result, dshHome, repoRoot)
        input.onEvent?.({
          type: 'bundle-failed',
          id: toAdd.map((entry) => entry.id).join(','),
          packageName: toAdd.map((entry) => entry.packageName).join(','),
          detail: addFailure,
        })
      }
    }

    // 第二轮：以 profile 实际结果为准，区分首次登记、修复与用户停用。
    const outcomes: BundleRegistrationOutcome[] = []
    for (const entry of entries) {
      const initial = initialStates.get(entry.id)
      if (initial === undefined) continue
      const isDisabled = input.disableAll || disabled.has(entry.id)
      const shouldRestore = !input.disableAll && !isDisabled && restore.has(entry.id)
      const attempted = toAdd.some((item) => item.id === entry.id)
      let state = inspectProfileBundle(profileDir, entry)

      if (state.installed && state.linkValid) {
        const userDisabled = attempted && initial.installed && !initial.enabled && !shouldRestore
        if ((isDisabled || userDisabled) && state.enabled) {
          // 与官方「停用」一致：只从 dsh.profile.bundles 移除，依赖、链接和空间数据都保留。
          if (writeProfileBundleSelection(profileDir, entry.packageName, false)) {
            input.onEvent?.({ type: 'bundle-disabled', id: entry.id, packageName: entry.packageName, detail: userDisabled ? 'user-disabled' : input.disableAll ? 'baseline' : 'disabled-by-option' })
          }
          state = inspectProfileBundle(profileDir, entry)
        } else if (!isDisabled && (shouldRestore || (attempted && !userDisabled)) && !state.enabled) {
          // 首装默认启用，或恢复原先启用的受损链接。用户主动停用过的选择保持不变。
          if (writeProfileBundleSelection(profileDir, entry.packageName, true)) {
            input.onEvent?.({ type: 'bundle-enabled', id: entry.id, packageName: entry.packageName, detail: shouldRestore ? 'policy-restored' : 'default-enabled' })
          }
          state = inspectProfileBundle(profileDir, entry)
        }
        let action: BundleRegistrationOutcome['action'] = 'none'
        if (attempted) action = initial.installed ? 'repaired' : 'added'
        if (attempted) {
          input.onEvent?.({
            type: 'bundle-registered',
            id: entry.id,
            packageName: entry.packageName,
            detail: `${action}${state.enabled ? '' : ':disabled'}`,
          })
        }
        outcomes.push({
          id: entry.id,
          packageName: entry.packageName,
          action,
          installed: true,
          enabled: state.enabled,
          overlayFallback: false,
          ...(isDisabled ? { reason: input.disableAll ? 'baseline' : 'disabled-by-option' } : {}),
        })
        continue
      }

      // 未登记成功 / 链接仍失效。若 profile 仍选中了坏 bundle，先移出选择，避免官方 Host 启动时加载失败。
      if (state.enabled) {
        try {
          writeProfileBundleSelection(profileDir, entry.packageName, false)
          state = inspectProfileBundle(profileDir, entry)
        } catch {
          // 只读/损坏 manifest：交由后续官方 Host 启动失败明确暴露，不伪造成功。
        }
      }
      outcomes.push({
        id: entry.id,
        packageName: entry.packageName,
        action: input.disableAll ? 'none' : 'failed',
        installed: state.installed,
        enabled: state.enabled,
        overlayFallback: false,
        reason: input.disableAll ? 'baseline' : (addFailure ?? (attempted ? 'bundle-not-registered' : 'dependency-missing')),
      })
    }
    return outcomes
  })
}

/** 测试辅助：恢复模块级锁状态（正常路径无需调用）。 */
export function resetProfileHomeLocksForTests(): void {
  profileHomeTails.clear()
}
