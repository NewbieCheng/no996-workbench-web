import { mkdirSync } from 'node:fs'
import { basename } from 'node:path'
import type { WorkbenchCatalog } from './catalog.ts'
import { checkProjectPath, isStrictlyInside } from './project-paths.ts'
import {
  DEFAULT_PROJECT_PREVIEW_TTL_MS,
  PROJECT_PREVIEW_VERSION,
  ProjectServiceError,
  buildPreviewPayload,
  buildProjectMetadata,
  cleanId,
  cleanName,
  directoryIdentity,
  invalid,
  isRecord,
  normalizePreviewInput,
  parseProjectMetadata,
  parseStoredPreviewPayload,
  partialState,
  pathError,
  previewView,
  projectView,
  randomRef,
  revalidatePreview,
  type ConfirmProjectInput,
  type ConfirmProjectResult,
  type PreviewContext,
  type PreviewProjectInput,
  type ProjectPreviewView,
  type PreviewRow,
  type ProjectAccess,
  type ProjectBindingFailureCode,
  type ProjectMetadata,
  type ProjectRow,
  type ProjectServiceOptions,
  type ProjectView,
  type RelocateProjectInput,
  type RenameProjectInput,
  type StoredPreviewPayload,
  type VerifyProjectBindingInput,
  type VerifyProjectBindingResult,
} from './projects-fs.ts'

export {
  DEFAULT_PROJECT_PREVIEW_TTL_MS,
  PROJECT_INBOX_DIRECTORY_NAME,
  PROJECT_PREVIEW_VERSION,
  ProjectServiceError,
} from './projects-fs.ts'

export type {
  ConfirmProjectInput,
  ConfirmProjectResult,
  PreviewProjectInput,
  ProjectAccess,
  ProjectBindingFailureCode,
  ProjectDirectoryStatus,
  ProjectInboxStatus,
  ProjectKind,
  ProjectPartialState,
  ProjectPreviewDirectoryView,
  ProjectPreviewInboxView,
  ProjectPreviewStatus,
  ProjectPreviewView,
  ProjectServiceOptions,
  ProjectStatus,
  ProjectView,
  RelocateProjectInput,
  RenameProjectInput,
  VerifyProjectBindingInput,
  VerifyProjectBindingResult,
} from './projects-fs.ts'

/** Project lifecycle for one V2 space; helpers live in projects-fs.ts. */
export class ProjectService {
  readonly catalog: WorkbenchCatalog
  readonly spaceId: string
  readonly now: () => Date
  readonly idFactory: () => string
  private readonly businessRoot: string
  private readonly previewTtlMs: number
  private readonly mkdir: (path: string) => void

  constructor(options: ProjectServiceOptions) {
    if (!isRecord(options) || !options.catalog || typeof options.catalog.get !== 'function') {
      throw new TypeError('createProjectService requires { catalog, spaceId }')
    }
    if (options.catalog.spaceId !== options.spaceId || options.catalog.meta().spaceId !== options.spaceId) {
      throw new ProjectServiceError('SPACE_MISMATCH', 409, '业务库不属于当前空间，已拒绝建项')
    }
    const ttl = options.previewTtlMs ?? DEFAULT_PROJECT_PREVIEW_TTL_MS
    if (!Number.isInteger(ttl) || ttl <= 0) invalid('预览有效期无效')
    this.catalog = options.catalog
    this.spaceId = options.spaceId
    this.now = options.now ?? (() => new Date())
    this.idFactory = options.idFactory ?? (() => `prj-${randomRef('id')}`)
    this.businessRoot = options.catalog.paths.root
    this.previewTtlMs = ttl
    this.mkdir = options.fsOps?.mkdir ?? ((path: string) => { mkdirSync(path) })
  }

  private get context(): PreviewContext {
    return { businessRoot: this.businessRoot, spaceId: this.spaceId }
  }

  private getProjectRow(projectId: string): ProjectRow | undefined {
    return this.catalog.get<ProjectRow>(
      'SELECT * FROM projects WHERE project_id=? AND space_id=?', projectId, this.spaceId,
    )
  }

