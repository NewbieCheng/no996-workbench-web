/** Low-level read-point, staging-file and sanitization helpers for project backups. */
import { createHash } from 'node:crypto'
import { closeSync, constants, existsSync, fstatSync, fsyncSync, lstatSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, realpathSync, rmSync, statSync, writeSync } from 'node:fs'
import { basename, dirname, isAbsolute, join, parse as parsePath, relative, resolve, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { CATALOG_FORMAT, CATALOG_SCHEMA_VERSION } from './catalog.ts'
import { normalizeRelative } from './grants-model.ts'
import { V2_ROOT_MARKER, inspectV2Root } from './paths.ts'
import {
  PRIVATE_PATH_RE, ProjectBackupError, SAFE_REF_KEYS, SCHEMA, SECRET_TEXT_RE, SENSITIVE_KEY_RE, TABLE_COLUMNS,
  type CatalogRows, type DbRow, type ReadPoint,
} from './backup-model.ts'

export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex')
}

export function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function pathKey(value: string): string {
  const normalized = resolve(value)
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized
}

export function isInsidePath(root: string, candidate: string): boolean {
  const r = pathKey(root)
  const c = pathKey(candidate)
  return c === r || c.startsWith(r.endsWith(sep) ? r : `${r}${sep}`)
}

export function overlapsPath(a: string, b: string): boolean {
  return isInsidePath(a, b) || isInsidePath(b, a)
}

/** Resolve existing ancestors to their canonical path, keeping a not-yet-created tail. */
export function canonicalizePath(input: string): string {
  const absolute = resolve(input)
  const tail: string[] = []
  let cursor = absolute
  while (!existsSync(cursor)) {
    const parent = dirname(cursor)
    if (parent === cursor) break
    tail.unshift(basename(cursor))
    cursor = parent
  }
  try { return join(realpathSync.native(cursor), ...tail) } catch { return absolute }
}

export function errorCode(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException | null)?.code
}

export function syncFile(path: string): void {
  try {
    const fd = openSync(path, 'r')
    try { fsyncSync(fd) } finally { closeSync(fd) }
  } catch {
    // Best effort; the bytes were already written and closed.
  }
}

export function syncDir(path: string): void {
  try {
    const fd = openSync(path, 'r')
    try { fsyncSync(fd) } finally { closeSync(fd) }
  } catch {
    // Directory fsync is not portable (notably Windows).
  }
}

export function removeTree(path: string): void {
  if (!existsSync(path)) return
  rmSync(path, { recursive: true, force: true, maxRetries: 8, retryDelay: 100 })
}

export function readFileStable(path: string): { data: Buffer; hash: string } {
  const before = statSync(path, { bigint: true })
  if (!before.isFile()) throw new ProjectBackupError('ORIGINAL_NOT_REGULAR', '原件不是普通文件')
  const data = readFileSync(path)
  const after = statSync(path, { bigint: true })
  if (after.dev !== before.dev || after.ino !== before.ino || after.size !== before.size || after.mtimeNs !== before.mtimeNs) {
    throw new ProjectBackupError('ORIGINAL_UNSTABLE', '原件在读取期间发生变化')
  }
  return { data, hash: sha256(data) }
}

export function hashFileSync(path: string): { hash: string; size: number } {
  const fd = openSync(path, constants.O_RDONLY)
  try {
    const hash = createHash('sha256')
    const buffer = Buffer.allocUnsafe(1024 * 1024)
    let size = 0
    while (true) {
      const read = readSync(fd, buffer, 0, buffer.length, null)
      if (read <= 0) break
      size += read
      hash.update(buffer.subarray(0, read))
    }
    return { hash: hash.digest('hex'), size }
  } finally {
    closeSync(fd)
  }
}

export function writeFully(fd: number, chunk: Buffer, length: number): void {
  let offset = 0
  while (offset < length) {
    offset += writeSync(fd, chunk, offset, length - offset)
  }
}

