/**
 * P3-13 成果与版本核心：共享契约与纯辅助函数（来源、错误、字段与各层类型）。
 * 仅类型与纯函数；不访问存储、模型、网络或 UI。
 */
import { createHash } from 'node:crypto'

export type ResultOrigin = 'live' | 'demo' | 'external'
export const RESULT_ORIGINS: readonly ResultOrigin[] = ['live', 'demo', 'external']
export const ORIGIN_LABELS: Readonly<Record<ResultOrigin, string>> = { live: '正式', demo: '示例', external: '历史回放' }
export const NOT_PROVIDED = '未提供' as const

export class ResultHistoryError extends Error {
  readonly code: string
  constructor(code: string, message: string) { super(message); this.name = 'ResultHistoryError'; this.code = code }
}
export interface FailureResult {
  readonly ok: false; readonly code: string; readonly message: string; readonly pending?: boolean
  readonly reasons?: readonly string[]; readonly currentRevision?: number; readonly candidateRevision?: number
  readonly expectedRevision?: number; readonly details?: Readonly<Record<string, unknown>>
}
export type FailureExtra = Omit<FailureResult, 'ok' | 'code' | 'message'>
export function failure(code: string, message: string, extra: FailureExtra = {}): FailureResult { return { ok: false, code, message, ...extra } }

export type AnyRecord = Record<string, any>
export function isRecord(value: unknown): value is AnyRecord { return value !== null && typeof value === 'object' && !Array.isArray(value) }
export function sha256Hex(text: string): string { return createHash('sha256').update(text, 'utf8').digest('hex') }
/** 来源只能由可信加载入口赋值；记录里的 origin/mode/文本一律不参与。 */
export function trustedOrigin(value: unknown): ResultOrigin {
  if (value === 'live' || value === 'demo' || value === 'external') return value
  throw new ResultHistoryError('ORIGIN_INVALID', '来源必须由可信加载入口显式指定为 live/demo/external，不从记录内容推断')
}
export function positiveInt(value: unknown, fallback: number, label: string): number {
  if (value === undefined || value === null) return fallback
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) throw new ResultHistoryError('INVALID_INPUT', `${label}必须是正整数`)
  return value
}
export function nonNegativeInt(value: unknown, label: string, fallback?: number): number {
  if ((value === undefined || value === null) && fallback !== undefined) return fallback
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) throw new ResultHistoryError('INVALID_INPUT', `${label}必须是非负整数`)
  return value
}
export type ProvidedField<T> = { readonly provided: true; readonly value: T } | { readonly provided: false; readonly label: typeof NOT_PROVIDED; readonly reason?: string }
export function provided<T>(value: T): ProvidedField<T> { return { provided: true, value } }
export function notProvided(reason?: string): ProvidedField<never> { return { provided: false, label: NOT_PROVIDED, ...(reason ? { reason } : {}) } }

export interface HistoryRange { readonly fromSeq: number; readonly toSeq: number }
export interface HistoryCoverage {
  readonly status: 'complete' | 'incomplete'; readonly pending: boolean; readonly pages: number; readonly records: number
  readonly range: HistoryRange | null; readonly hasMore: boolean; readonly truncated: boolean
  readonly gaps: readonly HistoryRange[]; readonly reasons: readonly string[]
}
export interface HistoryPage { readonly records: readonly EvidenceEvent[]; readonly hasMore: boolean; readonly nextCursor?: string | null; readonly range?: HistoryRange; readonly gaps?: readonly string[] }
export type HistoryPageReader = (request: { readonly cursor: string | null; readonly limit: number }) => HistoryPage | null | undefined | Promise<HistoryPage | null | undefined>
export interface ReadHistoryOptions { readonly pageSize?: number; readonly maxPages?: number }
export interface HistoryReadResult { readonly records: readonly EvidenceEvent[]; readonly coverage: HistoryCoverage }

