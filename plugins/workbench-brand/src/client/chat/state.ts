/**
 * Pure container state for the native AI chat dock.
 *
 * This module owns only the outer container contract: which presentation is
 * visible, which official Session is targeted, the floating window's bounded
 * geometry, and the workspace slot a page lends to the same docked occurrence
 * on its left. It never owns messages, drafts, attachments, approvals, or the
 * sender; those stay inside the official `conversation.content` Component
 * Factory and the official Session Controller.
 *
 * No React, DOM, storage, network, or model calls are used here so the
 * invariants are testable in plain Node.
 */

/** The two local presentations of the single official Conversation occurrence. */
export type ChatDockPresentation = 'dock' | 'float'

/** `closed` collapses the container without discarding the targeted Session. */
export type ChatDockMode = 'closed' | 'dock' | 'float'

/** Side of the workbench content used by a docked occurrence. */
export type ChatDockSide = 'left' | 'right'

/** Resolved outer placement of the single conversation container. */
export type ChatDockPlacement = 'left' | 'right' | 'float'

/** Durable direct-parent address fields mirrored from `dsh-subagent`. */
export type ChatDockSubagentMode = 'one-shot' | 'continuable' | 'unknown'

/** One official Session identity (or addressed child Session) the dock targets. */
export type ChatDockTarget =
  | {
    readonly kind: 'session'
    readonly sessionId: string
    /** Optional recipient label shown in container chrome only; never invented. */
    readonly label?: string
  }
  | {
    readonly kind: 'subagent'
    readonly parentSessionId: string
    readonly childSessionId: string
    readonly subagentMode: ChatDockSubagentMode
    /** Optional recipient label shown in container chrome only; never invented. */
    readonly label?: string
  }

/** Caller-friendly target input accepted by the public handle. */
export type ChatDockTargetInput =
  | ChatDockTarget
  | string
  | { readonly sessionId: string; readonly label?: string }
  | {
    readonly parentSessionId: string
    readonly childSessionId: string
    readonly mode?: ChatDockSubagentMode
    readonly label?: string
  }

export interface ChatViewport {
  readonly width: number
  readonly height: number
}

export interface ChatFloatRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

/** Page-scoped constraints for the left-docked presentation. */
export interface ChatLeftDockOptions {
  /** Preferred left-dock width; omitted uses `preferredDockWidth(viewport)`. */
  readonly width?: number
  /**
   * Width the workbench content keeps to the right of the dock. Defaults to
   * `CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH`; values below the floor are raised.
   */
  readonly minContentWidth?: number
}

/** Normalized left-dock options stored on state. */
export interface ChatLeftDockSettings {
  readonly width?: number
  readonly minContentWidth: number
}

/** Measured viewport slot the workbench lends to a left-docked conversation. */
export interface ChatLeftDockSlot {
  /** Right edge of the navigation column, in viewport pixels. */
  readonly left: number
  /** Right edge of the workbench content track before the dock is reserved. */
  readonly right: number
}

/** Result of looking for a real left-dock slot in the running workbench layout. */
export type ChatLeftDockMeasure =
  | { readonly phase: 'pending' }
  | { readonly phase: 'ready'; readonly left: number; readonly right: number }
  | { readonly phase: 'unsupported' }

/** Why a requested left-dock placement is not currently active. */
export type ChatLeftDockReason =
  | 'pending'
  | 'host-layout'
  | 'narrow'
  | 'invalid-bounds'
  | 'insufficient-space'

/** Pure resolution of a page-scoped left-dock arrangement at the viewport. */
export interface ChatLeftDockResolution {
  readonly requested: boolean
  readonly available: boolean
  readonly reason: ChatLeftDockReason | null
  /** Left edge in viewport pixels when available; 0 otherwise. */
  readonly left: number
  /** Width in pixels when available; 0 otherwise. */
  readonly width: number
  /** Largest width the measured slot allows with the page's content minimum. */
  readonly maxWidth: number
  /** Width to reserve on the workbench content's left; 0 unless available. */
  readonly reserve: number
}

