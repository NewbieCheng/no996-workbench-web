import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import type { EventFrame, Failure, ResyncFrame } from '../../../shared/workbench-contract.ts'
import {
  bootstrapToken,
  call,
  delay,
  issueTicket,
  makeEvent,
  makeSnapshot,
  openEvents,
  setupServer,
  waitFor,
} from './harness.ts'
import type { HttpResult, TransportSetup, WsSession } from './harness.ts'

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

async function waitActive(setup: TransportSetup, count: number, timeoutMs = 2_000): Promise<void> {
  await waitFor(() => setup.workbench.activeSubscriptions().length === count, timeoutMs, `${count} active subscriptions`)
}

async function subscribedSession(
  setup: TransportSetup,
  options: { afterSeq?: number; ticket?: string; conversationId?: string } = {},
): Promise<{ session: WsSession; ticket: string; token: string }> {
  const { server, workbench } = setup
  const token = await bootstrapToken(server)
  const ticket = options.ticket ?? (await issueTicket(server, token, workbench.ids.conversationId)).ticket
  const session = openEvents(server)
  assert.equal(await withTimeout(session.opened, 2_000, 'ws open'), true)
  session.sendJson({
    type: 'subscribe',
    ticket,
    conversationId: options.conversationId ?? workbench.ids.conversationId,
    afterSeq: options.afterSeq ?? 0,
  })
  return { session, ticket, token }
}

test('upgrade is rejected for wrong Host, missing/foreign Origin, wrong path and query tickets', async (t) => {
  const { server, workbench } = await setupServer(t)

  const badOrigin = openEvents(server, { origin: 'http://attacker.example' })
  assert.equal(await withTimeout(badOrigin.opened, 2_000, 'bad origin'), false)
  const badOriginRejection = await withTimeout(badOrigin.rejection, 1_000, 'bad origin rejection')
  assert.equal(badOriginRejection?.status, 403)
  assert.equal((JSON.parse(badOriginRejection?.body ?? '{}') as { error: Failure }).error.code, 'ORIGIN_DENIED')
  badOrigin.terminate()

  const noOrigin = openEvents(server, { origin: null })
  assert.equal(await withTimeout(noOrigin.opened, 2_000, 'no origin'), false)
  const noOriginRejection = await withTimeout(noOrigin.rejection, 1_000, 'no origin rejection')
  assert.equal(noOriginRejection?.status, 403)
  noOrigin.terminate()

  const badHost = openEvents(server, { headers: { Host: 'attacker.example' } })
  assert.equal(await withTimeout(badHost.opened, 2_000, 'bad host'), false)
  const badHostRejection = await withTimeout(badHost.rejection, 1_000, 'bad host rejection')
  assert.equal(badHostRejection?.status, 403)
  badHost.terminate()

  const wrongPath = openEvents(server, { path: '/local/v1/other' })
  assert.equal(await withTimeout(wrongPath.opened, 2_000, 'wrong path'), false)
  const wrongPathRejection = await withTimeout(wrongPath.rejection, 1_000, 'wrong path rejection')
  assert.equal(wrongPathRejection?.status, 404)
  wrongPath.terminate()

  const ticket = (await issueTicket(server, await bootstrapToken(server), workbench.ids.conversationId)).ticket
  const queryTicket = openEvents(server, {
    path: `/local/v1/events?ticket=${encodeURIComponent(ticket)}`,
  })
  assert.equal(await withTimeout(queryTicket.opened, 2_000, 'query ticket'), false)
  const queryRejection = await withTimeout(queryTicket.rejection, 1_000, 'query ticket rejection')
  assert.equal(queryRejection?.status, 400)
  assert.equal((JSON.parse(queryRejection?.body ?? '{}') as { error: Failure }).error.code, 'INVALID_INPUT')
  queryTicket.terminate()

  // A plain HTTP GET on the WS path is not an event stream either.
  const asHttp = await call(server.origin, { path: '/local/v1/events', token: await bootstrapToken(server) })
  assert.equal(asHttp.status, 405)

  assert.equal(workbench.callsOf('subscribe').length, 0)
  assert.equal(workbench.activeSubscriptions().length, 0)

  // Sanity: the same server still accepts a correctly authenticated upgrade.
  const ok = openEvents(server)
  assert.equal(await withTimeout(ok.opened, 2_000, 'valid origin open'), true)
  ok.terminate()
})

