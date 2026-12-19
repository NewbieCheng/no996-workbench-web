import { z } from 'zod'

/**
 * 记忆中枢 v1 共享协议：只依赖 Zod 与可序列化类型，不引用 Node / React / DSH。
 * 浏览器与本地 Node 服务共用这些 schema；服务端在边界显式映射并以 Zod strict 校验入参。
 */

export const BRAIN_CONTRACT_VERSION = 1
export const BRAIN_STATE_VERSION = 1
export const BRAIN_API_PREFIX = '/local/v1'
export const BRAIN_DELETE_TICKET_TTL_MS = 120_000
export const BRAIN_MAX_TITLE = 200
export const BRAIN_MAX_BODY = 60_000
export const BRAIN_MAX_SOURCE_TEXT = 20_000
export const BRAIN_MAX_TAGS = 30
export const BRAIN_MAX_SOURCES = 20
export const BRAIN_MAX_PROPOSAL_RATIONALE = 2_000
export const BRAIN_MAX_REVISION_NOTE = 1_000

export const BRAIN_DOCUMENT_STATUSES = ['active', 'archived'] as const
export type BrainDocumentStatus = (typeof BRAIN_DOCUMENT_STATUSES)[number]
export const BRAIN_SCOPES = ['personal', 'workspace', 'project'] as const
export type BrainScope = (typeof BRAIN_SCOPES)[number]
export const BRAIN_AUTHORITIES = [
  'user_confirmed',
  'user_authored',
  'imported',
  'ai_proposed',
  'policy_auto',
] as const
export type BrainAuthority = (typeof BRAIN_AUTHORITIES)[number]
/** 浏览器/用户写入可以声明的权限等级；policy_auto 只能由受限服务端路径授予。 */
export const BRAIN_SAVE_AUTHORITIES = ['user_confirmed', 'user_authored', 'imported', 'ai_proposed'] as const
export type BrainSaveAuthority = (typeof BRAIN_SAVE_AUTHORITIES)[number]
export const BRAIN_ATTRIBUTIONS = ['self', 'quoted', 'derived', 'other', 'ai'] as const
export type BrainAttribution = (typeof BRAIN_ATTRIBUTIONS)[number]
export const BRAIN_PRIVACY_LEVELS = ['private', 'internal', 'public'] as const
export type BrainPrivacy = (typeof BRAIN_PRIVACY_LEVELS)[number]
export const BRAIN_CONFIDENCES = ['high', 'medium', 'low'] as const
export type BrainConfidence = (typeof BRAIN_CONFIDENCES)[number]
export const BRAIN_SOURCE_KINDS = ['conversation', 'manual', 'document', 'import'] as const
export type BrainSourceKind = (typeof BRAIN_SOURCE_KINDS)[number]
export const BRAIN_PROPOSAL_SOURCE_KINDS = ['conversation', 'manual', 'document'] as const
export type BrainProposalSourceKind = (typeof BRAIN_PROPOSAL_SOURCE_KINDS)[number]
export const BRAIN_PROPOSAL_KINDS = ['new', 'update', 'conflict'] as const
export type BrainProposalKind = (typeof BRAIN_PROPOSAL_KINDS)[number]
export const BRAIN_PROPOSAL_STATUSES = ['pending', 'accepted', 'rejected'] as const
export type BrainProposalStatus = (typeof BRAIN_PROPOSAL_STATUSES)[number]
export const BRAIN_ENTITY_TYPES = ['project', 'persona', 'product'] as const
export type BrainEntityType = (typeof BRAIN_ENTITY_TYPES)[number]
export const BRAIN_ENTITY_STATUSES = ['active', 'archived'] as const
export type BrainEntityStatus = (typeof BRAIN_ENTITY_STATUSES)[number]
export const BRAIN_TEMPLATE_FIELD_KINDS = ['text', 'textarea', 'tags', 'select'] as const
export type BrainTemplateFieldKind = (typeof BRAIN_TEMPLATE_FIELD_KINDS)[number]
export const BRAIN_BINDING_KEYS = ['personaId', 'productId', 'channel', 'module', 'ruleKey'] as const
export type BrainBindingKey = (typeof BRAIN_BINDING_KEYS)[number]
export const BRAIN_SEARCH_MODES = ['current', 'history'] as const
export type BrainSearchMode = (typeof BRAIN_SEARCH_MODES)[number]
export const BRAIN_ACTIVITY_KINDS = [
  'document.created',
  'document.updated',
  'document.archived',
  'document.unarchived',
  'document.restored',
  'document.deleted',
  'proposal.created',
  'proposal.updated',
  'proposal.accepted',
  'proposal.rejected',
  'proposal.conflict',
  'entity.created',
  'entity.renamed',
  'entity.archived',
  'template.saved',
  'settings.updated',
] as const
export type BrainActivityKind = (typeof BRAIN_ACTIVITY_KINDS)[number]

export const BRAIN_ERROR_CODES = [
  'INVALID_INPUT',
  'NOT_FOUND',
  'REQUEST_CONFLICT',
  'STORAGE_UNAVAILABLE',
  'INTERNAL_ERROR',
] as const
export type BrainErrorCode = (typeof BRAIN_ERROR_CODES)[number]
/** 复用既有 Failure.action 枚举，便于直接通过 ErrorBodySchema。 */
export const BRAIN_ERROR_ACTIONS = ['setup', 'reconnect', 'review', 'wait', 'none'] as const
export type BrainErrorAction = (typeof BRAIN_ERROR_ACTIONS)[number]

export const BrainErrorBodySchema = z
  .object({
    error: z
      .object({
        code: z.enum(BRAIN_ERROR_CODES),
        message: z.string().min(1).max(500),
        action: z.enum(BRAIN_ERROR_ACTIONS),
      })
      .strict(),
  })
  .strict()
