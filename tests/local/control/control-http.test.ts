import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request as httpRequest } from 'node:http'
import { createSpaceManager } from '../../../server/spaces/index.ts'
import { createControlServer, type ControlServerHandle } from '../../../server/control/index.ts'
import type { SpaceManager } from '../../../shared/space-contract.ts'
import { createFakeHost } from './fake-host.ts'

interface RawResponse {
  status: number
  headers: Record<string, string | string[] | undefined>
  body: string
}

function rawRequest(origin: string, options: { method?: string; path: string; headers?: Record<string, string>; body?: string }): Promise<RawResponse> {
  const url = new URL(options.path, origin)
  return new Promise((resolveRequest, rejectRequest) => {
    const req = httpRequest({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: options.method ?? 'GET',
      headers: options.headers,
    }, (res) => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', (chunk: string) => { body += chunk })
      res.on('end', () => resolveRequest({ status: res.statusCode ?? 0, headers: res.headers, body }))
    })
    req.on('error', rejectRequest)
    if (options.body !== undefined) req.write(options.body)
    req.end()
  })
}

function bootstrapCode(server: ControlServerHandle): string {
  const params = new URLSearchParams(server.bootstrapUrl.split('#')[1] ?? '')
  return params.get('bootstrap') ?? ''
}

