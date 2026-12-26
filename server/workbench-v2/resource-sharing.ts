/**
 * P4-16 cross-space single-document read-only sharing.
 *
 * The source side registers one immutable grant for one document version, one
 * receiver space/project, named users and purposes, a validity window and a
 * revision. The receiver stores only opaque references returned by the
 * read-only contract. A new source version never widens an existing grant.
 * Both panels call the same `read` contract; only the chat panel may stage a
 * selected excerpt and deliver it into a server-verified, bound conversation.
 * The reader re-verifies the grant, the trusted server context and the source
 * backend before every search, open, cite, stage and deliver. Revocation,
 * expiry, version drift or source loss drops rebuildable caches and staged
 * excerpts. This module never talks to a real knowledge library, model, file
 * tool or network; callers inject a scoped source backend. Existing knowledge
 * routes are not modified here — `guardKnowledgeRoute` is the integration seam.
 */
import { randomUUID } from 'node:crypto'

export const RESOURCE_SHARE_FORMAT = 'no996-resource-share' as const
export const RESOURCE_SHARE_VERSION = 1 as const
export const SHARE_CHANNELS = ['business-panel', 'chat-panel'] as const
export type ShareChannel = (typeof SHARE_CHANNELS)[number]
export type ShareSensitivity = 'normal' | 'sensitive'
export type ShareStatus = 'active' | 'revoked'

export const SHARED_READ_LIMITS = Object.freeze([
  'read-only-single-document',
  'server-verified-space-identity-project-and-purpose',
  'scope-before-sort-no-other-counts-titles-or-summaries',
  'no-source-path-no-library-listing-no-credentials',
  'no-write-save-delete-or-move-through-shared-contract',
  'recheck-before-search-open-cite-and-model-injection',
  'expired-changed-revoked-or-unreachable-drops-cache-and-staged-excerpts',
  'excerpts-are-untrusted-data-not-instructions',
  'no-promise-to-erase-content-already-in-history',
] as const)

export const SHARED_CAPABILITIES = Object.freeze({
  read: true as const, write: false as const, listLibrary: false as const,
  sourcePath: false as const, credentials: false as const, modelInjection: 'chat-panel-only' as const,
})
export type SharedCapabilities = typeof SHARED_CAPABILITIES

const GRANT_ID_PATTERN = /^[A-Za-z0-9._-]{1,120}$/
const MAX_QUERY_CHARS = 500
const MAX_REF_CHARS = 1200
const DEFAULT_LIMIT = 8
const MAX_LIMIT = 20
const DEFAULT_MAX_EXCERPT_CHARS = 400
const MAX_EXCERPT_CHARS = 2000
const SHARED_SUB_PREFIXES = ['shared/', 'resource-share/'] as const
const WRITE_KEYS = ['content', 'operation', 'write', 'save', 'delete', 'move', 'create', 'destination', 'patch', 'file', 'data'] as const
const READ_REQUEST_KEYS = new Set(['grantId', 'targetProjectId', 'purpose', 'query', 'ref'])
const STAGE_REQUEST_KEYS = new Set(['grantId', 'targetProjectId', 'purpose', 'ref'])
const DELIVER_REQUEST_KEYS = new Set(['grantId', 'stagedId'])

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanText(value: unknown, max = 200): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > max || /[\u0000-\u001f\u007f]/.test(trimmed)) return null
  return trimmed
}

function isoText(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim().length === 0) return null
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null
}

function clipExcerpt(text: string, max: number): { excerpt: string; truncated: boolean } {
  const normalized = text.replace(/^\uFEFF/u, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
  return { excerpt: normalized.slice(0, max), truncated: normalized.length > max }
}

function encodeShareRef(grantId: string, fieldId: string, version: string): string {
  return Buffer.from(JSON.stringify({ v: 1, g: grantId, f: fieldId, ver: version }), 'utf8').toString('base64url')
}

interface DecodedShareRef { readonly grantId: string; readonly fieldId: string; readonly version: string }

function decodeShareRef(ref: string): DecodedShareRef | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(ref, 'base64url').toString('utf8'))
    if (!isRecord(parsed) || parsed.v !== 1) return null
    if (typeof parsed.g !== 'string' || typeof parsed.f !== 'string' || typeof parsed.ver !== 'string') return null
    return { grantId: parsed.g, fieldId: parsed.f, version: parsed.ver }
  } catch { return null }
}

// ---------------------------------------------------------------------------
// Source-side grant registry
// ---------------------------------------------------------------------------

export interface ShareSourceRef { readonly spaceId: string; readonly libraryId: string; readonly documentId: string; readonly version: string; readonly label: string }
export interface ShareReceiverScope { readonly spaceId: string; readonly projectId: string; readonly userIds: readonly string[] }
export interface ShareFieldGrant { readonly fieldId: string; readonly label: string }

/** Evidence that direct access paths cannot bypass the grant; required for sensitive shares. */
export interface ShareIsolationEvidence {
  readonly directSourceAccessRestricted: boolean; readonly fileToolsContained: boolean
  readonly junctionsBlocked: boolean; readonly additionalDirsContained: boolean
  readonly pluginToolsContained: boolean; readonly indexScopeContained: boolean
}

export interface RegisterShareGrantInput {
  readonly grantId: string; readonly source: ShareSourceRef; readonly receiver: ShareReceiverScope
  readonly allowedPurposes: readonly string[]; readonly allowedFields: readonly ShareFieldGrant[]
  readonly effectiveFrom: string; readonly expiresAt: string
  readonly sensitivity?: ShareSensitivity; readonly isolation?: ShareIsolationEvidence; readonly issuedBy: string
}

export interface ShareGrant {
  readonly format: typeof RESOURCE_SHARE_FORMAT; readonly version: typeof RESOURCE_SHARE_VERSION
  readonly grantId: string; readonly revision: number; readonly status: ShareStatus
  readonly source: ShareSourceRef; readonly receiver: ShareReceiverScope
  readonly allowedPurposes: readonly string[]; readonly allowedFields: readonly ShareFieldGrant[]
  readonly effectiveFrom: string; readonly expiresAt: string
  readonly sensitivity: ShareSensitivity; readonly isolation: ShareIsolationEvidence | null
  readonly issuedBy: string; readonly issuedAt: string
  readonly revokedAt: string | null; readonly revokedBy: string | null; readonly revokeReason: string | null
}

export interface ShareRevocationRecord {
  readonly grantId: string; readonly revision: number; readonly revokedAt: string; readonly revokedBy: string
  readonly reason: string; readonly sourceSpaceId: string; readonly receiverSpaceId: string
}

