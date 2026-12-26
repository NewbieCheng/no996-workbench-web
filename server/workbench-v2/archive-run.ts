import type { WorkbenchCatalog } from './catalog.ts'
import {
  ARCHIVE_POLICY_SCOPE,
  ArchiveError,
  archiveIdempotencyKey,
  type ActionRow,
  type ArchiveNative,
  type ArchiveNativeRequest,
  type ArchiveNativeResult,
  type ArchiveReconcileItem,
  type ArchiveResultRef,
  type ArchiveRunItemResult,
  type ArchiveRunResult,
  type EvaluationContext,
  type NativeArchiveReadback,
  type ReadNativeArchiveState,
  type ReconcileArchiveInput,
  type ReconcileArchiveResult,
  type RunArchiveInput,
  type SessionRow,
} from './archive-model.ts'
import {
  archiveThreshold,
  assertArchiveTimeZone,
  assertRetentionDays,
  parseLocalTime,
  resolveArchiveBusinessDate,
} from './archive-time.ts'
import {
  assertSpace,
  nativeReasonCode,
  parseRefs,
  readbackAccepted,
  recordSkipped,
  serializeRefs,
  tableExists,
  updateAction,
} from './archive-store.ts'
import { readArchivePolicy } from './archive-policy.ts'
import { evaluateArchiveSession, previewArchive, sameStringSet } from './archive-preview.ts'

// Authorized archive execution: official callback only, never resend unknown.

async function confirmWithReader(
  input: ReadNativeArchiveState | undefined,
  spaceId: string,
  sessionId: string,
  businessDate: string,
  action: 'archive',
  refs: ArchiveResultRef,
): Promise<NativeArchiveReadback | null> {
  if (typeof input !== 'function') return null
  try {
    const readback = await input({ spaceId, sessionId, businessDate, action, ...(refs.archiveId ? { archiveId: refs.archiveId } : {}) })
    return readbackAccepted(readback, sessionId) ? readback : null
  } catch {
    return null
  }
}

