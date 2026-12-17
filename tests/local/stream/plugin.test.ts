import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer, type Server, type Socket } from 'node:net'
import {
  apply,
  buildHello,
  buildWireFrame,
  readEndpoint,
  STREAM_TOKEN_ENV,
  STREAM_URL_ENV,
} from '../../../plugins/assistant-stream/index.js'
import { waitFor } from './fake-plugin.ts'

const AGENT = { id: 'root', session: { id: 'root' } }

test('endpoint parser only accepts configured loopback tcp endpoints with a bounded token', () => {
  assert.deepEqual(
    readEndpoint({
      [STREAM_URL_ENV]: 'tcp://127.0.0.1:34567',
      [STREAM_TOKEN_ENV]: 'a'.repeat(64),
    }),
    { host: '127.0.0.1', port: 34567, token: 'a'.repeat(64) },
  )
  assert.equal(
    readEndpoint({ [STREAM_URL_ENV]: 'tcp://[::1]:34567', [STREAM_TOKEN_ENV]: 'b'.repeat(64) })?.host,
    '::1',
  )
  assert.equal(
    readEndpoint({ [STREAM_URL_ENV]: 'tcp://localhost:34567', [STREAM_TOKEN_ENV]: 'c'.repeat(64) })?.host,
    '127.0.0.1',
  )
  assert.equal(readEndpoint({}), null)
  assert.equal(readEndpoint({ [STREAM_URL_ENV]: 'tcp://125.0.0.1:1', [STREAM_TOKEN_ENV]: 'x'.repeat(64) }), null)
  assert.equal(readEndpoint({ [STREAM_URL_ENV]: 'ws://127.0.0.1:1', [STREAM_TOKEN_ENV]: 'x'.repeat(64) }), null)
  assert.equal(readEndpoint({ [STREAM_URL_ENV]: 'tcp://127.0.0.1:0', [STREAM_TOKEN_ENV]: 'x'.repeat(64) }), null)
  assert.equal(readEndpoint({ [STREAM_URL_ENV]: 'tcp://127.0.0.1:1', [STREAM_TOKEN_ENV]: 'short' }), null)
  assert.equal(readEndpoint({ [STREAM_URL_ENV]: 'not a url', [STREAM_TOKEN_ENV]: 'x'.repeat(64) }), null)
  assert.deepEqual(buildHello('token'), { v: 1, type: 'hello', token: 'token' })
})

