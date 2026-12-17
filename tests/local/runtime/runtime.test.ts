import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { RuntimeDiagnostic } from '../../../server/runtime/harness.ts'
import { RuntimeError } from '../../../server/runtime/errors.ts'
import { createRuntime } from '../../../server/runtime/index.ts'
import { writeSubscriptionConfig } from '../../../server/runtime/config.ts'
import {
  FakeSession,
  createFakeSdk,
  deferred,
  fakeSdkLoader,
  namedError,
  type FakeHarness,
  type FakeRunResult,
} from './fake-sdk.ts'

const MODEL = 'gpt-6.3-astra'
const tempDirs: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'no996-runtime-'))
  tempDirs.push(dir)
  return dir
}

test.after(() => {
  for (const dir of tempDirs) rmSync(dir, { recursive: true, force: true })
})

interface HarnessBundle {
  root: string
  fake: ReturnType<typeof createFakeSdk>
  runtime: ReturnType<typeof createRuntime>
  diagnostics: RuntimeDiagnostic[]
}

function createBundle(options: { config?: boolean; model?: string; env?: NodeJS.ProcessEnv } = {}): HarnessBundle {
  const root = tempDir()
  if (options.config !== false) {
    writeSubscriptionConfig(join(root, 'subscription.json'), options.model ?? MODEL)
  }
  const fake = createFakeSdk()
  const diagnostics: RuntimeDiagnostic[] = []
  const runtime = createRuntime({
    rootDir: root,
    env: {
      APPDATA: join(root, 'appdata'),
      PATH: 'C:\\Windows\\System32',
      OPENAI_API_KEY: 'sk-parent-secret',
      DSH_HOME: 'C:\\desktop-dsh-home',
      ...options.env,
    },
    loadSdk: fakeSdkLoader(fake),
    onDiagnostic: (entry) => diagnostics.push(entry),
    initializeTimeoutMs: 1234,
    requestTimeoutMs: 5678,
    shutdownTimeoutMs: 9012,
    disposeEofGraceMs: 3456,
    disposeGraceMs: 7890,
  })
  return { root, fake, runtime, diagnostics }
}

async function readyBundle(options: { config?: boolean; model?: string } = {}): Promise<HarnessBundle & { nativeSessionId: string }> {
  const bundle = createBundle(options)
  const status = await bundle.runtime.start()
  assert.equal(status.state, 'ready')
  const opened = await bundle.runtime.open({})
  return { ...bundle, nativeSessionId: opened.nativeSessionId }
}

function okResult(sessionId: string, text = '收到'): FakeRunResult {
  return { sessionId, finalResponse: text, finishReason: 'completed', events: [], notifications: [] }
}

function notification(method: string, params: Record<string, unknown> = {}) {
  return { method, params }
}

test('missing model config yields setup_required without loading the SDK or creating private dirs', async () => {
  const { root, fake, runtime } = createBundle({ config: false })
  const status = await runtime.start()
  assert.equal(status.state, 'setup_required')
  assert.equal(status.provider, 'openai-codex')
  assert.equal(status.model, null)
  assert.equal(status.streamMode, 'final')
  assert.equal(status.error?.code, 'SETUP_REQUIRED')
  assert.equal(status.error?.action, 'setup')
  assert.equal(fake.loadCalls, 0)
  assert.equal(fake.harnesses.length, 0)
  assert.equal(existsSync(join(root, 'dsh-home')), false)
  assert.equal(existsSync(join(root, 'workspace')), false)
  await assert.rejects(
    () => runtime.open({}),
    (error: unknown) => error instanceof RuntimeError && error.failure.code === 'SETUP_REQUIRED',
  )
  await runtime.close()
})

