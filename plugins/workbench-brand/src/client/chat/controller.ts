/**
 * Controller for the native AI chat container.
 *
 * It owns only container state and official navigation/retention calls:
 * - targets the official main-view Session by default (or an explicit target);
 * - moves between the right rail, a page-scoped left slot, and the floating
 *   window without remounting content;
 * - restores the official main Conversation (`layout.selectPanel(null)`);
 * - collapses when the official main Conversation takes over so one Session
 *   never has two editable composers;
 * - releases its subscription/state on dispose.
 *
 * It never sends messages, opens a second transport, or touches Session draft
 * storage; the official Conversation/InputHub remain the single owner.
 */
import type { SessionReference } from '@deepseek-ai/dsh-api-session-controller/client'
import {
  chatTargetKey,
  closeChatDock,
  createChatDockState,
  moveChatFloat,
  moveChatFloatBy,
  normalizeChatDockTarget,
  normalizeViewport,
  openChatDock,
  releaseChatLeftDock,
  requestChatLeftDock,
  resizeChatDock,
  setChatDockPresentation,
  setChatLeftDockMeasure,
  setChatDockViewport,
  settleChatDockForMain,
  type ChatLeftDockMeasure,
  type ChatLeftDockOptions,
  type ChatDockPresentation,
  type ChatDockState,
  type ChatDockTarget,
  type ChatDockTargetInput,
  type ChatViewport,
} from './state.ts'

declare module '@deepseek-ai/dsh-api-session-controller/client' {
  interface SessionReferenceSourceMap {
    /** Workbench chat dock keeps the targeted Session alive while its container exists. */
    no996ChatDock: unknown
  }
}

/** Minimal official Session Controller face used by the dock controller. */
export interface ChatDockSessions {
  readonly list: {
    getSnapshot(): {
      readonly byId: Readonly<Record<string, {
        readonly id: string
        readonly retainedBy?: Readonly<Record<string, number>>
      }>>
    }
  }
  retain(target: unknown, options: {
    readonly source: 'no996ChatDock'
    readonly facets: { readonly conversation: true }
  }): SessionReference
  subagentAddress?(id: string): unknown
}

/** Minimal official layout face used by the dock controller. */
export interface ChatDockLayout {
  readonly panelInfo: {
    getSnapshot(): { readonly activePanelId: string | null }
    subscribe(listener: () => void): () => void
  }
  selectPanel(id: string | null): void
}

/** Minimal official Workspace navigation face used by the dock controller. */
export interface ChatDockWorkspace {
  openSession(target: unknown): void
}

export interface ChatDockControllerDeps {
  readonly sessions: ChatDockSessions
  readonly layout: ChatDockLayout
  readonly uiWorkspace: ChatDockWorkspace
  readonly initialViewport?: Partial<ChatViewport>
  readonly getActiveElement?: () => unknown
}

/** Public handle returned to the shell/home integrator. */
export interface NativeChatDockHandle {
  open(options?: NativeChatOpenOptions): void
  close(): void
  toggle(options?: NativeChatOpenOptions): void
  setPresentation(presentation: ChatDockPresentation): void
  /**
   * Enter the page-scoped left-dock arrangement. Never opens, creates, or
   * retargets a Session; it only changes where the docked occurrence renders.
   */
  requestLeftDock(options?: ChatLeftDockOptions): void
  /** Leave the page-scoped left-dock arrangement and restore the prior dock geometry. */
  releaseLeftDock(): void
  restoreMain(): void
  getSnapshot(): ChatDockState
  subscribe(listener: () => void): () => void
  dispose(): void
}

export interface NativeChatOpenOptions {
  /** Preferred local presentation; omitted keeps the current/last dock/float choice. */
  readonly presentation?: ChatDockPresentation
  /**
   * Explicit Session target. Omitted resolves the official main-view Session;
   * if none exists the controller opens the official main Conversation's new
   * Session entry instead of guessing a recent Session.
   */
  readonly target?: ChatDockTargetInput
  /** Optional recipient label rendered in container chrome only. */
  readonly label?: string
  /** Element to receive focus when the container is collapsed (usually the launcher). */
  readonly opener?: unknown
}

function isElementLike(value: unknown): value is HTMLElement {
  return value !== null
    && typeof value === 'object'
    && typeof (value as { focus?: unknown }).focus === 'function'
}

