// Public facade for project directory grants and light file classification.
// Implementation is split by responsibility; this file preserves the original exports.
export { GRANT_KINDS, FILE_CATEGORIES, FILE_CATEGORY_LABELS, MAX_GRANT_BATCH, MAX_EDGE_LENGTH, MAX_GRANT_FILE_BYTES, assessGrantIsolation, normalizeCategory, extractEdges, suggestCategory } from './grants-model.ts'
export type { GrantKind, FileCategory, IsolationInput, IsolationAssessment, Failure, ResolvedGrant, ProjectGrants, ProjectGrantsResult, GrantFileStatus, GrantFileView, ClassificationEdges, CategorySuggestion } from './grants-model.ts'
export { resolveProjectGrants, addProjectGrant, removeProjectGrant, resolveGrantExecutionRoot, recheckGrantAndVersion } from './grants-store.ts'
export type { AddProjectGrantOptions, RecheckResult } from './grants-store.ts'
export { listGrantedFiles, confirmCategories, indexConfirmedFiles, queryConfirmedIndex } from './grants-index.ts'
export type { ListGrantedFilesOptions, GrantProgress, ListGrantedFilesResult, CategorySelection, ConfirmItemResult, ConfirmCategoriesResult, ConfirmCategoriesOptions, ConfirmedIndexItem } from './grants-index.ts'
