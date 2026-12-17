import { randomUUID } from 'node:crypto'
import type {
  CreateConversationResult,
  ErrorAction,
  ErrorCode,
  EventFrame,
  Receipt,
  ResyncFrame,
  Snapshot,
  Status,
  TurnRequest,
} from '../../../shared/workbench-contract.ts'
import type { Scope, WorkbenchPort } from '../../../shared/workbench-port.ts'

/**
 * In-memory WorkbenchPort double used only by transport tests. It has no
 * runtime, model or persistence; each handler can be replaced per test.
 */

export interface FakeWorkbenchHandlers {
  status(scope: Scope): Promise<Status>
  create(scope: Scope, requestId: string): Promise<CreateConversationResult>
  snapshot(scope: Scope, conversationId: string): Promise<Snapshot>
  submit(scope: Scope, conversationId: string, body: TurnRequest): Promise<Receipt>
  stop(scope: Scope, runId: string): Promise<Receipt>
  subscribe(
    scope: Scope,
    conversationId: string,
    afterSeq: number,
    emit: (value: EventFrame | ResyncFrame) => void,
  ): Promise<() => void>
  close(): Promise<void>
}

export interface FakeSubscription {
  scope: Scope
  conversationId: string
  afterSeq: number
  emit: (value: EventFrame | ResyncFrame) => void
  active: boolean
}

export type FakeMethod = keyof FakeWorkbenchHandlers

export interface FakeWorkbench extends WorkbenchPort {
  handlers: FakeWorkbenchHandlers
  calls: Array<{ method: FakeMethod; args: unknown[] }>
  subscriptions: FakeSubscription[]
  snapshots: Map<string, Snapshot>
  ids: { conversationId: string; runId: string; requestId: string }
  callsOf(method: FakeMethod): unknown[][]
  emit(conversationId: string, value: EventFrame | ResyncFrame): number
  activeSubscriptions(): FakeSubscription[]
}

const DEFAULT_STATUS: Partial<Record<ErrorCode, number>> = {
  LOCAL_AUTH_REQUIRED: 401,
  ORIGIN_DENIED: 403,
  NOT_FOUND: 404,
  INVALID_INPUT: 400,
  INPUT_TOO_LARGE: 413,
  REQUEST_CONFLICT: 409,
  BUSY: 409,
  SETUP_REQUIRED: 503,
  SUBSCRIPTION_AUTH: 503,
  MODEL_UNAVAILABLE: 503,
  QUOTA_EXHAUSTED: 429,
  RATE_LIMITED: 429,
  STORAGE_UNAVAILABLE: 503,
  RESUME_FAILED: 503,
  OUTCOME_UNKNOWN: 503,
  RUNTIME_FAILED: 503,
  INTERNAL_ERROR: 500,
}

const DEFAULT_ACTION: Partial<Record<ErrorCode, ErrorAction>> = {
  NOT_FOUND: 'none',
  BUSY: 'wait',
  REQUEST_CONFLICT: 'review',
  INVALID_INPUT: 'review',
  INPUT_TOO_LARGE: 'review',
  QUOTA_EXHAUSTED: 'wait',
  RATE_LIMITED: 'wait',
  SETUP_REQUIRED: 'setup',
  SUBSCRIPTION_AUTH: 'setup',
  MODEL_UNAVAILABLE: 'setup',
  LOCAL_AUTH_REQUIRED: 'reconnect',
}

export type FakeWorkbenchError = Error & {
  name: string
  code: ErrorCode
  action: ErrorAction
  status: number
}

export function fakeWorkbenchError(
  code: ErrorCode,
  options: { message?: string; action?: ErrorAction; status?: number } = {},
): FakeWorkbenchError {
  const error = new Error(options.message ?? `fake ${code}`) as FakeWorkbenchError
  error.name = 'WorkbenchError'
  error.code = code
  error.action = options.action ?? DEFAULT_ACTION[code] ?? 'review'
  error.status = options.status ?? DEFAULT_STATUS[code] ?? 500
  return error
}

