/**
 * P2-08 explicit intents: "expand", "new in project", "new standalone" and
 * "retry" are separate actions. Expand never creates; a new intent carries only
 * its own scope and never an old workspace/session; duplicate clicks while a
 * create is in flight merge into one native create call; failures never guess an
 * old session; late results follow the binding epoch and never steal focus.
 */
import type {
  DockCreateIntent, DockCreateOutcome, DockCreateResult,
  DockEntryRequest, DockExpandOutcome, DockIntentState, DockOpenMeta, DockOpenTarget, DockResolvedTarget, DockScope,
  DockTargetDecision, DockWorkKind, DockWorkTicket,
} from './dock-target-types.ts'
import type { DockEpoch } from './dock-target-session.ts'

export interface DockIntentDeps {
  /** Shared binding epoch tracking scope switches, subscriptions and focus. */
  readonly epoch: DockEpoch
  /** Re-read bindings/permission and resolve one entry request. */
  readonly resolve: (request: DockEntryRequest) => Promise<DockTargetDecision> | DockTargetDecision
  /** Open an explicit target; the only way this core changes the dock target. */
  readonly openTarget: (target: DockOpenTarget, meta: DockOpenMeta) => void
  /** Create exactly one native session for one intent; never guess or reuse old sessions. */
  readonly createSession: (intent: DockCreateIntent) => Promise<DockCreateResult> | DockCreateResult
}

function nonEmpty(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function errorText(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) return error.message.trim()
  if (typeof error === 'string' && error.trim().length > 0) return error.trim()
  return '未能创建会话'
}

function openTargetEquals(a: DockOpenTarget, b: DockOpenTarget): boolean {
  if (a.kind !== b.kind) return false
  if (a.kind === 'ordinary' && b.kind === 'ordinary') return a.sessionId === b.sessionId
  if (a.kind === 'member' && b.kind === 'member') return a.memberId === b.memberId && a.sessionId === b.sessionId
  if (a.kind === 'session' && b.kind === 'session') {
    return a.sessionId === b.sessionId && a.projectId === b.projectId && a.documentId === b.documentId
  }
  return false
}

function createdTarget(
  intent: DockCreateIntent, sessionId: string, result: { readonly bindingVersion?: number | null; readonly label?: string | null },
): DockResolvedTarget {
  const label = nonEmpty(result.label) ?? undefined
  const version = typeof result.bindingVersion === 'number' && Number.isFinite(result.bindingVersion) ? result.bindingVersion : 1
  return {
    kind: 'session', sessionId, use: intent.use, spaceId: intent.spaceId, projectId: intent.projectId,
    pageId: intent.pageId, documentId: intent.documentId, bindingVersion: version,
    ...(label === undefined ? {} : { label }),
  }
}

/**
 * Splits "expand", "new in project", "new standalone" and "retry" into separate
 * intents. Expand never creates; new intents carry only their own scope; duplicate
 * clicks while a create is in flight merge into one native create call.
 */
export class DockIntentController {
  private readonly deps: DockIntentDeps
  private stateValue: DockIntentState = {
    status: 'idle', target: null, pendingTaskId: null, failedIntent: null, error: null, recoverable: [], lastReason: null,
  }
  private readonly pendingCreates = new Map<string, Promise<DockCreateOutcome>>()
  private readonly listeners = new Set<(state: DockIntentState) => void>()

  constructor(deps: DockIntentDeps) { this.deps = deps }

  getState(): DockIntentState { return this.stateValue }

