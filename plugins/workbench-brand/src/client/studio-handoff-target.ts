/**
 * Confirmed-session draft placement and honest handoff outcomes for Studio pages.
 *
 * Three distinct outcomes are reported, never blurred together:
 * - `placed`: the official draft writer accepted the text for the confirmed
 *   target Session. The draft is unsent and the user still sends it.
 * - `copied`: the text was only copied to the clipboard. `placed` is false,
 *   `copied` is true and no Session id is claimed.
 * - `failed`: neither placed nor copied; caller inputs and drafts stay intact.
 *
 * The dock controller publishes the requested target synchronously, but the
 * official Session binding is only retained after the overlay commits and
 * renders. This helper opens an explicit (or, for non-strict free chat, an
 * already current) target, re-reads the real dock snapshot while it waits for
 * the binding, and only ever calls the exported draft writer for the confirmed
 * target session. It never creates a Session, guesses a recent one, borrows an
 * arbitrary conversation for a strict rewrite, or submits a message.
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

export type StudioHandoffOutcomeKind = 'placed' | 'copied' | 'failed'

export type StudioHandoffFailureReason =
  | 'empty-draft'
  | 'missing-target'
  | 'unauthorized-target'
  | 'unconfirmed'
  | 'write-failed'
  | 'clipboard-failed'
  | 'dock-unavailable'

/**
 * Result of handing a Studio draft to the official conversation.
 *
 * Invariants:
 * - `placed` is true ONLY when `outcome === 'placed'`.
 * - `copied` is true ONLY when `outcome === 'copied'`; `placed` is then false.
 * - `failed` has both flags false.
 * - `sessionId` is present only for a Session that was actually targeted and
 *   confirmed (never for clipboard-only copies and never fabricated).
 */
export interface StudioHandoffOutcome {
  readonly outcome: StudioHandoffOutcomeKind
  /** True only when the draft was accepted by the writer for the confirmed target Session. */
  readonly placed: boolean
  /** True only when the text was copied to the clipboard and NOT placed in any Session. */
  readonly copied: boolean
  /** True when an explicit/strict target was required or an existing dock target was targeted. */
  readonly targeted: boolean
  /** Confirmed target Session id (placed/failed diagnostics); omitted for copied outcomes. */
  readonly sessionId?: string
  /** Failure reason, or for `copied` the reason placement did not happen. */
  readonly reason?: StudioHandoffFailureReason
  readonly message: string
}

export interface HandoffTimingOptions {
  /** Total time to wait for the official binding after opening a target. */
  readonly timeoutMs?: number
  /** Poll interval while waiting for the binding. */
  readonly pollMs?: number
  /** Injection points for deterministic tests; production uses timers. */
  readonly wait?: (ms: number) => Promise<void>
  readonly now?: () => number
}

export interface PlaceDraftInOfficialChatOptions extends HandoffTimingOptions {
  readonly chatDock: HandoffDock
  readonly writeDraft?: ((sessionId: string, text: string) => boolean) | null
  readonly draftText: string
  /** Caller-verified Session id (for example the page's own source session). */
  readonly targetSessionId?: string | null
  /** True for targeted/rewrite handoffs, which must never borrow or guess a target. */
  readonly requireTarget?: boolean
  /**
   * The Session binding the caller has verified for this same work. When
   * supplied it must be non-empty and equal the explicit target.
   */
  readonly authorizedTargetSessionId?: string | null
  /**
   * Host-side same-work/session-binding check. Returning anything other than
   * true (or throwing) rejects the target before the dock is opened.
   */
  readonly verifyTargetSessionId?: ((sessionId: string) => boolean) | null
}

export type PlaceDraftInOfficialChatResult = StudioHandoffOutcome

export interface HandoffDraftToOfficialChatOptions extends HandoffTimingOptions {
  readonly chatDock?: HandoffDock | null
  readonly writeDraft?: ((sessionId: string, text: string) => boolean) | null
  readonly draftText: string
  /**
   * `rewrite` is a strict targeted handoff: it must carry an explicitly
   * verified `targetSessionId`, and it never downgrades to a clipboard copy.
   */
  readonly mode?: 'generate' | 'rewrite'
  readonly requireTarget?: boolean
  readonly targetSessionId?: string | null
  readonly authorizedTargetSessionId?: string | null
  readonly verifyTargetSessionId?: ((sessionId: string) => boolean) | null
  /** Clipboard-only fallback used ONLY for non-strict free-chat handoffs. */
  readonly copyText?: ((text: string) => boolean | Promise<boolean>) | null
  /** Legacy free-chat entry when no dock handle exists: open the official conversation. */
  readonly openConversation?: () => void
}

