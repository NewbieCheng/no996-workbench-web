import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createWorkbench } from '../../../server/workbench/index.ts'
import { FileWorkbenchStore, workbenchPaths } from '../../../server/workbench/store.ts'
import type { PersistedState } from '../../../server/workbench/state.ts'
import type { EventFrame, ResyncFrame } from '../../../shared/workbench-contract.ts'
import {
  createHarness,
  expectRejects,
  newConversation,
  scope,
  tempRoot,
  uuid,
  waitForSnapshot,
} from './helpers.ts'
import { okEnd, waitFor } from './fake-runtime.ts'

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

async function readEnvelope(rootDir: string, name: 'state.json' | 'state.bak.json'): Promise<{
  format: number
  checksum: string
  state: PersistedState
}> {
  const raw = await readFile(join(rootDir, 'workbench', name), 'utf8')
  const envelope = JSON.parse(raw) as { format: number; checksum: string; state: PersistedState }
  return envelope
}

test('restart restores completed history and current conversation, replays request ids, and resumes the bound native session', async () => {
  const h = await createHarness()
  let conversationId = ''
  let firstRequestId = ''
  let firstRunId = ''
  try {
    conversationId = await newConversation(h)
    firstRequestId = uuid()
    h.runtime.runHandler = () => undefined
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: firstRequestId, text: '记住代号青竹，只回复收到' })
    firstRunId = receipt.runId
    await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'first dispatch')
    h.runtime.runCalls[0].onText({ kind: 'append', text: '收' })
    h.runtime.runCalls[0].end.resolve(okEnd('收到。'))
    await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'first completion')
    await h.workbench.close()
  } finally {
    // cleanup happens after restart checks
  }
  const restarted = h.restart()
  try {
    const status = await restarted.workbench.status(scope)
    assert.equal(status.state, 'ready')
    assert.equal(status.currentConversationId, conversationId)
    assert.equal(restarted.runtime.openCalls.length, 0)
    assert.equal(restarted.runtime.runCalls.length, 0)
    const snap = await restarted.workbench.snapshot(scope, conversationId)
    assert.equal(snap.latestRun?.state, 'completed')
    assert.equal(snap.latestRun?.runId, firstRunId)
    assert.equal(snap.latestRun?.requestId, firstRequestId)
    assert.deepEqual(snap.messages, [
      { runId: firstRunId, role: 'user', text: '记住代号青竹，只回复收到' },
      { runId: firstRunId, role: 'assistant', text: '收到。' },
    ])

    // Completed request ids replay after restart without invoking the runtime.
    const replay = await restarted.workbench.submit(scope, conversationId, {
      requestId: firstRequestId,
      text: '记住代号青竹，只回复收到',
    })
    assert.equal(replay.runId, firstRunId)
    assert.equal(replay.state, 'completed')
    assert.equal(restarted.runtime.runCalls.length, 0)
    await expectRejects(
      restarted.workbench.submit(scope, conversationId, { requestId: firstRequestId, text: '不同内容' }),
      { code: 'REQUEST_CONFLICT', status: 409 },
    )

    // A follow-up resumes the stored native session through open({nativeSessionId}).
    restarted.runtime.runHandler = async () => okEnd('青竹')
    const next = await restarted.workbench.submit(scope, conversationId, { requestId: uuid(), text: '代号是什么？' })
    await waitFor(() => restarted.runtime.runCalls.length === 1, 2000, 'resumed dispatch')
    assert.deepEqual(restarted.runtime.openCalls, [{ nativeSessionId: 'native-session-1' }])
    assert.equal(restarted.runtime.runCalls[0].input.nativeSessionId, 'native-session-1')
    assert.equal(restarted.runtime.runCalls[0].input.text, '代号是什么？')
    assert.equal(restarted.runtime.runCalls[0].input.runId, next.runId)
    const after = await waitForSnapshot(
      restarted.workbench,
      conversationId,
      (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
      'resumed completion',
    )
    assert.equal(after.messages.length, 4)
    assert.equal(after.messages[3].text, '青竹')
    assert.equal(restarted.runtime.runCalls.length, 1, 'old prompt was not resent')
  } finally {
    await restarted.workbench.close()
    await h.cleanup()
  }
})

