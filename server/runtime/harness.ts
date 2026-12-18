/**
 * The only module that imports the native DSH SDK. Everything above the
 * RuntimePort talks to `DeepSeekHarness` through this adapter.
 */
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import type {
  DeepSeekHarness,
  DeepSeekHarnessOptions,
  HarnessNotification,
  HarnessSession,
  RunResult,
} from '@deepseek-ai/dsh-sdk-client'
import type {
  ErrorCode,
  Failure,
  RuntimeStatus,
  StreamMode,
} from '../../shared/workbench-contract.ts'
import { MAX_INPUT_CODE_POINTS } from '../../shared/workbench-contract.ts'
import type { RuntimeDelta, RuntimeEnd, RuntimePort, RuntimeRunInput } from '../../shared/runtime-port.ts'
import {
  DSH_PROFILE,
  PROVIDER_ID,
  isSupportedNode,
  isSupportedProvider,
  isValidModelId,
  readSubscriptionConfig,
  resolveWorkbenchPaths,
  type SubscriptionProvider,
} from './config.ts'
import { buildRuntimeEnv } from './environment.ts'
import {
  ASSISTANT_STREAM_TOKEN_ENV,
  ASSISTANT_STREAM_URL_ENV,
  createAssistantStreamBridge,
  createAssistantStreamProjector,
  findAssistantStreamPatch,
  type AssistantStreamBridge,
  type AssistantStreamProjector,
} from './assistant-stream.ts'
import {
  RUNTIME_STREAM_MODE,
  extractTurnEndFailure,
  observeNotification,
  type NotificationObservation,
  type RuntimeNotification,
} from './events.ts'
import {
  RuntimeError,
  classifyRunError,
  classifyStartError,
  makeFailure,
  outcomeUnknownFailure,
  safeErrorName,
  safeRpcCode,
} from './errors.ts'
import { findTeamModePatch } from '../team/patch.ts'
import { findDoubaoCliPatch } from './doubao-cli.ts'

export interface RuntimeSdkModule {
  DeepSeekHarness: new (options: DeepSeekHarnessOptions) => DeepSeekHarness
}

export interface RuntimeDiagnosticLifecycle {
  type: 'lifecycle'
  phase: 'start' | 'open' | 'run' | 'resume' | 'stop' | 'close'
  outcome: 'started' | 'ok' | 'failed' | 'unknown' | 'rejected'
  code?: ErrorCode
  errorName?: string
  rpcCode?: number
  atMs: number
}

export interface RuntimeDiagnosticNotification extends NotificationObservation {
  type: 'notification'
  atMs: number
}

export interface RuntimeDiagnosticStream {
  type: 'stream'
  event: 'authenticated' | 'disconnected' | 'degraded' | 'unavailable'
  atMs: number
}

/** Deliberately contains no home paths, session ids, tokens, or message text. */
export type RuntimeDiagnostic =
  | RuntimeDiagnosticLifecycle
  | RuntimeDiagnosticNotification
  | RuntimeDiagnosticStream

export interface RuntimeOptions {
  /** Workbench data root. Defaults to the OS app-data workbench directory. */
  rootDir?: string
  /** Selected empty workspace directory. Defaults to `<rootDir>/workspace`. */
  workspaceDir?: string
  /** Workbench-private DSH home. Defaults to `<rootDir>/dsh-home`. */
  dshHome?: string
  /** Public subscription config. Defaults to `<rootDir>/subscription.json`. */
  configPath?: string
  /** Explicit model id from controlled startup config/tests; otherwise read the config file. */
  model?: string
  /** Explicit provider route from controlled startup config/tests; otherwise read the config file. */
  provider?: SubscriptionProvider
  /** Parent environment source. Never forwarded wholesale. */
  env?: NodeJS.ProcessEnv
  /** Test seam: replaces the dynamic import of the installed SDK. */
  loadSdk?: () => Promise<RuntimeSdkModule>
  /** Test/diagnostic clock. */
  now?: () => number
  /** Sanitized diagnostic sink; never receives raw provider errors or content. */
  onDiagnostic?: (entry: RuntimeDiagnostic) => void
  /**
   * Override the project-owned assistant-stream Cordis patch. `null` disables
   * the read-only observer; the default locates `plugins/assistant-stream/`.
   */
  assistantStreamPatchPath?: string | null
  /**
   * Override the project-owned native Agent Teams Cordis patch. `null`
   * disables it; the default locates `plugins/team-mode/`.
   */
  teamModePatchPath?: string | null
  /**
   * Override the project-owned Doubao CLI provider Cordis patch. `null`
   * disables it; the default locates `plugins/doubao-cli/`.
   */
  doubaoCliPatchPath?: string | null
  /**
   * Read-only observer for raw SDK notifications of the active root session
   * tree. Called after the sanitized diagnostic hook, isolated in try/catch;
   * it receives the wire notification unchanged and must never mutate it or
   * affect the run. Nothing is logged or persisted by the runtime adapter.
   */
  onNativeNotification?: (rootSessionId: string, notification: RuntimeNotification) => void
  initializeTimeoutMs?: number
  requestTimeoutMs?: number
  shutdownTimeoutMs?: number
  disposeEofGraceMs?: number
  disposeGraceMs?: number
}