export interface FormalVersionTarget { readonly projectId: string | null; readonly pageId: string; readonly documentId: string }
export interface AttemptSkillPin { readonly name: string; readonly version: string; readonly contentHash: string }
export type AttemptOutput = { readonly kind: 'text' } | { readonly kind: 'image'; readonly requiredAttachmentIds: readonly string[] }
export interface AttemptBinding {
  readonly attemptId: string; readonly spaceId: string; readonly rootSessionId: string; readonly taskId: string
  readonly taskRevision?: number; readonly memberId: string; readonly turn: number; readonly answerSeq: number
  readonly baseRevision: number; readonly target: FormalVersionTarget; readonly skill: AttemptSkillPin; readonly output: AttemptOutput
}
export interface EvidenceEvent { readonly seq: number; readonly type: string; readonly data?: Readonly<Record<string, any>> }
export interface EvidenceBinding {
  readonly attemptId: string; readonly rootSessionId: string; readonly taskId: string; readonly memberId: string
  readonly turn: number; readonly answerSeq: number; readonly spaceId?: string
}
export interface LoadedSkillEvidence { readonly name: string; readonly version: string; readonly content: string; readonly contentHash?: string }
export interface EvidenceBundle { readonly binding: EvidenceBinding; readonly events: readonly EvidenceEvent[]; readonly actualSkill?: LoadedSkillEvidence; readonly coverage?: HistoryCoverage }
export interface AttachmentAccess { readonly accessible: boolean; readonly bytes?: number; readonly mediaType?: string }
export interface AttachmentReader { get(attachmentId: string): AttachmentAccess | null | undefined | Promise<AttachmentAccess | null | undefined> }
export interface VerifiedInvocation { readonly mode: 'tool'; readonly sourceKind: 'tool/result'; readonly toolCallId: string; readonly callSeq: number; readonly resultSeq: number }
export interface VerifiedAttachment {
  readonly attachmentId: string; readonly bytes: number; readonly mediaType: string; readonly size: string
  readonly requestedModel: string; readonly reportedModel?: string; readonly toolCallId: string; readonly callSeq: number; readonly resultSeq: number
}
export interface EvidenceVerificationSuccess {
  readonly ok: true; readonly code: 'EVIDENCE_VERIFIED'; readonly attemptId: string; readonly answerSeq: number; readonly turn: number
  readonly answerText: string; readonly answerDigest: string; readonly skill: AttemptSkillPin
  readonly invocation: VerifiedInvocation; readonly attachments: readonly VerifiedAttachment[]
}
export type EvidenceVerification = EvidenceVerificationSuccess | FailureResult

export interface ResultMaterial { readonly name: string; readonly version?: string; readonly excerpt?: string }
export interface MaterialDetail { readonly name: string; readonly version: ProvidedField<string>; readonly excerpt: ProvidedField<string> }
export interface AttachmentDetail { readonly attachmentId: ProvidedField<string>; readonly mediaType: ProvidedField<string>; readonly bytes: ProvidedField<number> }
export type SkillEvidenceDetail =
  | { readonly kind: 'example_config'; readonly label: '示例配置，未执行'; readonly executed: false; readonly config: unknown }
  | { readonly kind: 'invocation'; readonly label: '实际调用证据'; readonly executed: true; readonly mode: 'tool'; readonly toolCallId: ProvidedField<string>; readonly callSeq: ProvidedField<number>; readonly resultSeq: ProvidedField<number>; readonly contentHash?: string }
  | { readonly kind: 'none'; readonly label: '未提供'; readonly executed: false; readonly reason: string }
