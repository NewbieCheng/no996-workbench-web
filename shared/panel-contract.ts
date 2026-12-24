/**
 * Shared, browser-safe contract for personal work panels ("我的面板").
 *
 * This module must stay free of Node-only imports: the frontend imports the
 * same schemas/types as the Node service. All objects are declared with Zod
 * `.strict()` and validated against static whitelists; generated text is
 * never executable and unknown fields are rejected everywhere.
 */
import { z } from 'zod'

export const PANEL_API_PREFIX = '/local/v1/panels' as const
export const PANEL_STATE_VERSION = 1 as const

/** Hard limits. Anything beyond them is rejected by the contract. */
export const PANEL_LIMITS = {
  maxPanels: 200,
  maxWorks: 1000,
  maxPanelRevisions: 200,
  maxActivities: 200,
  maxRequests: 2000,
  name: 80,
  description: 600,
  id: 64,
  ref: 120,
  requestId: 128,
  fields: 24,
  fieldKey: 40,
  fieldLabel: 80,
  fieldPlaceholder: 200,
  fieldOptions: 24,
  option: 80,
  blocks: 16,
  blockId: 40,
  blockTitle: 80,
  roles: 12,
  roleId: 40,
  roleName: 40,
  roleBrief: 400,
  steps: 32,
  stepKey: 40,
  stepName: 80,
  stepInstruction: 600,
  stepDependsOn: 16,
  inputs: 24,
  inputValue: 4000,
  workName: 80,
  handoffText: 8000,
  outputs: 200,
  outputText: 20000,
  source: 80,
  proposalText: 4000,
  proposalMissing: 12,
  activitySummary: 200,
} as const

// ---------------------------------------------------------------------------
// Safety scanning: scripts, HTML, path traversal, dynamic code, control chars
// ---------------------------------------------------------------------------

export type UnsafeTextReason = 'control' | 'html' | 'script' | 'path' | 'code'

export const UNSAFE_REASON_LABELS: Readonly<Record<UnsafeTextReason, string>> = Object.freeze({
  control: '控制字符',
  html: 'HTML 标签',
  script: '脚本链接或事件处理器',
  path: '路径或路径穿越',
  code: '动态代码',
})

const CONTROL_RE = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/
const HTML_RE = /<[A-Za-z!/?]/
const SCRIPT_RE = /\b(?:javascript|vbscript|livescript)\s*:|data\s*:\s*text\/html|\bon[a-z]{2,}\s*=\s*["']?[^\s"'>]+/i
const PATH_RE = /(?:^|[\\/])\.\.(?:[\\/]|$)|%2e%2e|file:\/\/|(?:^|[\s"'(（])[A-Za-z]:[\\/]|\\\\[A-Za-z0-9._-]+\\/i
const CODE_RE =
  /\b(?:eval|Function|exec|execSync|execFile|execFileSync|spawn|spawnSync|fork|require|import|alert|confirm|prompt|fetch|XMLHttpRequest|WebSocket|setTimeout|setInterval|setImmediate)\s*\(|\bnew\s+Function\b|\$\{|\{\{|\}\}|<%|%>|=>/i

/** Returns the first unsafe-content category found, or null when the text is acceptable. */
export function findUnsafeText(value: string): UnsafeTextReason | null {
  if (typeof value !== 'string') return 'control'
  if (CONTROL_RE.test(value)) return 'control'
  if (SCRIPT_RE.test(value)) return 'script'
  if (HTML_RE.test(value)) return 'html'
  if (PATH_RE.test(value)) return 'path'
  if (CODE_RE.test(value)) return 'code'
  return null
}

export function isSafeText(value: string): boolean {
  return typeof value === 'string' && findUnsafeText(value) === null
}

function safeTextSchema(max: number, label: string, options: { trim?: boolean; min?: number } = {}) {
  let schema = z.string({ error: `${label}必须是文本` }).max(max, `${label}超过长度上限（${max}）`)
  if (options.trim) schema = schema.trim()
  if (options.min !== undefined) schema = schema.min(options.min, `${label}不能为空`)
  return schema.superRefine((value, ctx) => {
    const reason = findUnsafeText(value)
    if (reason) {
      ctx.addIssue({ code: 'custom', message: `${label}包含不允许的内容（${UNSAFE_REASON_LABELS[reason]}）` })
    }
  })
}

const NonEmptySafeText = (max: number, label: string) => safeTextSchema(max, label, { trim: true, min: 1 })
const OptionalSafeText = (max: number, label: string) => safeTextSchema(max, label, { trim: true })

// ---------------------------------------------------------------------------
// Primitive schemas
// ---------------------------------------------------------------------------

export const PanelIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, '标识格式不正确（仅字母、数字、下划线、连字符，最长 64 位）')
export const WorkIdSchema = PanelIdSchema
export const FieldKeySchema = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/, '字段键只能由字母、数字、下划线或连字符组成，且以字母开头，最长 40 位')
export const SafeKeySchema = z
  .string()
  .regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/, '键只能由字母、数字、下划线或连字符组成，且以字母开头，最长 40 位')
export const SlotKeySchema = SafeKeySchema
export const StepKeySchema = SafeKeySchema
export const BlockIdSchema = SafeKeySchema
export const RoleIdSchema = SafeKeySchema
export const RequestIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:+=~-]{7,127}$/, 'requestId 需为 8～128 位安全字符（不含空白和斜杠）')
export const RevisionSchema = z.number().int().min(1).max(1_000_000_000)
export const IsoTimeSchema = z.string().datetime()
export const RefSchema = NonEmptySafeText(PANEL_LIMITS.ref, '引用')
export const SourceSchema = NonEmptySafeText(PANEL_LIMITS.source, '来源')

