import { z } from 'zod'
import {
  MEMORY_DEFAULT_RECALL_BUDGET,
  MEMORY_MAX_RECALL_BUDGET,
  MEMORY_MAX_RECALL_ITEMS,
  MEMORY_MIN_RECALL_BUDGET,
  MEMORY_ENGINE_ID,
  MEMORY_ENGINE_VERSION,
  MemorySafeKey,
} from './memory-engine-contract.ts'
import { KnowledgeSearchScopeSchema } from './knowledge-bridge-contract.ts'
import type { KnowledgeSearchScope } from './knowledge-bridge-contract.ts'

/**
 * M2 原生记忆增强（No996 Memory Automation）共享合同。
 *
 * 只描述 Host 可调用的自动召回/证据/短摘记/绘图回执/来源守卫/归集状态。
 * 正式 MyBrain 写入仍只经 Brain Service 的待确认提案；私有短期摘记仅存于
 * <rootDir>/workbench/memory-engine/auto-state.json，不进入正式记忆库。
 */

export const MEMORY_AUTO_STATE_VERSION = 1 as const
export const MEMORY_AUTO_STATE_FILENAME = 'auto-state.json' as const
export const MEMORY_AUTO_CONTEXT_TAG = 'workbench_memory_context' as const
export const MEMORY_AUTO_TURN_PREFIX = 'turn_' as const
export const MEMORY_AUTO_ITEM_MARKER_PREFIX = 'workbench-memory-turn:' as const
export const MEMORY_AUTO_NOTE_PREFIX = 'note_' as const
export const MEMORY_AUTO_RECEIPT_PREFIX = 'rcpt_' as const
export const MEMORY_AUTO_CANDIDATE_PREFIX = 'cap_' as const
export const MEMORY_AUTO_IMAGE_TOOL_NAME = 'codex_image_generate' as const
export const MEMORY_AUTO_DEFAULT_RETENTION_DAYS = 7
export const MEMORY_AUTO_MIN_RETENTION_DAYS = 1
export const MEMORY_AUTO_MAX_RETENTION_DAYS = 365
export const MEMORY_AUTO_DEFAULT_MAX_RECALL_ITEMS = 4
export const MEMORY_AUTO_DEFAULT_BUDGET = MEMORY_DEFAULT_RECALL_BUDGET
export { MEMORY_ENGINE_ID, MEMORY_ENGINE_VERSION }

export const MemoryAutoBindingSchema = z
  .object({
    projectId: MemorySafeKey.nullable().optional(),
    personaId: MemorySafeKey.nullable().optional(),
    productId: MemorySafeKey.nullable().optional(),
    channel: MemorySafeKey.nullable().optional(),
    cardKey: MemorySafeKey.nullable().optional(),
  })
  .strict()
export type MemoryAutoBindingInput = z.infer<typeof MemoryAutoBindingSchema>

export const MemoryAutoNormalizedBindingSchema = z
  .object({
    projectId: MemorySafeKey.nullable(),
    personaId: MemorySafeKey.nullable(),
    productId: MemorySafeKey.nullable(),
    channel: MemorySafeKey.nullable(),
    cardKey: MemorySafeKey.nullable(),
  })
  .strict()
export type MemoryAutoBinding = z.infer<typeof MemoryAutoNormalizedBindingSchema>

