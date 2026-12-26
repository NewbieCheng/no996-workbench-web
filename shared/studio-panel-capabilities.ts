/**
 * P2-10 逐面板能力矩阵（执行卡 B 第 10 节）。
 *
 * 本模块只做声明与策略解析：不读取存储、不调用模型、不写文件、不执行任何动作。
 * `resolvePanelCapability` 的 `allowed` 表示“拟开放上限内的策略允许”，不是执行成功，
 * 更不代表已经写入或归档。真正的适配器仍须走 readTarget → proposeChange → 09 确认提交
 * → readBack；归档必须单独核权、预览、确认和回读，绝不随改稿自动发生。
 *
 * 面板全集来自 config/panel-registry.json，由调用方读入后交给本模块解析（保持本模块
 * 浏览器安全、无 Node 依赖）。未声明面板、未声明动作、未声明目标或未授权一律禁止。
 */
import { STUDIO_ACTIONS, type StudioAction } from './studio-actions.ts'
import { visualFields } from './studio-domains/visual.ts'

export const PANEL_CAPABILITY_VERSION = 1 as const
export const PANEL_CAPABILITY_KINDS = ['read', 'propose', 'write', 'archive'] as const
export type PanelCapabilityKind = (typeof PANEL_CAPABILITY_KINDS)[number]

export type PanelGroupId = 'dossier' | 'content' | 'script' | 'visual' | 'review' | 'management'
export type RegistryPanelKind = 'studio' | 'panel' | 'settings' | 'preview' | 'preview-host'
export type StudioActionKind = StudioAction['kind']

export const PREVIEW_OFFLINE_REASON =
  '离线预览仅用于本地合成演示：不连接真实会话、不调用模型、不持久化、不支付，也不提供任何读写或归档能力'
export const PREVIEW_PROHIBITED = Object.freeze([
  '真实会话', '模型调用', '持久化', '支付', '归档', '真实数据',
] as const)

export interface PanelCapabilityBound {
  readonly allowed: boolean
  readonly targetTypes: readonly string[]
  readonly summary: string
  readonly reason: string | null
}

export interface PanelGroupDefinition {
  readonly id: PanelGroupId
  readonly label: string
  readonly panelIds: readonly string[]
  readonly read: PanelCapabilityBound
  readonly propose: PanelCapabilityBound
  readonly write: PanelCapabilityBound
  readonly archive: PanelCapabilityBound
  readonly forbidden: readonly string[]
  readonly representative: string
}

function bound(
  allowed: boolean,
  targetTypes: readonly string[],
  summary: string,
  reason: string | null = null,
): PanelCapabilityBound {
  return Object.freeze({ allowed, targetTypes: Object.freeze([...targetTypes]), summary, reason })
}

function archiveBound(summary: string, forbidden: string): PanelCapabilityBound {
  return bound(
    false,
    [],
    summary,
    `${forbidden}；归档须单独核权、预览、确认与回读，不随改稿自动发生`,
  )
}

