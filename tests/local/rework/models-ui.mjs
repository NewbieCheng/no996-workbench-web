/**
 * Rework 17 (模型接入) offline contract tests.
 * Synthetic official RPC responses only: no DSH launch, no model calls,
 * no credentials, no real login or quota queries.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const api = await import('../../../plugins/workbench-brand/src/client/stage3/providers-api.ts')
const {
  catalogReadiness,
  getProviderOverview,
  normalizeCatalog,
  overviewStatus,
  providerStatuses,
  PROVIDER_SUBSCRIPTIONS,
  routableModelCount,
  sanitizeErrorText,
  sourceSummaries,
  subscriptionsWithStatus,
} = api

const SOURCE_FILES = [
  'plugins/workbench-brand/src/client/providers/ProvidersSection.tsx',
  'plugins/workbench-brand/src/client/stage3/providers-api.ts',
]
const CSS_FILE = 'plugins/workbench-brand/src/client/providers/providers.css'

function baseOverview(overrides = {}) {
  return {
    liveRoutes: [],
    directory: [],
    defaultSelection: null,
    routableProviders: [],
    groups: [],
    failures: [],
    sources: { live: { ok: true }, directory: { ok: true }, catalog: { ok: true } },
    ...overrides,
  }
}

function responseFor(body, result) {
  return new Response(JSON.stringify({ type: 'server-response', rpcId: body.rpcId, result }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}

function requestBody(init) {
  return JSON.parse(String(init?.body ?? '{}'))
}

function methodOf(input) {
  return String(input).replace(/^.*\/api\//, '')
}

const PROVIDER_NAMES = ['Codex 订阅', 'OpenCode Go', '豆包工作']

/** Bundle/transform the TSX source in memory so tests can render it with React SSR. */
async function loadProvidersComponent() {
  const result = await build({
    entryPoints: [resolve(repoRoot, 'plugins/workbench-brand/src/client/providers/ProvidersSection.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    plugins: [visualUiStub()],
    logLevel: 'silent',
  })
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  return module.exports
}

test('provider registrations keep the three candidates and static compatibility separated from live state', () => {
  assert.deepEqual(PROVIDER_SUBSCRIPTIONS.map((item) => item.id), ['codex-subscription', 'opencode-go', 'doubao-work'])
  assert.deepEqual(PROVIDER_SUBSCRIPTIONS.map((item) => item.label), PROVIDER_NAMES)
  assert.ok(PROVIDER_SUBSCRIPTIONS.every((item) => item.compatibility === 'user-local-confirmed-static'))
  assert.deepEqual(PROVIDER_SUBSCRIPTIONS.find((item) => item.id === 'doubao-work').providerIds, [])
  assert.equal(PROVIDER_SUBSCRIPTIONS.find((item) => item.id === 'doubao-work').package, null)
})

test('providerStatuses keeps installed, configured, routable and quota signals separate', () => {
  const overview = baseOverview({
    liveRoutes: [
      { id: 'openai-codex', name: 'stock openai-codex' },
      { id: 'dsh-opencode-go', name: 'project opencode go' },
    ],
    directory: [
      { provider: 'openai-codex', displayName: 'stock openai-codex' },
      { provider: 'opencode-go', displayName: 'stock opencode-go' },
    ],
    defaultSelection: { provider: 'dsh-opencode-go', model: 'm1' },
    routableProviders: ['dsh-opencode-go'],
    groups: [{ id: 'dsh-opencode-go', name: 'OpenCode Go', models: [{ id: 'm1', name: 'Model 1', description: 'text' }] }],
  })
  const rows = providerStatuses(overview)
  assert.deepEqual(rows.map((row) => row.id), ['codex-subscription', 'opencode-go', 'doubao-work'])
  const codex = rows.find((row) => row.id === 'codex-subscription')
  const opencode = rows.find((row) => row.id === 'opencode-go')
  const doubao = rows.find((row) => row.id === 'doubao-work')

  assert.equal(codex.live.state, 'present')
  assert.equal(codex.directory.state, 'present')
  assert.equal(codex.catalog.state, 'absent')
  assert.equal(codex.catalog.state === 'present', false, 'live/directory hit must not invent catalog models')
  assert.equal(codex.models.length, 0)
  assert.equal(codex.defaultSelected, false)
  assert.equal(codex.compatibility, 'user-local-confirmed-static')
  for (const row of [codex, opencode, doubao]) {
    assert.equal(row.installed, 'not-exposed')
    assert.equal(row.configured, 'not-exposed')
    assert.equal(row.credential, 'not-read')
    assert.equal(row.availability, 'not-verified')
    assert.equal(row.authorization, 'not-exposed')
    assert.equal(row.quota, 'not-exposed')
    assert.match(row.headline, /不|未|待核|路由|目录/)
  }

  assert.equal(opencode.live.state, 'present')
  assert.equal(opencode.directory.state, 'absent', 'stock opencode-go must not satisfy project dsh-opencode-go')
  assert.equal(opencode.catalog.state, 'present')
  assert.equal(opencode.models.length, 1)
  assert.equal(opencode.models[0].id, 'm1')
  assert.equal(opencode.defaultSelected, true)

  assert.equal(doubao.identityKnown, false)
  assert.equal(doubao.live.state, 'unknown')
  assert.equal(doubao.directory.state, 'unknown')
  assert.equal(doubao.catalog.state, 'unknown')
  assert.equal(doubao.live.state === 'absent', false, 'unverified identity must not be reported as absent/uninstalled')
  assert.match(doubao.headline, /身份待核/)
})

test('partial and failed official sources stay unknown instead of becoming absent or uninstalled', () => {
  const partial = baseOverview({
    liveRoutes: [{ id: 'openai-codex', name: 'Codex' }],
    sources: { live: { ok: true }, directory: { ok: false, error: '500 directory' }, catalog: { ok: false, error: 'timeout' } },
  })
  const rows = providerStatuses(partial)
  const codex = rows.find((row) => row.id === 'codex-subscription')
  assert.equal(codex.live.state, 'present')
  assert.equal(codex.directory.state, 'unknown')
  assert.equal(codex.catalog.state, 'unknown')
  assert.equal(codex.sourceIssues.length, 2)
  assert.deepEqual(codex.sourceIssues.map((issue) => issue.key), ['directory', 'catalog'])
  assert.match(codex.headline, /接口失败|无法确认/)
  assert.equal(overviewStatus(partial), 'partial')

  const summaries = sourceSummaries(partial)
  assert.equal(summaries.find((row) => row.key === 'live').ok, true)
  assert.match(summaries.find((row) => row.key === 'directory').summary, /读取失败/)
  assert.equal(summaries.find((row) => row.key === 'catalog').error, 'timeout')

  const allFailed = baseOverview({
    sources: { live: { ok: false, error: '401' }, directory: { ok: false, error: '401' }, catalog: { ok: false, error: '401' } },
  })
  assert.equal(overviewStatus(allFailed), 'error')
  assert.ok(providerStatuses(allFailed).every((row) => row.sourceIssues.length === 3))
  assert.equal(providerStatuses(allFailed).find((row) => row.id === 'opencode-go').live.state, 'unknown')

  // Existing helpers stay compatible and catalog readiness still never treats a default name as availability.
  const nameOnly = baseOverview({
    defaultSelection: { provider: 'deepseek-official', model: 'deepseek-flash' },
  })
  assert.equal(catalogReadiness(nameOnly).state, 'name-only')
  assert.equal(catalogReadiness(nameOnly).label.includes('仅为默认配置名'), true)
  const catalog = normalizeCatalog({
    default: { provider: 'p', model: 'm' },
    routableProviders: ['p'],
    groups: [{ id: 'p', name: 'P', models: [{ id: 'm', name: 'M', secret: 'drop' }] }],
  })
  assert.equal(catalog.groups[0].models[0].secret, undefined)
  assert.equal(subscriptionsWithStatus(partial).find((row) => row.id === 'opencode-go').catalogKnown, false)
  assert.equal(routableModelCount(baseOverview({ groups: [{ id: 'p', name: 'P', models: [{ id: 'm', name: 'M' }] }] })), 1)
})

test('getProviderOverview isolates per-RPC failures, sanitizes errors, and never calls write/model APIs', async () => {
  const originalFetch = globalThis.fetch
  const calls = []
  globalThis.fetch = (async (input, init) => {
    const method = methodOf(input)
    calls.push(method)
    const body = requestBody(init)
    if (method === 'llm/listProviders') {
      return responseFor(body, { ok: false, error: { code: 'E_TEST', message: 'Bearer sk-secret1234567890 apiKey=abc123 denied' } })
    }
    const values = {
      'llm/listConfigurableProviders': [{ provider: 'openai-codex', displayName: 'OpenAI Codex', settingsNs: 'llm.openai-codex', baseURLEnv: 'SHOULD_NOT_LEAK' }],
      'models/catalog': { default: { provider: 'deepseek-official', model: 'deepseek-flash' }, routableProviders: [], groups: [], failures: [{ provider: 'x', message: 'synthetic failure' }] },
    }
    return responseFor(body, { ok: true, value: values[method] })
  })
  try {
    const overview = await getProviderOverview()
    assert.deepEqual(calls.sort(), ['llm/listConfigurableProviders', 'llm/listProviders', 'models/catalog'])
    assert.equal(overviewStatus(overview), 'partial')
    assert.equal(overview.sources.live.ok, false)
    assert.equal(overview.sources.directory.ok, true)
    assert.equal(overview.sources.catalog.ok, true)
    assert.equal(overview.directory[0].provider, 'openai-codex')
    assert.equal(overview.directory[0].baseURLEnv, undefined)
    const error = overview.sources.live.error
    assert.equal(error.includes('sk-secret1234567890'), false)
    assert.equal(error.includes('abc123'), false)
    assert.match(error, /\[redacted\]/)
    assert.deepEqual(overview.failures, ['x: synthetic failure'])
    assert.equal(sanitizeErrorText('token=secret-value\nnext'), 'token=[redacted] next')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('getProviderOverview gives each RPC its own timeout without aborting healthy calls', async () => {
  const originalFetch = globalThis.fetch
  const calls = []
  const signals = new Map()
  globalThis.fetch = (input, init) => {
    const method = methodOf(input)
    calls.push(method)
    signals.set(method, init.signal)
    const body = requestBody(init)
    if (method === 'llm/listConfigurableProviders') {
      return new Promise((_, reject) => {
        init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')), { once: true })
      })
    }
    const values = {
      'llm/listProviders': [{ id: 'deepseek-official', name: 'DeepSeek' }],
      'models/catalog': { default: { provider: 'deepseek-official', model: 'deepseek-flash' }, routableProviders: [], groups: [], failures: [] },
    }
    return Promise.resolve(responseFor(body, { ok: true, value: values[method] }))
  }
  const startedAt = Date.now()
  try {
    const overview = await getProviderOverview(undefined, { timeoutMs: 40 })
    assert.ok(Date.now() - startedAt < 1000, 'one timed-out RPC must not wait for the default timeout or block the panel')
    assert.equal(overviewStatus(overview), 'partial')
    assert.equal(overview.sources.live.ok, true)
    assert.equal(overview.sources.catalog.ok, true)
    assert.equal(overview.sources.directory.ok, false)
    assert.match(overview.sources.directory.error, /llm\/listConfigurableProviders 读取超时（40 ms）/)
    assert.equal(signals.get('llm/listConfigurableProviders').aborted, true)
    assert.equal(signals.get('llm/listProviders').aborted, false, 'healthy RPC signal must stay untouched')
    assert.equal(signals.get('models/catalog').aborted, false, 'healthy RPC signal must stay untouched')
    assert.deepEqual(calls.sort(), ['llm/listConfigurableProviders', 'llm/listProviders', 'models/catalog'])
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('getProviderOverview settles promptly on abort even if a transport ignores the signal', async () => {
  const originalFetch = globalThis.fetch
  const controller = new AbortController()
  let calls = 0
  globalThis.fetch = () => {
    calls += 1
    return new Promise(() => {})
  }
  try {
    const pending = getProviderOverview(controller.signal, { timeoutMs: 5000 })
    setTimeout(() => controller.abort(), 20)
    const overview = await pending
    assert.equal(calls, 3)
    assert.equal(overviewStatus(overview), 'error')
    for (const key of ['live', 'directory', 'catalog']) {
      assert.equal(overview.sources[key].ok, false)
      assert.equal(overview.sources[key].error, '读取已取消')
    }
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('provider source uses only the three public read-only RPCs and never reads credentials', () => {
  const combined = SOURCE_FILES.map((file) => read(file)).join('\n')
  for (const forbidden of [
    'discoverModels', 'credentials/', 'settings/describe', 'settings/mutate', 'settings/update',
    'session/prompt', 'subagents/prompt', 'localStorage', 'sessionStorage', 'document.cookie',
    'DSH_HOME', 'XMLHttpRequest', 'window.open',
  ]) {
    assert.equal(combined.includes(forbidden), false, `forbidden surface found: ${forbidden}`)
  }
  const apiSource = read(SOURCE_FILES[1])
  const rpcLiterals = [...apiSource.matchAll(/'(llm\/[A-Za-z]+|models\/[A-Za-z]+|settings\/[A-Za-z]+|credentials\/[A-Za-z]+|session\/[A-Za-z]+|pluginManager\/[A-Za-z]+)'/g)]
    .map((match) => match[1])
  assert.deepEqual([...new Set(rpcLiterals)].sort(), ['llm/listConfigurableProviders', 'llm/listProviders', 'models/catalog'])
  assert.equal(apiSource.includes('fetch('), false, 'adapter must reuse the shared same-origin RPC helper')
})

test('ProvidersSection source keeps one compact accessible panel and retires the homepage summary', () => {
  const source = read(SOURCE_FILES[0])
  const css = read(CSS_FILE)
  for (const needle of [
    "PROVIDERS_SECTION_LABEL = '模型接入'",
    "PROVIDERS_SECTION_ID = 'no996-providers'",
    'data-no996-providers-root',
    'data-providers-refresh',
    'data-providers-retry-all',
    'data-providers-retry-source',
    'data-providers-official-entry',
    'data-providers-subscription={status.id}',
    'data-providers-source-status={source.key}',
    'aria-expanded={expanded}',
    'aria-controls={detailId}',
    'role="status"',
    'role="alert"',
    'aria-live="polite"',
    '官方公开接口未暴露',
    '静态登记',
    '模型接入',
  ]) {
    assert.ok(source.includes(needle), `ProvidersSection missing ${needle}`)
  }
  assert.equal(source.includes('data-no996-providers-home'), false, 'homepage summary markup is retired')
  assert.match(source, /export function ProvidersHomeSummary\(\): null \{\s*return null\s*\}/)
  assert.equal(/onClick=\{[^}]*openSettings|window\.location|location\.href/.test(source), false, 'no fake official navigation')

  assert.equal(css.includes(':root'), false)
  assert.ok(css.includes(':focus-visible'))
  assert.ok(css.includes('body[data-ds-dark-theme]'))
  assert.ok(css.includes('@media (max-width: 860px)'))
  assert.ok(css.includes('@media (max-width: 560px)'))
  assert.ok(css.includes('prefers-reduced-motion'))
  assert.ok(css.includes('overflow-wrap: anywhere'))
  assert.ok(css.includes('minmax(0, 1fr)'))
  assert.equal(/transition:\s*all/.test(css), false)
})

test('Provider panel SSR: loading, ready, partial failure, all failed, and empty states stay honest', async () => {
  const { ProvidersSection, ProvidersHomeSummary } = await loadProvidersComponent()
  const React = require('react')
  const { renderToStaticMarkup } = require('react-dom/server')
  const render = (props) => renderToStaticMarkup(React.createElement(ProvidersSection, props))

  const loadingHtml = render({})
  assert.ok(loadingHtml.includes('data-no996-providers-root'))
  assert.ok(loadingHtml.includes('data-providers-status="loading"'))
  assert.ok(loadingHtml.includes('模型接入'))
  for (const name of PROVIDER_NAMES) assert.ok(loadingHtml.includes(name), `loading row missing ${name}`)
  assert.ok(loadingHtml.includes('正在读取官方只读接口'))
  assert.ok(loadingHtml.includes('兼容性：用户本机实测默认通过（静态登记）'))
  assert.ok(loadingHtml.includes('官方公开接口未暴露'))
  assert.ok(loadingHtml.includes('不在这里登录'))
  assert.equal(loadingHtml.includes('data-providers-detail='), false, 'provider details stay collapsed until toggled')

  const partial = baseOverview({
    liveRoutes: [{ id: 'openai-codex', name: 'stock openai-codex' }, { id: 'dsh-opencode-go', name: 'OpenCode Go' }],
    directory: [],
    defaultSelection: { provider: 'dsh-opencode-go', model: 'model-1' },
    routableProviders: ['dsh-opencode-go'],
    groups: [{ id: 'dsh-opencode-go', name: 'OpenCode Go', models: [{ id: 'model-1', name: 'Model 1', badge: 'text' }] }],
    sources: { live: { ok: true }, directory: { ok: false, error: 'synthetic directory failure' }, catalog: { ok: true } },
  })
  const partialHtml = render({ snapshot: partial, initialExpanded: 'opencode-go' })
  assert.ok(partialHtml.includes('data-providers-status="partial"'))
  assert.ok(partialHtml.includes('data-providers-default-provider="dsh-opencode-go"'))
  assert.ok(partialHtml.includes('data-providers-default-model="model-1"'))
  assert.ok(partialHtml.includes('data-providers-source-status="directory"'))
  assert.ok(partialHtml.includes('data-providers-source-ok="false"'))
  assert.ok(partialHtml.includes('data-providers-retry-source="directory"'))
  assert.ok(partialHtml.includes('data-providers-provider-errors="opencode-go"'))
  assert.ok(partialHtml.includes('data-providers-detail="opencode-go"'))
  assert.equal(partialHtml.includes('data-providers-detail="codex-subscription"'), false)
  assert.ok(partialHtml.includes('Model 1'))
  assert.ok(partialHtml.includes('model-1'))
  assert.ok(partialHtml.includes('synthetic directory failure'))
  assert.ok(partialHtml.includes('data-providers-compat="user-local-confirmed-static"'))
  assert.ok(partialHtml.includes('data-providers-installed-state="not-exposed"'))
  assert.ok(partialHtml.includes('data-providers-configured-state="not-exposed"'))
  assert.ok(partialHtml.includes('data-providers-availability-state="not-verified"'))
  assert.ok(partialHtml.includes('data-providers-auth-state="not-exposed"'))
  assert.ok(partialHtml.includes('data-providers-quota-state="not-exposed"'))
  assert.ok(partialHtml.includes('不保证调用成功'))
  assert.equal(partialHtml.includes('额度可用'), false)
  assert.equal(partialHtml.includes('已登录'), true, 'only negated copy may mention login')

  const failed = baseOverview({
    sources: { live: { ok: false, error: '401' }, directory: { ok: false, error: '500' }, catalog: { ok: false, error: 'timeout' } },
  })
  const failedHtml = render({ snapshot: failed })
  assert.ok(failedHtml.includes('data-providers-status="error"'))
  assert.ok(failedHtml.includes('data-providers-error=""'))
  assert.ok(failedHtml.includes('data-providers-retry-all=""'))
  assert.ok(failedHtml.includes('data-providers-live-state="unknown"'))
  assert.ok(failedHtml.includes('data-providers-directory-state="unknown"'))
  assert.ok(failedHtml.includes('data-providers-catalog-state="unknown"'))
  assert.ok(failedHtml.includes('全部失败'))

  const empty = baseOverview({ defaultSelection: { provider: 'deepseek-official', model: 'deepseek-flash' } })
  const emptyHtml = render({ snapshot: empty, initialExpanded: 'doubao-work' })
  assert.ok(emptyHtml.includes('data-providers-status="ready"'))
  assert.ok(emptyHtml.includes('仅为默认配置名'))
  assert.ok(emptyHtml.includes('身份待核'))
  assert.ok(emptyHtml.includes('官方列表未见精确项'))
  assert.ok(emptyHtml.includes('本页不判断已安装或未安装'))
  assert.equal(emptyHtml.includes('data-providers-detail="doubao-work"'), true)

  assert.equal(ProvidersHomeSummary(), null)
})
