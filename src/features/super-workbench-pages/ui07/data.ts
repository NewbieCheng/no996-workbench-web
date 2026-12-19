/**
 * UI-07 系统五视图的离线示例数据。
 *
 * 全部内容都是界面示例（sample: true 语义），不读取本机配置、个人偏好、插件目录、
 * 模型服务或调度任务；页面只使用这里的数据与外壳注入的只读 props。
 */

/* ------------------------------ 偏好设置 ------------------------------ */

export type PreferenceLanguage = 'zh-CN' | 'system'
export type PreferenceDensity = 'comfortable' | 'compact'
export type PreferenceFontScale = 'standard' | 'large'

export interface DisplayPreferences {
  readonly language: PreferenceLanguage
  readonly density: PreferenceDensity
  readonly fontScale: PreferenceFontScale
  readonly reduceMotion: boolean
  readonly keepDraft: boolean
}

export const DEFAULT_PREFERENCES: DisplayPreferences = {
  language: 'zh-CN',
  density: 'comfortable',
  fontScale: 'standard',
  reduceMotion: false,
  keepDraft: true,
}

/** 故意包含未知、损坏字段的本地示例输入，仅用于演示偏好归一化回退，不来自真实存储。 */
export const DAMAGED_PREFERENCE_SAMPLE: unknown = {
  language: 'xx-unknown',
  density: 'ultra-dense',
  fontScale: 'gigantic',
  reduceMotion: 'yes',
  keepDraft: true,
  unknownField: 'ignored',
}

export const PREFERENCE_OPTIONS = {
  language: [
    { value: 'zh-CN', label: '简体中文' },
    { value: 'system', label: '跟随系统' },
  ],
  density: [
    { value: 'comfortable', label: '舒适' },
    { value: 'compact', label: '紧凑' },
  ],
  fontScale: [
    { value: 'standard', label: '标准' },
    { value: 'large', label: '偏大' },
  ],
} as const satisfies {
  readonly [K in 'language' | 'density' | 'fontScale']: readonly {
    readonly value: DisplayPreferences[K]
    readonly label: string
  }[]
}

export const PREFERENCE_FIELD_KEYS = ['language', 'density', 'fontScale', 'reduceMotion', 'keepDraft'] as const

/* ------------------------------ 模型与服务 ------------------------------ */

export type ModelCapability = 'text' | 'image' | 'audio'
export type ModelTone = 'accent' | 'ok' | 'warn' | 'muted'

export interface ModelCapabilityMeta {
  readonly id: ModelCapability
  readonly label: string
  readonly eyebrow: string
  readonly description: string
}

export const MODEL_CAPABILITIES: readonly ModelCapabilityMeta[] = [
  {
    id: 'text',
    label: '文本与编排',
    eyebrow: '对话、分析与任务分派',
    description: '负责对话、分析与任务分派；文本、识图与编排首选 dsh-opencode-go · deepseek-v4.1-flash，只有能力不足时才说明原因并明确选择替代项。',
  },
  {
    id: 'image',
    label: '图片生成',
    eyebrow: '主图、海报与详情画面',
    description: '图片模型与文本模型独立配置，任务只沿用已配置的图片偏好；不会用聊天文本模型代替图片生成。',
  },
  {
    id: 'audio',
    label: '音频与语音',
    eyebrow: '配音工坊与数字人口播',
    description: '用于配音工坊与数字人。当前示例环境没有可用音频服务，不会静默切换或假装已合成语音。',
  },
] as const

export interface ModelService {
  readonly id: string
  readonly capability: ModelCapability
  readonly name: string
  readonly provider: string
  readonly modelId: string
  readonly summary: string
  readonly traits: readonly string[]
  readonly stateLabel: string
  readonly tone: ModelTone
  readonly constraint: string
}

