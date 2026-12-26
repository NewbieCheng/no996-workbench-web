import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../../server/workbench-v2/catalog.ts'
import { initializeV2Root } from '../../../../server/workbench-v2/paths.ts'
import { registerSessionUse, resolveSessionUse } from '../../../../server/workbench-v2/sessions.ts'
import {
  ActivityLedgerError, listActivity, recordActivities, recordActivity, type RecordActivityInput,
} from '../../../../server/workbench-v2/activity-ledger.ts'
import { queryYesterday, yesterdayRange } from '../../../../server/workbench-v2/yesterday-query.ts'
import {
  archiveThreshold, disableArchivePolicy, enableArchivePolicy, readArchivePolicy,
  resolveArchiveBusinessDate, runArchive,
} from '../../../../server/workbench-v2/archive.ts'
import { assertArchiveTimeZone, assertRetentionDays, parseLocalTime } from '../../../../server/workbench-v2/archive-time.ts'
import {
  ResultHistoryError, createResultHistoryCore, readHistoryPages, verifyAttemptEvidence,
} from '../../../../server/workbench-v2/result-history.ts'
import {
  PROJECT_BACKUP_MANIFEST, ProjectBackupError, createProjectBackup, previewProjectRestore,
  restoreProjectBackup, verifyProjectBackup,
} from '../../../../server/workbench-v2/backup.ts'
import { newSpaceIdValid } from '../../../../server/workbench-v2/backup-restore.ts'
import { fileRefFor, sourceIdFor, versionForHash } from '../../../../server/workbench-v2/grants-model.ts'

// Adversarial state/time/archive review. Synthetic temp directories only; no services, models or browser.

const SPACE = 'space-a'

const isCode = (code: string) => (error: unknown): boolean => (error as { code?: unknown } | null)?.code === code

function tempCatalog(
  t: { after(fn: () => void): void },
  options: { spaceId?: string; clock?: { now: number } } = {},
): { catalog: WorkbenchCatalog; clock: { now: number }; root: string } {
  const spaceId = options.spaceId ?? SPACE
  const clock = options.clock ?? { now: Date.parse('2026-05-02T02:00:00.000Z') }
  const root = mkdtempSync(join(tmpdir(), 'no996-adversarial-state-'))
  const catalog = openCatalog({ businessRoot: join(root, 'workbench'), spaceId, now: () => new Date(clock.now) })
  t.after(() => {
    try { catalog.close() } catch { /* already closed */ }
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  })
  return { catalog, clock, root }
}

function seedProject(catalog: WorkbenchCatalog, projectId: string, grant = true): void {
  const now = catalog.nowIso()
  const real = `/synthetic/${catalog.spaceId}/${projectId}`
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real,
       binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, 'active', 'fixture', ?, ?)`,
    projectId, catalog.spaceId, projectId, projectId, `dir-${projectId}`, real, now, now,
  )
  if (!grant) return
  catalog.run(
    `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real,
       grant_version, status, created_at, updated_at)
     VALUES (?, ?, ?, 'main', ?, ?, 1, 'active', ?, ?)`,
    `grt-${projectId}`, catalog.spaceId, projectId, `dir-${projectId}`, real, now, now,
  )
}

function ledgerEvent(overrides: Partial<RecordActivityInput> = {}): RecordActivityInput {
  return {
    origin: 'live', actorType: 'human', actorId: 'user-a',
    occurredAt: '2026-05-01T02:00:00.000Z', projectId: null, documentId: 'doc-1', pageId: 'page-1',
    action: 'document.edit', beforeVersion: 1, afterVersion: 2, taskId: null, attemptId: null,
    source: 'studio', sourceEventId: 'src-default', result: 'success', reason: null,
    visibility: 'space', targetRef: null, ...overrides,
  }
}

function yesterdayOptions(catalog: WorkbenchCatalog, overrides: Record<string, unknown> = {}): any {
  return {
    catalog, now: '2026-05-02T02:00:00.000Z', timeZone: 'Asia/Shanghai',
    connectedSources: ['studio', 'delivery', 'batch', 'plugin', 'manual'], ...overrides,
  }
}

const ARCHIVE_NOW = '2026-12-25T00:00:00.000Z'

function archiveWorld(t: { after(fn: () => void): void }) {
  const clock = { now: Date.parse(ARCHIVE_NOW) }
  const { catalog, root } = tempCatalog(t, { clock })
  seedProject(catalog, 'proj-a')
  return { catalog, clock, root }
}

function seedArchiveSession(catalog: WorkbenchCatalog, sessionId: string): void {
  const now = catalog.nowIso()
  catalog.run(
    `INSERT INTO sessions(space_id, session_id, use_kind, project_id, source, binding_version,
       verification, status, created_at, updated_at)
     VALUES (?, ?, 'member', 'proj-a', 'fixture', 1, 'verified', 'active', ?, ?)`,
    catalog.spaceId, sessionId, now, now,
  )
}

function archiveConfirmation(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    confirmed: true, confirmedBy: 'fixture-user', spaceId: SPACE, timeZone: 'Asia/Shanghai',
    localTime: '03:00', cadence: 'daily', retentionDays: 30, scope: 'archive-only', ...overrides,
  }
}

function archiveEnableInput(confirmationOverrides: Record<string, unknown> = {}, topOverrides: Record<string, unknown> = {}): any {
  return {
    spaceId: SPACE, timeZone: 'Asia/Shanghai', localTime: '03:00', cadence: 'daily',
    retentionDays: 30, scope: 'archive-only', confirmation: archiveConfirmation(confirmationOverrides), ...topOverrides,
  }
}

function enableArchive(catalog: WorkbenchCatalog) {
  return enableArchivePolicy(catalog, archiveEnableInput())
}

function archiveEvidence(sessionId: string, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    sessionId, projectIds: [], projectStates: { 'proj-a': 'clear' }, lastRealActivityAt: '2026-11-01T00:00:00.000Z',
    concluded: true, pinned: false, legalHold: false, running: false, pendingApprovals: false,
    unfinishedChildren: false, pendingDelivery: false, unverifiedAttachments: false,
    uniqueOutcomeOnlyInChat: false, stateKnown: true, archived: false, ...overrides,
  }
}

function evidenceReader(bySession: Record<string, unknown>) {
  return (query: { sessionId: string }): any => bySession[query.sessionId] ?? null
}

const SKILL_TEXT = 'adversarial synthetic skill body'
const SKILL_HASH = createHash('sha256').update(SKILL_TEXT).digest('hex')

function attemptFor(attemptId: string, overrides: Record<string, unknown> = {}): any {
  return {
    attemptId, spaceId: SPACE, rootSessionId: 'root-1', taskId: 'task-1', memberId: 'member-1',
    turn: 1, answerSeq: 3, baseRevision: 0, target: { projectId: 'prj-a', pageId: 'page-1', documentId: 'doc-1' },
    skill: { name: 'probe-skill', version: '1.0.0', contentHash: SKILL_HASH }, output: { kind: 'text' }, ...overrides,
  }
}

function evidenceFor(attempt: any, text = 'synthetic answer', overrides: Record<string, unknown> = {}): any {
  return {
    binding: {
      attemptId: attempt.attemptId, rootSessionId: 'root-1', taskId: 'task-1', memberId: 'member-1',
      turn: 1, answerSeq: 3, spaceId: SPACE,
    },
    events: [
      { seq: 1, type: 'tool/call', data: { name: 'skill', callId: 'call-1', arguments: { name: 'probe-skill' } } },
      { seq: 2, type: 'tool/result', data: { callId: 'call-1', name: 'skill', message: { content: [{ type: 'text', text: SKILL_TEXT }] } } },
      { seq: 3, type: 'assistant/message', data: { message: { turn: 1, taskId: 'task-1', memberId: 'member-1', rootSessionId: 'root-1', attemptId: attempt.attemptId, source: { kind: 'model' }, content: [{ type: 'text', text }] } } },
    ],
    actualSkill: { name: 'probe-skill', version: '1.0.0', content: SKILL_TEXT }, ...overrides,
  }
}

async function backupWorld(t: { after(fn: () => void): void }, content: Buffer = Buffer.from('synthetic note content')) {
  const root = mkdtempSync(join(tmpdir(), 'no996-adversarial-backup-'))
  const fixed = () => new Date('2026-12-25T14:00:00.000Z')
  const dataRoot = join(root, 'data')
  initializeV2Root(dataRoot, fixed)
  const docs = join(root, 'docs')
  mkdirSync(docs, { recursive: true })
  const docsReal = realpathSync.native(docs)
  const rel = 'note.md'
  writeFileSync(join(docsReal, rel), content)
  const catalog = openCatalog({ businessRoot: join(dataRoot, 'spaces', 'space-src', 'workbench'), spaceId: 'space-src', now: fixed })
  t.after(() => {
    try { catalog.close() } catch { /* already closed */ }
    rmSync(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  })
  const now = fixed().toISOString()
  const metadata = {
    version: 1, externalRefs: [], directoryName: 'docs', directoryIdentity: null, access: 'write',
    inboxName: null, inboxReal: null, inboxIdentity: null, inboxMode: null,
  }
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real, inbox_ref,
       native_workspace_id, knowledge_ref, external_refs_json, binding_version, status, created_by, created_at, updated_at)
     VALUES ('proj-src', 'space-src', '源项目', '源项目', 'dir-src', ?, NULL, NULL, NULL, ?, 1, 'active', 'fixture', ?, ?)`,
    docsReal, JSON.stringify(metadata), now, now,
  )
  catalog.run(
    `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real, grant_version,
       status, created_at, updated_at)
     VALUES ('grt-src', 'space-src', 'proj-src', 'main', 'dir-src', ?, 1, 'active', ?, ?)`,
    docsReal, now, now,
  )
  const digest = createHash('sha256').update(content).digest('hex')
  catalog.run(
    `INSERT INTO project_files(space_id, project_id, source_id, file_ref, version, content_hash, filename,
       first_line, last_line, category, category_source, status, skip_reason, grant_version,
       confirmed_at, indexed_at, updated_at)
     VALUES ('space-src', 'proj-src', ?, ?, ?, ?, 'note.md', 'first', 'last', 'product', 'user', 'indexed', NULL, 1, ?, ?, ?)`,
    sourceIdFor('grt-src', rel), fileRefFor('grt-src', rel), versionForHash(digest), digest, now, now, now,
  )
  const backupDir = join(root, 'backup')
  const exported = await createProjectBackup({ catalog, projectIds: ['proj-src'], outputDir: backupDir, now: fixed })
  assert.equal(exported.ok, true)
  return { root, catalog, backupDir, exported, rel, content }
}