/** Read and hash one contained grant file, optionally writing the same bytes to a staging file. */
export function copyStableContainedFile(
  rootReal: string,
  rel: string,
  destination: string | null,
  maxBytes: number,
): { ok: true; hash: string; size: number } | { ok: false; reason: string } {
  const normalized = normalizeRelative(rel)
  if (normalized === null || normalized !== rel) return { ok: false, reason: 'unsafe-relative-path' }
  const full = resolve(rootReal, ...rel.split('/'))
  if (!isInsidePath(rootReal, full) || pathKey(full) === pathKey(rootReal)) return { ok: false, reason: 'path-outside-grant' }
  let info
  try { info = lstatSync(full, { bigint: true }) } catch (error) {
    return { ok: false, reason: errorCode(error) === 'ENOENT' ? 'file-missing' : 'file-unreadable' }
  }
  if (info.isSymbolicLink()) return { ok: false, reason: 'symlink-not-followed' }
  if (!info.isFile()) return { ok: false, reason: 'not-a-regular-file' }
  if (info.size > BigInt(maxBytes)) return { ok: false, reason: 'file-too-large' }
  let real: string
  try { real = realpathSync.native(full) } catch { return { ok: false, reason: 'file-unreadable' } }
  if (!isInsidePath(rootReal, real)) return { ok: false, reason: 'symlink-escape' }
  let fd: number | null = null
  let outFd: number | null = null
  let created = false
  try {
    fd = openSync(real, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    const initial = fstatSync(fd, { bigint: true })
    if (!initial.isFile()) return { ok: false, reason: 'not-a-regular-file' }
    if (initial.size > BigInt(maxBytes)) return { ok: false, reason: 'file-too-large' }
    const initialPath = lstatSync(full, { bigint: true })
    if (!initialPath.isFile() || initialPath.dev !== initial.dev || initialPath.ino !== initial.ino) {
      return { ok: false, reason: 'original-replaced' }
    }
    if (destination !== null) {
      mkdirSync(dirname(destination), { recursive: true, mode: 0o700 })
      outFd = openSync(destination, 'wx', 0o600)
      created = true
    }
    const hash = createHash('sha256')
    const buffer = Buffer.allocUnsafe(1024 * 1024)
    let readBytes = 0
    while (true) {
      const read = readSync(fd, buffer, 0, buffer.length, null)
      if (read <= 0) break
      readBytes += read
      if (readBytes > maxBytes) return { ok: false, reason: 'file-too-large' }
      const chunk = buffer.subarray(0, read)
      hash.update(chunk)
      if (outFd !== null) writeFully(outFd, chunk, read)
    }
    const final = fstatSync(fd, { bigint: true })
    let finalPath
    try { finalPath = lstatSync(full, { bigint: true }) } catch { return { ok: false, reason: 'original-unstable' } }
    if (final.dev !== initial.dev || final.ino !== initial.ino || final.size !== initial.size
      || final.mtimeNs !== initial.mtimeNs || final.ctimeNs !== initial.ctimeNs
      || finalPath.dev !== initial.dev || finalPath.ino !== initial.ino || finalPath.size !== initial.size
      || finalPath.mtimeNs !== initial.mtimeNs || readBytes !== Number(initial.size)) {
      return { ok: false, reason: 'original-unstable' }
    }
    if (outFd !== null) {
      fsyncSync(outFd)
      closeSync(outFd)
      outFd = null
    }
    return { ok: true, hash: hash.digest('hex'), size: readBytes }
  } catch (error) {
    return { ok: false, reason: errorCode(error) === 'ENOENT' ? 'file-missing' : 'file-unreadable' }
  } finally {
    if (outFd !== null) { try { closeSync(outFd) } catch { /* already closed */ } }
    if (fd !== null) { try { closeSync(fd) } catch { /* already closed */ } }
    if (!created && destination !== null) {
      // Nothing was opened; no cleanup needed.
    }
  }
}

export function sanitizeReferenceValue(value: unknown): string | number | boolean | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'boolean') return value
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text || text.length > 512 || /[\u0000-\u001f\u007f]/.test(text)) return null
  if (isAbsolute(text) || /^[A-Za-z]:/.test(text) || text.startsWith('\\\\') || text.includes('\\')) return null
  if (PRIVATE_PATH_RE.test(text)) return null
  if (/(^|\/)\.\.(\/|$)/.test(text)) return null
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text)
      if (url.username || url.password) return null
      return `${url.origin}${url.pathname}`
    } catch {
      return null
    }
  }
  if (SECRET_TEXT_RE.test(text)) return null
  if (/^[A-Za-z][A-Za-z0-9+.-]*:/.test(text) && !/^[A-Za-z][A-Za-z0-9+.-]*:[A-Za-z0-9._:@/-]+$/.test(text)) return null
  return text
}