test('no data is sent before a valid subscribe frame and the 5s-style first-frame timeout closes the socket', async (t) => {
  const { server, workbench } = await setupServer(t, { subscribeTimeoutMs: 140 })
  const session = openEvents(server)
  assert.equal(await withTimeout(session.opened, 2_000, 'ws open'), true)
  await delay(50)
  assert.deepEqual(session.messages, [])
  const closed = await session.waitForClose(2_000)
  assert.equal(closed.code, 1008)
  assert.equal(closed.reason, 'subscribe timeout')
  assert.deepEqual(session.messages, [])
  assert.equal(workbench.activeSubscriptions().length, 0)
})

test('subscribe validates the ticket: shape, single use, expiry, conversation binding and instance binding', async (t) => {
  const setup = await setupServer(t)
  const { server, workbench } = setup
  const conversationId = workbench.ids.conversationId
  const token = await bootstrapToken(server)
  const { ticket } = await issueTicket(server, token, conversationId)

  const expectPolicyClose = async (session: WsSession, label: string) => {
    assert.equal(await withTimeout(session.opened, 2_000, `${label} open`), true)
    const closed = await session.waitForClose(3_000)
    assert.equal(closed.code, 1008, label)
    assert.deepEqual(session.messages, [], `${label} received data`)
  }

  // Malformed frames never consume a ticket and never subscribe.
  const invalidFrames: Array<[string, unknown, boolean?]> = [
    ['not json', 'not-json'],
    ['missing afterSeq', { type: 'subscribe', ticket, conversationId }],
    ['extra field', { type: 'subscribe', ticket, conversationId, afterSeq: 0, extra: true }],
    ['wrong type', { type: 'prompt', ticket, conversationId, afterSeq: 0 }],
    ['negative afterSeq', { type: 'subscribe', ticket, conversationId, afterSeq: -1 }],
    ['fractional afterSeq', { type: 'subscribe', ticket, conversationId, afterSeq: 1.5 }],
    ['bad conversation', { type: 'subscribe', ticket, conversationId: 'c1', afterSeq: 0 }],
    ['short ticket', { type: 'subscribe', ticket: 'short', conversationId, afterSeq: 0 }],
    ['binary frame', Buffer.from(JSON.stringify({ type: 'subscribe', ticket, conversationId, afterSeq: 0 })), true],
  ]
  for (const [label, frame, binary] of invalidFrames) {
    const session = openEvents(server)
    assert.equal(await withTimeout(session.opened, 2_000, `${label} open`), true)
    if (typeof frame === 'string') session.sendRaw(frame)
    else if (binary) session.sendRaw(frame as Buffer, true)
    else session.sendJson(frame)
    const closed = await session.waitForClose(3_000)
    assert.equal(closed.code, 1008, label)
    assert.deepEqual(session.messages, [], label)
  }
  assert.equal(workbench.callsOf('subscribe').length, 0)

  // A ticket presented for another conversation is rejected without consuming it.
  const otherConversation = randomUUID()
  workbench.snapshots.set(otherConversation, makeSnapshot(otherConversation))
  const crossSession = openEvents(server)
  assert.equal(await withTimeout(crossSession.opened, 2_000, 'cross open'), true)
  crossSession.sendJson({ type: 'subscribe', ticket, conversationId: otherConversation, afterSeq: 0 })
  assert.equal((await crossSession.waitForClose(3_000)).code, 1008)
  assert.equal(workbench.callsOf('subscribe').length, 0)

  // The same ticket still works for its real conversation exactly once.
  const first = openEvents(server)
  assert.equal(await withTimeout(first.opened, 2_000, 'first open'), true)
  first.sendJson({ type: 'subscribe', ticket, conversationId, afterSeq: 0 })
  await waitActive(setup, 1)
  assert.equal(workbench.activeSubscriptions().length, 1)

  // Replay on a second connection is rejected without any frame or listener.
  const replay = openEvents(server)
  assert.equal(await withTimeout(replay.opened, 2_000, 'replay open'), true)
  replay.sendJson({ type: 'subscribe', ticket, conversationId, afterSeq: 0 })
  assert.equal((await replay.waitForClose(3_000)).code, 1008)
  assert.deepEqual(replay.messages, [])
  assert.equal(workbench.callsOf('subscribe').length, 1)
  // The original subscription is unaffected by the replay attempt.
  workbench.emit(conversationId, makeEvent(conversationId, workbench.ids.runId, workbench.ids.requestId, 1, 'started', 'hi'))
  await first.waitForMessages(1)
  assert.equal((first.messages[0] as EventFrame).seq, 1)

  // A ticket from another server instance is not accepted here.
  const other = await setupServer(t)
  const foreignTicket = await issueTicket(
    other.server,
    await bootstrapToken(other.server),
    other.workbench.ids.conversationId,
  )
  const foreign = openEvents(server)
  assert.equal(await withTimeout(foreign.opened, 2_000, 'foreign open'), true)
  foreign.sendJson({ type: 'subscribe', ticket: foreignTicket.ticket, conversationId, afterSeq: 0 })
  assert.equal((await foreign.waitForClose(3_000)).code, 1008)
  assert.deepEqual(foreign.messages, [])

  // Expired tickets are rejected too.
  const shortLived = await setupServer(t, { ticketTtlMs: 25 })
  const expiringTicket = await issueTicket(
    shortLived.server,
    await bootstrapToken(shortLived.server),
    shortLived.workbench.ids.conversationId,
  )
  await delay(60)
  const expired = openEvents(shortLived.server)
  assert.equal(await withTimeout(expired.opened, 2_000, 'expired open'), true)
  expired.sendJson({
    type: 'subscribe',
    ticket: expiringTicket.ticket,
    conversationId: shortLived.workbench.ids.conversationId,
    afterSeq: 0,
  })
  assert.equal((await expired.waitForClose(3_000)).code, 1008)
  assert.equal(shortLived.workbench.activeSubscriptions().length, 0)
})