export function createFakeWorkbench(overrides: Partial<FakeWorkbenchHandlers> = {}): FakeWorkbench {
  const ids = {
    conversationId: randomUUID(),
    runId: randomUUID(),
    requestId: randomUUID(),
  }
  const calls: Array<{ method: FakeMethod; args: unknown[] }> = []
  const subscriptions: FakeSubscription[] = []
  const snapshots = new Map<string, Snapshot>()
  snapshots.set(ids.conversationId, {
    conversationId: ids.conversationId,
    lastSeq: 0,
    truncated: false,
    latestRun: null,
    messages: [],
    error: null,
  })

  const handlers: FakeWorkbenchHandlers = {
    async status() {
      return {
        state: 'ready',
        provider: 'openai-codex',
        model: 'fake-model',
        streamMode: 'final',
        currentConversationId: null,
        error: null,
      }
    },
    async create(_scope, _requestId) {
      return { conversationId: ids.conversationId }
    },
    async snapshot(_scope, conversationId) {
      const snapshot = snapshots.get(conversationId)
      if (!snapshot) throw fakeWorkbenchError('NOT_FOUND')
      return snapshot
    },
    async submit(_scope, conversationId, body) {
      if (!snapshots.has(conversationId)) throw fakeWorkbenchError('NOT_FOUND')
      return {
        conversationId,
        requestId: body.requestId,
        runId: ids.runId,
        state: 'running',
      }
    },
    async stop(_scope, runId) {
      return {
        conversationId: ids.conversationId,
        requestId: ids.requestId,
        runId,
        state: 'stopping',
      }
    },
    async subscribe(scope, conversationId, afterSeq, emit) {
      if (!snapshots.has(conversationId)) throw fakeWorkbenchError('NOT_FOUND')
      const subscription: FakeSubscription = { scope, conversationId, afterSeq, emit, active: true }
      subscriptions.push(subscription)
      return () => {
        subscription.active = false
      }
    },
    async close() {},
    ...overrides,
  }

  const workbench: FakeWorkbench = {
    handlers,
    calls,
    subscriptions,
    snapshots,
    ids,
    callsOf(method) {
      return calls.filter((call) => call.method === method).map((call) => call.args)
    },
    emit(conversationId, value) {
      let delivered = 0
      for (const subscription of [...subscriptions]) {
        if (!subscription.active || subscription.conversationId !== conversationId) continue
        delivered += 1
        subscription.emit(value)
      }
      return delivered
    },
    activeSubscriptions() {
      return subscriptions.filter((subscription) => subscription.active)
    },
    async status(scope) {
      calls.push({ method: 'status', args: [scope] })
      return workbench.handlers.status(scope)
    },
    async create(scope, requestId) {
      calls.push({ method: 'create', args: [scope, requestId] })
      return workbench.handlers.create(scope, requestId)
    },
    async snapshot(scope, conversationId) {
      calls.push({ method: 'snapshot', args: [scope, conversationId] })
      return workbench.handlers.snapshot(scope, conversationId)
    },
    async submit(scope, conversationId, body) {
      calls.push({ method: 'submit', args: [scope, conversationId, body] })
      return workbench.handlers.submit(scope, conversationId, body)
    },
    async stop(scope, runId) {
      calls.push({ method: 'stop', args: [scope, runId] })
      return workbench.handlers.stop(scope, runId)
    },
    async subscribe(scope, conversationId, afterSeq, emit) {
      calls.push({ method: 'subscribe', args: [scope, conversationId, afterSeq] })
      return workbench.handlers.subscribe(scope, conversationId, afterSeq, emit)
    },
    async close() {
      calls.push({ method: 'close', args: [] })
      return workbench.handlers.close()
    },
  }

  return workbench
}