/** Reconcile pending/submitted/unknown actions through read-only native status. Never resends. */
export async function reconcileArchive(
  catalog: WorkbenchCatalog,
  input: ReconcileArchiveInput = {},
): Promise<ReconcileArchiveResult> {
  const spaceId = catalog.spaceId
  try {
    assertSpace(catalog, input.spaceId ?? spaceId)
  } catch (error) {
    if (error instanceof ArchiveError) {
      return { ok: false, code: error.code, message: error.message, spaceId, checked: 0, confirmed: 0, unresolved: 0, items: [] }
    }
    throw error
  }
  if (!tableExists(catalog, 'archive_actions')) {
    return { ok: true, code: 'ARCHIVE_NOTHING_TO_RECONCILE', spaceId, checked: 0, confirmed: 0, unresolved: 0, items: [] }
  }
  const pending = catalog.all<ActionRow>(
    `SELECT * FROM archive_actions WHERE space_id = ? AND status IN ('pending', 'submitted', 'unknown')
     ORDER BY business_date, session_id`,
    spaceId,
  )
  const items: ArchiveReconcileItem[] = []
  if (typeof input.readNativeArchiveState !== 'function') {
    for (const row of pending) {
      items.push({
        sessionId: row.session_id,
        businessDate: row.business_date,
        previousStatus: row.status,
        status: row.status as ArchiveReconcileItem['status'],
        ...(row.reason_code ? { reasonCode: row.reason_code } : {}),
        ...parseRefs(row.result_ref),
      })
    }
    return {
      ok: true,
      code: 'ARCHIVE_RECONCILE_UNAVAILABLE',
      message: '未提供原生状态回读能力，保留待核对记录，不重发',
      spaceId,
      checked: 0,
      confirmed: 0,
      unresolved: pending.length,
      items,
    }
  }
  let checked = 0
  let confirmed = 0
  for (const row of pending) {
    checked++
    const previousRefs = parseRefs(row.result_ref)
    let readback: NativeArchiveReadback | null = null
    try {
      const result = await input.readNativeArchiveState({
        spaceId,
        sessionId: row.session_id,
        businessDate: row.business_date,
        action: 'archive',
        ...(previousRefs.archiveId ? { archiveId: previousRefs.archiveId } : {}),
      })
      readback = readbackAccepted(result, row.session_id) ? result : null
    } catch {
      readback = null
    }
    const now = catalog.nowIso()
    if (readback !== null) {
      const refs = serializeRefs(readback)
      catalog.run(
        `UPDATE archive_actions SET status = 'confirmed', reason_code = NULL, resolved_at = ?, result_ref = ?, updated_at = ?
         WHERE space_id = ? AND business_date = ? AND session_id = ? AND action = 'archive'
           AND status IN ('pending', 'submitted', 'unknown')`,
        now, refs, now, spaceId, row.business_date, row.session_id,
      )
      confirmed++
      items.push({
        sessionId: row.session_id,
        businessDate: row.business_date,
        previousStatus: row.status,
        status: 'confirmed',
        ...parseRefs(refs),
      })
    } else {
      const reasonCode = 'NATIVE_RECONCILE_UNVERIFIED'
      catalog.run(
        `UPDATE archive_actions SET status = 'unknown', reason_code = ?, updated_at = ?
         WHERE space_id = ? AND business_date = ? AND session_id = ? AND action = 'archive'
           AND status IN ('pending', 'submitted', 'unknown')`,
        reasonCode, now, spaceId, row.business_date, row.session_id,
      )
      items.push({
        sessionId: row.session_id,
        businessDate: row.business_date,
        previousStatus: row.status,
        status: 'unknown',
        reasonCode,
        ...previousRefs,
      })
    }
  }
  return {
    ok: true,
    code: 'ARCHIVE_RECONCILED',
    spaceId,
    checked,
    confirmed,
    unresolved: pending.length - confirmed,
    items,
  }
}

function emptyRunResult(spaceId: string, overrides: Partial<ArchiveRunResult> = {}): ArchiveRunResult {
  return {
    ok: false,
    code: 'ARCHIVE_NOT_RUN',
    spaceId,
    enabled: false,
    businessDate: null,
    submitted: 0,
    confirmed: 0,
    failed: 0,
    unknown: 0,
    skipped: 0,
    items: [],
    ...overrides,
  }
}

/**
 * Execute at most one authorized archive scan for the current due local
 * business date. The policy must already be enabled with explicit
 * confirmation. All native changes go through `input.archiveNative`.
 */
