/**
 * P3-11 backend work scope: one project + page + work document per write.
 *
 * The module is pure with respect to models, media and the UI. It reads a
 * trusted catalog adapter for projects/grants and an injected document registry
 * for works. It never derives identity from titles or paths, never turns a
 * missing binding into "uncategorized", and never performs the write itself.
 *
 * `resolveWorkScope` answers "may this caller read/write this exact work in the
 * current space, and at which base revision?". `freezeWorkTarget` captures the
 * target and versions at launch. `routeLateWorkResponse` re-resolves the frozen
 * target (not the currently selected page) and only routes a response back to
 * its original object when target and revision still match.
 */
import type { WorkbenchCatalog } from './catalog.ts'

export const WORK_SCOPE_KEY_VERSION = 'v2' as const
export const WORK_SCOPE_MODES = ['read', 'write'] as const
export type WorkScopeMode = (typeof WORK_SCOPE_MODES)[number]

export type WorkScopeErrorCode =
  | 'INVALID_INPUT'
  | 'SPACE_MISMATCH'
  | 'PAGE_ID_INVALID'
  | 'DOCUMENT_ID_INVALID'
  | 'PROJECT_ID_INVALID'
  | 'PROJECT_BINDING_MISSING'
  | 'REVISION_INVALID'
  | 'BINDING_VERSION_INVALID'
  | 'REVISION_CONFLICT'
  | 'DOCUMENT_NOT_FOUND'
  | 'DOCUMENT_SPACE_MISMATCH'
  | 'DOCUMENT_BINDING_INVALID'
  | 'DOCUMENT_INACTIVE'
  | 'DOCUMENT_PAGE_MISMATCH'
  | 'DOCUMENT_PROJECT_MISMATCH'
  | 'PROJECT_NOT_FOUND'
  | 'PROJECT_SPACE_MISMATCH'
  | 'PROJECT_INACTIVE'
  | 'PROJECT_BINDING_MISMATCH'
  | 'PROJECT_BINDING_STALE'
  | 'PROJECT_READONLY'
  | 'GRANT_MISSING'
  | 'GRANT_REVOKED'
  | 'GRANT_STALE'
  | 'GRANT_AMBIGUOUS'
  | 'TARGET_INVALID'
  | 'TARGET_FIELD_UNKNOWN'
  | 'TARGET_PAGE_MISSING'
  | 'TARGET_PROJECT_MISSING'
  | 'TARGET_DOCUMENT_MISSING'
  | 'TARGET_REVISION_MISSING'
  | 'TARGET_REVISION_INVALID'
  | 'RESPONSE_TARGET_INVALID'
  | 'RESPONSE_TARGET_MISMATCH'
  | 'RESPONSE_VERSION_MISMATCH'

export interface WorkScopeFailure {
  readonly ok: false
  readonly allowed: false
  readonly code: WorkScopeErrorCode
  readonly message: string
  readonly reasons: readonly string[]
}

/** Stable identity only; no title, path or display name takes part in it. */
export interface WorkScopeIdentity {
  readonly spaceId: string
  readonly projectId: string | null
  readonly pageId: string
  readonly documentId: string
}

export interface WorkScope extends WorkScopeIdentity {
  readonly uncategorized: boolean
  /** Revision the next write must present; reads report the current revision. */
  readonly baseRevision: number
  readonly projectBindingVersion: number | null
  readonly mainGrantId: string | null
  readonly scopeKey: string
}

export interface ResolvedWorkScope {
  readonly ok: true
  readonly allowed: true
  readonly code: 'WORK_SCOPE_RESOLVED'
  readonly message: string
  readonly scope: WorkScope
}

export type ResolveWorkScopeResult = ResolvedWorkScope | WorkScopeFailure

/** Project row as read by the trusted Host adapter. */
export interface WorkProjectRecord {
  readonly spaceId: string
  readonly projectId: string
  readonly status: string
  readonly bindingVersion: number
  readonly access: 'read' | 'write'
  readonly directoryRef?: string | null
}