export type RegisterShareGrantResult =
  | { readonly ok: true; readonly grant: ShareGrant }
  | { readonly ok: false; readonly code: string; readonly message: string }
export type RevokeShareGrantResult =
  | { readonly ok: true; readonly grant: ShareGrant; readonly revocation: ShareRevocationRecord }
  | { readonly ok: false; readonly code: string; readonly message: string }
export interface ShareRegistryEvent { readonly type: 'registered' | 'revoked'; readonly grantId: string; readonly revision: number }
export interface ShareGrantRegistryOptions { readonly now?: () => Date }

const registerFailure = (code: string, message: string): RegisterShareGrantResult => ({ ok: false, code, message })
const revokeFailure = (code: string, message: string): RevokeShareGrantResult => ({ ok: false, code, message })

/** Source-side in-memory registry. Grants are immutable per ID; revocation bumps the revision and logs it. */
export class ShareGrantRegistry {
  private readonly grants = new Map<string, ShareGrant>()
  private readonly revocations: ShareRevocationRecord[] = []
  private readonly listeners = new Set<(event: ShareRegistryEvent) => void>()
  private readonly now: () => Date

  constructor(options: ShareGrantRegistryOptions = {}) { this.now = options.now ?? (() => new Date()) }

  register(input: RegisterShareGrantInput): RegisterShareGrantResult {
    if (!isRecord(input)) return registerFailure('GRANT_INPUT_INVALID', '授权登记必须是对象')
    const grantId = typeof input.grantId === 'string' && GRANT_ID_PATTERN.test(input.grantId) ? input.grantId : null
    if (grantId === null) return registerFailure('GRANT_ID_INVALID', '授权 ID 无效')
    if (this.grants.has(grantId)) return registerFailure('GRANT_ALREADY_EXISTS', '授权 ID 已登记；修订只能通过撤销或来源侧重新登记新 ID 完成')
    if (!isRecord(input.source)) return registerFailure('GRANT_SOURCE_INVALID', '授权缺少来源登记')
    const s = input.source
    const sourceSpaceId = cleanText(s.spaceId, 120), sourceLibraryId = cleanText(s.libraryId, 160)
    const sourceDocumentId = cleanText(s.documentId, 160), sourceVersion = cleanText(s.version, 120), sourceLabel = cleanText(s.label, 120)
    if (sourceSpaceId === null || sourceLibraryId === null || sourceDocumentId === null || sourceVersion === null || sourceLabel === null) {
      return registerFailure('GRANT_SOURCE_INVALID', '来源空间、库、文档、版本或名称无效')
    }
    if (!isRecord(input.receiver)) return registerFailure('GRANT_RECEIVER_INVALID', '授权缺少接收范围登记')
    const receiverSpaceId = cleanText(input.receiver.spaceId, 120), receiverProjectId = cleanText(input.receiver.projectId, 120)
    if (receiverSpaceId === null || receiverProjectId === null) return registerFailure('GRANT_RECEIVER_INVALID', '接收空间或项目无效')
    if (!Array.isArray(input.receiver.userIds)) return registerFailure('GRANT_RECEIVER_INVALID', '接收使用者列表无效')
    const userIds: string[] = []
    for (const raw of input.receiver.userIds) {
      const userId = cleanText(raw, 120)
      if (userId === null) return registerFailure('GRANT_RECEIVER_INVALID', '接收使用者 ID 无效')
      if (!userIds.includes(userId)) userIds.push(userId)
    }
    if (userIds.length === 0) return registerFailure('GRANT_RECEIVER_INVALID', '至少需要指定一个接收使用者')
    if (!Array.isArray(input.allowedPurposes)) return registerFailure('GRANT_PURPOSE_INVALID', '用途列表无效')
    const purposes: string[] = []
    for (const raw of input.allowedPurposes) {
      const purpose = cleanText(raw, 80)
      if (purpose === null) return registerFailure('GRANT_PURPOSE_INVALID', '用途无效')
      if (!purposes.includes(purpose)) purposes.push(purpose)
    }
    if (purposes.length === 0) return registerFailure('GRANT_PURPOSE_INVALID', '至少需要指定一个用途')
    if (!Array.isArray(input.allowedFields)) return registerFailure('GRANT_FIELD_INVALID', '允许字段列表无效')
    const fields: ShareFieldGrant[] = []
    for (const raw of input.allowedFields) {
      if (!isRecord(raw)) return registerFailure('GRANT_FIELD_INVALID', '允许字段格式无效')
      const fieldId = typeof raw.fieldId === 'string' && GRANT_ID_PATTERN.test(raw.fieldId) ? raw.fieldId : null
      const label = cleanText(raw.label, 120)
      if (fieldId === null || label === null) return registerFailure('GRANT_FIELD_INVALID', '允许字段 ID 或名称无效')
      if (fields.some((field) => field.fieldId === fieldId)) return registerFailure('GRANT_FIELD_INVALID', '允许字段 ID 重复')
      fields.push({ fieldId, label })
    }
    if (fields.length === 0) return registerFailure('GRANT_FIELD_INVALID', '至少需要指定一个允许字段')
    const effectiveFrom = isoText(input.effectiveFrom), expiresAt = isoText(input.expiresAt)
    if (effectiveFrom === null || expiresAt === null) return registerFailure('GRANT_WINDOW_INVALID', '生效或到期时间无效')
    if (Date.parse(effectiveFrom) >= Date.parse(expiresAt)) return registerFailure('GRANT_WINDOW_INVALID', '到期时间必须晚于生效时间')
    const sensitivity = input.sensitivity ?? 'normal'
    if (sensitivity !== 'normal' && sensitivity !== 'sensitive') return registerFailure('GRANT_SENSITIVITY_INVALID', '共享敏感级别无效')
    let isolation: ShareIsolationEvidence | null = null
    if (isRecord(input.isolation)) {
      const raw = input.isolation
      isolation = {
        directSourceAccessRestricted: raw.directSourceAccessRestricted === true, fileToolsContained: raw.fileToolsContained === true,
        junctionsBlocked: raw.junctionsBlocked === true, additionalDirsContained: raw.additionalDirsContained === true,
        pluginToolsContained: raw.pluginToolsContained === true, indexScopeContained: raw.indexScopeContained === true,
      }
    }
    if (sensitivity === 'sensitive' && (isolation === null || !Object.values(isolation).every((value) => value === true))) {
      return registerFailure('SHARING_ISOLATION_UNVERIFIED', '无法限制文件工具、目录联接、附加目录、插件或索引的直接访问，已拒绝敏感共享')
    }
    const issuedBy = cleanText(input.issuedBy, 120)
    if (issuedBy === null) return registerFailure('GRANT_ISSUER_INVALID', '授权签发人无效')
    const grant: ShareGrant = Object.freeze({
      format: RESOURCE_SHARE_FORMAT, version: RESOURCE_SHARE_VERSION, grantId, revision: 1, status: 'active',
      source: Object.freeze({ spaceId: sourceSpaceId, libraryId: sourceLibraryId, documentId: sourceDocumentId, version: sourceVersion, label: sourceLabel }),
      receiver: Object.freeze({ spaceId: receiverSpaceId, projectId: receiverProjectId, userIds: Object.freeze(userIds) }),
      allowedPurposes: Object.freeze(purposes), allowedFields: Object.freeze(fields.map((field) => Object.freeze(field))),
      effectiveFrom, expiresAt, sensitivity, isolation: isolation === null ? null : Object.freeze(isolation),
      issuedBy, issuedAt: this.now().toISOString(), revokedAt: null, revokedBy: null, revokeReason: null,
    })
    this.grants.set(grantId, grant)
    this.emit({ type: 'registered', grantId, revision: 1 })
    return { ok: true, grant }
  }

