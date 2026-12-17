import { createHash } from 'node:crypto'
import { z } from 'zod'
import {
  DisplayMessageSchema,
  FailureSchema,
  MAX_INPUT_CODE_POINTS,
  RUN_STATES,
  UuidSchema,
} from '../../shared/workbench-contract.ts'
import type {
  DisplayMessage,
  ErrorCode,
  EventFrame,
  Failure,
  Receipt,
  RunState,
  Snapshot,
} from '../../shared/workbench-contract.ts'
import { workbenchError } from './errors.ts'

export const STATE_FORMAT_VERSION = 1
export const PERSISTED_STATE_VERSION = 1

const TextHashSchema = z.string().regex(/^[0-9a-f]{64}$/)
const UserTextSchema = z
  .string()
  .refine(
    (value) => value.trim().length > 0 && [...value].length <= MAX_INPUT_CODE_POINTS,
    { message: 'stored user text is blank or too long' },
  )

export function hashText(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

export const PersistedRunSchema = z
  .object({
    runId: UuidSchema,
    requestId: UuidSchema,
    text: UserTextSchema,
    textHash: TextHashSchema,
    state: z.enum(RUN_STATES),
    seqStarted: z.number().int().positive(),
    seqFinal: z.number().int().positive().nullable(),
    finalText: z.string().nullable(),
    error: FailureSchema.nullable(),
  })
  .strict()
export type PersistedRun = z.infer<typeof PersistedRunSchema>

export const PersistedConversationSchema = z
  .object({
    conversationId: UuidSchema,
    principalId: z.string().min(1).max(200),
    nativeSessionId: z.string().min(1).max(500).nullable(),
    seq: z.number().int().nonnegative(),
    historyTruncated: z.boolean(),
    runs: z.array(PersistedRunSchema),
    // Added by the workbench directory migration. Optional so existing v1
    // envelopes keep parsing without rewriting their original checksum first.
    title: z.string().min(1).max(120).optional(),
    createdAt: z.string().datetime().nullable().optional(),
    updatedAt: z.string().datetime().nullable().optional(),
    archived: z.boolean().optional(),
    metadataVersion: z.number().int().positive().optional(),
    model: z.string().min(1).max(200).nullable().optional(),
    projectId: z.string().min(1).max(200).nullable().optional(),
    shareMode: z.enum(['off', 'project', 'session']).optional(),
  })
  .strict()
export type PersistedConversation = z.infer<typeof PersistedConversationSchema>

export const PersistedRequestSchema = z
  .object({
    requestId: UuidSchema,
    conversationId: UuidSchema,
    runId: UuidSchema,
    principalId: z.string().min(1).max(200),
    textHash: TextHashSchema,
    state: z.enum(RUN_STATES),
  })
  .strict()
export type PersistedRequest = z.infer<typeof PersistedRequestSchema>

export const PersistedCreateSchema = z
  .object({
    principalId: z.string().min(1).max(200),
    requestId: UuidSchema,
    conversationId: UuidSchema,
  })
  .strict()
export type PersistedCreate = z.infer<typeof PersistedCreateSchema>

export const PersistedStateSchema = z
  .object({
    version: z.literal(PERSISTED_STATE_VERSION),
    workspaceId: z.string().min(1).max(200),
    currentConversationId: UuidSchema.nullable(),
    conversations: z.array(PersistedConversationSchema),
    requests: z.array(PersistedRequestSchema),
    creates: z.array(PersistedCreateSchema),
  })
  .strict()
export type PersistedState = z.infer<typeof PersistedStateSchema>

export const StateEnvelopeSchema = z
  .object({
    format: z.literal(STATE_FORMAT_VERSION),
    checksum: TextHashSchema,
    state: z.unknown(),
  })
  .strict()
export type StateEnvelope = z.infer<typeof StateEnvelopeSchema>

export interface RunRecord {
  runId: string
  requestId: string
  text: string
  textHash: string
  state: RunState
  seqStarted: number
  seqFinal: number | null
  finalText: string | null
  error: Failure | null
  /** Transient preview text; never persisted and never treated as the answer. */
  previewText: string
  /** True once runtime.run has been invoked for this run in this instance. */
  dispatched: boolean
  stopPromise: Promise<void> | null
  ended?: RunEnded
  runPromise?: Promise<void>
  settledPromise?: Promise<void>
  resolveSettled?: () => void
}

export type RunEnded =
  | { kind: 'end'; value: unknown }
  | { kind: 'throw'; error: unknown }

export interface RequestRecord extends PersistedRequest {}
export interface CreateRecord extends PersistedCreate {}

export interface ConversationRecord {
  conversationId: string
  principalId: string
  nativeSessionId: string | null
  seq: number
  historyTruncated: boolean
  runs: RunRecord[]
  events: EventFrame[]
  title: string
  createdAt: string | null
  updatedAt: string | null
  archived: boolean
  metadataVersion: number
  model: string | null
  projectId: string | null
  shareMode: 'off' | 'project' | 'session'
  /** In-memory only: whether this runtime instance has opened/resumed the binding. */
  restoredInRuntime: boolean
}

const ALLOWED_TRANSITIONS: Record<RunState, readonly RunState[]> = {
  accepted: ['running', 'stopping', 'stopped', 'failed', 'unknown'],
  running: ['completed', 'failed', 'unknown', 'stopping'],
  // stopping -> completed/failed is allowed only when the runtime delivers a
  // confirmed end result while a close was being requested/observed.
  stopping: ['stopped', 'unknown', 'completed', 'failed'],
  completed: [],
  failed: [],
  unknown: [],
  stopped: [],
}

export function isTerminalState(state: RunState): boolean {
  return state === 'completed' || state === 'failed' || state === 'unknown' || state === 'stopped'
}

export function canTransition(from: RunState, to: RunState): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to)
}

