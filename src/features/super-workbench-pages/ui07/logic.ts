/**
 * UI-07 纯函数：偏好归一化、模型选择、权限规则、插件安装预览流程与自动化草稿校验。
 *
 * 不接触 DOM、网络、存储或定时器；所有函数只返回新的本地界面状态，
 * 不读取真实配置、不调用 SDK、不安装插件、不创建自动化任务。
 */
import {
  DEFAULT_PREFERENCES,
  PERMISSION_RULES,
  PLAN_FREQUENCIES,
  PLUGIN_PACKAGES,
  PLUGIN_STATUS_META,
  type AutomationPlan,
  type DisplayPreferences,
  type ModelCapability,
  type ModelSelection,
  type ModelService,
  type PermissionLevel,
  type PermissionRule,
  type PlanFrequency,
  type PluginInfo,
  type PluginPackageSample,
  type PluginStatus,
} from './data.ts'

/* ------------------------------ 偏好设置 ------------------------------ */

export interface PreferenceNormalization {
  readonly preferences: DisplayPreferences
  /** 输入中存在但无法识别的字段名；缺失字段只回退默认值，不计入损坏项。 */
  readonly repaired: readonly string[]
  /** 被忽略的未知字段名；不参与任何行为。 */
  readonly ignoredUnknown: readonly string[]
}

const LANGUAGE_VALUES = ['zh-CN', 'system'] as const
const DENSITY_VALUES = ['comfortable', 'compact'] as const
const FONT_SCALE_VALUES = ['standard', 'large'] as const
const KNOWN_PREFERENCE_KEYS = new Set(['language', 'density', 'fontScale', 'reduceMotion', 'keepDraft'])

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

/**
 * 把未知输入（可能损坏、非对象、缺字段或含未知字段）归一化为安全默认偏好。
 * 对损坏输入不抛错、不信任未知值，返回回退后的值供页面诚实展示。
 */
export function normalizePreferences(raw: unknown): PreferenceNormalization {
  const isPlain = typeof raw === 'object' && raw !== null && !Array.isArray(raw)
  const source: Record<string, unknown> = isPlain ? (raw as Record<string, unknown>) : {}
  const repaired: string[] = []

  const language = pickEnum(source.language, LANGUAGE_VALUES, DEFAULT_PREFERENCES.language)
  if ('language' in source && source.language !== language) repaired.push('language')

  const density = pickEnum(source.density, DENSITY_VALUES, DEFAULT_PREFERENCES.density)
  if ('density' in source && source.density !== density) repaired.push('density')

  const fontScale = pickEnum(source.fontScale, FONT_SCALE_VALUES, DEFAULT_PREFERENCES.fontScale)
  if ('fontScale' in source && source.fontScale !== fontScale) repaired.push('fontScale')

  const reduceMotion = typeof source.reduceMotion === 'boolean' ? source.reduceMotion : DEFAULT_PREFERENCES.reduceMotion
  if ('reduceMotion' in source && source.reduceMotion !== reduceMotion) repaired.push('reduceMotion')

  const keepDraft = typeof source.keepDraft === 'boolean' ? source.keepDraft : DEFAULT_PREFERENCES.keepDraft
  if ('keepDraft' in source && source.keepDraft !== keepDraft) repaired.push('keepDraft')

  const ignoredUnknown = Object.keys(source).filter((key) => !KNOWN_PREFERENCE_KEYS.has(key)).sort()

  return {
    preferences: { language, density, fontScale, reduceMotion, keepDraft },
    repaired,
    ignoredUnknown,
  }
}

export function preferencesEqual(a: DisplayPreferences, b: DisplayPreferences): boolean {
  return a.language === b.language
    && a.density === b.density
    && a.fontScale === b.fontScale
    && a.reduceMotion === b.reduceMotion
    && a.keepDraft === b.keepDraft
}

/** 根据下拉/分段选项取中文标签；未知值原样返回，供预览摘要显示。 */
export function optionLabel<T extends string>(
  options: readonly { readonly value: T; readonly label: string }[],
  value: T,
): string {
  return options.find((option) => option.value === value)?.label ?? value
}

/* ------------------------------ 模型与服务 ------------------------------ */

export function modelsForCapability(
  services: readonly ModelService[],
  capability: ModelCapability,
): readonly ModelService[] {
  return services.filter((service) => service.capability === capability)
}