async function login(server: ControlServerHandle, code: string, extraHeaders: Record<string, string> = {}): Promise<string> {
  const res = await fetch(`${server.origin}/local/v1/control/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: server.origin, ...extraHeaders },
    body: JSON.stringify({ code }),
  })
  assert.equal(res.status, 200)
  const payload = await res.json() as { ok: boolean; value: { accessToken: string; expiresAt: string } }
  assert.equal(payload.ok, true)
  assert.ok(payload.value.accessToken.length >= 16)
  return payload.value.accessToken
}

interface Harness {
  root: string
  manager: SpaceManager
  host: ReturnType<typeof createFakeHost>
  server: ControlServerHandle
  token: string
  call(path: string, options?: {
    method?: string
    token?: string | null
    body?: unknown
    rawBody?: string
    headers?: Record<string, string>
    origin?: string | null
    contentType?: string
  }): Promise<{ status: number; headers: Headers; json: any }>
  close(): Promise<void>
}

async function makeHarness(options: {
  idleTtlMs?: number
  failSpaceIds?: string[]
  startDelayMs?: number
} = {}): Promise<Harness> {
  const root = await mkdtemp(join(tmpdir(), 'no996-control-http-'))
  const host = createFakeHost({ failSpaceIds: options.failSpaceIds, startDelayMs: options.startDelayMs })
  const manager = createSpaceManager({ rootDir: root, runtimeFactory: host.factory, idleTtlMs: options.idleTtlMs ?? 60_000 })
  const server = await createControlServer({ manager, port: 0, bootstrapTtlMs: 60_000 })
  const token = await login(server, bootstrapCode(server))
  async function call(path: string, callOptions: Parameters<Harness['call']>[1] = {}) {
    const method = callOptions.method ?? 'GET'
    const headers: Record<string, string> = { ...(callOptions.headers ?? {}) }
    const useToken = callOptions.token === undefined ? token : callOptions.token
    if (useToken !== null) headers.Authorization = `Bearer ${useToken}`
    const origin = callOptions.origin === undefined ? server.origin : callOptions.origin
    if (origin !== null) headers.Origin = origin
    let body: string | undefined
    if (callOptions.rawBody !== undefined) {
      body = callOptions.rawBody
      headers['Content-Type'] = callOptions.contentType ?? 'application/json'
    } else if (callOptions.body !== undefined) {
      body = JSON.stringify(callOptions.body)
      headers['Content-Type'] = callOptions.contentType ?? 'application/json'
    }
    const res = await fetch(`${server.origin}${path}`, { method, headers, body, redirect: 'manual' })
    let json: any = null
    try { json = await res.json() } catch { json = null }
    return { status: res.status, headers: res.headers, json }
  }
  return {
    root,
    manager,
    host,
    server,
    token,
    call,
    async close() {
      await server.close().catch(() => undefined)
      await manager.shutdown().catch(() => undefined)
      await rm(root, { recursive: true, force: true })
    },
  }
}

test('static entry and bootstrap exchange: fragment code is one-time, same-origin POST only, strict static headers', async () => {
  const h = await makeHarness()
  try {
    // makeHarness 已用初始 code 登录消费了一次；这里另签一个新的 code 专门验证换票语义。
    const issued = h.server.issueBootstrapUrl()
    const issuedParams = new URLSearchParams(issued.url.split('#')[1])
    const issuedCode = issuedParams.get('bootstrap') ?? ''
    assert.equal(issuedParams.get('auto'), null, 'issueBootstrapUrl() without auto keeps ordinary selection')
    assert.ok(issuedCode.length >= 16)
    const page = await fetch(h.server.url)
    assert.equal(page.status, 200)
    assert.match(page.headers.get('content-type') ?? '', /^text\/html/)
    assert.match(page.headers.get('content-security-policy') ?? '', /default-src 'none'/)
    assert.match(page.headers.get('content-security-policy') ?? '', /frame-ancestors 'none'/)
    assert.equal(page.headers.get('referrer-policy'), 'no-referrer')
    assert.equal(page.headers.get('x-content-type-options'), 'nosniff')
    assert.equal(page.headers.get('x-frame-options'), 'DENY')
    assert.equal(page.headers.get('cache-control'), 'no-store')
    const html = await page.text()
    assert.equal(html.includes(bootstrapCode(h.server)), false, 'HTML never embeds the bootstrap code')
    assert.equal(html.includes(bootstrapCode(h.server).slice(0, 12)), false)
    assert.match(html, /\/control\/app\.js/)
    assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, 'no inline script under strict CSP')

    const js = await fetch(`${h.server.origin}/control/app.js`)
    assert.equal(js.status, 200)
    assert.match(js.headers.get('content-type') ?? '', /javascript/)
    const jsText = await js.text()
    assert.equal(jsText.includes(bootstrapCode(h.server)), false)
    assert.ok(jsText.includes('sessionStorage'))
    assert.ok(jsText.includes("params.get('auto')"))
    assert.ok(jsText.includes('space-main'), 'auto=1 picks id space-main first')
    assert.ok(jsText.includes('window.location.href'), 'entry navigates the whole page to the official host')
    assert.ok(jsText.includes('expectedEpoch'))
    const css = await fetch(`${h.server.origin}/control/app.css`)
    assert.equal(css.status, 200)
    assert.match(css.headers.get('content-type') ?? '', /text\/css/)

    assert.match(h.server.bootstrapUrl, /^http:\/\/127\.0\.0\.1:\d+\/#bootstrap=/)
    assert.equal(new URL(h.server.bootstrapUrl).pathname, '/')
    assert.ok(new URL(h.server.bootstrapUrl).search === '', 'code must live in the fragment, never the query')
    const fresh = h.server.issueBootstrapUrl({ auto: true })
    assert.ok(fresh.url.endsWith('&auto=1'))
    assert.notEqual(new URLSearchParams(fresh.url.split('#')[1]).get('bootstrap'), bootstrapCode(h.server))
    assert.ok(fresh.expiresAt.length > 0)

    // 错误码 / 缺 Origin / 错 Content-Type 都被拒绝。
    const wrong = await h.call('/local/v1/control/session', { method: 'POST', token: null, origin: h.server.origin, body: { code: 'wrong-code-wrong-code-0000' } })
    assert.equal(wrong.status, 401)
    assert.equal(wrong.json.ok, false)
    assert.equal(wrong.json.error.code, 'CONTROL_UNAUTHORIZED')
    const noOrigin = await fetch(`${h.server.origin}/local/v1/control/session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: issuedCode }),
    })
    assert.equal(noOrigin.status, 403)
    const wrongType = await h.call('/local/v1/control/session', {
      method: 'POST', token: null, rawBody: JSON.stringify({ code: issuedCode }), contentType: 'text/plain',
    })
    assert.equal(wrongType.status, 400)
    // 前面的失败没有消费 code；正确同源请求换票成功。
    const exchanged = await h.call('/local/v1/control/session', { method: 'POST', token: null, body: { code: issuedCode } })
    assert.equal(exchanged.status, 200)
    assert.equal(exchanged.json.ok, true)
    const accessToken = exchanged.json.value.accessToken as string
    assert.ok(accessToken.length >= 16)
    assert.equal(JSON.stringify(exchanged.json).includes(issuedCode), false)
    assert.equal(exchanged.headers.get('set-cookie'), null, 'control plane sets no cookies; it never touches official cookies')
    // 一次性：重放同一 code 失败，但已换出的 token 仍有效。
    const replay = await h.call('/local/v1/control/session', { method: 'POST', token: null, body: { code: issuedCode } })
    assert.equal(replay.status, 401)
    const health = await h.call('/local/v1/health', { token: accessToken })
    assert.equal(health.status, 200)
    assert.equal(health.json.value.service, 'no996-space-control')
    // 重新签发的新 code（launcher 重开标签/auto）可再次换票。
    const secondToken = await login(h.server, new URLSearchParams(fresh.url.split('#')[1]).get('bootstrap') ?? '')
    assert.ok(secondToken.length >= 16)
    // 静态入口允许手动从官方 Host 导航回来（无 Origin）。
    const pageAgain = await rawRequest(h.server.origin, { path: '/' })
    assert.equal(pageAgain.status, 200)
  } finally {
    await h.close()
  }
})

