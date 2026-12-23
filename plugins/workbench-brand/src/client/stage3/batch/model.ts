/**
 * Studio batch panel pure model: static labels/options, draft row shape,
 * request-row building and the immutable draft transitions used by the panel.
 *
 * Kept React-free so the panel and tests can share one source of truth for
 * row identity, dependency pruning, template expansion and local UI pointers.
 */
import { STUDIO_ACTIONS, type StudioAIAction } from '../../../../../../shared/studio-actions.ts'
import {
  buildStudioBatchTemplate,
  type StudioBatchTemplateId,
} from '../../../../../../shared/studio-batch-templates.ts'
import type { StudioBatchRowInput, StudioBatchReferenceInput } from '../../../../../../shared/studio-batch.ts'
import { STUDIO_PAGES } from '../../studios/pages.ts'
import type { BatchPreview } from '../studioBatchApi.ts'

export const AI_ACTIONS: readonly StudioAIAction[] = STUDIO_ACTIONS.filter(
  (action): action is StudioAIAction => action.kind === 'skill-ai',
)
export const ACTION_BY_ID = new Map(AI_ACTIONS.map((action) => [action.actionId, action]))
export const PAGE_LABEL = new Map(STUDIO_PAGES.map((page) => [page.pageId, page.label]))
export const MAX_ROWS = 8

/** Fields rendered as multi-line textareas when they are required inputs. */
export const LONG_FIELD_KEYS: readonly string[] = [
  'targetText', 'productText', 'personaText', 'materialText', 'selectedMaterials',
  'profile', 'answers', 'referenceText', 'creativeRequirements',
]

export const FIELD_LABELS: Record<string, string> = {
  topic: '主题 / 需求', platform: '平台', goal: '目标', constraints: '限制条件', audience: '目标受众',
  tone: '语气强度（0–100）', count: '数量（3 / 5 / 8）', targetText: '原文 / 待审文本', targetItemId: '目标项 ID',
  productText: '产品资料', personaText: '人设资料', sellingPoints: '卖点', style: '风格', styleLabel: '风格标签',
  goalLabel: '目标标签', extra: '补充说明', productName: '产品名称', productType: '产品类型', specs: '规格',
  answers: '定位答案', profile: '人设资料', mode: '模式', modules: '模块', selectedPositioning: '已选定位',
  selectedPackaging: '已选包装', price: '价格', certificates: '资质', imageCount: '文字分段数',
  durationSec: '时长（秒）', durationLabel: '时长标签', structureId: '结构 ID', structureNames: '结构名称',
  customStructure: '自定义结构', intro: '开场', pain: '痛点', strength: '优势', strengthLabel: '优势标签',
  mustWords: '必须包含', bannedWords: '禁用词', refGood: '参考样例', refCompetitor: '竞品参考', offer: '优惠',
  personaOn: '启用人设', interactionNodes: '互动节点', products: '商品', currentSegments: '当前分段',
  targetName: '目标名称', targetPurpose: '目标用途', targetAction: '目标动作', targetVisual: '目标画面',
  modeLabel: '模式名称', contentMode: '内容形式', expressionStyle: '表达风格', length: '篇幅',
  voiceTone: '口吻', creativeRequirements: '创作要求', referenceText: '参考文本', autoTags: '自动标签',
  hardCheck: '严格核查', extraParams: '附加参数', articleTemplate: '文章模板', weekStart: '周起点',
  weekEnd: '周终点', activityName: '活动名称', businessPurpose: '业务目的', coreTasks: '核心任务',
  splitByDay: '按天拆分', perWeek: '每周数量', perDay: '每日分布', date: '日期', copyTopic: '文案主题',
  dayPlan: '当天计划', revision: '修订意见', selectedMaterials: '已选素材', keyword: '关键词', query: '查询词',
  activeSegment: '当前分段', segmentCount: '分段数量', criteria: '审核标准',
  rate: '语速', pitch: '音调', volume: '音量', instruction: '补充要求',
}

export interface DraftRow {
  readonly rowId: string
  readonly actionId: string
  readonly fields: Record<string, string>
  readonly instruction: string
  readonly dependsOn: readonly string[]
  readonly refsText: string
  readonly targetProjectId: string
  readonly targetDeliverable: string
}

export interface DraftBuild {
  readonly rows: StudioBatchRowInput[]
  readonly errors: string[]
}

export type PreviewRowMetadata = BatchPreview['rows'][number]

export interface TemplateInputs {
  readonly topic: string
  readonly draftText: string
  readonly criteria: string
}

export function initialFields(action: StudioAIAction): Record<string, string> {
  const fields: Record<string, string> = {}
  if (action.actionId === 'titles:generate' && action.inputs.includes('count')) fields.count = '3'
  return fields
}

export function draftFromRaw(raw: StudioBatchRowInput, rowId = raw.rowId): DraftRow {
  return {
    rowId,
    actionId: raw.actionId,
    fields: { ...(raw.input ?? {}) },
    instruction: raw.instruction ?? '',
    dependsOn: [...(raw.dependsOn ?? [])],
    refsText: raw.references?.length ? JSON.stringify(raw.references, null, 2) : '',
    targetProjectId: raw.target?.projectId ?? '',
    targetDeliverable: raw.target?.deliverableRef ?? '',
  }
}

export function freshDraft(actionId = 'copy:generate'): DraftRow {
  const action = ACTION_BY_ID.get(actionId)
  return {
    rowId: 'r1', actionId, fields: action ? initialFields(action) : {}, instruction: '',
    dependsOn: [], refsText: '', targetProjectId: '', targetDeliverable: '',
  }
}