export interface WorkGrantRecord {
  readonly grantId: string
  readonly spaceId: string
  readonly projectId: string
  readonly kind: 'main' | 'additional' | 'readonly'
  readonly status: 'active' | 'revoked' | 'stale'
  readonly grantVersion: number
  readonly pathRef?: string
}

/**
 * A work document keeps one stable ID across revisions. `projectId: null` is a
 * deliberate registration of an uncategorized work, not a missing field.
 */
export interface WorkDocumentRecord {
  readonly spaceId: string
  readonly documentId: string
  readonly projectId: string | null
  readonly pageId: string
  readonly revision: number
  readonly status?: 'active' | 'archived' | 'deleted'
  /** Display metadata only; never used for lookup, keys or authorization. */
  readonly title?: string
}

/** Injected work registry; it may return records of another space for rejection. */
export interface WorkDocumentStore {
  get(documentId: string): WorkDocumentRecord | undefined
}

/** Trusted reads for scope resolution. It never writes, lists or searches titles. */
export interface WorkScopeStore {
  readonly spaceId: string
  getProject(projectId: string): WorkProjectRecord | undefined
  listGrants(projectId: string): readonly WorkGrantRecord[]
  getDocument(documentId: string): WorkDocumentRecord | undefined
}

export interface ResolveWorkScopeInput {
  /** Host current space. Must equal the store's space. */
  readonly spaceId: string
  /** Omitted means "binding not stated" and is blocked; explicit null means uncategorized. */
  readonly projectId?: string | null
  readonly pageId: string
  readonly documentId: string
  /** Caller-observed work revision; a mismatch blocks the write-back. */
  readonly expectedRevision?: number
  /** Caller-observed project binding version; a mismatch blocks the write-back. */
  readonly expectedProjectBindingVersion?: number
  readonly mode?: WorkScopeMode
}

const SPACE_PATTERN = /^[A-Za-z0-9._-]{1,160}$/
const ID_PATTERN = /^[^\s\u0000-\u001f\u007f/\\]{1,160}$/
const CONTROL_PATTERN = /[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanId(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (text === '.' || text === '..' || !ID_PATTERN.test(text) || CONTROL_PATTERN.test(text)) return null
  return text
}

function isRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function isBindingVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 1
}

function fail(code: WorkScopeErrorCode, message: string): WorkScopeFailure {
  return { ok: false, allowed: false, code, message, reasons: [code] }
}

/**
 * Canonical key for cache, history and read/write scope of one work. Includes
 * the space so the same project/page/document IDs in another space never share
 * a slot. Missing or empty project IDs are rejected instead of becoming null.
 */
export function workScopeKey(identity: WorkScopeIdentity): string {
  if (!isRecord(identity) || typeof identity.spaceId !== 'string' || !SPACE_PATTERN.test(identity.spaceId)) {
    throw new TypeError('workScopeKey requires a valid spaceId')
  }
  const pageId = cleanId(identity.pageId)
  const documentId = cleanId(identity.documentId)
  if (pageId === null || documentId === null) throw new TypeError('workScopeKey requires pageId and documentId')
  if (identity.projectId === undefined) throw new TypeError('workScopeKey requires an explicit projectId (string or null)')
  const projectId = identity.projectId === null ? null : cleanId(identity.projectId)
  if (identity.projectId !== null && projectId === null) throw new TypeError('workScopeKey projectId is invalid')
  return `${WORK_SCOPE_KEY_VERSION}:${JSON.stringify([identity.spaceId, projectId, pageId, documentId])}`
}

function resolved(scope: Omit<WorkScope, 'scopeKey'>): ResolvedWorkScope {
  return {
    ok: true,
    allowed: true,
    code: 'WORK_SCOPE_RESOLVED',
    message: '作品作用域已解析并绑定到当前空间',
    scope: { ...scope, scopeKey: workScopeKey(scope) },
  }
}