  private reusePreview(row: PreviewRow, fingerprint: string): ProjectPreviewView {
    const payload = parseStoredPreviewPayload(row.payload_json)
    if (payload.fingerprint !== fingerprint) {
      throw new ProjectServiceError('REQUEST_CONFLICT', 409, '同一请求编号已用于不同的建项内容')
    }
    return previewView(row, payload)
  }

  private markNeedsReview(previewId: string, payload: StoredPreviewPayload, partial: ReturnType<typeof partialState>): void {
    try {
      this.catalog.run(
        "UPDATE project_previews SET status='needs-review', payload_json=? WHERE preview_id=? AND space_id=? AND status='pending'",
        JSON.stringify({ ...payload, partial }), previewId, this.spaceId,
      )
    } catch {
      // The original error already carries the partial state; do not mask it.
    }
  }

  /** Read-only consultation: validates and persists only a preview snapshot. */
  previewProject(input: PreviewProjectInput): ProjectPreviewView {
    const request = normalizePreviewInput(input)
    const existing = this.catalog.get<PreviewRow>(
      'SELECT * FROM project_previews WHERE space_id=? AND request_id=?', this.spaceId, request.requestId,
    )
    if (existing) return this.reusePreview(existing, request.fingerprint)

    const now = this.now()
    const createdAt = now.toISOString()
    const expiresAt = new Date(now.getTime() + this.previewTtlMs).toISOString()
    const previewId = randomRef('prv')
    const directoryRef = randomRef('dir')
    const inboxRef = request.inboxInput !== null || request.inboxCreate ? randomRef('inb') : null
    const payload = buildPreviewPayload(request, directoryRef, inboxRef, this.context)
    const payloadJson = JSON.stringify(payload)
    try {
      this.catalog.transaction(() => {
        this.catalog.run(
          `INSERT INTO project_previews(preview_id, request_id, space_id, kind, name, payload_json, preview_version, status, created_at, expires_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
          previewId, request.requestId, this.spaceId, request.kind, request.name,
          payloadJson, PROJECT_PREVIEW_VERSION, createdAt, expiresAt,
        )
      })
    } catch (error) {
      const raced = this.catalog.get<PreviewRow>(
        'SELECT * FROM project_previews WHERE space_id=? AND request_id=?', this.spaceId, request.requestId,
      )
      if (raced) return this.reusePreview(raced, request.fingerprint)
      throw error
    }
    return previewView({
      preview_id: previewId, request_id: request.requestId, space_id: this.spaceId, kind: request.kind,
      name: request.name, payload_json: payloadJson, preview_version: PROJECT_PREVIEW_VERSION,
      status: 'pending', created_at: createdAt, expires_at: expiresAt,
    }, payload)
  }

  /** Re-reads the persisted preview, revalidates its directory, then creates at most once. */
  confirmProject(input: ConfirmProjectInput): ConfirmProjectResult {
    if (!isRecord(input)) invalid('确认请求必须是对象')
    const previewId = cleanId(input.previewId, '预览编号')
    const requestId = cleanId(input.requestId, '请求编号')
    const previewVersion = input.previewVersion
    if (typeof previewVersion !== 'number' || !Number.isInteger(previewVersion) || previewVersion < 1) invalid('预览版本无效')
    const row = this.catalog.get<PreviewRow>(
      'SELECT * FROM project_previews WHERE preview_id=? AND space_id=?', previewId, this.spaceId,
    )
    if (!row) throw new ProjectServiceError('PREVIEW_NOT_FOUND', 404, '没有找到当前空间的建项预览，请重新预览')
    if (row.request_id !== requestId) throw new ProjectServiceError('PREVIEW_REQUEST_MISMATCH', 409, '确认请求与预览不匹配')
    if (row.preview_version !== previewVersion) {
      throw new ProjectServiceError('PREVIEW_VERSION_CONFLICT', 409, '预览版本已变化，请重新核对预览')
    }
    const payload = parseStoredPreviewPayload(row.payload_json)
    if (row.status === 'confirmed') {
      if (payload.projectId === undefined) throw new ProjectServiceError('PREVIEW_CORRUPT', 409, '建项预览记录损坏，请重新预览')
      const existing = this.getProjectRow(payload.projectId)
      if (!existing) throw new ProjectServiceError('PREVIEW_STATE_INVALID', 409, '预览指向的项目不存在，请核对业务库')
      return { project: projectView(existing, this.context), alreadyConfirmed: true, created: { projectDirectory: false, inboxDirectory: false } }
    }
    if (row.status === 'needs-review') {
      throw new ProjectServiceError('PROJECT_NEEDS_REVIEW', 409, '该预览的创建过程尚未确认完成，请先核对目录与项目登记', 'review', payload.partial)
    }
    if (row.status === 'expired') throw new ProjectServiceError('PREVIEW_EXPIRED', 409, '预览已过期，请重新预览')
    if (row.status !== 'pending') throw new ProjectServiceError('PREVIEW_NOT_PENDING', 409, '预览当前不可确认，请重新预览')
    const now = this.now()
    if (Date.parse(row.expires_at) <= now.getTime()) {
      this.catalog.run(
        "UPDATE project_previews SET status='expired' WHERE preview_id=? AND space_id=? AND status='pending'",
        previewId, this.spaceId,
      )
      throw new ProjectServiceError('PREVIEW_EXPIRED', 409, '预览已过期，请重新预览')
    }

    revalidatePreview(payload, this.context)
    const occupied = this.catalog.get<{ project_id: string }>(
      "SELECT project_id FROM projects WHERE space_id=? AND directory_real=? AND status='active'",
      this.spaceId, payload.directory.canonicalPath,
    )
    if (occupied) throw new ProjectServiceError('DIRECTORY_IN_USE', 409, '该目录已关联本空间另一个项目，未创建项目')
    const projectId = cleanId(this.idFactory(), '项目编号')
    if (this.catalog.get<{ project_id: string }>('SELECT project_id FROM projects WHERE project_id=?', projectId)) {
      throw new ProjectServiceError('PROJECT_ID_CONFLICT', 409, '项目编号已存在，已停止创建')
    }
    const created = { projectDirectory: false, inboxDirectory: false }
    try {
      if (payload.kind === 'create-new') {
        try {
          this.mkdir(payload.directory.canonicalPath)
          created.projectDirectory = true
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'EEXIST') {
            throw new ProjectServiceError('DIRECTORY_ALREADY_EXISTS', 409, '项目目录在确认前已出现，未覆盖，请重新预览')
          }
          throw new ProjectServiceError('PROJECT_DIRECTORY_CREATE_FAILED', 500, '项目目录创建失败，未登记项目', 'repair')
        }
      }
      if (payload.inbox?.mode === 'create') {
        try {
          this.mkdir(payload.inbox.canonicalPath)
          created.inboxDirectory = true
        } catch {
          const partial = partialState(previewId, created)
          this.markNeedsReview(previewId, payload, partial)
          throw new ProjectServiceError('PROJECT_CREATE_PARTIAL', 409, '项目目录已创建，但收集箱目录创建失败；项目尚未登记，请先核对目录', 'review', partial)
        }
      }
      const nowIso = now.toISOString()
      this.catalog.transaction(() => {
        const fresh = this.catalog.get<PreviewRow>(
          'SELECT * FROM project_previews WHERE preview_id=? AND space_id=?', previewId, this.spaceId,
        )
        if (!fresh || fresh.status !== 'pending') {
          throw new ProjectServiceError('PREVIEW_NOT_PENDING', 409, '预览状态已变化，未重复创建项目')
        }
        const identity = directoryIdentity(payload.directory.canonicalPath)
        const inboxIdentity = payload.inbox === null ? null : directoryIdentity(payload.inbox.canonicalPath)
        const occupiedNow = this.catalog.get<{ project_id: string }>(
          "SELECT project_id FROM projects WHERE space_id=? AND directory_real=? AND status='active'",
          this.spaceId, payload.directory.canonicalPath,
        )
        if (occupiedNow) throw new ProjectServiceError('DIRECTORY_IN_USE', 409, '该目录已关联本空间另一个项目，未创建项目')
        const stored: StoredPreviewPayload = {
          ...payload,
          directory: { ...payload.directory, existedAtPreview: true, identity },
          inbox: payload.inbox === null ? null : { ...payload.inbox, existedAtPreview: true, identity: inboxIdentity },
          projectId,
          confirmedAt: nowIso,
        }
        const metadata = buildProjectMetadata(payload, identity, inboxIdentity)
        this.catalog.run(
          `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real, inbox_ref,
             native_workspace_id, knowledge_ref, external_refs_json, binding_version, status, created_by, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'active', 'host', ?, ?)`,
          projectId, this.spaceId, payload.name, payload.name, payload.directory.ref, payload.directory.canonicalPath,
          payload.inbox?.ref ?? null, payload.nativeWorkspaceId, payload.knowledgeRef, JSON.stringify(metadata),
          nowIso, nowIso,
        )
        this.catalog.run(
          `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref,
             grant_version, status, created_at, updated_at)
           VALUES (?, ?, ?, 'main', ?, ?, ?, 1, 'active', ?, ?)`,
          randomRef('grt'), this.spaceId, projectId, payload.directory.ref, payload.directory.canonicalPath,
          payload.inbox?.ref ?? null, nowIso, nowIso,
        )
        const changed = this.catalog.run(
          "UPDATE project_previews SET status='confirmed', payload_json=? WHERE preview_id=? AND space_id=? AND status='pending'",
          JSON.stringify(stored), previewId, this.spaceId,
        )
        if (Number(changed.changes) !== 1) {
          throw new ProjectServiceError('PREVIEW_NOT_PENDING', 409, '预览状态已变化，未重复创建项目')
        }
      })
    } catch (error) {
      if (error instanceof ProjectServiceError) {
        if (error.code === 'PREVIEW_NOT_PENDING' && (created.projectDirectory || created.inboxDirectory)) {
          const partial = partialState(previewId, created)
          this.markNeedsReview(previewId, payload, partial)
          throw new ProjectServiceError('PROJECT_CREATE_PARTIAL', 409, '预览状态已变化，但本次已创建目录；项目尚未登记，请先核对', 'review', partial)
        }
        throw error
      }
      if (created.projectDirectory || created.inboxDirectory) {
        const partial = partialState(previewId, created)
        this.markNeedsReview(previewId, payload, partial)
        throw new ProjectServiceError('PROJECT_PERSIST_PARTIAL', 500, '目录已创建，但项目登记未完成；请先核对后重试，当前不算成功', 'review', partial)
      }
      throw new ProjectServiceError('PROJECT_PERSIST_FAILED', 500, '项目登记失败，未创建或关联项目', 'repair')
    }
    return { project: this.readProject({ projectId }), alreadyConfirmed: false, created }
  }

  readProject(input: { readonly projectId: string } | string): ProjectView {
    const projectId = typeof input === 'string' ? cleanId(input, '项目编号') : cleanId(input.projectId, '项目编号')
    const row = this.getProjectRow(projectId)
    if (!row) throw new ProjectServiceError('PROJECT_NOT_FOUND', 404, '当前空间没有该项目')
    return projectView(row, this.context)
  }

  listProjects(): ProjectView[] {
    return this.catalog.all<ProjectRow>(
      'SELECT * FROM projects WHERE space_id=? ORDER BY created_at ASC, project_id ASC', this.spaceId,
    ).map((row) => projectView(row, this.context))
  }

  /** Renames only the display name; ID, stable name, directory and grants stay unchanged. */
  renameProject(input: RenameProjectInput): ProjectView {
    if (!isRecord(input)) invalid('改名请求必须是对象')
    const projectId = cleanId(input.projectId, '项目编号')
    const displayName = cleanName(input.displayName ?? input.name, '展示名称')
    const row = this.getProjectRow(projectId)
    if (!row) throw new ProjectServiceError('PROJECT_NOT_FOUND', 404, '当前空间没有该项目')
    if (input.expectedBindingVersion !== undefined) {
      if (!Number.isInteger(input.expectedBindingVersion) || input.expectedBindingVersion < 1) invalid('绑定版本无效')
      if (input.expectedBindingVersion !== row.binding_version) {
        throw new ProjectServiceError('BINDING_VERSION_CONFLICT', 409, '项目绑定版本已变化，请重新读取')
      }
    }
    if (displayName === row.display_name) return projectView(row, this.context)
    this.catalog.run(
      'UPDATE projects SET display_name=?, binding_version=binding_version+1, updated_at=? WHERE project_id=? AND space_id=?',
      displayName, this.now().toISOString(), projectId, this.spaceId,
    )
    return this.readProject({ projectId })
  }

  /** Manually relocates a project; the project ID and stable name are preserved. */
  relocateProject(input: RelocateProjectInput): ProjectView {
    if (!isRecord(input)) invalid('重定位请求必须是对象')
    const projectId = cleanId(input.projectId, '项目编号')
    const row = this.getProjectRow(projectId)
    if (!row) throw new ProjectServiceError('PROJECT_NOT_FOUND', 404, '当前空间没有该项目')
    if (input.expectedBindingVersion !== undefined) {
      if (!Number.isInteger(input.expectedBindingVersion) || input.expectedBindingVersion < 1) invalid('绑定版本无效')
      if (input.expectedBindingVersion !== row.binding_version) {
        throw new ProjectServiceError('BINDING_VERSION_CONFLICT', 409, '项目绑定版本已变化，请重新读取')
      }
    }
    const metadata = parseProjectMetadata(row.external_refs_json)
    const access: ProjectAccess = input.access === undefined ? metadata.access : input.access
    if (access !== 'read' && access !== 'write') invalid('目录访问方式无效')
    const boundary = { businessRoot: this.businessRoot, spaceId: this.spaceId }
    const check = checkProjectPath(input.directoryPath, { ...boundary, access, mode: 'existing' })
    if (!check.ok) throw pathError(check)
    const canonical = check.canonicalPath
    const conflict = this.catalog.get<{ project_id: string }>(
      "SELECT project_id FROM projects WHERE space_id=? AND project_id<>? AND directory_real=? AND status='active'",
      this.spaceId, projectId, canonical,
    )
    if (conflict) throw new ProjectServiceError('DIRECTORY_IN_USE', 409, '该目录已关联本空间另一个项目，未重定位')

    let inbox: { ref: string; real: string; name: string; identity: string | null; mode: 'existing' } | null = null
    if (input.inboxPath !== undefined && input.inboxPath !== null) {
      const inboxCheck = checkProjectPath(input.inboxPath, { ...boundary, access, mode: 'existing' })
      if (!inboxCheck.ok) throw pathError(inboxCheck)
      if (!isStrictlyInside(canonical, inboxCheck.canonicalPath)) {
        throw new ProjectServiceError('INBOX_OUTSIDE_PROJECT', 400, '收集箱必须是新项目目录内的子目录')
      }
      inbox = {
        ref: randomRef('inb'), real: inboxCheck.canonicalPath, name: basename(inboxCheck.canonicalPath),
        identity: directoryIdentity(inboxCheck.canonicalPath), mode: 'existing',
      }
    }
    const newDirectoryRef = randomRef('dir')
    const newMetadata: ProjectMetadata = {
      version: 1, externalRefs: metadata.externalRefs, directoryName: basename(canonical),
      directoryIdentity: directoryIdentity(canonical), access,
      inboxName: inbox?.name ?? null, inboxReal: inbox?.real ?? null,
      inboxIdentity: inbox?.identity ?? null, inboxMode: inbox?.mode ?? null,
    }
    const nowIso = this.now().toISOString()
    const maxGrant = this.catalog.get<{ v: number | null }>(
      'SELECT MAX(grant_version) AS v FROM project_grants WHERE space_id=? AND project_id=?', this.spaceId, projectId,
    )?.v ?? 0
    const grantVersion = maxGrant + 1
    const mainGrants = this.catalog.all<{ grant_id: string }>(
      "SELECT grant_id FROM project_grants WHERE space_id=? AND project_id=? AND kind='main' AND status='active'",
      this.spaceId, projectId,
    )
    this.catalog.transaction(() => {
      this.catalog.run(
        "UPDATE project_grants SET status='revoked', updated_at=? WHERE space_id=? AND project_id=? AND kind='main' AND status='active'",
        nowIso, this.spaceId, projectId,
      )
      for (const grant of mainGrants) {
        const prefix = `grant:${grant.grant_id}:`
        this.catalog.run(
          `UPDATE project_files SET status='stale', skip_reason='grant-revoked', category=NULL, category_source='stale',
             confirmed_at=NULL, indexed_at=NULL, updated_at=?
           WHERE space_id=? AND project_id=? AND substr(file_ref, 1, ?) = ? AND status<>'stale'`,
          nowIso, this.spaceId, projectId, prefix.length, prefix,
        )
      }
      const changed = this.catalog.run(
        `UPDATE projects SET directory_ref=?, directory_real=?, inbox_ref=?, external_refs_json=?,
           binding_version=binding_version+1, status='active', updated_at=? WHERE project_id=? AND space_id=?`,
        newDirectoryRef, canonical, inbox?.ref ?? null, JSON.stringify(newMetadata), nowIso, projectId, this.spaceId,
      )
      if (Number(changed.changes) !== 1) throw new ProjectServiceError('PROJECT_NOT_FOUND', 404, '当前空间没有该项目')
      this.catalog.run(
        `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref,
           grant_version, status, created_at, updated_at)
         VALUES (?, ?, ?, 'main', ?, ?, ?, ?, 'active', ?, ?)`,
        randomRef('grt'), this.spaceId, projectId, newDirectoryRef, canonical, inbox?.ref ?? null,
        grantVersion, nowIso, nowIso,
      )
    })
    return this.readProject({ projectId })
  }

  /** Checks space ownership, optional version/ref expectations and the live directory. */
  verifyProjectBinding(input: VerifyProjectBindingInput): VerifyProjectBindingResult {
    if (!isRecord(input)) invalid('绑定校验请求必须是对象')
    const projectId = cleanId(input.projectId, '项目编号')
    if (input.spaceId !== undefined && input.spaceId !== this.spaceId) {
      return { ok: false, code: 'SPACE_MISMATCH', message: '请求空间与当前 Host 空间不一致' }
    }
    const row = this.getProjectRow(projectId)
    if (!row) return { ok: false, code: 'PROJECT_NOT_FOUND', message: '当前空间没有该项目' }
    const project = projectView(row, this.context)
    if (input.bindingVersion !== undefined) {
      if (!Number.isInteger(input.bindingVersion) || input.bindingVersion < 1) invalid('绑定版本无效')
      if (input.bindingVersion !== row.binding_version) {
        return { ok: false, code: 'BINDING_VERSION_CONFLICT', message: '项目绑定版本已变化', project }
      }
    }
    if (input.directoryRef !== undefined && input.directoryRef !== row.directory_ref) {
      return { ok: false, code: 'DIRECTORY_REF_MISMATCH', message: '项目目录引用不匹配', project }
    }
    if (row.status !== 'active') {
      return { ok: false, code: 'PROJECT_NOT_ACTIVE', message: '项目当前不是可用状态', project }
    }
    if (project.directoryStatus !== 'available') {
      const code: ProjectBindingFailureCode = project.directoryStatus === 'missing' ? 'DIRECTORY_MISSING'
        : project.directoryStatus === 'replaced' ? 'DIRECTORY_REPLACED'
          : project.directoryStatus === 'denied' ? 'DIRECTORY_DENIED' : 'DIRECTORY_UNVERIFIED'
      return { ok: false, code, message: '项目目录当前不可用', project }
    }
    return { ok: true, project }
  }
}

export function createProjectService(options: ProjectServiceOptions): ProjectService {
  return new ProjectService(options)
}