export type BrainErrorBody = z.infer<typeof BrainErrorBodySchema>

// ---------------------------------------------------------------------------
// 基础标量与安全字符校验
// ---------------------------------------------------------------------------

/** 安全标识：不允许空白、路径分隔符、控制字符，且不得以点段开头。 */
export const BrainSafeKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/, 'must be a safe identifier')
export const BrainDocumentIdSchema = z
  .string()
  .regex(/^mem_[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, 'invalid memory id')
export const BrainProposalIdSchema = z
  .string()
  .regex(/^prop_[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, 'invalid proposal id')
export const BrainEntityIdSchema = z
  .string()
  .regex(/^(?:prj|per|prd)_[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, 'invalid entity id')
export const BrainTemplateKeySchema = z
  .string()
  .regex(/^[a-z][a-z0-9_-]{0,47}$/, 'invalid template key')
export const BrainTemplateFieldKeySchema = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,31}$/, 'invalid template field key')
export const BrainRequestIdSchema = z.string().uuid()
export const BrainIdempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/, 'invalid idempotency key')
export const BrainHashSchema = z.string().regex(/^[0-9a-f]{64}$/, 'invalid sha256 hash')
export const BrainTicketSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{24,200}$/, 'invalid delete ticket')
/** RFC 3339 时间；服务端统一规范化成 UTC ISO 字符串。 */
export const BrainTimestampSchema = z.string().datetime({ offset: true })

export const BrainTitleSchema = z.string().trim().min(1).max(BRAIN_MAX_TITLE)
export const BrainBodySchema = z.string().max(BRAIN_MAX_BODY)
export const BrainTagSchema = z.string().trim().min(1).max(40)
export const BrainTagsSchema = z.array(BrainTagSchema).max(BRAIN_MAX_TAGS)
export const BrainSourceKindSchema = z.enum(BRAIN_SOURCE_KINDS)
export const BrainProposalSourceKindSchema = z.enum(BRAIN_PROPOSAL_SOURCE_KINDS)
export const BrainEntityNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine((value) => !/[\u0000-\u001f\u007f]/.test(value), 'name must not contain control characters')
export const BrainEntityDescriptionSchema = z.string().trim().max(240)

export const BrainBindingsSchema = z
  .object({
    personaId: BrainSafeKeySchema.optional(),
    productId: BrainSafeKeySchema.optional(),
    channel: BrainSafeKeySchema.optional(),
    module: BrainSafeKeySchema.optional(),
    ruleKey: BrainSafeKeySchema.optional(),
  })
  .strict()
export type BrainBindings = z.infer<typeof BrainBindingsSchema>

export const BrainBindingsPatchSchema = z
  .object({
    personaId: BrainSafeKeySchema.nullable().optional(),
    productId: BrainSafeKeySchema.nullable().optional(),
    channel: BrainSafeKeySchema.nullable().optional(),
    module: BrainSafeKeySchema.nullable().optional(),
    ruleKey: BrainSafeKeySchema.nullable().optional(),
  })
  .strict()
export type BrainBindingsPatch = z.infer<typeof BrainBindingsPatchSchema>

export const BrainSourceSchema = z
  .object({
    kind: BrainSourceKindSchema,
    text: z.string().max(BRAIN_MAX_SOURCE_TEXT),
  })
  .strict()
export type BrainSource = z.infer<typeof BrainSourceSchema>

export const BrainSourceInputSchema = z
  .object({
    kind: BrainSourceKindSchema,
    text: z.string().max(BRAIN_MAX_SOURCE_TEXT).optional(),
  })
  .strict()

// ---------------------------------------------------------------------------
// 文档与可编辑字段
// ---------------------------------------------------------------------------

const editablePatchShape = {
  type: BrainSafeKeySchema.optional(),
  title: BrainTitleSchema.optional(),
  body: BrainBodySchema.optional(),
  scope: z.enum(BRAIN_SCOPES).optional(),
  projectId: BrainSafeKeySchema.nullable().optional(),
  bindings: BrainBindingsPatchSchema.optional(),
  templateKey: BrainTemplateKeySchema.optional(),
  templateVersion: z.number().int().positive().max(1_000_000).optional(),
  authority: z.enum(BRAIN_SAVE_AUTHORITIES).optional(),
  attribution: z.enum(BRAIN_ATTRIBUTIONS).optional(),
  privacy: z.enum(BRAIN_PRIVACY_LEVELS).optional(),
  confidence: z.enum(BRAIN_CONFIDENCES).optional(),
  validFrom: BrainTimestampSchema.optional(),
  validTo: BrainTimestampSchema.nullable().optional(),
  tags: BrainTagsSchema.optional(),
  sources: z.array(BrainSourceInputSchema).max(BRAIN_MAX_SOURCES).optional(),
  revisionNote: z.string().trim().max(BRAIN_MAX_REVISION_NOTE).optional(),
}

/** 局部编辑字段（title/body 可缺省）：用于覆盖提案或“修改后接受”。 */
export const BrainEditablePatchSchema = z.object(editablePatchShape).strict()
export type BrainEditablePatch = z.infer<typeof BrainEditablePatchSchema>

