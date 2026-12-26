/**
 * Stable public contracts for the embeddable studio pages.
 *
 * This file is types-only on purpose: it can be imported by Node tests with
 * type stripping and by the browser bundle alike. The studio module never
 * calls a model or the network itself; real execution must arrive through an
 * explicitly authorized adapter supplied by the host.
 */

import type { ReactNode } from 'react'
import type { StudioPageId } from '../../../../../shared/studio-actions.ts'
export type { StudioPageId }

export type StudioWorkingPageId = 'titles' | 'moments'

export type StudioGroupId = 'foundation' | 'visual' | 'copy' | 'media' | 'materials'

export type StudioIconName =
  | 'persona'
  | 'product'
  | 'image'
  | 'poster'
  | 'remake'
  | 'detail'
  | 'position'
  | 'titles'
  | 'video'
  | 'live'
  | 'xiaohongshu'
  | 'wechat'
  | 'moments'
  | 'copy'
  | 'voice'
  | 'avatar'
  | 'materials'

export type StudioPageStatus = 'ready' | 'planned'

export interface StudioGroupDefinition {
  readonly id: StudioGroupId
  readonly label: string
  readonly order: number
}

export interface StudioPageDefinition {
  readonly pageId: StudioPageId
  readonly label: string
  readonly icon: StudioIconName
  readonly group: StudioGroupId
  readonly groupLabel: string
  readonly order: number
  readonly status: StudioPageStatus
  readonly summary: string
  readonly availabilityNote: string
}

/** A short, cancellable reference to a host-owned record (persona, product, material). */
export interface StudioReference {
  readonly id: string
  readonly label: string
  readonly version?: string
  readonly hint?: string
  /** Verified knowledge-document text explicitly carried into this creative session. */
  readonly content?: string
  /** Host-reported SHA-256/content hash of the verified source document. */
  readonly contentHash?: string
  /** Knowledge-library relative path this reference was loaded from. */
  readonly sourceRel?: string
}

export interface StudioPrefill {
  readonly topic?: string
  readonly productRefId?: string
  readonly productText?: string
  readonly personaRefId?: string
  readonly personaText?: string
  readonly goal?: string
  readonly platform?: string
  readonly params?: Readonly<Record<string, string>>
}

export type StudioAdapterState = 'ready' | 'unavailable' | 'unconfigured'

export interface StudioAdapterStatus {
  readonly state: StudioAdapterState
  readonly reason?: string
}

export interface StudioExecutionOutcomeItem {
  readonly id?: string
  readonly text?: string
}

/**
 * Result an authorized adapter returns. Only `completed` may carry draft text;
 * every other status is shown honestly and never turned into fake content.
 */
export interface StudioExecutionOutcome {
  readonly status?: 'completed' | 'accepted' | 'processing' | 'failed' | 'rejected' | 'cancelled' | string
  readonly receiptId?: string
  /** Official conversation that owns this run. Never inferred from the latest chat. */
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
  readonly itemsTruncated?: boolean
  readonly items?: readonly StudioExecutionOutcomeItem[]
  readonly text?: string
  readonly error?: string
  readonly message?: string
}

/**
 * Authorized execution bridge owned by the host (for example the business
 * plugin after R has verified a real Skill and the current space permissions).
 * The studio module only calls `submit` after an explicit user gesture and a
 * fresh `status()` re-check.
 */
export interface StudioExecutionAdapter {
  readonly id: string
  /** Synchronous availability check; called on render and re-checked before submit. */
  status(): StudioAdapterStatus
  submit(
    input: StudioExecutionInput,
    options: { readonly signal: AbortSignal; readonly timeoutMs: number },
  ): Promise<StudioExecutionOutcome>
}