test('start handshakes once with isolated workbench options and denies approval requests', async () => {
  const bundle = createBundle()
  const { root, fake, runtime } = bundle
  const first = await runtime.start()
  const second = await runtime.start()
  assert.deepEqual(first, second)
  assert.deepEqual(first, {
    state: 'ready',
    provider: 'openai-codex',
    model: MODEL,
    streamMode: 'final',
    error: null,
  })
  assert.equal(fake.loadCalls, 1)
  assert.equal(fake.harnesses.length, 1)
  const harness = fake.last()
  assert.equal(harness.startCalls, 1)
  assert.equal(harness.client.startCalls, 1)

  const options = harness.options as Record<string, any>
  assert.equal(options.profile, 'sdk')
  assert.equal(options.provider, 'openai-codex')
  assert.equal(options.model, MODEL)
  assert.equal(options.dshHome, join(root, 'dsh-home'))
  assert.equal(options.cwd, join(root, 'workspace'))
  assert.equal(options.approvalRequests, true)
  assert.equal(options.initializeTimeoutMs, 1234)
  assert.equal(options.requestTimeoutMs, 5678)
  assert.equal(options.shutdownTimeoutMs, 9012)
  assert.equal(options.disposeEofGraceMs, 3456)
  assert.equal(options.disposeGraceMs, 7890)
  assert.equal(options.env.DSH_HOME, join(root, 'dsh-home'))
  assert.equal(options.env.OPENAI_API_KEY, undefined)
  assert.doesNotMatch(options.env.PATH, /desktop/i)
  assert.equal(options.env.APPDATA, join(root, 'appdata'))
  assert.deepEqual(await options.onUserQuestion(), { cancelled: true })

  assert.equal(typeof harness.client.requestHandler, 'function')
  assert.deepEqual(await harness.client.requestHandler!('approval/request', {}), { outcome: 'rejected' })
  await assert.rejects(() => harness.client.requestHandler!('unsupported/request', {}))
  assert.equal(harness.client.startCalls, 1)
  await runtime.close()
})

test('explicit invalid model ids and SDK import failures fail closed with safe messages', async () => {
  const root = tempDir()
  const fake = createFakeSdk()
  const invalid = createRuntime({
    rootDir: root,
    model: 'bad model with spaces',
    loadSdk: fakeSdkLoader(fake),
  })
  const invalidStatus = await invalid.start()
  assert.equal(invalidStatus.state, 'setup_required')
  assert.equal(invalidStatus.error?.code, 'SETUP_REQUIRED')
  assert.equal(fake.loadCalls, 0)
  await invalid.close()

  const failing = createRuntime({
    rootDir: tempDir(),
    model: MODEL,
    loadSdk: async () => {
      throw new Error(`Cannot find package at C:\\Users\\private\\secret ${root}`)
    },
  })
  const status = await failing.start()
  assert.equal(status.state, 'unavailable')
  assert.equal(status.error?.code, 'SETUP_REQUIRED')
  assert.equal(status.error?.action, 'setup')
  assert.doesNotMatch(status.error!.message, /private|Cannot find/i)
  await failing.close()
})

test('start handshake errors are classified without exposing provider text or paths', async () => {
  const cases: Array<{
    name: string
    message: string
    state: string
    code: string
    action: string
  }> = [
    {
      name: 'JsonRpcResponseError',
      message: 'pi-ai provider "openai-codex" has no configured model "gpt-6.3-astra"',
      state: 'setup_required',
      code: 'MODEL_UNAVAILABLE',
      action: 'setup',
    },
    {
      name: 'JsonRpcResponseError',
      message: 'ChatGPT subscription is not signed in',
      state: 'setup_required',
      code: 'SUBSCRIPTION_AUTH',
      action: 'setup',
    },
    {
      name: 'JsonRpcResponseError',
      message: 'account quota exceeded; secret provider payload sk-live-123',
      state: 'unavailable',
      code: 'QUOTA_EXHAUSTED',
      action: 'review',
    },
    {
      name: 'JsonRpcResponseError',
      message: 'HTTP 429 Too Many Requests',
      state: 'unavailable',
      code: 'RATE_LIMITED',
      action: 'wait',
    },
    {
      name: 'JsonRpcResponseError',
      message: 'provider "openai-codex" has no adapter (token=secret)',
      state: 'setup_required',
      code: 'SETUP_REQUIRED',
      action: 'setup',
    },
    {
      name: 'Error',
      message: 'unexpected failure with sk-secret-token and C:\\Users\\private\\home',
      state: 'unavailable',
      code: 'RUNTIME_FAILED',
      action: 'review',
    },
  ]
  for (const item of cases) {
    const { fake, runtime, root, diagnostics } = createBundle()
    fake.harnesses.length = 0
    // Configure the fake before the harness is created by intercepting the constructor.
    const original = fake.module.DeepSeekHarness
    fake.module.DeepSeekHarness = function (options: Record<string, unknown>) {
      const harness = new (original as any)(options) as FakeHarness
      harness.startError = namedError(item.name, item.message, { code: -32603 })
      return harness
    } as any
    const status = await runtime.start()
    assert.equal(status.state, item.state, item.message)
    assert.equal(status.error?.code, item.code, item.message)
    assert.equal(status.error?.action, item.action, item.message)
    assert.doesNotMatch(status.error!.message, /secret|sk-|C:\\Users|pi-ai|HTTP/i)
    assert.ok(fake.last().closeCalls >= 1, 'failed handshake must clean up the owned process')
    const serialized = JSON.stringify(diagnostics)
    assert.equal(serialized.includes(root), false)
    assert.equal(serialized.includes('secret'), false)
    await runtime.close()
  }
})