export const PanelKindSchema = z.enum(['quick', 'collab'])
export type PanelKind = z.infer<typeof PanelKindSchema>
export const PanelScopeSchema = z.enum(['personal', 'project'])
export type PanelScope = z.infer<typeof PanelScopeSchema>
export const PanelSourceKindSchema = z.enum(['blank', 'page', 'assistant', 'group', 'legacy'])
export type PanelSourceKind = z.infer<typeof PanelSourceKindSchema>
export const PanelViewSchema = z.enum(['design', 'use', 'history'])
export type PanelView = z.infer<typeof PanelViewSchema>
export const FieldKindSchema = z.enum(['text', 'textarea', 'number', 'select', 'checklist'])
export type FieldKind = z.infer<typeof FieldKindSchema>
export const BlockTypeSchema = z.enum(['inputs', 'steps', 'outputs', 'notes', 'review'])
export type BlockType = z.infer<typeof BlockTypeSchema>
export const WorkStatusSchema = z.enum(['draft', 'ready', 'archived'])
export type WorkStatus = z.infer<typeof WorkStatusSchema>

// ---------------------------------------------------------------------------
// 23 registered workbench pages (static whitelist)
// ---------------------------------------------------------------------------

export const PAGE_IDS = [
  'control',
  'team',
  'memory',
  'knowledge',
  'projects',
  'persona',
  'product-hub',
  'product-images',
  'template-posters',
  'poster-remake',
  'detail-page',
  'product-position',
  'titles',
  'video-script',
  'live-script',
  'xiaohongshu',
  'wechat-article',
  'moments',
  'voice',
  'digital-human',
  'extension',
  'account',
  'membership',
] as const
export type PageId = (typeof PAGE_IDS)[number]
export const PageIdSchema = z.enum(PAGE_IDS)

export interface PageDefinition {
  readonly id: PageId
  readonly label: string
  readonly primaryActionKey: string
  readonly inputFields: readonly string[]
  readonly outputSlotKeys: readonly string[]
}

interface PageInputDef {
  readonly label: string
  readonly kind: 'text' | 'textarea'
  readonly placeholder?: string
}

/**
 * Labels/kinds for every page input key. A page can only hand these keys to a
 * panel; any other key from the browser is ignored by the adapters.
 */
const PAGE_INPUT_FIELD_DEFS: Readonly<Record<string, PageInputDef>> = Object.freeze({
  projectGoal: { label: '项目目标', kind: 'textarea' },
  selectedMaterials: { label: '已选材料', kind: 'textarea' },
  groupRoom: { label: '工作群与话题', kind: 'text' },
  rolesNeeded: { label: '需要的岗位', kind: 'textarea' },
  teamScope: { label: '团队范围', kind: 'text' },
  memoryKind: { label: '记忆类型', kind: 'text' },
  memoryContent: { label: '记忆内容', kind: 'textarea' },
  memoryBasis: { label: '依据来源', kind: 'textarea' },
  sourceTitle: { label: '来源标题', kind: 'text' },
  excerpt: { label: '摘录与选段', kind: 'textarea' },
  usageScope: { label: '使用范围', kind: 'text' },
  projectStage: { label: '当前阶段', kind: 'text' },
  personaName: { label: '人设名称', kind: 'text' },
  channel: { label: '渠道', kind: 'text' },
  rules: { label: '规则条目', kind: 'textarea' },
  examples: { label: '正反例', kind: 'textarea' },
  productName: { label: '产品名称', kind: 'text' },
  specs: { label: '规格与事实', kind: 'textarea' },
  sellingPoints: { label: '卖点', kind: 'textarea' },
  evidence: { label: '依据材料', kind: 'textarea' },
  imageSpecs: { label: '图位与尺寸', kind: 'textarea' },
  referenceNotes: { label: '参考说明', kind: 'textarea' },
  templateScene: { label: '海报场景', kind: 'text' },
  headline: { label: '主标题', kind: 'text' },
  posterSize: { label: '画幅尺寸', kind: 'text' },
  referenceNote: { label: '参考图说明', kind: 'textarea' },
  replacementCopy: { label: '替换文案', kind: 'textarea' },
  rightsNote: { label: '权利说明', kind: 'textarea' },
  screenList: { label: '分屏结构', kind: 'textarea' },
  audience: { label: '目标受众', kind: 'text' },
  topic: { label: '主题与选题', kind: 'text' },
  platform: { label: '平台', kind: 'text' },
  bannedWords: { label: '禁语与禁用词', kind: 'text' },
  products: { label: '本场货品', kind: 'textarea' },
  timeSlot: { label: '时段', kind: 'text' },
  offers: { label: '有效条款与优惠', kind: 'textarea' },
  faq: { label: '问答清单', kind: 'textarea' },
  duration: { label: '时长', kind: 'text' },
  style: { label: '风格', kind: 'text' },
  materials: { label: '依据材料', kind: 'textarea' },
  outline: { label: '大纲', kind: 'textarea' },
  persona: { label: '人设', kind: 'text' },
  product: { label: '产品', kind: 'text' },
  channelRules: { label: '渠道规则', kind: 'textarea' },
  momentsGoal: { label: '本次目标', kind: 'text' },
  approvedScript: { label: '已审稿台词', kind: 'textarea' },
  voice: { label: '音色', kind: 'text' },
  segments: { label: '分段要求', kind: 'textarea' },
  avatar: { label: '数字人形象', kind: 'text' },
  aspectRatio: { label: '画幅', kind: 'text' },
  source: { label: '来源', kind: 'text' },
  usage: { label: '用途', kind: 'text' },
  accountRef: { label: '业务身份引用', kind: 'text' },
  assetScope: { label: '资产范围', kind: 'text' },
  membershipRef: { label: '会员引用', kind: 'text' },
})