function subagentAddressOf(value: unknown): {
  parentSessionId: string
  childSessionId: string
  subagentMode: 'one-shot' | 'continuable' | 'unknown'
} | undefined {
  if (value === null || typeof value !== 'object') return undefined
  const record = value as Record<string, unknown>
  if (typeof record.parentSessionId !== 'string' || typeof record.childSessionId !== 'string') return undefined
  if (record.parentSessionId.length === 0 || record.childSessionId.length === 0) return undefined
  const mode = record.mode === 'one-shot' || record.mode === 'continuable' ? record.mode : 'unknown'
  return {
    parentSessionId: record.parentSessionId,
    childSessionId: record.childSessionId,
    subagentMode: mode,
  }
}

/** Convert our normalized target into the official `SessionTarget` union. */
export function toOfficialSessionTarget(target: ChatDockTarget): unknown {
  if (target.kind === 'subagent') {
    return {
      parentSessionId: target.parentSessionId,
      childSessionId: target.childSessionId,
      mode: target.subagentMode,
    }
  }
  return target.sessionId
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error ?? '未知错误')
}

/** Read the browser viewport when available; fall back to the SSR default. */
export function readChatViewport(): ChatViewport {
  if (typeof window === 'undefined') return normalizeViewport(1440, 900)
  return normalizeViewport(window.innerWidth, window.innerHeight)
}

export class NativeChatDockController implements NativeChatDockHandle {
  private state: ChatDockState
  private readonly listeners = new Set<() => void>()
  private readonly deps: ChatDockControllerDeps
  private detachLayout: (() => void) | undefined
  private opener: HTMLElement | null = null
  private disposed = false

  constructor(deps: ChatDockControllerDeps) {
    this.deps = deps
    let mainActive = false
    try {
      mainActive = deps.layout.panelInfo.getSnapshot().activePanelId === null
    } catch {
      mainActive = false
    }
    this.state = createChatDockState({
      viewport: deps.initialViewport ?? readChatViewport(),
      mainActive,
    })
  }

  open = (options: NativeChatOpenOptions = {}): void => {
    if (this.disposed) return
    this.syncMainState()
    const state = this.state
    if (state.mainActive) {
      // The official main Conversation already owns the Session composer.
      return
    }

    const explicit = options.target === undefined ? undefined : normalizeChatDockTarget(options.target)
    if (options.target !== undefined && explicit === undefined) {
      // Never silently fall back to another recipient when the requested target is malformed.
      return
    }
    let target: ChatDockTarget | undefined
    if (explicit === undefined) {
      target = this.resolveMainTarget()
    } else {
      const label = explicit.label
        ?? (typeof options.label === 'string' && options.label.trim().length > 0
          ? options.label.trim().slice(0, 120)
          : undefined)
      target = label === undefined ? explicit : { ...explicit, label }
    }

    if (explicit === undefined && target === undefined) {
      // No active Session: route to the official main Conversation's new-Session entry.
      if (state.mode !== 'closed' || state.target !== undefined) {
        this.setState({ ...state, mode: 'closed', target: undefined })
      }
      this.deps.layout.selectPanel(null)
      return
    }
    if (target === undefined) return

    if (state.mode === 'closed') {
      const candidate = isElementLike(options.opener) ? options.opener : this.activeElement()
      if (isElementLike(candidate)) this.opener = candidate
    } else if (isElementLike(options.opener)) {
      this.opener = options.opener
    }

    const next = openChatDock(state, {
      ...(options.presentation === undefined ? {} : { presentation: options.presentation }),
      target,
    })
    this.setState(next)
  }

  close = (): void => {
    if (this.disposed) return
    this.setState(closeChatDock(this.state))
  }

  toggle = (options: NativeChatOpenOptions = {}): void => {
    if (this.disposed) return
    if (this.state.mode === 'closed') this.open(options)
    else this.close()
  }

  setPresentation = (presentation: ChatDockPresentation): void => {
    if (this.disposed) return
    if (presentation !== 'dock' && presentation !== 'float') return
    this.setState(setChatDockPresentation(this.state, presentation))
  }

  requestLeftDock = (options: ChatLeftDockOptions = {}): void => {
    if (this.disposed) return
    this.setState(requestChatLeftDock(this.state, options))
  }

  releaseLeftDock = (): void => {
    if (this.disposed) return
    this.setState(releaseChatLeftDock(this.state))
  }

  restoreMain = (): void => {
    if (this.disposed) return
    const saved = this.state
    const target = saved.target ?? this.resolveMainTarget()
    this.setState(settleChatDockForMain(saved, true))
    try {
      if (target !== undefined) this.deps.uiWorkspace.openSession(toOfficialSessionTarget(target))
      else this.deps.layout.selectPanel(null)
    } catch (error) {
      this.setState(saved)
      throw error
    }
  }