/**
 * Resolve one work scope from the current space, project binding, page and
 * document ID. Every failure is a hard block; there is no fallback project.
 */
export function resolveWorkScope(store: WorkScopeStore, input: ResolveWorkScopeInput): ResolveWorkScopeResult {
  if (!isRecord(input)) return fail('INVALID_INPUT', '作用域请求必须是对象')
  if (typeof input.spaceId !== 'string' || !SPACE_PATTERN.test(input.spaceId)) return fail('INVALID_INPUT', '空间标识无效')
  if (input.spaceId !== store.spaceId) return fail('SPACE_MISMATCH', '请求空间与当前 Host 空间不一致，已阻断')
  const pageId = cleanId(input.pageId)
  if (pageId === null) return fail('PAGE_ID_INVALID', '页面标识无效')
  const documentId = cleanId(input.documentId)
  if (documentId === null) return fail('DOCUMENT_ID_INVALID', '作品标识无效')
  if (!Object.prototype.hasOwnProperty.call(input, 'projectId')) {
    return fail('PROJECT_BINDING_MISSING', '目标未声明项目绑定，不能当作未归类')
  }
  let projectId: string | null
  if (input.projectId === null) {
    projectId = null
  } else {
    const cleaned = cleanId(input.projectId)
    if (cleaned === null) return fail('PROJECT_ID_INVALID', '项目标识无效')
    projectId = cleaned
  }
  const mode: WorkScopeMode = input.mode === undefined ? 'write' : input.mode
  if (mode !== 'read' && mode !== 'write') return fail('INVALID_INPUT', '作用域模式无效')
  if (input.expectedRevision !== undefined && !isRevision(input.expectedRevision)) {
    return fail('REVISION_INVALID', '基准修订必须是非负整数')
  }
  if (input.expectedProjectBindingVersion !== undefined && !isBindingVersion(input.expectedProjectBindingVersion)) {
    return fail('BINDING_VERSION_INVALID', '项目绑定版本必须是正整数')
  }

  const document = store.getDocument(documentId)
  if (!isRecord(document)) return fail('DOCUMENT_NOT_FOUND', '当前空间没有该作品')
  if (document.spaceId !== store.spaceId) return fail('DOCUMENT_SPACE_MISMATCH', '作品不属于当前空间，已阻断回写')
  if (document.documentId !== documentId) return fail('DOCUMENT_BINDING_INVALID', '作品登记与标识不一致')
  if (document.status !== undefined && document.status !== 'active') {
    return fail('DOCUMENT_INACTIVE', '作品当前不是可用状态')
  }
  if (!Object.prototype.hasOwnProperty.call(document, 'projectId')) {
    return fail('DOCUMENT_BINDING_INVALID', '作品缺少项目绑定登记')
  }
  let documentProjectId: string | null
  if (document.projectId === null) {
    documentProjectId = null
  } else {
    documentProjectId = cleanId(document.projectId)
    if (documentProjectId === null) return fail('DOCUMENT_BINDING_INVALID', '作品的项目绑定登记无效')
  }
  if (projectId === null) {
    if (documentProjectId !== null) {
      return fail('DOCUMENT_PROJECT_MISMATCH', '作品已归属项目，不能降级为未归类')
    }
  } else if (documentProjectId !== projectId) {
    return fail(
      'DOCUMENT_PROJECT_MISMATCH',
      documentProjectId === null ? '作品未归属任何项目，不能写入指定项目' : '作品不属于请求的项目，已阻断回写',
    )
  }
  if (document.pageId !== pageId) return fail('DOCUMENT_PAGE_MISMATCH', '作品不属于请求的页面，已阻断回写')
  if (!isRevision(document.revision)) return fail('DOCUMENT_BINDING_INVALID', '作品修订无效')
  if (input.expectedRevision !== undefined && input.expectedRevision !== document.revision) {
    return fail(
      'REVISION_CONFLICT',
      `作品修订已变化（期望 ${input.expectedRevision}，当前 ${document.revision}），请重读后再写入`,
    )
  }

  if (projectId === null) {
    if (input.expectedProjectBindingVersion !== undefined) {
      return fail('PROJECT_BINDING_MISMATCH', '未归类作品没有项目绑定版本')
    }
    return resolved({
      spaceId: store.spaceId,
      projectId: null,
      pageId,
      documentId,
      uncategorized: true,
      baseRevision: document.revision,
      projectBindingVersion: null,
      mainGrantId: null,
    })
  }

  const project = store.getProject(projectId)
  if (!isRecord(project)) return fail('PROJECT_NOT_FOUND', '当前空间没有该项目')
  if (project.spaceId !== store.spaceId) return fail('PROJECT_SPACE_MISMATCH', '项目属于其他空间，已阻断')
  if (project.projectId !== projectId) return fail('PROJECT_NOT_FOUND', '当前空间没有该项目')
  if (project.status !== 'active') return fail('PROJECT_INACTIVE', '项目当前不可用，已阻断回写')
  if (!isBindingVersion(project.bindingVersion)) return fail('PROJECT_BINDING_MISMATCH', '项目绑定版本无效')
  if (input.expectedProjectBindingVersion !== undefined && project.bindingVersion !== input.expectedProjectBindingVersion) {
    return fail(
      'PROJECT_BINDING_STALE',
      `项目绑定版本已变化（期望 ${input.expectedProjectBindingVersion}，当前 ${project.bindingVersion}），请重读后再写入`,
    )
  }
  if (project.access !== 'read' && project.access !== 'write') {
    return fail('PROJECT_BINDING_MISMATCH', '项目访问方式登记无效')
  }

  const rawGrants = store.listGrants(projectId)
  if (!Array.isArray(rawGrants)) return fail('PROJECT_BINDING_MISMATCH', '项目授权读取结果无效')
  const grants = rawGrants.filter(
    (grant): grant is WorkGrantRecord =>
      isRecord(grant) && grant.spaceId === store.spaceId && grant.projectId === projectId &&
      (grant.kind === 'main' || grant.kind === 'additional' || grant.kind === 'readonly') &&
      (grant.status === 'active' || grant.status === 'revoked' || grant.status === 'stale'),
  )
  const mains = grants.filter((grant) => grant.kind === 'main')
  const activeMains = mains.filter((grant) => grant.status === 'active')
  if (activeMains.length > 1) return fail('GRANT_AMBIGUOUS', '项目存在多个有效主授权，绑定不明确，已阻断回写')
  if (activeMains.length === 0) {
    if (mains.some((grant) => grant.status === 'revoked')) {
      return fail('GRANT_REVOKED', '项目授权已撤回，已阻断回写')
    }
    if (mains.some((grant) => grant.status === 'stale')) {
      return fail('GRANT_STALE', '项目授权已失效，需要重新核验')
    }
    return fail('GRANT_MISSING', '项目缺少有效的主授权，已阻断回写')
  }
  const main = activeMains[0]
  if (typeof main.grantId !== 'string' || main.grantId.trim() === '') {
    return fail('PROJECT_BINDING_MISMATCH', '项目主授权标识无效')
  }
  if (
    typeof project.directoryRef === 'string' && project.directoryRef !== '' &&
    typeof main.pathRef === 'string' && main.pathRef !== '' && project.directoryRef !== main.pathRef
  ) {
    return fail('PROJECT_BINDING_MISMATCH', '项目主目录引用与有效授权不一致，已阻断回写')
  }
  if (mode === 'write' && project.access !== 'write') {
    return fail('PROJECT_READONLY', '项目只有读取授权，不能写入')
  }

  return resolved({
    spaceId: store.spaceId,
    projectId,
    pageId,
    documentId,
    uncategorized: false,
    baseRevision: document.revision,
    projectBindingVersion: project.bindingVersion,
    mainGrantId: main.grantId,
  })
}

