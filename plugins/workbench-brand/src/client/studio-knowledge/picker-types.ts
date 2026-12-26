import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioReference } from '../studios/types.ts'
import type {
  KnowledgeDocumentOption,
  KnowledgeReferenceBuckets,
  KnowledgeReferenceCategory,
} from './refs-config.ts'
import type { KnowledgeReferenceState } from './refs-check.ts'

export type PickerPhase = 'idle' | 'listing' | 'ready' | 'loading' | 'error'

export interface StudioKnowledgePickerProps {
  readonly client: StudioKnowledgeClient
  readonly onApply: (
    references: readonly StudioReference[],
    categories: Readonly<Record<string, KnowledgeReferenceCategory>>,
  ) => void
  readonly onClearLoaded?: () => void
  readonly loadedCount?: number
  /**
   * Current per-work loaded references forwarded by the shell. When present it
   * is the source of truth for per-item status/removal across remounts and
   * page switches. Without it the picker can only trust identities it loaded
   * itself in this mount; a count-only shell state stays visibly count-only.
   */
  readonly loadedBuckets?: KnowledgeReferenceBuckets | null
  /** Test/SSR hook only; opening normally happens on the explicit button click. */
  readonly defaultOpen?: boolean
  /** Compact topbar trigger mode with floating dropdown panel (never pushes page body down). */
  readonly compact?: boolean
}

export interface LoadedReceiptItem {
  readonly name: string
  readonly rel: string
  readonly hashPrefix: string
}

export interface KnowledgePickerLoadSelection {
  readonly rel: string
  readonly category: KnowledgeReferenceCategory
}

export interface KnowledgePickerLoadPlan {
  readonly chosenCategories: Readonly<Record<string, KnowledgeReferenceCategory>>
  readonly selections: readonly KnowledgePickerLoadSelection[]
}

/** `loaded` = verified when read into this work; `verified` = just rechecked. */
export type LoadedReferenceState = 'loaded' | KnowledgeReferenceState

export interface LoadedKnowledgeReference {
  readonly reference: StudioReference
  readonly category: KnowledgeReferenceCategory
  readonly state: LoadedReferenceState
  readonly reason: string
  /** Hash stored with the local selection (for explicit before/after checks). */
  readonly storedHash?: string
  /** Hash returned by the latest explicit recheck; never applied automatically. */
  readonly currentHash?: string
  readonly currentVersion?: string
  /** Verified current version from an explicit recheck; requires explicit adoption. */
  readonly latestReference?: StudioReference
}

export interface KnowledgeLoadFailure {
  readonly rel: string
  readonly name: string
  readonly category?: KnowledgeReferenceCategory
  readonly state: KnowledgeReferenceState
  readonly reason: string
}

export interface LoadedKnowledgeView {
  readonly entries: readonly LoadedKnowledgeReference[]
  readonly count: number
  /** false when the shell only supplied a count; no per-item identities are known. */
  readonly known: boolean
}
