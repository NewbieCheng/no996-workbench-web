/**
 * 不加班超级工作台 · Space 管理边界（SPACE-S1 + P3 多空间控制面）。
 *
 * Space 是一组私有运行目录（独立 DSH_HOME、workspace、workbench、state）的逻辑名称；
 * 它不是官方 Workspace，也不是业务项目。此契约不含真实启动实现，不向浏览器返回磁盘路径或凭证。
 *
 * 控制面（server/control）只做空间管理、受控入口和窗口绑定，不代理官方 Host 的
 * /api、WebSocket、聊天或模型请求；浏览器直接跳到目标空间官方 Host 自己的 origin。
 * 授权入口 URL（含一次性码）只在 activate 的本次响应里返回，不进入持久化、日志或列表摘要。
 */

export type SpaceId = string
export type SpaceState = 'stopped' | 'starting' | 'ready' | 'draining' | 'error'

export type SpaceActivityStatus = 'known' | 'unknown'

export interface SpaceActivitySourceState {
  readonly available: boolean
  readonly count: number | null
  readonly reason?: string
}

/**
 * 自有工作台插件（按空间策略可停用的完整 id 集合）。
 * 与 server/workbench-app/adapter.ts 的 DEFAULT_WORKBENCH_PLUGINS[].id 一一对应；
 * 受管 bundle（memory / knowledge / team-presets）与 runtime overlay（brand / business）都以此为准。
 */
export const WORKBENCH_PLUGIN_POLICY_IDS = Object.freeze([
  'no996-workbench-brand',
  'no996-workbench-memory',
  'no996-workbench-knowledge',
  'no996-workbench-business',
  'no996-workbench-team-presets',
  'no996-codex-subscription',
  'no996-video-editor',
] as const)

export type WorkbenchPluginPolicyId = (typeof WORKBENCH_PLUGIN_POLICY_IDS)[number]

/** 兼容包名写法（`@no996/workbench-brand` 等）到 row id 的别名。 */
const WORKBENCH_PLUGIN_POLICY_ALIASES: Readonly<Record<string, WorkbenchPluginPolicyId>> = Object.freeze({
  '@no996/workbench-brand': 'no996-workbench-brand',
  '@no996/workbench-memory': 'no996-workbench-memory',
  '@no996/workbench-knowledge': 'no996-workbench-knowledge',
  '@no996/workbench-business': 'no996-workbench-business',
  '@no996/workbench-team-presets': 'no996-workbench-team-presets',
  'dsh-codex-subscription': 'no996-codex-subscription',
  '@newbiecheng/dsh-no996-editor': 'no996-video-editor',
})

export type DisabledPluginsNormalization =
  | { readonly ok: true; readonly value: readonly WorkbenchPluginPolicyId[] }
  | { readonly ok: false; readonly message: string }

/**
 * 校验并规范化按空间停用的自有插件 id 列表：
 * - 接受 canonical row id 或对应包名别名，统一存 canonical row id；
 * - 去重，并按 WORKBENCH_PLUGIN_POLICY_IDS 的固定顺序返回；
 * - 未知 id / 非字符串 / 过多条目返回明确错误（不静默丢弃）。
 */
export function normalizeDisabledPlugins(input: unknown): DisabledPluginsNormalization {
  if (!Array.isArray(input)) {
    return { ok: false, message: 'disabledPlugins 必须为插件 id 字符串数组。' }
  }
  if (input.length > WORKBENCH_PLUGIN_POLICY_IDS.length * 4) {
    return { ok: false, message: 'disabledPlugins 条目过多，只允许自有工作台插件 id。' }
  }
  const selected = new Set<WorkbenchPluginPolicyId>()
  for (const item of input) {
    if (typeof item !== 'string') {
      return { ok: false, message: 'disabledPlugins 的每一项都必须为字符串。' }
    }
    const key = item.trim()
    const canonical = (WORKBENCH_PLUGIN_POLICY_IDS as readonly string[]).includes(key)
      ? key as WorkbenchPluginPolicyId
      : WORKBENCH_PLUGIN_POLICY_ALIASES[key]
    if (canonical === undefined) {
      const display = key.length > 80 ? `${key.slice(0, 77)}…` : key
      return { ok: false, message: `未知的自有插件 id：${display === '' ? '（空）' : display}。仅支持 ${WORKBENCH_PLUGIN_POLICY_IDS.join('、')}。` }
    }
    selected.add(canonical)
  }
  return { ok: true, value: WORKBENCH_PLUGIN_POLICY_IDS.filter((id) => selected.has(id)) }
}