/** Geometry remembered when a page-scoped left-dock arrangement ends. */
export interface ChatLeftDockRestore {
  readonly dockWidth: number
  readonly lastPresentation: ChatDockPresentation
}

/** Active page-scoped left-dock arrangement over the single dock occurrence. */
export interface ChatLeftDockArrangement {
  readonly options: ChatLeftDockSettings
  readonly measure: ChatLeftDockMeasure
  readonly restore: ChatLeftDockRestore
}

/** Where the workbench must reserve space for the docked occurrence right now. */
export interface ChatDockReservation {
  readonly side: 'left' | 'right' | 'none'
  /** Width reserved on the content column's left. */
  readonly left: number
  /** Width reserved on the content column's right (existing global contract). */
  readonly right: number
}

export interface ChatDockState {
  readonly mode: ChatDockMode
  readonly lastPresentation: ChatDockPresentation
  readonly target: ChatDockTarget | undefined
  readonly float: ChatFloatRect
  readonly dockWidth: number
  readonly viewport: ChatViewport
  readonly narrow: boolean
  /** True while the official Conversation fills the main column. */
  readonly mainActive: boolean
  /** Page-scoped left-dock arrangement; absent means the regular right dock. */
  readonly leftDock?: ChatLeftDockArrangement
}

export interface ChatPanelGeometry {
  readonly presentation: ChatDockPresentation
  readonly placement: ChatDockPlacement
  readonly fullscreen: boolean
  readonly width: number
  readonly height: number
  readonly x: number
  readonly y: number
}

export interface OpenChatDockOptions {
  readonly presentation?: ChatDockPresentation
  readonly target?: ChatDockTarget
}

/** Breakpoint matching the official right Sidebar/fullscreen transition. */
export const CHAT_NARROW_BREAKPOINT = 768
export const CHAT_VIEWPORT_MARGIN = 16
export const CHAT_DOCK_WIDTH_MIN = 340
export const CHAT_DOCK_WIDTH_MAX = 520
export const CHAT_DOCK_WIDTH_RATIO = 0.34
export const CHAT_FLOAT_WIDTH_MIN = 300
export const CHAT_FLOAT_WIDTH_MAX = 460
export const CHAT_FLOAT_WIDTH_RATIO = 0.3
export const CHAT_FLOAT_HEIGHT_MIN = 320
export const CHAT_FLOAT_HEIGHT_MAX = 680
export const CHAT_FLOAT_HEIGHT_RATIO = 0.72
/** Clearance kept below a fresh floating window so it does not cover a bottom-right launcher. */
export const CHAT_FLOAT_BOTTOM_RESERVE = 56
/** Workbench content kept visible to the right of a left-docked conversation. */
export const CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH = 360
/** Lowest content width a page may declare for left docking. */
export const CHAT_LEFT_DOCK_CONTENT_FLOOR = 240
/** Existing drag-resize bounds of the right-docked occurrence. */
export const CHAT_DOCK_RESIZE_MIN = 300
export const CHAT_DOCK_RESIZE_MAX_RATIO = 0.65
/** Keyboard resize steps for a focused dock separator. */
export const CHAT_DOCK_RESIZE_STEP = 16
export const CHAT_DOCK_RESIZE_LARGE_STEP = 48
export const DEFAULT_CHAT_VIEWPORT: ChatViewport = Object.freeze({ width: 1440, height: 900 })

function finiteNumber(value: number, fallback: number): number {
  return Number.isFinite(value) ? value : fallback
}

function clampNumber(value: number, min: number, max: number): number {
  if (max < min) return min
  return Math.min(Math.max(value, min), max)
}

export function normalizeViewport(width: number, height: number): ChatViewport {
  return {
    width: Math.max(1, Math.round(finiteNumber(width, DEFAULT_CHAT_VIEWPORT.width))),
    height: Math.max(1, Math.round(finiteNumber(height, DEFAULT_CHAT_VIEWPORT.height))),
  }
}

