import assert from 'node:assert/strict'
import test from 'node:test'

const { createStudioExecutionBridge, resolveRoutableStudioModel } = await import('../../../plugins/workbench-brand/src/client/studios/studio-execution-bridge.ts')

function overview(overrides = {}) {
  return {
    liveRoutes: [],
    directory: [],
    defaultSelection: { provider: 'deepseek-official', model: 'deepseek-flash' },
    routableProviders: ['opencode-go'],
    groups: [
      { id: 'deepseek-official', name: 'DeepSeek API', models: [{ id: 'deepseek-flash', name: 'DeepSeek Flash' }] },
      { id: 'opencode-go', name: 'opencode-go', models: [{ id: 'subq-savant-1.4-free', name: 'SubQ Savant 1.4 Free' }] },
    ],
    failures: [],
    sources: { live: { ok: true }, directory: { ok: true }, catalog: { ok: true } },
    ...overrides,
  }
}

test('routable model resolver skips a stock default that is not configured and picks the configured routable catalog model', () => {
  assert.deepEqual(resolveRoutableStudioModel(overview()), { provider: 'opencode-go', model: 'subq-savant-1.4-free' })
  assert.equal(resolveRoutableStudioModel(overview({ routableProviders: [] })), null)
  assert.equal(resolveRoutableStudioModel(overview({
    routableProviders: ['opencode-go'],
    groups: [{ id: 'opencode-go', name: 'x', models: [{ id: '', name: 'bad' }] }],
  })), null, 'empty model ids are not a usable selection')
  assert.equal(resolveRoutableStudioModel(overview({
    defaultSelection: { provider: 'deepseek-official', model: 'deepseek-flash' },
    routableProviders: ['deepseek-official'],
    groups: [{ id: 'deepseek-official', name: 'DeepSeek API', models: [{ id: 'deepseek-flash', name: 'Flash' }] }],
  }))?.provider, 'deepseek-official', 'a genuinely routable saved default is used when available')
})

import {checkSession,titleEvents} from './studio-host/title-fixture.mjs'
test('bridge selects the resolved routable model before reading state and sending the prompt', async () => {
  const calls = []
  const rpc = async (method, args) => {
    calls.push({ method, args })
    if (method === 'session/create') return { sessionId: 'session-selected' }
    if (method === 'session/events') return titleEvents(calls.find(c=>c.method==='session/prompt').args.request)
    if (method === 'session/selectModel') return { ok: true }
    if (method === 'session/state') return { cursor: 2 }
    if (method === 'session/prompt') return { accepted: true }
    if (method === 'session/wait') {
      return {
        reason: 'idle', state: { cursor: 5 },
        output: { records: [{ event: { seq: 5, type: 'assistant/message', data: { message: { role: 'assistant', content: [{ type: 'text', text: '真实路由模型返回' }] } } } }], truncated: false },
      }
    }
    return {}
  }
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test', rpc, checkSession,
    resolveModel: async () => ({ provider: 'opencode-go', model: 'subq-savant-1.4-free' }),
  })
  assert.notEqual(bridge.adapter.status().state, 'ready')
  assert.equal(await bridge.refreshAvailability(), true)
  assert.equal(bridge.adapter.status().state, 'ready')
  const outcome = await bridge.adapter.submit({
    pageId: 'titles', presetId: 'no996-text', methodId: 'titles', mode: 'generate',
    actionId:'titles:generate',form: { topic: '通勤杯', params: {} }, params: {count:'3',audience:'上班族'}, projectId: null, spaceId: 'space-test',
  }, { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(outcome.status, 'completed')
  assert.equal(outcome.items.length,3)
  assert.deepEqual(calls.map((call) => call.method), ['session/create', 'session/selectModel', 'session/state', 'session/prompt', 'session/wait','session/events'])
  assert.deepEqual(calls[1].args, { request: { sessionId: 'session-selected', provider: 'opencode-go', model: 'subq-savant-1.4-free' } })
  assert.equal(calls[2].args.request.sessionId, 'session-selected')
  assert.equal(calls[3].args.request.sessionId, 'session-selected')
})

test('bridge reports unconfigured and sends no RPC when no catalog route is usable', async () => {
  const calls = []
  const bridge = createStudioExecutionBridge({
    pageId: 'titles', spaceId: 'space-test',
    rpc: async (method, args) => { calls.push(method); return {} },
    resolveModel: async () => null,
  })
  assert.equal(await bridge.refreshAvailability(), false)
  assert.equal(bridge.adapter.status().state, 'unconfigured')
  const outcome = await bridge.adapter.submit({
    pageId: 'titles', presetId: 'no996-text', methodId: 'titles', mode: 'generate',
    actionId:'titles:generate',form: { topic: '通勤杯', params: {} }, params: {count:'3',audience:'上班族'}, projectId: null, spaceId: 'space-test',
  }, { signal: new AbortController().signal, timeoutMs: 30_000 })
  assert.equal(outcome.status, 'failed')
  assert.deepEqual(calls, [])
})
