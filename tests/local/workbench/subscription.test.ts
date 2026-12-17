import test from 'node:test'
import assert from 'node:assert/strict'
import { EventFrameSchema } from '../../../shared/workbench-contract.ts'
import type { EventFrame, ResyncFrame, Snapshot } from '../../../shared/workbench-contract.ts'
import {
  createHarness,
  expectRejects,
  newConversation,
  scope,
  uuid,
  waitForSnapshot,
} from './helpers.ts'
import { okEnd, waitFor } from './fake-runtime.ts'

type Frame = EventFrame | ResyncFrame

function describeFrames(frames: Frame[]): string[] {
  return frames.map((frame) => (frame.type === 'resync' ? 'resync' : `${frame.seq}:${frame.type}`))
}

test('live subscription streams ordered frames, supports multiple cursors, and unsubscribe/throwing callbacks are isolated', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const framesA: Frame[] = []
    const framesB: Frame[] = []
    const unsubscribeA = await h.workbench.subscribe(scope, conversationId, 0, (frame) => framesA.push(frame))
    const unsubscribeB = await h.workbench.subscribe(scope, conversationId, 0, (frame) => framesB.push(frame))
    h.runtime.runHandler = () => undefined
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '流式问题' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    const call = h.runtime.runCalls[0]
    call.onText({ kind: 'append', text: '你' })
    call.onText({ kind: 'append', text: '' })
    call.onText({ kind: 'append', text: '好' })
    call.onText({ kind: 'replace', text: '改' })
    call.onText({ kind: 'append', text: '写' })
    call.end.resolve(okEnd('最终全文'))
    const snap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completion')
    assert.deepEqual(describeFrames(framesA), [
      '1:started',
      '2:textDelta',
      '3:textDelta',
      '4:replace',
      '5:textDelta',
      '6:completed',
    ])
    assert.deepEqual(framesB, framesA)
    for (const frame of framesA) {
      if (frame.type === 'resync') continue
      assert.equal(EventFrameSchema.safeParse(frame).success, true)
      assert.equal(frame.conversationId, conversationId)
      assert.equal(frame.runId, receipt.runId)
      assert.equal(frame.requestId, receipt.requestId)
    }
    assert.equal(snap.lastSeq, 6)
    assert.deepEqual(snap.messages, [
      { runId: receipt.runId, role: 'user', text: '流式问题' },
      { runId: receipt.runId, role: 'assistant', text: '最终全文' },
    ])

    // Unsubscribe A; B keeps receiving. A throwing subscriber is removed without harming B.
    unsubscribeA()
    unsubscribeA()
    let throwingCalls = 0
    await h.workbench.subscribe(scope, conversationId, snap.lastSeq, () => {
      throwingCalls += 1
      throw new Error('broken subscriber')
    })
    h.runtime.runHandler = async () => okEnd('第二轮')
    const second = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第二轮问题' })
    const secondSnap = await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === second.runId && value.latestRun.state === 'completed',
      'second completion',
    )
    await waitFor(() => framesB.some((frame) => frame.type === 'completed' && frame.seq === secondSnap.lastSeq), 2000, 'B receives second terminal')
    assert.equal(throwingCalls, 1, 'throwing subscriber was removed after first failure')
    const newA = framesA.filter((frame) => frame.type !== 'resync' && frame.seq > 6)
    assert.equal(newA.length, 0, 'unsubscribed listener receives nothing')
    unsubscribeB()
    // B unsubscribed: a third run does not deliver to it.
    const before = framesB.length
    h.runtime.runHandler = async () => okEnd('第三轮')
    const third = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第三轮问题' })
    await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === third.runId && value.latestRun.state === 'completed',
      'third completion',
    )
    assert.equal(framesB.length, before)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('snapshot mid-run plus afterSeq subscription replays only missing frames and final answer is replaced, not appended', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '分段' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    const call = h.runtime.runCalls[0]
    call.onText({ kind: 'append', text: '第一段' })
    const snap1: Snapshot = await h.workbench.snapshot(scope, conversationId)
    assert.equal(snap1.lastSeq, 2)
    assert.equal(snap1.latestRun?.state, 'running')
    assert.deepEqual(snap1.messages, [
      { runId: receipt.runId, role: 'user', text: '分段' },
      { runId: receipt.runId, role: 'assistant', text: '第一段' },
    ])
    const frames: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, snap1.lastSeq, (frame) => frames.push(frame))
    assert.equal(frames.length, 0)

    call.onText({ kind: 'append', text: '第二段' })
    call.onText({ kind: 'replace', text: '' })
    call.onText({ kind: 'append', text: '最终预览' })
    const snap2 = await h.workbench.snapshot(scope, conversationId)
    assert.equal(snap2.messages[1].text, '最终预览')
    assert.equal(snap2.lastSeq, 5)
    call.end.resolve(okEnd('最终提交全文'))
    const finalSnap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completion')
    assert.deepEqual(frames.map((frame) => (frame.type === 'resync' ? 'resync' : `${frame.seq}:${frame.type}`)), [
      '3:textDelta',
      '4:replace',
      '5:textDelta',
      '6:completed',
    ])
    const completedFrame = frames[3]
    assert.equal(completedFrame.type, 'completed')
    assert.equal((completedFrame as EventFrame & { type: 'completed' }).text, '最终提交全文')
    assert.deepEqual(finalSnap.messages, [
      { runId: receipt.runId, role: 'user', text: '分段' },
      { runId: receipt.runId, role: 'assistant', text: '最终提交全文' },
    ])
    assert.equal(finalSnap.lastSeq, 6)
    assert.equal(frames.some((frame) => frame.type === 'resync'), false)

    // A late full replay from seq 0 reproduces frames 1..6 exactly once each.
    const replay: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, 0, (frame) => replay.push(frame))
    assert.deepEqual(replay.map((frame) => (frame.type === 'resync' ? 'resync' : frame.seq)), [1, 2, 3, 4, 5, 6])
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('future cursors and expired event buffers emit resync instead of guessing, then continue with live frames', async () => {
  const h = await createHarness({ eventBufferSize: 3 })
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '溢出' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    const call = h.runtime.runCalls[0]
    for (const part of ['一', '二', '三', '四', '五']) call.onText({ kind: 'append', text: part })
    call.end.resolve(okEnd('完成'))
    const snap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completion')
    // Frames: 1 started, 2..6 deltas, 7 completed. Buffer keeps 5,6,7.
    assert.equal(snap.lastSeq, 7)

    const expired: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, 0, (frame) => expired.push(frame))
    assert.deepEqual(describeFrames(expired), ['resync'])
    const gap: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, 3, (frame) => gap.push(frame))
    assert.deepEqual(describeFrames(gap), ['resync'], 'cursor 3 needs frame 4 which was evicted')
    const windowed: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, 4, (frame) => windowed.push(frame))
    assert.deepEqual(describeFrames(windowed), ['5:textDelta', '6:textDelta', '7:completed'])
    const latest: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, 7, (frame) => latest.push(frame))
    assert.equal(latest.length, 0)
    const future: Frame[] = []
    await h.workbench.subscribe(scope, conversationId, 99, (frame) => future.push(frame))
    assert.deepEqual(describeFrames(future), ['resync'])

    // After resync, the subscription still tracks subsequent live frames.
    h.runtime.runHandler = async () => okEnd('下一轮')
    const next = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '下一问' })
    await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
      'next completion',
    )
    const futureSeqs = framesSeqs(future)
    assert.ok(futureSeqs.length >= 1)
    assert.equal(futureSeqs[0], 8)
    assert.ok(futureSeqs.every((seq, index, list) => index === 0 || seq === list[index - 1] + 1))
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('restart loses in-memory replay buffers, so old cursors resync while the persisted high-water cursor subscribes cleanly', async () => {
  const h = await createHarness()
  let conversationId = ''
  let highWater = 0
  try {
    conversationId = await newConversation(h)
    h.runtime.runHandler = async () => okEnd('第一轮回答')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第一轮' })
    const snap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completion')
    highWater = snap.lastSeq
    assert.equal(highWater, 2)
    assert.equal(receipt.conversationId, conversationId)
    await h.workbench.close()
  } finally {
    // restart after close below
  }
  const restarted = h.restart()
  try {
    const restored = await restarted.workbench.snapshot(scope, conversationId)
    assert.equal(restored.lastSeq, highWater)
    assert.equal(restored.messages.length, 2)
    assert.equal(restored.messages[1].text, '第一轮回答')

    const stale: Frame[] = []
    await restarted.workbench.subscribe(scope, conversationId, highWater - 1, (frame) => stale.push(frame))
    assert.deepEqual(describeFrames(stale), ['resync'])
    const atHighWater: Frame[] = []
    await restarted.workbench.subscribe(scope, conversationId, highWater, (frame) => atHighWater.push(frame))
    assert.equal(atHighWater.length, 0)
    const beyond: Frame[] = []
    await restarted.workbench.subscribe(scope, conversationId, highWater + 1, (frame) => beyond.push(frame))
    assert.deepEqual(describeFrames(beyond), ['resync'])

    // New frames after restart continue the persisted seq cursor seamlessly.
    restarted.runtime.runHandler = async () => okEnd('重启后回答')
    const next = await restarted.workbench.submit(scope, conversationId, { requestId: uuid(), text: '重启后追问' })
    const nextSnap = await waitForSnapshot(
      restarted.workbench,
      conversationId,
      (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
      'restart continuation',
    )
    assert.deepEqual(
      atHighWater.map((frame) => (frame.type === 'resync' ? 'resync' : `${frame.seq}:${frame.type}`)),
      [`3:started`, `4:completed`],
    )
    assert.equal(nextSnap.messages.length, 4)
    assert.deepEqual(restarted.runtime.openCalls, [{ nativeSessionId: 'native-session-1' }])
  } finally {
    await restarted.workbench.close()
    await h.cleanup()
  }
})

test('subscribe validates arguments and conversation ownership', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const otherConversation = await newConversation(h)
    const frames: Frame[] = []
    await expectRejects(h.workbench.subscribe(scope, uuid(), 0, (frame) => frames.push(frame)), {
      code: 'NOT_FOUND',
      status: 404,
    })
    await expectRejects(
      h.workbench.subscribe({ workspaceId: scope.workspaceId, principalId: 'mallory' }, conversationId, 0, (frame) => frames.push(frame)),
      { code: 'NOT_FOUND', status: 404 },
    )
    await expectRejects(h.workbench.subscribe(scope, conversationId, -1, (frame) => frames.push(frame)), {
      code: 'INVALID_INPUT',
      status: 400,
    })
    await expectRejects(h.workbench.subscribe(scope, conversationId, 1.5, (frame) => frames.push(frame)), {
      code: 'INVALID_INPUT',
      status: 400,
    })
    await expectRejects(h.workbench.subscribe(scope, conversationId, Number.NaN, (frame) => frames.push(frame)), {
      code: 'INVALID_INPUT',
      status: 400,
    })
    await expectRejects(
      h.workbench.subscribe(scope, conversationId, 0, null as never),
      { code: 'INVALID_INPUT', status: 400 },
    )
    // Empty conversation can subscribe at cursor 0 and replay nothing.
    const unsubscribe = await h.workbench.subscribe(scope, otherConversation, 0, (frame) => frames.push(frame))
    assert.equal(frames.length, 0)
    unsubscribe()
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

function framesSeqs(frames: Frame[]): number[] {
  return frames
    .filter((frame): frame is EventFrame => frame.type !== 'resync')
    .map((frame) => frame.seq)
}
