/**
 * P2-07 clean-context source resolution for one turn — public facade.
 *
 * Deliberately pure with respect to model and media side effects: it never
 * sends a model turn, never generates or edits media, never publishes, never
 * archives and never writes to MyBrain. Implementation is split by
 * responsibility; this file preserves the original public exports.
 *
 * Product-center artifacts live outside the V2 catalog today. Callers pass a
 * product-index snapshot (explicit productId -> artifact records) which is
 * cross-checked against the 05 confirmed index in `project_files`. Nothing here
 * guesses a product from a folder name or from a card's display position.
 */
export {
  TURN_MODES,
  PRODUCT_ARTIFACT_KEYS,
  PRODUCT_ARTIFACT_TITLES,
  TURN_BASE_RULE_CATEGORIES,
  HISTORY_REFERENCE_USAGES,
} from './turn-scope-model.ts'
export type { TurnMode, ProductArtifactKey, HistoryReferenceUsage } from './turn-scope-model.ts'

export { resolveTurnScope } from './turn-scope-session.ts'
export type {
  TurnRoleClaim,
  TurnLocationClaim,
  TurnModelClaim,
  TurnMemoryClaim,
  TurnToolsClaim,
  TurnForkClaim,
  TurnScopeRequest,
  ResolvedTurnAction,
  TurnGrantSummary,
  ResolvedTurnScope,
  TurnScopeFailure,
  TurnScopeResult,
} from './turn-scope-session.ts'

export { resolveProductSources } from './turn-scope-sources.ts'
export type {
  ProductArtifactSourceRef,
  ProductArchiveReceipt,
  ProductArtifactRecord,
  ProductRecord,
  ProductIndexSnapshot,
  ResolveProductSourcesOptions,
  ResolvedProductArtifact,
  MissingProductArtifact,
  ResolvedProductSources,
} from './turn-scope-sources.ts'

export { selectHistoryRefs } from './turn-scope-history.ts'
export type {
  HistoryAdoptionRecord,
  SelectHistoryRefsOptions,
  HistoryCandidate,
  UnavailableHistorySelection,
  HistoryRefsResult,
} from './turn-scope-history.ts'

export { recheckTurnSources } from './turn-scope-recheck.ts'
export type {
  TurnSourceKind,
  TurnSourceSelection,
  RecheckTurnSourcesOptions,
  VerifiedTurnSource,
  InvalidTurnSource,
  RecheckTurnSourcesResult,
} from './turn-scope-recheck.ts'
