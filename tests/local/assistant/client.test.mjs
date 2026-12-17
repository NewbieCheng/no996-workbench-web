import assert from 'node:assert/strict'
import test from 'node:test'
import { LocalWorkbenchClient } from '../../../src/services/local-workbench/client.ts'
import { LocalApiError } from '../../../src/services/local-workbench/errors.ts'
import { IDS, jsonResponse, makeReceipt, makeSnapshot, makeStatus } from './helpers.mjs'

function makeClient(handler, overrides = {}) {
  const calls = []
  const client = new LocalWorkbenchClient({
    fetch: async (url, init) => {
      const call = {
        url,
        method: init?.method,
        headers: init?.headers ?? {},
        body: init?.body === undefined ? undefined : JSON.parse(init.body),
        signal: init?.signal,
      }
      calls.push(call)
      return handler(call)
    },
    location: {
      hash: '#bootstrap=one-time-code-0123456789&deep=1',
      pathname: '/workbench/control',
      search: '?tab=team',
      href: 'http://127.0.0.1:43210/workbench/control?tab=team#bootstrap=one-time-code-0123456789&deep=1',
    },
    history: null,
    ...overrides,
  })
  return { client, calls }
}

const bootstrapBody = () => ({
  accessToken: 'access-token-1234567890abcdef',
  expiresAt: new Date(Date.now() + 3600_000).toISOString(),
})

test('bootstrap：先清 fragment（保留查询串与其他片段），只用相对 /local/v1，授权码只在换票正文里', async () => {
  const historyCalls = []
  const loc = {
    hash: '#bootstrap=one-time-code-0123456789&deep=1',
    pathname: '/workbench/control',
    search: '?tab=team',
    href: 'http://127.0.0.1:43210/workbench/control?tab=team#bootstrap=one-time-code-0123456789&deep=1',
  }
  const payload = bootstrapBody()
  const { client, calls } = makeClient(
    () => jsonResponse(payload),
    {
      location: loc,
      history: {
        replaceState: (...args) => {
          historyCalls.push(args)
          const url = String(args[2] ?? '')
          const hashIndex = url.indexOf('#')
          loc.hash = hashIndex >= 0 ? url.slice(hashIndex) : ''
        },
      },
    },
  )
  assert.equal(client.hasToken(), false)
  const exchanged = await client.bootstrapFromLocation()
  assert.equal(exchanged, true)
  assert.equal(historyCalls.length, 1)
  assert.equal(historyCalls[0][0], null)
  assert.equal(historyCalls[0][2], '/workbench/control?tab=team#deep=1')
  assert.equal(loc.hash, '#deep=1')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].url, '/local/v1/bootstrap')
  assert.equal(calls[0].method, 'POST')
  assert.equal(calls[0].body.code, 'one-time-code-0123456789')
  assert.equal(calls[0].headers.Authorization, undefined)
  assert.equal(calls[0].headers['Content-Type'], 'application/json')
  assert.equal(client.hasToken(), true)
  assert.equal(client.getTokenExpiresAt(), payload.expiresAt)

  // 再次调用不会重放已清除的一次性码。
  const again = await client.bootstrapFromLocation()
  assert.equal(again, false)
  assert.equal(calls.length, 1)
})