export interface ReferenceOfficialResultOptions extends HandoffTimingOptions {
  readonly chatDock?: HandoffDock | null
  readonly writeDraft?: ((sessionId: string, text: string) => boolean) | null
  /** Exact original Session id from the verified history entry. Never guessed. */
  readonly targetSessionId: string
  readonly draftText: string
  /** Clipboard fallback after the original Session was confirmed but refused the draft. */
  readonly copyText?: ((text: string) => boolean | Promise<boolean>) | null
  readonly authorizedTargetSessionId?: string | null
  readonly verifyTargetSessionId?: ((sessionId: string) => boolean) | null
}

const DEFAULT_PLACEMENT_TIMEOUT_MS = 1200
const DEFAULT_PLACEMENT_POLL_MS = 40

const FAILURE_MESSAGES: Readonly<Record<StudioHandoffFailureReason, string>> = {
  'empty-draft': '没有可交接的草稿内容，未写入、未复制、未发送；输入与草稿保持不变。',
  'missing-target':
    '缺少已核验的目标会话：定向改写必须携带本作品绑定的真实 targetSessionId，未借用当前打开的任意对话，未写入、未复制、未发送。',
  'unauthorized-target':
    '目标会话未通过当前作品/会话绑定核验，未写入、未复制、未发送；请重新打开本作品的原生对话后再试。',
  'unconfirmed':
    '未能确认官方对话已绑定到目标会话，未写入、未复制、未发送；请打开对应原会话后重试。',
  'write-failed':
    '官方输入框未接受本次草稿，尚未发送；草稿与输入保持不变，请稍后重试。',
  'clipboard-failed':
    '未能写入官方输入框，也未能复制到剪贴板；草稿与输入保持不变，可手动复制。',
  'dock-unavailable': '当前宿主未提供官方对话入口，未写入、未复制、未发送；草稿与输入保持不变。',
}

const PLACED_MESSAGE = '草稿已写入已确认的原生会话输入框，尚未发送；请核对后由你发送。'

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

function placedOutcome(targeted: boolean, sessionId: string): StudioHandoffOutcome {
  return {
    outcome: 'placed',
    placed: true,
    copied: false,
    targeted,
    sessionId,
    message: PLACED_MESSAGE,
  }
}

function copiedOutcome(
  targeted: boolean,
  reason?: StudioHandoffFailureReason,
): StudioHandoffOutcome {
  const why = reason ? `（${FAILURE_MESSAGES[reason]}）` : ''
  return {
    outcome: 'copied',
    placed: false,
    copied: true,
    targeted,
    ...(reason ? { reason } : {}),
    message: `${why}草稿仅复制到剪贴板，未写入任何官方会话输入框，也未发送；请在官方输入框手动粘贴后由你发送。`,
  }
}

function failedOutcome(
  targeted: boolean,
  reason: StudioHandoffFailureReason,
  sessionId?: string,
  message: string = FAILURE_MESSAGES[reason],
): StudioHandoffOutcome {
  return {
    outcome: 'failed',
    placed: false,
    copied: false,
    targeted,
    ...(sessionId ? { sessionId } : {}),
    reason,
    message,
  }
}

function isAuthorizedTarget(options: {
  readonly targetSessionId: string
  readonly authorizedTargetSessionId?: string | null
  readonly verifyTargetSessionId?: ((sessionId: string) => boolean) | null
}): boolean {
  if (options.authorizedTargetSessionId !== undefined) {
    const bound = nonEmpty(options.authorizedTargetSessionId)
    if (bound === null || bound !== options.targetSessionId) return false
  }
  if (typeof options.verifyTargetSessionId === 'function') {
    try {
      if (options.verifyTargetSessionId(options.targetSessionId) !== true) return false
    } catch {
      return false
    }
  }
  return true
}

async function copyToClipboard(
  copyText: ((text: string) => boolean | Promise<boolean>) | null | undefined,
  text: string,
): Promise<boolean> {
  if (typeof copyText !== 'function') return false
  try {
    return (await copyText(text)) === true
  } catch {
    return false
  }
}

function defaultWait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Place a draft into the confirmed target official Session. This operation
 * never copies to the clipboard and never sends.
 */