// ---------------------------------------------------------------------------
// Freeze at launch and route late responses back to the original object only
// ---------------------------------------------------------------------------

export interface FrozenWorkTarget extends WorkScopeIdentity {
  readonly scopeKey: string
  readonly baseRevision: number
  readonly projectBindingVersion: number | null
  readonly uncategorized: boolean
}

/** Capture the resolved target and versions; the returned snapshot is frozen. */
export function freezeWorkTarget(scope: WorkScope): FrozenWorkTarget {
  if (!isRecord(scope) || typeof scope.spaceId !== 'string' || !SPACE_PATTERN.test(scope.spaceId)) {
    throw new TypeError('freezeWorkTarget requires a resolved WorkScope')
  }
  const pageId = cleanId(scope.pageId)
  const documentId = cleanId(scope.documentId)
  if (pageId === null || documentId === null) throw new TypeError('WorkScope pageId/documentId is invalid')
  if (scope.projectId === undefined) throw new TypeError('WorkScope requires an explicit projectId')
  const projectId = scope.projectId === null ? null : cleanId(scope.projectId)
  if (scope.projectId !== null && projectId === null) throw new TypeError('WorkScope projectId is invalid')
  if (!isRevision(scope.baseRevision)) throw new TypeError('WorkScope baseRevision is invalid')
  const projectBindingVersion = scope.projectBindingVersion
  if (projectBindingVersion !== null && !isBindingVersion(projectBindingVersion)) {
    throw new TypeError('WorkScope projectBindingVersion is invalid')
  }
  if (projectId === null && projectBindingVersion !== null) {
    throw new TypeError('Uncategorized WorkScope cannot carry a project binding version')
  }
  if (scope.uncategorized !== (projectId === null)) throw new TypeError('WorkScope uncategorized flag is inconsistent')
  const scopeKey = workScopeKey({ spaceId: scope.spaceId, projectId, pageId, documentId })
  if (scope.scopeKey !== scopeKey) throw new TypeError('WorkScope key does not match its identity')
  return Object.freeze({
    scopeKey,
    spaceId: scope.spaceId,
    projectId,
    pageId,
    documentId,
    baseRevision: scope.baseRevision,
    projectBindingVersion,
    uncategorized: projectId === null,
  })
}

