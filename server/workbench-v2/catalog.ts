import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { businessPaths, type BusinessPaths } from './paths.ts'

export const CATALOG_FORMAT = 'no996-workbench-catalog' as const
export const CATALOG_SCHEMA_VERSION = 1 as const
export const CATALOG_SPACE_MARKER_VERSION = 2 as const

export class CatalogError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'CatalogError'
    this.code = code
  }
}

export interface CatalogOptions {
  readonly businessRoot: string
  readonly spaceId: string
  readonly now?: () => Date
}

export interface CatalogMeta {
  readonly format: string
  readonly schemaVersion: number
  readonly spaceId: string
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  project_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  name TEXT NOT NULL,
  display_name TEXT NOT NULL,
  directory_ref TEXT,
  directory_real TEXT,
  inbox_ref TEXT,
  native_workspace_id TEXT,
  knowledge_ref TEXT,
  external_refs_json TEXT NOT NULL DEFAULT '[]',
  binding_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS project_previews (
  preview_id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  space_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  preview_version INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  UNIQUE(space_id, request_id)
);

CREATE TABLE IF NOT EXISTS project_grants (
  grant_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('main','additional','readonly')),
  path_ref TEXT NOT NULL,
  path_real TEXT NOT NULL,
  inbox_ref TEXT,
  grant_version INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','revoked','stale')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(space_id, project_id, path_ref, kind)
);

CREATE TABLE IF NOT EXISTS project_files (
  space_id TEXT NOT NULL,
  project_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  file_ref TEXT NOT NULL,
  version TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  filename TEXT NOT NULL,
  first_line TEXT NOT NULL DEFAULT '',
  last_line TEXT NOT NULL DEFAULT '',
  category TEXT,
  category_source TEXT,
  status TEXT NOT NULL CHECK(status IN ('pending','indexed','skipped','stale')),
  skip_reason TEXT,
  grant_version INTEGER NOT NULL,
  confirmed_at TEXT,
  indexed_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(space_id, project_id, source_id)
);

CREATE TABLE IF NOT EXISTS sessions (
  space_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  use_kind TEXT NOT NULL CHECK(use_kind IN ('space-lead','project-lead','member','page-run','ordinary')),
  project_id TEXT,
  page_id TEXT,
  document_id TEXT,
  workspace_id TEXT,
  cwd_ref TEXT,
  parent_session_id TEXT,
  root_session_id TEXT,
  native_task_id TEXT,
  native_turn_id TEXT,
  source TEXT NOT NULL,
  binding_version INTEGER NOT NULL DEFAULT 1,
  verification TEXT NOT NULL CHECK(verification IN ('verified','pending','missing','archived','denied','offline','unknown')),
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(space_id, session_id)
);

CREATE TABLE IF NOT EXISTS active_bindings (
  space_id TEXT NOT NULL,
  binding_key TEXT NOT NULL,
  session_id TEXT NOT NULL,
  binding_version INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(space_id, binding_key)
);

CREATE TABLE IF NOT EXISTS attempts (
  attempt_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  request_id TEXT NOT NULL,
  fingerprint TEXT NOT NULL,
  project_id TEXT,
  page_id TEXT,
  document_id TEXT,
  action_id TEXT NOT NULL,
  base_revision INTEGER,
  input_json TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('accepted','running','waiting','verifying','verified','saving','saved','delivering','delivered','failed','unknown')),
  native_session_id TEXT,
  native_turn_id TEXT,
  output_json TEXT,
  failure_stage TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(space_id, request_id)
);

CREATE TABLE IF NOT EXISTS attempt_steps (
  space_id TEXT NOT NULL,
  attempt_id TEXT NOT NULL,
  step TEXT NOT NULL CHECK(step IN ('execute','verify','save','deliver')),
  status TEXT NOT NULL CHECK(status IN ('pending','done','failed','unknown')),
  artifact_id TEXT,
  artifact_version INTEGER,
  receipt_id TEXT,
  reason TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(space_id, attempt_id, step)
);

CREATE TABLE IF NOT EXISTS activity_events (
  event_id TEXT PRIMARY KEY,
  space_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK(actor_type IN ('human','ai','plugin','system')),
  actor_id TEXT NOT NULL,
  project_id TEXT,
  document_id TEXT,
  page_id TEXT,
  action TEXT NOT NULL,
  before_version INTEGER,
  after_version INTEGER,
  task_id TEXT,
  attempt_id TEXT,
  source TEXT NOT NULL CHECK(source IN ('studio','delivery','batch','plugin','manual')),
  source_event_id TEXT NOT NULL,
  result TEXT NOT NULL CHECK(result IN ('success','failed','pending')),
  reason TEXT,
  visibility TEXT NOT NULL DEFAULT 'space',
  target_ref TEXT,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  UNIQUE(space_id, source, source_event_id)
);

