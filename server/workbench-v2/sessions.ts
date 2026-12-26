import { existsSync, realpathSync, statSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import type { WorkbenchCatalog } from './catalog.ts'

/** Business uses of a native session. An ordinary chat is never a lead. */
export const SESSION_USES = ['space-lead', 'project-lead', 'member', 'page-run', 'ordinary'] as const
export type SessionUse = (typeof SESSION_USES)[number]
export const SESSION_VERIFICATIONS = ['verified', 'pending', 'missing', 'archived', 'denied', 'offline', 'unknown'] as const
export type SessionVerification = (typeof SESSION_VERIFICATIONS)[number]
export type NativeTargetState = 'available' | 'archived' | 'missing' | 'denied' | 'offline' | 'unknown'
export interface NativeVerificationResult { readonly state: NativeTargetState }
export type VerifyNativeTarget = (session: SessionBindingRecord) => NativeTargetState | NativeVerificationResult | Promise<NativeTargetState | NativeVerificationResult>

export interface SessionBindingRecord {
  readonly spaceId: string; readonly sessionId: string; readonly use: SessionUse
  readonly projectId: string | null; readonly pageId: string | null; readonly documentId: string | null
  readonly workspaceId: string | null; readonly cwdRef: string | null; readonly parentSessionId: string | null
  readonly rootSessionId: string | null; readonly nativeTaskId: string | null; readonly nativeTurnId: string | null
  readonly source: string; readonly bindingVersion: number; readonly verification: SessionVerification
  readonly status: string; readonly createdAt: string; readonly updatedAt: string
}
export interface RegisterSessionUseInput {
  readonly spaceId: string; readonly sessionId: string; readonly use: SessionUse; readonly source: string
  readonly projectId?: string | null; readonly pageId?: string | null; readonly documentId?: string | null
  readonly workspaceId?: string | null; readonly parentSessionId?: string | null; readonly rootSessionId?: string | null
  readonly nativeTaskId?: string | null; readonly nativeTurnId?: string | null
  /** Only an active main-grant path_ref of the same project is accepted. */
  readonly cwdRef?: string | null
}
export type RegisterSessionUseResult =
  | { readonly ok: true; readonly created: boolean; readonly changed: boolean; readonly idempotent: boolean; readonly session: SessionBindingRecord }
  | { readonly ok: false; readonly code: string; readonly message: string }

export interface ResolveSessionUseInput {
  readonly spaceId: string; readonly sessionId: string; readonly expectedUse?: SessionUse
  readonly expectedBindingVersion?: number; readonly verifyNativeTarget?: VerifyNativeTarget; readonly timeoutMs?: number
}
export interface ResolveSessionUseResult {
  readonly ok: boolean; readonly allowed: boolean; readonly code: string; readonly reasons: readonly string[]
  readonly message: string; readonly session: SessionBindingRecord | null; readonly verification: SessionVerification | null
  readonly nativeState?: NativeTargetState; readonly verifiedNow: boolean
}
export interface CommitActiveBindingInput {
  readonly spaceId: string; readonly sessionId: string; readonly use: SessionUse
  readonly projectId?: string | null; readonly pageId?: string | null; readonly documentId?: string | null
  /** Expected active-binding slot version; 0 means "no active binding yet". */
  readonly bindingVersion: number
}
export interface ActiveBindingRecord {
  readonly spaceId: string; readonly bindingKey: string; readonly sessionId: string
  readonly bindingVersion: number; readonly updatedAt: string
}
export type CommitActiveBindingResult =
  | { readonly ok: true; readonly status: 200; readonly idempotent: boolean; readonly binding: ActiveBindingRecord; readonly previousBindingVersion: number; readonly previousSessionId: string | null }
  | { readonly ok: false; readonly code: string; readonly message: string; readonly status: number; readonly currentBindingVersion?: number; readonly currentSessionId?: string | null }

export interface ResolveSessionLocationInput {
  readonly spaceId: string; readonly use: SessionUse; readonly projectId?: string | null
  readonly pageId?: string | null; readonly documentId?: string | null
  /** Caller-observed binding version; must match the active slot or the project binding. */
  readonly bindingVersion?: number | null
}
export interface SessionLocationFs {
  exists(path: string): boolean | Promise<boolean>
  realpath(path: string): string | Promise<string>
}
export interface SessionLocationOptions {
  readonly fs?: Partial<SessionLocationFs>
  /** Trusted Host fact: the default location is approved for ordinary chats. */
  readonly defaultLocationApproved?: boolean
  /** Optional native workspace main-dir lookup; without it only catalog consistency is checked. */
  readonly workspaceMainDir?: (workspaceId: string) => string | null | Promise<string | null>
}
export interface SessionWorkspaceLocation {
  readonly ok: true; readonly allowed: true; readonly kind: 'workspace'
  readonly workspaceId: string; readonly projectId: string; readonly projectBindingVersion: number
  readonly activeBindingVersion: number | null; readonly mainGrantId: string
}
export interface SessionCwdLocation {
  readonly ok: true; readonly allowed: true; readonly kind: 'cwd'
  readonly cwdRef: string; readonly cwdReal: string; readonly projectId: string
  readonly projectBindingVersion: number; readonly activeBindingVersion: number | null; readonly mainGrantId: string
}
export interface SessionDefaultLocation {
  readonly ok: true; readonly allowed: true; readonly kind: 'default'; readonly default: true; readonly use: 'ordinary'
}
export interface SessionLocationFailure {
  readonly ok: false; readonly allowed: false; readonly code: string; readonly message: string
  readonly status?: number; readonly projectBindingVersion?: number; readonly activeBindingVersion?: number | null
}
export type ResolveSessionLocationResult = SessionWorkspaceLocation | SessionCwdLocation | SessionDefaultLocation | SessionLocationFailure

class SessionInputError extends Error {
  readonly code: string
  constructor(code: string, message: string) { super(message); this.code = code }
}
class NativeVerifyTimeout extends Error {}

interface SessionRow {
  space_id: string; session_id: string; use_kind: SessionUse; project_id: string | null; page_id: string | null
  document_id: string | null; workspace_id: string | null; cwd_ref: string | null; parent_session_id: string | null
  root_session_id: string | null; native_task_id: string | null; native_turn_id: string | null; source: string
  binding_version: number; verification: SessionVerification; status: string; created_at: string; updated_at: string
}
interface ProjectRow {
  project_id: string; space_id: string; directory_ref: string | null; directory_real: string | null
  inbox_ref: string | null; native_workspace_id: string | null; external_refs_json: string; binding_version: number; status: string
}
interface GrantRow {
  grant_id: string; space_id: string; project_id: string; kind: 'main' | 'additional' | 'readonly'
  path_ref: string; path_real: string; inbox_ref: string | null; grant_version: number; status: 'active' | 'revoked' | 'stale'
}
interface ActiveRow { session_id: string; binding_version: number; updated_at: string }
interface ProjectMetadata { readonly access: 'read' | 'write'; readonly inboxReal: string | null }

const REF_PATTERN = /^[^\s\u0000-\u001f\u007f]{1,200}$/
const NATIVE_MAP: Record<string, SessionVerification> = {
  available: 'verified', verified: 'verified', archived: 'archived', missing: 'missing', 'not-found': 'missing',
  denied: 'denied', forbidden: 'denied', offline: 'offline', unknown: 'unknown',
}
const VERIFICATION_CODES: Record<SessionVerification, string> = {
  verified: 'SESSION_USABLE', pending: 'SESSION_VERIFICATION_PENDING', missing: 'SESSION_MISSING',
  archived: 'SESSION_ARCHIVED', denied: 'SESSION_DENIED', offline: 'SESSION_OFFLINE', unknown: 'SESSION_UNKNOWN',
}

function optionalRef(value: unknown, label: string): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') throw new SessionInputError('SESSION_INPUT_INVALID', `${label} 必须是文本`)
  const text = value.trim()
  if (text === '') return null
  if (!REF_PATTERN.test(text)) throw new SessionInputError('SESSION_INPUT_INVALID', `${label} 为空、过长或包含空白/控制字符`)
  return text
}
function requiredRef(value: unknown, label: string, code: string): string {
  const text = optionalRef(value, label)
  if (text === null) throw new SessionInputError(code, `${label} 必填`)
  return text
}
function assertUse(value: unknown): SessionUse {
  if (typeof value !== 'string' || !(SESSION_USES as readonly string[]).includes(value)) throw new SessionInputError('SESSION_USE_INVALID', '会话用途无效')
  return value as SessionUse
}
function assertSpace(catalog: WorkbenchCatalog, spaceId: unknown): void {
  if (spaceId !== catalog.spaceId) throw new SessionInputError('SPACE_MISMATCH', '请求空间与当前业务库空间不一致')
}
function cleanSource(value: unknown): string {
  if (typeof value !== 'string') throw new SessionInputError('SESSION_SOURCE_INVALID', '会话来源必填')
  const text = value.trim()
  if (text === '' || text.length > 200 || /[\u0000-\u001f\u007f]/.test(text)) throw new SessionInputError('SESSION_SOURCE_INVALID', '会话来源为空、过长或包含控制字符')
  return text
}
function readSession(catalog: WorkbenchCatalog, sessionId: string): SessionRow | undefined {
  return catalog.get<SessionRow>('SELECT * FROM sessions WHERE space_id = ? AND session_id = ?', catalog.spaceId, sessionId)
}
function mapSession(row: SessionRow): SessionBindingRecord {
  return {
    spaceId: row.space_id, sessionId: row.session_id, use: row.use_kind, projectId: row.project_id, pageId: row.page_id,
    documentId: row.document_id, workspaceId: row.workspace_id, cwdRef: row.cwd_ref, parentSessionId: row.parent_session_id,
    rootSessionId: row.root_session_id, nativeTaskId: row.native_task_id, nativeTurnId: row.native_turn_id, source: row.source,
    bindingVersion: row.binding_version, verification: row.verification, status: row.status, createdAt: row.created_at, updatedAt: row.updated_at,
  }
}
function isLeadUse(use: SessionUse): boolean { return use === 'space-lead' || use === 'project-lead' }
function pathKey(path: string): string {
  const normalized = resolve(path)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}
