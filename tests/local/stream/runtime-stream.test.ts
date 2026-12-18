import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { RuntimeDiagnostic } from '../../../server/runtime/harness.ts'
import { findAssistantStreamPatch } from '../../../server/runtime/assistant-stream.ts'
import { writeSubscriptionConfig } from '../../../server/runtime/config.ts'
import { createRuntime } from '../../../server/runtime/index.ts'
import type { RuntimeDelta } from '../../../shared/runtime-port.ts'
import { createFakeSdk, deferred, fakeSdkLoader, type FakeRunResult } from '../runtime/fake-sdk.ts'
import { FakePluginClient, readStreamTarget, waitFor } from './fake-plugin.ts'

const MODEL = 'gpt-6.3-astra'
const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'no996-stream-runtime-'))
  tempDirs.push(dir)
  return dir
}

test.after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

interface Bundle {
  root: string
  fake: ReturnType<typeof createFakeSdk>
  runtime: ReturnType<typeof createRuntime>
  diagnostics: RuntimeDiagnostic[]
  nativeSessionId: string
}

async function readyBundle(
  options: {
    assistantStreamPatchPath?: string | null
    teamModePatchPath?: string | null
    doubaoCliPatchPath?: string | null
  } = {},
): Promise<Bundle> {
  const root = tempDir()
  writeSubscriptionConfig(join(root, 'subscription.json'), MODEL)
  const fake = createFakeSdk()
  const diagnostics: RuntimeDiagnostic[] = []
  const runtime = createRuntime({
    rootDir: root,
    env: { PATH: 'C:\\Windows\\System32', APPDATA: join(root, 'appdata') },
    loadSdk: fakeSdkLoader(fake),
    onDiagnostic: (entry) => diagnostics.push(entry),
    ...(options.assistantStreamPatchPath !== undefined
      ? { assistantStreamPatchPath: options.assistantStreamPatchPath }
      : {}),
    ...(options.teamModePatchPath !== undefined
      ? { teamModePatchPath: options.teamModePatchPath }
      : {}),
    ...(options.doubaoCliPatchPath !== undefined
      ? { doubaoCliPatchPath: options.doubaoCliPatchPath }
      : {}),
  })
  assert.equal((await runtime.start()).state, 'ready')
  const opened = await runtime.open({})
  return { root, fake, runtime, diagnostics, nativeSessionId: opened.nativeSessionId }
}

function okResult(sessionId: string, text: string): FakeRunResult {
  return { sessionId, finalResponse: text, finishReason: 'completed', events: [], notifications: [] }
}

test('runtime launches with the local patch and loopback credentials; live status requires authentication', async () => {
  const bundle = await readyBundle()
  const { fake, runtime, diagnostics } = bundle
  const harness = fake.last()
  const options = harness.options as {
    patches?: string[]
    env: Record<string, string | undefined>
  }
  assert.ok(Array.isArray(options.patches))
  assert.equal(options.patches!.length, 3)
  assert.match(options.patches![0]!, /plugins[\\/]assistant-stream[\\/]cordis\.patch\.yml$/)
  assert.match(options.patches![1]!, /plugins[\\/]team-mode[\\/]cordis\.patch\.yml$/)
  assert.match(options.patches![2]!, /plugins[\\/]doubao-cli[\\/]cordis\.patch\.yml$/)
  const target = readStreamTarget(harness.options)
  assert.match(target.url, /^tcp:\/\/127\.0\.0\.1:\d+$/)
  assert.match(target.token, /^[0-9a-f]{64}$/)
  assert.equal(target.token, (harness.options as any).env.WORKBENCH_ASSISTANT_STREAM_TOKEN)
  assert.equal((await runtime.start()).streamMode, 'final')

  const client = await FakePluginClient.connect(target)
  await waitFor(async () => (await runtime.start()).streamMode === 'live', 2000, 'live status after hello')
  assert.equal(
    diagnostics.some((entry) => entry.type === 'stream' && entry.event === 'authenticated'),
    true,
  )
  const serialized = JSON.stringify(diagnostics)
  assert.equal(serialized.includes(target.token), false)
  assert.equal(serialized.includes(target.url), false)
  assert.equal(serialized.includes(bundle.root), false)

  await client.close()
  await waitFor(async () => (await runtime.start()).streamMode === 'final', 2000, 'final status after disconnect')
  assert.equal(
    diagnostics.some((entry) => entry.type === 'stream' && entry.event === 'disconnected'),
    true,
  )
  await runtime.close()
})

test('disabling the stream patch keeps the adapter in final mode with no bridge env', async () => {
  const bundle = await readyBundle({ assistantStreamPatchPath: null, teamModePatchPath: null, doubaoCliPatchPath: null })
  const harness = bundle.fake.last()
  const options = harness.options as {
    patches?: string[]
    env: Record<string, string | undefined>
  }
  assert.equal(options.patches, undefined)
  assert.equal(options.env.WORKBENCH_ASSISTANT_STREAM_URL, undefined)
  assert.equal(options.env.WORKBENCH_ASSISTANT_STREAM_TOKEN, undefined)
  assert.equal((await bundle.runtime.start()).streamMode, 'final')
  assert.equal(
    bundle.diagnostics.some((entry) => entry.type === 'stream'),
    false,
  )
  await bundle.runtime.close()
})

