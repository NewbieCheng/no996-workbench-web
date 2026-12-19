import { z } from 'zod'

export const MEMORY_ENGINE_ID = 'no996-memory-engine' as const
export const MEMORY_ENGINE_VERSION = '0.1.0' as const
export const MEMORY_ENGINE_NAMESPACE = '/local/v1/memory'
export const MEMORY_ENGINE_POLICY_VERSION = 1 as const
export const MEMORY_DEFAULT_RECALL_BUDGET = 2400
export const MEMORY_MIN_RECALL_BUDGET = 400
export const MEMORY_MAX_RECALL_BUDGET = 8000
export const MEMORY_MAX_RECALL_ITEMS = 8
export const MEMORY_MAX_TRACES = 120
export const MEMORY_REQUEST_ID = z.string().uuid()
export const MemorySafeKey = z.string().trim().min(1).max(80).regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/)
/** Official DSH session ids use `session-<uuid>`; legacy workbench tests use bare UUIDs. */
export const MEMORY_CONVERSATION_ID = z
  .string()
  .trim()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/)

export const MemoryScopeSchema = z
  .object({
    projectId: MemorySafeKey.nullable(),
    personaId: MemorySafeKey.nullable(),
    productId: MemorySafeKey.nullable(),
    channel: MemorySafeKey.nullable(),
    cardKey: MemorySafeKey.nullable().optional(),
  })
  .strict()
export type MemoryScope = z.infer<typeof MemoryScopeSchema>

export const EMPTY_MEMORY_SCOPE: MemoryScope = {
  projectId: null,
  personaId: null,
  productId: null,
  channel: null,
}

export const MemoryEngineSettingsSchema = z
  .object({
    autoRecall: z.boolean(),
    autoCapture: z.boolean(),
    autoSuggest: z.boolean(),
    idleReview: z.boolean(),
    /** Only short-lived low-risk working memory may ever qualify; durable rules/facts never auto-update. */
    lowRiskAutoUpdate: z.boolean(),
    maxRecallItems: z.number().int().min(1).max(MEMORY_MAX_RECALL_ITEMS),
    contextBudget: z.number().int().min(MEMORY_MIN_RECALL_BUDGET).max(MEMORY_MAX_RECALL_BUDGET),
    reviewMode: z.enum(['suggest-only', 'ask-before-save', 'manual-only']),
    excludedTerms: z.array(z.string().trim().min(1).max(40)).max(50),
    revision: z.number().int().nonnegative(),
    updatedAt: z.string().datetime(),
  })
  .strict()
export type MemoryEngineSettings = z.infer<typeof MemoryEngineSettingsSchema>

