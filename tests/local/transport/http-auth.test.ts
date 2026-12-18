import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createLocalServer } from '../../../server/local/http.ts'
import type { Failure, Status } from '../../../shared/workbench-contract.ts'
import {
  bootstrapToken,
  call,
  delay,
  setupServer,
  startPartialRequest,
} from './harness.ts'
import type { HttpResult } from './harness.ts'
import { createFakeWorkbench } from './fake-workbench.ts'

function errorOf(result: HttpResult): Failure {
  return (result.json as { error: Failure }).error
}

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    delay(ms).then(() => {
      throw new Error(`timed out: ${label}`)
    }),
  ])
}

test('bootstrap: one-time exchange, exact Origin/Host, no code echo, Bearer for reads', async (t) => {
  const { server } = await setupServer(t)
  const realCode = server.bootstrapCode

  // Malformed JSON is rejected without consuming the code.
  const badJson = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    headers: { 'content-type': 'application/json' },
    body: '{"code":',
  })
  assert.equal(badJson.status, 400)
  assert.equal(errorOf(badJson).code, 'INVALID_INPUT')

  // Wrong Host (DNS rebinding style) is rejected before the body is considered.
  const wrongHost = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    host: 'evil.example',
    origin: server.origin,
    json: { code: realCode },
  })
  assert.equal(wrongHost.status, 403)
  assert.equal(errorOf(wrongHost).code, 'ORIGIN_DENIED')
  assert.equal(wrongHost.headers['access-control-allow-origin'], undefined)

  // Missing or foreign Origin on a state-changing request is rejected.
  const noOrigin = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    json: { code: realCode },
  })
  assert.equal(noOrigin.status, 403)
  assert.equal(errorOf(noOrigin).code, 'ORIGIN_DENIED')
  const otherOrigin = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: 'http://127.0.0.1:1',
    json: { code: realCode },
  })
  assert.equal(otherOrigin.status, 403)

  // A well-shaped wrong code is 401 and is never echoed (nor is the real code).
  const wrongCode = 'z'.repeat(43)
  const denied = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    json: { code: wrongCode },
  })
  assert.equal(denied.status, 401)
  assert.equal(errorOf(denied).code, 'LOCAL_AUTH_REQUIRED')
  for (const secret of [wrongCode, realCode]) {
    assert.equal(denied.body.includes(secret), false)
    assert.equal(JSON.stringify(denied.headers).includes(secret), false)
  }

  // Valid exchange returns a bearer token and expiry.
  const granted = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    json: { code: realCode },
  })
  assert.equal(granted.status, 200)
  const session = granted.json as { accessToken: string; expiresAt: string }
  assert.ok(session.accessToken.length >= 16)
  assert.notEqual(session.accessToken, realCode)
  assert.ok(Date.parse(session.expiresAt) > Date.now())
  assert.equal(granted.headers['cache-control'], 'no-store')
  assert.match(String(granted.headers['content-type']), /^application\/json/)

  // The code is single use: replay fails.
  const replay = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    json: { code: realCode },
  })
  assert.equal(replay.status, 401)
  assert.equal(errorOf(replay).code, 'LOCAL_AUTH_REQUIRED')

  // GET /status works without Origin but never without a valid bearer token.
  const status = await call(server.origin, {
    path: '/local/v1/status',
    token: session.accessToken,
  })
  assert.equal(status.status, 200)
  assert.equal((status.json as Status).state, 'ready')
  assert.equal(status.headers['cache-control'], 'no-store')

  const noToken = await call(server.origin, { path: '/local/v1/status' })
  assert.equal(noToken.status, 401)
  assert.equal(errorOf(noToken).code, 'LOCAL_AUTH_REQUIRED')
  const badToken = await call(server.origin, { path: '/local/v1/status', token: 'z'.repeat(43) })
  assert.equal(badToken.status, 401)
  const wrongScheme = await call(server.origin, {
    path: '/local/v1/status',
    headers: { authorization: `Basic ${session.accessToken}` },
  })
  assert.equal(wrongScheme.status, 401)
  // A token in the query string is not accepted as authentication.
  const queryToken = await call(server.origin, {
    path: `/local/v1/status?accessToken=${encodeURIComponent(session.accessToken)}`,
  })
  assert.equal(queryToken.status, 401)
})

