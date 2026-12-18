import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { findAssistantStreamPatch } from '../../../server/runtime/assistant-stream.ts'
import { createRuntime } from '../../../server/runtime/index.ts'
import type { RuntimeDiagnostic } from '../../../server/runtime/harness.ts'
import { findTeamModePatch } from '../../../server/team/index.ts'
import { createFakeSdk, fakeSdkLoader } from '../runtime/fake-sdk.ts'
import { notification, tempRoot } from './helpers.ts'

const MODEL = 'gpt-6.3-astra'
const ROOT_ID = 'native-run-root-01'
const CHILD_ID = 'native-run-child-01'

function patchOptions(overrides: Record<string, unknown> = {}) {
  return {
    rootDir: tempRoot(),
    model: MODEL,
    env: { PATH: 'C:\\Windows\\System32' },
    ...overrides,
  }
}

test('team-mode patch enables native agent-team by config row only', () => {
  const patchPath = findTeamModePatch()
  assert.ok(patchPath !== undefined)
  assert.match(patchPath!, /plugins[\\/]team-mode[\\/]cordis\.patch\.yml$/)
  assert.equal(existsSync(patchPath!), true)
  const text = readFileSync(patchPath!, 'utf8')
  assert.match(text, /^- id: agent-team$/m)
  assert.match(text, /^\s+maxTasks: 256$/m)
  assert.match(text, /^\s+defaultEnabled: true$/m)
  // No module insertion: only the existing native row's config is set.
  assert.equal(/^\s*-?\s*insert:/m.test(text), false)
})

test('runtime appends the team-mode patch beside assistant-stream and forwards raw root notifications', async () => {
  const fake = createFakeSdk()
  const diagnostics: RuntimeDiagnostic[] = []
  const observed: Array<{ rootId: string; notification: unknown }> = []
  const rootDir = tempRoot()
  const runtime = createRuntime(patchOptions({
    rootDir,
    loadSdk: fakeSdkLoader(fake),
    onDiagnostic: (entry) => diagnostics.push(entry),
    onNativeNotification: (rootId, n) => observed.push({ rootId, notification: n }),
  }) as any)
  try {
    assert.equal((await runtime.start()).state, 'ready')
    const opened = await runtime.open({})
    const nativeSessionId = opened.nativeSessionId
    const harness = fake.last()
    const options = harness.options as { patches?: string[]; env: Record<string, string | undefined> }
    assert.ok(Array.isArray(options.patches))
    assert.equal(options.patches!.length, 3)
    assert.match(options.patches![0]!, /plugins[\\/]assistant-stream[\\/]cordis\.patch\.yml$/)
    assert.match(options.patches![1]!, /plugins[\\/]team-mode[\\/]cordis\.patch\.yml$/)
    assert.match(options.patches![2]!, /plugins[\\/]doubao-cli[\\/]cordis\.patch\.yml$/)
    // The assistant-stream bridge wiring is unchanged.
    assert.match(options.env.WORKBENCH_ASSISTANT_STREAM_URL ?? '', /^tcp:\/\/127\.0\.0\.1:\d+$/)
    assert.match(options.env.WORKBENCH_ASSISTANT_STREAM_TOKEN ?? '', /^[0-9a-f]{64}$/)

    const rawToolCall = notification('session.event', {
      sessionId: nativeSessionId,
      event: {
        type: 'tool/call',
        time: 1_700_000_100_000,
        data: { callId: 'call-raw-1', name: 'bash', arguments: '{"private":"RAW_ARGUMENT_SECRET"}' },
      },
    })
    const rawStarted = notification('subagent.started', { parentSessionId: nativeSessionId, childSessionId: CHILD_ID })
    const rawFinished = notification('subagent.finished', {
      parentSessionId: nativeSessionId,
      childSessionId: CHILD_ID,
      status: 'ok',
      stopReason: 'completed',
      provider: 'spawn',
      lastAssistantMessage: [{ type: 'text', text: 'RAW_FINISHED_SECRET' }],
    })
    harness.runImpl = async (call) => {
      assert.equal(call.sessionId, nativeSessionId)
      call.onNotification(notification('session.status', { sessionId: nativeSessionId, status: 'running' }))
      call.onNotification(rawStarted)
      call.onNotification(rawToolCall)
      call.onNotification(rawFinished)
      call.onNotification(notification('session.status', { sessionId: nativeSessionId, status: 'idle' }))
      return { sessionId: call.sessionId, finalResponse: '收到', finishReason: 'completed', events: [], notifications: [] }
    }
    const end = await runtime.run({ nativeSessionId, runId: 'run-team-1', text: '安排一下' }, () => {})
    assert.deepEqual(end, { kind: 'ok', text: '收到', finishReason: 'completed' })
    assert.equal(observed.length, 5)
    for (const entry of observed) assert.equal(entry.rootId, nativeSessionId)
    assert.deepEqual(observed[0]!.notification, notification('session.status', { sessionId: nativeSessionId, status: 'running' }))
    assert.deepEqual(observed[1]!.notification, rawStarted)
    assert.deepEqual(observed[2]!.notification, rawToolCall)
    assert.deepEqual(observed[4]!.notification, notification('session.status', { sessionId: nativeSessionId, status: 'idle' }))

    // The diagnostic log stays sanitized and never receives raw arguments or text.
    const serialized = JSON.stringify(diagnostics)
    for (const secret of ['RAW_ARGUMENT_SECRET', 'RAW_FINISHED_SECRET', nativeSessionId, rootDir, 'private']) {
      assert.equal(serialized.includes(secret), false, `diagnostics must not contain ${secret}`)
    }
    const notifEntries = diagnostics.filter((entry) => entry.type === 'notification')
    assert.equal(notifEntries.length, 5)
    const ids = new Set(observed.map((entry) => (entry.notification as any).method))
    assert.deepEqual([...ids].sort(), ['session.event', 'session.status', 'subagent.finished', 'subagent.started'])
  } finally {
    await runtime.close()
    rmSync(rootDir, { recursive: true, force: true })
  }
})