/** 六组生产面板；组内清单是唯一分组事实，登记表新增生产面板而未归组会被阻断。 */
export const PANEL_GROUPS: readonly PanelGroupDefinition[] = Object.freeze([
  Object.freeze({
    id: 'dossier',
    label: '资料',
    panelIds: Object.freeze(['persona', 'product-hub', 'position']),
    read: bound(true, ['draft', 'field', 'source-version'], '选中档案草稿、字段、来源版本'),
    propose: bound(true, ['field'], '仅所选字段；产品上游改变需重新核下游'),
    write: bound(true, ['field'], '仅确认写入所选字段；产品上游改变需重新核下游'),
    archive: archiveBound('正式入库另走各自已有核验入口；不写 MyBrain', '本矩阵不写 MyBrain 或正式档案'),
    forbidden: Object.freeze(['正式入库', '写入 MyBrain', '随改稿自动归档']),
    representative: '改青杯容量后取消，正式档案不变',
  }),
  Object.freeze({
    id: 'content',
    label: '内容',
    panelIds: Object.freeze(['titles', 'copy', 'moments', 'xiaohongshu', 'wechat-article']),
    read: bound(true, ['candidate', 'content', 'selection'], '候选 ID、正文或选段'),
    propose: bound(true, ['candidate', 'selection'], '指定候选或段落，回读新版本'),
    write: bound(true, ['candidate', 'selection'], '仅确认写入指定候选或段落，写后回读新版本'),
    archive: archiveBound('业务历史不等于发布或入库', '发布与正式入库不在本矩阵范围'),
    forbidden: Object.freeze(['发布', '正式入库', '越出所选候选或段落修改', '随改稿自动归档']),
    representative: '只改第二条，第一条不动',
  }),
  Object.freeze({
    id: 'script',
    label: '脚本',
    panelIds: Object.freeze(['video-script', 'live-script', 'voice', 'digital-human']),
    read: bound(true, ['script', 'sentence', 'material'], '已有脚本、句子、材料'),
    propose: bound(true, ['sentence'], '仅可定位文字；不能定位则只建议'),
    write: bound(true, ['sentence'], '仅确认写入可定位文字；不能定位则只建议'),
    archive: archiveBound('仅文字历史；禁止合成、外发或导出媒体', '音频合成、声音克隆、视频渲染、外发与媒体导出均禁止'),
    forbidden: Object.freeze(['音频合成', '声音克隆', '视频渲染', '外发或导出媒体', '随改稿自动归档']),
    representative: '只改第三句，确认未合成',
  }),
  Object.freeze({
    id: 'visual',
    label: '视觉',
    panelIds: Object.freeze(['product-images', 'posters', 'poster-remake', 'detail-page']),
    read: bound(true, ['visual-plan', 'screen'], '文字方案或指定分屏'),
    propose: bound(true, [], '按 visualFields 校验目标字段；仅文字方案'),
    write: bound(true, [], '按 visualFields 校验并确认写入目标字段；仅文字历史'),
    archive: archiveBound('仅文字历史；不产生附件或生图回执', '不产生附件、生图回执或成图交付'),
    forbidden: Object.freeze(['生成或编辑图片', '产生附件或生图回执', '把文字历史当作成图交付', '随改稿自动归档']),
    representative: '修改构图说明，原图不动',
  }),
  Object.freeze({
    id: 'review',
    label: '审核',
    panelIds: Object.freeze(['business', 'legal']),
    read: bound(true, ['pending-version'], '已授权待审版本'),
    propose: bound(true, ['review-opinion'], '仅单独意见记录，不改原件'),
    write: bound(true, ['review-opinion'], '仅确认写入单独意见记录，不改原件'),
    archive: archiveBound('不改原件、不自审通过、不代签', '审核矩阵不允许修改原件、自审通过或代签'),
    forbidden: Object.freeze(['修改原件', '自审通过', '代签', '随改稿自动归档']),
    representative: '只提交审核意见',
  }),
  Object.freeze({
    id: 'management',
    label: '管理及其他',
    panelIds: Object.freeze([
      'control', 'tasks', 'team', 'projects', 'panels', 'extension', 'memory', 'knowledge',
      'no996-brand', 'no996-extensions-guide',
    ]),
    read: bound(true, ['task', 'object-summary', 'capability-description'], '授权任务、对象摘要或能力说明'),
    propose: bound(false, [], '本卡右栏默认只读；原专业入口独立核权', '本卡右栏默认只读，须走原专业入口独立核权'),
    write: bound(false, [], '本卡右栏默认只读；原专业入口独立核权', '本卡右栏默认只读，须走原专业入口独立核权'),
    archive: archiveBound('不从聊天直接归档、改权限、改记忆或执行扩展', '不从聊天直接归档、改权限、改记忆或执行扩展'),
    forbidden: Object.freeze(['从聊天直接归档', '修改权限', '写入记忆', '执行扩展安装/采集/同步', '随改稿自动归档']),
    representative: '查看任务或能力；无可写对象直说',
  }),
])

export const PANEL_GROUP_BY_PANEL: ReadonlyMap<string, PanelGroupId> = new Map(
  PANEL_GROUPS.flatMap((group) => group.panelIds.map((id) => [id, group.id] as const)),
)

