import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import {
  archiveIdempotencyKey,
  archiveThreshold,
  disableArchivePolicy,
  enableArchivePolicy,
  previewArchive,
  readArchivePolicy,
  reconcileArchive,
  resolveArchiveBusinessDate,
  runArchive,
  type ArchiveNative,
  type ArchiveNativeRequest,
  type ArchivePolicyConfirmation,
  type ArchiveSessionEvidence,
  type ReadArchiveEvidence,
  type ReadNativeArchiveState,
} from '../../../server/workbench-v2/archive.ts'

const SPACE = 'space-a'
// 2026-12-25 03:00:00 Asia/Shanghai
const SHANGHAI_NOW = '2026-12-24T19:00:00.000Z'
// 2026-11-25 03:00:00 Asia/Shanghai, 30 Shanghai calendar days earlier
const SHANGHAI_THRESHOLD = '2026-11-24T19:00:00.000Z'

function tempRoot(): string {
  return mkdtempSync(join(tmpdir(), 'no996-archive-'))
}

function cleanup(root: string, getCatalog: () => WorkbenchCatalog | null): void {
  try { getCatalog()?.close() } catch { /* already closed */ }
  rmSync(root, { recursive: true, force: true })
}

function openTestCatalog(root: string, clock: { now: string }): WorkbenchCatalog {
  return openCatalog({ businessRoot: root, spaceId: SPACE, now: () => new Date(clock.now) })
}

function seedProject(catalog: WorkbenchCatalog, projectId: string): void {
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'active', 'fixture', ?, ?)`,
    projectId, SPACE, projectId, projectId, catalog.nowIso(), catalog.nowIso(),
  )
}

interface SeedSessionOptions {
  readonly useKind?: 'space-lead' | 'project-lead' | 'member' | 'page-run' | 'ordinary'
  readonly projectId?: string | null
  readonly verification?: 'verified' | 'pending' | 'missing' | 'archived' | 'denied' | 'offline' | 'unknown'
  readonly status?: string
  readonly parentSessionId?: string | null
  readonly rootSessionId?: string | null
  readonly bindingVersion?: number
  readonly updatedAt?: string
}

function seedSession(catalog: WorkbenchCatalog, sessionId: string, options: SeedSessionOptions = {}): void {
  catalog.run(
    `INSERT INTO sessions(space_id, session_id, use_kind, project_id, parent_session_id, root_session_id,
       source, binding_version, verification, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'fixture', ?, ?, ?, ?, ?)`,
    SPACE, sessionId, options.useKind ?? 'member', options.projectId === undefined ? 'proj-a' : options.projectId,
    options.parentSessionId ?? null, options.rootSessionId ?? null, options.bindingVersion ?? 1,
    options.verification ?? 'verified', options.status ?? 'active',
    catalog.nowIso(), options.updatedAt ?? catalog.nowIso(),
  )
}

function baseEvidence(sessionId: string, patch: Partial<ArchiveSessionEvidence> = {}): ArchiveSessionEvidence {
  return {
    sessionId,
    projectIds: [],
    projectStates: { 'proj-a': 'clear', 'proj-b': 'clear' },
    lastRealActivityAt: SHANGHAI_THRESHOLD,
    concluded: true,
    pinned: false,
    legalHold: false,
    running: false,
    pendingApprovals: false,
    unfinishedChildren: false,
    pendingDelivery: false,
    unverifiedAttachments: false,
    uniqueOutcomeOnlyInChat: false,
    stateKnown: true,
    archived: false,
    ...patch,
  }
}

function mapReader(evidence: Readonly<Record<string, ArchiveSessionEvidence>>): ReadArchiveEvidence {
  return (query) => evidence[query.sessionId] ?? null
}

function confirmation(
  overrides: Partial<ArchivePolicyConfirmation> = {},
): ArchivePolicyConfirmation {
  return {
    confirmed: true,
    confirmedBy: 'fixture-user',
    spaceId: SPACE,
    timeZone: 'Asia/Shanghai',
    localTime: '03:00',
    cadence: 'daily',
    retentionDays: 30,
    scope: 'archive-only',
    ...overrides,
  }
}

function enable(catalog: WorkbenchCatalog, retentionDays = 30, timeZone = 'Asia/Shanghai') {
  return enableArchivePolicy(catalog, {
    spaceId: SPACE,
    timeZone,
    localTime: '03:00',
    cadence: 'daily',
    retentionDays,
    scope: 'archive-only',
    confirmation: confirmation({ timeZone, retentionDays }),
    capabilities: {
      nativeArchive: true,
      nativeRestore: true,
      nativeReadback: true,
      officialTrigger: true,
      permissions: true,
    },
  })
}

function tableNames(catalog: WorkbenchCatalog): string[] {
  return catalog.all<{ name: string }>("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").map((row) => row.name)
}

function rowCounts(catalog: WorkbenchCatalog): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const name of tableNames(catalog)) {
    const row = catalog.get<{ count: number }>(`SELECT COUNT(*) AS count FROM "${name.replaceAll('"', '""')}"`)
    counts[name] = Number(row?.count ?? 0)
  }
  return counts
}