/** Phones and narrow windows use the full-screen layer, like the official sheets. */
export function isChatNarrow(viewport: ChatViewport): boolean {
  return viewport.width < CHAT_NARROW_BREAKPOINT
}

/** Right-rail width at a viewport; the container never exceeds the viewport. */
export function preferredDockWidth(viewport: ChatViewport): number {
  const available = Math.max(0, viewport.width - CHAT_VIEWPORT_MARGIN * 2)
  const preferred = clampNumber(
    Math.round(viewport.width * CHAT_DOCK_WIDTH_RATIO),
    CHAT_DOCK_WIDTH_MIN,
    CHAT_DOCK_WIDTH_MAX,
  )
  return Math.min(preferred, available)
}

/** Bound one floating rectangle completely inside the viewport with a stable margin. */
export function clampFloatRect(rect: ChatFloatRect, viewport: ChatViewport): ChatFloatRect {
  const marginX = CHAT_VIEWPORT_MARGIN
  const marginY = CHAT_VIEWPORT_MARGIN
  const maxWidth = Math.max(0, viewport.width - marginX * 2)
  const maxHeight = Math.max(0, viewport.height - marginY * 2)
  const width = Math.min(Math.max(0, Math.round(finiteNumber(rect.width, CHAT_FLOAT_WIDTH_MIN))), maxWidth)
  const height = Math.min(Math.max(0, Math.round(finiteNumber(rect.height, CHAT_FLOAT_HEIGHT_MIN))), maxHeight)
  const maxX = Math.max(marginX, viewport.width - width - marginX)
  const maxY = Math.max(marginY, viewport.height - height - marginY)
  return {
    x: Math.round(clampNumber(finiteNumber(rect.x, marginX), marginX, maxX)),
    y: Math.round(clampNumber(finiteNumber(rect.y, marginY), marginY, maxY)),
    width,
    height,
  }
}

/** Fresh floating window placement: bottom-right, clear of a launcher reserve. */
export function preferredFloatRect(viewport: ChatViewport): ChatFloatRect {
  const availableWidth = Math.max(0, viewport.width - CHAT_VIEWPORT_MARGIN * 2)
  const availableHeight = Math.max(0, viewport.height - CHAT_VIEWPORT_MARGIN * 2)
  const width = Math.min(
    Math.max(CHAT_FLOAT_WIDTH_MIN, Math.round(viewport.width * CHAT_FLOAT_WIDTH_RATIO)),
    CHAT_FLOAT_WIDTH_MAX,
    availableWidth,
  )
  const height = Math.min(
    Math.max(CHAT_FLOAT_HEIGHT_MIN, Math.round(viewport.height * CHAT_FLOAT_HEIGHT_RATIO)),
    CHAT_FLOAT_HEIGHT_MAX,
    Math.max(0, availableHeight - CHAT_FLOAT_BOTTOM_RESERVE),
  )
  return clampFloatRect({
    x: viewport.width - width - CHAT_VIEWPORT_MARGIN,
    y: viewport.height - height - CHAT_VIEWPORT_MARGIN - CHAT_FLOAT_BOTTOM_RESERVE,
    width,
    height,
  }, viewport)
}

/** Normalize page-provided left-dock constraints without inventing a width. */
export function normalizeChatLeftDockOptions(options: ChatLeftDockOptions = {}): ChatLeftDockSettings {
  const width = typeof options.width === 'number' && Number.isFinite(options.width)
    ? Math.round(options.width)
    : undefined
  const requestedMinimum = typeof options.minContentWidth === 'number' && Number.isFinite(options.minContentWidth)
    ? Math.round(options.minContentWidth)
    : CHAT_LEFT_DOCK_CONTENT_MIN_WIDTH
  const minContentWidth = Math.max(CHAT_LEFT_DOCK_CONTENT_FLOOR, requestedMinimum)
  return width === undefined ? { minContentWidth } : { width, minContentWidth }
}

