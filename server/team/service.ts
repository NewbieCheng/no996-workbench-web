/**
 * S2 TeamService: in-memory native Agent Teams observation (keyed by root
 * native session id) plus persisted work-group messages and idempotent sends
 * routed through the workbench submit callback injected by the composition
 * root. The service never talks to the SDK directly.
 */
import { MAX_INPUT_CODE_POINTS, ReceiptSchema, UuidSchema } from '../../shared/workbench-contract.ts'
import type { Receipt, TurnRequest } from '../../shared/workbench-contract.ts'
import {
  TEAM_DEFAULT_MESSAGES_LIMIT,
  TEAM_DEFAULT_ROOM_TITLE,
  TEAM_ROUTES,
  TEAM_SCHEMA_VERSION,
  TeamMessagesRequestSchema,
  TeamMessagesResultSchema,
  TeamNoteRequestSchema,
  TeamNoteResultSchema,
  TeamSendRequestSchema,
  TeamSendResultSchema,
  TeamSnapshotRequestSchema,
  TeamSnapshotSchema,
} from '../../shared/team-contract.ts'
import type {
  TeamMessage,
  TeamMessagesRequest,
  TeamMessagesResult,
  TeamNoteRequest,
  TeamNoteResult,
  TeamRoom,
  TeamSendRequest,
  TeamSendResult,
  TeamSnapshot,
} from '../../shared/team-contract.ts'
import type { Scope } from '../../shared/workbench-port.ts'
import { TeamObservationStore, projectObservation } from './observer.ts'
import {
  messageRef as messageRefOf,
  roomIdForConversation,
  safeNativeId,
  textHash,
  userActorRef,
} from './refs.ts'
import {
  TEAM_MAX_REQUESTS,
  TeamStateWriter,
  TEAM_STATE_VERSION,
  loadTeamState,
  type PersistedTeamState,
  type StoredRequest,
  type StoredRoom,
  type TeamStateLoad,
} from './store.ts'
import { TeamServiceError, normalizeTeamError, teamError, teamFailureOf } from './errors.ts'

const DEFAULT_WORKSPACE_ID = 'local-workbench'
const DEFAULT_MAX_MESSAGES_PER_ROOM = 500
const DEFAULT_MAX_REQUESTS = 2000
const SNAPSHOT_MESSAGE_LIMIT = 200
const MAX_ROOMS = 1000

export interface TeamServiceOptions {
  /** Workbench data root; state lives at `<rootDir>/workbench/team/state.json`. */
  rootDir: string
  /** Verified local principal id used for actor refs and scopes. */
  principalId: string
  /** Shared scope workspace id (defaults to the local workbench workspace). */
  workspaceId?: string
  /** conversationId -> bound native root session id (or null when not yet bound). */
  getNativeSession?: (conversationId: string) => Promise<string | null> | string | null
  /** Delegates a user group message to the existing workbench submit path. */
  submitTurn?: (scope: Scope, conversationId: string, body: TurnRequest) => Promise<Receipt>
  /** Optional reverse lookup from root native session id to workbench conversation. */
  findConversationByNativeSession?: (nativeSessionId: string) => Promise<string | null> | string | null
  /** Test clock. */
  now?: () => number
  maxMessagesPerRoom?: number
  maxRequests?: number
  /** Test seam replacing the on-disk state load. */
  stateLoad?: TeamStateLoad
}

export interface TeamService {
  /**
   * Read-only native observation entry point. Pass this as the runtime's
   * `onNativeNotification` callback. Never throws.
   */
  observeNativeNotification(rootSessionId: string, notification: unknown): void
  snapshot(conversationId: string | null): Promise<TeamSnapshot>
  send(input: TeamSendRequest): Promise<TeamSendResult>
  note(input: TeamNoteRequest): Promise<TeamNoteResult>
  messages(input: TeamMessagesRequest): Promise<TeamMessagesResult>
  resolveRoomId(conversationId: string | null): string
  resolveConversationId(nativeSessionId: string): Promise<string | null>
}

function positiveOption(name: string, value: unknown, fallback: number, max: number): number {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > max) {
    throw new TypeError(`invalid team option: ${name}`)
  }
  return value
}

function invalidInput(message: string): TeamServiceError {
  return teamError('INVALID_INPUT', 'review', message)
}

function validateText(raw: unknown): string {
  if (typeof raw !== 'string') throw invalidInput('消息文本必须是字符串')
  if (raw.includes('\u0000')) throw invalidInput('消息内容包含不支持的控制字符')
  if (raw.trim().length === 0) throw invalidInput('消息内容不能为空')
  if ([...raw].length > MAX_INPUT_CODE_POINTS) {
    throw teamError('INPUT_TOO_LARGE', 'review', `消息内容超过 ${MAX_INPUT_CODE_POINTS} 个字符上限`)
  }
  return raw
}

