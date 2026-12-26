/**
 * Space context startup resilience: cross-caller single-flight, success cache,
 * failure retry, timeout/offline/401 errors and page-level fetch coalescing.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const repoRoot = process.cwd()
const contextModule = await import(pathToFileURL(resolve(repoRoot, 'plugins/workbench-brand/src/client/shell/space-context.ts')).href)
const { loadSpaceContext, resetSpaceContextForTests, installSpaceContextFetchCoalescing, SPACE_CONTEXT_TIMEOUT_MS } = contextModule

const originalFetch = globalThis.fetch
const okBody = { ok: true, spaceId: 'space-a', label: '空间 A', controlOrigin: 'http://127.0.0.1:40986' }
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const tick = () => new Promise((resolveTick) => setTimeout(resolveTick, 0))

function deferred() {
  let resolvePromise
  let rejectPromise
  const promise = new Promise((resolveValue, rejectValue) => {
    resolvePromise = resolveValue
    rejectPromise = rejectValue
  })
  return { promise, resolve: resolvePromise, reject: rejectPromise }
}

test.afterEach(() => {
  resetSpaceContextForTests()
  globalThis.fetch = originalFetch
})

test('timeout constant is 8s and concurrent callers share one request; success is cached', async () => {
  assert.equal(SPACE_CONTEXT_TIMEOUT_MS, 8000)
  let calls = 0
  let release
  globalThis.fetch = () => {
    calls += 1
    return new Promise((resolveFetch) => { release = () => resolveFetch(json(okBody)) })
  }
  const first = loadSpaceContext()
  const second = loadSpaceContext()
  await tick()
  assert.equal(calls, 1, 'both concurrent callers join one in-flight fetch')
  release()
  const [a, b] = await Promise.all([first, second])
  assert.deepEqual(a, { spaceId: 'space-a', label: '空间 A', controlOrigin: 'http://127.0.0.1:40986' })
  assert.deepEqual(b, a)
  const third = await loadSpaceContext()
  assert.deepEqual(third, a)
  assert.equal(calls, 1, 'successful context is reused without another network request')
})

test('one caller abort only cancels its own wait; the shared request still serves other callers', async () => {
  let calls = 0
  let release
  globalThis.fetch = () => {
    calls += 1
    return new Promise((resolveFetch) => { release = () => resolveFetch(json(okBody)) })
  }
  const controller = new AbortController()
  const first = loadSpaceContext(controller.signal)
  const second = loadSpaceContext()
  await tick()
  controller.abort()
  await assert.rejects(first, (error) => error?.name === 'AbortError')
  release()
  const resolved = await second
  assert.equal(resolved.spaceId, 'space-a')
  assert.equal(calls, 1)
})

test('offline/401/timeout failures are readable, never cached, and retry succeeds', async () => {
  let calls = 0
  globalThis.fetch = async () => {
    calls += 1
    if (calls === 1) throw new TypeError('fetch failed')
    if (calls === 2) return json({ ok: false, error: { code: 'ACCESS_DENIED', message: '仅已认证的当前空间所有者可读取空间上下文' } }, 401)
    if (calls === 3) return new Promise(() => {})
    return json(okBody)
  }
  await assert.rejects(loadSpaceContext(), /无法连接到当前空间宿主，空间信息读取失败/)
  await assert.rejects(loadSpaceContext(), /仅已认证的当前空间所有者可读取空间上下文/)
  await assert.rejects(loadSpaceContext(undefined, 25), /超时（25ms）/)
  const recovered = await loadSpaceContext()
  assert.equal(recovered.spaceId, 'space-a')
  assert.equal(calls, 4, 'each failure was retried; no failure result was cached')
  await loadSpaceContext()
  assert.equal(calls, 4, 'success after retry is cached')
})

test('page-level fetch coalescing shares one response across independent consumers and passes other URLs through', async () => {
  let contextCalls = 0
  let release
  const fakeWindow = {
    location: { href: 'http://127.0.0.1:40986/', origin: 'http://127.0.0.1:40986' },
    fetch: (input, init) => {
      if (String(input).includes('/local/v1/space/context') && (init?.method ?? 'GET') === 'GET') {
        contextCalls += 1
        return new Promise((resolveFetch) => { release = () => resolveFetch(json(okBody)) })
      }
      return Promise.resolve(json({ passthrough: true }))
    },
  }
  installSpaceContextFetchCoalescing(fakeWindow)
  const brand = fakeWindow.fetch('/local/v1/space/context', { credentials: 'same-origin', cache: 'no-store', headers: { accept: 'application/json' } })
  const sidebar = fakeWindow.fetch('/local/v1/space/context', { credentials: 'same-origin', cache: 'no-store' })
  await tick()
  assert.equal(contextCalls, 1)
  release()
  const [brandResponse, sidebarResponse] = await Promise.all([brand, sidebar])
  assert.equal(brandResponse.status, 200)
  assert.deepEqual(await brandResponse.json(), okBody)
  assert.deepEqual(await sidebarResponse.json(), okBody, 'each consumer receives its own readable response body')
  const cached = await fakeWindow.fetch('/local/v1/space/context', { credentials: 'same-origin' })
  assert.deepEqual(await cached.json(), okBody)
  assert.equal(contextCalls, 1, 'successful page response is reused by later consumers')
  const other = await fakeWindow.fetch('/api/other', { method: 'GET' })
  assert.deepEqual(await other.json(), { passthrough: true })
  const post = await fakeWindow.fetch('/local/v1/space/context', { method: 'POST' })
  await post.json()
  assert.equal(contextCalls, 1, 'non-GET method passes through untouched')
})

test('coalesced failure is evicted so a later retry issues a fresh request', async () => {
  let calls = 0
  const fakeWindow = {
    location: { href: 'http://127.0.0.1:40986/', origin: 'http://127.0.0.1:40986' },
    fetch: async () => {
      calls += 1
      if (calls === 1) return json({ ok: false, error: { code: 'AUTH_UNAVAILABLE', message: '认证服务暂时不可用' } }, 503)
      return json(okBody)
    },
  }
  installSpaceContextFetchCoalescing(fakeWindow)
  const first = await fakeWindow.fetch('/local/v1/space/context')
  assert.equal(first.status, 503)
  const second = await fakeWindow.fetch('/local/v1/space/context')
  assert.equal(second.status, 200)
  assert.equal(calls, 2)
})

test('source contract: sidebar remains untouched and brand installs coalescing before React effects', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(resolve(repoRoot, 'plugins/workbench-brand/src/client/shell/space-context.ts'), 'utf8')
  assert.match(source, /installSpaceContextFetchCoalescing\(\)\s*$/)
  assert.match(source, /state\.cached = response/)
  assert.doesNotMatch(source, /plugins\/workbench-sidebar/)
})