test('bootstrap sets an HttpOnly same-origin session cookie so a page refresh keeps working', async (t) => {
  const { server } = await setupServer(t)
  const granted = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    json: { code: server.bootstrapCode },
  })
  assert.equal(granted.status, 200)
  const rawCookie = granted.headers['set-cookie']
  const cookie = Array.isArray(rawCookie) ? rawCookie[0] : rawCookie
  assert.ok(cookie, 'bootstrap should set a session cookie')
  const pair = cookie.split(';')[0]!
  assert.match(pair, /^no996_local_session_\d+=/)
  assert.match(cookie, /HttpOnly/i)
  assert.match(cookie, /SameSite=Strict/i)
  assert.match(cookie, /Path=\/local\/v1/i)

  // 页面刷新后没有内存 Bearer，仅靠同源会话 Cookie 也能读取状态。
  const status = await call(server.origin, {
    path: '/local/v1/status',
    headers: { cookie: pair },
  })
  assert.equal(status.status, 200)
  assert.equal((status.json as Status).state, 'ready')

  // 伪造或错误 Cookie 仍被拒绝；跨源 POST 也不能借用该 Cookie。
  const bogus = await call(server.origin, {
    path: '/local/v1/status',
    headers: { cookie: pair.replace(/=.+$/, `=${'z'.repeat(43)}`) },
  })
  assert.equal(bogus.status, 401)
  const crossOrigin = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin: 'http://127.0.0.1:1',
    headers: { cookie: pair },
    json: { requestId: '00000000-0000-4000-8000-000000000001', title: 'x' },
  })
  assert.equal(crossOrigin.status, 403)
})

test('Host/Origin checks guard reads too; X-Forwarded-* and CORS are ignored', async (t) => {
  const { server } = await setupServer(t)
  const token = await bootstrapToken(server)

  // Wrong Host with spoofed X-Forwarded-Host is still rejected.
  const wrongHost = await call(server.origin, {
    path: '/local/v1/status',
    host: 'attacker.example',
    token,
    headers: { 'x-forwarded-host': new URL(server.origin).host },
  })
  assert.equal(wrongHost.status, 403)
  assert.equal(errorOf(wrongHost).code, 'ORIGIN_DENIED')

  // Correct Host with spoofed X-Forwarded-* is accepted (headers are ignored).
  const forwarded = await call(server.origin, {
    path: '/local/v1/status',
    token,
    headers: { 'x-forwarded-host': 'attacker.example', 'x-forwarded-for': '203.0.113.9' },
  })
  assert.equal(forwarded.status, 200)

  // A foreign Origin is rejected even on GET.
  const foreignOrigin = await call(server.origin, {
    path: '/local/v1/status',
    token,
    origin: 'http://attacker.example',
  })
  assert.equal(foreignOrigin.status, 403)
  assert.equal(errorOf(foreignOrigin).code, 'ORIGIN_DENIED')
  const nullOrigin = await call(server.origin, { path: '/local/v1/status', token, origin: 'null' })
  assert.equal(nullOrigin.status, 403)

  // Same-origin Origin is accepted on GET.
  const sameOrigin = await call(server.origin, { path: '/local/v1/status', token, origin: server.origin })
  assert.equal(sameOrigin.status, 200)
  assert.equal(sameOrigin.headers['access-control-allow-origin'], undefined)

  // Cross-site preflight never receives CORS permission.
  const preflight = await call(server.origin, {
    method: 'OPTIONS',
    path: '/local/v1/status',
    origin: 'http://attacker.example',
    headers: { 'access-control-request-method': 'GET' },
  })
  assert.equal(preflight.status, 403)
  assert.equal(preflight.headers['access-control-allow-origin'], undefined)

  // Origin is checked before authentication on state-changing requests.
  const evilNoToken = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin: 'http://attacker.example',
    json: { requestId: '11111111-1111-4111-8111-111111111111' },
  })
  assert.equal(evilNoToken.status, 403)
  const sameOriginNoToken = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin: server.origin,
    json: { requestId: '11111111-1111-4111-8111-111111111111' },
  })
  assert.equal(sameOriginNoToken.status, 401)
  const noOriginWithToken = await call(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    token,
    json: { requestId: '11111111-1111-4111-8111-111111111111' },
  })
  assert.equal(noOriginWithToken.status, 403)

  // Query parameters are not part of the local API contract.
  const withQuery = await call(server.origin, { path: '/local/v1/status?x=1', token })
  assert.equal(withQuery.status, 400)
  assert.equal(errorOf(withQuery).code, 'INVALID_INPUT')
})

test('auth/Origin rejection happens before reading the request body', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)

  // Missing bearer: headers only (Content-Length 100), body never written.
  const unauthorized = startPartialRequest(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin: server.origin,
  })
  const unauthorizedResult = await withTimeout(unauthorized.response, 1_500, '401 before body')
  assert.equal(unauthorizedResult.status, 401)
  assert.equal(errorOf(unauthorizedResult).code, 'LOCAL_AUTH_REQUIRED')
  unauthorized.req.destroy()

  // Foreign Origin with a valid token: still rejected before reading the body.
  const badOrigin = startPartialRequest(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin: 'http://attacker.example',
    token,
  })
  const badOriginResult = await withTimeout(badOrigin.response, 1_500, '403 before body')
  assert.equal(badOriginResult.status, 403)
  assert.equal(errorOf(badOriginResult).code, 'ORIGIN_DENIED')
  badOrigin.req.destroy()

  // Wrong Host on bootstrap: rejected before reading the body.
  const badHost = startPartialRequest(server.origin, {
    method: 'POST',
    path: '/local/v1/bootstrap',
    origin: server.origin,
    host: 'evil.example',
  })
  const badHostResult = await withTimeout(badHost.response, 1_500, '403 host before body')
  assert.equal(badHostResult.status, 403)
  badHost.req.destroy()

  // None of those requests reached the business port.
  assert.equal(workbench.callsOf('create').length, 0)
})