export function sanitizeExternalRef(value: unknown): Record<string, unknown> {
  if (typeof value === 'string') {
    const safe = sanitizeReferenceValue(value)
    return safe === null || typeof safe !== 'string'
      ? { kind: 'external', unavailableReason: 'non-public-reference' }
      : { kind: 'external', ref: safe }
  }
  if (!isRecord(value)) return { kind: 'external', unavailableReason: 'unsupported-reference' }
  const out: Record<string, unknown> = {}
  for (const [key, raw] of Object.entries(value)) {
    const lower = key.toLowerCase()
    if (SENSITIVE_KEY_RE.test(key) || !SAFE_REF_KEYS.has(lower)) continue
    if (typeof raw === 'string') {
      const safe = sanitizeReferenceValue(raw)
      if (safe !== null) out[lower === 'projectid' ? 'externalProjectId' : key] = safe
    } else if (typeof raw === 'number' || typeof raw === 'boolean') {
      out[lower === 'projectid' ? 'externalProjectId' : key] = raw
    }
  }
  if (typeof out.kind !== 'string' || !out.kind) out.kind = 'external'
  const locatorKeys = ['ref', 'id', 'locationRef', 'locator', 'url', 'uri', 'pathRef', 'projectRef', 'libraryRef', 'videoRef', 'externalId', 'externalProjectId', 'projectId']
  if (!locatorKeys.some((key) => typeof out[key] === 'string' || typeof out[key] === 'number')) {
    out.unavailableReason = typeof out.unavailableReason === 'string' ? out.unavailableReason : 'non-public-reference'
  }
  return out
}

export function parseExternalRefs(rawJson: unknown): unknown[] {
  if (typeof rawJson !== 'string') return []
  try {
    const parsed: unknown = JSON.parse(rawJson)
    if (Array.isArray(parsed)) return parsed
    if (isRecord(parsed) && Array.isArray(parsed.externalRefs)) return parsed.externalRefs
    return []
  } catch {
    return []
  }
}

export function sanitizeExternalRefs(rawJson: unknown): Record<string, unknown>[] {
  return parseExternalRefs(rawJson).map(sanitizeExternalRef)
}

export function safeOpaque(value: unknown): string | null {
  const safe = sanitizeReferenceValue(value)
  return typeof safe === 'string' ? safe : null
}

export function safeText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  if (PRIVATE_PATH_RE.test(value) || SECRET_TEXT_RE.test(value)) return '[redacted]'
  return value
}

export function projectMetadataJson(refs: readonly Record<string, unknown>[], extra?: Record<string, unknown>): string {
  return JSON.stringify({
    version: 1,
    externalRefs: refs,
    directoryName: null,
    directoryIdentity: null,
    access: 'read',
    inboxName: null,
    inboxReal: null,
    inboxIdentity: null,
    inboxMode: null,
    ...extra,
  })
}