const PAGE_DEFINITIONS: readonly PageDefinition[] = [
  { id: 'control', label: '总控台', primaryActionKey: 'dispatchWork', inputFields: ['projectGoal', 'selectedMaterials', 'groupRoom'], outputSlotKeys: ['planDraft', 'reviewNotes'] },
  { id: 'team', label: '我的团队', primaryActionKey: 'assignRole', inputFields: ['rolesNeeded', 'teamScope'], outputSlotKeys: ['roleDraft', 'reviewNotes'] },
  { id: 'memory', label: '我的记忆', primaryActionKey: 'confirmEntry', inputFields: ['memoryKind', 'memoryContent', 'memoryBasis'], outputSlotKeys: ['memoryDraft', 'reviewNotes'] },
  { id: 'knowledge', label: '知识库', primaryActionKey: 'selectExcerpt', inputFields: ['sourceTitle', 'excerpt', 'usageScope'], outputSlotKeys: ['knowledgeDraft', 'reviewNotes'] },
  { id: 'projects', label: '我的项目', primaryActionKey: 'bindPanel', inputFields: ['projectGoal', 'projectStage'], outputSlotKeys: ['projectDraft', 'reviewNotes'] },
  { id: 'persona', label: '人设账号卡', primaryActionKey: 'confirmRule', inputFields: ['personaName', 'channel', 'rules', 'examples'], outputSlotKeys: ['personaDraft', 'reviewNotes'] },
  { id: 'product-hub', label: '产品中心', primaryActionKey: 'confirmFact', inputFields: ['productName', 'specs', 'sellingPoints', 'evidence'], outputSlotKeys: ['productDraft', 'reviewNotes'] },
  { id: 'product-images', label: '产品细节图', primaryActionKey: 'planImages', inputFields: ['productName', 'imageSpecs', 'sellingPoints', 'referenceNotes'], outputSlotKeys: ['imagePlan', 'reviewNotes'] },
  { id: 'template-posters', label: '模板海报', primaryActionKey: 'fillPosterCopy', inputFields: ['templateScene', 'headline', 'sellingPoints', 'posterSize'], outputSlotKeys: ['posterDraft', 'reviewNotes'] },
  { id: 'poster-remake', label: '海报复刻', primaryActionKey: 'analyzeReference', inputFields: ['referenceNote', 'productName', 'replacementCopy', 'rightsNote'], outputSlotKeys: ['remakeDraft', 'reviewNotes'] },
  { id: 'detail-page', label: '电商详情页', primaryActionKey: 'composeDetail', inputFields: ['productName', 'specs', 'sellingPoints', 'screenList'], outputSlotKeys: ['detailDraft', 'reviewNotes'] },
  { id: 'product-position', label: '产品定位', primaryActionKey: 'draftPosition', inputFields: ['productName', 'audience', 'sellingPoints', 'evidence'], outputSlotKeys: ['positionDraft', 'reviewNotes'] },
  { id: 'titles', label: '爆款标题', primaryActionKey: 'draftTitles', inputFields: ['topic', 'audience', 'platform', 'bannedWords'], outputSlotKeys: ['titleDraft', 'reviewNotes'] },
  { id: 'video-script', label: '视频脚本', primaryActionKey: 'draftVideoScript', inputFields: ['productName', 'platform', 'duration', 'sellingPoints'], outputSlotKeys: ['videoScriptDraft', 'reviewNotes'] },
  { id: 'live-script', label: '直播脚本', primaryActionKey: 'draftLiveScript', inputFields: ['products', 'timeSlot', 'offers', 'faq'], outputSlotKeys: ['liveScriptDraft', 'reviewNotes'] },
  { id: 'xiaohongshu', label: '小红书工坊', primaryActionKey: 'draftNote', inputFields: ['topic', 'evidence', 'style', 'sellingPoints'], outputSlotKeys: ['noteDraft', 'reviewNotes'] },
  { id: 'wechat-article', label: '公众号工坊', primaryActionKey: 'draftArticle', inputFields: ['topic', 'materials', 'outline', 'style'], outputSlotKeys: ['articleDraft', 'reviewNotes'] },
  { id: 'moments', label: '朋友圈运营', primaryActionKey: 'receiveCopy', inputFields: ['persona', 'product', 'channelRules', 'momentsGoal'], outputSlotKeys: ['momentsDraft', 'reviewNotes'] },
  { id: 'voice', label: '配音工坊', primaryActionKey: 'prepareVoiceScript', inputFields: ['approvedScript', 'voice', 'segments'], outputSlotKeys: ['voiceDraft', 'reviewNotes'] },
  { id: 'digital-human', label: '数字人', primaryActionKey: 'prepareAvatarPlan', inputFields: ['approvedScript', 'avatar', 'voice', 'aspectRatio'], outputSlotKeys: ['avatarDraft', 'reviewNotes'] },
  { id: 'extension', label: '采集与素材', primaryActionKey: 'reviewCollected', inputFields: ['source', 'usage', 'excerpt', 'rightsNote'], outputSlotKeys: ['materialDraft', 'reviewNotes'] },
  { id: 'account', label: '账号与资产', primaryActionKey: 'readAssets', inputFields: ['accountRef', 'assetScope'], outputSlotKeys: ['assetSummary', 'reviewNotes'] },
  { id: 'membership', label: '会员方案', primaryActionKey: 'readRights', inputFields: ['membershipRef'], outputSlotKeys: ['rightsSummary', 'reviewNotes'] },
]