export function panelGroupOf(panelId: string): PanelGroupId | null {
  return PANEL_GROUP_BY_PANEL.get(panelId) ?? null
}

export interface RegistryPanel {
  readonly id: string
  readonly label: string
  readonly kind: RegistryPanelKind
  readonly previewGroup?: string
  readonly mergedInto?: string
}

export interface ParsedPanelRegistry {
  readonly schemaVersion: 1
  readonly panels: readonly RegistryPanel[]
  readonly production: readonly RegistryPanel[]
  readonly previews: readonly RegistryPanel[]
  readonly byId: ReadonlyMap<string, RegistryPanel>
}

const PANEL_KINDS: readonly RegistryPanelKind[] = ['studio', 'panel', 'settings', 'preview', 'preview-host']
const PANEL_ID_RE = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isParsedRegistry(value: unknown): value is ParsedPanelRegistry {
  return isRecord(value)
    && value.schemaVersion === 1
    && Array.isArray(value.production)
    && Array.isArray(value.previews)
    && value.byId instanceof Map
}

function isPreviewKind(kind: RegistryPanelKind): boolean {
  return kind === 'preview' || kind === 'preview-host'
}

/** 解析并冻结登记表；重复、版本不符或生产面板漏登分组都会直接抛错阻断。 */
export function parsePanelRegistry(input: unknown): ParsedPanelRegistry {
  if (isParsedRegistry(input)) return input
  let raw: unknown = input
  if (typeof input === 'string') {
    try {
      raw = JSON.parse(input)
    } catch {
      throw new Error('PANEL_REGISTRY_INVALID：登记表不是合法 JSON')
    }
  }
  if (!isRecord(raw)) throw new Error('PANEL_REGISTRY_INVALID：登记表必须是对象')
  if (raw.schemaVersion !== 1) throw new Error('PANEL_REGISTRY_VERSION：仅支持 schemaVersion 1')
  if (!Array.isArray(raw.panels) || raw.panels.length === 0) {
    throw new Error('PANEL_REGISTRY_INVALID：panels 必须是非空数组')
  }
  const panels: RegistryPanel[] = []
  const seen = new Set<string>()
  for (const item of raw.panels) {
    if (!isRecord(item)) throw new Error('PANEL_REGISTRY_INVALID：面板条目必须是对象')
    const id = typeof item.id === 'string' ? item.id.trim() : ''
    if (!PANEL_ID_RE.test(id)) throw new Error(`PANEL_REGISTRY_INVALID：面板 ID 格式不正确 ${id || '(空)'}`)
    if (seen.has(id)) throw new Error(`PANEL_REGISTRY_DUPLICATE：面板 ID 重复 ${id}`)
    seen.add(id)
    if (typeof item.kind !== 'string' || !PANEL_KINDS.includes(item.kind as RegistryPanelKind)) {
      throw new Error(`PANEL_REGISTRY_INVALID：面板 ${id} 的 kind 不合法`)
    }
    const kind = item.kind as RegistryPanelKind
    if (kind === 'preview' && !id.startsWith('preview:')) {
      throw new Error(`PANEL_REGISTRY_INVALID：预览面板 ${id} 必须以 preview: 开头`)
    }
    if (id.startsWith('preview:') && kind !== 'preview') {
      throw new Error(`PANEL_REGISTRY_INVALID：preview: 面板 ${id} 必须是 kind=preview`)
    }
    if (kind === 'preview-host' && id !== 'preview-host') {
      throw new Error(`PANEL_REGISTRY_INVALID：kind=preview-host 只能用于 preview-host（${id}）`)
    }
    if (id === 'preview-host' && kind !== 'preview-host') {
      throw new Error('PANEL_REGISTRY_INVALID：preview-host 必须是 kind=preview-host')
    }
    const label = typeof item.label === 'string' && item.label.trim() ? item.label.trim() : id
    const previewGroup = typeof item.previewGroup === 'string' && item.previewGroup.trim()
      ? item.previewGroup.trim() : undefined
    if (kind === 'preview' && !previewGroup) {
      throw new Error(`PANEL_REGISTRY_INVALID：预览面板 ${id} 缺少 previewGroup`)
    }
    const mergedInto = typeof item.mergedInto === 'string' && item.mergedInto.trim()
      ? item.mergedInto.trim() : undefined
    panels.push(Object.freeze({
      id,
      label,
      kind,
      ...(previewGroup ? { previewGroup } : {}),
      ...(mergedInto ? { mergedInto } : {}),
    }))
  }
  const byId: ReadonlyMap<string, RegistryPanel> = new Map(panels.map((panel) => [panel.id, panel]))
  const production = panels.filter((panel) => !isPreviewKind(panel.kind))
  const previews = panels.filter((panel) => isPreviewKind(panel.kind))
  const registry: ParsedPanelRegistry = Object.freeze({
    schemaVersion: 1 as const,
    panels: Object.freeze(panels),
    production: Object.freeze(production),
    previews: Object.freeze(previews),
    byId,
  })
  assertPanelRegistryCoverage(registry)
  return registry
}