export function readCatalogRows(db: DatabaseSync, spaceId: string, projectIds: readonly string[]): CatalogRows {
  const all = <T = DbRow>(sql: string, ...params: unknown[]): T[] => db.prepare(sql).all(...params as never[]) as unknown as T[]
  const one = <T = DbRow>(sql: string, ...params: unknown[]): T | undefined => db.prepare(sql).get(...params as never[]) as unknown as T | undefined
  const rows: CatalogRows = {
    meta: all('SELECT key, value FROM meta ORDER BY key'),
    projects: [], grants: [], files: [], sessions: [], attempts: [], steps: [], events: [],
  }
  for (const projectId of projectIds) {
    const project = one('SELECT * FROM projects WHERE space_id=? AND project_id=?', spaceId, projectId)
    if (project) rows.projects.push(project)
    rows.grants.push(...all('SELECT * FROM project_grants WHERE space_id=? AND project_id=? ORDER BY grant_id', spaceId, projectId))
    rows.files.push(...all('SELECT * FROM project_files WHERE space_id=? AND project_id=? ORDER BY source_id', spaceId, projectId))
    rows.sessions.push(...all('SELECT * FROM sessions WHERE space_id=? AND project_id=? ORDER BY session_id', spaceId, projectId))
    rows.attempts.push(...all('SELECT * FROM attempts WHERE space_id=? AND project_id=? ORDER BY attempt_id', spaceId, projectId))
    rows.steps.push(...all(
      `SELECT s.* FROM attempt_steps s JOIN attempts a
       ON a.space_id=s.space_id AND a.attempt_id=s.attempt_id
       WHERE a.space_id=? AND a.project_id=? ORDER BY s.attempt_id, s.step`,
      spaceId, projectId,
    ))
    rows.events.push(...all('SELECT * FROM activity_events WHERE space_id=? AND project_id=? ORDER BY event_id', spaceId, projectId))
  }
  return rows
}

export function withReadPoint<T>(catalogPath: string, operation: (db: DatabaseSync) => T): T {
  let db: DatabaseSync | null = null
  try {
    db = new DatabaseSync(catalogPath, { readOnly: true })
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA query_only = ON; BEGIN DEFERRED;')
    const result = operation(db)
    db.exec('COMMIT')
    return result
  } catch (error) {
    if (db !== null) { try { db.exec('ROLLBACK') } catch { /* transaction may not have started */ } }
    throw error
  } finally {
    if (db !== null) { try { db.close() } catch { /* already closed */ } }
  }
}

export function readCatalogPoint(catalogPath: string, spaceId: string, projectIds: readonly string[]): ReadPoint {
  return withReadPoint(catalogPath, (db) => {
    const rows = readCatalogRows(db, spaceId, projectIds)
    const dataVersionRow = db.prepare('PRAGMA data_version').get() as DbRow | undefined
    return {
      rows,
      revision: sha256(JSON.stringify(rows)),
      dataVersion: Number(dataVersionRow?.data_version ?? 0),
    }
  })
}

