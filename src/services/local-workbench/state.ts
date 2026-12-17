import type {
  EventFrame,
  Failure,
  Receipt,
  RunState,
  Snapshot,
} from '../../../shared/workbench-contract.ts'

export type MessageStatus = 'pending' | 'streaming' | 'final' | 'incomplete'

export interface ProjectedMessage {
  runId: string
  role: 'user' | 'assistant'
  text: string
  status: MessageStatus
}

export interface RunProjection {
  runId: string
  requestId: string
  state: RunState
  error: Failure | null
}

/**
 * 会话的纯展示投影：只来自服务端快照与按 seq 有序的事件帧，
 * 不保存也不拼接任何模型上下文。运行终态只认服务端回执/事件。
 */
export interface ProjectionState {
  conversationId: string | null
  lastSeq: number
  truncated: boolean
  messages: ProjectedMessage[]
  latestRun: RunProjection | null
  snapshotError: Failure | null
  runStates: Record<string, RunProjection>
}

export type ApplyFrameEffect = 'applied' | 'ignored' | 'resync'

export interface ApplyFrameResult {
  state: ProjectionState
  effect: ApplyFrameEffect
}

const TERMINAL_RUN_STATES: ReadonlySet<RunState> = new Set(['completed', 'failed', 'unknown', 'stopped'])
const ACTIVE_RUN_STATES: ReadonlySet<RunState> = new Set(['accepted', 'running', 'stopping'])

export function isTerminalRunState(state: RunState): boolean {
  return TERMINAL_RUN_STATES.has(state)
}

export function isActiveRunState(state: RunState): boolean {
  return ACTIVE_RUN_STATES.has(state)
}

export function createProjection(conversationId: string | null = null): ProjectionState {
  return {
    conversationId,
    lastSeq: 0,
    truncated: false,
    messages: [],
    latestRun: null,
    snapshotError: null,
    runStates: {},
  }
}

function assistantStatusForRunState(state: RunState): MessageStatus {
  if (state === 'completed') return 'final'
  if (state === 'failed' || state === 'unknown' || state === 'stopped') return 'incomplete'
  return 'streaming'
}

function messageKey(runId: string, role: 'user' | 'assistant'): string {
  return `${runId}:${role}`
}

/**
 * 用服务端快照整体替换当前展示投影。快照里已经包含 lastSeq 之前的帧，
 * 因此订阅从 lastSeq 开始即可，不重放、不重复插入助手气泡。
 */
export function applySnapshot(snapshot: Snapshot): ProjectionState {
  const latestRun: RunProjection | null = snapshot.latestRun
    ? {
        runId: snapshot.latestRun.runId,
        requestId: snapshot.latestRun.requestId,
        state: snapshot.latestRun.state,
        error: snapshot.error ?? null,
      }
    : null

  const messages: ProjectedMessage[] = []
  const indexByKey = new Map<string, number>()

  for (const incoming of snapshot.messages) {
    const isLatestRun = latestRun !== null && incoming.runId === latestRun.runId
    const status: MessageStatus =
      incoming.role === 'assistant'
        ? isLatestRun
          ? assistantStatusForRunState(latestRun.state)
          : 'final'
        : 'final'
    // 空助手消息不作为气泡展示；活动轮次的占位由视图层的「正在回复」承担。
    if (incoming.role === 'assistant' && incoming.text === '') continue
    const key = messageKey(incoming.runId, incoming.role)
    const existingIndex = indexByKey.get(key)
    const projected: ProjectedMessage = {
      runId: incoming.runId,
      role: incoming.role,
      text: incoming.text,
      status,
    }
    if (existingIndex === undefined) {
      indexByKey.set(key, messages.length)
      messages.push(projected)
    } else {
      messages[existingIndex] = projected
    }
  }

  const runStates: Record<string, RunProjection> = {}
  if (latestRun) runStates[latestRun.runId] = latestRun

  return {
    conversationId: snapshot.conversationId,
    lastSeq: snapshot.lastSeq,
    truncated: snapshot.truncated,
    messages,
    latestRun,
    snapshotError: snapshot.error ?? null,
    runStates,
  }
}

/**
 * 归并一帧会话事件。
 * - 错会话、旧序号（seq <= lastSeq）、终态之后迟到或重复的帧：ignored，不改状态；
 * - 游标出现空洞（seq > lastSeq + 1）：resync，让上层回读快照后重新订阅；
 * - 其余帧严格按 seq 递增应用，最终正文只认 completed.text（或 replace 的临时全文）。
 */