function failureFromZod(): TeamServiceError {
  return invalidInput('请求内容不符合接口要求')
}

/** Immutable-style state transition helpers (arrays keep JSON simple). */
function findRoom(state: PersistedTeamState, roomId: string): StoredRoom | undefined {
  return state.rooms.find((room) => room.id === roomId)
}

function findRequest(state: PersistedTeamState, requestId: string): StoredRequest | undefined {
  return state.requests.find((request) => request.requestId === requestId)
}

function roomTitle(state: PersistedTeamState, roomId: string): string {
  return findRoom(state, roomId)?.title ?? TEAM_DEFAULT_ROOM_TITLE
}

function roomView(state: PersistedTeamState, roomId: string): TeamRoom {
  return { id: roomId, title: roomTitle(state, roomId) }
}

function messageInRoom(state: PersistedTeamState, roomId: string, messageRef: string): TeamMessage | undefined {
  const room = findRoom(state, roomId)
  const found = room?.messages.find((message) => message.messageRef === messageRef)
  return found === undefined ? undefined : { ...found }
}

function tailMessages(state: PersistedTeamState, roomId: string, limit: number): TeamMessage[] {
  const room = findRoom(state, roomId)
  if (room === undefined) return []
  return room.messages.slice(-limit).map((message) => ({ ...message }))
}

function withMessage(
  state: PersistedTeamState,
  roomId: string,
  message: TeamMessage,
  request: StoredRequest,
  createdAt: number,
): PersistedTeamState {
  const existing = findRoom(state, roomId)
  const room: StoredRoom =
    existing === undefined
      ? { id: roomId, title: TEAM_DEFAULT_ROOM_TITLE, createdAt, messages: [message] }
      : { ...existing, messages: [...existing.messages, message] }
  const rooms = existing === undefined ? [...state.rooms, room] : state.rooms.map((entry) => (entry.id === roomId ? room : entry))
  return { version: TEAM_STATE_VERSION, rooms, requests: [...state.requests, request] }
}

/** Enforce storage bounds and drop idempotency records for evicted messages. */
function pruneState(state: PersistedTeamState, maxMessagesPerRoom: number, maxRequests: number): PersistedTeamState {
  let rooms = state.rooms.map((room) => {
    if (room.messages.length <= maxMessagesPerRoom) return room
    return { ...room, messages: room.messages.slice(room.messages.length - maxMessagesPerRoom) }
  })
  if (rooms.length > MAX_ROOMS) {
    const keep = new Set(rooms.slice(rooms.length - MAX_ROOMS).map((room) => room.id))
    rooms = rooms.filter((room) => keep.has(room.id))
  }
  const liveMessageRefs = new Set<string>()
  for (const room of rooms) {
    for (const message of room.messages) liveMessageRefs.add(message.messageRef)
  }
  const liveRoomIds = new Set(rooms.map((room) => room.id))
  let requests = state.requests.filter(
    (request) => liveMessageRefs.has(request.messageRef) && liveRoomIds.has(request.roomId),
  )
  if (requests.length > maxRequests) requests = requests.slice(requests.length - maxRequests)
  return { version: TEAM_STATE_VERSION, rooms, requests }
}