test('frame serialization forwards only text-delta and never reasoning, tools, replay, or raw chunks', () => {
  const start = buildWireFrame(AGENT, {
    type: 'start',
    attemptId: 'attempt-1',
    revision: 1,
    turn: 2,
    step: 3,
    rawEvent: 'must-not-leak',
  })
  assert.deepEqual(start, {
    v: 1,
    type: 'start',
    sessionId: 'root',
    agentId: 'root',
    attemptId: 'attempt-1',
    revision: 1,
    turn: 2,
    step: 3,
  })

  const delta = buildWireFrame(AGENT, {
    type: 'chunk',
    attemptId: 'attempt-1',
    revision: 1,
    index: 4,
    time: 123,
    chunk: {
      type: 'text-delta',
      index: 0,
      text: '正文',
      reasoning: 'must-not-leak',
      argumentsDelta: '{"must":"not-leak"}',
      replayState: { secret: true },
    },
  })
  assert.deepEqual(delta, {
    v: 1,
    type: 'chunk',
    sessionId: 'root',
    agentId: 'root',
    attemptId: 'attempt-1',
    revision: 1,
    index: 4,
    text: '正文',
  })
  assert.equal(JSON.stringify(delta).includes('must-not-leak'), false)

  const ignoredChunks = [
    { type: 'reasoning-delta', index: 0, text: 'hidden reasoning' },
    { type: 'tool-call-delta', index: 0, id: 'call-1', name: 'bash', argumentsDelta: '{"cmd":"secret"}' },
    { type: 'block-start', index: 0, blockType: 'text' },
    { type: 'block-end', index: 0, block: { type: 'text', text: 'block' } },
    { type: 'usage', usage: { inputTokens: 1 } },
    { type: 'finish', reason: 'stop', replayState: { secret: true } },
    { type: 'chunk', chunk: { type: 'text-delta', text: 'raw-format-must-not-leak' } },
  ]
  for (const chunk of ignoredChunks) {
    assert.equal(
      buildWireFrame(AGENT, {
        type: 'chunk',
        attemptId: 'attempt-1',
        revision: 1,
        index: 0,
        time: 1,
        chunk,
      }),
      null,
    )
  }
  assert.equal(
    buildWireFrame(AGENT, {
      type: 'chunk',
      attemptId: 'attempt-1',
      revision: 1,
      index: 0,
      time: 1,
      chunk: { type: 'text-delta', index: 0, text: '' },
    }),
    null,
  )

  assert.deepEqual(
    buildWireFrame(AGENT, {
      type: 'end',
      attemptId: 'attempt-1',
      revision: 1,
      index: 5,
      outcome: { kind: 'abandoned', raw: 'must-not-leak' },
    }),
    {
      v: 1,
      type: 'end',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'attempt-1',
      revision: 1,
      index: 5,
      outcome: { kind: 'abandoned' },
    },
  )
  assert.deepEqual(
    buildWireFrame(AGENT, {
      type: 'end',
      attemptId: 'attempt-1',
      revision: 1,
      index: 5,
      outcome: { kind: 'committed', eventType: 'assistant/attempt', seq: 99, raw: 'must-not-leak' },
    }),
    {
      v: 1,
      type: 'end',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'attempt-1',
      revision: 1,
      index: 5,
      outcome: { kind: 'committed', eventType: 'assistant/attempt' },
    },
  )

  const invalidFrames: Array<[unknown, unknown]> = [
    [AGENT, null],
    [AGENT, { type: 'unknown', attemptId: 'a', revision: 1 }],
    [AGENT, { type: 'start', attemptId: 'a', revision: -1, turn: 0, step: 0 }],
    [AGENT, { type: 'chunk', attemptId: 'a', revision: 1, index: -1, chunk: { type: 'text-delta', text: 'x' } }],
    [AGENT, { type: 'end', attemptId: 'a', revision: 1, index: 0, outcome: { kind: 'other' } }],
    [AGENT, { type: 'end', attemptId: 'a', revision: 1, index: 0, outcome: { kind: 'committed', eventType: 'tool/result' } }],
    [{ id: 'root' }, { type: 'start', attemptId: 'a', revision: 1, turn: 0, step: 0 }],
    [{ id: 'root', session: { id: 'root' } }, { type: 'start', attemptId: '', revision: 1, turn: 0, step: 0 }],
  ]
  for (const [agent, frame] of invalidFrames) assert.equal(buildWireFrame(agent, frame), null)
})

