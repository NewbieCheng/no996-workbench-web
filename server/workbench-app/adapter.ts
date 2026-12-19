/**
 * 官方 DSH Web 运行时适配器（P1.1 / P3）。
 *
 * 把 SpaceManager 注入的 SpaceRuntimeFactory 接到 server/native 的官方 Host 启动器：
 * - 每个空间独占 DSH_HOME、workspace、官方进程、回环 IP 与认证；
 * - 官方 Host 只加载项目既有的 L0 配置覆盖层与自有插件，不修改 node_modules；
 * - 含凭据的 loginUrl 只保留在内存，经 SpaceInstance.issueEntry 交给控制面激活响应。
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { ControlEntryGrant, SpaceInstance, SpaceRuntimeFactory, SpaceStartRequest } from '../../shared/space-contract.ts'
import { startOfficialHost } from '../native/index.ts'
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
  readonly dir: string
}

/**
 * 正式版默认装载的自有插件；目录必须存在并已构建（Host 入口 main，Client 入口 lib/client.js）。
 * 记忆 / 知识库以官方 profile bundle 登记到每个空间（不再写 runtime overlay）；
 * 品牌 / 业务仍由 runtime overlay 注入。
 *
 * 开发预览包 @no996/workbench-views（27 个离线预览资产）不在生产默认列表中：
 * 仅当调用方显式传入 pluginSpecs 进行开发验收时才装载，默认菜单不暴露预览入口。
 */
export const DEFAULT_WORKBENCH_PLUGINS: readonly WorkbenchPluginSpec[] = [
  { id: 'no996-workbench-brand', dir: 'plugins/workbench-brand' },
  { id: 'no996-workbench-memory', dir: 'plugins/workbench-memory' },
  { id: 'no996-workbench-knowledge', dir: 'plugins/workbench-knowledge' },
  { id: 'no996-workbench-business', dir: 'plugins/workbench-business' },
]

export interface OfficialRuntimeFactoryOptions {
  readonly repoRoot: string
  readonly basePatches?: readonly string[]
  readonly pluginSpecs?: readonly WorkbenchPluginSpec[]
  /** 停用的插件 id，用于升级复演、故障定位和回退。 */
  readonly disabledPlugins?: readonly string[]
  /** 完全关闭自有插件覆盖层（只跑官方原版，用于 P1.5 基线对照）。 */
  readonly disableAllPlugins?: boolean
  /** 需以官方 profile bundle 登记（可在官方「插件 → 已安装」管理）的插件 id；默认记忆与知识库。 */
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

export interface ResolvedPluginRow {
  readonly id: string
  readonly dir: string
  readonly hostEntry: string
  /** 插件自己的官方 bundle 覆盖层（用于校验/说明）；运行时另有绝对入口 overlay。 */
  readonly patchPaths: readonly string[]
  readonly packageName: string | null
}

/** 查找可加载的自有插件；不猜测、不扫描无关目录。缺少目录视为未安装并明确跳过。 */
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
    const dir = resolve(repoRoot, spec.dir)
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
        const manifest = parsed as { name?: unknown; main?: unknown; dsh?: { bundle?: { patch?: unknown } } }
        if (typeof manifest.name === 'string') packageName = manifest.name
        if (typeof manifest.main === 'string') mainRelative = manifest.main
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
  /** 最近一次已加载/跳过的自有插件，以及走官方 profile bundle 登记的受管插件 id（不含凭据）。 */
  readonly pluginSummary: {
    rows: readonly ResolvedPluginRow[]
    skipped: readonly { id: string; reason: string }[]
    managedBundles: readonly string[]
  }
}

