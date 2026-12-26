import { randomUUID } from 'node:crypto'
import { isAbsolute, relative, resolve } from 'node:path'
import type { WorkbenchCatalog } from './catalog.ts'
import { FILE_CATEGORY_LABELS, GRANT_KINDS, MAX_GRANT_FILE_BYTES, decodeAndExtract, fileRefFor, isInside, normalizeCategory, normalizeRelative, parseFileRef, pathRefFor, resolveIsolation, samePath, sha256, sourceIdFor, versionForHash, type Failure, type FileCategory, type FileRow, type GrantFileStatus, type GrantFileView, type GrantKind, type GrantRow, type IsolationAssessment, type IsolationInput, type ProjectGrants, type ProjectGrantsResult, type ProjectRow, type ResolvedGrant } from './grants-model.ts'
import { readContainedFile, validateDirectory, validateExistingGrant } from './grants-fs.ts'


export function loadProject(catalog: WorkbenchCatalog, projectId: string): { ok: true; project: ProjectRow } | Failure {
  if (typeof projectId !== 'string' || !projectId) return { ok: false, code: 'PROJECT_ID_INVALID', message: '项目 ID 无效' }
  const row = catalog.get<ProjectRow>(
    'SELECT project_id, space_id, directory_ref, directory_real, binding_version, status FROM projects WHERE project_id = ?',
    projectId,
  )
  if (!row) return { ok: false, code: 'PROJECT_NOT_FOUND', message: '项目未登记' }
  if (row.space_id !== catalog.spaceId) return { ok: false, code: 'PROJECT_SPACE_MISMATCH', message: '项目不属于当前空间' }
  if (row.status !== 'active') return { ok: false, code: 'PROJECT_INACTIVE', message: '项目当前不可用' }
  return { ok: true, project: row }
}

/** Rejects managed business data, other spaces, sensitive paths and unsafe roots. */

export function permissionVersionFor(catalog: WorkbenchCatalog, projectId: string): string {
  const rows = catalog.all<{ grant_id: string; kind: string; path_ref: string; grant_version: number; status: string }>(
    'SELECT grant_id, kind, path_ref, grant_version, status FROM project_grants WHERE space_id = ? AND project_id = ? ORDER BY grant_id',
    catalog.spaceId, projectId,
  )
  return `pv_${sha256(`${catalog.spaceId}\0${projectId}\0${rows.map((r) => `${r.grant_id}:${r.kind}:${r.path_ref}:${r.grant_version}:${r.status}`).join('|')}`).slice(0, 24)}`
}
export function publicGrant(row: GrantRow): ResolvedGrant {
  return {
    grantId: row.grant_id, kind: row.kind, pathRef: row.path_ref, inboxRef: row.inbox_ref,
    grantVersion: row.grant_version, status: 'active', readable: true, writable: row.kind !== 'readonly',
  }
}
export function publicFile(row: FileRow): GrantFileView {
  const category = row.category === null ? null : normalizeCategory(row.category)
  return {
    sourceId: row.source_id, grantId: parseFileRef(row.file_ref)?.grantId ?? '', filename: row.filename,
    fileRef: row.file_ref, version: row.version, contentHash: row.content_hash,
    firstLine: row.first_line, lastLine: row.last_line, category,
    categoryLabel: category === null ? null : FILE_CATEGORY_LABELS[category],
    categorySource: row.category_source, status: row.status, skipReason: row.skip_reason,
    confirmedAt: row.confirmed_at, indexedAt: row.indexed_at,
  }
}

export function markGrantInvalid(catalog: WorkbenchCatalog, grant: GrantRow, code: string, now: string): void {
  const prefix = fileRefFor(grant.grant_id, '')
  catalog.run(
    `UPDATE project_grants SET status = 'stale', grant_version = grant_version + 1, updated_at = ? WHERE grant_id = ? AND space_id = ? AND status = 'active'`,
    now, grant.grant_id, catalog.spaceId,
  )
  catalog.run(
    `UPDATE project_files SET status = 'stale', skip_reason = ?, category = NULL, category_source = 'stale',
       confirmed_at = NULL, indexed_at = NULL, updated_at = ?
     WHERE space_id = ? AND project_id = ? AND substr(file_ref, 1, ?) = ?`,
    `grant-invalid:${code}`, now, catalog.spaceId, grant.project_id, prefix.length, prefix,
  )
}

