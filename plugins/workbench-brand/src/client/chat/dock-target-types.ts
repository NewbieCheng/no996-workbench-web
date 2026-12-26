/**
 * P2-08 shared contracts: 06 session uses, dock scopes, bindings, decisions,
 * pin snapshots, cache-key inputs, work tickets and intent state shapes.
 * Types and constants only; no runtime logic.
 */

/** 06 session uses, mirrored from server/workbench-v2/sessions.ts without importing it. */
export const DOCK_SESSION_USES = ['space-lead', 'project-lead', 'member', 'page-run', 'ordinary'] as const
export type DockSessionUse = (typeof DOCK_SESSION_USES)[number]

/** 06 verification states, mirrored from server/workbench-v2/sessions.ts. */
export const DOCK_SESSION_VERIFICATIONS = ['verified', 'pending', 'missing', 'archived', 'denied', 'offline', 'unknown'] as const
export type DockSessionVerification = (typeof DOCK_SESSION_VERIFICATIONS)[number]

/** Uses that can own a business dock binding slot. `member` is addressed explicitly. */
export type DockBusinessUse = 'space-lead' | 'project-lead' | 'page-run'

/** The business location currently displayed by the UI. */
export interface DockScope {
  readonly spaceId: string; readonly projectId?: string | null; readonly pageId?: string | null
  readonly documentId?: string | null
  /** Version of the document currently displayed; used for pin drift notices. */
  readonly documentVersion?: string | null
}

/** One 06 session-binding record as re-read from the Host (chat bodies are never stored here). */
export interface DockSessionBinding {
  readonly spaceId: string; readonly sessionId: string; readonly use: DockSessionUse
  readonly projectId?: string | null; readonly pageId?: string | null; readonly documentId?: string | null
  readonly workspaceId?: string | null; readonly parentSessionId?: string | null; readonly rootSessionId?: string | null
  readonly nativeTaskId?: string | null; readonly nativeTurnId?: string | null
  /** Member identity for `use === 'member'`. */
  readonly memberId?: string | null
  /** Display-only label; never used for identity or matching. */
  readonly label?: string | null
  /** True when the Host marked this record as the slot's active binding. */
  readonly active?: boolean
  readonly bindingVersion: number; readonly verification: DockSessionVerification; readonly status: string
}

/** The 06 active-binding slot identity: use + project/page/document (space-lead ignores the rest). */
export interface DockBindingSlot {
  readonly use: DockSessionUse; readonly projectId: string | null; readonly pageId: string | null; readonly documentId: string | null
}

export interface DockPermissionVerdict { readonly allowed: boolean; readonly reason?: string }
export type DockPermissionResult = boolean | DockPermissionVerdict
export type DockPermissionCheck = DockPermissionResult | ((binding: DockSessionBinding) => DockPermissionResult)

/** Freshly re-read Host facts for the current space. */
export interface DockTargetSources {
  readonly bindings: readonly DockSessionBinding[]
  readonly permission: DockPermissionCheck
  /** Native ordinary branch only: session retained by the official main view. */
  readonly nativeMainSessionId?: string | null
  /** Native ordinary branch only: current-space sessions in native list order. */
  readonly nativeSessionIds?: readonly string[]
}

/** Re-reads fresh bindings and permission for a space; used by follow/pin so nothing is cached. */
export type DockSourceReader = (spaceId: string) => DockTargetSources | Promise<DockTargetSources>

export type DockEntryRequest =
  | { readonly kind: 'business'; readonly use: DockBusinessUse; readonly scope: DockScope; readonly label?: string }
  | {
    readonly kind: 'member'; readonly scope: DockScope; readonly memberId: string
    /** Optional explicit session for the member; must match the verified 06 binding. */
    readonly sessionId?: string | null; readonly label?: string
  }
  | {
    readonly kind: 'ordinary'; readonly scope: DockScope
    /** Native ordinary conversation only: explicit session wins over the native fallbacks. */
    readonly explicitSessionId?: string | null
  }

export interface DockSessionTarget {
  readonly kind: 'session'; readonly sessionId: string; readonly use: DockSessionUse; readonly spaceId: string
  readonly projectId: string | null; readonly pageId: string | null; readonly documentId: string | null
  readonly bindingVersion: number; readonly label?: string
}

export interface DockMemberTarget {
  readonly kind: 'member'; readonly memberId: string; readonly sessionId: string; readonly use: 'member'
  readonly spaceId: string; readonly projectId: string | null; readonly pageId: string | null
  readonly documentId: string | null; readonly bindingVersion: number; readonly label?: string
}

/** An explicit 06-verified business target. */
export type DockResolvedTarget = DockSessionTarget | DockMemberTarget

export type DockOrdinarySource = 'explicit' | 'native-main-view' | 'native-first' | 'native-none'

/** Native ordinary conversation target; `sessionId: null` means the native new-conversation entry. */
export interface DockOrdinaryTarget {
  readonly kind: 'ordinary'; readonly sessionId: string | null; readonly spaceId: string; readonly source: DockOrdinarySource
}

/** Anything the dock may be asked to open. */
export type DockOpenTarget = DockResolvedTarget | DockOrdinaryTarget

export type DockTargetDecision =
  | { readonly kind: 'target'; readonly target: DockResolvedTarget; readonly binding: DockSessionBinding; readonly fallback: 'none' }
  | {
    readonly kind: 'choose-or-create'; readonly reason: 'binding-missing'
    readonly options: readonly ['choose', 'create']; readonly fallback: 'none'; readonly slot: DockBindingSlot
  }
  | { readonly kind: 'blocked'; readonly reason: string; readonly fallback: 'none'; readonly binding?: DockSessionBinding }
  | { readonly kind: 'ordinary'; readonly target: DockOrdinaryTarget; readonly fallback: 'native-ordinary' }

