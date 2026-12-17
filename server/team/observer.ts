/**
 * Strict read-only projection of native DSH Agent Teams notifications.
 *
 * Only whitelisted notification methods and session-event types are read.
 * Raw tool arguments, tool results, provider errors, reasoning blocks and
 * root assistant text are never stored. Anything unrecognized or malformed is
 * dropped (and recorded as a sanitized failure code) without disturbing state.
 */
import type {
  TeamActivity,
  TeamMember,
  TeamMemberStatus,
  TeamMode,
  TeamOutcome,
  TeamTask,
  TeamTaskStatus,
  TeamTurnOutcome,
} from '../../shared/team-contract.ts'
import {
  activityRef,
  callRef,
  cleanText,
  isRecord,
  safeNativeId,
  safeToolName,
  sessionRef,
  stripControl,
  taskRef,
  truncateCodePoints,
} from './refs.ts'

export const MAX_ACTIVITIES = 100
export const MAX_LAST_SUMMARY_CODE_POINTS = 500
const MAX_MEMBERS = 500
const MAX_TASKS = 1000
const MAX_SUBJECT = 300
const MAX_DESCRIPTION = 4000
const MAX_OWNER_NAME = 80
const MAX_NATIVE_LIST = 128
const MAX_SCOPE_ENTRIES = 64
const MAX_SCOPE_LENGTH = 300

const OBSERVED_METHODS = new Set([
  'subagent.started',
  'subagent.finished',
  'session.status',
  'session.event',
])

const TASK_STATUSES = new Set<TeamTaskStatus>(['pending', 'in_progress', 'completed', 'deleted'])

const TURN_REASON_KINDS = new Set([
  'completed',
  'aborted',
  'blocked',
  'error',
  'max-tokens',
  'interrupted',
])

interface MemberState {
  nativeSessionId: string
  parentNativeId: string | null
  kind: 'root' | 'subagent'
  displayName: string
  roleLabel: string
  status: TeamMemberStatus
  lastOutcome?: TeamOutcome
  lastSummary?: string
  firstObservedAt: number
  updatedAt: number
}

interface TaskState {
  id: string
  revision: number
  subject: string
  description: string
  status: TeamTaskStatus
  ownerId?: string
  blockedBy: string[]
  writeScopes: string[]
  firstObservedAt: number
  updatedAt: number
}

export interface RootObservation {
  rootNativeSessionId: string
  rootRef: string
  members: Map<string, MemberState>
  tasks: Map<string, TaskState>
  activities: TeamActivity[]
  /** Raw `${sessionId}\0${callId}` -> the activity awaiting its result. */
  calls: Map<string, TeamActivity>
  mode: boolean | null
  failure: string | null
  createdAt: number
  updatedAt: number
}

export interface ProjectedObservation {
  mode: TeamMode
  members: TeamMember[]
  tasks: TeamTask[]
  activities: TeamActivity[]
  failure: string | null
}

function noteFailure(obs: RootObservation, code: string): void {
  obs.failure = code
}

function fallbackChildName(nativeSessionId: string): string {
  return `成员 ${sessionRef(nativeSessionId).slice(2, 6)}`
}

function ensureObservation(
  observations: Map<string, RootObservation>,
  rootNativeSessionId: string,
  observedAt: number,
): RootObservation {
  const existing = observations.get(rootNativeSessionId)
  if (existing !== undefined) return existing
  const rootRef = sessionRef(rootNativeSessionId)
  const obs: RootObservation = {
    rootNativeSessionId,
    rootRef,
    members: new Map([
      [
        rootNativeSessionId,
        {
          nativeSessionId: rootNativeSessionId,
          parentNativeId: null,
          kind: 'root',
          displayName: '总管',
          roleLabel: '主控',
          status: 'unknown',
          firstObservedAt: observedAt,
          updatedAt: observedAt,
        },
      ],
    ]),
    tasks: new Map(),
    activities: [],
    calls: new Map(),
    mode: null,
    failure: null,
    createdAt: observedAt,
    updatedAt: observedAt,
  }
  observations.set(rootNativeSessionId, obs)
  return obs
}

function eventTime(event: Record<string, unknown>, observedAt: number): { occurredAt: number; timeKnown: boolean } {
  for (const key of ['time', 'timestamp', 'ts', 'occurredAt', 'now']) {
    const value = event[key]
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
      return { occurredAt: value, timeKnown: true }
    }
  }
  return { occurredAt: observedAt, timeKnown: false }
}

