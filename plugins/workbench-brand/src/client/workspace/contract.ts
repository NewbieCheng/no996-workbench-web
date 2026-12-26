/**
 * Public contracts for the native right-sidebar artwork tab.
 *
 * This directory is a standalone adapter: it does not import the workbench
 * entry, a renderer, or DSH runtime code. The structural interfaces below
 * intentionally mirror the public DSH contracts (`sidebarRight`,
 * `sidebarRightTabs`, `uiWorkspace.openSession`, and the right-sidebar slot
 * props) without taking a build-time dependency on their package internals.
 */

export const NATIVE_WORKSPACE_TAB_ID = '@no996/workbench-brand/native-workspace-tab'
export const NATIVE_WORKSPACE_TAB_KIND = 'no996.workspace.artifact'
export const NATIVE_WORKSPACE_PARAMS_SCHEMA = 'no996.workspace-tab.v1'
export const NATIVE_WORKSPACE_SCENE_SCHEMA = 'no996.work-scene.v1'
export const NATIVE_WORKSPACE_DEFAULT_TITLE = '作品'
export const NATIVE_WORKSPACE_SESSION_TIMEOUT_MS = 2000

/** A caller-verified work-to-session binding. `revision` is the work revision, not a navigation hint. */
export interface WorkTabBinding {
  readonly sessionId: string
  readonly workId: string
  /** The Host session-binding version. */
  readonly bindingVersion: number
  /** The work content revision shown by this tab. */
  readonly revision: number
  /** Optional business scope (for example a page or project namespace). */
  readonly scope?: string
}

/** Controlled navigation parameters carried by `openTab(kind, { params })`. Hints only; never persistence. */
export interface WorkTabParams {
  readonly schema: typeof NATIVE_WORKSPACE_PARAMS_SCHEMA
  readonly sessionId: string
  readonly workId: string
  readonly bindingVersion: number
  readonly revision: number
  readonly scope?: string
  readonly title?: string
}

/** The explicit control-room conversation to switch to. */
export interface ControlTarget {
  readonly sessionId: string
  readonly scope?: string
  readonly bindingVersion?: number
}

export interface WorkSceneLayout {
  readonly expanded: boolean
  readonly fullscreen: boolean
  readonly paneId: string | null
  readonly tabId: string | null
}

export interface WorkSceneScroll {
  readonly x: number
  readonly y: number
}

/** Caller-owned local scene hints captured immediately before leaving the work conversation. */
export interface WorkSceneCapture {
  readonly sourcePage?: string | null
  readonly selectionDraftKey?: string | null
  readonly scroll?: WorkSceneScroll | null
  readonly focus?: string | null
  readonly layout?: {
    readonly expanded?: boolean
    readonly fullscreen?: boolean
    readonly paneId?: string | null
    readonly tabId?: string | null
  }
}

/** Immutable, in-memory snapshot. It is never written to storage or `openContent`. */
export interface WorkScene {
  readonly schema: typeof NATIVE_WORKSPACE_SCENE_SCHEMA
  readonly savedAt: number
  readonly binding: WorkTabBinding
  readonly control: ControlTarget
  readonly sourcePage: string | null
  readonly selectionDraftKey: string | null
  readonly scroll: WorkSceneScroll | null
  readonly focus: string | null
  readonly layout: WorkSceneLayout
}

/* -------------------------------------------------------------------------- */
/* Structural mirrors of the official DSH services                            */
/* -------------------------------------------------------------------------- */

export interface ObservableLike<T> {
  getSnapshot(): T
  subscribe?(listener: () => void): (() => void) | void
}

export interface SidebarRightTabRecord {
  readonly id: string
  readonly kind: string
  readonly contentId: string
  readonly title: string
}

export interface SidebarRightOpenTab {
  readonly sessionId: string
  readonly tabId: string
  readonly kind: string
  readonly contentId: string
}

export interface SidebarRightOpenTabOptions {
  readonly paneId?: string
  readonly preferNewPane?: boolean
  readonly revealIfOpened?: boolean
  readonly replaceTab?: string
  readonly params?: unknown
}

/** The subset of `ISidebarRight` this adapter reads or calls. */
export interface SidebarRightServiceLike {
  readonly mounted?: ObservableLike<string | undefined>
  readonly openTabs?: ObservableLike<readonly SidebarRightOpenTab[]>
  openTab?(kind: string, options?: SidebarRightOpenTabOptions): void
  focus?(tabId: string): void
  close?(tabId: string): void
  hide?(tabId: string): void
  active?(): SidebarRightTabRecord | undefined
  isExpanded?(): boolean
  toggleExpanded?(): void
  isFullscreen?(): boolean
  enterFullscreen?(): void
  exitFullscreen?(): void
}

export interface SidebarRightTabDefinitionLike {
  readonly id: string
  readonly kind: string
  readonly title: (address: string) => string
  readonly keepMounted?: boolean
  readonly multiple?: boolean
}

/** The subset of `ctx.sidebarRightTabs` this adapter registers against. */
export interface SidebarRightTabsRegistryLike {
  register(definition: SidebarRightTabDefinitionLike): (() => void) | void
}