export const MODEL_SERVICES: readonly ModelService[] = [
  {
    id: 'text-opencode',
    capability: 'text',
    name: 'OpenCode Go · 文本首选',
    provider: 'dsh-opencode-go（示例）',
    modelId: 'deepseek-v4.1-flash',
    summary: '日常对话、内容策划与编排的首选示例配置。',
    traits: ['文本对话', '任务编排', '识图'],
    stateLabel: '示例偏好',
    tone: 'accent',
    constraint: '仅示例展示，未读取真实 provider 配置、授权或额度，也不会发起模型请求。',
  },
  {
    id: 'text-codex',
    capability: 'text',
    name: 'Codex 订阅 · 备用示例',
    provider: 'openai-codex（示例）',
    modelId: 'codex-subscription',
    summary: '仅在首选能力不足并明确说明替代原因时使用的备用示例。',
    traits: ['文本对话', '长上下文'],
    stateLabel: '备用 · 未选择',
    tone: 'muted',
    constraint: '不会静默切换为备用服务；当前选择只改变界面示例状态。',
  },
  {
    id: 'text-unconfigured',
    capability: 'text',
    name: '未配置文本服务',
    provider: '—',
    modelId: '未配置',
    summary: '未配置时直接提示原因，不自动切换到其他模型。',
    traits: ['空态示例'],
    stateLabel: '未配置 · 示例',
    tone: 'warn',
    constraint: '选择此项只演示未配置空态，不会清除任何真实配置。',
  },
  {
    id: 'image-preference',
    capability: 'image',
    name: '沿用图片偏好（示例）',
    provider: '已配置的图片偏好（示例）',
    modelId: '图片模型',
    summary: '图片任务独立于文本模型，按已配置的图片偏好单独选择。',
    traits: ['主图', '海报', '详情画面'],
    stateLabel: '示例偏好',
    tone: 'accent',
    constraint: '当前离线预览不调用任何图片工具，也不展示生成样张或真实回执。',
  },
  {
    id: 'image-tool',
    capability: 'image',
    name: 'Codex 图片生成（示例入口）',
    provider: 'openai-codex / codex_image_generate（示例）',
    modelId: '图片生成工具',
    summary: '仅示意图片工具入口；真实调用需要另行授权并核对工具回执与附件。',
    traits: ['工具调用', '需核对回执'],
    stateLabel: '待接入 · 示例',
    tone: 'muted',
    constraint: '未连接 SDK 时不会真实生成图片，也不会把占位文字当作图片结果。',
  },
  {
    id: 'image-unconfigured',
    capability: 'image',
    name: '未配置图片偏好',
    provider: '—',
    modelId: '未配置',
    summary: '没有可用图片偏好时显示缺失原因，不用文本模型替代。',
    traits: ['空态示例'],
    stateLabel: '未配置 · 示例',
    tone: 'warn',
    constraint: '选择此项只演示空态，不会清除任何真实配置。',
  },
  {
    id: 'audio-unconfigured',
    capability: 'audio',
    name: '未配置音频服务',
    provider: '—',
    modelId: '未配置',
    summary: '当前示例环境下没有可用的语音合成服务。',
    traits: ['空态示例'],
    stateLabel: '未配置 · 示例',
    tone: 'warn',
    constraint: '配音工坊与数字人在此状态下不会合成语音，也不会自动换用其他服务。',
  },
  {
    id: 'audio-voice-sample',
    capability: 'audio',
    name: '示例音色服务',
    provider: '待配置的音频提供方（示例）',
    modelId: 'voice-sample',
    summary: '仅作为接入后选择音色与语速的位置示意。',
    traits: ['语音合成', '音色选择'],
    stateLabel: '仅位置示意',
    tone: 'muted',
    constraint: '示例占位，不代表已接入任何音频模型或音色库。',
  },
] as const

export interface ModelSelection {
  readonly text: string
  readonly image: string
  readonly audio: string
}

export const DEFAULT_MODEL_SELECTION: ModelSelection = {
  text: 'text-opencode',
  image: 'image-preference',
  audio: 'audio-unconfigured',
}

/* ------------------------------ 权限审批 ------------------------------ */

export type PermissionLevel = 'ask' | 'allow' | 'block'

export interface PermissionOption {
  readonly value: PermissionLevel
  readonly label: string
  readonly hint: string
}

export const PERMISSION_LEVELS = ['ask', 'allow', 'block'] as const satisfies readonly PermissionLevel[]

export const PERMISSION_OPTIONS: readonly PermissionOption[] = [
  { value: 'ask', label: '每次询问', hint: '每次调用前都请求你确认，不自动放行。' },
  { value: 'allow', label: '按规则允许', hint: '在已授权范围内直接执行，超出范围仍应询问（示例）。' },
  { value: 'block', label: '禁止', hint: '直接拒绝此类工具调用，并说明被拒绝的原因。' },
] as const