test('restart converts a pending run to unknown, never re-invokes the model, keeps the binding and clears taint for new explicit work', async () => {
  const h = await createHarness()
  const conversationId = await newConversation(h)
  h.runtime.runHandler = () => undefined
  const pendingRequestId = uuid()
  await h.workbench.submit(scope, conversationId, { requestId: pendingRequestId, text: '中断前的问题' })
  await waitFor(() => h.runtime.runCalls.length === 1, 2000, 'pending dispatch')
  h.runtime.runCalls[0].onText({ kind: 'append', text: '未落盘的残文' })
  // Simulate an abrupt process loss: the old instance never settles its run.
  const restarted = h.restart()
  try {
    const snap = await restarted.workbench.snapshot(scope, conversationId)
    assert.equal(snap.latestRun?.state, 'unknown')
    assert.equal(snap.latestRun?.requestId, pendingRequestId)
    assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
    assert.ok(snap.error?.message.includes('中断'))
    assert.equal(snap.messages.length, 1, 'unpersisted preview text is not restored as an answer')
    assert.equal(snap.messages[0].text, '中断前的问题')
    assert.equal(snap.lastSeq, 2, 'conversion allocates a monotonic terminal seq')
    assert.equal(restarted.runtime.runCalls.length, 0, 'pending intent is never replayed')
    assert.equal(restarted.runtime.openCalls.length, 0)

    // Duplicate of the interrupted request returns its unknown receipt and never runs.
    const replay = await restarted.workbench.submit(scope, conversationId, {
      requestId: pendingRequestId,
      text: '中断前的问题',
    })
    assert.equal(replay.state, 'unknown')
    assert.equal(restarted.runtime.runCalls.length, 0)

    // A brand-new explicit request after restart is allowed and resumes the stored binding.
    restarted.runtime.runHandler = async () => okEnd('重启后的回答')
    const next = await restarted.workbench.submit(scope, conversationId, { requestId: uuid(), text: '重启后的问题' })
    await waitFor(() => restarted.runtime.runCalls.length === 1, 2000, 'post-restart dispatch')
    assert.deepEqual(restarted.runtime.openCalls, [{ nativeSessionId: 'native-session-1' }])
    assert.equal(restarted.runtime.runCalls[0].input.runId, next.runId)
    const after = await waitForSnapshot(
      restarted.workbench,
      conversationId,
      (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
      'post-restart completion',
    )
    assert.deepEqual(
      after.messages.map((message) => `${message.role}:${message.text}`),
      ['user:中断前的问题', 'user:重启后的问题', 'assistant:重启后的回答'],
    )
  } finally {
    await restarted.workbench.close()
    await h.cleanup()
  }
})

test('restart converts an accepted intent whose open handshake never finished into unknown without binding or running', async () => {
  const temp = await tempRoot()
  try {
    const firstRuntime = new (await import('./fake-runtime.ts')).FakeRuntime()
    const never = new Promise<{ nativeSessionId: string }>(() => {})
    firstRuntime.openHandler = () => never
    const first = createWorkbench({
      runtime: firstRuntime,
      rootDir: temp.rootDir,
      workspaceId: scope.workspaceId,
      principalId: scope.principalId,
    })
    const conversationId = (await first.create(scope, uuid())).conversationId
    const requestId = uuid()
    await first.submit(scope, conversationId, { requestId, text: '握手未完成' })
    await waitFor(() => firstRuntime.openCalls.length === 1, 2000, 'pending open')
    assert.equal(firstRuntime.runCalls.length, 0)

    const secondRuntime = new (await import('./fake-runtime.ts')).FakeRuntime()
    const second = createWorkbench({
      runtime: secondRuntime,
      rootDir: temp.rootDir,
      workspaceId: scope.workspaceId,
      principalId: scope.principalId,
    })
    const snap = await second.snapshot(scope, conversationId)
    assert.equal(snap.latestRun?.state, 'unknown')
    assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
    assert.equal(snap.messages.length, 1)
    assert.equal(snap.lastSeq, 2)
    assert.equal(secondRuntime.openCalls.length, 0)
    assert.equal(secondRuntime.runCalls.length, 0)
    const replay = await second.submit(scope, conversationId, { requestId, text: '握手未完成' })
    assert.equal(replay.state, 'unknown')
    assert.equal(secondRuntime.runCalls.length, 0)
    await second.close()
  } finally {
    await temp.cleanup()
  }
})

test('atomic writes are checksummed, keep a readable backup, rotate state, and leave no temp files behind', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = async () => okEnd('持久化回答')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '持久化问题' })
    await waitForSnapshot(h.workbench, conversationId, (value) => value.latestRun?.state === 'completed', 'completion')

    const main = await readEnvelope(h.rootDir, 'state.json')
    const backup = await readEnvelope(h.rootDir, 'state.bak.json')
    assert.equal(main.format, 1)
    assert.equal(main.checksum, sha256(JSON.stringify(main.state)))
    assert.equal(backup.checksum, sha256(JSON.stringify(backup.state)))
    assert.equal(main.state.workspaceId, scope.workspaceId)
    assert.equal(main.state.currentConversationId, conversationId)
    const storedRun = main.state.conversations[0].runs[0]
    assert.equal(storedRun.state, 'completed')
    assert.equal(storedRun.finalText, '持久化回答')
    assert.equal(storedRun.runId, receipt.runId)
    // Backup is the previous readable version, not the current one.
    assert.ok(backup.state.conversations[0].runs[0].state !== 'completed' || backup.state.conversations[0].runs[0].seqFinal !== storedRun.seqFinal || backup.state.requests[0].state !== 'completed')
    const files = await readdir(join(h.rootDir, 'workbench'))
    assert.deepEqual(files.filter((name) => name.endsWith('.tmp') || name.startsWith('.state-')), [])
    assert.ok(files.includes('state.json'))
    assert.ok(files.includes('state.bak.json'))
    // Temp magic is absent from the persisted path helper contract.
    assert.equal(workbenchPaths(h.rootDir).statePath, join(h.rootDir, 'workbench', 'state.json'))
  } finally {
    await h.workbench.close()
    await h.cleanup()
  }
})

