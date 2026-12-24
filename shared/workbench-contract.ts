import { z } from 'zod'

export const MAX_INPUT_CODE_POINTS = 12_000
export const MAX_REQUEST_BYTES = 64 * 1024

/** Local principal/workspace scope used by team, panel and deliverable services. */
export type Scope = { workspaceId: string; principalId: string }

export const SERVICE_STATES = ['starting', 'ready', 'setup_required', 'unavailable'] as const
export type ServiceState = (typeof SERVICE_STATES)[number]

export const RUN_STATES = [
  'accepted',
  'running',
  'completed',
  'failed',
  'unknown',
  'stopping',
  'stopped',
] as const
export type RunState = (typeof RUN_STATES)[number]

export const ERROR_CODES = [
  'LOCAL_AUTH_REQUIRED',
  'ORIGIN_DENIED',
  'NOT_FOUND',
  'INVALID_INPUT',
  'INPUT_TOO_LARGE',
  'REQUEST_CONFLICT',
  'BUSY',
  'SETUP_REQUIRED',
  'SUBSCRIPTION_AUTH',
  'MODEL_UNAVAILABLE',
  'QUOTA_EXHAUSTED',
  'RATE_LIMITED',
  'STORAGE_UNAVAILABLE',
  'RESUME_FAILED',
  'OUTCOME_UNKNOWN',
  'RUNTIME_FAILED',
  'INTERNAL_ERROR',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]

export const ACTIONS = ['setup', 'reconnect', 'review', 'wait', 'none'] as const
export type ErrorAction = (typeof ACTIONS)[number]

export const FailureSchema = z
  .object({
    code: z.enum(ERROR_CODES),
    message: z.string().min(1).max(500),
    action: z.enum(ACTIONS),
  })
  .strict()
export type Failure = z.infer<typeof FailureSchema>

export const UuidSchema = z.string().uuid()
export const StreamModeSchema = z.enum(['final', 'live'])
export type StreamMode = z.infer<typeof StreamModeSchema>

export const StatusSchema = z
  .object({
    state: z.enum(SERVICE_STATES),
    provider: z.string().min(1).max(120).nullable(),
    model: z.string().min(1).max(200).nullable(),
    streamMode: StreamModeSchema,
    currentConversationId: UuidSchema.nullable(),
    error: FailureSchema.nullable(),
  })
  .strict()
export type Status = z.infer<typeof StatusSchema>

export const RuntimeStatusSchema = z
  .object({
    state: z.enum(SERVICE_STATES),
    provider: z.string().min(1).max(120).nullable(),
    model: z.string().min(1).max(200).nullable(),
    streamMode: StreamModeSchema,
    error: FailureSchema.nullable(),
  })
  .strict()
export type RuntimeStatus = z.infer<typeof RuntimeStatusSchema>

export const ReceiptSchema = z
  .object({
    conversationId: UuidSchema,
    requestId: UuidSchema,
    runId: UuidSchema,
    state: z.enum(RUN_STATES),
  })
  .strict()
export type Receipt = z.infer<typeof ReceiptSchema>

export const CreateConversationRequestSchema = z.object({ requestId: UuidSchema }).strict()
export type CreateConversationRequest = z.infer<typeof CreateConversationRequestSchema>

export const CreateConversationResultSchema = z.object({ conversationId: UuidSchema }).strict()
export type CreateConversationResult = z.infer<typeof CreateConversationResultSchema>

export const TurnRequestSchema = z
  .object({
    requestId: UuidSchema,
    text: z
      .string()
      .refine((value) => value.trim().length > 0 && [...value].length <= MAX_INPUT_CODE_POINTS, {
        message: `text must be non-blank and at most ${MAX_INPUT_CODE_POINTS} code points`,
      }),
  })
  .strict()
export type TurnRequest = z.infer<typeof TurnRequestSchema>

export const DisplayMessageSchema = z
  .object({
    runId: UuidSchema,
    role: z.enum(['user', 'assistant']),
    text: z.string(),
  })
  .strict()
export type DisplayMessage = z.infer<typeof DisplayMessageSchema>

export const SnapshotSchema = z
  .object({
    conversationId: UuidSchema,
    lastSeq: z.number().int().nonnegative(),
    truncated: z.boolean(),
    latestRun: ReceiptSchema.nullable(),
    messages: z.array(DisplayMessageSchema).max(500),
    error: FailureSchema.nullable(),
  })
  .strict()
export type Snapshot = z.infer<typeof SnapshotSchema>

export const ResyncFrameSchema = z.object({ type: z.literal('resync') }).strict()
export type ResyncFrame = z.infer<typeof ResyncFrameSchema>

const EventBase = {
  conversationId: UuidSchema,
  runId: UuidSchema,
  requestId: UuidSchema,
  seq: z.number().int().positive(),
}

export const EventFrameSchema = z.discriminatedUnion('type', [
  z.object({ ...EventBase, type: z.literal('started'), text: z.string() }).strict(),
  z.object({ ...EventBase, type: z.literal('textDelta'), text: z.string() }).strict(),
  z.object({ ...EventBase, type: z.literal('replace'), text: z.string() }).strict(),
  z.object({ ...EventBase, type: z.literal('completed'), text: z.string() }).strict(),
  z.object({ ...EventBase, type: z.literal('failed'), error: FailureSchema }).strict(),
  z.object({ ...EventBase, type: z.literal('unknown'), error: FailureSchema }).strict(),
  z.object({ ...EventBase, type: z.literal('stopping') }).strict(),
  z.object({ ...EventBase, type: z.literal('stopped') }).strict(),
])
export type EventFrame = z.infer<typeof EventFrameSchema>

export const WsSubscribeFrameSchema = z
  .object({
    type: z.literal('subscribe'),
    ticket: z.string().min(16).max(500),
    conversationId: UuidSchema,
    afterSeq: z.number().int().nonnegative(),
  })
  .strict()
export type WsSubscribeFrame = z.infer<typeof WsSubscribeFrameSchema>

export const BootstrapRequestSchema = z.object({ code: z.string().min(16).max(500) }).strict()
export type BootstrapRequest = z.infer<typeof BootstrapRequestSchema>

export const BootstrapResponseSchema = z
  .object({ accessToken: z.string().min(16).max(500), expiresAt: z.string().datetime() })
  .strict()
export type BootstrapResponse = z.infer<typeof BootstrapResponseSchema>

export const EventTicketRequestSchema = z.object({ conversationId: UuidSchema }).strict()
export const EventTicketResponseSchema = z
  .object({ ticket: z.string().min(16).max(500), expiresAt: z.string().datetime() })
  .strict()
export type EventTicketResponse = z.infer<typeof EventTicketResponseSchema>

export const ErrorBodySchema = z.object({ error: FailureSchema }).strict()
export type ErrorBody = z.infer<typeof ErrorBodySchema>

export const API_PREFIX = '/local/v1'
export const CONTRACT_VERSION = 1