/**
 * Optional echo carried by a response. It is untrusted input: when a field is
 * present it must equal the frozen target; a project name never replaces an ID.
 */
export interface LateWorkResponseClaim {
  readonly target?: Partial<WorkScopeIdentity & { readonly baseRevision?: number }> | null
  readonly baseRevision?: number | null
}

export interface RouteLateWorkResponseInput {
  readonly frozen: FrozenWorkTarget
  readonly response?: LateWorkResponseClaim | null
  /** Currently selected object. Reported for isolation only; never a destination. */
  readonly current?: WorkScopeIdentity | null
}

export interface LateWorkRouteSuccess {
  readonly ok: true
  readonly allowed: true
  readonly code: 'LATE_RESPONSE_ROUTED'
  readonly message: string
  /** The only object this response may be written to or refresh. */
  readonly destination: WorkScope
  readonly scopeKey: string
  readonly currentStillSelected: boolean
}

export type LateWorkRouteResult = LateWorkRouteSuccess | WorkScopeFailure

/**
 * Decide where a late response may land. The destination is always re-resolved
 * from the frozen target through the trusted store; `current` is never used to
 * choose it. A changed revision, revoked project or forged echo blocks the write.
 */
export function routeLateWorkResponse(store: WorkScopeStore, input: RouteLateWorkResponseInput): LateWorkRouteResult {
  if (!isRecord(input) || !isRecord(input.frozen)) return fail('INVALID_INPUT', '迟到响应路由请求无效')
  const frozen = input.frozen
  if (
    typeof frozen.spaceId !== 'string' || !SPACE_PATTERN.test(frozen.spaceId) ||
    cleanId(frozen.pageId) === null || cleanId(frozen.documentId) === null ||
    frozen.projectId === undefined || (frozen.projectId !== null && cleanId(frozen.projectId) === null)
  ) {
    return fail('INVALID_INPUT', '冻结目标无效')
  }
  if (!isRevision(frozen.baseRevision)) return fail('INVALID_INPUT', '冻结基准修订无效')
  if (frozen.projectBindingVersion !== null && !isBindingVersion(frozen.projectBindingVersion)) {
    return fail('INVALID_INPUT', '冻结项目绑定版本无效')
  }
  const identity: WorkScopeIdentity = {
    spaceId: frozen.spaceId,
    projectId: frozen.projectId,
    pageId: cleanId(frozen.pageId) as string,
    documentId: cleanId(frozen.documentId) as string,
  }
  if (frozen.scopeKey !== workScopeKey(identity)) return fail('INVALID_INPUT', '冻结目标与作用域键不一致')

  const claim = input.response
  if (claim !== undefined && claim !== null) {
    if (!isRecord(claim)) return fail('RESPONSE_TARGET_INVALID', '响应声明无效')
    if (claim.baseRevision !== undefined && claim.baseRevision !== null) {
      if (!isRevision(claim.baseRevision) || claim.baseRevision !== frozen.baseRevision) {
        return fail('RESPONSE_VERSION_MISMATCH', '响应基于的修订与冻结基准不一致')
      }
    }
    const claimed = claim.target
    if (claimed !== undefined && claimed !== null) {
      if (!isRecord(claimed)) return fail('RESPONSE_TARGET_INVALID', '响应目标声明无效')
      if (claimed.spaceId !== undefined && claimed.spaceId !== frozen.spaceId) {
        return fail('RESPONSE_TARGET_MISMATCH', '响应声明的空间与冻结目标不一致')
      }
      if (claimed.projectId !== undefined && claimed.projectId !== frozen.projectId) {
        return fail('RESPONSE_TARGET_MISMATCH', '响应声明的项目与冻结目标不一致')
      }
      if (claimed.pageId !== undefined && claimed.pageId !== frozen.pageId) {
        return fail('RESPONSE_TARGET_MISMATCH', '响应声明的页面与冻结目标不一致')
      }
      if (claimed.documentId !== undefined && claimed.documentId !== frozen.documentId) {
        return fail('RESPONSE_TARGET_MISMATCH', '响应声明的作品与冻结目标不一致')
      }
      if (claimed.baseRevision !== undefined && claimed.baseRevision !== null) {
        if (!isRevision(claimed.baseRevision) || claimed.baseRevision !== frozen.baseRevision) {
          return fail('RESPONSE_VERSION_MISMATCH', '响应目标声明的修订与冻结基准不一致')
        }
      }
    }
  }

  const resolvedResult = resolveWorkScope(store, {
    spaceId: frozen.spaceId,
    projectId: frozen.projectId,
    pageId: identity.pageId,
    documentId: identity.documentId,
    expectedRevision: frozen.baseRevision,
    mode: 'write',
    ...(frozen.projectBindingVersion === null ? {} : { expectedProjectBindingVersion: frozen.projectBindingVersion }),
  })
  if (!resolvedResult.ok) return resolvedResult
  const destination = resolvedResult.scope
  if (destination.scopeKey !== frozen.scopeKey || destination.baseRevision !== frozen.baseRevision) {
    return fail('RESPONSE_TARGET_MISMATCH', '解析后的对象与冻结目标不一致，已阻断回写')
  }

  let currentStillSelected = false
  if (input.current !== undefined && input.current !== null && isRecord(input.current)) {
    const current = input.current
    currentStillSelected = current.spaceId === destination.spaceId && current.projectId === destination.projectId &&
      current.pageId === destination.pageId && current.documentId === destination.documentId
  }
  return {
    ok: true,
    allowed: true,
    code: 'LATE_RESPONSE_ROUTED',
    message: currentStillSelected ? '响应已回到原对象' : '页面已切换，响应仅回到原对象，不刷新当前页面',
    destination,
    scopeKey: destination.scopeKey,
    currentStillSelected,
  }
}

