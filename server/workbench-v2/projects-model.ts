import { createHash, randomUUID } from 'node:crypto'
import { statSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve } from 'node:path'
import type { WorkbenchCatalog } from './catalog.ts'
import type { ProjectPathAccess, ProjectPathFailure, ProjectPathReasonCode } from './project-paths.ts'

/** Public contracts and Host-only payload validation for project services. */

export const PROJECT_PREVIEW_VERSION = 1
export const DEFAULT_PROJECT_PREVIEW_TTL_MS = 24 * 60 * 60 * 1000
export const PROJECT_INBOX_DIRECTORY_NAME = '收集箱'

export type ProjectKind = 'adopt-existing' | 'create-new'
export type ProjectAccess = ProjectPathAccess
export type ProjectPreviewStatus = 'pending' | 'confirmed' | 'needs-review' | 'expired' | 'failed' | 'cancelled'
export type ProjectDirectoryStatus = 'available' | 'missing' | 'replaced' | 'denied' | 'unbound' | 'unverified'
export type ProjectInboxStatus = 'none' | ProjectDirectoryStatus
export type ProjectStatus = 'active' | 'missing' | 'replaced' | 'denied' | 'unbound' | 'unverified' | 'needs-review'

export interface ProjectPartialState {
  readonly previewId: string
  readonly projectDirectoryCreated: boolean
  readonly inboxDirectoryCreated: boolean
  readonly projectRegistered: false
  readonly needsReview: true
}

export class ProjectServiceError extends Error {
  readonly code: string
  readonly status: number
  readonly action: string
  readonly partial?: ProjectPartialState

  constructor(code: string, status: number, message: string, action = 'review', partial?: ProjectPartialState) {
    super(message)
    this.name = 'ProjectServiceError'
    this.code = code
    this.status = status
    this.action = action
    this.partial = partial
  }
}

export interface ProjectServiceOptions {
  readonly catalog: WorkbenchCatalog
  readonly spaceId: string
  readonly now?: () => Date
  readonly idFactory?: () => string
  readonly previewTtlMs?: number
  /** Test seam only; production uses real mkdirSync without recursion. */
  readonly fsOps?: { readonly mkdir?: (path: string) => void }
}

export interface PreviewProjectInput {
  readonly requestId: string
  readonly kind: ProjectKind
  readonly name: string
  /** adopt-existing: selected existing directory; create-new: optional full target path. */
  readonly directoryPath?: string
  /** create-new: parent directory; the target is parent/name. */
  readonly parentPath?: string
  readonly access?: ProjectAccess
  /** Explicitly create a new 收集箱 on confirm. */
  readonly inbox?: boolean
  /** adopt-existing: reuse an existing directory inside the project directory. */
  readonly inboxPath?: string
  readonly nativeWorkspaceId?: string
  readonly knowledgeRef?: string
  readonly externalRefs?: readonly unknown[]
}

export interface ProjectPreviewDirectoryView {
  readonly ref: string
  readonly displayName: string
  readonly exists: boolean
  readonly willCreate: boolean
  readonly writable: boolean
}

export interface ProjectPreviewInboxView {
  readonly ref: string | null
  readonly displayName: string | null
  readonly mode: 'none' | 'create' | 'existing'
  readonly willCreate: boolean
  readonly writable: boolean
}

export interface ProjectPreviewView {
  readonly previewId: string
  readonly requestId: string
  readonly previewVersion: number
  readonly kind: ProjectKind
  readonly name: string
  readonly access: ProjectAccess
  readonly status: ProjectPreviewStatus
  readonly createdAt: string
  readonly expiresAt: string
  readonly directory: ProjectPreviewDirectoryView
  readonly inbox: ProjectPreviewInboxView
  readonly warnings: readonly string[]
  readonly projectId?: string
}

export interface ConfirmProjectInput {
  readonly previewId: string
  readonly requestId: string
  readonly previewVersion: number
}