test('control API enforces exact Host/Origin/Bearer, rejects cross-site and exposes no CORS', async () => {
  const h = await makeHarness()
  try {
    // 无 Bearer / 错 Bearer → 401
    const noAuth = await h.call('/local/v1/health', { token: null })
    assert.equal(noAuth.status, 401)
    assert.equal(noAuth.json.error.code, 'CONTROL_UNAUTHORIZED')
    const badAuth = await h.call('/local/v1/health', { token: 'invalid-token-invalid-token' })
    assert.equal(badAuth.status, 401)
    // 正确 Bearer，无 Origin（只读 GET 允许非浏览器本机客户端）→ 200
    const noOriginGet = await h.call('/local/v1/health', { origin: null })
    assert.equal(noOriginGet.status, 200)
    assert.ok(noOriginGet.json.value.time.length > 0)
    // 错 Origin（即使带正确 Bearer）→ 403
    const wrongOrigin = await h.call('/local/v1/health', { origin: 'http://127.0.0.1:1' })
    assert.equal(wrongOrigin.status, 403)
    assert.equal(wrongOrigin.json.error.code, 'CONTROL_ORIGIN_DENIED')
    // 非只读 POST 必须带同源 Origin
    const postNoOrigin = await h.call('/local/v1/spaces', { method: 'POST', origin: null, body: { label: '无来源' } })
    assert.equal(postNoOrigin.status, 403)
    const postWrongOrigin = await h.call('/local/v1/spaces', { method: 'POST', origin: 'http://evil.example', body: { label: '坏来源' } })
    assert.equal(postWrongOrigin.status, 403)
    // Sec-Fetch-Site 跨站被拒
    const crossSite = await h.call('/local/v1/spaces', { method: 'GET', headers: { 'Sec-Fetch-Site': 'cross-site' } })
    assert.equal(crossSite.status, 403)
    const sameSiteFetch = await h.call('/local/v1/spaces', { method: 'POST', headers: { 'Sec-Fetch-Site': 'same-origin' }, body: { label: '同源' } })
    assert.equal(sameSiteFetch.status, 201)
    // 错误 Host（DNS rebinding 防护）——即使 Bearer/Origin 正确也拒绝。
    const wrongHost = await rawRequest(h.server.origin, {
      path: '/local/v1/health',
      headers: { Host: 'evil.example', Authorization: `Bearer ${h.token}`, Origin: h.server.origin },
    })
    assert.equal(wrongHost.status, 403)
    assert.equal(JSON.parse(wrongHost.body).error.code, 'CONTROL_ORIGIN_DENIED')
    // 错误 Host 在 session 换票同样拒绝。
    const wrongHostSession = await rawRequest(h.server.origin, {
      path: '/local/v1/control/session',
      method: 'POST',
      headers: { Host: `localhost:${h.server.port}`, 'Content-Type': 'application/json', Origin: h.server.origin },
      body: JSON.stringify({ code: bootstrapCode(h.server) }),
    })
    assert.equal(wrongHostSession.status, 403)
    // OPTIONS 不提供 CORS 预检：无 ACAO 头，按不支持方法拒绝。
    const options = await rawRequest(h.server.origin, {
      path: '/local/v1/spaces',
      method: 'OPTIONS',
      headers: { Origin: h.server.origin, Authorization: `Bearer ${h.token}` },
    })
    assert.equal(options.status, 405)
    assert.equal(options.headers['access-control-allow-origin'], undefined)
    for (const res of [noAuth, badAuth, wrongOrigin, postNoOrigin, postWrongOrigin, crossSite]) {
      assert.equal(res.headers.get('access-control-allow-origin'), null)
      assert.equal(res.headers.get('set-cookie'), null)
    }
    assert.equal(sameSiteFetch.headers.get('set-cookie'), null)
    assert.equal(sameSiteFetch.headers.get('access-control-allow-origin'), null)
  } finally {
    await h.close()
  }
})

