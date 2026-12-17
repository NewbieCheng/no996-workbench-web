/**
 * Offline stand-in for `@deepseek-ai/dsh-sdk-client`, injected through the
 * adapter's explicit test seam. It never imports or spawns the real SDK.
 */
export interface FakeRunCall {
  text: string
  sessionId: string
  onNotification: (notification: { method: string; params: Record<string, unknown> }) => void
}

export interface FakeRunResult {
  sessionId: string
  finalResponse: string
  finishReason: string | null
  events?: unknown[]
  notifications?: unknown[]
}

export class FakeHarness {
  readonly options: Record<string, unknown>
  readonly client = {
    startCalls: 0,
    requestHandler: undefined as
      | ((method: string, params: Record<string, unknown>) => Promise<unknown>)
      | undefined,
    start(): void {
      this.startCalls += 1
    },
    onRequest(handler: (method: string, params: Record<string, unknown>) => Promise<unknown>): void {
      this.requestHandler = handler
    },
  }

  startCalls = 0
  closeCalls = 0
  sessionCalls = 0
  resumeCalls: string[] = []
  runCalls: FakeRunCall[] = []
  nextSessionId: string | undefined
  startError: unknown = null
  closeError: unknown = null
  resumeError: unknown = null
  startImpl: (() => Promise<void> | void) | undefined
  resumeImpl: ((id: string) => Promise<{ id: string; run: FakeSession['run'] }> | { id: string; run: FakeSession['run'] }) | undefined
  runImpl:
    | ((call: FakeRunCall, harness: FakeHarness) => Promise<FakeRunResult> | FakeRunResult)
    | undefined

  constructor(options: Record<string, unknown>) {
    this.options = options
  }

  async start(): Promise<void> {
    this.startCalls += 1
    if (this.startImpl !== undefined) return await this.startImpl()
    if (this.startError !== null) throw this.startError
  }

  session(): { id: string; run: FakeSession['run'] } {
    this.sessionCalls += 1
    const id = this.nextSessionId ?? `session-fake-${this.sessionCalls}`
    return new FakeSession(this, id)
  }

  async resumeSession(id: string): Promise<{ id: string; run: FakeSession['run'] }> {
    this.resumeCalls.push(id)
    if (this.resumeImpl !== undefined) return await this.resumeImpl(id)
    if (this.resumeError !== null) throw this.resumeError
    return new FakeSession(this, id)
  }

  async close(): Promise<void> {
    this.closeCalls += 1
    if (this.closeError !== null) throw this.closeError
  }
}

export class FakeSession {
  readonly harness: FakeHarness
  readonly id: string

  constructor(harness: FakeHarness, id: string) {
    this.harness = harness
    this.id = id
  }

  async run(
    text: string,
    options?: { onNotification?: FakeRunCall['onNotification'] },
  ): Promise<FakeRunResult> {
    const call: FakeRunCall = {
      text,
      sessionId: this.id,
      onNotification: options?.onNotification ?? (() => {}),
    }
    this.harness.runCalls.push(call)
    if (this.harness.runImpl !== undefined) return await this.harness.runImpl(call, this.harness)
    return {
      sessionId: this.id,
      finalResponse: '收到',
      finishReason: 'completed',
      events: [],
      notifications: [],
    }
  }
}

export interface FakeSdk {
  module: { DeepSeekHarness: new (options: Record<string, unknown>) => FakeHarness }
  harnesses: FakeHarness[]
  last(): FakeHarness
  loadCalls: number
}

export function createFakeSdk(): FakeSdk {
  const harnesses: FakeHarness[] = []
  const state = { loadCalls: 0 }
  function DeepSeekHarness(this: unknown, options: Record<string, unknown>): FakeHarness {
    const harness = new FakeHarness(options)
    harnesses.push(harness)
    return harness
  }
  return {
    module: { DeepSeekHarness: DeepSeekHarness as unknown as new (options: Record<string, unknown>) => FakeHarness },
    harnesses,
    last: () => {
      const harness = harnesses.at(-1)
      if (harness === undefined) throw new Error('no fake harness created')
      return harness
    },
    get loadCalls() {
      return state.loadCalls
    },
    set loadCalls(value: number) {
      state.loadCalls = value
    },
  }
}

export function fakeSdkLoader(fake: FakeSdk): () => Promise<{ DeepSeekHarness: new (options: Record<string, unknown>) => FakeHarness }> {
  return async () => {
    fake.loadCalls += 1
    return fake.module
  }
}

export function namedError(name: string, message: string, extra: Record<string, unknown> = {}): Error {
  const error = new Error(message)
  error.name = name
  Object.assign(error, extra)
  return error
}

export function deferred<T>(): {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
} {
  return Promise.withResolvers<T>()
}