export function createKey(principalId: string, requestId: string): string {
  return `${principalId}\u0000${requestId}`
}

export function receiptOf(request: RequestRecord): Receipt {
  return {
    conversationId: request.conversationId,
    requestId: request.requestId,
    runId: request.runId,
    state: request.state,
  }
}

export function startedFrame(run: RunRecord, conv: ConversationRecord, seq: number): EventFrame {
  return {
    conversationId: conv.conversationId,
    runId: run.runId,
    requestId: run.requestId,
    seq,
    type: 'started',
    text: run.text,
  }
}

export function deltaFrame(
  run: RunRecord,
  conv: ConversationRecord,
  seq: number,
  type: 'textDelta' | 'replace',
  text: string,
): EventFrame {
  return {
    conversationId: conv.conversationId,
    runId: run.runId,
    requestId: run.requestId,
    seq,
    type,
    text,
  }
}

export function stoppingFrame(run: RunRecord, conv: ConversationRecord, seq: number): EventFrame {
  return {
    conversationId: conv.conversationId,
    runId: run.runId,
    requestId: run.requestId,
    seq,
    type: 'stopping',
  }
}

export function terminalFrame(
  run: RunRecord,
  conv: ConversationRecord,
  seq: number,
  state: RunState,
  data: { text?: string; error?: Failure } = {},
): EventFrame {
  const base = {
    conversationId: conv.conversationId,
    runId: run.runId,
    requestId: run.requestId,
    seq,
  }
  switch (state) {
    case 'completed':
      return { ...base, type: 'completed', text: data.text ?? '' }
    case 'failed':
      if (!data.error) throw new Error('failed frame requires an error')
      return { ...base, type: 'failed', error: data.error }
    case 'unknown':
      if (!data.error) throw new Error('unknown frame requires an error')
      return { ...base, type: 'unknown', error: data.error }
    case 'stopped':
      return { ...base, type: 'stopped' }
    default:
      throw new Error(`not a terminal state: ${state}`)
  }
}

export function unknownFailure(code: ErrorCode, message?: string): Failure {
  return { code, message: message ?? '运行结果未能确认，请核对后重启本地工作台', action: 'review' }
}

/**
 * Referential and state invariants for the persisted document. The zod schema
 * only checks shapes; this rejects semantically inconsistent snapshots so a
 * damaged file is never loaded as a "valid" state.
 */
export function assertPersistedIntegrity(state: PersistedState): void {
  const conversations = new Map<string, PersistedConversation>()
  const runIds = new Set<string>()
  const requests = new Map<string, PersistedRequest>()

  for (const conv of state.conversations) {
    if (conversations.has(conv.conversationId)) throw new Error('duplicate conversationId')
    conversations.set(conv.conversationId, conv)
    for (const run of conv.runs) {
      if (runIds.has(run.runId)) throw new Error('duplicate runId')
      runIds.add(run.runId)
      if (run.seqStarted < 1 || run.seqStarted > conv.seq) throw new Error('seqStarted out of range')
      if (!isTerminalState(run.state)) {
        if (run.seqFinal !== null) throw new Error('pending run has a final seq')
      } else {
        if (run.seqFinal === null || run.seqFinal < run.seqStarted || run.seqFinal > conv.seq) {
          throw new Error('terminal run seq out of range')
        }
      }
      if (run.state === 'completed') {
        if (typeof run.finalText !== 'string' || run.finalText.trim().length === 0) {
          throw new Error('completed run without final text')
        }
        if (run.error !== null) throw new Error('completed run carries an error')
      } else {
        if (run.finalText !== null) throw new Error('non-completed run carries final text')
        if (run.state === 'failed' || run.state === 'unknown') {
          if (run.error === null) throw new Error('failed/unknown run without error')
        } else if (run.error !== null) {
          throw new Error('run state must not carry an error')
        }
      }
    }
  }

  if (state.currentConversationId !== null && !conversations.has(state.currentConversationId)) {
    throw new Error('currentConversationId does not exist')
  }

  for (const request of state.requests) {
    if (requests.has(request.requestId)) throw new Error('duplicate requestId')
    requests.set(request.requestId, request)
    const conv = conversations.get(request.conversationId)
    if (!conv) throw new Error('request references missing conversation')
    if (conv.principalId !== request.principalId) throw new Error('request owner mismatch')
  }
  const requestRunIds = new Set<string>()
  for (const request of state.requests) {
    if (requestRunIds.has(request.runId)) throw new Error('duplicate request runId')
    requestRunIds.add(request.runId)
  }

  for (const conv of state.conversations) {
    for (const run of conv.runs) {
      const request = requests.get(run.requestId)
      if (!request) throw new Error('run without request record')
      if (
        request.runId !== run.runId
        || request.conversationId !== conv.conversationId
        || request.principalId !== conv.principalId
        || request.textHash !== run.textHash
        || request.state !== run.state
      ) {
        throw new Error('run and request record disagree')
      }
    }
  }
  for (const request of state.requests) {
    if (!runIds.has(request.runId)) {
      if (!isTerminalState(request.state)) throw new Error('pending request without a run')
    }
  }

  const createKeys = new Set<string>()
  for (const create of state.creates) {
    const key = createKey(create.principalId, create.requestId)
    if (createKeys.has(key)) throw new Error('duplicate create record')
    createKeys.add(key)
    if (!conversations.has(create.conversationId)) throw new Error('create references missing conversation')
  }
}