export function resolveProjectGrants(options: {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly isolation?: IsolationInput | IsolationAssessment
}): ProjectGrantsResult {
  const loaded = loadProject(options.catalog, options.projectId)
  if (!loaded.ok) return loaded
  const { catalog, projectId } = options
  const project = loaded.project
  const now = catalog.nowIso()
  const isolation = resolveIsolation(options.isolation)
  const invalid: { grantId: string; code: string }[] = []
  const rows = catalog.all<GrantRow>(
    `SELECT grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref, grant_version, status, created_at, updated_at
     FROM project_grants WHERE space_id = ? AND project_id = ? ORDER BY grant_id`,
    catalog.spaceId, projectId,
  )
  for (const row of rows) {
    if (row.status !== 'active') continue
    const checked = validateExistingGrant(catalog, row)
    if (!checked.ok) {
      invalid.push({ grantId: row.grant_id, code: checked.code })
      catalog.transaction(() => markGrantInvalid(catalog, row, checked.code, now))
    }
  }
  const active = catalog.all<GrantRow>(
    `SELECT grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref, grant_version, status, created_at, updated_at
     FROM project_grants WHERE space_id = ? AND project_id = ? AND status = 'active' ORDER BY grant_id`,
    catalog.spaceId, projectId,
  )
  const order: Record<GrantKind, number> = { main: 0, additional: 1, readonly: 2 }
  active.sort((a, b) => order[a.kind] - order[b.kind] || a.created_at.localeCompare(b.created_at) || a.grant_id.localeCompare(b.grant_id))
  const grants = active.map(publicGrant)
  return {
    ok: true, spaceId: catalog.spaceId, projectId, projectBindingVersion: project.binding_version,
    permissionVersion: permissionVersionFor(catalog, projectId), isolation, grants,
    main: grants.filter((g) => g.kind === 'main'), additional: grants.filter((g) => g.kind === 'additional'),
    readonly: grants.filter((g) => g.kind === 'readonly'), invalid,
  }
}

export interface AddProjectGrantOptions {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly kind: GrantKind
  readonly path?: string
  readonly inboxPath?: string
  readonly isolation?: IsolationInput | IsolationAssessment
}
export function addProjectGrant(options: AddProjectGrantOptions): (ProjectGrants & { readonly grant: ResolvedGrant; readonly created: boolean }) | Failure {
  const loaded = loadProject(options.catalog, options.projectId)
  if (!loaded.ok) return loaded
  const { catalog, projectId, kind } = options
  if (!GRANT_KINDS.includes(kind)) return { ok: false, code: 'GRANT_KIND_INVALID', message: '授权类型无效' }
  const rawPath = options.path ?? (kind === 'main' ? loaded.project.directory_real ?? undefined : undefined)
  if (!rawPath) return { ok: false, code: 'GRANT_PATH_REQUIRED', message: '缺少授权目录' }
  const checked = validateDirectory(catalog, rawPath)
  if (!checked.ok) return checked
  const real = checked.real
  const ref = pathRefFor(real)
  let inboxRef: string | null = null
  if (options.inboxPath !== undefined && options.inboxPath !== '') {
    const rawInbox = isAbsolute(options.inboxPath) ? resolve(options.inboxPath) : resolve(real, options.inboxPath)
    if (!isInside(real, rawInbox) || samePath(real, rawInbox)) return { ok: false, code: 'INBOX_OUTSIDE_GRANT', message: '收集箱必须位于授权目录内' }
    const inbox = validateDirectory(catalog, rawInbox)
    if (!inbox.ok) return inbox
    if (!isInside(real, inbox.real)) return { ok: false, code: 'INBOX_OUTSIDE_GRANT', message: '收集箱真实路径不在授权目录内' }
    const rel = normalizeRelative(relative(real, inbox.real))
    if (rel === null) return { ok: false, code: 'INBOX_OUTSIDE_GRANT', message: '收集箱引用无效' }
    inboxRef = rel
  }
  const now = catalog.nowIso()
  let grantId = ''
  let created = false
  try {
    catalog.transaction(() => {
      const existing = catalog.get<GrantRow>(
        'SELECT * FROM project_grants WHERE space_id = ? AND project_id = ? AND path_ref = ? AND kind = ?',
        catalog.spaceId, projectId, ref, kind,
      )
      const samePathActive = catalog.get<GrantRow>(
        'SELECT * FROM project_grants WHERE space_id = ? AND project_id = ? AND path_real = ? AND status = ? ORDER BY grant_id LIMIT 1',
        catalog.spaceId, projectId, real, 'active',
      )
      if (samePathActive && (!existing || samePathActive.grant_id !== existing.grant_id)) {
        throw new Error('GRANT_PATH_ALREADY_ACTIVE')
      }
      if (kind === 'main') {
        const main = catalog.get<GrantRow>(
          `SELECT * FROM project_grants WHERE space_id = ? AND project_id = ? AND kind = 'main' AND status = 'active' LIMIT 1`,
          catalog.spaceId, projectId,
        )
        if (main && (!existing || main.grant_id !== existing.grant_id)) throw new Error('MAIN_GRANT_EXISTS')
      }
      if (existing) {
        grantId = existing.grant_id
        const nextInbox = options.inboxPath === undefined ? existing.inbox_ref : inboxRef
        if (existing.status === 'active') {
          catalog.run('UPDATE project_grants SET path_real = ?, inbox_ref = ?, updated_at = ? WHERE grant_id = ?', real, nextInbox, now, grantId)
        } else {
          catalog.run(
            `UPDATE project_grants SET status = 'active', path_real = ?, inbox_ref = ?, grant_version = grant_version + 1, updated_at = ? WHERE grant_id = ?`,
            real, nextInbox, now, grantId,
          )
          created = true
        }
      } else {
        grantId = `gnt_${randomUUID().replace(/-/g, '').slice(0, 20)}`
        catalog.run(
          `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real, inbox_ref, grant_version, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'active', ?, ?)`,
          grantId, catalog.spaceId, projectId, kind, ref, real, inboxRef, now, now,
        )
        created = true
      }
    })
  } catch (error) {
    const code = error instanceof Error ? error.message : 'GRANT_WRITE_FAILED'
    return { ok: false, code, message: code === 'MAIN_GRANT_EXISTS' ? '项目已有主目录授权' : code === 'GRANT_PATH_ALREADY_ACTIVE' ? '该目录已获授权' : '无法写入授权' }
  }
  const row = catalog.get<GrantRow>('SELECT * FROM project_grants WHERE grant_id = ?', grantId)
  if (!row) return { ok: false, code: 'GRANT_WRITE_FAILED', message: '授权写入后无法回读' }
  const resolved = resolveProjectGrants({ catalog, projectId, isolation: options.isolation })
  if (!resolved.ok) return resolved
  return { ...resolved, grant: publicGrant(row), created }
}