export async function runArchive(catalog: WorkbenchCatalog, input: RunArchiveInput = {}): Promise<ArchiveRunResult> {
  const spaceId = catalog.spaceId
  try {
    assertSpace(catalog, input.spaceId ?? spaceId)
  } catch (error) {
    if (error instanceof ArchiveError) return emptyRunResult(spaceId, { code: error.code, message: error.message })
    throw error
  }
  const policy = readArchivePolicy(catalog)
  if (!policy.enabled) {
    const reconciled = typeof input.readNativeArchiveState === 'function'
      ? await reconcileArchive(catalog, { spaceId, readNativeArchiveState: input.readNativeArchiveState })
      : undefined
    return emptyRunResult(spaceId, {
      code: 'ARCHIVE_POLICY_DISABLED',
      message: '归档策略默认关闭，未提交任何新归档',
      enabled: false,
      ...(reconciled ? { reconciled } : {}),
    })
  }
  let timeZone: string
  try {
    if (policy.scope !== ARCHIVE_POLICY_SCOPE || policy.cadence !== 'daily' || policy.timeZone === null) {
      throw new ArchiveError('ARCHIVE_POLICY_INVALID', '归档策略字段无效，已停止')
    }
    timeZone = policy.timeZone
    assertArchiveTimeZone(timeZone)
    assertRetentionDays(policy.retentionDays)
    parseLocalTime(policy.localTime)
  } catch (error) {
    if (error instanceof ArchiveError) return emptyRunResult(spaceId, { code: error.code, message: error.message, enabled: true })
    throw error
  }
  if (typeof input.archiveNative !== 'function') {
    return emptyRunResult(spaceId, {
      code: 'ARCHIVE_CAPABILITY_MISSING',
      message: '缺少官方原生归档回调，只提供手动预览与原生管理指引',
      enabled: true,
    })
  }
  if (typeof input.readEvidence !== 'function') {
    return emptyRunResult(spaceId, {
      code: 'ARCHIVE_EVIDENCE_UNAVAILABLE',
      message: '缺少交付与保护证据读取能力，不自动归档',
      enabled: true,
    })
  }
  const archiveNative = input.archiveNative
  const readEvidence = input.readEvidence
  const readNativeArchiveState = input.readNativeArchiveState
  const now = new Date(catalog.nowIso())
  let businessDate: string
  try {
    businessDate = resolveArchiveBusinessDate(now, timeZone, policy.localTime)
  } catch (error) {
    if (error instanceof ArchiveError) return emptyRunResult(spaceId, { code: error.code, message: error.message, enabled: true })
    throw error
  }

  // Claim the due business date atomically before any await. Concurrent or
  // restarted runs see the row and do not submit again.
  const claimed = catalog.transaction(() => {
    const existing = catalog.get<{ business_date: string }>(
      'SELECT business_date FROM archive_days WHERE space_id = ? AND business_date = ?',
      spaceId, businessDate,
    )
    if (existing) return false
    catalog.run(
      `INSERT INTO archive_days(space_id, business_date, time_zone, local_time, policy_version, claimed_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      spaceId, businessDate, timeZone, policy.localTime, policy.policyVersion, now.toISOString(),
    )
    return true
  })
  if (!claimed) {
    const reconciled = typeof readNativeArchiveState === 'function'
      ? await reconcileArchive(catalog, { spaceId, readNativeArchiveState })
      : undefined
    return emptyRunResult(spaceId, {
      ok: true,
      code: 'ARCHIVE_ALREADY_RAN_FOR_DAY',
      message: '本业务日已触发过整理，不重复执行',
      enabled: true,
      businessDate,
      ...(reconciled ? { reconciled } : {}),
    })
  }

  const threshold = archiveThreshold(now, policy.retentionDays, timeZone)
  const ctx: EvaluationContext = {
    catalog,
    spaceId,
    timeZone,
    retentionDays: policy.retentionDays,
    thresholdMs: threshold.getTime(),
    businessDate,
    readEvidence,
  }
  const preview = await previewArchive(catalog, {
    spaceId,
    timeZone,
    retentionDays: policy.retentionDays,
    readEvidence,
  })
  if (!preview.ok) {
    return emptyRunResult(spaceId, { code: preview.code, message: preview.message, enabled: true, businessDate })
  }

  const items: ArchiveRunItemResult[] = []
  let submitted = 0
  let confirmed = 0
  let failed = 0
  let unknown = 0
  let skipped = 0
  let stopped = false

  for (const candidate of preview.candidates) {
    const latestPolicy = readArchivePolicy(catalog)
    if (!latestPolicy.enabled || latestPolicy.scope !== ARCHIVE_POLICY_SCOPE) {
      stopped = true
      break
    }

    // Re-read the session and all 22 protections immediately before submitting.
    const row = catalog.get<SessionRow>('SELECT * FROM sessions WHERE space_id = ? AND session_id = ?', spaceId, candidate.sessionId)
    if (!row) {
      const inserted = recordSkipped(catalog, spaceId, businessDate, candidate, policy.policyVersion, 'SESSION_MISSING')
      if (inserted) {
        skipped++
        items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'skipped', reasonCode: 'SESSION_MISSING' })
      } else {
        items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'already-processed', reasonCode: 'ALREADY_PROCESSED_TODAY' })
      }
      continue
    }
    const fresh = await evaluateArchiveSession(ctx, row)
    const snapshotChanged = fresh.bindingVersion !== candidate.bindingVersion
      || fresh.sessionUpdatedAt !== candidate.sessionUpdatedAt
      || fresh.lastRealActivityAt !== candidate.lastRealActivityAt
      || !sameStringSet(fresh.projectIds, candidate.projectIds)
    if (!fresh.eligible || snapshotChanged) {
      const reasonCode = !fresh.eligible
        ? `RECHECK_${fresh.reasons[0]?.code ?? 'EXCLUDED'}`
        : 'RECHECK_SNAPSHOT_CHANGED'
      const inserted = recordSkipped(catalog, spaceId, businessDate, candidate, policy.policyVersion, reasonCode)
      if (inserted) {
        skipped++
        items.push({
          sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'skipped', reasonCode,
          ...(fresh.reasons.length > 0 ? { reasons: fresh.reasons } : {}),
        })
      } else {
        items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'already-processed', reasonCode: 'ALREADY_PROCESSED_TODAY' })
      }
      continue
    }

    // Never resend while a previous submission's result is unresolved, and
    // never archive again after a confirmed archive.
    const unresolved = catalog.get<{ business_date: string; status: string }>(
      `SELECT business_date, status FROM archive_actions
       WHERE space_id = ? AND session_id = ? AND status IN ('pending', 'submitted', 'unknown')
       ORDER BY business_date LIMIT 1`,
      spaceId, candidate.sessionId,
    )
    const alreadyConfirmed = catalog.get<{ business_date: string }>(
      "SELECT business_date FROM archive_actions WHERE space_id = ? AND session_id = ? AND status = 'confirmed' LIMIT 1",
      spaceId, candidate.sessionId,
    )
    if (unresolved !== undefined || alreadyConfirmed !== undefined) {
      const reasonCode = unresolved !== undefined ? 'PREVIOUS_RESULT_UNKNOWN' : 'ALREADY_ARCHIVED'
      const inserted = recordSkipped(catalog, spaceId, businessDate, candidate, policy.policyVersion, reasonCode)
      if (inserted) {
        skipped++
        items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'skipped', reasonCode })
      } else {
        items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'already-processed', reasonCode: 'ALREADY_PROCESSED_TODAY' })
      }
      continue
    }

    // Atomic per-object execution claim. Same business date + session + action
    // can be claimed at most once across concurrency, restarts and windows.
    const claim = catalog.run(
      `INSERT INTO archive_actions(space_id, business_date, session_id, action, status, policy_version,
         binding_version, session_updated_at, last_real_activity_at, created_at, updated_at)
       VALUES (?, ?, ?, 'archive', 'pending', ?, ?, ?, ?, ?, ?)
       ON CONFLICT(space_id, business_date, session_id, action) DO NOTHING`,
      spaceId, businessDate, candidate.sessionId, latestPolicy.policyVersion, candidate.bindingVersion,
      candidate.sessionUpdatedAt, candidate.lastRealActivityAt, catalog.nowIso(), catalog.nowIso(),
    )
    if (Number(claim.changes) === 0) {
      items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'already-processed', reasonCode: 'ALREADY_PROCESSED_TODAY' })
      continue
    }

    // Final switch check after claiming, immediately before touching native.
    const beforeSubmit = readArchivePolicy(catalog)
    if (!beforeSubmit.enabled || beforeSubmit.scope !== ARCHIVE_POLICY_SCOPE) {
      updateAction(catalog, spaceId, businessDate, candidate.sessionId, 'skipped', 'POLICY_DISABLED', catalog.nowIso(), null)
      skipped++
      items.push({ sessionId: candidate.sessionId, businessDate, action: 'archive', status: 'skipped', reasonCode: 'POLICY_DISABLED' })
      stopped = true
      break
    }

    const submittedAt = catalog.nowIso()
    catalog.run(
      `UPDATE archive_actions SET status = 'submitted', submitted_at = ?, updated_at = ?
       WHERE space_id = ? AND business_date = ? AND session_id = ? AND action = 'archive' AND status = 'pending'`,
      submittedAt, submittedAt, spaceId, businessDate, candidate.sessionId,
    )
    submitted++

    const request: ArchiveNativeRequest = {
      spaceId,
      sessionId: candidate.sessionId,
      businessDate,
      action: 'archive',
      idempotencyKey: archiveIdempotencyKey(spaceId, businessDate, candidate.sessionId),
      expectedBindingVersion: candidate.bindingVersion,
      expectedSessionUpdatedAt: candidate.sessionUpdatedAt,
      policyVersion: beforeSubmit.policyVersion,
    }
    let nativeResult: ArchiveNativeResult | null = null
    let threw = false
    try {
      nativeResult = await archiveNative(request)
    } catch {
      threw = true
    }

    const result = !threw && nativeResult !== null && typeof nativeResult === 'object' ? nativeResult : null
    let finalStatus: 'confirmed' | 'failed' | 'unknown' = 'unknown'
    let reasonCode: string | null = null
    let readback: NativeArchiveReadback | null = null
    if (result !== null && result.outcome === 'archived') {
      if (readbackAccepted(result.readback, candidate.sessionId)) {
        finalStatus = 'confirmed'
        readback = result.readback
      } else {
        reasonCode = 'READBACK_UNVERIFIED'
      }
    } else if (result !== null && (result.outcome === 'not-submitted' || result.outcome === 'rejected')) {
      finalStatus = 'failed'
      reasonCode = nativeReasonCode(result.outcome === 'rejected' ? 'NATIVE_REJECTED' : 'NATIVE_NOT_SUBMITTED', result.reason)
    } else {
      reasonCode = threw ? 'NATIVE_CALL_THREW' : result !== null && result.outcome === 'unknown'
        ? nativeReasonCode('NATIVE_RESULT_UNKNOWN', result.reason)
        : 'NATIVE_RESULT_INVALID'
    }

    // After an unknown result, first reconcile through read-only native state;
    // never resend the archive call.
    if (finalStatus === 'unknown' && typeof readNativeArchiveState === 'function') {
      const reconciled = await confirmWithReader(
        readNativeArchiveState, spaceId, candidate.sessionId, businessDate, 'archive', parseRefs(serializeRefs(result?.outcome === 'archived' ? result.readback : undefined)),
      )
      if (reconciled !== null) {
        finalStatus = 'confirmed'
        reasonCode = null
        readback = reconciled
      }
    }

    const refs = serializeRefs(readback ?? undefined)
    const resolvedAt = finalStatus === 'confirmed' || finalStatus === 'failed' ? catalog.nowIso() : null
    updateAction(catalog, spaceId, businessDate, candidate.sessionId, finalStatus, reasonCode, resolvedAt, refs)
    if (finalStatus === 'confirmed') confirmed++
    else if (finalStatus === 'failed') failed++
    else unknown++
    const parsedRefs = parseRefs(refs)
    items.push({
      sessionId: candidate.sessionId,
      businessDate,
      action: 'archive',
      status: finalStatus,
      ...(reasonCode ? { reasonCode } : {}),
      ...parsedRefs,
    })
  }

  const afterPolicy = readArchivePolicy(catalog)
  return {
    ok: true,
    code: stopped ? 'ARCHIVE_STOPPED_POLICY_DISABLED' : 'ARCHIVE_RUN_COMPLETED',
    message: stopped ? '策略在提交前被关闭，停止新的提交' : '本业务日整理已结束',
    spaceId,
    enabled: afterPolicy.enabled,
    businessDate,
    submitted,
    confirmed,
    failed,
    unknown,
    skipped,
    items,
  }
}