export type SpaceErrorCode =
  | 'SPACE_INVALID_ID'
  | 'SPACE_ALREADY_EXISTS'
  | 'SPACE_NOT_FOUND'
  | 'SPACE_LOCKED'
  | 'SPACE_START_FAILED'
  | 'SPACE_STOP_FAILED'
  | 'SPACE_LIMIT_REACHED'
  | 'SPACE_REGISTRY_FAILED'
  /** 空间已被解除挂载，不能启动/绑定；数据仍在磁盘上。 */
  | 'SPACE_NOT_MOUNTED'
  /** 只剩最后一个挂载空间，禁止再解除挂载。 */
  | 'SPACE_LAST_MOUNT'
  /** 实例仍有租约/运行中，或解除挂载前未停止。 */
  | 'SPACE_IN_USE'
  /** 注入的活动状态显示仍有活跃任务或待审批交互。 */
  | 'SPACE_BUSY'
  /** 重新挂载时目录缺失、被替换为链接或目录归属不可信。 */
  | 'SPACE_DIRECTORY_INVALID'
  /** 显式停止后，原窗口绑定随之失效。 */
  | 'SPACE_STOPPED'
  /** 按空间插件策略包含未知 id、非字符串或非数组。 */
  | 'SPACE_INVALID_PLUGIN_POLICY'

export interface SpaceFailure {
  readonly code: SpaceErrorCode
  readonly message: string
}

const SPACE_START_FAILURE_SYMBOL = Symbol.for('no996.space.startFailure')

/**
 * 构造可由运行时工厂抛出的“可安全展示”的启动失败。
 * SpaceManager 只透传带此标记的 code/message；普通异常仍收敛为通用启动失败，
 * 避免把内部路径、命令输出或凭据带到控制面/浏览器。
 */
export function createSpaceStartFailure(failure: SpaceFailure): Error {
  const error = new Error(failure.message)
  Object.defineProperty(error, SPACE_START_FAILURE_SYMBOL, {
    value: { code: failure.code, message: failure.message },
    enumerable: false,
    writable: false,
    configurable: false,
  })
  return error
}

/** 读取运行时工厂抛出的脱敏启动失败；未标记或格式异常时返回 null。 */
export function readSpaceStartFailure(error: unknown): SpaceFailure | null {
  if (error === null || typeof error !== 'object') return null
  const raw = (error as Record<PropertyKey, unknown>)[SPACE_START_FAILURE_SYMBOL]
  if (raw === null || typeof raw !== 'object') return null
  const candidate = raw as { code?: unknown; message?: unknown }
  if (typeof candidate.code !== 'string' || !/^SPACE_[A-Z_]+$/.test(candidate.code)) return null
  if (typeof candidate.message !== 'string' || candidate.message.length === 0 || candidate.message.length > 600) return null
  return { code: candidate.code as SpaceErrorCode, message: candidate.message }
}

/** 仅后端持有；前端与日志不得原样返回。 */
export interface SpaceRuntimePaths {
  readonly spaceDir: string
  readonly dshHome: string
  readonly workspace: string
  readonly workbench: string
  readonly state: string
}

/** 可以交给受信同源页面的脱敏投影（不含磁盘路径、令牌或认证入口 URL）。 */
export interface SpaceSummary {
  readonly id: SpaceId
  readonly label: string
  readonly state: SpaceState
  readonly revision: number
  readonly createdAt: string
  readonly updatedAt: string
  readonly lastError: SpaceFailure | null
  /** 是否挂载到本地入口；解除挂载保留数据，默认挂载。旧注册表缺省视为 true。 */
  readonly mounted: boolean
  /**
   * 官方 Host 绑定的 loopback 地址。默认同一 `127.0.0.1` + 每空间独立端口（不同 port = 不同
   * authority/origin；官方按 authority 命名 Cookie，浏览器 origin 含 port）；`per-space-ip`
   * 实验模式才会分配 127.0.0.2、127.0.0.3…。真实浏览器 Cookie 隔离待联调复验。
   */
  readonly loopbackHost: string
  /**
   * 按空间停用的自有工作台插件 id（canonical row id，已去重排序）。
   * 旧注册表缺省为空数组；全局 disabledPlugins / disableAllPlugins 仍优先于本字段。
   */
  readonly disabledPlugins: readonly WorkbenchPluginPolicyId[]
}

