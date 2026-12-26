import type { WorkbenchCatalog } from './catalog.ts'

/** Shared constants, errors and contracts for the P5-22/23 archive core. */

export const ARCHIVE_ACTIONS = ['archive'] as const
export type ArchiveAction = (typeof ARCHIVE_ACTIONS)[number]

export const ARCHIVE_DEFAULT_RETENTION_DAYS = 30
export const ARCHIVE_DEFAULT_LOCAL_TIME = '03:00'
export const ARCHIVE_DEFAULT_CADENCE = 'daily' as const
export const ARCHIVE_POLICY_SCOPE = 'archive-only' as const
export const ARCHIVE_SCHEMA_VERSION = 1 as const

export class ArchiveError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'ArchiveError'
    this.code = code
  }
}

export interface ArchiveReason {
  readonly code: string
  readonly message: string
}

const REASON_MESSAGES: Readonly<Record<string, string>> = {
  SESSION_ARCHIVED: '会话已归档',
  SESSION_STATUS_UNKNOWN: '会话状态未知或不是 active',
  SESSION_VERIFICATION_PENDING: '会话尚未完成原生核验',
  SESSION_VERIFICATION_MISSING: '原生会话缺失，无法核实',
  SESSION_VERIFICATION_DENIED: '当前空间无权访问原生会话',
  SESSION_VERIFICATION_OFFLINE: '原生会话离线，无法核实',
  SESSION_VERIFICATION_UNKNOWN: '原生会话状态未知',
  ACTIVE_BINDING: '会话仍被活动绑定引用',
  CURRENT_LEAD: '会话是当前主管',
  ALREADY_ARCHIVED: '会话已经归档',
  ARCHIVE_RESULT_UNKNOWN: '此前归档提交结果不明，等待对账，不重发',
  ALREADY_PROCESSED_TODAY: '本业务日已处理过该会话',
  EVIDENCE_MISSING: '缺少交付与保护证据记录',
  EVIDENCE_INVALID: '证据字段不完整、损坏或无法核实',
  STATE_UNKNOWN: '会话状态未知',
  NOT_CONCLUDED: '会话尚未结案',
  PINNED: '会话已置顶',
  LEGAL_HOLD: '会话处于法律保留',
  RUNNING: '会话或任务仍在运行',
  PENDING_APPROVAL: '会话有待审批事项',
  UNFINISHED_CHILDREN: '仍有未结束子项',
  PENDING_DELIVERY: '仍有待交付成果',
  UNVERIFIED_ATTACHMENT: '仍有未核验附件',
  OUTCOME_ONLY_IN_CHAT: '唯一成果仍只在聊天中，未落盘',
  PROJECT_REFERENCE_MISSING: '关联项目不在当前空间',
  PROJECT_STATE_UNKNOWN: '关联项目的保护状态无法核实',
  PROJECT_PROTECTED: '关联项目受保护',
  LAST_ACTIVITY_UNKNOWN: '最后真实活动时间缺失或无法核实',
  NOT_OLD_ENOUGH: '最后真实活动未满保留天数',
}