/** Existing right-dock drag bounds, reused by the keyboard resize path. */
export function clampRightDockWidth(width: number, viewportWidth: number): number {
  const raw = finiteNumber(width, CHAT_DOCK_WIDTH_MIN)
  const maximum = Math.max(
    CHAT_DOCK_RESIZE_MIN,
    Math.round(finiteNumber(viewportWidth, DEFAULT_CHAT_VIEWPORT.width) * CHAT_DOCK_RESIZE_MAX_RATIO),
  )
  return clampNumber(Math.round(raw), CHAT_DOCK_RESIZE_MIN, maximum)
}

const UNREQUESTED_LEFT_DOCK: ChatLeftDockResolution = Object.freeze({
  requested: false,
  available: false,
  reason: null,
  left: 0,
  width: 0,
  maxWidth: 0,
  reserve: 0,
})

/**
 * Resolve whether the page-scoped left placement can be used right now.
 *
 * A left dock only becomes real once the running host layout supplied a
 * measured slot. Narrow windows keep their full-screen presentation, and a
 * slot that would squeeze the workbench content below its minimum falls back
 * to the usable right dock with a specific reason for an honest notice.
 */
export function resolveChatLeftDock(state: ChatDockState): ChatLeftDockResolution {
  const arrangement = state.leftDock
  if (arrangement === undefined) return UNREQUESTED_LEFT_DOCK
  const pending: ChatLeftDockResolution = {
    requested: true,
    available: false,
    reason: 'pending',
    left: 0,
    width: 0,
    maxWidth: 0,
    reserve: 0,
  }
  const measure = arrangement.measure
  if (measure.phase === 'pending') return pending
  if (measure.phase === 'unsupported') return { ...pending, reason: 'host-layout' }
  if (isChatNarrow(state.viewport)) return { ...pending, reason: 'narrow' }
  const left = finiteNumber(measure.left, Number.NaN)
  const right = Math.min(finiteNumber(measure.right, Number.NaN), state.viewport.width)
  if (!Number.isFinite(left) || !Number.isFinite(right) || left < 0 || right <= left || left >= state.viewport.width) {
    return { ...pending, reason: 'invalid-bounds' }
  }
  const maxWidth = Math.min(
    CHAT_DOCK_WIDTH_MAX,
    Math.floor(right - left - arrangement.options.minContentWidth),
  )
  if (maxWidth < CHAT_DOCK_WIDTH_MIN) {
    return { ...pending, reason: 'insufficient-space', left: Math.round(left), maxWidth: Math.max(0, maxWidth) }
  }
  const preferred = arrangement.options.width ?? preferredDockWidth(state.viewport)
  const width = clampNumber(Math.round(preferred), CHAT_DOCK_WIDTH_MIN, maxWidth)
  return {
    requested: true,
    available: true,
    reason: null,
    left: Math.round(left),
    width,
    maxWidth,
    reserve: width,
  }
}

/**
 * Enter the page-scoped left-dock arrangement. This never opens, creates, or
 * retargets a Session; it only changes where the already targeted docked
 * occurrence renders while the page stays mounted.
 */
export function requestChatLeftDock(
  state: ChatDockState,
  options: ChatLeftDockOptions = {},
): ChatDockState {
  if (state.mainActive) return state
  const settings = normalizeChatLeftDockOptions(options)
  const current = state.leftDock
  if (current !== undefined) {
    const sameWidth = current.options.width === settings.width
    const sameMinimum = current.options.minContentWidth === settings.minContentWidth
    if (sameWidth && sameMinimum) return state
    return { ...state, leftDock: { ...current, options: settings } }
  }
  return {
    ...state,
    leftDock: {
      options: settings,
      measure: { phase: 'pending' },
      restore: {
        dockWidth: state.dockWidth,
        lastPresentation: state.lastPresentation,
      },
    },
  }
}

function sameLeftDockMeasure(left: ChatLeftDockMeasure, right: ChatLeftDockMeasure): boolean {
  if (left.phase !== right.phase) return false
  if (left.phase === 'ready' && right.phase === 'ready') {
    return left.left === right.left && left.right === right.right
  }
  return true
}