/** 官方 Host 实际监听的 loopback 端点；不含任何凭据。 */
export interface SpaceEndpoint {
  readonly host: string
  readonly port: number
  readonly origin: string
}

/** 注入的活跃任务 / 待审批状态；任一大于 0 即不允许自动回收或显式停止。 */
export interface SpaceActivity {
  readonly activeTasks: number
  readonly pendingApprovals: number
  /** Extended V2 fields are optional so existing probes remain source-compatible. */
  readonly status?: SpaceActivityStatus
  readonly pluginTasks?: number
  readonly sampledAt?: string | null
  readonly sources?: {
    readonly native: SpaceActivitySourceState
    readonly approvals: SpaceActivitySourceState
    readonly plugins: SpaceActivitySourceState
  }
  readonly reasons?: readonly string[]
}

export type SpaceActivityProbe = (spaceId: SpaceId) => SpaceActivity | Promise<SpaceActivity>

export interface SpaceRetainInfo {
  readonly activeTasks: number
  readonly pendingApprovals: number
  readonly status?: SpaceActivityStatus
  readonly pluginTasks?: number
  readonly reasons?: readonly string[]
}

/** 脱敏实例状态；只暴露给控制面后端与测试，不含目录、令牌、认证 URL。 */
export interface SpaceInstanceInfo {
  readonly spaceId: SpaceId
  readonly state: SpaceState
  readonly mounted: boolean
  readonly loopbackHost: string
  readonly running: boolean
  readonly starting: boolean
  readonly endpoint: SpaceEndpoint | null
  readonly pid: number | null
  readonly startedAt: string | null
  readonly leaseCount: number
  readonly activity: SpaceActivity
  readonly retainReasons: readonly string[]
}

export interface SpaceInstance {
  /** 幂等关闭，不得递归回调 manager。 */
  close(): Promise<void>
  /** 官方 Host 监听的 loopback 端点（脱敏）；控制面跳转与实例状态需要。 */
  readonly endpoint?: SpaceEndpoint
  /** 可选脱敏进程信息。 */
  readonly pid?: number
  /** 可选 ISO 时间。 */
  readonly startedAt?: string
  /**
   * 可选：官方 Host 运行时自己签发带认证入口（如只读内存中的 loginUrl，token 可在 query）。
   * 控制面只在 activate 响应中返回它，不持久化、不写日志、不进公开摘要。
   * 一次性/短时 token 的复用或重签语义由原生启动层保证。
   */
  issueEntry?(context: { readonly windowId: string; readonly epoch: number }): Promise<ControlEntryGrant> | ControlEntryGrant
}

export interface SpaceStartRequest {
readonly spaceId: SpaceId
/** Human-facing space label for read-only in-space context (never credentials). */
readonly label?: string
/**
 * 本空间持久化策略中停用的自有插件 id（已规范化）。实际有效禁用集合还会并上
 * 进程级 disabledPlugins / disableAllPlugins；仅影响本次启动装配，不热卸载。
 */
readonly disabledPlugins?: readonly string[]
readonly dshHome: string
  readonly workspace: string
  readonly workbench: string
  readonly state: string
  readonly signal: AbortSignal
  /**
   * SpaceManager 分配的 loopback 地址（默认 127.0.0.1，配合独立端口 authority；per-space-ip
   * 模式为独占 127/8 地址），官方 Host 应绑定到它，端口由官方 Host 自行选择（0=系统分配）。
   */
  readonly loopbackHost?: string
}

export interface SpaceRuntimeFactory {
  start(request: SpaceStartRequest): Promise<SpaceInstance>
}

export interface SpaceLease {
  readonly space: SpaceSummary
  release(): Promise<void>
}

export interface SpaceManagerOptions {
  /** 明确的数据根；禁止回落到桌面个人目录。 */
  readonly rootDir: string
  readonly runtimeFactory: SpaceRuntimeFactory
  readonly now?: () => Date
  readonly idFactory?: () => string
  readonly idleTtlMs?: number
  readonly maxActive?: number
  readonly lockTimeoutMs?: number
  readonly pidIsAlive?: (pid: number) => boolean
  /** 注入活跃任务/待审批状态；任一 > 0 时禁止自动回收、显式停止与解除挂载。 */
  readonly activityProbe?: SpaceActivityProbe
  /** Bound a probe call; timeout is treated as unknown/busy, never as zero. */
  readonly activityProbeTimeoutMs?: number
  /**
   * 回环地址模式：默认 `same-host`（所有空间 127.0.0.1 + 独立端口 authority；避开控制面→
   * 127.0.0.x 跨站导航被官方 Client 信任栅栏 403）；`per-space-ip` 为显式实验模式。
   */
  readonly loopbackHostMode?: 'same-host' | 'per-space-ip'
}