test('corrupt primary falls back to the valid backup; missing primary recovers from backup; both corrupt refuses to load or overwrite', async () => {
  const h = await createHarness()
  let conversationId = ''
  try {
    conversationId = await newConversation(h)
    h.runtime.runHandler = async () => okEnd('第一答')
    const first = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第一问' })
    await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === first.runId && value.latestRun.state === 'completed',
      'first completion',
    )
    h.runtime.runHandler = async () => okEnd('第二答')
    const second = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '第二问' })
    await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === second.runId && value.latestRun.state === 'completed',
      'second completion',
    )
    await h.workbench.close()
  } catch (error) {
    await h.cleanup()
    throw error
  }

  const statePath = join(h.rootDir, 'workbench', 'state.json')
  const backupPath = join(h.rootDir, 'workbench', 'state.bak.json')
  const validMain = await readFile(statePath, 'utf8')
  const validBackup = await readFile(backupPath, 'utf8')
  try {
    // 1. Corrupt primary, valid backup -> recover the previous readable state.
    await writeFile(statePath, '{"format":1,"checksum":"deadbeef","state":{"broken":true}}', 'utf8')
    const recovered = h.restart()
    try {
      const snap = await recovered.workbench.snapshot(scope, conversationId)
      assert.ok(snap.messages.length >= 2, 'recovered state is real history, not a silent empty init')
      assert.notEqual(snap.latestRun?.state, 'in_progress')
      assert.equal(recovered.runtime.runCalls.length, 0)
      // Repair on the next write: main is written cleanly and backup stays readable.
      recovered.runtime.runHandler = async () => okEnd('恢复后回答')
      const next = await recovered.workbench.submit(scope, conversationId, { requestId: uuid(), text: '恢复后问题' })
      await waitForSnapshot(
        recovered.workbench,
        conversationId,
        (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
        'post-recovery completion',
      )
      const repaired = await readEnvelope(h.rootDir, 'state.json')
      assert.equal(repaired.checksum, sha256(JSON.stringify(repaired.state)))
      assert.ok(repaired.state.conversations[0].runs.some((run) => run.runId === next.runId))
    } finally {
      await recovered.workbench.close()
    }

    // 2. Missing primary (crash between renames), valid backup -> recover.
    await writeFile(statePath, validMain, 'utf8')
    await writeFile(backupPath, validBackup, 'utf8')
    await unlink(statePath)
    const fromBackup = h.restart()
    try {
      const snap = await fromBackup.workbench.snapshot(scope, conversationId)
      assert.ok(snap.messages.length >= 2)
      assert.equal(fromBackup.runtime.runCalls.length, 0)
    } finally {
      await fromBackup.workbench.close()
    }

    // 3. Both files corrupt -> refuse to load, never silently initialize or overwrite.
    const corruptMain = '{"not":"valid"'
    const corruptBackup = '{"also":"broken"'
    await writeFile(statePath, corruptMain, 'utf8')
    await writeFile(backupPath, corruptBackup, 'utf8')
    const broken = h.restart()
    try {
      const status = await broken.workbench.status(scope)
      assert.equal(status.state, 'unavailable')
      assert.equal(status.error?.code, 'STORAGE_UNAVAILABLE')
      await expectRejects(broken.workbench.create(scope, uuid()), { code: 'STORAGE_UNAVAILABLE', status: 503 })
      await expectRejects(broken.workbench.snapshot(scope, conversationId), {
        code: 'STORAGE_UNAVAILABLE',
        status: 503,
      })
      await expectRejects(broken.workbench.submit(scope, conversationId, { requestId: uuid(), text: '不能写入' }), {
        code: 'STORAGE_UNAVAILABLE',
        status: 503,
      })
      assert.equal(await readFile(statePath, 'utf8'), corruptMain, 'corrupt primary is untouched')
      assert.equal(await readFile(backupPath, 'utf8'), corruptBackup, 'corrupt backup is untouched')
      const files = await readdir(join(h.rootDir, 'workbench'))
      assert.deepEqual(files.filter((name) => name.endsWith('.tmp')), [])
    } finally {
      await broken.workbench.close()
    }
  } finally {
    await h.cleanup()
  }
})