function boundedStringList(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    if (out.length >= maxItems) break
    const cleaned = cleanText(item, maxLength)
    if (cleaned !== undefined) out.push(cleaned)
  }
  return out
}

function boundedNativeIdList(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const out: string[] = []
  for (const item of value) {
    if (out.length >= MAX_NATIVE_LIST) break
    const id = safeNativeId(item)
    if (id !== undefined) out.push(id)
  }
  return out
}

function pushActivity(obs: RootObservation, activity: TeamActivity, callKey?: string): void {
  obs.activities.push(activity)
  if (callKey !== undefined) obs.calls.set(callKey, activity)
  while (obs.activities.length > MAX_ACTIVITIES) {
    const evicted = obs.activities.shift()
    if (evicted === undefined) break
    for (const [key, value] of obs.calls) {
      if (value === evicted) obs.calls.delete(key)
    }
  }
}

function handleSubagentStarted(obs: RootObservation, params: Record<string, unknown>, observedAt: number): void {
  const parentId = safeNativeId(params.parentSessionId)
  const childId = safeNativeId(params.childSessionId)
  if (parentId === undefined || childId === undefined || parentId === childId) {
    noteFailure(obs, 'native_malformed_notification')
    return
  }
  // Only sessions linked beneath the observed root tree are accepted.
  if (!obs.members.has(parentId)) return
  if (obs.members.has(childId)) return
  if (obs.members.size >= MAX_MEMBERS) {
    noteFailure(obs, 'native_projection_limit')
    return
  }
  obs.members.set(childId, {
    nativeSessionId: childId,
    parentNativeId: parentId,
    kind: 'subagent',
    displayName: fallbackChildName(childId),
    roleLabel: '执行成员',
    status: 'running',
    firstObservedAt: observedAt,
    updatedAt: observedAt,
  })
  obs.updatedAt = observedAt
}

function handleSubagentFinished(obs: RootObservation, params: Record<string, unknown>, observedAt: number): void {
  const childId = safeNativeId(params.childSessionId)
  const parentId = safeNativeId(params.parentSessionId)
  if (childId === undefined || parentId === undefined) {
    noteFailure(obs, 'native_malformed_notification')
    return
  }
  const member = obs.members.get(childId)
  if (member === undefined || member.kind !== 'subagent' || member.parentNativeId !== parentId) return
  const status = params.status
  if (status === 'ok') {
    member.status = 'finished'
    member.lastOutcome = 'ok'
  } else if (status === 'error') {
    member.status = 'error'
    member.lastOutcome = 'error'
  } else {
    // Only the documented ok/error outcomes are projected; never read or
    // store lastAssistantMessage or provider details here.
    return
  }
  member.updatedAt = observedAt
  obs.updatedAt = observedAt
}

function handleSessionStatus(obs: RootObservation, params: Record<string, unknown>, observedAt: number): void {
  const sessionId = safeNativeId(params.sessionId)
  if (sessionId === undefined) {
    noteFailure(obs, 'native_malformed_notification')
    return
  }
  const member = obs.members.get(sessionId)
  if (member === undefined) return
  const status = params.status
  if (status === 'running') {
    member.status = 'running'
  } else if (status === 'idle') {
    // A terminal subagent outcome stays visible even if idle arrives after it.
    if (member.status !== 'finished' && member.status !== 'error') member.status = 'idle'
  } else {
    return
  }
  member.updatedAt = observedAt
  obs.updatedAt = observedAt
}

function handleTeamMode(obs: RootObservation, data: Record<string, unknown>, observedAt: number): void {
  if (data.enabled === true || data.enabled === false) {
    obs.mode = data.enabled
    obs.updatedAt = observedAt
  } else {
    noteFailure(obs, 'native_malformed_event')
  }
}

