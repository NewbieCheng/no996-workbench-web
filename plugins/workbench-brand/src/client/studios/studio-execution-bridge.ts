/**
 * Single official execution adapter for studio pages.
 *
 * One accepted click creates a fresh official DSH session, submits one prompt,
 * waits on the official wait endpoint until that turn settles, and returns only
 * verified assistant text. The official right-hand conversation is retained as
 * the source of truth for streaming, approvals and later continuation. This
 * module never draws chat UI, stores credentials, or uses a second sender.
 */
import type { NativeChatDockHandle } from '../chat/controller.ts'
import { nativeRpc } from '../stage3/api.ts'
import { getProviderOverview } from '../stage3/providers-api.ts'
import type { ProviderOverview } from '../stage3/providers-api.ts'
import { getStudioRecipe } from './studio-recipes.ts'
import { prepareStudioAction, verifyStudioResult } from './studio-action.ts'
import { sanitizeStudioStepText, summarizeStudioEventSteps } from './studio-run-steps.ts'
import { checkStudioSession } from '../studio-storage.ts'
import type { StudioContextReceipt } from '../../../../../shared/studio-context-policy.ts'
import type {
  StudioExecutionAdapter,
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioPageId,
} from './types.ts'

export type StudioRunPhase = 'idle' | 'running' | 'processing' | 'completed' | 'failed' | 'cancelled'

export type StudioRunStepSource = 'bridge' | 'session/prompt' | 'session/wait' | 'session/events' | 'verify'

/** One real, allow-listed progress step observed during this run. */
export interface StudioRunStep {
  readonly id: string
  readonly message: string
  readonly phase: StudioRunPhase
  readonly at: number
  readonly source: StudioRunStepSource
  /** Official DSH event seq when this step came from session events. */
  readonly seq?: number
}

export interface StudioRunSnapshot {
  readonly pageId: StudioPageId
  readonly phase: StudioRunPhase
  readonly label: string
  readonly presetLabel: string
  readonly estimatedRange: string
  readonly startedAt: number | null
  readonly finishedAt: number | null
  readonly sessionId: string | null
  readonly runId: string | null
  readonly requestId: string | null
  readonly message: string
  readonly steps: readonly StudioRunStep[]
  /** Unified context/permission receipt for the current or most recent run. */
  readonly context: StudioContextReceipt | null
}

const DEFAULT_WAIT_CHUNK_MS = 30_000

type Rpc = (method: string, args: unknown, signal?: AbortSignal) => Promise<any>

export interface StudioExecutionBridgeOptions {
  readonly pageId: StudioPageId
  readonly spaceId?: string | null
  readonly projectId?: string | null
  readonly documentId?: string | null
  readonly chatDock?: NativeChatDockHandle | null
  /** Test injection only; production uses the official same-origin RPC envelope. */
  readonly rpc?: Rpc
  /** Test injection only; production reads the official provider overview. */
  readonly checkAvailability?: () => Promise<boolean>
  /** Test injection only; production resolves from the official provider overview. */
  readonly resolveModel?: () => Promise<StudioRoutableModel | null>
  readonly checkSession?: typeof checkStudioSession
  /** Optional durable run status callback owned by the host adapter. */
  readonly persistRun?: (run: Readonly<Record<string, unknown>>) => void
}

export interface StudioRoutableModel {
  readonly provider: string
  readonly model: string
}

type StudioRunStepInput = {
  readonly id: string
  readonly message: string
  readonly phase?: StudioRunPhase
  readonly at?: number
  readonly source: StudioRunStepSource
  readonly seq?: number
}

function stepInputList(value: StudioRunStepInput | readonly StudioRunStepInput[] | undefined): readonly StudioRunStepInput[] {
  if (value === undefined) return []
  return Array.isArray(value) ? value : [value as StudioRunStepInput]
}

/**
 * Pick a model that the official Host itself reports as routable and lists in
 * its catalog. Prefer the Host's saved default only when that route is actually
 * usable; otherwise use the first routable catalog model instead of a stock
 * default that may not be configured in this space.
 */