function samePath(a: string, b: string): boolean { return pathKey(a) === pathKey(b) }
function isInsidePath(parent: string, child: string): boolean {
  const rel = relative(resolve(parent), resolve(child))
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel))
}
function parseProjectMetadata(raw: string | null | undefined): ProjectMetadata {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>
      return { access: record.access === 'read' ? 'read' : 'write', inboxReal: typeof record.inboxReal === 'string' && record.inboxReal.trim() !== '' ? record.inboxReal : null }
    }
  } catch { /* legacy or malformed metadata: write, no inbox path */ }
  return { access: 'write', inboxReal: null }
}
function inboxCandidates(project: ProjectRow, main: GrantRow, metadata: ProjectMetadata): string[] {
  const found: string[] = []
  if (metadata.inboxReal !== null && isAbsolute(metadata.inboxReal)) found.push(resolve(metadata.inboxReal))
  const base = project.directory_real !== null && isAbsolute(project.directory_real) ? project.directory_real : main.path_real
  for (const raw of [project.inbox_ref, main.inbox_ref]) {
    if (typeof raw !== 'string' || raw.trim() === '') continue
    const text = raw.trim()
    if (isAbsolute(text)) found.push(resolve(text))
    else if (isAbsolute(base) && !/^inb[-_]/i.test(text)) found.push(resolve(base, text))
  }
  return found
}
function isNetworkError(error: unknown): boolean {
  const candidate = error as { code?: unknown; name?: unknown } | null
  const code = typeof candidate?.code === 'string' ? candidate.code : ''
  const name = typeof candidate?.name === 'string' ? candidate.name : ''
  return ['ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT', 'ABORT_ERR']
    .includes(code) || ['AbortError', 'TimeoutError'].includes(name)
}
async function runNativeVerification(
  verify: VerifyNativeTarget, session: SessionBindingRecord, timeoutMs: number | undefined,
): Promise<{ state: SessionVerification; note?: string }> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const result = await Promise.race([
      Promise.resolve().then(() => verify(session)),
      new Promise<never>((_resolve, reject) => {
        const requested = timeoutMs ?? 5_000
        const bounded = typeof requested === 'number' && Number.isFinite(requested)
          ? Math.min(2_147_483_647, Math.max(1, Math.floor(requested))) : 5_000
        timer = setTimeout(() => reject(new NativeVerifyTimeout()), bounded)
      }),
    ])
    const raw = typeof result === 'string' ? result
      : result !== null && typeof result === 'object' && 'state' in result ? (result as { state?: unknown }).state : undefined
    if (typeof raw === 'string' && Object.prototype.hasOwnProperty.call(NATIVE_MAP, raw)) return { state: NATIVE_MAP[raw] }
    return { state: 'unknown', note: 'NATIVE_STATE_INVALID' }
  } catch (error) {
    if (error instanceof NativeVerifyTimeout) return { state: 'unknown', note: 'NATIVE_VERIFY_TIMEOUT' }
    return isNetworkError(error) ? { state: 'offline', note: 'NATIVE_OFFLINE' } : { state: 'unknown', note: 'NATIVE_VERIFY_ERROR' }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
  }
}