/** 归一化后的文档可编辑字段（不含 id/revision/状态与时间线控制字段）。 */
export const BrainDocumentDraftSchema = z
  .object({
    type: BrainSafeKeySchema,
    title: BrainTitleSchema,
    body: BrainBodySchema,
    scope: z.enum(BRAIN_SCOPES),
    projectId: BrainSafeKeySchema.nullable(),
    bindings: BrainBindingsSchema,
    templateKey: BrainTemplateKeySchema,
    templateVersion: z.number().int().positive().max(1_000_000),
    authority: z.enum(BRAIN_SAVE_AUTHORITIES),
    attribution: z.enum(BRAIN_ATTRIBUTIONS),
    privacy: z.enum(BRAIN_PRIVACY_LEVELS),
    confidence: z.enum(BRAIN_CONFIDENCES),
    validFrom: BrainTimestampSchema,
    validTo: BrainTimestampSchema.nullable(),
    tags: z.array(BrainTagSchema).max(BRAIN_MAX_TAGS),
    sources: z.array(BrainSourceSchema).max(BRAIN_MAX_SOURCES),
    revisionNote: z.string().max(BRAIN_MAX_REVISION_NOTE),
  })
  .strict()
export type BrainDocumentDraft = z.infer<typeof BrainDocumentDraftSchema>

export const BrainDocumentSchema = z
  .object({
    id: BrainDocumentIdSchema,
    revision: z.number().int().positive(),
    previousRevision: z.number().int().positive().nullable(),
    /** 当前版本完整内容的 SHA-256；用于乐观并发与冲突校验。 */
    hash: BrainHashSchema,
    type: BrainSafeKeySchema,
    title: BrainTitleSchema,
    body: BrainBodySchema,
    status: z.enum(BRAIN_DOCUMENT_STATUSES),
    scope: z.enum(BRAIN_SCOPES),
    projectId: BrainSafeKeySchema.nullable(),
    bindings: BrainBindingsSchema,
    templateKey: BrainTemplateKeySchema,
    templateVersion: z.number().int().positive().max(1_000_000),
    authority: z.enum(BRAIN_AUTHORITIES),
    attribution: z.enum(BRAIN_ATTRIBUTIONS),
    privacy: z.enum(BRAIN_PRIVACY_LEVELS),
    confidence: z.enum(BRAIN_CONFIDENCES),
    createdAt: BrainTimestampSchema,
    updatedAt: BrainTimestampSchema,
    validFrom: BrainTimestampSchema,
    validTo: BrainTimestampSchema.nullable(),
    tags: z.array(BrainTagSchema).max(BRAIN_MAX_TAGS),
    sources: z.array(BrainSourceSchema).max(BRAIN_MAX_SOURCES),
    revisionNote: z.string().max(BRAIN_MAX_REVISION_NOTE),
    /** 由历史版本恢复而来时记录来源版本号；普通保存为 null。 */
    restoredFrom: z.number().int().positive().nullable(),
  })
  .strict()
export type BrainDocument = z.infer<typeof BrainDocumentSchema>

export const BrainRevisionMetaSchema = z
  .object({
    id: BrainDocumentIdSchema,
    revision: z.number().int().positive(),
    previousRevision: z.number().int().positive().nullable(),
    hash: BrainHashSchema,
    type: BrainSafeKeySchema,
    title: BrainTitleSchema,
    status: z.enum(BRAIN_DOCUMENT_STATUSES),
    authority: z.enum(BRAIN_AUTHORITIES),
    attribution: z.enum(BRAIN_ATTRIBUTIONS),
    privacy: z.enum(BRAIN_PRIVACY_LEVELS),
    confidence: z.enum(BRAIN_CONFIDENCES),
    createdAt: BrainTimestampSchema,
    updatedAt: BrainTimestampSchema,
    revisionNote: z.string().max(BRAIN_MAX_REVISION_NOTE),
    restoredFrom: z.number().int().positive().nullable(),
  })
  .strict()
export type BrainRevisionMeta = z.infer<typeof BrainRevisionMetaSchema>

export const BrainHistoryEntrySchema = z
  .object({
    meta: BrainRevisionMetaSchema,
    /** 该修订的不可变完整快照。 */
    document: BrainDocumentSchema,
  })
  .strict()
export const BrainHistorySchema = z
  .object({
    id: BrainDocumentIdSchema,
    currentRevision: z.number().int().positive(),
    revisions: z.array(BrainHistoryEntrySchema),
  })
  .strict()
export type BrainHistory = z.infer<typeof BrainHistorySchema>

// ---------------------------------------------------------------------------
// 模板（内置 + 用户自定义）
// ---------------------------------------------------------------------------

export const BrainTemplateFieldSchema = z
  .object({
    key: BrainTemplateFieldKeySchema,
    label: z.string().trim().min(1).max(40),
    kind: z.enum(BRAIN_TEMPLATE_FIELD_KINDS),
    required: z.boolean(),
    options: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  })
  .strict()
export type BrainTemplateField = z.infer<typeof BrainTemplateFieldSchema>

export const BrainTemplateFieldInputSchema = z
  .object({
    key: BrainTemplateFieldKeySchema,
    label: z.string().trim().min(1).max(40),
    kind: z.enum(BRAIN_TEMPLATE_FIELD_KINDS).default('text'),
    required: z.boolean().default(false),
    options: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  })
  .strict()

export const BrainTemplateSchema = z
  .object({
    key: BrainTemplateKeySchema,
    name: z.string().trim().min(1).max(60),
    description: z.string().trim().max(240),
    fields: z.array(BrainTemplateFieldSchema).max(30),
    version: z.number().int().positive(),
    builtIn: z.boolean(),
    createdAt: BrainTimestampSchema.nullable(),
    updatedAt: BrainTimestampSchema.nullable(),
  })
  .strict()
export type BrainTemplate = z.infer<typeof BrainTemplateSchema>

