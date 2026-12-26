import type { WorkbenchCatalog } from './catalog.ts'
import {
  ArchiveError,
  isRecord,
  reasonFor,
  type ActionRow,
  type ArchivePreviewEntry,
  type ArchivePreviewInput,
  type ArchivePreviewResult,
  type ArchiveReason,
  type ArchiveSessionSnapshot,
  type AttemptRow,
  type EvaluationContext,
  type SessionRow,
} from './archive-model.ts'
import {
  archiveThreshold,
  assertArchiveTimeZone,
  assertRetentionDays,
  formatLocalDateTime,
  resolveArchiveBusinessDate,
} from './archive-time.ts'
import { assertSpace, tableExists } from './archive-store.ts'
import { readArchivePolicy } from './archive-policy.ts'

// Evidence evaluation and read-only preview.

function snapshotOf(row: SessionRow): ArchiveSessionSnapshot {
  return {
    spaceId: row.space_id,
    sessionId: row.session_id,
    useKind: row.use_kind,
    projectId: row.project_id,
    pageId: row.page_id,
    documentId: row.document_id,
    workspaceId: row.workspace_id,
    parentSessionId: row.parent_session_id,
    rootSessionId: row.root_session_id,
    bindingVersion: row.binding_version,
    verification: row.verification,
    status: row.status,
    updatedAt: row.updated_at,
  }
}

function bindingUse(bindingKey: string): string | null {
  try {
    const parsed: unknown = JSON.parse(bindingKey.replace(/^v1:/, ''))
    return Array.isArray(parsed) && typeof parsed[0] === 'string' ? parsed[0] : null
  } catch {
    return null
  }
}

function evidenceIsComplete(value: Record<string, unknown>): boolean {
  const requiredBooleans = [
    'concluded', 'pinned', 'legalHold', 'running', 'pendingApprovals', 'unfinishedChildren',
    'pendingDelivery', 'unverifiedAttachments', 'uniqueOutcomeOnlyInChat', 'stateKnown',
  ]
  for (const key of requiredBooleans) if (typeof value[key] !== 'boolean') return false
  if (!(value.lastRealActivityAt === null || typeof value.lastRealActivityAt === 'string')) return false
  if (value.archived !== undefined && typeof value.archived !== 'boolean') return false
  if (value.sessionId !== undefined && typeof value.sessionId !== 'string') return false
  if (value.projectIds !== undefined && (!Array.isArray(value.projectIds) || value.projectIds.some((id) => typeof id !== 'string'))) return false
  if (value.projectStates !== undefined) {
    if (!isRecord(value.projectStates)) return false
    for (const state of Object.values(value.projectStates)) {
      if (state !== 'clear' && state !== 'protected' && state !== 'unknown') return false
    }
  }
  return true
}

export function sameStringSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