function freezePage(def: PageDefinition): PageDefinition {
  return Object.freeze({
    id: def.id,
    label: def.label,
    primaryActionKey: def.primaryActionKey,
    inputFields: Object.freeze([...def.inputFields]),
    outputSlotKeys: Object.freeze([...def.outputSlotKeys]),
  })
}

/** Static 23-page registry. This is the only source of page/action/slot keys. */
export const PAGE_REGISTRY: Readonly<Record<PageId, PageDefinition>> = Object.freeze(
  Object.fromEntries(PAGE_DEFINITIONS.map((def) => [def.id, freezePage(def)])) as Record<PageId, PageDefinition>,
)

export const PageDefinitionSchema = z
  .object({
    id: PageIdSchema,
    label: z.string().min(1).max(80),
    primaryActionKey: SafeKeySchema,
    inputFields: z.array(FieldKeySchema).min(1).max(16),
    outputSlotKeys: z.array(SlotKeySchema).min(1).max(8),
  })
  .strict()

export function getPageDefinition(pageId: PageId): PageDefinition {
  return PAGE_REGISTRY[pageId]
}

export function isAllowedPageInputKey(pageId: PageId, key: string): boolean {
  return PAGE_REGISTRY[pageId].inputFields.includes(key)
}

export function isAllowedPageOutputSlot(pageId: PageId, slot: string): boolean {
  return PAGE_REGISTRY[pageId].outputSlotKeys.includes(slot)
}

/** Fields a page suggests for a panel (editable; not persisted by this call). */
export function pageInputPanelFields(pageId: PageId): PanelField[] {
  const page = PAGE_REGISTRY[pageId]
  return page.inputFields.map((key) => {
    const def = PAGE_INPUT_FIELD_DEFS[key]
    return {
      key,
      label: def?.label ?? key,
      kind: def?.kind ?? 'text',
      required: false,
    }
  })
}

/** Only whitelisted page inputs survive; unsafe or unknown values are dropped. */
export function pickWhitelistedPageInputs(pageId: PageId, values: Readonly<Record<string, string>>): Record<string, string> {
  const page = PAGE_REGISTRY[pageId]
  const picked: Record<string, string> = {}
  for (const [key, value] of Object.entries(values)) {
    if (!page.inputFields.includes(key)) continue
    if (typeof value !== 'string' || value.length > PANEL_LIMITS.inputValue || !isSafeText(value)) continue
    picked[key] = value
  }
  return picked
}

// ---------------------------------------------------------------------------
// Panel domain schemas
// ---------------------------------------------------------------------------