function handleTeamTask(obs: RootObservation, data: Record<string, unknown>, observedAt: number): void {
  const task = isRecord(data.task) ? data.task : null
  if (task === null) {
    noteFailure(obs, 'native_malformed_task')
    return
  }
  if (data.version !== 2 && task.version !== 2) return
  const id = safeNativeId(task.id)
  const revision = task.revision
  const status = task.status
  if (
    id === undefined
    || typeof revision !== 'number'
    || !Number.isSafeInteger(revision)
    || revision < 0
    || typeof status !== 'string'
    || !TASK_STATUSES.has(status as TeamTaskStatus)
  ) {
    noteFailure(obs, 'native_malformed_task')
    return
  }
  const existing = obs.tasks.get(id)
  // Late or duplicate snapshots never overwrite a newer task revision.
  if (existing !== undefined && revision <= existing.revision) return
  if (existing === undefined && obs.tasks.size >= MAX_TASKS) {
    noteFailure(obs, 'native_projection_limit')
    return
  }

  const ownerId = safeNativeId(task.ownerId)
  const ownerName = cleanText(task.ownerName, MAX_OWNER_NAME)
  const next: TaskState = {
    id,
    revision,
    subject: cleanText(task.subject, MAX_SUBJECT) ?? '',
    description: cleanText(task.description, MAX_DESCRIPTION) ?? '',
    status: status as TeamTaskStatus,
    blockedBy: boundedNativeIdList(task.blockedBy),
    writeScopes: boundedStringList(task.writeScopes, MAX_SCOPE_ENTRIES, MAX_SCOPE_LENGTH),
    firstObservedAt: existing?.firstObservedAt ?? observedAt,
    updatedAt: observedAt,
  }
  if (ownerId !== undefined) next.ownerId = ownerId
  obs.tasks.set(id, next)
  if (ownerId !== undefined && ownerName !== undefined) {
    const member = obs.members.get(ownerId)
    if (member !== undefined) {
      member.displayName = ownerName
      member.updatedAt = observedAt
    }
  }
  obs.updatedAt = observedAt
}

function handleToolCall(
  obs: RootObservation,
  member: MemberState,
  data: Record<string, unknown>,
  time: { occurredAt: number; timeKnown: boolean },
  observedAt: number,
): void {
  const callId = safeNativeId(data.callId)
  if (callId === undefined) {
    noteFailure(obs, 'native_malformed_tool_event')
    return
  }
  // Only the call identity and a sanitized tool name are used. `arguments`
  // is deliberately never read, stored, or hashed.
  const key = `${member.nativeSessionId}\u0000${callId}`
  if (obs.calls.has(key)) return
  const activity: TeamActivity = {
    activityRef: activityRef(obs.rootNativeSessionId, `tool:${member.nativeSessionId}:${callId}`),
    kind: 'tool',
    actorRef: sessionRef(member.nativeSessionId),
    actorKind: member.kind,
    status: 'started',
    toolName: safeToolName(data.name),
    callRef: callRef(obs.rootNativeSessionId, member.nativeSessionId, callId),
    occurredAt: time.occurredAt,
    timeKnown: time.timeKnown,
    observedAt,
  }
  pushActivity(obs, activity, key)
  obs.updatedAt = observedAt
}

function handleToolResult(
  obs: RootObservation,
  member: MemberState,
  data: Record<string, unknown>,
  time: { occurredAt: number; timeKnown: boolean },
  observedAt: number,
): void {
  const message = isRecord(data.message) ? data.message : null
  if (message === null) {
    noteFailure(obs, 'native_malformed_tool_event')
    return
  }
  const callId = safeNativeId(message.toolCallId)
  if (callId === undefined) {
    noteFailure(obs, 'native_malformed_tool_event')
    return
  }
  // Only the boolean error marker is used; result content and error text are
  // never read or stored.
  const activity = obs.calls.get(`${member.nativeSessionId}\u0000${callId}`)
  if (activity === undefined) return
  activity.status = message.isError === true ? 'error' : 'done'
  activity.endedAt = time.occurredAt
  activity.endedTimeKnown = time.timeKnown
  activity.observedAt = observedAt
  obs.updatedAt = observedAt
}

function handleAssistantMessage(
  obs: RootObservation,
  member: MemberState,
  data: Record<string, unknown>,
  observedAt: number,
): void {
  // Only child members keep a bounded plain-text progress summary; root
  // assistant output is never stored by the observation layer.
  if (member.kind !== 'subagent') return
  const message = isRecord(data.message) ? data.message : null
  if (message === null || !Array.isArray(message.content)) return
  const parts: string[] = []
  for (const block of message.content) {
    if (isRecord(block) && block.type === 'text' && typeof block.text === 'string') {
      parts.push(stripControl(block.text))
    }
  }
  const text = truncateCodePoints(parts.join('\n').trim(), MAX_LAST_SUMMARY_CODE_POINTS)
  if (text.length === 0) return
  member.lastSummary = text
  member.updatedAt = observedAt
  obs.updatedAt = observedAt
}