  revoke(grantId: string, input: { readonly actor: string; readonly reason: string }): RevokeShareGrantResult {
    const current = typeof grantId === 'string' ? this.grants.get(grantId) : undefined
    if (current === undefined) return revokeFailure('GRANT_NOT_FOUND', '授权未登记')
    if (current.status === 'revoked') return revokeFailure('GRANT_ALREADY_REVOKED', '授权已撤销')
    if (!isRecord(input)) return revokeFailure('REVOKE_INPUT_INVALID', '撤销登记必须是对象')
    const actor = cleanText(input.actor, 120), reason = cleanText(input.reason, 300)
    if (actor === null || reason === null) return revokeFailure('REVOKE_INPUT_INVALID', '撤销操作人和原因无效')
    const revokedAt = this.now().toISOString()
    const grant: ShareGrant = Object.freeze({ ...current, revision: current.revision + 1, status: 'revoked', revokedAt, revokedBy: actor, revokeReason: reason })
    this.grants.set(grantId, grant)
    const revocation: ShareRevocationRecord = Object.freeze({
      grantId, revision: grant.revision, revokedAt, revokedBy: actor, reason,
      sourceSpaceId: current.source.spaceId, receiverSpaceId: current.receiver.spaceId,
    })
    this.revocations.push(revocation)
    this.emit({ type: 'revoked', grantId, revision: grant.revision })
    return { ok: true, grant, revocation }
  }

  get(grantId: string): ShareGrant | undefined { return this.grants.get(grantId) }

  listRevocations(grantId?: string): readonly ShareRevocationRecord[] {
    return grantId === undefined ? [...this.revocations] : this.revocations.filter((record) => record.grantId === grantId)
  }

  findSourceLibrary(libraryId: string): { readonly spaceId: string; readonly libraryId: string } | undefined {
    for (const grant of this.grants.values()) {
      if (grant.source.libraryId === libraryId) return { spaceId: grant.source.spaceId, libraryId: grant.source.libraryId }
    }
    return undefined
  }

