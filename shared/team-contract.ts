/**
 * S2 shared contract: read-only native Agent Teams observation projected into
 * browser-safe local references, plus local work-group messages.
 *
 * Every reference below is an opaque local short hash. Native session ids,
 * task ids, tool arguments, tool results and raw provider output never cross
 * this boundary.
 */
import { z } from 'zod'
import { ReceiptSchema, UuidSchema } from './workbench-contract.ts'
import type { Failure, Receipt, RunState } from './workbench-contract.ts'

export const TEAM_SCHEMA_VERSION = 1
export const TEAM_API_PREFIX = '/local/v1/team'
export const TEAM_ROUTES = {
  snapshot: `${TEAM_API_PREFIX}/snapshot`,
  send: `${TEAM_API_PREFIX}/send`,
  note: `${TEAM_API_PREFIX}/note`,
  messages: `${TEAM_API_PREFIX}/messages`,
  planList: `${TEAM_API_PREFIX}/plan/list`,
  planCreate: `${TEAM_API_PREFIX}/plan/create`,
  planConfirm: `${TEAM_API_PREFIX}/plan/confirm`,
} as const

export const TEAM_DEFAULT_ROOM_ID = 'local'
export const TEAM_DEFAULT_ROOM_TITLE = '项目工作群'
export const TEAM_MAX_MESSAGE_CODE_POINTS = 12_000
export const TEAM_MAX_MESSAGES_LIMIT = 500
export const TEAM_DEFAULT_MESSAGES_LIMIT = 200

export const TEAM_MEMBER_STATUSES = [
  'running',
  'idle',
  'finished',
  'error',
  'stopped',
  'unknown',
] as const
export type TeamMemberStatus = (typeof TEAM_MEMBER_STATUSES)[number]

export const TEAM_TASK_STATUSES = ['pending', 'in_progress', 'completed', 'deleted'] as const
export type TeamTaskStatus = (typeof TEAM_TASK_STATUSES)[number]

export const TEAM_ACTIVITY_KINDS = ['tool', 'turn'] as const
export type TeamActivityKind = (typeof TEAM_ACTIVITY_KINDS)[number]

export const TEAM_ACTIVITY_STATUSES = ['started', 'done', 'error', 'ended'] as const
export type TeamActivityStatus = (typeof TEAM_ACTIVITY_STATUSES)[number]

export const TEAM_TURN_OUTCOMES = [
  'completed',
  'aborted',
  'blocked',
  'error',
  'max-tokens',
  'interrupted',
  'unknown',
] as const
export type TeamTurnOutcome = (typeof TEAM_TURN_OUTCOMES)[number]

export type TeamOutcome = 'ok' | 'error'

export const TEAM_NATIVE_REF_PATTERN = /^[a-z]-[0-9a-f]{12}$/
export const TEAM_ROOM_ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/

export const RoomIdSchema = z.string().regex(TEAM_ROOM_ID_PATTERN)

export interface TeamNativeInfo {
  /** True only while this process has an in-memory observation for the root. */
  observed: boolean
  rootRef: string | null
}

export interface TeamScope {
  conversationId: string | null
  rootRef: string | null
  projectRef: null
}

export interface TeamMode {
  enabled: boolean | null
  status: 'on' | 'off' | 'unknown'
}

export interface TeamCapabilities {
  observeTree: boolean
  readBoard: boolean
  readActivity: boolean
  sendToLead: boolean
  setMode: false
  note: boolean
}

export interface TeamMember {
  memberRef: string
  parentRef: string | null
  displayName: string
  roleLabel: string
  sessionKind: 'root' | 'subagent'
  status: TeamMemberStatus
  taskRefs: string[]
  lastOutcome?: TeamOutcome
  lastSummary?: string
  source: 'native'
}

export interface TeamTask {
  taskRef: string
  subject: string
  description: string
  status: TeamTaskStatus
  ownerRef?: string
  blockedBy: string[]
  ready: boolean
  writeScopes: string[]
  revision: number
  source: 'native'
}

export interface TeamActivity {
  activityRef: string
  kind: TeamActivityKind
  actorRef: string
  actorKind: 'root' | 'subagent'
  status: TeamActivityStatus
  toolName?: string
  callRef?: string
  turn?: number
  turnOutcome?: TeamTurnOutcome
  /** Event timestamp when known, otherwise the observation time. */
  occurredAt: number
  /** False when the native event carried no trustworthy timestamp. */
  timeKnown: boolean
  observedAt: number
  endedAt?: number
  endedTimeKnown?: boolean
}

export type TeamMessageKind = 'note' | 'user'

export interface TeamMessage {
  messageRef: string
  roomId: string
  kind: TeamMessageKind
  actor: 'user'
  actorRef: string
  text: string
  requestId: string
  createdAt: number
}

export interface TeamRoom {
  id: string
  title: string
}