export async function placeDraftInOfficialChat(
  options: PlaceDraftInOfficialChatOptions,
): Promise<StudioHandoffOutcome> {
  const { chatDock, writeDraft } = options
  const draftText = options.draftText ?? ''
  const targetProvided = options.targetSessionId !== undefined && options.targetSessionId !== null
  const explicitTarget = nonEmpty(options.targetSessionId)
  const requireTarget = options.requireTarget === true
  if (targetProvided && explicitTarget === null) {
    // An explicitly supplied but unusable target is not permission to fall back.
    return failedOutcome(true, 'missing-target')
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
    return failedOutcome(targeted, 'empty-draft')
  }

  const placeInto = async (target: string): Promise<StudioHandoffOutcome> => {
    try {
      chatDock.open({ presentation: 'dock', target })
    } catch {
      return failedOutcome(true, 'unconfirmed', target)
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
        return failedOutcome(true, 'unconfirmed', target)
      }
      confirmed = true
      if (typeof writeDraft !== 'function') {
        return failedOutcome(true, 'write-failed', target)
      }
      let written = false
      try {
        written = writeDraft(target, draftText) === true
      } catch {
        written = false
      }
      if (written) return placedOutcome(true, target)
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
        return failedOutcome(true, 'unconfirmed', target)
      }
    }
    return failedOutcome(true, confirmed ? 'write-failed' : 'unconfirmed', target)
  }

  if (requireTarget) {
    // Strict targeted rewrite: ONLY an explicitly supplied, authorized Session
    // is acceptable. Never borrow the dock's current/arbitrary conversation.
    if (explicitTarget === null) {
      return failedOutcome(true, 'missing-target')
    }
    if (!isAuthorizedTarget({
      targetSessionId: explicitTarget,
      authorizedTargetSessionId: options.authorizedTargetSessionId,
      verifyTargetSessionId: options.verifyTargetSessionId,
    })) {
      return failedOutcome(true, 'unauthorized-target', explicitTarget)
    }
    return await placeInto(explicitTarget)
  }

  if (explicitTarget !== null) {
    if (!isAuthorizedTarget({
      targetSessionId: explicitTarget,
      authorizedTargetSessionId: options.authorizedTargetSessionId,
      verifyTargetSessionId: options.verifyTargetSessionId,
    })) {
      return failedOutcome(true, 'unauthorized-target', explicitTarget)
    }
    return await placeInto(explicitTarget)
  }

  if (hasCurrentTarget) {
    if (currentTarget === null) {
      // Existing subagent/unknown target without an ordinary Session address:
      // refuse instead of guessing or creating a Session.
      return failedOutcome(true, 'missing-target')
    }
    return await placeInto(currentTarget)
  }

  // Legacy targetless free-chat handoff (no explicit target, no current dock
  // target and not a targeted rewrite): preserve the existing best-host
  // behavior, then confirm and write only to the exact Session the host opened.
  try {
    chatDock.open({ presentation: 'dock' })
  } catch {
    return failedOutcome(false, 'unconfirmed')
  }
  let after: HandoffDockSnapshot | undefined
  try {
    after = chatDock.getSnapshot()
  } catch {
    after = undefined
  }
  const openedSessionId = snapshotSessionId(after)
  if (openedSessionId === null || after?.mode === 'closed' || after?.mainActive === true) {
    return failedOutcome(false, 'unconfirmed')
  }
  if (typeof writeDraft !== 'function') {
    return failedOutcome(false, 'write-failed', openedSessionId)
  }
  let written = false
  try {
    written = writeDraft(openedSessionId, draftText) === true
  } catch {
    written = false
  }
  return written
    ? placedOutcome(false, openedSessionId)
    : failedOutcome(false, 'write-failed', openedSessionId)
}

/**
 * Full Studio handoff coordinator.
 *
 * Strict/targeted handoffs (`mode: 'rewrite'`, an explicit target or
 * `requireTarget`) must carry an explicitly verified `targetSessionId`; they
 * return `placed` or `failed` and NEVER copy or borrow a current conversation.
 * Non-strict free-chat handoffs place an unsent draft when possible and, if
 * placement is impossible, may copy to the clipboard. That fallback is
 * reported as `copied` with `placed: false` - never as success/placed.
 */