test('bootstrap 失败清空 token，不自动重试；空授权码在清理后本地直接拒绝', async () => {
  let count = 0
  const { client } = makeClient(
    () => {
      count += 1
      return jsonResponse({ error: { code: 'LOCAL_AUTH_REQUIRED', message: '授权入口无效或已过期。', action: 'none' } }, 401)
    },
    { location: { hash: '#bootstrap=expired-code-0123456789', pathname: '/', search: '', href: 'http://127.0.0.1:43210/#bootstrap=expired-code-0123456789' } },
  )
  await assert.rejects(client.bootstrapFromLocation(), (error) => {
    assert.ok(error instanceof LocalApiError)
    assert.equal(error.failure.code, 'LOCAL_AUTH_REQUIRED')
    assert.equal(error.status, 401)
    return true
  })
  assert.equal(count, 1)
  assert.equal(client.hasToken(), false)
  await assert.rejects(client.getStatus(), (error) => error instanceof LocalApiError && error.failure.code === 'LOCAL_AUTH_REQUIRED')

  const historyCalls = []
  const empty = makeClient(
    () => jsonResponse({}, 500),
    {
      location: { hash: '#bootstrap=&deep=2', pathname: '/workbench/control', search: '', href: 'http://127.0.0.1:43210/workbench/control#bootstrap=&deep=2' },
      history: { replaceState: (...args) => historyCalls.push(args) },
    },
  )
  await assert.rejects(empty.client.bootstrapFromLocation(), (error) => error instanceof LocalApiError && error.failure.code === 'LOCAL_AUTH_REQUIRED')
  assert.equal(empty.calls.length, 0)
  assert.equal(historyCalls[0][2], '/workbench/control#deep=2')
})

test('已授权请求带 Bearer，业务方法路径/正文/校验严格符合 shared 契约', async () => {
  const { client, calls } = makeClient((call) => {
    if (call.url === '/local/v1/bootstrap') return jsonResponse(bootstrapBody())
    if (call.url === '/local/v1/status') return jsonResponse(makeStatus({ currentConversationId: IDS.c1 }))
    if (call.url === '/local/v1/conversations' && call.method === 'POST') {
      return jsonResponse({ conversationId: IDS.c1 }, 201)
    }
    if (call.url === `/local/v1/conversations/${IDS.c1}/turns`) {
      return jsonResponse(makeReceipt({ state: 'accepted' }), 202)
    }
    if (call.url === `/local/v1/conversations/${IDS.c1}`) {
      return jsonResponse({ ...makeSnapshot(IDS.c1), latestRun: { ...makeReceipt({ state: 'running' }) } })
    }
    if (call.url === `/local/v1/runs/${IDS.r1}/stop`) {
      return jsonResponse(makeReceipt({ state: 'stopping' }), 202)
    }
    if (call.url === '/local/v1/events-ticket') {
      return jsonResponse({ ticket: 'ticket-0123456789abcdef', expiresAt: new Date().toISOString() })
    }
    throw new Error(`unexpected ${call.method} ${call.url}`)
  })
  await client.bootstrapFromLocation()

  const status = await client.getStatus()
  assert.equal(status.state, 'ready')
  assert.equal(status.provider, 'openai-codex')
  assert.equal(status.currentConversationId, IDS.c1)

  const created = await client.createConversation(IDS.q1)
  assert.equal(created.conversationId, IDS.c1)
  const receipt = await client.submitTurn(IDS.c1, { requestId: IDS.q1, text: '你好\n世界' })
  assert.equal(receipt.runId, IDS.r1)
  const snapshot = await client.getSnapshot(IDS.c1)
  assert.equal(snapshot.latestRun.state, 'running')
  const stopping = await client.stopRun(IDS.r1)
  assert.equal(stopping.state, 'stopping')
  const ticket = await client.createEventTicket(IDS.c1)
  assert.match(ticket.ticket, /^ticket-/)

  // 除 bootstrap 外的每个请求都使用相对 /local/v1 前缀 + Bearer，且没有额外控制字段。
  for (const call of calls) {
    assert.ok(call.url.startsWith('/local/v1/'))
  }
  for (const call of calls.slice(1)) {
    assert.equal(call.headers.Authorization, 'Bearer access-token-1234567890abcdef')
  }
  assert.deepEqual(calls.find((c) => c.url.endsWith('/turns')).body, { requestId: IDS.q1, text: '你好\n世界' })
  assert.deepEqual(calls.find((c) => c.url.endsWith('/stop')).body, {})
  assert.deepEqual(calls.find((c) => c.url === '/local/v1/conversations').body, { requestId: IDS.q1 })
  assert.deepEqual(calls.find((c) => c.url === '/local/v1/events-ticket').body, { conversationId: IDS.c1 })
})