/** Canonical key for an active binding slot. space-lead is one slot per space. */
export function sessionBindingKey(scope: {
  readonly use: SessionUse; readonly projectId?: string | null; readonly pageId?: string | null; readonly documentId?: string | null
}): string {
  const lead = scope.use === 'space-lead'
  return `v1:${JSON.stringify([scope.use, lead ? null : scope.projectId ?? null, lead ? null : scope.pageId ?? null, lead ? null : scope.documentId ?? null])}`
}

/** Register references for an existing native session; never creates a session or stores chat content. */
export function registerSessionUse(catalog: WorkbenchCatalog, input: RegisterSessionUseInput): RegisterSessionUseResult {
  try {
    assertSpace(catalog, input?.spaceId)
    const sessionId = requiredRef(input.sessionId, 'sessionId', 'SESSION_ID_INVALID')
    const use = assertUse(input.use)
    const source = cleanSource(input.source)
    const projectId = optionalRef(input.projectId, 'projectId')
    const pageId = optionalRef(input.pageId, 'pageId')
    const documentId = optionalRef(input.documentId, 'documentId')
    const workspaceId = optionalRef(input.workspaceId, 'workspaceId')
    const cwdRef = optionalRef(input.cwdRef, 'cwdRef')
    const parentSessionId = optionalRef(input.parentSessionId, 'parentSessionId')
    const rootSessionId = optionalRef(input.rootSessionId, 'rootSessionId')
    const nativeTaskId = optionalRef(input.nativeTaskId, 'nativeTaskId')
    const nativeTurnId = optionalRef(input.nativeTurnId, 'nativeTurnId')
    if (projectId !== null) {
      const project = catalog.get<{ space_id: string }>('SELECT space_id FROM projects WHERE project_id = ?', projectId)
      if (!project) throw new SessionInputError('PROJECT_NOT_FOUND', '项目未登记')
      if (project.space_id !== catalog.spaceId) throw new SessionInputError('PROJECT_SPACE_MISMATCH', '项目不属于当前空间')
    }
    if (workspaceId !== null && cwdRef !== null) throw new SessionInputError('WORKSPACE_CWD_CONFLICT', 'workspaceId 与 cwdRef 不能同时登记')
    if (cwdRef !== null) {
      if (projectId === null) throw new SessionInputError('PROJECT_REQUIRED', '登记执行目录引用时必须提供项目')
      const grant = catalog.get<{ grant_id: string }>(
        "SELECT grant_id FROM project_grants WHERE space_id = ? AND project_id = ? AND kind = 'main' AND status = 'active' AND path_ref = ? LIMIT 1",
        catalog.spaceId, projectId, cwdRef,
      )
      if (!grant) throw new SessionInputError('CWD_REF_NOT_APPROVED', '执行目录引用不是当前项目获准的主目录')
    }
    const outcome = catalog.transaction(() => {
      const existing = readSession(catalog, sessionId)
      if (existing) {
        if (existing.use_kind !== use) {
          if (existing.use_kind === 'ordinary' && isLeadUse(use)) throw new SessionInputError('ORDINARY_CANNOT_BE_LEAD', '普通对话不能改作主管用途')
          throw new SessionInputError('SESSION_USE_IMMUTABLE', '会话用途登记后不可变更')
        }
        const same = existing.project_id === projectId && existing.page_id === pageId && existing.document_id === documentId
          && existing.workspace_id === workspaceId && existing.cwd_ref === cwdRef && existing.parent_session_id === parentSessionId
          && existing.root_session_id === rootSessionId && existing.native_task_id === nativeTaskId
          && existing.native_turn_id === nativeTurnId && existing.source === source
        if (same) return { created: false, changed: false, row: existing }
        const now = catalog.nowIso()
        catalog.run(
          `UPDATE sessions SET project_id = ?, page_id = ?, document_id = ?, workspace_id = ?, cwd_ref = ?, parent_session_id = ?,
             root_session_id = ?, native_task_id = ?, native_turn_id = ?, source = ?, binding_version = binding_version + 1,
             verification = 'pending', status = 'active', updated_at = ? WHERE space_id = ? AND session_id = ?`,
          projectId, pageId, documentId, workspaceId, cwdRef, parentSessionId, rootSessionId, nativeTaskId, nativeTurnId, source, now, catalog.spaceId, sessionId,
        )
        return { created: false, changed: true, row: readSession(catalog, sessionId) as SessionRow }
      }
      const now = catalog.nowIso()
      catalog.run(
        `INSERT INTO sessions(space_id, session_id, use_kind, project_id, page_id, document_id, workspace_id, cwd_ref,
           parent_session_id, root_session_id, native_task_id, native_turn_id, source, binding_version, verification, status,
           created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'pending', 'active', ?, ?)`,
        catalog.spaceId, sessionId, use, projectId, pageId, documentId, workspaceId, cwdRef, parentSessionId, rootSessionId, nativeTaskId, nativeTurnId, source, now, now,
      )
      return { created: true, changed: true, row: readSession(catalog, sessionId) as SessionRow }
    })
    return { ok: true, created: outcome.created, changed: outcome.changed, idempotent: !outcome.changed, session: mapSession(outcome.row) }
  } catch (error) {
    if (error instanceof SessionInputError) return { ok: false, code: error.code, message: error.message }
    throw error
  }
}

