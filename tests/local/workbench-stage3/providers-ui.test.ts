import test from 'node:test'
import assert from 'node:assert/strict'
import {
  catalogReadiness,
  getProviderOverview,
  normalizeCatalog,
  overviewStatus,
  PROVIDER_SUBSCRIPTIONS,
  subscriptionsWithStatus,
  type ProviderOverview,
} from '../../../plugins/workbench-brand/src/client/stage3/providers-api.ts'

function baseOverview(overrides: Partial<ProviderOverview> = {}): ProviderOverview {
  return {
    liveRoutes: [{ id: 'deepseek-official', name: 'DeepSeek 官方' }],
    directory: [{ provider: 'openai-codex', displayName: 'OpenAI Codex', settingsNs: 'llm.openai-codex' }],
    defaultSelection: { provider: 'deepseek-official', model: 'deepseek-flash' },
    routableProviders: [],
    groups: [],
    failures: [],
    sources: { live: { ok: true }, directory: { ok: true }, catalog: { ok: true } },
    ...overrides,
  }
}

test('providers catalog normalization and readiness never turn a default name into availability', () => {
  const empty = normalizeCatalog({ default: { provider: 'deepseek-official', model: 'deepseek-flash' }, routableProviders: [], groups: [], failures: [] })
  assert.deepEqual(empty.defaultSelection, { provider: 'deepseek-official', model: 'deepseek-flash' })
  const emptyOverview = baseOverview({ defaultSelection: empty.defaultSelection, routableProviders: empty.routableProviders, groups: empty.groups })
  assert.equal(catalogReadiness(emptyOverview).state, 'name-only')
  assert.equal(overviewStatus(emptyOverview), 'ready')

  const routable = baseOverview({
    defaultSelection: { provider: 'p1', model: 'm1' },
    routableProviders: ['p1'],
    groups: [{ id: 'p1', name: 'Provider 1', models: [{ id: 'm1', name: 'Model 1' }, { id: 'm2', name: 'Model 2' }] }],
  })
  assert.equal(catalogReadiness(routable).state, 'routable')
  const normalizedGroups = normalizeCatalog({ groups: [{ id: 'p1', name: 'P1', models: [{ id: 'm1', name: 'M1', secret: 'drop' }] }] }).groups
  assert.equal((normalizedGroups[0].models[0] as any).secret, undefined)
  assert.equal(catalogReadiness(baseOverview({ sources: { live: { ok: true }, directory: { ok: true }, catalog: { ok: false, error: '500' } } })).state, 'unknown')
})

test('subscription status uses exact ids only and keeps the static compatibility registration', () => {
  assert.deepEqual(PROVIDER_SUBSCRIPTIONS.map((item) => item.id), ['codex-subscription', 'opencode-go', 'doubao-work'])
  assert.ok(PROVIDER_SUBSCRIPTIONS.every((item) => item.compatibility === 'user-local-confirmed-static'))
  const overview = baseOverview({
    liveRoutes: [{ id: 'openai-codex', name: 'stock openai-codex' }, { id: 'opencode-go', name: 'stock opencode-go' }, { id: 'dsh-opencode-go', name: 'dsh opencode go' }],
    directory: [{ provider: 'openai-codex', displayName: 'stock' }, { provider: 'opencode-go', displayName: 'stock' }],
  })
  const status = subscriptionsWithStatus(overview)
  const codex = status.find((item) => item.id === 'codex-subscription')!
  const opencode = status.find((item) => item.id === 'opencode-go')!
  const doubao = status.find((item) => item.id === 'doubao-work')!
  assert.equal(codex.liveRoute, true)
  assert.equal(codex.directoryEntry, true)
  assert.equal(opencode.liveRoute, true)
  assert.equal(opencode.directoryEntry, false)
  assert.equal(doubao.liveRoute, false)
  assert.equal(doubao.directoryEntry, false)
  assert.equal(doubao.providerIds.length, 0)
  assert.equal(codex.compatibility, 'user-local-confirmed-static')

  const failed = subscriptionsWithStatus(baseOverview({ sources: { live: { ok: false, error: '401' }, directory: { ok: false, error: '500' }, catalog: { ok: true } } }))
  assert.ok(failed.every((item) => item.liveKnown === false && item.directoryKnown === false && item.liveRoute === false && item.directoryEntry === false))
})

test('getProviderOverview isolates per-RPC failures and strips non-display directory fields', async () => {
  const originalFetch = globalThis.fetch
  let mode: 'ok' | 'partial' | 'all-fail' = 'ok'
  const calls: string[] = []
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const method = String(input).replace(/^.*\/api\//, '')
    calls.push(method)
    const body = JSON.parse(String(init?.body ?? '{}'))
    const values: Record<string, unknown> = {
      'llm/listProviders': [{ id: 'deepseek-official', name: 'DeepSeek 官方' }],
      'llm/listConfigurableProviders': [{ provider: 'openai-codex', displayName: 'OpenAI Codex', settingsNs: 'llm.openai-codex', baseURLEnv: 'SHOULD_NOT_LEAK' }],
      'models/catalog': { default: { provider: 'deepseek-official', model: 'deepseek-flash' }, routableProviders: [], groups: [], failures: [{ provider: 'x', message: 'synthetic failure' }] },
    }
    const fail = mode === 'all-fail' || (mode === 'partial' && method !== 'llm/listProviders')
    const result = fail ? { ok: false, error: { code: 'E_TEST', message: `simulated ${method} failure` } } : { ok: true, value: values[method] }
    return new Response(JSON.stringify({ type: 'server-response', rpcId: body.rpcId, result }), { status: 200, headers: { 'content-type': 'application/json' } })
  }) as typeof fetch
  try {
    const ok = await getProviderOverview()
    assert.equal(overviewStatus(ok), 'ready')
    assert.equal(ok.liveRoutes[0].id, 'deepseek-official')
    assert.equal(ok.directory[0].provider, 'openai-codex')
    assert.equal((ok.directory[0] as any).baseURLEnv, undefined)
    assert.equal(catalogReadiness(ok).state, 'name-only')
    assert.deepEqual(ok.failures, ['x: synthetic failure'])
    assert.equal(calls.sort().join(','), 'llm/listConfigurableProviders,llm/listProviders,models/catalog')

    mode = 'partial'
    const partial = await getProviderOverview()
    assert.equal(overviewStatus(partial), 'partial')
    assert.equal(partial.sources.live.ok, true)
    assert.equal(partial.sources.directory.ok, false)
    assert.match((partial.sources.directory as any).error, /simulated llm\/listConfigurableProviders failure/)
    assert.equal(catalogReadiness(partial).state, 'unknown')
    assert.equal(partial.defaultSelection, null)
    assert.equal(subscriptionsWithStatus(partial).find((item) => item.id === 'opencode-go')?.liveRoute, false)

    mode = 'all-fail'
    const allFail = await getProviderOverview()
    assert.equal(overviewStatus(allFail), 'error')
    assert.equal(allFail.liveRoutes.length, 0)
    assert.equal(allFail.directory.length, 0)
    assert.equal(allFail.groups.length, 0)
  } finally {
    globalThis.fetch = originalFetch
  }
})