/** 生产面板按组唯一且无遗漏；预览面板不得进入生产分组。 */
export function assertPanelRegistryCoverage(
  registry: ParsedPanelRegistry,
  groups: readonly PanelGroupDefinition[] = PANEL_GROUPS,
): void {
  const seen = new Map<string, string>()
  for (const group of groups) {
    for (const id of group.panelIds) {
      const panel = registry.byId.get(id)
      if (!panel) throw new Error(`PANEL_MISSING：分组 ${group.id} 引用了未登记面板 ${id}`)
      if (isPreviewKind(panel.kind)) {
        throw new Error(`PANEL_GROUP_HAS_PREVIEW：预览面板 ${id} 不得进入生产分组 ${group.id}`)
      }
      const previous = seen.get(id)
      if (previous) throw new Error(`PANEL_GROUP_DUPLICATE：面板 ${id} 同时出现在 ${previous} 与 ${group.id}`)
      seen.set(id, group.id)
    }
  }
  for (const panel of registry.production) {
    if (!seen.has(panel.id)) throw new Error(`PANEL_UNGROUPED：生产面板 ${panel.id} 未登记到能力分组`)
  }
}

export interface PanelActionBinding {
  readonly actionId: string
  readonly kind: StudioActionKind
  readonly label: string
  readonly proposeAllowed: boolean
  readonly writeAllowed: boolean
  readonly reason: string | null
}

export interface PanelCapabilityEntry {
  readonly panelId: string
  readonly label: string
  readonly registryKind: RegistryPanelKind
  readonly group: PanelGroupId | null
  readonly groupLabel: string
  readonly offline: boolean
  readonly capabilities: Readonly<Record<PanelCapabilityKind, PanelCapabilityBound>>
  readonly actions: readonly PanelActionBinding[]
  readonly prohibited: readonly string[]
  readonly representative: string
  readonly notes?: readonly string[]
}

export interface PanelCapabilityMatrix {
  readonly version: typeof PANEL_CAPABILITY_VERSION
  readonly registry: ParsedPanelRegistry
  readonly groups: readonly PanelGroupDefinition[]
  readonly panels: readonly PanelCapabilityEntry[]
  readonly byId: ReadonlyMap<string, PanelCapabilityEntry>
  readonly previewIds: readonly string[]
}

function visualMatrixTargets(panelId: string): readonly string[] {
  if (panelId === 'detail-page') return Object.freeze(['aiPlan', 'screen:<i>:title', 'screen:<i>:copy'])
  try {
    return Object.freeze(visualFields(panelId).map(([key]) => key))
  } catch {
    return Object.freeze([])
  }
}

function offlineEntry(panel: RegistryPanel): PanelCapabilityEntry {
  const offline = bound(false, [], '离线预览仅用于本地合成演示', PREVIEW_OFFLINE_REASON)
  const capabilities = Object.freeze({ read: offline, propose: offline, write: offline, archive: offline })
  return Object.freeze({
    panelId: panel.id,
    label: panel.label,
    registryKind: panel.kind,
    group: null,
    groupLabel: '离线预览',
    offline: true,
    capabilities,
    actions: Object.freeze([]),
    prohibited: PREVIEW_PROHIBITED,
    representative: '仅离线演示，不接入真实对象',
  })
}