function normalizeLeftDockMeasure(measure: ChatLeftDockMeasure): ChatLeftDockMeasure {
  if (measure.phase === 'pending') return { phase: 'pending' }
  if (measure.phase !== 'ready') return { phase: 'unsupported' }
  const left = Math.round(finiteNumber(measure.left, Number.NaN))
  const right = Math.round(finiteNumber(measure.right, Number.NaN))
  if (!Number.isFinite(left) || !Number.isFinite(right)) return { phase: 'unsupported' }
  return { phase: 'ready', left, right }
}

/** Publish the slot measured from the running workbench layout (no-op without a request). */
export function setChatLeftDockMeasure(
  state: ChatDockState,
  measure: ChatLeftDockMeasure,
): ChatDockState {
  const current = state.leftDock
  if (current === undefined) return state
  const next = normalizeLeftDockMeasure(measure)
  if (sameLeftDockMeasure(current.measure, next)) return state
  return { ...state, leftDock: { ...current, measure: next } }
}

/**
 * Leave the left-dock arrangement: the same occurrence returns to the right
 * dock with its pre-entry width, and a collapsed dock also regains its
 * pre-entry presentation memory. Visibility is never forced open or closed and
 * the targeted Session / draft / attachments are untouched.
 */
export function releaseChatLeftDock(state: ChatDockState): ChatDockState {
  const current = state.leftDock
  if (current === undefined) return state
  const lastPresentation = state.mode === 'closed'
    ? current.restore.lastPresentation
    : state.lastPresentation
  return {
    ...state,
    leftDock: undefined,
    dockWidth: current.restore.dockWidth,
    lastPresentation,
  }
}

/**
 * Resize the currently docked occurrence. A real left placement stays inside
 * the dock bounds and the page's content minimum; otherwise this follows the
 * existing right-dock drag bounds. While a left request is falling back to the
 * right, resizing that visible fallback is remembered by the restore snapshot.
 */
export function resizeChatDock(state: ChatDockState, width: number): ChatDockState {
  if (!Number.isFinite(width)) return state
  const left = resolveChatLeftDock(state)
  if (state.leftDock !== undefined && left.available) {
    const nextWidth = clampNumber(Math.round(width), CHAT_DOCK_WIDTH_MIN, Math.max(CHAT_DOCK_WIDTH_MIN, left.maxWidth))
    if (state.leftDock.options.width === nextWidth) return state
    return {
      ...state,
      leftDock: {
        ...state.leftDock,
        options: { ...state.leftDock.options, width: nextWidth },
      },
    }
  }
  const nextWidth = clampRightDockWidth(width, state.viewport.width)
  if (nextWidth === state.dockWidth && state.leftDock === undefined) return state
  const fallback = state.leftDock
  if (fallback !== undefined && nextWidth === state.dockWidth && fallback.restore.dockWidth === nextWidth) return state
  return {
    ...state,
    dockWidth: nextWidth,
    ...(fallback === undefined
      ? {}
      : { leftDock: { ...fallback, restore: { ...fallback.restore, dockWidth: nextWidth } } }),
  }
}

/**
 * Where the workbench must reserve space for the docked occurrence.
 *
 * A left dock reserves on the content's left and explicitly reserves nothing
 * on the right, so the old right-rail clearance is removed while the dock is
 * left. Floating, full-screen, closed, and main-conversation states reserve
 * nothing.
 */
export function chatDockReservation(state: ChatDockState): ChatDockReservation {
  const geometry = chatPanelGeometry(state)
  const visible = state.mode !== 'closed' && !state.mainActive
  if (!visible || geometry.presentation !== 'dock' || geometry.fullscreen) {
    return { side: 'none', left: 0, right: 0 }
  }
  if (geometry.placement === 'left') {
    return { side: 'left', left: geometry.width, right: 0 }
  }
  return { side: 'right', left: 0, right: geometry.width }
}

export interface CreateChatDockStateOptions {
  readonly viewport?: Partial<ChatViewport>
  readonly mainActive?: boolean
}

