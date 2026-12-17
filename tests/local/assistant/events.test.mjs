import assert from 'node:assert/strict'
import test from 'node:test'
import { LocalEventsSubscriber } from '../../../src/services/local-workbench/events.ts'
import { LocalApiError } from '../../../src/services/local-workbench/errors.ts'
import { FakeChannel, FakeTimers, IDS, flushMicrotasks, frame } from './helpers.mjs'

function setup(options = {}) {
  const channel = new FakeChannel()
  if (options.autoOpen === false) channel.autoOpen = false
  const timers = new FakeTimers()
  const frames = []
  const resyncs = []
  const connections = []
  const subscriber = new LocalEventsSubscriber(
    channel,
    {
      onFrame: (value) => {
        frames.push(value)
        return options.frameResult ? options.frameResult(value) : 'ok'
      },
      onResync: () => {
        resyncs.push({ cursor: subscriber.getCursor() })
      },
      onConnectionChange: (value) => connections.push(value),
    },
    timers,
  )
  return { channel, timers, frames, resyncs, connections, subscriber }
}

async function openSubscriber(context, conversationId = IDS.c1, afterSeq = 0) {
  context.subscriber.subscribe(conversationId, afterSeq)
  await flushMicrotasks(12)
}

test('订阅：先 HTTP 换票，WS onopen 后发首帧 subscribe；按 seq 过滤重复、错会话，保留游标', async () => {
  const ctx = setup()
  await openSubscriber(ctx, IDS.c1, 2)
  assert.equal(ctx.channel.ticketCalls.length, 1)
  assert.equal(ctx.channel.ticketCalls[0].conversationId, IDS.c1)
  assert.equal(ctx.channel.sockets.length, 1)
  const socket = ctx.channel.sockets[0]
  assert.equal(socket.url, 'ws://127.0.0.1:4000/local/v1/events')
  assert.equal(socket.sent.length, 1)
  assert.deepEqual(JSON.parse(socket.sent[0]), {
    type: 'subscribe',
    ticket: 'ticket-1-abcdefghijklmnop',
    conversationId: IDS.c1,
    afterSeq: 2,
  })
  assert.equal(ctx.connections.at(-1).phase, 'live')
  assert.equal(ctx.subscriber.getCursor(), 2)

  socket.message(JSON.stringify(frame('textDelta', 3, { text: 'A' })))
  assert.equal(ctx.frames.length, 1)
  assert.equal(ctx.subscriber.getCursor(), 3)

  // 重复/旧序号与错会话帧不交付、不推进游标、不触发 resync。
  socket.message(JSON.stringify(frame('textDelta', 3, { text: '重复' })))
  socket.message(JSON.stringify(frame('textDelta', 2, { text: '旧' })))
  socket.message(JSON.stringify(frame('textDelta', 4, { conversationId: IDS.c2, text: '串话' })))
  assert.equal(ctx.frames.length, 1)
  assert.equal(ctx.subscriber.getCursor(), 3)
  assert.equal(ctx.resyncs.length, 0)

  socket.message(JSON.stringify(frame('completed', 4, { text: 'A好' })))
  assert.equal(ctx.frames.length, 2)
  assert.equal(ctx.subscriber.getCursor(), 4)
})

test('空洞、服务端 resync 帧、非法 JSON/未知帧都触发回读快照而非猜测补帧', async () => {
  const ctx = setup()
  await openSubscriber(ctx, IDS.c1, 0)
  let socket = ctx.channel.sockets[0]
  socket.message(JSON.stringify(frame('started', 1, { text: '问' })))
  assert.equal(ctx.frames.length, 1)
  socket.message(JSON.stringify(frame('textDelta', 3, { text: '跳号' })))
  assert.equal(ctx.frames.length, 1)
  assert.equal(ctx.resyncs.length, 1)
  assert.equal(ctx.subscriber.getCursor(), 1)
  assert.ok(socket.closed.length >= 1)

  // 上层回读快照后按新游标重新订阅。
  ctx.subscriber.subscribe(IDS.c1, 3)
  await flushMicrotasks(12)
  socket = ctx.channel.sockets[1]
  assert.equal(JSON.parse(socket.sent[0]).afterSeq, 3)
  socket.message(JSON.stringify({ type: 'resync' }))
  assert.equal(ctx.resyncs.length, 2)
  assert.ok(socket.closed.length >= 1)

  ctx.subscriber.subscribe(IDS.c1, 3)
  await flushMicrotasks(12)
  socket = ctx.channel.sockets[2]
  socket.message('{not-json')
  assert.equal(ctx.resyncs.length, 3)

  ctx.subscriber.subscribe(IDS.c1, 3)
  await flushMicrotasks(12)
  socket = ctx.channel.sockets[3]
  socket.message(JSON.stringify({ type: 'stop', runId: IDS.r1 }))
  assert.equal(ctx.resyncs.length, 4)
  assert.ok(!socket.sent.some((value) => value.includes('stop')))
})

test('store 返回 resync 或 onFrame 抛错时同样回读快照', async () => {
  const ctx = setup({ frameResult: () => 'resync' })
  await openSubscriber(ctx)
  let socket = ctx.channel.sockets[0]
  socket.message(JSON.stringify(frame('started', 1, { text: '问' })))
  assert.equal(ctx.resyncs.length, 1)
  assert.ok(socket.closed.length >= 1)
})