function bindingFor(action: StudioAction, group: PanelGroupDefinition): PanelActionBinding {
  const allowed = action.kind === 'skill-ai' && group.propose.allowed
  let reason: string | null = null
  if (action.kind === 'blocked') reason = action.reason
  else if (!group.propose.allowed) reason = group.propose.reason
  else if (action.kind !== 'skill-ai') reason = '本地或交接动作不经过模型提议，不在本矩阵写入范围'
  return Object.freeze({
    actionId: action.actionId,
    kind: action.kind,
    label: action.label,
    proposeAllowed: allowed,
    writeAllowed: allowed,
    reason,
  })
}

/** 从登记表展开全部面板的能力矩阵；动作绑定直接取自 shared/studio-actions.ts。 */
export function buildPanelCapabilityMatrix(input: unknown): PanelCapabilityMatrix {
  const registry = isParsedRegistry(input) ? input : parsePanelRegistry(input)
  assertPanelRegistryCoverage(registry)
  const entries: PanelCapabilityEntry[] = []
  for (const panel of registry.panels) {
    if (isPreviewKind(panel.kind)) {
      entries.push(offlineEntry(panel))
      continue
    }
    const group = PANEL_GROUPS.find((candidate) => candidate.panelIds.includes(panel.id))
    if (!group) throw new Error(`PANEL_UNGROUPED：生产面板 ${panel.id} 未登记到能力分组`)
    let propose = group.propose
    let write = group.write
    if (group.id === 'visual') {
      const targets = visualMatrixTargets(panel.id)
      propose = bound(true, targets, group.propose.summary)
      write = bound(true, targets, group.write.summary)
    }
    const capabilities = Object.freeze({
      read: group.read,
      propose,
      write,
      archive: group.archive,
    })
    const actions = Object.freeze(
      STUDIO_ACTIONS.filter((action) => action.pageId === panel.id).map((action) => bindingFor(action, group)),
    )
    const notes = [
      group.id === 'management' ? '本卡右栏默认只读；原专业入口独立核权' : null,
      panel.id === 'product-hub' ? '产品上游字段改变后须重新核下游' : null,
      panel.mergedInto ? `已并入 ${panel.mergedInto}` : null,
    ].filter((note): note is string => note !== null)
    entries.push(Object.freeze({
      panelId: panel.id,
      label: panel.label,
      registryKind: panel.kind,
      group: group.id,
      groupLabel: group.label,
      offline: false,
      capabilities,
      actions,
      prohibited: group.forbidden,
      representative: group.representative,
      ...(notes.length ? { notes: Object.freeze(notes) } : {}),
    }))
  }
  const productionIds = new Set(registry.production.map((panel) => panel.id))
  for (const action of STUDIO_ACTIONS) {
    if (!productionIds.has(action.pageId)) {
      throw new Error(`PANEL_ACTION_UNBOUND：动作 ${action.actionId} 的面板 ${action.pageId} 未登记为生产面板`)
    }
  }
  const matrix: PanelCapabilityMatrix = Object.freeze({
    version: PANEL_CAPABILITY_VERSION,
    registry,
    groups: PANEL_GROUPS,
    panels: Object.freeze(entries),
    byId: new Map(entries.map((entry) => [entry.panelId, entry])),
    previewIds: Object.freeze(registry.previews.map((panel) => panel.id)),
  })
  return matrix
}

export type PanelCapabilityCode =
  | 'ALLOWED'
  | 'REGISTRY_REQUIRED'
  | 'PANEL_UNKNOWN'
  | 'OFFLINE_PREVIEW_ONLY'
  | 'CAPABILITY_INVALID'
  | 'AUTHORIZATION_REQUIRED'
  | 'AUTHORIZATION_UNVERIFIED'
  | 'AUTHORIZATION_READ_ONLY'
  | 'AUTHORIZATION_DENIED'
  | 'ACTION_IS_PANEL_ID'
  | 'ACTION_UNKNOWN'
  | 'ACTION_PANEL_MISMATCH'
  | 'ACTION_BLOCKED'
  | 'ACTION_REQUIRED'
  | 'ACTION_NOT_PROPOSABLE'
  | 'PANEL_READ_ONLY'
  | 'CAPABILITY_NOT_ALLOWED'
  | 'TARGET_REQUIRED'
  | 'TARGET_NOT_ALLOWED'
  | 'TARGET_INVALID'
  | 'TARGET_NOT_LOCATED'
  | 'DOWNSTREAM_RECHECK_REQUIRED'
  | 'REVISION_REQUIRED'
  | 'REVISION_INVALID'
  | 'REVISION_CONFLICT'
  | 'ARCHIVE_SEPARATE_FLOW'