/** Read a session in the current space and refresh native verification when a verifier is supplied. */
export async function resolveSessionUse(catalog: WorkbenchCatalog, input: ResolveSessionUseInput): Promise<ResolveSessionUseResult> {
  try {
    assertSpace(catalog, input?.spaceId)
    const sessionId = requiredRef(input.sessionId, 'sessionId', 'SESSION_ID_INVALID')
    const expectedUse = input.expectedUse === undefined ? undefined : assertUse(input.expectedUse)
    const expectedVersion = input.expectedBindingVersion
    if (expectedVersion !== undefined && (!Number.isInteger(expectedVersion) || expectedVersion < 1)) throw new SessionInputError('BINDING_VERSION_INVALID', 'expectedBindingVersion 必须是正整数')
    let row = readSession(catalog, sessionId)
    if (!row) return { ok: false, allowed: false, code: 'SESSION_NOT_FOUND', reasons: ['SESSION_NOT_FOUND'], message: '会话未在当前空间登记', session: null, verification: null, verifiedNow: false }
    let session = mapSession(row)
    const reasons: string[] = []
    let nativeState: NativeTargetState | undefined
    if (typeof input.verifyNativeTarget === 'function') {
      const checked = await runNativeVerification(input.verifyNativeTarget, session, input.timeoutMs)
      nativeState = checked.state === 'pending' ? 'unknown' : checked.state === 'verified' ? 'available' : checked.state
      if (checked.note !== undefined) reasons.push(checked.note)
      if (session.verification !== checked.state) {
        catalog.run(
          'UPDATE sessions SET verification = ?, updated_at = ? WHERE space_id = ? AND session_id = ? AND verification = ? AND binding_version = ?',
          checked.state, catalog.nowIso(), catalog.spaceId, sessionId, session.verification, session.bindingVersion,
        )
        row = readSession(catalog, sessionId)
        if (row) session = mapSession(row)
      }
    }
    if (expectedUse !== undefined && session.use !== expectedUse) reasons.push(session.use === 'ordinary' && isLeadUse(expectedUse) ? 'ORDINARY_CANNOT_BE_LEAD' : 'SESSION_USE_MISMATCH')
    if (expectedVersion !== undefined && session.bindingVersion !== expectedVersion) reasons.push('SESSION_BINDING_STALE')
    if (session.status !== 'active') reasons.push('SESSION_INACTIVE')
    if (session.verification !== 'verified') reasons.push(VERIFICATION_CODES[session.verification])
    const allowed = reasons.length === 0
    return {
      ok: allowed, allowed, code: allowed ? 'SESSION_USABLE' : reasons[0], reasons, session, verification: session.verification,
      ...(nativeState !== undefined ? { nativeState } : {}), verifiedNow: typeof input.verifyNativeTarget === 'function',
      message: allowed ? '会话已核验，可用于当前用途' : '会话未通过当前空间、用途或原生核验',
    }
  } catch (error) {
    if (error instanceof SessionInputError) return { ok: false, allowed: false, code: error.code, reasons: [error.code], message: error.message, session: null, verification: null, verifiedNow: false }
    throw error
  }
}

