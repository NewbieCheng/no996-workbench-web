/** Builds the isolated restored catalog, Studio state and mapped originals. */
import { existsSync, lstatSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { CATALOG_FORMAT, CATALOG_SCHEMA_VERSION } from './catalog.ts'
import { fileRefFor, normalizeRelative, parseFileRef, sourceIdFor } from './grants-model.ts'
import {
  PROVENANCE_SCHEMA, SCHEMA, TERMINAL_ATTEMPT_STATUSES, ProjectBackupError,
  type BackupManifest, type CatalogRows, type DbRow, type RestoreTarget,
} from './backup-model.ts'
import {
  decodeStudioEnvelope, hashFileSync, insertRows, isInsidePath, isRecord, makeDerivedId, pathKey,
  projectMetadataJson, safeOpaque, sanitizeExternalRefs, sha256, studioDataHash, studioScopeParts, syncFile,
} from './backup-io.ts'
import { resolveBackupFile } from './backup-verify.ts'

export function readRestoredStudioFiles(
  backupRoot: string, manifest: BackupManifest, projectMap: Map<string, string>,
): {
  readonly scopes: Record<string, any>
  readonly draftMap: Map<string, string>
  readonly versionMap: Map<string, string>
  readonly scopeCount: number
  readonly versionCount: number
  readonly provenance: { object_kind: string; old_id: string; new_id: string; source_project_id: string }[]
} {
  const scopes: Record<string, any> = {}
  const draftMap = new Map<string, string>()
  const versionMap = new Map<string, string>()
  const provenance: { object_kind: string; old_id: string; new_id: string; source_project_id: string }[] = []
  let scopeCount = 0
  let versionCount = 0
  const files = manifest.files.filter((file) => file.role === 'studio')
  for (const file of files) {
    const payload = JSON.parse(readFileSync(resolveBackupFile(backupRoot, file.path), 'utf8')) as Record<string, any>
    if (!isRecord(payload) || payload.version !== 1 || !isRecord(payload.scopes)) throw new ProjectBackupError('RESTORE_STUDIO_INVALID', '备份中的创作草稿结构无效')
    for (const [oldScopeKey, entry] of Object.entries(payload.scopes)) {
      const parts = studioScopeParts(oldScopeKey)
      if (!parts || parts.projectId === null || !isRecord(entry) || !Array.isArray(entry.history)) throw new ProjectBackupError('RESTORE_STUDIO_INVALID', '备份中的创作草稿作用域无效')
      const sourceProjectId = parts.projectId
      const newProjectId = projectMap.get(sourceProjectId)
      if (!newProjectId) throw new ProjectBackupError('RESTORE_STUDIO_SCOPE', '创作草稿引用了未恢复的项目')
      const newDraft = isRecord(entry.draft) ? (() => {
        const oldId = String(entry.draft.id)
        const newId = makeDerivedId('dr-r', manifest.snapshotId, 'studio-draft', oldId)
        draftMap.set(oldId, newId)
        provenance.push({ object_kind: 'studio-draft', old_id: oldId, new_id: newId, source_project_id: sourceProjectId })
        return { ...structuredClone(entry.draft), id: newId, projectId: newProjectId }
      })() : null
      const newHistory = entry.history.map((item: any) => {
        if (!isRecord(item)) throw new ProjectBackupError('RESTORE_STUDIO_INVALID', '备份中的历史版本无效')
        const oldId = String(item.id)
        const newId = makeDerivedId('sv-r', manifest.snapshotId, 'studio-version', oldId)
        versionMap.set(oldId, newId)
        provenance.push({ object_kind: 'studio-version', old_id: oldId, new_id: newId, source_project_id: sourceProjectId })
        versionCount += 1
        return { ...structuredClone(item), id: newId, projectId: newProjectId }
      })
      const newScopeKey = `${parts.pageId}:${encodeURIComponent(newProjectId)}`
      scopes[newScopeKey] = {
        revision: Number.isInteger(entry.revision) ? entry.revision : 0,
        draft: newDraft,
        history: newHistory,
        runs: [],
        requests: [],
      }
      scopeCount += 1
    }
  }
  return { scopes, draftMap, versionMap, scopeCount, versionCount, provenance }
}

export function writeRestoredStudio(root: string, scopes: Record<string, any>): void {
  if (Object.keys(scopes).length === 0) return
  const state = { version: 1, scopes }
  const dir = join(root, 'studio')
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const envelope = { format: 1, checksum: sha256(JSON.stringify(state)), state }
  const path = join(dir, 'state.json')
  writeFileSync(path, JSON.stringify(envelope), 'utf8')
  syncFile(path)
}

export function createRestoredDatabase(
  path: string, backupRoot: string, manifest: BackupManifest, storedTarget: RestoreTarget,
  stageWorkspaceRoot: string, nowIso: string,
  studio: ReturnType<typeof readRestoredStudioFiles>,
): {
  readonly projectMap: Map<string, string>
  readonly grantMap: Map<string, string>
  readonly sourceMap: Map<string, string>
  readonly sessionMap: Map<string, string>
  readonly attemptMap: Map<string, string>
  readonly eventMap: Map<string, string>
  readonly provenance: { object_kind: string; old_id: string; new_id: string; source_project_id: string }[]
  readonly originalCount: number
} {
  const snapshotPath = resolveBackupFile(backupRoot, 'catalog.sqlite')
  let snapshot: DatabaseSync | null = null
  let restored: DatabaseSync | null = null
  const projectMap = new Map<string, string>()
  const grantMap = new Map<string, string>()
  const sourceMap = new Map<string, string>()
  const sessionMap = new Map<string, string>()
  const attemptMap = new Map<string, string>()
  const eventMap = new Map<string, string>()
  const provenance: { object_kind: string; old_id: string; new_id: string; source_project_id: string }[] = [...studio.provenance]
  let originalCount = 0
  try {
    snapshot = new DatabaseSync(snapshotPath, { readOnly: true })
    snapshot.exec('BEGIN DEFERRED')
    const rows: CatalogRows = {
      meta: snapshot.prepare('SELECT key, value FROM meta ORDER BY key').all() as DbRow[],
      projects: snapshot.prepare('SELECT * FROM projects ORDER BY project_id').all() as DbRow[],
      grants: snapshot.prepare('SELECT * FROM project_grants ORDER BY grant_id').all() as DbRow[],
      files: snapshot.prepare('SELECT * FROM project_files ORDER BY project_id, source_id').all() as DbRow[],
      sessions: snapshot.prepare('SELECT * FROM sessions ORDER BY session_id').all() as DbRow[],
      attempts: snapshot.prepare('SELECT * FROM attempts ORDER BY attempt_id').all() as DbRow[],
      steps: snapshot.prepare('SELECT * FROM attempt_steps ORDER BY attempt_id, step').all() as DbRow[],
      events: snapshot.prepare('SELECT * FROM activity_events ORDER BY event_id').all() as DbRow[],
    }
    for (const project of rows.projects) {
      const oldId = String(project.project_id)
      projectMap.set(oldId, makeDerivedId('prj-r', manifest.snapshotId, 'project', oldId))
    }
    for (const grant of rows.grants) {
      const oldId = String(grant.grant_id)
      grantMap.set(oldId, makeDerivedId('grt-r', manifest.snapshotId, 'grant', oldId))
    }
    for (const row of rows.sessions) {
      const oldId = String(row.session_id)
      sessionMap.set(oldId, makeDerivedId('ses-r', manifest.snapshotId, 'session', oldId))
    }
    for (const row of rows.attempts) {
      const oldId = String(row.attempt_id)
      attemptMap.set(oldId, makeDerivedId('att-r', manifest.snapshotId, 'attempt', oldId))
    }
    for (const row of rows.events) {
      const oldId = String(row.event_id)
      eventMap.set(oldId, makeDerivedId('evt-r', manifest.snapshotId, 'event', oldId))
    }
    for (const row of rows.projects) {
      provenance.push({ object_kind: 'project', old_id: String(row.project_id), new_id: projectMap.get(String(row.project_id))!, source_project_id: String(row.project_id) })
    }
    for (const row of rows.grants) {
      provenance.push({ object_kind: 'grant', old_id: String(row.grant_id), new_id: grantMap.get(String(row.grant_id))!, source_project_id: String(row.project_id) })
    }
    for (const row of rows.sessions) {
      provenance.push({ object_kind: 'session', old_id: String(row.session_id), new_id: sessionMap.get(String(row.session_id))!, source_project_id: String(row.project_id) })
    }
    for (const row of rows.attempts) {
      provenance.push({ object_kind: 'attempt', old_id: String(row.attempt_id), new_id: attemptMap.get(String(row.attempt_id))!, source_project_id: String(row.project_id) })
    }
    for (const row of rows.events) {
      provenance.push({ object_kind: 'event', old_id: String(row.event_id), new_id: eventMap.get(String(row.event_id))!, source_project_id: String(row.project_id) })
    }
    const mapStudio = (value: unknown): string | null => {
      if (typeof value !== 'string') return null
      return studio.draftMap.get(value) ?? studio.versionMap.get(value) ?? null
    }
    const restoredProjects: DbRow[] = []
    const projectRoots = new Map<string, string>()
    for (const row of rows.projects) {
      const oldId = String(row.project_id)
      const newId = projectMap.get(oldId)!
      const projectRoot = join(stageWorkspaceRoot, 'projects', newId)
      projectRoots.set(oldId, projectRoot)
      mkdirSync(projectRoot, { recursive: true, mode: 0o700 })
      const refs = sanitizeExternalRefs(row.external_refs_json)
      const metadata = projectMetadataJson(refs, {
        directoryName: `${String(row.display_name)}（恢复的原件）`,
        directoryIdentity: null,
        access: 'read',
        restoredFrom: { spaceId: manifest.source.spaceId, projectId: oldId, snapshotId: manifest.snapshotId },
      })
      restoredProjects.push({
        ...row,
        project_id: newId,
        space_id: storedTarget.spaceId,
        directory_ref: `dir-r-${sha256(`${manifest.snapshotId}\0dir\0${oldId}`).slice(0, 24)}`,
        directory_real: join(storedTarget.workspaceRoot, 'projects', newId),
        inbox_ref: null,
        native_workspace_id: null,
        knowledge_ref: null,
        external_refs_json: metadata,
        status: 'restored',
        created_by: 'restore',
        updated_at: nowIso,
      })
    }
    const restoredGrants: DbRow[] = []
    for (const row of rows.grants) {
      const oldGrantId = String(row.grant_id)
      const oldProjectId = String(row.project_id)
      const newGrantId = grantMap.get(oldGrantId)!
      const newProjectId = projectMap.get(oldProjectId)
      if (!newProjectId) throw new ProjectBackupError('RESTORE_GRANT_PROJECT_MISSING', '授权引用了未恢复的项目')
      const grantRoot = join(projectRoots.get(oldProjectId)!, 'grants', newGrantId)
      mkdirSync(grantRoot, { recursive: true, mode: 0o700 })
      restoredGrants.push({
        ...row,
        grant_id: newGrantId,
        space_id: storedTarget.spaceId,
        project_id: newProjectId,
        path_ref: safeOpaque(row.path_ref) ?? `grant-ref-r-${sha256(oldGrantId).slice(0, 16)}`,
        path_real: join(storedTarget.workspaceRoot, 'projects', newProjectId, 'grants', newGrantId),
        inbox_ref: safeOpaque(row.inbox_ref),
        status: row.status === 'active' ? 'revoked' : row.status,
        updated_at: nowIso,
      })
    }
    const restoredFiles: DbRow[] = []
    for (const row of rows.files) {
      const oldSourceId = String(row.source_id)
      const parsed = parseFileRef(String(row.file_ref))
      if (!parsed) throw new ProjectBackupError('RESTORE_FILE_REFERENCE_INVALID', '资料引用无法解析')
      const newGrantId = grantMap.get(parsed.grantId)
      const newProjectId = projectMap.get(String(row.project_id))
      if (!newGrantId || !newProjectId) throw new ProjectBackupError('RESTORE_FILE_REFERENCE_ORPHAN', '资料引用了未恢复的项目或授权')
      const newSourceId = sourceIdFor(newGrantId, parsed.rel)
      sourceMap.set(oldSourceId, newSourceId)
      provenance.push({ object_kind: 'source', old_id: oldSourceId, new_id: newSourceId, source_project_id: String(row.project_id) })
      restoredFiles.push({
        ...row,
        space_id: storedTarget.spaceId,
        project_id: newProjectId,
        source_id: newSourceId,
        file_ref: fileRefFor(newGrantId, parsed.rel),
        status: row.status === 'indexed' ? 'stale' : row.status,
        skip_reason: row.status === 'indexed' ? 'restored-awaiting-grant' : row.skip_reason,
        updated_at: nowIso,
      })
    }
    const restoredSessions: DbRow[] = []
    for (const row of rows.sessions) {
      const newId = sessionMap.get(String(row.session_id))!
      const newProjectId = projectMap.get(String(row.project_id))
      if (!newProjectId) throw new ProjectBackupError('RESTORE_SESSION_PROJECT_MISSING', '会话引用了未恢复的项目')
      restoredSessions.push({
        ...row,
        space_id: storedTarget.spaceId,
        session_id: newId,
        project_id: newProjectId,
        document_id: mapStudio(row.document_id),
        workspace_id: null,
        cwd_ref: null,
        parent_session_id: row.parent_session_id === null ? null : sessionMap.get(String(row.parent_session_id)) ?? null,
        root_session_id: row.root_session_id === null ? null : sessionMap.get(String(row.root_session_id)) ?? null,
        native_task_id: null,
        native_turn_id: null,
        verification: 'offline',
        status: 'restored',
        updated_at: nowIso,
      })
    }
    const restoredAttempts: DbRow[] = []
    for (const row of rows.attempts) {
      const newId = attemptMap.get(String(row.attempt_id))!
      const newProjectId = projectMap.get(String(row.project_id))
      if (!newProjectId) throw new ProjectBackupError('RESTORE_ATTEMPT_PROJECT_MISSING', '尝试引用了未恢复的项目')
      restoredAttempts.push({
        ...row,
        attempt_id: newId,
        space_id: storedTarget.spaceId,
        request_id: `restore:${newId}`,
        project_id: newProjectId,
        document_id: mapStudio(row.document_id),
        input_json: '{}',
        output_json: null,
        status: TERMINAL_ATTEMPT_STATUSES.has(row.status) ? row.status : 'unknown',
        native_session_id: row.native_session_id === null ? null : sessionMap.get(String(row.native_session_id)) ?? null,
        native_turn_id: null,
        updated_at: nowIso,
      })
    }
    const restoredSteps: DbRow[] = []
    for (const row of rows.steps) {
      const newAttemptId = attemptMap.get(String(row.attempt_id))
      if (!newAttemptId) throw new ProjectBackupError('RESTORE_STEP_ORPHAN', '尝试步骤引用了未恢复的尝试')
      restoredSteps.push({
        ...row,
        space_id: storedTarget.spaceId,
        attempt_id: newAttemptId,
        artifact_id: mapStudio(row.artifact_id),
      })
    }
    const restoredEvents: DbRow[] = []
    for (const row of rows.events) {
      const newId = eventMap.get(String(row.event_id))!
      const newProjectId = projectMap.get(String(row.project_id))
      if (!newProjectId) throw new ProjectBackupError('RESTORE_EVENT_PROJECT_MISSING', '流水引用了未恢复的项目')
      restoredEvents.push({
        ...row,
        event_id: newId,
        space_id: storedTarget.spaceId,
        project_id: newProjectId,
        document_id: mapStudio(row.document_id),
        attempt_id: row.attempt_id === null ? null : attemptMap.get(String(row.attempt_id)) ?? null,
        metadata_json: '{}',
      })
    }
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
    restored = new DatabaseSync(path)
    restored.exec('PRAGMA journal_mode = DELETE; PRAGMA synchronous = FULL;')
    restored.exec(SCHEMA)
    restored.exec(PROVENANCE_SCHEMA)
    restored.exec('BEGIN IMMEDIATE')
    insertRows(restored, 'meta', [
      { key: 'format', value: CATALOG_FORMAT },
      { key: 'schema_version', value: String(CATALOG_SCHEMA_VERSION) },
      { key: 'space_id', value: storedTarget.spaceId },
    ])
    insertRows(restored, 'projects', restoredProjects)
    insertRows(restored, 'project_grants', restoredGrants)
    insertRows(restored, 'project_files', restoredFiles)
    insertRows(restored, 'sessions', restoredSessions)
    insertRows(restored, 'attempts', restoredAttempts)
    insertRows(restored, 'attempt_steps', restoredSteps)
    insertRows(restored, 'activity_events', restoredEvents)
    insertRows(restored, 'restore_provenance', provenance.map((row) => ({
      ...row, source_space_id: manifest.source.spaceId,
    })))
    restored.exec('COMMIT')
    const check = restored.prepare('PRAGMA integrity_check').get() as DbRow | undefined
    if (String(check?.integrity_check ?? '') !== 'ok') throw new ProjectBackupError('RESTORE_CATALOG_CORRUPT', '恢复后的结构库完整性检查失败')
  } catch (error) {
    if (restored !== null) { try { restored.exec('ROLLBACK') } catch { /* no transaction */ } }
    throw error
  } finally {
    if (snapshot !== null) { try { snapshot.exec('COMMIT') } catch { /* already closed */ } }
    if (snapshot !== null) { try { snapshot.close() } catch { /* already closed */ } }
    if (restored !== null) { try { restored.close() } catch { /* already closed */ } }
  }
  // Copy authorized originals into the new space's workspace, never into B or old paths.
  for (const object of manifest.objects) {
    if (object.kind !== 'grant-file') continue
    const oldGrantId = String(object.source.grantId)
    const newGrantId = grantMap.get(oldGrantId)
    const oldProjectId = object.projectId
    const newProjectId = projectMap.get(oldProjectId)
    const rel = normalizeRelative(String(object.source.relativePath))
    if (!newGrantId || !newProjectId || rel === null) throw new ProjectBackupError('RESTORE_ORIGINAL_REFERENCE_INVALID', '原件引用无法映射')
    const grantRoot = join(stageWorkspaceRoot, 'projects', newProjectId, 'grants', newGrantId)
    const dest = resolve(grantRoot, ...rel.split('/'))
    if (!isInsidePath(grantRoot, dest) || pathKey(dest) === pathKey(grantRoot)) throw new ProjectBackupError('RESTORE_PATH_ESCAPE', '原件相对路径越界')
    const source = resolveBackupFile(backupRoot, object.path)
    mkdirSync(dirname(dest), { recursive: true, mode: 0o700 })
    const data = readFileSync(source)
    if (data.length !== object.size || sha256(data) !== object.contentHash) {
      throw new ProjectBackupError('RESTORE_ORIGINAL_HASH_MISMATCH', '暂存原件校验失败')
    }
    writeFileSync(dest, data, { flag: 'wx', mode: 0o600 })
    syncFile(dest)
    originalCount += 1
  }
  return { projectMap, grantMap, sourceMap, sessionMap, attemptMap, eventMap, provenance, originalCount }
}

export function verifyRestoredLayout(target: RestoreTarget, manifest: BackupManifest, mappings: {
  readonly projects: Readonly<Record<string, string>>
  readonly grants: Readonly<Record<string, string>>
  readonly sources: Readonly<Record<string, string>>
}, storedWorkspaceRoot: string = target.workspaceRoot): string[] {
  const errors: string[] = []
  const catalogPath = join(target.businessRoot, 'projects', 'catalog.sqlite')
  let db: DatabaseSync | null = null
  try {
    db = new DatabaseSync(catalogPath, { readOnly: true })
    const integrity = db.prepare('PRAGMA integrity_check').get() as DbRow | undefined
    if (String(integrity?.integrity_check ?? '') !== 'ok') errors.push('RESTORED_CATALOG_CORRUPT')
    const meta = Object.fromEntries((db.prepare('SELECT key, value FROM meta').all() as DbRow[]).map((row) => [String(row.key), row.value]))
    if (meta.format !== CATALOG_FORMAT || meta.schema_version !== String(CATALOG_SCHEMA_VERSION) || meta.space_id !== target.spaceId) errors.push('RESTORED_META_INVALID')
    const projects = db.prepare('SELECT * FROM projects ORDER BY project_id').all() as DbRow[]
    if (projects.length !== manifest.projects.length) errors.push('RESTORED_PROJECT_COUNT_MISMATCH')
    for (const project of projects) {
      if (project.status !== 'restored' || project.space_id !== target.spaceId) errors.push(`RESTORED_PROJECT_STATE_INVALID:${project.project_id}`)
      if (project.native_workspace_id !== null || project.knowledge_ref !== null) errors.push(`RESTORED_PROJECT_REF_ACTIVE:${project.project_id}`)
      if (!project.directory_real || !isInsidePath(storedWorkspaceRoot, project.directory_real)) errors.push(`RESTORED_PROJECT_DIRECTORY_INVALID:${project.project_id}`)
      const metadata = JSON.parse(project.external_refs_json) as Record<string, any>
      if (metadata.directoryIdentity !== null && metadata.directoryIdentity !== undefined) {
        const actual = (() => {
          try {
            const stat = statSync(project.directory_real, { bigint: true })
            return stat.ino === 0n && stat.dev === 0n ? null : `${stat.dev.toString()}:${stat.ino.toString()}`
          } catch { return null }
        })()
        if (metadata.directoryIdentity !== actual) errors.push(`RESTORED_PROJECT_DIRECTORY_IDENTITY:${project.project_id}`)
      }
    }
    const activeGrants = db.prepare("SELECT COUNT(*) AS count FROM project_grants WHERE status='active'").get() as DbRow
    if (Number(activeGrants.count) !== 0) errors.push('RESTORED_ACTIVE_GRANT_PRESENT')
    const activeBindings = db.prepare('SELECT COUNT(*) AS count FROM active_bindings').get() as DbRow
    if (Number(activeBindings.count) !== 0) errors.push('RESTORED_ACTIVE_BINDING_PRESENT')
    const previews = db.prepare('SELECT COUNT(*) AS count FROM project_previews').get() as DbRow
    if (Number(previews.count) !== 0) errors.push('RESTORED_PREVIEW_PRESENT')
    const provenance = db.prepare('SELECT * FROM restore_provenance').all() as DbRow[]
    if (provenance.length === 0) errors.push('RESTORED_PROVENANCE_MISSING')
    for (const row of provenance) {
      if (row.source_space_id !== manifest.source.spaceId) errors.push('RESTORED_PROVENANCE_SOURCE_INVALID')
      if (row.object_kind === 'project' && mappings.projects[row.old_id] !== row.new_id) errors.push('RESTORED_PROVENANCE_PROJECT_MISMATCH')
      if (row.object_kind === 'grant' && mappings.grants[row.old_id] !== row.new_id) errors.push('RESTORED_PROVENANCE_GRANT_MISMATCH')
      if (row.object_kind === 'source' && mappings.sources[row.old_id] !== row.new_id) errors.push('RESTORED_PROVENANCE_SOURCE_MISMATCH')
    }
    const grants = db.prepare('SELECT * FROM project_grants').all() as DbRow[]
    const grantIds = new Set(grants.map((row) => String(row.grant_id)))
    for (const grant of grants) {
      if (grant.status === 'active') errors.push(`RESTORED_GRANT_ACTIVE:${grant.grant_id}`)
      if (!isInsidePath(storedWorkspaceRoot, String(grant.path_real))) errors.push(`RESTORED_GRANT_PATH_INVALID:${grant.grant_id}`)
    }
    const files = db.prepare('SELECT * FROM project_files').all() as DbRow[]
    for (const row of files) {
      const parsed = parseFileRef(String(row.file_ref))
      if (!parsed || !grantIds.has(parsed.grantId)) errors.push(`RESTORED_FILE_ORPHAN:${row.source_id}`)
      if (row.status === 'indexed') errors.push(`RESTORED_FILE_ACTIVE_INDEX:${row.source_id}`)
    }
    const sessions = db.prepare('SELECT * FROM sessions').all() as DbRow[]
    for (const session of sessions) {
      if (session.verification !== 'offline' || session.status !== 'restored' || session.workspace_id !== null || session.cwd_ref !== null) {
        errors.push(`RESTORED_SESSION_ACTIVE:${session.session_id}`)
      }
    }
    const attempts = db.prepare('SELECT * FROM attempts').all() as DbRow[]
    const attemptIds = new Set(attempts.map((row) => String(row.attempt_id)))
    for (const attempt of attempts) {
      if (attempt.input_json !== '{}' || attempt.output_json !== null || attempt.native_turn_id !== null) errors.push(`RESTORED_ATTEMPT_ACTIVE:${attempt.attempt_id}`)
      if (attempt.native_session_id !== null && !sessions.some((session) => session.session_id === attempt.native_session_id)) errors.push(`RESTORED_ATTEMPT_SESSION_ORPHAN:${attempt.attempt_id}`)
      if (!TERMINAL_ATTEMPT_STATUSES.has(attempt.status) && attempt.status !== 'unknown') errors.push(`RESTORED_ATTEMPT_STATUS_INVALID:${attempt.attempt_id}`)
    }
    const steps = db.prepare('SELECT * FROM attempt_steps').all() as DbRow[]
    for (const step of steps) if (!attemptIds.has(step.attempt_id)) errors.push(`RESTORED_STEP_ORPHAN:${step.attempt_id}`)
    const events = db.prepare('SELECT * FROM activity_events').all() as DbRow[]
    for (const event of events) {
      if (event.attempt_id !== null && !attemptIds.has(event.attempt_id)) errors.push(`RESTORED_EVENT_ORPHAN:${event.event_id}`)
      if (event.metadata_json !== '{}') errors.push(`RESTORED_EVENT_METADATA_ACTIVE:${event.event_id}`)
    }
    for (const object of manifest.objects) {
      if (object.kind !== 'grant-file') continue
      const newGrantId = mappings.grants[String(object.source.grantId)]
      const newProjectId = mappings.projects[object.projectId]
      const rel = normalizeRelative(String(object.source.relativePath))
      if (!newGrantId || !newProjectId || rel === null) { errors.push(`RESTORED_OBJECT_MAPPING_MISSING:${object.objectId}`); continue }
      const full = join(target.workspaceRoot, 'projects', newProjectId, 'grants', newGrantId, ...rel.split('/'))
      try {
        const stat = lstatSync(full)
        if (stat.isSymbolicLink() || !stat.isFile() || stat.size !== object.size) { errors.push(`RESTORED_ORIGINAL_INVALID:${object.objectId}`); continue }
        const hashed = hashFileSync(full)
        if (hashed.hash !== object.contentHash) errors.push(`RESTORED_ORIGINAL_HASH_MISMATCH:${object.objectId}`)
      } catch { errors.push(`RESTORED_ORIGINAL_MISSING:${object.objectId}`) }
    }
    const studioPath = join(target.businessRoot, 'studio', 'state.json')
    const studioObjects = manifest.objects.filter((object) => object.kind !== 'grant-file')
    if (studioObjects.length > 0) {
      try {
        const decoded = decodeStudioEnvelope(readFileSync(studioPath, 'utf8'))
        for (const [scopeKey, entry] of Object.entries(decoded.state.scopes)) {
          const parts = studioScopeParts(scopeKey)
          if (!parts || parts.projectId === null || !Object.values(mappings.projects).includes(parts.projectId)) errors.push('RESTORED_STUDIO_SCOPE_INVALID')
          if (!isRecord(entry) || !Array.isArray(entry.history) || !Array.isArray(entry.runs) || entry.runs.length !== 0 || !Array.isArray(entry.requests) || entry.requests.length !== 0) errors.push('RESTORED_STUDIO_ACTIVE_STATE')
          if (isRecord(entry) && isRecord(entry.draft) && !Object.values(mappings.projects).includes(entry.draft.projectId)) errors.push('RESTORED_STUDIO_DRAFT_SCOPE_INVALID')
        }
        const allRestoredItems = Object.values(decoded.state.scopes).flatMap((entry: any) => [
          ...(entry.draft ? [{ kind: 'studio-draft', item: entry.draft }] : []),
          ...entry.history.map((item: any) => ({ kind: 'studio-version', item })),
        ])
        if (allRestoredItems.length !== studioObjects.length) errors.push('RESTORED_STUDIO_OBJECT_COUNT_MISMATCH')
        for (const object of studioObjects) {
          const found = allRestoredItems.find(({ kind, item }: any) => kind === object.kind && studioDataHash(item.data) === object.contentHash && item.revision === object.source.revision)
          if (!found) errors.push(`RESTORED_STUDIO_OBJECT_MISSING:${object.objectId}`)
        }
      } catch {
        errors.push('RESTORED_STUDIO_INVALID')
      }
    }
  } catch {
    errors.push('RESTORED_CATALOG_OPEN_FAILED')
  } finally {
    if (db !== null) { try { db.close() } catch { /* already closed */ } }
  }
  return errors
}
