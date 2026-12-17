import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createWorkbench } from '../../../server/workbench/index.ts'
import { FileWorkbenchStore } from '../../../server/workbench/store.ts'
import type { EventFrame, ResyncFrame } from '../../../shared/workbench-contract.ts'
import {
  createHarness,
  expectRejects,
  newConversation,
  scope,
  uuid,
  waitForSnapshot,
} from './helpers.ts'
import { deferred, failedEnd, okEnd, unknownEnd, waitFor } from './fake-runtime.ts'

test('stop before dispatch settles as stopped without invoking runtime.stop or runtime.run', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const openGate = deferred<{ nativeSessionId: string }>()
    h.runtime.openHandler = async (input) => {
      if (input.nativeSessionId) throw Object.assign(new Error('unexpected resume'), { code: 'RESUME_FAILED' })
      return openGate.promise
    }
    const frames: Array<EventFrame | ResyncFrame> = []
    await h.workbench.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '握手途中停止' })
    assert.equal(receipt.state, 'accepted')
    await waitFor(() => h.runtime.openCalls.length === 1, 2000, 'open handshake start')
    assert.equal(h.runtime.runCalls.length, 0)

    const stopped = await h.workbench.stop(scope, receipt.runId)
    assert.deepEqual(stopped, { ...receipt, state: 'stopped' })
    assert.equal(h.runtime.runCalls.length, 0, 'runtime.run must never be called')
    assert.equal(h.runtime.stopCalls.length, 0, 'no dispatched run exists to close')
    assert.deepEqual(frames.map((frame) => frame.type), ['started', 'stopped'])
    const snap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'stopped', 'stopped snapshot')
    assert.equal(snap.messages.length, 1)
    assert.equal(snap.messages[0].text, '握手途中停止')
    assert.equal(snap.error, null)

    // Repeated stop is idempotent.
    const repeated = await h.workbench.stop(scope, receipt.runId)
    assert.equal(repeated.state, 'stopped')
    assert.equal(h.runtime.stopCalls.length, 0)

    // A late open completion binds the native session for the next turn but
    // must never dispatch the stopped run.
    openGate.resolve({ nativeSessionId: 'late-native-session' })
    const statePath = join(h.rootDir, 'workbench', 'state.json')
    await waitFor(() => true)
    let bound = false
    const deadline = Date.now() + 2000
    while (Date.now() < deadline) {
      const raw = await readFile(statePath, 'utf8').catch(() => '')
      if (raw.includes('late-native-session')) {
        bound = true
        break
      }
      await new Promise<void>((resolve) => setTimeout(resolve, 5))
    }
    assert.equal(bound, true, 'late binding persisted')
    assert.equal(h.runtime.runCalls.length, 0, 'stopped run is not dispatched after late open')

    h.runtime.runHandler = async (call) => okEnd(`下一轮:${call.input.text}`)
    const next = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '下一轮问题' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'next run dispatch')
    assert.equal(h.runtime.openCalls.length, 1, 'late binding reused without another open')
    assert.equal(h.runtime.runCalls[0].input.nativeSessionId, 'late-native-session')
    assert.equal(h.runtime.runCalls[0].input.runId, next.runId)
    const finalSnap = await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
      'next run completed',
    )
    assert.equal(finalSnap.messages.length, 3)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('stop a running run: emits stopping then stopped, drops partial text and ignores late callbacks', async () => {
  const h = await createHarness({ stopSettleTimeoutMs: 30 })
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined
    h.runtime.stopHandler = async (): Promise<'closed'> => 'closed' // process closed; runtime.run promise stays unresolved
    const frames: Array<EventFrame | ResyncFrame> = []
    await h.workbench.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '长回答' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    const call = h.runtime.runCalls[0]
    call.onText({ kind: 'append', text: '临时残文' })

    const mid = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'running', 'running')
    assert.equal(mid.messages.length, 2)
    assert.equal(mid.messages[1].text, '临时残文')

    const [first, second] = await Promise.all([
      h.workbench.stop(scope, receipt.runId),
      h.workbench.stop(scope, receipt.runId),
    ])
    assert.equal(first.state, 'stopped')
    assert.equal(second.state, 'stopped')
    assert.equal(h.runtime.stopCalls.length, 1, 'concurrent/repeated stop triggers one runtime.close')
    assert.deepEqual(frames.map((frame) => frame.type), ['started', 'textDelta', 'stopping', 'stopped'])
    assert.ok(frames.every((frame, index) => frame.type === 'resync' || frame.seq === index + 1))

    const snap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'stopped', 'stopped')
    assert.equal(snap.messages.length, 1, 'partial text is not kept as an assistant answer')
    assert.equal(snap.messages[0].role, 'user')
    assert.equal(snap.error, null)

    // Late delta and late end result cannot rewrite the terminal state.
    call.onText({ kind: 'append', text: '更晚的残文' })
    call.end.resolve(unknownEnd('迟到结果'))
    await new Promise<void>((resolve) => setTimeout(resolve, 20))
    const after = await h.workbench.snapshot(scope, conversationId)
    assert.equal(after.latestRun?.state, 'stopped')
    assert.equal(after.messages.length, 1)
    assert.equal(after.lastSeq, snap.lastSeq)
    assert.equal(frames.length, 4)
    const repeated = await h.workbench.stop(scope, receipt.runId)
    assert.equal(repeated.state, 'stopped')
    assert.equal(h.runtime.stopCalls.length, 1)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('stop race: close reports closed while the runtime already committed ok -> completed wins', async () => {
  const h = await createHarness({ stopSettleTimeoutMs: 100 })
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined
    h.runtime.stopHandler = async (_runId, call): Promise<'closed'> => {
      call!.end.resolve(okEnd('已提交的完整回答', 'stop'))
      return 'closed'
    }
    const frames: Array<EventFrame | ResyncFrame> = []
    await h.workbench.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '提交竞态' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    h.runtime.runCalls[0].onText({ kind: 'append', text: '临时' })
    const result = await h.workbench.stop(scope, receipt.runId)
    assert.equal(result.state, 'completed', 'confirmed committed result wins over stop')
    assert.equal(h.runtime.stopCalls.length, 1)
    const types = frames.map((frame) => frame.type)
    assert.deepEqual(types.slice(0, 2), ['started', 'textDelta'])
    assert.ok(types.includes('stopping'))
    assert.equal(types[types.length - 1], 'completed')
    assert.equal(types.filter((type) => type === 'completed').length, 1)
    const snap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completed snapshot')
    assert.deepEqual(snap.messages, [
      { runId: receipt.runId, role: 'user', text: '提交竞态' },
      { runId: receipt.runId, role: 'assistant', text: '已提交的完整回答' },
    ])
    assert.equal(snap.error, null)
    const repeated = await h.workbench.stop(scope, receipt.runId)
    assert.equal(repeated.state, 'completed')
    assert.equal(h.runtime.stopCalls.length, 1)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('stop race: natural completion persisted first makes stop a no-op returning completed', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = async () => okEnd('自然完成')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '先完成' })
    await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'natural completion')
    const stopped = await h.workbench.stop(scope, receipt.runId)
    assert.equal(stopped.state, 'completed')
    assert.equal(h.runtime.stopCalls.length, 0, 'terminal run is never closed again')
    const snap = await h.workbench.snapshot(scope, conversationId)
    assert.equal(snap.messages[1].text, '自然完成')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('stop race: already-ended with a failed result records failed, with no result records unknown', async () => {
  const h = await createHarness({ stopSettleTimeoutMs: 30 })
  try {
    // Case 1: already-ended + failed end -> failed.
    const firstConversation = await newConversation(h)
    h.runtime.runHandler = () => undefined
    h.runtime.stopHandler = async (_runId, call): Promise<'already-ended'> => {
      call!.end.resolve(failedEnd('上游失败'))
      return 'already-ended'
    }
    const firstReceipt = await h.workbench.submit(scope, firstConversation, { requestId: uuid(), text: '已失败' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'first dispatch')
    const first = await h.workbench.stop(scope, firstReceipt.runId)
    assert.equal(first.state, 'failed')
    const firstSnap = await waitForSnapshot(h.workbench, firstConversation, (value) => value.latestRun?.state === 'failed', 'failed')
    assert.equal(firstSnap.error?.code, 'MODEL_UNAVAILABLE')
    assert.equal(firstSnap.messages.length, 1)

    // Case 2: already-ended but runtime.run never settles -> unknown after grace, not tainted.
    const secondConversation = await newConversation(h)
    h.runtime.stopHandler = async (): Promise<'already-ended'> => 'already-ended'
    const secondReceipt = await h.workbench.submit(scope, secondConversation, { requestId: uuid(), text: '无回执' })
    await waitFor(() => h.runtime.runCalls.length === 2, 2000, 'second dispatch')
    const second = await h.workbench.stop(scope, secondReceipt.runId)
    assert.equal(second.state, 'unknown')
    const secondSnap = await waitForSnapshot(h.workbench, secondConversation, (value) => value.latestRun?.state === 'unknown', 'unknown')
    assert.equal(secondSnap.error?.code, 'OUTCOME_UNKNOWN')
    assert.equal(secondSnap.messages.length, 1)

    // The old instance is known to have ended, so a new explicit request may run.
    h.runtime.stopHandler = undefined
    h.runtime.runHandler = async () => okEnd('新的回答')
    const third = await h.workbench.submit(scope, secondConversation, { requestId: uuid(), text: '新请求' })
    assert.notEqual(third.runId, secondReceipt.runId)
    await waitFor(() => h.runtime.runCalls.length === 3, 2000, 'third dispatch')
    await waitForSnapshot(
      h.workbench,
      secondConversation,
      (value) => value.latestRun?.runId === third.runId && value.latestRun.state === 'completed',
      'third completion',
    )
    const thirdSnap = await h.workbench.snapshot(scope, secondConversation)
    assert.equal(thirdSnap.messages.length, 3)
    assert.deepEqual(
      thirdSnap.messages.map((message) => `${message.role}:${message.text}`),
      ['user:无回执', 'user:新请求', 'assistant:新的回答'],
    )
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('stop unknown, throw and timeout all settle unknown, taint new submits and never retry close', async () => {
  const h = await createHarness({ stopTimeoutMs: 40, stopSettleTimeoutMs: 20 })
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined

    // runtime.stop returns 'unknown'
    h.runtime.stopHandler = async (): Promise<'unknown'> => 'unknown'
    const first = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '停止未知' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'first dispatch')
    const firstStop = await h.workbench.stop(scope, first.runId)
    assert.equal(firstStop.state, 'unknown')
    assert.equal(h.runtime.stopCalls.length, 1)
    const firstSnap = await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'unknown', 'stop unknown')
    assert.equal(firstSnap.error?.code, 'OUTCOME_UNKNOWN')
    assert.equal(firstSnap.messages.length, 1)
    const repeated = await h.workbench.stop(scope, first.runId)
    assert.equal(repeated.state, 'unknown')
    assert.equal(h.runtime.stopCalls.length, 1, 'terminal unknown does not trigger another close')
    // New work refused while exit is unproven.
    await expectRejects(h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '继续' }), {
      code: 'OUTCOME_UNKNOWN',
      status: 503,
    })
    assert.equal(h.runtime.runCalls.length, 1)

    // runtime.stop hangs past the timeout: unknown, taint, late result ignored.
    const gate = deferred<'closed'>()
    h.runtime.stopHandler = () => gate.promise
    // Restart a fresh workbench for each stop mode since unknown taints the instance.
    await h.workbench.close()
    const h2 = h.restart({ stopTimeoutMs: 40, stopSettleTimeoutMs: 20 })
    try {
      // The persisted unknown from the previous instance is not re-run.
      const before = await h2.workbench.snapshot(scope, conversationId)
      assert.equal(before.latestRun?.state, 'unknown')
      h2.runtime.runHandler = () => undefined
      h2.runtime.stopHandler = () => gate.promise
      const receipt = await h2.workbench.submit(scope, conversationId, { requestId: uuid(), text: '停止超时' })
      await waitFor(() => h2.runtime.runCalls.length === 1, 2000, 'timeout run dispatch')
      const timeoutStop = await h2.workbench.stop(scope, receipt.runId)
      assert.equal(timeoutStop.state, 'unknown')
      assert.equal(h2.runtime.stopCalls.length, 1)
      const timedSnap = await h2.workbench.snapshot(scope, conversationId)
      assert.equal(timedSnap.error?.code, 'OUTCOME_UNKNOWN')
      // Late close result must not rewrite the terminal state.
      gate.resolve('closed')
      await new Promise<void>((resolve) => setTimeout(resolve, 20))
      const afterLate = await h2.workbench.snapshot(scope, conversationId)
      assert.equal(afterLate.latestRun?.state, 'unknown')
      assert.equal(h2.runtime.stopCalls.length, 1)
      await expectRejects(h2.workbench.submit(scope, conversationId, { requestId: uuid(), text: '再继续' }), {
        code: 'OUTCOME_UNKNOWN',
        status: 503,
      })
    } finally {
      await h2.workbench.close()
    }

    // runtime.stop throws: same unknown/taint semantics.
    const h3 = h.restart({ stopTimeoutMs: 40, stopSettleTimeoutMs: 20 })
    try {
      h3.runtime.runHandler = () => undefined
      h3.runtime.stopHandler = async () => {
        throw new Error('raw close failure with secret')
      }
      const conv = await newConversation(h3)
      const receipt = await h3.workbench.submit(scope, conv, { requestId: uuid(), text: '停止抛错' })
      await waitFor(() => h3.runtime.runCalls.length === 1, 2000, 'throw run dispatch')
      const thrownStop = await h3.workbench.stop(scope, receipt.runId)
      assert.equal(thrownStop.state, 'unknown')
      const snap = await h3.workbench.snapshot(scope, conv)
      assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
      assert.ok(!snap.error?.message.includes('secret'))
      assert.equal(h3.runtime.stopCalls.length, 1)
      await expectRejects(h3.workbench.submit(scope, conv, { requestId: uuid(), text: '再继续' }), {
        code: 'OUTCOME_UNKNOWN',
        status: 503,
      })
    } finally {
      await h3.workbench.close()
    }
  } finally {
    await h.cleanup()
  }
})