/** Public native session navigation: `uiWorkspace.openSession(sessionId)`. */
export interface SessionNavigationPort {
  openSession(sessionId: string): void
  /** Optional live availability probe for lazy context resolution. */
  isAvailable?(): boolean
}

export interface AbortSignalLike {
  readonly aborted: boolean
}

/** Live information supplied by the official `useTabInfo` slot hook (the fields we consume). */
export interface NativeWorkTabInfo {
  readonly sidebar: { readonly expanded: boolean; readonly fullscreen: boolean }
  readonly panel: { readonly id: string; readonly isFloating: boolean }
  readonly tab: {
    readonly id: string
    readonly kind: string
    readonly contentId: string
    readonly title?: string
    readonly visible: boolean
    readonly navigation: { readonly address: string; readonly params: unknown; readonly revision: number }
    readonly signal?: AbortSignalLike
  }
}

/* -------------------------------------------------------------------------- */
/* Capabilities and observations                                              */
/* -------------------------------------------------------------------------- */

export type NativeWorkspaceCapability =
  | 'sidebar-right'
  | 'open-tab'
  | 'open-tabs-inventory'
  | 'mounted'
  | 'mounted-subscription'
  | 'tab-registration'
  | 'expansion'
  | 'fullscreen'
  | 'session-navigation'

export interface NativeWorkspaceCapabilities {
  readonly sidebarRight: boolean
  readonly openTab: boolean
  readonly openTabsInventory: boolean
  readonly mounted: boolean
  readonly mountedSubscription: boolean
  readonly tabRegistration: boolean
  readonly expansion: boolean
  readonly fullscreen: boolean
  readonly sessionNavigation: boolean
  readonly canOpen: boolean
  readonly canExpand: boolean
  readonly missing: readonly NativeWorkspaceCapability[]
}

export interface NativeWorkspaceCapabilitySources {
  readonly service?: SidebarRightServiceLike | null
  readonly navigation?: SessionNavigationPort | null
  readonly tabTypeRegistered?: boolean
  readonly tabBodyRegistered?: boolean
}

/** A parsed `sidebar.right.pane.tab` declaration (not a persisted work record). */
export interface WorkTabDeclaration {
  readonly sessionId: string
  readonly workId: string
  readonly bindingVersion: number
  readonly revision: number
  readonly scope?: string
}

/** Parsed `tabInfo` from one live tab body. */
export interface WorkTabObservation {
  readonly sessionId: string
  readonly tabId: string
  readonly paneId: string
  readonly isFloating: boolean
  readonly kind: string
  readonly contentId: string
  readonly visible: boolean
  readonly expanded: boolean
  readonly fullscreen: boolean
  readonly alive: boolean
  readonly address: string
  readonly navigationRevision: number
  readonly params: WorkTabParams
  readonly observedAt: number
}

export type WorkTabVerificationReason =
  | 'no-observation'
  | 'session-mismatch'
  | 'kind-mismatch'
  | 'work-mismatch'
  | 'binding-version-mismatch'
  | 'revision-mismatch'
  | 'scope-mismatch'
  | 'tab-closed'
  | 'not-in-inventory'

export interface WorkTabVerification {
  readonly status: 'pending' | 'confirmed' | 'stale' | 'closed'
  readonly verified: boolean
  readonly reason: WorkTabVerificationReason | null
  readonly sessionId: string
  readonly tabId: string | null
  readonly visible: boolean
  readonly navigationRevision: number | null
  readonly observation: WorkTabObservation | null
}

export interface WorkTabView {
  readonly ok: true
  readonly params: WorkTabParams
  readonly binding: WorkTabBinding
  readonly title: string
  readonly visible: boolean
  readonly paneId: string
  readonly isFloating: boolean
}

export type WorkTabViewFailureReason = 'invalid-binding' | 'session-mismatch' | 'wrong-kind'

export interface WorkTabViewFailure {
  readonly ok: false
  readonly reason: WorkTabViewFailureReason
  readonly message: string
}

/* -------------------------------------------------------------------------- */
/* Result contracts                                                           */
/* -------------------------------------------------------------------------- */

export type NativeWorkspaceFailureStatus = 'unsupported' | 'rejected' | 'stale' | 'failed'

export type NativeWorkspaceFailureCode =
  | 'invalid-session'
  | 'invalid-work'
  | 'invalid-binding-version'
  | 'invalid-revision'
  | 'invalid-scope'
  | 'invalid-control-session'
  | 'invalid-control-binding-version'
  | 'invalid-scene'
  | 'invalid-context'
  | 'invalid-tab-id'
  | 'session-mismatch'
  | 'same-session'
  | 'scene-mismatch'
  | 'control-session-changed'
  | 'no-sidebar'
  | 'missing-open-tab'
  | 'tab-not-registered'
  | 'missing-mount'
  | 'missing-mount-subscription'
  | 'missing-session-navigation'
  | 'missing-expansion'
  | 'mount-read-failed'
  | 'no-mounted-session'
  | 'session-not-mounted'
  | 'work-session-not-mounted'
  | 'no-return-scene'
  | 'disposed'
  | 'superseded'
  | 'binding-mismatch'
  | 'tab-closed'
  | 'navigation-failed'
  | 'open-failed'
  | 'toggle-failed'
  | 'session-not-confirmed'
  | 'toggle-not-confirmed'
  | 'restore-failed'

