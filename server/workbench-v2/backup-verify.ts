/** Package integrity, scope, snapshot and Studio verification. */
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { isAbsolute, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { CATALOG_FORMAT, CATALOG_SCHEMA_VERSION } from './catalog.ts'
import { parseFileRef } from './grants-model.ts'
import {
  PRIVATE_PATH_RE, PROJECT_BACKUP_FORMAT, PROJECT_BACKUP_FORMAT_VERSION, PROJECT_BACKUP_MANIFEST, ProjectBackupError,
  SECRET_TEXT_RE, SENSITIVE_KEY_RE, type BackupManifest, type BackupObjectRecord, type BackupVerification, type DbRow,
} from './backup-model.ts'
import { hashFileSync, isInsidePath, isRecord, pathKey, sanitizeExternalRefs, sha256, studioDataHash, studioScopeParts } from './backup-io.ts'

export function isSafeManifestPath(path: unknown): path is string {
  if (typeof path !== 'string' || !path || path.length > 1024 || path.includes('\\') || path.includes('\0')) return false
  if (path.startsWith('/') || /^[A-Za-z]:/.test(path)) return false
  const parts = path.split('/')
  if (parts.some((part) => !part || part === '.' || part === '..' || /[\u0000-\u001f\u007f]/.test(part) || part.endsWith(' ') || part.endsWith('.'))) return false
  return true
}

export function walkBackupTree(root: string): { files: string[]; dirs: string[]; links: string[]; other: string[]; errors: string[] } {
  const files: string[] = []
  const dirs: string[] = []
  const links: string[] = []
  const other: string[] = []
  const errors: string[] = []
  const visit = (dir: string, prefix: string): void => {
    let entries
    try { entries = readdirSync(dir, { withFileTypes: true }) } catch { errors.push(`UNREADABLE:${prefix || '.'}`); return }
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      const full = join(dir, entry.name)
      let info
      try { info = lstatSync(full) } catch { errors.push(`UNREADABLE:${rel}`); continue }
      if (info.isSymbolicLink()) { links.push(rel); continue }
      if (info.isDirectory()) { dirs.push(rel); visit(full, rel); continue }
      if (info.isFile()) { files.push(rel); continue }
      other.push(rel)
    }
  }
  visit(root, '')
  return { files, dirs, links, other, errors }
}

export function resolveBackupFile(root: string, rel: string): string {
  if (!isSafeManifestPath(rel)) throw new ProjectBackupError('PATH_INVALID', `备份内路径无效：${rel}`)
  const full = resolve(root, ...rel.split('/'))
  if (!isInsidePath(root, full) || pathKey(full) === pathKey(root)) throw new ProjectBackupError('PATH_ESCAPE', `备份内路径越界：${rel}`)
  return full
}

export function isSafeExternalRef(ref: Record<string, unknown>): boolean {
  for (const [key, value] of Object.entries(ref)) {
    if (SENSITIVE_KEY_RE.test(key)) return false
    if (typeof value === 'string') {
      if (value.includes('\\') || PRIVATE_PATH_RE.test(value) || SECRET_TEXT_RE.test(value)) return false
      if (isAbsolute(value)) return false
    } else if (!(typeof value === 'number' || typeof value === 'boolean' || value === null)) {
      return false
    }
  }
  return true
}