test('corrupt state without any backup refuses to load; a state file from another workspace is refused', async () => {
  const temp = await tempRoot()
  try {
    const runtime = new (await import('./fake-runtime.ts')).FakeRuntime()
    runtime.runHandler = async () => okEnd('好')
    const first = createWorkbench({
      runtime,
      rootDir: temp.rootDir,
      workspaceId: 'workspace-one',
      principalId: scope.principalId,
    })
    const firstScope = { workspaceId: 'workspace-one', principalId: scope.principalId }
    const conversationId = (await first.create(firstScope, uuid())).conversationId
    const requestId = uuid()
    await first.submit(firstScope, conversationId, { requestId, text: '之前的问题' })
    const deadline = Date.now() + 3000
    let snap = await first.snapshot(firstScope, conversationId)
    while (snap.latestRun?.state !== 'completed' && Date.now() < deadline) {
      await new Promise<void>((resolve) => setTimeout(resolve, 2))
      snap = await first.snapshot(firstScope, conversationId)
    }
    assert.equal(snap.latestRun?.state, 'completed')

    // Different workspace id on the same directory must be refused untouched.
    const wrongWorkspace = createWorkbench({
      runtime,
      rootDir: temp.rootDir,
      workspaceId: 'workspace-two',
      principalId: scope.principalId,
    })
    const snapBefore = await readFile(join(temp.rootDir, 'workbench', 'state.json'), 'utf8')
    const wrongStatus = await wrongWorkspace.status({ workspaceId: 'workspace-two', principalId: scope.principalId })
    assert.equal(wrongStatus.state, 'unavailable')
    assert.equal(wrongStatus.error?.code, 'STORAGE_UNAVAILABLE')
    await expectRejects(wrongWorkspace.create({ workspaceId: 'workspace-two', principalId: scope.principalId }, uuid()), {
      code: 'STORAGE_UNAVAILABLE',
      status: 503,
    })
    assert.equal(await readFile(join(temp.rootDir, 'workbench', 'state.json'), 'utf8'), snapBefore)
    await wrongWorkspace.close()
    await first.close()

    // Corrupt the only state file (no backup) and ensure no silent re-init.
    const statePath = join(temp.rootDir, 'workbench', 'state.json')
    await unlink(join(temp.rootDir, 'workbench', 'state.bak.json'))
    const corrupt = '{"format":1,"checksum":"' + '0'.repeat(64) + '","state":{}}'
    await writeFile(statePath, corrupt, 'utf8')
    const brokenRuntime = new (await import('./fake-runtime.ts')).FakeRuntime()
    const broken = createWorkbench({
      runtime: brokenRuntime,
      rootDir: temp.rootDir,
      workspaceId: 'workspace-one',
      principalId: scope.principalId,
    })
    const status = await broken.status(firstScope)
    assert.equal(status.state, 'unavailable')
    assert.equal(status.error?.code, 'STORAGE_UNAVAILABLE')
    assert.equal(await readFile(statePath, 'utf8'), corrupt)
    assert.equal(brokenRuntime.openCalls.length, 0)
    assert.equal(brokenRuntime.runCalls.length, 0)
    await broken.close()
    assert.equal(brokenRuntime.closeCalls, 1)
  } finally {
    await temp.cleanup()
  }
})