/** 当前分类下按选择解析服务；选择缺失或不属于该分类时退回该分类第一项。 */
export function resolveModelService(
  services: readonly ModelService[],
  selection: ModelSelection,
  capability: ModelCapability,
): ModelService | null {
  const id = selection[capability]
  const picked = services.find((service) => service.id === id && service.capability === capability)
  return picked ?? modelsForCapability(services, capability)[0] ?? null
}

/** 只更新指定分类的选择，保留其他分类选择；无效或跨分类 id 返回原引用。 */
export function selectModelService(
  selection: ModelSelection,
  services: readonly ModelService[],
  capability: ModelCapability,
  serviceId: string,
): ModelSelection {
  const target = services.find((service) => service.id === serviceId && service.capability === capability)
  if (!target) return selection
  if (selection[capability] === target.id) return selection
  if (capability === 'text') return { ...selection, text: target.id }
  if (capability === 'image') return { ...selection, image: target.id }
  return { ...selection, audio: target.id }
}

/* ------------------------------ 权限审批 ------------------------------ */

export type PermissionLevels = Readonly<Record<string, PermissionLevel>>

export function defaultPermissionLevels(
  rules: readonly PermissionRule[] = PERMISSION_RULES,
): Record<string, PermissionLevel> {
  const levels: Record<string, PermissionLevel> = {}
  for (const rule of rules) levels[rule.id] = rule.defaultLevel
  return levels
}

/** 仅切换界面里的示例规则；未知规则、未知等级或重复值返回原引用。 */
export function setPermissionLevel(
  levels: PermissionLevels,
  rules: readonly PermissionRule[],
  ruleId: string,
  level: PermissionLevel,
): PermissionLevels {
  const rule = rules.find((item) => item.id === ruleId)
  if (!rule || !rules.some((item) => item.id === ruleId)) return levels
  if (!['ask', 'allow', 'block'].includes(level)) return levels
  if (levels[ruleId] === level) return levels
  return { ...levels, [ruleId]: level }
}

export function permissionLabel(level: PermissionLevel): string {
  if (level === 'allow') return '按规则允许'
  if (level === 'block') return '禁止'
  return '每次询问'
}

export function permissionHint(level: PermissionLevel): string {
  if (level === 'allow') return '示例：在已授权范围内直接执行，超出范围仍应询问。'
  if (level === 'block') return '示例：直接拒绝此类工具调用，并显示被拒绝的原因。'
  return '示例：每次调用前先请求确认，不自动放行。'
}

export function permissionTone(level: PermissionLevel): 'neutral' | 'warn' | 'danger' {
  if (level === 'allow') return 'warn'
  if (level === 'block') return 'danger'
  return 'neutral'
}

export function summarizePermissionLevels(
  rules: readonly PermissionRule[],
  levels: PermissionLevels,
): { readonly total: number; readonly ask: number; readonly allow: number; readonly block: number } {
  const counts = { total: rules.length, ask: 0, allow: 0, block: 0 }
  for (const rule of rules) {
    const level = levels[rule.id] ?? rule.defaultLevel
    if (level === 'allow') counts.allow += 1
    else if (level === 'block') counts.block += 1
    else counts.ask += 1
  }
  return counts
}

/* ------------------------------ 插件管理 ------------------------------ */

export type InstallStage = 'idle' | 'source' | 'review' | 'blocked' | 'result'

export interface InstallFlowState {
  readonly stage: InstallStage
  readonly packageId: string | null
  readonly confirmed: boolean
}

export const INITIAL_INSTALL_STATE: InstallFlowState = { stage: 'idle', packageId: null, confirmed: false }

export function beginInstall(): InstallFlowState {
  return { stage: 'source', packageId: null, confirmed: false }
}

export function cancelInstall(): InstallFlowState {
  return INITIAL_INSTALL_STATE
}

export function backToSource(): InstallFlowState {
  return { stage: 'source', packageId: null, confirmed: false }
}

/** 选择示例包并立即展示示例核对结果：不兼容时进入阻断状态，绝不进入确认。 */
export function chooseInstallPackage(
  state: InstallFlowState,
  packages: readonly PluginPackageSample[],
  packageId: string,
): InstallFlowState {
  if (state.stage !== 'source') return state
  const pkg = packages.find((item) => item.id === packageId)
  if (!pkg) return state
  if (!pkg.compatible) return { stage: 'blocked', packageId: pkg.id, confirmed: false }
  return { stage: 'review', packageId: pkg.id, confirmed: false }
}

export function setInstallConfirmed(state: InstallFlowState, confirmed: boolean): InstallFlowState {
  if (state.stage !== 'review') return state
  if (state.confirmed === confirmed) return state
  return { ...state, confirmed }
}

