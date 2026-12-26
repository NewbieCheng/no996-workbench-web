/**
 * Confirmed-session draft placement for Studio handoffs.
 *
 * The dock controller publishes the requested target synchronously, but the
 * official Session binding is only retained after the overlay commits and
 * renders. This helper opens an explicit (or already current) target, keeps
 * re-reading the real dock snapshot while it waits for that binding, and only
 * ever calls the exported draft writer for the confirmed target session. It
 * never creates a Session, guesses a recent one, or submits a message.
 */

export interface HandoffDockSnapshot {
  readonly mode?: unknown
  readonly mainActive?: unknown
  readonly target?: { readonly kind?: unknown; readonly sessionId?: unknown } | null
}

export interface HandoffDock {
  open(options: { readonly presentation?: 'dock' | 'float'; readonly target?: string }): void
  getSnapshot(): HandoffDockSnapshot
}

export interface PlaceDraftInOfficialChatOptions {
  readonly chatDock: HandoffDock
  readonly writeDraft?: ((sessionId: string, text: string) => boolean) | null
  readonly draftText: string
  /** Caller-verified Session id (for example the page's own source session). */
  readonly targetSessionId?: string | null
  /** True for targeted rewrite handoffs, which must never fall back to a guess. */
  readonly requireTarget?: boolean
  /** Total time to wait for the official binding after opening a target. */
  readonly timeoutMs?: number
  /** Poll interval while waiting for the binding. */
  readonly pollMs?: number
  /** Injection points for deterministic tests; production uses timers. */
  readonly wait?: (ms: number) => Promise<void>
  readonly now?: () => number
}

export interface PlaceDraftInOfficialChatResult {
  /** True only when the exported draft writer accepted the text for the target. */
  readonly placed: boolean
  /** True when placement required an explicit/current/rewrite target. */
  readonly targeted: boolean
  readonly sessionId?: string
  readonly reason?: 'empty-draft' | 'missing-target' | 'unconfirmed' | 'write-failed'
}

const DEFAULT_PLACEMENT_TIMEOUT_MS = 1200
const DEFAULT_PLACEMENT_POLL_MS = 40

function nonEmpty(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

function snapshotSessionId(snapshot: HandoffDockSnapshot | undefined): string | null {
  const target = snapshot?.target
  if (!target || typeof target !== 'object' || target.kind !== 'session') return null
  return nonEmpty(target.sessionId)
}

function snapshotHasTarget(snapshot: HandoffDockSnapshot | undefined): boolean {
  return snapshot?.target !== undefined && snapshot?.target !== null
}

/** True only for an actually open dock matching the exact ordinary Session target. */
export function isConfirmedSessionTarget(
  snapshot: HandoffDockSnapshot | undefined,
  sessionId: string,
): boolean {
  if (!snapshot || snapshot.mode === 'closed' || snapshot.mainActive === true) return false
  return snapshotSessionId(snapshot) === sessionId
}

function defaultWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function placeDraftInOfficialChat(
  options: PlaceDraftInOfficialChatOptions,
): Promise<PlaceDraftInOfficialChatResult> {
  const { chatDock, writeDraft } = options
  const draftText = options.draftText ?? ''
  const targetProvided = options.targetSessionId !== undefined && options.targetSessionId !== null
  const explicitTarget = nonEmpty(options.targetSessionId)
  const requireTarget = options.requireTarget === true
  if (targetProvided && explicitTarget === null) {
    // An explicitly supplied but unusable target is not permission to fall back.
    return { placed: false, targeted: true, reason: 'missing-target' }
  }

  let before: HandoffDockSnapshot | undefined
  try {
    before = chatDock.getSnapshot()
  } catch {
    before = undefined
  }
  const currentTarget = snapshotSessionId(before)
  const hasCurrentTarget = snapshotHasTarget(before)
  const targeted = explicitTarget !== null || hasCurrentTarget || requireTarget

  if (!draftText.trim()) {
    return { placed: false, targeted, reason: 'empty-draft' }
  }

  if (targeted) {
    const target = explicitTarget ?? currentTarget
    if (target === null) {
      // Rewrite or an existing subagent/unknown target without an ordinary
      // Session address: refuse instead of guessing or creating a Session.
      return { placed: false, targeted: true, reason: 'missing-target' }
    }
    try {
      chatDock.open({ presentation: 'dock', target })
    } catch {
      return { placed: false, targeted: true, sessionId: target, reason: 'unconfirmed' }
    }
    if (typeof writeDraft !== 'function') {
      return { placed: false, targeted: true, sessionId: target, reason: 'write-failed' }
    }
    const timeoutMs = Math.max(0, Math.floor(options.timeoutMs ?? DEFAULT_PLACEMENT_TIMEOUT_MS))
    const pollMs = Math.max(1, Math.floor(options.pollMs ?? DEFAULT_PLACEMENT_POLL_MS))
    const wait = options.wait ?? defaultWait
    const now = options.now ?? (() => Date.now())
    const deadline = now() + timeoutMs
    let confirmed = false
    for (;;) {
      let snapshot: HandoffDockSnapshot | undefined
      try {
        snapshot = chatDock.getSnapshot()
      } catch {
        snapshot = undefined
      }
      if (!isConfirmedSessionTarget(snapshot, target)) {
        // Closed, main-active, or retargeted by someone else: never write.
        return { placed: false, targeted: true, sessionId: target, reason: 'unconfirmed' }
      }
      confirmed = true
      let written = false
      try {
        written = writeDraft(target, draftText) === true
      } catch {
        written = false
      }
      if (written) return { placed: true, targeted: true, sessionId: target }
      if (now() >= deadline) break
      await wait(pollMs)
      // Re-check the target after waiting; a late switch must abort the write.
      let latest: HandoffDockSnapshot | undefined
      try {
        latest = chatDock.getSnapshot()
      } catch {
        latest = undefined
      }
      if (!isConfirmedSessionTarget(latest, target)) {
        return { placed: false, targeted: true, sessionId: target, reason: 'unconfirmed' }
      }
    }
    return {
      placed: false,
      targeted: true,
      sessionId: target,
      reason: confirmed ? 'write-failed' : 'unconfirmed',
    }
  }

  // Legacy targetless handoff (no explicit target, no current dock target and
  // not a targeted rewrite): preserve the existing best-host behavior, then
  // confirm and write only to the exact Session the host actually opened.
  try {
    chatDock.open({ presentation: 'dock' })
  } catch {
    return { placed: false, targeted: false, reason: 'unconfirmed' }
  }
  let after: HandoffDockSnapshot | undefined
  try {
    after = chatDock.getSnapshot()
  } catch {
    after = undefined
  }
  const openedSessionId = snapshotSessionId(after)
  if (openedSessionId === null || after?.mode === 'closed' || after?.mainActive === true) {
    return { placed: false, targeted: false, reason: 'unconfirmed' }
  }
  if (typeof writeDraft !== 'function') {
    return { placed: false, targeted: false, sessionId: openedSessionId, reason: 'write-failed' }
  }
  let written = false
  try {
    written = writeDraft(openedSessionId, draftText) === true
  } catch {
    written = false
  }
  return written
    ? { placed: true, targeted: false, sessionId: openedSessionId }
    : { placed: false, targeted: false, sessionId: openedSessionId, reason: 'write-failed' }
}