export const PanelFieldSchema = z
  .object({
    key: FieldKeySchema,
    label: NonEmptySafeText(PANEL_LIMITS.fieldLabel, '字段标签'),
    kind: FieldKindSchema,
    required: z.boolean(),
    placeholder: OptionalSafeText(PANEL_LIMITS.fieldPlaceholder, '字段占位提示').optional(),
    options: z.array(NonEmptySafeText(PANEL_LIMITS.option, '选项')).min(1).max(PANEL_LIMITS.fieldOptions).optional(),
  })
  .strict()
  .superRefine((field, ctx) => {
    if (field.kind === 'select') {
      if (!field.options || field.options.length === 0) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: '下拉字段必须提供选项' })
      } else if (new Set(field.options).size !== field.options.length) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: '下拉字段的选项不能重复' })
      }
    } else if (field.options !== undefined) {
      ctx.addIssue({ code: 'custom', path: ['options'], message: '只有下拉字段可以设置选项' })
    }
  })
export type PanelField = z.infer<typeof PanelFieldSchema>

export const PanelBlockSchema = z
  .object({
    id: BlockIdSchema,
    type: BlockTypeSchema,
    title: NonEmptySafeText(PANEL_LIMITS.blockTitle, '分区标题'),
  })
  .strict()
export type PanelBlock = z.infer<typeof PanelBlockSchema>

export const PanelRoleSchema = z
  .object({
    id: RoleIdSchema,
    name: NonEmptySafeText(PANEL_LIMITS.roleName, '岗位名称'),
    brief: NonEmptySafeText(PANEL_LIMITS.roleBrief, '岗位职责'),
  })
  .strict()
export type PanelRole = z.infer<typeof PanelRoleSchema>

export const PanelStepSchema = z
  .object({
    key: StepKeySchema,
    name: NonEmptySafeText(PANEL_LIMITS.stepName, '步骤名称'),
    roleId: RoleIdSchema,
    dependsOn: z.array(StepKeySchema).max(PANEL_LIMITS.stepDependsOn),
    instruction: NonEmptySafeText(PANEL_LIMITS.stepInstruction, '步骤说明'),
    outputSlot: SlotKeySchema,
    reviewGate: z.boolean(),
  })
  .strict()
  .superRefine((step, ctx) => {
    if (new Set(step.dependsOn).size !== step.dependsOn.length) {
      ctx.addIssue({ code: 'custom', path: ['dependsOn'], message: 'dependsOn 不能重复引用同一步骤' })
    }
  })
export type PanelStep = z.infer<typeof PanelStepSchema>

/** Returns a cycle path (first key repeated at the end) or null. */
export function findStepDependencyCycle(steps: readonly Pick<PanelStep, 'key' | 'dependsOn'>[]): string[] | null {
  const deps = new Map<string, readonly string[]>()
  for (const step of steps) deps.set(step.key, step.dependsOn)
  const marks = new Map<string, 0 | 1 | 2>()
  const stack: string[] = []
  const visit = (key: string): string[] | null => {
    const mark = marks.get(key) ?? 0
    if (mark === 1) {
      const index = stack.indexOf(key)
      return [...stack.slice(index), key]
    }
    if (mark === 2) return null
    marks.set(key, 1)
    stack.push(key)
    for (const dep of deps.get(key) ?? []) {
      if (!deps.has(dep)) continue
      const found = visit(dep)
      if (found) return found
    }
    stack.pop()
    marks.set(key, 2)
    return null
  }
  for (const step of steps) {
    const found = visit(step.key)
    if (found) return found
  }
  return null
}

export interface PanelDraft {
  name: string
  description: string
  kind: PanelKind
  scope: PanelScope
  projectId: string | null
  pageId: PageId | null
  sourceKind: PanelSourceKind
  fields: PanelField[]
  blocks: PanelBlock[]
  roles: PanelRole[]
  steps: PanelStep[]
  defaultView: PanelView
}

/**
 * Cross-field safety checks shared by drafts, proposals and saved specs.
 * Zod v4's output inference can mark nullish spread fields optional, so accept
 * that structural shape here and still report missing project bindings.
 */
type PanelCoreCheckInput = Omit<PanelDraft, 'projectId' | 'pageId'> & {
  projectId?: string | null
  pageId?: string | null
}

