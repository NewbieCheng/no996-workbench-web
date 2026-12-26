/** Public contracts, format constants and the isolated catalog schema for project backups. */
import type { WorkbenchCatalog } from './catalog.ts'

export const PROJECT_BACKUP_FORMAT = 'no996-project-backup/v1' as const
export const PROJECT_BACKUP_FORMAT_VERSION = 1 as const
export const PROJECT_BACKUP_MANIFEST = 'manifest.json'
export const PROJECT_RESTORE_PROVENANCE_TABLE = 'restore_provenance'
export const DEFAULT_BACKUP_MAX_FILE_BYTES = 64 * 1024 * 1024
export const DEFAULT_BACKUP_MAX_TOTAL_BYTES = 512 * 1024 * 1024

export class ProjectBackupError extends Error {
  readonly code: string
  readonly details: unknown
  constructor(code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ProjectBackupError'
    this.code = code
    this.details = details
  }
}

export type BackupPhase = 'snapshot' | 'originals' | 'studio' | 'staged'
export type RestorePhase = 'preflight' | 'staged' | 'published'

export interface BackupFileRecord {
  readonly path: string
  readonly role: 'catalog' | 'original' | 'studio'
  readonly size: number
  readonly sha256: string
}

export interface BackupProjectRecord {
  readonly originalProjectId: string
  readonly name: string
  readonly displayName: string
  readonly bindingVersion: number
  readonly status: string
  readonly createdAt: string
  readonly updatedAt: string
  readonly source: { readonly spaceId: string; readonly projectId: string }
  readonly refs: {
    readonly directoryRef: string | null
    readonly inboxRef: string | null
    readonly nativeWorkspaceId: string | null
    readonly knowledgeRef: string | null
  }
}

export interface BackupGrantRecord {
  readonly originalGrantId: string
  readonly projectId: string
  readonly kind: string
  readonly pathRef: string | null
  readonly inboxRef: string | null
  readonly grantVersion: number
  readonly status: string
  readonly createdAt: string
  readonly updatedAt: string
}

export interface BackupObjectRecord {
  readonly objectId: string
  readonly projectId: string
  readonly kind: 'grant-file' | 'studio-draft' | 'studio-version'
  readonly version: string
  readonly contentHash: string
  readonly path: string
  readonly size: number
  readonly required: boolean
  readonly source: Record<string, unknown>
}

export interface BackupMissingRecord {
  readonly projectId: string
  readonly objectId: string
  readonly kind: 'file' | 'grant' | 'external' | 'studio'
  readonly reference: string
  readonly reason: string
  readonly required: false
}

export interface BackupManifest {
  readonly format: typeof PROJECT_BACKUP_FORMAT
  readonly formatVersion: typeof PROJECT_BACKUP_FORMAT_VERSION
  readonly snapshotId: string
  readonly createdAt: string
  readonly source: {
    readonly spaceId: string
    readonly catalogFormat: string
    readonly schemaVersion: number
    readonly catalogRevision: string
    readonly dataVersion: number
  }
  readonly scope: { readonly projectIds: readonly string[]; readonly projectCount: number }
  readonly projects: readonly BackupProjectRecord[]
  readonly grants: readonly BackupGrantRecord[]
  readonly objects: readonly BackupObjectRecord[]
  readonly files: readonly BackupFileRecord[]
  readonly missing: readonly BackupMissingRecord[]
  readonly externalRefs: readonly Record<string, unknown>[]
  readonly versionMap: {
    readonly projects: Record<string, {
      readonly bindingVersion: number
      readonly files: readonly { readonly sourceId: string; readonly version: string; readonly contentHash: string; readonly path: string }[]
      readonly studio: readonly Record<string, unknown>[]
    }>
  }
  readonly receipts: {
    readonly attempts: readonly Record<string, unknown>[]
    readonly steps: readonly Record<string, unknown>[]
    readonly activity: readonly Record<string, unknown>[]
    readonly studioRuns: readonly Record<string, unknown>[]
  }
}

export interface ProjectBackupOptions {
  readonly catalog: WorkbenchCatalog
  /** One or more projects from the same catalog. `projectId` is accepted as a single-project shorthand. */
  readonly projectIds?: readonly string[]
  readonly projectId?: string
  readonly outputDir: string
  readonly now?: () => Date
  /** Optional caller-owned coordination around the read point and file reads. */
  readonly withWriteBarrier?: <T>(operation: () => Promise<T> | T) => Promise<T> | T
  readonly maxFileBytes?: number
  readonly maxTotalBytes?: number
  /** Lifecycle/fault-injection seam; called after a phase has completed. */
  readonly onPhase?: (phase: BackupPhase, stagingDir: string) => void | Promise<void>
}

export interface ProjectBackupResult {
  readonly ok: true
  readonly backupDir: string
  readonly manifestPath: string
  readonly manifest: BackupManifest
  readonly manifestSha256: string
}

export interface BackupVerification {
  readonly ok: boolean
  readonly manifest: BackupManifest | null
  readonly errors: readonly string[]
  readonly manifestSha256: string | null
}

export interface RestoreTarget {
  readonly dataRoot: string
  readonly spaceId: string
  readonly businessRoot: string
  readonly workspaceRoot: string
}

export interface RestorePreview {
  readonly ok: boolean
  readonly canRestore: boolean
  readonly errors: readonly string[]
  readonly manifest: BackupManifest | null
  readonly manifestSha256: string | null
  readonly target: RestoreTarget | null
}

export interface ProjectRestoreOptions {
  readonly backupDir: string
  readonly targetDataRoot: string
  readonly newSpaceId?: string
  readonly now?: () => Date
  readonly expectedManifestSha256?: string
  readonly onPhase?: (phase: RestorePhase, rootDir: string) => void | Promise<void>
}

