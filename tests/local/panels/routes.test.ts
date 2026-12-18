import test from 'node:test'
import assert from 'node:assert/strict'
import { rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ErrorBodySchema } from '../../../shared/workbench-contract.ts'
import { PANEL_ROUTE_PATHS, handlePanelRoute } from '../../../server/panels/index.ts'
import { createHarness, expectPanelError, panelDraft, uuid } from './helpers.ts'

type RouteName = keyof typeof PANEL_ROUTE_PATHS

async function call(h: { service: any }, name: RouteName, body: unknown = {}): Promise<{ status: number; body: any }> {
  const result = await handlePanelRoute({
    method: 'POST',
    path: PANEL_ROUTE_PATHS[name],
    body,
    service: h.service,
  })
  assert.notEqual(result, null, `${name} route must be handled`)
  return result as { status: number; body: any }
}

function assertErrorBody(res: { status: number; body: any }, status: number, code: string): void {
  assert.equal(res.status, status)
  const parsed = ErrorBodySchema.safeParse(res.body)
  assert.equal(parsed.success, true, `error body must match ErrorBodySchema: ${JSON.stringify(res.body)}`)
  assert.equal(res.body.error.code, code)
  assert.ok(res.body.error.message.length > 0 && res.body.error.message.length <= 500)
  assert.ok(['setup', 'reconnect', 'review', 'wait', 'none'].includes(res.body.error.action))
}

test('route table: 15 POST routes, non-matching method/path returns null', async () => {
  const h = await createHarness()
  try {
    assert.deepEqual(Object.keys(PANEL_ROUTE_PATHS).sort(), [
      'activity', 'archive', 'delete', 'duplicate', 'pin', 'proposal-from-text', 'save', 'snapshot',
      'work/archive', 'work/create', 'work/get', 'work/handoff', 'work/list', 'work/receive', 'work/update',
    ].sort())
    for (const path of Object.values(PANEL_ROUTE_PATHS)) {
      assert.ok(path.startsWith('/local/v1/panels/'))
      const get = await handlePanelRoute({ method: 'GET', path, body: {}, service: h.service })
      assert.equal(get, null, `GET ${path} is not a panel route`)
    }
    for (const path of [
      '/local/v1/panels',
      '/local/v1/panels/',
      '/local/v1/panels/unknown',
      '/local/v1/panels/save/extra',
      '/local/v1/other/save',
      '/',
    ]) {
      const result = await handlePanelRoute({ method: 'POST', path, body: {}, service: h.service })
      assert.equal(result, null, `${path} must not be handled`)
    }
    // Every route accepts an empty/omitted body for read endpoints.
    for (const name of ['snapshot', 'activity', 'work/list'] as RouteName[]) {
      const result = await handlePanelRoute({ method: 'POST', path: PANEL_ROUTE_PATHS[name], body: undefined, service: h.service })
      assert.equal(result?.status, 200)
    }
    // Lowercase method is accepted; path must match exactly.
    const lower = await handlePanelRoute({ method: 'post', path: PANEL_ROUTE_PATHS.snapshot, body: {}, service: h.service })
    assert.equal(lower?.status, 200)
  } finally {
    await h.cleanup()
  }
})

