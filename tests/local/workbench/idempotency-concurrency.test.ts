import test from 'node:test'
import assert from 'node:assert/strict'
import { createHarness, expectRejects, newConversation, scope, uuid } from './helpers.ts'
import { okEnd, waitFor } from './fake-runtime.ts'
import type { Receipt } from '../../../shared/workbench-contract.ts'

test('concurrent identical submits register one run and return the same receipt', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const frames: string[] = []
    await h.workbench.subscribe(scope, conversationId, 0, (frame) => frames.push(frame.type))
    h.runtime.runHandler = () => undefined // hold the run open
    const requestId = uuid()
    const text = '记住代号青竹，只回复收到'
    const receipts = await Promise.all(
      Array.from({ length: 8 }, () => h.workbench.submit(scope, conversationId, { requestId, text })),
    )
    assert.equal(new Set(receipts.map((receipt) => receipt.runId)).size, 1)
    assert.equal(new Set(receipts.map((receipt) => receipt.requestId)).size, 1)
    assert.ok(receipts.every((receipt) => receipt.conversationId === conversationId))
    assert.equal(frames.filter((type) => type === 'started').length, 1)
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'run dispatch')
    assert.equal(h.runtime.openCalls.length, 1)
    assert.equal(h.runtime.runCalls[0].input.text, text)
    // Duplicate during running replays the live receipt, not BUSY.
    const live = await h.workbench.snapshot(scope, conversationId)
    assert.equal(live.latestRun?.state, 'running')
    const duplicate = await h.workbench.submit(scope, conversationId, { requestId, text })
    assert.equal(duplicate.runId, receipts[0].runId)
    assert.equal(duplicate.state, 'running')
    assert.equal(h.runtime.runCalls.length, 1)
    h.runtime.runCalls[0].end.resolve(okEnd('收到'))
    const deadline = Date.now() + 2000
    let snap = await h.workbench.snapshot(scope, conversationId)
    while (snap.latestRun?.state !== 'completed' && Date.now() < deadline) {
      await new Promise<void>((resolve) => setTimeout(resolve, 2))
      snap = await h.workbench.snapshot(scope, conversationId)
    }
    assert.equal(snap.latestRun?.state, 'completed')
    const completedReplay = await h.workbench.submit(scope, conversationId, { requestId, text })
    assert.equal(completedReplay.state, 'completed')
    assert.equal(completedReplay.runId, receipts[0].runId)
    assert.equal(h.runtime.runCalls.length, 1)
    assert.equal(snap.messages.length, 2)
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('concurrent distinct requestIds in one conversation accept exactly one and BUSY does not poison', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = () => undefined
    const attempts = Array.from({ length: 6 }, (_, index) => ({
      requestId: uuid(),
      text: `并发问题-${index}`,
    }))
    const settled = await Promise.allSettled(
      attempts.map((attempt) => h.workbench.submit(scope, conversationId, attempt)),
    )
    const fulfilled = settled.filter((r): r is PromiseFulfilledResult<Receipt> => r.status === 'fulfilled')
    const rejected = settled.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    assert.equal(fulfilled.length, 1)
    assert.equal(rejected.length, 5)
    for (const failure of rejected) {
      assert.equal(failure.reason.code, 'BUSY')
      assert.equal(failure.reason.status, 409)
    }
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'winning run dispatch')
    const winnerIndex = attempts.findIndex((attempt) => attempt.requestId === fulfilled[0].value.requestId)
    assert.ok(winnerIndex >= 0)
    assert.equal(h.runtime.runCalls[0].input.text, attempts[winnerIndex].text)

    // While busy, the same request id that won still replays rather than BUSY/conflict.
    const replay = await h.workbench.submit(scope, conversationId, attempts[winnerIndex])
    assert.equal(replay.runId, fulfilled[0].value.runId)

    // Once the winner settles, a previously BUSY request id can be retried.
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'winner dispatched')
    h.runtime.runCalls[0].end.resolve(okEnd('第一答'))
    const deadline = Date.now() + 2000
    let snap = await h.workbench.snapshot(scope, conversationId)
    while (snap.latestRun?.state !== 'completed' && Date.now() < deadline) {
      await new Promise<void>((resolve) => setTimeout(resolve, 2))
      snap = await h.workbench.snapshot(scope, conversationId)
    }
    assert.equal(snap.latestRun?.state, 'completed')
    h.runtime.runHandler = async () => okEnd('第二答')
    const loserIndex = attempts.findIndex((_, index) => index !== winnerIndex)
    const retried = await h.workbench.submit(scope, conversationId, attempts[loserIndex])
    assert.notEqual(retried.runId, fulfilled[0].value.runId)
    await waitFor(() => h.runtime.runCalls.length === 2, 2000, 'retried run dispatch')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('single flight is instance-wide: another conversation gets BUSY while a run is active', async () => {
  const h = await createHarness()
  try {
    const firstConversation = await newConversation(h)
    const secondConversation = await newConversation(h)
    h.runtime.runHandler = () => undefined
    const first = await h.workbench.submit(scope, firstConversation, { requestId: uuid(), text: '第一会话' })
    const blockedBody = { requestId: uuid(), text: '第二会话问题' }
    await expectRejects(h.workbench.submit(scope, secondConversation, blockedBody), {
      code: 'BUSY',
      status: 409,
    })
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'first run')
    h.runtime.runCalls[0].end.resolve(okEnd('完成'))
    const deadline = Date.now() + 2000
    while (Date.now() < deadline) {
      const snap = await h.workbench.snapshot(scope, firstConversation)
      if (snap.latestRun?.state === 'completed') break
      await new Promise<void>((resolve) => setTimeout(resolve, 2))
    }
    h.runtime.runHandler = async () => okEnd('第二答')
    const second = await h.workbench.submit(scope, secondConversation, blockedBody)
    assert.notEqual(second.runId, first.runId)
    assert.equal(second.conversationId, secondConversation)
    await waitFor(() => h.runtime.runCalls.length === 2, 2000, 'second run dispatch')
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('same requestId with different text conflicts, including across conversations and operations', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const otherConversation = await newConversation(h)
    h.runtime.runHandler = () => undefined
    const requestId = uuid()
    const first = await h.workbench.submit(scope, conversationId, { requestId, text: '原文' })
    await expectRejects(h.workbench.submit(scope, conversationId, { requestId, text: '原文 ' }), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })
    await expectRejects(h.workbench.submit(scope, conversationId, { requestId, text: '不同正文' }), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })
    await expectRejects(h.workbench.submit(scope, otherConversation, { requestId, text: '原文' }), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })
    assert.equal(h.runtime.runCalls.length, 1)
    assert.equal(h.runtime.runCalls[0].input.text, '原文')
    assert.equal(first.state === 'accepted' || first.state === 'running', true)

    // A request id already used for a turn cannot create a conversation.
    await expectRejects(h.workbench.create(scope, requestId), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })
    // A request id already used for create is rejected for turns.
    const createId = uuid()
    const created = await h.workbench.create(scope, createId)
    await expectRejects(h.workbench.submit(scope, created.conversationId, { requestId: createId, text: '正文' }), {
      code: 'REQUEST_CONFLICT',
      status: 409,
    })
    // Different principal using the same turn requestId cannot hijack or replay it.
    const otherPrincipal = { workspaceId: scope.workspaceId, principalId: 'another-user' }
    await expectRejects(h.workbench.submit(otherPrincipal, conversationId, { requestId, text: '原文' }), {
      code: 'NOT_FOUND',
      status: 404,
    })
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('rejected at acceptance on write failure leaves no run, no receipt and no open call', async () => {
  const tempRootHelper = await createHarness()
  try {
    const conversationId = await newConversation(tempRootHelper)
    // Replace the store through a fresh harness sharing the same rootDir.
    const { FileWorkbenchStore } = await import('../../../server/workbench/store.ts')
    const { createWorkbench } = await import('../../../server/workbench/index.ts')
    const inner = new FileWorkbenchStore(tempRootHelper.rootDir)
    const failingStore = {
      load: () => inner.load(),
      save: async (): Promise<void> => {
        throw new Error('simulated disk full on intent persist')
      },
    }
    const runtime = tempRootHelper.runtime
    const beforeCalls = runtime.runCalls.length
    const wb = createWorkbench({
      runtime,
      store: failingStore,
      workspaceId: scope.workspaceId,
      principalId: scope.principalId,
    })
    // Existing conversation was persisted by the first harness and is visible.
    const frames: string[] = []
    await wb.subscribe(scope, conversationId, 0, (frame) => frames.push(frame.type))
    await expectRejects(wb.submit(scope, conversationId, { requestId: uuid(), text: '不应受理' }), {
      code: 'STORAGE_UNAVAILABLE',
      status: 503,
    })
    assert.equal(runtime.runCalls.length, beforeCalls)
    assert.equal(frames.length, 0, 'no started frame before durable intent')
    const snap = await wb.snapshot(scope, conversationId)
    assert.equal(snap.latestRun, null)
    assert.equal(snap.messages.length, 0)
    assert.equal(snap.lastSeq, 0)
    // Storage is faulted: further writes are refused, reads still work.
    await expectRejects(wb.create(scope, uuid()), { code: 'STORAGE_UNAVAILABLE', status: 503 })
    const status = await wb.status(scope)
    assert.equal(status.state, 'unavailable')
    assert.equal(status.error?.code, 'STORAGE_UNAVAILABLE')
    await wb.close()
  } finally {
    await tempRootHelper.workbench.close()
    await tempRootHelper.cleanup()
  }
})