/** Fresh hidden container state; no Session is selected until `open()` targets one. */
export function createChatDockState(options: CreateChatDockStateOptions = {}): ChatDockState {
  const viewport = normalizeViewport(
    options.viewport?.width ?? DEFAULT_CHAT_VIEWPORT.width,
    options.viewport?.height ?? DEFAULT_CHAT_VIEWPORT.height,
  )
  return {
    mode: 'closed',
    lastPresentation: 'dock',
    target: undefined,
    float: preferredFloatRect(viewport),
    dockWidth: preferredDockWidth(viewport),
    viewport,
    narrow: isChatNarrow(viewport),
    mainActive: options.mainActive === true,
  }
}

/** Stable identity for one target; used to key retention and remount isolation. */
export function chatTargetKey(target: ChatDockTarget): string {
  if (target.kind === 'subagent') {
    return `subagent:${target.parentSessionId}:${target.childSessionId}:${target.subagentMode}`
  }
  return `session:${target.sessionId}`
}

function nonEmptyLabel(label: unknown): string | undefined {
  if (typeof label !== 'string') return undefined
  const trimmed = label.trim()
  return trimmed.length > 0 ? trimmed.slice(0, 120) : undefined
}

function nonEmptyId(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

/**
 * Normalize caller input to one explicit target without ever choosing a recent
 * or fallback Session. Invalid input returns `undefined` instead of retargeting.
 */
export function normalizeChatDockTarget(input: ChatDockTargetInput | undefined): ChatDockTarget | undefined {
  if (input === undefined || input === null) return undefined
  if (typeof input === 'string') {
    const sessionId = nonEmptyId(input)
    return sessionId === undefined ? undefined : { kind: 'session', sessionId }
  }
  if (typeof input !== 'object') return undefined
  const value = input as Record<string, unknown>
  const label = nonEmptyLabel(value.label)
  if (value.kind === 'subagent' || ('parentSessionId' in value && 'childSessionId' in value && value.kind !== 'session')) {
    const parentSessionId = nonEmptyId(value.parentSessionId)
    const childSessionId = nonEmptyId(value.childSessionId)
    if (parentSessionId === undefined || childSessionId === undefined) return undefined
    const rawMode = value.kind === 'subagent' ? value.subagentMode : value.mode
    const subagentMode: ChatDockSubagentMode = rawMode === 'one-shot' || rawMode === 'continuable'
      ? rawMode
      : rawMode === 'unknown' ? 'unknown' : 'unknown'
    return {
      kind: 'subagent',
      parentSessionId,
      childSessionId,
      subagentMode,
      ...(label === undefined ? {} : { label }),
    }
  }
  const sessionId = nonEmptyId(value.sessionId)
  if (sessionId === undefined) return undefined
  return { kind: 'session', sessionId, ...(label === undefined ? {} : { label }) }
}

/** Open or retarget the one local container. Dock/float changes never touch content identity. */
export function openChatDock(state: ChatDockState, options: OpenChatDockOptions = {}): ChatDockState {
  const presentation = options.presentation
    ?? (state.mode === 'closed' ? state.lastPresentation : state.mode)
  const target = options.target ?? state.target
  return {
    ...state,
    mode: presentation,
    lastPresentation: presentation,
    target,
  }
}

/** Collapse only; keep the retained target so the official subtree, draft, and focus survive. */
export function closeChatDock(state: ChatDockState): ChatDockState {
  if (state.mode === 'closed') return state
  return { ...state, mode: 'closed' }
}

/** Switch between right-rail and floating presentations. */
export function setChatDockPresentation(
  state: ChatDockState,
  presentation: ChatDockPresentation,
): ChatDockState {
  if (presentation !== 'dock' && presentation !== 'float') return state
  if (state.lastPresentation === presentation && (state.mode === 'closed' || state.mode === presentation)) {
    return state
  }
  return {
    ...state,
    lastPresentation: presentation,
    mode: state.mode === 'closed' ? 'closed' : presentation,
  }
}

/** Move the floating window while clamping every edge inside the viewport. */
export function moveChatFloat(state: ChatDockState, x: number, y: number): ChatDockState {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return state
  const next = clampFloatRect({ ...state.float, x, y }, state.viewport)
  if (next.x === state.float.x && next.y === state.float.y) return state
  return { ...state, float: next }
}

export function moveChatFloatBy(state: ChatDockState, dx: number, dy: number): ChatDockState {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) return state
  return moveChatFloat(state, state.float.x + dx, state.float.y + dy)
}