export function validateManifestShape(manifest: unknown): string[] {
  const errors: string[] = []
  if (!isRecord(manifest)) return ['MANIFEST_INVALID']
  if (manifest.format !== PROJECT_BACKUP_FORMAT || manifest.formatVersion !== PROJECT_BACKUP_FORMAT_VERSION) errors.push('MANIFEST_FORMAT_UNSUPPORTED')
  if (typeof manifest.snapshotId !== 'string' || !manifest.snapshotId || manifest.snapshotId.length > 160) errors.push('MANIFEST_SNAPSHOT_INVALID')
  if (typeof manifest.createdAt !== 'string' || Number.isNaN(Date.parse(manifest.createdAt))) errors.push('MANIFEST_CREATED_AT_INVALID')
  const source = manifest.source
  if (!isRecord(source) || typeof source.spaceId !== 'string' || !source.spaceId
    || source.catalogFormat !== CATALOG_FORMAT || source.schemaVersion !== CATALOG_SCHEMA_VERSION
    || typeof source.catalogRevision !== 'string' || !/^[a-f0-9]{64}$/.test(source.catalogRevision)
    || !Number.isInteger(source.dataVersion)) errors.push('MANIFEST_SOURCE_INVALID')
  if (!Array.isArray(manifest.projects) || manifest.projects.length === 0) errors.push('MANIFEST_PROJECTS_INVALID')
  const projectIds = new Set<string>()
  if (Array.isArray(manifest.projects)) {
    for (const project of manifest.projects) {
      if (!isRecord(project) || typeof project.originalProjectId !== 'string' || !project.originalProjectId
        || typeof project.name !== 'string' || typeof project.displayName !== 'string'
        || !Number.isInteger(project.bindingVersion) || typeof project.status !== 'string'
        || typeof project.createdAt !== 'string' || typeof project.updatedAt !== 'string'
        || !isRecord(project.source) || project.source.spaceId !== source?.spaceId || project.source.projectId !== project.originalProjectId
        || !isRecord(project.refs)) { errors.push('MANIFEST_PROJECT_INVALID'); continue }
      if (projectIds.has(project.originalProjectId)) errors.push(`MANIFEST_PROJECT_DUPLICATE:${project.originalProjectId}`)
      projectIds.add(project.originalProjectId)
      for (const key of ['directoryRef', 'inboxRef', 'nativeWorkspaceId', 'knowledgeRef']) {
        const value = project.refs[key]
        if (value !== null && (typeof value !== 'string' || isAbsolute(value) || PRIVATE_PATH_RE.test(value) || SECRET_TEXT_RE.test(value))) {
          errors.push(`MANIFEST_PROJECT_REF_INVALID:${project.originalProjectId}`)
        }
      }
    }
  }
  const scope = manifest.scope
  if (!isRecord(scope) || !Array.isArray(scope.projectIds) || scope.projectIds.length !== projectIds.size
    || scope.projectCount !== projectIds.size || scope.projectIds.some((id: unknown) => !projectIds.has(String(id)))) {
    errors.push('MANIFEST_SCOPE_INVALID')
  }
  if (!Array.isArray(manifest.files)) errors.push('MANIFEST_FILES_INVALID')
  const fileMap = new Map<string, Record<string, any>>()
  if (Array.isArray(manifest.files)) {
    for (const file of manifest.files) {
      if (!isRecord(file) || !isSafeManifestPath(file.path) || file.path === PROJECT_BACKUP_MANIFEST
        || !['catalog', 'original', 'studio'].includes(file.role)
        || !Number.isInteger(file.size) || file.size < 0 || typeof file.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(file.sha256)) {
        errors.push('MANIFEST_FILE_RECORD_INVALID'); continue
      }
      if (fileMap.has(file.path)) errors.push(`MANIFEST_FILE_DUPLICATE:${file.path}`)
      if ((file.role === 'catalog' && file.path !== 'catalog.sqlite')
        || (file.role === 'original' && !file.path.startsWith('originals/'))
        || (file.role === 'studio' && !file.path.startsWith('studio/'))) errors.push(`MANIFEST_FILE_ROLE_INVALID:${file.path}`)
      fileMap.set(file.path, file)
    }
  }
  if (!fileMap.has('catalog.sqlite') || fileMap.get('catalog.sqlite')?.role !== 'catalog') errors.push('MANIFEST_CATALOG_MISSING')
  if (!Array.isArray(manifest.grants)) errors.push('MANIFEST_GRANTS_INVALID')
  const grantIds = new Set<string>()
  if (Array.isArray(manifest.grants)) {
    for (const grant of manifest.grants) {
      if (!isRecord(grant) || typeof grant.originalGrantId !== 'string' || !grant.originalGrantId
        || !projectIds.has(grant.projectId) || !['main', 'additional', 'readonly'].includes(grant.kind)
        || !Number.isInteger(grant.grantVersion) || !['active', 'revoked', 'stale'].includes(grant.status)
        || typeof grant.createdAt !== 'string' || typeof grant.updatedAt !== 'string'
        || ('pathReal' in grant) || ('path_real' in grant)) { errors.push('MANIFEST_GRANT_INVALID'); continue }
      if (grantIds.has(grant.originalGrantId)) errors.push(`MANIFEST_GRANT_DUPLICATE:${grant.originalGrantId}`)
      grantIds.add(grant.originalGrantId)
    }
  }
  if (!Array.isArray(manifest.objects)) errors.push('MANIFEST_OBJECTS_INVALID')
  const objectIds = new Set<string>()
  if (Array.isArray(manifest.objects)) {
    for (const object of manifest.objects) {
      if (!isRecord(object) || typeof object.objectId !== 'string' || !object.objectId
        || !projectIds.has(object.projectId) || !['grant-file', 'studio-draft', 'studio-version'].includes(object.kind)
        || typeof object.version !== 'string' || !object.version
        || typeof object.contentHash !== 'string' || !/^[a-f0-9]{64}$/.test(object.contentHash)
        || !isSafeManifestPath(object.path) || !fileMap.has(object.path)
        || !Number.isInteger(object.size) || object.size < 0 || typeof object.required !== 'boolean'
        || !isRecord(object.source)) { errors.push('MANIFEST_OBJECT_INVALID'); continue }
      if (objectIds.has(object.objectId)) errors.push(`MANIFEST_OBJECT_DUPLICATE:${object.objectId}`)
      objectIds.add(object.objectId)
      const file = fileMap.get(object.path)
      if (object.kind === 'grant-file') {
        if (file?.role !== 'original' || typeof object.source.grantId !== 'string'
          || !grantIds.has(object.source.grantId) || typeof object.source.sourceId !== 'string'
          || typeof object.source.fileRef !== 'string' || !isSafeManifestPath(object.source.relativePath)) {
          errors.push(`MANIFEST_OBJECT_SOURCE_INVALID:${object.objectId}`)
        }
        const parsed = typeof object.source.fileRef === 'string' ? parseFileRef(object.source.fileRef) : null
        if (!parsed || parsed.grantId !== object.source.grantId || parsed.rel !== object.source.relativePath) {
          errors.push(`MANIFEST_OBJECT_REF_INVALID:${object.objectId}`)
        }
      } else {
        if (file?.role !== 'studio' || typeof object.source.pageId !== 'string' || typeof object.source.scopeKey !== 'string') {
          errors.push(`MANIFEST_OBJECT_SOURCE_INVALID:${object.objectId}`)
        }
        const sourceId = object.kind === 'studio-draft' ? object.source.draftId : object.source.versionId
        if (typeof sourceId !== 'string' || !sourceId || !Number.isInteger(object.source.revision)) {
          errors.push(`MANIFEST_OBJECT_STUDIO_INVALID:${object.objectId}`)
        }
      }
    }
  }
  if (Array.isArray(manifest.files)) {
    for (const file of manifest.files) {
      if (!isRecord(file) || !isSafeManifestPath(file.path)) continue
      if ((file.role === 'original' || file.role === 'studio')
        && (!Array.isArray(manifest.objects) || !manifest.objects.some((object: any) => object?.path === file.path))) {
        errors.push(`MANIFEST_ORPHAN_FILE:${file.path}`)
      }
    }
  }
  if (!Array.isArray(manifest.missing)) errors.push('MANIFEST_MISSING_INVALID')
  if (Array.isArray(manifest.missing)) {
    for (const missing of manifest.missing) {
      if (!isRecord(missing) || !projectIds.has(missing.projectId) || typeof missing.objectId !== 'string'
        || !['file', 'grant', 'external', 'studio'].includes(missing.kind) || typeof missing.reference !== 'string'
        || typeof missing.reason !== 'string' || typeof missing.required !== 'boolean') { errors.push('MANIFEST_MISSING_RECORD_INVALID'); continue }
      if (missing.required !== false) errors.push(`MANIFEST_REQUIRED_MISSING:${missing.objectId}`)
      if (objectIds.has(missing.objectId)) errors.push(`MANIFEST_MISSING_CONFLICT:${missing.objectId}`)
    }
  }
  if (!Array.isArray(manifest.externalRefs)) errors.push('MANIFEST_EXTERNAL_INVALID')
  if (Array.isArray(manifest.externalRefs)) {
    for (const ref of manifest.externalRefs) {
      if (!isRecord(ref) || !projectIds.has(ref.projectId) || !isSafeExternalRef(ref)) errors.push('MANIFEST_EXTERNAL_RECORD_INVALID')
    }
  }
  if (!isRecord(manifest.versionMap) || !isRecord(manifest.versionMap.projects)) errors.push('MANIFEST_VERSION_MAP_INVALID')
  else {
    const keys = Object.keys(manifest.versionMap.projects)
    if (keys.length !== projectIds.size || keys.some((key) => !projectIds.has(key))) errors.push('MANIFEST_VERSION_MAP_SCOPE_INVALID')
    for (const [projectId, entry] of Object.entries(manifest.versionMap.projects)) {
      if (!isRecord(entry) || !Number.isInteger(entry.bindingVersion) || !Array.isArray(entry.files) || !Array.isArray(entry.studio)) {
        errors.push(`MANIFEST_VERSION_MAP_PROJECT_INVALID:${projectId}`)
      }
    }
  }
  if (!isRecord(manifest.receipts) || !Array.isArray(manifest.receipts.attempts) || !Array.isArray(manifest.receipts.steps)
    || !Array.isArray(manifest.receipts.activity) || !Array.isArray(manifest.receipts.studioRuns)) errors.push('MANIFEST_RECEIPTS_INVALID')
  return errors
}

