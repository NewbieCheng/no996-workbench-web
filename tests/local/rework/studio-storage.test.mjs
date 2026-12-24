/**
 * Offline client contract tests for the brand-side studio storage adapter.
 * Uses an injected global fetch stub; no real HTTP or DSH process.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

const { createStudioStorage, StudioStorageError } = await import('../../../plugins/workbench-brand/src/client/studio-storage.ts')

function fakeResponse(status, body) {
  const text = typeof body === 'string' ? body : JSON.stringify(body)
  return {
    ok: status >= 200 && status < 300,
    status,
    async text() { return text },
  }
}

const snapshot = {
  scope: { pageId: 'titles', projectId: null }, revision: 2, draft: null,
  history: [], runs: [], available: true,
}

test('studio storage client sends exact same-origin routes, credentials and JSON bodies', async (t) => {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) })
    return fakeResponse(200, snapshot)
  }
  t.after(() => { globalThis.fetch = originalFetch })
  const storage = createStudioStorage()
  assert.equal(typeof storage.id, 'string')

  await storage.snapshot({ pageId: 'titles', projectId: undefined })
  await storage.saveDraft({
    pageId: 'titles', projectId: null, draftId: 'titles:current', mutationId: 'm1',
    expectedRevision: 0, title: '标题草稿', summary: '摘要', data: { topic: '保温杯', count: '5' },
    source: { kind: 'manual' },
  })
  await storage.saveVersion({
    pageId: 'titles', projectId: 'project-a', mutationId: 'm2', title: 'AI 结果',
    data: { output: '标题一' }, source: { kind: 'ai', sessionId: 'session-1', runId: 'run-1', turn: 1, seq: 7 },
  })
  await storage.deleteVersion({ pageId: 'titles', projectId: null, id: 'version-1', mutationId: 'm3' })
  await storage.clearHistory({ pageId: 'titles', projectId: null, mutationId: 'm4' })
  await storage.saveRun({
    pageId: 'titles', projectId: null, mutationId: 'm5',
    run: { runId: 'run-1', status: 'completed', sessionId: 'session-1' },
  })

  assert.deepEqual(calls.map((call) => call.url), [
    '/local/v1/panels/studio/snapshot',
    '/local/v1/panels/studio/draft/save',
    '/local/v1/panels/studio/history/save',
    '/local/v1/panels/studio/history/delete',
    '/local/v1/panels/studio/history/clear',
    '/local/v1/panels/studio/run/save',
  ])
  for (const call of calls) {
    assert.equal(call.init.method, 'POST')
    assert.equal(call.init.credentials, 'same-origin')
    assert.equal(call.init.cache, 'no-store')
    assert.equal(call.init.headers['content-type'], 'application/json')
  }
  assert.deepEqual(calls[0].body, { pageId: 'titles', projectId: null }, 'GET-like snapshot is a JSON POST under the owned prefix')
  assert.equal(calls[1].body.mutationId, 'm1')
  assert.equal(calls[1].body.expectedRevision, 0)
  assert.equal(calls[1].body.data.topic, '保温杯')
  assert.equal(calls[1].body.source.kind, 'manual')
  assert.equal(calls[2].body.projectId, 'project-a')
  assert.equal(calls[2].body.source.sessionId, 'session-1')
  assert.equal(calls[2].body.source.runId, 'run-1')
  assert.deepEqual(calls[3].body, { pageId: 'titles', projectId: null, id: 'version-1', mutationId: 'm3' })
  assert.deepEqual(calls[4].body, { pageId: 'titles', projectId: null, mutationId: 'm4' })
  assert.equal(calls[5].body.run.runId, 'run-1')
  assert.equal(calls.some((call) => Object.prototype.hasOwnProperty.call(call.body, 'expectedRevision') && call.body.expectedRevision === null), false)
})

test('studio storage client maps conflicts, expired responses and network failures honestly', async (t) => {
  const originalFetch = globalThis.fetch
  t.after(() => { globalThis.fetch = originalFetch })
  const storage = createStudioStorage()

  globalThis.fetch = async () => fakeResponse(409, { error: { code: 'REQUEST_CONFLICT', message: '草稿已被其他窗口更新' } })
  await assert.rejects(
    () => storage.saveDraft({
      pageId: 'titles', projectId: null, draftId: 'titles:current', mutationId: 'm1',
      expectedRevision: 0, title: '覆盖', data: {},
    }),
    (error) => error instanceof StudioStorageError && error.code === 'REQUEST_CONFLICT' && error.status === 409
      && /其他窗口/.test(error.message),
  )

  globalThis.fetch = async () => fakeResponse(200, { ok: true })
  await assert.rejects(
    () => storage.snapshot({ pageId: 'titles', projectId: null }),
    (error) => error instanceof StudioStorageError && error.status === 200,
  )

  globalThis.fetch = async () => { throw new TypeError('network secret payload') }
  await assert.rejects(
    () => storage.snapshot({ pageId: 'titles', projectId: null }),
    (error) => error instanceof StudioStorageError && error.code === 'NETWORK_UNAVAILABLE'
      && !/secret payload/.test(error.message),
  )

})