export interface PanelAuthorization {
  readonly verified: boolean
  readonly capabilities: readonly PanelCapabilityKind[]
  readonly panelIds?: readonly string[]
  readonly targetTypes?: readonly string[]
  readonly readOnly?: boolean
  readonly downstreamRecheckVerified?: boolean
}

export interface PanelCapabilityRequest {
  readonly panelId: string
  readonly capability: PanelCapabilityKind
  readonly targetType?: string
  readonly actionId?: string
  readonly revision?: number
  readonly expectedRevision?: number
  readonly located?: boolean
  readonly screenCount?: number
  readonly authorization?: PanelAuthorization | null
}

export interface PanelCapabilityContext {
  readonly matrix?: PanelCapabilityMatrix
  readonly registry?: unknown
}

export interface PanelCapabilityResolution {
  readonly panelId: string
  readonly capability: PanelCapabilityKind
  readonly allowed: boolean
  readonly code: PanelCapabilityCode
  readonly reason: string | null
  readonly group: PanelGroupId | null
  readonly offline: boolean
  readonly targetType: string | null
  readonly actionId: string | null
  readonly actionKind: StudioActionKind | null
  readonly revision: number | null
  readonly expectedRevision: number | null
  readonly confirmationRequired: boolean
  readonly readBackRequired: boolean
  readonly autoArchive: false
}

export type PanelCapabilityResolver = (request: PanelCapabilityRequest) => PanelCapabilityResolution

const ACTION_BY_ID: ReadonlyMap<string, StudioAction> = new Map(
  STUDIO_ACTIONS.map((action) => [action.actionId, action]),
)

function isCapability(value: unknown): value is PanelCapabilityKind {
  return typeof value === 'string' && (PANEL_CAPABILITY_KINDS as readonly string[]).includes(value)
}

function isRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

type TargetCheck =
  | { readonly ok: true }
  | { readonly ok: false; readonly code: 'TARGET_NOT_ALLOWED' | 'TARGET_INVALID'; readonly reason: string }

function checkTarget(
  entry: PanelCapabilityEntry,
  capability: PanelCapabilityKind,
  targetType: string,
  screenCount: number | undefined,
): TargetCheck {
  if (entry.group === 'visual') {
    if (capability === 'read') {
      if (targetType === 'visual-plan' || targetType === 'screen') return { ok: true }
      return { ok: false, code: 'TARGET_NOT_ALLOWED', reason: '视觉组可读对象仅为文字方案或指定分屏（visual-plan、screen）' }
    }
    let fields: string[]
    try {
      fields = visualFields(entry.panelId, typeof screenCount === 'number' ? screenCount : 0).map(([key]) => key)
    } catch (error) {
      return {
        ok: false,
        code: 'TARGET_INVALID',
        reason: error instanceof Error ? error.message : '目标字段未通过 visualFields 校验',
      }
    }
    if (!fields.includes(targetType)) {
      return { ok: false, code: 'TARGET_NOT_ALLOWED', reason: `目标字段 ${targetType} 不在 visualFields(${entry.panelId}) 内` }
    }
    return { ok: true }
  }
  const targets = entry.capabilities[capability].targetTypes
  if (!targets.includes(targetType)) {
    return {
      ok: false,
      code: 'TARGET_NOT_ALLOWED',
      reason: `${entry.groupLabel}组不允许 ${capability} 目标类型 ${targetType}；允许：${targets.join('、') || '无'}`,
    }
  }
  return { ok: true }
}