test('apply registers a global read-only listener, sends protocol frames over tcp, and never touches stdout', async () => {
  const lines: Array<Record<string, unknown>> = []
  const sockets: Socket[] = []
  const server: Server = createServer((socket) => {
    sockets.push(socket)
    socket.setEncoding('utf8')
    let buffer = ''
    socket.on('data', (chunk: string) => {
      buffer += chunk
      for (;;) {
        const newline = buffer.indexOf('\n')
        if (newline < 0) break
        const line = buffer.slice(0, newline)
        buffer = buffer.slice(newline + 1)
        try {
          lines.push(JSON.parse(line) as Record<string, unknown>)
        } catch {
          lines.push({ malformed: line })
        }
      }
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  assert.ok(address !== null && typeof address === 'object')
  const token = 'f'.repeat(64)
  const previousUrl = process.env[STREAM_URL_ENV]
  const previousToken = process.env[STREAM_TOKEN_ENV]
  process.env[STREAM_URL_ENV] = `tcp://127.0.0.1:${address.port}`
  process.env[STREAM_TOKEN_ENV] = token

  const listeners = new Map<string, { listener: (payload: unknown) => void; options: unknown }>()
  let cleanup: (() => void) | undefined
  let effectLabel: string | undefined
  const ctx = {
    on(event: string, listener: (payload: unknown) => void, options?: unknown) {
      listeners.set(event, { listener, options })
      return () => {
        listeners.delete(event)
      }
    },
    effect(factory: () => () => void, label?: string) {
      effectLabel = label
      cleanup = factory()
      return () => {}
    },
  }

  const originalStdoutWrite = process.stdout.write.bind(process.stdout)
  const withStdoutSpy = <T>(work: () => T): { result: T; writes: number } => {
    let writes = 0
    process.stdout.write = ((...args: Parameters<typeof process.stdout.write>) => {
      writes += 1
      return originalStdoutWrite(...args)
    }) as typeof process.stdout.write
    try {
      return { result: work(), writes }
    } finally {
      process.stdout.write = originalStdoutWrite
    }
  }
  try {
    const applied = withStdoutSpy(() => apply(ctx))
    assert.equal(applied.writes, 0, 'loading/connecting the plugin must not write stdout')
    await waitFor(() => lines.length >= 1, 2000, 'plugin hello')
    assert.deepEqual(lines[0], { v: 1, type: 'hello', token })
    assert.equal(listeners.size, 1)
    const registered = listeners.get('agent/assistant-stream')
    assert.ok(registered !== undefined)
    assert.deepEqual(registered.options, { global: true })
    assert.match(String(effectLabel), /assistant-stream/)

    const listener = registered.listener
    const frames = withStdoutSpy(() => {
      listener({ agent: AGENT, frame: { type: 'start', attemptId: 'a1', revision: 1, turn: 0, step: 0 } })
      listener({
        agent: AGENT,
        frame: {
          type: 'chunk',
          attemptId: 'a1',
          revision: 1,
          index: 0,
          time: 10,
          chunk: { type: 'text-delta', index: 0, text: '你' },
        },
      })
      listener({
        agent: AGENT,
        frame: {
          type: 'chunk',
          attemptId: 'a1',
          revision: 1,
          index: 1,
          time: 11,
          chunk: { type: 'reasoning-delta', index: 1, text: 'PRIVATE_REASONING' },
        },
      })
      listener({
        agent: AGENT,
        frame: {
          type: 'chunk',
          attemptId: 'a1',
          revision: 1,
          index: 2,
          time: 12,
          chunk: {
            type: 'tool-call-delta',
            index: 1,
            id: 'call-1',
            name: 'bash',
            argumentsDelta: 'PRIVATE_TOOL_ARGS',
          },
        },
      })
      listener({
        agent: AGENT,
        frame: {
          type: 'end',
          attemptId: 'a1',
          revision: 1,
          index: 3,
          outcome: { kind: 'committed', eventType: 'assistant/message', seq: 42 },
        },
      })
    })
    assert.equal(frames.writes, 0, 'frame handling must not write stdout')
    await waitFor(() => lines.length >= 4, 2000, 'wire frames')
    await new Promise((resolve) => setTimeout(resolve, 30))
    assert.equal(lines.length, 4)
    assert.deepEqual(lines[1], {
      v: 1,
      type: 'start',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'a1',
      revision: 1,
      turn: 0,
      step: 0,
    })
    assert.deepEqual(lines[2], {
      v: 1,
      type: 'chunk',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'a1',
      revision: 1,
      index: 0,
      text: '你',
    })
    assert.deepEqual(lines[3], {
      v: 1,
      type: 'end',
      sessionId: 'root',
      agentId: 'root',
      attemptId: 'a1',
      revision: 1,
      index: 3,
      outcome: { kind: 'committed', eventType: 'assistant/message' },
    })
    assert.equal(JSON.stringify(lines).includes('PRIVATE_REASONING'), false)
    assert.equal(JSON.stringify(lines).includes('PRIVATE_TOOL_ARGS'), false)
    assert.equal(JSON.stringify(lines).includes('"seq"'), false)

    const cleaned = withStdoutSpy(() => cleanup?.())
    assert.equal(cleaned.writes, 0, 'dispose must not write stdout')
    assert.equal(listeners.size, 0)
    await new Promise((resolve) => setTimeout(resolve, 20))
  } finally {
    process.stdout.write = originalStdoutWrite
    if (previousUrl === undefined) delete process.env[STREAM_URL_ENV]
    else process.env[STREAM_URL_ENV] = previousUrl
    if (previousToken === undefined) delete process.env[STREAM_TOKEN_ENV]
    else process.env[STREAM_TOKEN_ENV] = previousToken
    for (const socket of sockets) socket.destroy()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})

test('apply without bridge environment is a silent no-op and registers nothing', () => {
  const previousUrl = process.env[STREAM_URL_ENV]
  const previousToken = process.env[STREAM_TOKEN_ENV]
  delete process.env[STREAM_URL_ENV]
  delete process.env[STREAM_TOKEN_ENV]
  try {
    let registered = 0
    apply({
      on() {
        registered += 1
        return () => {}
      },
      effect() {
        registered += 1
        return () => {}
      },
    } as any)
    assert.equal(registered, 0)
  } finally {
    if (previousUrl !== undefined) process.env[STREAM_URL_ENV] = previousUrl
    if (previousToken !== undefined) process.env[STREAM_TOKEN_ENV] = previousToken
  }
})