// ---------------------------------------------------------------------------
// Team target normalization: template, preview and confirm share one target
// ---------------------------------------------------------------------------

export const WORK_TARGET_KEYS = ['pageId', 'projectId', 'documentId', 'revision', 'deliverableRef'] as const

export interface WorkTarget {
  readonly pageId: string
  readonly projectId: string | null
  readonly documentId: string
  readonly revision: number
  readonly deliverableRef?: string
}

export interface NormalizedWorkTarget {
  readonly ok: true
  readonly target: WorkTarget
  /** Canonical digest of all normalized target fields, for preview/confirm equality. */
  readonly targetKey: string
}

export type NormalizeWorkTargetResult = NormalizedWorkTarget | WorkScopeFailure

/** Canonical target digest; revision is part of it so a newer draft is a new target. */
export function workTargetKey(target: WorkTarget): string {
  if (!isRecord(target)) throw new TypeError('workTargetKey requires a normalized WorkTarget')
  const pageId = cleanId(target.pageId)
  const documentId = cleanId(target.documentId)
  if (pageId === null || documentId === null) throw new TypeError('workTargetKey requires pageId and documentId')
  if (target.projectId === undefined) throw new TypeError('workTargetKey requires an explicit projectId (string or null)')
  const projectId = target.projectId === null ? null : cleanId(target.projectId)
  if (target.projectId !== null && projectId === null) throw new TypeError('workTargetKey projectId is invalid')
  if (!isRevision(target.revision)) throw new TypeError('workTargetKey revision is invalid')
  if (target.deliverableRef !== undefined && (typeof target.deliverableRef !== 'string' || target.deliverableRef === '')) {
    throw new TypeError('workTargetKey deliverableRef is invalid')
  }
  return `work-target:v1:${JSON.stringify([
    projectId,
    pageId,
    documentId,
    target.revision,
    target.deliverableRef ?? null,
  ])}`
}