export function checkSnapshot(backupRoot: string, manifest: BackupManifest): string[] {
  const errors: string[] = []
  const snapshotPath = resolveBackupFile(backupRoot, 'catalog.sqlite')
  let db: DatabaseSync | null = null
  try {
    db = new DatabaseSync(snapshotPath, { readOnly: true })
    const integrity = db.prepare('PRAGMA integrity_check').get() as DbRow | undefined
    if (String(integrity?.integrity_check ?? '') !== 'ok') errors.push('SNAPSHOT_INTEGRITY_FAILED')
    const tables = new Set((db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as DbRow[]).map((row) => String(row.name)))
    for (const table of ['meta', 'projects', 'project_previews', 'project_grants', 'project_files', 'sessions', 'active_bindings', 'attempts', 'attempt_steps', 'activity_events']) {
      if (!tables.has(table)) errors.push(`SNAPSHOT_TABLE_MISSING:${table}`)
    }
    if (errors.length > 0) return errors
    const metaRows = db.prepare('SELECT key, value FROM meta ORDER BY key').all() as DbRow[]
    const meta = Object.fromEntries(metaRows.map((row) => [String(row.key), row.value]))
    if (meta.format !== CATALOG_FORMAT || meta.schema_version !== String(CATALOG_SCHEMA_VERSION) || meta.space_id !== manifest.source.spaceId) {
      errors.push('SNAPSHOT_META_INVALID')
    }
    const projects = db.prepare('SELECT * FROM projects ORDER BY project_id').all() as DbRow[]
    const expectedProjects = new Set(manifest.projects.map((project) => project.originalProjectId))
    if (projects.length !== expectedProjects.size) errors.push('SNAPSHOT_SCOPE_MISMATCH')
    for (const project of projects) {
      if (project.space_id !== manifest.source.spaceId || !expectedProjects.has(project.project_id)) errors.push(`SNAPSHOT_PROJECT_SCOPE:${project.project_id}`)
      if (project.directory_real !== null) errors.push(`SNAPSHOT_PRIVATE_PATH:${project.project_id}`)
      if (typeof project.external_refs_json !== 'string') errors.push(`SNAPSHOT_PROJECT_METADATA:${project.project_id}`)
      else {
        for (const ref of sanitizeExternalRefs(project.external_refs_json)) {
          if (!isSafeExternalRef(ref)) errors.push(`SNAPSHOT_EXTERNAL_UNSAFE:${project.project_id}`)
        }
      }
    }
    const grants = db.prepare('SELECT * FROM project_grants ORDER BY grant_id').all() as DbRow[]
    const grantIds = new Set<string>()
    if (grants.length !== manifest.grants.length) errors.push('SNAPSHOT_GRANT_COUNT_MISMATCH')
    for (const grant of grants) {
      grantIds.add(String(grant.grant_id))
      if (!expectedProjects.has(grant.project_id) || grant.space_id !== manifest.source.spaceId) errors.push(`SNAPSHOT_GRANT_SCOPE:${grant.grant_id}`)
      if (grant.path_real !== 'backup:redacted') errors.push(`SNAPSHOT_GRANT_PATH_LEAK:${grant.grant_id}`)
    }
    const previews = db.prepare('SELECT COUNT(*) AS count FROM project_previews').get() as DbRow
    if (Number(previews.count) !== 0) errors.push('SNAPSHOT_PREVIEWS_INCLUDED')
    const bindings = db.prepare('SELECT COUNT(*) AS count FROM active_bindings').get() as DbRow
    if (Number(bindings.count) !== 0) errors.push('SNAPSHOT_ACTIVE_BINDINGS_INCLUDED')
    const files = db.prepare('SELECT * FROM project_files ORDER BY project_id, source_id').all() as DbRow[]
    const objectsBySource = new Map<string, BackupObjectRecord>()
    for (const object of manifest.objects) {
      if (object.kind === 'grant-file') objectsBySource.set(String(object.source.sourceId), object)
    }
    const missingIds = new Set(manifest.missing.map((item) => item.objectId))
    for (const row of files) {
      if (!expectedProjects.has(row.project_id) || row.space_id !== manifest.source.spaceId) errors.push(`SNAPSHOT_FILE_SCOPE:${row.source_id}`)
      const parsed = parseFileRef(String(row.file_ref))
      if (!parsed || !grantIds.has(parsed.grantId)) errors.push(`SNAPSHOT_FILE_REFERENCE:${row.source_id}`)
      const object = objectsBySource.get(String(row.source_id))
      if (!object) {
        if (!missingIds.has(`file:${row.source_id}`)) errors.push(`SNAPSHOT_FILE_ORPHAN:${row.source_id}`)
      } else if (object.contentHash !== row.content_hash || object.version !== row.version || object.projectId !== row.project_id) {
        errors.push(`SNAPSHOT_FILE_VERSION_MISMATCH:${row.source_id}`)
      }
    }
    for (const object of manifest.objects) {
      if (object.kind !== 'grant-file') continue
      const row = files.find((item) => item.source_id === object.source.sourceId)
      if (!row && object.required) errors.push(`SNAPSHOT_REQUIRED_FILE_MISSING:${object.objectId}`)
    }
    const sessions = db.prepare('SELECT * FROM sessions ORDER BY session_id').all() as DbRow[]
    const sessionIds = new Set(sessions.map((row) => String(row.session_id)))
    for (const row of sessions) {
      if (!expectedProjects.has(row.project_id) || row.space_id !== manifest.source.spaceId) errors.push(`SNAPSHOT_SESSION_SCOPE:${row.session_id}`)
      for (const key of ['parent_session_id', 'root_session_id']) {
        if (row[key] !== null && !sessionIds.has(row[key])) errors.push(`SNAPSHOT_SESSION_ORPHAN:${row.session_id}:${key}`)
      }
    }
    const attempts = db.prepare('SELECT * FROM attempts ORDER BY attempt_id').all() as DbRow[]
    const attemptIds = new Set(attempts.map((row) => String(row.attempt_id)))
    for (const row of attempts) {
      if (!expectedProjects.has(row.project_id) || row.space_id !== manifest.source.spaceId) errors.push(`SNAPSHOT_ATTEMPT_SCOPE:${row.attempt_id}`)
      if (row.native_session_id !== null && !sessionIds.has(row.native_session_id)) errors.push(`SNAPSHOT_ATTEMPT_SESSION_ORPHAN:${row.attempt_id}`)
      if (row.input_json !== '{}' || row.output_json !== null) errors.push(`SNAPSHOT_ATTEMPT_CONTENT_INCLUDED:${row.attempt_id}`)
    }
    const steps = db.prepare('SELECT * FROM attempt_steps ORDER BY attempt_id, step').all() as DbRow[]
    for (const row of steps) {
      if (!attemptIds.has(row.attempt_id) || row.space_id !== manifest.source.spaceId) errors.push(`SNAPSHOT_STEP_ORPHAN:${row.attempt_id}`)
    }
    const events = db.prepare('SELECT * FROM activity_events ORDER BY event_id').all() as DbRow[]
    for (const row of events) {
      if (!expectedProjects.has(row.project_id) || row.space_id !== manifest.source.spaceId) errors.push(`SNAPSHOT_EVENT_SCOPE:${row.event_id}`)
      if (row.attempt_id !== null && !attemptIds.has(row.attempt_id)) errors.push(`SNAPSHOT_EVENT_ORPHAN:${row.event_id}`)
      if (row.metadata_json !== '{}') errors.push(`SNAPSHOT_EVENT_METADATA_INCLUDED:${row.event_id}`)
    }
  } catch {
    errors.push('SNAPSHOT_OPEN_FAILED')
  } finally {
    if (db !== null) { try { db.close() } catch { /* already closed */ } }
  }
  return errors
}

