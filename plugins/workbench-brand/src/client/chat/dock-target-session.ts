/**
 * P2-08 binding epoch / session lifecycle: switching scope increments the epoch
 * and releases old subscriptions; late results only return to their original
 * task owner; closing the dock never cancels a task; moved focus suppresses the
 * focus grant. Pure state machine, no timers, network or React.
 */
import type {
  DockAcceptOutcome, DockScope, DockWorkKind, DockWorkOwner, DockWorkTicket,
} from './dock-target-types.ts'
import { dockScopeKey } from './dock-target-resolve.ts'

function nonEmpty(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

/**
 * Tracks the active binding epoch. Switching to another scope increments the epoch
 * and releases every subscription registered for the previous epoch. Closing the
 * dock does not change the epoch and never cancels in-flight work.
 */
export class DockEpoch {
  private epochValue = 0
  private scopeValue: DockScope = { spaceId: '' }
  private scopeKeyValue = ''
  private dockOpenValue = false
  private focusVersionValue = 0
  private subscriptionSequence = 0
  private taskSequence = 0
  private readonly subscriptionReleases = new Map<number, () => void>()
  private readonly trackedTickets = new Map<string, DockWorkTicket>()
  private readonly releasedSubscriptions: number[] = []

  get epoch(): number { return this.epochValue }
  get scope(): DockScope { return this.scopeValue }
  get scopeKey(): string { return this.scopeKeyValue }
  get dockOpen(): boolean { return this.dockOpenValue }
  get focusVersion(): number { return this.focusVersionValue }
  /** Ids of subscriptions released by epoch switches so far (each id appears once). */
  get releasedSubscriptionIds(): readonly number[] { return [...this.releasedSubscriptions] }

  /** Switch the active binding. A real change increments the epoch and releases old subscriptions. */
  switchTo(scope: DockScope): number {
    const nextKey = dockScopeKey(scope)
    if (nextKey === this.scopeKeyValue) return this.epochValue
    this.epochValue += 1
    this.scopeValue = Object.freeze({ ...scope })
    this.scopeKeyValue = nextKey
    this.releaseSubscriptions()
    return this.epochValue
  }

  /** Register a cleanup owned by the current epoch. The returned disposer is idempotent. */
  track(release: () => void): () => void {
    const id = ++this.subscriptionSequence
    let released = false
    const run = (): void => {
      if (released) return
      released = true
      this.subscriptionReleases.delete(id)
      try { release() } catch { /* a failing cleanup must not block other subscriptions */ }
    }
    this.subscriptionReleases.set(id, run)
    return () => { run() }
  }

  private releaseSubscriptions(): void {
    const entries = [...this.subscriptionReleases.entries()]
    this.subscriptionReleases.clear()
    for (const [id, release] of entries) {
      this.releasedSubscriptions.push(id)
      release()
    }
  }

  openDock(): void { this.dockOpenValue = true }

  /** Collapsing the dock is presentation-only: epoch, subscriptions and tasks stay alive. */
  closeDock(): void { this.dockOpenValue = false }

  /** The user moved focus somewhere else; older results must no longer steal it. */
  noteFocusChange(): void { this.focusVersionValue += 1 }

  begin(kind: DockWorkKind, taskId?: string): DockWorkTicket {
    const id = nonEmpty(taskId) ?? `dock-task-${++this.taskSequence}`
    const ticket: DockWorkTicket = {
      taskId: id, epoch: this.epochValue, scopeKey: this.scopeKeyValue, scope: Object.freeze({ ...this.scopeValue }),
      kind, focusVersion: this.focusVersionValue,
    }
    this.trackedTickets.set(id, ticket)
    return ticket
  }

  ticketOf(taskId: string): DockWorkTicket | undefined { return this.trackedTickets.get(taskId) }

  ownerOf(ticket: DockWorkTicket): DockWorkOwner {
    return { taskId: ticket.taskId, epoch: ticket.epoch, scopeKey: ticket.scopeKey, scope: ticket.scope, kind: ticket.kind }
  }

  isCurrent(ticket: DockWorkTicket): boolean {
    return ticket.epoch === this.epochValue && ticket.scopeKey === this.scopeKeyValue
  }

  /**
   * Accept a result. Stale results are returned to their original task owner only and
   * never focus. Fresh results grant focus only while the dock is open and the user
   * has not moved focus since the ticket was issued.
   */
  accept<T>(ticket: DockWorkTicket, value: T): DockAcceptOutcome<T> {
    const owner = this.ownerOf(ticket)
    if (!this.isCurrent(ticket)) return { applied: false, disposition: 'stale', owner, focus: 'none', dockOpen: this.dockOpenValue }
    const focus = this.dockOpenValue && ticket.focusVersion === this.focusVersionValue ? 'grant' : 'none'
    return { applied: true, disposition: 'applied', value, owner, focus, dockOpen: this.dockOpenValue }
  }
}