export interface TeamSnapshot {
  schemaVersion: typeof TEAM_SCHEMA_VERSION
  generatedAt: number
  native: TeamNativeInfo
  scope: TeamScope
  mode: TeamMode
  capabilities: TeamCapabilities
  members: TeamMember[]
  tasks: TeamTask[]
  activities: TeamActivity[]
  messages: TeamMessage[]
  room: TeamRoom
  /** Sanitized failure code for the last observation/storage issue, if any. */
  failure: string | null
}

export interface TeamSnapshotRequest {
  conversationId: string | null
}

export interface TeamSendRequest {
  conversationId: string | null
  requestId: string
  text: string
  roomId?: string
}

export interface TeamSendResult {
  receipt: Receipt
  message: TeamMessage
  snapshot?: TeamSnapshot
}

export interface TeamNoteRequest {
  conversationId?: string | null
  roomId?: string
  requestId: string
  text: string
}

export interface TeamNoteResult {
  message: TeamMessage
}

export interface TeamMessagesRequest {
  roomId: string
  limit?: number
}

export interface TeamMessagesResult {
  room: TeamRoom
  messages: TeamMessage[]
}

/** Route success bodies are the service result objects themselves. */
export interface TeamFailureBody {
  error: TeamFailure
}

export type TeamFailure = Failure

export interface TeamRouteResult {
  status: number
  body: unknown
}

const TeamTextSchema = z.string()

export const TeamSnapshotRequestSchema = z
  .object({ conversationId: UuidSchema.nullable() })
  .strict()

export const TeamSendRequestSchema = z
  .object({
    conversationId: UuidSchema.nullable(),
    requestId: UuidSchema,
    text: TeamTextSchema,
    roomId: RoomIdSchema.optional(),
  })
  .strict()

export const TeamNoteRequestSchema = z
  .object({
    conversationId: UuidSchema.nullable().optional(),
    roomId: RoomIdSchema.optional(),
    requestId: UuidSchema,
    text: TeamTextSchema,
  })
  .strict()

export const TeamMessagesRequestSchema = z
  .object({
    roomId: RoomIdSchema,
    limit: z.number().int().min(1).max(TEAM_MAX_MESSAGES_LIMIT).optional(),
  })
  .strict()

/** A persisted user message never carries more than the workbench input cap. */
export type TeamRunState = RunState

// ---------------------------------------------------------------------------
// Runtime response schemas (strict; refs never match native session/task ids)
// ---------------------------------------------------------------------------

const SessionRefSchema = z.string().regex(/^s-[0-9a-f]{12}$/)
const TaskRefSchema = z.string().regex(/^t-[0-9a-f]{12}$/)
const ActivityRefSchema = z.string().regex(/^a-[0-9a-f]{12}$/)
const CallRefSchema = z.string().regex(/^c-[0-9a-f]{12}$/)
const MessageRefSchema = z.string().regex(/^m-[0-9a-f]{12}$/)
const UserRefSchema = z.string().regex(/^u-[0-9a-f]{12}$/)

function boundedCodePoints(max: number): z.ZodString {
  return z.string().refine((value) => [...value].length <= max, {
    message: `text must be at most ${max} code points`,
  })
}

const TeamMessageSchema = z
  .object({
    messageRef: MessageRefSchema,
    roomId: RoomIdSchema,
    kind: z.enum(['note', 'user']),
    actor: z.literal('user'),
    actorRef: UserRefSchema,
    text: boundedCodePoints(TEAM_MAX_MESSAGE_CODE_POINTS),
    requestId: UuidSchema,
    createdAt: z.number().int().nonnegative(),
  })
  .strict()

const TeamMemberSchema = z
  .object({
    memberRef: SessionRefSchema,
    parentRef: SessionRefSchema.nullable(),
    displayName: z.string().min(1).max(160),
    roleLabel: z.string().min(1).max(80),
    sessionKind: z.enum(['root', 'subagent']),
    status: z.enum(TEAM_MEMBER_STATUSES),
    taskRefs: z.array(TaskRefSchema).max(1000),
    lastOutcome: z.enum(['ok', 'error']).optional(),
    lastSummary: boundedCodePoints(500).optional(),
    source: z.literal('native'),
  })
  .strict()

const TeamTaskSchema = z
  .object({
    taskRef: TaskRefSchema,
    subject: boundedCodePoints(300),
    description: boundedCodePoints(4000),
    status: z.enum(TEAM_TASK_STATUSES),
    ownerRef: SessionRefSchema.optional(),
    blockedBy: z.array(TaskRefSchema).max(128),
    ready: z.boolean(),
    writeScopes: z.array(boundedCodePoints(300)).max(64),
    revision: z.number().int().nonnegative(),
    source: z.literal('native'),
  })
  .strict()

