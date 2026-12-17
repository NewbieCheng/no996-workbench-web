import { randomUUID } from 'node:crypto'
import {
  MAX_INPUT_CODE_POINTS,
  MAX_REQUEST_BYTES,
  RuntimeStatusSchema,
  SnapshotSchema,
  StatusSchema,
  TurnRequestSchema,
  UuidSchema,
} from '../../shared/workbench-contract.ts'
import type {
  CreateConversationResult,
  EventFrame,
  Failure,
  Receipt,
  ResyncFrame,
  RuntimeStatus,
  RunState,
  Snapshot,
  Status,
  TurnRequest,
} from '../../shared/workbench-contract.ts'
import type { RuntimeDelta, RuntimeEnd, RuntimePort } from '../../shared/runtime-port.ts'
import type { Scope, WorkbenchPort } from '../../shared/workbench-port.ts'
import {
  ConversationArchiveRequestSchema,
  ConversationRenameRequestSchema,
  ConversationSelectRequestSchema,
  ConversationTranscriptRequestSchema,
} from '../../shared/conversation-contract.ts'
import type {
  ConversationListResponse,
  ConversationMutationResponse,
  ConversationSummary,
  ConversationTranscriptResponse,
} from '../../shared/conversation-contract.ts'
import {
  failureFor,
  normalizeFailure,
  normalizeThrown,
  storageCorruptionError,
  WorkbenchError,
  workbenchError,
} from './errors.ts'
import {
  assertPersistedIntegrity,
  buildSnapshot,
  canTransition,
  createKey,
  deltaFrame,
  hashText,
  isTerminalState,
  PersistedStateSchema,
  receiptOf,
  startedFrame,
  stoppingFrame,
  terminalFrame,
} from './state.ts'
import type {
  ConversationRecord,
  CreateRecord,
  PersistedState,
  RequestRecord,
  RunEnded,
  RunRecord,
} from './state.ts'
import { createFileWorkbenchStore } from './store.ts'
import type { WorkbenchStore } from './store.ts'

export const DEFAULT_WORKSPACE_ID = 'local-workbench'

function deriveConversationTitle(runs: readonly { text: string }[]): string {
  const first = runs.find((run) => run.text.trim().length > 0)
  if (!first) return '新对话'
  const compact = first.text.replace(/\s+/g, ' ').trim()
  const chars = [...compact]
  return chars.length > 28 ? `${chars.slice(0, 28).join('')}…` : compact || '新对话'
}

function nowIso(): string {
  return new Date().toISOString()
}

export interface WorkbenchOptions {
  /** Injected runtime adapter; the only path to a model/native session. */
  runtime: RuntimePort
  /**
   * Workbench-private data root. State lives below `<rootDir>/workbench/`.
   * Required unless an explicit store is injected (tests).
   */
  rootDir?: string
  /** Optional storage seam for fault injection; defaults to the atomic file store. */
  store?: WorkbenchStore
  workspaceId?: string
  /** When set, only this local principal is accepted in scopes. */
  principalId?: string
  /** Display history window; must be within [4, 500] (default 500). */
  maxMessages?: number
  maxRunsPerConversation?: number
  maxRequestRecords?: number
  maxCreateRecords?: number
  eventBufferSize?: number
  stopTimeoutMs?: number
  stopSettleTimeoutMs?: number
  /** Upper bound for runtime.close() during close(); default 15000ms. */
  closeTimeoutMs?: number
}

interface Listener {
  emit: (value: EventFrame | ResyncFrame) => void
  lastSeq: number
  active: boolean
  set: Set<Listener>
}

function positiveIntOption(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
  name: string,
): number {
  if (value === undefined) return fallback
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new TypeError(`invalid workbench option: ${name}`)
  }
  return value
}

function parseTurnBody(body: unknown): TurnRequest {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw workbenchError('INVALID_INPUT', '请求正文必须是对象')
  }
  let encoded: string
  try {
    encoded = JSON.stringify(body)
  } catch {
    throw workbenchError('INVALID_INPUT', '请求正文必须是可序列化的 JSON 对象')
  }
  if (Buffer.byteLength(encoded, 'utf8') > MAX_REQUEST_BYTES) {
    throw workbenchError('INPUT_TOO_LARGE', '请求内容超过大小限制')
  }
  const keys = Object.keys(body as Record<string, unknown>)
  for (const key of keys) {
    if (key !== 'requestId' && key !== 'text') {
      throw workbenchError('INVALID_INPUT', '请求包含不支持的字段')
    }
  }
  const candidate = body as { requestId?: unknown; text?: unknown }
  if (typeof candidate.requestId !== 'string' || !UuidSchema.safeParse(candidate.requestId).success) {
    throw workbenchError('INVALID_INPUT', 'requestId 必须是合法 UUID')
  }
  if (typeof candidate.text !== 'string') {
    throw workbenchError('INVALID_INPUT', 'text 必须是字符串')
  }
  if ([...candidate.text].length > MAX_INPUT_CODE_POINTS) {
    throw workbenchError('INPUT_TOO_LARGE', `输入超过 ${MAX_INPUT_CODE_POINTS} 个字符上限`)
  }
  if (candidate.text.trim().length === 0) {
    throw workbenchError('INVALID_INPUT', '输入内容不能为空')
  }
  if (candidate.text.includes('\u0000')) {
    throw workbenchError('INVALID_INPUT', '输入包含不支持的控制字符')
  }
  if (candidate.text.trimStart().startsWith('/')) {
    throw workbenchError('INVALID_INPUT', '首版只支持普通文本，不支持斜杠命令')
  }
  const parsed = TurnRequestSchema.safeParse({ requestId: candidate.requestId, text: candidate.text })
  if (!parsed.success) throw workbenchError('INVALID_INPUT', '输入内容不符合要求')
  return parsed.data
}

/**
 * D04 workbench: conversations, single-flight runs, request idempotency,
 * real stop/recovery, bounded snapshots and ordered subscriptions.
 *
 * All mutations run through one serialized queue. A run intent is persisted
 * before runtime.run is ever invoked; pending runs found after a restart are
 * marked unknown and never replayed.
 */