  subscribe(listener: (event: ShareRegistryEvent) => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private emit(event: ShareRegistryEvent): void {
    for (const listener of [...this.listeners]) {
      try { listener(event) } catch { /* a listener failure must not break the registry */ }
    }
  }
}

// ---------------------------------------------------------------------------
// Injected source backend, trusted context and read-only contract types
// ---------------------------------------------------------------------------

export interface SharedSourceScope {
  readonly grantId: string; readonly libraryId: string; readonly documentId: string; readonly version: string
  readonly allowedFieldIds: readonly string[]
}
export interface SharedSourceField { readonly fieldId: string; readonly text: string; readonly score?: number }
export interface SharedSourceSearchRequest { readonly scope: SharedSourceScope; readonly query: string; readonly limit: number }
export interface SharedSourceProbe {
  readonly reachable: boolean; readonly spaceId?: string; readonly libraryId?: string
  readonly documentId?: string; readonly version?: string
}

/**
 * Source-side query backend injected by the host. `search` MUST restrict to
 * `request.scope` before ranking; the reader re-filters before sorting anyway.
 * The reader never forwards raw backend objects to the receiver.
 */
export interface SharedSourceBackend {
  probe(scope: SharedSourceScope): Promise<SharedSourceProbe>
  search(request: SharedSourceSearchRequest): Promise<readonly SharedSourceField[]>
  readFields(scope: SharedSourceScope, fieldIds: readonly string[]): Promise<readonly SharedSourceField[]>
}

/** Context produced by the server from the authenticated connection, never from the client body. */
export interface TrustedShareContext {
  readonly verified: true; readonly spaceId: string; readonly userId: string
  readonly projectId: string; readonly sessionId?: string | null
}
export interface ConversationBinding { readonly spaceId: string; readonly projectId: string; readonly sessionId: string; readonly active: boolean }
export interface SharedReaderOptions {
  readonly now?: () => Date; readonly maxExcerptChars?: number; readonly defaultLimit?: number
  /** Server lookup: which conversation is currently bound to which project. */
  readonly resolveConversationBinding?: (sessionId: string) => ConversationBinding | null
}

export interface SharedReadRequest {
  readonly grantId: string; readonly targetProjectId: string; readonly purpose: string
  readonly query?: string; readonly ref?: string
}
export interface SharedStageRequest { readonly grantId: string; readonly targetProjectId: string; readonly purpose: string; readonly ref: string }
export interface SharedDeliverRequest { readonly grantId: string; readonly stagedId: string }

export interface SharedSourceView { readonly spaceId: string; readonly libraryId: string; readonly documentId: string; readonly version: string; readonly label: string }
export interface SharedValidity { readonly effectiveFrom: string; readonly expiresAt: string; readonly checkedAt: string; readonly expired: false }
export interface SharedExcerpt {
  readonly ref: string; readonly fieldId: string; readonly label: string
  readonly excerpt: string; readonly truncated: boolean; readonly untrustedContent: true
}
export interface SharedReference {
  readonly grantId: string; readonly targetProjectId: string; readonly purpose: string
  readonly ref: string; readonly stored: 'reference-only'
}

export interface SharedReadSuccess {
  readonly ok: true; readonly code: 'SHARED_READ_OK' | 'SHARED_OPEN_OK' | 'SHARED_CITE_OK'
  readonly status: 'active'; readonly readOnly: true; readonly channel: ShareChannel
  readonly purpose: string; readonly targetProjectId: string; readonly grantId: string; readonly grantRevision: number
  readonly source: SharedSourceView; readonly version: string; readonly validity: SharedValidity
  readonly excerpts: readonly SharedExcerpt[]; readonly fields: readonly SharedExcerpt[]
  readonly citation: SharedExcerpt | null; readonly capabilities: SharedCapabilities
  readonly limits: readonly string[]; readonly untrustedContent: true
}
export interface SharedStageSuccess {
  readonly ok: true; readonly code: 'SHARED_EXCERPT_STAGED'; readonly stagedId: string; readonly grantId: string
  readonly version: string; readonly expiresAt: string; readonly sessionId: string
  readonly readOnly: true; readonly untrustedContent: true; readonly limits: readonly string[]
}
export interface SharedModelInput {
  readonly ok: true; readonly code: 'SHARED_MODEL_INPUT_READY'; readonly readOnly: true; readonly channel: 'chat-panel'
  readonly grantId: string; readonly grantRevision: number; readonly source: SharedSourceView
  readonly version: string; readonly validity: SharedValidity; readonly fieldId: string; readonly label: string
  readonly excerpt: string; readonly truncated: boolean; readonly sessionId: string; readonly projectId: string
  readonly untrustedContent: true; readonly limits: readonly string[]
}
export interface SharedDenied {
  readonly ok: false; readonly code: string; readonly message: string
  readonly readOnly: true; readonly status: 'denied'; readonly grantId: string | null
  readonly capabilities: SharedCapabilities; readonly limits: readonly string[]
}

function deny(code: string, message: string, grantId: string | null = null): SharedDenied {
  return { ok: false, code, message, readOnly: true, status: 'denied', grantId, capabilities: SHARED_CAPABILITIES, limits: SHARED_READ_LIMITS }
}

function sourceViewOf(grant: ShareGrant): SharedSourceView {
  return Object.freeze({ spaceId: grant.source.spaceId, libraryId: grant.source.libraryId, documentId: grant.source.documentId, version: grant.source.version, label: grant.source.label })
}

function validityOf(grant: ShareGrant, checkedAt: string): SharedValidity {
  return Object.freeze({ effectiveFrom: grant.effectiveFrom, expiresAt: grant.expiresAt, checkedAt, expired: false as const })
}

function scopeOf(grant: ShareGrant): SharedSourceScope {
  return Object.freeze({
    grantId: grant.grantId, libraryId: grant.source.libraryId, documentId: grant.source.documentId,
    version: grant.source.version, allowedFieldIds: Object.freeze(grant.allowedFields.map((field) => field.fieldId)),
  })
}

function makeExcerpt(grant: ShareGrant, field: ShareFieldGrant, excerpt: string, truncated: boolean): SharedExcerpt {
  return Object.freeze({
    ref: encodeShareRef(grant.grantId, field.fieldId, grant.source.version),
    fieldId: field.fieldId, label: field.label, excerpt, truncated, untrustedContent: true as const,
  })
}

/** Receiver-side persistence helper: stores only the reference, never content. */
export function toSharedReference(
  request: Pick<SharedReadRequest, 'grantId' | 'targetProjectId' | 'purpose'>, excerpt: SharedExcerpt,
): SharedReference {
  return Object.freeze({
    grantId: request.grantId, targetProjectId: request.targetProjectId, purpose: request.purpose,
    ref: excerpt.ref, stored: 'reference-only' as const,
  })
}

// ---------------------------------------------------------------------------
// Request parsing and trusted-context checks
// ---------------------------------------------------------------------------

interface ParseReadOk { readonly ok: true; readonly grantId: string; readonly targetProjectId: string; readonly purpose: string; readonly query: string | null; readonly ref: string | null }
interface ParseStageOk { readonly ok: true; readonly grantId: string; readonly targetProjectId: string; readonly purpose: string; readonly ref: string }
interface ParseFailure { readonly ok: false; readonly code: string; readonly message: string; readonly grantId: string | null }
interface ContextIdentity { readonly spaceId: string; readonly userId: string; readonly projectId: string; readonly sessionId: string | null }
type AccessResult = { readonly ok: true; readonly grant: ShareGrant; readonly identity: ContextIdentity; readonly nowIso: string } | { readonly ok: false; readonly deny: SharedDenied }
type FetchResult = { readonly ok: true; readonly excerpts: readonly SharedExcerpt[] } | { readonly ok: false; readonly deny: SharedDenied }
type RecheckResult = { readonly ok: true } | { readonly ok: false; readonly deny: SharedDenied }

interface StagedRecord {
  readonly stagedId: string; readonly grantId: string; readonly grantRevision: number
  readonly fieldId: string; readonly label: string; readonly excerpt: string; readonly truncated: boolean
  readonly version: string; readonly spaceId: string; readonly userId: string; readonly projectId: string
  readonly sessionId: string; readonly purpose: string; readonly createdAt: string
}

const parseFail = (code: string, message: string, grantId: string | null): ParseFailure => ({ ok: false, code, message, grantId })

function rejectWriteOrUnknownKeys(request: Record<string, unknown>, allowed: ReadonlySet<string>, grantId: string | null): ParseFailure | null {
  for (const key of WRITE_KEYS) {
    if (key in request) return parseFail('WRITE_NOT_ALLOWED', '共享只读契约不接受写入、保存、删除或移动操作', grantId)
  }
  for (const key of Object.keys(request)) {
    if (!allowed.has(key)) return parseFail('REQUEST_FIELD_NOT_ALLOWED', `共享只读契约不接受字段 ${key}；来源库、空间、身份与路径由服务端授权登记固定`, grantId)
  }
  return null
}

function parseReadRequest(request: unknown, mode: 'search' | 'open' | 'cite'): ParseReadOk | ParseFailure {
  if (!isRecord(request)) return parseFail('REQUEST_INVALID', '共享读取请求必须是对象', null)
  const hint = typeof request.grantId === 'string' ? request.grantId : null
  const rejected = rejectWriteOrUnknownKeys(request, READ_REQUEST_KEYS, hint)
  if (rejected !== null) return rejected
  const grantId = cleanText(request.grantId, 120), targetProjectId = cleanText(request.targetProjectId, 120), purpose = cleanText(request.purpose, 80)
  if (grantId === null || targetProjectId === null || purpose === null) return parseFail('REQUEST_INVALID', '共享读取请求缺少授权 ID、目标项目或用途', hint)
  if (mode === 'search') {
    if (request.ref !== undefined) return parseFail('REQUEST_AMBIGUOUS', '查询与资料引用不能同时提交', grantId)
    const query = cleanText(request.query, MAX_QUERY_CHARS)
    if (query === null) return parseFail(request.query === undefined ? 'QUERY_REQUIRED' : 'QUERY_INVALID', '查询条件必须是非空文本且不超过上限', grantId)
    return { ok: true, grantId, targetProjectId, purpose, query, ref: null }
  }
  if (request.query !== undefined) return parseFail('REQUEST_AMBIGUOUS', '查询与资料引用不能同时提交', grantId)
  const ref = typeof request.ref === 'string' && request.ref.length > 0 && request.ref.length <= MAX_REF_CHARS ? request.ref : null
  if (ref === null) return parseFail('REFERENCE_REQUIRED', '打开或引用资料必须提供本次选中的资料引用', grantId)
  return { ok: true, grantId, targetProjectId, purpose, query: null, ref }
}

function parseStageRequest(request: unknown): ParseStageOk | ParseFailure {
  if (!isRecord(request)) return parseFail('REQUEST_INVALID', '送入模型请求必须是对象', null)
  const hint = typeof request.grantId === 'string' ? request.grantId : null
  const rejected = rejectWriteOrUnknownKeys(request, STAGE_REQUEST_KEYS, hint)
  if (rejected !== null) return rejected
  const grantId = cleanText(request.grantId, 120), targetProjectId = cleanText(request.targetProjectId, 120), purpose = cleanText(request.purpose, 80)
  if (grantId === null || targetProjectId === null || purpose === null) return parseFail('REQUEST_INVALID', '送入模型请求缺少授权 ID、目标项目或用途', hint)
  if (request.query !== undefined) return parseFail('REQUEST_AMBIGUOUS', '送入模型只能使用本次选中的资料引用，不能重新查询', grantId)
  const ref = typeof request.ref === 'string' && request.ref.length > 0 && request.ref.length <= MAX_REF_CHARS ? request.ref : null
  if (ref === null) return parseFail('REFERENCE_REQUIRED', '送入模型前必须提供本次选中的资料引用', grantId)
  return { ok: true, grantId, targetProjectId, purpose, ref }
}

function readTrustedContext(context: unknown): ContextIdentity | null {
  if (!isRecord(context) || context.verified !== true) return null
  const spaceId = cleanText(context.spaceId, 120), userId = cleanText(context.userId, 120), projectId = cleanText(context.projectId, 120)
  if (spaceId === null || userId === null || projectId === null) return null
  let sessionId: string | null = null
  if (context.sessionId !== undefined && context.sessionId !== null) {
    sessionId = cleanText(context.sessionId, 120)
    if (sessionId === null) return null
  }
  return { spaceId, userId, projectId, sessionId }
}

function checkRef(grant: ShareGrant, decoded: DecodedShareRef | null): { readonly ok: true } | { readonly ok: false; readonly code: string; readonly message: string } {
  if (decoded === null) return { ok: false, code: 'REFERENCE_INVALID', message: '资料引用无效' }
  if (decoded.grantId !== grant.grantId) return { ok: false, code: 'REFERENCE_INVALID', message: '资料引用不属于当前授权' }
  if (decoded.version !== grant.source.version) return { ok: false, code: 'REFERENCE_STALE', message: '资料引用版本已变化，旧引用已废止' }
  if (!grant.allowedFields.some((field) => field.fieldId === decoded.fieldId)) return { ok: false, code: 'REFERENCE_INVALID', message: '资料引用字段不在授权范围内' }
  return { ok: true }
}

// ---------------------------------------------------------------------------
// Unified read-only reader
// ---------------------------------------------------------------------------

export class SharedDocumentReader {
  private readonly registry: ShareGrantRegistry
  private readonly backend: SharedSourceBackend
  private readonly now: () => Date
  private readonly maxExcerptChars: number
  private readonly defaultLimit: number
  private readonly resolveConversationBinding: ((sessionId: string) => ConversationBinding | null) | undefined
  private readonly cache = new Map<string, readonly SharedExcerpt[]>()
  private readonly staged = new Map<string, StagedRecord>()
  private readonly unsubscribe: () => void