test('stop validates ownership and unknown run ids uniformly as NOT_FOUND', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const otherConversation = await newConversation(h)
    h.runtime.runHandler = async () => okEnd('好')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '问' })
    await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completed')
    await expectRejects(h.workbench.stop(scope, uuid()), { code: 'NOT_FOUND', status: 404 })
    await expectRejects(h.workbench.stop(scope, 'r1'), { code: 'NOT_FOUND', status: 404 })
    await expectRejects(h.workbench.stop({ workspaceId: scope.workspaceId, principalId: 'mallory' }, receipt.runId), {
      code: 'NOT_FOUND',
      status: 404,
    })
    await expectRejects(h.workbench.stop({ workspaceId: 'wrong', principalId: scope.principalId }, receipt.runId), {
      code: 'NOT_FOUND',
      status: 404,
    })
    assert.equal((await h.workbench.snapshot(scope, otherConversation)).messages.length, 0)
    assert.equal(h.runtime.stopCalls.length, 0)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('write failure while recording stop marks unknown, taints, and still asks the runtime to close once', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const inner = new FileWorkbenchStore(h.rootDir)
    let saves = 0
    const store = {
      load: () => inner.load(),
      save: async (state: Parameters<FileWorkbenchStore['save']>[0]): Promise<void> => {
        saves += 1
        if (saves === 3) throw new Error('disk full while recording stopping')
        await inner.save(state)
      },
    }
    const runtime = h.runtime
    runtime.runHandler = () => undefined
    runtime.stopHandler = async (): Promise<'closed'> => 'closed'
    const wb = createWorkbench({
      runtime,
      store,
      workspaceId: scope.workspaceId,
      principalId: scope.principalId,
      stopTimeoutMs: 30,
      stopSettleTimeoutMs: 10,
    })
    const frames: Array<EventFrame | ResyncFrame> = []
    await wb.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const receipt = await wb.submit(scope, conversationId, { requestId: uuid(), text: '写入失败时停止' })
    await waitFor(() => runtime.runCalls.length === 1, 2000, 'run dispatch')
    runtime.runCalls[0].onText({ kind: 'append', text: '部分' })
    const stopped = await wb.stop(scope, receipt.runId)
    assert.equal(stopped.state, 'unknown')
    // Saves: started intent, running transition, stopping transition (failed).
    assert.equal(saves, 3)
    assert.equal(runtime.runCalls.length, 1, 'no second model call')
    await waitFor(() => runtime.stopCalls.length === 1, 2000, 'best-effort runtime stop')
    const snap = await wb.snapshot(scope, conversationId)
    assert.equal(snap.latestRun?.state, 'unknown')
    assert.ok(snap.error?.message.includes('停止状态'))
    assert.equal(snap.messages.length, 1)
    assert.equal(frames[frames.length - 1].type, 'unknown')
    await expectRejects(wb.submit(scope, conversationId, { requestId: uuid(), text: '继续' }), {
      code: 'STORAGE_UNAVAILABLE',
      status: 503,
    })
    await wb.close()
  } finally {
    await h.cleanup()
  }
})