export function applyEventFrame(state: ProjectionState, frame: EventFrame): ApplyFrameResult {
  if (state.conversationId === null || frame.conversationId !== state.conversationId) {
    return { state, effect: 'ignored' }
  }
  if (frame.seq <= state.lastSeq) {
    return { state, effect: 'ignored' }
  }
  if (frame.seq !== state.lastSeq + 1) {
    return { state, effect: 'resync' }
  }

  const previousRun =
    state.runStates[frame.runId] ??
    (state.latestRun && state.latestRun.runId === frame.runId ? state.latestRun : undefined)
  if (previousRun && isTerminalRunState(previousRun.state)) {
    // 终态之后到达的迟到帧（无论带什么类型）一律丢弃，不覆盖已确认结果。
    return { state, effect: 'ignored' }
  }

  const messages = state.messages.slice()

  const upsertUser = (text: string): void => {
    const index = messages.findIndex((m) => m.runId === frame.runId && m.role === 'user')
    if (index === -1) {
      messages.push({ runId: frame.runId, role: 'user', text, status: 'final' })
    } else {
      messages[index] = { ...messages[index], text, status: 'final' }
    }
  }

  const upsertAssistant = (text: string, status: MessageStatus): void => {
    if (text === '') {
      removeAssistant()
      return
    }
    const index = messages.findIndex((m) => m.runId === frame.runId && m.role === 'assistant')
    if (index === -1) {
      messages.push({ runId: frame.runId, role: 'assistant', text, status })
    } else {
      messages[index] = { ...messages[index], text, status }
    }
  }

  const removeAssistant = (): void => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].runId === frame.runId && messages[i].role === 'assistant') messages.splice(i, 1)
    }
  }

  const existingAssistantIndex = (): number =>
    messages.findIndex((m) => m.runId === frame.runId && m.role === 'assistant')
  const existingAssistantText = (): string => {
    const index = existingAssistantIndex()
    return index === -1 ? '' : messages[index].text
  }

  let nextState: RunState = previousRun?.state ?? 'running'
  let nextError: Failure | null = previousRun?.error ?? null

  switch (frame.type) {
    case 'started': {
      nextState = 'running'
      nextError = null
      // started 对齐/确认当前用户消息，绝不额外插入第二条消息或助手气泡。
      upsertUser(frame.text)
      break
    }
    case 'textDelta': {
      nextState = previousRun?.state === 'stopping' ? 'stopping' : 'running'
      if (frame.text !== '') {
        const current = existingAssistantText()
        upsertAssistant(current + frame.text, 'streaming')
      }
      break
    }
    case 'replace': {
      nextState = previousRun?.state === 'stopping' ? 'stopping' : 'running'
      upsertAssistant(frame.text, 'streaming')
      break
    }
    case 'completed': {
      nextState = 'completed'
      nextError = null
      // 最终全文整段覆盖，而不是在临时增量后面追加。
      upsertAssistant(frame.text, 'final')
      break
    }
    case 'failed': {
      nextState = 'failed'
      nextError = frame.error
      const index = existingAssistantIndex()
      if (index !== -1) messages[index] = { ...messages[index], status: 'incomplete' }
      break
    }
    case 'unknown': {
      nextState = 'unknown'
      nextError = frame.error
      const index = existingAssistantIndex()
      if (index !== -1) messages[index] = { ...messages[index], status: 'incomplete' }
      break
    }
    case 'stopping': {
      nextState = 'stopping'
      nextError = null
      break
    }
    case 'stopped': {
      nextState = 'stopped'
      nextError = null
      const index = existingAssistantIndex()
      if (index !== -1) messages[index] = { ...messages[index], status: 'incomplete' }
      break
    }
  }

  const nextRun: RunProjection = {
    runId: frame.runId,
    requestId: frame.requestId,
    state: nextState,
    error: nextError,
  }

  const runStates = { ...state.runStates, [frame.runId]: nextRun }

  return {
    state: {
      ...state,
      lastSeq: frame.seq,
      messages,
      latestRun: nextRun,
      runStates,
    },
    effect: 'applied',
  }
}

/**
 * 合并发送/停止 HTTP 回执到投影。回执只反映运行现态，不含最终正文；
 * 若回执已是终态，仅更新运行标记与已有助手气泡的“未完成”状态，不伪造回答。
 */
export function applyReceipt(state: ProjectionState, receipt: Receipt): ProjectionState {
  if (state.conversationId !== null && receipt.conversationId !== state.conversationId) {
    return state
  }
  const previousRun = state.runStates[receipt.runId] ?? null
  if (previousRun && isTerminalRunState(previousRun.state)) {
    // 已经确认的终态（例如 completed）不被迟到的停止回执覆盖。
    return state
  }
  const nextRun: RunProjection = {
    runId: receipt.runId,
    requestId: receipt.requestId,
    state: receipt.state,
    error: previousRun?.error ?? null,
  }
  const messages = state.messages.slice()
  if (isTerminalRunState(receipt.state)) {
    const index = messages.findIndex((m) => m.runId === receipt.runId && m.role === 'assistant')
    if (index !== -1) {
      messages[index] = { ...messages[index], status: assistantStatusForRunState(receipt.state) }
    }
  }
  return {
    ...state,
    conversationId: state.conversationId ?? receipt.conversationId,
    messages,
    latestRun: nextRun,
    runStates: { ...state.runStates, [receipt.runId]: nextRun },
  }
}