test('错误响应按 FailureSchema 透出白名单文案；未知/非法响应不泄露原始数据', async () => {
  let mode = 'busy'
  const { client } = makeClient((call) => {
    if (call.url === '/local/v1/bootstrap') return jsonResponse(bootstrapBody())
    if (mode === 'busy') {
      return jsonResponse({ error: { code: 'BUSY', message: '当前会话有正在生成的回复。', action: 'wait' } }, 409)
    }
    if (mode === 'quota') {
      return jsonResponse({ error: { code: 'QUOTA_EXHAUSTED', message: '订阅额度可能不足。', action: 'setup' } }, 429)
    }
    if (mode === 'invalid') {
      return jsonResponse({ status: 'ready', extra: '不该被接受', stack: 'internal-secret-stack' })
    }
    if (mode === 'weird-error') {
      return jsonResponse({ error: { code: 'SOME_PRIVATE_CODE', message: 'secret raw detail', action: 'wait' } }, 500)
    }
    if (mode === 'text') {
      return { ok: true, status: 200, async text() { return 'not-json-secret' } }
    }
    return jsonResponse({})
  })
  await client.bootstrapFromLocation()

  await assert.rejects(client.createConversation(IDS.q2), (error) => {
    assert.ok(error instanceof LocalApiError)
    assert.equal(error.kind, 'http')
    assert.equal(error.status, 409)
    assert.deepEqual(error.failure, { code: 'BUSY', message: '当前会话有正在生成的回复。', action: 'wait' })
    return true
  })

  mode = 'quota'
  await assert.rejects(client.submitTurn(IDS.c1, { requestId: IDS.q1, text: 'x' }), (error) => {
    assert.equal(error.failure.code, 'QUOTA_EXHAUSTED')
    assert.equal(error.failure.action, 'setup')
    return true
  })

  mode = 'invalid'
  await assert.rejects(client.getStatus(), (error) => {
    assert.ok(error instanceof LocalApiError)
    assert.equal(error.kind, 'invalid-response')
    assert.equal(error.failure.code, 'INTERNAL_ERROR')
    assert.equal(error.failure.action, 'reconnect')
    assert.ok(!error.message.includes('internal-secret-stack'))
    return true
  })

  mode = 'weird-error'
  await assert.rejects(client.getStatus(), (error) => {
    assert.equal(error.kind, 'http')
    assert.equal(error.status, 500)
    assert.equal(error.failure.code, 'INTERNAL_ERROR')
    assert.ok(!error.failure.message.includes('secret raw detail'))
    return true
  })

  mode = 'text'
  await assert.rejects(client.getStatus(), (error) => {
    assert.equal(error.kind, 'invalid-response')
    assert.ok(!error.message.includes('not-json-secret'))
    return true
  })
})

test('401 清除内存 token，下一次调用在发请求前拒绝；网络失败归为 transport 不确定错误', async () => {
  let mode = 'ok'
  const { client, calls } = makeClient((call) => {
    if (call.url === '/local/v1/bootstrap') return jsonResponse(bootstrapBody())
    if (mode === 'ok') return jsonResponse(makeStatus())
    if (mode === 'unauthorized') {
      return jsonResponse({ error: { code: 'LOCAL_AUTH_REQUIRED', message: '本地授权已失效。', action: 'none' } }, 401)
    }
    throw new TypeError('raw socket error containing secret host path')
  })
  await client.bootstrapFromLocation()
  await client.getStatus()
  const before = calls.length

  mode = 'unauthorized'
  await assert.rejects(client.getStatus(), (error) => error instanceof LocalApiError && error.failure.code === 'LOCAL_AUTH_REQUIRED')
  assert.equal(client.hasToken(), false)
  const afterUnauthorized = calls.length
  await assert.rejects(client.getStatus(), (error) => error instanceof LocalApiError && error.failure.code === 'LOCAL_AUTH_REQUIRED')
  assert.equal(calls.length, afterUnauthorized, '无 token 时不应再发网络请求')

  // 重新授权后可继续；模拟网络中断 -> transport 且不透传原始错误文本。
  mode = 'ok'
  await client.bootstrap('another-one-time-code-0123456789')
  mode = 'throw'
  await assert.rejects(client.submitTurn(IDS.c1, { requestId: IDS.q1, text: '问题' }), (error) => {
    assert.ok(error instanceof LocalApiError)
    assert.equal(error.kind, 'transport')
    assert.equal(error.uncertain, true)
    assert.equal(error.failure.code, 'RUNTIME_FAILED')
    assert.ok(!error.failure.message.includes('secret host path'))
    return true
  })
  assert.ok(calls.length > before)
})