export type NativeWorkspaceFallbackAction =
  | 'keep-current-view'
  | 'open-original-session'
  | 'return-to-work'
  | 'use-native-sidebar-controls'
  | 'open-work-from-history'

export interface NativeWorkspaceFallback {
  readonly kind: 'keep-current' | 'manual' | 'original-session'
  readonly actions: readonly NativeWorkspaceFallbackAction[]
  readonly message: string
}

/** Typed failure; `status: 'unsupported'` means a required public API is absent. */
export interface NativeWorkspaceFailure {
  readonly ok: false
  readonly status: NativeWorkspaceFailureStatus
  readonly code: NativeWorkspaceFailureCode
  readonly message: string
  readonly capability: NativeWorkspaceCapability | null
  readonly fallback: NativeWorkspaceFallback
}

export interface OpenWorkTabSuccess {
  readonly ok: true
  readonly status: 'opened' | 'reused'
  readonly disposition: 'opened' | 'reused'
  /** Confirmed only after a live `tabInfo` read-back; a bare `openTab` call stays `pending`. */
  readonly verification: 'confirmed' | 'pending'
  readonly sessionId: string
  readonly workId: string
  readonly bindingVersion: number
  readonly revision: number
  readonly binding: WorkTabBinding
  readonly tabId: string | null
  readonly via: 'open-tab' | 'focus'
  readonly navigationRevision: number | null
  readonly visible: boolean | null
}

export type OpenWorkTabResult = OpenWorkTabSuccess | NativeWorkspaceFailure

export interface WorkspaceExpansionContext {
  readonly sessionId?: string
  readonly tabId?: string
  readonly binding?: WorkTabBinding
}

export interface ExpandResultSuccess {
  readonly ok: true
  readonly status: 'expanded' | 'collapsed' | 'unchanged'
  readonly expanded: boolean
  readonly changed: boolean
  readonly sessionId: string
  readonly matchedTabId: string | null
}

export type ExpandResult = ExpandResultSuccess | NativeWorkspaceFailure

export interface SwitchToControlInput {
  readonly binding: WorkTabBinding
  readonly control: ControlTarget
  readonly scene?: WorkSceneCapture
}

export interface SwitchToControlSuccess {
  readonly ok: true
  readonly status: 'switched'
  readonly fromSessionId: string
  readonly controlSessionId: string
  readonly control: ControlTarget
  readonly scene: WorkScene
  readonly returnDepth: number
  readonly verification: 'confirmed' | 'unconfirmed'
}

export type SwitchToControlResult = SwitchToControlSuccess | NativeWorkspaceFailure

export interface ReturnToWorkOptions {
  /** Optional fresher binding for the same work. It may advance `revision`/`bindingVersion`, never change identity. */
  readonly binding?: WorkTabBinding
  /** When supplied, the currently mounted session must still be this control session. */
  readonly expectedControlSessionId?: string
  /** Called once after the work tab was requested again and before this method resolves. */
  readonly restoreScene?: (scene: WorkScene) => void
}

export interface ReturnToWorkRestoration {
  readonly layout: 'restored' | 'partial' | 'unsupported'
  readonly missing: readonly ('expansion' | 'fullscreen')[]
  readonly caller: 'not-provided' | 'applied' | 'failed'
}

export interface ReturnToWorkSuccess {
  readonly ok: true
  readonly status: 'returned'
  readonly sessionId: string
  readonly binding: WorkTabBinding
  readonly open: OpenWorkTabSuccess
  readonly scene: WorkScene
  readonly returnDepth: number
  readonly restoration: ReturnToWorkRestoration
}

export type ReturnToWorkResult = ReturnToWorkSuccess | NativeWorkspaceFailure

export interface NativeWorkspaceSnapshot {
  readonly role: 'unknown' | 'work' | 'control'
  readonly activeWork: WorkTabBinding | null
  readonly controlSessionId: string | null
  readonly returnDepth: number
  readonly pendingScene: WorkScene | null
}

export const NATIVE_WORKSPACE_API_GAPS = Object.freeze([
  'sidebarRight exposes isExpanded()/toggleExpanded() only: no explicit setExpanded(boolean), so desired-state changes are read-then-toggle.',
  'sidebarRight.openTabs exposes membership metadata only: no params/revision/pane lookup by work binding outside a mounted tab body.',
  'openTab is a page open: it deduplicates within one pane and does not guarantee reuse across split/floating panes.',
  'uiWorkspace.openSession is synchronous and returns void: mounted confirmation requires observing sidebarRight.mounted with a bounded wait.',
  'Native tabs are isolated per conversation: the control conversation cannot inherit the work tab; this adapter never opens a read-only projection.',
  'There is no public API to restore DOM scroll/focus or draft contents: the caller supplies a JSON-safe scene capture and restores business state itself.'
]) as readonly string[]