function commitStatus(code: string): number {
  if (code === 'SESSION_NOT_FOUND' || code === 'PROJECT_NOT_FOUND') return 404
  if (code === 'SPACE_MISMATCH' || code.endsWith('_INVALID')) return 400
  return 409
}

/** Commit the active session for one use/project/page/document slot with optimistic concurrency. */
export function commitActiveBinding(catalog: WorkbenchCatalog, input: CommitActiveBindingInput): CommitActiveBindingResult {
  try {
    assertSpace(catalog, input?.spaceId)
    const sessionId = requiredRef(input.sessionId, 'sessionId', 'SESSION_ID_INVALID')
    const use = assertUse(input.use)
    const projectId = optionalRef(input.projectId, 'projectId')
    const pageId = optionalRef(input.pageId, 'pageId')
    const documentId = optionalRef(input.documentId, 'documentId')
    const expected = input.bindingVersion
    if (!Number.isInteger(expected) || expected < 0) throw new SessionInputError('BINDING_VERSION_INVALID', 'bindingVersion 必须是非负整数')
    const bindingKey = sessionBindingKey({ use, projectId, pageId, documentId })
    return catalog.transaction((): CommitActiveBindingResult => {
      const row = readSession(catalog, sessionId)
      if (!row) throw new SessionInputError('SESSION_NOT_FOUND', '会话未在当前空间登记')
      if (row.use_kind !== use) {
        if (row.use_kind === 'ordinary' && isLeadUse(use)) throw new SessionInputError('ORDINARY_CANNOT_BE_LEAD', '普通对话不能提交为主管活动绑定')
        throw new SessionInputError('SESSION_USE_MISMATCH', '活动绑定用途与会话登记用途不一致')
      }
      if (row.project_id !== projectId || row.page_id !== pageId || row.document_id !== documentId) throw new SessionInputError('SESSION_TARGET_MISMATCH', '活动绑定目标与会话登记目标不一致')
      if (row.status !== 'active') throw new SessionInputError('SESSION_INACTIVE', '会话当前不是可用状态')
      if (row.verification !== 'verified') throw new SessionInputError('SESSION_NOT_VERIFIED', '会话尚未通过原生核验，不能设为活动绑定')
      if (projectId !== null) {
        const project = catalog.get<{ space_id: string; status: string }>('SELECT space_id, status FROM projects WHERE project_id = ?', projectId)
        if (!project) throw new SessionInputError('PROJECT_NOT_FOUND', '项目未登记')
        if (project.space_id !== catalog.spaceId) throw new SessionInputError('PROJECT_SPACE_MISMATCH', '项目不属于当前空间')
        if (project.status !== 'active') throw new SessionInputError('PROJECT_INACTIVE', '项目当前不可用')
      }
      const current = catalog.get<ActiveRow>('SELECT session_id, binding_version, updated_at FROM active_bindings WHERE space_id = ? AND binding_key = ?', catalog.spaceId, bindingKey)
      const previousSessionId = current?.session_id ?? null
      const previousBindingVersion = current?.binding_version ?? 0
      if (current && current.session_id === sessionId) {
        return {
          ok: true, status: 200, idempotent: true, previousBindingVersion, previousSessionId,
          binding: { spaceId: catalog.spaceId, bindingKey, sessionId, bindingVersion: current.binding_version, updatedAt: current.updated_at },
        }
      }
      if (current === undefined ? expected !== 0 : current.binding_version !== expected) {
        return { ok: false, code: 'BINDING_VERSION_CONFLICT', status: 409, message: '活动绑定版本已变化，请重读后再提交', currentBindingVersion: previousBindingVersion, currentSessionId: previousSessionId }
      }
      const nextVersion = previousBindingVersion + 1
      const now = catalog.nowIso()
      if (current) {
        catalog.run('UPDATE active_bindings SET session_id = ?, binding_version = ?, updated_at = ? WHERE space_id = ? AND binding_key = ? AND binding_version = ?', sessionId, nextVersion, now, catalog.spaceId, bindingKey, previousBindingVersion)
      } else {
        catalog.run('INSERT INTO active_bindings(space_id, binding_key, session_id, binding_version, updated_at) VALUES (?, ?, ?, ?, ?)', catalog.spaceId, bindingKey, sessionId, nextVersion, now)
      }
      return {
        ok: true, status: 200, idempotent: false, previousBindingVersion, previousSessionId,
        binding: { spaceId: catalog.spaceId, bindingKey, sessionId, bindingVersion: nextVersion, updatedAt: now },
      }
    })
  } catch (error) {
    if (error instanceof SessionInputError) return { ok: false, code: error.code, message: error.message, status: commitStatus(error.code) }
    throw error
  }
}