function databaseDigest(root: string): string {
  const hash = createHash('sha256')
  for (const name of ['catalog.sqlite', 'catalog.sqlite-wal']) {
    const file = join(root, 'projects', name)
    hash.update(`${name}:${existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : 'missing'}\n`)
  }
  return hash.digest('hex')
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((ok, fail) => { resolve = ok; reject = fail })
  return { promise, resolve, reject }
}

test('space-local calendar rollback converts to UTC correctly across DST and catch-up due dates', () => {
  const shanghaiNow = new Date(SHANGHAI_NOW)
  assert.equal(archiveThreshold(shanghaiNow, 30, 'Asia/Shanghai').toISOString(), SHANGHAI_THRESHOLD)
  assert.equal(archiveThreshold(shanghaiNow, 29, 'Asia/Shanghai').toISOString(), '2026-11-25T19:00:00.000Z')
  assert.equal(archiveThreshold(shanghaiNow, 31, 'Asia/Shanghai').toISOString(), '2026-11-23T19:00:00.000Z')

  // 2026-11-30 03:00 EST (UTC-5) minus 30 days = 2026-10-31 03:00 EDT (UTC-4).
  assert.equal(
    archiveThreshold(new Date('2026-11-30T08:00:00.000Z'), 30, 'America/New_York').toISOString(),
    '2026-10-31T07:00:00.000Z',
  )
  // 2026-04-01 03:00 EDT (UTC-4) minus 30 days = 2026-03-02 03:00 EST (UTC-5).
  assert.equal(
    archiveThreshold(new Date('2026-04-01T07:00:00.000Z'), 30, 'America/New_York').toISOString(),
    '2026-03-02T08:00:00.000Z',
  )

  // Before local 03:00 the previous business date is due; at 03:00 today is due.
  assert.equal(resolveArchiveBusinessDate(new Date('2026-12-24T18:59:00.000Z'), 'Asia/Shanghai', '03:00'), '2026-12-24')
  assert.equal(resolveArchiveBusinessDate(shanghaiNow, 'Asia/Shanghai', '03:00'), '2026-12-25')
  // First online trigger after several missed days only catches up the latest due date.
  assert.equal(resolveArchiveBusinessDate(new Date('2026-12-30T18:30:00.000Z'), 'Asia/Shanghai', '03:00'), '2026-12-30')
  assert.throws(() => archiveThreshold(shanghaiNow, 30, 'Not/AZone'), /时区/)
})

test('DST boundary in New York includes exact threshold and excludes one millisecond later', async (t) => {
  const root = tempRoot()
  const clock = { now: '2026-11-30T08:00:00.000Z' } // 03:00 EST
  const catalog = openTestCatalog(root, clock)
  t.after(() => cleanup(root, () => catalog))
  seedProject(catalog, 'proj-a')
  seedSession(catalog, 's-boundary')
  seedSession(catalog, 's-late')
  const evidence: Record<string, ArchiveSessionEvidence> = {
    's-boundary': baseEvidence('s-boundary', { lastRealActivityAt: '2026-10-31T07:00:00.000Z' }),
    's-late': baseEvidence('s-late', { lastRealActivityAt: '2026-10-31T07:00:00.001Z' }),
  }
  const preview = await previewArchive(catalog, { timeZone: 'America/New_York', readEvidence: mapReader(evidence) })
  assert.equal(preview.ok, true)
  if (!preview.ok) return
  assert.equal(preview.threshold, '2026-10-31T07:00:00.000Z')
  assert.deepEqual(preview.candidates.map((entry) => entry.sessionId), ['s-boundary'])
  assert.ok(preview.excluded.find((entry) => entry.sessionId === 's-late')?.reasons.some((reason) => reason.code === 'NOT_OLD_ENOUGH'))
})