test('HTTP routes cover list/create/start/activate/binding/stop/unmount/remount/health end to end with redaction and no proxy', async () => {
  const h = await makeHarness()
  try {
    // health
    const health = await h.call('/local/v1/health')
    assert.equal(health.status, 200)
    assert.deepEqual(Object.keys(health.json.value).sort(), ['service', 'time', 'version'])

    // create A/B
    const createdA = await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '空间甲' } })
    assert.equal(createdA.status, 201)
    assert.equal(createdA.json.value.space.summary.id, 'space-a')
    assert.equal(createdA.json.value.space.summary.mounted, true)
    assert.equal(createdA.json.value.space.summary.loopbackHost, '127.0.0.1')
    assert.equal(createdA.json.value.space.instance.running, false)
    const createdB = await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-b', label: '空间乙' } })
    assert.equal(createdB.status, 201)
    assert.equal((await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '重复' } })).status, 409)
    const badCreate = await h.call('/local/v1/spaces', { method: 'POST', body: { label: '   ' } })
    assert.equal(badCreate.status, 400)

    const listedEmpty = await h.call('/local/v1/spaces')
    assert.equal(listedEmpty.status, 200)
    assert.equal(listedEmpty.json.value.spaces.length, 2)
    assert.ok(listedEmpty.json.value.spaces.every((view: any) => view.summary.mounted && view.instance.running === false))

    // register windows (idempotent)
    const w1 = await h.call('/local/v1/windows', { method: 'POST', body: { windowId: 'window-one' } })
    assert.equal(w1.status, 200)
    assert.equal(w1.json.value.window.epoch, 0)
    assert.equal(w1.json.value.window.status, 'selecting')
    const w1Again = await h.call('/local/v1/windows', { method: 'POST', body: { windowId: 'window-one' } })
    assert.deepEqual(w1Again.json.value.window, w1.json.value.window)
    const w2 = await h.call('/local/v1/windows', { method: 'POST', body: {} })
    assert.equal(w2.status, 200)
    assert.match(w2.json.value.window.windowId, /^win-/)
    const generatedId = w2.json.value.window.windowId as string

    // activate window-one → A
    const actA = await h.call('/local/v1/spaces/space-a/activate', {
      method: 'POST',
      body: { windowId: 'window-one', expectedEpoch: 0, workspaceRef: 'ws-a', sessionId: 'sess-a' },
    })
    assert.equal(actA.status, 200)
    assert.equal(actA.json.ok, true)
    assert.equal(actA.json.value.binding.epoch, 1)
    assert.equal(actA.json.value.binding.workspaceRef, 'ws-a')
    assert.equal(actA.json.value.window.status, 'bound')
    const entryA = actA.json.value.entry.url as string
    const entryUrlA = new URL(entryA)
    assert.equal(entryUrlA.protocol, 'http:')
    assert.equal(entryUrlA.hostname, '127.0.0.1')
    assert.notEqual(entryUrlA.port, String(h.server.port), 'official host must not be the control plane port')
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)

    // activate generated window → B
    const actB = await h.call('/local/v1/spaces/space-b/activate', {
      method: 'POST',
      body: { windowId: generatedId, expectedEpoch: 0, workspaceRef: 'ws-b', sessionId: 'sess-b' },
    })
    assert.equal(actB.status, 200)
    const entryUrlB = new URL(actB.json.value.entry.url as string)
    assert.equal(entryUrlB.hostname, '127.0.0.1')
    assert.notEqual(entryUrlB.port, entryUrlA.port, 'spaces are distinct authorities by port on the same host')
    assert.notEqual(entryUrlB.origin, entryUrlA.origin)
    assert.equal(h.host.counts.starts, 2)

    // stale epoch → 409, state untouched
    const stale = await h.call('/local/v1/spaces/space-b/activate', {
      method: 'POST', body: { windowId: 'window-one', expectedEpoch: 0 },
    })
    assert.equal(stale.status, 409)
    assert.equal(stale.json.error.code, 'CONTROL_STALE_EPOCH')

    // switch generated window B→A: A is reused, not started again
    const switchA = await h.call('/local/v1/spaces/space-a/activate', {
      method: 'POST', body: { windowId: generatedId, expectedEpoch: 1 },
    })
    assert.equal(switchA.status, 200)
    assert.equal(switchA.json.value.binding.epoch, 2)
    assert.equal(new URL(switchA.json.value.entry.url).port, entryUrlA.port)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.deepEqual(switchA.json.value.window.retained.map((item: any) => item.spaceId), ['space-b'])

    // binding reference update + stale epoch
    const binding = await h.call('/local/v1/windows/window-one/binding', {
      method: 'POST', body: { epoch: 1, sessionId: 'sess-a-2' },
    })
    assert.equal(binding.status, 200)
    assert.equal(binding.json.value.binding.sessionId, 'sess-a-2')
    assert.equal(binding.json.value.binding.workspaceRef, 'ws-a')
    const staleBinding = await h.call('/local/v1/windows/window-one/binding', {
      method: 'POST', body: { epoch: 0, sessionId: 'late' },
    })
    assert.equal(staleBinding.status, 409)
    assert.equal(staleBinding.json.error.code, 'CONTROL_STALE_EPOCH')
    const gotWindow = await h.call('/local/v1/windows/window-one')
    assert.equal(gotWindow.status, 200)
    assert.equal(gotWindow.json.value.window.epoch, 1)

    // common no-op endpoints with empty body
    const startB = await h.call('/local/v1/spaces/space-b/start', { method: 'POST' })
    assert.equal(startB.status, 200)
    assert.equal(startB.json.value.space.instance.running, true)
    assert.equal(h.host.counts.startsBySpace['space-b'], 1, 'start on an already retained/running space does not restart it')
    const stopB = await h.call('/local/v1/spaces/space-b/stop', { method: 'POST', body: {} })
    assert.equal(stopB.status, 200)
    assert.equal(stopB.json.value.space.summary.state, 'stopped')
    assert.equal(stopB.json.value.space.instance.running, false)
    assert.equal(h.host.counts.closesBySpace['space-b'], 1)
    const windowAfterStopB = await h.call(`/local/v1/windows/${generatedId}`)
    assert.deepEqual(windowAfterStopB.json.value.window.retained, [])
    assert.equal(windowAfterStopB.json.value.window.active.spaceId, 'space-a')
    const stopBAgain = await h.call('/local/v1/spaces/space-b/stop', { method: 'POST' })
    assert.equal(stopBAgain.status, 200)
    assert.equal(h.host.counts.closesBySpace['space-b'], 1)

    // redaction on list & registry
    const listed = await h.call('/local/v1/spaces')
    assert.equal(listed.status, 200)
    const listText = JSON.stringify(listed.json)
    assert.equal(listText.includes('token='), false)
    assert.equal(listText.includes('launcher-secret'), false)
    assert.equal(listText.includes('entry-secret'), false)
    assert.equal(listText.includes(h.root), false)
    assert.equal(listText.includes('dsh-home'), false)
    const viewA = listed.json.value.spaces.find((item: any) => item.summary.id === 'space-a')
    const viewB = listed.json.value.spaces.find((item: any) => item.summary.id === 'space-b')
    assert.equal(viewA.instance.running, true)
    assert.equal(viewA.instance.endpoint.origin, entryUrlA.origin)
    assert.deepEqual(
      viewA.windows
        .map((item: any) => [item.windowId, item.status, item.epoch])
        .sort((a: string[], b: string[]) => a[0].localeCompare(b[0])),
      [
        [generatedId, 'active', 2],
        ['window-one', 'active', 1],
      ].sort((a, b) => a[0].localeCompare(b[0])),
    )
    assert.deepEqual(viewB.windows, [])
    const registry = await readFile(join(h.root, '.spaces-registry.json'), 'utf8')
    assert.equal(registry.includes('launcher-secret'), false)
    assert.equal(registry.includes('token='), false)
    assert.equal(registry.includes(h.root), false)
    assert.ok(registry.includes('space-a'))

    // unmount/remount with active mount protection
    const unmountActive = await h.call('/local/v1/spaces/space-a/unmount', { method: 'POST' })
    assert.equal(unmountActive.status, 409)
    assert.equal(unmountActive.json.error.code, 'SPACE_IN_USE')
    const createdC = await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-c', label: '空间丙' } })
    assert.equal(createdC.status, 201)
    const unmountC = await h.call('/local/v1/spaces/space-c/unmount', { method: 'POST' })
    assert.equal(unmountC.status, 200)
    assert.equal(unmountC.json.value.space.summary.mounted, false)
    assert.equal(unmountC.json.value.space.instance.running, false)
    const startUnmounted = await h.call('/local/v1/spaces/space-c/start', { method: 'POST' })
    assert.equal(startUnmounted.status, 409)
    assert.equal(startUnmounted.json.error.code, 'SPACE_NOT_MOUNTED')
    const remountC = await h.call('/local/v1/spaces/space-c/remount', { method: 'POST' })
    assert.equal(remountC.status, 200)
    assert.equal(remountC.json.value.space.summary.mounted, true)
    assert.equal(remountC.json.value.space.instance.running, false)
    assert.equal(h.host.counts.startsBySpace['space-c'] ?? 0, 0, 'remount never auto-starts')
    const startC = await h.call('/local/v1/spaces/space-c/start', { method: 'POST' })
    assert.equal(startC.status, 200)
    assert.equal(startC.json.value.space.instance.running, true)
    const stopC = await h.call('/local/v1/spaces/space-c/stop', { method: 'POST' })
    assert.equal(stopC.status, 200)

    // stop A invalidates both windows' bindings; safe selection carries the reason.
    const stopA = await h.call('/local/v1/spaces/space-a/stop', { method: 'POST' })
    assert.equal(stopA.status, 200)
    assert.equal(h.host.counts.closesBySpace['space-a'], 1)
    const w1After = await h.call('/local/v1/windows/window-one')
    assert.equal(w1After.json.value.window.status, 'safe-selection')
    assert.equal(w1After.json.value.window.active, null)
    assert.equal(w1After.json.value.window.epoch, 2)
    assert.equal(w1After.json.value.window.lastError.code, 'SPACE_STOPPED')
    const w2After = await h.call(`/local/v1/windows/${generatedId}`)
    assert.equal(w2After.json.value.window.status, 'safe-selection')
    assert.equal(w2After.json.value.window.epoch, 3)
    // explicit reconnect from safe selection starts a fresh instance
    const reconnect = await h.call('/local/v1/spaces/space-a/activate', {
      method: 'POST', body: { windowId: 'window-one', expectedEpoch: 2 },
    })
    assert.equal(reconnect.status, 200)
    assert.equal(reconnect.json.value.window.epoch, 3)
    assert.equal(h.host.counts.startsBySpace['space-a'], 2)

    // errors: bad JSON, wrong content type, too large, unknown routes, wrong methods
    const badJson = await h.call('/local/v1/spaces', { method: 'POST', rawBody: '{bad' })
    assert.equal(badJson.status, 400)
    assert.equal(badJson.json.error.code, 'CONTROL_INVALID_INPUT')
    const wrongContent = await h.call('/local/v1/spaces', { method: 'POST', rawBody: JSON.stringify({ label: 'x' }), contentType: 'text/plain' })
    assert.equal(wrongContent.status, 400)
    const tooLarge = await h.call('/local/v1/spaces', { method: 'POST', body: { label: 'x'.repeat(20_000) } })
    assert.equal(tooLarge.status, 413)
    assert.equal(tooLarge.json.error.code, 'CONTROL_PAYLOAD_TOO_LARGE')
    const wrongMethod = await h.call('/local/v1/spaces/space-a/start', { method: 'GET' })
    assert.equal(wrongMethod.status, 405)
    assert.equal(wrongMethod.headers.get('allow'), 'POST')
    const unknownApi = await h.call('/local/v1/unknown')
    assert.equal(unknownApi.status, 404)
    assert.equal(unknownApi.json.error.code, 'CONTROL_NOT_FOUND')
    const unknownAction = await h.call('/local/v1/spaces/space-a/explode', { method: 'POST' })
    assert.equal(unknownAction.status, 404)
    const noWindow = await h.call('/local/v1/spaces/space-a/activate', { method: 'POST', body: { windowId: 'missing-window', expectedEpoch: 0 } })
    assert.equal(noWindow.status, 404)
    assert.equal(noWindow.json.error.code, 'CONTROL_WINDOW_NOT_FOUND')

    // no proxy: /api and any unknown path is 404, never forwarded to the official host; WS upgrade refused.
    const apiPath = await h.call('/api/bootstrap', { method: 'POST', body: {} })
    assert.equal(apiPath.status, 404)
    assert.equal(apiPath.json.error.code, 'CONTROL_NOT_FOUND')
    assert.equal(h.host.counts.startsBySpace['space-a'], 2, 'proxy-like paths never touch the host')
    const ws = await rawRequest(h.server.origin, {
      path: '/local/v1/health',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
        Authorization: `Bearer ${h.token}`,
        Origin: h.server.origin,
      },
    })
    assert.equal(ws.status, 426)
    assert.equal(ws.headers['sec-websocket-accept'], undefined)
  } finally {
    await h.close()
  }
})

