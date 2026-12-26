import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { openCatalog, type WorkbenchCatalog } from '../../../server/workbench-v2/catalog.ts'
import {
  ACTIVITY_SOURCES,
  ActivityLedgerError,
  authorizedProjectIds,
  listActivity,
  recordActivities,
  recordActivity,
  type RecordActivityInput,
} from '../../../server/workbench-v2/activity-ledger.ts'
import {
  YesterdayQueryError,
  queryYesterday,
  yesterdayRange,
  type QueryYesterdayOptions,
} from '../../../server/workbench-v2/yesterday-query.ts'
import { removeProjectGrant } from '../../../server/workbench-v2/grants.ts'

// Fixed clock: 2026-05-02 10:00 Asia/Shanghai. "Yesterday" is 2026-05-01 in Shanghai,
// i.e. the UTC half-open interval [2026-04-30T16:00:00.000Z, 2026-05-01T16:00:00.000Z).
const SHANGHAI_NOW = '2026-05-02T02:00:00.000Z'
const SHANGHAI_YESTERDAY_START = '2026-04-30T16:00:00.000Z'
const SHANGHAI_YESTERDAY_END = '2026-05-01T16:00:00.000Z'

interface Clock {
  now: number
}

function openSpace(
  t: { after(fn: () => void): void },
  options: { clock: Clock; spaceId?: string },
): { catalog: WorkbenchCatalog; root: string; businessRoot: string } {
  const spaceId = options.spaceId ?? 'space-a'
  const root = mkdtempSync(join(tmpdir(), 'no996-activity-ledger-'))
  const businessRoot = join(root, 'spaces', spaceId, 'workbench')
  const catalog = openCatalog({ businessRoot, spaceId, now: () => new Date(options.clock.now) })
  t.after(() => {
    try { catalog.close() } catch { /* already closed */ }
    rmSync(root, { recursive: true, force: true })
  })
  return { catalog, root, businessRoot }
}

function registerProject(
  catalog: WorkbenchCatalog,
  projectId: string,
  displayName: string,
  options: { grant?: boolean; status?: string; spaceId?: string } = {},
): string | null {
  const spaceId = options.spaceId ?? catalog.spaceId
  const now = catalog.nowIso()
  const real = `/synthetic/${spaceId}/${projectId}`
  catalog.run(
    `INSERT INTO projects(project_id, space_id, name, display_name, directory_ref, directory_real,
       binding_version, status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, ?, 'test', ?, ?)`,
    projectId, spaceId, projectId, displayName, `dir-${projectId}`, real, options.status ?? 'active', now, now,
  )
  if (options.grant === false) return null
  const grantId = `grt-${projectId}`
  catalog.run(
    `INSERT INTO project_grants(grant_id, space_id, project_id, kind, path_ref, path_real,
       grant_version, status, created_at, updated_at)
     VALUES (?, ?, ?, 'main', ?, ?, 1, 'active', ?, ?)`,
    grantId, spaceId, projectId, `dir-${projectId}`, real, now, now,
  )
  return grantId
}

function event(overrides: Partial<RecordActivityInput> = {}): RecordActivityInput {
  return {
    origin: 'live',
    actorType: 'human',
    actorId: 'user-north',
    occurredAt: '2026-05-01T02:00:00.000Z',
    projectId: 'prj-north',
    documentId: 'doc-1',
    pageId: 'page-1',
    action: 'document.edit',
    beforeVersion: 1,
    afterVersion: 2,
    taskId: null,
    attemptId: null,
    source: 'studio',
    sourceEventId: 'src-1',
    result: 'success',
    reason: null,
    visibility: 'space',
    targetRef: 'studio://documents/doc-1/versions/2',
    ...overrides,
  }
}

function queryOptions(catalog: WorkbenchCatalog, overrides: Partial<QueryYesterdayOptions> = {}): QueryYesterdayOptions {
  return {
    catalog,
    now: SHANGHAI_NOW,
    timeZone: 'Asia/Shanghai',
    connectedSources: [...ACTIVITY_SOURCES],
    ...overrides,
  }
}

function countRows(catalog: WorkbenchCatalog): number {
  return Number(catalog.get<{ n: number }>('SELECT COUNT(*) AS n FROM activity_events')!.n)
}

function isLedgerError(code: string) {
  return (error: unknown): boolean => error instanceof ActivityLedgerError && error.code === code
}

function isQueryError(code: string) {
  return (error: unknown): boolean => error instanceof YesterdayQueryError && error.code === code
}