export function validatePanelCore(value: PanelCoreCheckInput, ctx: z.RefinementCtx): void {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: 'custom', path, message })
  if (value.scope === 'project') {
    if (typeof value.projectId !== 'string' || value.projectId.trim() === '') issue(['projectId'], '项目范围的面板必须绑定 projectId')
  } else if (value.projectId !== null && value.projectId !== undefined) {
    issue(['projectId'], '个人范围的面板不能绑定项目，projectId 必须为 null')
  }

  const fieldKeys = new Set<string>()
  value.fields.forEach((field, index) => {
    if (fieldKeys.has(field.key)) issue(['fields', index, 'key'], `字段键重复：${field.key}`)
    fieldKeys.add(field.key)
  })

  const blockIds = new Set<string>()
  value.blocks.forEach((block, index) => {
    if (blockIds.has(block.id)) issue(['blocks', index, 'id'], `分区标识重复：${block.id}`)
    blockIds.add(block.id)
  })

  const roleIds = new Set<string>()
  value.roles.forEach((role, index) => {
    if (roleIds.has(role.id)) issue(['roles', index, 'id'], `岗位标识重复：${role.id}`)
    roleIds.add(role.id)
  })

  const stepKeys = new Set<string>()
  value.steps.forEach((step, index) => {
    if (stepKeys.has(step.key)) issue(['steps', index, 'key'], `步骤键重复：${step.key}`)
    stepKeys.add(step.key)
  })
  value.steps.forEach((step, index) => {
    if (!roleIds.has(step.roleId)) issue(['steps', index, 'roleId'], `步骤引用了未登记的岗位：${step.roleId}`)
    for (const dep of step.dependsOn) {
      if (!stepKeys.has(dep)) issue(['steps', index, 'dependsOn'], `步骤依赖了不存在的步骤：${dep}`)
    }
  })
  if (stepKeys.size > 0 && value.steps.some((step) => step.dependsOn.some((dep) => !stepKeys.has(dep)))) {
    // Already reported above; skip cycle detection on an incomplete graph.
    return
  }
  const cycle = findStepDependencyCycle(value.steps)
  if (cycle) issue(['steps'], `步骤依赖存在循环：${cycle.join(' → ')}`)
}

function panelCoreShape() {
  return {
    name: NonEmptySafeText(PANEL_LIMITS.name, '面板名称'),
    description: OptionalSafeText(PANEL_LIMITS.description, '面板说明'),
    kind: PanelKindSchema,
    scope: PanelScopeSchema,
    projectId: RefSchema.nullable(),
    pageId: PageIdSchema.nullable(),
    sourceKind: PanelSourceKindSchema,
    fields: z.array(PanelFieldSchema).max(PANEL_LIMITS.fields),
    blocks: z.array(PanelBlockSchema).max(PANEL_LIMITS.blocks),
    roles: z.array(PanelRoleSchema).max(PANEL_LIMITS.roles),
    steps: z.array(PanelStepSchema).max(PANEL_LIMITS.steps),
    defaultView: PanelViewSchema,
  }
}

export const PanelDraftSchema = z.object(panelCoreShape()).strict().superRefine(validatePanelCore)
export type PanelDraftInput = z.input<typeof PanelDraftSchema>

export const PanelSpecSchema = z
  .object({
    id: PanelIdSchema,
    revision: RevisionSchema,
    ...panelCoreShape(),
    pinned: z.boolean(),
    archived: z.boolean(),
    createdAt: IsoTimeSchema,
    updatedAt: IsoTimeSchema,
  })
  .strict()
  .superRefine(validatePanelCore)
export type PanelSpec = z.infer<typeof PanelSpecSchema>

export const PanelOutputSchema = z
  .object({
    slot: SlotKeySchema,
    text: NonEmptySafeText(PANEL_LIMITS.outputText, '交付内容'),
    source: SourceSchema,
    updatedAt: IsoTimeSchema,
  })
  .strict()
export type PanelOutput = z.infer<typeof PanelOutputSchema>

export const InputValueSchema = safeTextSchema(PANEL_LIMITS.inputValue, '输入值')

export const PanelInputsSchema = z
  .record(FieldKeySchema, InputValueSchema)
  .superRefine((value, ctx) => {
    const count = Object.keys(value).length
    if (count > PANEL_LIMITS.inputs) {
      ctx.addIssue({ code: 'custom', message: `输入字段数量超过上限（${PANEL_LIMITS.inputs}）` })
    }
  })
export type PanelInputs = z.infer<typeof PanelInputsSchema>

export const PanelWorkSchema = z
  .object({
    id: WorkIdSchema,
    revision: RevisionSchema,
    panelId: PanelIdSchema,
    panelRevision: RevisionSchema,
    name: NonEmptySafeText(PANEL_LIMITS.workName, '本次工作名称'),
    status: WorkStatusSchema,
    inputs: PanelInputsSchema,
    projectId: RefSchema.nullable(),
    personaId: RefSchema.nullable(),
    productId: RefSchema.nullable(),
    channel: RefSchema.nullable(),
    handoffText: OptionalSafeText(PANEL_LIMITS.handoffText, '交接文本'),
    conversationId: RefSchema.nullable(),
    outputs: z.array(PanelOutputSchema).max(PANEL_LIMITS.outputs),
    createdAt: IsoTimeSchema,
    updatedAt: IsoTimeSchema,
  })
  .strict()
export type PanelWork = z.infer<typeof PanelWorkSchema>

export const PanelActivitySchema = z
  .object({
    id: z.string().regex(/^act-[0-9]{1,12}$/, '活动编号格式不正确'),
    at: IsoTimeSchema,
    action: z.string().regex(/^[a-z]+(\.[a-z]+)+$/, '活动动作格式不正确').max(80),
    actor: RefSchema,
    panelId: PanelIdSchema.nullable(),
    workId: WorkIdSchema.nullable(),
    requestId: RequestIdSchema.nullable(),
    summary: NonEmptySafeText(PANEL_LIMITS.activitySummary, '活动摘要'),
  })
  .strict()