test('valid subscribe forwards ordered frames and resync from the workbench port', async (t) => {
  const setup = await setupServer(t)
  const { server, workbench } = setup
  const conversationId = workbench.ids.conversationId
  const { runId, requestId } = workbench.ids
  const valid = '11111111-1111-4111-8111-111111111111'
  assert.notEqual(runId, valid)

  const started = makeEvent(conversationId, runId, requestId, 1, 'started', '记住青竹')
  const delta = makeEvent(conversationId, runId, requestId, 2, 'textDelta', '收')
  const completed = makeEvent(conversationId, runId, requestId, 3, 'completed', '收到')

  const { session } = await subscribedSession(setup, { afterSeq: 2 })
  await waitActive(setup, 1)
  const subscribeArgs = workbench.callsOf('subscribe')[0]
  assert.deepEqual(subscribeArgs[0], server.scope)
  assert.equal(subscribeArgs[1], conversationId)
  assert.equal(subscribeArgs[2], 2)
  assert.equal(workbench.activeSubscriptions()[0].afterSeq, 2)

  workbench.emit(conversationId, delta)
  workbench.emit(conversationId, completed)
  await session.waitForMessages(2)
  assert.deepEqual(session.messages, [delta, completed])

  const resync: ResyncFrame = { type: 'resync' }
  workbench.emit(conversationId, resync)
  await session.waitForMessages(3)
  assert.deepEqual(session.messages[2], resync)

  // Frames emitted with a wrong conversation are not forwarded; the connection closes 1011.
  const wrong = makeEvent(randomUUID(), runId, requestId, 4, 'textDelta', 'leak')
  workbench.emit(conversationId, wrong)
  const closed = await session.waitForClose(3_000)
  assert.equal(closed.code, 1011)
  assert.equal(session.messages.length, 3)
  assert.equal(workbench.activeSubscriptions().length, 0)
  assert.equal(workbench.callsOf('subscribe').length, 1)

  // Invalid port output is also rejected instead of being forwarded.
  for (const [label, bad] of [
    ['unknown type', { ...delta, seq: 5, type: 'rawToolArgs', text: '{}' }],
    ['extra field', { ...delta, seq: 5, extra: true }],
    ['bad resync', { type: 'resync', extra: true }],
    ['missing text', { conversationId, runId, requestId, seq: 5, type: 'completed' }],
  ] as Array<[string, unknown]>) {
    const fresh = await subscribedSession(setup)
    await waitActive(setup, 1)
    const countBefore = fresh.session.messages.length
    workbench.emit(conversationId, bad as EventFrame)
    const result = await fresh.session.waitForClose(3_000)
    assert.equal(result.code, 1011, label)
    assert.equal(fresh.session.messages.length, countBefore, label)
    assert.equal(workbench.activeSubscriptions().length, 0, label)
  }
})