test('recordActivity stores the full business summary in the existing activity_events schema and is idempotent', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')

  // The pre-existing catalog schema is used as-is: same columns, same schema version, no migration.
  const columns = catalog.all<{ name: string }>("PRAGMA table_info('activity_events')").map((column) => column.name)
  assert.deepEqual(columns, [
    'event_id', 'space_id', 'occurred_at', 'recorded_at', 'actor_type', 'actor_id',
    'project_id', 'document_id', 'page_id', 'action', 'before_version', 'after_version',
    'task_id', 'attempt_id', 'source', 'source_event_id', 'result', 'reason', 'visibility',
    'target_ref', 'metadata_json',
  ])
  assert.equal(catalog.meta().schemaVersion, 1)

  const input = event({
    actorType: 'ai',
    actorId: 'agent-writer',
    occurredAt: '2026-05-01T02:00:00+08:00', // = 2026-04-30T18:00:00Z, inside yesterday
    action: 'studio.generate',
    beforeVersion: 1,
    afterVersion: 2,
    taskId: 'task-1',
    attemptId: 'att-1',
    source: 'studio',
    sourceEventId: 'studio:save:1',
    result: 'success',
    visibility: 'space',
    targetRef: 'studio://documents/doc-1/versions/2',
    metadata: { artifactKind: 'version', model: 'synthetic-model', durationMs: 1200, retried: false, note: null },
  })
  const first = recordActivity({ catalog, event: input, idFactory: () => 'fixed-1' })
  assert.equal(first.created, true)
  assert.equal(first.duplicate, false)
  assert.equal(first.event.eventId, 'act-fixed-1')
  assert.equal(first.event.spaceId, 'space-a')
  assert.equal(first.event.origin, 'live')
  assert.equal(first.event.occurredAt, '2026-04-30T18:00:00.000Z', 'occurred_at is normalized to UTC ISO')
  assert.equal(first.event.recordedAt, SHANGHAI_NOW, 'recorded_at comes from the catalog clock')
  assert.equal(first.event.actorType, 'ai')
  assert.equal(first.event.actorId, 'agent-writer')
  assert.equal(first.event.projectId, 'prj-north')
  assert.equal(first.event.documentId, 'doc-1')
  assert.equal(first.event.pageId, 'page-1')
  assert.equal(first.event.action, 'studio.generate')
  assert.equal(first.event.beforeVersion, 1)
  assert.equal(first.event.afterVersion, 2)
  assert.equal(first.event.taskId, 'task-1')
  assert.equal(first.event.attemptId, 'att-1')
  assert.equal(first.event.source, 'studio')
  assert.equal(first.event.sourceEventId, 'studio:save:1')
  assert.equal(first.event.result, 'success')
  assert.equal(first.event.reason, null)
  assert.equal(first.event.visibility, 'space')
  assert.equal(first.event.targetRef, 'studio://documents/doc-1/versions/2')
  assert.deepEqual(first.event.metadata, { artifactKind: 'version', durationMs: 1200, model: 'synthetic-model', note: null, retried: false })

  // Duplicate push of the same original event: same content returns the original row, no second row.
  const second = recordActivity({ catalog, event: input, idFactory: () => 'fixed-2' })
  assert.equal(second.created, false)
  assert.equal(second.duplicate, true)
  assert.equal(second.event.eventId, 'act-fixed-1')
  assert.equal(countRows(catalog), 1)

  // Same key with different content is a conflict, never an overwrite.
  assert.throws(
    () => recordActivity({ catalog, event: { ...input, afterVersion: 3 } }),
    isLedgerError('ACTIVITY_EVENT_CONFLICT'),
  )
  assert.equal(countRows(catalog), 1)

  // Stored metadata carries the ledger's own live-origin marker and no caller content beyond the summary.
  const raw = catalog.get<{ metadata_json: string }>("SELECT metadata_json FROM activity_events WHERE event_id = 'act-fixed-1'")!
  assert.equal(JSON.parse(raw.metadata_json).ledgerOrigin, 'live')

  // Same task, different operations are separate business actions.
  const third = recordActivity({
    catalog,
    event: { ...input, sourceEventId: 'studio:save:2', action: 'document.edit', actorType: 'human', actorId: 'user-north', beforeVersion: 2, afterVersion: 3 },
  })
  assert.equal(third.created, true)
  assert.equal(third.event.taskId, 'task-1')
  assert.equal(countRows(catalog), 2)

  // The dedupe key includes the source: a different trusted source with the same event id is a distinct key.
  const fourth = recordActivity({
    catalog,
    event: { ...input, source: 'delivery', sourceEventId: 'studio:save:1', action: 'delivery.record' },
  })
  assert.equal(fourth.created, true)
  assert.equal(countRows(catalog), 3)

  // Events for a project outside the current space are never accepted.
  assert.throws(() => recordActivity({ catalog, event: event({ projectId: 'prj-ghost', sourceEventId: 'ghost-write' }) }), isLedgerError('ACTIVITY_PROJECT_UNKNOWN'))
  assert.throws(() => recordActivity({ catalog, spaceId: 'space-b', event: event({ sourceEventId: 'wrong-space' }) }), isLedgerError('ACTIVITY_SPACE_MISMATCH'))
  assert.equal(countRows(catalog), 3)
})