test('断线退避 0.5/1/2/4/8 秒，连续失败转 offline 不再自动重试；手动重连恢复并沿用游标', async () => {
  const ctx = setup({ autoOpen: false })
  ctx.subscriber.subscribe(IDS.c1, 0)
  await flushMicrotasks(12)
  let socket = ctx.channel.sockets[0]
  socket.open()
  socket.message(JSON.stringify(frame('started', 1, { text: '问' })))
  assert.equal(ctx.subscriber.getCursor(), 1)
  socket.serverClose()
  await flushMicrotasks(6)

  const expectedDelays = [500, 1000, 2000, 4000, 8000]
  for (let i = 0; i < expectedDelays.length; i += 1) {
    const delay = expectedDelays[i]
    const state = ctx.connections.at(-1)
    assert.equal(state.phase, 'reconnecting')
    assert.equal(state.attempt, i + 1)
    assert.equal(state.nextRetryMs, delay)
    assert.equal(state.conversationId, IDS.c1)
    assert.deepEqual(ctx.timers.delaysScheduled(), [delay])
    const before = ctx.channel.sockets.length
    await ctx.timers.advance(delay - 1)
    assert.equal(ctx.channel.sockets.length, before, '未到退避时间不应重连')
    await ctx.timers.advance(1)
    assert.equal(ctx.channel.sockets.length, before + 1)
    assert.equal(ctx.channel.ticketCalls.length, i + 2, '每次重连都重新换票')
    socket = ctx.channel.sockets.at(-1)
    socket.serverClose()
    await flushMicrotasks(6)
  }

  // 第 6 次连接失败（初始 1 次 + 5 次重试）-> offline，无计时器。
  const offline = ctx.connections.at(-1)
  assert.equal(offline.phase, 'offline')
  assert.equal(offline.nextRetryMs, null)
  assert.equal(offline.failure.action, 'reconnect')
  assert.equal(ctx.timers.tasks.size, 0)

  // 手动重连：换新票、status 变 connecting，打开后首帧带当前游标 1，attempt 归零。
  ctx.subscriber.manualReconnect()
  await flushMicrotasks(12)
  const reconnectingState = ctx.connections.find((c, index) => index > 0 && c.phase === 'connecting')
  assert.ok(reconnectingState)
  socket = ctx.channel.sockets.at(-1)
  assert.equal(ctx.channel.ticketCalls.length, 7)
  socket.open()
  await flushMicrotasks(4)
  assert.equal(ctx.connections.at(-1).phase, 'live')
  assert.equal(ctx.connections.at(-1).attempt, 0)
  assert.equal(JSON.parse(socket.sent[0]).afterSeq, 1)
})

test('重连后的新 socket 首帧携带游标；换票遇本地授权失败直接 auth-required，不循环重试', async () => {
  const ctx = setup({ autoOpen: false })
  ctx.subscriber.subscribe(IDS.c1, 0)
  await flushMicrotasks(12)
  let socket = ctx.channel.sockets[0]
  socket.open()
  socket.message(JSON.stringify(frame('started', 1, { text: '问' })))
  socket.message(JSON.stringify(frame('textDelta', 2, { text: '答' })))
  assert.equal(ctx.subscriber.getCursor(), 2)
  socket.serverClose()
  await flushMicrotasks(4)
  // 下一次连接：在换票前让票据接口返回授权失败。
  const firstBehavior = async () => ({
    ticket: 'ticket-2-abcdefghijklmnop',
    expiresAt: new Date().toISOString(),
  })
  ctx.channel.ticketBehavior = firstBehavior
  await ctx.timers.advance(500)
  const secondSocket = ctx.channel.sockets.at(-1)
  secondSocket.open()
  assert.equal(JSON.parse(secondSocket.sent[0]).afterSeq, 2)
  secondSocket.serverClose()
  await flushMicrotasks(4)
  ctx.channel.ticketBehavior = async () => {
    throw new LocalApiError(
      { code: 'LOCAL_AUTH_REQUIRED', message: '本地授权已失效。', action: 'none' },
      { status: 401, kind: 'http' },
    )
  }
  await ctx.timers.advance(1000)
  assert.equal(ctx.connections.at(-1).phase, 'auth-required')
  assert.equal(ctx.connections.at(-1).failure.code, 'LOCAL_AUTH_REQUIRED')
  assert.equal(ctx.timers.tasks.size, 0)
})

test('close 会清理计时器并中止换票；卸载/关闭不向 WS 发送停止或新 prompt', async () => {
  const channel = new FakeChannel()
  const timers = new FakeTimers()
  const states = []
  let aborted = false
  channel.ticketBehavior = (conversationId, signal) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => {
        aborted = true
        reject(new Error('aborted'))
      })
    })
  const subscriber = new LocalEventsSubscriber(
    channel,
    {
      onFrame: () => 'ok',
      onResync: () => {},
      onConnectionChange: (state) => states.push(state),
    },
    timers,
  )
  subscriber.subscribe(IDS.c1, 0)
  await flushMicrotasks(4)
  assert.equal(channel.ticketCalls.length, 1)
  subscriber.close()
  assert.equal(aborted, true)
  await flushMicrotasks(6)
  assert.equal(channel.sockets.length, 0)
  assert.equal(states.at(-1).phase, 'idle')
  assert.equal(timers.tasks.size, 0)
})