// --- sessions: stale verification and timeout handling ---------------------

test('resolveSessionUse must not stamp a stale native result onto a session re-registered during verification', async (t) => {
  const { catalog } = tempCatalog(t)
  assert.equal(registerSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-race', use: 'member', source: 'fixture', documentId: 'doc-1',
  }).ok, true)
  let release!: (state: string) => void
  const gate = new Promise<string>((resolve) => { release = resolve })
  let started!: () => void
  const verifyStarted = new Promise<void>((resolve) => { started = resolve })
  let calls = 0
  const pending = resolveSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-race', timeoutMs: 5_000,
    verifyNativeTarget: (session: any) => {
      calls += 1
      if (session.documentId === 'doc-1') { started(); return gate }
      return 'missing'
    },
  })
  await verifyStarted
  const reregistered = registerSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-race', use: 'member', source: 'fixture', documentId: 'doc-2',
  })
  assert.equal(reregistered.ok && reregistered.changed, true)
  release('available')
  const resolved = await pending
  assert.equal(
    resolved.allowed, false,
    `available result for doc-1 must not verify re-registered doc-2 (calls=${calls}, verification=${resolved.verification}, documentId=${resolved.session?.documentId})`,
  )
  assert.notEqual(resolved.verification, 'verified')
})

test('resolveSessionUse timeoutMs above the 32-bit timer range does not become an immediate timeout', async (t) => {
  const { catalog } = tempCatalog(t)
  assert.equal(registerSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-timeout', use: 'member', source: 'fixture',
  }).ok, true)
  const resolved = await resolveSessionUse(catalog, {
    spaceId: SPACE, sessionId: 's-timeout', timeoutMs: 3_000_000_000,
    verifyNativeTarget: async () => { await new Promise((resolve) => setTimeout(resolve, 25)); return 'available' },
  })
  assert.equal(resolved.allowed, true, `3e9ms timeout overflowed to an immediate timeout (code=${resolved.code})`)
})

// --- time: DST, half-hour offsets, leap years, skipped days, invalid zones --

test('yesterdayRange keeps local-midnight half-open bounds across DST, half-hour offsets, leap day and year end', () => {
  const cases: Array<{ now: string; timeZone: string; today: string; yesterday: string; start: string; end: string; hours: number }> = [
    { now: '2026-03-09T04:00:00.000Z', timeZone: 'America/New_York', today: '2026-03-09', yesterday: '2026-03-08', start: '2026-03-08T05:00:00.000Z', end: '2026-03-09T04:00:00.000Z', hours: 23 },
    { now: '2026-11-02T05:00:00.000Z', timeZone: 'America/New_York', today: '2026-11-02', yesterday: '2026-11-01', start: '2026-11-01T04:00:00.000Z', end: '2026-11-02T05:00:00.000Z', hours: 25 },
    { now: '2026-03-09T04:00:00.000Z', timeZone: 'America/Havana', today: '2026-03-09', yesterday: '2026-03-08', start: '2026-03-08T05:00:00.000Z', end: '2026-03-09T04:00:00.000Z', hours: 23 },
    { now: '2026-11-02T05:00:00.000Z', timeZone: 'America/Havana', today: '2026-11-02', yesterday: '2026-11-01', start: '2026-11-01T04:00:00.000Z', end: '2026-11-02T05:00:00.000Z', hours: 25 },
    { now: '2026-04-05T13:30:00.000Z', timeZone: 'Australia/Lord_Howe', today: '2026-04-06', yesterday: '2026-04-05', start: '2026-04-04T13:00:00.000Z', end: '2026-04-05T13:30:00.000Z', hours: 24.5 },
    { now: '2026-10-04T13:00:00.000Z', timeZone: 'Australia/Lord_Howe', today: '2026-10-05', yesterday: '2026-10-04', start: '2026-10-03T13:30:00.000Z', end: '2026-10-04T13:00:00.000Z', hours: 23.5 },
    { now: '2026-05-02T02:00:00.000Z', timeZone: 'Asia/Kathmandu', today: '2026-05-02', yesterday: '2026-05-01', start: '2026-04-30T18:15:00.000Z', end: '2026-05-01T18:15:00.000Z', hours: 24 },
    { now: '2024-02-29T16:30:00.000Z', timeZone: 'Asia/Shanghai', today: '2024-03-01', yesterday: '2024-02-29', start: '2024-02-28T16:00:00.000Z', end: '2024-02-29T16:00:00.000Z', hours: 24 },
    { now: '2025-12-31T16:30:00.000Z', timeZone: 'Asia/Shanghai', today: '2026-01-01', yesterday: '2025-12-31', start: '2025-12-30T16:00:00.000Z', end: '2025-12-31T16:00:00.000Z', hours: 24 },
    { now: '2100-03-01T00:30:00.000Z', timeZone: 'UTC', today: '2100-03-01', yesterday: '2100-02-28', start: '2100-02-28T00:00:00.000Z', end: '2100-03-01T00:00:00.000Z', hours: 24 },
  ]
  for (const item of cases) {
    const range = yesterdayRange(item.now, item.timeZone)
    assert.deepEqual(
      [range.today, range.yesterday, range.start, range.end, range.durationHours],
      [item.today, item.yesterday, item.start, item.end, item.hours],
      `${item.timeZone} @ ${item.now}`,
    )
    assert.equal(range.endMs - range.startMs, item.hours * 3_600_000)
  }
})