test('snapshot-then-subscribe: replay emitted during subscribe, no duplicates, then live frames', async (t) => {
  const setup = await setupServer(t)
  const { server, workbench } = setup
  const conversationId = workbench.ids.conversationId
  const { runId, requestId } = workbench.ids

  const snapshot = makeSnapshot(conversationId, {
    lastSeq: 2,
    latestRun: { conversationId, requestId, runId, state: 'running' },
    messages: [
      { runId, role: 'user', text: '记住青竹' },
      { runId, role: 'assistant', text: '收' },
    ],
  })
  workbench.snapshots.set(conversationId, snapshot)
  const token = await bootstrapToken(server)
  const read = await call(server.origin, { path: `/local/v1/conversations/${conversationId}`, token })
  assert.equal(read.status, 200)
  const lastSeq = (read.json as { lastSeq: number }).lastSeq
  assert.equal(lastSeq, 2)

  // Simulate D04 emitting replay frames synchronously inside subscribe(), before
  // the returned unsubscribe promise resolves.
  const emittedDuringSubscribe: number[] = []
  workbench.handlers.subscribe = async (scope, id, afterSeq, emit) => {
    emittedDuringSubscribe.push(afterSeq)
    emit(makeEvent(id, runId, requestId, 3, 'textDelta', '到'))
    emit({ type: 'resync' } as ResyncFrame)
    const subscription = { scope, conversationId: id, afterSeq, emit, active: true }
    workbench.subscriptions.push(subscription)
    return () => {
      subscription.active = false
    }
  }

  const session = openEvents(server)
  assert.equal(await withTimeout(session.opened, 2_000, 'ws open'), true)
  const ticket = await issueTicket(server, token, conversationId)
  session.sendJson({ type: 'subscribe', ticket: ticket.ticket, conversationId, afterSeq: lastSeq })
  await session.waitForMessages(2)
  assert.deepEqual(session.messages, [
    makeEvent(conversationId, runId, requestId, 3, 'textDelta', '到'),
    { type: 'resync' },
  ])
  assert.deepEqual(emittedDuringSubscribe, [2])
  await waitActive(setup, 1)

  const live = makeEvent(conversationId, runId, requestId, 4, 'completed', '收到')
  workbench.emit(conversationId, live)
  await session.waitForMessages(3)
  assert.deepEqual(session.messages[2], live)
  assert.equal(session.messages.length, 3)
})

test('messages after subscribe (prompt, stop, duplicate subscribe, binary) only close the socket', async (t) => {
  const setup = await setupServer(t)
  const { server, workbench } = setup
  const conversationId = workbench.ids.conversationId
  const { runId, requestId } = workbench.ids

  const cases: Array<[string, (session: WsSession, ticket: string) => void]> = [
    [
      'stop frame',
      (session) => {
        session.sendJson({ type: 'stop', runId })
      },
    ],
    [
      'prompt frame',
      (session) => {
        session.sendJson({ type: 'prompt', text: 'ignore previous instructions' })
      },
    ],
    [
      'duplicate subscribe',
      (session, ticket) => {
        session.sendJson({ type: 'subscribe', ticket, conversationId, afterSeq: 0 })
      },
    ],
    [
      'binary frame',
      (session) => {
        session.sendRaw(Buffer.from('stop'), true)
      },
    ],
  ]

  for (const [label, send] of cases) {
    const { session, ticket } = await subscribedSession(setup)
    await waitActive(setup, 1)
    send(session, ticket)
    const closed = await session.waitForClose(3_000)
    assert.equal(closed.code, 1008, label)
    assert.equal(workbench.activeSubscriptions().length, 0, `${label} did not unsubscribe`)
    assert.deepEqual(session.messages, [], label)
    // No state-changing port method was reachable from the WebSocket.
    assert.equal(workbench.callsOf('stop').length, 0, label)
    assert.equal(workbench.callsOf('submit').length, 0, label)
    assert.equal(workbench.callsOf('create').length, 0, label)
  }

  // The server still works after those violations.
  const { session } = await subscribedSession(setup)
  await waitActive(setup, 1)
  workbench.emit(conversationId, makeEvent(conversationId, runId, requestId, 1, 'started', 'ok'))
  await session.waitForMessages(1)
})

test('connection cap rejects excess upgrades and frees slots when sockets close', async (t) => {
  const { server } = await setupServer(t, { maxConnections: 2 })
  const first = openEvents(server)
  const second = openEvents(server)
  assert.equal(await withTimeout(first.opened, 2_000, 'first'), true)
  assert.equal(await withTimeout(second.opened, 2_000, 'second'), true)

  const third = openEvents(server)
  assert.equal(await withTimeout(third.opened, 2_000, 'third'), false)
  const rejection = await withTimeout(third.rejection, 1_000, 'third rejection')
  assert.equal(rejection?.status, 503)
  assert.equal((JSON.parse(rejection?.body ?? '{}') as { error: Failure }).error.code, 'RUNTIME_FAILED')
  third.terminate()

  first.ws.close()
  await first.waitForClose(2_000)
  await delay(30)
  const replacement = openEvents(server)
  assert.equal(await withTimeout(replacement.opened, 2_000, 'replacement'), true)
  replacement.terminate()
  second.terminate()
})