function mapTurnOutcome(reason: unknown): TeamTurnOutcome {
  if (!isRecord(reason) || typeof reason.kind !== 'string') return 'unknown'
  if (!TURN_REASON_KINDS.has(reason.kind)) return 'unknown'
  return reason.kind as TeamTurnOutcome
}

function handleTurnStart(
  obs: RootObservation,
  member: MemberState,
  data: Record<string, unknown>,
  time: { occurredAt: number; timeKnown: boolean },
  observedAt: number,
): void {
  const turn = data.turn
  if (typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0) {
    noteFailure(obs, 'native_malformed_event')
    return
  }
  const actorRef = sessionRef(member.nativeSessionId)
  const open = obs.activities.some(
    (entry) =>
      entry.kind === 'turn'
      && entry.actorRef === actorRef
      && entry.turn === turn
      && entry.status === 'started',
  )
  if (open) return
  pushActivity(obs, {
    activityRef: activityRef(obs.rootNativeSessionId, `turn:${member.nativeSessionId}:${turn}`),
    kind: 'turn',
    actorRef,
    actorKind: member.kind,
    status: 'started',
    turn,
    occurredAt: time.occurredAt,
    timeKnown: time.timeKnown,
    observedAt,
  })
  obs.updatedAt = observedAt
}

function handleTurnEnd(
  obs: RootObservation,
  member: MemberState,
  data: Record<string, unknown>,
  time: { occurredAt: number; timeKnown: boolean },
  observedAt: number,
): void {
  const turn = data.turn
  if (typeof turn !== 'number' || !Number.isSafeInteger(turn) || turn < 0) {
    noteFailure(obs, 'native_malformed_event')
    return
  }
  const actorRef = sessionRef(member.nativeSessionId)
  const outcome = mapTurnOutcome(data.reason)
  for (let index = obs.activities.length - 1; index >= 0; index -= 1) {
    const entry = obs.activities[index]
    if (
      entry.kind === 'turn'
      && entry.actorRef === actorRef
      && entry.turn === turn
      && entry.status === 'started'
    ) {
      entry.status = 'ended'
      entry.turnOutcome = outcome
      entry.endedAt = time.occurredAt
      entry.endedTimeKnown = time.timeKnown
      entry.observedAt = observedAt
      obs.updatedAt = observedAt
      return
    }
  }
  pushActivity(obs, {
    activityRef: activityRef(obs.rootNativeSessionId, `turn-end:${member.nativeSessionId}:${turn}:${observedAt}`),
    kind: 'turn',
    actorRef,
    actorKind: member.kind,
    status: 'ended',
    turn,
    turnOutcome: outcome,
    occurredAt: time.occurredAt,
    timeKnown: time.timeKnown,
    observedAt,
  })
  obs.updatedAt = observedAt
}

function handleSessionEvent(
  obs: RootObservation,
  params: Record<string, unknown>,
  observedAt: number,
): void {
  const sessionId = safeNativeId(params.sessionId)
  if (sessionId === undefined) {
    noteFailure(obs, 'native_malformed_notification')
    return
  }
  const member = obs.members.get(sessionId)
  // Late or unknown sessions (including unrelated/runtime-wide sessions) are
  // ignored; only observed root-tree sessions enter the projection.
  if (member === undefined) return
  const event = params.event
  if (!isRecord(event) || typeof event.type !== 'string') {
    noteFailure(obs, 'native_malformed_event')
    return
  }
  const isRoot = sessionId === obs.rootNativeSessionId
  switch (event.type) {
    case 'team/mode':
      if (!isRoot) return
      if (!isRecord(event.data)) {
        noteFailure(obs, 'native_malformed_event')
        return
      }
      handleTeamMode(obs, event.data, observedAt)
      return
    case 'team/task':
      if (!isRoot) return
      if (!isRecord(event.data)) {
        noteFailure(obs, 'native_malformed_task')
        return
      }
      handleTeamTask(obs, event.data, observedAt)
      return
    case 'tool/call':
      if (!isRecord(event.data)) {
        noteFailure(obs, 'native_malformed_tool_event')
        return
      }
      handleToolCall(obs, member, event.data, eventTime(event, observedAt), observedAt)
      return
    case 'tool/result':
      if (!isRecord(event.data)) {
        noteFailure(obs, 'native_malformed_tool_event')
        return
      }
      handleToolResult(obs, member, event.data, eventTime(event, observedAt), observedAt)
      return
    case 'assistant/message':
      if (!isRecord(event.data)) return
      handleAssistantMessage(obs, member, event.data, observedAt)
      return
    case 'turn/start':
      if (!isRecord(event.data)) {
        noteFailure(obs, 'native_malformed_event')
        return
      }
      handleTurnStart(obs, member, event.data, eventTime(event, observedAt), observedAt)
      return
    case 'turn/end':
      if (!isRecord(event.data)) {
        noteFailure(obs, 'native_malformed_event')
        return
      }
      handleTurnEnd(obs, member, event.data, eventTime(event, observedAt), observedAt)
      return
    default:
      // Every other session event (messages, reasoning, provider errors, …)
      // is intentionally ignored.
      return
  }
}