export function nextRowId(rows: readonly DraftRow[]): string {
  let n = 1
  while (rows.some((row) => row.rowId === `r${n}`)) n += 1
  return `r${n}`
}

export function fieldLabel(key: string): string {
  return FIELD_LABELS[key] ?? key
}

export function pageName(pageId: string): string {
  return PAGE_LABEL.get(pageId as any) ?? pageId
}

export function isLongField(key: string): boolean {
  return LONG_FIELD_KEYS.includes(key)
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export function mutationKey(spaceId?: string | null): string {
  return `no996.studioBatch.lastMutation.v1:${spaceId || 'default'}`
}

export function readSavedMutation(spaceId?: string | null): string {
  try {
    if (spaceId) {
      return localStorage.getItem(mutationKey(spaceId)) || localStorage.getItem(mutationKey(null)) || ''
    }
    return localStorage.getItem(mutationKey(null)) || ''
  } catch {
    return ''
  }
}

export function saveMutation(spaceId: string | null | undefined, id: string): void {
  try {
    if (id) {
      localStorage.setItem(mutationKey(spaceId), id)
      if (spaceId) localStorage.removeItem(mutationKey(null))
    } else {
      localStorage.removeItem(mutationKey(spaceId))
      if (spaceId) localStorage.removeItem(mutationKey(null))
    }
  } catch { /* UI pointer only; Host ledger remains authoritative. */ }
}

export function buildRawRows(drafts: readonly DraftRow[]): DraftBuild {
  const errors: string[] = []
  const rows: StudioBatchRowInput[] = []
  for (const [index, draft] of drafts.entries()) {
    const action = ACTION_BY_ID.get(draft.actionId)
    if (!action) {
      errors.push(`第 ${index + 1} 行动作未注册`)
      continue
    }
    const input: Record<string, string> = {}
    for (const key of action.inputs) {
      const value = (draft.fields[key] ?? '').trim()
      if (value) input[key] = value
    }
    let references: StudioBatchReferenceInput[] | undefined
    if (draft.refsText.trim()) {
      try {
        const parsed: unknown = JSON.parse(draft.refsText)
        if (!Array.isArray(parsed)) throw Error('必须是 JSON 数组')
        references = parsed as StudioBatchReferenceInput[]
      } catch (error) {
        errors.push(`第 ${index + 1} 行引用无效：${errorText(error)}`)
        continue
      }
    }
    const dependsOn = draft.dependsOn.filter((dep) => drafts.some((row) => row.rowId === dep))
    const target = draft.targetProjectId.trim() || draft.targetDeliverable.trim()
      ? {
          pageId: action.pageId,
          ...(draft.targetProjectId.trim() ? { projectId: draft.targetProjectId.trim() } : {}),
          ...(draft.targetDeliverable.trim() ? { deliverableRef: draft.targetDeliverable.trim() } : {}),
        }
      : undefined
    rows.push({
      rowId: draft.rowId,
      actionId: draft.actionId,
      input,
      ...(draft.instruction.trim() ? { instruction: draft.instruction.trim() } : {}),
      ...(references?.length ? { references } : {}),
      ...(dependsOn.length ? { dependsOn } : {}),
      ...(target ? { target } : {}),
    })
  }
  return { rows, errors }
}

export function previewMetadata(row: DraftRow, preview: BatchPreview | null): PreviewRowMetadata | undefined {
  return preview?.rows.find((item) => item.rowId === row.rowId)
}

export function updateDraftRow(rows: readonly DraftRow[], rowId: string, patch: Partial<DraftRow>): DraftRow[] {
  return rows.map((row) => row.rowId === rowId ? { ...row, ...patch } : row)
}

export function changeDraftAction(rows: readonly DraftRow[], rowId: string, actionId: string): DraftRow[] {
  const action = ACTION_BY_ID.get(actionId)
  return rows.map((row) => row.rowId === rowId
    ? { ...row, actionId, fields: action ? initialFields(action) : {} }
    : row)
}

export function appendDraftRow(rows: readonly DraftRow[]): DraftRow[] {
  if (rows.length >= MAX_ROWS) return rows as DraftRow[]
  const rowId = nextRowId(rows)
  const action = ACTION_BY_ID.get('copy:generate')!
  return [...rows, {
    rowId, actionId: 'copy:generate', fields: initialFields(action), instruction: '',
    dependsOn: [], refsText: '', targetProjectId: '', targetDeliverable: '',
  }]
}

export function removeDraftRow(rows: readonly DraftRow[], rowId: string): DraftRow[] {
  if (rows.length <= 1) return rows as DraftRow[]
  return rows
    .filter((row) => row.rowId !== rowId)
    .map((row) => ({ ...row, dependsOn: row.dependsOn.filter((dep) => dep !== rowId) }))
}

export function toggleDraftDependency(
  rows: readonly DraftRow[],
  rowId: string,
  dep: string,
  checked: boolean,
): DraftRow[] {
  return rows.map((row) => row.rowId !== rowId ? row : {
    ...row,
    dependsOn: checked ? [...new Set([...row.dependsOn, dep])] : row.dependsOn.filter((item) => item !== dep),
  })
}

export function buildTemplateDrafts(id: StudioBatchTemplateId, inputs: TemplateInputs): DraftRow[] {
  const raw = buildStudioBatchTemplate(id, inputs)
  return raw.map((row) => draftFromRaw(row))
}