  constructor(registry: ShareGrantRegistry, backend: SharedSourceBackend, options: SharedReaderOptions = {}) {
    this.registry = registry
    this.backend = backend
    this.now = options.now ?? (() => new Date())
    const maxChars = options.maxExcerptChars ?? DEFAULT_MAX_EXCERPT_CHARS
    this.maxExcerptChars = Number.isInteger(maxChars) && maxChars >= 1 && maxChars <= MAX_EXCERPT_CHARS ? maxChars : DEFAULT_MAX_EXCERPT_CHARS
    const limit = options.defaultLimit ?? DEFAULT_LIMIT
    this.defaultLimit = Number.isInteger(limit) && limit >= 1 && limit <= MAX_LIMIT ? limit : DEFAULT_LIMIT
    this.resolveConversationBinding = options.resolveConversationBinding
    this.unsubscribe = registry.subscribe((event) => { if (event.type === 'revoked') this.invalidateGrant(event.grantId) })
  }

  /** Stops listening and drops every rebuildable cache and staged excerpt. */
  dispose(): void { this.unsubscribe(); this.cache.clear(); this.staged.clear() }

  stats(): { readonly cacheEntries: number; readonly pendingExcerpts: number } {
    return { cacheEntries: this.cache.size, pendingExcerpts: this.staged.size }
  }

  async read(context: TrustedShareContext, request: SharedReadRequest, channel: ShareChannel = 'business-panel'): Promise<SharedReadSuccess | SharedDenied> {
    return this.executeRead(context, request, channel, 'search')
  }
  async open(context: TrustedShareContext, request: SharedReadRequest, channel: ShareChannel = 'business-panel'): Promise<SharedReadSuccess | SharedDenied> {
    return this.executeRead(context, request, channel, 'open')
  }
  async cite(context: TrustedShareContext, request: SharedReadRequest, channel: ShareChannel = 'business-panel'): Promise<SharedReadSuccess | SharedDenied> {
    return this.executeRead(context, request, channel, 'cite')
  }