  subscribe(listener: (state: DockIntentState) => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  openDock(): void { this.deps.epoch.openDock() }
  closeDock(): void { this.deps.epoch.closeDock() }

  /** Switch the displayed binding: epoch increments, old subscriptions are released, transient state resets. */
  switchScope(scope: DockScope): number {
    const before = this.deps.epoch.epoch
    const after = this.deps.epoch.switchTo(scope)
    if (after !== before) {
      this.update({ status: 'idle', target: null, pendingTaskId: null, failedIntent: null, error: null, lastReason: null })
    }
    return after
  }

  /** Expand the dock for a business/member/ordinary entry. Never creates a session. */
  async expand(request: DockEntryRequest): Promise<DockExpandOutcome> {
    const kind: DockWorkKind = request.kind === 'business' && request.use === 'space-lead' ? 'open-lead' : 'expand'
    const ticket = this.deps.epoch.begin(kind)
    this.update({ status: 'opening', pendingTaskId: ticket.taskId, lastReason: null })
    let decision: DockTargetDecision
    try {
      decision = await this.deps.resolve(request)
    } catch {
      decision = { kind: 'blocked', reason: 'source-unavailable', fallback: 'none' }
    }
    if (decision.kind === 'choose-or-create') {
      if (this.deps.epoch.isCurrent(ticket)) this.update({ status: 'choose-or-create', pendingTaskId: null, lastReason: decision.reason })
      return { opened: false, decision, taskId: ticket.taskId, focus: 'none' }
    }
    if (decision.kind === 'blocked') {
      if (this.deps.epoch.isCurrent(ticket)) this.update({ status: 'blocked', pendingTaskId: null, lastReason: decision.reason })
      return { opened: false, decision, taskId: ticket.taskId, focus: 'none' }
    }
    const openable: DockOpenTarget | null = decision.kind === 'target'
      ? decision.target
      : decision.target.sessionId === null ? null : decision.target
    if (openable === null) {
      if (this.deps.epoch.isCurrent(ticket)) this.update({ status: 'idle', pendingTaskId: null, lastReason: 'ordinary-none' })
      return { opened: false, decision, taskId: ticket.taskId, focus: 'none' }
    }
    const accepted = this.deps.epoch.accept(ticket, openable)
    if (!accepted.applied) return { opened: false, decision, taskId: ticket.taskId, focus: 'none' }
    this.rememberPrevious(openable)
    this.deps.openTarget(openable, { taskId: ticket.taskId, source: 'existing', focus: accepted.focus })
    this.update({ status: 'opened', target: openable, pendingTaskId: null, lastReason: null })
    return { opened: true, decision, taskId: ticket.taskId, focus: accepted.focus }
  }

  /** "打开团队主管对话": opens the verified space lead; with none it reports choose-or-create and creates nothing. */
  async openLead(scope: DockScope): Promise<DockExpandOutcome> {
    return this.expand({ kind: 'business', use: 'space-lead', scope })
  }

  /** "在『项目名』新建对话": carries the current project (and page/document when on a page). */
  newInProject(scope: DockScope, options: { readonly use?: 'project-lead' | 'page-run' } = {}): Promise<DockCreateOutcome> {
    const spaceId = nonEmpty(scope.spaceId)
    const projectId = nonEmpty(scope.projectId)
    if (spaceId === null || projectId === null) {
      return Promise.resolve({ ok: false, error: '项目内新建需要当前空间与项目', taskId: null, fallback: 'none', reason: 'invalid-scope' })
    }
    const use = options.use ?? (nonEmpty(scope.pageId) !== null ? 'page-run' : 'project-lead')
    if (use === 'page-run' && nonEmpty(scope.pageId) === null) {
      return Promise.resolve({ ok: false, error: '页面执行会话需要当前页面', taskId: null, fallback: 'none', reason: 'invalid-scope' })
    }
    const pageId = use === 'page-run' ? nonEmpty(scope.pageId) : null
    const documentId = use === 'page-run' ? nonEmpty(scope.documentId) : null
    const intent: DockCreateIntent = {
      intentKey: `create:${JSON.stringify([spaceId, use, projectId, pageId, documentId])}`,
      spaceId, use, projectId, pageId, documentId, workspaceId: null, cwdRef: null, sessionId: null,
    }
    return this.startCreate(intent, 'create')
  }

  /** "新建独立对话": no project, no page/document, no old workspace, no old session. */
  newStandalone(spaceId: string): Promise<DockCreateOutcome> {
    const id = nonEmpty(spaceId)
    if (id === null) return Promise.resolve({ ok: false, error: '独立新建需要当前空间', taskId: null, fallback: 'none', reason: 'invalid-scope' })
    const intent: DockCreateIntent = {
      intentKey: `create:${JSON.stringify([id, 'ordinary', 'standalone'])}`,
      spaceId: id, use: 'ordinary', projectId: null, pageId: null, documentId: null, workspaceId: null, cwdRef: null, sessionId: null,
    }
    return this.startCreate(intent, 'create')
  }

  /** Retry only the last failed create intent as a fresh attempt; never guesses another session. */
  retry(): Promise<DockCreateOutcome> {
    const failed = this.stateValue.failedIntent
    if (failed === null) return Promise.resolve({ ok: false, error: '没有可重试的新建请求', taskId: null, fallback: 'none', reason: 'nothing-to-retry' })
    return this.startCreate(failed, 'retry')
  }

  private startCreate(intent: DockCreateIntent, kind: 'create' | 'retry'): Promise<DockCreateOutcome> {
    const ticket = this.deps.epoch.begin(kind)
    const mergeKey = `${ticket.epoch}::${intent.intentKey}`
    const inFlight = this.pendingCreates.get(mergeKey)
    if (inFlight !== undefined) return inFlight
    this.update({ status: 'creating', pendingTaskId: ticket.taskId, error: null, lastReason: null })
    let promise: Promise<DockCreateOutcome>
    promise = Promise.resolve()
      .then(() => this.deps.createSession(intent))
      .then(
        result => this.settleCreate(ticket, intent, result),
        (error: unknown) => this.settleCreate(ticket, intent, { ok: false, error: errorText(error) }),
      )
      .finally(() => { if (this.pendingCreates.get(mergeKey) === promise) this.pendingCreates.delete(mergeKey) })
    this.pendingCreates.set(mergeKey, promise)
    return promise
  }

  private settleCreate(ticket: DockWorkTicket, intent: DockCreateIntent, result: DockCreateResult): DockCreateOutcome {
    if (result === null || typeof result !== 'object' || result.ok !== true) {
      const message = errorText(result !== null && typeof result === 'object' ? result.error : undefined)
      if (this.deps.epoch.isCurrent(ticket)) this.update({ status: 'error', pendingTaskId: null, error: message, failedIntent: intent })
      return { ok: false, error: message, taskId: ticket.taskId, fallback: 'none', reason: 'create-failed' }
    }
    const sessionId = nonEmpty(result.sessionId)
    if (sessionId === null) {
      const message = '创建结果缺少有效的会话 ID'
      if (this.deps.epoch.isCurrent(ticket)) this.update({ status: 'error', pendingTaskId: null, error: message, failedIntent: intent })
      return { ok: false, error: message, taskId: ticket.taskId, fallback: 'none', reason: 'create-failed' }
    }
    const target = createdTarget(intent, sessionId, result)
    const accepted = this.deps.epoch.accept(ticket, target)
    if (!accepted.applied) {
      // Late result for an old binding: belongs only to its original task owner.
      return { ok: true, target, taskId: ticket.taskId, applied: false, disposition: 'stale', focus: 'none' }
    }
    this.rememberPrevious(target)
    if (accepted.dockOpen) {
      this.deps.openTarget(target, { taskId: ticket.taskId, source: 'created', focus: accepted.focus })
      this.update({ status: 'created', target, pendingTaskId: null, failedIntent: null, error: null })
      return { ok: true, target, taskId: ticket.taskId, applied: true, disposition: 'applied', focus: accepted.focus }
    }
    // The dock was collapsed while creating: the task is not cancelled, but nothing reopens or steals focus.
    this.update({ status: 'created', target, pendingTaskId: null, failedIntent: null, error: null })
    return { ok: true, target, taskId: ticket.taskId, applied: true, disposition: 'closed', focus: 'none' }
  }

  private rememberPrevious(next: DockOpenTarget): void {
    const previous = this.stateValue.target
    if (previous === null || openTargetEquals(previous, next)) return
    if (this.stateValue.recoverable.some(candidate => openTargetEquals(candidate, previous))) return
    this.update({ recoverable: [...this.stateValue.recoverable, previous] })
  }

  private update(patch: Partial<DockIntentState>): void {
    const next = { ...this.stateValue, ...patch }
    this.stateValue = next
    for (const listener of [...this.listeners]) {
      try { listener(next) } catch { /* state listeners must not break intent bookkeeping */ }
    }
  }
}
