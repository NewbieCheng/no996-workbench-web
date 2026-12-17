import test from 'node:test'
import assert from 'node:assert/strict'
import { connect, type Socket } from 'node:net'
import {
  createAssistantStreamBridge,
  parseAssistantStreamEvent,
  readHelloToken,
  tokensMatch,
  type AssistantStreamProtocolError,
  type AssistantStreamWireEvent,
} from '../../../server/runtime/assistant-stream.ts'
import { FakePluginClient, parseStreamTarget, waitFor } from './fake-plugin.ts'

interface Recorder {
  events: AssistantStreamWireEvent[]
  authenticated: number
  disconnected: number
  errors: AssistantStreamProtocolError[]
}

async function setup() {
  const recorder: Recorder = { events: [], authenticated: 0, disconnected: 0, errors: [] }
  const bridge = await createAssistantStreamBridge({
    onEvent: (event) => recorder.events.push(event),
    onAuthenticated: () => {
      recorder.authenticated += 1
    },
    onDisconnect: () => {
      recorder.disconnected += 1
    },
    onProtocolError: (reason) => recorder.errors.push(reason),
  })
  return { bridge, recorder }
}

function rawSocket(url: string): Promise<Socket> {
  const { host, port } = parseStreamTarget(url)
  return new Promise((resolve, reject) => {
    const socket = connect({ host, port })
    socket.once('connect', () => resolve(socket))
    socket.once('error', reject)
  })
}

function socketClosed(socket: Socket): Promise<void> {
  if (socket.destroyed) return Promise.resolve()
  return new Promise((resolve) => socket.once('close', () => resolve()))
}

test('bridge authenticates with the temporary token and delivers normalized events only', async () => {
  const { bridge, recorder } = await setup()
  try {
    assert.equal(bridge.url.startsWith('tcp://127.0.0.1:'), true)
    assert.match(bridge.token, /^[0-9a-f]{64}$/)
    assert.equal(bridge.authenticated, false)

    const client = await FakePluginClient.connect({ url: bridge.url, token: bridge.token })
    await waitFor(() => bridge.authenticated, 2000, 'bridge authentication')
    assert.equal(recorder.authenticated, 1)

    client.start('root', 'root', { attemptId: 'a1', revision: 1, turn: 0, step: 0, extra: 'ignored' } as any)
    client.send({
      v: 1,
      type: 'chunk',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'a1',
      revision: 1,
      index: 0,
      text: '你',
      raw: { reasoning: 'secret', toolArgs: '{}', replay: true },
    })
    client.end('root', 'root', {
      attemptId: 'a1',
      revision: 1,
      index: 1,
      outcome: { kind: 'committed', eventType: 'assistant/message', seq: 99 } as any,
    })
    await waitFor(() => recorder.events.length === 3, 2000, 'three events')
    assert.deepEqual(recorder.events, [
      {
        type: 'start',
        sessionId: 'root',
        agentId: 'root',
        attemptId: 'a1',
        revision: 1,
        turn: 0,
        step: 0,
      },
      {
        type: 'chunk',
        sessionId: 'root',
        agentId: 'root',
        attemptId: 'a1',
        revision: 1,
        index: 0,
        text: '你',
      },
      {
        type: 'end',
        sessionId: 'root',
        agentId: 'root',
        attemptId: 'a1',
        revision: 1,
        index: 1,
        outcome: { kind: 'committed', eventType: 'assistant/message' },
      },
    ])
    assert.equal(JSON.stringify(recorder.events).includes('secret'), false)
    assert.equal(JSON.stringify(recorder.events).includes('reasoning'), false)

    await client.close()
    await waitFor(() => !bridge.authenticated && recorder.disconnected === 1, 2000, 'disconnect')
  } finally {
    await bridge.close()
    await bridge.close()
  }
  assert.equal(bridge.closed, true)
})

