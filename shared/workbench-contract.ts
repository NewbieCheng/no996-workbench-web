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

/** Workbench V2 domain codes accepted by the shared HTTP error envelope. */
export const V2_ERROR_CODES = [
  // Workbench V2 domain errors returned by the owner-only /local/v1/v2 routes.
  'METHOD_NOT_ALLOWED',
  'ACTIVITY_CONTENT_REJECTED', 'ACTIVITY_CURSOR_INVALID', 'ACTIVITY_INVALID', 'ACTIVITY_LIMIT_INVALID',
  'ACTIVITY_ORIGIN_NOT_LIVE', 'ACTIVITY_PROJECT_UNKNOWN', 'ACTIVITY_SOURCE_NOT_ALLOWED', 'ACTIVITY_SPACE_MISMATCH',
  'ARCHIVE_CADENCE_UNSUPPORTED', 'ARCHIVE_CAPABILITY_MISSING', 'ARCHIVE_CLOCK_INVALID', 'ARCHIVE_DATE_INVALID',
  'ARCHIVE_LOCAL_TIME_INVALID', 'ARCHIVE_POLICY_CONFIRMATION_MISMATCH', 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED',
  'ARCHIVE_POLICY_INVALID', 'ARCHIVE_RETENTION_INVALID', 'ARCHIVE_SCOPE_UNSUPPORTED', 'ARCHIVE_SPACE_MISMATCH',
  'ARCHIVE_TIMEZONE_INVALID', 'ARCHIVE_TIMEZONE_REQUIRED', 'ATTEMPT_INVALID', 'ATTEMPT_NOT_FOUND',
  'ATTEMPT_SPACE_MISMATCH', 'ATTEMPT_STATE_CONFLICT', 'BACKUP_CHANGED', 'BACKUP_LIMIT_INVALID',
  'BACKUP_TARGET_EXISTS', 'BACKUP_TARGET_INSIDE_GRANT', 'BACKUP_TARGET_INSIDE_SOURCE', 'BACKUP_VERIFY_FAILED',
  'BINDING_VERSION_CONFLICT', 'BINDING_VERSION_INVALID', 'CATALOG_CLOSED', 'CATALOG_MARKER_INVALID',
  'CATALOG_REQUIRED', 'CATALOG_SPACE_INVALID', 'CATALOG_SPACE_MISMATCH', 'CATALOG_UNAVAILABLE',
  'CATALOG_VERSION_UNSUPPORTED', 'CLOCK_INVALID', 'CWD_REF_NOT_APPROVED', 'DIRECTORY_ALREADY_EXISTS',
  'DIRECTORY_CHANGED', 'DIRECTORY_IN_USE', 'DIRECTORY_REPLACED', 'FORBIDDEN', 'INBOX_ALREADY_EXISTS',
  'INBOX_CHANGED', 'INBOX_CONFLICT', 'INBOX_OUTSIDE_PROJECT', 'NATIVE_BINDING_CONFLICT', 'ORDINARY_CANNOT_BE_LEAD',
  'ORIGIN_INVALID', 'ORIGINAL_NOT_REGULAR', 'ORIGINAL_UNSTABLE', 'PREVIEW_CORRUPT', 'PREVIEW_EXPIRED',
  'PREVIEW_NOT_FOUND', 'PREVIEW_NOT_PENDING', 'PREVIEW_REQUEST_MISMATCH', 'PREVIEW_STATE_INVALID',
  'PREVIEW_VERSION_CONFLICT', 'PROJECT_CREATE_PARTIAL', 'PROJECT_DIRECTORY_CREATE_FAILED', 'PROJECT_ID_CONFLICT',
  'PROJECT_INACTIVE', 'PROJECT_NEEDS_REVIEW', 'PROJECT_NOT_FOUND', 'PROJECT_PERSIST_FAILED',
  'PROJECT_PERSIST_PARTIAL', 'PROJECT_REQUIRED', 'PROJECT_SCOPE_INVALID', 'PROJECT_SPACE_MISMATCH',
  'QUERY_OPTIONS_INVALID', 'REQUIRED_ORIGINAL_UNAVAILABLE', 'RESTORE_ATTEMPT_PROJECT_MISSING',
  'RESTORE_CATALOG_CORRUPT', 'RESTORE_EVENT_PROJECT_MISSING', 'RESTORE_FILE_REFERENCE_INVALID',
  'RESTORE_FILE_REFERENCE_ORPHAN', 'RESTORE_GRANT_PROJECT_MISSING', 'RESTORE_OPTIONS_INVALID',
  'RESTORE_ORIGINAL_HASH_MISMATCH', 'RESTORE_ORIGINAL_REFERENCE_INVALID', 'RESTORE_PATH_ESCAPE',
  'RESTORE_PREFLIGHT_FAILED', 'RESTORE_READBACK_FAILED', 'RESTORE_ROLLBACK_FAILED', 'RESTORE_ROOT_INIT_FAILED',
  'RESTORE_SESSION_PROJECT_MISSING', 'RESTORE_STAGING_ROOT_FAILED', 'RESTORE_STEP_ORPHAN', 'RESTORE_STUDIO_INVALID',
  'RESTORE_STUDIO_SCOPE', 'RESTORE_VERIFY_FAILED', 'REWORK_NOT_ALLOWED', 'REWORK_REQUIRED',
  'SCHEMA_TABLE_UNKNOWN', 'SESSION_INACTIVE', 'SESSION_INPUT_INVALID', 'SESSION_NOT_FOUND',
  'SESSION_NOT_VERIFIED', 'SESSION_SOURCE_INVALID', 'SESSION_TARGET_MISMATCH', 'SESSION_USE_IMMUTABLE',
  'SESSION_USE_INVALID', 'SESSION_USE_MISMATCH', 'SNAPSHOT_CORRUPT', 'SOURCE_CHANGED', 'SPACE_MISMATCH',
  'STUDIO_STATE_INVALID', 'STUDIO_STATE_LINK', 'TIME_ZONE_REQUIRED', 'TIME_ZONE_UNKNOWN',
  'WORKSPACE_CWD_CONFLICT',
  'PATH_ALREADY_EXISTS', 'PATH_BOUNDARY_INVALID', 'PATH_CROSS_SPACE', 'PATH_ESCAPE', 'PATH_HOME_FORBIDDEN',
  'PATH_INTERNAL', 'PATH_INVALID', 'PATH_LINK', 'PATH_NOT_ABSOLUTE', 'PATH_NOT_DIRECTORY', 'PATH_NOT_FOUND',
  'PATH_NOT_READABLE', 'PATH_NOT_WRITABLE', 'PATH_OUTSIDE_SPACE', 'PATH_PARENT_NOT_DIRECTORY', 'PATH_RESERVED',
  'PATH_ROOT_FORBIDDEN', 'PATH_TRAVERSAL', 'PATH_UNRESOLVED', 'PATH_UNSAFE',
] as const
const CONTRACT_ERROR_CODES = [...ERROR_CODES, ...V2_ERROR_CODES] as const

export const ACTIONS = ['setup', 'reconnect', 'review', 'wait', 'none'] as const
export type ErrorAction = (typeof ACTIONS)[number]

export const FailureSchema = z
  .object({
    code: z.enum(CONTRACT_ERROR_CODES),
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