/**
 * Normalize a team/batch target with the extended fields documentId and
 * revision. Unknown fields (including projectName/title/path) are rejected.
 * `projectId` must be explicit: null means uncategorized, omission is blocked.
 * This checks shape only; `verifyWorkTarget` checks the trusted store.
 */
export function normalizeWorkTarget(raw: unknown): NormalizeWorkTargetResult {
  if (!isRecord(raw)) return fail('TARGET_INVALID', '目标必须是对象')
  const unknownKey = Object.keys(raw).find((key) => !(WORK_TARGET_KEYS as readonly string[]).includes(key))
  if (unknownKey !== undefined) return fail('TARGET_FIELD_UNKNOWN', `目标包含不允许的字段：${unknownKey}`)

  if (raw.pageId === undefined || raw.pageId === null) return fail('TARGET_PAGE_MISSING', '目标缺少页面标识')
  const pageId = cleanId(raw.pageId)
  if (pageId === null) return fail('TARGET_INVALID', '目标页面标识无效')
  if (raw.documentId === undefined || raw.documentId === null) return fail('TARGET_DOCUMENT_MISSING', '目标缺少作品标识')
  const documentId = cleanId(raw.documentId)
  if (documentId === null) return fail('TARGET_INVALID', '目标作品标识无效')

  if (!Object.prototype.hasOwnProperty.call(raw, 'projectId')) {
    return fail('TARGET_PROJECT_MISSING', '目标必须明确声明项目标识；无项目须显式写 null')
  }
  let projectId: string | null
  if (raw.projectId === null) {
    projectId = null
  } else {
    const cleaned = cleanId(raw.projectId)
    if (cleaned === null) return fail('TARGET_INVALID', '目标项目标识无效；无项目须显式写 null')
    projectId = cleaned
  }

  if (raw.revision === undefined || raw.revision === null) return fail('TARGET_REVISION_MISSING', '目标缺少基准修订')
  if (!isRevision(raw.revision)) return fail('TARGET_REVISION_INVALID', '目标基准修订必须是非负整数')

  let deliverableRef: string | undefined
  if (raw.deliverableRef !== undefined && raw.deliverableRef !== null) {
    if (typeof raw.deliverableRef !== 'string') return fail('TARGET_INVALID', '交付引用必须是文本')
    const ref = raw.deliverableRef.trim()
    if (ref === '' || ref.length > 200 || CONTROL_PATTERN.test(ref)) return fail('TARGET_INVALID', '交付引用无效')
    deliverableRef = ref
  }

  const target: WorkTarget = {
    pageId,
    projectId,
    documentId,
    revision: raw.revision,
    ...(deliverableRef === undefined ? {} : { deliverableRef }),
  }
  return { ok: true, target, targetKey: workTargetKey(target) }
}