export const MemoryEngineSettingsSaveSchema = z
  .object({
    autoRecall: z.boolean().optional(),
    autoCapture: z.boolean().optional(),
    autoSuggest: z.boolean().optional(),
    idleReview: z.boolean().optional(),
    lowRiskAutoUpdate: z.boolean().optional(),
    maxRecallItems: z.number().int().min(1).max(MEMORY_MAX_RECALL_ITEMS).optional(),
    contextBudget: z.number().int().min(MEMORY_MIN_RECALL_BUDGET).max(MEMORY_MAX_RECALL_BUDGET).optional(),
    reviewMode: z.enum(['suggest-only', 'ask-before-save', 'manual-only']).optional(),
    excludedTerms: z.array(z.string().trim().min(1).max(40)).max(50).optional(),
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict()
export type MemoryEngineSettingsSave = z.infer<typeof MemoryEngineSettingsSaveSchema>

export const MemoryBindingSchema = z
  .object({
    conversationId: MEMORY_CONVERSATION_ID,
    scope: MemoryScopeSchema,
    revision: z.number().int().nonnegative(),
    updatedAt: z.string().datetime(),
  })
  .strict()
export type MemoryBinding = z.infer<typeof MemoryBindingSchema>

export const MemoryBindingSaveSchema = z
  .object({
    conversationId: MEMORY_CONVERSATION_ID,
    scope: MemoryScopeSchema,
    expectedRevision: z.number().int().nonnegative().optional(),
  })
  .strict()
export type MemoryBindingSave = z.infer<typeof MemoryBindingSaveSchema>

export const MemoryBindingGetSchema = z.object({ conversationId: MEMORY_CONVERSATION_ID }).strict()
export type MemoryBindingGet = z.infer<typeof MemoryBindingGetSchema>

export const MemoryEngineCapabilitySchema = z.enum([
  'local-library',
  'layered-recall',
  'round-recalled-context',
  'rule-based-capture',
  'idle-review',
  'proposal-only-writes',
  'scope-isolation',
])
export type MemoryEngineCapability = z.infer<typeof MemoryEngineCapabilitySchema>

export const MemoryEngineStatusSchema = z
  .object({
    id: z.literal(MEMORY_ENGINE_ID),
    name: z.literal('No996 Memory Engine'),
    version: z.string().min(1).max(40),
    mode: z.literal('local'),
    state: z.enum(['ready', 'degraded']),
    pluginConnected: z.boolean(),
    upstream: z
      .object({
        mnemon: z.string().nullable(),
        brainos: z.string(),
        derivative: z.literal('no996-workbench'),
      })
      .strict(),
    strategy: z.literal('no996-scoped-rules'),
    recallActive: z.boolean(),
    autoCaptureActive: z.boolean(),
    autoSuggestActive: z.boolean(),
    idleReviewActive: z.boolean(),
    lowRiskAutoUpdateActive: z.boolean(),
    semanticSearch: z.literal(false),
    searchBackend: z.enum(['in-process-scan', 'sqlite-fts5']),
    indexState: z.enum(['not_built', 'ready', 'dirty']),
    capabilities: z.array(MemoryEngineCapabilitySchema),
    lastErrorCode: z.string().nullable(),
  })
  .strict()
export type MemoryEngineStatus = z.infer<typeof MemoryEngineStatusSchema>

export const MemoryRecallItemSchema = z
  .object({
    id: z.string().min(1).max(80),
    revision: z.number().int().positive(),
    title: z.string().min(1).max(240),
    reasons: z.array(z.string().max(240)).max(12),
    stage: z.literal('provided'),
    chars: z.number().int().nonnegative(),
    truncated: z.boolean(),
  })
  .strict()
export type MemoryRecallItem = z.infer<typeof MemoryRecallItemSchema>

export const MemoryRecallTraceSchema = z
  .object({
    traceId: z.string().min(1).max(100),
    runId: z.string().min(1).max(100).nullable(),
    conversationId: MEMORY_CONVERSATION_ID.nullable(),
    createdAt: z.string().datetime(),
    mode: z.literal('auto'),
    outcome: z.enum(['provided', 'empty', 'disabled', 'degraded']),
    policyVersion: z.number().int().positive(),
    scope: MemoryScopeSchema,
    items: z.array(MemoryRecallItemSchema).max(MEMORY_MAX_RECALL_ITEMS),
    referencedIds: z.array(z.string().min(1).max(80)).max(50),
    usedChars: z.number().int().nonnegative(),
    budgetChars: z.number().int().positive(),
    truncated: z.boolean(),
    errorCode: z.string().nullable(),
  })
  .strict()
export type MemoryRecallTrace = z.infer<typeof MemoryRecallTraceSchema>

export const MemoryTraceListRequestSchema = z
  .object({
    conversationId: MEMORY_CONVERSATION_ID.optional(),
    runId: z.string().min(1).max(100).optional(),
    limit: z.number().int().min(1).max(60).optional(),
  })
  .strict()
export type MemoryTraceListRequest = z.infer<typeof MemoryTraceListRequestSchema>

export const MemoryTraceListResultSchema = z
  .object({ traces: z.array(MemoryRecallTraceSchema), total: z.number().int().nonnegative() })
  .strict()
export type MemoryTraceListResult = z.infer<typeof MemoryTraceListResultSchema>

export const MemoryOverviewSchema = z
  .object({
    status: MemoryEngineStatusSchema,
    settings: MemoryEngineSettingsSchema,
    recentTraces: z.array(MemoryRecallTraceSchema).max(30),
    pendingProposals: z.number().int().nonnegative(),
    documents: z.number().int().nonnegative(),
    observedAt: z.string().datetime(),
  })
  .strict()
export type MemoryOverview = z.infer<typeof MemoryOverviewSchema>

export const MemoryCaptureCandidateSchema = z
  .object({
    id: z.string().min(1).max(100),
    conversationId: MEMORY_CONVERSATION_ID.nullable(),
    runId: z.string().min(1).max(100).nullable(),
    sourceText: z.string().min(1).max(20000),
    title: z.string().min(1).max(200),
    body: z.string().min(1).max(20000),
    rationale: z.string().min(1).max(400),
    scope: MemoryScopeSchema,
    targetId: z.string().min(1).max(80).nullable(),
    proposalId: z.string().min(1).max(80).nullable(),
    state: z.enum(['proposed', 'duplicate', 'skipped']),
    createdAt: z.string().datetime(),
  })
  .strict()
export type MemoryCaptureCandidate = z.infer<typeof MemoryCaptureCandidateSchema>

export const MemoryReviewResultSchema = z
  .object({
    outcome: z.enum(['proposed', 'duplicate', 'noop', 'disabled', 'degraded']),
    candidates: z.array(MemoryCaptureCandidateSchema).max(10),
    errorCode: z.string().nullable(),
  })
  .strict()
export type MemoryReviewResult = z.infer<typeof MemoryReviewResultSchema>

export const MemoryReviewRequestSchema = z
  .object({
    conversationId: MEMORY_CONVERSATION_ID,
    runId: z.string().min(1).max(100).nullable().optional(),
    userText: z.string().trim().min(1).max(20000),
    assistantText: z.string().max(20000).optional(),
    reason: z.enum(['turn-completed', 'idle-review', 'manual']).optional(),
  })
  .strict()
export type MemoryReviewRequest = z.infer<typeof MemoryReviewRequestSchema>

export const MEMORY_ENGINE_ROUTES = [
  { method: 'GET', path: '/memory/status' },
  { method: 'GET', path: '/memory/overview' },
  { method: 'GET', path: '/memory/settings' },
  { method: 'POST', path: '/memory/settings' },
  { method: 'POST', path: '/memory/binding/get' },
  { method: 'POST', path: '/memory/binding/set' },
  { method: 'POST', path: '/memory/traces' },
  { method: 'POST', path: '/memory/review' },
] as const