test('close stops the active run, closes the runtime once, rejects new writes and stays idempotent', async () => {
  const h = await createHarness({ stopSettleTimeoutMs: 20 })
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined
    h.runtime.stopHandler = async (_runId, call): Promise<'closed'> => {
      call!.end.resolve(unknownEnd())
      return 'closed'
    }
    const frames: Array<EventFrame | ResyncFrame> = []
    const unsubscribe = await h.workbench.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '关闭时停止' })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    h.runtime.runCalls[0].onText({ kind: 'append', text: '残文' })

    const firstClose = h.workbench.close()
    const secondClose = h.workbench.close()
    assert.equal(firstClose, secondClose, 'close returns the same in-flight promise')
    await Promise.all([firstClose, secondClose])
    assert.equal(h.runtime.closeCalls, 1)
    assert.equal(h.runtime.stopCalls.length, 1)
    const snap = await h.workbench.snapshot(scope, conversationId)
    assert.equal(snap.latestRun?.state, 'unknown', 'adapter reported unknown after close')
    assert.equal(snap.messages.length, 1)
    assert.equal(h.runtime.runCalls.length, 1)

    const framesBefore = frames.length
    unsubscribe()
    await h.workbench.close()
    assert.equal(h.runtime.closeCalls, 1, 'repeated close does not close runtime again')
    assert.equal(frames.length, framesBefore)

    await expectRejects(h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '关闭后' }), {
      code: 'RUNTIME_FAILED',
      status: 503,
    })
    await expectRejects(h.workbench.create(scope, uuid()), { code: 'RUNTIME_FAILED', status: 503 })
    await expectRejects(
      h.workbench.subscribe(scope, conversationId, 0, () => {}),
      { code: 'RUNTIME_FAILED', status: 503 },
    )
    assert.equal(h.runtime.runCalls.length, 1)
    assert.equal(receipt.conversationId, conversationId)
  } finally {
    await h.cleanup()
  }
})