export interface StudioContext {
  readonly spaceId?: string
  readonly projectId?: string | null
  /** Current project document identity; absent means the page's draft work key. */
  readonly documentId?: string | null
  readonly projectName?: string | null
  readonly products?: readonly StudioReference[]
  readonly personas?: readonly StudioReference[]
  readonly materials?: readonly StudioReference[]
  /** Only used when the host explicitly forwards a saved/default selection. */
  readonly defaultProductId?: string | null
  readonly defaultPersonaId?: string | null
  /** Template prefill: ephemoral, editable values that never bind a hidden recipient. */
  readonly prefill?: StudioPrefill
  /** Absent or non-ready means the page clearly shows「未连接 AI 执行」. */
  readonly execution?: StudioExecutionAdapter | null
  /** Per-request timeout for the authorized adapter; defaults to 45 seconds. */
  readonly executionTimeoutMs?: number
  /** Host-injected durable page storage. Restored pages never access the network or browser storage directly. */
  readonly studioStorage?: StudioStorage | null
}

export interface StudioRecordScope {
  readonly pageId: StudioPageId
  readonly projectId: string | null
}

export interface StudioVersionRecord<T = unknown> {
  readonly id: string
  readonly pageId: StudioPageId
  readonly projectId: string | null
  readonly title: string
  readonly summary?: string
  readonly savedAt: number
  readonly updatedAt?: number
  readonly revision?: number
  readonly data: T
  readonly source?: {
    readonly runId?: string
    readonly sessionId?: string
    readonly turn?: number
    readonly seq?: number
    readonly kind?: 'manual' | 'ai' | 'restored' | 'handoff'
    /** Imported demonstration data. Never a model/session receipt. */
    readonly demo?: {
      readonly datasetId: string
      readonly datasetVersion: number
      readonly workId: string
      readonly label: string
    }
      readonly execution?: {
        actionId:string;skill:string;version:string;adoption:'candidate'|'filled'|'adopted'
        contentHash?:string;presetId?:string;model?:{provider:string;model:string}
        invocation?:Readonly<Record<string,unknown>>
      }
      readonly batch?: {
        mutationId:string;rowId:string;rootSessionId:string;taskId:string;memberId:string
      }
      /** Host-verified automatic delivery projected from a real team task. */
      readonly delivery?: {
        readonly id: string
        readonly pageLabel?: string
        readonly content: string
        readonly createdAt: number
        readonly rootSessionId: string
        readonly memberId: string
        readonly memberName?: string
        readonly taskId: string
        readonly actionId: string
        readonly skillName: string
        readonly skillVersion: string
        readonly contentHash: string
        readonly seq: number
        readonly turn?: number
        readonly status?: 'unread' | 'viewed'
        readonly adoptedAt?: number
      }
  }
}

export interface StudioDraftRecord<T = unknown> {
  readonly id: string
  readonly pageId: StudioPageId
  readonly projectId: string | null
  readonly title: string
  readonly summary?: string
  readonly updatedAt: number
  readonly revision: number
  readonly data: T
  readonly source?: StudioVersionRecord<T>['source']
}

export interface StudioStorageSnapshot<T = unknown> {
  readonly scope: StudioRecordScope
  readonly revision: number
  readonly draft: StudioDraftRecord<T> | null
  readonly history: readonly StudioVersionRecord<T>[]
  readonly runs: readonly Readonly<Record<string, unknown>>[]
  readonly available: boolean
  readonly error?: string
}

/** Injected by the real Host panel; a page only reads or submits through this contract. */
export interface StudioStorage {
  readonly id: string
  snapshot<T = unknown>(scope: StudioRecordScope): Promise<StudioStorageSnapshot<T>>
  saveDraft<T = unknown>(
    input: StudioRecordScope & {
      readonly draftId: string
      readonly expectedRevision?: number
      readonly mutationId: string
      readonly title: string
      readonly summary?: string
      readonly data: T
      readonly source?: StudioVersionRecord<T>['source']
    },
  ): Promise<StudioStorageSnapshot<T>>
  saveVersion<T = unknown>(
    input: StudioRecordScope & {
      readonly id?: string
      readonly mutationId: string
      readonly title: string
      readonly summary?: string
      readonly data: T
      readonly source?: StudioVersionRecord<T>['source']
    },
  ): Promise<StudioStorageSnapshot<T>>
  deleteVersion(input: StudioRecordScope & { readonly id: string; readonly mutationId: string }): Promise<StudioStorageSnapshot>
  clearHistory(input: StudioRecordScope & { readonly mutationId: string }): Promise<StudioStorageSnapshot>
  saveRun?(
    input: StudioRecordScope & {
      readonly mutationId: string
      readonly run: Readonly<Record<string, unknown>>
    },
  ): Promise<StudioStorageSnapshot>
}

