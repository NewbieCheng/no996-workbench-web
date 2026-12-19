import { z } from 'zod'

export const DELIVERABLE_API_PREFIX = '/local/v1/deliverables' as const
export const DELIVERABLE_STATE_VERSION = 1 as const

export const DELIVERABLE_ROUTES = {
  list: `${DELIVERABLE_API_PREFIX}/list`,
  create: `${DELIVERABLE_API_PREFIX}/create`,
  revise: `${DELIVERABLE_API_PREFIX}/revise`,
  review: `${DELIVERABLE_API_PREFIX}/review`,
} as const

export const DELIVERABLE_LIMITS = {
  maxDeliverables: 500,
  maxVersionsPerDeliverable: 50,
  maxRequests: 2000,
  title: 120,
  content: 24000,
  summary: 400,
  reviewNote: 1000,
  key: 80,
} as const

export const DeliverableIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/, '作品标识格式不正确')

export const DeliverableRequestIdSchema = z
  .string()
  .min(8)
  .max(128)
  .regex(/^[A-Za-z0-9_-]+$/, '请求标识格式不正确')

export const DeliverableSafeKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(DELIVERABLE_LIMITS.key)
  .regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/, '键格式不正确')

export const DeliverableStatusSchema = z.enum([
  'pending_review',
  'accepted',
  'revision_requested',
  'superseded',
])
export type DeliverableStatus = z.infer<typeof DeliverableStatusSchema>

export const DeliverableSourceKindSchema = z.enum([
  'assistant_turn',
  'team_task',
  'panel_work',
  'manual',
])
export type DeliverableSourceKind = z.infer<typeof DeliverableSourceKindSchema>

export const DeliverableVersionSchema = z
  .object({
    version: z.number().int().min(1),
    content: z.string().trim().min(1).max(DELIVERABLE_LIMITS.content),
    summary: z.string().trim().max(DELIVERABLE_LIMITS.summary).optional(),
    authorRef: z.string().trim().min(1).max(120),
    sourceKind: DeliverableSourceKindSchema,
    sourceConversationId: z.string().uuid().optional(),
    sourceRunId: z.string().trim().min(1).max(120).optional(),
    sourceTaskRef: z.string().trim().min(1).max(120).optional(),
    createdAt: z.string().datetime(),
    status: DeliverableStatusSchema,
    reviewNote: z.string().trim().max(DELIVERABLE_LIMITS.reviewNote).optional(),
  })
  .strict()
export type DeliverableVersion = z.infer<typeof DeliverableVersionSchema>

export const DeliverableSchema = z
  .object({
    id: DeliverableIdSchema,
    title: z.string().trim().min(1).max(DELIVERABLE_LIMITS.title),
    cardKey: DeliverableSafeKeySchema.optional(),
    pageId: DeliverableSafeKeySchema.optional(),
    slotKey: DeliverableSafeKeySchema.optional(),
    workId: DeliverableIdSchema.optional(),
    conversationId: z.string().uuid().optional(),
    currentVersion: z.number().int().min(1),
    status: DeliverableStatusSchema,
    versions: z.array(DeliverableVersionSchema).min(1),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    revision: z.number().int().nonnegative(),
  })
  .strict()
export type Deliverable = z.infer<typeof DeliverableSchema>

export const DeliverableListRequestSchema = z
  .object({
    conversationId: z.string().uuid().optional(),
    cardKey: DeliverableSafeKeySchema.optional(),
    pageId: DeliverableSafeKeySchema.optional(),
    workId: DeliverableIdSchema.optional(),
  })
  .strict()
export type DeliverableListRequest = z.infer<typeof DeliverableListRequestSchema>

export const DeliverableListResponseSchema = z
  .object({
    items: z.array(DeliverableSchema),
  })
  .strict()
export type DeliverableListResponse = z.infer<typeof DeliverableListResponseSchema>

export const DeliverableCreateRequestSchema = z
  .object({
    requestId: DeliverableRequestIdSchema,
    title: z.string().trim().min(1).max(DELIVERABLE_LIMITS.title),
    content: z.string().trim().min(1).max(DELIVERABLE_LIMITS.content),
    summary: z.string().trim().max(DELIVERABLE_LIMITS.summary).optional(),
    cardKey: DeliverableSafeKeySchema.optional(),
    pageId: DeliverableSafeKeySchema.optional(),
    slotKey: DeliverableSafeKeySchema.optional(),
    workId: DeliverableIdSchema.optional(),
    conversationId: z.string().uuid().optional(),
    sourceKind: DeliverableSourceKindSchema.default('assistant_turn'),
    sourceRunId: z.string().trim().min(1).max(120).optional(),
    sourceTaskRef: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
export type DeliverableCreateRequest = z.infer<typeof DeliverableCreateRequestSchema>

export const DeliverableReviseRequestSchema = z
  .object({
    requestId: DeliverableRequestIdSchema,
    id: DeliverableIdSchema,
    expectedRevision: z.number().int().nonnegative(),
    content: z.string().trim().min(1).max(DELIVERABLE_LIMITS.content),
    summary: z.string().trim().max(DELIVERABLE_LIMITS.summary).optional(),
    sourceKind: DeliverableSourceKindSchema.default('assistant_turn'),
    sourceConversationId: z.string().uuid().optional(),
    sourceRunId: z.string().trim().min(1).max(120).optional(),
    sourceTaskRef: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
export type DeliverableReviseRequest = z.infer<typeof DeliverableReviseRequestSchema>

export const DeliverableReviewRequestSchema = z
  .object({
    requestId: DeliverableRequestIdSchema,
    id: DeliverableIdSchema,
    expectedRevision: z.number().int().nonnegative(),
    version: z.number().int().min(1),
    action: z.enum(['accept', 'request_revision']),
    reviewNote: z.string().trim().max(DELIVERABLE_LIMITS.reviewNote).optional(),
  })
  .strict()
export type DeliverableReviewRequest = z.infer<typeof DeliverableReviewRequestSchema>