test('invalid hello, wrong token, and oversized hello are rejected without disconnecting a later valid client', async () => {
  const { bridge, recorder } = await setup()
  try {
    // Wrong token with a well-formed hello.
    const wrong = await rawSocket(bridge.url)
    const wrongClosed = socketClosed(wrong)
    wrong.write(`${JSON.stringify({ v: 1, type: 'hello', token: 'a'.repeat(64) })}\n`)
    await wrongClosed
    await waitFor(() => recorder.errors.includes('unauthorized'), 2000, 'unauthorized')
    assert.equal(bridge.authenticated, false)

    // Malformed hello JSON.
    const malformed = await rawSocket(bridge.url)
    const malformedClosed = socketClosed(malformed)
    malformed.write('not-json\n')
    await malformedClosed
    await waitFor(() => recorder.errors.includes('invalid_hello'), 2000, 'invalid hello')

    // Oversized hello line (bounded before JSON parsing).
    const oversized = await rawSocket(bridge.url)
    const oversizedClosed = socketClosed(oversized)
    oversized.write('x'.repeat(5000))
    await oversizedClosed
    await waitFor(() => recorder.errors.includes('oversized'), 2000, 'oversized hello')
    assert.equal(bridge.authenticated, false)

    // A valid client still authenticates after the rejected attempts.
    const client = await FakePluginClient.connect({ url: bridge.url, token: bridge.token })
    await waitFor(() => bridge.authenticated, 2000, 'auth after rejections')
    client.send({
      v: 1,
      type: 'chunk',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'a1',
      revision: 1,
      index: 0,
      text: 'ok',
    })
    await waitFor(() => recorder.events.length === 1, 2000, 'event after auth')
    await client.close()
    await waitFor(() => !bridge.authenticated, 2000, 'close after auth')
  } finally {
    await bridge.close()
  }
})

test('a second authenticated connection is rejected while the first stays live', async () => {
  const { bridge, recorder } = await setup()
  try {
    const first = await FakePluginClient.connect({ url: bridge.url, token: bridge.token })
    await waitFor(() => bridge.authenticated, 2000, 'first auth')
    const secondSocket = await rawSocket(bridge.url)
    const secondClosed = socketClosed(secondSocket)
    secondSocket.write(`${JSON.stringify({ v: 1, type: 'hello', token: bridge.token })}\n`)
    await secondClosed
    await waitFor(() => recorder.errors.includes('unauthorized'), 2000, 'second rejected')
    assert.equal(bridge.authenticated, true)
    assert.equal(recorder.authenticated, 1)

    first.start('root', 'root')
    await waitFor(() => recorder.events.length === 1, 2000, 'first remains live')
    assert.equal(recorder.events[0]!.type, 'start')
    await first.close()
    await waitFor(() => !bridge.authenticated, 2000, 'first disconnect')
  } finally {
    await bridge.close()
  }
})

test('malformed events after authentication close and degrade the connection', async () => {
  const { bridge, recorder } = await setup()
  try {
    const client = await FakePluginClient.connect({ url: bridge.url, token: bridge.token })
    await waitFor(() => bridge.authenticated, 2000, 'auth')
    client.sendRawLine('{broken')
    await client.waitClosed(2000)
    await waitFor(() => recorder.errors.includes('malformed'), 2000, 'malformed error')
    await waitFor(() => recorder.disconnected === 1 && !bridge.authenticated, 2000, 'degrade')
    assert.equal(recorder.events.length, 0)

    // Invalid schema is also a protocol violation, not an ignored message.
    const second = await FakePluginClient.connect({ url: bridge.url, token: bridge.token })
    await waitFor(() => bridge.authenticated, 2000, 'second auth')
    second.send({ v: 1, type: 'chunk', sessionId: 'root', agentId: 'root', attemptId: 'a', revision: 1, index: 0 })
    await second.waitClosed(2000)
    await waitFor(() => recorder.errors.filter((reason) => reason === 'malformed').length === 2, 2000, 'second malformed')
    assert.equal(recorder.disconnected, 2)
  } finally {
    await bridge.close()
  }
})

