/**
 * Offline containment checks for an execution bridge detached by a page or
 * work-scope change. Uses injected RPC only; no host process or model call.
 */
import assert from 'node:assert/strict'
import test from 'node:test'
import { checkSession } from './studio-host/title-fixture.mjs'

const { createStudioExecutionBridge } = await import('../../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts')

function input(overrides = {}) {
  return {
    pageId: 'titles', presetId: 'no996-text', methodId: 'titles', mode: 'generate',
    actionId: 'titles:generate',
    form: {
      topic: '通勤保温杯', productRefId: 'product-1', productText: '轻量 350ml',
      personaRefId: 'persona-1', personaText: '克制、具体', goal: '提升点击',
      platform: '小红书', params: { count: '3', audience: '上班族' },
    },
    product: { id: 'product-1', label: '通勤杯' },
    persona: { id: 'persona-1', label: '观察员' },
    goal: 'high-open', goalLabel: '高点击', platform: '小红书',
    params: { count: '3', tone: '60', audience: '上班族' },
    projectId: 'project-a', spaceId: 'space-test',
    ...overrides,
  }
}

async function waitFor(predicate, label) {
  const started = Date.now()
  while (!predicate()) {
    if (Date.now() - started > 2000) throw new Error(`timed out waiting for ${label}`)
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}

test('dispose detaches an active run without cancelling and never reports completion to the old page', async () => {
  const calls = []
  let resolveWait
  const rpc = async (method, args) => {
    calls.push({ method, args })
    if (method === 'session/create') return { sessionId: 'session-detached' }
    if (method === 'session/state') return { cursor: 5 }
    if (method === 'session/prompt') return { accepted: true }
    if (method === 'session/wait') return await new Promise((resolve) => { resolveWait = resolve })
    if (method === 'session/events') throw new Error('detached bridge must not read result events as completion')
    return {}
  }
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', projectId: 'project-a', documentId: 'doc-a',
    rpc, checkSession, checkAvailability: async () => true,
  })
  assert.equal(await bridge.refreshAvailability(), true)
  const pending = bridge.adapter.submit(input(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  await waitFor(() => typeof resolveWait === 'function', 'session/wait')
  bridge.dispose()
  resolveWait({ reason: 'idle', output: { records: [], truncated: false } })
  const outcome = await pending

  assert.equal(outcome.status, 'processing')
  assert.equal(outcome.sessionId, 'session-detached')
  assert.match(outcome.message, /不会回填旧页面/)
  assert.equal(calls.some((call) => call.method === 'session/cancel'), false)
  assert.equal(calls.some((call) => call.method === 'session/events'), false)
  assert.equal(calls.filter((call) => call.method === 'session/prompt').length, 1)
  const snapshot = bridge.getSnapshot()
  assert.equal(snapshot.phase, 'processing')
  assert.equal(snapshot.sessionId, 'session-detached')
  assert.match(snapshot.message, /不会回填旧页面/)

  const afterDispose = await bridge.adapter.submit(input(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(afterDispose.status, 'failed')
  assert.match(afterDispose.error, /作用域已失效/)
  assert.equal(calls.filter((call) => call.method === 'session/create').length, 1)
})

test('dispose before the prompt resolves blocks session/prompt from being sent', async () => {
  const calls = []
  let releaseState
  const rpc = async (method) => {
    calls.push(method)
    if (method === 'session/create') return { sessionId: 'session-before-prompt' }
    if (method === 'session/state') {
      return await new Promise((resolve) => { releaseState = resolve })
    }
    return {}
  }
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', rpc, checkSession, checkAvailability: async () => true,
  })
  await bridge.refreshAvailability()
  const pending = bridge.adapter.submit(input(), { signal: new AbortController().signal, timeoutMs: 30_000 })
  await waitFor(() => typeof releaseState === 'function', 'session/state')
  bridge.dispose()
  releaseState({ cursor: 0 })
  const outcome = await pending
  assert.equal(outcome.status, 'processing')
  assert.equal(outcome.sessionId, 'session-before-prompt')
  assert.equal(calls.includes('session/prompt'), false)
  assert.equal(calls.includes('session/cancel'), false)
})