test('recordActivities writes one row per original event and rolls back the whole batch on conflict', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')

  const batch = recordActivities({
    catalog,
    events: [
      event({ sourceEventId: 'batch-1', taskId: 'task-9', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', result: 'pending' }),
      // same original event delivered twice by two notification paths -> counted once
      event({ sourceEventId: 'batch-1', taskId: 'task-9', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', result: 'pending' }),
      event({ sourceEventId: 'batch-2', taskId: 'task-9', action: 'delivery.record', actorType: 'plugin', actorId: 'plugin-delivery', result: 'success' }),
    ],
  })
  assert.equal(batch.created, 2)
  assert.equal(batch.duplicates, 1)
  assert.equal(batch.events.length, 3)
  assert.equal(countRows(catalog), 2)

  // A conflict on the second row rolls the first row back too: no half batch in the ledger.
  assert.throws(() => recordActivities({
    catalog,
    events: [
      event({ sourceEventId: 'batch-3', taskId: 'task-9' }),
      event({ sourceEventId: 'batch-1', taskId: 'task-9', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', result: 'success' }),
    ],
  }), isLedgerError('ACTIVITY_EVENT_CONFLICT'))
  assert.equal(countRows(catalog), 2)
  assert.equal(catalog.get<{ n: number }>("SELECT COUNT(*) AS n FROM activity_events WHERE source_event_id = 'batch-3'")!.n, 0)
})

test('demo, external, replay and unknown origins are rejected at write time and raw replay rows are excluded on read', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')

  for (const origin of ['demo', 'external', 'replay', 'unknown', undefined] as const) {
    assert.throws(
      () => recordActivity({ catalog, event: event({ origin: origin as never, sourceEventId: `bad-${String(origin)}` }) }),
      isLedgerError('ACTIVITY_ORIGIN_NOT_LIVE'),
    )
  }
  assert.throws(() => recordActivity({ catalog, event: event({ source: 'demo' as never }) }), isLedgerError('ACTIVITY_SOURCE_NOT_ALLOWED'))
  assert.throws(() => recordActivity({ catalog, event: event({ actorType: 'robot' as never }) }), isLedgerError('ACTIVITY_INVALID'))
  assert.throws(() => recordActivity({ catalog, event: event({ occurredAt: 'yesterday-ish' }) }), isLedgerError('ACTIVITY_INVALID'))
  assert.equal(countRows(catalog), 0)

  // Raw rows that bypassed the ledger (replay marker, external marker, no provenance at all) are excluded on read.
  const insertRaw = (eventId: string, metadataJson: string, sourceEventId: string): void => {
    catalog.run(
      `INSERT INTO activity_events(event_id, space_id, occurred_at, recorded_at, actor_type, actor_id,
         project_id, document_id, action, source, source_event_id, result, visibility, metadata_json)
       VALUES (?, 'space-a', '2026-05-01T03:00:00.000Z', ?, 'ai', 'agent', 'prj-north', 'doc-1',
         'studio.generate', 'studio', ?, 'success', 'space', ?)`,
      eventId, SHANGHAI_NOW, sourceEventId, metadataJson,
    )
  }
  insertRaw('raw-demo', '{"ledgerOrigin":"demo"}', 'raw-1')
  insertRaw('raw-external', '{"ledgerOrigin":"external"}', 'raw-2')
  insertRaw('raw-missing', '{"note":"no provenance"}', 'raw-3')
  assert.equal(countRows(catalog), 3)

  const listed = listActivity({ catalog, filters: { from: SHANGHAI_YESTERDAY_START, to: SHANGHAI_YESTERDAY_END } })
  assert.deepEqual(listed.items, [])
  const result = queryYesterday(queryOptions(catalog))
  assert.deepEqual(result.items, [])
  assert.equal(result.summary.events, 0)
  assert.equal(result.coverage.state, 'empty')
  assert.equal(result.coverage.complete, true)
})

test('actor types stay explicit (human edits are not AI) and prompts, bodies or secrets are rejected', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')

  const human = recordActivity({ catalog, event: event({ actorType: 'human', actorId: 'user-north', action: 'document.edit', source: 'manual', sourceEventId: 'manual-1', beforeVersion: 1, afterVersion: 2 }) })
  const ai = recordActivity({ catalog, event: event({ actorType: 'ai', actorId: 'agent-writer', action: 'studio.generate', source: 'studio', sourceEventId: 'studio-1', beforeVersion: 2, afterVersion: 3 }) })
  const plugin = recordActivity({ catalog, event: event({ actorType: 'plugin', actorId: 'plugin-video', action: 'plugin.test', source: 'plugin', sourceEventId: 'plugin-1', result: 'failed', reason: 'plugin-timeout' }) })
  assert.equal(human.event.actorType, 'human')
  assert.equal(human.event.source, 'manual')
  assert.equal(ai.event.actorType, 'ai')
  assert.equal(plugin.event.actorType, 'plugin')
  assert.equal(plugin.event.result, 'failed')
  assert.equal(plugin.event.reason, 'plugin-timeout')

  const humanOnly = listActivity({ catalog, filters: { actorType: 'human', from: SHANGHAI_YESTERDAY_START, to: SHANGHAI_YESTERDAY_END } })
  assert.deepEqual(humanOnly.items.map((item) => item.eventId), [human.event.eventId])
  const pluginOnly = listActivity({ catalog, filters: { actorType: 'plugin', result: 'failed' } })
  assert.deepEqual(pluginOnly.items.map((item) => item.eventId), [plugin.event.eventId])

  const rejected = (input: RecordActivityInput): void => {
    assert.throws(() => recordActivity({ catalog, event: input }), isLedgerError('ACTIVITY_CONTENT_REJECTED'))
  }
  rejected(event({ sourceEventId: 'bad-1', reason: '这是一段完整的用户提示词'.repeat(40) }))
  rejected(event({ sourceEventId: 'bad-2', reason: 'Authorization: Bearer sk-abcdefghijklmnopqrstuvwx' }))
  rejected(event({ sourceEventId: 'bad-3', metadata: { prompt: '请写一篇完整文案' } as never }))
  rejected(event({ sourceEventId: 'bad-4', metadata: { note: 'Bearer abcdefghijklmnopqrstuvwxyz012345' } }))
  rejected(event({ sourceEventId: 'bad-5', metadata: { body: '正文' } as never }))
  rejected(event({ sourceEventId: 'bad-6', metadata: { ledgerOrigin: 'demo' } as never }))
  assert.equal(countRows(catalog), 3, 'rejected content never reaches the ledger')
})

test('ledger survives restart, keeps one row per business action and orders delayed backfills by occurrence', (t) => {
  const clock: Clock = { now: Date.parse('2026-05-02T03:00:00.000Z') }
  const root = mkdtempSync(join(tmpdir(), 'no996-activity-restart-'))
  const businessRoot = join(root, 'spaces', 'space-a', 'workbench')
  let catalog = openCatalog({ businessRoot, spaceId: 'space-a', now: () => new Date(clock.now) })
  try {
    registerProject(catalog, 'prj-north', '首发稿')
    // Out-of-order backfill: the 09:00 event arrives first, then 01:00, then 05:00.
    recordActivity({ catalog, event: event({ sourceEventId: 'order-3', occurredAt: '2026-05-01T09:00:00.000Z', action: 'document.edit', afterVersion: 4, beforeVersion: 3 }) })
    const e1 = recordActivity({ catalog, event: event({ sourceEventId: 'order-1', occurredAt: '2026-05-01T01:00:00.000Z', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', afterVersion: 2, beforeVersion: 1 }) })
    recordActivity({ catalog, event: event({ sourceEventId: 'order-2', occurredAt: '2026-05-01T05:00:00.000Z', action: 'plugin.test', actorType: 'plugin', actorId: 'plugin-video', result: 'failed', reason: 'plugin-timeout' }) })
    // Retried notification for the same original event: still three business actions.
    const duplicate = recordActivity({ catalog, event: event({ sourceEventId: 'order-1', occurredAt: '2026-05-01T01:00:00.000Z', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', afterVersion: 2, beforeVersion: 1 }) })
    assert.equal(duplicate.duplicate, true)
    assert.equal(e1.event.recordedAt, '2026-05-02T03:00:00.000Z', 'backfilled events keep their occurrence time but record the later write time')
    assert.equal(countRows(catalog), 3)

    catalog.close()
    catalog = openCatalog({ businessRoot, spaceId: 'space-a', now: () => new Date(clock.now) })
    const listed = listActivity({ catalog, filters: { from: SHANGHAI_YESTERDAY_START, to: SHANGHAI_YESTERDAY_END } })
    assert.deepEqual(listed.items.map((item) => item.sourceEventId), ['order-1', 'order-2', 'order-3'])
    assert.deepEqual(listed.items.map((item) => item.occurredAt), ['2026-05-01T01:00:00.000Z', '2026-05-01T05:00:00.000Z', '2026-05-01T09:00:00.000Z'])
    // The unique key survived the restart: the same push is still a duplicate, not a fourth action.
    const again = recordActivity({ catalog, event: event({ sourceEventId: 'order-1', occurredAt: '2026-05-01T01:00:00.000Z', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', afterVersion: 2, beforeVersion: 1 }) })
    assert.equal(again.duplicate, true)
    assert.equal(again.event.eventId, e1.event.eventId)
    assert.equal(countRows(catalog), 3)
    // Delayed backfill is found by occurred_at, not by recorded_at.
    const yesterday = queryYesterday(queryOptions(catalog))
    assert.deepEqual(yesterday.items.map((item) => item.sourceEventId), ['order-1', 'order-2', 'order-3'])
    assert.equal(yesterday.items[0].recordedAt, '2026-05-02T03:00:00.000Z')
  } finally {
    try { catalog.close() } catch { /* already closed */ }
    rmSync(root, { recursive: true, force: true })
  }
})

test('yesterdayRange uses the user calendar day in Asia/Shanghai and converts to UTC half-open bounds', () => {
  const range = yesterdayRange(new Date(SHANGHAI_NOW), 'Asia/Shanghai')
  assert.equal(range.timeZone, 'Asia/Shanghai')
  assert.equal(range.now, SHANGHAI_NOW)
  assert.equal(range.today, '2026-05-02')
  assert.equal(range.yesterday, '2026-05-01')
  assert.equal(range.start, SHANGHAI_YESTERDAY_START)
  assert.equal(range.end, SHANGHAI_YESTERDAY_END)
  assert.equal(range.startMs, Date.parse(SHANGHAI_YESTERDAY_START))
  assert.equal(range.endMs, Date.parse(SHANGHAI_YESTERDAY_END))
  assert.equal(range.durationHours, 24)

  // Exactly at local midnight of May 2 (00:00 +08:00): yesterday is still May 1 and ends "now".
  const atMidnight = yesterdayRange(new Date('2026-05-01T16:00:00.000Z'), 'Asia/Shanghai')
  assert.equal(atMidnight.today, '2026-05-02')
  assert.equal(atMidnight.yesterday, '2026-05-01')
  assert.equal(atMidnight.start, range.start)
  assert.equal(atMidnight.end, range.end)

  // Just before local midnight belongs to May 1 as "today", so "yesterday" is April 30.
  const beforeMidnight = yesterdayRange(new Date('2026-05-01T15:59:59.999Z'), 'Asia/Shanghai')
  assert.equal(beforeMidnight.today, '2026-05-01')
  assert.equal(beforeMidnight.yesterday, '2026-04-30')
  assert.equal(beforeMidnight.start, '2026-04-29T16:00:00.000Z')
  assert.equal(beforeMidnight.end, '2026-04-30T16:00:00.000Z')

  // UTC users get UTC calendar days; this is a calendar-day computation, not "now minus 24 hours".
  const utc = yesterdayRange('2026-05-02T10:00:00.000Z', 'UTC')
  assert.equal(utc.yesterday, '2026-05-01')
  assert.equal(utc.start, '2026-05-01T00:00:00.000Z')
  assert.equal(utc.end, '2026-05-02T00:00:00.000Z')
  assert.equal(utc.durationHours, 24)

  // Month boundary.
  const monthEdge = yesterdayRange('2026-06-01T01:00:00.000Z', 'Asia/Shanghai')
  assert.equal(monthEdge.today, '2026-06-01')
  assert.equal(monthEdge.yesterday, '2026-05-31')
  assert.equal(monthEdge.start, '2026-05-30T16:00:00.000Z')
  assert.equal(monthEdge.end, '2026-05-31T16:00:00.000Z')
})

test('yesterdayRange handles 23h and 25h DST days and rejects missing or unknown time zones', () => {
  // America/New_York springs forward on 2026-03-08: EST (-05:00) -> EDT (-04:00), a 23h day.
  const spring = yesterdayRange('2026-03-09T14:00:00.000Z', 'America/New_York') // 10:00 EDT on Mar 9
  assert.equal(spring.today, '2026-03-09')
  assert.equal(spring.yesterday, '2026-03-08')
  assert.equal(spring.start, '2026-03-08T05:00:00.000Z')
  assert.equal(spring.end, '2026-03-09T04:00:00.000Z')
  assert.equal(spring.durationHours, 23)

  // America/New_York falls back on 2026-11-01: EDT (-04:00) -> EST (-05:00), a 25h day.
  const fall = yesterdayRange('2026-11-02T15:00:00.000Z', 'America/New_York') // 10:00 EST on Nov 2
  assert.equal(fall.today, '2026-11-02')
  assert.equal(fall.yesterday, '2026-11-01')
  assert.equal(fall.start, '2026-11-01T04:00:00.000Z')
  assert.equal(fall.end, '2026-11-02T05:00:00.000Z')
  assert.equal(fall.durationHours, 25)

  // Europe/Berlin springs forward on 2026-03-29.
  const berlin = yesterdayRange('2026-03-30T08:00:00.000Z', 'Europe/Berlin')
  assert.equal(berlin.yesterday, '2026-03-29')
  assert.equal(berlin.start, '2026-03-28T23:00:00.000Z')
  assert.equal(berlin.end, '2026-03-29T22:00:00.000Z')
  assert.equal(berlin.durationHours, 23)

  // Unknown time zone: ask, never guess and never fall back to UTC or now-24h.
  assert.throws(() => yesterdayRange(SHANGHAI_NOW, ''), isQueryError('TIME_ZONE_REQUIRED'))
  assert.throws(() => yesterdayRange(SHANGHAI_NOW, undefined as never), isQueryError('TIME_ZONE_REQUIRED'))
  assert.throws(() => yesterdayRange(SHANGHAI_NOW, 'Mars/Olympus'), isQueryError('TIME_ZONE_UNKNOWN'))
  assert.throws(() => yesterdayRange('not-a-clock', 'Asia/Shanghai'), isQueryError('CLOCK_INVALID'))
  assert.throws(() => yesterdayRange(new Date(Number.NaN), 'Asia/Shanghai'), isQueryError('CLOCK_INVALID'))
})

test('queryYesterday filters by occurred_at with half-open bounds and ignores recorded_at', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')
  const add = (sourceEventId: string, occurredAt: string): string => recordActivity({ catalog, event: event({ sourceEventId, occurredAt }) }).event.eventId

  add('before-start', '2026-04-30T15:59:59.999Z')
  const atStart = add('at-start', SHANGHAI_YESTERDAY_START)
  const lateNight = add('late-night', '2026-05-01T15:59:59.999Z') // 23:59:59.999 Shanghai, still May 1
  add('at-end', SHANGHAI_YESTERDAY_END) // 00:00:00.000 Shanghai May 2 -> excluded
  add('after-end', '2026-05-01T16:00:00.001Z')

  // Delayed backfill: happened yesterday 23:00 Shanghai, only written today 10:00 Shanghai.
  clock.now = Date.parse(SHANGHAI_NOW)
  const delayed = recordActivity({ catalog, event: event({ sourceEventId: 'delayed-backfill', occurredAt: '2026-05-01T15:00:00.000Z' }) }).event
  assert.equal(delayed.recordedAt, SHANGHAI_NOW)

  // Occurred today but recorded_at points to yesterday (clock moved back): excluded because the query uses occurred_at.
  clock.now = Date.parse('2026-05-01T15:30:00.000Z')
  const today = recordActivity({ catalog, event: event({ sourceEventId: 'today-recorded-yesterday', occurredAt: '2026-05-02T01:00:00.000Z' }) }).event
  assert.equal(today.recordedAt, '2026-05-01T15:30:00.000Z')
  clock.now = Date.parse(SHANGHAI_NOW)

  const result = queryYesterday(queryOptions(catalog))
  assert.equal(result.spaceId, 'space-a')
  assert.equal(result.range.start, SHANGHAI_YESTERDAY_START)
  assert.equal(result.range.end, SHANGHAI_YESTERDAY_END)
  assert.deepEqual(result.items.map((item) => item.eventId), [atStart, delayed.eventId, lateNight])
  assert.deepEqual(result.items.map((item) => item.occurredAt), [SHANGHAI_YESTERDAY_START, '2026-05-01T15:00:00.000Z', '2026-05-01T15:59:59.999Z'])
  const visibleIds = new Set(result.items.map((item) => item.eventId))
  for (const excludedSourceEventId of ['before-start', 'at-end', 'after-end', 'today-recorded-yesterday']) {
    const row = catalog.get<{ event_id: string }>('SELECT event_id FROM activity_events WHERE source_event_id = ?', excludedSourceEventId)!
    assert.equal(visibleIds.has(row.event_id), false, `${excludedSourceEventId} must stay outside yesterday`)
  }
  const delayedItem = result.items.find((item) => item.eventId === delayed.eventId)!
  assert.equal(delayedItem.recordedAt, SHANGHAI_NOW, 'delayed backfill is visible because occurred_at is inside the range')
  assert.equal(result.summary.events, 3)
})

test('queryYesterday isolates same-named projects across spaces and hides revoked or unknown projects without leaking', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const north = openSpace(t, { clock, spaceId: 'space-a' })
  const south = openSpace(t, { clock, spaceId: 'space-b' })
  registerProject(north.catalog, 'prj-north', '首发稿')
  registerProject(south.catalog, 'prj-south', '首发稿')
  recordActivity({ catalog: north.catalog, event: event({ projectId: 'prj-north', documentId: 'doc-north', sourceEventId: 'north-1', targetRef: 'studio://documents/doc-north/versions/2' }) })
  recordActivity({ catalog: south.catalog, event: event({ projectId: 'prj-south', documentId: 'doc-south', sourceEventId: 'south-1', targetRef: 'studio://documents/doc-south/versions/9' }) })

  // Both projects are called "首发稿"; the query returns only the current space's own project.
  const northResult = queryYesterday(queryOptions(north.catalog))
  assert.equal(northResult.items.length, 1)
  assert.equal(northResult.items[0].projectId, 'prj-north')
  assert.equal(northResult.items[0].projectName, '首发稿')
  assert.equal(northResult.items[0].documentId, 'doc-north')
  assert.equal(northResult.items[0].artifact?.ref, 'studio://documents/doc-north/versions/2')
  const northJson = JSON.stringify(northResult)
  for (const secret of ['prj-south', 'doc-south', 'south-1', 'documents/doc-south']) assert.ok(!northJson.includes(secret), `south shore leaked: ${secret}`)
  const southResult = queryYesterday(queryOptions(south.catalog))
  assert.deepEqual(southResult.items.map((item) => item.documentId), ['doc-south'])
  assert.equal(southResult.items[0].projectId, 'prj-south')

  // Raw rows injected into the north catalog: another space's row, and a ghost project in this space.
  const insert = (eventId: string, spaceId: string, projectId: string | null, sourceEventId: string): void => {
    north.catalog.run(
      `INSERT INTO activity_events(event_id, space_id, occurred_at, recorded_at, actor_type, actor_id,
         project_id, document_id, action, source, source_event_id, result, visibility, metadata_json)
       VALUES (?, ?, '2026-05-01T03:00:00.000Z', ?, 'ai', 'agent', ?, 'doc-ghost', 'studio.generate', 'studio', ?, 'success', 'space', '{"ledgerOrigin":"live"}')`,
      eventId, spaceId, SHANGHAI_NOW, projectId, sourceEventId,
    )
  }
  insert('raw-south-space', 'space-b', 'prj-south', 'raw-cross-1')
  insert('raw-ghost-project', 'space-a', 'prj-ghost', 'raw-cross-2')
  const stillNorth = queryYesterday(queryOptions(north.catalog))
  assert.deepEqual(stillNorth.items.map((item) => item.eventId), [northResult.items[0].eventId])
  const stillJson = JSON.stringify(stillNorth)
  for (const secret of ['prj-south', 'raw-south-space', 'raw-ghost-project', 'doc-ghost', 'ghost']) assert.ok(!stillJson.includes(secret), `hidden row leaked: ${secret}`)

  // Revoke the only active grant: titles, counts and links all disappear.
  const removed = removeProjectGrant({ catalog: north.catalog, projectId: 'prj-north', grantId: 'grt-prj-north' })
  assert.equal(removed.ok, true)
  assert.equal(authorizedProjectIds(north.catalog).has('prj-north'), false)
  const afterRevoke = queryYesterday(queryOptions(north.catalog))
  assert.deepEqual(afterRevoke.items, [])
  assert.equal(afterRevoke.summary.events, 0)
  assert.deepEqual(afterRevoke.projects, [])
  const revokedJson = JSON.stringify(afterRevoke)
  for (const secret of ['首发稿', 'prj-north', 'doc-north', 'documents/doc-north']) assert.ok(!revokedJson.includes(secret), `revoked project leaked: ${secret}`)
  assert.equal(afterRevoke.coverage.state, 'empty')

  // An active grant on an inactive project is still not visible.
  north.catalog.run("UPDATE projects SET status = 'denied' WHERE project_id = 'prj-north'")
  north.catalog.run("UPDATE project_grants SET status = 'active' WHERE grant_id = 'grt-prj-north'")
  assert.equal(authorizedProjectIds(north.catalog).has('prj-north'), false)
  assert.deepEqual(queryYesterday(queryOptions(north.catalog)).items, [])
})

test('queryYesterday pages visible events stably, reports truncation and skips hidden rows without consuming pages', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')
  registerProject(catalog, 'prj-revoked', '已撤权项目')
  removeProjectGrant({ catalog, projectId: 'prj-revoked', grantId: 'grt-prj-revoked' })
  for (let index = 0; index < 3; index += 1) {
    recordActivity({ catalog, event: event({ projectId: 'prj-revoked', documentId: `doc-revoked-${index}`, sourceEventId: `revoked-${index}`, occurredAt: `2026-05-01T0${index + 1}:00:00.000Z` }) })
  }
  recordActivity({ catalog, event: event({ eventId: 'act-a', sourceEventId: 'north-a', occurredAt: '2026-05-01T02:00:00.000Z' }) })
  recordActivity({ catalog, event: event({ eventId: 'act-b', sourceEventId: 'north-b', occurredAt: '2026-05-01T02:00:00.000Z' }) })
  recordActivity({ catalog, event: event({ eventId: 'act-c', sourceEventId: 'north-c', occurredAt: '2026-05-01T03:00:00.000Z' }) })

  const page1 = queryYesterday(queryOptions(catalog, { page: { limit: 2 } }))
  // act-a and act-b share occurred_at; event_id breaks the tie so paging is stable.
  assert.deepEqual(page1.items.map((item) => item.eventId), ['act-a', 'act-b'])
  assert.equal(page1.page.limit, 2)
  assert.equal(page1.page.returned, 2)
  assert.equal(page1.page.hasMore, true)
  assert.equal(typeof page1.page.nextCursor, 'string')
  assert.equal(page1.coverage.state, 'partial')
  assert.equal(page1.coverage.complete, false)
  assert.equal(page1.coverage.truncated, true)
  assert.deepEqual(page1.coverage.gaps.map((gap) => gap.code), ['page-truncated'])
  assert.equal(page1.summary.events, 2, 'summary only covers the returned page')

  const page2 = queryYesterday(queryOptions(catalog, { page: { limit: 2, cursor: page1.page.nextCursor } }))
  assert.deepEqual(page2.items.map((item) => item.eventId), ['act-c'])
  assert.equal(page2.page.hasMore, false)
  assert.equal(page2.page.nextCursor, null)
  assert.equal(page2.coverage.state, 'complete')
  assert.equal(page2.coverage.complete, true)
  assert.equal(page2.coverage.truncated, false)
  assert.deepEqual(page2.coverage.gaps, [])
  assert.equal(page2.summary.events, 1)
  assert.deepEqual([...page1.items, ...page2.items].map((item) => item.eventId).sort(), ['act-a', 'act-b', 'act-c'])

  // Hidden rows never appear and never produce an extra page: 1 authorized event left with limit 1 => no more pages.
  const lastPage = queryYesterday(queryOptions(catalog, { page: { limit: 1, cursor: page1.page.nextCursor } }))
  assert.deepEqual(lastPage.items.map((item) => item.eventId), ['act-c'])
  assert.equal(lastPage.page.hasMore, false)
  assert.equal(lastPage.coverage.state, 'complete')
  assert.ok(!JSON.stringify([page1, page2, lastPage]).includes('prj-revoked'))
  assert.ok(!JSON.stringify([page1, page2, lastPage]).includes('已撤权项目'))

  assert.throws(() => queryYesterday(queryOptions(catalog, { page: { limit: 2, cursor: 'not-a-cursor' } })), isLedgerError('ACTIVITY_CURSOR_INVALID'))
  assert.throws(() => queryYesterday(queryOptions(catalog, { page: { limit: 0 } })), isLedgerError('ACTIVITY_LIMIT_INVALID'))
  assert.throws(() => queryYesterday(queryOptions(catalog, { page: { limit: 201 } })), isLedgerError('ACTIVITY_LIMIT_INVALID'))
})

test('coverage distinguishes no records, unconnected sources and no wired source at all', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')

  // Nothing wired in: "unavailable", never "empty".
  const none = queryYesterday(queryOptions(catalog, { connectedSources: [] }))
  assert.equal(none.coverage.state, 'unavailable')
  assert.equal(none.coverage.complete, false)
  assert.equal(none.coverage.gaps[0].code, 'no-sources-connected')
  assert.deepEqual(none.coverage.unconnectedSources, [...ACTIVITY_SOURCES])
  assert.deepEqual(none.items, [])
  assert.equal(none.summary.events, 0)

  // Only studio wired in: partial coverage with one gap per unwired source, even though zero rows are visible.
  const partial = queryYesterday(queryOptions(catalog, { connectedSources: ['studio'] }))
  assert.equal(partial.coverage.state, 'partial')
  assert.equal(partial.coverage.complete, false)
  assert.deepEqual(partial.coverage.gaps.map((gap) => gap.code), ['source-not-connected', 'source-not-connected', 'source-not-connected', 'source-not-connected'])
  assert.deepEqual(partial.coverage.gaps.map((gap) => gap.source), ['delivery', 'batch', 'plugin', 'manual'])
  assert.deepEqual(partial.coverage.connectedSources, ['studio'])

  // All five wired in and zero visible rows: confirmed empty (无记录), distinct from 未接入.
  const empty = queryYesterday(queryOptions(catalog))
  assert.equal(empty.coverage.state, 'empty')
  assert.equal(empty.coverage.complete, true)
  assert.deepEqual(empty.coverage.gaps, [])
  assert.equal(empty.coverage.truncated, false)

  recordActivity({ catalog, event: event({ sourceEventId: 'studio-1' }) })
  const complete = queryYesterday(queryOptions(catalog))
  assert.equal(complete.coverage.state, 'complete')
  assert.equal(complete.coverage.complete, true)
  assert.equal(complete.coverage.truncated, false)

  assert.throws(() => queryYesterday(queryOptions(catalog, { connectedSources: ['demo' as never] })), isQueryError('QUERY_OPTIONS_INVALID'))
  assert.throws(() => queryYesterday({ ...queryOptions(catalog), timeZone: 'Nowhere/Land' }), isQueryError('TIME_ZONE_UNKNOWN'))
})

test('queryYesterday keeps yesterday result immutable and refreshes current state, counting cross-midnight completion only as now', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')

  const addAttempt = (attemptId: string, status: string, updatedAt: string, failureStage: string | null): void => {
    catalog.run(
      `INSERT INTO attempts(attempt_id, space_id, request_id, fingerprint, project_id, page_id, document_id,
         action_id, base_revision, input_json, status, failure_stage, created_at, updated_at)
       VALUES (?, 'space-a', ?, 'fp', 'prj-north', 'page-1', 'doc-1', 'document.save', 1, '{}', ?, ?, ?, ?)`,
      attemptId, `req-${attemptId}`, status, failureStage, updatedAt, updatedAt,
    )
  }
  const addStep = (attemptId: string, step: string, status: string, reason: string | null, artifactVersion: number | null = null): void => {
    catalog.run(
      `INSERT INTO attempt_steps(space_id, attempt_id, step, status, artifact_version, reason, updated_at)
       VALUES ('space-a', ?, ?, ?, ?, ?, ?)`,
      attemptId, step, status, artifactVersion, reason, SHANGHAI_NOW,
    )
  }

  addAttempt('att-cross', 'running', '2026-05-01T15:50:00.000Z', null) // as of yesterday: still running
  addAttempt('att-failed', 'failed', '2026-05-01T16:20:00.000Z', 'save') // failed today 00:20 Shanghai
  addStep('att-failed', 'save', 'failed', 'disk-full')
  addAttempt('att-done', 'saved', '2026-05-01T12:00:00.000Z', null)
  addStep('att-done', 'save', 'done', null, 2)

  const edit = recordActivity({ catalog, event: event({ sourceEventId: 'edit', occurredAt: '2026-05-01T02:30:00.000Z', action: 'document.edit', targetRef: 'studio://documents/doc-1/versions/3' }) }).event
  const pluginFail = recordActivity({ catalog, event: event({ sourceEventId: 'plugin-fail', action: 'plugin.test', actorType: 'plugin', actorId: 'plugin-video', occurredAt: '2026-05-01T06:00:00.000Z', result: 'failed', reason: 'plugin-timeout', attemptId: null }) }).event
  const done = recordActivity({ catalog, event: event({ sourceEventId: 'done', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', occurredAt: '2026-05-01T12:00:00.000Z', result: 'success', attemptId: 'att-done', targetRef: 'studio://documents/doc-1/versions/2' }) }).event
  const cross = recordActivity({ catalog, event: event({ sourceEventId: 'cross', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', occurredAt: '2026-05-01T15:50:00.000Z', result: 'pending', attemptId: 'att-cross', targetRef: 'studio://documents/doc-1/versions/2' }) }).event
  const failed = recordActivity({ catalog, event: event({ sourceEventId: 'failed', action: 'studio.generate', actorType: 'ai', actorId: 'agent-writer', occurredAt: '2026-05-01T15:55:00.000Z', result: 'pending', attemptId: 'att-failed' }) }).event

  // Now it is 10:00 Shanghai on May 2: att-cross finished at 00:10 Shanghai (today), att-failed failed at 00:20 today.
  catalog.run("UPDATE attempts SET status = 'saved', updated_at = '2026-05-01T16:10:00.000Z' WHERE attempt_id = 'att-cross'")
  addStep('att-cross', 'save', 'done', null, 2)

  const result = queryYesterday(queryOptions(catalog))
  assert.deepEqual(result.items.map((item) => item.eventId), [edit.eventId, pluginFail.eventId, done.eventId, cross.eventId, failed.eventId])
  const byId = new Map(result.items.map((item) => [item.eventId, item]))

  const crossItem = byId.get(cross.eventId)!
  assert.equal(crossItem.resultAtTime, 'pending', 'the result at the time is never rewritten')
  assert.equal(crossItem.reasonAtTime, null)
  assert.equal(crossItem.statusNow, 'completed')
  assert.equal(crossItem.unfinishedReason, null)
  assert.equal(crossItem.current?.status, 'saved')
  assert.equal(crossItem.current?.completed, true)
  assert.equal(crossItem.current?.updatedAt, '2026-05-01T16:10:00.000Z')
  assert.equal(crossItem.current?.completedAfterRange, true, 'completed at 00:10 Shanghai on May 2, after the yesterday range ended')
  assert.equal(crossItem.current?.version, 2)

  const failedItem = byId.get(failed.eventId)!
  assert.equal(failedItem.resultAtTime, 'pending')
  assert.equal(failedItem.statusNow, 'failed')
  assert.equal(failedItem.unfinishedReason, 'disk-full')
  assert.equal(failedItem.current?.failureStage, 'save')
  assert.equal(failedItem.current?.completedAfterRange, false)

  const pluginItem = byId.get(pluginFail.eventId)!
  assert.equal(pluginItem.resultAtTime, 'failed')
  assert.equal(pluginItem.reasonAtTime, 'plugin-timeout')
  assert.equal(pluginItem.statusNow, 'failed')
  assert.equal(pluginItem.unfinishedReason, 'plugin-timeout')
  assert.equal(pluginItem.current, null)

  const doneItem = byId.get(done.eventId)!
  assert.equal(doneItem.statusNow, 'completed')
  assert.equal(doneItem.current?.version, 2)
  assert.equal(doneItem.current?.completedAfterRange, false)

  // Cross-midnight completion only updates "now": it is not counted as succeeded yesterday.
  assert.equal(result.summary.succeededAtTime, 2, 'edit + done succeeded yesterday; the cross-midnight completion did not')
  assert.equal(result.summary.failedAtTime, 1)
  assert.equal(result.summary.pendingAtTime, 2)
  assert.equal(result.summary.completedAfterRange, 1)
  assert.deepEqual(result.summary.completedAfterRangeEventIds, [cross.eventId])
  assert.equal(result.summary.unfinishedNow, 2)
  assert.equal(result.summary.failedNow, 2)
  assert.deepEqual(result.summary.unfinishedEventIds, [pluginFail.eventId, failed.eventId])
  assert.equal(result.summary.projects, 1)
  assert.equal(result.summary.documents, 1)
  assert.equal(result.projects[0].projectId, 'prj-north')
  assert.equal(result.projects[0].projectName, '首发稿')
  assert.deepEqual(result.projects[0].documentIds, ['doc-1'])
  assert.deepEqual(result.projects[0].actions, ['document.edit', 'plugin.test', 'studio.generate'])
  assert.equal(result.projects[0].succeededAtTime, 2)
  assert.equal(result.projects[0].failedAtTime, 1)
  assert.equal(result.projects[0].pendingAtTime, 2)
  assert.equal(result.projects[0].unfinishedNow, 2)

  // Host hook: documents outside attempts can be resolved; returning null means "cannot look up", not "default".
  const hooked = queryYesterday(queryOptions(catalog, {
    currentState: (ev) => ev.action === 'document.edit'
      ? { kind: 'document', status: 'saved', completed: true, updatedAt: '2026-05-02T00:05:00.000Z', version: 3 }
      : null,
  }))
  const hookedEdit = hooked.items.find((item) => item.eventId === edit.eventId)!
  assert.equal(hookedEdit.current?.kind, 'document')
  assert.equal(hookedEdit.current?.completed, true)
  assert.equal(hookedEdit.current?.version, 3)
  assert.equal(hookedEdit.current?.completedAfterRange, false, 'already succeeded yesterday, so not a cross-midnight completion')
  assert.equal(hookedEdit.statusNow, 'completed')
  const hookedDone = hooked.items.find((item) => item.eventId === done.eventId)!
  assert.equal(hookedDone.current, null, 'hook returned null, so no fallback lookup is done')
  assert.equal(hookedDone.statusNow, 'completed')
  assert.equal(hookedDone.unfinishedReason, null)
  const hookedFailed = hooked.items.find((item) => item.eventId === failed.eventId)!
  assert.equal(hookedFailed.current, null)
  assert.equal(hookedFailed.statusNow, 'unfinished', 'without a current-state lookup, status follows the result at the time (pending)')
  assert.equal(hookedFailed.unfinishedReason, 'action-pending')
})

test('artifact entries distinguish available, removed, denied, offline and unverified origins, and private events need the same actor', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')
  const refs: Array<[string, string]> = [
    ['evt-available', 'studio://documents/doc-1/versions/2'],
    ['evt-removed', 'studio://documents/doc-2/versions/1'],
    ['evt-denied', 'delivery://receipts/receipt-3'],
    ['evt-offline', 'plugin://artifacts/artifact-4'],
    ['evt-unverified', 'studio://documents/doc-5/versions/1'],
  ]
  const seen: string[] = []
  for (const [sourceEventId, targetRef] of refs) {
    recordActivity({ catalog, event: event({ sourceEventId, targetRef, documentId: `doc-${sourceEventId}`, afterVersion: 2 }) })
  }
  recordActivity({ catalog, event: event({ sourceEventId: 'evt-no-ref', targetRef: null, documentId: 'doc-6', afterVersion: 1, action: 'document.edit' }) })
  const privateEvent = recordActivity({ catalog, event: event({ sourceEventId: 'evt-private', actorId: 'lead-old', visibility: 'private', action: 'document.edit', documentId: 'doc-private', targetRef: 'studio://documents/doc-private/versions/1' }) }).event
  recordActivity({ catalog, event: event({ sourceEventId: 'evt-project', visibility: 'project', action: 'document.edit', documentId: 'doc-project', targetRef: 'studio://documents/doc-project/versions/1' }) })

  const result = queryYesterday(queryOptions(catalog, {
    artifactAccess: (ev) => {
      seen.push(ev.sourceEventId)
      if (ev.sourceEventId === 'evt-available') return { access: 'available', reason: null }
      if (ev.sourceEventId === 'evt-removed') return { access: 'removed', reason: 'artifact-deleted' }
      if (ev.sourceEventId === 'evt-denied') return { access: 'denied', reason: 'permission-revoked' }
      if (ev.sourceEventId === 'evt-offline') return { access: 'offline', reason: 'artifact-host-offline' }
      return undefined
    },
  }))
  const bySource = new Map(result.items.map((item) => [item.sourceEventId, item]))
  assert.equal(bySource.get('evt-available')!.artifact?.access, 'available')
  assert.equal(bySource.get('evt-removed')!.artifact?.access, 'removed')
  assert.equal(bySource.get('evt-removed')!.artifact?.reason, 'artifact-deleted')
  assert.equal(bySource.get('evt-denied')!.artifact?.access, 'denied')
  assert.equal(bySource.get('evt-denied')!.artifact?.reason, 'permission-revoked')
  assert.equal(bySource.get('evt-denied')!.artifact?.kind, 'version')
  assert.equal(bySource.get('evt-denied')!.artifact?.ref, 'delivery://receipts/receipt-3')
  assert.equal(bySource.get('evt-offline')!.artifact?.access, 'offline')
  assert.equal(bySource.get('evt-offline')!.artifact?.reason, 'artifact-host-offline')
  assert.equal(bySource.get('evt-unverified')!.artifact?.access, 'unverified')
  assert.equal(bySource.get('evt-unverified')!.artifact?.reason, 'artifact-access-not-checked')
  assert.equal(bySource.get('evt-no-ref')!.artifact, null)
  assert.equal(bySource.get('evt-no-ref')!.targetRef, null)
  assert.equal(bySource.get('evt-available')!.artifact?.version, 2)

  // Another actor's private event is not listed and its artifact hook is never called: no title/count/link leak.
  assert.equal(bySource.has('evt-private'), false)
  assert.ok(!seen.includes('evt-private'))
  assert.ok(!JSON.stringify(result).includes('doc-private'))
  // The same actor sees their own private event.
  const own = queryYesterday(queryOptions(catalog, { viewer: { actorId: 'lead-old' } }))
  assert.ok(own.items.some((item) => item.eventId === privateEvent.eventId))
  // visibility=project is visible while the project is authorized.
  assert.ok(own.items.some((item) => item.sourceEventId === 'evt-project'))
})

test('listActivity filters by project, source, action, result and time before paging', (t) => {
  const clock: Clock = { now: Date.parse(SHANGHAI_NOW) }
  const { catalog } = openSpace(t, { clock })
  registerProject(catalog, 'prj-north', '首发稿')
  registerProject(catalog, 'prj-east', '东岸')
  const a = recordActivity({ catalog, event: event({ projectId: 'prj-north', source: 'studio', action: 'studio.generate', result: 'success', sourceEventId: 'a', occurredAt: '2026-05-01T01:00:00.000Z' }) }).event
  const b = recordActivity({ catalog, event: event({ projectId: 'prj-north', source: 'plugin', action: 'plugin.test', result: 'failed', sourceEventId: 'b', occurredAt: '2026-05-01T02:00:00.000Z' }) }).event
  const c = recordActivity({ catalog, event: event({ projectId: 'prj-east', source: 'manual', action: 'document.edit', result: 'success', sourceEventId: 'c', occurredAt: '2026-05-01T03:00:00.000Z' }) }).event

  assert.deepEqual(listActivity({ catalog, filters: { projectId: 'prj-north' } }).items.map((item) => item.eventId), [a.eventId, b.eventId])
  assert.deepEqual(listActivity({ catalog, filters: { source: 'plugin' } }).items.map((item) => item.eventId), [b.eventId])
  assert.deepEqual(listActivity({ catalog, filters: { action: 'document.edit' } }).items.map((item) => item.eventId), [c.eventId])
  assert.deepEqual(listActivity({ catalog, filters: { result: 'failed' } }).items.map((item) => item.eventId), [b.eventId])
  assert.deepEqual(listActivity({ catalog, filters: { from: '2026-05-01T01:30:00.000Z', to: '2026-05-01T03:00:00.000Z' } }).items.map((item) => item.eventId), [b.eventId])
  assert.deepEqual(listActivity({ catalog, filters: { documentId: 'doc-1' } }).items.length, 3)
  // A custom permission hook replaces the default project authorization.
  assert.deepEqual(listActivity({ catalog, isProjectAuthorized: (id) => id === 'prj-east' }).items.map((item) => item.eventId), [c.eventId])

  // A space-level event without a project is grouped as uncategorised ("未归类") and remains visible.
  recordActivity({ catalog, event: event({ projectId: null, documentId: null, pageId: null, targetRef: null, sourceEventId: 'unfiled', action: 'plugin.test', occurredAt: '2026-05-01T04:00:00.000Z' }) })
  const all = queryYesterday(queryOptions(catalog))
  const unfiled = all.items.find((item) => item.sourceEventId === 'unfiled')!
  assert.equal(unfiled.projectId, null)
  assert.equal(unfiled.projectName, '未归类')
  assert.equal(all.summary.projects, 3)
  assert.deepEqual(all.projects.map((project) => project.projectName), ['首发稿', '东岸', '未归类'])
})