  getSnapshot = (): ChatDockState => this.state

  subscribe = (listener: () => void): (() => void) => {
    if (this.disposed) return () => {}
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  dispose = (): void => {
    if (this.disposed) return
    this.disposed = true
    this.detachLayout?.()
    this.detachLayout = undefined
    this.listeners.clear()
    this.opener = null
  }

  // ---- internal face for the registered overlay component ----

  /** Subscribe to the official layout; returns a disposer. Idempotent. */
  attach = (): (() => void) => {
    if (this.detachLayout !== undefined) return this.detachLayout
    if (this.disposed) return () => {}
    try {
      this.syncMainState()
      const unsubscribe = this.deps.layout.panelInfo.subscribe(() => { this.syncMainState() })
      const detach = (): void => {
        if (this.detachLayout !== detach) return
        this.detachLayout = undefined
        try { unsubscribe() } catch { /* already disposed */ }
      }
      this.detachLayout = detach
      return detach
    } catch {
      return () => {}
    }
  }

  /** Keep viewport geometry in sync with the browser window. */
  syncViewport = (width: number, height: number): void => {
    if (this.disposed) return
    this.setState(setChatDockViewport(this.state, width, height))
  }

  /** Move the floating window by a delta; bounds clamp inside the viewport. */
  moveFloatBy = (dx: number, dy: number): void => {
    if (this.disposed) return
    this.setState(moveChatFloatBy(this.state, dx, dy))
  }

  /** Move the floating window to an absolute viewport position. */
  moveFloatTo = (x: number, y: number): void => {
    if (this.disposed) return
    this.setState(moveChatFloat(this.state, x, y))
  }

  /** Publish the left-dock slot measured from the running workbench layout. */
  setLeftDockMeasure = (measure: ChatLeftDockMeasure): void => {
    if (this.disposed) return
    this.setState(setChatLeftDockMeasure(this.state, measure))
  }

  /** Resize the docked occurrence inside its current placement's bounds. */
  resizeDock = (width: number): void => {
    if (this.disposed) return
    this.setState(resizeChatDock(this.state, width))
  }

  /** Retain the target Session through the official Controller; overlay releases it. */
  retainTarget = (target: ChatDockTarget): SessionReference => {
    return this.deps.sessions.retain(toOfficialSessionTarget(target), {
      source: 'no996ChatDock',
      facets: { conversation: true },
    })
  }

  /** The element that opened the container, captured for focus restoration. */
  getOpener = (): HTMLElement | null => this.opener

  // ---- internals ----

  private activeElement(): HTMLElement | null {
    try {
      const value = this.deps.getActiveElement?.()
      if (isElementLike(value)) return value
    } catch { /* ignored */ }
    if (typeof document !== 'undefined' && isElementLike(document.activeElement)) {
      return document.activeElement
    }
    return null
  }

  private resolveMainTarget(): ChatDockTarget | undefined {
    try {
      const byId = this.deps.sessions.list.getSnapshot().byId
      const main = Object.values(byId).find(row => (row.retainedBy?.mainView ?? 0) > 0)
      if (main === undefined) return undefined
      let address: unknown
      if (typeof this.deps.sessions.subagentAddress === 'function') {
        try { address = this.deps.sessions.subagentAddress(main.id) } catch { address = undefined }
      }
      const parsed = subagentAddressOf(address)
      if (parsed !== undefined) {
        return {
          kind: 'subagent',
          parentSessionId: parsed.parentSessionId,
          childSessionId: parsed.childSessionId,
          subagentMode: parsed.subagentMode,
        }
      }
      return { kind: 'session', sessionId: main.id }
    } catch {
      return undefined
    }
  }

  private syncMainState(): void {
    if (this.disposed) return
    let active: boolean
    try {
      active = this.deps.layout.panelInfo.getSnapshot().activePanelId === null
    } catch {
      return
    }
    const next = settleChatDockForMain(this.state, active)
    if (next !== this.state) this.setState(next)
  }

  private setState(next: ChatDockState): void {
    if (this.disposed || next === this.state) return
    this.state = next
    for (const listener of [...this.listeners]) {
      try {
        listener()
      } catch (error) {
        console.error('[no996-chat] state listener failed:', errorText(error))
      }
    }
  }
}

/** Target key re-exported for overlay tests without importing React. */
export { chatTargetKey }