test('unfinished request bodies time out without reaching the workbench', async (t) => {
  const { server, workbench } = await setupServer(t, { requestTimeoutMs: 80 })
  const token = await bootstrapToken(server)
  const partial = startPartialRequest(server.origin, {
    method: 'POST',
    path: '/local/v1/conversations',
    origin: server.origin,
    token,
  })
  partial.req.write('{"requestId":')
  const result = await withTimeout(partial.response, 2_000, 'body timeout response')
  assert.equal(result.status, 408)
  assert.equal(errorOf(result).code, 'INVALID_INPUT')
  assert.equal(workbench.callsOf('create').length, 0)
  partial.req.destroy()
})

test('access tokens expire and expired tokens are rejected', async (t) => {
  const { server } = await setupServer(t, { accessTtlMs: 30 })
  const token = await bootstrapToken(server)
  const fresh = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(fresh.status, 200)
  await delay(80)
  const expired = await call(server.origin, { path: '/local/v1/status', token })
  assert.equal(expired.status, 401)
  assert.equal(errorOf(expired).code, 'LOCAL_AUTH_REQUIRED')
})

test('fixed bootstrap codes, bootstrapUrl fragment and additional codes', async (t) => {
  const fixed = 'fixed-bootstrap-code-0123456789'
  const { server } = await setupServer(t, { bootstrapCode: fixed })
  assert.equal(server.bootstrapCode, fixed)
  assert.equal(server.bootstrapExpiresAt, new Date(server.bootstrapExpiresAt).toISOString())
  assert.ok(Date.parse(server.bootstrapExpiresAt) > Date.now())
  assert.ok(server.origin.startsWith('http://127.0.0.1:'))
  assert.equal(server.port > 0, true)
  assert.equal(server.host, '127.0.0.1')
  assert.equal(server.workbenchUrl, `${server.origin}/workbench/`)
  assert.equal(server.bootstrapUrl, `${server.workbenchUrl}#bootstrap=${fixed}`)

  const first = await bootstrapToken(server)
  const second = server.issueBootstrapCode()
  assert.notEqual(second.code, fixed)
  assert.ok(second.code.length >= 32)
  assert.equal(second.url, `${server.workbenchUrl}#bootstrap=${encodeURIComponent(second.code)}`)
  assert.ok(Date.parse(second.expiresAt) > Date.now())
  assert.equal(server.bootstrapCode, fixed)

  const secondToken = await bootstrapToken(server, second.code)
  assert.notEqual(secondToken, first)
  assert.equal((await call(server.origin, { path: '/local/v1/status', token: secondToken })).status, 200)
  assert.equal((await call(server.origin, { path: '/local/v1/status', token: first })).status, 200)
  // The already exchanged first code stays unusable.
  assert.equal((await bootstrapToken(server, fixed).catch(() => 'rejected')), 'rejected')
})

test('close is idempotent, reports a clean shutdown and does not close the workbench port', async (t) => {
  const { server, workbench } = await setupServer(t)
  const token = await bootstrapToken(server)
  assert.equal((await call(server.origin, { path: '/local/v1/status', token })).status, 200)

  const first = await server.close()
  assert.deepEqual(first, { clean: true, forced: false, remainingConnections: 0, remainingSubscriptions: 0 })
  const second = await server.close()
  assert.deepEqual(second, first)

  // D03 leaves workbench.close() to the orchestrator.
  assert.equal(workbench.callsOf('close').length, 0)
  assert.throws(() => server.issueBootstrapCode(), /closing/)
  await assert.rejects(call(server.origin, { path: '/local/v1/status', token }))
})

test('configuration is validated before listening', async () => {
  const workbench = createFakeWorkbench()
  const tempRoot = await mkdtemp(join(tmpdir(), 'no996-d03-config-'))
  try {
    await assert.rejects(
      createLocalServer({ workbench, staticDir: tempRoot, host: '0.0.0.0' as '127.0.0.1' }),
      /127\.0\.0\.1/,
    )
    await assert.rejects(createLocalServer({ workbench, staticDir: tempRoot, port: -1 }), /port/)
    await assert.rejects(
      createLocalServer({ workbench, staticDir: tempRoot, port: 70_000 }),
      /port/,
    )
    await assert.rejects(
      createLocalServer({ workbench, staticDir: join(tempRoot, 'missing') }),
      /staticDir/,
    )
    await assert.rejects(
      createLocalServer({ workbench, staticDir: tempRoot, bootstrapCode: 'short' }),
      /bootstrapCode/,
    )
    await assert.rejects(
      createLocalServer({ workbench: {} as never, staticDir: tempRoot }),
      /WorkbenchPort/,
    )
    await assert.rejects(
      createLocalServer({ workbench, staticDir: tempRoot, workspaceId: '' }),
      /workspaceId/,
    )
  } finally {
    await rm(tempRoot, { recursive: true, force: true })
  }
})