export function createOfficialRuntimeFactory(options: OfficialRuntimeFactoryOptions): OfficialRuntimeFactoryResult {
  const repoRoot = resolve(options.repoRoot)
  const basePatches = (options.basePatches ?? [resolve(repoRoot, 'config', 'workbench-web.patch.yml')]).map((item) => resolve(repoRoot, item))
  const specs = options.pluginSpecs ?? DEFAULT_WORKBENCH_PLUGINS
  const disabledIds = options.disabledPlugins ?? []
  const disabledSet = new Set(disabledIds)
  const disableAll = options.disableAllPlugins === true
  const managedIds = new Set(options.bundlePluginIds ?? WORKBENCH_BUNDLE_PLUGIN_IDS)

  // 启动摘要/兼容视图：保持既有 discoverPluginRows 语义（disabled 记为 skipped）。
  const discovered = disableAll
    ? { rows: [], skipped: specs.map((spec) => ({ id: spec.id, reason: 'all-disabled' })) }
    : discoverPluginRows(repoRoot, specs, disabledIds)

  // 运行期视图：受管 bundle 即使被 disabledPlugins 命中也要先登记（安装但不启用），不在此过滤。
  const resolvedAll = discoverPluginRows(repoRoot, specs, [])
  const runtimeSkipped = disableAll
    ? specs.map((spec) => ({ id: spec.id, reason: 'all-disabled' }))
    : [
        ...resolvedAll.skipped,
        ...resolvedAll.rows
          .filter((row) => disabledSet.has(row.id) && !(managedIds.has(row.id) && row.packageName !== null))
          .map((row) => ({ id: row.id, reason: 'disabled' })),
      ]
  const runtimeRows = disableAll
    ? []
    : resolvedAll.rows.filter((row) => !disabledSet.has(row.id) || (managedIds.has(row.id) && row.packageName !== null))

  // 受管 bundle 候选：已构建完成的记忆 / 知识库（基线模式也用于取消既有登记的选择）。
  const bundleCandidates: ManagedBundleEntry[] = []
  for (const row of resolvedAll.rows) {
    if (managedIds.has(row.id) && row.packageName !== null) {
      bundleCandidates.push({ id: row.id, packageName: row.packageName, pluginDir: row.dir })
    }
  }

  const runtimeFactory: SpaceRuntimeFactory = {
    async start(request: SpaceStartRequest): Promise<SpaceInstance> {
      const startedAt = new Date().toISOString()
      for (const skipped of runtimeSkipped) {
        options.onEvent?.({ type: 'plugin-skipped', spaceId: request.spaceId, detail: `${skipped.id}:${skipped.reason}` })
      }
      if (request.signal.aborted) throw new Error('PNP_NATIVE_START_ABORTED')

      // 在启动官方 Host 之前，把受管 bundle 登记/停用到当前空间独占的 DSH_HOME。
      let outcomes: BundleRegistrationOutcome[] = []
      if (bundleCandidates.length > 0) {
        try {
          outcomes = await ensureManagedBundles({
            repoRoot,
            dshHome: request.dshHome,
            entries: bundleCandidates,
            disabledIds,
            disableAll,
            timeoutMs: options.bundleRegistrationTimeoutMs,
            runAdd: options.runPluginAdd,
            onEvent: (event) => {
              const suffix = event.detail === undefined ? '' : `:${event.detail}`
              if (event.type === 'bundle-registered') {
                options.onEvent?.({ type: 'bundle-registered', spaceId: request.spaceId, detail: `${event.id}:${event.packageName}${suffix}` })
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
            overlayFallback: !disableAll && !disabledSet.has(entry.id),
            reason: 'registration-exception',
          }))
        }
      }
      if (request.signal.aborted) throw new Error('PNP_NATIVE_START_ABORTED')

      const outcomeById = new Map(outcomes.map((outcome) => [outcome.id, outcome]))
      for (const outcome of outcomes) {
        if (outcome.action === 'failed' && !outcome.overlayFallback) {
          options.onEvent?.({ type: 'plugin-skipped', spaceId: request.spaceId, detail: `${outcome.id}:bundle-registration-failed` })
        }
      }
      // 已以官方 bundle 登记（含停用保留安装）的受管插件不写入 runtime overlay，避免重复加载；
      // 仅登记失败且未禁用的受管插件回退到 overlay（不伪造官方已安装列表）。
      const overlayRows = disableAll
        ? []
        : runtimeRows.filter((row) => {
            const managedCandidate = managedIds.has(row.id) && row.packageName !== null
            if (!managedCandidate) return true
            const outcome = outcomeById.get(row.id)
            if (outcome === undefined) return !disabledSet.has(row.id)
            return outcome.overlayFallback
          })

      const patches: string[] = []
      for (const patch of basePatches) {
        if (!existsSync(patch)) throw new Error(`PNP_NATIVE_BASE_PATCH_MISSING: ${patch}`)
        patches.push(patch)
      }
      if (overlayRows.length > 0) {
        const runtimeDir = join(request.workbench, '.runtime')
        mkdirSync(runtimeDir, { recursive: true })
        const overlayPath = join(runtimeDir, 'plugins.patch.yml')
        writeFileSync(overlayPath, renderPluginOverlay(overlayRows), { encoding: 'utf8', mode: 0o600 })
        patches.push(overlayPath)
        for (const row of overlayRows) {
          options.onEvent?.({ type: 'plugin-overlay', spaceId: request.spaceId, detail: row.id })
        }
      }
      for (const extra of options.extraPatches ?? []) {
        const resolved = resolve(repoRoot, extra)
        if (!existsSync(resolved)) throw new Error(`PNP_NATIVE_EXTRA_PATCH_MISSING: ${resolved}`)
        patches.push(resolved)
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
          NO996_SPACE_ID: request.spaceId,
          NO996_WORKBENCH_DATA_ROOT: request.workbench,
          // 与旧工作台数据根等价：request.workbench 下直接包含 MyBrain/ 与 workbench/，
          // 迁移旧记忆时只复制数据、不改变正式库身份或内部布局。
          WORKBENCH_MEMORY_DATA_ROOT: request.workbench,
          WORKBENCH_DATA_ROOT: request.workbench,
          ...extraEnv,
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