export type DockTargetMode = 'follow' | 'pin'

export type DockPinNotice =
  | 'pinned-other-project' | 'pinned-other-page' | 'pinned-other-document'
  | 'pinned-version-changed' | 'binding-version-changed'

export type DockPinInvalidationReason =
  | 'space-changed' | 'permission-revoked' | 'binding-missing' | 'binding-pending'
  | 'session-missing' | 'session-archived' | 'session-offline' | 'binding-unknown'
  | 'binding-inactive' | 'target-mismatch' | 'source-unavailable'

/** Frozen identity of a pinned business target: original space/project/page/document/version. */
export interface DockPinSnapshot {
  readonly spaceId: string; readonly projectId: string | null; readonly pageId: string | null
  readonly documentId: string | null; readonly documentVersion: string | null
  readonly targetKind: 'session' | 'member'; readonly sessionId: string | null; readonly memberId: string | null
  readonly use: DockSessionUse; readonly bindingVersion: number | null; readonly label?: string
}

export type DockPinDecision =
  | {
    readonly kind: 'target'; readonly mode: 'pin'; readonly target: DockResolvedTarget; readonly pin: DockPinSnapshot
    /** A pin always names its original recipient explicitly, even when the page moved on. */
    readonly explicit: true; readonly matchesCurrentScope: boolean
    /** True when the current page/document/version differs: the UI must ask before sending. */
    readonly requiresExplicitAck: boolean; readonly notices: readonly DockPinNotice[]
  }
  | {
    readonly kind: 'invalidated'; readonly mode: 'pin'; readonly reason: DockPinInvalidationReason
    /** Never keep showing the old chat body after space change or revoked access. */
    readonly retainBody: false; readonly target: null; readonly pin: DockPinSnapshot
  }

export interface DockTargetKeyInput {
  readonly spaceId?: string | null; readonly projectId?: string | null; readonly pageId?: string | null
  readonly documentId?: string | null; readonly targetKind?: 'session' | 'member' | 'ordinary' | 'undetermined' | null
  readonly sessionId?: string | null; readonly memberId?: string | null
  readonly parentSessionId?: string | null; readonly childSessionId?: string | null
}

export interface DockCacheKeys {
  readonly targetKey: string; readonly bridgeKey: string; readonly knowledgeKey: string; readonly persistKey: string
}

export type DockWorkKind = 'expand' | 'open-lead' | 'create' | 'retry'

export interface DockWorkOwner {
  readonly taskId: string; readonly epoch: number; readonly scopeKey: string; readonly scope: DockScope; readonly kind: DockWorkKind
}

export interface DockWorkTicket extends DockWorkOwner { readonly focusVersion: number }

export type DockAcceptOutcome<T> =
  | {
    readonly applied: true; readonly disposition: 'applied'; readonly value: T; readonly owner: DockWorkOwner
    readonly focus: 'grant' | 'none'; readonly dockOpen: boolean
  }
  | {
    readonly applied: false; readonly disposition: 'stale'
    /** The late result belongs only to this original task; never to the current page. */
    readonly owner: DockWorkOwner; readonly focus: 'none'; readonly dockOpen: boolean
  }

export interface DockCreateIntent {
  readonly intentKey: string; readonly spaceId: string; readonly use: DockSessionUse
  readonly projectId: string | null; readonly pageId: string | null; readonly documentId: string | null
  /** A brand-new conversation never carries an old workspace, cwd ref, or session id. */
  readonly workspaceId: null; readonly cwdRef: null; readonly sessionId: null
}

export type DockCreateResult =
  | { readonly ok: true; readonly sessionId: string; readonly bindingVersion?: number | null; readonly label?: string | null }
  | { readonly ok: false; readonly error: string }

export type DockCreateOutcome =
  | {
    readonly ok: true; readonly target: DockResolvedTarget; readonly taskId: string
    /** True only while the ticket still belongs to the current binding epoch. */
    readonly applied: boolean; readonly disposition: 'applied' | 'stale' | 'closed'; readonly focus: 'grant' | 'none'
  }
  | {
    readonly ok: false; readonly error: string; readonly taskId: string | null
    /** Creation failure never opens an old or guessed session. */
    readonly fallback: 'none'; readonly reason?: 'invalid-scope' | 'nothing-to-retry' | 'create-failed'
  }

export type DockIntentStatus = 'idle' | 'choose-or-create' | 'opening' | 'opened' | 'creating' | 'created' | 'error' | 'blocked'

export interface DockIntentState {
  readonly status: DockIntentStatus
  /** The explicit target the dock should show (never guessed). */
  readonly target: DockOpenTarget | null
  readonly pendingTaskId: string | null
  /** The intent of the last failed create attempt; only `retry()` consumes it. */
  readonly failedIntent: DockCreateIntent | null
  readonly error: string | null
  /** Previously shown targets; they stay recoverable after a new conversation is created. */
  readonly recoverable: readonly DockOpenTarget[]
  readonly lastReason: string | null
}

export interface DockOpenMeta { readonly taskId: string; readonly source: 'existing' | 'created'; readonly focus: 'grant' | 'none' }

export interface DockExpandOutcome {
  readonly opened: boolean; readonly decision: DockTargetDecision; readonly taskId: string; readonly focus: 'grant' | 'none'
}