const NODE_LOCATION_FS: SessionLocationFs = {
  exists: (path) => { try { return existsSync(path) && statSync(path).isDirectory() } catch { return false } },
  realpath: (path) => realpathSync.native(path),
}
function resolveLocationFs(injected?: Partial<SessionLocationFs>): SessionLocationFs {
  return { exists: injected?.exists ?? NODE_LOCATION_FS.exists, realpath: injected?.realpath ?? NODE_LOCATION_FS.realpath }
}
async function checkDirectory(fs: SessionLocationFs, path: string): Promise<{ ok: true; real: string } | { ok: false; code: string; message: string }> {
  let exists: boolean
  try { exists = await fs.exists(path) } catch { return { ok: false, code: 'DIRECTORY_UNREADABLE', message: '无法检查执行目录' } }
  if (!exists) return { ok: false, code: 'DIRECTORY_MISSING', message: '执行目录不存在、已失联或不是文件夹' }
  let real: string
  try { real = await fs.realpath(path) } catch { return { ok: false, code: 'DIRECTORY_UNREADABLE', message: '无法解析执行目录真实路径' } }
  if (typeof real !== 'string' || !isAbsolute(real) || !samePath(real, path)) return { ok: false, code: 'DIRECTORY_CHANGED', message: '执行目录真实路径已变化' }
  return { ok: true, real }
}