export function removeProjectGrant(options: {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly grantId: string
  readonly isolation?: IsolationInput | IsolationAssessment
}): (ProjectGrants & { readonly removed: boolean; readonly alreadyRevoked: boolean; readonly revokedFiles: number }) | Failure {
  const loaded = loadProject(options.catalog, options.projectId)
  if (!loaded.ok) return loaded
  const { catalog, projectId, grantId } = options
  const row = catalog.get<GrantRow>(
    'SELECT * FROM project_grants WHERE grant_id = ? AND space_id = ? AND project_id = ?',
    grantId, catalog.spaceId, projectId,
  )
  if (!row) return { ok: false, code: 'GRANT_NOT_FOUND', message: '授权不存在' }
  if (row.status === 'revoked') {
    const resolved = resolveProjectGrants({ catalog, projectId, isolation: options.isolation })
    return resolved.ok ? { ...resolved, removed: false, alreadyRevoked: true, revokedFiles: 0 } : resolved
  }
  const now = catalog.nowIso()
  let revokedFiles = 0
  const prefix = fileRefFor(grantId, '')
  catalog.transaction(() => {
    catalog.run(`UPDATE project_grants SET status = 'revoked', grant_version = grant_version + 1, updated_at = ? WHERE grant_id = ?`, now, grantId)
    const result = catalog.run(
      `UPDATE project_files SET status = 'stale', skip_reason = 'grant-revoked', category = NULL, category_source = 'stale',
         confirmed_at = NULL, indexed_at = NULL, updated_at = ?
       WHERE space_id = ? AND project_id = ? AND substr(file_ref, 1, ?) = ? AND status <> 'stale'`,
      now, catalog.spaceId, projectId, prefix.length, prefix,
    )
    revokedFiles = Number(result.changes)
  })
  const resolved = resolveProjectGrants({ catalog, projectId, isolation: options.isolation })
  return resolved.ok ? { ...resolved, removed: true, alreadyRevoked: false, revokedFiles } : resolved
}

export function resolveGrantExecutionRoot(options: {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly grantId: string
  readonly mode: 'read' | 'write'
  readonly isolation?: IsolationInput | IsolationAssessment
}): { ok: true; root: string; grant: ResolvedGrant; isolation: IsolationAssessment } | Failure {
  const loaded = loadProject(options.catalog, options.projectId)
  if (!loaded.ok) return loaded
  const isolation = resolveIsolation(options.isolation)
  const row = options.catalog.get<GrantRow>(
    'SELECT * FROM project_grants WHERE grant_id = ? AND space_id = ? AND project_id = ?',
    options.grantId, options.catalog.spaceId, options.projectId,
  )
  if (!row) return { ok: false, code: 'GRANT_NOT_FOUND', message: '授权不存在', isolation }
  if (row.status !== 'active') return { ok: false, code: row.status === 'revoked' ? 'GRANT_REVOKED' : 'GRANT_STALE', message: '授权已失效', isolation }
  const checked = validateExistingGrant(options.catalog, row)
  if (!checked.ok) return { ...checked, isolation }
  if (options.mode === 'write' && row.kind === 'readonly') return { ok: false, code: 'GRANT_READONLY', message: '只读资料授权不能作为可写执行目录', isolation }
  if (options.mode === 'write' && !isolation.isolated) return { ok: false, code: 'ISOLATION_UNVERIFIED', message: '无法确认高权限隔离，已拒绝写入流程', isolation }
  return { ok: true, root: checked.real, grant: publicGrant(row), isolation }
}