export function sanitizeCatalogRows(raw: CatalogRows, spaceId: string, projectIds: readonly string[]): CatalogRows {
  const wanted = new Set(projectIds)
  const sessionIds = new Set(raw.sessions.map((row) => String(row.session_id)))
  const attemptIds = new Set(raw.attempts.map((row) => String(row.attempt_id)))
  return {
    meta: raw.meta.filter((row) => ['format', 'schema_version', 'space_id'].includes(String(row.key))),
    projects: raw.projects.filter((row) => row.space_id === spaceId && wanted.has(row.project_id)).map((row) => ({
      ...row,
      directory_ref: safeOpaque(row.directory_ref),
      directory_real: null,
      inbox_ref: safeOpaque(row.inbox_ref),
      native_workspace_id: safeOpaque(row.native_workspace_id),
      knowledge_ref: safeOpaque(row.knowledge_ref),
      external_refs_json: projectMetadataJson(sanitizeExternalRefs(row.external_refs_json)),
    })),
    grants: raw.grants.filter((row) => row.space_id === spaceId && wanted.has(row.project_id)).map((row) => ({
      ...row,
      path_ref: safeOpaque(row.path_ref) ?? `grant-ref-${sha256(String(row.grant_id)).slice(0, 16)}`,
      path_real: 'backup:redacted',
      inbox_ref: safeOpaque(row.inbox_ref),
    })),
    files: raw.files.filter((row) => row.space_id === spaceId && wanted.has(row.project_id)).map((row) => ({
      ...row,
      file_ref: String(row.file_ref),
      filename: safeText(row.filename) ?? 'file',
      first_line: safeText(row.first_line) ?? '',
      last_line: safeText(row.last_line) ?? '',
      skip_reason: safeText(row.skip_reason),
    })),
    sessions: raw.sessions.filter((row) => row.space_id === spaceId && wanted.has(row.project_id)).map((row) => ({
      ...row,
      page_id: safeOpaque(row.page_id),
      document_id: safeOpaque(row.document_id),
      workspace_id: safeOpaque(row.workspace_id),
      cwd_ref: safeOpaque(row.cwd_ref),
      parent_session_id: sessionIds.has(row.parent_session_id) ? row.parent_session_id : null,
      root_session_id: sessionIds.has(row.root_session_id) ? row.root_session_id : null,
      native_task_id: safeOpaque(row.native_task_id),
      native_turn_id: safeOpaque(row.native_turn_id),
      source: safeText(row.source) ?? 'backup',
    })),
    attempts: raw.attempts.filter((row) => row.space_id === spaceId && wanted.has(row.project_id)).map((row) => ({
      ...row,
      request_id: safeOpaque(row.request_id) ?? `request-${sha256(String(row.attempt_id)).slice(0, 16)}`,
      fingerprint: safeOpaque(row.fingerprint) ?? '',
      page_id: safeOpaque(row.page_id),
      document_id: safeOpaque(row.document_id),
      action_id: safeOpaque(row.action_id) ?? 'unknown',
      input_json: '{}',
      output_json: null,
      native_session_id: sessionIds.has(row.native_session_id) ? row.native_session_id : null,
      native_turn_id: null,
      failure_stage: safeOpaque(row.failure_stage),
    })),
    steps: raw.steps.filter((row) => row.space_id === spaceId && attemptIds.has(row.attempt_id)).map((row) => ({
      ...row,
      artifact_id: safeOpaque(row.artifact_id),
      receipt_id: safeOpaque(row.receipt_id),
      reason: safeText(row.reason),
    })),
    events: raw.events.filter((row) => row.space_id === spaceId && wanted.has(row.project_id)).map((row) => ({
      ...row,
      actor_id: safeOpaque(row.actor_id) ?? 'redacted',
      document_id: safeOpaque(row.document_id),
      page_id: safeOpaque(row.page_id),
      task_id: safeOpaque(row.task_id),
      attempt_id: attemptIds.has(row.attempt_id) ? row.attempt_id : null,
      source_event_id: safeOpaque(row.source_event_id) ?? `event-${sha256(String(row.event_id)).slice(0, 16)}`,
      reason: safeText(row.reason),
      target_ref: safeOpaque(row.target_ref),
      metadata_json: '{}',
    })),
  }
}

export function insertRows(db: DatabaseSync, table: string, rows: readonly DbRow[]): void {
  const columns = TABLE_COLUMNS[table]
  if (!columns) throw new ProjectBackupError('SCHEMA_TABLE_UNKNOWN', `未知表：${table}`)
  if (rows.length === 0) return
  const statement = db.prepare(`INSERT INTO ${table}(${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`)
  for (const row of rows) {
    const values = columns.map((column) => row[column] === undefined ? null : row[column])
    statement.run(...values as never[])
  }
}

export function createSnapshotDatabase(path: string, rows: CatalogRows, spaceId: string): void {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  let db: DatabaseSync | null = null
  try {
    db = new DatabaseSync(path)
    db.exec('PRAGMA journal_mode = DELETE; PRAGMA synchronous = FULL;')
    db.exec(SCHEMA)
    db.exec('BEGIN IMMEDIATE')
    insertRows(db, 'meta', [
      { key: 'format', value: CATALOG_FORMAT },
      { key: 'schema_version', value: String(CATALOG_SCHEMA_VERSION) },
      { key: 'space_id', value: spaceId },
    ])
    insertRows(db, 'projects', rows.projects)
    insertRows(db, 'project_grants', rows.grants)
    insertRows(db, 'project_files', rows.files)
    insertRows(db, 'sessions', rows.sessions)
    insertRows(db, 'attempts', rows.attempts)
    insertRows(db, 'attempt_steps', rows.steps)
    insertRows(db, 'activity_events', rows.events)
    db.exec('COMMIT')
    const check = db.prepare('PRAGMA integrity_check').get() as DbRow | undefined
    if (String(check?.integrity_check ?? '') !== 'ok') throw new ProjectBackupError('SNAPSHOT_CORRUPT', '导出的结构库快照完整性检查失败')
  } catch (error) {
    if (db !== null) { try { db.exec('ROLLBACK') } catch { /* already closed */ } }
    throw error
  } finally {
    if (db !== null) { try { db.close() } catch { /* already closed */ } }
  }
  syncFile(path)
}