/**
 * “确认安装（预览）”不会安装任何东西：只在校验通过时把流程推进到诚实的 result 页面，
 * 该页面固定说明未写入插件目录、未修改配置、未调用安装接口。
 */
export function confirmInstallPreview(
  state: InstallFlowState,
  packages: readonly PluginPackageSample[] = PLUGIN_PACKAGES,
): InstallFlowState {
  if (state.stage !== 'review' || !state.confirmed || !state.packageId) return state
  const pkg = packages.find((item) => item.id === state.packageId)
  if (!pkg || !pkg.compatible) return state
  return { ...state, stage: 'result' }
}

export function installPackage(
  state: InstallFlowState,
  packages: readonly PluginPackageSample[] = PLUGIN_PACKAGES,
): PluginPackageSample | null {
  if (!state.packageId) return null
  return packages.find((item) => item.id === state.packageId) ?? null
}

export function packageSourceLabel(pkg: PluginPackageSample): string {
  return pkg.sourceLabel
}

/** 仅切换界面的启用/停用示例状态；“可安装”的插件不能被直接切换。 */
export function togglePluginStatus(
  plugins: readonly PluginInfo[],
  pluginId: string,
): readonly PluginInfo[] {
  let changed = false
  const next = plugins.map((plugin) => {
    if (plugin.id !== pluginId || plugin.status === 'available') return plugin
    changed = true
    const status: PluginStatus = plugin.status === 'enabled' ? 'disabled' : 'enabled'
    return { ...plugin, status }
  })
  return changed ? next : plugins
}

export function pluginStatusMeta(status: PluginStatus) {
  return PLUGIN_STATUS_META[status]
}

/* ------------------------------ 自动化任务 ------------------------------ */

export type PlanPatch = Partial<Pick<AutomationPlan, 'name' | 'frequency' | 'time' | 'scope' | 'note'>>

export function describeSchedule(plan: Pick<AutomationPlan, 'frequency' | 'time'>): string {
  const frequency = PLAN_FREQUENCIES.find((item) => item.value === plan.frequency)?.label ?? '未知频率'
  return `${frequency} ${plan.time.trim() || '--:--'}`
}

export function planDisplayName(plan: AutomationPlan): string {
  const name = plan.name.trim()
  return name || '未命名草稿'
}

export function validatePlan(plan: Pick<AutomationPlan, 'name' | 'frequency' | 'time'>): readonly string[] {
  const errors: string[] = []
  if (!plan.name.trim()) errors.push('请填写计划名称')
  if (plan.name.trim().length > 40) errors.push('计划名称不超过 40 个字')
  if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(plan.time.trim())) errors.push('触发时间应为 HH:mm 格式')
  if (!PLAN_FREQUENCIES.some((item) => item.value === plan.frequency)) errors.push('触发频率无效')
  return errors
}

/** 新建一份只存在于页面内存的计划占位草稿；不创建真实定时任务。 */
export function createDraftPlan(existing: readonly AutomationPlan[]): AutomationPlan {
  let index = existing.length + 1
  while (existing.some((plan) => plan.id === `draft-${index}`)) index += 1
  return {
    id: `draft-${index}`,
    name: '',
    frequency: 'weekly',
    time: '09:30',
    scope: '',
    note: '',
    enabled: false,
    example: false,
  }
}

export function updatePlan(
  plans: readonly AutomationPlan[],
  planId: string,
  patch: PlanPatch,
): readonly AutomationPlan[] {
  let changed = false
  const next = plans.map((plan) => {
    if (plan.id !== planId) return plan
    const updated: AutomationPlan = { ...plan, ...patch, id: plan.id, example: plan.example }
    if (updated.name !== plan.name
      || updated.frequency !== plan.frequency
      || updated.time !== plan.time
      || updated.scope !== plan.scope
      || updated.note !== plan.note) {
      changed = true
      return updated
    }
    return plan
  })
  return changed ? next : plans
}

export function togglePlanEnabled(
  plans: readonly AutomationPlan[],
  planId: string,
): readonly AutomationPlan[] {
  let changed = false
  const next = plans.map((plan) => {
    if (plan.id !== planId) return plan
    changed = true
    return { ...plan, enabled: !plan.enabled }
  })
  return changed ? next : plans
}

export function planFrequencyLabel(value: PlanFrequency): string {
  return PLAN_FREQUENCIES.find((item) => item.value === value)?.label ?? value
}