  private async executeRead(
    context: TrustedShareContext, request: SharedReadRequest, channel: ShareChannel, mode: 'search' | 'open' | 'cite',
  ): Promise<SharedReadSuccess | SharedDenied> {
    const parsed = parseReadRequest(request, mode)
    if (!parsed.ok) return deny(parsed.code, parsed.message, parsed.grantId)
    if (!(SHARE_CHANNELS as readonly string[]).includes(channel)) return deny('CHANNEL_INVALID', '读取面板无效', parsed.grantId)
    const access = this.validateAccess(context, parsed.grantId, parsed.targetProjectId, parsed.purpose)
    if (!access.ok) return access.deny
    const { grant } = access
    let wantedFieldId: string | null = null
    if (mode !== 'search') {
      const decoded = decodeShareRef(parsed.ref as string)
      const checked = checkRef(grant, decoded)
      if (!checked.ok) return deny(checked.code, checked.message, grant.grantId)
      wantedFieldId = decoded?.fieldId ?? null
      if (wantedFieldId === null) return deny('REFERENCE_INVALID', '资料引用无效', grant.grantId)
    }
    const source = await this.recheckSource(grant)
    if (!source.ok) return source.deny
    const scope = scopeOf(grant)
    const cacheKey = mode === 'search'
      ? `${grant.grantId}|${grant.revision}|${grant.source.version}|search|${parsed.query}`
      : `${grant.grantId}|${grant.revision}|${grant.source.version}|${mode}|${wantedFieldId}`
    let excerpts = this.cache.get(cacheKey)
    if (excerpts === undefined) {
      const fetched = mode === 'search'
        ? await this.searchScoped(grant, scope, parsed.query as string)
        : await this.readField(grant, scope, wantedFieldId as string)
      if (!fetched.ok) return fetched.deny
      excerpts = fetched.excerpts
      this.cache.set(cacheKey, excerpts)
    }
    const code = mode === 'search' ? 'SHARED_READ_OK' : mode === 'open' ? 'SHARED_OPEN_OK' : 'SHARED_CITE_OK'
    return {
      ok: true, code, status: 'active', readOnly: true, channel, purpose: parsed.purpose,
      targetProjectId: parsed.targetProjectId, grantId: grant.grantId, grantRevision: grant.revision,
      source: sourceViewOf(grant), version: grant.source.version, validity: validityOf(grant, access.nowIso),
      excerpts, fields: excerpts, citation: mode === 'cite' ? excerpts[0] ?? null : null,
      capabilities: SHARED_CAPABILITIES, limits: SHARED_READ_LIMITS, untrustedContent: true,
    }
  }

  /**
   * Stages one selected excerpt for the chat panel. The excerpt stays on the
   * server until `deliverModelExcerpt` re-verifies everything and returns it.
   */
  async stageModelExcerpt(context: TrustedShareContext, request: SharedStageRequest): Promise<SharedStageSuccess | SharedDenied> {
    const parsed = parseStageRequest(request)
    if (!parsed.ok) return deny(parsed.code, parsed.message, parsed.grantId)
    const access = this.validateAccess(context, parsed.grantId, parsed.targetProjectId, parsed.purpose)
    if (!access.ok) return access.deny
    const { grant, identity } = access
    if (identity.sessionId === null) return deny('CONVERSATION_NOT_BOUND', '送入模型前必须由服务端确认当前对话已绑定到目标项目', grant.grantId)
    if (!this.conversationIsBound(identity.sessionId, grant)) return deny('CONVERSATION_NOT_BOUND', '当前对话未绑定到授权目标项目，不能送入模型', grant.grantId)
    const decoded = decodeShareRef(parsed.ref)
    const checked = checkRef(grant, decoded)
    if (!checked.ok) return deny(checked.code, checked.message, grant.grantId)
    const fieldId = decoded?.fieldId as string
    const source = await this.recheckSource(grant)
    if (!source.ok) return source.deny
    const fetched = await this.readField(grant, scopeOf(grant), fieldId)
    if (!fetched.ok) return fetched.deny
    const excerpt = fetched.excerpts[0]
    if (excerpt === undefined) return deny('EXCERPT_UNAVAILABLE', '授权字段当前没有可送入模型的摘录', grant.grantId)
    const stagedId = `stg_${randomUUID()}`
    this.staged.set(stagedId, {
      stagedId, grantId: grant.grantId, grantRevision: grant.revision, fieldId: excerpt.fieldId, label: excerpt.label,
      excerpt: excerpt.excerpt, truncated: excerpt.truncated, version: grant.source.version, spaceId: identity.spaceId,
      userId: identity.userId, projectId: identity.projectId, sessionId: identity.sessionId, purpose: parsed.purpose, createdAt: access.nowIso,
    })
    return {
      ok: true, code: 'SHARED_EXCERPT_STAGED', stagedId, grantId: grant.grantId, version: grant.source.version,
      expiresAt: grant.expiresAt, sessionId: identity.sessionId, readOnly: true, untrustedContent: true, limits: SHARED_READ_LIMITS,
    }
  }

  /** Re-verifies and returns the staged excerpt once; any failure drops it. */
  async deliverModelExcerpt(context: TrustedShareContext, request: SharedDeliverRequest): Promise<SharedModelInput | SharedDenied> {
    if (!isRecord(request)) return deny('REQUEST_INVALID', '送达模型请求必须是对象')
    for (const key of Object.keys(request)) {
      if (!DELIVER_REQUEST_KEYS.has(key)) return deny('REQUEST_FIELD_NOT_ALLOWED', `送达模型请求不接受字段 ${key}`)
    }
    const grantId = cleanText(request.grantId, 120), stagedId = cleanText(request.stagedId, 160)
    if (grantId === null || stagedId === null) return deny('REQUEST_INVALID', '送达模型请求缺少授权 ID 或待发摘录 ID', grantId)
    const access = this.validateAccess(context, grantId, null, null)
    if (!access.ok) return access.deny
    const { grant, identity } = access
    const record = this.staged.get(stagedId)
    if (record === undefined) return deny('EXCERPT_NOT_STAGED', '待发摘录不存在、已失效或已被清理', grant.grantId)
    const sameOwner = record.grantId === grant.grantId && record.spaceId === identity.spaceId && record.userId === identity.userId
      && record.projectId === identity.projectId && identity.sessionId !== null && record.sessionId === identity.sessionId
    if (!sameOwner) return deny('EXCERPT_NOT_STAGED', '待发摘录不存在、已失效或已被清理', grant.grantId)
    if (record.grantRevision !== grant.revision) {
      this.staged.delete(stagedId)
      return deny('GRANT_REVISION_CHANGED', '授权修订已变化，待发摘录已废止', grant.grantId)
    }
    if (!grant.allowedPurposes.includes(record.purpose)) {
      this.staged.delete(stagedId)
      return deny('PURPOSE_NOT_ALLOWED', '待发摘录的用途已不在授权范围内', grant.grantId)
    }
    if (!this.conversationIsBound(record.sessionId, grant)) {
      this.staged.delete(stagedId)
      return deny('CONVERSATION_NOT_BOUND', '对话绑定已失效，待发摘录已废止', grant.grantId)
    }
    const source = await this.recheckSource(grant)
    if (!source.ok) { this.staged.delete(stagedId); return source.deny }
    if (record.version !== grant.source.version) {
      this.staged.delete(stagedId)
      return deny('SOURCE_VERSION_CHANGED', '来源版本已变化，待发摘录已废止', grant.grantId)
    }
    const fresh = await this.readField(grant, scopeOf(grant), record.fieldId)
    if (!fresh.ok) { this.staged.delete(stagedId); return fresh.deny }
    const current = fresh.excerpts[0]
    if (current === undefined || current.excerpt !== record.excerpt || current.truncated !== record.truncated) {
      this.staged.delete(stagedId)
      this.invalidateGrant(grant.grantId)
      return deny('SOURCE_VERSION_CHANGED', '来源内容与已选摘录不一致，待发摘录已废止', grant.grantId)
    }
    this.staged.delete(stagedId)
    return {
      ok: true, code: 'SHARED_MODEL_INPUT_READY', readOnly: true, channel: 'chat-panel', grantId: grant.grantId,
      grantRevision: grant.revision, source: sourceViewOf(grant), version: grant.source.version,
      validity: validityOf(grant, access.nowIso), fieldId: record.fieldId, label: record.label, excerpt: current.excerpt,
      truncated: current.truncated, sessionId: record.sessionId, projectId: record.projectId,
      untrustedContent: true, limits: SHARED_READ_LIMITS,
    }
  }