test('timezone casing is accepted consistently while missing, overlong and unknown zones are rejected', () => {
  const now = '2026-05-02T02:00:00.000Z'
  const canonical = yesterdayRange(now, 'Asia/Shanghai')
  for (const timeZone of ['asia/shanghai', 'ASIA/SHANGHAI']) {
    const range = yesterdayRange(now, timeZone)
    assert.deepEqual([range.today, range.yesterday, range.start, range.end], [canonical.today, canonical.yesterday, canonical.start, canonical.end])
    assert.doesNotThrow(() => assertArchiveTimeZone(timeZone))
  }
  for (const [timeZone, code] of [
    ['', 'TIME_ZONE_REQUIRED'], ['   ', 'TIME_ZONE_REQUIRED'], ['Mars/Phobos', 'TIME_ZONE_UNKNOWN'],
    ['Asia/Shanghai/Extra', 'TIME_ZONE_UNKNOWN'], ['x'.repeat(101), 'TIME_ZONE_UNKNOWN'],
  ] as const) assert.throws(() => yesterdayRange(now, timeZone), isCode(code), `timeZone=${JSON.stringify(timeZone)}`)
  assert.throws(() => yesterdayRange(now, undefined as any), isCode('TIME_ZONE_REQUIRED'))
  assert.throws(() => yesterdayRange('not-a-clock', 'UTC'), isCode('CLOCK_INVALID'))
  for (const timeZone of ['', 'Mars/Phobos', 'x'.repeat(81)]) assert.throws(() => assertArchiveTimeZone(timeZone), isCode('ARCHIVE_TIMEZONE_INVALID'))
  assert.throws(() => archiveThreshold(new Date('not-a-date'), 30, 'UTC'), isCode('ARCHIVE_CLOCK_INVALID'))
})

test('skipped local days (Samoa, Kiritimati) yield an empty yesterday range and gap-aware archive thresholds', () => {
  const apiaSkip = yesterdayRange('2011-12-31T00:00:00.000Z', 'Pacific/Apia')
  assert.deepEqual([apiaSkip.today, apiaSkip.yesterday], ['2011-12-31', '2011-12-30'])
  assert.equal(apiaSkip.start, '2011-12-30T10:00:00.000Z')
  assert.equal(apiaSkip.end, apiaSkip.start)
  assert.equal(apiaSkip.durationHours, 0)
  const apiaAfter = yesterdayRange('2012-01-01T00:00:00.000Z', 'Pacific/Apia')
  assert.deepEqual(
    [apiaAfter.yesterday, apiaAfter.start, apiaAfter.end, apiaAfter.durationHours],
    ['2011-12-31', '2011-12-30T10:00:00.000Z', '2011-12-31T10:00:00.000Z', 24],
  )
  const kiriSkip = yesterdayRange('1994-12-31T11:00:00.000Z', 'Pacific/Kiritimati')
  assert.deepEqual([kiriSkip.today, kiriSkip.yesterday, kiriSkip.start, kiriSkip.end], ['1995-01-01', '1994-12-31', '1994-12-31T10:00:00.000Z', '1994-12-31T10:00:00.000Z'])
  // Skipped wall clock -> first valid instant after the gap; repeated wall clock -> earlier instant.
  assert.equal(archiveThreshold(new Date('2012-01-01T13:00:00.000Z'), 3, 'Pacific/Apia').toISOString(), '2011-12-30T10:00:00.000Z')
  assert.equal(archiveThreshold(new Date('2026-11-02T06:30:00.000Z'), 1, 'America/New_York').toISOString(), '2026-11-01T05:30:00.000Z')
  assert.equal(archiveThreshold(new Date('2026-03-09T06:30:00.000Z'), 1, 'America/New_York').toISOString(), '2026-03-08T07:00:00.000Z')
})

test('archive local-time validation and due-business-date boundaries handle DST duplicates and gaps', () => {
  assert.equal(parseLocalTime('00:00'), 0)
  assert.equal(parseLocalTime('23:59'), 1439)
  for (const bad of ['24:00', '3:00', '03:60', 180, null]) assert.throws(() => parseLocalTime(bad as any), isCode('ARCHIVE_LOCAL_TIME_INVALID'))
  for (const good of [1, 3650]) assert.doesNotThrow(() => assertRetentionDays(good))
  for (const bad of [0, 3651, 1.5, '30', null]) assert.throws(() => assertRetentionDays(bad as any), isCode('ARCHIVE_RETENTION_INVALID'))
  const due = (iso: string, tz = 'America/New_York'): string => resolveArchiveBusinessDate(new Date(iso), tz, '03:00')
  assert.equal(due('2026-03-08T06:59:00.000Z'), '2026-03-07')
  assert.equal(due('2026-03-08T07:00:00.000Z'), '2026-03-08')
  // Both occurrences of 01:30 on fall-back day are before the 03:00 trigger; 03:00 EST switches the due date.
  for (const iso of ['2026-11-01T05:30:00.000Z', '2026-11-01T06:30:00.000Z', '2026-11-01T07:00:00.000Z']) assert.equal(due(iso), '2026-10-31')
  assert.equal(due('2026-11-01T08:00:00.000Z'), '2026-11-01')
  assert.equal(due('2011-12-30T10:30:00.000Z', 'Pacific/Apia'), '2011-12-30', 'the skipped civil date remains a stable due-date key before 03:00')
  assert.throws(() => resolveArchiveBusinessDate(new Date('bad'), 'UTC'), isCode('ARCHIVE_CLOCK_INVALID'))
  assert.throws(() => resolveArchiveBusinessDate(new Date('2026-01-01T00:00:00Z'), 'UTC', '25:00'), isCode('ARCHIVE_LOCAL_TIME_INVALID'))
})

// --- activity ledger: clock skew, future events, pagination, provenance ----