export interface ConfirmProjectResult {
  readonly project: ProjectView
  readonly alreadyConfirmed: boolean
  readonly created: { readonly projectDirectory: boolean; readonly inboxDirectory: boolean }
}

export interface ProjectView {
  readonly projectId: string
  readonly spaceId: string
  readonly name: string
  readonly displayName: string
  readonly status: ProjectStatus
  readonly directoryRef: string | null
  readonly directoryName: string | null
  readonly directoryStatus: ProjectDirectoryStatus
  readonly directoryAccess: ProjectAccess
  readonly directoryWritable: boolean
  readonly inboxRef: string | null
  readonly inboxName: string | null
  readonly inboxStatus: ProjectInboxStatus
  readonly bindingVersion: number
  readonly nativeWorkspaceId: string | null
  readonly knowledgeRef: string | null
  readonly externalRefs: readonly unknown[]
  readonly createdAt: string
  readonly updatedAt: string
}

export interface RenameProjectInput {
  readonly projectId: string
  readonly displayName?: string
  readonly name?: string
  readonly expectedBindingVersion?: number
}

export interface RelocateProjectInput {
  readonly projectId: string
  readonly directoryPath: string
  readonly expectedBindingVersion?: number
  readonly access?: ProjectAccess
  /** Rebind an existing inbox inside the new project directory; omitted clears it. */
  readonly inboxPath?: string
}

export type ProjectBindingFailureCode =
  | 'SPACE_MISMATCH'
  | 'PROJECT_NOT_FOUND'
  | 'BINDING_VERSION_CONFLICT'
  | 'DIRECTORY_REF_MISMATCH'
  | 'PROJECT_NOT_ACTIVE'
  | 'DIRECTORY_MISSING'
  | 'DIRECTORY_REPLACED'
  | 'DIRECTORY_DENIED'
  | 'DIRECTORY_UNVERIFIED'

export interface VerifyProjectBindingInput {
  readonly projectId: string
  readonly spaceId?: string
  readonly bindingVersion?: number
  readonly directoryRef?: string
}

export type VerifyProjectBindingResult =
  | { readonly ok: true; readonly project: ProjectView }
  | { readonly ok: false; readonly code: ProjectBindingFailureCode; readonly message: string; readonly project?: ProjectView }

export interface PreviewRow {
  readonly preview_id: string
  readonly request_id: string
  readonly space_id: string
  readonly kind: string
  readonly name: string
  readonly payload_json: string
  readonly preview_version: number
  readonly status: string
  readonly created_at: string
  readonly expires_at: string
}

export interface ProjectRow {
  readonly project_id: string
  readonly space_id: string
  readonly name: string
  readonly display_name: string
  readonly directory_ref: string | null
  readonly directory_real: string | null
  readonly inbox_ref: string | null
  readonly native_workspace_id: string | null
  readonly knowledge_ref: string | null
  readonly external_refs_json: string
  readonly binding_version: number
  readonly status: string
  readonly created_by: string
  readonly created_at: string
  readonly updated_at: string
}

export interface StoredDirectory {
  readonly ref: string
  readonly requestedPath: string
  readonly canonicalPath: string
  readonly existedAtPreview: boolean
  readonly identity: string | null
  readonly writableAtPreview: boolean
  readonly displayName: string
}

export interface StoredInbox {
  readonly ref: string
  readonly mode: 'create' | 'existing'
  readonly requestedPath: string | null
  readonly canonicalPath: string
  readonly existedAtPreview: boolean
  readonly identity: string | null
  readonly writableAtPreview: boolean
  readonly displayName: string
}

export interface StoredPreviewPayload {
  readonly version: 1
  readonly fingerprint: string
  readonly kind: ProjectKind
  readonly name: string
  readonly access: ProjectAccess
  readonly directory: StoredDirectory
  readonly parent: { readonly requestedPath: string; readonly canonicalPath: string } | null
  readonly inbox: StoredInbox | null
  readonly nativeWorkspaceId: string | null
  readonly knowledgeRef: string | null
  readonly externalRefs: unknown[]
  readonly warnings: string[]
  readonly projectId?: string
  readonly confirmedAt?: string
  readonly partial?: ProjectPartialState
}