export function createWorkbench(options: WorkbenchOptions): WorkbenchPort {
  if (!options || typeof options !== 'object') {
    throw new TypeError('createWorkbench requires an options object')
  }
  const runtime = options.runtime
  if (
    !runtime
    || typeof runtime.start !== 'function'
    || typeof runtime.open !== 'function'
    || typeof runtime.run !== 'function'
    || typeof runtime.stop !== 'function'
    || typeof runtime.close !== 'function'
  ) {
    throw new TypeError('createWorkbench requires a RuntimePort implementation')
  }
  const workspaceId = options.workspaceId ?? DEFAULT_WORKSPACE_ID
  if (typeof workspaceId !== 'string' || workspaceId.trim().length === 0 || workspaceId.length > 200) {
    throw new TypeError('invalid workbench option: workspaceId')
  }
  const configuredPrincipalId = options.principalId ?? null
  if (
    configuredPrincipalId !== null
    && (typeof configuredPrincipalId !== 'string'
      || configuredPrincipalId.length === 0
      || configuredPrincipalId.length > 200)
  ) {
    throw new TypeError('invalid workbench option: principalId')
  }
  const maxMessages = positiveIntOption(options.maxMessages, 500, 4, 500, 'maxMessages')
  const maxRunsPerConversation = positiveIntOption(
    options.maxRunsPerConversation,
    250,
    1,
    100_000,
    'maxRunsPerConversation',
  )
  const maxRequestRecords = positiveIntOption(
    options.maxRequestRecords,
    2_000,
    1,
    1_000_000,
    'maxRequestRecords',
  )
  const maxCreateRecords = positiveIntOption(
    options.maxCreateRecords,
    1_000,
    1,
    1_000_000,
    'maxCreateRecords',
  )
  const eventBufferSize = positiveIntOption(options.eventBufferSize, 1_000, 0, 1_000_000, 'eventBufferSize')
  const stopTimeoutMs = positiveIntOption(options.stopTimeoutMs, 10_000, 1, 120_000, 'stopTimeoutMs')
  const stopSettleTimeoutMs = positiveIntOption(
    options.stopSettleTimeoutMs,
    2_000,
    0,
    60_000,
    'stopSettleTimeoutMs',
  )
  const closeTimeoutMs = positiveIntOption(options.closeTimeoutMs, 15_000, 1, 120_000, 'closeTimeoutMs')

  let store: WorkbenchStore
  if (options.store !== undefined) {
    if (
      !options.store
      || typeof options.store.load !== 'function'
      || typeof options.store.save !== 'function'
    ) {
      throw new TypeError('invalid workbench option: store')
    }
    store = options.store
  } else {
    if (typeof options.rootDir !== 'string' || options.rootDir.trim().length === 0) {
      throw new TypeError('createWorkbench requires rootDir (or an injected store)')
    }
    store = createFileWorkbenchStore(options.rootDir)
  }

  const conversations = new Map<string, ConversationRecord>()
  const requests = new Map<string, RequestRecord>()
  const creates = new Map<string, CreateRecord>()
  const runToRequest = new Map<string, RequestRecord>()
  const listeners = new Map<string, Set<Listener>>()

  let currentConversationId: string | null = null
  let activeRun: RunRecord | null = null
  let pendingRunsToMigrate: Array<{ run: RunRecord; req: RequestRecord; conv: ConversationRecord }> = []
  let storageError: WorkbenchError | null = null
  let storageFaulted = false
  let taintOutcome = false
  let closed = false
  let closePromise: Promise<void> | null = null
  let initPromise: Promise<void> | null = null
  let initialized = false

  let lockTail: Promise<void> = Promise.resolve()
  function withLock<T>(fn: () => Promise<T> | T): Promise<T> {
    const run = lockTail.then(fn, fn)
    lockTail = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  function closedError(): WorkbenchError {
    return workbenchError('RUNTIME_FAILED', '本地工作台已关闭，请重新从本机入口启动', 'reconnect')
  }

  function storageUnavailableError(message?: string): WorkbenchError {
    return workbenchError('STORAGE_UNAVAILABLE', message)
  }

  function assertStorageReadable(): void {
    if (storageError) throw storageError
  }

  function assertWritable(): void {
    if (storageError) throw storageError
    if (storageFaulted) throw storageUnavailableError()
    if (closed) throw closedError()
  }

  function assertScope(scope: unknown): Scope {
    if (!scope || typeof scope !== 'object') throw workbenchError('NOT_FOUND')
    const candidate = scope as { workspaceId?: unknown; principalId?: unknown }
    if (typeof candidate.workspaceId !== 'string' || candidate.workspaceId !== workspaceId) {
      throw workbenchError('NOT_FOUND')
    }
    if (
      typeof candidate.principalId !== 'string'
      || candidate.principalId.length === 0
      || candidate.principalId.length > 200
    ) {
      throw workbenchError('NOT_FOUND')
    }
    if (configuredPrincipalId !== null && candidate.principalId !== configuredPrincipalId) {
      throw workbenchError('NOT_FOUND')
    }
    return { workspaceId: candidate.workspaceId, principalId: candidate.principalId }
  }

  function ownedConversation(scope: Scope, conversationId: unknown): ConversationRecord {
    if (typeof conversationId !== 'string') throw workbenchError('NOT_FOUND')
    const conv = conversations.get(conversationId)
    if (!conv || conv.principalId !== scope.principalId) throw workbenchError('NOT_FOUND')
    return conv
  }

  function currentFor(scope: Scope): string | null {
    if (currentConversationId === null) return null
    const conv = conversations.get(currentConversationId)
    if (!conv || conv.principalId !== scope.principalId) return null
    return conv.conversationId
  }

  function adoptState(state: PersistedState): void {
    conversations.clear()
    requests.clear()
    creates.clear()
    runToRequest.clear()
    listeners.clear()
    currentConversationId = state.currentConversationId
    activeRun = null
    for (const conv of state.conversations) {
      const record: ConversationRecord = {
        conversationId: conv.conversationId,
        principalId: conv.principalId,
        nativeSessionId: conv.nativeSessionId,
        seq: conv.seq,
        historyTruncated: conv.historyTruncated,
        runs: conv.runs.map((run) => ({
          runId: run.runId,
          requestId: run.requestId,
          text: run.text,
          textHash: run.textHash,
          state: run.state,
          seqStarted: run.seqStarted,
          seqFinal: run.seqFinal,
          finalText: run.finalText,
          error: run.error,
          previewText: '',
          dispatched: false,
          stopPromise: null,
        })),
        events: [],
        title: conv.title ?? deriveConversationTitle(conv.runs),
        createdAt: conv.createdAt ?? null,
        updatedAt: conv.updatedAt ?? null,
        archived: conv.archived ?? false,
        metadataVersion: conv.metadataVersion ?? 1,
        model: conv.model ?? null,
        projectId: conv.projectId ?? null,
        shareMode: conv.shareMode ?? 'off',
        restoredInRuntime: false,
      }
      conversations.set(record.conversationId, record)
    }
    for (const req of state.requests) {
      const record: RequestRecord = { ...req }
      requests.set(record.requestId, record)
      runToRequest.set(record.runId, record)
    }
    for (const create of state.creates) {
      creates.set(createKey(create.principalId, create.requestId), { ...create })
    }
    pendingRunsToMigrate = []
    for (const conv of conversations.values()) {
      for (const run of conv.runs) {
        if (!isTerminalState(run.state)) {
          const req = requests.get(run.requestId)
          if (req) pendingRunsToMigrate.push({ run, req, conv })
        }
      }
    }
  }

  try {
    const loaded = store.load()
    if (loaded.state !== null) {
      if (loaded.state.workspaceId !== workspaceId) {
        storageError = workbenchError(
          'STORAGE_UNAVAILABLE',
          '本地数据目录属于其他工作区，已停止使用该数据',
        )
      } else {
        const parsed = PersistedStateSchema.safeParse(loaded.state)
        if (!parsed.success) throw new Error('store returned invalid state')
        assertPersistedIntegrity(parsed.data)
        adoptState(parsed.data)
      }
    }
  } catch {
    storageError = storageCorruptionError()
  }

  function ensureInit(): Promise<void> {
    if (initialized) return Promise.resolve()
    if (!initPromise) {
      initPromise = (async () => {
        if (storageError) {
          initialized = true
          return
        }
        if (pendingRunsToMigrate.length > 0) {
          const pending = pendingRunsToMigrate
          pendingRunsToMigrate = []
          for (const { run, req, conv } of pending) {
            // A crash left an unresolved intent. It becomes a terminal
            // `unknown`; it is never dispatched again automatically.
            conv.seq += 1
            run.state = 'unknown'
            req.state = 'unknown'
            run.finalText = null
            run.previewText = ''
            run.error = failureFor(
              'OUTCOME_UNKNOWN',
              '本地工作台在运行完成前中断，结果未能确认，未自动重发',
            )
            run.seqFinal = conv.seq
          }
          try {
            await persistCurrent()
          } catch {
            storageFaulted = true
          }
        }
        initialized = true
      })()
    }
    return initPromise
  }

  function serializeState(): PersistedState {
    return {
      version: 1,
      workspaceId,
      currentConversationId,
      conversations: [...conversations.values()].map((conv) => ({
        conversationId: conv.conversationId,
        principalId: conv.principalId,
        nativeSessionId: conv.nativeSessionId,
        seq: conv.seq,
        historyTruncated: conv.historyTruncated,
        runs: conv.runs.map((run) => ({
          runId: run.runId,
          requestId: run.requestId,
          text: run.text,
          textHash: run.textHash,
          state: run.state,
          seqStarted: run.seqStarted,
          seqFinal: run.seqFinal,
          finalText: run.finalText,
          error: run.error,
        })),
        title: conv.title,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
        archived: conv.archived,
        metadataVersion: conv.metadataVersion,
        model: conv.model,
        projectId: conv.projectId,
        shareMode: conv.shareMode,
      })),
      requests: [...requests.values()].map((req) => ({ ...req })),
      creates: [...creates.values()].map((create) => ({ ...create })),
    }
  }

  async function persistCurrent(): Promise<void> {
    await store.save(serializeState())
  }

  function deliver(listener: Listener, value: EventFrame | ResyncFrame): void {
    if (!listener.active) return
    try {
      listener.emit(value)
    } catch {
      listener.active = false
      listener.set.delete(listener)
    }
  }

  function publishFrame(conv: ConversationRecord, frame: EventFrame): void {
    conv.events.push(frame)
    while (conv.events.length > eventBufferSize) conv.events.shift()
    const set = listeners.get(conv.conversationId)
    if (!set || set.size === 0) return
    for (const listener of [...set]) {
      if (!listener.active) continue
      if (frame.seq <= listener.lastSeq) continue
      if (frame.seq !== listener.lastSeq + 1) {
        listener.lastSeq = frame.seq
        deliver(listener, { type: 'resync' })
        continue
      }
      listener.lastSeq = frame.seq
      deliver(listener, frame)
    }
  }

  function clearActive(run: RunRecord): void {
    if (activeRun === run) activeRun = null
  }

  function lastCompletedRun(conv: ConversationRecord): RunRecord | null {
    for (let i = conv.runs.length - 1; i >= 0; i -= 1) {
      if (conv.runs[i].state === 'completed') return conv.runs[i]
    }
    return null
  }

  function isProtectedRun(conv: ConversationRecord, run: RunRecord, index: number): boolean {
    if (!isTerminalState(run.state)) return true
    if (run.state === 'unknown') return true
    if (index === conv.runs.length - 1) return true
    const lastCompleted = lastCompletedRun(conv)
    return lastCompleted !== null && lastCompleted.runId === run.runId
  }

  function pruneRuns(conv: ConversationRecord): void {
    while (conv.runs.length > maxRunsPerConversation) {
      let index = -1
      for (let i = 0; i < conv.runs.length; i += 1) {
        if (!isProtectedRun(conv, conv.runs[i], i)) {
          index = i
          break
        }
      }
      if (index < 0) break
      conv.runs.splice(index, 1)
      conv.historyTruncated = true
    }
  }

  function isProtectedRequest(req: RequestRecord): boolean {
    if (!isTerminalState(req.state)) return true
    if (req.state === 'unknown') return true
    const conv = conversations.get(req.conversationId)
    if (!conv) return false
    // Keep request records whose run is still part of the visible history.
    if (conv.runs.some((run) => run.requestId === req.requestId)) return true
    return false
  }

  function pruneRequests(): void {
    while (requests.size > maxRequestRecords) {
      let victim: RequestRecord | null = null
      for (const req of requests.values()) {
        if (isProtectedRequest(req)) continue
        victim = req
        break
      }
      if (!victim) break
      requests.delete(victim.requestId)
      runToRequest.delete(victim.runId)
    }
  }

  function pruneCreates(): void {
    while (creates.size > maxCreateRecords) {
      let victimKey: string | null = null
      for (const [key, create] of creates) {
        if (create.conversationId === currentConversationId) continue
        const conv = conversations.get(create.conversationId)
        if (conv && conv.runs.some((run) => !isTerminalState(run.state))) continue
        victimKey = key
        break
      }
      if (victimKey === null) break
      creates.delete(victimKey)
    }
  }

  function markUnknownAfterWriteFailure(
    run: RunRecord,
    req: RequestRecord,
    conv: ConversationRecord,
    seq: number,
    error: Failure,
  ): void {
    run.state = 'unknown'
    req.state = 'unknown'
    run.finalText = null
    run.previewText = ''
    run.error = error
    run.seqFinal = seq
    storageFaulted = true
    taintOutcome = true
    clearActive(run)
    publishFrame(conv, terminalFrame(run, conv, seq, 'unknown', { error }))
  }

  function failWriteBeforeDispatch(
    run: RunRecord,
    req: RequestRecord,
    conv: ConversationRecord,
  ): void {
    if (isTerminalState(run.state)) return
    const seq = ++conv.seq
    markUnknownAfterWriteFailure(
      run,
      req,
      conv,
      seq,
      failureFor('OUTCOME_UNKNOWN', '本地数据写入失败，运行结果未能确认'),
    )
  }

  async function finalizeRun(
    run: RunRecord,
    req: RequestRecord,
    conv: ConversationRecord,
    next: 'completed' | 'failed' | 'unknown' | 'stopped',
    data: { text?: string; error?: Failure },
    opts: { taint?: boolean } = {},
  ): Promise<boolean> {
    if (isTerminalState(run.state)) return false
    if (!canTransition(run.state, next)) return false
    const seq = ++conv.seq
    const frame = terminalFrame(run, conv, seq, next, data)
    run.state = next
    req.state = next
    run.seqFinal = seq
    run.previewText = ''
    conv.updatedAt = nowIso()
    if (next === 'completed' && conv.model === null) conv.model = null
    if (next === 'completed') {
      run.finalText = data.text ?? ''
      run.error = null
    } else if (next === 'failed' || next === 'unknown') {
      run.finalText = null
      run.error = data.error ?? failureFor('RUNTIME_FAILED')
    } else {
      run.finalText = null
      run.error = null
    }
    try {
      await persistCurrent()
    } catch {
      const error = failureFor('OUTCOME_UNKNOWN', '本地数据写入失败，运行结果未能确认')
      markUnknownAfterWriteFailure(run, req, conv, seq, error)
      return true
    }
    if (next === 'unknown' && opts.taint) taintOutcome = true
    clearActive(run)
    publishFrame(conv, frame)
    return true
  }

  function onRunText(run: RunRecord, conv: ConversationRecord, part: RuntimeDelta): void {
    if (!run.dispatched || run.state !== 'running' || run.ended !== undefined) return
    if (!part || typeof part !== 'object') return
    const kind = (part as { kind?: unknown }).kind
    const text = (part as { text?: unknown }).text
    if (typeof text !== 'string') return
    if (kind === 'append') {
      if (text.length === 0) return
      run.previewText += text
      const seq = ++conv.seq
      publishFrame(conv, deltaFrame(run, conv, seq, 'textDelta', text))
    } else if (kind === 'replace') {
      run.previewText = text
      const seq = ++conv.seq
      publishFrame(conv, deltaFrame(run, conv, seq, 'replace', text))
    }
  }

  async function handleRunSettled(run: RunRecord, req: RequestRecord, conv: ConversationRecord): Promise<void> {
    try {
      const ended = run.ended
      if (!ended) return
      if (isTerminalState(run.state)) return
      if (ended.kind === 'end') {
        const value = ended.value as RuntimeEnd | undefined
        if (value && typeof value === 'object' && (value as { kind?: unknown }).kind === 'ok') {
          const text = typeof (value as { text?: unknown }).text === 'string'
            ? (value as { text: string }).text
            : ''
          await withLock(async () => {
            if (isTerminalState(run.state)) return
            if (run.state !== 'running' && run.state !== 'stopping') return
            if (text.trim().length > 0) {
              // A committed answer confirmed while stopping is preserved:
              // the real result wins over the stop request.
              await finalizeRun(run, req, conv, 'completed', { text }, { taint: false })
            } else if (run.state === 'running') {
              await finalizeRun(
                run,
                req,
                conv,
                'failed',
                { error: failureFor('RUNTIME_FAILED', '模型返回了空结果，未作为回答保存') },
                { taint: false },
              )
            }
            // stopping + empty ok: the stop routine decides stopped/failed.
          })
          return
        }
        await withLock(async () => {
          if (isTerminalState(run.state) || run.state !== 'running') return
          if (value && typeof value === 'object' && (value as RuntimeEnd).kind === 'failed') {
            const error = normalizeFailure((value as { error?: unknown }).error, 'RUNTIME_FAILED')
            await finalizeRun(run, req, conv, 'failed', { error }, { taint: false })
          } else if (value && typeof value === 'object' && (value as RuntimeEnd).kind === 'unknown') {
            const error = normalizeFailure((value as { error?: unknown }).error, 'OUTCOME_UNKNOWN')
            await finalizeRun(run, req, conv, 'unknown', { error }, { taint: true })
          } else {
            await finalizeRun(
              run,
              req,
              conv,
              'unknown',
              { error: failureFor('OUTCOME_UNKNOWN') },
              { taint: true },
            )
          }
        })
        return
      }
      // runtime.run rejected or threw synchronously.
      await withLock(async () => {
        if (isTerminalState(run.state) || run.state !== 'running') return
        const error = normalizeThrown(ended.error, 'RUNTIME_FAILED').failure
        await finalizeRun(run, req, conv, 'failed', { error }, { taint: false })
      })
    } catch {
      try {
        await withLock(async () => {
          if (!isTerminalState(run.state) && run.state === 'running') {
            await finalizeRun(
              run,
              req,
              conv,
              'unknown',
              { error: failureFor('OUTCOME_UNKNOWN') },
              { taint: true },
            )
          }
        })
      } catch {
        // Nothing else can be durably recorded if storage is failing.
      }
    }
  }

  function invokeRuntimeRun(run: RunRecord, conv: ConversationRecord, req: RequestRecord): void {
    run.dispatched = true
    let raw: Promise<RuntimeEnd>
    try {
      raw = runtime.run(
        { nativeSessionId: conv.nativeSessionId as string, runId: run.runId, text: run.text },
        (part) => onRunText(run, conv, part),
      )
    } catch (error) {
      raw = Promise.reject(error)
    }
    run.settledPromise = new Promise<void>((resolve) => {
      run.resolveSettled = resolve
    })
    Promise.resolve(raw).then(
      (value) => {
        run.ended = { kind: 'end', value }
        run.resolveSettled?.()
        void handleRunSettled(run, req, conv)
      },
      (error) => {
        run.ended = { kind: 'throw', error }
        run.resolveSettled?.()
        void handleRunSettled(run, req, conv)
      },
    )
    run.runPromise = run.settledPromise
  }

  async function executeRun(
    run: RunRecord,
    req: RequestRecord,
    conv: ConversationRecord,
  ): Promise<void> {
    try {
      // A stop/close may have settled this accepted intent before its
      // execution microtask ran. Never open a session or dispatch it then.
      if (run.state !== 'accepted' || closed) return
      if (storageFaulted) {
        await withLock(async () => {
          if (run.state === 'accepted') failWriteBeforeDispatch(run, req, conv)
        })
        return
      }
      const needsOpen = conv.nativeSessionId === null || !conv.restoredInRuntime
      if (!needsOpen) {
        await withLock(async () => {
          if (run.state !== 'accepted') return
          if (closed) return
          if (storageFaulted) {
            failWriteBeforeDispatch(run, req, conv)
            return
          }
          run.state = 'running'
          req.state = 'running'
          try {
            await persistCurrent()
          } catch {
            failWriteBeforeDispatch(run, req, conv)
            return
          }
          invokeRuntimeRun(run, conv, req)
        })
        return
      }

      const resuming = conv.nativeSessionId !== null
      let opened: { nativeSessionId?: unknown } | undefined
      try {
        opened = resuming
          ? await runtime.open({ nativeSessionId: conv.nativeSessionId as string })
          : await runtime.open({})
      } catch (error) {
        await withLock(async () => {
          if (isTerminalState(run.state) || run.state !== 'accepted') return
          const failure = resuming
            ? normalizeThrown(error, 'RESUME_FAILED').failure
            : normalizeThrown(error, 'RUNTIME_FAILED').failure
          await finalizeRun(run, req, conv, 'failed', { error: failure }, { taint: false })
        })
        return
      }
      const returnedId = opened && typeof opened.nativeSessionId === 'string'
        ? opened.nativeSessionId
        : ''
      if (returnedId.length === 0 || (resuming && returnedId !== conv.nativeSessionId)) {
        await withLock(async () => {
          if (isTerminalState(run.state) || run.state !== 'accepted') return
          const failure = resuming
            ? failureFor('RESUME_FAILED', '原生会话恢复返回了不匹配的会话标识')
            : failureFor('RUNTIME_FAILED', '原生会话未能创建')
          await finalizeRun(run, req, conv, 'failed', { error: failure }, { taint: false })
        })
        return
      }
      await withLock(async () => {
        if (isTerminalState(run.state) || run.state === 'stopping') {
          // Stopped while the handshake was in flight: never dispatch, but
          // keep a newly created native binding for future turns (unless the
          // workbench itself was closed, in which case no further writes occur).
          if (!closed && !storageFaulted && conv.nativeSessionId === null) {
            conv.nativeSessionId = returnedId
            conv.restoredInRuntime = true
            try {
              await persistCurrent()
            } catch {
              storageFaulted = true
            }
          }
          return
        }
        if (run.state !== 'accepted') return
        if (closed) return
        if (storageFaulted) {
          failWriteBeforeDispatch(run, req, conv)
          return
        }
        if (conv.nativeSessionId === null) conv.nativeSessionId = returnedId
        conv.restoredInRuntime = true
        if (!canTransition(run.state, 'running')) return
        run.state = 'running'
        req.state = 'running'
        try {
          await persistCurrent()
        } catch {
          failWriteBeforeDispatch(run, req, conv)
          return
        }
        invokeRuntimeRun(run, conv, req)
      })
    } catch {
      try {
        await withLock(async () => {
          if (isTerminalState(run.state) || run.state === 'stopping') return
          if (run.state === 'accepted') {
            await finalizeRun(
              run,
              req,
              conv,
              'failed',
              { error: failureFor('RUNTIME_FAILED') },
              { taint: false },
            )
          }
        })
      } catch {
        // best effort
      }
    }
  }

  async function waitForRunEnd(run: RunRecord, timeoutMs: number): Promise<void> {
    if (run.ended !== undefined || !run.settledPromise) return
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        run.settledPromise,
        new Promise<void>((resolve) => {
          timer = setTimeout(resolve, timeoutMs)
          if (typeof timer === 'object' && timer !== null && 'unref' in timer) timer.unref()
        }),
      ])
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }

  async function requestRuntimeStop(
    runId: string,
  ): Promise<'closed' | 'already-ended' | 'unknown' | 'timeout' | 'throw'> {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const result = await Promise.race([
        Promise.resolve().then(() => runtime.stop(runId)),
        new Promise<'timeout'>((resolve) => {
          timer = setTimeout(() => resolve('timeout'), stopTimeoutMs)
          if (typeof timer === 'object' && timer !== null && 'unref' in timer) timer.unref()
        }),
      ])
      if (result === 'closed' || result === 'already-ended' || result === 'unknown') {
        return result
      }
      return 'unknown'
    } catch {
      return 'throw'
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }

  async function closeRuntimeWithTimeout(): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const result = await Promise.race([
        Promise.resolve()
          .then(() => runtime.close())
          .then(
            () => ({ kind: 'ok' as const }),
            (error: unknown) => ({ kind: 'error' as const, error }),
          ),
        new Promise<{ kind: 'timeout' }>((resolve) => {
          timer = setTimeout(() => resolve({ kind: 'timeout' }), closeTimeoutMs)
          if (typeof timer === 'object' && timer !== null && 'unref' in timer) timer.unref()
        }),
      ])
      if (result.kind === 'timeout') {
        throw workbenchError('OUTCOME_UNKNOWN', '运行时关闭未在期限内确认，资源可能尚未释放')
      }
      if (result.kind === 'error') throw normalizeThrown(result.error, 'RUNTIME_FAILED')
    } finally {
      if (timer !== undefined) clearTimeout(timer)
    }
  }

  async function performStop(run: RunRecord, req: RequestRecord, conv: ConversationRecord): Promise<void> {
    let shouldClose = false
    await withLock(async () => {
      if (isTerminalState(run.state)) return
      if (!run.dispatched) {
        // Accepted (possibly still opening a session) but runtime.run was
        // never invoked. The run can settle as stopped without any model call.
        if (!canTransition(run.state, 'stopping')) return
        run.state = 'stopping'
        req.state = 'stopping'
        if (!canTransition('stopping', 'stopped')) return
        run.state = 'stopped'
        req.state = 'stopped'
        const seq = ++conv.seq
        run.seqFinal = seq
        run.finalText = null
        run.error = null
        run.previewText = ''
        const frame = terminalFrame(run, conv, seq, 'stopped')
        try {
          await persistCurrent()
        } catch {
          markUnknownAfterWriteFailure(
            run,
            req,
            conv,
            seq,
            failureFor('OUTCOME_UNKNOWN', '本地数据写入失败，停止状态未能保存'),
          )
          return
        }
        clearActive(run)
        publishFrame(conv, frame)
        return
      }
      if (run.state === 'running') {
        if (!canTransition('running', 'stopping')) return
        run.state = 'stopping'
        req.state = 'stopping'
        const seq = ++conv.seq
        const stopping = stoppingFrame(run, conv, seq)
        try {
          await persistCurrent()
        } catch {
          markUnknownAfterWriteFailure(
            run,
            req,
            conv,
            seq,
            failureFor('OUTCOME_UNKNOWN', '保存停止状态失败，运行结果未能确认'),
          )
          // The stop intent must still reach the runtime even though it could
          // not be recorded. One best-effort attempt; its result is ignored.
          void Promise.resolve().then(() => runtime.stop(run.runId)).catch(() => {})
          return
        }
        publishFrame(conv, stopping)
      }
      if (run.state === 'stopping') shouldClose = true
    })
    if (!shouldClose) return

    const stopResult = await requestRuntimeStop(run.runId)
    if (stopResult === 'timeout' || stopResult === 'throw') {
      await withLock(async () => {
        if (isTerminalState(run.state)) return
        await finalizeRun(
          run,
          req,
          conv,
          'unknown',
          { error: failureFor('OUTCOME_UNKNOWN', '停止请求未获得确认，无法确认进程已退出') },
          { taint: true },
        )
      })
      return
    }
    if (stopResult === 'unknown') {
      await withLock(async () => {
        if (isTerminalState(run.state)) return
        await finalizeRun(
          run,
          req,
          conv,
          'unknown',
          { error: failureFor('OUTCOME_UNKNOWN', '运行进程未能确认回收，结果未知') },
          { taint: true },
        )
      })
      return
    }

    // 'closed' or 'already-ended': give the run result a brief chance to land
    // so an already-committed answer is preserved rather than discarded.
    await waitForRunEnd(run, stopSettleTimeoutMs)
    await withLock(async () => {
      if (isTerminalState(run.state)) return
      const ended: RunEnded | undefined = run.ended
      if (ended && ended.kind === 'end') {
        const value = ended.value as RuntimeEnd | undefined
        if (value && typeof value === 'object' && (value as { kind?: unknown }).kind === 'ok') {
          const text = typeof (value as { text?: unknown }).text === 'string'
            ? (value as { text: string }).text
            : ''
          if (text.trim().length > 0) {
            await finalizeRun(run, req, conv, 'completed', { text }, { taint: false })
          } else if (stopResult === 'closed') {
            await finalizeRun(run, req, conv, 'stopped', {}, { taint: false })
          } else {
            await finalizeRun(
              run,
              req,
              conv,
              'failed',
              { error: failureFor('RUNTIME_FAILED', '模型返回了空结果') },
              { taint: false },
            )
          }
        } else if (value && typeof value === 'object' && (value as RuntimeEnd).kind === 'failed') {
          if (stopResult === 'already-ended') {
            const error = normalizeFailure((value as { error?: unknown }).error, 'RUNTIME_FAILED')
            await finalizeRun(run, req, conv, 'failed', { error }, { taint: false })
          } else {
            await finalizeRun(run, req, conv, 'stopped', {}, { taint: false })
          }
        } else if (value && typeof value === 'object' && (value as RuntimeEnd).kind === 'unknown') {
          const error = normalizeFailure((value as { error?: unknown }).error, 'OUTCOME_UNKNOWN')
          await finalizeRun(run, req, conv, 'unknown', { error }, { taint: false })
        } else {
          await finalizeRun(
            run,
            req,
            conv,
            'unknown',
            { error: failureFor('OUTCOME_UNKNOWN') },
            { taint: false },
          )
        }
        return
      }
      if (ended && ended.kind === 'throw') {
        if (stopResult === 'already-ended') {
          const error = normalizeThrown(ended.error, 'RUNTIME_FAILED').failure
          await finalizeRun(run, req, conv, 'failed', { error }, { taint: false })
        } else {
          await finalizeRun(run, req, conv, 'stopped', {}, { taint: false })
        }
        return
      }
      // No settlement evidence within the grace window.
      if (stopResult === 'already-ended') {
        await finalizeRun(
          run,
          req,
          conv,
          'unknown',
          { error: failureFor('OUTCOME_UNKNOWN', '运行已结束，但未取得可信的最终回执') },
          { taint: false },
        )
      } else {
        await finalizeRun(run, req, conv, 'stopped', {}, { taint: false })
      }
    })
  }

  /** Must be called while holding the lock. */
  function startStop(run: RunRecord, req: RequestRecord, conv: ConversationRecord): Promise<void> {
    if (run.stopPromise) return run.stopPromise
    const promise = (async () => {
      try {
        await performStop(run, req, conv)
      } catch {
        try {
          await withLock(async () => {
            if (!isTerminalState(run.state)) {
              await finalizeRun(
                run,
                req,
                conv,
                'unknown',
                { error: failureFor('OUTCOME_UNKNOWN') },
                { taint: true },
              )
            }
          })
        } catch {
          // best effort
        }
      }
    })()
    run.stopPromise = promise
    return promise
  }

  async function status(scope: Scope): Promise<Status> {
    const validScope = assertScope(scope)
    await ensureInit()
    const current = currentFor(validScope)
    if (storageError || storageFaulted) {
      const error = storageError ? storageError.failure : failureFor('STORAGE_UNAVAILABLE')
      return StatusSchema.parse({
        state: 'unavailable',
        provider: null,
        model: null,
        streamMode: 'final',
        currentConversationId: current,
        error,
      })
    }
    let raw: RuntimeStatus
    try {
      raw = await runtime.start()
    } catch (error) {
      return StatusSchema.parse({
        state: 'unavailable',
        provider: null,
        model: null,
        streamMode: 'final',
        currentConversationId: current,
        error: normalizeThrown(error, 'RUNTIME_FAILED').failure,
      })
    }
    const parsed = RuntimeStatusSchema.safeParse(raw)
    if (!parsed.success) {
      return StatusSchema.parse({
        state: 'unavailable',
        provider: null,
        model: null,
        streamMode: 'final',
        currentConversationId: current,
        error: failureFor('RUNTIME_FAILED', '运行服务返回了无法识别的状态'),
      })
    }
    return StatusSchema.parse({
      state: parsed.data.state,
      provider: parsed.data.provider,
      model: parsed.data.model,
      streamMode: parsed.data.streamMode,
      currentConversationId: current,
      error: parsed.data.error,
    })
  }

  async function create(scope: Scope, requestId: string): Promise<CreateConversationResult> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    assertWritable()
    if (typeof requestId !== 'string' || !UuidSchema.safeParse(requestId).success) {
      throw workbenchError('INVALID_INPUT', 'requestId 必须是合法 UUID')
    }
    return withLock(async () => {
      assertWritable()
      const key = createKey(validScope.principalId, requestId)
      const existing = creates.get(key)
      if (existing) return { conversationId: existing.conversationId }
      if (requests.has(requestId)) {
        throw workbenchError('REQUEST_CONFLICT', '该请求标识已用于一次发送操作')
      }
      const previousCreates = new Map(creates)
      const previousCurrent = currentConversationId
      const conversation: ConversationRecord = {
        conversationId: randomUUID(),
        principalId: validScope.principalId,
        nativeSessionId: null,
        seq: 0,
        historyTruncated: false,
        runs: [],
        events: [],
        title: '新对话',
        createdAt: nowIso(),
        updatedAt: nowIso(),
        archived: false,
        metadataVersion: 1,
        model: null,
        projectId: null,
        shareMode: 'off',
        restoredInRuntime: false,
      }
      const createRecord: CreateRecord = {
        principalId: validScope.principalId,
        requestId,
        conversationId: conversation.conversationId,
      }
      conversations.set(conversation.conversationId, conversation)
      creates.set(key, createRecord)
      currentConversationId = conversation.conversationId
      pruneCreates()
      try {
        await persistCurrent()
      } catch {
        conversations.delete(conversation.conversationId)
        creates.clear()
        for (const [k, v] of previousCreates) creates.set(k, v)
        currentConversationId = previousCurrent
        storageFaulted = true
        throw storageUnavailableError()
      }
      return { conversationId: conversation.conversationId }
    })
  }

  async function snapshot(scope: Scope, conversationId: string): Promise<Snapshot> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    return withLock(async () => {
      const conv = ownedConversation(validScope, conversationId)
      const snap = buildSnapshot(
        conv,
        (runId) => runToRequest.get(runId),
        { maxMessages },
      )
      return SnapshotSchema.parse(snap)
    })
  }

  async function submit(scope: Scope, conversationId: string, body: TurnRequest): Promise<Receipt> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    return withLock(async () => {
      if (closed) throw closedError()
      const conv = ownedConversation(validScope, conversationId)
      const input = parseTurnBody(body)
      const existing = requests.get(input.requestId)
      if (existing) {
        if (
          existing.principalId === validScope.principalId
          && existing.conversationId === conv.conversationId
          && existing.textHash === hashText(input.text)
        ) {
          return receiptOf(existing)
        }
        throw workbenchError('REQUEST_CONFLICT')
      }
      if (storageFaulted) throw storageUnavailableError()
      if (creates.has(createKey(validScope.principalId, input.requestId))) {
        throw workbenchError('REQUEST_CONFLICT', '该请求标识已用于新建会话')
      }
      if (taintOutcome) {
        throw workbenchError(
          'OUTCOME_UNKNOWN',
          '上一次运行的结果或进程退出尚未确认，请重启本地工作台后再继续',
        )
      }
      if (
        (activeRun && !isTerminalState(activeRun.state))
        || conv.runs.some((run) => !isTerminalState(run.state))
      ) {
        throw workbenchError('BUSY')
      }

      const hash = hashText(input.text)
      const runId = randomUUID()
      const seq = conv.seq + 1
      const run: RunRecord = {
        runId,
        requestId: input.requestId,
        text: input.text,
        textHash: hash,
        state: 'accepted',
        seqStarted: seq,
        seqFinal: null,
        finalText: null,
        error: null,
        previewText: '',
        dispatched: false,
        stopPromise: null,
      }
      const request: RequestRecord = {
        requestId: input.requestId,
        conversationId: conv.conversationId,
        runId,
        principalId: validScope.principalId,
        textHash: hash,
        state: 'accepted',
      }

      const previousRuns = conv.runs.slice()
      const previousSeq = conv.seq
      const previousTruncated = conv.historyTruncated
      const previousEvents = conv.events.slice()
      const previousRequests = new Map(requests)
      const previousRunToRequest = new Map(runToRequest)

      conv.runs.push(run)
      conv.seq = seq
      conv.updatedAt = nowIso()
      if (conv.runs.length === 1 && (conv.title === '新对话' || conv.title.trim() === '')) {
        conv.title = deriveConversationTitle([{ text: input.text }])
      }
      requests.set(request.requestId, request)
      runToRequest.set(runId, request)
      pruneRuns(conv)
      pruneRequests()
      const frame = startedFrame(run, conv, seq)
      try {
        await persistCurrent()
      } catch {
        conv.runs = previousRuns
        conv.seq = previousSeq
        conv.historyTruncated = previousTruncated
        conv.events = previousEvents
        requests.clear()
        for (const [k, v] of previousRequests) requests.set(k, v)
        runToRequest.clear()
        for (const [k, v] of previousRunToRequest) runToRequest.set(k, v)
        activeRun = null
        storageFaulted = true
        throw storageUnavailableError()
      }
      activeRun = run
      publishFrame(conv, frame)
      const requestId = request.requestId
      queueMicrotask(() => {
        const currentRequest = requests.get(requestId)
        if (currentRequest) void executeRun(run, currentRequest, conv)
      })
      return receiptOf(request)
    })
  }

  async function stop(scope: Scope, runId: string): Promise<Receipt> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    if (typeof runId !== 'string' || !UuidSchema.safeParse(runId).success) {
      throw workbenchError('NOT_FOUND')
    }
    const plan = await withLock(async () => {
      const req = runToRequest.get(runId)
      if (!req) throw workbenchError('NOT_FOUND')
      const conv = conversations.get(req.conversationId)
      if (
        !conv
        || req.principalId !== validScope.principalId
        || conv.principalId !== validScope.principalId
      ) {
        throw workbenchError('NOT_FOUND')
      }
      if (isTerminalState(req.state)) {
        return { kind: 'done' as const, receipt: receiptOf(req) }
      }
      const run = conv.runs.find((candidate) => candidate.runId === runId)
      if (!run) throw workbenchError('NOT_FOUND')
      const promise = startStop(run, req, conv)
      return { kind: 'wait' as const, promise }
    })
    if (plan.kind === 'done') return plan.receipt
    await plan.promise
    const finalRequest = runToRequest.get(runId)
    if (!finalRequest) throw workbenchError('NOT_FOUND')
    return receiptOf(finalRequest)
  }

  async function subscribe(
    scope: Scope,
    conversationId: string,
    afterSeq: number,
    emit: (value: EventFrame | ResyncFrame) => void,
  ): Promise<() => void> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    if (typeof emit !== 'function') {
      throw workbenchError('INVALID_INPUT', '订阅回调必须是函数')
    }
    if (!Number.isInteger(afterSeq) || afterSeq < 0) {
      throw workbenchError('INVALID_INPUT', 'afterSeq 必须是非负整数')
    }
    return withLock(async () => {
      if (closed) throw closedError()
      const conv = ownedConversation(validScope, conversationId)
      let set = listeners.get(conv.conversationId)
      if (!set) {
        set = new Set<Listener>()
        listeners.set(conv.conversationId, set)
      }
      const listener: Listener = {
        emit,
        lastSeq: conv.seq,
        active: true,
        set,
      }
      let resync = false
      if (afterSeq > conv.seq) {
        resync = true
      } else if (afterSeq < conv.seq) {
        const firstNeeded = afterSeq + 1
        const buffer = conv.events
        if (
          buffer.length === 0
          || buffer[0].seq > firstNeeded
          || buffer[buffer.length - 1].seq < conv.seq
        ) {
          resync = true
        } else {
          let cursor = firstNeeded
          const replay: EventFrame[] = []
          for (const frame of buffer) {
            if (frame.seq < firstNeeded) continue
            if (frame.seq !== cursor) {
              resync = true
              break
            }
            replay.push(frame)
            cursor += 1
          }
          if (!resync && cursor - 1 !== conv.seq) resync = true
          if (!resync) {
            for (const frame of replay) {
              if (!listener.active) break
              listener.lastSeq = frame.seq
              deliver(listener, frame)
            }
          }
        }
      }
      if (resync) {
        listener.lastSeq = conv.seq
        deliver(listener, { type: 'resync' })
      }
      if (listener.active) set.add(listener)
      return () => {
        listener.active = false
        set?.delete(listener)
        if (set && set.size === 0) listeners.delete(conv.conversationId)
      }
    })
  }

  function summaryOf(conv: ConversationRecord): ConversationSummary {
    const active = conv.runs.find((run) => !isTerminalState(run.state))
    return {
      conversationId: conv.conversationId,
      title: conv.title || deriveConversationTitle(conv.runs),
      createdAt: conv.createdAt,
      updatedAt: conv.updatedAt,
      archived: conv.archived,
      metadataVersion: conv.metadataVersion,
      model: conv.model,
      projectId: conv.projectId,
      shareMode: conv.shareMode,
      activeRunId: active?.runId ?? null,
    }
  }

  async function listConversations(
    scope: Scope,
    input: { includeArchived?: boolean } = {},
  ): Promise<ConversationListResponse> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    return withLock(async () => {
      const items = [...conversations.values()]
        .filter((conv) => conv.principalId === validScope.principalId)
        .filter((conv) => input.includeArchived === true || !conv.archived)
        .map(summaryOf)
        .sort((left, right) => {
          const a = left.updatedAt ?? left.createdAt ?? ''
          const b = right.updatedAt ?? right.createdAt ?? ''
          return b.localeCompare(a) || left.conversationId.localeCompare(right.conversationId)
        })
      return { currentConversationId: currentFor(validScope), items }
    })
  }

  async function selectConversation(
    scope: Scope,
    conversationId: string,
    body: { requestId: string; expectedVersion: number },
  ): Promise<ConversationMutationResponse> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    const parsed = ConversationSelectRequestSchema.safeParse(body)
    if (!parsed.success || !UuidSchema.safeParse(conversationId).success) {
      throw workbenchError('INVALID_INPUT', '会话选择请求不符合要求')
    }
    return withLock(async () => {
      assertWritable()
      const conv = ownedConversation(validScope, conversationId)
      if (parsed.data.expectedVersion !== conv.metadataVersion) {
        throw workbenchError('REQUEST_CONFLICT', `会话信息已变化，当前版本为 ${conv.metadataVersion}`)
      }
      if (conv.archived && currentConversationId !== conversationId) {
        throw workbenchError('INVALID_INPUT', '归档的会话不能设为当前会话，请先取消归档')
      }
      if (
        currentConversationId !== conversationId
        && activeRun !== null
        && !isTerminalState(activeRun.state)
      ) {
        throw workbenchError('BUSY', '当前有运行中的任务，暂不能切换会话')
      }
      if (currentConversationId !== conversationId) {
        const previous = currentConversationId
        currentConversationId = conversationId
        try {
          await persistCurrent()
        } catch {
          currentConversationId = previous
          storageFaulted = true
          throw storageUnavailableError()
        }
      }
      return { currentConversationId: currentFor(validScope), item: summaryOf(conv) }
    })
  }

  async function renameConversation(
    scope: Scope,
    conversationId: string,
    body: { requestId: string; expectedVersion: number; title: string },
  ): Promise<ConversationMutationResponse> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    const parsed = ConversationRenameRequestSchema.safeParse(body)
    if (!parsed.success || !UuidSchema.safeParse(conversationId).success) {
      throw workbenchError('INVALID_INPUT', '会话重命名请求不符合要求')
    }
    return withLock(async () => {
      assertWritable()
      const conv = ownedConversation(validScope, conversationId)
      if (conv.runs.some((run) => !isTerminalState(run.state))) {
        throw workbenchError('BUSY', '会话正在运行，暂不能重命名')
      }
      if (parsed.data.expectedVersion !== conv.metadataVersion) {
        throw workbenchError('REQUEST_CONFLICT', `会话信息已变化，当前版本为 ${conv.metadataVersion}`)
      }
      const previous = { title: conv.title, version: conv.metadataVersion, updatedAt: conv.updatedAt }
      conv.title = parsed.data.title
      conv.metadataVersion += 1
      conv.updatedAt = nowIso()
      try {
        await persistCurrent()
      } catch {
        conv.title = previous.title
        conv.metadataVersion = previous.version
        conv.updatedAt = previous.updatedAt
        storageFaulted = true
        throw storageUnavailableError()
      }
      return { currentConversationId: currentFor(validScope), item: summaryOf(conv) }
    })
  }

  async function archiveConversation(
    scope: Scope,
    conversationId: string,
    body: { requestId: string; expectedVersion: number; archived: boolean },
  ): Promise<ConversationMutationResponse> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    const parsed = ConversationArchiveRequestSchema.safeParse(body)
    if (!parsed.success || !UuidSchema.safeParse(conversationId).success) {
      throw workbenchError('INVALID_INPUT', '会话归档请求不符合要求')
    }
    return withLock(async () => {
      assertWritable()
      const conv = ownedConversation(validScope, conversationId)
      if (conv.runs.some((run) => !isTerminalState(run.state))) {
        throw workbenchError('BUSY', '会话正在运行，暂不能归档')
      }
      if (parsed.data.expectedVersion !== conv.metadataVersion) {
        throw workbenchError('REQUEST_CONFLICT', `会话信息已变化，当前版本为 ${conv.metadataVersion}`)
      }
      const previous = {
        archived: conv.archived,
        version: conv.metadataVersion,
        updatedAt: conv.updatedAt,
        current: currentConversationId,
      }
      conv.archived = parsed.data.archived
      conv.metadataVersion += 1
      conv.updatedAt = nowIso()
      if (conv.archived && currentConversationId === conv.conversationId) currentConversationId = null
      try {
        await persistCurrent()
      } catch {
        conv.archived = previous.archived
        conv.metadataVersion = previous.version
        conv.updatedAt = previous.updatedAt
        currentConversationId = previous.current
        storageFaulted = true
        throw storageUnavailableError()
      }
      return { currentConversationId: currentFor(validScope), item: summaryOf(conv) }
    })
  }

  async function getNativeSession(scope: Scope, conversationId: string): Promise<string | null> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    return withLock(async () => ownedConversation(validScope, conversationId).nativeSessionId)
  }

  async function getTranscript(
    scope: Scope,
    body: { conversationId: string; runId: string; role: 'user' | 'assistant' },
  ): Promise<ConversationTranscriptResponse> {
    await ensureInit()
    assertStorageReadable()
    const validScope = assertScope(scope)
    const parsed = ConversationTranscriptRequestSchema.safeParse(body)
    if (!parsed.success) throw workbenchError('INVALID_INPUT', '原文读取请求不符合要求')
    return withLock(async () => {
      const conv = ownedConversation(validScope, parsed.data.conversationId)
      const run = conv.runs.find((candidate) => candidate.runId === parsed.data.runId)
      if (!run) throw workbenchError('NOT_FOUND', '该轮对话不在当前可读取记录中')
      if (parsed.data.role === 'user') {
        return {
          conversationId: conv.conversationId,
          runId: run.runId,
          role: 'user' as const,
          text: run.text,
          available: true,
        }
      }
      const available = run.state === 'completed' && run.finalText !== null
      return {
        conversationId: conv.conversationId,
        runId: run.runId,
        role: 'assistant' as const,
        text: available ? (run.finalText ?? '') : '',
        available,
      }
    })
  }

  function close(): Promise<void> {
    if (closePromise) return closePromise
    closed = true
    closePromise = (async () => {
      await ensureInit()
      const holder: { wait: Promise<void> | null } = { wait: null }
      await withLock(async () => {
        const run = activeRun
        if (!run || isTerminalState(run.state)) return
        const req = requests.get(run.requestId)
        const conv = req ? conversations.get(req.conversationId) : undefined
        if (req && conv) holder.wait = startStop(run, req, conv)
      })
      if (holder.wait) await holder.wait
      for (const set of listeners.values()) {
        for (const listener of set) listener.active = false
      }
      listeners.clear()
      await closeRuntimeWithTimeout()
    })()
    return closePromise
  }

  return {
    status,
    create,
    snapshot,
    submit,
    stop,
    subscribe,
    listConversations,
    selectConversation,
    renameConversation,
    archiveConversation,
    getNativeSession,
    getTranscript,
    close,
  }
}

export { WorkbenchError } from './errors.ts'
export type { WorkbenchOptions as CreateWorkbenchOptions }