test('aggregate init and cleanup failure is reported as unknown and keeps the instance closed', async () => {
  const { fake, runtime } = createBundle()
  const original = fake.module.DeepSeekHarness
  fake.module.DeepSeekHarness = function (options: Record<string, unknown>) {
    const harness = new (original as any)(options) as FakeHarness
    harness.startError = new AggregateError([new Error('init failed'), new Error('cleanup failed')], 'init and cleanup failed')
    return harness
  } as any
  const status = await runtime.start()
  assert.equal(status.state, 'unavailable')
  assert.equal(status.error?.code, 'OUTCOME_UNKNOWN')
  assert.equal(status.error?.action, 'review')
  const harness = fake.last()
  assert.ok(harness.closeCalls >= 1)
  const callsBefore = harness.startCalls
  const again = await runtime.start()
  assert.equal(again.state, 'unavailable')
  assert.equal(harness.startCalls, callsBefore, 'a failed start is memoized for this instance')
  await runtime.close()
})

test('open creates new native sessions and resumes only the requested persisted id', async () => {
  const { fake, runtime } = createBundle()
  assert.equal((await runtime.start()).state, 'ready')
  const harness = fake.last()
  const first = await runtime.open({})
  assert.equal(first.nativeSessionId, 'session-fake-1')
  assert.equal(harness.sessionCalls, 1)

  const resumed = await runtime.open({ nativeSessionId: 'saved-session-42' })
  assert.deepEqual(resumed, { nativeSessionId: 'saved-session-42' })
  assert.deepEqual(harness.resumeCalls, ['saved-session-42'])
  const cached = await runtime.open({ nativeSessionId: 'saved-session-42' })
  assert.deepEqual(cached, { nativeSessionId: 'saved-session-42' })
  assert.deepEqual(harness.resumeCalls, ['saved-session-42'])
  assert.equal(harness.sessionCalls, 1)

  harness.resumeError = namedError('JsonRpcResponseError', 'session saved-missing was not found')
  await assert.rejects(
    () => runtime.open({ nativeSessionId: 'saved-missing' }),
    (error: unknown) =>
      error instanceof RuntimeError &&
      error.failure.code === 'RESUME_FAILED' &&
      error.failure.action === 'review' &&
      !/saved-missing|not found/i.test(error.failure.message),
  )
  assert.equal(harness.sessionCalls, 1, 'resume failure must not create a substitute session')
  await assert.rejects(
    () => runtime.open({ nativeSessionId: '' }),
    (error: unknown) => error instanceof RuntimeError && error.failure.code === 'INVALID_INPUT',
  )
  await runtime.close()
})