test('queryYesterday attributes only by occurred_at under clock rollback, backfill, future events and half-open bounds', (t) => {
  const { catalog, clock } = tempCatalog(t)
  seedProject(catalog, 'prj-a')
  const backfill = recordActivity({ catalog, event: ledgerEvent({
    projectId: 'prj-a', actorId: 'user-a', occurredAt: '2026-05-01T03:00:00.000Z', sourceEventId: 'backfill',
  }) })
  assert.equal(backfill.event.occurredAt, '2026-05-01T03:00:00.000Z')
  assert.equal(backfill.event.recordedAt, '2026-05-02T02:00:00.000Z')
  const initialNow = clock.now
  clock.now = Date.parse('2026-04-29T00:00:00.000Z') // clock rolls back before the yesterday range
  const today = recordActivity({ catalog, event: ledgerEvent({
    projectId: 'prj-a', actorId: 'user-a', occurredAt: '2026-05-01T20:00:00.000Z', sourceEventId: 'today',
  }) })
  assert.equal(today.event.recordedAt, '2026-04-29T00:00:00.000Z')
  const replay = recordActivity({ catalog, event: ledgerEvent({
    projectId: 'prj-a', actorId: 'user-a', occurredAt: '2026-05-01T03:00:00.000Z', sourceEventId: 'backfill',
  }) })
  assert.equal(replay.duplicate, true)
  assert.equal(replay.event.recordedAt, '2026-05-02T02:00:00.000Z', 'dedup fingerprint must ignore recorded_at')
  recordActivity({ catalog, event: ledgerEvent({ projectId: 'prj-a', occurredAt: '2026-04-30T16:00:00.000Z', sourceEventId: 'at-start' }) })
  recordActivity({ catalog, event: ledgerEvent({ projectId: 'prj-a', occurredAt: '2026-05-01T16:00:00.000Z', sourceEventId: 'at-end' }) })
  clock.now = initialNow
  const future = recordActivity({ catalog, event: ledgerEvent({ projectId: 'prj-a', occurredAt: '2099-01-01T00:00:00.000Z', sourceEventId: 'future' }) })
  assert.equal(future.event.occurredAt, '2099-01-01T00:00:00.000Z')

  const result = queryYesterday(yesterdayOptions(catalog))
  assert.deepEqual([result.range.start, result.range.end], ['2026-04-30T16:00:00.000Z', '2026-05-01T16:00:00.000Z'])
  assert.deepEqual(result.items.map((item: any) => item.sourceEventId), ['at-start', 'backfill'])
  assert.equal(result.summary.events, 2)
  assert.deepEqual(
    listActivity({ catalog, page: { limit: 200 } }).items.map((item) => item.sourceEventId),
    ['at-start', 'backfill', 'at-end', 'today', 'future'],
  )
})

test('activity instants normalize offsets, Date and numeric inputs; malformed formats are rejected', (t) => {
  const { catalog } = tempCatalog(t)
  const offset = recordActivity({ catalog, event: ledgerEvent({ occurredAt: '2026-05-01T10:00:00+08:00', sourceEventId: 'offset' }) })
  assert.equal(offset.event.occurredAt, '2026-05-01T02:00:00.000Z')
  for (const occurredAt of ['2026-05-01T02:00:00Z', new Date('2026-05-01T02:00:00.000Z'), Date.parse('2026-05-01T02:00:00.000Z')] as const) {
    const replay = recordActivity({ catalog, event: ledgerEvent({ occurredAt, sourceEventId: 'offset' }) })
    assert.equal(replay.duplicate, true, String(occurredAt))
  }
  assert.equal(recordActivity({ catalog, event: ledgerEvent({ occurredAt: '2026-05-01T12:00:00+08:00', sourceEventId: 'positive-offset' }) }).event.occurredAt, '2026-05-01T04:00:00.000Z')
  assert.equal(recordActivity({ catalog, event: ledgerEvent({ occurredAt: '2026-04-30T22:00:00-05:00', sourceEventId: 'negative-offset' }) }).event.occurredAt, '2026-05-01T03:00:00.000Z')
  for (const occurredAt of ['2026-05-01T02:00:00', '2026-05-01', '2026-05-01 02:00:00Z', '2026-05-01T02:00:00.1234Z', 'not-a-time', Number.NaN]) {
    assert.throws(() => recordActivity({ catalog, event: ledgerEvent({ occurredAt: occurredAt as any, sourceEventId: `bad-${String(occurredAt)}` }) }), isCode('ACTIVITY_INVALID'), String(occurredAt))
  }
})

test('same-instant events page without duplicates or gaps and invalid limits/cursors are rejected', (t) => {
  const { catalog } = tempCatalog(t)
  seedProject(catalog, 'prj-a')
  seedProject(catalog, 'prj-p2')
  const batch = Array.from({ length: 205 }, (_, index) => ledgerEvent({
    projectId: 'prj-a', actorId: 'viewer-1', occurredAt: '2026-05-01T03:00:00.000Z',
    sourceEventId: `src-${index}`, eventId: `evt-${String(index).padStart(3, '0')}`,
  }))
  const recorded = recordActivities({ catalog, events: batch })
  assert.deepEqual([recorded.created, recorded.duplicates], [205, 0])
  recordActivity({ catalog, event: ledgerEvent({
    projectId: 'prj-a', actorId: 'someone-else', visibility: 'private', sourceEventId: 'private-other', eventId: 'evt-zz-private',
  }) })
  seedProject(catalog, 'prj-p3')
  recordActivity({ catalog, event: ledgerEvent({ projectId: 'prj-p3', occurredAt: '2026-05-01T03:00:00.000Z', sourceEventId: 'revoked-project', eventId: 'evt-z-revoked' }) })
  catalog.run("UPDATE project_grants SET status = 'revoked' WHERE project_id = 'prj-p3'")

  const viewer = { actorId: 'viewer-1' }
  const seen: string[] = []
  let cursor: string | null | undefined
  let pages = 0
  while (pages < 5) {
    const page = listActivity({ catalog, viewer, page: { limit: 200, cursor } })
    seen.push(...page.items.map((item) => item.eventId))
    pages += 1
    if (!page.page.hasMore) { assert.equal(page.page.nextCursor, null); break }
    assert.equal(page.page.returned, 200)
    assert.ok(page.page.nextCursor)
    cursor = page.page.nextCursor
  }
  assert.equal(pages, 2)
  assert.equal(seen.length, 205)
  assert.equal(new Set(seen).size, 205)
  assert.deepEqual(seen, [...seen].sort())
  assert.equal(seen.includes('evt-zz-private'), false)
  assert.equal(seen.includes('evt-z-revoked'), false)

  // Default limit, allowed maximum and stable cursor replays.
  assert.equal(listActivity({ catalog, viewer }).page.limit, 50)
  assert.equal(listActivity({ catalog, viewer, page: { limit: 200 } }).items.length, 200)
  const first = listActivity({ catalog, viewer, page: { limit: 1 } })
  assert.equal(first.items[0].eventId, 'evt-000')
  assert.deepEqual(listActivity({ catalog, viewer, page: { limit: 1, cursor: '' } }).items.map((item) => item.eventId), ['evt-000'])
  const replayA = listActivity({ catalog, viewer, page: { limit: 1, cursor: first.page.nextCursor } })
  const replayB = listActivity({ catalog, viewer, page: { limit: 1, cursor: first.page.nextCursor } })
  assert.deepEqual(replayA.items.map((item) => item.eventId), ['evt-001'])
  assert.deepEqual(replayA.items.map((item) => item.eventId), replayB.items.map((item) => item.eventId))

  for (const limit of [-1, 0, 201, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '10', true]) {
    assert.throws(() => listActivity({ catalog, page: { limit: limit as any } }), isCode('ACTIVITY_LIMIT_INVALID'), `limit=${String(limit)}`)
  }
  const badCursors = [
    'AAAA', '!!!', Buffer.from('[1,2,3]', 'utf8').toString('base64url'),
    Buffer.from(JSON.stringify(['2026-05-01T03:00:00Z', 'evt-000']), 'utf8').toString('base64url'),
    Buffer.from(JSON.stringify(['2026-05-01T03:00:00.000Z', 'has space']), 'utf8').toString('base64url'),
    'x'.repeat(513),
  ]
  for (const bad of badCursors) assert.throws(() => listActivity({ catalog, page: { cursor: bad } }), isCode('ACTIVITY_CURSOR_INVALID'), bad.slice(0, 40))
})