interface ActiveRun {
  runId: string
  nativeSessionId: string
  stopRequested: boolean
  dispatched: boolean
  done: boolean
  cancel: (end: RuntimeEnd) => void
  settled: Promise<void>
  markSettled: () => void
}

const MAX_DIAGNOSTICS = 500
const MAX_SETTLED_RUNS = 100
const MAX_RUN_ID_LENGTH = 200
const MAX_SESSION_ID_LENGTH = 200

function loadInstalledSdk(): Promise<RuntimeSdkModule> {
  return import('@deepseek-ai/dsh-sdk-client')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function endUnknown(): { kind: 'unknown'; error: Failure } {
  return { kind: 'unknown', error: outcomeUnknownFailure() }
}

/**
 * A run cancelled by stop resolves `failed`; D04 combines this with the
 * confirmed stop result to publish `stopped`. An unconfirmed cleanup still
 * becomes `unknown` on the workbench side.
 */
function stoppedEnd(): { kind: 'failed'; error: Failure } {
  return { kind: 'failed', error: makeFailure('RUNTIME_FAILED', '本轮已停止。', 'none') }
}

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve: (value: T) => void = () => {}
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return { promise, resolve }
}

function isNonOkFinishReason(reason: string | null): boolean {
  return reason === 'error' || reason === 'aborted' || reason === 'blocked' || reason === 'interrupted' || reason === 'forked'
}

/**
 * Create the workbench runtime adapter. One adapter owns at most one SDK
 * subprocess and one active turn. A successful `stop()` reaps that subprocess
 * and allows a fresh SDK harness to be launched lazily on the next `open()` or
 * `run()`; an explicit `close()` or an unconfirmed cleanup is terminal.
 */