test('text-delta frames append in order, duplicates are dropped, and the SDK final result stays authoritative', async () => {
  const { fake, runtime, nativeSessionId, diagnostics, root } = await readyBundle()
  const harness = fake.last()
  const deltas: RuntimeDelta[] = []
  const clients: FakePluginClient[] = []
  harness.runImpl = async (call) => {
    const client = await FakePluginClient.connectToHarness(harness.options)
    clients.push(client)
    client.start(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1 })
    client.chunk(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1, index: 0, text: '青' })
    client.chunk(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1, index: 0, text: '青' })
    client.chunk(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1, index: 1, text: '竹' })
    client.end(call.sessionId, call.sessionId, {
      attemptId: 'a1',
      revision: 1,
      index: 2,
      outcome: { kind: 'committed', eventType: 'assistant/message' },
    })
    await waitFor(
      () => deltas.filter((part) => part.kind === 'append').map((part) => part.text).join('') === '青竹',
      2000,
      'live preview deltas',
    )
    return okResult(call.sessionId, '青竹最终答案')
  }
  try {
    const end = await runtime.run({ nativeSessionId, runId: 'run-live-1', text: '只回复代号' }, (part) =>
      deltas.push(part),
    )
    assert.deepEqual(end, { kind: 'ok', text: '青竹最终答案', finishReason: 'completed' })
    assert.deepEqual(deltas, [
      { kind: 'append', text: '青' },
      { kind: 'append', text: '竹' },
    ])
    assert.equal((await runtime.start()).streamMode, 'live')
    const serialized = JSON.stringify(diagnostics)
    assert.equal(serialized.includes('青'), false)
    assert.equal(serialized.includes(nativeSessionId), false)
    assert.equal(serialized.includes(root), false)
  } finally {
    for (const client of clients) await client.close()
    await runtime.close()
  }
})

test('abandoned and assistant/attempt settlements clear the temporary preview before a retry', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  let client: FakePluginClient | undefined
  const outcomes: Array<{
    first: { kind: 'abandoned' } | { kind: 'committed'; eventType: 'assistant/attempt' }
    runId: string
    finalText: string
  }> = [
    { first: { kind: 'abandoned' }, runId: 'run-discard-1', finalText: '最终一' },
    {
      first: { kind: 'committed', eventType: 'assistant/attempt' },
      runId: 'run-discard-2',
      finalText: '最终二',
    },
  ]
  try {
    for (const [index, scenario] of outcomes.entries()) {
      const deltas: RuntimeDelta[] = []
      const prefix = `r${index + 1}`
      harness.runImpl = async (call) => {
        if (client === undefined) client = await FakePluginClient.connectToHarness(harness.options)
        client.start(call.sessionId, call.sessionId, { attemptId: `${prefix}-temp`, revision: 1 })
        client.chunk(call.sessionId, call.sessionId, {
          attemptId: `${prefix}-temp`,
          revision: 1,
          index: 0,
          text: '临时',
        })
        client.end(call.sessionId, call.sessionId, {
          attemptId: `${prefix}-temp`,
          revision: 1,
          index: 1,
          outcome: scenario.first,
        })
        await waitFor(
          () =>
            deltas.some((part) => part.kind === 'append' && part.text === '临时') &&
            deltas.some((part) => part.kind === 'replace' && part.text === ''),
          2000,
          'discard preview',
        )
        client.start(call.sessionId, call.sessionId, { attemptId: `${prefix}-ok`, revision: 2 })
        client.chunk(call.sessionId, call.sessionId, {
          attemptId: `${prefix}-ok`,
          revision: 2,
          index: 0,
          text: '正式',
        })
        client.end(call.sessionId, call.sessionId, {
          attemptId: `${prefix}-ok`,
          revision: 2,
          index: 1,
          outcome: { kind: 'committed', eventType: 'assistant/message' },
        })
        await waitFor(
          () => deltas.some((part) => part.kind === 'append' && part.text === '正式'),
          2000,
          'retry preview',
        )
        return okResult(call.sessionId, scenario.finalText)
      }
      const end = await runtime.run(
        { nativeSessionId, runId: scenario.runId, text: '重试测试' },
        (part) => deltas.push(part),
      )
      assert.equal(end.kind, 'ok')
      assert.equal(end.kind === 'ok' && end.text, scenario.finalText)
      assert.deepEqual(deltas, [
        { kind: 'append', text: '临时' },
        { kind: 'replace', text: '' },
        { kind: 'append', text: '正式' },
      ])
    }
  } finally {
    await client?.close()
    await runtime.close()
  }
})