export interface ProjectRestoreResult {
  readonly ok: true
  readonly snapshotId: string
  readonly manifestSha256: string
  readonly manifest: BackupManifest
  readonly target: RestoreTarget
  readonly projectId: string
  readonly mappings: {
    readonly projects: Readonly<Record<string, string>>
    readonly grants: Readonly<Record<string, string>>
    readonly sources: Readonly<Record<string, string>>
    readonly sessions: Readonly<Record<string, string>>
    readonly attempts: Readonly<Record<string, string>>
    readonly events: Readonly<Record<string, string>>
    readonly studioDrafts: Readonly<Record<string, string>>
    readonly studioVersions: Readonly<Record<string, string>>
  }
  readonly restored: {
    readonly projects: number
    readonly originalFiles: number
    readonly studioScopes: number
    readonly studioVersions: number
    readonly missingExternal: readonly BackupMissingRecord[]
  }
  readonly activeGrants: 0
  readonly activeBindings: 0
}

export type DbRow = Record<string, any>

export interface CatalogRows {
  meta: DbRow[]
  projects: DbRow[]
  grants: DbRow[]
  files: DbRow[]
  sessions: DbRow[]
  attempts: DbRow[]
  steps: DbRow[]
  events: DbRow[]
}

export interface ReadPoint {
  readonly rows: CatalogRows
  readonly revision: string
  readonly dataVersion: number
}

export const SCHEMA = `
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
CREATE INDEX IF NOT EXISTS activity_occurred_idx ON activity_events(space_id, occurred_at, event_id);
CREATE INDEX IF NOT EXISTS project_files_status_idx ON project_files(space_id, project_id, status);
CREATE INDEX IF NOT EXISTS attempts_document_idx ON attempts(space_id, project_id, document_id, created_at);
`

export const PROVENANCE_SCHEMA = `
CREATE TABLE IF NOT EXISTS restore_provenance (
  object_kind TEXT NOT NULL,
  old_id TEXT NOT NULL,
  new_id TEXT NOT NULL,
  source_space_id TEXT NOT NULL,
  source_project_id TEXT NOT NULL,
  PRIMARY KEY(object_kind, old_id)
);
`

export const TABLE_COLUMNS: Record<string, readonly string[]> = {
  meta: ['key', 'value'],
  projects: ['project_id', 'space_id', 'name', 'display_name', 'directory_ref', 'directory_real', 'inbox_ref',
    'native_workspace_id', 'knowledge_ref', 'external_refs_json', 'binding_version', 'status', 'created_by', 'created_at', 'updated_at'],
  project_grants: ['grant_id', 'space_id', 'project_id', 'kind', 'path_ref', 'path_real', 'inbox_ref',
    'grant_version', 'status', 'created_at', 'updated_at'],
  project_files: ['space_id', 'project_id', 'source_id', 'file_ref', 'version', 'content_hash', 'filename',
    'first_line', 'last_line', 'category', 'category_source', 'status', 'skip_reason', 'grant_version',
    'confirmed_at', 'indexed_at', 'updated_at'],
  sessions: ['space_id', 'session_id', 'use_kind', 'project_id', 'page_id', 'document_id', 'workspace_id',
    'cwd_ref', 'parent_session_id', 'root_session_id', 'native_task_id', 'native_turn_id', 'source',
    'binding_version', 'verification', 'status', 'created_at', 'updated_at'],
  attempts: ['attempt_id', 'space_id', 'request_id', 'fingerprint', 'project_id', 'page_id', 'document_id',
    'action_id', 'base_revision', 'input_json', 'status', 'native_session_id', 'native_turn_id', 'output_json',
    'failure_stage', 'created_at', 'updated_at'],
  attempt_steps: ['space_id', 'attempt_id', 'step', 'status', 'artifact_id', 'artifact_version', 'receipt_id', 'reason', 'updated_at'],
  activity_events: ['event_id', 'space_id', 'occurred_at', 'recorded_at', 'actor_type', 'actor_id', 'project_id',
    'document_id', 'page_id', 'action', 'before_version', 'after_version', 'task_id', 'attempt_id', 'source',
    'source_event_id', 'result', 'reason', 'visibility', 'target_ref', 'metadata_json'],
  restore_provenance: ['object_kind', 'old_id', 'new_id', 'source_space_id', 'source_project_id'],
}

export const SAFE_REF_KEYS = new Set([
  'kind', 'type', 'ref', 'id', 'locationref', 'locator', 'url', 'uri', 'pathref', 'projectref', 'libraryref',
  'videoref', 'externalid', 'externalprojectid', 'projectid', 'artifactid', 'version', 'revision', 'label',
  'name', 'title', 'provider', 'status', 'reason', 'unavailablereason', 'available', 'receiptid',
])
export const SENSITIVE_KEY_RE = /(token|secret|password|passwd|api[-_]?key|authorization|cookie|credential|private[-_]?key|login|refresh)/i
export const PRIVATE_PATH_RE = /(?:(?<![A-Za-z0-9])[A-Za-z]:[\\/]|\\\\[^\\/\s]+[\\/]|\/(?:Users|home|root)\/|file:\/\/)/i
export const SECRET_TEXT_RE = /(?:bearer\s+\S|sk-[A-Za-z0-9]{8,}|(?:api[_-]?key|password|passwd|secret|token)\s*[:=]\s*\S)/i
export const TERMINAL_ATTEMPT_STATUSES = new Set(['verified', 'saved', 'delivered', 'failed'])
export const UNAVAILABLE_EXTERNAL_STATUSES = new Set(['missing', 'unavailable', 'offline', 'unlinked', 'lost', 'denied', 'not-found', 'not_found'])
