/**
 * Explicit, user-selected knowledge-document references for creative studios.
 *
 * Public compatibility entry. Configuration, validation/normalization,
 * bounded listing, selective verified loading and freshness checks live in
 * `./studio-knowledge/refs-*.ts`. No library is auto-loaded into prompts here;
 * callers list documents first and load only the explicit selection.
 */
export {
  KNOWLEDGE_REFERENCE_CATEGORIES,
  KNOWLEDGE_REFERENCE_CATEGORY_LABELS,
  KNOWLEDGE_REFERENCE_TRUNCATION_MARKER,
  MAX_KNOWLEDGE_DOCUMENT_BYTES,
  MAX_KNOWLEDGE_DOCUMENT_CHARS,
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  MAX_KNOWLEDGE_REFERENCES,
  MAX_KNOWLEDGE_REFERENCE_CHARS,
} from './studio-knowledge/refs-config.ts'
export type {
  KnowledgeDocumentOption,
  KnowledgeReferenceBuckets,
  KnowledgeReferenceCategory,
  KnowledgeReferenceFreshness,
  KnowledgeReferenceSelection,
  KnowledgeReferenceSelections,
  VerifiedKnowledgeReferenceInput,
} from './studio-knowledge/refs-config.ts'
export { StudioKnowledgeRefsError } from './studio-knowledge/refs-error.ts'
export {
  boundKnowledgeReferenceContent,
  createKnowledgeReference,
  isKnowledgeReferenceCategory,
  knowledgeDocumentName,
  suggestKnowledgeReferenceCategory,
} from './studio-knowledge/refs-normalize.ts'
export { listKnowledgeDocuments } from './studio-knowledge/refs-list.ts'
export { loadKnowledgeReferences } from './studio-knowledge/refs-load.ts'
export {
  knowledgeReferencesInExecutionInput,
  partitionKnowledgeReferences,
  verifyStudioInputKnowledgeReferences,
} from './studio-knowledge/refs-partition.ts'