test('runtime.close failure is reported once and does not pretend clean shutdown', async () => {
  const h = await createHarness()
  try {
    h.runtime.closeHandler = async () => {
      throw Object.assign(new Error('raw close detail secret'), { code: 'RUNTIME_FAILED' })
    }
    await expectRejects(h.workbench.close(), { code: 'RUNTIME_FAILED', status: 503 })
    const second = await h.workbench.close().then(
      () => null,
      (error: { code?: string; message?: string }) => error,
    )
    assert.equal(second?.code, 'RUNTIME_FAILED')
    assert.ok(!String(second?.message).includes('secret'))
    assert.equal(h.runtime.closeCalls, 1)
  } finally {
    await h.cleanup()
  }
})

test('close reports a diagnostic error when runtime.close hangs instead of pretending resources were released', async () => {
  const h = await createHarness({ closeTimeoutMs: 30 })
  try {
    h.runtime.closeHandler = () => new Promise<void>(() => {})
    const first = await h.workbench.close().then(
      () => null,
      (error: { code?: string; status?: number }) => error,
    )
    assert.equal(first?.code, 'OUTCOME_UNKNOWN')
    assert.equal(first?.status, 503)
    const second = await h.workbench.close().then(
      () => null,
      (error: { code?: string }) => error,
    )
    assert.equal(second?.code, 'OUTCOME_UNKNOWN')
    assert.equal(h.runtime.closeCalls, 1, 'hanging close is not retried')
    await expectRejects(h.workbench.create(scope, uuid()), { code: 'RUNTIME_FAILED', status: 503 })
  } finally {
    await h.cleanup()
  }
})

test('a late open completion after close never writes state or dispatches the stopped run', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const openGate = deferred<{ nativeSessionId: string }>()
    h.runtime.openHandler = async () => openGate.promise
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '关闭时仍在握手' })
    await waitFor(() => h.runtime.openCalls.length === 1, 2000, 'open start')
    await h.workbench.close()
    const statePath = join(h.rootDir, 'workbench', 'state.json')
    const stateAfterClose = await readFile(statePath, 'utf8')
    assert.equal((await h.workbench.snapshot(scope, conversationId)).latestRun?.state, 'stopped')
    openGate.resolve({ nativeSessionId: 'too-late-session' })
    await new Promise<void>((resolve) => setTimeout(resolve, 25))
    assert.equal(await readFile(statePath, 'utf8'), stateAfterClose, 'closed workbench performs no further writes')
    assert.equal(h.runtime.runCalls.length, 0)
    assert.equal(h.runtime.stopCalls.length, 0)
    assert.equal(receipt.state === 'accepted' || receipt.state === 'running', true)
  } finally {
    await h.cleanup()
  }
})