export async function evaluateArchiveSession(ctx: EvaluationContext, row: SessionRow): Promise<ArchivePreviewEntry> {
  const reasons: ArchiveReason[] = []
  const add = (code: string): void => {
    if (!reasons.some((reason) => reason.code === code)) reasons.push(reasonFor(code))
  }
  const { catalog, spaceId } = ctx

  // Native/business verification of the session itself.
  if (row.verification === 'archived') add('SESSION_ARCHIVED')
  else if (row.verification !== 'verified') add(`SESSION_VERIFICATION_${row.verification.toUpperCase()}`)
  if (row.status === 'archived') add('SESSION_ARCHIVED')
  else if (row.status !== 'active') add('SESSION_STATUS_UNKNOWN')

  // Current leads and any active binding are protected.
  const bindings = catalog.all<{ binding_key: string }>(
    'SELECT binding_key FROM active_bindings WHERE space_id = ? AND session_id = ?',
    spaceId, row.session_id,
  )
  if (bindings.length > 0) {
    add('ACTIVE_BINDING')
    const leadUse = row.use_kind === 'space-lead' || row.use_kind === 'project-lead'
    const leadSlot = bindings.some((binding) => {
      const use = bindingUse(binding.binding_key)
      return use === 'space-lead' || use === 'project-lead'
    })
    if (leadUse || leadSlot) add('CURRENT_LEAD')
  }

  // Module-owned action ledger: already archived / unresolved / already tried today.
  if (tableExists(catalog, 'archive_actions')) {
    const actions = catalog.all<Pick<ActionRow, 'business_date' | 'status'>>(
      'SELECT business_date, status FROM archive_actions WHERE space_id = ? AND session_id = ?',
      spaceId, row.session_id,
    )
    if (actions.some((action) => action.status === 'confirmed')) add('ALREADY_ARCHIVED')
    if (actions.some((action) => action.status === 'pending' || action.status === 'submitted' || action.status === 'unknown')) {
      add('ARCHIVE_RESULT_UNKNOWN')
    }
    if (actions.some((action) => action.business_date === ctx.businessDate && (action.status === 'failed' || action.status === 'skipped'))) {
      add('ALREADY_PROCESSED_TODAY')
    }
  }

  // Unfinished child sessions.
  const children = catalog.all<{ status: string; verification: string }>(
    `SELECT status, verification FROM sessions
     WHERE space_id = ? AND session_id <> ? AND (parent_session_id = ? OR root_session_id = ?)`,
    spaceId, row.session_id, row.session_id, row.session_id,
  )
  if (children.some((child) => child.status !== 'archived' && child.verification !== 'archived')) add('UNFINISHED_CHILDREN')

  // Attempts and delivery steps already recorded in the catalog.
  const attempts = catalog.all<AttemptRow>(
    'SELECT attempt_id, status, project_id FROM attempts WHERE space_id = ? AND native_session_id = ?',
    spaceId, row.session_id,
  )
  for (const attempt of attempts) {
    if (attempt.status === 'accepted' || attempt.status === 'running' || attempt.status === 'waiting'
      || attempt.status === 'verifying' || attempt.status === 'saving') add('RUNNING')
    else if (attempt.status === 'delivering') add('PENDING_DELIVERY')
    else if (attempt.status === 'unknown') add('STATE_UNKNOWN')
  }
  const pendingDeliveries = catalog.all<{ attempt_id: string }>(
    `SELECT steps.attempt_id FROM attempt_steps AS steps
     JOIN attempts AS attempts ON attempts.space_id = steps.space_id AND attempts.attempt_id = steps.attempt_id
     WHERE attempts.space_id = ? AND attempts.native_session_id = ? AND steps.step = 'deliver'
       AND steps.status IN ('pending', 'unknown')`,
    spaceId, row.session_id,
  )
  if (pendingDeliveries.length > 0) add('PENDING_DELIVERY')

  const projectIds = new Set<string>()
  if (row.project_id !== null && row.project_id !== '') projectIds.add(row.project_id)
  for (const attempt of attempts) if (attempt.project_id !== null && attempt.project_id !== '') projectIds.add(attempt.project_id)

  // Last real activity: evidence plus any catalog activity linked to this session.
  const activityTimes: number[] = []
  const events = catalog.all<{ occurred_at: string }>(
    `SELECT occurred_at FROM activity_events
     WHERE space_id = ? AND (target_ref = ? OR attempt_id IN
       (SELECT attempt_id FROM attempts WHERE space_id = ? AND native_session_id = ?))`,
    spaceId, row.session_id, spaceId, row.session_id,
  )
  for (const event of events) {
    const parsed = Date.parse(event.occurred_at)
    if (Number.isFinite(parsed)) activityTimes.push(parsed)
  }

  // Injected evidence: missing, malformed or throwing means not verifiable.
  let evidence: unknown
  let evidenceThrew = false
  if (typeof ctx.readEvidence === 'function') {
    try {
      evidence = await ctx.readEvidence({
        spaceId,
        sessionId: row.session_id,
        projectIds: [...projectIds].sort(),
        session: snapshotOf(row),
      })
    } catch {
      evidenceThrew = true
    }
  }
  let evidenceUsable = false
  let evidenceTimestampInvalid = false
  if (evidenceThrew) {
    add('EVIDENCE_INVALID')
  } else if (evidence === null || evidence === undefined) {
    add('EVIDENCE_MISSING')
  } else if (!isRecord(evidence) || !evidenceIsComplete(evidence)) {
    add('EVIDENCE_INVALID')
  } else {
    evidenceUsable = true
    if (evidence.sessionId !== undefined && evidence.sessionId !== row.session_id) {
      evidenceUsable = false
      add('EVIDENCE_INVALID')
    }
    if (evidenceUsable) {
      if (evidence.stateKnown !== true) add('STATE_UNKNOWN')
      if (evidence.archived === true) add('ALREADY_ARCHIVED')
      if (evidence.concluded !== true) add('NOT_CONCLUDED')
      if (evidence.pinned === true) add('PINNED')
      if (evidence.legalHold === true) add('LEGAL_HOLD')
      if (evidence.running === true) add('RUNNING')
      if (evidence.pendingApprovals === true) add('PENDING_APPROVAL')
      if (evidence.unfinishedChildren === true) add('UNFINISHED_CHILDREN')
      if (evidence.pendingDelivery === true) add('PENDING_DELIVERY')
      if (evidence.unverifiedAttachments === true) add('UNVERIFIED_ATTACHMENT')
      if (evidence.uniqueOutcomeOnlyInChat === true) add('OUTCOME_ONLY_IN_CHAT')
      for (const id of evidence.projectIds as readonly string[] | undefined ?? []) {
        if (id !== '') projectIds.add(id)
      }
      if (evidence.lastRealActivityAt === null) {
        // Catalog activity may still supply the timestamp.
      } else if (typeof evidence.lastRealActivityAt === 'string') {
        const parsed = Date.parse(evidence.lastRealActivityAt)
        if (Number.isFinite(parsed)) activityTimes.push(parsed)
        else evidenceTimestampInvalid = true
      }
    }
  }
  if (evidenceTimestampInvalid) add('LAST_ACTIVITY_UNKNOWN')

  // Every referenced project must exist in this space and be explicitly clear.
  const sortedProjectIds = [...projectIds].sort()
  for (const projectId of sortedProjectIds) {
    const project = catalog.get<{ project_id: string }>(
      'SELECT project_id FROM projects WHERE space_id = ? AND project_id = ?',
      spaceId, projectId,
    )
    if (!project) add('PROJECT_REFERENCE_MISSING')
    if (evidenceUsable || evidenceThrew || (isRecord(evidence) && evidenceIsComplete(evidence))) {
      const state = isRecord(evidence) && isRecord(evidence.projectStates) ? evidence.projectStates[projectId] : undefined
      if (state === 'protected') add('PROJECT_PROTECTED')
      else if (state !== 'clear') add('PROJECT_STATE_UNKNOWN')
    }
  }

  let lastActivityIso: string | null = null
  if (activityTimes.length > 0) {
    const latest = Math.max(...activityTimes)
    lastActivityIso = new Date(latest).toISOString()
    if (latest > ctx.thresholdMs) add('NOT_OLD_ENOUGH')
  } else if (!evidenceTimestampInvalid) {
    add('LAST_ACTIVITY_UNKNOWN')
  }

  return {
    spaceId,
    sessionId: row.session_id,
    useKind: row.use_kind,
    projectIds: sortedProjectIds,
    bindingVersion: row.binding_version,
    sessionUpdatedAt: row.updated_at,
    verification: row.verification,
    status: row.status,
    lastRealActivityAt: lastActivityIso,
    eligible: reasons.length === 0,
    reasons,
  }
}

