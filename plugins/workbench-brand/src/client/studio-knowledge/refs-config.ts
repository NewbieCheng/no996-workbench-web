/**
 * Explicit knowledge reference configuration and public contracts.
 *
 * Category mapping is only a path-based suggestion; callers remain free to
 * choose any category. Bounds are shared by the picker, loader and guard.
 */
import type { StudioReference } from '../studios/types.ts'

export type KnowledgeReferenceCategory = 'persona' | 'product' | 'material'

export const KNOWLEDGE_REFERENCE_CATEGORY_LABELS: Readonly<Record<KnowledgeReferenceCategory, string>> = {
  persona: '人设档案',
  product: '产品资料',
  material: '素材文档',
}

export const KNOWLEDGE_REFERENCE_CATEGORIES: readonly {
  readonly key: KnowledgeReferenceCategory
  readonly label: string
}[] = [
  { key: 'persona', label: KNOWLEDGE_REFERENCE_CATEGORY_LABELS.persona },
  { key: 'product', label: KNOWLEDGE_REFERENCE_CATEGORY_LABELS.product },
  { key: 'material', label: KNOWLEDGE_REFERENCE_CATEGORY_LABELS.material },
]

/** Maximum characters of document content carried into a studio prompt. */
export const MAX_KNOWLEDGE_REFERENCE_CHARS = 6000
/** Documents larger than this are rejected rather than silently truncated. */
export const MAX_KNOWLEDGE_DOCUMENT_CHARS = 200_000
/** Byte-size ceiling for a selected document's Host read response metadata. */
export const MAX_KNOWLEDGE_DOCUMENT_BYTES = 512 * 1024
/** Selected documents per explicit load action. */
export const MAX_KNOWLEDGE_REFERENCES = 12
/** Flat picker entries returned by one explicit list call. */
export const MAX_KNOWLEDGE_DOCUMENT_OPTIONS = 80
/** Explicit marker appended when a document is truncated to the prompt bound. */
export const KNOWLEDGE_REFERENCE_TRUNCATION_MARKER = '\n…（资料已截断）'

export interface KnowledgeDocumentOption {
  readonly rel: string
  readonly name: string
  /** Parent directory path inside the library (empty for library-root files). */
  readonly path: string
  readonly suggestedCategory: KnowledgeReferenceCategory
}

export interface KnowledgeReferenceSelection {
  readonly rel: string
  readonly category?: KnowledgeReferenceCategory
}

export type KnowledgeReferenceSelections =
  | readonly KnowledgeReferenceSelection[]
  | Readonly<Record<string, KnowledgeReferenceCategory | undefined>>

export interface KnowledgeReferenceBuckets {
  readonly products: StudioReference[]
  readonly personas: StudioReference[]
  readonly materials: StudioReference[]
}

export interface VerifiedKnowledgeReferenceInput {
  readonly rel: string
  readonly content: string
  readonly hash: string
  readonly name?: string
}

export interface KnowledgeReferenceFreshness {
  readonly ok: boolean
  readonly message?: string
  readonly staleLabels?: readonly string[]
}