test('connection loss clears live preview, degrades status to final, and the completed result still lands', async () => {
  const { fake, runtime, nativeSessionId, diagnostics } = await readyBundle()
  const harness = fake.last()
  const deltas: RuntimeDelta[] = []
  harness.runImpl = async (call) => {
    const client = await FakePluginClient.connectToHarness(harness.options)
    client.start(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1 })
    client.chunk(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1, index: 0, text: '半句' })
    await waitFor(() => deltas.some((part) => part.kind === 'append'), 2000, 'preview before drop')
    await waitFor(async () => (await runtime.start()).streamMode === 'live', 2000, 'live before drop')
    await client.close()
    await waitFor(() => deltas.some((part) => part.kind === 'replace' && part.text === ''), 2000, 'replace on drop')
    await waitFor(async () => (await runtime.start()).streamMode === 'final', 2000, 'final after drop')
    return okResult(call.sessionId, '断线后的完整结果')
  }
  const end = await runtime.run({ nativeSessionId, runId: 'run-drop', text: '长回答' }, (part) =>
    deltas.push(part),
  )
  assert.deepEqual(end, { kind: 'ok', text: '断线后的完整结果', finishReason: 'completed' })
  assert.deepEqual(deltas, [
    { kind: 'append', text: '半句' },
    { kind: 'replace', text: '' },
  ])
  assert.equal(
    diagnostics.some((entry) => entry.type === 'stream' && entry.event === 'disconnected'),
    true,
  )
  await runtime.close()
})

test('frames for a subagent or another session/agent never reach the root run preview', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  const deltas: RuntimeDelta[] = []
  let client: FakePluginClient | undefined
  harness.runImpl = async (call) => {
    client = await FakePluginClient.connectToHarness(harness.options)
    client.start('sub-session', 'sub-session')
    client.chunk('sub-session', 'sub-session', { index: 0, text: '子代理内容' })
    client.start(call.sessionId, 'other-agent')
    client.chunk(call.sessionId, 'other-agent', { index: 0, text: '错误 agent' })
    await new Promise((resolve) => setTimeout(resolve, 60))
    assert.deepEqual(deltas, [])
    client.start(call.sessionId, call.sessionId, { attemptId: 'root-attempt', revision: 1 })
    client.chunk(call.sessionId, call.sessionId, {
      attemptId: 'root-attempt',
      revision: 1,
      index: 0,
      text: '根回答',
    })
    await waitFor(() => deltas.length === 1, 2000, 'root delta')
    return okResult(call.sessionId, '根回答')
  }
  try {
    const end = await runtime.run({ nativeSessionId, runId: 'run-agent-filter', text: '你好' }, (part) =>
      deltas.push(part),
    )
    assert.equal(end.kind, 'ok')
    assert.deepEqual(deltas, [{ kind: 'append', text: '根回答' }])
  } finally {
    await client?.close()
    await runtime.close()
  }
})

test('stop during a live run closes the bridge, settles stopped, and suppresses late deltas', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  const deltas: RuntimeDelta[] = []
  let client: FakePluginClient | undefined
  const pending = deferred<FakeRunResult>()
  harness.runImpl = async (call) => {
    client = await FakePluginClient.connectToHarness(harness.options)
    client.start(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1 })
    client.chunk(call.sessionId, call.sessionId, { attemptId: 'a1', revision: 1, index: 0, text: '前半' })
    await waitFor(() => deltas.length === 1, 2000, 'preview before stop')
    return await pending.promise
  }
  const runPromise = runtime.run({ nativeSessionId, runId: 'run-live-stop', text: '长回答' }, (part) =>
    deltas.push(part),
  )
  await waitFor(() => deltas.length === 1, 2000, 'live preview before stop')
  assert.equal(await runtime.stop('run-live-stop'), 'closed')
  const end = await runPromise
  assert.equal(end.kind, 'failed')
  assert.match(end.kind === 'failed' ? end.error.message : '', /已停止/)
  await client!.waitClosed(2000)
  const lengthAtStop = deltas.length
  client!.chunk(nativeSessionId, nativeSessionId, { attemptId: 'a1', revision: 1, index: 1, text: '迟到' })
  await new Promise((resolve) => setTimeout(resolve, 50))
  assert.deepEqual(deltas, [{ kind: 'append', text: '前半' }])
  assert.equal(deltas.length, lengthAtStop)
  assert.equal((await runtime.start()).streamMode, 'final')
  pending.resolve(okResult(nativeSessionId, '不应被采用'))
  await runtime.close()
})

test('patch discovery finds the repository-owned plugin and its files exist', () => {
  const patch = findAssistantStreamPatch()
  assert.ok(patch !== undefined)
  assert.equal(existsSync(patch!), true)
  assert.match(patch!, /plugins[\\/]assistant-stream[\\/]cordis\.patch\.yml$/)
})