export interface SkillDetail { readonly name: ProvidedField<string>; readonly version: ProvidedField<string>; readonly evidence: SkillEvidenceDetail }
export interface HistoryBadge { readonly text: string; readonly tone: 'info' | 'neutral'; readonly color: 'blue' | 'default' }
export interface HistoryDetail {
  readonly id: string; readonly origin: ResultOrigin; readonly originLabel: string; readonly badge: HistoryBadge
  readonly readOnly: boolean; readonly replay: boolean; readonly title: string; readonly createdAt: ProvidedField<number>
  readonly verification: 'verified' | 'unverified'
  readonly input: { readonly prompt: ProvidedField<string>; readonly materials: ProvidedField<readonly MaterialDetail[]> }
  readonly output: { readonly text: ProvidedField<string>; readonly attachments: readonly AttachmentDetail[]; readonly missingReason: string | null }
  readonly skill: ProvidedField<SkillDetail>
}
export interface NormalizedInvocation { readonly mode: 'tool'; readonly sourceKind?: string; readonly toolCallId?: string; readonly callSeq?: number; readonly resultSeq?: number; readonly contentHash?: string }
export interface NormalizedSkill { readonly name?: string; readonly version?: string; readonly exampleConfig?: unknown; readonly hasExampleConfig: boolean; readonly invocation?: NormalizedInvocation }
export interface NormalizedHistoryRecord {
  readonly id: string; readonly title: string; readonly createdAt: number | null; readonly origin: ResultOrigin; readonly prompt?: string
  readonly materials: readonly ResultMaterial[]; readonly outputText?: string; readonly outputMissingReason?: string
  readonly attachments: readonly { readonly attachmentId?: string; readonly mediaType?: string; readonly bytes?: number }[]; readonly skill?: NormalizedSkill
}