export function createTeamService(options: TeamServiceOptions): TeamService {
  if (!options || typeof options !== 'object') {
    throw new TypeError('createTeamService requires an options object')
  }
  if (typeof options.rootDir !== 'string' || options.rootDir.trim().length === 0) {
    throw new TypeError('createTeamService requires rootDir')
  }
  if (
    typeof options.principalId !== 'string'
    || options.principalId.length === 0
    || options.principalId.length > 200
  ) {
    throw new TypeError('createTeamService requires a valid principalId')
  }
  const workspaceId = options.workspaceId ?? DEFAULT_WORKSPACE_ID
  if (typeof workspaceId !== 'string' || workspaceId.length === 0 || workspaceId.length > 200) {
    throw new TypeError('invalid team option: workspaceId')
  }
  const maxMessagesPerRoom = positiveOption(
    'maxMessagesPerRoom',
    options.maxMessagesPerRoom,
    DEFAULT_MAX_MESSAGES_PER_ROOM,
    1000,
  )
  const maxRequests = positiveOption('maxRequests', options.maxRequests, DEFAULT_MAX_REQUESTS, TEAM_MAX_REQUESTS)
  const now = options.now ?? Date.now
  const scope: Scope = { workspaceId, principalId: options.principalId }
  const actorRef = userActorRef(options.principalId)
  const submitTurn = typeof options.submitTurn === 'function' ? options.submitTurn : undefined
  const getNativeSession = typeof options.getNativeSession === 'function' ? options.getNativeSession : undefined
  const findConversationByNativeSession =
    typeof options.findConversationByNativeSession === 'function'
      ? options.findConversationByNativeSession
      : undefined

  const observations = new TeamObservationStore(now)
  const writer = new TeamStateWriter(options.rootDir)
  const loaded: TeamStateLoad = options.stateLoad ?? loadTeamState(options.rootDir)
  let state: PersistedTeamState = loaded.ok ? loaded.state : { version: TEAM_STATE_VERSION, rooms: [], requests: [] }
  let storageBroken = !loaded.ok
  let storageFailure: string | null = loaded.ok ? null : loaded.failure
  let lastWriteFailure: string | null = null

  let lockTail: Promise<void> = Promise.resolve()
  function withLock<T>(work: () => Promise<T> | T): Promise<T> {
    const run = lockTail.then(work, work)
    lockTail = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  function assertStorageReadable(): void {
    if (storageBroken) throw teamError('STORAGE_UNAVAILABLE', 'review')
  }

  async function commit(next: PersistedTeamState): Promise<void> {
    assertStorageReadable()
    try {
      await writer.save(next)
    } catch {
      lastWriteFailure = 'storage_write_failed'
      throw teamError('STORAGE_UNAVAILABLE', 'review', '本地群聊记录暂时无法保存，请稍后重试。')
    }
    state = next
    lastWriteFailure = null
  }

  async function lookupNativeSession(
    conversationId: string,
  ): Promise<{ nativeSessionId: string | null; failed: boolean }> {
    if (getNativeSession === undefined) return { nativeSessionId: null, failed: false }
    let raw: unknown
    try {
      raw = await getNativeSession(conversationId)
    } catch {
      return { nativeSessionId: null, failed: true }
    }
    if (typeof raw !== 'string' || raw.length === 0) return { nativeSessionId: null, failed: false }
    if (safeNativeId(raw) === undefined) return { nativeSessionId: null, failed: true }
    return { nativeSessionId: raw, failed: false }
  }

  async function buildSnapshot(conversationId: string | null): Promise<TeamSnapshot> {
    const generatedAt = now()
    const roomId = roomIdForConversation(conversationId)
    const room = roomView(state, roomId)
    const messages = tailMessages(state, roomId, SNAPSHOT_MESSAGE_LIMIT)
    const storageIssue = storageBroken ? storageFailure : lastWriteFailure
    const lookup = conversationId === null
      ? { nativeSessionId: null, failed: false }
      : await lookupNativeSession(conversationId)
    const obs = lookup.nativeSessionId === null ? undefined : observations.get(lookup.nativeSessionId)
    const lookupIssue = lookup.failed ? 'native_session_lookup_failed' : null

    if (obs === undefined) {
      const snapshot: TeamSnapshot = {
        schemaVersion: TEAM_SCHEMA_VERSION,
        generatedAt,
        native: { observed: false, rootRef: null },
        scope: { conversationId, rootRef: null, projectRef: null },
        mode: { enabled: null, status: 'unknown' },
        capabilities: {
          observeTree: false,
          readBoard: false,
          readActivity: false,
          sendToLead: submitTurn !== undefined,
          setMode: false,
          note: !storageBroken,
        },
        members: [],
        tasks: [],
        activities: [],
        messages,
        room,
        failure: storageIssue ?? lookupIssue ?? null,
      }
      return TeamSnapshotSchema.parse(snapshot)
    }

    const projected = projectObservation(obs)
    const snapshot: TeamSnapshot = {
      schemaVersion: TEAM_SCHEMA_VERSION,
      generatedAt,
      native: { observed: true, rootRef: obs.rootRef },
      scope: { conversationId, rootRef: obs.rootRef, projectRef: null },
      mode: projected.mode,
      capabilities: {
        observeTree: true,
        readBoard: true,
        readActivity: true,
        sendToLead: submitTurn !== undefined,
        setMode: false,
        note: !storageBroken,
      },
      members: projected.members,
      tasks: projected.tasks,
      activities: projected.activities,
      messages,
      room,
      failure: storageIssue ?? lookupIssue ?? projected.failure,
    }
    return TeamSnapshotSchema.parse(snapshot)
  }

  function observeNativeNotification(rootSessionId: string, notification: unknown): void {
    try {
      observations.observe(rootSessionId, notification)
    } catch {
      // Observation must never affect chat or runtime behavior.
    }
  }

  async function snapshot(conversationId: string | null): Promise<TeamSnapshot> {
    const parsed = TeamSnapshotRequestSchema.safeParse({ conversationId })
    if (!parsed.success) throw failureFromZod()
    return buildSnapshot(parsed.data.conversationId)
  }

  async function send(input: TeamSendRequest): Promise<TeamSendResult> {
    const parsed = TeamSendRequestSchema.safeParse(input)
    if (!parsed.success) throw failureFromZod()
    const request = parsed.data
    const text = validateText(request.text)
    if (request.conversationId === null) {
      throw invalidInput('请先选择或创建主会话，再向总管发送消息。')
    }
    const conversationId = request.conversationId
    const roomId = request.roomId ?? roomIdForConversation(conversationId)
    const hash = textHash(text)

    return withLock(async () => {
      assertStorageReadable()
      const existing = findRequest(state, request.requestId)
      if (existing !== undefined) {
        const matches =
          existing.kind === 'send'
          && existing.conversationId === conversationId
          && existing.roomId === roomId
          && existing.textHash === hash
          && existing.receipt !== undefined
        if (!matches) {
          throw teamError('REQUEST_CONFLICT', 'review')
        }
        const message = messageInRoom(state, existing.roomId, existing.messageRef)
        if (message === undefined) {
          throw teamError('STORAGE_UNAVAILABLE', 'review', '本地群聊记录不完整，暂时无法确认本次发送。')
        }
        const result: TeamSendResult = { receipt: existing.receipt as Receipt, message }
        try {
          result.snapshot = await buildSnapshot(conversationId)
        } catch {
          // The optional snapshot must not hide a confirmed receipt.
        }
        return TeamSendResultSchema.parse(result)
      }

      if (submitTurn === undefined) {
        throw teamError(
          'RUNTIME_FAILED',
          'reconnect',
          '尚未接入向总管发送的通道，消息未发送。',
          503,
        )
      }

      let rawReceipt: Receipt
      try {
        rawReceipt = await submitTurn(scope, conversationId, { requestId: request.requestId, text })
      } catch (error) {
        const normalized = normalizeTeamError(error)
        throw new TeamServiceError(normalized.failure, normalized.status)
      }
      const parsedReceipt = ReceiptSchema.safeParse(rawReceipt)
      if (!parsedReceipt.success) {
        throw teamError('RUNTIME_FAILED', 'review', '发送回执无效，消息未记录。')
      }
      const receipt = parsedReceipt.data
      if (receipt.requestId !== request.requestId || receipt.conversationId !== conversationId) {
        throw teamError('RUNTIME_FAILED', 'review', '发送回执与请求不匹配，消息未记录。')
      }

      const createdAt = now()
      const message: TeamMessage = {
        messageRef: messageRefOf(roomId, request.requestId),
        roomId,
        kind: 'user',
        actor: 'user',
        actorRef,
        text,
        requestId: request.requestId,
        createdAt,
      }
      const storedRequest: StoredRequest = {
        kind: 'send',
        requestId: request.requestId,
        roomId,
        conversationId,
        textHash: hash,
        messageRef: message.messageRef,
        receipt,
        createdAt,
      }
      const next = pruneState(
        withMessage(state, roomId, message, storedRequest, createdAt),
        maxMessagesPerRoom,
        maxRequests,
      )
      await commit(next)
      const result: TeamSendResult = { receipt, message }
      try {
        result.snapshot = await buildSnapshot(conversationId)
      } catch {
        // Optional refresh only; the receipt and saved message are confirmed.
      }
      return TeamSendResultSchema.parse(result)
    })
  }

  async function note(input: TeamNoteRequest): Promise<TeamNoteResult> {
    const parsed = TeamNoteRequestSchema.safeParse(input)
    if (!parsed.success) throw failureFromZod()
    const request = parsed.data
    const text = validateText(request.text)
    const conversationId = request.conversationId ?? null
    const roomId = request.roomId ?? roomIdForConversation(conversationId)
    const hash = textHash(text)

    return withLock(async () => {
      assertStorageReadable()
      const existing = findRequest(state, request.requestId)
      if (existing !== undefined) {
        const matches =
          existing.kind === 'note'
          && existing.conversationId === conversationId
          && existing.roomId === roomId
          && existing.textHash === hash
          && existing.receipt === undefined
        if (!matches) throw teamError('REQUEST_CONFLICT', 'review')
        const message = messageInRoom(state, existing.roomId, existing.messageRef)
        if (message === undefined) {
          throw teamError('STORAGE_UNAVAILABLE', 'review', '本地群聊记录不完整，暂时无法确认该备注。')
        }
        return TeamNoteResultSchema.parse({ message })
      }

      const createdAt = now()
      const message: TeamMessage = {
        messageRef: messageRefOf(roomId, request.requestId),
        roomId,
        kind: 'note',
        actor: 'user',
        actorRef,
        text,
        requestId: request.requestId,
        createdAt,
      }
      const storedRequest: StoredRequest = {
        kind: 'note',
        requestId: request.requestId,
        roomId,
        conversationId,
        textHash: hash,
        messageRef: message.messageRef,
        createdAt,
      }
      const next = pruneState(
        withMessage(state, roomId, message, storedRequest, createdAt),
        maxMessagesPerRoom,
        maxRequests,
      )
      await commit(next)
      return TeamNoteResultSchema.parse({ message })
    })
  }

  async function messages(input: TeamMessagesRequest): Promise<TeamMessagesResult> {
    const parsed = TeamMessagesRequestSchema.safeParse(input)
    if (!parsed.success) throw failureFromZod()
    assertStorageReadable()
    const { roomId } = parsed.data
    const limit = parsed.data.limit ?? TEAM_DEFAULT_MESSAGES_LIMIT
    return TeamMessagesResultSchema.parse({
      room: roomView(state, roomId),
      messages: tailMessages(state, roomId, limit),
    })
  }

  function resolveRoomId(conversationId: string | null): string {
    if (conversationId !== null && typeof conversationId === 'string' && !UuidSchema.safeParse(conversationId).success) {
      throw invalidInput('conversationId 必须是合法 UUID 或 null')
    }
    return roomIdForConversation(conversationId)
  }

  async function resolveConversationId(nativeSessionId: string): Promise<string | null> {
    if (findConversationByNativeSession === undefined) return null
    if (safeNativeId(nativeSessionId) === undefined) return null
    try {
      const found = await findConversationByNativeSession(nativeSessionId)
      return typeof found === 'string' && UuidSchema.safeParse(found).success ? found : null
    } catch {
      return null
    }
  }

  return {
    observeNativeNotification,
    snapshot,
    send,
    note,
    messages,
    resolveRoomId,
    resolveConversationId,
  }
}

// ---------------------------------------------------------------------------
// HTTP/RPC adapter
// ---------------------------------------------------------------------------

export interface TeamRouteContext {
  method: string
  path: string
  body: unknown
  service: Pick<TeamService, 'snapshot' | 'send' | 'note' | 'messages'>
}

export interface TeamRouteOutcome {
  status: number
  body: unknown
}

function routeError(status: number, failure: ReturnType<typeof teamFailureOf>): TeamRouteOutcome {
  return { status, body: { error: failure } }
}

/**
 * Map `/local/v1/team/*` requests to the team service. Returns null for any
 * path outside the team prefix so the local server can pass it through.
 * Success bodies are the validated service results; failure bodies use the
 * workbench `{ error: { code, message, action } }` shape.
 */
export async function handleTeamRoute(context: TeamRouteContext): Promise<TeamRouteOutcome | null> {
  const { method, path, body, service } = context
  if (typeof path !== 'string') return null
  if (path !== '/local/v1/team' && !path.startsWith('/local/v1/team/')) return null
  try {
    if (method !== 'POST') {
      return routeError(405, teamFailureOf('INVALID_INPUT', 'none', '该本地接口仅支持 POST 请求'))
    }
    switch (path) {
      case TEAM_ROUTES.snapshot: {
        const parsed = TeamSnapshotRequestSchema.safeParse(body)
        if (!parsed.success) throw failureFromZod()
        return { status: 200, body: await service.snapshot(parsed.data.conversationId) }
      }
      case TEAM_ROUTES.send: {
        const parsed = TeamSendRequestSchema.safeParse(body)
        if (!parsed.success) throw failureFromZod()
        return { status: 200, body: await service.send(parsed.data) }
      }
      case TEAM_ROUTES.note: {
        const parsed = TeamNoteRequestSchema.safeParse(body)
        if (!parsed.success) throw failureFromZod()
        return { status: 200, body: await service.note(parsed.data) }
      }
      case TEAM_ROUTES.messages: {
        const parsed = TeamMessagesRequestSchema.safeParse(body)
        if (!parsed.success) throw failureFromZod()
        return { status: 200, body: await service.messages(parsed.data) }
      }
      default:
        return routeError(404, teamFailureOf('NOT_FOUND', 'none'))
    }
  } catch (error) {
    const normalized = normalizeTeamError(error)
    return { status: normalized.status, body: { error: normalized.failure } }
  }
}

export { TeamServiceError } from './errors.ts'