export type SpaceResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: SpaceFailure }

export interface SpaceManager {
  create(input: { readonly label: string; readonly id?: SpaceId }): Promise<SpaceResult<SpaceSummary>>
  list(): Promise<SpaceResult<readonly SpaceSummary[]>>
  get(spaceId: SpaceId): Promise<SpaceResult<SpaceSummary>>
  /** 取得引用租约；相同空间的并发请求共用一个启动过程与运行时。 */
  acquire(spaceId: SpaceId): Promise<SpaceResult<SpaceLease>>
  /** 解除挂载：保留数据与目录；最后一个挂载、实例运行中、有租约或活动任务时拒绝。 */
  unmount(spaceId: SpaceId): Promise<SpaceResult<SpaceSummary>>
  /** 重新挂载：核验目录归属（非链接、真实目录）与写锁；不自动启动实例。 */
  mount(spaceId: SpaceId): Promise<SpaceResult<SpaceSummary>>
  /** 显式停止（用户操作，不是自动回收）；有活跃任务/待审批或启动中拒绝。 */
  stop(spaceId: SpaceId): Promise<SpaceResult<SpaceSummary>>
  /** 重新评估无租约实例的闲置回收；活动状态清除后可调用。返回最新摘要。 */
  refresh(spaceId?: SpaceId): Promise<SpaceResult<readonly SpaceSummary[]>>
  /** 脱敏实例状态（运行、端点、活动任务、保留原因）。 */
  inspect(spaceId: SpaceId): Promise<SpaceResult<SpaceInstanceInfo>>
  /**
   * 原子更新并持久化按空间插件策略（只允许自有插件 canonical id / 包名别名）。
   * 不热卸载、不自动重启正在运行的 Host；若修改时实例运行/启动中则返回 restartRequired=true。
   */
  updatePluginPolicy(spaceId: SpaceId, input: SpacePluginPolicyUpdateInput): Promise<SpaceResult<SpacePluginPolicyValue>>
  /**
   * 通过运行中官方 Host 实例签发本窗口的认证入口；等价于把实例的 issueEntry 适配成
   * SpaceEntryLauncher 的默认实现。返回的 URL 含一次性凭据，调用方不得记录或持久化。
   */
  issueEntry(spaceId: SpaceId, context: { readonly windowId: string; readonly epoch: number }): Promise<SpaceResult<ControlEntryGrant>>
  /** 清理本进程拥有的定时器与实例；不删除空间目录。 */
  shutdown(): Promise<void>
}

export interface SpacePluginPolicyUpdateInput {
  /** 本空间停用的插件 id 列表；重复项去重，未知 id 返回 SPACE_INVALID_PLUGIN_POLICY。 */
  readonly disabledPlugins: readonly string[]
}

export interface SpacePluginPolicyValue {
  readonly space: SpaceSummary
  readonly disabledPlugins: readonly WorkbenchPluginPolicyId[]
  /** true 表示已有实例运行/启动中，新策略仅对下次启动（含 stop→start）生效。 */
  readonly restartRequired: boolean
}

/* -------------------------------------------------------------------------- */
/* 控制面（/local/v1）与窗口绑定契约                                             */
/* -------------------------------------------------------------------------- */

export type ControlErrorCode =
  | 'CONTROL_UNAUTHORIZED'
  | 'CONTROL_ORIGIN_DENIED'
  | 'CONTROL_INVALID_INPUT'
  | 'CONTROL_NOT_FOUND'
  | 'CONTROL_METHOD_NOT_ALLOWED'
  | 'CONTROL_PAYLOAD_TOO_LARGE'
  | 'CONTROL_STALE_EPOCH'
  | 'CONTROL_WINDOW_NOT_FOUND'
  | 'CONTROL_ENTRY_FAILED'
  | 'CONTROL_INTERNAL'
  | 'CONTROL_UNSUPPORTED'
  | SpaceErrorCode

