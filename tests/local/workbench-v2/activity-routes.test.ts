import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { createWorkbenchV2Service } from '../../../server/workbench-v2/service.ts'
import { handleV2Route } from '../../../server/workbench-v2/routes.ts'

test('activity routes record live work, hide private rows and report declared source coverage honestly', async (t) => {
  const root = mkdtempSync(join(tmpdir(), 'no996-activity-routes-'))
  const business = join(root, 'spaces', 'space-a', 'workbench')
  const service = createWorkbenchV2Service({
    businessRoot: business,
    spaceId: 'space-a',
    now: () => new Date('2026-05-02T02:00:00.000Z'),
  })
  const oldSources = process.env.NO996_ACTIVITY_CONNECTED_SOURCES
  t.after(() => {
    service.close()
    if (oldSources === undefined) delete process.env.NO996_ACTIVITY_CONNECTED_SOURCES
    else process.env.NO996_ACTIVITY_CONNECTED_SOURCES = oldSources
    rmSync(root, { recursive: true, force: true })
  })
  delete process.env.NO996_ACTIVITY_CONNECTED_SOURCES
  const call = async (path: string, body: unknown) => {
    const result = await handleV2Route({ method: 'POST', path, body, service })
    assert.ok(result)
    assert.equal(result.status, 200)
    return result.body as any
  }
  const base = {
    origin: 'live', actorType: 'human', actorId: 'owner-1',
    occurredAt: '2026-05-01T03:00:00.000Z', action: 'draft.saved',
    source: 'manual', result: 'success', afterVersion: 2,
  }
  const first = await call('/local/v1/v2/activity/record', { ...base, sourceEventId: 'evt-1' })
  assert.equal(first.created, true)
  const duplicate = await call('/local/v1/v2/activity/record', { ...base, sourceEventId: 'evt-1' })
  assert.equal(duplicate.duplicate, true)
  await call('/local/v1/v2/activity/record', { ...base, sourceEventId: 'evt-private', visibility: 'private', actorId: 'someone-else' })

  const listed = await call('/local/v1/v2/activity/list', { filters: { action: 'draft.saved' } })
  assert.equal(listed.items.length, 1, 'without a verified viewer identity private events stay hidden')
  assert.equal(listed.items[0].eventId, first.event.eventId)
  assert.equal(JSON.stringify(listed).includes('prompt'), false)

  const unavailable = await call('/local/v1/v2/activity/yesterday', { timeZone: 'Asia/Shanghai' })
  assert.equal(unavailable.coverage.state, 'unavailable', 'no wired writer is not the same as no records')
  assert.equal(unavailable.items.length, 1, 'visible rows remain available while coverage is partial')

  process.env.NO996_ACTIVITY_CONNECTED_SOURCES = 'studio,delivery,batch,plugin,manual'
  const connected = await call('/local/v1/v2/activity/yesterday', { timeZone: 'Asia/Shanghai' })
  assert.equal(connected.range.start, '2026-04-30T16:00:00.000Z')
  assert.equal(connected.range.end, '2026-05-01T16:00:00.000Z')
  assert.equal(connected.coverage.state, 'complete')
  assert.equal(connected.items.length, 1)

  process.env.NO996_ACTIVITY_CONNECTED_SOURCES = 'demo'
  await assert.rejects(() => call('/local/v1/v2/activity/yesterday', { timeZone: 'Asia/Shanghai' }), /来源无效/)
})