export type PanelActivity = z.infer<typeof PanelActivitySchema>

export const PanelSnapshotSchema = z
  .object({
    panels: z.array(PanelSpecSchema),
    works: z.array(PanelWorkSchema),
    activities: z.array(PanelActivitySchema),
  })
  .strict()
export type PanelSnapshot = z.infer<typeof PanelSnapshotSchema>

/**
 * Unsaved editable draft or suggestion (never persisted until `savePanel`).
 * `generatedBy: 'local-rule'` is explicit: local rules, not an AI model.
 */
export const PanelProposalSchema = z
  .object({
    proposalId: z.string().min(1).max(80),
    generatedBy: z.enum(['local-rule', 'page-template']),
    notice: NonEmptySafeText(240, '草案说明'),
    ...panelCoreShape(),
    missing: z.array(NonEmptySafeText(120, '缺项说明')).max(PANEL_LIMITS.proposalMissing),
  })
  .strict()
  .superRefine(validatePanelCore)
export type PanelProposal = z.infer<typeof PanelProposalSchema>

/**
 * Allowed output slots of a panel: every step.outputSlot, or (for a quick
 * panel with no steps) the id of an "outputs" block. Nothing else is receivable.
 */
export function declaredOutputSlots(panel: Pick<PanelSpec, 'steps' | 'blocks'>): string[] {
  const slots: string[] = []
  for (const step of panel.steps) {
    if (!slots.includes(step.outputSlot)) slots.push(step.outputSlot)
  }
  if (slots.length === 0) {
    for (const block of panel.blocks) {
      if (block.type === 'outputs' && !slots.includes(block.id)) slots.push(block.id)
    }
  }
  return slots
}

// ---------------------------------------------------------------------------
// Built-in page template factory (never persisted here)
// ---------------------------------------------------------------------------

const TEMPLATE_NOTICE = '本地规则生成的页面模板建议（未调用模型）；保存前可自由编辑。'

export function createPagePanelProposal(pageId: PageId): PanelProposal {
  const page = PAGE_REGISTRY[pageId]
  if (!page) throw new Error(`未登记的页面：${String(pageId)}`)
  const fields = pageInputPanelFields(pageId)
  const mainSlot = page.outputSlotKeys[0] ?? 'deliverable'
  const raw = {
    proposalId: `page-${pageId}-${globalThis.crypto.randomUUID()}`,
    generatedBy: 'page-template' as const,
    notice: TEMPLATE_NOTICE,
    name: `${page.label}工作面板`,
    description: `来自「${page.label}」页面的工作面板：填入本页输入，交付写入 ${mainSlot}，由本人确认后再回填本页。`,
    kind: 'collab' as const,
    scope: 'personal' as const,
    projectId: null,
    pageId,
    sourceKind: 'page' as const,
    fields,
    blocks: [
      { id: 'inputs', type: 'inputs' as const, title: '本页输入' },
      { id: 'steps', type: 'steps' as const, title: '手工步骤' },
      { id: 'outputs', type: 'outputs' as const, title: '交付与回填' },
      { id: 'review', type: 'review' as const, title: '本人确认' },
    ],
    roles: [{ id: 'owner', name: '本人', brief: `本人在「${page.label}」内按步骤完成并确认，不自动对外发布。` }],
    steps: [
      {
        key: 'deliver',
        name: `完成「${page.label}」`,
        roleId: 'owner',
        dependsOn: [],
        instruction: `按本次输入手工完成「${page.label}」的交付，只写入输出槽 ${mainSlot}；对外发布、付费或改动正式资料须另行由本人确认。`,
        outputSlot: mainSlot,
        reviewGate: true,
      },
    ],
    defaultView: 'design' as const,
    missing: [],
  }
  return PanelProposalSchema.parse(raw)
}

// ---------------------------------------------------------------------------
// Request schemas (all objects strict; route layer and service share them)
// ---------------------------------------------------------------------------

export const SnapshotRequestSchema = z.object({ requestId: RequestIdSchema.optional() }).strict()

export const ActivityRequestSchema = z
  .object({
    requestId: RequestIdSchema.optional(),
    limit: z.number().int().min(1).max(PANEL_LIMITS.maxActivities).optional(),
  })
  .strict()