test('concurrent HTTP activations for one space start the official host only once', async () => {
  const h = await makeHarness({ startDelayMs: 30 })
  try {
    assert.equal((await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '甲' } })).status, 201)
    assert.equal((await h.call('/local/v1/windows', { method: 'POST', body: { windowId: 'window-one' } })).status, 200)
    assert.equal((await h.call('/local/v1/windows', { method: 'POST', body: { windowId: 'window-two' } })).status, 200)
    const [a, b] = await Promise.all([
      h.call('/local/v1/spaces/space-a/activate', { method: 'POST', body: { windowId: 'window-one', expectedEpoch: 0 } }),
      h.call('/local/v1/spaces/space-a/activate', { method: 'POST', body: { windowId: 'window-two', expectedEpoch: 0 } }),
    ])
    assert.equal(a.status, 200)
    assert.equal(b.status, 200)
    assert.equal(new URL(a.json.value.entry.url).origin, new URL(b.json.value.entry.url).origin)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    const listed = await h.call('/local/v1/spaces')
    assert.equal(listed.json.value.spaces[0].instance.leaseCount, 2)
  } finally {
    await h.close()
  }
})

test('server close revokes auth, releases plane leases so the host idles out, and never calls manager.shutdown', async () => {
  const h = await makeHarness({ idleTtlMs: 30 })
  try {
    assert.equal((await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '甲' } })).status, 201)
    assert.equal((await h.call('/local/v1/windows', { method: 'POST', body: { windowId: 'window-one' } })).status, 200)
    const activated = await h.call('/local/v1/spaces/space-a/activate', { method: 'POST', body: { windowId: 'window-one', expectedEpoch: 0 } })
    assert.equal(activated.status, 200)
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.closes, 0)

    await h.server.close()
    await h.server.close() // 幂等
    // plane.dispose 释放了 active 租约；manager 仍在运行并由闲置 TTL 回收官方 Host 实例。
    const deadline = Date.now() + 2_000
    while (h.host.counts.closes < 1 && Date.now() < deadline) await new Promise((done) => setTimeout(done, 8))
    assert.equal(h.host.counts.closes, 1, 'manager idle-reclaimed the host after plane leases were released')
    assert.equal((await h.manager.list()).ok, true, 'manager itself was not shut down by server.close()')
    await assert.rejects(() => fetch(h.server.url))
    // 关闭后 manager.shutdown 仍可正常收尾（由上层负责）。
    await h.manager.shutdown()
  } finally {
    await h.close()
  }
})

