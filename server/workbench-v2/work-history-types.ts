/**
 * Work history shared types, constants and error (plan 8.7/8.8).
 * Pure declarations only: no I/O, no storage and no model/session access.
 */

export const HISTORY_LINK_ROLES = ['main', 'execution', 'source'] as const
export type HistoryLinkRole = (typeof HISTORY_LINK_ROLES)[number]

export const HISTORY_ACCESS_LEVELS = ['write', 'read', 'revoked'] as const
export type HistoryAccess = (typeof HISTORY_ACCESS_LEVELS)[number]

export const HISTORY_SESSION_STATES = ['available', 'offline', 'deleted', 'denied', 'unknown'] as const
export type HistorySessionState = (typeof HISTORY_SESSION_STATES)[number]

export const HISTORY_SESSION_PURPOSES = [
  'work-main', 'work-execution', 'work-source', 'control', 'ordinary', 'group',
] as const
export type HistorySessionPurpose = (typeof HISTORY_SESSION_PURPOSES)[number]

/** Which native session purpose may back a frozen version link role. */
export const ROLE_SESSION_PURPOSES: Readonly<Record<HistoryLinkRole, readonly HistorySessionPurpose[]>> = {
  main: ['work-main'],
  execution: ['work-execution'],
  // A source reference may cite the originating work's main conversation or a
  // dedicated source conversation; control/ordinary/group chats never qualify.
  source: ['work-source', 'work-main'],
}

export const PAGE_SHORT_NAMES: Readonly<Record<string, string>> = {
  'wechat-article': '公众号',
  posters: '营销海报',
  'product-images': '产品图',
  'poster-remake': '海报复刻',
  'detail-page': '电商详情',
  xiaohongshu: '小红书',
  titles: '标题',
  copy: '文案',
  moments: '朋友圈',
  'live-script': '直播文字稿',
  extension: '素材拓展',
  business: '商务',
  legal: '合规',
  'product-hub': '产品中心',
  position: '产品定位',
  control: '总控',
  tasks: '任务',
  projects: '项目',
  team: '团队',
  panels: '面板',
  knowledge: '知识库',
  memory: '记忆',
  'video-script': '视频脚本',
  voice: '配音',
  'digital-human': '数字人',
}

export const UNNAMED_WORK_TITLE = '未命名' as const
export const DEFAULT_WORK_TITLE_MAX_LENGTH = 24
export const DEFAULT_HISTORY_TIME_ZONE = 'Asia/Shanghai'
export const DEFAULT_HISTORY_PAGE_SIZE = 20
export const MAX_HISTORY_PAGE_SIZE = 100

export type HistoryErrorCode =
  | 'INVALID_SCOPE'
  | 'INVALID_LIMIT'
  | 'INVALID_CURSOR'
  | 'INVALID_ROLE'
  | 'INVALID_DISPLAY_NO'
  | 'INVALID_ORDINAL'
  | 'INVALID_TIME_ZONE'
  | 'INVALID_FILTER'
  | 'INVALID_PROJECT_ID'

export class HistoryError extends Error {
  readonly code: HistoryErrorCode
  constructor(code: HistoryErrorCode, message: string) {
    super(message)
    this.name = 'HistoryError'
    this.code = code
  }
}

// ---------------------------------------------------------------------------
// Trusted snapshot records (injected; never loaded by this module)
// ---------------------------------------------------------------------------

export type HistoryWorkStatus = 'active' | 'archived'

export interface HistoryWorkRecord {
  readonly spaceId: string
  /** `null` is a deliberate uncategorized partition, never a missing value. */
  readonly projectId: string | null
  readonly pageId: string
  /** Stable work ID; titles/renames do not rebuild it. */
  readonly documentId: string
  readonly kind: string
  /** User-named or confirmed title; sanitized before any display/search. */
  readonly title?: string | null
  /** Trusted project-scoped stable number, e.g. "001"; never derived from list length. */
  readonly displayNo: string | number
  readonly revision: number
  readonly currentVersionId?: string | null
  readonly status: HistoryWorkStatus
  readonly createdAt: number
  readonly updatedAt: number
  /** Effective access supplied by the trusted Host; revoked rows are hidden. */
  readonly access: HistoryAccess
  /** Optional trusted page short-name override. */
  readonly pageLabel?: string | null
}

export interface VersionAssetRecord {
  /** Stable asset reference only; URLs are not accepted or echoed. */
  readonly assetId: string
  readonly slotId?: string | null
  readonly status?: 'available' | 'missing' | 'denied'
}