export type CandidateStatus = 'pending' | 'returned' | 'adopted'
export interface CandidateInput { readonly prompt?: string; readonly materials?: readonly ResultMaterial[] }
export interface CandidateDecision {
  readonly type: 'created' | 'viewed' | 'returned' | 'adopted'; readonly at: number; readonly attemptId?: string
  readonly answerSeq?: number; readonly reason?: string; readonly actorId?: string; readonly versionId?: string; readonly revision?: number; readonly mutationId?: string
}
export interface CandidateRecord {
  readonly id: string; readonly origin: 'live'; readonly spaceId: string; readonly attemptId: string; readonly rootSessionId: string
  readonly taskId: string; readonly taskRevision?: number; readonly memberId: string; readonly turn: number; readonly answerSeq: number
  readonly baseRevision: number; readonly target: FormalVersionTarget; readonly title: string; readonly content: string
  readonly contentDigest: string; readonly createdAt: number; status: CandidateStatus; readonly parentCandidateId?: string
  readonly reworkReason?: string; readonly verification: 'verified'; readonly skill: AttemptSkillPin; readonly invocation: VerifiedInvocation
  readonly attachments: readonly VerifiedAttachment[]; readonly input: CandidateInput; decisions: readonly CandidateDecision[]
  returnedAt?: number; returnReason?: string; viewedAt?: number; adoptedAt?: number; versionId?: string; adoptedRevision?: number
}
export interface SaveFormalVersionInput {
  readonly spaceId: string; readonly mutationId: string; readonly candidateId: string; readonly target: FormalVersionTarget
  readonly title: string; readonly content: string; readonly contentDigest: string; readonly baseRevision: number
  readonly attemptId: string; readonly rootSessionId: string; readonly taskId: string; readonly memberId: string
  readonly turn: number; readonly answerSeq: number; readonly skill: AttemptSkillPin; readonly invocation: VerifiedInvocation
}
export interface FormalVersion extends SaveFormalVersionInput { readonly id: string; readonly revision: number; readonly createdAt: number }
export interface FormalVersionScope { readonly spaceId: string; readonly projectId: string | null; readonly pageId: string; readonly documentId: string }
/** 由 Host 注入的正式版本存储（对应 studio history）；本模块不直接写文件。 */
export interface FormalVersionStore {
  current(scope: FormalVersionScope): Promise<{ readonly revision: number } | null>
  findByMutation(mutationId: string): Promise<FormalVersion | null>
  saveVersion(input: SaveFormalVersionInput): Promise<FormalVersion | null>
  readVersion(id: string): Promise<FormalVersion | null>
}
export interface ActivityRecord {
  readonly id: string; readonly action: 'candidate_created' | 'viewed' | 'returned' | 'adopted'; readonly candidateId: string
  readonly attemptId: string; readonly taskId: string; readonly memberId: string; readonly at: number
  readonly reason?: string; readonly versionId?: string; readonly revision?: number
}
export interface YesterdayStats {
  readonly from: number; readonly to: number; readonly candidatesCreated: number; readonly viewed: number
  readonly returned: number; readonly adopted: number; readonly activityEvents: number; readonly unread: number; readonly reviewPending: number
}
export interface FormalSummary {
  readonly origin: 'live'; readonly candidates: number; readonly unread: number; readonly reviewPending: number
  readonly returned: number; readonly adopted: number; readonly activity: number; readonly yesterday: YesterdayStats | null
}
export interface HistoryListItem {
  readonly id: string; readonly origin: ResultOrigin; readonly originLabel: string; readonly badge: HistoryBadge
  readonly title: string; readonly createdAt: number | null; readonly verified: boolean; readonly readOnly: boolean
}
export interface HistoryListResult { readonly origin: ResultOrigin; readonly items: readonly HistoryListItem[]; readonly total: number; readonly limit: number; readonly offset: number; readonly truncated: boolean }
export interface PagedResult<T> { readonly items: readonly T[]; readonly total: number; readonly limit: number; readonly offset: number; readonly truncated: boolean }
export type LoadHistoryResult = { readonly ok: true; readonly origin: ResultOrigin; readonly loaded: number; readonly updated: number; readonly total: number } | FailureResult
export interface IngestCandidateInput {
  readonly attempt: AttemptBinding; readonly evidence: EvidenceBundle; readonly title?: string; readonly input?: CandidateInput
  readonly parentCandidateId?: string; readonly reworkReason?: string; readonly actorId?: string
}
export type IngestCandidateResult = { readonly ok: true; readonly created: boolean; readonly candidate: CandidateRecord } | FailureResult
export type CandidateMutationResult = { readonly ok: true; readonly changed: boolean; readonly value: CandidateRecord } | FailureResult
export type AdoptResult = { readonly ok: true; readonly changed: boolean; readonly candidate: CandidateRecord; readonly version: FormalVersion } | FailureResult
export interface ResultHistoryCoreOptions {
  readonly spaceId: string; readonly versions: FormalVersionStore; readonly attachments?: AttachmentReader
  readonly now?: () => number; readonly maxCandidates?: number; readonly maxHistoryPerOrigin?: number
}
export interface ResultHistoryCore {
  readonly spaceId: string
  loadHistory(input: { readonly origin: ResultOrigin | string; readonly records: readonly unknown[] }): LoadHistoryResult
  listHistory(input: { readonly origin: ResultOrigin | string; readonly limit?: number; readonly offset?: number }): HistoryListResult
  getHistoryDetail(input: { readonly origin: ResultOrigin | string; readonly id: string }): HistoryDetail | null
  listCandidates(input?: { readonly status?: CandidateStatus }): readonly CandidateRecord[]
  listUnread(input?: { readonly limit?: number; readonly offset?: number }): PagedResult<CandidateRecord>
  listReviewQueue(input?: { readonly limit?: number; readonly offset?: number }): PagedResult<CandidateRecord>
  listReturnedCandidates(): readonly CandidateRecord[]
  getCandidate(id: string): CandidateRecord | null
  getCandidateTrace(id: string): readonly CandidateRecord[] | null
  listActivity(): readonly ActivityRecord[]
  formalSummary(range?: { readonly from: number; readonly to: number }): FormalSummary
  yesterdayStats(range: { readonly from: number; readonly to: number }): YesterdayStats
  ingestCandidate(input: IngestCandidateInput): Promise<IngestCandidateResult>
  markViewed(input: { readonly origin: ResultOrigin | string; readonly candidateId: string; readonly actorId?: string }): Promise<CandidateMutationResult>
  returnCandidate(input: { readonly origin: ResultOrigin | string; readonly candidateId: string; readonly reason: string; readonly actorId?: string }): Promise<CandidateMutationResult>
  adoptCandidate(input: { readonly origin: ResultOrigin | string; readonly candidateId: string; readonly expectedRevision: number; readonly mutationId: string; readonly actorId?: string }): Promise<AdoptResult>
}