test('event parser accepts only the minimal protocol and strips unknown fields', () => {
  assert.equal(tokensMatch('abc', 'abc'), true)
  assert.equal(tokensMatch('abc', 'abd'), false)
  assert.equal(tokensMatch('abc', 'abcd'), false)
  assert.equal(tokensMatch(42, '42'), false)

  assert.equal(readHelloToken({ v: 1, type: 'hello', token: 't' }), 't')
  assert.equal(readHelloToken({ v: 2, type: 'hello', token: 't' }), undefined)
  assert.equal(readHelloToken({ v: 1, type: 'hello' }), undefined)

  const start = parseAssistantStreamEvent({
    v: 1,
    type: 'start',
    sessionId: 's',
    agentId: 'a',
    attemptId: 't',
    revision: 1,
    turn: 2,
    step: 3,
    rawEvent: { secret: true },
  })
  assert.deepEqual(start, {
    type: 'start',
    sessionId: 's',
    agentId: 'a',
    attemptId: 't',
    revision: 1,
    turn: 2,
    step: 3,
  })
  const chunk = parseAssistantStreamEvent({
    v: 1,
    type: 'chunk',
    sessionId: 's',
    agentId: 'a',
    attemptId: 't',
    revision: 1,
    index: 0,
    text: 'text',
    chunk: { type: 'reasoning-delta', text: 'leak' },
    reasoning: 'leak',
    toolArguments: '{"secret":1}',
    replayState: { secret: true },
  })
  assert.deepEqual(chunk, {
    type: 'chunk',
    sessionId: 's',
    agentId: 'a',
    attemptId: 't',
    revision: 1,
    index: 0,
    text: 'text',
  })
  assert.equal(JSON.stringify(chunk).includes('leak'), false)
  assert.equal(JSON.stringify(chunk).includes('secret'), false)

  const validEnd = parseAssistantStreamEvent({
    v: 1,
    type: 'end',
    sessionId: 's',
    agentId: 'a',
    attemptId: 't',
    revision: 1,
    index: 2,
    outcome: { kind: 'committed', eventType: 'assistant/attempt', seq: 7, raw: 'leak' },
  })
  assert.deepEqual(validEnd, {
    type: 'end',
    sessionId: 's',
    agentId: 'a',
    attemptId: 't',
    revision: 1,
    index: 2,
    outcome: { kind: 'committed', eventType: 'assistant/attempt' },
  })
  assert.deepEqual(
    parseAssistantStreamEvent({
      v: 1,
      type: 'end',
      sessionId: 's',
      agentId: 'a',
      attemptId: 't',
      revision: 1,
      index: 2,
      outcome: { kind: 'abandoned', text: 'leak' },
    }),
    {
      type: 'end',
      sessionId: 's',
      agentId: 'a',
      attemptId: 't',
      revision: 1,
      index: 2,
      outcome: { kind: 'abandoned' },
    },
  )

  const invalid: unknown[] = [
    null,
    'text',
    [],
    {},
    { v: 2, type: 'chunk', sessionId: 's', agentId: 'a', attemptId: 't', revision: 1, index: 0, text: 'x' },
    { v: 1, type: 'hello', token: 'x' },
    { v: 1, type: 'chunk', sessionId: '', agentId: 'a', attemptId: 't', revision: 1, index: 0, text: 'x' },
    { v: 1, type: 'chunk', sessionId: 's', agentId: 'a', attemptId: 't', revision: -1, index: 0, text: 'x' },
    { v: 1, type: 'chunk', sessionId: 's', agentId: 'a', attemptId: 't', revision: 1, index: 0, text: 123 },
    { v: 1, type: 'start', sessionId: 's', agentId: 'a', attemptId: 't', revision: 1, turn: -1, step: 0 },
    {
      v: 1,
      type: 'end',
      sessionId: 's',
      agentId: 'a',
      attemptId: 't',
      revision: 1,
      index: 0,
      outcome: { kind: 'committed', eventType: 'tool/result' },
    },
    { v: 1, type: 'raw', sessionId: 's', agentId: 'a' },
  ]
  for (const value of invalid) assert.equal(parseAssistantStreamEvent(value), null, JSON.stringify(value))
})