test('客户端在发请求前拒绝空白/超限/非法 UUID，不把控制字段带给服务', async () => {
  const { client, calls } = makeClient((call) => {
    if (call.url === '/local/v1/bootstrap') return jsonResponse(bootstrapBody())
    return jsonResponse(makeStatus())
  })
  await client.bootstrapFromLocation()
  const baseline = calls.length

  await assert.rejects(client.submitTurn(IDS.c1, { requestId: IDS.q1, text: '   ' }), (error) => {
    assert.equal(error.failure.code, 'INVALID_INPUT')
    return true
  })
  const tooLarge = '字'.repeat(12001)
  await assert.rejects(client.submitTurn(IDS.c1, { requestId: IDS.q1, text: tooLarge }), (error) => {
    assert.equal(error.failure.code, 'INPUT_TOO_LARGE')
    assert.equal(error.kind, 'local')
    return true
  })
  await assert.rejects(client.submitTurn(IDS.c1, { requestId: 'not-a-uuid', text: '你好' }), (error) => {
    assert.equal(error.failure.code, 'INVALID_INPUT')
    return true
  })
  await assert.rejects(client.createConversation('not-a-uuid'), (error) => error.failure.code === 'INVALID_INPUT')
  await assert.rejects(client.createEventTicket('not-a-uuid'), (error) => error.failure.code === 'INVALID_INPUT')
  assert.equal(calls.length, baseline, '本地校验失败不应发出网络请求')
})

test('WS 地址由同源 http/https 推导为 ws/wss，无 location 时返回 null', async () => {
  const { client } = makeClient(() => jsonResponse({}), {})
  assert.equal(client.getEventsUrl(), 'ws://127.0.0.1:43210/local/v1/events')

  const secure = new LocalWorkbenchClient({
    location: { hash: '', pathname: '/', search: '', href: 'https://127.0.0.1:52000/workbench/control' },
  })
  assert.equal(secure.getEventsUrl(), 'wss://127.0.0.1:52000/local/v1/events')

  const none = new LocalWorkbenchClient({ location: null })
  assert.equal(none.getEventsUrl(), null)
  assert.equal(await none.bootstrapFromLocation(), false)
})

test('启动交换去重：首次交换未完成时重复进入等待同一 Bootstrap 请求，不重复消费授权码', async () => {
  let bootstrapCalls = 0
  let resolveBootstrap
  const historyCalls = []
  const loc = {
    hash: '#bootstrap=one-time-0123456789',
    pathname: '/workbench/control',
    search: '',
    href: 'http://127.0.0.1:43210/workbench/control#bootstrap=one-time-0123456789',
  }
  const client = new LocalWorkbenchClient({
    fetch: async (url) => {
      bootstrapCalls += 1
      await new Promise((resolve) => {
        resolveBootstrap = resolve
      })
      return jsonResponse(bootstrapBody())
    },
    location: loc,
    history: {
      replaceState: (...args) => {
        historyCalls.push(args)
        const url = String(args[2] ?? '')
        const hashIndex = url.indexOf('#')
        loc.hash = hashIndex >= 0 ? url.slice(hashIndex) : ''
      },
    },
  })
  const first = client.bootstrapFromLocation()
  const second = client.bootstrapFromLocation()
  await Promise.resolve()
  assert.equal(historyCalls.length, 1)
  resolveBootstrap()
  const results = await Promise.all([first, second])
  assert.deepEqual(results, [true, true])
  assert.equal(bootstrapCalls, 1)
  assert.equal(client.hasToken(), true)
})