export function resolveRoutableStudioModel(overview: ProviderOverview): StudioRoutableModel | null {
  const routable = new Set(overview.routableProviders)
  const candidates: StudioRoutableModel[] = []
  for (const group of overview.groups) {
    if (!routable.has(group.id) || !Array.isArray(group.models)) continue
    for (const model of group.models) {
      if (typeof model?.id !== 'string' || model.id.length === 0) continue
      candidates.push({ provider: group.id, model: model.id })
    }
  }
  if (candidates.length === 0) return null
  const preferred = overview.defaultSelection
  if (preferred) {
    const match = candidates.find((item) => item.provider === preferred.provider && item.model === preferred.model)
    if (match) return match
  }
  return candidates[0]!
}

export function newStudioRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `no996-studio-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function recordMetadata(records: readonly unknown[]): { turn?: number; seq?: number } {
  let turn: number | undefined
  let seq: number | undefined
  for (const raw of records) {
    if (!raw || typeof raw !== 'object') continue
    const rec = raw as Record<string, unknown>
    const event = (rec.event && typeof rec.event === 'object' ? rec.event : rec) as Record<string, unknown>
    const data = event.data && typeof event.data === 'object' ? event.data as Record<string, unknown> : undefined
    if (typeof event.seq === 'number' && Number.isFinite(event.seq) && (seq === undefined || event.seq > seq)) seq = event.seq
    const value = data?.turn ?? (data?.message && typeof data.message === 'object' ? (data.message as Record<string, unknown>).turn : undefined)
    if (typeof value === 'number' && Number.isFinite(value)) turn = value
  }
  return { ...(turn !== undefined ? { turn } : {}), ...(seq !== undefined ? { seq } : {}) }
}

export interface StudioExecutionBridge {
  readonly adapter: StudioExecutionAdapter
  readonly getSnapshot: () => StudioRunSnapshot
  readonly subscribe: (listener: () => void) => () => void
  /**
   * Detach this bridge when its owning page unmounts or changes work scope.
   * An already submitted remote turn is left with the official session; its
   * result is never reported as completed to the old page after detaching.
   */
  readonly dispose: () => void
  readonly openProcess: (presentation?: 'dock' | 'float') => void
  /** Open one exact official conversation. Never creates a session or sends. */
  readonly openSession: (sessionId: string, label?: string) => boolean
  /** Read official session liveness for a persisted run hint. Never sends or mutates. */
  readonly inspectSession: (sessionId: string, signal?: AbortSignal) => Promise<StudioSessionInspection>
  readonly cancelActive: () => void
  readonly resetSession: () => void
  readonly refreshAvailability: () => Promise<boolean>
}

class StudioBridgeDetachedError extends Error {
  constructor() {
    super('Studio bridge detached')
    this.name = 'StudioBridgeDetachedError'
  }
}

/**
 * Single gateway for department-skill prompts. The department page still owns
 * its exact skill verification, but every official prompt submission passes
 * through this module instead of scattering raw RPC calls across pages.
 */
export async function submitDepartmentRequestOfficial(
  sessionId: string,
  text: string,
  signal?: AbortSignal,
): Promise<void> {
  const { cursor } = await nativeRpc<{ cursor: number }>('session/state', { request: { sessionId } }, signal)
  await nativeRpc('session/prompt', {
    request: { sessionId, requestId: newStudioRequestId(), mode: 'queue', content: [{ type: 'text', text }] },
  }, signal)
  for (;;) {
    const { reason } = await nativeRpc<{ reason: string }>('session/wait', {
      request: { sessionId, timeoutMs: 15_000, maxMessages: 100, afterSeq: cursor },
    }, signal)
    if (reason === 'idle') return
    if (reason === 'input-required') throw Error('请打开 AI 对话补充信息，再点击「核验上次调用」读取回复。')
    if (reason !== 'timeout') throw Error('暂时无法获取进度，请稍后核验上次调用。')
  }
}

export interface StudioSessionInspection {
  readonly reachable: boolean
  readonly running: boolean
  readonly active: boolean
  readonly cursor: number | null
  readonly waitingInput: boolean
  readonly message: string
}

export function createStudioExecutionBridge(options: StudioExecutionBridgeOptions): StudioExecutionBridge {
  const { pageId, chatDock } = options
  const recipe = getStudioRecipe(pageId)
  const rpc: Rpc = options.rpc ?? nativeRpc
  const listeners = new Set<() => void>()
  let disposed = false

  let modelAvailable: boolean | null = null
  let routableModel: StudioRoutableModel | null = null
  let activeAbort: AbortController | null = null
  let evidence: Record<string,unknown> = {}
  let snapshot: StudioRunSnapshot = {
    pageId,
    phase: 'idle',
    label: recipe.label,
    presetLabel: recipe.presetLabel,
    estimatedRange: recipe.estimatedRange,
    startedAt: null,
    finishedAt: null,
    sessionId: null,
    runId: null,
    requestId: null,
    message: '',
    steps: [],
    context: null,
  }

  const emit = (
    patch: Partial<StudioRunSnapshot>,
    stepInput?: StudioRunStepInput | readonly StudioRunStepInput[],
  ): void => {
    let steps = patch.steps ?? snapshot.steps
    const requested = stepInputList(stepInput)
    if (requested.length > 0) {
      const phase = patch.phase ?? snapshot.phase
      const additions: StudioRunStep[] = []
      for (const step of requested) {
        if (steps.some((existing) => existing.id === step.id)) continue
        if (additions.some((existing) => existing.id === step.id)) continue
        additions.push({
          id: step.id,
          message: step.message,
          phase: step.phase ?? phase,
          at: step.at ?? Date.now(),
          source: step.source,
          ...(step.seq !== undefined ? { seq: step.seq } : {}),
        })
      }
      if (additions.length > 0) steps = [...steps, ...additions]
    }
    snapshot = { ...snapshot, ...patch, steps }
    const runId = snapshot.runId ?? snapshot.requestId
    if (runId && options.persistRun) {
      try {
        options.persistRun({
          runId,
          pageId,
          status: snapshot.phase,
          requestId: snapshot.requestId,
          sessionId: snapshot.sessionId,
          startedAt: snapshot.startedAt,
          finishedAt: snapshot.finishedAt,
          message: snapshot.message,
          ...(snapshot.context
            ? {
                workId: snapshot.context.workId,
                contextSummary: snapshot.context.summary,
                context: snapshot.context,
              }
            : {}),
          ...evidence,
        })
      } catch {
        // Run status telemetry must never break the official execution.
      }
    }
    for (const listener of listeners) {
      try { listener() } catch { /* a page subscriber must not break the run */ }
    }
  }

  const refreshAvailability = async (): Promise<boolean> => {
    if (options.checkAvailability) {
      try {
        modelAvailable = Boolean(await options.checkAvailability())
      } catch {
        modelAvailable = false
      }
      return modelAvailable
    }
    try {
      routableModel = options.resolveModel
        ? await options.resolveModel()
        : resolveRoutableStudioModel(await getProviderOverview())
      // A catalog group alone is not a usable route. Require the official
      // overview to mark that provider routable and list a concrete model.
      modelAvailable = routableModel !== null
      return modelAvailable
    } catch {
      routableModel = null
      modelAvailable = false
      return false
    }
  }

  const adapter: StudioExecutionAdapter = {
    id: 'no996-official-session-bridge-v1',
    status: () => {
      if (modelAvailable === null) {
        return { state: 'unavailable', reason: '正在检查当前空间的模型连接与可路由能力，请稍候。' }
      }
      if (modelAvailable === false) {
        return {
          state: 'unconfigured',
          reason: '当前空间尚未配置可用模型，请先前往「设置 → 模型」配置后再试。',
        }
      }
      return { state: 'ready' }
    },
    submit: async (input: StudioExecutionInput, submitOptions): Promise<StudioExecutionOutcome> => {
      if (submitOptions.signal?.aborted) {
        return { status: 'cancelled', error: '本次执行尚未开始，输入与草稿已保留。' }
      }
      if (disposed) {
        return { status: 'failed', error: '当前页面作用域已失效，本次未提交；请返回原页面后重试。' }
      }
      if (activeAbort) {
        return { status: 'failed', error: '当前页面已有一项任务在执行，请等待完成或先取消后再试。' }
      }
      const controller = new AbortController()
      activeAbort = controller
      const externalSignal = submitOptions.signal
      const onExternalAbort = (): void => controller.abort()
      externalSignal?.addEventListener('abort', onExternalAbort, { once: true })

      const startedAt = Date.now()
      const requestId = newStudioRequestId()
      let sessionId: string | null = null
      let promptStarted = false
      let waitingStepShown = false
      const seenWaitEventKeys = new Set<string>()
      const ensureAttached = (): void => {
        if (disposed) throw new StudioBridgeDetachedError()
      }
      const collectWaitSteps = (records: readonly unknown[]): StudioRunStepInput[] => {
        const collected: StudioRunStepInput[] = []
        for (const summary of summarizeStudioEventSteps(records, 'session/wait')) {
          if (seenWaitEventKeys.has(summary.key)) continue
          seenWaitEventKeys.add(summary.key)
          collected.push({
            id: `event:${summary.key}`,
            message: summary.message,
            source: summary.source,
            ...(summary.seq !== null ? { seq: summary.seq } : {}),
          })
        }
        return collected
      }
      const READY_MESSAGE = '已受理，等待回复…'
      const WAITING_MESSAGE = '官方仍在处理，继续等待回复…'
      evidence = input.actionId ? {actionId:input.actionId,validation:'pending'} : {}
      emit({
        phase: 'running',
        startedAt,
        finishedAt: null,
        sessionId: null,
        runId: requestId,
        requestId,
        message: '正在检查当前空间的模型连接…',
        context: null,
      }, { id: 'check-model', message: '正在检查当前空间的模型连接…', source: 'bridge' })

      try {
        if (input.pageId!==pageId) throw Error('ACTION_MISMATCH：页面与执行入口不匹配')
        const prepared = prepareStudioAction({
          ...input,
          projectId: input.projectId ?? options.projectId ?? null,
          documentId: input.documentId ?? options.documentId ?? null,
        })
        evidence={...evidence,skill:prepared.skill,presetId:prepared.route.presetId}
        emit({ context: prepared.contextReceipt })
        const ready = await refreshAvailability()
        ensureAttached()
        if (!ready) {
          const error = '当前空间尚未配置可用模型，无法提交。请前往「设置 → 模型」。'
          const message = `执行失败：${error}`
          emit(
            { phase: 'failed', finishedAt: Date.now(), message },
            { id: 'failed', message, source: 'bridge', phase: 'failed' },
          )
          return { status: 'failed', receiptId: requestId, error }
        }
        emit(
          { message: '正在创建官方会话…' },
          { id: 'create-session', message: '正在创建官方会话…', source: 'bridge' },
        )
        const created = await rpc(
          'session/create',
          { request: { agentPreset: prepared.route.presetId } },
          controller.signal,
        )
        ensureAttached()
        if (!created || typeof created.sessionId !== 'string' || created.sessionId.length === 0) {
          throw new Error('未能创建官方会话，请确认对应预设已启用。')
        }
        const officialSessionId: string = created.sessionId
        sessionId = officialSessionId
        emit(
          { sessionId, message: '已创建官方会话，正在核对技能与模型路由…' },
          { id: 'prepare-action', message: '已创建官方会话，正在核对技能与模型路由…', source: 'bridge' },
        )
        if (routableModel) {
          await rpc(
            'session/selectModel',
            { request: { sessionId: officialSessionId, provider: routableModel.provider, model: routableModel.model } },
            controller.signal,
          )
          ensureAttached()
        }
        const stateBefore = await rpc('session/state', { request: { sessionId: officialSessionId } }, controller.signal)
        ensureAttached()
        const cursor = stateBefore && typeof stateBefore.cursor === 'number' && Number.isFinite(stateBefore.cursor)
          ? stateBefore.cursor
          : 0
        {
          const actual=await (options.checkSession??checkStudioSession)(officialSessionId,prepared.action.actionId,controller.signal)
          if (actual?.skill?.name!==prepared.skill.name || actual.skill.version!==prepared.skill.version ||
              actual.skill.contentHash!==prepared.skill.contentHash || actual.skill.provider!==prepared.skill.provider ||
              actual.presetId!==prepared.route.presetId) throw Error('SKILL_VERSION_MISMATCH：会话和客户端的 Skill 不一致')
          if (!actual.model?.provider || !actual.model.model || (routableModel &&
              (actual.model.provider!==routableModel.provider || actual.model.model!==routableModel.model))) throw Error('MODEL_MISMATCH：模型路由已变化')
          evidence={...evidence,model:actual.model}
        }
        ensureAttached()
        const promptText = prepared.request
        const submittingMessage = `正在提交「${recipe.label}」任务…`
        emit(
          { message: submittingMessage },
          { id: 'submit-prompt', message: submittingMessage, source: 'bridge' },
        )
        promptStarted = true
        await rpc(
          'session/prompt',
          {
            request: {
              requestId,
              sessionId: officialSessionId,
              mode: 'queue',
              content: [{ type: 'text', text: promptText }],
            },
          },
          controller.signal,
        )
        ensureAttached()
        emit(
          { message: READY_MESSAGE },
          { id: 'prompt-accepted', message: READY_MESSAGE, source: 'session/prompt' },
        )
        let waited: any = null
        let terminalSteps: StudioRunStepInput[] = []
        const chunkMs = Number.isFinite(submitOptions.timeoutMs) && submitOptions.timeoutMs > 0
          ? Math.max(1_000, Math.min(DEFAULT_WAIT_CHUNK_MS, Math.floor(submitOptions.timeoutMs)))
          : DEFAULT_WAIT_CHUNK_MS
        for (;;) {
          if (controller.signal.aborted) controller.signal.throwIfAborted()
          waited = await rpc(
            'session/wait',
            { request: { sessionId: officialSessionId, timeoutMs: chunkMs, maxMessages: 100, afterSeq: cursor } },
            controller.signal,
          )
          ensureAttached()
          const reason = waited?.reason
          const waitRecords = Array.isArray(waited?.output?.records) ? waited.output.records : []
          const newSteps = collectWaitSteps(waitRecords)
          if (reason === 'idle' || reason === 'input-required') {
            terminalSteps = newSteps
            break
          }
          const waitingSteps: StudioRunStepInput[] = [...newSteps]
          if (!waitingStepShown) {
            waitingSteps.push({ id: 'waiting', message: WAITING_MESSAGE, source: 'session/wait' })
            waitingStepShown = true
          }
          emit(
            {
              phase: 'running',
              sessionId,
              runId: requestId,
              requestId,
              message: WAITING_MESSAGE,
            },
            waitingSteps,
          )
        }

        const records = Array.isArray(waited?.output?.records) ? waited.output.records : []
        const metadata = recordMetadata(records)
        if (waited?.reason === 'input-required') {
          const message = '需要你到原会话补充或确认信息；当前尚未回填结果。'
          emit(
            { phase: 'processing', sessionId, message },
            [...terminalSteps, { id: 'input-required', message, source: 'session/wait', phase: 'processing' }],
          )
          return {
            status: 'processing',
            receiptId: requestId,
            sessionId: officialSessionId,
            ...metadata,
            message,
          }
        }

        const readingMessage = '已收到结果，正在核对…'
        emit(
          { message: readingMessage },
          [...terminalSteps, { id: 'reading-events', message: readingMessage, source: 'session/events' }],
        )
        const page=await rpc('session/events',{request:{address:{kind:'session',sessionId:officialSessionId},maxMessages:100}},controller.signal)
        ensureAttached()
        const verified=await verifyStudioResult(prepared,page)
        ensureAttached()
        controller.signal.throwIfAborted()
        evidence={...evidence,...verified.evidence}
        const completedMessage = '校验通过，结果已回填'
        emit(
          { phase: 'completed', finishedAt: Date.now(), message: completedMessage },
          { id: 'verified', message: completedMessage, source: 'verify', phase: 'completed' },
        )
        return {status:'completed',receiptId:requestId,sessionId:officialSessionId,items:verified.items,text:verified.text,seq:verified.seq,turn:verified.turn}
      } catch (error) {
        if (error instanceof StudioBridgeDetachedError) {
          const message = '页面作用域已切换，本次结果不会回填旧页面；若官方会话已创建，可回到原会话核对进展。'
          emit(
            {
              phase: 'processing',
              finishedAt: null,
              sessionId,
              message,
            },
            {
              id: 'detached',
              message,
              source: 'bridge',
              phase: 'processing',
            },
          )
          return {
            status: 'processing',
            receiptId: requestId,
            ...(sessionId ? { sessionId } : {}),
            message,
          }
        }
        if (input.actionId) evidence={...evidence,validation:controller.signal.aborted?'cancelled':'failed'}
        if (controller.signal.aborted) {
          const cancelRequested = Boolean(promptStarted && sessionId)
          if (cancelRequested && sessionId) {
            void rpc('session/cancel', { request: { sessionId } }).catch(() => {})
          }
          const message = cancelRequested
            ? '已发出取消请求，以官方会话实际状态为准；输入与既有草稿均保留。'
            : '已取消本次执行（尚未提交）；输入与既有草稿均保留。'
          emit(
            { phase: 'cancelled', finishedAt: Date.now(), sessionId, message },
            {
              id: cancelRequested ? 'cancel-requested' : 'cancelled',
              message,
              source: 'bridge',
              phase: 'cancelled',
            },
          )
          return {
            status: 'cancelled',
            receiptId: requestId,
            ...(sessionId ? { sessionId } : {}),
            error: cancelRequested ? '已发出取消请求。' : '已取消本次执行。',
          }
        }
        const message = error instanceof Error ? error.message : String(error)
        const failedMessage = `执行失败：${message}`
        emit(
          { phase: 'failed', finishedAt: Date.now(), sessionId, message: failedMessage },
          {
            id: 'failed',
            message: `执行失败：${sanitizeStudioStepText(message, 180)}`,
            source: 'bridge',
            phase: 'failed',
          },
        )
        return {
          status: 'failed',
          receiptId: requestId,
          ...(sessionId ? { sessionId } : {}),
          error: message,
        }
      } finally {
        externalSignal?.removeEventListener('abort', onExternalAbort)
        if (activeAbort === controller) activeAbort = null
      }
    },
  }

  return {
    adapter,
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    openProcess: (presentation = 'dock') => {
      const target = snapshot.sessionId ?? undefined
      if (chatDock && target) chatDock.open({ presentation, target, label: recipe.label })
    },
    dispose: () => {
      if (disposed) return
      disposed = true
      listeners.clear()
    },
    openSession: (sessionId, label = recipe.label) => {
      if (!chatDock || !sessionId) return false
      try {
        chatDock.open({ presentation: 'dock', target: sessionId, label })
        const target = chatDock.getSnapshot?.()?.target
        return !target || (target.kind === 'session' && target.sessionId === sessionId)
      } catch {
        return false
      }
    },
    inspectSession: async (sessionId, signal) => {
      if (!sessionId) {
        return { reachable: false, running: false, active: false, cursor: null, waitingInput: false, message: '缺少官方会话标识。' }
      }
      try {
        const state = await rpc('session/state', { request: { sessionId } }, signal)
        if (!state || typeof state !== 'object') {
          return { reachable: false, running: false, active: false, cursor: null, waitingInput: false, message: '官方会话状态响应无效。' }
        }
        const value = state as Record<string, unknown>
        return {
          reachable: true,
          running: value.running === true,
          active: value.active === true,
          cursor: typeof value.cursor === 'number' && Number.isFinite(value.cursor) ? value.cursor : null,
          waitingInput: Array.isArray(value.pendingInput) && value.pendingInput.length > 0,
          message: '',
        }
      } catch (error) {
        return {
          reachable: false, running: false, active: false, cursor: null, waitingInput: false,
          message: error instanceof Error ? error.message.slice(0, 160) : '暂时无法读取官方会话状态。',
        }
      }
    },
    cancelActive: () => {
      activeAbort?.abort()
    },
    resetSession: () => {
      if (activeAbort && !activeAbort.signal.aborted) activeAbort.abort()
      emit({ sessionId: null, runId: null, requestId: null, phase: 'idle', startedAt: null, finishedAt: null, message: '', steps: [], context: null })
    },
    refreshAvailability,
  }
}