test('run is final-only, sends exact text once, and emits sanitized notification facts', async () => {
  const { fake, runtime, diagnostics, root, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  harness.runImpl = async (call) => {
    call.onNotification(notification('session.status', { sessionId: call.sessionId, status: 'running' }))
    call.onNotification(
      notification('session.event', {
        sessionId: call.sessionId,
        event: {
          type: 'assistant/message',
          data: { message: { content: [{ type: 'text', text: '收到' }] } },
        },
      }),
    )
    call.onNotification(
      notification('session.event', {
        sessionId: call.sessionId,
        event: { type: 'turn/end', data: { reason: { kind: 'completed' } } },
      }),
    )
    call.onNotification(notification('session.status', { sessionId: call.sessionId, status: 'idle' }))
    return okResult(call.sessionId, '收到')
  }
  const deltas: unknown[] = []
  const text = '记住代号青竹，只回复收到'
  const end = await runtime.run({ nativeSessionId, runId: 'run-1', text }, (part) => deltas.push(part))
  assert.deepEqual(end, { kind: 'ok', text: '收到', finishReason: 'completed' })
  assert.deepEqual(deltas, [], 'no real incremental channel is verified, so no delta may be fabricated')
  assert.equal(harness.runCalls.length, 1)
  assert.equal(harness.runCalls[0]!.text, text)
  assert.equal(harness.runCalls[0]!.sessionId, nativeSessionId)

  const notificationEntries = diagnostics.filter((entry) => entry.type === 'notification')
  assert.ok(notificationEntries.length >= 4)
  assert.ok(
    notificationEntries.some(
      (entry) =>
        entry.type === 'notification' &&
        entry.eventType === 'assistant/message' &&
        entry.textLength === 2 &&
        entry.root === true,
    ),
  )
  assert.ok(
    notificationEntries.some(
      (entry) => entry.type === 'notification' && entry.finishKind === 'completed',
    ),
  )
  const serialized = JSON.stringify(diagnostics)
  assert.equal(serialized.includes('青竹'), false)
  assert.equal(serialized.includes('收到'), false)
  assert.equal(serialized.includes(nativeSessionId), false)
  assert.equal(serialized.includes(root), false)
  await runtime.close()
})

test('run validation rejects blanks, slash commands, oversized input, unknown sessions, and busy turns', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  const reject = async (text: string, code: string) => {
    const end = await runtime.run({ nativeSessionId, runId: 'bad', text }, () => {})
    assert.equal(end.kind, 'failed')
    assert.equal(end.kind === 'failed' && end.error.code, code)
  }
  await reject('  \n ', 'INVALID_INPUT')
  await reject('/compact', 'INVALID_INPUT')
  await reject('  /plan something', 'INVALID_INPUT')
  await reject('字'.repeat(12_001), 'INPUT_TOO_LARGE')
  const unknown = await runtime.run({ nativeSessionId: 'not-opened', runId: 'bad', text: '你好' }, () => {})
  assert.equal(unknown.kind, 'failed')
  assert.equal(unknown.kind === 'failed' && unknown.error.code, 'NOT_FOUND')
  assert.equal(harness.runCalls.length, 0)

  const started = deferred<void>()
  const gate = deferred<FakeRunResult>()
  harness.runImpl = async (call) => {
    started.resolve()
    return await gate.promise
  }
  const first = runtime.run({ nativeSessionId, runId: 'run-a', text: '第一条' }, () => {})
  await started.promise
  const busy = await runtime.run({ nativeSessionId, runId: 'run-b', text: '第二条' }, () => {})
  assert.equal(busy.kind, 'failed')
  assert.equal(busy.kind === 'failed' && busy.error.code, 'BUSY')
  assert.equal(harness.runCalls.length, 1)
  gate.resolve(okResult(nativeSessionId, '第一条完成'))
  assert.deepEqual(await first, { kind: 'ok', text: '第一条完成', finishReason: 'completed' })

  // Extra control-looking fields are not forwarded; only the exact text is sent.
  harness.runImpl = async (call) => okResult(call.sessionId, '好')
  const extras = { nativeSessionId, runId: 'run-c', text: '普通文本', model: 'other', cwd: '/', tools: [] } as any
  const ok = await runtime.run(extras, () => {})
  assert.equal(ok.kind, 'ok')
  assert.equal(harness.runCalls[1]!.text, '普通文本')
  assert.equal((harness.options as Record<string, unknown>).model, MODEL)
  await runtime.close()
})