export interface PermissionRule {
  readonly id: string
  readonly name: string
  readonly summary: string
  readonly detail: string
  readonly impact: string
  readonly defaultLevel: PermissionLevel
}

export const PERMISSION_RULES: readonly PermissionRule[] = [
  {
    id: 'file-access',
    name: '文件访问',
    summary: '在当前工作区内读取或写入文件',
    detail: '读取或修改工作区文件前，按规则决定是询问、在已授权范围内允许，还是禁止。',
    impact: '允许后可在当前工作区内执行文件读写；不会越过工作区选择，也不等同于业务审核通过。',
    defaultLevel: 'ask',
  },
  {
    id: 'run-command',
    name: '运行命令',
    summary: '执行本地命令前查看内容和影响范围',
    detail: '本地命令通常影响面更大，默认每次执行前说明命令内容、目录与影响范围。',
    impact: '即使允许，也应保留命令说明与回执；示例页面不会执行任何命令。',
    defaultLevel: 'ask',
  },
  {
    id: 'plugin-permission',
    name: '插件权限',
    summary: '逐项查看扩展申请的能力，安装前确认',
    detail: '插件安装或启用前核对来源、兼容性与申请的权限，不静默授予未说明的权限。',
    impact: '插件能力只应读取显式授权的范围；真实安装需另行确认，本页不安装任何插件。',
    defaultLevel: 'ask',
  },
  {
    id: 'network-access',
    name: '网络访问',
    summary: '外部请求与网页读取前的授权规则',
    detail: '任何外部请求都应说明目标与用途，不把工作区内容发往未授权地址。',
    impact: '离线预览不会发起网络请求；这里的切换只改变界面示例状态。',
    defaultLevel: 'ask',
  },
] as const

/* ------------------------------ 插件管理 ------------------------------ */

export type PluginStatus = 'enabled' | 'disabled' | 'available'
export type PluginTone = 'ok' | 'neutral' | 'accent'

export const PLUGIN_STATUS_META: Readonly<Record<PluginStatus, { readonly label: string; readonly tone: PluginTone }>> = {
  enabled: { label: '已启用 · 示例', tone: 'ok' },
  disabled: { label: '已停用 · 示例', tone: 'neutral' },
  available: { label: '可安装 · 示例', tone: 'accent' },
}

export interface PluginInfo {
  readonly id: string
  readonly name: string
  readonly summary: string
  readonly source: string
  readonly version: string
  readonly compatibility: string
  readonly compatible: boolean
  readonly permissions: readonly string[]
  readonly scopeNote: string
  readonly status: PluginStatus
}

export const SAMPLE_PLUGINS: readonly PluginInfo[] = [
  {
    id: 'zhiyuan-collect',
    name: '知源采集',
    summary: '为创作工具提供素材采集入口。',
    source: '本地示例包（未读取真实来源）',
    version: '0.4.2 示例',
    compatibility: '兼容 DSH 0.3.0-rc.4（示例核验）',
    compatible: true,
    permissions: ['素材读取', '扩展通信'],
    scopeNote: '当前独立工作台 · 示例',
    status: 'enabled',
  },
  {
    id: 'memory-connector',
    name: '记忆连接器',
    summary: '连接工作台自有记忆引擎，只读取授权范围内的记忆。',
    source: '工作区共享示例包',
    version: '0.3.0 示例',
    compatibility: '兼容 DSH 0.3.0-rc.4（示例核验）',
    compatible: true,
    permissions: ['读取授权范围内的记忆', '不写入正式库'],
    scopeNote: '当前独立工作台 · 示例',
    status: 'disabled',
  },
  {
    id: 'model-provider',
    name: '模型提供方',
    summary: '为不同任务提供模型选择入口。',
    source: '示例市场（离线占位）',
    version: '0.2.1 示例',
    compatibility: '兼容 DSH 0.3.0-rc.4（示例核验）',
    compatible: true,
    permissions: ['网络访问（示例）', '模型调用（示例）'],
    scopeNote: '当前独立工作台 · 示例',
    status: 'available',
  },
] as const

export type InstallSourceKind = 'local' | 'shared' | 'market'