export class TeamObservationStore {
  private readonly observations = new Map<string, RootObservation>()
  private readonly now: () => number

  constructor(now: () => number = Date.now) {
    this.now = now
  }

  /**
   * Observe one raw SDK notification for a root session. Never throws and
   * never mutates the notification; failures are recorded on the observation.
   */
  observe(rootSessionId: unknown, notification: unknown): void {
    const observedAt = this.now()
    if (!isRecord(notification) || typeof notification.method !== 'string') return
    const method = notification.method
    if (!OBSERVED_METHODS.has(method)) return
    const rootNativeSessionId = safeNativeId(rootSessionId)
    if (rootNativeSessionId === undefined) return
    const obs = ensureObservation(this.observations, rootNativeSessionId, observedAt)
    try {
      const params = isRecord(notification.params) ? notification.params : null
      if (params === null) {
        noteFailure(obs, 'native_malformed_notification')
        return
      }
      switch (method) {
        case 'subagent.started':
          handleSubagentStarted(obs, params, observedAt)
          return
        case 'subagent.finished':
          handleSubagentFinished(obs, params, observedAt)
          return
        case 'session.status':
          handleSessionStatus(obs, params, observedAt)
          return
        case 'session.event':
          handleSessionEvent(obs, params, observedAt)
          return
      }
    } catch {
      noteFailure(obs, 'observation_error')
    }
  }

  get(rootNativeSessionId: string): RootObservation | undefined {
    return this.observations.get(rootNativeSessionId)
  }
}

/** Project internal observation state into detached browser-safe objects. */
export function projectObservation(obs: RootObservation): ProjectedObservation {
  const tasks: TeamTask[] = []
  for (const task of obs.tasks.values()) {
    if (task.status === 'deleted') continue
    const view: TeamTask = {
      taskRef: taskRef(obs.rootNativeSessionId, task.id),
      subject: task.subject,
      description: task.description,
      status: task.status,
      blockedBy: task.blockedBy.map((id) => taskRef(obs.rootNativeSessionId, id)),
      ready:
        task.status === 'pending'
        && task.blockedBy.every((id) => obs.tasks.get(id)?.status === 'completed'),
      writeScopes: [...task.writeScopes],
      revision: task.revision,
      source: 'native',
    }
    if (task.ownerId !== undefined) view.ownerRef = sessionRef(task.ownerId)
    tasks.push(view)
  }

  const members: TeamMember[] = []
  for (const member of obs.members.values()) {
    const taskRefs: string[] = []
    for (const task of obs.tasks.values()) {
      if (task.status === 'deleted') continue
      if (task.ownerId === member.nativeSessionId) taskRefs.push(taskRef(obs.rootNativeSessionId, task.id))
    }
    const view: TeamMember = {
      memberRef: sessionRef(member.nativeSessionId),
      parentRef: member.parentNativeId === null ? null : sessionRef(member.parentNativeId),
      displayName: member.displayName,
      roleLabel: member.roleLabel,
      sessionKind: member.kind,
      status: member.status,
      taskRefs,
      source: 'native',
    }
    if (member.lastOutcome !== undefined) view.lastOutcome = member.lastOutcome
    if (member.kind === 'subagent' && member.lastSummary !== undefined) view.lastSummary = member.lastSummary
    members.push(view)
  }

  const activities: TeamActivity[] = obs.activities.map((entry) => ({ ...entry }))

  const mode: TeamMode =
    obs.mode === true
      ? { enabled: true, status: 'on' }
      : obs.mode === false
        ? { enabled: false, status: 'off' }
        : { enabled: null, status: 'unknown' }

  return { mode, members, tasks, activities, failure: obs.failure }
}