test('private actor isolation and metadata provenance resist spoofing and prototype pollution', (t) => {
  const { catalog } = tempCatalog(t)
  seedProject(catalog, 'prj-a')
  assert.throws(() => recordActivity({ catalog, event: ledgerEvent({
    metadata: JSON.parse('{"__proto__":{"polluted":true}}') as any, sourceEventId: 'proto-key',
  }) }), isCode('ACTIVITY_INVALID'))
  for (const key of ['ledgerOrigin', 'Ledger_Origin', 'ledger.origin', 'ledger', 'LEDGERX']) {
    assert.throws(() => recordActivity({ catalog, event: ledgerEvent({ metadata: { [key]: 'live' }, sourceEventId: `reserved-${key}` }) }), isCode('ACTIVITY_CONTENT_REJECTED'), key)
  }
  assert.throws(() => recordActivity({ catalog, event: ledgerEvent({ metadata: { note: 'api_key=abcdef123456' }, sourceEventId: 'secret-value' }) }), isCode('ACTIVITY_CONTENT_REJECTED'))
  assert.throws(() => recordActivity({ catalog, event: ledgerEvent({ metadata: { nested: { a: 1 } as any }, sourceEventId: 'nested-value' }) }), isCode('ACTIVITY_INVALID'))
  const many = Object.fromEntries(Array.from({ length: 25 }, (_, index) => [`k${index}`, index]))
  assert.throws(() => recordActivity({ catalog, event: ledgerEvent({ metadata: many, sourceEventId: 'too-many' }) }), isCode('ACTIVITY_CONTENT_REJECTED'))

  const privateEvent = recordActivity({ catalog, event: ledgerEvent({
    projectId: 'prj-a', actorId: ' lead-1 ', actorType: 'plugin', visibility: 'private', sourceEventId: 'private-lead',
    metadata: { constructor: 'safe', 'x-y': 1, flag: true, nil: null },
  }) })
  assert.equal(privateEvent.event.actorId, 'lead-1')
  assert.deepEqual(privateEvent.event.metadata, { constructor: 'safe', flag: true, nil: null, 'x-y': 1 })
  assert.equal(Object.getPrototypeOf(privateEvent.event.metadata), Object.prototype)
  assert.equal(({} as any).polluted, undefined)
  const raw = catalog.get<{ metadata_json: string }>("SELECT metadata_json FROM activity_events WHERE event_id = ?", privateEvent.event.eventId)
  assert.deepEqual(JSON.parse(raw!.metadata_json), { constructor: 'safe', flag: true, ledgerOrigin: 'live', nil: null, 'x-y': 1 })

  const idsFor = (viewer?: { actorId?: string }) => listActivity({ catalog, viewer, page: { limit: 200 } }).items.map((item) => item.eventId)
  assert.ok(idsFor({ actorId: 'lead-1' }).includes(privateEvent.event.eventId))
  for (const viewer of [{ actorId: 'other' }, { actorId: 'LEAD-1' }, { actorId: ' lead-1 ' }, { actorId: '' }, undefined]) {
    assert.equal(idsFor(viewer).includes(privateEvent.event.eventId), false, JSON.stringify(viewer))
  }

  // A raw row carrying a nested object under __proto__ must be rejected by the reader and never pollute metadata.
  catalog.run(
    `INSERT INTO activity_events(event_id, space_id, occurred_at, recorded_at, actor_type, actor_id, project_id, action,
       source, source_event_id, result, visibility, metadata_json)
     VALUES ('raw-proto', ?, '2026-05-01T04:00:00.000Z', '2026-05-02T02:00:00.000Z', 'human', 'user-a', NULL, 'document.edit',
       'manual', 'raw-proto-src', 'success', 'space', ?)`,
    catalog.spaceId, '{"ledgerOrigin":"live","__proto__":{"polluted":true}}',
  )
  assert.equal(idsFor({ actorId: 'lead-1' }).includes('raw-proto'), false)
  assert.equal(({} as any).polluted, undefined)
})

test('impossible ISO calendar dates are rejected instead of silently rolling into another day', (t) => {
  const { catalog } = tempCatalog(t)
  const rolled: string[] = []
  for (const [kind, input] of [
    ['ledger', '2026-02-30T10:00:00.000Z'], ['ledger', '2026-05-01T24:00:00.000Z'], ['ledger', '2026-02-29T10:00:00.000Z'],
    ['yesterday', '2026-02-30T10:00:00.000Z'], ['yesterday', '2026-13-01T10:00:00.000Z'],
  ] as const) {
    try {
      if (kind === 'ledger') {
        const event = recordActivity({ catalog, event: ledgerEvent({ occurredAt: input, sourceEventId: `impossible-${input}` }) }).event
        rolled.push(`ledger accepted ${input} as ${event.occurredAt}`)
      } else {
        const range = yesterdayRange(input, 'UTC')
        rolled.push(`yesterdayRange accepted ${input} as today=${range.today}`)
      }
    } catch { /* expected rejection */ }
  }
  assert.deepEqual(rolled, [], 'invalid ISO instants must not be normalized into a different day')
})

test('tampered cursors with non-base64url garbage are rejected rather than silently decoded', (t) => {
  const { catalog } = tempCatalog(t)
  for (const [index, id] of ['a', 'b', 'c'].entries()) {
    recordActivity({ catalog, event: ledgerEvent({ occurredAt: '2026-05-01T03:00:00.000Z', sourceEventId: `tamper-${index}`, eventId: id }) })
  }
  const cursor = listActivity({ catalog, page: { limit: 1 } }).page.nextCursor as string
  const accepted: string[] = []
  for (const suffix of ['!', '=', '@', '***']) {
    try {
      const page = listActivity({ catalog, page: { limit: 1, cursor: `${cursor}${suffix}` } })
      accepted.push(`${JSON.stringify(suffix)} -> ${page.items.map((item) => item.eventId).join(',')}`)
    } catch (error) {
      assert.ok(error instanceof ActivityLedgerError && error.code === 'ACTIVITY_CURSOR_INVALID')
    }
  }
  assert.deepEqual(accepted, [], 'appending invalid base64url characters must invalidate the cursor')
})

// --- yesterday query: host hook tolerance and state reconciliation -----------