test('loopback reenter issues a fresh control session only for same-origin JSON POST', async () => {
  const h = await makeHarness()
  try {
    // 无 Origin（跨站 fetch/直接进程请求）不能取得新会话。
    const noOrigin = await rawRequest(h.server.origin, {
      method: 'POST',
      path: '/local/v1/control/reenter',
      headers: { 'content-type': 'application/json' },
      body: '{}',
    })
    assert.equal(noOrigin.status, 403)
    // 错误 Origin 拒绝。
    const badOrigin = await rawRequest(h.server.origin, {
      method: 'POST',
      path: '/local/v1/control/reenter',
      headers: { 'content-type': 'application/json', origin: 'http://evil.example' },
      body: '{}',
    })
    assert.equal(badOrigin.status, 403)
    // GET 不接受。
    const wrongMethod = await rawRequest(h.server.origin, {
      method: 'GET',
      path: '/local/v1/control/reenter',
      headers: { origin: h.server.origin },
    })
    assert.equal(wrongMethod.status, 405)
    // 同源 POST 拿到新 token，可访问受保护 API；不设置控制面 Cookie，也不泄露 bootstrap。
    const reentered = await rawRequest(h.server.origin, {
      method: 'POST',
      path: '/local/v1/control/reenter',
      headers: { 'content-type': 'application/json', origin: h.server.origin },
      body: '{}',
    })
    assert.equal(reentered.status, 200)
    assert.equal(reentered.headers['set-cookie'], undefined)
    assert.equal(reentered.body.includes('bootstrap'), false)
    const payload = JSON.parse(reentered.body) as { ok: boolean; value: { accessToken: string; expiresAt: string } }
    assert.equal(payload.ok, true)
    assert.ok(payload.value.accessToken.length >= 16)
    assert.ok(Date.parse(payload.value.expiresAt) > Date.now())
    const health = await fetch(`${h.server.origin}/local/v1/health`, {
      headers: { Authorization: `Bearer ${payload.value.accessToken}` },
    })
    assert.equal(health.status, 200)
    // 原 bootstrap 一次性语义未改变：原 token 仍有效，重入不会撤销其它会话。
    const oldSession = await fetch(`${h.server.origin}/local/v1/health`, {
      headers: { Authorization: `Bearer ${h.token}` },
    })
    assert.equal(oldSession.status, 200)
  } finally {
    await h.close()
  }
})

