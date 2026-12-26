import type { WorkbenchCatalog } from './catalog.ts'
import {
  ArchiveError,
  isRecord,
  type ActionRow,
  type ArchivePreviewEntry,
  type ArchiveResultRef,
  type NativeArchiveReadback,
} from './archive-model.ts'

/** Module-owned tables. Existing catalog tables are never altered here. */

const ARCHIVE_SCHEMA: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS archive_policy (
    space_id TEXT PRIMARY KEY,
    enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
    time_zone TEXT NOT NULL,
    local_time TEXT NOT NULL DEFAULT '03:00',
    cadence TEXT NOT NULL DEFAULT 'daily' CHECK(cadence IN ('daily')),
    retention_days INTEGER NOT NULL DEFAULT 30 CHECK(retention_days >= 1),
    scope TEXT NOT NULL DEFAULT 'archive-only' CHECK(scope IN ('archive-only')),
    confirmed_by TEXT,
    confirmed_at TEXT,
    policy_version INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS archive_days (
    space_id TEXT NOT NULL,
    business_date TEXT NOT NULL,
    time_zone TEXT NOT NULL,
    local_time TEXT NOT NULL,
    policy_version INTEGER NOT NULL,
    claimed_at TEXT NOT NULL,
    PRIMARY KEY (space_id, business_date)
  )`,
  `CREATE TABLE IF NOT EXISTS archive_actions (
    space_id TEXT NOT NULL,
    business_date TEXT NOT NULL,
    session_id TEXT NOT NULL,
    action TEXT NOT NULL CHECK(action IN ('archive')),
    status TEXT NOT NULL CHECK(status IN ('pending','submitted','confirmed','skipped','failed','unknown')),
    reason_code TEXT,
    policy_version INTEGER,
    binding_version INTEGER,
    session_updated_at TEXT,
    last_real_activity_at TEXT,
    submitted_at TEXT,
    resolved_at TEXT,
    result_ref TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (space_id, business_date, session_id, action)
  )`,
  'CREATE INDEX IF NOT EXISTS archive_actions_session_idx ON archive_actions(space_id, session_id, status)',
]

/** Create only this module's own archive_* tables. Never touches existing catalog tables. */
export function ensureArchiveSchema(catalog: WorkbenchCatalog): void {
  catalog.transaction(() => {
    for (const statement of ARCHIVE_SCHEMA) catalog.run(statement)
  })
}

export function tableExists(catalog: WorkbenchCatalog, name: string): boolean {
  return catalog.get<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?", name) !== undefined
}

export function assertSpace(catalog: WorkbenchCatalog, spaceId: unknown): asserts spaceId is string {
  if (spaceId !== catalog.spaceId) throw new ArchiveError('ARCHIVE_SPACE_MISMATCH', '请求空间与当前业务库空间不一致')
}

function safeRef(value: unknown, maxLength: number): string | undefined {
  return typeof value === 'string' && value.length > 0 && value.length <= maxLength ? value : undefined
}

/** Persist only non-content references (archive id, time, restore entry). */
export function serializeRefs(readback: NativeArchiveReadback | undefined): string | null {
  if (!readback) return null
  const refs: Record<string, string> = {}
  const archiveId = safeRef(readback.archiveId, 200)
  const archivedAt = safeRef(readback.archivedAt, 80)
  const restoreRef = safeRef(readback.restoreRef, 400)
  if (archiveId !== undefined) refs.archiveId = archiveId
  if (archivedAt !== undefined) refs.archivedAt = archivedAt
  if (restoreRef !== undefined) refs.restoreRef = restoreRef
  return Object.keys(refs).length > 0 ? JSON.stringify(refs) : null
}

export function parseRefs(raw: string | null): ArchiveResultRef {
  if (raw === null) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return {}
    return {
      ...(typeof parsed.archiveId === 'string' ? { archiveId: parsed.archiveId } : {}),
      ...(typeof parsed.archivedAt === 'string' ? { archivedAt: parsed.archivedAt } : {}),
      ...(typeof parsed.restoreRef === 'string' ? { restoreRef: parsed.restoreRef } : {}),
    }
  } catch {
    return {}
  }
}

export function nativeReasonCode(prefix: string, reason: unknown): string {
  if (typeof reason === 'string' && /^[A-Za-z0-9_.:-]{1,80}$/.test(reason)) return `${prefix}:${reason}`
  return prefix
}

export function updateAction(
  catalog: WorkbenchCatalog,
  spaceId: string,
  businessDate: string,
  sessionId: string,
  status: ActionRow['status'],
  reasonCode: string | null,
  resolvedAt: string | null,
  resultRef: string | null,
): void {
  catalog.run(
    `UPDATE archive_actions SET status = ?, reason_code = ?, resolved_at = ?, result_ref = ?, updated_at = ?
     WHERE space_id = ? AND business_date = ? AND session_id = ? AND action = 'archive'`,
    status, reasonCode, resolvedAt, resultRef, catalog.nowIso(), spaceId, businessDate, sessionId,
  )
}

export function recordSkipped(
  catalog: WorkbenchCatalog,
  spaceId: string,
  businessDate: string,
  candidate: ArchivePreviewEntry,
  policyVersion: number,
  reasonCode: string,
): boolean {
  const now = catalog.nowIso()
  const inserted = catalog.run(
    `INSERT INTO archive_actions(space_id, business_date, session_id, action, status, reason_code,
       policy_version, binding_version, session_updated_at, last_real_activity_at, resolved_at,
       created_at, updated_at)
     VALUES (?, ?, ?, 'archive', 'skipped', ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(space_id, business_date, session_id, action) DO NOTHING`,
    spaceId, businessDate, candidate.sessionId, reasonCode, policyVersion, candidate.bindingVersion,
    candidate.sessionUpdatedAt, candidate.lastRealActivityAt, now, now, now,
  )
  return Number(inserted.changes) > 0
}

export function readbackAccepted(readback: unknown, sessionId: string): readback is NativeArchiveReadback {
  if (!isRecord(readback)) return false
  if (readback.state !== 'archived') return false
  if (readback.sessionId !== undefined && readback.sessionId !== sessionId) return false
  return true
}