test('write failure on the running transition prevents runtime.run, settles unknown, and restart never runs the intent', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const inner = new FileWorkbenchStore(h.rootDir)
    let saves = 0
    const store = {
      load: () => inner.load(),
      save: async (state: PersistedState): Promise<void> => {
        saves += 1
        if (saves === 2) throw new Error('disk full at running transition')
        await inner.save(state)
      },
    }
    const runtime = h.runtime
    runtime.runHandler = async () => okEnd('不应出现的回答')
    const wb = createWorkbench({
      runtime,
      store,
      workspaceId: scope.workspaceId,
      principalId: scope.principalId,
    })
    const frames: Array<EventFrame | ResyncFrame> = []
    await wb.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const requestId = uuid()
    const receipt = await wb.submit(scope, conversationId, { requestId, text: '登记后调用前失败' })
    // Save 1: accepted intent with started frame. Save 2 (running) fails.
    await waitFor(() => saves >= 2, 2000, 'running transition persist attempt')
    await waitFor(() => runtime.openCalls.length === 1, 2000, 'open handshake')
    assert.equal(runtime.runCalls.length, 0, 'runtime.run must not be called after intent write failure')
    assert.equal(runtime.stopCalls.length, 0)
    const snap = await waitForSnapshot(
      wb,
      conversationId,
      (value) => value.latestRun?.state === 'unknown',
      'unknown after running write failure',
    )
    assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
    assert.deepEqual(frames.map((frame) => frame.type), ['started', 'unknown'])
    assert.equal(snap.messages.length, 1)
    await expectRejects(wb.submit(scope, conversationId, { requestId: uuid(), text: '继续' }), {
      code: 'STORAGE_UNAVAILABLE',
      status: 503,
    })
    // A retry of the same request id replays the in-memory unknown receipt
    // without dispatching; any new request id is refused while storage is faulted.
    const replayBeforeRestart = await wb.submit(scope, conversationId, {
      requestId,
      text: '登记后调用前失败',
    })
    assert.equal(replayBeforeRestart.state, 'unknown')
    assert.equal(replayBeforeRestart.runId, receipt.runId)
    assert.equal(runtime.runCalls.length, 0)
    await expectRejects(wb.submit(scope, conversationId, { requestId: uuid(), text: '另一问' }), {
      code: 'STORAGE_UNAVAILABLE',
      status: 503,
    })
    await wb.close()

    // On-disk state is still the durable accepted intent. Restart turns it
    // into unknown and must not invoke runtime.run or runtime.open.
    const restarted = h.restart()
    try {
      const recovered = await restarted.workbench.snapshot(scope, conversationId)
      assert.equal(recovered.latestRun?.state, 'unknown')
      assert.equal(recovered.messages.length, 1)
      assert.equal(restarted.runtime.runCalls.length, 0, 'no model call after restart')
      assert.equal(restarted.runtime.openCalls.length, 0)
      const replay = await restarted.workbench.submit(scope, conversationId, {
        requestId,
        text: '登记后调用前失败',
      })
      assert.equal(replay.state, 'unknown')
      assert.equal(restarted.runtime.runCalls.length, 0)
      assert.equal(restarted.runtime.openCalls.length, 0)
    } finally {
      await restarted.workbench.close()
    }
  } finally {
    await h.cleanup()
  }
})