test('run maps finish reasons, empty answers, mismatched sessions, and SDK errors safely', async () => {
  const { fake, runtime, nativeSessionId, diagnostics } = await readyBundle()
  const harness = fake.last()

  harness.runImpl = async (call) => ({
    sessionId: call.sessionId,
    finalResponse: 'provider diagnostic secret sk-raw',
    finishReason: 'error',
    events: [
      {
        type: 'turn/end',
        data: { reason: { kind: 'error', error: { code: 'QUOTA', message: 'secret quota detail' } } },
      },
    ],
  })
  let end = await runtime.run({ nativeSessionId, runId: 'r1', text: '你好' }, () => {})
  assert.equal(end.kind, 'failed')
  assert.equal(end.kind === 'failed' && end.error.code, 'QUOTA_EXHAUSTED')
  assert.equal(end.kind === 'failed' && end.error.action, 'review')
  assert.doesNotMatch(end.kind === 'failed' ? end.error.message : '', /secret|sk-|provider/i)

  harness.runImpl = async (call) => ({ ...okResult(call.sessionId), finalResponse: '   ' })
  end = await runtime.run({ nativeSessionId, runId: 'r2', text: '你好' }, () => {})
  assert.equal(end.kind, 'failed')
  assert.equal(end.kind === 'failed' && end.error.code, 'RUNTIME_FAILED')
  assert.match(end.kind === 'failed' ? end.error.message : '', /未返回可显示/)

  harness.runImpl = async (call) => ({ ...okResult(call.sessionId), finishReason: 'aborted' })
  end = await runtime.run({ nativeSessionId, runId: 'r3', text: '你好' }, () => {})
  assert.equal(end.kind, 'failed')

  harness.runImpl = async (call) => ({ ...okResult(call.sessionId), sessionId: 'some-other-session' })
  end = await runtime.run({ nativeSessionId, runId: 'r4', text: '你好' }, () => {})
  assert.equal(end.kind, 'failed')
  assert.match(end.kind === 'failed' ? end.error.message : '', /不匹配/)

  harness.runImpl = async (call) => ({ ...okResult(call.sessionId, '完整文本'), finishReason: 'max-tokens' })
  end = await runtime.run({ nativeSessionId, runId: 'r5', text: '你好' }, () => {})
  assert.deepEqual(end, { kind: 'ok', text: '完整文本', finishReason: 'max-tokens' })

  harness.runImpl = async () => {
    throw namedError('TransportClosedError', 'runtime exited with code 1; stderr secret')
  }
  end = await runtime.run({ nativeSessionId, runId: 'r6', text: '你好' }, () => {})
  assert.equal(end.kind, 'unknown')
  assert.equal(end.kind === 'unknown' && end.error.code, 'OUTCOME_UNKNOWN')

  harness.runImpl = async () => {
    throw namedError('RequestTimeoutError', 'timed out')
  }
  end = await runtime.run({ nativeSessionId, runId: 'r7', text: '你好' }, () => {})
  assert.equal(end.kind, 'unknown')

  harness.runImpl = async () => {
    throw namedError('JsonRpcResponseError', 'ChatGPT subscription is not signed in', { code: -32603 })
  }
  end = await runtime.run({ nativeSessionId, runId: 'r8', text: '你好' }, () => {})
  assert.equal(end.kind, 'failed')
  assert.equal(end.kind === 'failed' && end.error.code, 'SUBSCRIPTION_AUTH')
  assert.equal(end.kind === 'failed' && end.error.action, 'setup')

  harness.runImpl = async () => {
    throw new Error('unexpected internal secret detail')
  }
  end = await runtime.run({ nativeSessionId, runId: 'r9', text: '你好' }, () => {})
  assert.equal(end.kind, 'unknown')
  assert.equal(JSON.stringify(diagnostics).includes('secret'), false)
  assert.equal(JSON.stringify(diagnostics).includes('sk-'), false)
  await runtime.close()
})