test('observer exceptions are isolated from the run result, stream and diagnostics', async () => {
  const fake = createFakeSdk()
  const diagnostics: RuntimeDiagnostic[] = []
  const rootDir = tempRoot()
  let calls = 0
  const runtime = createRuntime(patchOptions({
    rootDir,
    loadSdk: fakeSdkLoader(fake),
    onDiagnostic: (entry) => diagnostics.push(entry),
    onNativeNotification: () => {
      calls += 1
      throw new Error('observer exploded with secret')
    },
  }) as any)
  try {
    await runtime.start()
    const { nativeSessionId } = await runtime.open({})
    const harness = fake.last()
    const deltas: unknown[] = []
    harness.runImpl = async (call) => {
      call.onNotification(notification('session.status', { sessionId: call.sessionId, status: 'running' }))
      call.onNotification(notification('subagent.started', { parentSessionId: call.sessionId, childSessionId: CHILD_ID }))
      call.onNotification(notification('session.status', { sessionId: call.sessionId, status: 'idle' }))
      return { sessionId: call.sessionId, finalResponse: '仍然正常完成', finishReason: 'completed', events: [], notifications: [] }
    }
    const end = await runtime.run({ nativeSessionId, runId: 'run-team-2', text: '你好' }, (part) => deltas.push(part))
    assert.deepEqual(end, { kind: 'ok', text: '仍然正常完成', finishReason: 'completed' })
    assert.deepEqual(deltas, [])
    assert.equal(calls, 3)
    assert.equal(diagnostics.filter((entry) => entry.type === 'notification').length, 3)
    assert.equal(JSON.stringify(diagnostics).includes('observer exploded'), false)
    assert.equal(await runtime.start().then((status) => status.state), 'ready')
  } finally {
    await runtime.close()
    rmSync(rootDir, { recursive: true, force: true })
  }
})

test('team, assistant-stream, and doubao-cli patches can each be disabled independently', async () => {
  // Team patch disabled: assistant-stream and doubao-cli remain.
  const fakeA = createFakeSdk()
  const rootA = tempRoot()
  const runtimeA = createRuntime(patchOptions({
    rootDir: rootA,
    loadSdk: fakeSdkLoader(fakeA),
    teamModePatchPath: null,
  }) as any)
  try {
    assert.equal((await runtimeA.start()).state, 'ready')
    const patches = (fakeA.last().options as { patches?: string[] }).patches
    assert.ok(Array.isArray(patches))
    assert.equal(patches!.length, 2)
    assert.match(patches![0]!, /plugins[\\/]assistant-stream[\\/]cordis\.patch\.yml$/)
    assert.match(patches![1]!, /plugins[\\/]doubao-cli[\\/]cordis\.patch\.yml$/)
  } finally {
    await runtimeA.close()
    rmSync(rootA, { recursive: true, force: true })
  }

  // Assistant-stream disabled: team-mode and doubao-cli remain.
  const fakeB = createFakeSdk()
  const rootB = tempRoot()
  const runtimeB = createRuntime(patchOptions({
    rootDir: rootB,
    model: MODEL,
    env: { PATH: 'C:\\Windows\\System32' },
    loadSdk: fakeSdkLoader(fakeB),
    assistantStreamPatchPath: null,
  }) as any)
  try {
    assert.equal((await runtimeB.start()).state, 'ready')
    const options = fakeB.last().options as { patches?: string[]; env: Record<string, string | undefined> }
    assert.ok(Array.isArray(options.patches))
    assert.equal(options.patches!.length, 2)
    assert.match(options.patches![0]!, /plugins[\\/]team-mode[\\/]cordis\.patch\.yml$/)
    assert.match(options.patches![1]!, /plugins[\\/]doubao-cli[\\/]cordis\.patch\.yml$/)
    assert.equal(options.env.WORKBENCH_ASSISTANT_STREAM_URL, undefined)
    assert.equal(options.env.WORKBENCH_ASSISTANT_STREAM_TOKEN, undefined)
  } finally {
    await runtimeB.close()
    rmSync(rootB, { recursive: true, force: true })
  }

  // Both disabled: no patch array at all.
  const fakeC = createFakeSdk()
  const rootC = tempRoot()
  const runtimeC = createRuntime(patchOptions({
    rootDir: rootC,
    loadSdk: fakeSdkLoader(fakeC),
    assistantStreamPatchPath: null,
    teamModePatchPath: null,
    doubaoCliPatchPath: null,
  }) as any)
  try {
    assert.equal((await runtimeC.start()).state, 'ready')
    assert.equal((fakeC.last().options as { patches?: string[] }).patches, undefined)
  } finally {
    await runtimeC.close()
    rmSync(rootC, { recursive: true, force: true })
  }

  assert.equal(typeof findAssistantStreamPatch(), 'string')
  assert.equal(existsSync(join(rootA, 'workbench', 'team', 'state.json')), false)
})