export const SavePanelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    id: PanelIdSchema.optional(),
    expectedRevision: RevisionSchema.optional(),
    name: NonEmptySafeText(PANEL_LIMITS.name, '面板名称'),
    description: OptionalSafeText(PANEL_LIMITS.description, '面板说明').optional().default(''),
    kind: PanelKindSchema.optional().default('quick'),
    scope: PanelScopeSchema.optional().default('personal'),
    projectId: RefSchema.nullable().optional().default(null),
    pageId: PageIdSchema.nullable().optional().default(null),
    sourceKind: PanelSourceKindSchema.optional().default('blank'),
    fields: z.array(PanelFieldSchema).max(PANEL_LIMITS.fields).optional().default([]),
    blocks: z.array(PanelBlockSchema).max(PANEL_LIMITS.blocks).optional().default([]),
    roles: z.array(PanelRoleSchema).max(PANEL_LIMITS.roles).optional().default([]),
    steps: z.array(PanelStepSchema).max(PANEL_LIMITS.steps).optional().default([]),
    defaultView: PanelViewSchema.optional().default('design'),
    // A PanelProposal may be spread directly into the save request; these
    // suggestion-only fields are validated but never persisted.
    proposalId: z.string().min(1).max(80).optional(),
    generatedBy: z.enum(['local-rule', 'page-template']).optional(),
    notice: OptionalSafeText(240, '草案说明').optional(),
    missing: z.array(NonEmptySafeText(120, '缺项说明')).max(PANEL_LIMITS.proposalMissing).optional(),
  })
  .strict()
  .superRefine(validatePanelCore)
export type SavePanelInput = z.input<typeof SavePanelRequestSchema>

export const PinPanelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    id: PanelIdSchema,
    expectedRevision: RevisionSchema,
    pinned: z.boolean(),
  })
  .strict()

export const ArchivePanelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    id: PanelIdSchema,
    expectedRevision: RevisionSchema,
    archived: z.boolean(),
  })
  .strict()

export const DuplicatePanelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    id: PanelIdSchema,
    name: NonEmptySafeText(PANEL_LIMITS.name, '新面板名称').optional(),
  })
  .strict()

export const DeletePanelRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    id: PanelIdSchema,
    expectedRevision: RevisionSchema,
  })
  .strict()

export const PanelDeleteResultSchema = z.object({ id: PanelIdSchema, deleted: z.literal(true) }).strict()
export type PanelDeleteResult = z.infer<typeof PanelDeleteResultSchema>

export const ProposalFromTextRequestSchema = z
  .object({
    text: NonEmptySafeText(PANEL_LIMITS.proposalText, '描述文字'),
    pageId: PageIdSchema.nullable().optional(),
    requestId: RequestIdSchema.optional(),
  })
  .strict()
export type ProposalFromTextInput = z.input<typeof ProposalFromTextRequestSchema>

export const WorkCreateRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    panelId: PanelIdSchema,
    name: NonEmptySafeText(PANEL_LIMITS.workName, '本次工作名称').optional(),
    inputs: PanelInputsSchema.optional(),
    projectId: RefSchema.nullable().optional(),
    personaId: RefSchema.nullable().optional(),
    productId: RefSchema.nullable().optional(),
    channel: RefSchema.nullable().optional(),
  })
  .strict()
export type WorkCreateInput = z.input<typeof WorkCreateRequestSchema>

export const WorkUpdateRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    workId: WorkIdSchema,
    expectedRevision: RevisionSchema,
    inputs: PanelInputsSchema.optional(),
  })
  .strict()
export type WorkUpdateInput = z.input<typeof WorkUpdateRequestSchema>

export const WorkHandoffRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    workId: WorkIdSchema,
    expectedRevision: RevisionSchema,
    text: NonEmptySafeText(PANEL_LIMITS.handoffText, '交接文本'),
    conversationId: RefSchema.nullable().optional(),
  })
  .strict()
export type WorkHandoffInput = z.input<typeof WorkHandoffRequestSchema>

export const WorkReceiveRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    workId: WorkIdSchema,
    expectedRevision: RevisionSchema,
    slot: SlotKeySchema,
    text: NonEmptySafeText(PANEL_LIMITS.outputText, '交付内容'),
    source: SourceSchema.optional(),
  })
  .strict()
export type WorkReceiveInput = z.input<typeof WorkReceiveRequestSchema>

export const WorkReceiveResultSchema = z
  .object({
    work: PanelWorkSchema,
    output: PanelOutputSchema,
    slotVersion: z.number().int().min(1),
  })
  .strict()
export type PanelWorkReceiveResult = z.infer<typeof WorkReceiveResultSchema>

export const WorkListRequestSchema = z
  .object({
    requestId: RequestIdSchema.optional(),
    panelId: PanelIdSchema.optional(),
    projectId: RefSchema.optional(),
    status: WorkStatusSchema.optional(),
  })
  .strict()
export type WorkListInput = z.input<typeof WorkListRequestSchema>

export const WorkGetRequestSchema = z
  .object({
    requestId: RequestIdSchema.optional(),
    workId: WorkIdSchema,
  })
  .strict()

export const WorkArchiveRequestSchema = z
  .object({
    requestId: RequestIdSchema,
    workId: WorkIdSchema,
    expectedRevision: RevisionSchema,
  })
  .strict()

/** JSON-safe identifier for activity summaries etc. */
export function truncateCodePoints(value: string, max: number): string {
  const points = [...value]
  return points.length <= max ? value : points.slice(0, max).join('')
}