CREATE INDEX IF NOT EXISTS activity_occurred_idx
  ON activity_events(space_id, occurred_at, event_id);
CREATE INDEX IF NOT EXISTS project_files_status_idx
  ON project_files(space_id, project_id, status);
CREATE INDEX IF NOT EXISTS attempts_document_idx
  ON attempts(space_id, project_id, document_id, created_at);
`

export class WorkbenchCatalog {
  readonly paths: BusinessPaths
  readonly spaceId: string
  private readonly db: DatabaseSync
  private readonly now: () => Date
  private closed = false
  private inTransaction = false

  constructor(options: CatalogOptions) {
    if (typeof options.spaceId !== 'string' || !/^[A-Za-z0-9._-]{1,160}$/.test(options.spaceId)) {
      throw new CatalogError('CATALOG_SPACE_INVALID', '空间标识无效，不能打开业务库')
    }
    this.spaceId = options.spaceId
    this.now = options.now ?? (() => new Date())
    this.paths = businessPaths(options.businessRoot)
    mkdirSync(this.paths.projects, { recursive: true, mode: 0o700 })
    this.assertSpaceMarker()
    this.preflightExistingCatalog()
    let db: DatabaseSync | null = null
    try {
      db = new DatabaseSync(this.paths.catalogFile)
      db.exec('PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;')
      db.exec('BEGIN IMMEDIATE')
      try {
        const existing = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='meta'").get()
        if (existing) {
          this.assertMetaRows(db, true)
        } else {
          const userTable = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' LIMIT 1").get()
          if (userTable) throw new CatalogError('CATALOG_VERSION_UNSUPPORTED', '既有业务库缺少 V2 元数据，已拒绝接管或改写')
        }
        db.exec(SCHEMA)
        if (!existing) {
          const put = db.prepare('INSERT INTO meta(key, value) VALUES (?, ?)')
          put.run('format', CATALOG_FORMAT)
          put.run('schema_version', String(CATALOG_SCHEMA_VERSION))
          put.run('space_id', this.spaceId)
        }
        this.assertMetaRows(db, true)
        db.exec('COMMIT')
      } catch (error) {
        try { db.exec('ROLLBACK') } catch { /* transaction already closed */ }
        throw error
      }
      this.db = db
      this.writeSpaceMarker()
    } catch (error) {
      if (db !== null) { try { db.close() } catch { /* ignore */ } }
      if (error instanceof CatalogError) throw error
      throw new CatalogError('CATALOG_UNAVAILABLE', '业务库无法打开或校验，已保留原文件')
    }
  }

  /** Read-only preflight: an existing file must already be exactly our V2 catalog. */
  private preflightExistingCatalog(): void {
    if (!existsSync(this.paths.catalogFile)) return
    if (statSync(this.paths.catalogFile).size === 0) return
    let probe: DatabaseSync | null = null
    try {
      probe = new DatabaseSync(this.paths.catalogFile, { readOnly: true })
      const hasMeta = probe.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='meta'").get()
      if (!hasMeta) throw new CatalogError('CATALOG_VERSION_UNSUPPORTED', '既有 SQLite 缺少 V2 元数据，已拒绝接管或改写')
      this.assertMetaRows(probe, true)
      this.assertRequiredTables(probe)
    } catch (error) {
      if (error instanceof CatalogError) throw error
      throw new CatalogError('CATALOG_UNAVAILABLE', '既有业务库无法校验，已保留原文件')
    } finally {
      if (probe !== null) { try { probe.close() } catch { /* ignore */ } }
    }
  }

  /** A V2-marked file missing any base table is corrupt, never an invitation to recreate it. */
  private assertRequiredTables(db: DatabaseSync): void {
    const required = ['meta', 'projects', 'project_previews', 'project_grants', 'project_files',
      'sessions', 'active_bindings', 'attempts', 'attempt_steps', 'activity_events']
    const present = new Set(
      (db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as Array<{ name?: unknown }>)
        .map((row) => String(row.name)),
    )
    if (required.some((name) => !present.has(name))) {
      throw new CatalogError('CATALOG_VERSION_UNSUPPORTED', '业务库缺少必需的数据表，已拒绝接管或改写')
    }
  }

  private assertMetaRows(db: DatabaseSync, strict: boolean): void {
    const rows = db.prepare('SELECT key, value FROM meta').all() as Array<{ key?: unknown; value?: unknown }>
    const values = Object.fromEntries(rows.map((row) => [String(row.key), row.value]))
    if (values.format !== CATALOG_FORMAT || values.schema_version !== String(CATALOG_SCHEMA_VERSION)) {
      throw new CatalogError('CATALOG_VERSION_UNSUPPORTED', '业务库格式或版本不受支持，已拒绝写入')
    }
    if (values.space_id !== this.spaceId) {
      throw new CatalogError('CATALOG_SPACE_MISMATCH', '业务库属于另一个空间，已拒绝写入')
    }
    if (strict && (typeof values.space_id !== 'string' || typeof values.format !== 'string')) {
      throw new CatalogError('CATALOG_VERSION_UNSUPPORTED', '业务库元数据不完整，已拒绝写入')
    }
  }

  private assertSpaceMarker(): void {
    if (!existsSync(this.paths.spaceMarkerFile)) return
    try {
      const marker = JSON.parse(readFileSync(this.paths.spaceMarkerFile, 'utf8')) as Record<string, unknown>
      if (marker?.format !== 'no996-workbench-space' || marker?.version !== CATALOG_SPACE_MARKER_VERSION
        || marker?.spaceId !== this.spaceId) {
        throw new CatalogError('CATALOG_SPACE_MISMATCH', '业务根空间标记与当前空间不符，已拒绝写入')
      }
    } catch (error) {
      if (error instanceof CatalogError) throw error
      throw new CatalogError('CATALOG_MARKER_INVALID', '业务根空间标记损坏，已拒绝写入')
    }
  }

  private writeSpaceMarker(): void {
    if (existsSync(this.paths.spaceMarkerFile)) return
    try {
      const fd = openSync(this.paths.spaceMarkerFile, 'wx', 0o600)
      try {
        writeFileSync(fd, `${JSON.stringify({
          format: 'no996-workbench-space',
          version: CATALOG_SPACE_MARKER_VERSION,
          spaceId: this.spaceId,
          createdAt: this.now().toISOString(),
        }, null, 2)}\n`, 'utf8')
        fsyncSync(fd)
      } finally {
        closeSync(fd)
      }
    } catch (error) {
      // Another opener of the same space may have won the race. Its marker
      // was validated before this catalog opened, so leaving it is safe.
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
    }
  }

  meta(): CatalogMeta {
    const rows = this.all<{ key: string; value: string }>('SELECT key, value FROM meta')
    const values = Object.fromEntries(rows.map((row) => [row.key, row.value]))
    return {
      format: values.format,
      schemaVersion: Number(values.schema_version),
      spaceId: values.space_id,
    }
  }

  private ensureOpen(): void {
    if (this.closed) throw new CatalogError('CATALOG_CLOSED', '业务库已关闭')
  }

  get<T>(sql: string, ...params: unknown[]): T | undefined {
    this.ensureOpen()
    return this.db.prepare(sql).get(...params as never[]) as T | undefined
  }

  all<T>(sql: string, ...params: unknown[]): T[] {
    this.ensureOpen()
    return this.db.prepare(sql).all(...params as never[]) as unknown as T[]
  }

  run(sql: string, ...params: unknown[]): { changes: number | bigint; lastInsertRowid: number | bigint } {
    this.ensureOpen()
    return this.db.prepare(sql).run(...params as never[])
  }

  transaction<T>(operation: () => T): T {
    this.ensureOpen()
    if (this.inTransaction) return operation()
    this.db.exec('BEGIN IMMEDIATE')
    this.inTransaction = true
    try {
      const value = operation()
      this.db.exec('COMMIT')
      return value
    } catch (error) {
      try { this.db.exec('ROLLBACK') } catch { /* transaction already closed */ }
      throw error
    } finally {
      this.inTransaction = false
    }
  }

  nowIso(): string {
    return this.now().toISOString()
  }

  close(): void {
    if (this.closed) return
    this.closed = true
    try { this.db.close() } catch { /* already closed */ }
  }
}

export function openCatalog(options: CatalogOptions): WorkbenchCatalog {
  return new WorkbenchCatalog(options)
}