test('write failure while persisting a completed answer turns it unknown, drops the answer, and restart never reruns', async () => {
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    const inner = new FileWorkbenchStore(h.rootDir)
    let saves = 0
    const store = {
      load: () => inner.load(),
      save: async (state: PersistedState): Promise<void> => {
        saves += 1
        if (saves === 3) throw new Error('disk full at terminal persist')
        await inner.save(state)
      },
    }
    const runtime = h.runtime
    runtime.runHandler = async () => okEnd('这份答案未能落盘')
    const wb = createWorkbench({
      runtime,
      store,
      workspaceId: scope.workspaceId,
      principalId: scope.principalId,
    })
    const frames: Array<EventFrame | ResyncFrame> = []
    await wb.subscribe(scope, conversationId, 0, (frame) => frames.push(frame))
    const requestId = uuid()
    const receipt = await wb.submit(scope, conversationId, { requestId, text: '回答落盘失败' })
    await waitFor(() => saves >= 3, 2000, 'terminal persist attempt')
    await waitFor(() => frames.some((frame) => frame.type === 'unknown'), 2000, 'unknown frame')
    assert.equal(runtime.runCalls.length, 1, 'the model ran exactly once')
    const snap = await wb.snapshot(scope, conversationId)
    assert.equal(snap.latestRun?.state, 'unknown')
    assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
    assert.ok(snap.error?.message.includes('写入失败'))
    assert.deepEqual(snap.messages, [{ runId: receipt.runId, role: 'user', text: '回答落盘失败' }])
    assert.deepEqual(frames.map((frame) => frame.type), ['started', 'unknown'], 'unpersisted answer is not emitted as completed')
    await expectRejects(wb.submit(scope, conversationId, { requestId: uuid(), text: '继续' }), {
      code: 'STORAGE_UNAVAILABLE',
      status: 503,
    })
    await wb.close()

    const restarted = h.restart()
    try {
      const recovered = await restarted.workbench.snapshot(scope, conversationId)
      assert.equal(recovered.latestRun?.state, 'unknown')
      assert.equal(recovered.messages.length, 1, 'unpersisted answer is absent after restart')
      assert.equal(recovered.messages[0].role, 'user')
      assert.equal(restarted.runtime.runCalls.length, 0, 'no automatic rerun after restart')
      assert.equal(restarted.runtime.openCalls.length, 0)
      const replay = await restarted.workbench.submit(scope, conversationId, { requestId, text: '回答落盘失败' })
      assert.equal(replay.state, 'unknown')
      assert.equal(restarted.runtime.runCalls.length, 0)
    } finally {
      await restarted.workbench.close()
    }
  } finally {
    await h.cleanup()
  }
})

test('failure of the atomic rename leaves the previous readable version recoverable and ignores stale temp files', async () => {
  // Model a crash between rotating the previous state and installing the new
  // file: only the backup exists on disk. A fresh store must recover it.
  const h = await createHarness()
  try {
    const conversationId = await newConversation(h)
    h.runtime.runHandler = async () => okEnd('保持可读')
    const receipt = await h.workbench.submit(scope, conversationId, { requestId: uuid(), text: '落盘' })
    await waitForSnapshot(
      h.workbench,
      conversationId,
      (value) => value.latestRun?.runId === receipt.runId && value.latestRun.state === 'completed',
      'completion',
    )
    await h.workbench.close()
    const paths = workbenchPaths(h.rootDir)
    const backup = await readEnvelope(h.rootDir, 'state.bak.json')
    assert.equal(backup.checksum, sha256(JSON.stringify(backup.state)))
    // Install a half-written temp file left by a crash and remove main.
    await writeFile(join(paths.dataDir, '.state-crash-1.tmp'), '{"format":1,"checksum":"partial', 'utf8')
    await unlink(paths.statePath)
    const recovered = h.restart()
    try {
      const snap = await recovered.workbench.snapshot(scope, conversationId)
      // The backup was the in-flight running intent; it is recovered as
      // history and converted to unknown rather than silently re-initialized.
      assert.equal(snap.messages.length, 1)
      assert.equal(snap.messages[0].role, 'user')
      assert.equal(snap.latestRun?.state, 'unknown')
      assert.equal(snap.error?.code, 'OUTCOME_UNKNOWN')
      // New durable work after recovery succeeds and writes a valid main file.
      recovered.runtime.runHandler = async () => okEnd('恢复后的回答')
      const next = await recovered.workbench.submit(scope, conversationId, { requestId: uuid(), text: '恢复后的问题' })
      await waitForSnapshot(
        recovered.workbench,
        conversationId,
        (value) => value.latestRun?.runId === next.runId && value.latestRun.state === 'completed',
        'post-crash completion',
      )
      const main = await readEnvelope(h.rootDir, 'state.json')
      assert.equal(main.checksum, sha256(JSON.stringify(main.state)))
      const files = await readdir(paths.dataDir)
      assert.ok(files.filter((name) => name.endsWith('.tmp')).length <= 1, 'new save created no leftover temp file')
    } finally {
      await recovered.workbench.close()
    }
  } finally {
    await h.cleanup()
  }
})
