import test from 'node:test'
import assert from 'node:assert/strict'
import { EventFrameSchema, ReceiptSchema, SnapshotSchema } from '../../../shared/workbench-contract.ts'
import { createWorkbench } from '../../../server/workbench/index.ts'
import {
  createHarness,
  newConversation,
  PRINCIPAL_ID,
  scope,
  tempRoot,
  uuid,
  WORKSPACE_ID,
} from './helpers.ts'
import { expectRejects, failedEnd, FakeRuntime, okEnd, unknownEnd, waitFor } from './fake-runtime.ts'
import type { EventFrame, ResyncFrame } from '../../../shared/workbench-contract.ts'

test('status proxies runtime state and current conversation without opening sessions', async () => {
  const h = await createHarness()
  try {
    const initial = await h.workbench.status(scope)
    assert.deepEqual(initial, {
      state: 'ready',
      provider: 'openai-codex',
      model: 'gpt-5-codex',
      streamMode: 'final',
      currentConversationId: null,
      error: null,
    })
    assert.equal(h.runtime.startCalls, 1)
    assert.equal(h.runtime.openCalls.length, 0)

    const created = await h.workbench.create(scope, uuid())
    const after = await h.workbench.status(scope)
    assert.equal(after.currentConversationId, created.conversationId)
    assert.equal(h.runtime.startCalls, 2)
    assert.equal(h.runtime.openCalls.length, 0, 'create only writes a local record')

    await expectRejects(h.workbench.status({ workspaceId: 'other-workspace', principalId: PRINCIPAL_ID }), {
      code: 'NOT_FOUND',
      status: 404,
    })
    await expectRejects(h.workbench.status({ workspaceId: WORKSPACE_ID, principalId: 'other-user' }), {
      code: 'NOT_FOUND',
      status: 404,
    })
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('status normalizes runtime start failures and never leaks raw messages', async () => {
  const h = await createHarness()
  try {
    h.runtime.startHandler = () => {
      throw Object.assign(new Error('raw upstream secret: token-123'), { code: 'SUBSCRIPTION_AUTH' })
    }
    const status = await h.workbench.status(scope)
    assert.equal(status.state, 'unavailable')
    assert.equal(status.provider, null)
    assert.equal(status.model, null)
    assert.equal(status.error?.code, 'SUBSCRIPTION_AUTH')
    assert.equal(status.error?.action, 'setup')
    assert.ok(!status.error?.message.includes('token-123'))

    h.runtime.startHandler = () => {
      throw new Error('unclassified raw failure with secret')
    }
    const fallback = await h.workbench.status(scope)
    assert.equal(fallback.state, 'unavailable')
    assert.equal(fallback.error?.code, 'RUNTIME_FAILED')
    assert.ok(!fallback.error?.message.includes('secret'))

    h.runtime.startHandler = () => ({ state: 'setup_required', provider: null, model: null, streamMode: 'final', error: null })
    const setup = await h.workbench.status(scope)
    assert.equal(setup.state, 'setup_required')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('create is idempotent per requestId and rejects foreign scopes', async () => {
  const h = await createHarness()
  try {
    const requestId = uuid()
    const first = await h.workbench.create(scope, requestId)
    const repeat = await h.workbench.create(scope, requestId)
    assert.equal(repeat.conversationId, first.conversationId)
    const second = await h.workbench.create(scope, uuid())
    assert.notEqual(second.conversationId, first.conversationId)

    // Invalid request ids and foreign scopes are rejected before any write.
    await expectRejects(h.workbench.create(scope, 'c1'), { code: 'INVALID_INPUT', status: 400 })
    await expectRejects(h.workbench.create({ workspaceId: 'x', principalId: PRINCIPAL_ID }, uuid()), {
      code: 'NOT_FOUND',
      status: 404,
    })
    await expectRejects(h.workbench.snapshot(scope, uuid()), { code: 'NOT_FOUND', status: 404 })
    await expectRejects(h.workbench.snapshot({ workspaceId: WORKSPACE_ID, principalId: 'mallory' }, second.conversationId), {
      code: 'NOT_FOUND',
      status: 404,
    })
    assert.equal(h.runtime.openCalls.length, 0)
    assert.equal(h.runtime.runCalls.length, 0)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('create request ids replay after restart and foreign principals are isolated', async () => {
  const h = await createHarness()
  const requestId = uuid()
  try {
    const first = await h.workbench.create(scope, requestId)
    await h.workbench.close()
    const reopened = h.restart()
    try {
      const replay = await reopened.workbench.create(scope, requestId)
      assert.equal(replay.conversationId, first.conversationId)
      const otherScope = { workspaceId: WORKSPACE_ID, principalId: 'second-local-user' }
      await expectRejects(reopened.workbench.create(otherScope, uuid()), {
        code: 'NOT_FOUND',
        status: 404,
      })
    } finally {
      await reopened.workbench.close()
    }
  } finally {
    await h.cleanup()
  }
})

test('submit validates input strictly before creating any run', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const requestId = uuid()
    const cases: Array<{ body: unknown; code: string; status: number }> = [
      { body: { requestId, text: '   \n\t' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId: 'q1', text: '你好' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId, text: '你好', cwd: '/' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId, text: '你好', model: 'other' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId, text: '/help' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId, text: '  /stop' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId, text: '前\u0000后' }, code: 'INVALID_INPUT', status: 400 },
      { body: { requestId, text: '字'.repeat(12_001) }, code: 'INPUT_TOO_LARGE', status: 413 },
      { body: { requestId, text: '\u0001'.repeat(12_000) }, code: 'INPUT_TOO_LARGE', status: 413 },
      { body: { requestId, text: 123 }, code: 'INVALID_INPUT', status: 400 },
      { body: null, code: 'INVALID_INPUT', status: 400 },
    ]
    for (const item of cases) {
      await expectRejects(h.workbench.submit(scope, conversationId, item.body as never), {
        code: item.code,
        status: item.status,
      })
    }
    // Exactly 12,000 code points (astral characters count once) is accepted.
    const longText = '😀'.repeat(12_000)
    h.runtime.runHandler = async () => okEnd('收到')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: longText })
    assert.equal(ReceiptSchema.parse(receipt).requestId, receipt.requestId)
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'single run')
    assert.equal(h.runtime.runCalls[0].input.text.length, 24_000)
    h.runtime.runCalls[0].end.resolve(okEnd('收到'))
    await waitUntil(async () => {
      const snap = await h.workbench.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'completed' ? snap : null
    }, 'long text run completion')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('final-only and streaming runs emit ordered strict frames and persist the final answer', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const frames: Array<EventFrame | ResyncFrame> = []
    const unsubscribe = await h.workbench.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))

    const requestId = uuid()
    const receipt = await h.workbench.submit(scope, conversationId, { requestId, text: '记住青竹，只回复收到' })
    assert.equal(receipt.state, 'accepted')
    assert.equal(receipt.conversationId, conversationId)
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run start')
    const call = h.runtime.runCalls[0]
    assert.equal(call.input.nativeSessionId, 'native-session-1')
    assert.equal(call.input.text, '记住青竹，只回复收到')
    assert.equal(call.input.runId, receipt.runId)
    assert.equal(h.runtime.openCalls.length, 1)

    // Streaming preview: append, empty delta (ignored), replace, append.
    call.onText({ kind: 'append', text: '收' })
    call.onText({ kind: 'append', text: '' })
    call.onText({ kind: 'replace', text: '收' })
    call.onText({ kind: 'append', text: '到' })
    const mid = SnapshotSchema.parse(await h.workbench.snapshot(scope, conversationId))
    assert.equal(mid.latestRun?.state, 'running')
    assert.equal(mid.messages.length, 2)
    assert.equal(mid.messages[1].role, 'assistant')
    assert.equal(mid.messages[1].text, '收到')
    const midSeq = mid.lastSeq

    // Final answer always comes from RuntimeEnd, not concatenated deltas.
    call.end.resolve(okEnd('收到。', 'stop'))
    const finished = await waitUntil(async () => {
      const snap = await h.workbench.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'completed' ? snap : null
    }, 'run completion')
    assert.deepEqual(finished.messages, [
      { runId: receipt.runId, role: 'user', text: '记住青竹，只回复收到' },
      { runId: receipt.runId, role: 'assistant', text: '收到。' },
    ])
    assert.equal(finished.error, null)
    assert.equal(finished.truncated, false)
    assert.equal(h.runtime.runCalls.length, 1)

    // All emitted frames are valid strict contract frames with strictly increasing seq.
    assert.ok(frames.length >= 5)
    let previousSeq = 0
    for (const frame of frames) {
      if (frame.type === 'resync') continue
      assert.equal(EventFrameSchema.safeParse(frame).success, true)
      assert.equal(frame.conversationId, conversationId)
      assert.equal(frame.runId, receipt.runId)
      assert.equal(frame.requestId, requestId)
      assert.ok(frame.seq > previousSeq)
      previousSeq = frame.seq
    }
    assert.deepEqual(frames.map((frame) => frame.type), [
      'started',
      'textDelta',
      'replace',
      'textDelta',
      'completed',
    ])
    assert.equal(finished.lastSeq, previousSeq)
    assert.equal((frames[0] as EventFrame & { type: 'started' }).text, '记住青竹，只回复收到')
    assert.equal((frames[frames.length - 1] as EventFrame & { type: 'completed' }).text, '收到。')

    // Snapshot replay from a mid-run cursor has no gaps and no duplicates.
    const replayed: Array<EventFrame | ResyncFrame> = []
    const unsubscribeLate = await h.workbench.subscribe(scope, conversationId, midSeq, (frame) => replayed.push(frame))
    // Buffer holds the full run, so a cursor at mid-run replays only the terminal frame.
    const fullReplay: Array<EventFrame | ResyncFrame> = []
    const unsubscribeFull = await h.workbench.subscribe(scope, conversationId, 0, (frame) => fullReplay.push(frame))
    assert.deepEqual(fullReplay.map((frame) => (frame.type === 'resync' ? 'resync' : frame.seq)), [1, 2, 3, 4, 5])
    assert.deepEqual(
      replayed.map((frame) => (frame.type === 'resync' ? 'resync' : `${frame.seq}:${frame.type}`)),
      ['5:completed'],
    )
    unsubscribeLate()
    unsubscribeFull()
    unsubscribe()
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('continue same conversation reuses binding; new conversation opens a new native session', async () => {
  const h = await createHarness()
  try {
    h.runtime.runHandler = async (call) => okEnd(`回答:${call.input.text}`)
    const conversationId = await newConversation(h)
    const prompts = ['记住代号青竹', '代号是什么？', '第三轮']
    const receipts = []
    for (const text of prompts) {
      const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text })
      receipts.push(receipt)
      await waitUntil(async () => {
        const value = await h.workbench.snapshot(scope, conversationId)
        return value.latestRun?.runId === receipt.runId && value.latestRun.state === 'completed' ? value : null
      }, `run completion: ${text}`)
    }
    const [first, second, third] = receipts
    const snap = await h.workbench.snapshot(scope, conversationId)
    assert.equal(new Set([first.runId, second.runId, third.runId]).size, 3)
    assert.equal(h.runtime.openCalls.length, 1)
    assert.equal(h.runtime.runCalls.length, 3)
    assert.ok(h.runtime.runCalls.every((call) => call.input.nativeSessionId === 'native-session-1'))
    assert.deepEqual(
      snap.messages.map((m) => [m.role, m.text]),
      [
        ['user', '记住代号青竹'],
        ['assistant', '回答:记住代号青竹'],
        ['user', '代号是什么？'],
        ['assistant', '回答:代号是什么？'],
        ['user', '第三轮'],
        ['assistant', '回答:第三轮'],
      ],
    )

    const otherConversation = await newConversation(h)
    const other = await h.workbench.submit(scope, otherConversation, { requestId: uuid(), text: '新会话' })
    const otherSnap = await waitUntil(async () => {
      const value = await h.workbench.snapshot(scope, otherConversation)
      return value.latestRun?.state === 'completed' ? value : null
    }, 'other run completion')
    assert.equal(other.conversationId, otherConversation)
    assert.equal(h.runtime.openCalls.length, 2)
    assert.equal(h.runtime.runCalls.length, 4)
    assert.equal(h.runtime.runCalls[3].input.nativeSessionId, 'native-session-2')
    assert.equal(otherSnap.messages.length, 2)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('failed runs keep their receipt, do not rerun on duplicate, and allow a new request id', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const attemptId = uuid()
    h.runtime.runHandler = async () => failedEnd('模型不可用')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: attemptId, text: '第一问' })
    const failed = await waitUntil(async () => {
      const snap = await h.workbench.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'failed' ? snap : null
    }, 'failed terminal state')
    assert.equal(failed.error?.code, 'MODEL_UNAVAILABLE')
    assert.equal(failed.messages.length, 1, 'failed run exposes only the user message, never a raw error as answer')

    // Same requestId + same text replays the failed receipt and never calls run again.
    const replay = await h.workbench.submit(scope, conversationId, { requestId: attemptId, text: '第一问' })
    assert.deepEqual(replay, { ...receipt, state: 'failed' })
    assert.equal(h.runtime.runCalls.length, 1)

    // Different content under the same requestId conflicts.
    await expectRejects(h.workbench.submit(scope, conversationId, { requestId: attemptId, text: '改了正文' }), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })
    assert.equal(h.runtime.runCalls.length, 1)

    // A fresh requestId is a new explicit attempt and may run.
    h.runtime.runHandler = async () => okEnd('第二次成功')
    await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第二问' })
    const done = await waitUntil(async () => {
      const snap = await h.workbench.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'completed' ? snap : null
    }, 'second run completion')
    assert.equal(done.error, null)
    assert.equal(done.messages.length, 3)
    assert.equal(done.messages[2].text, '第二次成功')
    assert.equal(h.runtime.runCalls.length, 2)
    assert.equal(h.runtime.openCalls.length, 1)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('natural unknown outcome taints the instance until restart and never retries automatically', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const attemptId = uuid()
    h.runtime.runHandler = async () => unknownEnd('连接中断')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: attemptId, text: '可能已发送' })
    const snap = await waitUntil(async () => {
      const value = await h.workbench.snapshot(scope, conversationId)
      return value.latestRun?.state === 'unknown' ? value : null
    }, 'unknown terminal state')
    assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
    assert.equal(snap.messages.length, 1)
    assert.equal(h.runtime.runCalls.length, 1)

    const replay = await h.workbench.submit(scope, conversationId, { requestId: attemptId, text: '可能已发送' })
    assert.equal(replay.state, 'unknown')
    assert.equal(h.runtime.runCalls.length, 1)

    // New operations are refused while the old instance exit is unproven.
    await expectRejects(h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '再试一次' }), {
      code: 'OUTCOME_UNKNOWN',
      status: 503,
    })
    assert.equal(h.runtime.runCalls.length, 1)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('runtime.run throwing or returning a malformed end is normalized safely', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => {
      throw Object.assign(new Error('secret socket detail'), { code: 'MODEL_UNAVAILABLE' })
    }
    await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第一问' })
    const failed = await waitUntil(async () => {
      const snap = await h.workbench.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'failed' ? snap : null
    }, 'thrown run failure')
    assert.equal(failed.error?.code, 'MODEL_UNAVAILABLE')
    assert.ok(!failed.error?.message.includes('secret'))

    h.runtime.runHandler = async () => ({ kind: 'mystery' }) as never
    const secondConversation = await newConversation(h)
    await h.workbench.submit(scope, secondConversation, { requestId: uuid(), text: '第二问' })
    const unknown = await waitUntil(async () => {
      const snap = await h.workbench.snapshot(scope, secondConversation)
      return snap.latestRun?.state === 'unknown' ? snap : null
    }, 'malformed end -> unknown')
    assert.equal(unknown.error?.code, 'OUTCOME_UNKNOWN')
    await waitFor(() => h.runtime.runCalls.length === 2)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('open failure and resume failure never create a replacement session', async () => {
  const temp = await tempRoot()
  try {
    const firstRuntime = new FakeRuntime()
    firstRuntime.openHandler = async () => {
      throw Object.assign(new Error('open raw secret detail'), { code: 'MODEL_UNAVAILABLE' })
    }
    firstRuntime.runHandler = async () => okEnd('不应出现')
    const first = createWorkbench({
      runtime: firstRuntime,
      rootDir: temp.rootDir,
      workspaceId: WORKSPACE_ID,
      principalId: PRINCIPAL_ID,
    })
    const conversationId = (await first.create(scope, uuid())).conversationId
    // New session open failure: failed, no run, no native binding.
    await first.submit(scope, conversationId, { requestId: uuid(), text: '首轮' })
    const failedOpen = await waitUntil(async () => {
      const snap = await first.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'failed' ? snap : null
    }, 'open failure')
    assert.equal(failedOpen.error?.code, 'MODEL_UNAVAILABLE')
    assert.equal(firstRuntime.runCalls.length, 0)
    assert.deepEqual(firstRuntime.openCalls, [{}])
    await first.close()

    // Second runtime: open({}) succeeds and binds, run fails cleanly.
    const secondRuntime = new FakeRuntime()
    secondRuntime.runHandler = async () => {
      throw Object.assign(new Error('model unavailable raw'), { code: 'MODEL_UNAVAILABLE' })
    }
    const second = createWorkbench({
      runtime: secondRuntime,
      rootDir: temp.rootDir,
      workspaceId: WORKSPACE_ID,
      principalId: PRINCIPAL_ID,
    })
    await second.submit(scope, conversationId, { requestId: uuid(), text: '绑定会话' })
    await waitUntil(async () => {
      const snap = await second.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'failed' && snap.messages.some((m) => m.text === '绑定会话') ? snap : null
    }, 'bound run failed')
    assert.deepEqual(secondRuntime.openCalls, [{}])
    assert.equal(secondRuntime.runCalls[0].input.nativeSessionId, 'native-session-1')
    await second.close()

    // Third runtime after restart: resume of the stored native id fails; it
    // must not fall back to open({}) and must not call run.
    const thirdRuntime = new FakeRuntime()
    thirdRuntime.openHandler = async (input) => {
      if (input.nativeSessionId) {
        throw Object.assign(new Error('missing native session'), { code: 'RESUME_FAILED' })
      }
      return { nativeSessionId: 'must-not-be-created' }
    }
    thirdRuntime.runHandler = async () => okEnd('不应出现')
    const third = createWorkbench({
      runtime: thirdRuntime,
      rootDir: temp.rootDir,
      workspaceId: WORKSPACE_ID,
      principalId: PRINCIPAL_ID,
    })
    await third.submit(scope, conversationId, { requestId: uuid(), text: '恢复后追问' })
    const resumeFailed = await waitUntil(async () => {
      const snap = await third.snapshot(scope, conversationId)
      return snap.latestRun?.state === 'failed' && snap.messages.some((m) => m.text === '恢复后追问') ? snap : null
    }, 'resume failure')
    assert.equal(resumeFailed.messages.length, 3)
    assert.equal(resumeFailed.error?.code, 'RESUME_FAILED')
    assert.deepEqual(thirdRuntime.openCalls, [{ nativeSessionId: 'native-session-1' }])
    assert.equal(thirdRuntime.runCalls.length, 0)
    await third.close()
  } finally {
    await temp.cleanup()
  }
})

test('snapshot history is bounded, marked truncated, and keeps the newest and last successful runs', async () => {
  const h = await createHarness({ maxMessages: 4, maxRunsPerConversation: 3 })
  try {
    const conversationId = await newConversation(h)
    let runCount = 0
    h.runtime.runHandler = async () => {
      runCount += 1
      return okEnd(`答案${runCount}`)
    }
    const requestIds: string[] = []
    for (let i = 1; i <= 4; i += 1) {
      const requestId = uuid()
      requestIds.push(requestId)
      await h.workbench.submit(scope, conversationId, { requestId, text: `问题${i}` })
      await waitUntil(async () => {
        const snap = await h.workbench.snapshot(scope, conversationId)
        return snap.messages.some((m) => m.text === `答案${i}`) ? snap : null
      }, `run ${i}`)
    }
    const snap = await h.workbench.snapshot(scope, conversationId)
    assert.equal(snap.truncated, true)
    assert.ok(snap.messages.length <= 4)
    assert.equal(snap.messages.length, 4)
    assert.deepEqual(
      snap.messages.map((m) => `${m.role}:${m.text}`),
      ['user:问题3', 'assistant:答案3', 'user:问题4', 'assistant:答案4'],
    )
    assert.equal(snap.latestRun?.state, 'completed')
    assert.equal(snap.latestRun?.requestId, requestIds[3])
    assert.equal(h.runtime.runCalls.length, 4)

    // Replaying an old completed request id must not trigger a fifth run,
    // even though its run record was pruned from the display history.
    const replayed = await h.workbench.submit(scope, conversationId, { requestId: requestIds[0], text: '问题1' })
    assert.equal(replayed.state, 'completed')
    assert.equal(replayed.conversationId, conversationId)
    assert.equal(replayed.requestId, requestIds[0])
    assert.equal(h.runtime.runCalls.length, 4)
    // Still different text conflicts.
    await expectRejects(h.workbench.submit(scope, conversationId, { requestId: requestIds[0], text: '问题1改' }), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })

    // A later failed run must not displace the last successful run from the window.
    h.runtime.runHandler = async () => failedEnd('失败')
    await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '问题5' })
    await waitUntil(async () => {
      const value = await h.workbench.snapshot(scope, conversationId)
      return value.latestRun?.state === 'failed' ? value : null
    }, 'failed fifth run')
    const afterFailure = await h.workbench.snapshot(scope, conversationId)
    assert.equal(afterFailure.truncated, true)
    assert.ok(afterFailure.messages.length <= 4)
    const assistantTexts = afterFailure.messages.filter((m) => m.role === 'assistant').map((m) => m.text)
    assert.ok(assistantTexts.includes('答案4'), 'last successful run remains visible')
    assert.equal(afterFailure.messages[afterFailure.messages.length - 1].text, '问题5')
    assert.equal(afterFailure.error?.code, 'MODEL_UNAVAILABLE')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

async function waitUntil<T>(read: () => Promise<T | null>, label: string, timeoutMs = 3000): Promise<T> {
  const deadline = Date.now() + timeoutMs
  for (;;) {
    const value = await read()
    if (value !== null) return value
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`)
    await new Promise<void>((resolve) => setTimeout(resolve, 2))
  }
}