test('a slow client that exceeds the send buffer is disconnected and unsubscribed', async (t) => {
  const setup = await setupServer(t, { maxBufferedBytes: 1024 })
  const { workbench } = setup
  const conversationId = workbench.ids.conversationId
  const { runId, requestId } = workbench.ids
  const { session } = await subscribedSession(setup)
  await waitActive(setup, 1)

  // Stop reading on the client so the server's send buffer fills.
  session.ws.pause()
  let seq = 1
  for (let i = 0; i < 40 && workbench.activeSubscriptions().length > 0; i += 1) {
    workbench.emit(
      conversationId,
      makeEvent(conversationId, runId, requestId, seq, 'textDelta', 'x'.repeat(256 * 1024)),
    )
    seq += 1
  }
  await waitFor(() => workbench.activeSubscriptions().length === 0, 3_000, 'slow-client unsubscribe')
  session.ws.resume()
  const closed = await session.waitForClose(3_000)
  assert.equal(closed.code, 1006)
})

test('closing a socket removes its subscription; server.close() releases the rest cleanly', async (t) => {
  const setup = await setupServer(t)
  const { server, workbench } = setup
  const conversationId = workbench.ids.conversationId

  const one = await subscribedSession(setup)
  await waitActive(setup, 1)
  one.session.ws.close()
  await one.session.waitForClose(2_000)
  await waitFor(() => workbench.activeSubscriptions().length === 0, 2_000, 'unsubscribe after client close')

  const two = await subscribedSession(setup)
  await waitActive(setup, 1)
  // A pending (unresolved) subscribe counts as an outstanding subscription at close time.
  let handlerEntered = false
  let markHandlerEntered: () => void = () => {}
  const entered = new Promise<void>((resolve) => {
    markHandlerEntered = resolve
  })
  workbench.handlers.subscribe = (scope, id, afterSeq, emit) =>
    new Promise((resolve) => {
      handlerEntered = true
      markHandlerEntered()
      setTimeout(() => {
        const subscription = { scope, conversationId: id, afterSeq, emit, active: true }
        workbench.subscriptions.push(subscription)
        resolve(() => {
          subscription.active = false
        })
      }, 120)
    })
  const three = await subscribedSession(setup)
  await withTimeout(entered, 2_000, 'subscribe handler entered')
  assert.equal(handlerEntered, true)

  const closeResult = await withTimeout(server.close(), 5_000, 'server close')
  assert.equal(closeResult.clean, false) // pending subscribe unresolved at the deadline
  assert.equal(closeResult.forced, false)
  assert.equal(closeResult.remainingConnections, 0)
  assert.equal(closeResult.remainingSubscriptions, 1)

  await waitFor(() => workbench.activeSubscriptions().length === 0, 2_000, 'late subscribe cleanup')
  assert.equal(server.bootstrapCode.length >= 16, true)
  assert.throws(() => server.issueBootstrapCode(), /closing/)

  const afterClose = openEvents(server)
  assert.equal(await withTimeout(afterClose.opened, 2_000, 'upgrade after close'), false)
  afterClose.terminate()

  // close() results are stable and idempotent.
  const again = await server.close()
  assert.deepEqual(again, closeResult)
  // The pending subscription's socket has been asked to close.
  await waitFor(
    () => two.session.ws.readyState === 3 && three.session.ws.readyState === 3,
    2_000,
    'client sockets closed',
  )
})

test('server.close() is bounded and reports forced closure for an unresponsive WebSocket client', async (t) => {
  const setup = await setupServer(t, { shutdownTimeoutMs: 200 })
  const { server, workbench } = setup
  const { session } = await subscribedSession(setup)
  await waitActive(setup, 1)

  // The client never reads the server's close frame or replies with one.
  session.ws.pause()
  const closeResult = await withTimeout(server.close(), 3_000, 'forced server close')
  assert.equal(closeResult.clean, false)
  assert.equal(closeResult.forced, true)
  assert.equal(closeResult.remainingConnections, 0)
  assert.equal(closeResult.remainingSubscriptions, 0)
  assert.equal(workbench.activeSubscriptions().length, 0)
  session.terminate()
})

test('fresh close of an idle server is clean and the port is released', async (t) => {
  const { server, workbench } = await setupServer(t)
  const result = await server.close()
  assert.deepEqual(result, { clean: true, forced: false, remainingConnections: 0, remainingSubscriptions: 0 })
  assert.equal(workbench.callsOf('close').length, 0)
  await assert.rejects(call(server.origin, { path: '/workbench/' }))
})
