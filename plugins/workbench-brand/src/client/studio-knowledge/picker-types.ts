import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioReference } from '../studios/types.ts'
import type { KnowledgeDocumentOption, KnowledgeReferenceCategory } from './refs-config.ts'

export type PickerPhase = 'idle' | 'listing' | 'ready' | 'loading' | 'error'

export interface StudioKnowledgePickerProps {
  readonly client: StudioKnowledgeClient
  readonly onApply: (
    references: readonly StudioReference[],
    categories: Readonly<Record<string, KnowledgeReferenceCategory>>,
  ) => void
  readonly onClearLoaded?: () => void
  readonly loadedCount?: number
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