export interface ControlFailure {
  readonly code: ControlErrorCode
  readonly message: string
}

export interface ControlEntryGrant {
  /** 官方 Host 自己的带认证入口（绝对 URL，授权放 fragment）；只在本次激活响应返回。 */
  readonly url: string
  readonly expiresAt: string | null
}

/** 控制面调用注入的官方 Host 启动器来签发入口；不代理、不保管官方登录凭据。 */
export interface SpaceEntryRequest {
  readonly spaceId: SpaceId
  readonly windowId: string
  readonly epoch: number
  readonly endpoint: SpaceEndpoint
  readonly pid: number | null
}

export interface SpaceEntryLauncher {
  /**
   * 为目标空间官方 Host 签发一次性/短时认证入口。实现由原生启动层提供；
   * 返回的 URL 必须在 request.endpoint.origin 下，不得落到控制面 origin。
   */
  issueEntry(request: SpaceEntryRequest): Promise<ControlEntryGrant> | ControlEntryGrant
}

/** 绑定状态：selecting=尚未选择；bound=有活动绑定；safe-selection=切换失败或已停止后的安全选择页。 */
export type WindowBindingStatus = 'selecting' | 'bound' | 'safe-selection'

/** 单窗口到单个空间的绑定；windowId + epoch 只用于关联与拒绝迟到操作，不替代官方授权。 */
export interface SpaceWindowBinding {
  readonly windowId: string
  readonly spaceId: SpaceId
  readonly epoch: number
  readonly workspaceRef: string | null
  readonly sessionId: string | null
  readonly boundAt: string
  readonly updatedAt: string
}

export interface SpaceWindowView {
  readonly windowId: string
  /** 窗口级代次；每次激活/切换/失败递增，旧代次操作必须被拒绝。 */
  readonly epoch: number
  readonly status: WindowBindingStatus
  readonly active: SpaceWindowBinding | null
  /** 切走后保留的绑定（同一窗口可回切）；不含认证 URL。 */
  readonly retained: readonly SpaceWindowBinding[]
  readonly lastError: SpaceFailure | null
  readonly updatedAt: string
}

/** 控制面列表/详情里的空间投影；instance 为脱敏状态，不含路径/凭据。 */
export interface SpaceView {
  readonly summary: SpaceSummary
  readonly instance: SpaceInstanceInfo
  /** 当前绑定到该空间的活动/保留窗口关联（不含工作区路径、登录 URL、令牌）。 */
  readonly windows: readonly {
    readonly windowId: string
    readonly epoch: number
    readonly status: 'active' | 'retained'
    readonly workspaceRef: string | null
    readonly sessionId: string | null
  }[]
}

export interface ControlWindowRegisterInput {
  readonly windowId?: string
}

export interface ControlActivateInput {
  readonly spaceId: SpaceId
  readonly windowId: string
  /** 调用方看到的窗口当前代次；与服务端不一致时拒绝（拒绝迟到/旧 epoch 切换）。 */
  readonly expectedEpoch: number
  readonly workspaceRef?: string | null
  readonly sessionId?: string | null
}

export interface ControlActivateValue {
  readonly window: SpaceWindowView
  readonly binding: SpaceWindowBinding
  readonly entry: ControlEntryGrant
}

export interface ControlFailedOutcome {
  readonly ok: false
  readonly error: ControlFailure
  readonly window?: SpaceWindowView
}

export type ControlResult<T> = { readonly ok: true; readonly value: T } | ControlFailedOutcome

export interface ControlBindingUpdateInput {
  readonly epoch: number
  readonly workspaceRef?: string | null
  readonly sessionId?: string | null
}

export interface ControlSpaceListValue {
  readonly spaces: readonly SpaceView[]
}

export interface ControlSpaceValue {
  readonly space: SpaceView
}

export interface ControlSpacePolicyValue {
  readonly space: SpaceView
  readonly disabledPlugins: readonly WorkbenchPluginPolicyId[]
  /** true 表示空间正在运行/启动，需重启该空间后策略才生效（不会自动重启/热卸载）。 */
  readonly restartRequired: boolean
}

export interface ControlWindowValue {
  readonly window: SpaceWindowView
}

export interface ControlBindingValue {
  readonly window: SpaceWindowView
  readonly binding: SpaceWindowBinding
}

export interface ControlSessionValue {
  readonly accessToken: string
  readonly expiresAt: string
}