/** Read-only preview. Never creates tables, writes rows or registers a schedule. */
export async function previewArchive(catalog: WorkbenchCatalog, input: ArchivePreviewInput = {}): Promise<ArchivePreviewResult> {
  try {
    assertSpace(catalog, input.spaceId ?? catalog.spaceId)
    const stored = readArchivePolicy(catalog)
    const timeZone = input.timeZone ?? stored.timeZone
    if (timeZone === null || timeZone === undefined) {
      throw new ArchiveError('ARCHIVE_TIMEZONE_REQUIRED', '预览需要明确的空间时区')
    }
    assertArchiveTimeZone(timeZone)
    const retentionDays = input.retentionDays ?? stored.retentionDays
    assertRetentionDays(retentionDays)
    const now = new Date(catalog.nowIso())
    const threshold = archiveThreshold(now, retentionDays, timeZone)
    const businessDate = resolveArchiveBusinessDate(now, timeZone, stored.localTime)
    const ctx: EvaluationContext = {
      catalog,
      spaceId: catalog.spaceId,
      timeZone,
      retentionDays,
      thresholdMs: threshold.getTime(),
      businessDate,
      ...(input.readEvidence !== undefined ? { readEvidence: input.readEvidence } : {}),
    }
    const rows = catalog.all<SessionRow>('SELECT * FROM sessions WHERE space_id = ? ORDER BY session_id', catalog.spaceId)
    const seen = new Set<string>()
    const entries: ArchivePreviewEntry[] = []
    for (const row of rows) {
      // (space_id, session_id) is the primary key; dedupe defensively anyway.
      if (seen.has(row.session_id)) continue
      seen.add(row.session_id)
      entries.push(await evaluateArchiveSession(ctx, row))
    }
    const candidates = entries.filter((entry) => entry.eligible)
    const excluded = entries.filter((entry) => !entry.eligible)
    return {
      ok: true,
      spaceId: catalog.spaceId,
      timeZone,
      now: now.toISOString(),
      businessDate,
      retentionDays,
      threshold: threshold.toISOString(),
      thresholdLocal: formatLocalDateTime(threshold.getTime(), timeZone),
      total: entries.length,
      candidateCount: candidates.length,
      excludedCount: excluded.length,
      candidates,
      excluded,
      entries,
    }
  } catch (error) {
    if (error instanceof ArchiveError) return { ok: false, code: error.code, message: error.message }
    throw error
  }
}
