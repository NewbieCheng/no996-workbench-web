import type { RuntimeDelta, RuntimeEnd, RuntimePort, RuntimeRunInput } from '../../../shared/runtime-port.ts'
import type { RuntimeStatus } from '../../../shared/workbench-contract.ts'

export interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T | PromiseLike<T>) => void
  reject: (reason?: unknown) => void
}

export function deferred<T>(): Deferred<T> {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

export interface FakeRunCall {
  input: RuntimeRunInput
  onText: (part: RuntimeDelta) => void
  end: Deferred<RuntimeEnd>
}

export type FakeStopResult = 'closed' | 'already-ended' | 'unknown'

/**
 * Scriptable RuntimePort stand-in. Each runtime.run call gets its own
 * deferred end and captured onText callback so tests control ordering,
 * barriers, late callbacks and stop/completion races explicitly.
 */
export class FakeRuntime implements RuntimePort {
  startCalls = 0
  openCalls: Array<{ nativeSessionId?: string }> = []
  runCalls: FakeRunCall[] = []
  stopCalls: string[] = []
  closeCalls = 0

  status: RuntimeStatus = {
    state: 'ready',
    provider: 'openai-codex',
    model: 'gpt-5-codex',
    streamMode: 'final',
    error: null,
  }
  sessionIds: string[] = []
  private sessionCounter = 0

  startHandler?: () => Promise<RuntimeStatus> | RuntimeStatus
  openHandler?: (
    input: { nativeSessionId?: string },
  ) => Promise<{ nativeSessionId: string }> | { nativeSessionId: string }
  /**
   * Return a promise to control the end, or drive call.end yourself and
   * return undefined. If omitted, the call stays pending until the test
   * resolves call.end.
   */
  runHandler?: (call: FakeRunCall) => Promise<RuntimeEnd> | RuntimeEnd | undefined
  stopHandler?: (runId: string, call: FakeRunCall | undefined) => Promise<FakeStopResult> | FakeStopResult
  closeHandler?: () => Promise<void> | void

  async start(): Promise<RuntimeStatus> {
    this.startCalls += 1
    if (this.startHandler) return this.startHandler()
    return this.status
  }

  async open(input: { nativeSessionId?: string }): Promise<{ nativeSessionId: string }> {
    this.openCalls.push(input.nativeSessionId === undefined ? {} : { nativeSessionId: input.nativeSessionId })
    if (this.openHandler) return this.openHandler(input)
    if (input.nativeSessionId) return { nativeSessionId: input.nativeSessionId }
    const next = this.sessionIds.shift() ?? `native-session-${++this.sessionCounter}`
    return { nativeSessionId: next }
  }

  run(input: RuntimeRunInput, onText: (part: RuntimeDelta) => void): Promise<RuntimeEnd> {
    const call: FakeRunCall = { input, onText, end: deferred<RuntimeEnd>() }
    this.runCalls.push(call)
    if (this.runHandler) {
      const result = this.runHandler(call)
      if (result !== undefined) return Promise.resolve(result)
    }
    return call.end.promise
  }

  async stop(runId: string): Promise<FakeStopResult> {
    this.stopCalls.push(runId)
    if (this.stopHandler) return this.stopHandler(runId, this.runCalls.find((c) => c.input.runId === runId))
    return 'closed'
  }

  async close(): Promise<void> {
    this.closeCalls += 1
    if (this.closeHandler) await this.closeHandler()
  }

  lastRun(): FakeRunCall {
    const call = this.runCalls[this.runCalls.length - 1]
    if (!call) throw new Error('no runtime.run call recorded')
    return call
  }
}

export function okEnd(text: string, finishReason: string | null = 'stop'): RuntimeEnd {
  return { kind: 'ok', text, finishReason }
}

export function failedEnd(message = '运行失败'): RuntimeEnd {
  return { kind: 'failed', error: { code: 'MODEL_UNAVAILABLE', message, action: 'setup' } }
}

export function unknownEnd(message = '结果未知'): RuntimeEnd {
  return { kind: 'unknown', error: { code: 'OUTCOME_UNKNOWN', message, action: 'review' } }
}

export async function waitFor(
  predicate: () => boolean,
  timeoutMs = 2000,
  label = 'condition',
): Promise<void> {
  const deadline = Date.now() + timeoutMs
  while (!predicate()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`)
    await new Promise<void>((resolve) => setTimeout(resolve, 2))
  }
}

export async function expectRejects(
  promise: Promise<unknown> | (() => Promise<unknown>),
  expected: { code: string; status?: number },
): Promise<Error & { code: string; status?: number }> {
  try {
    const value = typeof promise === 'function' ? await promise() : await promise
    throw new Error(`expected rejection ${expected.code}, got resolution: ${JSON.stringify(value)}`)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('expected rejection')) throw error
    const failure = error as Error & { code?: unknown; status?: unknown }
    if (failure.code !== expected.code) {
      throw new Error(
        `expected error code ${expected.code}, got ${String(failure.code)} (${failure.message})`,
      )
    }
    if (expected.status !== undefined && failure.status !== expected.status) {
      throw new Error(`expected status ${expected.status}, got ${String(failure.status)}`)
    }
    return failure as Error & { code: string; status?: number }
  }
}