export type StudioHandoffMode = 'generate' | 'rewrite'

export interface StudioFormState {
  topic: string
  productRefId: string
  productText: string
  personaRefId: string
  personaText: string
  goal: string
  platform: string
  params: Record<string, string>
}

export type StudioDraftOrigin = 'manual' | 'execution'

export interface StudioDraftItem {
  id: string
  text: string
  origin: StudioDraftOrigin
  receiptId?: string
  updatedAt: number
}

export interface StudioDraftVersion {
  id: string
  label: string
  savedAt: number
  form: StudioFormState
  items: StudioDraftItem[]
}

export interface StudioLocalState {
  form: StudioFormState
  items: StudioDraftItem[]
  versions: StudioDraftVersion[]
  revision: number
}

export interface StudioChoiceOption {
  readonly value: string
  readonly label: string
}

export interface StudioSecondaryField {
  readonly key: string
  readonly label: string
  readonly kind: 'select' | 'text'
  readonly options?: readonly StudioChoiceOption[]
  readonly placeholder?: string
  readonly hint?: string
  readonly maxLength?: number
}

export interface StudioMethodConfig {
  readonly pageId: StudioWorkingPageId
  readonly presetId: string
  readonly methodId: string
  readonly methodLabel: string
  readonly topicLabel: string
  readonly topicPlaceholder: string
  readonly topicHint: string
  readonly topicMaxLength: number
  readonly productLabel: string
  readonly personaLabel: string
  readonly goalLabel: string
  readonly goals: readonly StudioChoiceOption[]
  readonly defaultGoal: string
  readonly platformLabel?: string
  readonly platformOptions?: readonly StudioChoiceOption[]
  readonly secondarySummary: string
  readonly secondaryFields: readonly StudioSecondaryField[]
  readonly defaultParams: Readonly<Record<string, string>>
  readonly generateLabel: string
  readonly itemPlaceholder: string
  readonly itemRows: number
  readonly addHeading: string
  readonly addLabel: string
  readonly addPlaceholder: string
  readonly emptyHint: string
  readonly draftNoun: string
  readonly supportsRewrite: boolean
  readonly itemMaxLength: number
}

export interface StudioExecutionInput {
  readonly pageId: StudioPageId
  readonly actionId: string
  readonly methodId: string
  readonly mode: StudioHandoffMode
  readonly form: StudioFormState
  readonly product: StudioReference | null
  readonly persona: StudioReference | null
  /** Explicitly selected (or visibly associated) material references for this run. */
  readonly materials?: readonly StudioReference[]
  readonly goal: string
  readonly goalLabel: string
  readonly platform: string
  readonly params: Readonly<Record<string, string>>
  readonly projectId: string | null
  readonly spaceId: string | null
  /** Project document/draft identity used for the unified work key; absent means the page draft. */
  readonly documentId?: string | null
  /** Explicitly authorized memory entry ids attached to this run; empty/absent keeps memory off. */
  readonly memoryContextIds?: readonly string[]
  readonly targetItemId?: string
  readonly targetText?: string
}

export interface StudioHandoffItem {
  readonly id: string
  readonly text: string
}

/**
 * The only thing this module hands to the host's `bringToConversation`
 * fallback when AI execution is not connected. The host decides how to place
 * the draft into the official conversation; nothing is sent automatically.
 */
export interface StudioHandoff {
  readonly kind: 'no996-studio-handoff'
  readonly pageId: StudioPageId
  readonly presetId: string
  readonly methodId: string
  readonly mode: StudioHandoffMode
  readonly title: string
  readonly draftId: string
  readonly version: number
  readonly projectId: string | null
  readonly spaceId: string | null
  readonly selectedItemIds: readonly string[]
  readonly targetItemId: string | null
  readonly form: StudioFormState
  readonly items: readonly StudioHandoffItem[]
  /** Human-readable draft the host may put into the official composer. */
  readonly draftText: string
}