/** Keep geometry responsive: narrow screens become full-screen; floats re-clamp. */
export function setChatDockViewport(state: ChatDockState, width: number, height: number): ChatDockState {
  const viewport = normalizeViewport(width, height)
  if (viewport.width === state.viewport.width && viewport.height === state.viewport.height) return state
  const preferred = preferredFloatRect(viewport)
  const float = clampFloatRect({
    x: state.float.x,
    y: state.float.y,
    width: preferred.width,
    height: preferred.height,
  }, viewport)
  const dockWidth = preferredDockWidth(viewport)
  const narrow = isChatNarrow(viewport)
  return { ...state, viewport, float, dockWidth, narrow }
}

/**
 * The official main Conversation and this embedded occurrence must never own
 * the same Session composer at the same time. Entering the main Conversation
 * settles the dock closed, releases its target, and never auto-reopens.
 */
export function settleChatDockForMain(state: ChatDockState, mainActive: boolean): ChatDockState {
  if (!mainActive) {
    if (!state.mainActive) return state
    return { ...state, mainActive: false }
  }
  if (
    state.mainActive
    && state.mode === 'closed'
    && state.target === undefined
    && state.leftDock === undefined
  ) return state
  return {
    ...state,
    mainActive: true,
    mode: 'closed',
    target: undefined,
    leftDock: undefined,
  }
}

/** Resolve the outer geometry at the current viewport/state. */
export function chatPanelGeometry(state: ChatDockState): ChatPanelGeometry {
  const presentation = state.mode === 'closed' ? state.lastPresentation : state.mode
  const left = resolveChatLeftDock(state)
  const placement: ChatDockPlacement = presentation === 'float'
    ? 'float'
    : left.available ? 'left' : 'right'
  if (state.narrow) {
    return {
      presentation,
      placement,
      fullscreen: true,
      width: state.viewport.width,
      height: state.viewport.height,
      x: 0,
      y: 0,
    }
  }
  if (presentation === 'dock') {
    if (left.available) {
      return {
        presentation,
        placement,
        fullscreen: false,
        width: left.width,
        height: state.viewport.height,
        x: left.left,
        y: 0,
      }
    }
    return {
      presentation,
      placement,
      fullscreen: false,
      width: state.dockWidth,
      height: state.viewport.height,
      x: Math.max(0, state.viewport.width - state.dockWidth),
      y: 0,
    }
  }
  return {
    presentation,
    placement,
    fullscreen: false,
    width: state.float.width,
    height: state.float.height,
    x: state.float.x,
    y: state.float.y,
  }
}

export interface ChatEscapeInput {
  readonly key: string
  readonly defaultPrevented?: boolean
  readonly isComposing?: boolean
  /** True while focus is inside the official Conversation subtree (composer/transcript/menus). */
  readonly insideOfficialConversation?: boolean
}

export type ChatEscapeDecision = 'ignore' | 'close'

/**
 * Escape closes the container only from the plugin-owned chrome. Inside the
 * official Conversation content it is left alone so the official Esc-Esc stop
 * sequence, menu dismissal, and IME composition keep their own meaning.
 */
export function decideChatEscape(input: ChatEscapeInput): ChatEscapeDecision {
  if (input.key !== 'Escape') return 'ignore'
  if (input.defaultPrevented === true || input.isComposing === true) return 'ignore'
  if (input.insideOfficialConversation === true) return 'ignore'
  return 'close'
}