test('one throwing host hook degrades that field instead of aborting the whole yesterday report', (t) => {
  const { catalog } = tempCatalog(t)
  seedProject(catalog, 'prj-a')
  recordActivity({ catalog, event: ledgerEvent({
    projectId: 'prj-a', actorId: 'assistant-a', occurredAt: '2026-05-01T03:00:00.000Z', sourceEventId: 'hook-event',
    result: 'pending', targetRef: 'studio://documents/doc-1/versions/2',
  }) })
  const failures: string[] = []
  try {
    queryYesterday(yesterdayOptions(catalog, { currentState: () => { throw new Error('current-state backend offline') } }))
  } catch (error) { failures.push(`currentState threw out of queryYesterday: ${String(error)}`) }
  try {
    queryYesterday(yesterdayOptions(catalog, { artifactAccess: () => { throw new Error('artifact check offline') } }))
  } catch (error) { failures.push(`artifactAccess threw out of queryYesterday: ${String(error)}`) }
  assert.deepEqual(failures, [], 'a failing supplementary hook must not hide the at-time yesterday facts')
})

test('yesterday items keep at-time results while current-state completion stays out of yesterday success', (t) => {
  const { catalog } = tempCatalog(t)
  seedProject(catalog, 'prj-a')
  const add = (sourceEventId: string, occurredAt: string, extra: Partial<RecordActivityInput>) => recordActivity({
    catalog, event: ledgerEvent({ projectId: 'prj-a', actorId: 'assistant-a', documentId: 'doc-1', occurredAt, sourceEventId, ...extra }),
  })
  add('pending-null', '2026-05-01T01:00:00.000Z', { result: 'pending', reason: 'waiting-on-user' })
  add('done-after-end', '2026-05-01T02:00:00.000Z', { result: 'pending', reason: 'still-pending', targetRef: 'studio://documents/doc-1/versions/2' })
  add('done-before-end', '2026-05-01T03:00:00.000Z', { result: 'pending' })
  add('failed-now', '2026-05-01T04:00:00.000Z', { result: 'pending' })
  add('artifact-denied', '2026-05-01T05:00:00.000Z', { result: 'pending', targetRef: 'studio://documents/doc-1/versions/2' })
  add('failed-at-time', '2026-05-01T06:00:00.000Z', { result: 'failed', reason: 'timeout', targetRef: 'studio://documents/doc-1/versions/2' })
  const states: Record<string, any> = {
    'done-after-end': { kind: 'delivery', status: 'delivered', completed: true, updatedAt: '2026-05-01T16:00:00.000Z' },
    'done-before-end': { status: 'delivered', completed: true, updatedAt: '2026-05-01T15:59:59.999Z' },
    'failed-now': { kind: 'attempt', status: 'failed', completed: false, failureStage: 'save', failureReason: 'disk-full' },
    'failed-at-time': null,
  }
  const result = queryYesterday(yesterdayOptions(catalog, {
    currentState: (event: any) => states[event.sourceEventId],
    artifactAccess: (event: any) => event.sourceEventId === 'artifact-denied' ? { access: 'denied', reason: 'grant-revoked' } : undefined,
  }))
  const byId: Record<string, any> = Object.fromEntries(result.items.map((item: any) => [item.sourceEventId, item]))
  assert.equal(byId['pending-null'].current, null)
  assert.equal(byId['pending-null'].statusNow, 'unfinished')
  assert.equal(byId['pending-null'].unfinishedReason, 'waiting-on-user')
  assert.equal(byId['done-after-end'].statusNow, 'completed')
  assert.equal(byId['done-after-end'].resultAtTime, 'pending')
  assert.equal(byId['done-after-end'].current.completedAfterRange, true)
  assert.equal(byId['done-after-end'].unfinishedReason, null)
  assert.equal(byId['done-before-end'].statusNow, 'completed')
  assert.equal(byId['done-before-end'].current.completedAfterRange, false)
  assert.equal(byId['failed-now'].statusNow, 'failed')
  assert.equal(byId['failed-now'].unfinishedReason, 'disk-full')
  assert.equal(byId['failed-at-time'].statusNow, 'failed')
  assert.equal(byId['failed-at-time'].unfinishedReason, 'timeout')
  assert.equal(byId['artifact-denied'].artifact.access, 'denied')
  assert.equal(byId['artifact-denied'].artifact.reason, 'grant-revoked')
  assert.deepEqual([byId['artifact-denied'].artifact.kind, byId['artifact-denied'].artifact.version], ['version', 2])
  assert.equal(byId['failed-at-time'].artifact.access, 'unverified')
  assert.equal(byId['failed-at-time'].artifact.reason, 'artifact-access-not-checked')
  assert.deepEqual([result.summary.succeededAtTime, result.summary.failedAtTime, result.summary.pendingAtTime], [0, 1, 5])
  assert.deepEqual([result.summary.completedAfterRange, result.summary.unfinishedNow, result.summary.failedNow], [1, 4, 2])
  assert.deepEqual(result.summary.completedAfterRangeEventIds, [byId['done-after-end'].eventId])
  assert.equal(result.coverage.state, 'complete')
  assert.equal(result.coverage.complete, true)
})

// --- archive policy and run: confirmation, malformed callbacks, reconciliation