export interface ProjectMetadata {
  readonly version: 1
  readonly externalRefs: unknown[]
  readonly directoryName: string | null
  readonly directoryIdentity: string | null
  readonly access: ProjectAccess
  readonly inboxName: string | null
  readonly inboxReal: string | null
  readonly inboxIdentity: string | null
  readonly inboxMode: 'create' | 'existing' | null
}

export interface NormalizedPreviewRequest {
  readonly requestId: string
  readonly kind: ProjectKind
  readonly name: string
  readonly access: ProjectAccess
  readonly directoryInput: string
  readonly parentInput: string | null
  readonly inboxCreate: boolean
  readonly inboxInput: string | null
  readonly nativeWorkspaceId: string | null
  readonly knowledgeRef: string | null
  readonly externalRefs: unknown[]
  readonly fingerprint: string
}

export interface PreviewContext {
  readonly businessRoot: string
  readonly spaceId: string
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function invalid(message: string): never {
  throw new ProjectServiceError('INVALID_INPUT', 400, message)
}

export function cleanId(value: unknown, label: string): string {
  if (typeof value !== 'string') invalid(`${label}必须是文本`)
  const text = value.trim()
  if (text.length === 0 || text.length > 160 || /[\u0000-\u001f\u007f]/.test(text)) invalid(`${label}为空、过长或包含控制字符`)
  return text
}

export function cleanOptionalId(value: unknown, label: string): string | null {
  if (value === undefined || value === null) return null
  if (typeof value === 'string' && value.trim() === '') return null
  return cleanId(value, label)
}

export function cleanName(value: unknown, label = '项目名称'): string {
  if (typeof value !== 'string') invalid(`${label}必须是文本`)
  const text = value.trim()
  if (text.length === 0 || [...text].length > 120 || /[\u0000-\u001f\u007f]/.test(text)) invalid(`${label}为空、过长或包含控制字符`)
  return text
}

function cleanFolderName(name: string): void {
  if (/[<>:"/\\|?*]/.test(name) || name === '.' || name === '..' || name.endsWith('.')
    || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(name)) {
    invalid('项目名不能直接用作文件夹名，请调整名称或改用已有目录')
  }
}

function cleanOptionalPath(value: unknown): string | null {
  if (value === undefined || value === null) return null
  if (typeof value !== 'string') invalid('目录路径必须是文本')
  const text = value.trim()
  if (text === '') return null
  if (text.length > 4096 || /[\u0000-\u001f\u007f]/.test(text)) invalid('目录路径为空、过长或包含控制字符')
  return text
}

function normalizeExternalRefs(value: unknown): unknown[] {
  if (value === undefined || value === null) return []
  if (!Array.isArray(value)) invalid('外部引用必须是数组')
  let serialized: string | undefined
  try { serialized = JSON.stringify(value) } catch { invalid('外部引用无法序列化') }
  if (serialized === undefined || Buffer.byteLength(serialized, 'utf8') > 32 * 1024) invalid('外部引用过大或无法序列化')
  return JSON.parse(serialized) as unknown[]
}

export function pathKey(value: string): string {
  return process.platform === 'win32' ? value.toLowerCase() : value
}

function keyPath(value: string | null): string | null {
  if (value === null) return null
  try { return isAbsolute(value) ? resolve(value) : value } catch { return value }
}

function hashFingerprint(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

export function randomRef(prefix: string): string {
  return `${prefix}-${randomUUID()}`
}

export function directoryIdentity(path: string): string | null {
  try {
    const info = statSync(path, { bigint: true })
    if (!info.isDirectory() || (info.ino === 0n && info.dev === 0n)) return null
    return `${info.dev.toString()}:${info.ino.toString()}`
  } catch {
    return null
  }
}

function emptyMetadata(): ProjectMetadata {
  return {
    version: 1, externalRefs: [], directoryName: null, directoryIdentity: null, access: 'write',
    inboxName: null, inboxReal: null, inboxIdentity: null, inboxMode: null,
  }
}

export function parseProjectMetadata(raw: string): ProjectMetadata {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (Array.isArray(parsed)) return { ...emptyMetadata(), externalRefs: parsed }
    if (!isRecord(parsed) || parsed.version !== 1) return emptyMetadata()
    return {
      version: 1,
      externalRefs: Array.isArray(parsed.externalRefs) ? parsed.externalRefs : [],
      directoryName: typeof parsed.directoryName === 'string' ? parsed.directoryName : null,
      directoryIdentity: typeof parsed.directoryIdentity === 'string' ? parsed.directoryIdentity : null,
      access: parsed.access === 'read' ? 'read' : 'write',
      inboxName: typeof parsed.inboxName === 'string' ? parsed.inboxName : null,
      inboxReal: typeof parsed.inboxReal === 'string' ? parsed.inboxReal : null,
      inboxIdentity: typeof parsed.inboxIdentity === 'string' ? parsed.inboxIdentity : null,
      inboxMode: parsed.inboxMode === 'create' || parsed.inboxMode === 'existing' ? parsed.inboxMode : null,
    }
  } catch {
    return emptyMetadata()
  }
}

export function corruptPreview(): ProjectServiceError {
  return new ProjectServiceError('PREVIEW_CORRUPT', 409, '建项预览记录损坏，请重新预览')
}

export function parseStoredPreviewPayload(raw: string): StoredPreviewPayload {
  let parsed: unknown
  try { parsed = JSON.parse(raw) } catch { throw corruptPreview() }
  if (!isRecord(parsed) || parsed.version !== 1 || typeof parsed.fingerprint !== 'string'
    || (parsed.kind !== 'adopt-existing' && parsed.kind !== 'create-new')
    || typeof parsed.name !== 'string' || (parsed.access !== 'read' && parsed.access !== 'write')
    || !Array.isArray(parsed.warnings) || !parsed.warnings.every((item) => typeof item === 'string')
    || !Array.isArray(parsed.externalRefs)
    || (parsed.nativeWorkspaceId !== null && typeof parsed.nativeWorkspaceId !== 'string')
    || (parsed.knowledgeRef !== null && typeof parsed.knowledgeRef !== 'string')) throw corruptPreview()
  const dir = parsed.directory
  if (!isRecord(dir) || typeof dir.ref !== 'string' || typeof dir.requestedPath !== 'string'
    || typeof dir.canonicalPath !== 'string' || typeof dir.existedAtPreview !== 'boolean'
    || typeof dir.writableAtPreview !== 'boolean' || typeof dir.displayName !== 'string'
    || (dir.identity !== null && typeof dir.identity !== 'string')) throw corruptPreview()
  if (parsed.parent !== null) {
    if (!isRecord(parsed.parent) || typeof parsed.parent.requestedPath !== 'string'
      || typeof parsed.parent.canonicalPath !== 'string') throw corruptPreview()
  }
  if (parsed.inbox !== null) {
    const inbox = parsed.inbox
    if (!isRecord(inbox) || typeof inbox.ref !== 'string' || (inbox.mode !== 'create' && inbox.mode !== 'existing')
      || typeof inbox.canonicalPath !== 'string' || typeof inbox.existedAtPreview !== 'boolean'
      || typeof inbox.writableAtPreview !== 'boolean' || typeof inbox.displayName !== 'string'
      || (inbox.identity !== null && typeof inbox.identity !== 'string')
      || (inbox.requestedPath !== null && typeof inbox.requestedPath !== 'string')) throw corruptPreview()
  }
  if (parsed.projectId !== undefined && typeof parsed.projectId !== 'string') throw corruptPreview()
  if (parsed.partial !== undefined && !isRecord(parsed.partial)) throw corruptPreview()
  return parsed as unknown as StoredPreviewPayload
}

export function normalizePreviewInput(input: PreviewProjectInput): NormalizedPreviewRequest {
  if (!isRecord(input)) invalid('建项请求必须是对象')
  const requestId = cleanId(input.requestId, '请求编号')
  const kind = input.kind
  if (kind !== 'adopt-existing' && kind !== 'create-new') invalid('建项方式无效')
  const name = cleanName(input.name)
  const access: ProjectAccess = input.access === undefined ? 'write' : input.access
  if (access !== 'read' && access !== 'write') invalid('目录访问方式无效')
  if (input.inbox !== undefined && typeof input.inbox !== 'boolean') invalid('收集箱选项必须是布尔值')
  const inbox = input.inbox === true
  const inboxPath = cleanOptionalPath(input.inboxPath)
  if (inbox && inboxPath !== null) throw new ProjectServiceError('INBOX_CONFLICT', 400, '不能同时新建并复用已有收集箱')
  const nativeWorkspaceId = cleanOptionalId(input.nativeWorkspaceId, '原生工作区标识')
  const knowledgeRef = cleanOptionalId(input.knowledgeRef, '知识库引用')
  const externalRefs = normalizeExternalRefs(input.externalRefs)
  const directoryPath = cleanOptionalPath(input.directoryPath)
  const parentPath = cleanOptionalPath(input.parentPath)
  let directoryInput: string
  let parentInput: string | null = null
  if (kind === 'adopt-existing') {
    if (directoryPath === null) invalid('关联已有目录需要提供目录路径')
    if (parentPath !== null) invalid('关联已有目录不接受父目录参数')
    directoryInput = directoryPath
  } else {
    if (access !== 'write') invalid('代建新目录需要可写权限')
    if (inboxPath !== null) invalid('代建新项目不能引用尚不存在的收集箱')
    cleanFolderName(name)
    if (parentPath !== null) {
      if (directoryPath !== null && pathKey(resolve(directoryPath)) !== pathKey(join(resolve(parentPath), name))) {
        invalid('新项目目录必须等于父目录加项目名')
      }
      directoryInput = join(resolve(parentPath), name)
      parentInput = parentPath
    } else if (directoryPath !== null) {
      if (!isAbsolute(directoryPath)) invalid('新项目目录必须是绝对路径')
      const resolvedDirectory = resolve(directoryPath)
      if (pathKey(basename(resolvedDirectory)) !== pathKey(name)) invalid('新项目目录名必须与项目名一致')
      directoryInput = resolvedDirectory
      parentInput = dirname(resolvedDirectory)
    } else {
      invalid('代建新项目需要父目录或完整的新目录路径')
    }
  }
  const fingerprint = hashFingerprint({
    kind, name, access, directoryInput: keyPath(directoryInput), parentInput: keyPath(parentInput),
    inbox, inboxPath: keyPath(inboxPath), nativeWorkspaceId, knowledgeRef, externalRefs,
  })
  return {
    requestId, kind, name, access, directoryInput, parentInput, inboxCreate: inbox, inboxInput: inboxPath,
    nativeWorkspaceId, knowledgeRef, externalRefs, fingerprint,
  }
}

export function mapPathFailure(code: ProjectPathReasonCode): Exclude<ProjectDirectoryStatus, 'available'> {
  if (code === 'PATH_NOT_FOUND') return 'missing'
  if (code === 'PATH_NOT_DIRECTORY' || code === 'PATH_LINK' || code === 'PATH_ALREADY_EXISTS') return 'replaced'
  if (code === 'PATH_CROSS_SPACE' || code === 'PATH_INTERNAL' || code === 'PATH_OUTSIDE_SPACE'
    || code === 'PATH_RESERVED' || code === 'PATH_NOT_READABLE' || code === 'PATH_NOT_WRITABLE'
    || code === 'PATH_HOME_FORBIDDEN' || code === 'PATH_ROOT_FORBIDDEN' || code === 'PATH_UNSAFE') return 'denied'
  return 'unverified'
}

export function pathError(check: ProjectPathFailure): ProjectServiceError {
  return new ProjectServiceError(check.code, 409, check.message, 'choose-directory')
}