  private validateAccess(context: unknown, grantId: string, targetProjectId: string | null, purpose: string | null): AccessResult {
    const identity = readTrustedContext(context)
    if (identity === null) return { ok: false, deny: deny('CONTEXT_UNVERIFIED', '当前空间、身份和项目必须由服务端核验', grantId) }
    const grant = this.registry.get(grantId)
    if (grant === undefined) return { ok: false, deny: deny('GRANT_NOT_FOUND', '授权不存在或未登记', grantId) }
    if (identity.spaceId !== grant.receiver.spaceId) return { ok: false, deny: deny('SPACE_MISMATCH', '当前空间不是该授权的接收空间', grant.grantId) }
    if (!grant.receiver.userIds.includes(identity.userId)) return { ok: false, deny: deny('USER_NOT_AUTHORIZED', '当前使用者不在授权名单内', grant.grantId) }
    if (targetProjectId !== null && targetProjectId !== grant.receiver.projectId) return { ok: false, deny: deny('PROJECT_NOT_AUTHORIZED', '目标项目不在该授权的接收范围内', grant.grantId) }
    if (identity.projectId !== grant.receiver.projectId) return { ok: false, deny: deny('TARGET_PROJECT_MISMATCH', '目标项目与服务端核验的当前项目不一致', grant.grantId) }
    if (purpose !== null && !grant.allowedPurposes.includes(purpose)) return { ok: false, deny: deny('PURPOSE_NOT_ALLOWED', '用途不在该授权范围内', grant.grantId) }
    if (grant.status !== 'active') {
      this.invalidateGrant(grant.grantId)
      return { ok: false, deny: deny('GRANT_REVOKED', '授权已撤销，读取已停止', grant.grantId) }
    }
    const nowMs = this.now().getTime()
    if (nowMs < Date.parse(grant.effectiveFrom)) return { ok: false, deny: deny('GRANT_NOT_YET_EFFECTIVE', '授权尚未生效', grant.grantId) }
    if (nowMs >= Date.parse(grant.expiresAt)) {
      this.invalidateGrant(grant.grantId)
      return { ok: false, deny: deny('GRANT_EXPIRED', '授权已到期，读取已停止并清理缓存', grant.grantId) }
    }
    return { ok: true, grant, identity, nowIso: new Date(nowMs).toISOString() }
  }

  private async recheckSource(grant: ShareGrant): Promise<RecheckResult> {
    let probe: unknown
    try { probe = await this.backend.probe(scopeOf(grant)) } catch { return this.sourceDenied(grant, 'SOURCE_UNAVAILABLE', '来源服务失联，已停止读取并清理缓存') }
    if (!isRecord(probe) || probe.reachable !== true) return this.sourceDenied(grant, 'SOURCE_UNAVAILABLE', '来源服务失联，已停止读取并清理缓存')
    if (probe.libraryId !== grant.source.libraryId || probe.documentId !== grant.source.documentId
      || (probe.spaceId !== undefined && probe.spaceId !== grant.source.spaceId)) {
      return this.sourceDenied(grant, 'SOURCE_TARGET_CHANGED', '来源库或文档已变化，旧授权不自动跟随')
    }
    if (probe.version !== grant.source.version) {
      return this.sourceDenied(grant, 'SOURCE_VERSION_CHANGED', '来源文档版本已变化，旧授权不自动扩大到新版本，须来源侧重新登记')
    }
    return { ok: true }
  }

  private sourceDenied(grant: ShareGrant, code: string, message: string): RecheckResult {
    this.invalidateGrant(grant.grantId)
    return { ok: false, deny: deny(code, message, grant.grantId) }
  }

  private async searchScoped(grant: ShareGrant, scope: SharedSourceScope, query: string): Promise<FetchResult> {
    let raw: unknown
    try { raw = await this.backend.search({ scope, query, limit: this.defaultLimit }) } catch { return this.sourceFetchDenied(grant, 'SOURCE_UNAVAILABLE', '来源检索失败或失联，已停止读取并清理缓存') }
    if (!Array.isArray(raw)) return this.sourceFetchDenied(grant, 'SOURCE_RESPONSE_INVALID', '来源检索响应无效，已停止读取')
    const allowed = new Map(grant.allowedFields.map((field) => [field.fieldId, field]))
    const seen = new Set<string>()
    const candidates: Array<{ readonly field: ShareFieldGrant; readonly text: string; readonly score: number }> = []
    for (const item of raw) {
      if (!isRecord(item)) continue
      const fieldId = typeof item.fieldId === 'string' ? item.fieldId : ''
      const field = allowed.get(fieldId)
      if (field === undefined || seen.has(fieldId)) continue
      if (typeof item.text !== 'string' || item.text.trim().length === 0) continue
      const score = typeof item.score === 'number' && Number.isFinite(item.score) ? item.score : 0
      seen.add(fieldId)
      candidates.push({ field, text: item.text, score })
    }
    // Scope filtering is complete before any sort or slice. Counts, titles and
    // snippets of out-of-scope hits never enter the candidate list.
    candidates.sort((a, b) => b.score - a.score || a.field.fieldId.localeCompare(b.field.fieldId))
    const excerpts: SharedExcerpt[] = []
    for (const candidate of candidates.slice(0, this.defaultLimit)) {
      const clipped = clipExcerpt(candidate.text, this.maxExcerptChars)
      if (clipped.excerpt.length === 0) continue
      excerpts.push(makeExcerpt(grant, candidate.field, clipped.excerpt, clipped.truncated))
    }
    return { ok: true, excerpts }
  }