export function checkStudioFiles(backupRoot: string, manifest: BackupManifest): string[] {
  const errors: string[] = []
  const studioFiles = manifest.files.filter((file) => file.role === 'studio')
  const objectMap = new Map(manifest.objects.map((object) => [object.objectId, object]))
  for (const file of studioFiles) {
    try {
      const full = resolveBackupFile(backupRoot, file.path)
      const payload = JSON.parse(readFileSync(full, 'utf8')) as Record<string, any>
      if (!isRecord(payload) || payload.version !== 1 || !isRecord(payload.scopes)) { errors.push(`STUDIO_FILE_INVALID:${file.path}`); continue }
      for (const [scopeKey, entry] of Object.entries(payload.scopes)) {
        const parts = studioScopeParts(scopeKey)
        if (!parts || parts.projectId === null) { errors.push(`STUDIO_SCOPE_INVALID:${file.path}`); continue }
        if (!isRecord(entry) || !Number.isInteger(entry.revision) || !Array.isArray(entry.history)) { errors.push(`STUDIO_ENTRY_INVALID:${file.path}`); continue }
        const checkItem = (item: any, kind: 'studio-draft' | 'studio-version'): void => {
          if (!isRecord(item) || item.projectId !== parts.projectId || item.pageId !== parts.pageId) { errors.push(`STUDIO_ITEM_SCOPE:${file.path}`); return }
          const sourceId = kind === 'studio-draft' ? item.id : item.id
          if (typeof sourceId !== 'string') { errors.push(`STUDIO_ITEM_ID:${file.path}`); return }
          const objectId = `studio:${parts.projectId}:${parts.pageId}:${kind === 'studio-draft' ? 'draft' : 'version'}:${sourceId}`
          const object = objectMap.get(objectId)
          if (!object || object.kind !== kind || object.path !== file.path || object.contentHash !== studioDataHash(item.data) || object.version !== `revision:${item.revision}`) {
            errors.push(`STUDIO_OBJECT_MISMATCH:${objectId}`)
          }
        }
        if (entry.draft !== null && entry.draft !== undefined) checkItem(entry.draft, 'studio-draft')
        for (const version of entry.history) checkItem(version, 'studio-version')
      }
    } catch {
      errors.push(`STUDIO_FILE_UNREADABLE:${file.path}`)
    }
  }
  return errors
}