test('preview lists only fully old, concluded, evidence-complete unprotected sessions and writes nothing', async (t) => {
  const root = tempRoot()
  const clock = { now: SHANGHAI_NOW }
  const catalog = openTestCatalog(root, clock)
  t.after(() => cleanup(root, () => catalog))
  seedProject(catalog, 'proj-a')
  seedProject(catalog, 'proj-b')

  const ids = [
    's-exact', 's-earlier', 's-29d', 's-late', 's-bound', 's-pinned', 's-legal', 's-running',
    's-approval', 's-child', 's-child-catalog', 's-parent', 's-delivery', 's-attachment', 's-chat', 's-unknown',
    's-missing-evidence', 's-not-concluded', 's-archived', 's-multi', 's-project-unknown', 's-no-activity',
    's-invalid-activity', 's-attempt-running',
  ]
  for (const id of ids) seedSession(catalog, id)
  seedSession(catalog, 's-parent-child', { parentSessionId: 's-parent', rootSessionId: 's-parent' })
  seedSession(catalog, 's-lead', { useKind: 'space-lead' })

  catalog.run(
    `INSERT INTO active_bindings(space_id, binding_key, session_id, binding_version, updated_at)
     VALUES (?, ?, ?, 1, ?)`,
    SPACE, 'v1:["space-lead",null,null,null]', 's-lead', catalog.nowIso(),
  )
  catalog.run(
    `INSERT INTO active_bindings(space_id, binding_key, session_id, binding_version, updated_at)
     VALUES (?, ?, ?, 1, ?)`,
    SPACE, 'v1:["member","proj-a",null,null]', 's-bound', catalog.nowIso(),
  )
  catalog.run(
    `INSERT INTO attempts(attempt_id, space_id, request_id, fingerprint, project_id, action_id, input_json,
       status, native_session_id, created_at, updated_at)
     VALUES (?, ?, ?, 'fp', 'proj-a', 'archive-test', '{}', 'running', ?, ?, ?)`,
    'attempt-running', SPACE, 'req-running', 's-attempt-running', catalog.nowIso(), catalog.nowIso(),
  )

  const evidence: Record<string, ArchiveSessionEvidence> = {
    's-exact': baseEvidence('s-exact'),
    's-earlier': baseEvidence('s-earlier', { lastRealActivityAt: '2026-11-23T19:00:00.000Z' }),
    's-29d': baseEvidence('s-29d', { lastRealActivityAt: '2026-11-25T19:00:00.000Z' }),
    's-late': baseEvidence('s-late', { lastRealActivityAt: '2026-11-24T19:00:01.000Z' }),
    's-lead': baseEvidence('s-lead'),
    's-bound': baseEvidence('s-bound'),
    's-pinned': baseEvidence('s-pinned', { pinned: true }),
    's-legal': baseEvidence('s-legal', { legalHold: true }),
    's-running': baseEvidence('s-running', { running: true }),
    's-approval': baseEvidence('s-approval', { pendingApprovals: true }),
    's-child': baseEvidence('s-child', { unfinishedChildren: true }),
    's-child-catalog': baseEvidence('s-child-catalog', { concluded: false }),
    's-parent': baseEvidence('s-parent'),
    's-parent-child': baseEvidence('s-parent-child', { concluded: false }),
    's-delivery': baseEvidence('s-delivery', { pendingDelivery: true }),
    's-attachment': baseEvidence('s-attachment', { unverifiedAttachments: true }),
    's-chat': baseEvidence('s-chat', { uniqueOutcomeOnlyInChat: true }),
    's-unknown': baseEvidence('s-unknown', { stateKnown: false }),
    's-not-concluded': baseEvidence('s-not-concluded', { concluded: false }),
    's-archived': baseEvidence('s-archived'),
    's-multi': baseEvidence('s-multi', { projectIds: ['proj-b'], projectStates: { 'proj-a': 'clear', 'proj-b': 'protected' } }),
    's-project-unknown': baseEvidence('s-project-unknown', { projectStates: { 'proj-a': 'unknown', 'proj-b': 'clear' } }),
    's-no-activity': baseEvidence('s-no-activity', { lastRealActivityAt: null }),
    's-invalid-activity': baseEvidence('s-invalid-activity', { lastRealActivityAt: 'not-a-date' }),
    's-attempt-running': baseEvidence('s-attempt-running'),
    // s-missing-evidence intentionally absent
  }
  catalog.run("UPDATE sessions SET verification = 'archived' WHERE space_id = ? AND session_id = 's-archived'", SPACE)

  const beforeTables = tableNames(catalog)
  const beforeCounts = rowCounts(catalog)
  const beforeDigest = databaseDigest(root)
  assert.equal(beforeTables.some((name) => name.startsWith('archive_')), false)
  assert.equal(readArchivePolicy(catalog).enabled, false)
  assert.equal(tableNames(catalog).some((name) => name.startsWith('archive_')), false)

  const input = { timeZone: 'Asia/Shanghai', retentionDays: 30, readEvidence: mapReader(evidence) }
  const first = await previewArchive(catalog, input)
  const second = await previewArchive(catalog, input)
  assert.equal(first.ok, true)
  if (!first.ok) return
  assert.deepEqual(first, second)
  assert.equal(first.threshold, SHANGHAI_THRESHOLD)
  assert.equal(first.timeZone, 'Asia/Shanghai')
  assert.equal(first.businessDate, '2026-12-25')
  assert.deepEqual(first.candidates.map((entry) => entry.sessionId), ['s-earlier', 's-exact'])
  assert.equal(first.total, 26)
  assert.equal(first.candidateCount, 2)
  assert.equal(first.excludedCount, 24)

  const reasonsOf = (id: string): string[] => first.excluded.find((entry) => entry.sessionId === id)?.reasons.map((reason) => reason.code) ?? []
  assert.deepEqual(reasonsOf('s-29d'), ['NOT_OLD_ENOUGH'])
  assert.deepEqual(reasonsOf('s-late'), ['NOT_OLD_ENOUGH'])
  assert.ok(reasonsOf('s-lead').includes('CURRENT_LEAD'))
  assert.ok(reasonsOf('s-lead').includes('ACTIVE_BINDING'))
  assert.deepEqual(reasonsOf('s-bound'), ['ACTIVE_BINDING'])
  assert.deepEqual(reasonsOf('s-pinned'), ['PINNED'])
  assert.deepEqual(reasonsOf('s-legal'), ['LEGAL_HOLD'])
  assert.deepEqual(reasonsOf('s-running'), ['RUNNING'])
  assert.deepEqual(reasonsOf('s-approval'), ['PENDING_APPROVAL'])
  assert.deepEqual(reasonsOf('s-child'), ['UNFINISHED_CHILDREN'])
  assert.deepEqual(reasonsOf('s-delivery'), ['PENDING_DELIVERY'])
  assert.deepEqual(reasonsOf('s-attachment'), ['UNVERIFIED_ATTACHMENT'])
  assert.deepEqual(reasonsOf('s-chat'), ['OUTCOME_ONLY_IN_CHAT'])
  assert.deepEqual(reasonsOf('s-unknown'), ['STATE_UNKNOWN'])
  assert.ok(reasonsOf('s-missing-evidence').includes('EVIDENCE_MISSING'))
  assert.deepEqual(reasonsOf('s-not-concluded'), ['NOT_CONCLUDED'])
  assert.ok(reasonsOf('s-archived').includes('SESSION_ARCHIVED'))
  assert.ok(reasonsOf('s-multi').includes('PROJECT_PROTECTED'))
  assert.ok(reasonsOf('s-project-unknown').includes('PROJECT_STATE_UNKNOWN'))
  assert.deepEqual(reasonsOf('s-no-activity'), ['LAST_ACTIVITY_UNKNOWN'])
  assert.deepEqual(reasonsOf('s-invalid-activity'), ['LAST_ACTIVITY_UNKNOWN'])
  assert.deepEqual(reasonsOf('s-attempt-running'), ['RUNNING'])
  assert.ok(reasonsOf('s-parent').includes('UNFINISHED_CHILDREN'))

  // Two previews: no archive tables, no row changes, no catalog/WAL bytes changed.
  assert.deepEqual(tableNames(catalog), beforeTables)
  assert.deepEqual(rowCounts(catalog), beforeCounts)
  assert.equal(databaseDigest(root), beforeDigest)
})