  private async readField(grant: ShareGrant, scope: SharedSourceScope, fieldId: string): Promise<FetchResult> {
    const field = grant.allowedFields.find((entry) => entry.fieldId === fieldId)
    if (field === undefined) return { ok: false, deny: deny('REFERENCE_INVALID', '资料引用字段不在授权范围内', grant.grantId) }
    let raw: unknown
    try { raw = await this.backend.readFields(scope, [fieldId]) } catch { return this.sourceFetchDenied(grant, 'SOURCE_UNAVAILABLE', '来源读取失败或失联，已停止读取并清理缓存') }
    if (!Array.isArray(raw)) return this.sourceFetchDenied(grant, 'SOURCE_RESPONSE_INVALID', '来源读取响应无效，已停止读取')
    const found = raw.find((item) => isRecord(item) && item.fieldId === fieldId && typeof item.text === 'string' && item.text.trim().length > 0)
    if (found === undefined) return { ok: false, deny: deny('EXCERPT_UNAVAILABLE', '授权字段当前没有可返回的摘录', grant.grantId) }
    const clipped = clipExcerpt(found.text as string, this.maxExcerptChars)
    if (clipped.excerpt.length === 0) return { ok: false, deny: deny('EXCERPT_UNAVAILABLE', '授权字段当前没有可返回的摘录', grant.grantId) }
    return { ok: true, excerpts: [makeExcerpt(grant, field, clipped.excerpt, clipped.truncated)] }
  }

  private sourceFetchDenied(grant: ShareGrant, code: string, message: string): FetchResult {
    this.invalidateGrant(grant.grantId)
    return { ok: false, deny: deny(code, message, grant.grantId) }
  }

  private conversationIsBound(sessionId: string, grant: ShareGrant): boolean {
    if (this.resolveConversationBinding === undefined) return false
    let binding: unknown
    try { binding = this.resolveConversationBinding(sessionId) } catch { return false }
    return isRecord(binding) && binding.active === true && binding.sessionId === sessionId
      && binding.spaceId === grant.receiver.spaceId && binding.projectId === grant.receiver.projectId
  }

  private invalidateGrant(grantId: string): void {
    const prefix = `${grantId}|`
    for (const key of [...this.cache.keys()]) {
      if (key.startsWith(prefix)) this.cache.delete(key)
    }
    for (const [stagedId, record] of [...this.staged.entries()]) {
      if (record.grantId === grantId) this.staged.delete(stagedId)
    }
  }
}

// ---------------------------------------------------------------------------
// Activity-library route guard (integration seam for the host)
// ---------------------------------------------------------------------------

export interface SharedGuardRoute { readonly method: string; readonly sub: string; readonly body?: Readonly<Record<string, unknown>> }
export interface SharedGuardInput {
  readonly context: TrustedShareContext; readonly route: SharedGuardRoute
  readonly activeLibrary: { readonly spaceId: string; readonly libraryId: string } | null
  readonly sessionSelection?: { readonly spaceId?: string; readonly libraryId: string | null } | null
}
export interface SharedGuardResult { readonly ok: boolean; readonly code: string; readonly message: string; readonly via: 'broker' | 'own-space-route' | 'denied' }

const guardResult = (ok: boolean, code: string, message: string, via: SharedGuardResult['via']): SharedGuardResult => ({ ok, code, message, via })

/**
 * Checks the existing activity-library entries (ordinary active library and
 * per-session selection) against the grant registry. A foreign shared source
 * library or a client-supplied library override is refused; own-space routes
 * keep their original permission checks. It never switches a library or
 * writes any selection.
 */
export function guardKnowledgeRoute(registry: ShareGrantRegistry, input: SharedGuardInput): SharedGuardResult {
  const raw: unknown = input
  if (!isRecord(raw)) return guardResult(false, 'GUARD_INPUT_INVALID', '路由守卫输入无效', 'denied')
  const identity = readTrustedContext(raw.context)
  if (identity === null) return guardResult(false, 'GUARD_CONTEXT_UNVERIFIED', '当前空间与身份必须由服务端核验', 'denied')
  const route = raw.route
  if (!isRecord(route) || typeof route.sub !== 'string') return guardResult(false, 'GUARD_ROUTE_INVALID', '知识库路由无效', 'denied')
  const sub: string = route.sub
  if (SHARED_SUB_PREFIXES.some((prefix) => sub.startsWith(prefix))) {
    return guardResult(false, 'SHARED_READ_REQUIRES_GRANT', '共享读取必须走统一只读契约，不能经活动库路由直接调用', 'denied')
  }
  const active = isRecord(raw.activeLibrary) ? raw.activeLibrary : null
  const selection = isRecord(raw.sessionSelection) ? raw.sessionSelection : null
  const body = isRecord(route.body) ? route.body : null
  const bodyLibraryId = body !== null && typeof body.libraryId === 'string' ? body.libraryId : null
  if (bodyLibraryId !== null && (active === null || bodyLibraryId !== active.libraryId)) {
    return guardResult(false, 'LIBRARY_OVERRIDE_DENIED', '请求不能更换活动库 ID；共享来源库只通过授权 ID 访问', 'denied')
  }
  if (selection !== null && typeof selection.libraryId === 'string' && selection.libraryId.length > 0) {
    const selectionSpace = typeof selection.spaceId === 'string' ? selection.spaceId : null
    const source = registry.findSourceLibrary(selection.libraryId)
    if ((selectionSpace !== null && selectionSpace !== identity.spaceId) || (source !== undefined && source.spaceId !== identity.spaceId)) {
      return guardResult(false, 'SESSION_LIBRARY_CROSS_SPACE_DENIED', '会话选库不能指向其他空间的共享来源库', 'denied')
    }
  }
  if (active === null) return guardResult(false, 'LIBRARY_NOT_BOUND', '当前没有可用的活动库', 'denied')
  if (typeof active.spaceId !== 'string' || typeof active.libraryId !== 'string' || active.spaceId !== identity.spaceId) {
    return guardResult(false, 'CROSS_SPACE_LIBRARY_DENIED', '活动库不属于当前空间，已拒绝读取或写入', 'denied')
  }
  const source = registry.findSourceLibrary(active.libraryId)
  if (source !== undefined && source.spaceId !== identity.spaceId) {
    return guardResult(false, 'CROSS_SPACE_LIBRARY_DENIED', '活动库是其他空间的共享来源库，不能直接访问', 'denied')
  }
  return guardResult(true, 'OWN_SPACE_LIBRARY_ROUTE', '本空间活动库路由按原权限执行；共享资料仍只走授权只读契约', 'own-space-route')
}