const BUILTIN_TEMPLATE_DEFS: ReadonlyArray<{
  key: string
  name: string
  description: string
  fields: ReadonlyArray<BrainTemplateField>
}> = [
  {
    key: 'profile',
    name: '本人档案',
    description: '姓名、身份、所在地等本人事实；仅由本人确认，不由 AI 推断身份。',
    fields: [
      { key: 'fact', label: '本人事实', kind: 'textarea', required: true },
      { key: 'applicability', label: '适用任务', kind: 'tags', required: false },
    ],
  },
  {
    key: 'preference',
    name: '个人偏好',
    description: '偏好、例外和适用任务；默认不跨项目自动提供。',
    fields: [
      { key: 'preference', label: '偏好', kind: 'textarea', required: true },
      { key: 'exception', label: '例外', kind: 'textarea', required: false },
      { key: 'applicability', label: '适用任务', kind: 'tags', required: false },
    ],
  },
  {
    key: 'persona',
    name: '人设定位',
    description: '人设的定位、受众、表达边界与原句样文；不自动写入本人身份。',
    fields: [
      { key: 'positioning', label: '定位', kind: 'textarea', required: true },
      { key: 'boundary', label: '表达边界', kind: 'textarea', required: false },
      { key: 'platform', label: '平台', kind: 'text', required: false },
      { key: 'originals', label: '原始样文', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'writing_rule',
    name: '写作规则',
    description: '某个人设在某渠道的写法、反例与禁用表达；按人设和渠道收窄。',
    fields: [
      { key: 'rule', label: '规则', kind: 'textarea', required: true },
      { key: 'counterexample', label: '反例', kind: 'textarea', required: false },
      { key: 'banned', label: '禁用表达', kind: 'tags', required: false },
      { key: 'reference', label: '参考原句', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'product_fact',
    name: '产品事实',
    description: '产品属性、值、单位、来源与有效期；价格和规格需复核。',
    fields: [
      { key: 'attribute', label: '属性', kind: 'text', required: true },
      { key: 'value', label: '值', kind: 'text', required: true },
      { key: 'unit', label: '单位', kind: 'text', required: false },
      { key: 'basis', label: '依据', kind: 'textarea', required: false },
      { key: 'validity', label: '有效期', kind: 'text', required: false },
    ],
  },
  {
    key: 'selling_point',
    name: '核心卖点',
    description: '有事实支撑的卖点、适用场景与表达边界。',
    fields: [
      { key: 'point', label: '卖点', kind: 'textarea', required: true },
      { key: 'evidence', label: '支撑依据', kind: 'textarea', required: false },
      { key: 'scenes', label: '适用场景', kind: 'tags', required: false },
      { key: 'boundary', label: '表达边界', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'audience_insight',
    name: '用户洞察',
    description: '对目标受众的假设与依据；不能替代产品事实或真实证言。',
    fields: [
      { key: 'insight', label: '洞察', kind: 'textarea', required: true },
      { key: 'evidence', label: '依据', kind: 'textarea', required: false },
      { key: 'audience', label: '适用人群', kind: 'tags', required: false },
    ],
  },
  {
    key: 'knowledge',
    name: '知识资料',
    description: '资料原文与条件、出处；原件与结论分开保存。',
    fields: [
      { key: 'original', label: '资料原文', kind: 'textarea', required: true },
      { key: 'conditions', label: '适用条件', kind: 'textarea', required: false },
      { key: 'origin', label: '出处', kind: 'text', required: false },
    ],
  },
  {
    key: 'case',
    name: '案例',
    description: '背景、过程、结果与反例；不得夸大为效果承诺。',
    fields: [
      { key: 'background', label: '背景', kind: 'textarea', required: true },
      { key: 'approach', label: '做法', kind: 'textarea', required: false },
      { key: 'result', label: '结果', kind: 'textarea', required: false },
      { key: 'counterexample', label: '反例', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'experience',
    name: '经验复盘',
    description: '适用条件、做法、结果和教训。',
    fields: [
      { key: 'lesson', label: '经验', kind: 'textarea', required: true },
      { key: 'conditions', label: '适用条件', kind: 'textarea', required: false },
      { key: 'counterexample', label: '反例', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'decision',
    name: '项目决策',
    description: '结论、备选项、变更原因与关联成果；决策需人工确认。',
    fields: [
      { key: 'conclusion', label: '结论', kind: 'textarea', required: true },
      { key: 'alternatives', label: '备选项', kind: 'textarea', required: false },
      { key: 'reason', label: '原因', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'project_state',
    name: '项目进展',
    description: '里程碑、当前进度与风险；可授权短期自动更新并必须带失效时间。',
    fields: [
      { key: 'progress', label: '当前进展', kind: 'textarea', required: true },
      { key: 'milestones', label: '里程碑', kind: 'tags', required: false },
      { key: 'risk', label: '风险', kind: 'textarea', required: false },
    ],
  },
  {
    key: 'blank',
    name: '空白笔记',
    description: '标题与自由正文，无附加字段。',
    fields: [],
  },
]

export const BRAIN_BUILTIN_TEMPLATE_KEYS = BUILTIN_TEMPLATE_DEFS.map((item) => item.key) as readonly string[]
export type BrainBuiltinTemplateKey = (typeof BUILTIN_TEMPLATE_DEFS)[number]['key']

export const BRAIN_BUILTIN_TEMPLATES: readonly BrainTemplate[] = BUILTIN_TEMPLATE_DEFS.map((item) =>
  BrainTemplateSchema.parse({
    key: item.key,
    name: item.name,
    description: item.description,
    fields: item.fields.map((field) => ({ ...field })),
    version: 1,
    builtIn: true,
    createdAt: null,
    updatedAt: null,
  }),
)

// ---------------------------------------------------------------------------
// 主体（项目 / 人设 / 产品）
// ---------------------------------------------------------------------------

export const BrainEntitySchema = z
  .object({
    id: BrainEntityIdSchema,
    type: z.enum(BRAIN_ENTITY_TYPES),
    name: BrainEntityNameSchema,
    description: BrainEntityDescriptionSchema,
    status: z.enum(BRAIN_ENTITY_STATUSES),
    revision: z.number().int().positive(),
    createdAt: BrainTimestampSchema,
    updatedAt: BrainTimestampSchema,
  })
  .strict()
export type BrainEntity = z.infer<typeof BrainEntitySchema>

// ---------------------------------------------------------------------------
// 候选提案
// ---------------------------------------------------------------------------

export const BrainProposalDiffChangeSchema = z
  .object({
    field: z.string().min(1).max(60),
    before: z.unknown(),
    after: z.unknown(),
  })
  .strict()
export type BrainProposalDiffChange = z.infer<typeof BrainProposalDiffChangeSchema>

export const BrainProposalDiffSchema = z
  .object({
    baseRevision: z.number().int().positive().nullable(),
    changes: z.array(BrainProposalDiffChangeSchema),
  })
  .strict()
export type BrainProposalDiff = z.infer<typeof BrainProposalDiffSchema>

export const BrainProposalSchema = z
  .object({
    id: BrainProposalIdSchema,
    /** new=新建；update=针对某目标版本的修改；conflict=接受时发现目标已有新版本。 */
    kind: z.enum(BRAIN_PROPOSAL_KINDS),
    status: z.enum(BRAIN_PROPOSAL_STATUSES),
    sourceKind: BrainProposalSourceKindSchema,
    /** 用户选中的原话/材料文本；服务端不声称已校验真实会话。 */
    sourceText: z.string().max(BRAIN_MAX_SOURCE_TEXT),
    rationale: z.string().max(BRAIN_MAX_PROPOSAL_RATIONALE),
    targetId: BrainDocumentIdSchema.nullable(),
    /** 创建/更新提案时目标的修订号；接受时用于检测目标是否已变化。 */
    baseRevision: z.number().int().positive().nullable(),
    proposed: BrainDocumentDraftSchema,
    /** 审核时“修改后接受”采用的覆盖字段；尚无则为 null。 */
    overrides: BrainEditablePatchSchema.nullable(),
    diff: BrainProposalDiffSchema.nullable(),
    createdAt: BrainTimestampSchema,
    updatedAt: BrainTimestampSchema,
    reviewedAt: BrainTimestampSchema.nullable(),
    acceptedDocumentId: BrainDocumentIdSchema.nullable(),
    acceptedRevision: z.number().int().positive().nullable(),
  })
  .strict()
export type BrainProposal = z.infer<typeof BrainProposalSchema>

// ---------------------------------------------------------------------------
// 活动、设置、引擎、快照与状态
// ---------------------------------------------------------------------------

export const BrainActivitySchema = z
  .object({
    id: z.string().min(3).max(40),
    seq: z.number().int().positive(),
    at: BrainTimestampSchema,
    kind: z.enum(BRAIN_ACTIVITY_KINDS),
    /** 只含固定操作摘要，不含标题、正文或原话。 */
    summary: z.string().min(1).max(200),
    documentId: BrainDocumentIdSchema.nullable(),
    revision: z.number().int().positive().nullable(),
    proposalId: BrainProposalIdSchema.nullable(),
    entityId: BrainEntityIdSchema.nullable(),
    templateKey: BrainTemplateKeySchema.nullable(),
    actor: z.enum(['user', 'system']),
  })
  .strict()
export type BrainActivity = z.infer<typeof BrainActivitySchema>

export const BrainSettingsSchema = z
  .object({
    /** 自动建议（仅保存意图；本地引擎未连接时不执行自动提取）。 */
    autoSuggest: z.boolean(),
    autoCapture: z.boolean(),
    idleReview: z.boolean(),
    defaultProjectId: BrainSafeKeySchema.nullable(),
    defaultPrivacy: z.enum(BRAIN_PRIVACY_LEVELS),
    maxRecallItems: z.number().int().min(1).max(5),
    revision: z.number().int().nonnegative(),
    updatedAt: BrainTimestampSchema,
  })
  .strict()
export type BrainSettings = z.infer<typeof BrainSettingsSchema>

export const BrainEngineStatusSchema = z
  .object({
    mode: z.literal('local'),
    state: z.enum(['ready', 'degraded']),
    version: z.string().min(1).max(60),
    /** 旧 MyBrain 库内字段；No996 Memory Engine 的实时状态与开关以 /memory/overview 为准。 */
    pluginConnected: z.literal(false),
    semanticSearch: z.literal(false),
    autoCaptureActive: z.literal(false),
    idleReviewActive: z.literal(false),
    strategy: z.literal('local-manual'),
    searchBackend: z.enum(['in-process-scan', 'sqlite-fts5']),
    indexState: z.enum(['not_built', 'ready', 'dirty']),
    supportedModes: z.array(z.enum(BRAIN_SEARCH_MODES)),
    lastErrorCode: z.string().nullable(),
  })
  .strict()
export type BrainEngineStatus = z.infer<typeof BrainEngineStatusSchema>

export const BrainSnapshotSchema = z
  .object({
    revision: z.number().int().nonnegative(),
    /** 仅当前头版本：active + archived。 */
    documents: z.array(BrainDocumentSchema),
    templates: z.array(BrainTemplateSchema),
    entities: z.array(BrainEntitySchema),
    proposals: z.array(BrainProposalSchema),
    activities: z.array(BrainActivitySchema),
    settings: BrainSettingsSchema,
    engine: BrainEngineStatusSchema,
  })
  .strict()
export type BrainSnapshot = z.infer<typeof BrainSnapshotSchema>

export const BrainStatusSchema = z
  .object({
    state: z.enum(['ready', 'degraded']),
    engine: BrainEngineStatusSchema,
    vaultId: z.string().min(1).max(80),
    policyVersion: z.number().int().positive(),
    contractVersion: z.number().int().positive(),
    snapshotRevision: z.number().int().nonnegative(),
    storage: z
      .object({
        stateVersion: z.number().int().positive(),
        healthy: z.boolean(),
      })
      .strict(),
    index: z
      .object({
        backend: z.literal('in-process-scan'),
        state: z.literal('linear-scan'),
        semanticSearch: z.literal(false),
      })
      .strict(),
    counts: z
      .object({
        documents: z.number().int().nonnegative(),
        activeDocuments: z.number().int().nonnegative(),
        archivedDocuments: z.number().int().nonnegative(),
        revisions: z.number().int().nonnegative(),
        templates: z.number().int().nonnegative(),
        entities: z.number().int().nonnegative(),
        activeEntities: z.number().int().nonnegative(),
        proposals: z.number().int().nonnegative(),
        pendingProposals: z.number().int().nonnegative(),
        activities: z.number().int().nonnegative(),
      })
      .strict(),
  })
  .strict()
export type BrainStatus = z.infer<typeof BrainStatusSchema>

// ---------------------------------------------------------------------------
// 写入请求（全部 strict；不接受 principalId / 任意路径 / 插件名）
// ---------------------------------------------------------------------------

const writeMetaShape = {
  requestId: BrainRequestIdSchema.optional(),
  idempotencyKey: BrainIdempotencyKeySchema.optional(),
}

export const BrainDocumentSaveRequestSchema = z
  .object({
    ...editablePatchShape,
    title: BrainTitleSchema,
    body: BrainBodySchema.optional(),
    status: z.enum(BRAIN_DOCUMENT_STATUSES).optional(),
    id: BrainDocumentIdSchema.optional(),
    expectedRevision: z.number().int().positive().optional(),
    expectedHash: BrainHashSchema.optional(),
    sourceKind: BrainProposalSourceKindSchema.optional(),
    sourceText: z.string().max(BRAIN_MAX_SOURCE_TEXT).optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainDocumentSaveRequest = z.infer<typeof BrainDocumentSaveRequestSchema>

export const BrainArchiveRequestSchema = z
  .object({
    id: BrainDocumentIdSchema,
    expectedRevision: z.number().int().positive(),
    expectedHash: BrainHashSchema.optional(),
    archived: z.boolean().optional(),
    revisionNote: z.string().trim().max(BRAIN_MAX_REVISION_NOTE).optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainArchiveRequest = z.infer<typeof BrainArchiveRequestSchema>

export const BrainRestoreRequestSchema = z
  .object({
    id: BrainDocumentIdSchema,
    targetRevision: z.number().int().positive(),
    expectedRevision: z.number().int().positive(),
    expectedHash: BrainHashSchema.optional(),
    revisionNote: z.string().trim().max(BRAIN_MAX_REVISION_NOTE).optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainRestoreRequest = z.infer<typeof BrainRestoreRequestSchema>

export const BrainHistoryRequestSchema = z.object({ id: BrainDocumentIdSchema }).strict()
export type BrainHistoryRequest = z.infer<typeof BrainHistoryRequestSchema>

export const BrainDeletePreviewRequestSchema = z
  .object({
    id: BrainDocumentIdSchema,
    expectedRevision: z.number().int().positive(),
    expectedHash: BrainHashSchema,
  })
  .strict()
export type BrainDeletePreviewRequest = z.infer<typeof BrainDeletePreviewRequestSchema>

export const BrainDeleteConfirmRequestSchema = z
  .object({
    id: BrainDocumentIdSchema,
    ticket: BrainTicketSchema,
    ...writeMetaShape,
  })
  .strict()
export type BrainDeleteConfirmRequest = z.infer<typeof BrainDeleteConfirmRequestSchema>

export const BrainProposalCreateRequestSchema = z
  .object({
    ...editablePatchShape,
    title: BrainTitleSchema,
    body: BrainBodySchema,
    proposalId: BrainProposalIdSchema.optional(),
    targetId: BrainDocumentIdSchema.optional(),
    sourceKind: BrainProposalSourceKindSchema.optional(),
    sourceText: z.string().max(BRAIN_MAX_SOURCE_TEXT).optional(),
    rationale: z.string().trim().max(BRAIN_MAX_PROPOSAL_RATIONALE).optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainProposalCreateRequest = z.infer<typeof BrainProposalCreateRequestSchema>

export const BrainProposalReviewRequestSchema = z
  .object({
    proposalId: BrainProposalIdSchema,
    decision: z.enum(['accept', 'reject']),
    overrides: BrainEditablePatchSchema.optional(),
    /** 目标版本已变化时的显式决定：保留双方（另存新记忆）或覆盖当前目标。 */
    resolution: z.enum(['keep_both', 'overwrite']).optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainProposalReviewRequest = z.infer<typeof BrainProposalReviewRequestSchema>

export const BrainEntityRequestSchema = z
  .object({
    action: z.enum(['create', 'rename', 'archive']),
    type: z.enum(BRAIN_ENTITY_TYPES).optional(),
    name: BrainEntityNameSchema.optional(),
    description: BrainEntityDescriptionSchema.optional(),
    id: BrainEntityIdSchema.optional(),
    expectedRevision: z.number().int().positive().optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainEntityRequest = z.infer<typeof BrainEntityRequestSchema>

export const BrainTemplateSaveRequestSchema = z
  .object({
    key: BrainTemplateKeySchema.optional(),
    name: z.string().trim().min(1).max(60),
    description: z.string().trim().max(240).optional(),
    fields: z.array(BrainTemplateFieldInputSchema).max(30).optional(),
    expectedVersion: z.number().int().positive().optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainTemplateSaveRequest = z.infer<typeof BrainTemplateSaveRequestSchema>

export const BrainSearchFiltersSchema = z
  .object({
    type: BrainSafeKeySchema.optional(),
    scope: z.enum(BRAIN_SCOPES).optional(),
    /** 项目上下文：命中本项目，或 personal/workspace 通用条目，绝不返回其他项目。 */
    projectId: BrainSafeKeySchema.optional(),
    personaId: BrainSafeKeySchema.optional(),
    productId: BrainSafeKeySchema.optional(),
    channel: BrainSafeKeySchema.optional(),
    module: BrainSafeKeySchema.optional(),
    ruleKey: BrainSafeKeySchema.optional(),
    templateKey: BrainTemplateKeySchema.optional(),
    status: z.enum(['active', 'archived', 'all']).optional(),
    tag: BrainTagSchema.optional(),
    includeExpired: z.boolean().optional(),
  })
  .strict()
export type BrainSearchFilters = z.infer<typeof BrainSearchFiltersSchema>

export const BrainSearchRequestSchema = z
  .object({
    query: z.string().max(200),
    mode: z.enum(BRAIN_SEARCH_MODES).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    filters: BrainSearchFiltersSchema.optional(),
  })
  .strict()
export type BrainSearchRequest = z.infer<typeof BrainSearchRequestSchema>

export const BrainContextPreviewRequestSchema = z
  .object({
    projectId: BrainSafeKeySchema.optional(),
    personaId: BrainSafeKeySchema.optional(),
    productId: BrainSafeKeySchema.optional(),
    channel: BrainSafeKeySchema.optional(),
    purpose: z.string().trim().max(200).optional(),
    limit: z.number().int().min(1).max(50).optional(),
  })
  .strict()
export type BrainContextPreviewRequest = z.infer<typeof BrainContextPreviewRequestSchema>

export const BrainSettingsSaveRequestSchema = z
  .object({
    autoSuggest: z.boolean().optional(),
    autoCapture: z.boolean().optional(),
    idleReview: z.boolean().optional(),
    defaultProjectId: BrainSafeKeySchema.nullable().optional(),
    defaultPrivacy: z.enum(BRAIN_PRIVACY_LEVELS).optional(),
    maxRecallItems: z.number().int().min(1).max(5).optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
    ...writeMetaShape,
  })
  .strict()
export type BrainSettingsSaveRequest = z.infer<typeof BrainSettingsSaveRequestSchema>

export const BrainActivityRequestSchema = z
  .object({
    limit: z.number().int().min(1).max(100).optional(),
    beforeSeq: z.number().int().positive().optional(),
  })
  .strict()
export type BrainActivityRequest = z.infer<typeof BrainActivityRequestSchema>

export const BrainSnapshotRequestSchema = z.object({}).strict()

// ---------------------------------------------------------------------------
// 成功结果
// ---------------------------------------------------------------------------

export const BrainSaveResultSchema = z
  .object({
    document: BrainDocumentSchema,
    created: z.boolean(),
    /** 新建或生成了新修订为 true；同值保存返回 false。 */
    changed: z.boolean(),
  })
  .strict()
export type BrainSaveResult = z.infer<typeof BrainSaveResultSchema>

export const BrainDocumentResultSchema = z.object({ document: BrainDocumentSchema }).strict()
export type BrainDocumentResult = z.infer<typeof BrainDocumentResultSchema>

export const BrainDeleteImpactsSchema = z
  .object({
    revisions: z.number().int().nonnegative(),
    proposals: z.number().int().nonnegative(),
    sources: z.number().int().nonnegative(),
    conversationSources: z.number().int().nonnegative(),
  })
  .strict()
export type BrainDeleteImpacts = z.infer<typeof BrainDeleteImpactsSchema>

export const BrainDeletePreviewSchema = z
  .object({
    ticket: BrainTicketSchema,
    expiresAt: BrainTimestampSchema,
    documentId: BrainDocumentIdSchema,
    revision: z.number().int().positive(),
    hash: BrainHashSchema,
    title: BrainTitleSchema,
    impacts: BrainDeleteImpactsSchema,
    irreversible: z.literal(true),
    scopeNote: z.string().min(1).max(400),
  })
  .strict()
export type BrainDeletePreview = z.infer<typeof BrainDeletePreviewSchema>

export const BrainDeleteConfirmResultSchema = z
  .object({
    documentId: BrainDocumentIdSchema,
    deleted: z.literal(true),
    deletedAt: BrainTimestampSchema,
    revision: z.number().int().positive(),
    hash: BrainHashSchema,
  })
  .strict()
export type BrainDeleteConfirmResult = z.infer<typeof BrainDeleteConfirmResultSchema>

export const BrainProposalCreateResultSchema = z
  .object({
    proposal: BrainProposalSchema,
    created: z.boolean(),
  })
  .strict()
export type BrainProposalCreateResult = z.infer<typeof BrainProposalCreateResultSchema>

export const BrainProposalReviewAcceptedSchema = z
  .object({
    outcome: z.literal('accepted'),
    proposal: BrainProposalSchema,
    document: BrainDocumentSchema.nullable(),
    created: z.boolean(),
    replacedRevision: z.number().int().positive().nullable(),
  })
  .strict()
export const BrainProposalReviewRejectedSchema = z
  .object({
    outcome: z.literal('rejected'),
    proposal: BrainProposalSchema,
  })
  .strict()
export const BrainProposalReviewConflictSchema = z
  .object({
    outcome: z.literal('conflict'),
    proposal: BrainProposalSchema,
    /** 当前最新目标版本；提案仍为 pending，可用 resolution 重新审核。 */
    current: BrainDocumentSchema,
  })
  .strict()
export const BrainProposalReviewResultSchema = z.discriminatedUnion('outcome', [
  BrainProposalReviewAcceptedSchema,
  BrainProposalReviewRejectedSchema,
  BrainProposalReviewConflictSchema,
])
export type BrainProposalReviewAccepted = z.infer<typeof BrainProposalReviewAcceptedSchema>
export type BrainProposalReviewRejected = z.infer<typeof BrainProposalReviewRejectedSchema>
export type BrainProposalReviewConflict = z.infer<typeof BrainProposalReviewConflictSchema>
export type BrainProposalReviewResult = z.infer<typeof BrainProposalReviewResultSchema>

export const BrainEntityResultSchema = z
  .object({
    entity: BrainEntitySchema,
    entities: z.array(BrainEntitySchema),
  })
  .strict()
export type BrainEntityResult = z.infer<typeof BrainEntityResultSchema>

export const BrainTemplateSaveResultSchema = z
  .object({
    template: BrainTemplateSchema,
    templates: z.array(BrainTemplateSchema),
  })
  .strict()
export type BrainTemplateSaveResult = z.infer<typeof BrainTemplateSaveResultSchema>

export const BrainSearchMatchedInSchema = z.enum(['title', 'body', 'tags'])
export const BrainSearchItemSchema = z
  .object({
    document: BrainDocumentSchema,
    score: z.number(),
    snippet: z.string(),
    matchedIn: z.array(BrainSearchMatchedInSchema),
    isCurrent: z.boolean(),
  })
  .strict()
export type BrainSearchItem = z.infer<typeof BrainSearchItemSchema>

export const BrainSearchResultSchema = z
  .object({
    mode: z.enum(BRAIN_SEARCH_MODES),
    query: z.string(),
    items: z.array(BrainSearchItemSchema),
    total: z.number().int().nonnegative(),
    hasMore: z.boolean(),
  })
  .strict()
export type BrainSearchResult = z.infer<typeof BrainSearchResultSchema>

export const BrainContextPreviewItemSchema = z
  .object({
    document: BrainDocumentSchema,
    /** 为什么可用：作用域、绑定、有效期、隐私等依据。 */
    reasons: z.array(z.string()),
  })
  .strict()
export type BrainContextPreviewItem = z.infer<typeof BrainContextPreviewItemSchema>

export const BrainContextPreviewCountsSchema = z
  .object({
    evaluated: z.number().int().nonnegative(),
    included: z.number().int().nonnegative(),
    excludedPrivate: z.number().int().nonnegative(),
    excludedValidity: z.number().int().nonnegative(),
    excludedArchived: z.number().int().nonnegative(),
    excludedProject: z.number().int().nonnegative(),
    excludedBinding: z.number().int().nonnegative(),
    excludedPurpose: z.number().int().nonnegative(),
  })
  .strict()

export const BrainContextPreviewResultSchema = z
  .object({
    selection: z
      .object({
        projectId: BrainSafeKeySchema.nullable(),
        personaId: BrainSafeKeySchema.nullable(),
        productId: BrainSafeKeySchema.nullable(),
        channel: BrainSafeKeySchema.nullable(),
        purpose: z.string().nullable(),
      })
      .strict(),
    items: z.array(BrainContextPreviewItemSchema),
    missing: z.array(z.string()),
    counts: BrainContextPreviewCountsSchema,
  })
  .strict()
export type BrainContextPreviewResult = z.infer<typeof BrainContextPreviewResultSchema>

export const BrainSettingsResultSchema = z.object({ settings: BrainSettingsSchema }).strict()
export type BrainSettingsResult = z.infer<typeof BrainSettingsResultSchema>

export const BrainActivityResultSchema = z
  .object({
    items: z.array(BrainActivitySchema),
    nextCursor: z.string().nullable(),
  })
  .strict()
export type BrainActivityResult = z.infer<typeof BrainActivityResultSchema>

export const BrainRouteResultSchema = z
  .object({
    status: z.number().int().min(100).max(599),
    body: z.unknown(),
  })
  .strict()
export type BrainRouteResult = z.infer<typeof BrainRouteResultSchema>

// ---------------------------------------------------------------------------
// 路由表（方法 + 去掉 /local/v1 前缀后的路径），供服务端/客户端/文档共用
// ---------------------------------------------------------------------------

export const BRAIN_ROUTE_TABLE = [
  { method: 'GET', path: '/brain/status' },
  { method: 'POST', path: '/brain/snapshot' },
  { method: 'POST', path: '/brain/document/save' },
  { method: 'POST', path: '/brain/archive' },
  { method: 'POST', path: '/brain/restore' },
  { method: 'POST', path: '/brain/history' },
  { method: 'POST', path: '/brain/delete-preview' },
  { method: 'POST', path: '/brain/delete-confirm' },
  { method: 'POST', path: '/brain/proposal/create' },
  { method: 'POST', path: '/brain/proposal/review' },
  { method: 'POST', path: '/brain/entity' },
  { method: 'POST', path: '/brain/template/save' },
  { method: 'POST', path: '/brain/search' },
  { method: 'POST', path: '/brain/context-preview' },
  { method: 'POST', path: '/brain/settings' },
  { method: 'POST', path: '/brain/activity' },
] as const
export type BrainRouteMethod = (typeof BRAIN_ROUTE_TABLE)[number]['method']
export type BrainRoutePath = (typeof BRAIN_ROUTE_TABLE)[number]['path']