const TeamActivitySchema = z
  .object({
    activityRef: ActivityRefSchema,
    kind: z.enum(TEAM_ACTIVITY_KINDS),
    actorRef: SessionRefSchema,
    actorKind: z.enum(['root', 'subagent']),
    status: z.enum(TEAM_ACTIVITY_STATUSES),
    toolName: z.string().min(1).max(120).optional(),
    callRef: CallRefSchema.optional(),
    turn: z.number().int().nonnegative().optional(),
    turnOutcome: z.enum(TEAM_TURN_OUTCOMES).optional(),
    occurredAt: z.number().finite().nonnegative(),
    timeKnown: z.boolean(),
    observedAt: z.number().finite().nonnegative(),
    endedAt: z.number().finite().nonnegative().optional(),
    endedTimeKnown: z.boolean().optional(),
  })
  .strict()

const TeamRoomSchema = z
  .object({
    id: RoomIdSchema,
    title: z.string().min(1).max(80),
  })
  .strict()

export const TeamSnapshotSchema = z
  .object({
    schemaVersion: z.literal(TEAM_SCHEMA_VERSION),
    generatedAt: z.number().int().nonnegative(),
    native: z
      .object({
        observed: z.boolean(),
        rootRef: SessionRefSchema.nullable(),
      })
      .strict(),
    scope: z
      .object({
        conversationId: UuidSchema.nullable(),
        rootRef: SessionRefSchema.nullable(),
        projectRef: z.null(),
      })
      .strict(),
    mode: z
      .object({
        enabled: z.boolean().nullable(),
        status: z.enum(['on', 'off', 'unknown']),
      })
      .strict(),
    capabilities: z
      .object({
        observeTree: z.boolean(),
        readBoard: z.boolean(),
        readActivity: z.boolean(),
        sendToLead: z.boolean(),
        setMode: z.literal(false),
        note: z.boolean(),
      })
      .strict(),
    members: z.array(TeamMemberSchema).max(500),
    tasks: z.array(TeamTaskSchema).max(1000),
    activities: z.array(TeamActivitySchema).max(100),
    messages: z.array(TeamMessageSchema).max(500),
    room: TeamRoomSchema,
    failure: z.string().max(120).nullable(),
  })
  .strict()

export const TeamSendResultSchema = z
  .object({
    receipt: ReceiptSchema,
    message: TeamMessageSchema,
    snapshot: TeamSnapshotSchema.optional(),
  })
  .strict()

export const TeamNoteResultSchema = z
  .object({
    message: TeamMessageSchema,
  })
  .strict()

export const TeamMessagesResultSchema = z
  .object({
    room: TeamRoomSchema,
    messages: z.array(TeamMessageSchema).max(TEAM_MAX_MESSAGES_LIMIT),
  })
  .strict()

export const TeamPlanStepSchema = z
  .object({
    stepKey: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/),
    title: z.string().trim().min(1).max(80),
    roleKey: z.string().trim().min(1).max(40),
    dependsOn: z.array(z.string().trim().min(1).max(40)).max(12),
    deliverableSlot: z.string().trim().min(1).max(60).optional(),
    status: z.enum(['draft', 'dispatched', 'completed', 'failed']),
  })
  .strict()
export type TeamPlanStep = z.infer<typeof TeamPlanStepSchema>

export const TeamPlanSchema = z
  .object({
    id: z.string().regex(/^pln_[A-Za-z0-9_-]{8,64}$/),
    conversationId: UuidSchema,
    title: z.string().trim().min(1).max(120),
    cardKey: z.string().trim().min(1).max(80).optional(),
    steps: z.array(TeamPlanStepSchema).min(1).max(16),
    status: z.enum(['draft', 'dispatched', 'completed', 'cancelled']),
    revision: z.number().int().nonnegative(),
    dispatchReceipt: ReceiptSchema.optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .strict()
export type TeamPlan = z.infer<typeof TeamPlanSchema>

export const TeamPlanListRequestSchema = z
  .object({
    conversationId: UuidSchema.nullable().optional(),
  })
  .strict()
export type TeamPlanListRequest = z.infer<typeof TeamPlanListRequestSchema>

export const TeamPlanListResponseSchema = z
  .object({
    items: z.array(TeamPlanSchema),
  })
  .strict()
export type TeamPlanListResponse = z.infer<typeof TeamPlanListResponseSchema>

export const TeamPlanCreateRequestSchema = z
  .object({
    requestId: UuidSchema,
    conversationId: UuidSchema,
    title: z.string().trim().min(1).max(120),
    cardKey: z.string().trim().min(1).max(80).optional(),
    steps: z
      .array(
        z
          .object({
            stepKey: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/),
            title: z.string().trim().min(1).max(80),
            roleKey: z.string().trim().min(1).max(40),
            dependsOn: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
            deliverableSlot: z.string().trim().min(1).max(60).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(16),
  })
  .strict()
export type TeamPlanCreateRequest = z.infer<typeof TeamPlanCreateRequestSchema>

export const TeamPlanConfirmRequestSchema = z
  .object({
    requestId: UuidSchema,
    planId: z.string().regex(/^pln_[A-Za-z0-9_-]{8,64}$/),
    expectedRevision: z.number().int().nonnegative(),
    confirmed: z.literal(true),
  })
  .strict()
export type TeamPlanConfirmRequest = z.infer<typeof TeamPlanConfirmRequestSchema>