test('archive policy confirmation rejects type confusion, mismatches and missing capabilities without enabling', (t) => {
  const { catalog } = tempCatalog(t)
  const expectFail = (label: string, input: any, code: string): void => {
    const result = enableArchivePolicy(catalog, input)
    assert.equal(result.ok, false, label)
    if (!result.ok) assert.equal(result.code, code, label)
  }
  expectFail('missing confirmation', { ...archiveEnableInput(), confirmation: undefined }, 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')
  expectFail('confirmation null', { ...archiveEnableInput(), confirmation: null }, 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')
  expectFail('confirmed string', archiveEnableInput({ confirmed: 'true' }), 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')
  expectFail('confirmed number', archiveEnableInput({ confirmed: 1 }), 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')
  expectFail('blank confirmedBy', archiveEnableInput({ confirmedBy: '   ' }), 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')
  expectFail('long confirmedBy', archiveEnableInput({ confirmedBy: 'u'.repeat(121) }), 'ARCHIVE_POLICY_CONFIRMATION_REQUIRED')
  expectFail('confirmation space', archiveEnableInput({ spaceId: 'space-b' }), 'ARCHIVE_POLICY_CONFIRMATION_MISMATCH')
  expectFail('confirmation timezone differs only by case', archiveEnableInput({ timeZone: 'asia/shanghai' }), 'ARCHIVE_POLICY_CONFIRMATION_MISMATCH')
  expectFail('confirmation retention string', archiveEnableInput({ retentionDays: '30' }), 'ARCHIVE_POLICY_CONFIRMATION_MISMATCH')
  expectFail('confirmation scope', archiveEnableInput({ scope: 'archive-and-delete' }), 'ARCHIVE_POLICY_CONFIRMATION_MISMATCH')
  expectFail('retention string input', archiveEnableInput({}, { retentionDays: '30' }), 'ARCHIVE_RETENTION_INVALID')
  expectFail('retention zero', archiveEnableInput({}, { retentionDays: 0 }), 'ARCHIVE_RETENTION_INVALID')
  expectFail('scope input', archiveEnableInput({}, { scope: 'archive-and-delete' }), 'ARCHIVE_SCOPE_UNSUPPORTED')
  expectFail('cadence input', archiveEnableInput({}, { cadence: 'weekly' }), 'ARCHIVE_CADENCE_UNSUPPORTED')
  expectFail('timezone input', archiveEnableInput({}, { timeZone: 'Mars/Olympus' }), 'ARCHIVE_TIMEZONE_INVALID')
  expectFail('localTime input', archiveEnableInput({}, { localTime: '3:00' }), 'ARCHIVE_LOCAL_TIME_INVALID')
  expectFail('capability string true', archiveEnableInput({}, { capabilities: { nativeArchive: 'true', nativeRestore: true, nativeReadback: true, officialTrigger: true, permissions: true } }), 'ARCHIVE_CAPABILITY_MISSING')
  expectFail('capability omitted', archiveEnableInput({}, { capabilities: { nativeArchive: true, nativeRestore: true, nativeReadback: true, officialTrigger: true } }), 'ARCHIVE_CAPABILITY_MISSING')
  assert.equal(readArchivePolicy(catalog).enabled, false)
  assert.equal(readArchivePolicy(catalog).policyVersion, 0)
  const enabled = enableArchivePolicy(catalog, archiveEnableInput())
  assert.equal(enabled.ok, true)
  if (enabled.ok) assert.deepEqual([enabled.policy.enabled, enabled.policy.policyVersion, enabled.policy.confirmedBy], [true, 1, 'fixture-user'])
})

test('a confirmation replayed after disable must not silently re-enable auto-archiving', (t) => {
  const { catalog } = tempCatalog(t)
  const input = archiveEnableInput()
  assert.equal(enableArchivePolicy(catalog, input).ok, true)
  const disabled = disableArchivePolicy(catalog)
  assert.equal(disabled.ok, true)
  if (disabled.ok) assert.equal(disabled.policy.policyVersion, 2)
  const replay = enableArchivePolicy(catalog, input)
  assert.equal(replay.ok, false, 'the same pre-disable confirmation object re-enabled the policy without a fresh confirmation')
  assert.equal(readArchivePolicy(catalog).enabled, false)
})

test('runArchive records a malformed undefined native result as unknown instead of throwing after submit', async (t) => {
  const { catalog } = archiveWorld(t)
  seedArchiveSession(catalog, 's-one')
  assert.equal(enableArchive(catalog).ok, true)
  let run: any
  try {
    run = await runArchive(catalog, {
      readEvidence: evidenceReader({ 's-one': archiveEvidence('s-one') }),
      archiveNative: (() => undefined) as any,
    })
  } catch (error) {
    assert.fail(`runArchive rejected on an undefined native result after marking the action submitted: ${String(error)}`)
  }
  const item = run.items.find((entry: any) => entry.sessionId === 's-one')
  assert.equal(item?.status, 'unknown')
  assert.equal(item?.reasonCode, 'NATIVE_RESULT_INVALID')
  const row = catalog.get<{ status: string }>("SELECT status FROM archive_actions WHERE session_id = 's-one'")
  assert.equal(row?.status, 'unknown')
})

test('a post-submit timeout is reconciled through readback, rejects mismatched sessions and never resends', async (t) => {
  const { catalog, clock } = archiveWorld(t)
  seedArchiveSession(catalog, 's-timeout')
  assert.equal(enableArchive(catalog).ok, true)
  let nativeCalls = 0
  const archiveNative = () => {
    nativeCalls += 1
    const error = new Error('simulated post-submit timeout')
    error.name = 'TimeoutError'
    throw error
  }
  let validReadback = false
  const readerCalls: any[] = []
  const readNativeArchiveState = (request: any) => {
    readerCalls.push(request)
    return validReadback
      ? { state: 'archived', sessionId: request.sessionId, archiveId: 'arc-reconciled', restoreRef: 'restore:reconciled' }
      : { state: 'archived', sessionId: 's-other', archiveId: 'arc-wrong' }
  }
  const readEvidence = evidenceReader({ 's-timeout': archiveEvidence('s-timeout') })
  const first = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.deepEqual([first.submitted, first.confirmed, first.unknown, first.failed], [1, 0, 1, 0])
  assert.deepEqual([first.items[0].status, first.items[0].reasonCode], ['unknown', 'NATIVE_CALL_THREW'])
  const rowAfterFirst = catalog.get<any>("SELECT status, result_ref FROM archive_actions WHERE session_id = 's-timeout'")
  assert.equal(rowAfterFirst?.status, 'unknown')
  assert.equal(rowAfterFirst?.result_ref, null)

  validReadback = true
  const second = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(second.code, 'ARCHIVE_ALREADY_RAN_FOR_DAY')
  assert.equal(second.submitted, 0)
  assert.equal(second.reconciled?.confirmed, 1)
  assert.equal(second.reconciled?.unresolved, 0)
  assert.equal(nativeCalls, 1)
  assert.equal(readerCalls.length, 2)
  assert.deepEqual(readerCalls.map((call) => call.sessionId), ['s-timeout', 's-timeout'])
  const rowAfterSecond = catalog.get<any>("SELECT status, result_ref FROM archive_actions WHERE session_id = 's-timeout'")
  assert.equal(rowAfterSecond?.status, 'confirmed')
  assert.equal(JSON.parse(rowAfterSecond?.result_ref ?? '{}').archiveId, 'arc-reconciled')

  clock.now = Date.parse('2026-12-25T19:00:00.000Z') // 2026-12-26 03:00 Asia/Shanghai
  const nextDay = await runArchive(catalog, { readEvidence, archiveNative, readNativeArchiveState })
  assert.equal(nextDay.businessDate, '2026-12-26')
  assert.deepEqual([nextDay.submitted, nextDay.items.length, nativeCalls], [0, 0, 1])
})

test('disabling the policy during an in-flight native call stops remaining candidates without marking them', async (t) => {
  const { catalog } = archiveWorld(t)
  seedArchiveSession(catalog, 's-a')
  seedArchiveSession(catalog, 's-b')
  assert.equal(enableArchive(catalog).ok, true)
  const calls: string[] = []
  const archiveNative = async (request: any) => {
    calls.push(request.sessionId)
    if (request.sessionId === 's-a') assert.equal(disableArchivePolicy(catalog).ok, true)
    return { outcome: 'archived', readback: { state: 'archived', sessionId: request.sessionId, archiveId: `arc-${request.sessionId}` } }
  }
  const run = await runArchive(catalog, {
    readEvidence: evidenceReader({ 's-a': archiveEvidence('s-a'), 's-b': archiveEvidence('s-b') }),
    archiveNative,
  })
  assert.equal(run.code, 'ARCHIVE_STOPPED_POLICY_DISABLED')
  assert.equal(run.enabled, false)
  assert.deepEqual([run.submitted, run.confirmed], [1, 1])
  assert.deepEqual(calls, ['s-a'])
  assert.equal(readArchivePolicy(catalog).enabled, false)
  assert.equal(catalog.all("SELECT * FROM archive_actions WHERE session_id = 's-b'").length, 0)
  assert.equal(catalog.get<any>("SELECT status FROM archive_actions WHERE session_id = 's-a'")?.status, 'confirmed')
})

// --- result history: malformed evidence, coverage and time boundaries -------

test('an image attempt missing requiredAttachmentIds fails verification instead of throwing TypeError', async () => {
  const attempt = attemptFor('att-image', { output: { kind: 'image' } })
  const result = await verifyAttemptEvidence(attempt, evidenceFor(attempt))
  assert.equal(result.ok, false, 'malformed image output must become a verification failure, not a thrown TypeError')
})

test('readHistoryPages flags a backwards page jump instead of reporting complete coverage', async () => {
  const result = await readHistoryPages(async ({ cursor }) => cursor === null
    ? { records: [10, 11, 12, 13, 14, 15].map((seq) => ({ seq, type: 'noise' })), hasMore: true, nextCursor: 'p2', range: { fromSeq: 10, toSeq: 15 } }
    : { records: [1, 2, 3, 4, 5].map((seq) => ({ seq, type: 'noise' })), hasMore: false, range: { fromSeq: 1, toSeq: 5 } }, { pageSize: 6, maxPages: 5 })
  assert.equal(
    result.coverage.status, 'incomplete',
    `seq 6..9 were never returned but coverage=${result.coverage.status}, gaps=${JSON.stringify(result.coverage.gaps)}, range=${JSON.stringify(result.coverage.range)}`,
  )
  assert.equal(result.coverage.pending, true)
  assert.deepEqual(result.coverage.gaps, [{ fromSeq: 6, toSeq: 9 }])
})

test('result history yesterday stats are half-open by candidate/decision time even when the clock rolls back', async (t) => {
  const clock = { now: Date.parse('2026-05-02T02:00:00.000Z') }
  const records: any[] = []
  let saves = 0
  const core = createResultHistoryCore({
    spaceId: SPACE, now: () => clock.now, maxCandidates: 10, maxHistoryPerOrigin: 10,
    versions: {
      async current() { return records.length ? { revision: records[records.length - 1].revision } : null },
      async findByMutation(mutationId: string) { return records.find((record) => record.mutationId === mutationId) ?? null },
      async saveVersion(input: any) {
        saves += 1
        const saved = { ...input, id: `ver-${saves}`, revision: input.baseRevision + 1, createdAt: clock.now }
        records.push(saved)
        return saved
      },
      async readVersion(id: string) { return records.find((record) => record.id === id) ?? null },
    },
  })
  const at0 = clock.now
  const firstAttempt = attemptFor('att-1')
  const first = await core.ingestCandidate({ attempt: firstAttempt, evidence: evidenceFor(firstAttempt) })
  assert.equal(first.ok, true)
  clock.now = at0 - 86_400_000 // clock rollback: the second candidate is created earlier than the first
  const secondAttempt = attemptFor('att-2')
  const second = await core.ingestCandidate({ attempt: secondAttempt, evidence: evidenceFor(secondAttempt) })
  assert.equal(second.ok, true)
  assert.ok(first.ok && second.ok)
  const stats = core.yesterdayStats({ from: clock.now, to: at0 })
  assert.deepEqual([stats.candidatesCreated, stats.activityEvents, stats.viewed, stats.returned, stats.adopted], [1, 1, 0, 0, 0])
  assert.deepEqual([stats.unread, stats.reviewPending], [2, 2])
  const events = core.listActivity()
  assert.deepEqual(events.map((event) => event.at), [at0 - 86_400_000, at0])
  assert.equal(events[0].candidateId, second.candidate.id)
  assert.deepEqual(core.listCandidates().map((candidate) => candidate.attemptId), ['att-1', 'att-2'])
  const empty = core.yesterdayStats({ from: at0, to: at0 })
  assert.deepEqual([empty.candidatesCreated, empty.activityEvents, empty.reviewPending], [0, 0, 2])
  assert.throws(() => core.yesterdayStats({ from: at0 + 1, to: at0 }), (error: unknown) => error instanceof ResultHistoryError && error.code === 'INVALID_INPUT')
  const viewed = await core.markViewed({ origin: 'live', candidateId: second.candidate.id, actorId: 'leader' })
  assert.equal(viewed.ok, true)
  const afterView = core.yesterdayStats({ from: at0 - 86_400_000, to: at0 })
  assert.deepEqual([afterView.viewed, afterView.activityEvents], [1, 2])
})

// --- backup: empty files, large originals, empty directories, restore target

test('empty or truncated manifests are rejected and a failed preview never publishes a target', async (t) => {
  const world = await backupWorld(t)
  const manifestPath = join(world.backupDir, PROJECT_BACKUP_MANIFEST)
  writeFileSync(manifestPath, '')
  const emptyCheck = await verifyProjectBackup(world.backupDir)
  assert.equal(emptyCheck.ok, false)
  assert.ok(emptyCheck.errors.includes('MANIFEST_INVALID'))
  writeFileSync(manifestPath, '{"format":')
  const truncatedCheck = await verifyProjectBackup(world.backupDir)
  assert.equal(truncatedCheck.ok, false)
  assert.ok(truncatedCheck.errors.includes('MANIFEST_INVALID'))
  const target = join(world.root, 'restore-target')
  const preview = await previewProjectRestore({ backupDir: world.backupDir, targetDataRoot: target, newSpaceId: 'space-restored' })
  assert.equal(preview.ok, false)
  await assert.rejects(
    () => restoreProjectBackup({ backupDir: world.backupDir, targetDataRoot: target, newSpaceId: 'space-restored' }),
    (error: unknown) => error instanceof ProjectBackupError && error.code === 'RESTORE_PREFLIGHT_FAILED',
  )
  assert.equal(existsSync(target), false)
})

test('a multi-megabyte original round-trips through backup and restore with remapped identities', async (t) => {
  const content = Buffer.alloc(2_621_440)
  for (let index = 0; index < content.length; index += 1) content[index] = (index * 31 + 7) & 0xff
  const world = await backupWorld(t, content)
  assert.equal((await verifyProjectBackup(world.backupDir)).ok, true)
  const target = join(world.root, 'restore-target')
  const restored = await restoreProjectBackup({ backupDir: world.backupDir, targetDataRoot: target, newSpaceId: 'space-restored' })
  assert.equal(restored.ok, true)
  const newProjectId = restored.mappings.projects['proj-src']
  const newGrantId = restored.mappings.grants['grt-src']
  assert.match(newProjectId, /^prj-r-[a-f0-9]{24}$/)
  assert.notEqual(newProjectId, 'proj-src')
  const restoredPath = join(restored.target.workspaceRoot, 'projects', newProjectId, 'grants', newGrantId, world.rel)
  assert.deepEqual(readFileSync(restoredPath), content)
  assert.equal(restored.restored.originalFiles, 1)
  assert.equal(restored.activeGrants, 0)
  assert.equal(restored.activeBindings, 0)
})

test('verifyProjectBackup rejects unexpected empty directories left in the package tree', async (t) => {
  const world = await backupWorld(t)
  mkdirSync(join(world.backupDir, 'unexpected-empty', 'nested'), { recursive: true })
  const verification = await verifyProjectBackup(world.backupDir)
  assert.equal(verification.ok, false, 'an extra empty directory tree was accepted as an intact backup')
  assert.ok(verification.errors.some((error) => error.includes('unexpected-empty')), JSON.stringify(verification.errors))
})

test('preview and restore reject newSpaceId dot-dot instead of publishing outside spaces/', async (t) => {
  const world = await backupWorld(t)
  const target = join(world.root, 'restore-target')
  const preview = await previewProjectRestore({ backupDir: world.backupDir, targetDataRoot: target, newSpaceId: '..' })
  assert.equal(preview.ok, false, 'preview accepted newSpaceId ".."')
  assert.equal(preview.canRestore, false)
  assert.equal(newSpaceIdValid('..'), false, 'newSpaceIdValid accepts a parent-directory traversal segment')
  await assert.rejects(
    () => restoreProjectBackup({ backupDir: world.backupDir, targetDataRoot: target, newSpaceId: '..' }),
    (error: unknown) => error instanceof ProjectBackupError,
  )
  assert.equal(existsSync(join(target, 'workbench')), false, 'restore published workbench/ at the data root instead of spaces/<id>/')
})