export function reasonFor(code: string): ArchiveReason {
  return { code, message: REASON_MESSAGES[code] ?? code }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function archiveIdempotencyKey(
  spaceId: string,
  businessDate: string,
  sessionId: string,
  action: ArchiveAction = 'archive',
): string {
  return `archive:v1:${JSON.stringify([spaceId, businessDate, sessionId, action])}`
}

// --- Policy -----------------------------------------------------------------

export interface ArchivePolicy {
  readonly spaceId: string
  readonly enabled: boolean
  readonly timeZone: string | null
  readonly localTime: string
  readonly cadence: 'daily'
  readonly retentionDays: number
  readonly scope: 'archive-only'
  readonly confirmedBy: string | null
  readonly confirmedAt: string | null
  readonly policyVersion: number
  readonly updatedAt: string | null
}

export interface ArchivePolicyConfirmation {
  readonly confirmed: true
  readonly confirmedBy: string
  readonly spaceId: string
  readonly timeZone: string
  readonly localTime: string
  readonly cadence: 'daily'
  readonly retentionDays: number
  readonly scope: 'archive-only'
  /** Optional optimistic binding to the policy version the user reviewed. */
  readonly policyVersion?: number
}

export interface ArchiveCapabilities {
  readonly nativeArchive: boolean
  readonly nativeRestore: boolean
  readonly nativeReadback: boolean
  readonly officialTrigger: boolean
  readonly permissions: boolean
}

export interface EnableArchivePolicyInput {
  readonly spaceId?: string
  readonly timeZone: string
  readonly localTime?: string
  readonly cadence?: 'daily'
  readonly retentionDays?: number
  readonly scope: 'archive-only'
  readonly confirmation?: ArchivePolicyConfirmation
  readonly capabilities?: ArchiveCapabilities
}

export type ArchivePolicyResult =
  | { readonly ok: true; readonly policy: ArchivePolicy }
  | { readonly ok: false; readonly code: string; readonly message: string }

// --- Evidence and preview ---------------------------------------------------

export type ArchiveProjectState = 'clear' | 'protected' | 'unknown'

export interface ArchiveSessionSnapshot {
  readonly spaceId: string
  readonly sessionId: string
  readonly useKind: SessionUse
  readonly projectId: string | null
  readonly pageId: string | null
  readonly documentId: string | null
  readonly workspaceId: string | null
  readonly parentSessionId: string | null
  readonly rootSessionId: string | null
  readonly bindingVersion: number
  readonly verification: SessionVerification
  readonly status: string
  readonly updatedAt: string
}

/**
 * Facts not present in the catalog schema: delivery evidence, pins, legal
 * holds, native running/approval state, attachments, outcome location and
 * project-level protection. Missing/incomplete evidence excludes the session.
 */
export interface ArchiveSessionEvidence {
  readonly sessionId?: string
  readonly projectIds?: readonly string[]
  readonly projectStates?: Readonly<Record<string, ArchiveProjectState>>
  readonly lastRealActivityAt: string | null
  readonly concluded: boolean
  readonly pinned: boolean
  readonly legalHold: boolean
  readonly running: boolean
  readonly pendingApprovals: boolean
  readonly unfinishedChildren: boolean
  readonly pendingDelivery: boolean
  readonly unverifiedAttachments: boolean
  readonly uniqueOutcomeOnlyInChat: boolean
  readonly stateKnown: boolean
  readonly archived?: boolean
}

export interface ArchiveEvidenceQuery {
  readonly spaceId: string
  readonly sessionId: string
  readonly projectIds: readonly string[]
  readonly session: ArchiveSessionSnapshot
}

export type ReadArchiveEvidence = (
  query: ArchiveEvidenceQuery,
) => ArchiveSessionEvidence | null | undefined | Promise<ArchiveSessionEvidence | null | undefined>

export interface ArchivePreviewInput {
  readonly spaceId?: string
  readonly timeZone?: string
  readonly retentionDays?: number
  readonly readEvidence?: ReadArchiveEvidence
}

export interface ArchivePreviewEntry {
  readonly spaceId: string
  readonly sessionId: string
  readonly useKind: SessionUse
  readonly projectIds: readonly string[]
  readonly bindingVersion: number
  readonly sessionUpdatedAt: string
  readonly verification: SessionVerification
  readonly status: string
  readonly lastRealActivityAt: string | null
  readonly eligible: boolean
  readonly reasons: readonly ArchiveReason[]
}

export type ArchivePreviewResult =
  | {
    readonly ok: true
    readonly spaceId: string
    readonly timeZone: string
    readonly now: string
    readonly businessDate: string
    readonly retentionDays: number
    readonly threshold: string
    readonly thresholdLocal: string
    readonly total: number
    readonly candidateCount: number
    readonly excludedCount: number
    readonly candidates: readonly ArchivePreviewEntry[]
    readonly excluded: readonly ArchivePreviewEntry[]
    readonly entries: readonly ArchivePreviewEntry[]
  }
  | { readonly ok: false; readonly code: string; readonly message: string }

// --- Native callback and run results ---------------------------------------

export interface ArchiveNativeRequest {
  readonly spaceId: string
  readonly sessionId: string
  readonly businessDate: string
  readonly action: ArchiveAction
  readonly idempotencyKey: string
  readonly expectedBindingVersion: number
  readonly expectedSessionUpdatedAt: string
  readonly policyVersion: number
}

export interface NativeArchiveReadback {
  readonly state: 'archived' | 'available' | 'missing' | 'denied' | 'offline' | 'unknown'
  readonly sessionId?: string
  readonly archiveId?: string
  readonly archivedAt?: string
  readonly restoreRef?: string
}

export type ArchiveNativeResult =
  | { readonly outcome: 'archived'; readonly readback: NativeArchiveReadback }
  | { readonly outcome: 'not-submitted'; readonly reason?: string }
  | { readonly outcome: 'rejected'; readonly reason?: string }
  | { readonly outcome: 'unknown'; readonly reason?: string }

/** The only path that may archive a native session. This module never edits native logs itself. */
export type ArchiveNative = (request: ArchiveNativeRequest) => ArchiveNativeResult | Promise<ArchiveNativeResult>

export interface NativeArchiveStateRequest {
  readonly spaceId: string
  readonly sessionId: string
  readonly businessDate: string
  readonly action: ArchiveAction
  readonly archiveId?: string
}

export type ReadNativeArchiveState = (
  request: NativeArchiveStateRequest,
) => NativeArchiveReadback | Promise<NativeArchiveReadback>

export interface RunArchiveInput {
  readonly spaceId?: string
  readonly readEvidence?: ReadArchiveEvidence
  readonly archiveNative?: ArchiveNative
  readonly readNativeArchiveState?: ReadNativeArchiveState
}

export interface ArchiveRunItemResult {
  readonly sessionId: string
  readonly businessDate: string
  readonly action: ArchiveAction
  readonly status: 'confirmed' | 'failed' | 'unknown' | 'skipped' | 'already-processed'
  readonly reasonCode?: string
  readonly reasons?: readonly ArchiveReason[]
  readonly archiveId?: string
  readonly archivedAt?: string
  readonly restoreRef?: string
}

export interface ArchiveReconcileItem {
  readonly sessionId: string
  readonly businessDate: string
  readonly previousStatus: string
  readonly status: 'pending' | 'submitted' | 'confirmed' | 'unknown'
  readonly reasonCode?: string
  readonly archiveId?: string
  readonly archivedAt?: string
  readonly restoreRef?: string
}

export interface ReconcileArchiveInput {
  readonly spaceId?: string
  readonly readNativeArchiveState?: ReadNativeArchiveState
}

export interface ReconcileArchiveResult {
  readonly ok: boolean
  readonly code: string
  readonly message?: string
  readonly spaceId: string
  readonly checked: number
  readonly confirmed: number
  readonly unresolved: number
  readonly items: readonly ArchiveReconcileItem[]
}

export interface ArchiveRunResult {
  readonly ok: boolean
  readonly code: string
  readonly message?: string
  readonly spaceId: string
  readonly enabled: boolean
  readonly businessDate: string | null
  readonly submitted: number
  readonly confirmed: number
  readonly failed: number
  readonly unknown: number
  readonly skipped: number
  readonly items: readonly ArchiveRunItemResult[]
  readonly reconciled?: ReconcileArchiveResult
}

// --- Internal row / context shapes shared by the implementation modules -----

export type SessionUse = 'space-lead' | 'project-lead' | 'member' | 'page-run' | 'ordinary'
export type SessionVerification = 'verified' | 'pending' | 'missing' | 'archived' | 'denied' | 'offline' | 'unknown'

export interface PolicyRow {
  space_id: string
  enabled: number
  time_zone: string
  local_time: string
  cadence: 'daily'
  retention_days: number
  scope: 'archive-only'
  confirmed_by: string | null
  confirmed_at: string | null
  policy_version: number
  updated_at: string
}

export interface SessionRow {
  space_id: string
  session_id: string
  use_kind: SessionUse
  project_id: string | null
  page_id: string | null
  document_id: string | null
  workspace_id: string | null
  parent_session_id: string | null
  root_session_id: string | null
  binding_version: number
  verification: SessionVerification
  status: string
  updated_at: string
}

export interface AttemptRow {
  attempt_id: string
  status: string
  project_id: string | null
}

export interface ActionRow {
  space_id: string
  business_date: string
  session_id: string
  action: ArchiveAction
  status: 'pending' | 'submitted' | 'confirmed' | 'skipped' | 'failed' | 'unknown'
  reason_code: string | null
  policy_version: number | null
  binding_version: number | null
  session_updated_at: string | null
  last_real_activity_at: string | null
  submitted_at: string | null
  resolved_at: string | null
  result_ref: string | null
  created_at: string
  updated_at: string
}

export interface ArchiveResultRef {
  readonly archiveId?: string
  readonly archivedAt?: string
  readonly restoreRef?: string
}

export interface EvaluationContext {
  readonly catalog: WorkbenchCatalog
  readonly spaceId: string
  readonly timeZone: string
  readonly retentionDays: number
  readonly thresholdMs: number
  readonly businessDate: string
  readonly readEvidence?: ReadArchiveEvidence
}