export interface HistoryVersionRecord {
  readonly spaceId: string
  readonly documentId: string
  /** Immutable version ID. */
  readonly versionId: string
  /** 1-based ordinal used for the V1/V2/... label. */
  readonly ordinal: number
  readonly parentVersionId?: string | null
  readonly baseRevision: number
  readonly mutationId?: string | null
  /** Internal renderer input; intentionally not returned by read projections. */
  readonly snapshotRef?: string | null
  readonly renderVersion?: string | number | null
  readonly assetRefs?: readonly VersionAssetRecord[]
  readonly createdAt: number
  readonly origin?: string
  /** Optional per-version access; defaults to the work's access. */
  readonly access?: HistoryAccess
}

export interface HistoryVersionLinkRecord {
  readonly spaceId: string
  readonly documentId: string
  readonly versionId: string
  readonly role: HistoryLinkRole
  /** Unique key for this frozen link row. */
  readonly linkId: string
  /** Real native session ID. Must never be invented or substituted. */
  readonly sessionId?: string | null
  readonly turnId?: string | null
  readonly attemptId?: string | null
  /** Binding version at the time the version was saved (positive integer). */
  readonly bindingVersion: number | null
  readonly originVersionId?: string | null
  readonly createdAt?: number | null
  readonly access?: HistoryAccess
}

export interface HistorySessionRecord {
  readonly spaceId: string
  readonly sessionId: string
  readonly state: HistorySessionState
  readonly access: HistoryAccess
  /** Trusted native session purpose, used to stop cross-purpose conversation leaks. */
  readonly purpose: HistorySessionPurpose
  /** When present, a main-session conversation must belong to the same project. */
  readonly projectId?: string | null
  /** When present, a main-session conversation must belong to the same work. */
  readonly documentId?: string | null
  /** Informational only; old frozen links are never rejected for stale current versions. */
  readonly bindingVersion?: number | null
}

export interface HistorySnapshot {
  readonly works: readonly HistoryWorkRecord[]
  readonly versions: readonly HistoryVersionRecord[]
  readonly links: readonly HistoryVersionLinkRecord[]
  readonly sessions: readonly HistorySessionRecord[]
}

/**
 * Trusted caller context: which space/projects this viewer may read or write.
 * Absent project keys mean no access. Uncategorized works require an explicit
 * `uncategorized: 'read' | 'write'`; they never fall back to all-space access.
 */
export interface HistoryReadScope {
  readonly spaceId: string
  readonly projects: Readonly<Record<string, 'read' | 'write'>>
  readonly uncategorized?: 'none' | 'read' | 'write'
}

export type EffectiveWorkAccess = 'read' | 'write'

// ---------------------------------------------------------------------------
// Result types
// ---------------------------------------------------------------------------

export interface HistoryWorkActions {
  readonly canOpen: true
  readonly canContinue: boolean
  readonly canRename: boolean
  readonly canOpenConversation: boolean
}

export interface HistoryWorkSummary {
  readonly spaceId: string
  readonly projectId: string | null
  readonly pageId: string
  readonly pageLabel: string
  readonly kind: string
  readonly documentId: string
  /** Stable trusted display number, kept separate from the version label. */
  readonly displayNo: string
  readonly title: string
  /** `页面短名 · 作品短题 · 项目内稳定序号` */
  readonly displayName: string
  readonly status: HistoryWorkStatus
  readonly revision: number
  readonly latestVersionId: string
  readonly latestOrdinal: number
  readonly latestVersionLabel: string
  readonly latestVersionAt: number
  readonly versionCount: number
  readonly currentVersionVisible: boolean
  readonly updatedAt: number
  readonly readOnly: boolean
  readonly actions: HistoryWorkActions
}

export interface HistoryWorksFilter {
  /** `undefined` = every authorized project; `null` = uncategorized only. */
  readonly projectId?: string | null
  readonly pageId?: string
  readonly status?: HistoryWorkStatus
  /** Matches sanitized display name/title only, never raw prompts or internal IDs. */
  readonly query?: string
  readonly limit?: number
  readonly cursor?: string | null
}

export interface HistoryWorksPage {
  readonly spaceId: string
  /** Visible rows only; total counts only authorized matches. */
  readonly rows: readonly HistoryWorkSummary[]
  readonly total: number
  readonly limit: number
  readonly nextCursor: string | null
}

export interface HistoryVersionActions {
  readonly canRead: true
  readonly canContinueFrom: boolean
  readonly canRename: false
}

export interface HistoryVersionItem {
  readonly versionId: string
  readonly ordinal: number
  /** `V{ordinal}` */
  readonly label: string
  readonly parentVersionId: string | null
  readonly baseRevision: number
  readonly createdAt: number
  readonly origin: string
  readonly renderVersion: string | number | null
  readonly isCurrent: boolean
  readonly readOnly: boolean
  readonly canOpenConversation: boolean
  readonly actions: HistoryVersionActions
}

export interface HistoryAssetProjection {
  readonly assetId: string
  readonly slotId: string | null
  readonly available: boolean
  readonly reason: 'missing' | 'denied' | 'unavailable' | null
}

export interface ConversationTargetFields {
  readonly role: HistoryLinkRole
  readonly documentId: string
  readonly versionId: string
  readonly linkId: string | null
}