test('stop closes the owned harness, cancels the active run, and is idempotent', async () => {
  const { fake, runtime, nativeSessionId, diagnostics } = await readyBundle()
  const harness = fake.last()
  const started = deferred<void>()
  const gate = deferred<FakeRunResult>()
  harness.runImpl = async (call) => {
    started.resolve()
    return await gate.promise
  }
  const runPromise = runtime.run({ nativeSessionId, runId: 'run-stop', text: '长回复' }, () => {})
  await started.promise
  const [firstStop, secondStop] = await Promise.all([
    runtime.stop('run-stop'),
    runtime.stop('run-stop'),
  ])
  assert.equal(firstStop, 'closed')
  assert.equal(secondStop, 'closed')
  assert.equal(harness.closeCalls, 1)
  const end = await runPromise
  // The run is cancelled as failed; D04 maps confirmed stop + failed to stopped.
  assert.equal(end.kind, 'failed')
  assert.match(end.kind === 'failed' ? end.error.message : '', /已停止/)
  gate.resolve(okResult(nativeSessionId, 'late result'))
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert.equal(await runtime.stop('run-stop'), 'already-ended')
  assert.equal(await runtime.stop('never-seen'), 'unknown')

  // Status polls after a clean stop must not spawn a replacement process.
  const afterStop = await runtime.start()
  assert.equal(afterStop.state, 'ready')
  assert.equal(fake.harnesses.length, 1, 'start() status polls must not relaunch')
  // A later explicit run lazily launches a fresh harness and resumes the same session.
  const afterRun = await runtime.run({ nativeSessionId, runId: 'run-after', text: '还能发吗' }, () => {})
  assert.equal(afterRun.kind, 'ok')
  assert.equal(fake.harnesses.length, 2)
  const replacement = fake.last()
  assert.deepEqual(replacement.resumeCalls, [nativeSessionId])
  assert.equal(replacement.runCalls.length, 1)
  assert.equal(replacement.runCalls[0]!.text, '还能发吗')
  assert.equal(harness.runCalls.length, 1, 'the stopped harness receives no second turn')
  const reopened = await runtime.open({})
  assert.equal(typeof reopened.nativeSessionId, 'string')
  assert.equal(replacement.sessionCalls, 1)
  assert.equal(JSON.stringify(diagnostics).includes(nativeSessionId), false)
  await runtime.close()
  assert.equal(replacement.closeCalls, 1)
})

test('stop cleanup failure returns unknown and keeps the instance terminal', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  const started = deferred<void>()
  harness.runImpl = async () => {
    started.resolve()
    return await new Promise<FakeRunResult>(() => {})
  }
  const runPromise = runtime.run({ nativeSessionId, runId: 'run-bad-stop', text: '长回复' }, () => {})
  await started.promise
  harness.closeError = namedError('Error', 'cannot reap child; stderr secret')
  assert.equal(await runtime.stop('run-bad-stop'), 'unknown')
  assert.equal(harness.closeCalls, 1)
  assert.equal((await runPromise).kind, 'failed')
  assert.equal(await runtime.stop('run-bad-stop'), 'unknown')
  const status = await runtime.start()
  assert.equal(status.state, 'unavailable')
  assert.equal(status.error?.code, 'OUTCOME_UNKNOWN')
  const next = await runtime.run({ nativeSessionId, runId: 'run-after-bad-stop', text: '再来' }, () => {})
  assert.equal(next.kind, 'failed')
  await assert.rejects(() => runtime.close())
  assert.equal(fake.harnesses.length, 1)
  assert.equal(harness.runCalls.length, 1)
})

test('stop during harness/session preparation cancels before dispatch and keeps the fresh harness usable', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const first = fake.last()
  const started = deferred<void>()
  first.runImpl = async () => {
    started.resolve()
    return await new Promise<FakeRunResult>(() => {})
  }
  const pending = runtime.run({ nativeSessionId, runId: 'run-pre-stop', text: '占位' }, () => {})
  await started.promise
  assert.equal(await runtime.stop('run-pre-stop'), 'closed')
  assert.equal((await pending).kind, 'failed')
  assert.equal(fake.harnesses.length, 1)

  // The next harness is launched lazily; its resume waits so the run is in preparation.
  const original = fake.module.DeepSeekHarness
  const resumeStarted = deferred<void>()
  const resumeGate = deferred<void>()
  fake.module.DeepSeekHarness = function (options: Record<string, unknown>) {
    const harness = new (original as any)(options) as FakeHarness
    harness.resumeImpl = async (id: string) => {
      resumeStarted.resolve()
      await resumeGate.promise
      return new FakeSession(harness, id)
    }
    return harness
  } as any
  const preparing = runtime.run({ nativeSessionId, runId: 'run-preparing', text: '不应派发' }, () => {})
  await resumeStarted.promise
  const stopResult = await runtime.stop('run-preparing')
  assert.equal(stopResult, 'closed')
  resumeGate.resolve()
  const preparedEnd = await preparing
  assert.equal(preparedEnd.kind, 'failed')
  assert.match(preparedEnd.kind === 'failed' ? preparedEnd.error.message : '', /已停止/)
  assert.equal(fake.harnesses.length, 2)
  const replacement = fake.last()
  assert.equal(replacement.runCalls.length, 0, 'a pre-dispatch stop must not reach the model')
  assert.equal(replacement.resumeCalls.length, 1)

  replacement.resumeImpl = undefined
  replacement.runImpl = async (call) => okResult(call.sessionId, '后续正常')
  const later = await runtime.run({ nativeSessionId, runId: 'run-later', text: '继续' }, () => {})
  assert.equal(later.kind, 'ok')
  assert.equal(replacement.runCalls.length, 1)
  await runtime.close()
})