export const MemoryAutoSettingsSchema = z
  .object({
    /** 原生每轮召回总开关（新根默认 true；旧 state.json 的 autoRecall 优先）。 */
    autoRecall: z.boolean(),
    /** 规则版短期摘记开关（仅控制短期摘记生成与归集前置；旧 state.json 的 autoCapture 映射到这里；新根默认 true）。 */
    shortNotes: z.boolean(),
    /** 是否允许从对话自动生成待确认的记忆建议提案（与 shortNotes 独立，归一化加载时旧状态缺失按有效 shortNotes 继承）。 */
    autoPropose: z.boolean(),
    /** 是否允许把本轮短摘记归集到知识库 03 收集箱（默认 false，仍需 per-session 显式开启）。 */
    autoAggregate: z.boolean(),
    retentionDays: z.number().int().min(MEMORY_AUTO_MIN_RETENTION_DAYS).max(MEMORY_AUTO_MAX_RETENTION_DAYS),
    maxRecallItems: z.number().int().min(1).max(MEMORY_MAX_RECALL_ITEMS),
    contextBudget: z.number().int().min(MEMORY_MIN_RECALL_BUDGET).max(MEMORY_MAX_RECALL_BUDGET),
    excludedTerms: z.array(z.string().trim().min(1).max(40)).max(50),
    revision: z.number().int().nonnegative(),
    updatedAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoSettings = z.infer<typeof MemoryAutoSettingsSchema>

export const MemoryAutoSettingsSaveSchema = z
  .object({
    autoRecall: z.boolean().optional(),
    /** 兼容别名：等价于 autoRecall（同时给出时 autoRecall 优先）。 */
    nativeRecall: z.boolean().optional(),
    shortNotes: z.boolean().optional(),
    /** 独立的自动建议开关；旧客户端不提交该字段时保留当前有效值（保存后固化）。 */
    autoPropose: z.boolean().optional(),
    autoAggregate: z.boolean().optional(),
    retentionDays: z.number().int().min(MEMORY_AUTO_MIN_RETENTION_DAYS).max(MEMORY_AUTO_MAX_RETENTION_DAYS).optional(),
    maxRecallItems: z.number().int().min(1).max(MEMORY_MAX_RECALL_ITEMS).optional(),
    contextBudget: z.number().int().min(MEMORY_MIN_RECALL_BUDGET).max(MEMORY_MAX_RECALL_BUDGET).optional(),
    excludedTerms: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict()
export type MemoryAutoSettingsSave = z.infer<typeof MemoryAutoSettingsSaveSchema>

export const MemoryAutoSourceSchema = z.discriminatedUnion('kind', [
  z
    .object({
      kind: z.literal('memory'),
      id: z.string().min(1).max(120),
      version: z.number().int().positive(),
      title: z.string().max(300).optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('knowledge'),
      id: z.string().min(1).max(300),
      rel: z.string().min(1).max(1000),
      hash: z.string().min(1).max(200),
      revision: z.number().int().nonnegative(),
      title: z.string().max(300).optional(),
    })
    .strict(),
])
export type MemoryAutoSource = z.infer<typeof MemoryAutoSourceSchema>

export const MemoryAutoItemStageSchema = z.enum(['retrieved', 'assembled', 'carried'])
export type MemoryAutoItemStage = z.infer<typeof MemoryAutoItemStageSchema>

export const MemoryAutoItemKindSchema = z.enum(['memory', 'knowledge', 'note'])
export type MemoryAutoItemKind = z.infer<typeof MemoryAutoItemKindSchema>

export const MemoryAutoItemSchema = z
  .object({
    kind: MemoryAutoItemKindSchema,
    id: z.string().min(1).max(600),
    title: z.string().max(500),
    revision: z.number().int().nonnegative().nullable().optional(),
    rel: z.string().max(1000).nullable().optional(),
    hash: z.string().max(200).nullable().optional(),
    sourceKey: z.string().max(400).nullable().optional(),
    noteId: z.string().max(120).nullable().optional(),
    stage: MemoryAutoItemStageSchema,
    score: z.number().nonnegative(),
    chars: z.number().int().nonnegative().optional(),
    truncated: z.boolean().optional(),
    stale: z.boolean().optional(),
    needsReview: z.boolean().optional(),
    referenced: z.boolean().optional(),
  })
  .strict()
export type MemoryAutoItem = z.infer<typeof MemoryAutoItemSchema>

export const MemoryAutoRecallOutcomeSchema = z.enum([
  'assembled',
  'empty',
  'disabled',
  'paused',
  'skipped',
  'degraded',
])
export type MemoryAutoRecallOutcome = z.infer<typeof MemoryAutoRecallOutcomeSchema>

export const MemoryAutoReferenceSchema = z
  .object({
    kind: z.literal('memory'),
    id: z.string().min(1).max(120),
    version: z.number().int().positive(),
    recordedAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoReference = z.infer<typeof MemoryAutoReferenceSchema>

export const MemoryAutoAggregateStateSchema = z.enum([
  'not_requested',
  'not_available',
  'aggregated',
  'duplicate',
  'failed',
  'skipped',
])
export type MemoryAutoAggregateState = z.infer<typeof MemoryAutoAggregateStateSchema>

export const MemoryAutoAggregateSchema = z
  .object({
    state: MemoryAutoAggregateStateSchema,
    reason: z.string().max(300).nullable(),
    at: z.string().datetime().nullable(),
    rel: z.string().max(1000).nullable(),
    revision: z.number().int().nonnegative().nullable(),
    providerStatus: z.string().max(100).nullable(),
    errorCode: z.string().max(100).nullable(),
  })
  .strict()
export type MemoryAutoAggregate = z.infer<typeof MemoryAutoAggregateSchema>

export function initialMemoryAutoAggregate(): MemoryAutoAggregate {
  return { state: 'not_requested', reason: null, at: null, rel: null, revision: null, providerStatus: null, errorCode: null }
}

export const MemoryAutoTurnStatusSchema = z.enum([
  'claimed',
  'assembled',
  'carried',
  'completed',
  'aborted',
  'failed',
  'skipped',
  'degraded',
])
export type MemoryAutoTurnStatus = z.infer<typeof MemoryAutoTurnStatusSchema>

export const MemoryAutoTurnSchema = z
  .object({
    turnKey: z.string().regex(/^turn_[0-9a-f]{64}$/),
    spaceId: z.string().min(1).max(300),
    workspaceDir: z.string().min(1).max(2000),
    sessionId: z.string().min(1).max(300),
    turn: z.string().min(1).max(200),
    userMessageId: z.string().min(1).max(300),
    binding: MemoryAutoNormalizedBindingSchema,
    bindingKey: z.string().min(1).max(128),
    /** Optional knowledge scope attached to this turn (pinned rels/project from the knowledge binding). */
    knowledgeScope: KnowledgeSearchScopeSchema.nullable().optional(),
    /** Explicit fail-closed reason when knowledge scope conflicts or cannot be resolved. */
    knowledgeSkipReason: z.string().max(200).nullable().optional(),
    isSubagent: z.boolean(),
    isReplay: z.boolean(),
    paused: z.boolean(),
    admitted: z.boolean(),
    status: MemoryAutoTurnStatusSchema,
    traceId: z.string().min(1).max(120).nullable(),
    claimedAt: z.string().datetime(),
    assembledAt: z.string().datetime().nullable(),
    carriedAt: z.string().datetime().nullable(),
    markerObservedAt: z.string().datetime().nullable(),
    endedAt: z.string().datetime().nullable(),
    completedReason: z.string().max(100).nullable(),
    recallOutcome: MemoryAutoRecallOutcomeSchema.nullable(),
    retrieved: z.array(MemoryAutoItemSchema).max(200),
    items: z.array(MemoryAutoItemSchema).max(100),
    referenced: z.array(MemoryAutoReferenceSchema).max(50),
    noteId: z.string().max(120).nullable(),
    aggregate: MemoryAutoAggregateSchema,
    aggregateOverride: z.boolean().nullable(),
    receiptIds: z.array(z.string().min(1).max(120)).max(50),
    candidateIds: z.array(z.string().min(1).max(120)).max(20),
  })
  .strict()
export type MemoryAutoTurn = z.infer<typeof MemoryAutoTurnSchema>

export const MemoryAutoNoteStateSchema = z.enum(['active', 'stale', 'needsReview', 'expired'])
export type MemoryAutoNoteState = z.infer<typeof MemoryAutoNoteStateSchema>

export const MemoryAutoNoteSchema = z
  .object({
    id: z.string().regex(/^note_[A-Za-z0-9_-]{8,80}$/),
    kind: z.literal('rule-short-note'),
    spaceId: z.string().min(1).max(300),
    workspaceDir: z.string().min(1).max(2000),
    binding: MemoryAutoNormalizedBindingSchema,
    bindingKey: z.string().min(1).max(128),
    sessionId: z.string().min(1).max(300),
    turnKey: z.string().regex(/^turn_[0-9a-f]{64}$/),
    turn: z.string().min(1).max(200),
    goal: z.string().max(300),
    result: z.string().max(600),
    unfinished: z.array(z.string().max(200)).max(8),
    sources: z.array(MemoryAutoSourceSchema).max(20),
    createdAt: z.string().datetime(),
    expiresAt: z.string().datetime(),
    state: MemoryAutoNoteStateSchema,
    needsReview: z.boolean(),
  })
  .strict()
export type MemoryAutoNote = z.infer<typeof MemoryAutoNoteSchema>

export const MemoryAutoAttachmentSchema = z
  .object({
    ref: z.string().min(1).max(2000),
    mimeType: z.string().max(160).optional(),
    name: z.string().max(300).optional(),
  })
  .strict()
export type MemoryAutoAttachment = z.infer<typeof MemoryAutoAttachmentSchema>

export const MemoryAutoReceiptSchema = z
  .object({
    id: z.string().regex(/^rcpt_[A-Za-z0-9_-]{8,80}$/),
    turnKey: z.string().regex(/^turn_[0-9a-f]{64}$/),
    sessionId: z.string().min(1).max(300),
    turn: z.string().min(1).max(200),
    spaceId: z.string().min(1).max(300),
    workspaceDir: z.string().min(1).max(2000),
    binding: MemoryAutoNormalizedBindingSchema,
    bindingKey: z.string().min(1).max(128),
    toolName: z.literal('codex_image_generate'),
    status: z.enum(['delivered', 'failed']),
    attachments: z.array(MemoryAutoAttachmentSchema).max(20),
    styleCandidate: z.string().max(300).nullable(),
    failureReason: z.string().max(600).nullable(),
    createdAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoReceipt = z.infer<typeof MemoryAutoReceiptSchema>

export const MemoryAutoSourceRecordSchema = z
  .object({
    sourceKey: z.string().min(1).max(400),
    kind: z.literal('knowledge'),
    id: z.string().min(1).max(300),
    rel: z.string().min(1).max(1000),
    title: z.string().max(300),
    hash: z.string().min(1).max(200),
    revision: z.number().int().nonnegative(),
    state: z.enum(['valid', 'stale', 'missing', 'unavailable']),
    stale: z.boolean(),
    needsReview: z.boolean(),
    reason: z.string().max(200).nullable(),
    checkedAt: z.string().datetime(),
    restoredAt: z.string().datetime().nullable(),
  })
  .strict()
export type MemoryAutoSourceRecord = z.infer<typeof MemoryAutoSourceRecordSchema>

export const MemoryAutoCandidateSchema = z
  .object({
    id: z.string().regex(/^cap_[A-Za-z0-9_-]{8,80}$/),
    turnKey: z.string().regex(/^turn_[0-9a-f]{64}$/),
    sessionId: z.string().min(1).max(300),
    bindingKey: z.string().min(1).max(128),
    proposalId: z.string().max(120).nullable(),
    targetId: z.string().max(120).nullable(),
    state: z.enum(['proposed', 'duplicate', 'degraded']),
    title: z.string().max(300),
    createdAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoCandidate = z.infer<typeof MemoryAutoCandidateSchema>

export const MemoryAutoSessionSchema = z
  .object({
    sessionId: z.string().min(1).max(300),
    aggregate: z.boolean(),
    updatedAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoSession = z.infer<typeof MemoryAutoSessionSchema>

export const MemoryAutoPendingPauseSchema = z
  .object({
    sessionId: z.string().min(1).max(300),
    createdAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoPendingPause = z.infer<typeof MemoryAutoPendingPauseSchema>

export const MemoryAutoStateSchema = z
  .object({
    version: z.literal(MEMORY_AUTO_STATE_VERSION),
    settings: MemoryAutoSettingsSchema,
    pendingPauses: z.record(z.string(), MemoryAutoPendingPauseSchema),
    sessions: z.record(z.string(), MemoryAutoSessionSchema),
    turns: z.record(z.string(), MemoryAutoTurnSchema),
    notes: z.array(MemoryAutoNoteSchema).max(5000),
    receipts: z.array(MemoryAutoReceiptSchema).max(5000),
    sources: z.record(z.string(), MemoryAutoSourceRecordSchema),
    candidates: z.array(MemoryAutoCandidateSchema).max(2000),
  })
  .strict()
export type MemoryAutoState = z.infer<typeof MemoryAutoStateSchema>

export const MemoryAutoStatusSchema = z
  .object({
    id: z.literal(MEMORY_ENGINE_ID),
    name: z.literal('No996 Memory Engine'),
    version: z.literal(MEMORY_ENGINE_VERSION),
    mode: z.literal('local'),
    state: z.enum(['ready', 'degraded']),
    /** 原生自动化入口：状态来自真实注册的原生模块，不依赖插件心跳文件。 */
    native: z.literal(true),
    connected: z.boolean(),
    pluginConnected: z.boolean(),
    upstream: z
      .object({
        mnemon: z.string().nullable(),
        brainos: z.literal('native'),
        derivative: z.literal('no996-workbench'),
      })
      .strict(),
    strategy: z.literal('no996-scoped-rules'),
    recallActive: z.boolean(),
    autoCaptureActive: z.boolean(),
    shortNotesActive: z.boolean(),
    autoProposeActive: z.boolean(),
    autoAggregateActive: z.boolean(),
    autoSuggestActive: z.literal(false),
    idleReviewActive: z.literal(false),
    lowRiskAutoUpdateActive: z.literal(false),
    semanticSearch: z.literal(false),
    searchBackend: z.literal('in-process-scan'),
    indexState: z.literal('not_built'),
    capabilities: z.array(
      z.enum([
        'local-library',
        'layered-recall',
        'round-recalled-context',
        'rule-based-capture',
        'idle-review',
        'proposal-only-writes',
        'scope-isolation',
        'native-round-automation',
        'short-term-notes',
        'knowledge-source-guard',
        'image-receipt-audit',
      ]),
    ),
    lastErrorCode: z.string().nullable(),
    spaceId: z.string().min(1).max(300),
    workspaceDir: z.string().min(1).max(2000),
    observedAt: z.string().datetime(),
  })
  .strict()
export type MemoryAutoStatus = z.infer<typeof MemoryAutoStatusSchema>

export const MemoryAutoClaimInputSchema = z
  .object({
    sessionId: z.string().trim().min(1).max(300),
    turn: z.union([z.string().trim().min(1).max(200), z.number().int().nonnegative()]),
    userMessageId: z.string().trim().min(1).max(300),
    spaceId: z.string().trim().min(1).max(300),
    workspaceDir: z.string().trim().min(1).max(2000),
    binding: MemoryAutoBindingSchema.optional(),
    /** Explicit knowledge recall scope (for example pinned rels from the knowledge session binding). */
    knowledgeScope: KnowledgeSearchScopeSchema.optional(),
    /** Set when memory/knowledge bindings conflict or cannot be resolved; knowledge recall fails closed. */
    knowledgeSkipReason: z.string().trim().min(1).max(200).optional(),
    text: z.string().max(200_000),
    isSubagent: z.boolean().optional(),
    isReplay: z.boolean().optional(),
    aggregate: z.boolean().optional(),
  })
  .strict()
export type MemoryAutoClaimInput = z.infer<typeof MemoryAutoClaimInputSchema>

export const MemoryAutoClaimResultSchema = z
  .object({
    turnKey: z.string().regex(/^turn_[0-9a-f]{64}$/),
    paused: z.boolean(),
    admitted: z.boolean(),
  })
  .strict()
export type MemoryAutoClaimResult = z.infer<typeof MemoryAutoClaimResultSchema>

export const MemoryAutoAssembleInputSchema = z
  .object({
    turnKey: z.string().min(1).max(120),
    sessionId: z.string().trim().min(1).max(300),
    text: z.string().max(200_000),
    binding: MemoryAutoBindingSchema.optional(),
    knowledgeScope: KnowledgeSearchScopeSchema.optional(),
  })
  .strict()
export type MemoryAutoAssembleInput = z.infer<typeof MemoryAutoAssembleInputSchema>

export const MemoryAutoPreviewRecallInputSchema = z
  .object({
    turnKey: z.string().min(1).max(120).optional(),
    sessionId: z.string().trim().min(1).max(300),
    text: z.string().max(200_000),
    binding: MemoryAutoBindingSchema.optional(),
    knowledgeScope: KnowledgeSearchScopeSchema.optional(),
  })
  .strict()
export type MemoryAutoPreviewRecallInput = z.infer<typeof MemoryAutoPreviewRecallInputSchema>

export const MemoryAutoAssembleResultSchema = z
  .object({
    block: z.string(),
    items: z.array(MemoryAutoItemSchema),
    traceId: z.string().min(1).max(120),
    outcome: MemoryAutoRecallOutcomeSchema,
  })
  .strict()
export type MemoryAutoAssembleResult = z.infer<typeof MemoryAutoAssembleResultSchema>

export const MemoryAutoMarkCarriedInputSchema = z
  .object({
    turnKey: z.string().min(1).max(120),
    sessionId: z.string().trim().min(1).max(300),
    runtimeContextText: z.string().max(1_000_000).optional(),
  })
  .strict()
export type MemoryAutoMarkCarriedInput = z.infer<typeof MemoryAutoMarkCarriedInputSchema>

export const MemoryAutoCarriedResultSchema = z
  .object({
    turnKey: z.string(),
    carried: z.boolean(),
    items: z.array(MemoryAutoItemSchema),
    promoted: z.array(MemoryAutoItemSchema),
    reason: z.string().nullable(),
  })
  .strict()
export type MemoryAutoCarriedResult = z.infer<typeof MemoryAutoCarriedResultSchema>

export const MemoryAutoObserveInputSchema = z
  .object({
    turnKey: z.string().min(1).max(120).optional(),
    sessionId: z.string().trim().min(1).max(300),
    runtimeContextText: z.string().max(1_000_000).optional(),
    requestText: z.string().max(1_000_000).optional(),
    text: z.string().max(1_000_000).optional(),
    assistantText: z.string().max(200_000).optional(),
  })
  .strict()
export type MemoryAutoObserveInput = z.infer<typeof MemoryAutoObserveInputSchema>

export const MemoryAutoCompleteTurnInputSchema = z
  .object({
    turnKey: z.string().min(1).max(120),
    sessionId: z.string().trim().min(1).max(300),
    turn: z.union([z.string().trim().min(1).max(200), z.number().int().nonnegative()]).optional(),
    reasonKind: z.string().min(1).max(100),
    userText: z.string().max(200_000).optional(),
    assistantText: z.string().max(400_000).optional(),
    toolResults: z.array(z.unknown()).max(100).optional(),
    aggregate: z.boolean().optional(),
  })
  .strict()
export type MemoryAutoCompleteTurnInput = z.infer<typeof MemoryAutoCompleteTurnInputSchema>

export type MemoryAutoTurnTerminalOutcome =
  | 'completed'
  | 'duplicate'
  | 'aborted'
  | 'failed'
  | 'skipped'
  | 'degraded'
  | 'unknown_turn'

export interface MemoryAutoCompleteResult {
  turnKey: string
  outcome: MemoryAutoTurnTerminalOutcome
  duplicate: boolean
  noteId: string | null
  note: MemoryAutoNote | null
  candidate: MemoryAutoCandidate | null
  receipts: MemoryAutoReceipt[]
  references: MemoryAutoReference[]
  aggregate: MemoryAutoAggregate | null
}

export interface MemoryAutoStateView {
  version: typeof MEMORY_AUTO_STATE_VERSION
  degraded: boolean
  lastErrorCode: string | null
  settings: MemoryAutoSettings
  turns: MemoryAutoTurn[]
  notes: MemoryAutoNote[]
  receipts: MemoryAutoReceipt[]
  sources: MemoryAutoSourceRecord[]
  candidates: MemoryAutoCandidate[]
  sessions: MemoryAutoSession[]
  pendingPauses: MemoryAutoPendingPause[]
}

// ---------------------------------------------------------------------------
// 可选知识库 provider（与 no996KnowledgeV1 的 search/resolve/offerCollection 对齐）
// ---------------------------------------------------------------------------

export interface MemoryAutoKnowledgeSearchItem {
  id: string
  rel: string
  title: string
  excerpt: string
  hash: string
  revision: number
}

export interface MemoryAutoKnowledgeSearchResult {
  available?: boolean
  items: MemoryAutoKnowledgeSearchItem[]
  reason?: string
  libraryId?: string | null
  revision?: number
}

export interface MemoryAutoKnowledgeResolution {
  available: boolean
  id?: string
  rel?: string
  title?: string
  hash?: string
  revision?: number
  reason?: string
}

export interface MemoryAutoKnowledgeOfferSource {
  id: string
  rel?: string
  hash?: string
  title?: string
  kind?: string
  version?: number
  revision?: number
}

export interface MemoryAutoKnowledgeOfferInput {
  turnKey: string
  sessionId: string
  title: string
  content: string
  sources: MemoryAutoKnowledgeOfferSource[]
  reason?: string
}

export interface MemoryAutoKnowledgeOfferResult {
  ok?: boolean
  duplicate?: boolean
  rel?: string
  revision?: number
  status?: string
  libraryId?: string | null
  error?: { code?: string; message?: string } | null
}

export interface MemoryAutoKnowledgeProvider {
  search(
    query: string,
    options: { limit: number; scope?: KnowledgeSearchScope },
  ): Promise<MemoryAutoKnowledgeSearchResult> | MemoryAutoKnowledgeSearchResult
  resolve(
    ref: { id: string; rel?: string } | string,
    options?: { scope?: KnowledgeSearchScope },
  ): Promise<MemoryAutoKnowledgeResolution> | MemoryAutoKnowledgeResolution
  offerCollection(
    input: MemoryAutoKnowledgeOfferInput,
  ): Promise<MemoryAutoKnowledgeOfferResult> | MemoryAutoKnowledgeOfferResult
}

/** Knowledge search scope attached to automatic recall (same shape as the knowledge bridge scope). */
export type MemoryAutoKnowledgeScope = KnowledgeSearchScope

export type MemoryAutoKnowledgeSource =
  | MemoryAutoKnowledgeProvider
  | (() => MemoryAutoKnowledgeProvider | null | undefined)
  | null
  | undefined