test('full panel flow over routes: proposal → save → work → handoff → receive → archive/duplicate/delete', async () => {
  const h = await createHarness()
  try {
    // 1. snapshot is empty, proposal does not persist.
    const empty = await call(h, 'snapshot')
    assert.equal(empty.status, 200)
    assert.deepEqual(empty.body, { panels: [], works: [], activities: [] })

    const proposal = await call(h, 'proposal-from-text', { text: '建个每周写稿小组，每周写三条文案，先写然后审核，不要发布' })
    assert.equal(proposal.status, 200)
    assert.equal(proposal.body.generatedBy, 'local-rule')
    assert.equal(proposal.body.name, '每周写稿面板')
    assert.equal((await call(h, 'snapshot')).body.panels.length, 0)

    // 2. Save the proposal directly (proposal metadata is ignored and not persisted).
    const saveReq = uuid()
    const saved = await call(h, 'save', { requestId: saveReq, ...proposal.body })
    assert.equal(saved.status, 200)
    assert.equal(saved.body.revision, 1)
    assert.equal('proposalId' in saved.body, false)
    assert.equal('generatedBy' in saved.body, false)
    assert.equal('missing' in saved.body, false)
    assert.equal('notice' in saved.body, false)
    const savedReplay = await call(h, 'save', { requestId: saveReq, ...proposal.body })
    assert.deepEqual(savedReplay.body, saved.body)
    assert.equal((await call(h, 'snapshot')).body.panels.length, 1)

    // 3. Update version through the route.
    const updated = await call(h, 'save', {
      requestId: uuid(),
      ...panelDraft({ name: '每周写稿面板 V2', id: saved.body.id, expectedRevision: 1 }),
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.body.revision, 2)
    const panelId = updated.body.id

    // 4. Work create/handoff/update/receive.
    const work = await call(h, 'work/create', { requestId: uuid(), panelId, inputs: { product: '青柚' }, projectId: 'p1' })
    assert.equal(work.status, 200)
    assert.equal(work.body.panelRevision, 2)
    assert.equal(work.body.status, 'ready')
    const workId = work.body.id

    const workUpdate = await call(h, 'work/update', {
      requestId: uuid(),
      workId,
      expectedRevision: 1,
      inputs: { product: 'AI超级助理 330 mL', sellingPoints: '真果汁' },
    })
    assert.equal(workUpdate.status, 200)
    assert.equal(workUpdate.body.revision, 2)
    assert.equal(workUpdate.body.status, 'ready')

    const handoff = await call(h, 'work/handoff', {
      requestId: uuid(),
      workId,
      expectedRevision: 2,
      text: '写三条朋友圈文案，先别发出去',
      conversationId: 'conv-1',
    })
    assert.equal(handoff.body.revision, 3)
    assert.equal(handoff.body.conversationId, 'conv-1')

    const receive = await call(h, 'work/receive', {
      requestId: uuid(),
      workId,
      expectedRevision: 3,
      slot: 'copyDraft',
      text: '稿一：AI超级助理，真果汁',
      source: 'assistant',
    })
    assert.equal(receive.status, 200)
    assert.equal(receive.body.slotVersion, 1)
    assert.equal(receive.body.output.source, 'assistant')
    assert.equal(receive.body.work.revision, 4)
    const receive2 = await call(h, 'work/receive', {
      requestId: uuid(),
      workId,
      expectedRevision: 4,
      slot: 'copyDraft',
      text: '稿二：AI超级助理，轻负担',
      source: 'assistant',
    })
    assert.equal(receive2.body.slotVersion, 2)
    assert.equal(receive2.body.work.outputs.length, 2)

    // 5. Read routes: list filters, get by workId or id alias, activity.
    const list = await call(h, 'work/list', { panelId, projectId: 'p1' })
    assert.equal(list.status, 200)
    assert.equal(list.body.length, 1)
    assert.equal(list.body[0].id, workId)
    const got = await call(h, 'work/get', { workId })
    assert.equal(got.body.id, workId)
    const gotAlias = await call(h, 'work/get', { id: workId })
    assert.equal(gotAlias.body.id, workId)
    const activity = await call(h, 'activity', { limit: 5 })
    assert.equal(activity.body.length, 5)
    assert.equal(activity.body[0].action, 'work.receive')
    assert.equal(JSON.stringify(activity.body).includes('稿一'), false)

    // 6. Pin / archive / duplicate routes.
    let rev = saved.body.id === panelId ? 2 : 2
    const pin = await call(h, 'pin', { requestId: uuid(), id: panelId, expectedRevision: rev, pinned: true })
    assert.equal(pin.body.pinned, true)
    rev = pin.body.revision
    const unpin = await call(h, 'pin', { requestId: uuid(), id: panelId, expectedRevision: rev, pinned: false })
    assert.equal(unpin.body.pinned, false)
    rev = unpin.body.revision
    const archive = await call(h, 'archive', { requestId: uuid(), id: panelId, expectedRevision: rev, archived: true })
    assert.equal(archive.body.archived, true)
    rev = archive.body.revision
    const archiveReplay = await call(h, 'archive', { requestId: uuid(), id: panelId, expectedRevision: rev, archived: false })
    assert.equal(archiveReplay.body.archived, false)
    rev = archiveReplay.body.revision

    const duplicate = await call(h, 'duplicate', { requestId: uuid(), id: panelId, name: '副本名称' })
    assert.equal(duplicate.status, 200)
    assert.equal(duplicate.body.name, '副本名称')
    assert.equal(duplicate.body.revision, 1)
    assert.notEqual(duplicate.body.id, panelId)

    // Delete a panel with works conflicts; delete the copy without works succeeds.
    const deleteWithWorks = await call(h, 'delete', { requestId: uuid(), id: panelId, expectedRevision: rev })
    assertErrorBody(deleteWithWorks, 409, 'REQUEST_CONFLICT')
    assert.match(deleteWithWorks.body.error.message, /归档/)
    const deleteCopy = await call(h, 'delete', { requestId: uuid(), id: duplicate.body.id, expectedRevision: 1 })
    assert.equal(deleteCopy.status, 200)
    assert.deepEqual(deleteCopy.body, { id: duplicate.body.id, deleted: true })

    // 7. Work archive via route (accepts workId or id alias).
    const archiveWork = await call(h, 'work/archive', { requestId: uuid(), workId, expectedRevision: receive2.body.work.revision })
    assert.equal(archiveWork.body.status, 'archived')
    const replayWork = await call(h, 'work/receive', { requestId: uuid(), workId, expectedRevision: archiveWork.body.revision, slot: 'copyDraft', text: '迟到稿' })
    assertErrorBody(replayWork, 409, 'REQUEST_CONFLICT')
    const aliasPanel = await call(h, 'snapshot')
    assert.equal(aliasPanel.body.panels.length, 1)
    assert.equal(aliasPanel.body.works.length, 1)
  } finally {
    await h.cleanup()
  }
})

test('routes enforce strict bodies, requestIds and map NOT_FOUND/INVALID_INPUT/STORAGE_UNAVAILABLE', async () => {
  const h = await createHarness()
  try {
    // Strict bodies.
    assertErrorBody(await call(h, 'snapshot', { unknownKey: 1 }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'activity', { limit: 0 }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'save', { requestId: uuid(), ...panelDraft({ extra: 1 }) }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'save', panelDraft()), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'save', { requestId: 'short', ...panelDraft() }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'pin', { id: uuid(), expectedRevision: 1, pinned: true }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'pin', { requestId: uuid(), id: uuid(), expectedRevision: 1, pinned: true, extra: 1 }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'duplicate', { requestId: uuid(), id: uuid(), expectedRevision: 1 }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'work/create', { panelId: uuid() }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'work/get', { workId: uuid(), extra: 1 }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'work/get', { id: uuid(), workId: uuid() }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'work/archive', { workId: uuid(), expectedRevision: 1 }), 400, 'INVALID_INPUT')
    assertErrorBody(await call(h, 'proposal-from-text', { text: '<script>x</script>' }), 400, 'INVALID_INPUT')
    // Non-object bodies.
    for (const bad of [[], 'text', 42, true]) {
      const result = await handlePanelRoute({ method: 'POST', path: PANEL_ROUTE_PATHS.snapshot, body: bad, service: h.service })
      assertErrorBody(result as any, 400, 'INVALID_INPUT')
    }

    // NOT_FOUND via routes.
    assertErrorBody(await call(h, 'pin', { requestId: uuid(), id: uuid(), expectedRevision: 1, pinned: true }), 404, 'NOT_FOUND')
    assertErrorBody(await call(h, 'delete', { requestId: uuid(), id: uuid(), expectedRevision: 1 }), 404, 'NOT_FOUND')
    assertErrorBody(await call(h, 'duplicate', { requestId: uuid(), id: uuid() }), 404, 'NOT_FOUND')
    assertErrorBody(await call(h, 'work/get', { workId: uuid() }), 404, 'NOT_FOUND')
    assertErrorBody(await call(h, 'work/update', { requestId: uuid(), workId: uuid(), expectedRevision: 1, inputs: {} }), 404, 'NOT_FOUND')
    assertErrorBody(await call(h, 'work/archive', { requestId: uuid(), workId: uuid(), expectedRevision: 1 }), 404, 'NOT_FOUND')

    // Conflict via route; then idempotent replay returns 200 with the same body.
    const saved = await call(h, 'save', { requestId: uuid(), ...panelDraft() })
    const panelId = saved.body.id
    const req = uuid()
    const pinned = await call(h, 'pin', { requestId: req, id: panelId, expectedRevision: 1, pinned: true })
    assert.equal(pinned.status, 200)
    const replay = await call(h, 'pin', { requestId: req, id: panelId, expectedRevision: 1, pinned: true })
    assert.deepEqual(replay.body, pinned.body)
    assertErrorBody(await call(h, 'pin', { requestId: uuid(), id: panelId, expectedRevision: 1, pinned: false }), 409, 'REQUEST_CONFLICT')
    assertErrorBody(await call(h, 'pin', { requestId: req, id: panelId, expectedRevision: 2, pinned: false }), 409, 'REQUEST_CONFLICT')

    // STORAGE_UNAVAILABLE when the state document is damaged with no backup.
    const dir = join(h.rootDir, 'workbench', 'panels')
    // Drop any rotated backup so the damaged main has no readable copy.
    await rm(join(dir, 'state.bak.json'), { force: true })
    await writeFile(join(dir, 'state.json'), '{broken', 'utf8')
    const restarted = h.restart()
    const res = await handlePanelRoute({ method: 'POST', path: PANEL_ROUTE_PATHS.snapshot, body: {}, service: restarted })
    assertErrorBody(res as any, 503, 'STORAGE_UNAVAILABLE')
    const failedSave = await handlePanelRoute({
      method: 'POST',
      path: PANEL_ROUTE_PATHS.save,
      body: { requestId: uuid(), ...panelDraft() },
      service: restarted,
    })
    assertErrorBody(failedSave as any, 503, 'STORAGE_UNAVAILABLE')
  } finally {
    await h.cleanup()
  }
})

test('handlePanelRoute never leaks internal exception details', async () => {
  const fakeService = {
    snapshot: async () => {
      throw new Error('secret /home/user/.ssh/id_rsa at C:\\Users\\me\\secret')
    },
  } as any
  const result = await handlePanelRoute({
    method: 'POST',
    path: PANEL_ROUTE_PATHS.snapshot,
    body: {},
    service: fakeService,
  })
  assertErrorBody(result as any, 500, 'INTERNAL_ERROR')
  assert.equal(JSON.stringify(result!.body).includes('secret'), false)
  assert.equal(JSON.stringify(result!.body).includes('id_rsa'), false)
})

test('service direct error carries contract fields (status/action)', async () => {
  const h = await createHarness()
  try {
    const error = await h.service.workGet(uuid()).catch((caught: any) => caught)
    assert.equal(error.code, 'NOT_FOUND')
    assert.equal(error.status, 404)
    assert.equal(error.action, 'none')
    assert.equal(ErrorBodySchema.safeParse({ error: { code: error.errorCode, message: error.message, action: error.action } }).success, true)
  } finally {
    await h.cleanup()
  }
})