test('stop on a finished run is already-ended and close is idempotent', async () => {
  const { fake, runtime, nativeSessionId } = await readyBundle()
  const harness = fake.last()
  harness.runImpl = async (call) => okResult(call.sessionId, '完成')
  const end = await runtime.run({ nativeSessionId, runId: 'run-done', text: '你好' }, () => {})
  assert.equal(end.kind, 'ok')
  assert.equal(await runtime.stop('run-done'), 'already-ended')

  const started = deferred<void>()
  harness.runImpl = async () => {
    started.resolve()
    return await new Promise<FakeRunResult>(() => {})
  }
  const pending = runtime.run({ nativeSessionId, runId: 'run-close', text: '你好' }, () => {})
  await started.promise
  await Promise.all([runtime.close(), runtime.close()])
  assert.equal(harness.closeCalls, 1)
  assert.equal((await pending).kind, 'unknown')
  await runtime.close()
  assert.equal(harness.closeCalls, 1)
  assert.equal((await runtime.start()).state, 'unavailable')
  const after = await runtime.run({ nativeSessionId, runId: 'run-after-close', text: '你好' }, () => {})
  assert.equal(after.kind, 'failed')
  assert.equal(harness.runCalls.length, 2)
})

test('close before start never imports the SDK and resolves', async () => {
  const root = tempDir()
  let loads = 0
  const runtime = createRuntime({
    rootDir: root,
    model: MODEL,
    loadSdk: async () => {
      loads += 1
      throw new Error('should not load')
    },
  })
  await runtime.close()
  await runtime.close()
  assert.equal(loads, 0)
  const status = await runtime.start()
  assert.equal(status.state, 'unavailable')
  assert.equal(loads, 0)
})

test('close during the initial handshake reaps the owned harness and stays terminal', async () => {
  const root = tempDir()
  writeSubscriptionConfig(join(root, 'subscription.json'), MODEL)
  const fake = createFakeSdk()
  const original = fake.module.DeepSeekHarness
  const started = deferred<void>()
  const gate = deferred<void>()
  fake.module.DeepSeekHarness = function (options: Record<string, unknown>) {
    const harness = new (original as any)(options) as FakeHarness
    harness.startImpl = async () => {
      started.resolve()
      await gate.promise
    }
    return harness
  } as any
  const runtime = createRuntime({
    rootDir: root,
    env: { PATH: 'C:\\Windows\\System32' },
    loadSdk: fakeSdkLoader(fake),
  })
  const starting = runtime.start()
  await started.promise
  const closing = runtime.close()
  gate.resolve()
  const [status] = await Promise.all([starting, closing])
  assert.equal(status.state, 'unavailable')
  const harness = fake.last()
  assert.equal(harness.startCalls, 1)
  assert.ok(harness.closeCalls >= 1)
  assert.equal(fake.harnesses.length, 1)
  assert.equal((await runtime.start()).state, 'unavailable')
  await runtime.close()
})

test('diagnostic observer failures never break a run', async () => {
  const root = tempDir()
  writeSubscriptionConfig(join(root, 'subscription.json'), MODEL)
  const fake = createFakeSdk()
  const runtime = createRuntime({
    rootDir: root,
    env: { PATH: 'C:\\Windows\\System32' },
    loadSdk: fakeSdkLoader(fake),
    onDiagnostic: () => {
      throw new Error('sink failed')
    },
  })
  assert.equal((await runtime.start()).state, 'ready')
  const { nativeSessionId } = await runtime.open({})
  const end = await runtime.run({ nativeSessionId, runId: 'run-sink', text: '你好' }, () => {})
  assert.equal(end.kind, 'ok')
  await runtime.close()
})