export const INSTALL_SOURCE_LABELS: Readonly<Record<InstallSourceKind, string>> = {
  local: '本地插件包',
  shared: '工作区共享包',
  market: '示例市场',
}

export interface PluginPackageSample {
  readonly id: string
  readonly name: string
  readonly sourceKind: InstallSourceKind
  readonly sourceLabel: string
  readonly version: string
  readonly compatibility: string
  readonly compatible: boolean
  readonly issues: readonly string[]
  readonly permissions: readonly string[]
  readonly scopeNote: string
  readonly note: string
}

export const PLUGIN_PACKAGES: readonly PluginPackageSample[] = [
  {
    id: 'pkg-topic-export',
    name: '选题清单导出（示例包）',
    sourceKind: 'local',
    sourceLabel: '本地示例来源 · 不读取真实文件',
    version: '0.1.0 示例',
    compatibility: '兼容 DSH 0.3.0-rc.4（示例核验）',
    compatible: true,
    issues: [],
    permissions: ['读取当前任务清单（示例）', '写入导出文件（示例）'],
    scopeNote: '当前独立工作台 · 示例',
    note: '仅展示安装前核对流程，不会读取本地文件、解压或执行包内脚本。',
  },
  {
    id: 'pkg-legacy-bridge',
    name: '旧版桥接器（示例包）',
    sourceKind: 'local',
    sourceLabel: '本地示例来源 · 不读取真实文件',
    version: '0.0.9 示例',
    compatibility: '不兼容：要求旧运行时版本（示例）',
    compatible: false,
    issues: ['要求旧运行时版本，与当前 DSH 0.3.0-rc.4 不匹配', '申请了未说明用途的网络访问权限'],
    permissions: ['网络访问（未说明用途）', '旧运行时代码'],
    scopeNote: '无法确认作用范围 · 示例',
    note: '用于展示兼容性检查失败时的阻断状态，不会安装或启用。',
  },
  {
    id: 'pkg-poster-helper',
    name: '海报尺寸助手（示例包）',
    sourceKind: 'shared',
    sourceLabel: '工作区共享示例来源',
    version: '0.2.0 示例',
    compatibility: '兼容 DSH 0.3.0-rc.4（示例核验）',
    compatible: true,
    issues: [],
    permissions: ['读取模板尺寸（示例）'],
    scopeNote: '当前独立工作台 · 示例',
    note: '共享来源示例，仅用于展示来源核对，不代表真实共享目录或已签名包。',
  },
  {
    id: 'pkg-web-summary',
    name: '网页摘要插件（示例包）',
    sourceKind: 'market',
    sourceLabel: '示例市场 · 离线占位',
    version: '1.0.0 示例',
    compatibility: '兼容 DSH 0.3.0-rc.4（示例核验）',
    compatible: true,
    issues: [],
    permissions: ['网络访问（示例）', '读取当前页面摘要（示例）'],
    scopeNote: '当前独立工作台 · 示例',
    note: '示例市场条目，不会下载、联网或读取浏览器页面。',
  },
] as const

/* ------------------------------ 自动化任务 ------------------------------ */

export type PlanFrequency = 'daily' | 'weekly' | 'monthly'

export interface AutomationPlan {
  readonly id: string
  readonly name: string
  readonly frequency: PlanFrequency
  readonly time: string
  readonly scope: string
  readonly note: string
  readonly enabled: boolean
  readonly example: boolean
}

export const PLAN_FREQUENCIES: readonly { readonly value: PlanFrequency; readonly label: string }[] = [
  { value: 'daily', label: '每天' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' },
] as const

export const SAMPLE_PLANS: readonly AutomationPlan[] = [
  {
    id: 'plan-topics',
    name: '每周选题整理',
    frequency: 'weekly',
    time: '09:30',
    scope: '社媒运营 · 示例',
    note: '示例计划：汇总本周选题方向，供人工确认。',
    enabled: false,
    example: true,
  },
  {
    id: 'plan-preflight',
    name: '上新前检查',
    frequency: 'daily',
    time: '18:00',
    scope: '品牌审核 · 示例',
    note: '示例计划：上架前一天提醒核对上新物料，不自动发送或发布。',
    enabled: false,
    example: true,
  },
] as const