export async function handoffDraftToOfficialChat(
  options: HandoffDraftToOfficialChatOptions,
): Promise<StudioHandoffOutcome> {
  const draftText = options.draftText ?? ''
  const targetProvided = options.targetSessionId !== undefined && options.targetSessionId !== null
  const explicitTarget = nonEmpty(options.targetSessionId)
  const requireTarget = options.requireTarget === true || options.mode === 'rewrite'
  const strict = requireTarget || targetProvided
  const targeted = strict || explicitTarget !== null

  if (!draftText.trim()) {
    return failedOutcome(targeted, 'empty-draft')
  }
  if (targetProvided && explicitTarget === null) {
    return failedOutcome(true, 'missing-target')
  }

  if (strict) {
    if (explicitTarget === null) {
      // Rewrite or targeted handoff without a verified Session: fail closed.
      return failedOutcome(true, 'missing-target')
    }
    if (!options.chatDock) {
      return failedOutcome(true, 'dock-unavailable', explicitTarget)
    }
    // Strict handoffs never copy and never downgrade to `copied`.
    const placement = await placeDraftInOfficialChat({
      chatDock: options.chatDock,
      writeDraft: options.writeDraft,
      draftText,
      targetSessionId: explicitTarget,
      requireTarget: true,
      authorizedTargetSessionId: options.authorizedTargetSessionId,
      verifyTargetSessionId: options.verifyTargetSessionId,
      timeoutMs: options.timeoutMs,
      pollMs: options.pollMs,
      wait: options.wait,
      now: options.now,
    })
    if (placement.outcome === 'placed') return placement
    return failedOutcome(true, placement.reason ?? 'write-failed', placement.sessionId)
  }

  // Non-strict free-chat handoff: write an unsent draft when a real target is
  // available; otherwise clipboard copy is an honest, distinct fallback.
  let placement: StudioHandoffOutcome | null = null
  if (options.chatDock) {
    placement = await placeDraftInOfficialChat({
      chatDock: options.chatDock,
      writeDraft: options.writeDraft,
      draftText,
      targetSessionId: options.targetSessionId,
      authorizedTargetSessionId: options.authorizedTargetSessionId,
      verifyTargetSessionId: options.verifyTargetSessionId,
      requireTarget: false,
      timeoutMs: options.timeoutMs,
      pollMs: options.pollMs,
      wait: options.wait,
      now: options.now,
    })
    if (placement.outcome === 'placed') return placement
  }

  const copied = await copyToClipboard(options.copyText, draftText)
  if (!options.chatDock && typeof options.openConversation === 'function') {
    try {
      options.openConversation()
    } catch {
      // Opening the official conversation is best-effort; the copy truth stands.
    }
  }
  if (copied) {
    return copiedOutcome(
      placement?.targeted ?? targeted,
      placement?.outcome === 'failed' ? placement.reason : undefined,
    )
  }
  if (placement) {
    return failedOutcome(
      placement.targeted,
      'clipboard-failed',
      placement.sessionId,
      `${placement.message} 复制到剪贴板也未成功；草稿与输入保持不变，可手动复制。`,
    )
  }
  return failedOutcome(targeted, 'clipboard-failed')
}

/**
 * Reference a historical result inside its exact original official Session.
 *
 * When the original Session is known and the exported draft writer accepts the
 * text, the result is actually placed (`placed`) and never sent. If the
 * original Session was confirmed but the writer refused the draft (busy,
 * non-plain composer, unavailable), the clipboard fallback is reported as
 * `copied` (never `placed`). A missing/unconfirmed/unauthorized target never
 * fabricates a Session and never claims placement.
 */
export async function referenceResultInOfficialChat(
  options: ReferenceOfficialResultOptions,
): Promise<StudioHandoffOutcome> {
  const draftText = options.draftText ?? ''
  const targetSessionId = nonEmpty(options.targetSessionId)
  if (targetSessionId === null) {
    return failedOutcome(
      true,
      'missing-target',
      undefined,
      '缺少已核验的原会话标识，未写入或复制；不会猜测或借用当前打开的任意对话。',
    )
  }
  if (!draftText.trim()) {
    return failedOutcome(true, 'empty-draft', targetSessionId)
  }
  if (!options.chatDock) {
    return failedOutcome(
      true,
      'dock-unavailable',
      targetSessionId,
      '当前宿主未提供官方对话入口，未能打开原会话；未写入、未复制、未发送。',
    )
  }
  if (!isAuthorizedTarget({
    targetSessionId,
    authorizedTargetSessionId: options.authorizedTargetSessionId,
    verifyTargetSessionId: options.verifyTargetSessionId,
  })) {
    return failedOutcome(true, 'unauthorized-target', targetSessionId)
  }
  const placement = await placeDraftInOfficialChat({
    chatDock: options.chatDock,
    writeDraft: options.writeDraft,
    draftText,
    targetSessionId,
    requireTarget: true,
    authorizedTargetSessionId: options.authorizedTargetSessionId,
    timeoutMs: options.timeoutMs,
    pollMs: options.pollMs,
    wait: options.wait,
    now: options.now,
  })
  if (placement.outcome === 'placed') return placement
  if (placement.reason !== 'write-failed') {
    // The exact original Session was never confirmed: do not pretend it was
    // opened and do not label a clipboard fallback as a reference.
    return placement
  }
  const copied = await copyToClipboard(options.copyText, draftText)
  if (copied) {
    return {
      outcome: 'copied',
      placed: false,
      copied: true,
      targeted: true,
      reason: 'write-failed',
      message:
        '已打开原会话，但草稿未写入官方输入框；所选内容仅复制到剪贴板，未写入任何会话，请到官方输入框手动粘贴后由你发送。',
    }
  }
  return failedOutcome(
    true,
    'clipboard-failed',
    targetSessionId,
    '原会话输入框未接受这段结果，复制到剪贴板也未成功；历史记录与草稿保持不变，可手动复制。',
  )
}