test('per-space plugin policy HTTP API is authenticated, strict, persisted and only takes effect on restart', async () => {
  const h = await makeHarness()
  try {
    assert.equal((await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-a', label: '空间甲' } })).status, 201)
    assert.equal((await h.call('/local/v1/spaces', { method: 'POST', body: { id: 'space-b', label: '空间乙' } })).status, 201)
    const path = '/local/v1/spaces/space-a/plugin-policy'

    // 新空间默认策略为空数组（全部自有插件启用）。
    const initial = await h.call('/local/v1/spaces')
    const initialA = initial.json.value.spaces.find((view: any) => view.summary.id === 'space-a')
    const initialB = initial.json.value.spaces.find((view: any) => view.summary.id === 'space-b')
    assert.deepEqual(initialA.summary.disabledPlugins, [])
    assert.deepEqual(initialB.summary.disabledPlugins, [])

    // 鉴权/来源/Sec-Fetch-Site/方法/不存在空间。
    assert.equal((await h.call(path, { method: 'POST', token: null, body: { disabledPlugins: [] } })).status, 401)
    assert.equal((await h.call(path, { method: 'POST', origin: 'http://evil.example', body: { disabledPlugins: [] } })).status, 403)
    assert.equal((await h.call(path, { method: 'POST', origin: null, body: { disabledPlugins: [] } })).status, 403)
    const crossSite = await h.call(path, {
      method: 'POST',
      headers: { 'Sec-Fetch-Site': 'cross-site' },
      body: { disabledPlugins: [] },
    })
    assert.equal(crossSite.status, 403)
    assert.equal(crossSite.json.error.code, 'CONTROL_ORIGIN_DENIED')
    assert.equal(crossSite.headers.get('access-control-allow-origin'), null)
    const wrongMethod = await h.call(path, { method: 'GET' })
    assert.equal(wrongMethod.status, 405)
    assert.equal(wrongMethod.headers.get('allow'), 'POST')
    assert.equal((await h.call('/local/v1/spaces/missing/plugin-policy', { method: 'POST', body: { disabledPlugins: [] } })).status, 404)

    // 严格 schema：缺字段、非数组、非字符串、额外字段 → CONTROL_INVALID_INPUT；未知 id → SPACE_INVALID_PLUGIN_POLICY。
    const invalidBodies: Array<[unknown, string]> = [
      [{}, 'CONTROL_INVALID_INPUT'],
      [{ disabledPlugins: 'no996-workbench-brand' }, 'CONTROL_INVALID_INPUT'],
      [{ disabledPlugins: [1] }, 'CONTROL_INVALID_INPUT'],
      [{ disabledPlugins: [], extra: true }, 'CONTROL_INVALID_INPUT'],
      [{ disabledPlugins: ['no996-workbench-not-a-plugin'] }, 'SPACE_INVALID_PLUGIN_POLICY'],
      [{ disabledPlugins: ['@no996/unknown'] }, 'SPACE_INVALID_PLUGIN_POLICY'],
      [{ disabledPlugins: [''] }, 'SPACE_INVALID_PLUGIN_POLICY'],
    ]
    for (const [body, code] of invalidBodies) {
      const res = await h.call(path, { method: 'POST', body })
      assert.equal(res.status, 400, JSON.stringify(body))
      assert.equal(res.json.ok, false)
      assert.equal(res.json.error.code, code, JSON.stringify(body))
    }
    const tooLarge = await h.call(path, {
      method: 'POST',
      rawBody: JSON.stringify({ disabledPlugins: ['x'.repeat(20_000)] }),
    })
    assert.equal(tooLarge.status, 413)
    assert.equal(tooLarge.json.error.code, 'CONTROL_PAYLOAD_TOO_LARGE')
    assert.equal((await h.call(path, { method: 'POST', rawBody: '{bad' })).status, 400)
    assert.equal((await h.call(path, { method: 'POST', rawBody: '{}', contentType: 'text/plain' })).status, 400)
    // 所有失败都没能改动策略。
    const afterFailures = await h.call('/local/v1/spaces')
    assert.deepEqual(
      afterFailures.json.value.spaces.find((view: any) => view.summary.id === 'space-a').summary.disabledPlugins,
      [],
    )

    // 别名规范化为 canonical row id、去重、稳定排序；B 不受影响；持久化到注册表。
    const updated = await h.call(path, {
      method: 'POST',
      body: { disabledPlugins: ['no996-workbench-memory', '@no996/workbench-brand', 'no996-workbench-memory'] },
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.json.ok, true)
    assert.deepEqual(updated.json.value.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual(updated.json.value.space.summary.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.equal(updated.json.value.restartRequired, false)
    const registry = JSON.parse(await readFile(join(h.root, '.spaces-registry.json'), 'utf8')) as {
      spaces: Array<{ id: string; disabledPlugins: string[] }>
    }
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-a')?.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])
    assert.deepEqual(registry.spaces.find((item) => item.id === 'space-b')?.disabledPlugins, [])

    // 启动空间时策略随 SpaceStartRequest 传给 runtimeFactory。
    const started = await h.call('/local/v1/spaces/space-a/start', { method: 'POST' })
    assert.equal(started.status, 200)
    const firstRequest = h.host.counts.requests.filter((request) => request.spaceId === 'space-a').at(-1)
    assert.deepEqual(firstRequest?.disabledPlugins, ['no996-workbench-brand', 'no996-workbench-memory'])

    // 运行中修改：只持久化并返回 restartRequired=true，不热卸载/不重启 Host。
    const runningUpdate = await h.call(path, { method: 'POST', body: { disabledPlugins: ['@no996/workbench-knowledge'] } })
    assert.equal(runningUpdate.status, 200)
    assert.equal(runningUpdate.json.value.restartRequired, true)
    assert.deepEqual(runningUpdate.json.value.disabledPlugins, ['no996-workbench-knowledge'])
    assert.equal(h.host.counts.startsBySpace['space-a'], 1)
    assert.equal(h.host.counts.closesBySpace['space-a'] ?? 0, 0)
    // 相同策略重复提交是幂等的，不要求再次重启。
    const idempotent = await h.call(path, { method: 'POST', body: { disabledPlugins: ['no996-workbench-knowledge'] } })
    assert.equal(idempotent.status, 200)
    assert.equal(idempotent.json.value.restartRequired, false)
    // 列表投影含最新策略，B 仍为空。
    const listed = await h.call('/local/v1/spaces')
    const listedA = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-a')
    const listedB = listed.json.value.spaces.find((view: any) => view.summary.id === 'space-b')
    assert.deepEqual(listedA.summary.disabledPlugins, ['no996-workbench-knowledge'])
    assert.deepEqual(listedB.summary.disabledPlugins, [])
    // 停止再启动后才用新策略。
    assert.equal((await h.call('/local/v1/spaces/space-a/stop', { method: 'POST' })).status, 200)
    assert.equal((await h.call('/local/v1/spaces/space-a/start', { method: 'POST' })).status, 200)
    assert.equal(h.host.counts.startsBySpace['space-a'], 2)
    assert.deepEqual(
      h.host.counts.requests.filter((request) => request.spaceId === 'space-a').at(-1)?.disabledPlugins,
      ['no996-workbench-knowledge'],
    )
    // B 从未启动，也未受 A 的策略影响。
    assert.equal(h.host.counts.startsBySpace['space-b'] ?? 0, 0)
    assert.equal(h.host.counts.requests.some((request) => request.spaceId === 'space-b'), false)
  } finally {
    await h.close()
  }
})