export function decodeStudioEnvelope(raw: string): { state: Record<string, any>; hash: string } {
  let parsed: unknown
  try { parsed = JSON.parse(raw) } catch { throw new ProjectBackupError('STUDIO_STATE_INVALID', '创作草稿存储不是有效 JSON') }
  if (!isRecord(parsed) || parsed.format !== 1 || typeof parsed.checksum !== 'string' || !isRecord(parsed.state)) {
    throw new ProjectBackupError('STUDIO_STATE_INVALID', '创作草稿存储格式不受支持')
  }
  const state = parsed.state
  if (state.version !== 1 || !isRecord(state.scopes)) throw new ProjectBackupError('STUDIO_STATE_INVALID', '创作草稿状态结构无效')
  const actual = sha256(JSON.stringify(state))
  if (actual !== parsed.checksum) throw new ProjectBackupError('STUDIO_STATE_INVALID', '创作草稿存储校验失败，未继续导出')
  return { state, hash: actual }
}

export function studioScopeParts(key: string): { pageId: string; projectId: string | null } | null {
  const cut = key.indexOf(':')
  if (cut <= 0) return null
  const pageId = key.slice(0, cut)
  const encoded = key.slice(cut + 1)
  if (!encoded) return null
  let projectId: string
  try { projectId = decodeURIComponent(encoded) } catch { return null }
  return { pageId, projectId }
}

export function studioDataHash(data: unknown): string {
  return sha256(JSON.stringify(data ?? null))
}

export function readStudioSnapshot(catalogRoot: string, projectIds: readonly string[], onStudioFile: (projectId: string, key: string, entry: Record<string, any>) => void): {
  readonly files: Map<string, { projectId: string; payload: { version: 1; scopes: Record<string, any> }; hash: string }>
  readonly rawHash: string | null
  readonly runRefs: Record<string, unknown>[]
} {
  const statePath = join(catalogRoot, 'studio', 'state.json')
  const files = new Map<string, { projectId: string; payload: { version: 1; scopes: Record<string, any> }; hash: string }>()
  const runRefs: Record<string, unknown>[] = []
  if (!existsSync(statePath)) return { files, rawHash: null, runRefs }
  let info
  try { info = lstatSync(statePath) } catch { throw new ProjectBackupError('STUDIO_STATE_INVALID', '无法读取创作草稿存储') }
  if (info.isSymbolicLink() || !info.isFile()) throw new ProjectBackupError('STUDIO_STATE_LINK', '创作草稿存储不能是链接或目录')
  const first = readFileStable(statePath)
  const decoded = decodeStudioEnvelope(first.data.toString('utf8'))
  const wanted = new Set(projectIds)
  for (const [key, entry] of Object.entries(decoded.state.scopes)) {
    if (!isRecord(entry) || !Array.isArray(entry.history)) continue
    const parts = studioScopeParts(key)
    if (!parts || parts.projectId === null || !wanted.has(parts.projectId)) continue
    const projectId = parts.projectId
    const draft = isRecord(entry.draft) && entry.draft.projectId === projectId ? entry.draft : null
    const history = entry.history.filter((item: unknown) => isRecord(item) && item.projectId === projectId)
    const runs = Array.isArray(entry.runs) ? entry.runs : []
    // Run state is recorded as receipt references only; it is never restored as executable state.
    if (draft === null && history.length === 0) continue
    const safeEntry = {
      revision: Number.isInteger(entry.revision) ? entry.revision : 0,
      draft: draft === null ? null : structuredClone(draft),
      history: structuredClone(history),
      runs: [],
      requests: [],
    }
    let bucket = files.get(projectId)
    if (!bucket) {
      bucket = { projectId, payload: { version: 1, scopes: {} }, hash: '' }
      files.set(projectId, bucket)
    }
    bucket.payload.scopes[key] = safeEntry
    onStudioFile(projectId, key, safeEntry)
    for (const run of runs) {
      if (!isRecord(run)) continue
      const skill = isRecord(run.skill) ? run.skill : {}
      runRefs.push({
        projectId,
        pageId: parts.pageId,
        runId: safeOpaque(run.runId),
        actionId: safeOpaque(run.actionId),
        status: safeOpaque(run.status),
        validation: safeOpaque(run.validation),
        sessionId: safeOpaque(run.sessionId),
        turn: typeof run.turn === 'number' ? run.turn : null,
        seq: typeof run.seq === 'number' ? run.seq : null,
        skillName: safeOpaque(skill.name),
        skillVersion: safeOpaque(skill.version),
        versionId: safeOpaque(run.versionId),
        draftRevision: typeof run.draftRevision === 'number' ? run.draftRevision : null,
      })
    }
  }
  for (const bucket of files.values()) {
    bucket.hash = sha256(JSON.stringify(bucket.payload))
  }
  return { files, rawHash: sha256(first.data), runRefs }
}