export async function verifyProjectBackup(backupDir: string, options: { expectedManifestSha256?: string } = {}): Promise<BackupVerification> {
  const errors: string[] = []
  if (typeof backupDir !== 'string' || !isAbsolute(backupDir)) return { ok: false, manifest: null, errors: ['BACKUP_ROOT_INVALID'], manifestSha256: null }
  const root = resolve(backupDir)
  let manifestSha256: string | null = null
  let info
  try { info = lstatSync(root) } catch { return { ok: false, manifest: null, errors: ['BACKUP_ROOT_MISSING'], manifestSha256: null } }
  if (info.isSymbolicLink()) return { ok: false, manifest: null, errors: ['BACKUP_ROOT_LINK'], manifestSha256: null }
  if (!info.isDirectory()) return { ok: false, manifest: null, errors: ['BACKUP_ROOT_INVALID'], manifestSha256: null }
  const tree = walkBackupTree(root)
  errors.push(...tree.errors)
  for (const link of tree.links) errors.push(`SYMLINK_NOT_ALLOWED:${link}`)
  for (const other of tree.other) errors.push(`UNEXPECTED_ENTRY:${other}`)
  let manifest: BackupManifest | null = null
  const manifestPath = join(root, PROJECT_BACKUP_MANIFEST)
  let rawManifest: Buffer | null = null
  try {
    const manifestInfo = lstatSync(manifestPath)
    if (manifestInfo.isSymbolicLink() || !manifestInfo.isFile()) errors.push('MANIFEST_NOT_REGULAR')
    else {
      rawManifest = readFileSync(manifestPath)
      manifestSha256 = sha256(rawManifest)
      if (options.expectedManifestSha256 !== undefined && options.expectedManifestSha256.toLowerCase() !== manifestSha256) {
        errors.push('MANIFEST_HASH_MISMATCH')
      }
    }
  } catch {
    errors.push('MANIFEST_MISSING')
  }
  if (rawManifest !== null) {
    try {
      const parsed: unknown = JSON.parse(rawManifest.toString('utf8'))
      const shapeErrors = validateManifestShape(parsed)
      errors.push(...shapeErrors)
      if (shapeErrors.length === 0) manifest = parsed as BackupManifest
    } catch {
      errors.push('MANIFEST_INVALID')
    }
  }
  if (manifest !== null) {
    const listed = new Set(manifest.files.map((file) => file.path))
    const actual = new Set(tree.files.filter((path) => path !== PROJECT_BACKUP_MANIFEST))
    for (const path of listed) if (!actual.has(path)) errors.push(`FILE_MISSING:${path}`)
    for (const path of actual) if (!listed.has(path)) errors.push(`UNEXPECTED_FILE:${path}`)
    const allowedDirs = new Set<string>()
    for (const path of listed) {
      let slash = path.lastIndexOf('/')
      while (slash > 0) {
        allowedDirs.add(path.slice(0, slash))
        slash = path.lastIndexOf('/', slash - 1)
      }
    }
    for (const dir of tree.dirs) if (!allowedDirs.has(dir)) errors.push(`UNEXPECTED_DIR:${dir}`)
    for (const file of manifest.files) {
      if (!isSafeManifestPath(file.path)) continue
      const full = resolveBackupFile(root, file.path)
      try {
        const stat = lstatSync(full)
        if (stat.isSymbolicLink() || !stat.isFile()) { errors.push(`FILE_NOT_REGULAR:${file.path}`); continue }
        if (stat.size !== file.size) { errors.push(`SIZE_MISMATCH:${file.path}`); continue }
        const hashed = hashFileSync(full)
        if (hashed.hash !== file.sha256) errors.push(`HASH_MISMATCH:${file.path}`)
      } catch {
        errors.push(`FILE_UNREADABLE:${file.path}`)
      }
    }
    errors.push(...checkSnapshot(root, manifest))
    errors.push(...checkStudioFiles(root, manifest))
  }
  return { ok: errors.length === 0, manifest, errors, manifestSha256 }
}