export interface RecheckResult {
  readonly ok: true
  readonly file: GrantFileView
  readonly grant: ResolvedGrant
  readonly firstLine: string
  readonly lastLine: string
  readonly version: string
  readonly contentHash: string
}
export function recheckGrantAndVersion(options: {
  readonly catalog: WorkbenchCatalog
  readonly projectId: string
  readonly sourceId: string
  readonly isolation?: IsolationInput | IsolationAssessment
}): RecheckResult | Failure {
  const loaded = loadProject(options.catalog, options.projectId)
  if (!loaded.ok) return loaded
  const { catalog, projectId, sourceId } = options
  const isolation = resolveIsolation(options.isolation)
  const file = catalog.get<FileRow>(
    'SELECT * FROM project_files WHERE space_id = ? AND project_id = ? AND source_id = ?',
    catalog.spaceId, projectId, sourceId,
  )
  if (!file) return { ok: false, code: 'FILE_NOT_FOUND', message: '资料索引不存在', isolation }
  const parsed = parseFileRef(file.file_ref)
  if (!parsed) return { ok: false, code: 'FILE_REF_INVALID', message: '资料来源引用无效', isolation }
  const grant = catalog.get<GrantRow>(
    'SELECT * FROM project_grants WHERE grant_id = ? AND space_id = ? AND project_id = ?',
    parsed.grantId, catalog.spaceId, projectId,
  )
  if (!grant) return { ok: false, code: 'GRANT_NOT_FOUND', message: '资料来源的授权不存在', isolation }
  if (grant.status === 'revoked') return { ok: false, code: 'GRANT_REVOKED', message: '授权已撤销', isolation }
  if (grant.status !== 'active') return { ok: false, code: 'GRANT_STALE', message: '授权已失效', isolation }
  const checked = validateExistingGrant(catalog, grant)
  if (!checked.ok) return { ...checked, isolation }
  if (file.grant_version !== grant.grant_version) return { ok: false, code: 'GRANT_VERSION_CHANGED', message: '授权版本已变化', isolation }
  if (sourceIdFor(parsed.grantId, parsed.rel) !== sourceId) return { ok: false, code: 'SOURCE_ID_MISMATCH', message: '来源 ID 与路径不匹配', isolation }
  const read = readContainedFile(grant.path_real, parsed.rel, MAX_GRANT_FILE_BYTES)
  if (!read.ok) return { ok: false, code: read.code, message: '资料当前不可安全读取', isolation }
  const extracted = decodeAndExtract(read.data, file.filename)
  if (!extracted.ok) return { ok: false, code: 'FILE_UNREADABLE', message: '资料内容已无法安全提取', isolation }
  const hash = sha256(read.data)
  if (hash !== file.content_hash || versionForHash(hash) !== file.version) {
    return { ok: false, code: 'FILE_CHANGED', message: '资料版本或哈希已变化，旧确认失效', isolation }
  }
  return {
    ok: true, file: publicFile(file), grant: publicGrant(grant), firstLine: extracted.firstLine,
    lastLine: extracted.lastLine, version: versionForHash(hash), contentHash: hash,
  }
}


export function markRecheckFailure(catalog: WorkbenchCatalog, projectId: string, sourceId: string, code: string, now: string): void {
  const changed = code === 'FILE_CHANGED'
  const status: GrantFileStatus = changed ? 'pending' : 'stale'
  const reason = changed ? 'stale:version-changed'
    : code.startsWith('GRANT_') ? `grant-${code === 'GRANT_REVOKED' ? 'revoked' : 'invalid'}`
      : code.startsWith('FILE_') ? 'file-unavailable' : 'source-invalid'
  catalog.run(
    `UPDATE project_files SET status = ?, skip_reason = ?, category = NULL, category_source = 'stale',
       confirmed_at = NULL, indexed_at = NULL, updated_at = ?
     WHERE space_id = ? AND project_id = ? AND source_id = ?`,
    status, reason, now, catalog.spaceId, projectId, sourceId,
  )
}