export type ConversationOfflineReason = 'session-offline' | 'session-unverified'

export type ConversationUnavailableReason =
  | 'link-ambiguous'
  | 'link-invalid'
  | 'link-access-revoked'
  | 'link-not-found'
  | 'link-selection-required'
  | 'session-deleted'
  | 'session-denied'
  | 'session-access-revoked'
  | 'session-purpose-mismatch'
  | 'session-project-mismatch'
  | 'session-work-mismatch'
  | 'session-space-mismatch'
  | 'session-ambiguous'

export interface VerifiedConversation extends ConversationTargetFields {
  readonly status: 'verified'
  readonly linkId: string
  readonly sessionId: string
  readonly turnId: string | null
  readonly attemptId: string | null
  readonly originVersionId: string | null
  readonly bindingVersion: number
  readonly retryable: false
  readonly canStartNewConversation: false
}

export interface UnboundConversation extends ConversationTargetFields {
  readonly status: 'unbound'
  readonly reason: 'no-session-link'
  readonly retryable: false
  readonly canStartNewConversation: boolean
}

export interface OfflineConversation extends ConversationTargetFields {
  readonly status: 'offline'
  readonly reason: ConversationOfflineReason
  readonly retryable: true
  readonly canStartNewConversation: false
}

export interface UnavailableConversation extends ConversationTargetFields {
  readonly status: 'unavailable'
  readonly reason: ConversationUnavailableReason
  readonly retryable: false
  readonly canStartNewConversation: boolean
  readonly candidateLinkIds?: readonly string[]
}

export type ConversationResolution =
  | VerifiedConversation
  | UnboundConversation
  | OfflineConversation
  | UnavailableConversation

export type ConversationStatus = ConversationResolution['status']

export interface VersionLinkProjection {
  readonly linkId: string
  readonly role: HistoryLinkRole
  readonly attemptId: string | null
  readonly turnId: string | null
  readonly originVersionId: string | null
  readonly bindingVersion: number
  readonly createdAt: number | null
  readonly conversationStatus: ConversationStatus
  readonly available: boolean
  readonly reason: string | null
}

export interface HistoryParentProjection {
  readonly versionId: string
  readonly available: boolean
  readonly ordinal: number | null
  readonly label: string | null
}

export interface HistoryVersionDetail extends HistoryVersionItem {
  readonly spaceId: string
  readonly projectId: string | null
  readonly pageId: string
  readonly workTitle: string
  readonly workDisplayName: string
  readonly parent: HistoryParentProjection | null
  readonly assets: readonly HistoryAssetProjection[]
  readonly links: readonly VersionLinkProjection[]
}

// ---------------------------------------------------------------------------
// Knowledge index projection types (plan 8.8)
// ---------------------------------------------------------------------------

export interface KnowledgeIndexInclusion {
  readonly documentId: string
  readonly versionId: string
  /** Trusted source-side short code (e.g. "R17"); never a path, URL or session ID. */
  readonly shortRef: string
  /** Explicit owner confirmation that this version is included. */
  readonly included: boolean
  readonly saved: boolean
  /** Default listed set is adopted versions only. */
  readonly adopted: boolean
  /** Confirmed safe to show to directory readers. */
  readonly publicToDirectory: boolean
}

export interface KnowledgeDirectoryCapability {
  readonly writable: boolean
  readonly accessConfirmed: boolean
}

export interface KnowledgeIndexRequest {
  readonly scope: HistoryReadScope
  readonly snapshot: HistorySnapshot
  readonly inclusions: readonly KnowledgeIndexInclusion[]
  /** Project whose index file is being viewed; `null` means uncategorized dynamic view. */
  readonly projectId: string | null
  readonly requestedMode?: 'static' | 'dynamic'
  readonly directory?: KnowledgeDirectoryCapability
  readonly timeZone?: string
}

export interface KnowledgeIndexAction<Label extends string> {
  readonly label: Label
  readonly ref: string
}

/**
 * One rendered table row. Deliberately contains only display cells, trusted
 * short codes and action cells: no real document/version/session IDs, paths,
 * URLs, credentials or timestamps rendered as raw private data.
 */
export interface KnowledgeIndexRow {
  readonly workTitle: string
  readonly pageLabel: string
  readonly versionLabel: string
  readonly updatedAt: number
  readonly updatedLabel: string
  readonly shortRef: string | null
  readonly detail: KnowledgeIndexAction<'打开'> | null
  readonly conversation: KnowledgeIndexAction<'查看'> | null
}

export interface KnowledgeIndexProjection {
  readonly mode: 'static' | 'dynamic'
  readonly projectId: string | null
  readonly timeZone: string
  readonly rows: readonly KnowledgeIndexRow[]
  /** This module is pure; the caller owns any file write. */
  readonly writesPerformed: 0
}