/** Pure location resolution: reads trusted catalog rows and live filesystem facts only. */
export async function resolveSessionLocation(
  catalog: WorkbenchCatalog, input: ResolveSessionLocationInput, options: SessionLocationOptions = {},
): Promise<ResolveSessionLocationResult> {
  try {
    assertSpace(catalog, input?.spaceId)
    const use = assertUse(input.use)
    const projectId = optionalRef(input.projectId, 'projectId')
    const pageId = optionalRef(input.pageId, 'pageId')
    const documentId = optionalRef(input.documentId, 'documentId')
    const observed = input.bindingVersion
    if (observed !== undefined && observed !== null && (!Number.isInteger(observed) || observed < 0)) throw new SessionInputError('BINDING_VERSION_INVALID', 'bindingVersion 必须是非负整数')
    if (use === 'ordinary') {
      if (options.defaultLocationApproved !== true) return { ok: false, allowed: false, code: 'DEFAULT_LOCATION_NOT_APPROVED', status: 403, message: 'Host 默认位置尚未核准，不能省略工作位置' }
      return { ok: true, allowed: true, kind: 'default', default: true, use }
    }
    if (projectId === null) return { ok: false, allowed: false, code: 'PROJECT_REQUIRED', status: 400, message: '该用途必须指定当前空间的项目' }
    const project = catalog.get<ProjectRow>('SELECT * FROM projects WHERE project_id = ? AND space_id = ?', projectId, catalog.spaceId)
    if (!project) return { ok: false, allowed: false, code: 'PROJECT_NOT_FOUND', status: 404, message: '当前空间没有该项目' }
    if (project.status !== 'active') return { ok: false, allowed: false, code: 'PROJECT_INACTIVE', status: 409, message: '项目当前不可用', projectBindingVersion: project.binding_version }
    const bindingKey = sessionBindingKey({ use, projectId, pageId, documentId })
    const active = catalog.get<ActiveRow>('SELECT session_id, binding_version, updated_at FROM active_bindings WHERE space_id = ? AND binding_key = ?', catalog.spaceId, bindingKey)
    const activeBindingVersion = active?.binding_version ?? null
    if (observed !== undefined && observed !== null) {
      const matchesActive = active !== undefined && observed === active.binding_version
      const matchesProject = observed === project.binding_version
      const noBindingYet = observed === 0 && active === undefined
      if (!matchesActive && !matchesProject && !noBindingYet) {
        return { ok: false, allowed: false, code: 'BINDING_VERSION_CONFLICT', status: 409, message: '绑定版本已变化，请重读项目与活动绑定后再解析位置', projectBindingVersion: project.binding_version, activeBindingVersion }
      }
    }
    const metadata = parseProjectMetadata(project.external_refs_json)
    if (metadata.access === 'read') return { ok: false, allowed: false, code: 'PROJECT_READONLY', status: 403, message: '项目只有读取授权，不能作为执行目录', projectBindingVersion: project.binding_version }
    const grants = catalog.all<GrantRow>('SELECT * FROM project_grants WHERE space_id = ? AND project_id = ? ORDER BY grant_id', catalog.spaceId, projectId)
    const activeGrants = grants.filter((grant) => grant.status === 'active')
    const mains = activeGrants.filter((grant) => grant.kind === 'main')
    const failure = (code: string, message: string, status: number): SessionLocationFailure => ({
      ok: false, allowed: false, code, message, status, projectBindingVersion: project.binding_version, activeBindingVersion,
    })
    if (mains.length > 1) return failure('MAIN_GRANT_AMBIGUOUS', '项目存在多个有效主目录授权', 409)
    if (mains.length === 0) {
      if (grants.some((grant) => grant.kind === 'main' && grant.status === 'revoked')) return failure('GRANT_REVOKED', '项目主目录授权已撤回', 403)
      if (grants.some((grant) => grant.kind === 'main' && grant.status === 'stale')) return failure('GRANT_STALE', '项目主目录授权已失效，需要重新核验', 409)
      if (activeGrants.some((grant) => grant.kind === 'readonly')) return failure('GRANT_READONLY_NOT_EXECUTABLE', '只读授权目录不能作为执行目录', 403)
      return failure('MAIN_GRANT_MISSING', '项目缺少有效的主目录授权', 403)
    }
    const main = mains[0]
    const directory = project.directory_real
    if (typeof directory !== 'string' || directory.trim() === '' || !isAbsolute(directory)) return failure('PROJECT_DIRECTORY_UNVERIFIED', '项目主目录核验字段不可用', 409)
    if (typeof main.path_real !== 'string' || main.path_real.trim() === '' || !isAbsolute(main.path_real)) return failure('GRANT_PATH_INVALID', '主目录授权的真实路径无效', 409)
    if (project.directory_ref !== null && project.directory_ref !== '' && project.directory_ref !== main.path_ref) return failure('DIRECTORY_REF_MISMATCH', '项目主目录引用与主授权不一致', 409)
    if (!samePath(directory, main.path_real)) {
      if (isInsidePath(directory, main.path_real)) return failure('UNAPPROVED_PARENT_DIRECTORY', '未核准的上级目录不能作为执行目录', 409)
      return failure('DIRECTORY_MISMATCH', '项目主目录与主授权目录不一致', 409)
    }
    const inboxes = inboxCandidates(project, main, metadata)
    if (inboxes.some((inbox) => samePath(inbox, directory) || isInsidePath(inbox, directory))) return failure('INBOX_NOT_EXECUTABLE', '收集箱不能作为执行目录', 409)
    const checked = await checkDirectory(resolveLocationFs(options.fs), main.path_real)
    if (!checked.ok) return failure(checked.code, checked.message, 409)
    const workspaceId = project.native_workspace_id === null ? '' : project.native_workspace_id.trim()
    if (workspaceId !== '') {
      for (const extra of activeGrants.filter((grant) => grant.kind === 'additional')) {
        if (typeof extra.path_real !== 'string' || !isAbsolute(extra.path_real)
          || inboxes.some((inbox) => samePath(inbox, extra.path_real) || isInsidePath(inbox, extra.path_real))) {
          return failure('ADDITIONAL_GRANT_INVALID', '附加授权范围不合规', 409)
        }
        const extraCheck = await checkDirectory(resolveLocationFs(options.fs), extra.path_real)
        if (!extraCheck.ok) return failure('ADDITIONAL_GRANT_INVALID', `附加授权目录不可用：${extraCheck.code}`, 409)
      }
      if (options.workspaceMainDir !== undefined) {
        let workspaceMain: string | null
        try { workspaceMain = await options.workspaceMainDir(workspaceId) } catch { return failure('WORKSPACE_UNVERIFIED', '无法核验原生工作区主目录', 409) }
        if (workspaceMain === null) return failure('WORKSPACE_NOT_FOUND', '登记的原生工作区不存在', 409)
        if (!isAbsolute(workspaceMain) || !samePath(workspaceMain, checked.real)) return failure('WORKSPACE_DIRECTORY_MISMATCH', '原生工作区主目录与项目授权不一致', 409)
      }
      return { ok: true, allowed: true, kind: 'workspace', workspaceId, projectId, projectBindingVersion: project.binding_version, activeBindingVersion, mainGrantId: main.grant_id }
    }
    return { ok: true, allowed: true, kind: 'cwd', cwdRef: main.path_ref, cwdReal: checked.real, projectId, projectBindingVersion: project.binding_version, activeBindingVersion, mainGrantId: main.grant_id }
  } catch (error) {
    if (error instanceof SessionInputError) return { ok: false, allowed: false, code: error.code, message: error.message, status: 400 }
    throw error
  }
}