export interface VerifyWorkTargetOptions {
  readonly mode?: WorkScopeMode
}

/**
 * Normalize then authorize a team target against the trusted store. Forged
 * cross-space project/document IDs, stale revisions and revoked grants fail.
 */
export function verifyWorkTarget(
  store: WorkScopeStore,
  raw: unknown,
  options: VerifyWorkTargetOptions = {},
): ResolveWorkScopeResult {
  const normalized = normalizeWorkTarget(raw)
  if (!normalized.ok) return normalized
  const target = normalized.target
  return resolveWorkScope(store, {
    spaceId: store.spaceId,
    projectId: target.projectId,
    pageId: target.pageId,
    documentId: target.documentId,
    expectedRevision: target.revision,
    mode: options.mode ?? 'write',
  })
}

// ---------------------------------------------------------------------------
// Catalog adapter: real projects/grants from a space catalog + injected works
// ---------------------------------------------------------------------------

interface CatalogProjectRow {
  project_id: string
  space_id: string
  status: string
  binding_version: number
  external_refs_json: string | null
  directory_ref: string | null
}

interface CatalogGrantRow {
  grant_id: string
  space_id: string
  project_id: string
  kind: WorkGrantRecord['kind']
  status: WorkGrantRecord['status']
  grant_version: number
  path_ref: string
}

function catalogProjectAccess(raw: string | null): 'read' | 'write' {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (isRecord(parsed)) return parsed.access === 'write' ? 'write' : 'read'
    return Array.isArray(parsed) ? 'write' : 'read'
  } catch {
    // Corrupt metadata cannot prove write access; fail closed as read-only.
    return 'read'
  }
}

/**
 * Read-only adapter over the V2 catalog. The catalog must belong to the space
 * being served; works come from the injected registry until a durable work
 * table exists. No table is created or modified here.
 */
export function createCatalogWorkScopeStore(
  catalog: WorkbenchCatalog,
  documents: WorkDocumentStore,
): WorkScopeStore {
  return {
    spaceId: catalog.spaceId,
    getProject(projectId: string): WorkProjectRecord | undefined {
      const row = catalog.get<CatalogProjectRow>(
        `SELECT project_id, space_id, status, binding_version, external_refs_json, directory_ref
           FROM projects WHERE project_id = ?`,
        projectId,
      )
      if (!row) return undefined
      return {
        spaceId: row.space_id,
        projectId: row.project_id,
        status: row.status,
        bindingVersion: row.binding_version,
        access: catalogProjectAccess(row.external_refs_json),
        directoryRef: row.directory_ref,
      }
    },
    listGrants(projectId: string): readonly WorkGrantRecord[] {
      return catalog.all<CatalogGrantRow>(
        `SELECT grant_id, space_id, project_id, kind, status, grant_version, path_ref
           FROM project_grants WHERE project_id = ? ORDER BY grant_id ASC`,
        projectId,
      ).map((row) => ({
        grantId: row.grant_id,
        spaceId: row.space_id,
        projectId: row.project_id,
        kind: row.kind,
        status: row.status,
        grantVersion: row.grant_version,
        pathRef: row.path_ref,
      }))
    },
    getDocument(documentId: string): WorkDocumentRecord | undefined {
      return documents.get(documentId)
    },
  }
}