export function readStudioAgain(catalogRoot: string): string | null {
  const statePath = join(catalogRoot, 'studio', 'state.json')
  if (!existsSync(statePath)) return null
  return sha256(readFileSync(statePath))
}

export function makeDerivedId(prefix: string, snapshotId: string, kind: string, oldId: string): string {
  return `${prefix}-${sha256(`${snapshotId}\0${kind}\0${oldId}`).slice(0, 24)}`
}

export function assertAbsoluteDirectoryTarget(value: string, label: string): string {
  if (typeof value !== 'string' || !isAbsolute(value)) throw new ProjectBackupError('PATH_INVALID', `${label}必须是绝对路径`)
  const resolved = resolve(value)
  if (resolved === dirname(resolved)) throw new ProjectBackupError('PATH_INVALID', `${label}不能是磁盘根`)
  return resolved
}

export function assertNoLinksInExistingPath(target: string): boolean {
  const absolute = resolve(target)
  const parsedRoot = parsePath(absolute).root
  let cursor = parsedRoot
  for (const part of relative(parsedRoot, absolute).split(sep).filter(Boolean)) {
    cursor = join(cursor, part)
    try {
      if (lstatSync(cursor).isSymbolicLink()) return false
    } catch (error) {
      // A not-yet-created tail is fine; a link in an existing ancestor was already checked.
      if (errorCode(error) === 'ENOENT') return true
      return false
    }
  }
  return true
}

export function inspectBlankTargetRoot(dataRoot: string): {
  readonly ok: boolean
  readonly errors: readonly string[]
  readonly state: 'empty' | 'v2' | null
  readonly markerExists: boolean
} {
  const inspected = inspectV2Root(dataRoot)
  if (!inspected.ok) return { ok: false, errors: [inspected.code], state: null, markerExists: false }
  if (existsSync(dataRoot)) {
    if (!assertNoLinksInExistingPath(dataRoot)) return { ok: false, errors: ['ROOT_LINK'], state: null, markerExists: false }
    let info
    try { info = lstatSync(dataRoot) } catch { return { ok: false, errors: ['ROOT_INVALID'], state: null, markerExists: false } }
    if (info.isSymbolicLink() || !info.isDirectory()) return { ok: false, errors: ['ROOT_LINK'], state: null, markerExists: false }
  }
  const lockPath = join(dataRoot, '.workbench-v2-root.lock')
  if (existsSync(lockPath)) return { ok: false, errors: ['ROOT_BUSY'], state: null, markerExists: false }
  if (inspected.state === 'v2') {
    let entries: string[]
    try { entries = readdirSync(dataRoot) } catch { return { ok: false, errors: ['ROOT_INVALID'], state: null, markerExists: false } }
    if (entries.some((name) => name !== V2_ROOT_MARKER)) return { ok: false, errors: ['ROOT_NOT_EMPTY'], state: null, markerExists: false }
    return { ok: true, errors: [], state: 'v2', markerExists: true }
  }
  if (existsSync(dataRoot)) {
    let entries: string[]
    try { entries = readdirSync(dataRoot) } catch { return { ok: false, errors: ['ROOT_INVALID'], state: null, markerExists: false } }
    if (entries.length > 0) return { ok: false, errors: ['ROOT_NOT_EMPTY'], state: null, markerExists: false }
  }
  return { ok: true, errors: [], state: 'empty', markerExists: false }
}
