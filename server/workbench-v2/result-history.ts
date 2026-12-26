/**
 * P3-13 成果与版本公共门面：对外导出保持不变，实现按职责拆分：
 * - result-history-model.ts    共享类型与纯辅助
 * - result-history-evidence.ts 游标分页覆盖与证据核对
 * - result-history-view.ts     只读历史详情与回放视图状态
 * - result-history-core.ts     候选、通知、退回与版本采纳
 */
export {
  NOT_PROVIDED, ORIGIN_LABELS, RESULT_ORIGINS, ResultHistoryError,
  notProvided, provided, sha256Hex, trustedOrigin,
} from './result-history-model.ts'
export type {
  ResultOrigin, FailureResult, ProvidedField,
  HistoryRange, HistoryCoverage, HistoryPage, HistoryPageReader, ReadHistoryOptions, HistoryReadResult,
  FormalVersionTarget, AttemptSkillPin, AttemptOutput, AttemptBinding, EvidenceEvent, EvidenceBinding,
  LoadedSkillEvidence, EvidenceBundle, AttachmentAccess, AttachmentReader, VerifiedInvocation,
  VerifiedAttachment, EvidenceVerificationSuccess, EvidenceVerification,
  ResultMaterial, MaterialDetail, AttachmentDetail, SkillEvidenceDetail, SkillDetail, HistoryBadge, HistoryDetail,
  CandidateStatus, CandidateInput, CandidateDecision, CandidateRecord, SaveFormalVersionInput, FormalVersion,
  FormalVersionScope, FormalVersionStore, ActivityRecord, YesterdayStats, FormalSummary, HistoryListItem,
  HistoryListResult, PagedResult, LoadHistoryResult, IngestCandidateInput, IngestCandidateResult,
  CandidateMutationResult, AdoptResult, ResultHistoryCoreOptions, ResultHistoryCore,
} from './result-history-model.ts'
export { readHistoryPages, verifyAttemptEvidence } from './result-history-evidence.ts'
export { createHistoryViewport } from './result-history-view.ts'
export type { ReplaySelection, HistoryViewportState, HistoryViewport } from './result-history-view.ts'
export { candidateIdFor, createResultHistoryCore } from './result-history-core.ts'