test('policy is closed by default and enabling requires matching explicit confirmation and capabilities', async (t) => {
  const root = tempRoot()
  const clock = { now: SHANGHAI_NOW }
  const catalog = openTestCatalog(root, clock)
  t.after(() => cleanup(root, () => catalog))
  seedProject(catalog, 'proj-a')
  seedSession(catalog, 's-one')
  const evidence = mapReader({ 's-one': baseEvidence('s-one') })
  let nativeCalls = 0
  const archiveNative: ArchiveNative = () => {
    nativeCalls++
    return { outcome: 'archived', readback: { state: 'archived', archiveId: 'arc', restoreRef: 'restore:arc' } }
  }

  const initial = readArchivePolicy(catalog)
  assert.equal(initial.enabled, false)
  assert.equal(initial.policyVersion, 0)
  assert.equal(tableNames(catalog).some((name) => name.startsWith('archive_')), false)

  const preview = await previewArchive(catalog, { timeZone: 'Asia/Shanghai', readEvidence: evidence })
  assert.equal(preview.ok, true)
  if (preview.ok) assert.deepEqual(preview.candidates.map((entry) => entry.sessionId), ['s-one'])

  const closedRun = await runArchive(catalog, { readEvidence: evidence, archiveNative })
  assert.equal(closedRun.ok, false)
  assert.equal(closedRun.code, 'ARCHIVE_POLICY_DISABLED')
  assert.equal(closedRun.submitted, 0)
  assert.equal(nativeCalls, 0)
  assert.equal(tableNames(catalog).some((name) => name.startsWith('archive_')), false)

  const noConfirmation = enableArchivePolicy(catalog, {
    spaceId: SPACE, timeZone: 'Asia/Shanghai', retentionDays: 30, scope: 'archive-only',
  })
  assert.equal(noConfirmation.ok, false)
  if (!noConfirmation.ok) assert.equal(noConfirmation.code, 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')

  const mismatch = enableArchivePolicy(catalog, {
    spaceId: SPACE, timeZone: 'Asia/Shanghai', retentionDays: 30, scope: 'archive-only',
    confirmation: confirmation({ retentionDays: 31 }),
  })
  assert.equal(mismatch.ok, false)
  if (!mismatch.ok) assert.equal(mismatch.code, 'ARCHIVE_POLICY_CONFIRMATION_MISMATCH')

  const badScope = enableArchivePolicy(catalog, {
    spaceId: SPACE, timeZone: 'Asia/Shanghai', retentionDays: 30, scope: 'archive-and-delete' as 'archive-only',
    confirmation: confirmation(),
  })
  assert.equal(badScope.ok, false)
  if (!badScope.ok) assert.equal(badScope.code, 'ARCHIVE_SCOPE_UNSUPPORTED')

  const missingCapability = enableArchivePolicy(catalog, {
    spaceId: SPACE, timeZone: 'Asia/Shanghai', retentionDays: 30, scope: 'archive-only',
    confirmation: confirmation(),
    capabilities: { nativeArchive: true, nativeRestore: false, nativeReadback: true, officialTrigger: true, permissions: true },
  })
  assert.equal(missingCapability.ok, false)
  if (!missingCapability.ok) assert.equal(missingCapability.code, 'ARCHIVE_CAPABILITY_MISSING')

  const enabled = enable(catalog)
  assert.equal(enabled.ok, true)
  if (!enabled.ok) return
  assert.equal(enabled.policy.enabled, true)
  assert.equal(enabled.policy.policyVersion, 1)
  assert.equal(enabled.policy.confirmedBy, 'fixture-user')
  assert.equal(enabled.policy.timeZone, 'Asia/Shanghai')
  assert.equal(enabled.policy.retentionDays, 30)
  assert.equal(enabled.policy.scope, 'archive-only')
  const tables = tableNames(catalog).filter((name) => name.startsWith('archive_'))
  assert.deepEqual(tables, ['archive_actions', 'archive_days', 'archive_policy'])

  const disabled = disableArchivePolicy(catalog)
  assert.equal(disabled.ok, true)
  if (disabled.ok) {
    assert.equal(disabled.policy.enabled, false)
    assert.equal(disabled.policy.policyVersion, 2)
  }
  const reEnabled = enable(catalog, 45)
  assert.equal(reEnabled.ok, true)
  if (reEnabled.ok) {
    assert.equal(reEnabled.policy.enabled, true)
    assert.equal(reEnabled.policy.policyVersion, 3)
    assert.equal(reEnabled.policy.retentionDays, 45)
  }
  const noNative = await runArchive(catalog, { readEvidence: evidence })
  assert.equal(noNative.ok, false)
  assert.equal(noNative.code, 'ARCHIVE_CAPABILITY_MISSING')
  assert.equal(nativeCalls, 0)
  const noEvidence = await runArchive(catalog, { archiveNative })
  assert.equal(noEvidence.ok, false)
  assert.equal(noEvidence.code, 'ARCHIVE_EVIDENCE_UNAVAILABLE')
  assert.equal(nativeCalls, 0)
  assert.equal(catalog.all('SELECT * FROM archive_days').length, 0)
})

test('authorized run archives once, skips re-activated items, never resends unknown, and stops when disabled', async (t) => {
  const root = tempRoot()
  const clock = { now: SHANGHAI_NOW }
  let catalog = openTestCatalog(root, clock)
  t.after(() => cleanup(root, () => catalog))
  seedProject(catalog, 'proj-a')
  for (const id of ['s-active', 's-already-active', 's-good', 's-rejected', 's-unknown-result']) seedSession(catalog, id)
  const enabled = enable(catalog)
  assert.equal(enabled.ok, true)

  let activeEvidenceCalls = 0
  const evidence: Record<string, ArchiveSessionEvidence> = {
    's-active': baseEvidence('s-active'),
    's-already-active': baseEvidence('s-already-active', { running: true }),
    's-good': baseEvidence('s-good'),
    's-rejected': baseEvidence('s-rejected'),
    's-unknown-result': baseEvidence('s-unknown-result'),
  }
  const readEvidence: ReadArchiveEvidence = (query) => {
    const value = evidence[query.sessionId]
    if (value === undefined) return null
    if (query.sessionId === 's-active') {
      activeEvidenceCalls++
      // Call 1 is the test preview, call 2 the run scan, call 3 the pre-submit
      // recheck: only the recheck sees the item become active.
      if (activeEvidenceCalls === 3) return { ...value, running: true }
    }
    return value
  }
  const calls: ArchiveNativeRequest[] = []
  const archiveNative: ArchiveNative = async (request) => {
    calls.push(request)
    if (request.sessionId === 's-unknown-result') throw new Error('simulated connection lost after submit')
    if (request.sessionId === 's-rejected') return { outcome: 'rejected', reason: 'not-supported' }
    return {
      outcome: 'archived',
      readback: {
        state: 'archived',
        sessionId: request.sessionId,
        archiveId: `arc-${request.sessionId}`,
        archivedAt: catalog.nowIso(),
        restoreRef: `restore:${request.sessionId}`,
      },
    }
  }
  let allowReconcile = false
  const readNativeArchiveState: ReadNativeArchiveState = async (request) => {
    if (allowReconcile && request.sessionId === 's-unknown-result') {
      return { state: 'archived', sessionId: request.sessionId, archiveId: 'arc-reconciled', archivedAt: catalog.nowIso(), restoreRef: 'restore:s-unknown-result' }
    }
    return { state: 'unknown', sessionId: request.sessionId }
  }

  const beforePreview = await previewArchive(catalog, { timeZone: 'Asia/Shanghai', readEvidence })
  assert.equal(beforePreview.ok, true)
  if (beforePreview.ok) {
    assert.deepEqual(beforePreview.candidates.map((entry) => entry.sessionId), ['s-active', 's-good', 's-rejected', 's-unknown-result'])
  }
  const sessionRowsBefore = catalog.all('SELECT * FROM sessions ORDER BY session_id')

  const dayOne = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(dayOne.ok, true)
  assert.equal(dayOne.code, 'ARCHIVE_RUN_COMPLETED')
  assert.equal(dayOne.businessDate, '2026-12-25')
  assert.equal(dayOne.submitted, 3)
  assert.equal(dayOne.confirmed, 1)
  assert.equal(dayOne.failed, 1)
  assert.equal(dayOne.unknown, 1)
  assert.equal(dayOne.skipped, 1)
  assert.deepEqual(calls.map((call) => call.sessionId), ['s-good', 's-rejected', 's-unknown-result'])
  const itemOf = (result: typeof dayOne, id: string) => result.items.find((item) => item.sessionId === id)
  assert.equal(itemOf(dayOne, 's-active')?.status, 'skipped')
  assert.equal(itemOf(dayOne, 's-active')?.reasonCode, 'RECHECK_RUNNING')
  assert.equal(itemOf(dayOne, 's-good')?.status, 'confirmed')
  assert.equal(itemOf(dayOne, 's-good')?.restoreRef, 'restore:s-good')
  assert.equal(itemOf(dayOne, 's-rejected')?.status, 'failed')
  assert.equal(itemOf(dayOne, 's-rejected')?.reasonCode, 'NATIVE_REJECTED:not-supported')
  assert.equal(itemOf(dayOne, 's-unknown-result')?.status, 'unknown')
  assert.equal(itemOf(dayOne, 's-already-active'), undefined)
  assert.equal(calls.find((call) => call.sessionId === 's-good')?.idempotencyKey,
    archiveIdempotencyKey(SPACE, '2026-12-25', 's-good'))
  assert.equal(calls.find((call) => call.sessionId === 's-good')?.expectedBindingVersion, 1)
  assert.deepEqual(catalog.all('SELECT * FROM sessions ORDER BY session_id'), sessionRowsBefore)

  const goodAction = catalog.get<{ status: string; result_ref: string; submitted_at: string }>(
    "SELECT status, result_ref, submitted_at FROM archive_actions WHERE space_id = ? AND session_id = 's-good'", SPACE,
  )
  assert.equal(goodAction?.status, 'confirmed')
  assert.equal(JSON.parse(goodAction?.result_ref ?? '{}').restoreRef, 'restore:s-good')
  assert.ok(goodAction?.submitted_at)
  const activeAction = catalog.get<{ status: string; reason_code: string }>(
    "SELECT status, reason_code FROM archive_actions WHERE space_id = ? AND session_id = 's-active'", SPACE,
  )
  assert.deepEqual({ ...activeAction }, { status: 'skipped', reason_code: 'RECHECK_RUNNING' })

  // Same-day second trigger: no new native call, no duplicate action.
  const sameDay = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(sameDay.ok, true)
  assert.equal(sameDay.code, 'ARCHIVE_ALREADY_RAN_FOR_DAY')
  assert.equal(sameDay.submitted, 0)
  assert.equal(calls.length, 3)

  // Changing policy settings must not reset the day's dedup.
  const changedPolicy = enable(catalog, 45)
  assert.equal(changedPolicy.ok, true)
  if (changedPolicy.ok) assert.equal(changedPolicy.policy.policyVersion, 2)
  const afterPolicyChange = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(afterPolicyChange.code, 'ARCHIVE_ALREADY_RAN_FOR_DAY')
  assert.equal(calls.length, 3)
  const restoredPolicy = enable(catalog, 30)
  assert.equal(restoredPolicy.ok, true)

  // Next local business day: active item is now eligible and archived once;
  // confirmed item is not repeated; unknown previous result is never resent.
  clock.now = '2026-12-25T19:00:00.000Z' // 2026-12-26 03:00 Asia/Shanghai
  const dayTwo = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(dayTwo.ok, true)
  assert.equal(dayTwo.code, 'ARCHIVE_RUN_COMPLETED')
  assert.equal(dayTwo.businessDate, '2026-12-26')
  assert.deepEqual(calls.slice(3).map((call) => call.sessionId), ['s-active', 's-rejected'])
  assert.equal(itemOf(dayTwo, 's-active')?.status, 'confirmed')
  assert.equal(itemOf(dayTwo, 's-unknown-result'), undefined)
  assert.equal(dayTwo.confirmed, 1)
  assert.equal(dayTwo.failed, 1)
  assert.equal(catalog.all("SELECT * FROM archive_actions WHERE space_id = ? AND session_id = 's-good' AND status = 'confirmed'", SPACE).length, 1)
  assert.equal(catalog.all("SELECT * FROM archive_actions WHERE space_id = ? AND session_id = 's-unknown-result' AND status = 'unknown'", SPACE).length, 1)
  assert.equal(catalog.all('SELECT * FROM archive_days').length, 2)

  // Restart: a new catalog connection on the same root still sees the day claim.
  catalog.close()
  catalog = openTestCatalog(root, clock)
  const afterRestart = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(afterRestart.code, 'ARCHIVE_ALREADY_RAN_FOR_DAY')
  assert.equal(afterRestart.submitted, 0)
  assert.equal(calls.length, 5)

  // Disable, advance a day: no new submissions. Existing unknown result is
  // only reconciled through readback and is not claimed as withdrawn.
  const disabled = disableArchivePolicy(catalog)
  assert.equal(disabled.ok, true)
  clock.now = '2026-12-26T19:00:00.000Z' // 2026-12-27 03:00 Asia/Shanghai
  allowReconcile = true
  const dayThree = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(dayThree.ok, false)
  assert.equal(dayThree.code, 'ARCHIVE_POLICY_DISABLED')
  assert.equal(dayThree.submitted, 0)
  assert.equal(calls.length, 5)
  assert.equal(dayThree.reconciled?.confirmed, 1)
  const reconciledRow = catalog.get<{ status: string; result_ref: string }>(
    "SELECT status, result_ref FROM archive_actions WHERE space_id = ? AND session_id = 's-unknown-result'", SPACE,
  )
  assert.equal(reconciledRow?.status, 'confirmed')
  assert.equal(JSON.parse(reconciledRow?.result_ref ?? '{}').restoreRef, 'restore:s-unknown-result')
  assert.equal(catalog.all("SELECT * FROM archive_actions WHERE space_id = ? AND session_id = 's-unknown-result'", SPACE).length, 1)

  const finalPreview = await previewArchive(catalog, { timeZone: 'Asia/Shanghai', readEvidence })
  assert.equal(finalPreview.ok, true)
  if (finalPreview.ok) {
    // A definitively rejected item can be previewed again on a later day, but
    // the disabled policy still prevents any new submission.
    assert.deepEqual(finalPreview.candidates.map((entry) => entry.sessionId), ['s-rejected'])
    assert.ok(finalPreview.excluded.find((entry) => entry.sessionId === 's-unknown-result')?.reasons.some((reason) => reason.code === 'ALREADY_ARCHIVED'))
  }
})

test('concurrent triggers claim the day and object once', async (t) => {
  const root = tempRoot()
  const clock = { now: SHANGHAI_NOW }
  const catalog = openTestCatalog(root, clock)
  t.after(() => cleanup(root, () => catalog))
  seedProject(catalog, 'proj-a')
  seedSession(catalog, 's-concurrent')
  const enabled = enable(catalog)
  assert.equal(enabled.ok, true)

  const evidence: Record<string, ArchiveSessionEvidence> = { 's-concurrent': baseEvidence('s-concurrent') }
  const readEvidence: ReadArchiveEvidence = (query) => evidence[query.sessionId] ?? null
  const gate = deferred<void>()
  const calls: ArchiveNativeRequest[] = []
  const archiveNative: ArchiveNative = async (request) => {
    calls.push(request)
    if (request.sessionId === 's-concurrent') await gate.promise
    return { outcome: 'archived', readback: { state: 'archived', sessionId: request.sessionId, archiveId: `arc-${request.sessionId}`, restoreRef: `restore:${request.sessionId}` } }
  }

  const firstRun = runArchive(catalog, { readEvidence, archiveNative })
  const secondRun = runArchive(catalog, { readEvidence, archiveNative })
  // Let the first run reach the gated native call, then release both.
  await new Promise((resolve) => setTimeout(resolve, 20))
  gate.resolve()
  const [first, second] = await Promise.all([firstRun, secondRun])
  assert.equal(first.ok, true)
  assert.equal(first.code, 'ARCHIVE_RUN_COMPLETED')
  assert.equal(second.code, 'ARCHIVE_ALREADY_RAN_FOR_DAY')
  assert.equal(first.submitted, 1)
  assert.equal(first.confirmed, 1)
  assert.deepEqual(calls.map((call) => call.sessionId), ['s-concurrent'])
  assert.equal(catalog.all('SELECT * FROM archive_days').length, 1)
  assert.equal(catalog.all("SELECT * FROM archive_actions WHERE space_id = ? AND session_id = 's-concurrent'", SPACE).length, 1)
})

test('a binding version change between scan and submit skips that item without a native call', async (t) => {
  const root = tempRoot()
  const clock = { now: SHANGHAI_NOW }
  const catalog = openTestCatalog(root, clock)
  t.after(() => cleanup(root, () => catalog))
  seedProject(catalog, 'proj-a')
  seedSession(catalog, 's-snapshot')
  const enabled = enable(catalog)
  assert.equal(enabled.ok, true)
  const evidence: Record<string, ArchiveSessionEvidence> = { 's-snapshot': baseEvidence('s-snapshot') }
  let nativeCalls = 0
  const archiveNative: ArchiveNative = () => {
    nativeCalls++
    return { outcome: 'archived', readback: { state: 'archived', sessionId: 's-snapshot' } }
  }
  clock.now = '2026-12-25T19:00:00.000Z'
  let snapshotCalls = 0
  const snapshotEvidence: ReadArchiveEvidence = (query) => {
    const value = evidence[query.sessionId]
    if (value === undefined) return null
    if (query.sessionId === 's-snapshot') {
      snapshotCalls++
      if (snapshotCalls === 1) {
        // Mutate after the scan read this row but before its recheck.
        catalog.run(
          "UPDATE sessions SET binding_version = binding_version + 1, updated_at = ? WHERE space_id = ? AND session_id = 's-snapshot'",
          catalog.nowIso(), SPACE,
        )
      }
    }
    return value
  }
  const snapshotRun = await runArchive(catalog, { readEvidence: snapshotEvidence, archiveNative })
  assert.equal(snapshotRun.ok, true)
  const snapshotItem = snapshotRun.items.find((item) => item.sessionId === 's-snapshot')
  assert.equal(snapshotItem?.status, 'skipped')
  assert.equal(snapshotItem?.reasonCode, 'RECHECK_SNAPSHOT_CHANGED')
  assert.equal(nativeCalls, 0)
  assert.equal(snapshotRun.submitted, 0)
  assert.equal(snapshotRun.skipped, 1)
})