/**
 * 解析一次面板能力请求。必须给出面板登记表（context.registry 或 context.matrix）；
 * 缺少登记表、未登记、离线预览、未授权、错动作、错目标、错修订或归档请求一律拒绝。
 */
export function resolvePanelCapability(
  request: PanelCapabilityRequest,
  context?: PanelCapabilityContext,
): PanelCapabilityResolution {
  let matrix: PanelCapabilityMatrix | null = context?.matrix ?? null
  if (!matrix && context?.registry !== undefined) matrix = buildPanelCapabilityMatrix(context.registry)

  const panelId = typeof request?.panelId === 'string' ? request.panelId.trim() : ''
  const capability = request?.capability
  const targetType = typeof request?.targetType === 'string' ? request.targetType.trim() : ''
  const rawActionId = typeof request?.actionId === 'string' ? request.actionId.trim() : ''
  const actionId = rawActionId || null
  const entry = matrix?.byId.get(panelId) ?? null
  let action: StudioAction | null = null

  const result = (
    allowed: boolean,
    code: PanelCapabilityCode,
    reason: string | null,
  ): PanelCapabilityResolution => Object.freeze({
    panelId,
    capability,
    allowed,
    code,
    reason,
    group: entry?.group ?? null,
    offline: entry?.offline ?? false,
    targetType: targetType || null,
    actionId,
    actionKind: action?.kind ?? null,
    revision: isRevision(request?.revision) ? request.revision : null,
    expectedRevision: isRevision(request?.expectedRevision) ? request.expectedRevision : null,
    confirmationRequired: allowed && capability === 'propose',
    readBackRequired: allowed && capability === 'write',
    autoArchive: false,
  })

  if (!matrix) return result(false, 'REGISTRY_REQUIRED', '缺少面板登记表；未声明面板一律禁止')
  if (!entry) return result(false, 'PANEL_UNKNOWN', `未登记面板 ${panelId || '(空)'}：面板 ID 必须来自 config/panel-registry.json`)
  if (entry.offline) return result(false, 'OFFLINE_PREVIEW_ONLY', PREVIEW_OFFLINE_REASON)
  if (!isCapability(capability)) return result(false, 'CAPABILITY_INVALID', '能力必须是 read、propose、write 或 archive')

  const auth = request?.authorization
  if (!auth || typeof auth !== 'object') return result(false, 'AUTHORIZATION_REQUIRED', '缺少当前授权：未授权一律禁止')
  if (auth.verified !== true) return result(false, 'AUTHORIZATION_UNVERIFIED', '当前授权尚未通过核验')
  if (!Array.isArray(auth.capabilities)) return result(false, 'AUTHORIZATION_DENIED', '授权未声明能力范围')
  if (auth.readOnly === true && capability !== 'read') {
    return result(false, 'AUTHORIZATION_READ_ONLY', '当前授权只读，不能提议、写入或归档')
  }
  if (!auth.capabilities.includes(capability)) {
    return result(false, 'AUTHORIZATION_DENIED', `当前授权未包含 ${capability} 能力`)
  }
  if (auth.panelIds !== undefined) {
    if (!Array.isArray(auth.panelIds) || !auth.panelIds.includes(panelId)) {
      return result(false, 'AUTHORIZATION_DENIED', '当前授权未覆盖该面板')
    }
  }
  if (capability === 'archive') {
    return result(false, 'ARCHIVE_SEPARATE_FLOW', entry.capabilities.archive.reason ?? '归档须单独核权、预览、确认与回读，不随改稿自动发生')
  }

  if (actionId) {
    if (actionId === panelId) return result(false, 'ACTION_IS_PANEL_ID', '面板 ID 不是动作 ID，禁止用面板 ID 代替动作')
    action = ACTION_BY_ID.get(actionId) ?? null
    if (!action) return result(false, 'ACTION_UNKNOWN', `未声明的动作 ${actionId}：默认禁止`)
    if (action.pageId !== panelId) {
      return result(false, 'ACTION_PANEL_MISMATCH', `动作 ${actionId} 属于面板 ${action.pageId}，不能用于 ${panelId}`)
    }
    if (action.kind === 'blocked') return result(false, 'ACTION_BLOCKED', `动作 ${actionId} 不可用：${action.reason}`)
  }

  const bound = entry.capabilities[capability]
  if (!bound.allowed) {
    return result(false, entry.group === 'management' ? 'PANEL_READ_ONLY' : 'CAPABILITY_NOT_ALLOWED', bound.reason ?? bound.summary)
  }
  if (!targetType) return result(false, 'TARGET_REQUIRED', '必须给出目标类型')
  if (auth.targetTypes !== undefined) {
    if (!Array.isArray(auth.targetTypes) || !auth.targetTypes.includes(targetType)) {
      return result(false, 'AUTHORIZATION_DENIED', '当前授权未覆盖该目标类型')
    }
  }
  const target = checkTarget(entry, capability, targetType, request?.screenCount)
  if (!target.ok) return result(false, target.code, target.reason)

  if (capability === 'propose' || capability === 'write') {
    if (entry.group !== 'review') {
      if (!actionId) return result(false, 'ACTION_REQUIRED', '提议或确认写入必须给出该面板已登记的模型动作 ID')
      if (!action || action.kind !== 'skill-ai') {
        return result(false, 'ACTION_NOT_PROPOSABLE', `动作 ${actionId} 为 ${action?.kind ?? '未知'}，不是可提议的模型动作`)
      }
    }
    if (entry.group === 'script' && request?.located !== true) {
      return result(false, 'TARGET_NOT_LOCATED', '脚本组只能修改可定位的文字；无法定位时仅给出建议，不写入')
    }
    if (capability === 'write' && entry.panelId === 'product-hub' && auth.downstreamRecheckVerified !== true) {
      return result(false, 'DOWNSTREAM_RECHECK_REQUIRED', '产品上游字段改变后，确认写入前必须重新核验下游影响')
    }
  }

  const revision = request?.revision
  const expectedRevision = request?.expectedRevision
  if (capability === 'read') {
    if (revision !== undefined && !isRevision(revision)) return result(false, 'REVISION_INVALID', '修订必须是正整数')
    if (expectedRevision !== undefined && !isRevision(expectedRevision)) {
      return result(false, 'REVISION_INVALID', '预期修订必须是正整数')
    }
    if (isRevision(revision) && isRevision(expectedRevision) && revision !== expectedRevision) {
      return result(false, 'REVISION_CONFLICT', `修订冲突：当前 ${revision}，预期 ${expectedRevision}`)
    }
  } else if (capability === 'propose' || capability === 'write') {
    if (revision === undefined || expectedRevision === undefined) {
      return result(false, 'REVISION_REQUIRED', '提议或确认写入必须同时给出当前修订与预期修订')
    }
    if (!isRevision(revision) || !isRevision(expectedRevision)) {
      return result(false, 'REVISION_INVALID', '修订必须是正整数')
    }
    if (revision !== expectedRevision) {
      return result(false, 'REVISION_CONFLICT', `修订冲突：当前 ${revision}，预期 ${expectedRevision}`)
    }
  }
  return result(true, 'ALLOWED', null)
}

/** 用同一份登记表创建可复用的解析器，避免每次请求重复校验与展开矩阵。 */
export function panelCapabilityResolver(registry: unknown): PanelCapabilityResolver {
  const matrix = buildPanelCapabilityMatrix(registry)
  return (request) => resolvePanelCapability(request, { matrix })
}

export class PanelCapabilityError extends Error {
  readonly code: PanelCapabilityCode
  readonly resolution: PanelCapabilityResolution

  constructor(resolution: PanelCapabilityResolution) {
    super(`${resolution.code}：${resolution.reason ?? '面板能力未获允许'}`)
    this.name = 'PanelCapabilityError'
    this.code = resolution.code
    this.resolution = resolution
  }
}

/** 需要“不通过即中断”的调用方使用；不可用动作绝不会被当成成功返回。 */
export function assertPanelCapability(
  request: PanelCapabilityRequest,
  context?: PanelCapabilityContext,
): PanelCapabilityResolution {
  const resolution = resolvePanelCapability(request, context)
  if (!resolution.allowed) throw new PanelCapabilityError(resolution)
  return resolution
}