export interface SnapshotLimits {
  maxMessages: number
}

export function buildSnapshot(
  conv: ConversationRecord,
  requestForRun: (runId: string) => RequestRecord | undefined,
  limits: SnapshotLimits,
): Snapshot {
  const runs = conv.runs
  const latest = runs.length > 0 ? runs[runs.length - 1] : null
  let latestRun: Receipt | null = null
  if (latest) {
    const request = requestForRun(latest.runId)
    latestRun = request ? receiptOf(request) : {
      conversationId: conv.conversationId,
      requestId: latest.requestId,
      runId: latest.runId,
      state: latest.state,
    }
  }

  interface Entry {
    messages: DisplayMessage[]
    protected: boolean
  }
  const lastCompletedIndex = (() => {
    for (let i = runs.length - 1; i >= 0; i -= 1) {
      if (runs[i].state === 'completed') return i
    }
    return -1
  })()
  const entries: Entry[] = runs.map((run, index) => {
    const messages: DisplayMessage[] = [
      DisplayMessageSchema.parse({ runId: run.runId, role: 'user', text: run.text }),
    ]
    if (run.state === 'completed' && typeof run.finalText === 'string' && run.finalText.length > 0) {
      messages.push(
        DisplayMessageSchema.parse({ runId: run.runId, role: 'assistant', text: run.finalText }),
      )
    } else if (
      (run.state === 'running' || run.state === 'stopping')
      && run.previewText.length > 0
    ) {
      // Transient preview for reconnect/replay only; a stopped/failed/unknown
      // run never surfaces partial text as an assistant answer.
      messages.push(
        DisplayMessageSchema.parse({ runId: run.runId, role: 'assistant', text: run.previewText }),
      )
    }
    return {
      messages,
      protected: index === runs.length - 1 || index === lastCompletedIndex,
    }
  })

  const totalMessages = entries.reduce((sum, entry) => sum + entry.messages.length, 0)
  let selected: DisplayMessage[]
  let trimmed = false
  if (totalMessages <= limits.maxMessages) {
    selected = entries.flatMap((entry) => entry.messages)
  } else {
    trimmed = true
    let remaining = limits.maxMessages
    const chosen = new Set<number>()
    // Protected runs (newest run, last successful run, active/unknown runs)
    // are small (<= 4 messages) and maxMessages is clamped to at least 4, so
    // they always fit alongside as many newest older runs as the window allows.
    const protectedIndexes = entries
      .map((entry, index) => (entry.protected ? index : -1))
      .filter((index) => index >= 0)
    for (const index of protectedIndexes) {
      const cost = entries[index].messages.length
      if (cost <= remaining) {
        chosen.add(index)
        remaining -= cost
      }
    }
    for (let i = entries.length - 1; i >= 0 && remaining > 0; i -= 1) {
      if (chosen.has(i)) continue
      const cost = entries[i].messages.length
      if (cost <= remaining) {
        chosen.add(i)
        remaining -= cost
      }
    }
    selected = [...chosen]
      .sort((a, b) => a - b)
      .flatMap((index) => entries[index].messages)
  }

  const error = (latest && (latest.state === 'failed' || latest.state === 'unknown'))
    ? latest.error
    : null

  return {
    conversationId: conv.conversationId,
    lastSeq: conv.seq,
    truncated: conv.historyTruncated || trimmed,
    latestRun,
    messages: selected,
    error,
  }
}

export { workbenchError }