/** One user-chosen local image to add to the already bound native composer. */
export interface StudioDraftFileInput {
  readonly blob: Blob
  readonly fileName: string
  /** When set, the native conversation must match the page's verified source session. */
  readonly expectedSessionId?: string
}

export type StudioDraftFileResult =
  | { readonly ok: true; readonly mode: 'upload' | 'inline' }
  | { readonly ok: false; readonly message: string }

export interface StudioActions {
  /** Return to the caller; in-memory input for this scope is kept for the next mount. */
  readonly onBack?: () => void
  /**
   * User explicitly clicked「带到 AI 对话」. The host normally opens/mounts the
   * official conversation and lets the user review/send. Returning a promise
   * is supported; pending/error/timeout states stay honest.
   */
  readonly bringToConversation?: (
    handoff: StudioHandoff,
    options?: {
      /** Exact official Session already verified by the page (for example a per-page source). */
      readonly targetSessionId?: string | null
    },
  ) => void | boolean | Promise<void | boolean>
  /** Open a page from the directory (used when `pageId` is null). */
  readonly onSelectPage?: (pageId: StudioPageId) => void
  /** Open one exact official conversation in the right dock. Never sends. */
  readonly openSession?: (sessionId: string, label?: string) => boolean
  /**
   * Prepare a selected historical result for the exact original conversation.
   * The brand shell uses the official draft writer when safe or falls back to
   * copying text; it never submits a prompt on the user's behalf.
   */
  readonly referenceResult?: (sessionId: string, text: string) => Promise<'referenced' | 'copied' | 'failed'>
  /**
   * Explicit user click only: stage a local image on the already-open official
   * composer as an attachment. Never creates a session, replaces the draft,
   * attaches unrelated files or submits/sends the message.
   */
  readonly attachDraftFile?: (input: StudioDraftFileInput) => StudioDraftFileResult | Promise<StudioDraftFileResult>
  /** Optional toast hook; failures inside it never break the page. */
  readonly notify?: (message: string, tone?: 'info' | 'success' | 'error') => void
}

export interface StudioPageProps {
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly injectStyle?: boolean
}

export interface StudioHostProps extends StudioPageProps {
  readonly pageId: StudioPageId | null
  /** Official conversation component mounted in the collapsible persona chat drawer. */
  readonly aiAssistant?: ReactNode
  /** Live local bridge snapshot for pages that display observed run steps. */
  readonly runSnapshot?: unknown
}

/* ---------- View-state shapes shared by StudioPage and StudioWorkspace ---------- */

export type StudioExecutionViewKind =
  | 'idle'
  | 'submitting'
  | 'accepted'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'timeout'
  | 'cancelled'
  | 'unavailable'

export interface StudioExecutionViewState {
  readonly kind: StudioExecutionViewKind
  readonly message: string
}

export type StudioHandoffViewKind = 'idle' | 'sending' | 'done' | 'error'

export interface StudioHandoffViewState {
  readonly kind: StudioHandoffViewKind
  readonly message: string
  /** Where the handoff was started so only one live region announces it. */
  readonly source?: 'form' | 'rewrite'
}

export type StudioRewriteViewState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'pending'; readonly targetId: string; readonly original: string }
  | { readonly phase: 'proposal'; readonly targetId: string; readonly original: string; readonly suggestion: string }
  | { readonly phase: 'handoff-ready'; readonly targetId: string; readonly original: string }
  | { readonly phase: 'handoff-sending'; readonly targetId: string; readonly original: string }
  | { readonly phase: 'handoff-error'; readonly targetId: string; readonly original: string; readonly message: string }
  | { readonly phase: 'error'; readonly targetId: string; readonly original: string; readonly message: string }
  | { readonly phase: 'stale'; readonly targetId: string; readonly original: string; readonly message: string }

export interface StudioWorkspaceExecutionView {
  readonly kind: string
  readonly message: string
}