export function createRuntime(options: RuntimeOptions = {}): RuntimePort {
  const envSource = options.env ?? process.env
  const paths = resolveWorkbenchPaths({
    rootDir: options.rootDir,
    workspaceDir: options.workspaceDir,
    dshHome: options.dshHome,
    configPath: options.configPath,
    env: envSource,
  })
  const now = options.now ?? Date.now
  const createdAt = now()
  const streamMode: StreamMode = RUNTIME_STREAM_MODE
  const assistantStreamPatch = (() => {
    if (options.assistantStreamPatchPath === null) return undefined
    const candidate = options.assistantStreamPatchPath ?? findAssistantStreamPatch()
    if (candidate === undefined) return undefined
    const absolute = resolve(candidate)
    return existsSync(absolute) ? absolute : undefined
  })()
  const teamModePatch = (() => {
    if (options.teamModePatchPath === null) return undefined
    const candidate = options.teamModePatchPath ?? findTeamModePatch()
    if (candidate === undefined) return undefined
    const absolute = resolve(candidate)
    return existsSync(absolute) ? absolute : undefined
  })()
  const doubaoPatch = (() => {
    if (options.doubaoCliPatchPath === null) return undefined
    const candidate = options.doubaoCliPatchPath ?? findDoubaoCliPatch()
    if (candidate === undefined) return undefined
    const absolute = resolve(candidate)
    return existsSync(absolute) ? absolute : undefined
  })()

  const diagnostics: RuntimeDiagnostic[] = []
  const sessions = new Map<string, HarnessSession>()
  /** Native ids opened/resumed by this adapter; lets a fresh harness restore them after stop. */
  const knownSessions = new Set<string>()
  const settledRuns = new Map<string, 'ok' | 'failed' | 'unknown'>()
  const stopOutcomes = new Map<string, 'closed' | 'unknown'>()
  const stopTasks = new Map<string, Promise<'closed' | 'already-ended' | 'unknown'>>()

  let activeProvider: SubscriptionProvider = options.provider ?? PROVIDER_ID
  let startTask: Promise<RuntimeStatus> | undefined
  let status: RuntimeStatus = {
    state: 'starting',
    provider: activeProvider,
    model: null,
    streamMode,
    error: null,
  }
  let terminalStatus: RuntimeStatus | null = null
  let harness: DeepSeekHarness | undefined
  let sdkModule: RuntimeSdkModule | undefined
  let harnessConfig: DeepSeekHarnessOptions | undefined
  let model: string | null = null
  let closeFailure: Failure | null = null
  let closeTask: Promise<void> | undefined
  let launchTask: Promise<HarnessLaunchResult> | undefined
  let activeRun: ActiveRun | undefined
  let stoppingInstance = false
  let closing = false
  let streamBridge: AssistantStreamBridge | undefined
  let activeStreamProjector: AssistantStreamProjector | undefined

  interface HarnessLaunchResult {
    ok: boolean
    harness?: DeepSeekHarness
    state?: 'setup_required' | 'unavailable'
    error?: Failure
    cleanupFailed?: boolean
  }

  function elapsed(): number {
    return Math.max(0, Math.round(now() - createdAt))
  }

  function emit(entry: RuntimeDiagnostic): void {
    diagnostics.push(entry)
    if (diagnostics.length > MAX_DIAGNOSTICS) diagnostics.shift()
    try {
      options.onDiagnostic?.(entry)
    } catch {
      // A diagnostic sink must never change runtime behavior.
    }
  }

  function emitLifecycle(
    phase: RuntimeDiagnosticLifecycle['phase'],
    outcome: RuntimeDiagnosticLifecycle['outcome'],
    details: { code?: ErrorCode; error?: unknown } = {},
  ): void {
    const entry: RuntimeDiagnosticLifecycle = { type: 'lifecycle', phase, outcome, atMs: elapsed() }
    if (details.code !== undefined) entry.code = details.code
    if (details.error !== undefined) {
      entry.errorName = safeErrorName(details.error)
      const rpcCode = safeRpcCode(details.error)
      if (rpcCode !== undefined) entry.rpcCode = rpcCode
    }
    emit(entry)
  }

  function emitStream(event: RuntimeDiagnosticStream['event']): void {
    emit({ type: 'stream', event, atMs: elapsed() })
  }

  function streamLive(): boolean {
    return harness !== undefined && streamBridge !== undefined && streamBridge.authenticated
  }

  function currentStatus(base: RuntimeStatus): RuntimeStatus {
    if (base.state !== 'ready') return base
    return { ...base, streamMode: streamLive() ? 'live' : 'final' }
  }

  async function closeStreamBridge(): Promise<void> {
    const bridge = streamBridge
    streamBridge = undefined
    if (bridge === undefined) return
    try {
      await bridge.close()
    } catch {
      // A listener that cannot close must not block harness cleanup; status is final.
    }
  }

  function handleStreamDisconnect(): void {
    emitStream('disconnected')
    try {
      activeStreamProjector?.disconnect()
    } catch {
      // Never disturb the active run from a transport callback.
    }
  }

  function reconnectFailure(): Failure {
    return makeFailure('RUNTIME_FAILED', '运行时实例已关闭，请重新创建。', 'reconnect')
  }

  function closedStatus(): RuntimeStatus {
    return {
      state: 'unavailable',
      provider: activeProvider,
      model,
      streamMode,
      error: closeFailure ?? reconnectFailure(),
    }
  }

  function rememberSettled(runId: string, kind: 'ok' | 'failed' | 'unknown'): void {
    settledRuns.set(runId, kind)
    while (settledRuns.size > MAX_SETTLED_RUNS) {
      const oldest = settledRuns.keys().next().value
      if (oldest === undefined) break
      settledRuns.delete(oldest)
    }
  }

  function rememberStopOutcome(runId: string, outcome: 'closed' | 'unknown'): void {
    stopOutcomes.set(runId, outcome)
    while (stopOutcomes.size > MAX_SETTLED_RUNS) {
      const oldest = stopOutcomes.keys().next().value
      if (oldest === undefined) break
      stopOutcomes.delete(oldest)
    }
  }

  function configFailure(): Failure {
    return makeFailure('SETUP_REQUIRED', '尚未配置可用的 Codex 订阅模型，请运行 npm run setup:subscription。', 'setup')
  }

  /**
   * Construct and handshake one owned SDK harness. The previous harness must
   * already be closed; only one launch may be in flight.
   */
  async function launchHarness(): Promise<HarnessLaunchResult> {
    if (sdkModule === undefined || harnessConfig === undefined) {
      return {
        ok: false,
        state: 'unavailable',
        error: makeFailure('RUNTIME_FAILED', '运行时尚未就绪。', 'review'),
      }
    }
    if (closing || terminalStatus !== null) {
      return { ok: false, state: 'unavailable', error: closeFailure ?? reconnectFailure() }
    }
    let runConfig: DeepSeekHarnessOptions = harnessConfig
    let bridgeRef: AssistantStreamBridge | undefined
    if (assistantStreamPatch !== undefined) {
      try {
        const candidate = await createAssistantStreamBridge({
          onEvent: (event) => {
            if (bridgeRef === undefined || streamBridge !== bridgeRef) return
            try {
              activeStreamProjector?.accept(event)
            } catch {
              // A projection bug must never disturb the SDK transport.
            }
          },
          onAuthenticated: () => {
            if (bridgeRef === undefined || streamBridge !== bridgeRef) return
            emitStream('authenticated')
          },
          onDisconnect: () => {
            if (bridgeRef === undefined || streamBridge !== bridgeRef) return
            handleStreamDisconnect()
          },
          onProtocolError: (reason) => {
            if (bridgeRef === undefined || streamBridge !== bridgeRef) return
            if (reason === 'unauthorized' || reason === 'invalid_hello') emitStream('unavailable')
          },
        })
        bridgeRef = candidate
        streamBridge = candidate
        runConfig = {
          ...harnessConfig,
          env: {
            ...harnessConfig.env,
            [ASSISTANT_STREAM_URL_ENV]: candidate.url,
            [ASSISTANT_STREAM_TOKEN_ENV]: candidate.token,
          },
        }
      } catch {
        emitStream('unavailable')
        runConfig = { ...harnessConfig }
        if (runConfig.patches !== undefined) {
          const remaining = runConfig.patches.filter((entry) => entry !== assistantStreamPatch)
          if (remaining.length > 0) runConfig.patches = remaining
          else delete runConfig.patches
        }
      }
    }

    let created: DeepSeekHarness
    try {
      created = new sdkModule.DeepSeekHarness(runConfig)
    } catch (error) {
      await closeStreamBridge()
      const failure = makeFailure('RUNTIME_FAILED', '无法创建本地 DSH 运行时。', 'review')
      emitLifecycle('start', 'failed', { code: failure.code, error })
      return { ok: false, state: 'unavailable', error: failure }
    }
    try {
      // Per the SDK contract, install the additional-request handler after the
      // client starts and before the initialize handshake. Never auto-approve.
      created.client.start()
      created.client.onRequest(async (method: string) => {
        if (method === 'approval/request') return { outcome: 'rejected' }
        throw new Error('Unsupported runtime request')
      })
      await created.start()
      if (closing || terminalStatus !== null) {
        await closeStreamBridge()
        // close() arrived while the handshake was in flight: reap before returning.
        try {
          await created.close()
        } catch {
          closeFailure = makeFailure(
            'OUTCOME_UNKNOWN',
            '运行时进程未能确认退出，请重新启动工作台。',
            'review',
          )
          harness = created
          emitLifecycle('start', 'failed', { code: 'OUTCOME_UNKNOWN' })
          return { ok: false, state: 'unavailable', error: closeFailure, cleanupFailed: true }
        }
        return { ok: false, state: 'unavailable', error: closeFailure ?? reconnectFailure() }
      }
      harness = created
      sessions.clear()
      emitLifecycle('start', 'ok')
      return { ok: true, harness: created }
    } catch (error) {
      let cleanupFailed =
        (typeof AggregateError !== 'undefined' && error instanceof AggregateError) ||
        safeErrorName(error) === 'AggregateError'
      await closeStreamBridge()
      try {
        await created.close()
      } catch {
        cleanupFailed = true
      }
      if (cleanupFailed) {
        const failure = makeFailure(
          'OUTCOME_UNKNOWN',
          '运行时初始化失败且无法确认进程已退出，请重新启动工作台。',
          'review',
        )
        closeFailure = failure
        // Keep the failed harness so an explicit close can report cleanup failure again.
        harness = created
        emitLifecycle('start', 'failed', { code: failure.code, error })
        return { ok: false, state: 'unavailable', error: failure, cleanupFailed: true }
      }
      const classified = classifyStartError(error)
      emitLifecycle('start', 'failed', { code: classified.error.code, error })
      return { ok: false, state: classified.state, error: classified.error }
    }
  }

  /**
   * After a clean stop, lazily start a fresh harness for the next explicit
   * open/run. `start()` itself stays memoized and does not spawn on status polls.
   */
  async function ensureHarness(): Promise<{ ok: true; harness: DeepSeekHarness } | { ok: false; error: Failure }> {
    if (closing) return { ok: false, error: closeFailure ?? reconnectFailure() }
    if (harness !== undefined) return { ok: true, harness }
    if (terminalStatus !== null) {
      return { ok: false, error: terminalStatus.error ?? reconnectFailure() }
    }
    if (stoppingInstance) {
      return { ok: false, error: makeFailure('BUSY', '运行时正在停止，请稍后重试。', 'wait') }
    }
    if (launchTask === undefined) {
      launchTask = launchHarness().finally(() => {
        launchTask = undefined
      })
    }
    const result = await launchTask
    if (closing) return { ok: false, error: closeFailure ?? reconnectFailure() }
    if (result.ok && result.harness !== undefined && harness === result.harness) {
      return { ok: true, harness: result.harness }
    }
    const failure = result.error ?? makeFailure('RUNTIME_FAILED', '运行时尚未就绪。', 'review')
    const failedStatus: RuntimeStatus = {
      state: result.state ?? 'unavailable',
      provider: activeProvider,
      model,
      streamMode,
      error: failure,
    }
    if (!closing) terminalStatus = failedStatus
    return { ok: false, error: failure }
  }

  async function doStart(): Promise<RuntimeStatus> {
    if (terminalStatus !== null) {
      status = terminalStatus
      return status
    }
    if (!isSupportedNode(process.versions.node)) {
      status = {
        state: 'setup_required',
        provider: activeProvider,
        model: null,
        streamMode,
        error: makeFailure(
          'SETUP_REQUIRED',
          '当前 Node 版本不满足 DSH 要求，请使用项目内兼容的 Node（>=24.22.3）。',
          'setup',
        ),
      }
      emitLifecycle('start', 'failed', { code: status.error?.code })
      return status
    }

    let resolvedModel: string | null = null
    if (options.model !== undefined) {
      if (!isValidModelId(options.model)) {
        status = {
          state: 'setup_required',
          provider: activeProvider,
          model: null,
          streamMode,
          error: makeFailure('SETUP_REQUIRED', '模型配置无效，请重新运行订阅设置向导。', 'setup'),
        }
        emitLifecycle('start', 'failed', { code: status.error?.code })
        return status
      }
      resolvedModel = options.model
      activeProvider = options.provider ?? PROVIDER_ID
    } else {
      const read = readSubscriptionConfig(paths.configPath)
      if (!read.ok) {
        status = {
          state: 'setup_required',
          provider: activeProvider,
          model: null,
          streamMode,
          error: configFailure(),
        }
        emitLifecycle('start', 'failed', { code: status.error?.code })
        return status
      }
      resolvedModel = read.config.model
      activeProvider = options.provider ?? read.config.provider
    }
    if (!isSupportedProvider(activeProvider)) activeProvider = PROVIDER_ID
    model = resolvedModel

    try {
      mkdirSync(paths.rootDir, { recursive: true })
      mkdirSync(paths.dshHome, { recursive: true })
      mkdirSync(paths.workspaceDir, { recursive: true })
    } catch {
      status = {
        state: 'unavailable',
        provider: activeProvider,
        model,
        streamMode,
        error: makeFailure('STORAGE_UNAVAILABLE', '工作台数据目录不可用，请检查目录权限。', 'review'),
      }
      emitLifecycle('start', 'failed', { code: status.error?.code })
      return status
    }

    let sdk: RuntimeSdkModule
    try {
      sdk = await (options.loadSdk ?? loadInstalledSdk)()
      if (typeof sdk?.DeepSeekHarness !== 'function') throw new Error('SDK unavailable')
    } catch (error) {
      status = {
        state: 'unavailable',
        provider: activeProvider,
        model,
        streamMode,
        error: makeFailure('SETUP_REQUIRED', '本地 DSH SDK 不可用，请先在项目目录安装依赖。', 'setup'),
      }
      emitLifecycle('start', 'failed', { code: status.error?.code, error })
      return status
    }
    sdkModule = sdk

    const createdOptions: DeepSeekHarnessOptions = {
      profile: DSH_PROFILE,
      dshHome: paths.dshHome,
      cwd: paths.workspaceDir,
      provider: activeProvider,
      model: resolvedModel,
      env: buildRuntimeEnv(envSource, { dshHome: paths.dshHome }),
      approvalRequests: true,
      onUserQuestion: async () => ({ cancelled: true }),
    }
    if (options.initializeTimeoutMs !== undefined) createdOptions.initializeTimeoutMs = options.initializeTimeoutMs
    if (options.requestTimeoutMs !== undefined) createdOptions.requestTimeoutMs = options.requestTimeoutMs
    if (options.shutdownTimeoutMs !== undefined) createdOptions.shutdownTimeoutMs = options.shutdownTimeoutMs
    if (options.disposeEofGraceMs !== undefined) createdOptions.disposeEofGraceMs = options.disposeEofGraceMs
    if (options.disposeGraceMs !== undefined) createdOptions.disposeGraceMs = options.disposeGraceMs
    {
      const patches: string[] = []
      if (assistantStreamPatch !== undefined) patches.push(assistantStreamPatch)
      if (teamModePatch !== undefined) patches.push(teamModePatch)
      if (doubaoPatch !== undefined) patches.push(doubaoPatch)
      if (patches.length > 0) createdOptions.patches = patches
    }
    harnessConfig = createdOptions

    const launched = await launchHarness()
    if (launched.ok) {
      status = {
        state: 'ready',
        provider: activeProvider,
        model,
        streamMode,
        error: null,
      }
      return status
    }
    status = {
      state: launched.state ?? 'unavailable',
      provider: activeProvider,
      model,
      streamMode,
      error: launched.error ?? makeFailure('RUNTIME_FAILED', '运行时尚未就绪。', 'review'),
    }
    return status
  }

  function start(): Promise<RuntimeStatus> {
    if (terminalStatus !== null) return Promise.resolve(currentStatus(terminalStatus))
    if (closing) return Promise.resolve(currentStatus(closedStatus()))
    startTask ??= doStart()
    return startTask.then(currentStatus)
  }

  async function open(input: { nativeSessionId?: string }): Promise<{ nativeSessionId: string }> {
    const current = await start()
    if (current.state !== 'ready') {
      throw new RuntimeError(
        current.error ?? makeFailure('RUNTIME_FAILED', '运行时尚未就绪。', 'review'),
      )
    }
    const ensured = await ensureHarness()
    if (!ensured.ok) throw new RuntimeError(ensured.error)
    const live = ensured.harness

    const requested = input?.nativeSessionId
    if (requested !== undefined) {
      if (
        typeof requested !== 'string' ||
        requested.length === 0 ||
        requested.length > MAX_SESSION_ID_LENGTH ||
        /[\u0000-\u001f\u007f]/.test(requested)
      ) {
        throw new RuntimeError(makeFailure('INVALID_INPUT', '会话标识无效。', 'none'))
      }
      const cached = sessions.get(requested)
      if (cached !== undefined) return { nativeSessionId: cached.id }
      try {
        const handle = await live.resumeSession(requested)
        if (handle === undefined || handle.id !== requested) throw new Error('resume mismatch')
        sessions.set(requested, handle)
        knownSessions.add(requested)
        emitLifecycle('resume', 'ok')
        return { nativeSessionId: requested }
      } catch (error) {
        emitLifecycle('resume', 'failed', { code: 'RESUME_FAILED', error })
        throw new RuntimeError(
          makeFailure('RESUME_FAILED', '无法恢复该会话，请核对会话绑定与工作台配置。', 'review'),
        )
      }
    }
    try {
      const handle = live.session()
      if (handle === undefined || typeof handle.id !== 'string' || handle.id.length === 0) {
        throw new Error('session unavailable')
      }
      sessions.set(handle.id, handle)
      knownSessions.add(handle.id)
      emitLifecycle('open', 'ok')
      return { nativeSessionId: handle.id }
    } catch (error) {
      emitLifecycle('open', 'failed', { code: 'RUNTIME_FAILED', error })
      throw new RuntimeError(makeFailure('RUNTIME_FAILED', '无法创建本地会话。', 'review'))
    }
  }

  function parseRunInput(
    input: RuntimeRunInput,
  ): { ok: true; runId: string; sessionId: string; text: string } | { ok: false; error: Failure } {
    if (!isRecord(input)) return { ok: false, error: makeFailure('INVALID_INPUT', '请求格式无效。', 'none') }
    const runId = (input as { runId?: unknown }).runId
    const sessionId = (input as { nativeSessionId?: unknown }).nativeSessionId
    const text = (input as { text?: unknown }).text
    if (
      typeof runId !== 'string' ||
      runId.length === 0 ||
      runId.length > MAX_RUN_ID_LENGTH ||
      /[\u0000-\u001f\u007f]/.test(runId)
    ) {
      return { ok: false, error: makeFailure('INVALID_INPUT', '请求标识无效。', 'none') }
    }
    if (
      typeof sessionId !== 'string' ||
      sessionId.length === 0 ||
      sessionId.length > MAX_SESSION_ID_LENGTH ||
      /[\u0000-\u001f\u007f]/.test(sessionId)
    ) {
      return { ok: false, error: makeFailure('INVALID_INPUT', '会话标识无效。', 'none') }
    }
    if (typeof text !== 'string') {
      return { ok: false, error: makeFailure('INVALID_INPUT', '输入必须是文本。', 'none') }
    }
    if (text.includes('\u0000')) {
      return { ok: false, error: makeFailure('INVALID_INPUT', '输入包含不支持的控制字符。', 'none') }
    }
    if (text.trim().length === 0) {
      return { ok: false, error: makeFailure('INVALID_INPUT', '输入不能为空。', 'none') }
    }
    if ([...text].length > MAX_INPUT_CODE_POINTS) {
      return { ok: false, error: makeFailure('INPUT_TOO_LARGE', '输入超出长度限制，请缩短后重试。', 'none') }
    }
    if (text.trimStart().startsWith('/')) {
      return { ok: false, error: makeFailure('INVALID_INPUT', '首版只接受普通文本，不支持斜杠命令。', 'none') }
    }
    return { ok: true, runId, sessionId, text }
  }

  function endFromResult(result: RunResult, nativeSessionId: string): RuntimeEnd {
    if (!isRecord(result)) {
      return { kind: 'failed', error: makeFailure('RUNTIME_FAILED', '模型未完成本轮回复。', 'review') }
    }
    if (result.sessionId !== nativeSessionId) {
      return { kind: 'failed', error: makeFailure('RUNTIME_FAILED', '返回的会话标识不匹配。', 'review') }
    }
    const finishReason = typeof result.finishReason === 'string' ? result.finishReason : null
    if (finishReason === 'error') {
      return {
        kind: 'failed',
        error:
          extractTurnEndFailure(result.events) ??
          makeFailure('RUNTIME_FAILED', '模型未完成本轮回复。', 'review'),
      }
    }
    if (isNonOkFinishReason(finishReason)) {
      return { kind: 'failed', error: makeFailure('RUNTIME_FAILED', '模型未完成本轮回复。', 'review') }
    }
    const text = typeof result.finalResponse === 'string' ? result.finalResponse : ''
    if (text.trim().length === 0) {
      return { kind: 'failed', error: makeFailure('RUNTIME_FAILED', '模型未返回可显示的内容。', 'review') }
    }
    // `finishReason` is preserved (including `max-tokens`) so callers can see truncation.
    return { kind: 'ok', text, finishReason }
  }

  async function run(
    input: RuntimeRunInput,
    onText: (part: RuntimeDelta) => void,
  ): Promise<RuntimeEnd> {
    const current = await start()
    if (current.state !== 'ready') {
      const failure =
        current.error ?? makeFailure('RUNTIME_FAILED', '运行时尚未就绪。', 'review')
      emitLifecycle('run', 'rejected', { code: failure.code })
      return { kind: 'failed', error: failure }
    }
    const parsed = parseRunInput(input)
    if (!parsed.ok) {
      emitLifecycle('run', 'rejected', { code: parsed.error.code })
      return { kind: 'failed', error: parsed.error }
    }
    if (activeRun !== undefined) {
      emitLifecycle('run', 'rejected', { code: 'BUSY' })
      return {
        kind: 'failed',
        error: makeFailure('BUSY', '当前已有进行中的请求。', 'wait'),
      }
    }

    // Register the run before any await so a stop that arrives while a fresh
    // harness/session is being prepared cannot race into a model dispatch.
    const cancelDeferred = deferred<RuntimeEnd>()
    const settledDeferred = deferred<void>()
    const record: ActiveRun = {
      runId: parsed.runId,
      nativeSessionId: parsed.sessionId,
      stopRequested: false,
      dispatched: false,
      done: false,
      cancel: (end) => {
        if (!record.done) cancelDeferred.resolve(end)
      },
      settled: settledDeferred.promise,
      markSettled: () => settledDeferred.resolve(),
    }
    activeRun = record

    let end: RuntimeEnd = endUnknown()
    let projectorForRun: AssistantStreamProjector | undefined
    try {
      const prepare = <T>(
        work: Promise<T>,
      ): Promise<{ cancelled: true; end: RuntimeEnd } | { cancelled: false; value: T }> => {
        work.catch(() => {})
        return Promise.race([
          work.then((value) => ({ cancelled: false as const, value })),
          cancelDeferred.promise.then((cancelledEnd) => ({ cancelled: true as const, end: cancelledEnd })),
        ])
      }
      if (record.stopRequested) {
        end = stoppedEnd()
        emitLifecycle('run', 'failed', { code: end.error.code })
        return end
      }
      const ensuredPrep = await prepare(ensureHarness())
      if (ensuredPrep.cancelled) {
        end = ensuredPrep.end
        emitLifecycle(
          'run',
          end.kind === 'ok' ? 'ok' : end.kind === 'failed' ? 'failed' : 'unknown',
          end.kind === 'ok' ? {} : { code: end.error.code },
        )
        return end
      }
      const ensured = ensuredPrep.value
      if (record.stopRequested) {
        end = stoppedEnd()
        emitLifecycle('run', 'failed', { code: end.error.code })
        return end
      }
      if (!ensured.ok) {
        end = { kind: 'failed', error: ensured.error }
        emitLifecycle('run', 'rejected', { code: ensured.error.code })
        return end
      }
      const live = ensured.harness
      let handle = sessions.get(parsed.sessionId)
      if (handle === undefined) {
        if (!knownSessions.has(parsed.sessionId)) {
          end = { kind: 'failed', error: makeFailure('NOT_FOUND', '会话尚未登记。', 'none') }
          return end
        }
        try {
          const resumePrep = await prepare(live.resumeSession(parsed.sessionId))
          if (resumePrep.cancelled) {
            end = resumePrep.end
            emitLifecycle(
              'run',
              end.kind === 'ok' ? 'ok' : end.kind === 'failed' ? 'failed' : 'unknown',
              end.kind === 'ok' ? {} : { code: end.error.code },
            )
            return end
          }
          handle = resumePrep.value
          if (record.stopRequested) {
            end = stoppedEnd()
            emitLifecycle('run', 'failed', { code: end.error.code })
            return end
          }
          if (handle === undefined || handle.id !== parsed.sessionId) throw new Error('resume mismatch')
          sessions.set(parsed.sessionId, handle)
          emitLifecycle('resume', 'ok')
        } catch (error) {
          if (record.stopRequested) {
            end = stoppedEnd()
            emitLifecycle('run', 'failed', { code: end.error.code })
            return end
          }
          emitLifecycle('resume', 'failed', { code: 'RESUME_FAILED', error })
          end = {
            kind: 'failed',
            error: makeFailure('RESUME_FAILED', '无法恢复该会话，请核对会话绑定与工作台配置。', 'review'),
          }
          return end
        }
      }
      if (record.stopRequested) {
        end = stoppedEnd()
        emitLifecycle('run', 'failed', { code: end.error.code })
        return end
      }
      if (activeRun !== record) {
        end = endUnknown()
        emitLifecycle('run', 'unknown', { code: end.error.code })
        return end
      }
      record.dispatched = true
      emitLifecycle('run', 'started')
      projectorForRun = createAssistantStreamProjector({
        nativeSessionId: parsed.sessionId,
        onDelta: (delta) => {
          if (record.done || record.stopRequested) return
          try {
            onText(delta)
          } catch {
            // A display callback cannot break the active run.
          }
        },
        onDegrade: () => {
          emitStream('degraded')
          void closeStreamBridge()
        },
      })
      activeStreamProjector = projectorForRun
      const sessionRun = handle.run(parsed.text, {
        onNotification: (notification: HarnessNotification) => {
          if (record.done) return
          const nativeNotification = notification as unknown as RuntimeNotification
          const observation = observeNotification(nativeNotification, record.nativeSessionId)
          emit({ type: 'notification', atMs: elapsed(), ...observation })
          if (options.onNativeNotification !== undefined) {
            try {
              options.onNativeNotification(record.nativeSessionId, nativeNotification)
            } catch {
              // A read-only observer must never disturb the run or the stream.
            }
          }
        },
      })
      // Avoid an unhandled rejection if stop/close settles the race first.
      sessionRun.catch(() => {})
      const outcome = await Promise.race([
        sessionRun.then(
          (result) => ({ kind: 'result' as const, result }),
          (error: unknown) => ({ kind: 'error' as const, error }),
        ),
        cancelDeferred.promise.then((value) => ({ kind: 'cancelled' as const, value })),
      ])
      if (outcome.kind === 'cancelled') {
        end = outcome.value
        emitLifecycle(
          'run',
          end.kind === 'ok' ? 'ok' : end.kind === 'failed' ? 'failed' : 'unknown',
          end.kind === 'ok' ? {} : { code: end.error.code },
        )
      } else if (outcome.kind === 'error') {
        if (record.stopRequested) {
          end = stoppedEnd()
          emitLifecycle('run', 'failed', { code: end.error.code, error: outcome.error })
        } else if (closing || terminalStatus !== null) {
          end = endUnknown()
          emitLifecycle('run', 'unknown', { code: end.error.code, error: outcome.error })
        } else {
          const classified = classifyRunError(outcome.error)
          end = classified.kind === 'unknown'
            ? { kind: 'unknown', error: classified.error }
            : { kind: 'failed', error: classified.error }
          emitLifecycle('run', classified.kind, { code: classified.error.code, error: outcome.error })
        }
      } else {
        end = endFromResult(outcome.result, record.nativeSessionId)
        emitLifecycle(
          'run',
          end.kind === 'ok' ? 'ok' : end.kind === 'failed' ? 'failed' : 'unknown',
          end.kind === 'ok' ? {} : { code: end.error.code },
        )
      }
    } catch (error) {
      if (record.stopRequested) {
        end = stoppedEnd()
        emitLifecycle('run', 'failed', { code: end.error.code, error })
      } else if (closing || terminalStatus !== null) {
        end = endUnknown()
        emitLifecycle('run', 'unknown', { code: end.error.code, error })
      } else {
        const classified = classifyRunError(error)
        end = classified.kind === 'unknown'
          ? { kind: 'unknown', error: classified.error }
          : { kind: 'failed', error: classified.error }
        emitLifecycle('run', classified.kind, { code: classified.error.code, error })
      }
    } finally {
      record.done = true
      if (projectorForRun !== undefined) {
        if (activeStreamProjector === projectorForRun) activeStreamProjector = undefined
        projectorForRun.finish()
      }
      if (activeRun === record) activeRun = undefined
      rememberSettled(record.runId, end.kind === 'ok' ? 'ok' : end.kind)
      record.markSettled()
    }
    return end
  }

  async function stop(runId: string): Promise<'closed' | 'already-ended' | 'unknown'> {
    if (typeof runId !== 'string' || runId.length === 0) return 'unknown'
    const record = activeRun
    if (record === undefined || record.runId !== runId) {
      if (stopOutcomes.get(runId) === 'unknown') return 'unknown'
      return settledRuns.has(runId) ? 'already-ended' : 'unknown'
    }
    const existingTask = stopTasks.get(runId)
    if (existingTask !== undefined) return existingTask
    const task = (async (): Promise<'closed' | 'unknown'> => {
      record.stopRequested = true
      emitLifecycle('stop', 'started', { code: undefined })
      record.cancel(stoppedEnd())
      if (!record.dispatched) {
        // Stopped while the harness/session was still being prepared: no model
        // request was dispatched, so no process needs to be closed for this run.
        rememberStopOutcome(runId, 'closed')
        emitLifecycle('stop', 'ok')
        return 'closed'
      }
      stoppingInstance = true
      const current = harness
      if (current === undefined) {
        await closeStreamBridge()
        rememberStopOutcome(runId, 'unknown')
        emitLifecycle('stop', 'unknown', { code: 'OUTCOME_UNKNOWN' })
        stoppingInstance = false
        return 'unknown'
      }
      try {
        await current.close()
        // Cleanup is confirmed: a fresh harness may be launched for a later turn.
        harness = undefined
        sessions.clear()
        rememberStopOutcome(runId, 'closed')
        emitLifecycle('stop', 'ok')
        return 'closed'
      } catch (error) {
        closeFailure = makeFailure(
          'OUTCOME_UNKNOWN',
          '运行时进程未能确认退出，请重新启动工作台。',
          'review',
        )
        terminalStatus = {
          state: 'unavailable',
          provider: activeProvider,
          model,
          streamMode,
          error: closeFailure,
        }
        rememberStopOutcome(runId, 'unknown')
        emitLifecycle('stop', 'unknown', { code: 'OUTCOME_UNKNOWN', error })
        return 'unknown'
      } finally {
        await closeStreamBridge()
        stoppingInstance = false
      }
    })()
    stopTasks.set(runId, task)
    const result = await task
    stopTasks.delete(runId)
    await record.settled
    return result
  }

  function close(): Promise<void> {
    if (closeTask !== undefined) return closeTask
    closeTask = (async () => {
      closing = true
      const record = activeRun
      if (record !== undefined) {
        record.stopRequested = true
        record.cancel(endUnknown())
      }
      // A start/relaunch already in flight may still own a process; wait for it
      // (launchHarness reaps the process when it observes `closing`).
      if (startTask !== undefined) {
        try {
          await startTask
        } catch {
          // start() reports failures as status; the cleanup below still runs.
        }
      }
      if (launchTask !== undefined) {
        try {
          await launchTask
        } catch {
          // Same: only cleanup evidence matters here.
        }
      }
      const current = harness
      let failure: unknown
      if (current !== undefined) {
        try {
          await current.close()
          harness = undefined
          sessions.clear()
        } catch (error) {
          failure = error
          closeFailure = makeFailure(
            'OUTCOME_UNKNOWN',
            '运行时进程未能确认退出，请重新启动工作台。',
            'review',
          )
        }
      }
      await closeStreamBridge()
      if (record !== undefined) await record.settled
      terminalStatus = {
        state: 'unavailable',
        provider: activeProvider,
        model,
        streamMode,
        error: closeFailure ?? reconnectFailure(),
      }
      closing = false
      if (failure !== undefined) {
        emitLifecycle('close', 'unknown', { code: 'OUTCOME_UNKNOWN', error: failure })
        throw failure
      }
      emitLifecycle('close', 'ok')
    })()
    return closeTask
  }

  return { start, open, run, stop, close }
}
