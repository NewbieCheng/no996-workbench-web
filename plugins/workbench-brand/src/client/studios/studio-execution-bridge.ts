/**
 * Unified real execution bridge connecting every studio page to the official
 * DSH session lifecycle (`session/create` -> `session/state` -> `session/prompt`
 * -> `session/wait` -> `session/cancel`).
 *
 * Strictly zero second sender, zero fake progress, zero browser API keys.
 * Every button click executes inside the exact same official DSH session that
 * opens in the right split sidebar (`ctx.sidebarRight`) on demand.
 */
import type { NativeChatDockHandle } from '../chat/controller.ts'
import { nativeRpc } from '../stage3/api.ts'
import { getProviderOverview, providerStatuses } from '../stage3/providers-api.ts'
import { buildStudioPrompt, extractTextFromHistoryRecords, getStudioRecipe, parseStudioItems } from './studio-recipes.ts'
import type {
  StudioExecutionAdapter,
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioPageId,
} from './types.ts'

export type StudioRunPhase = 'idle' | 'running' | 'completed' | 'failed' | 'cancelled'

export interface StudioRunSnapshot {
  readonly pageId: StudioPageId
  readonly phase: StudioRunPhase
  readonly label: string
  readonly presetLabel: string
  readonly estimatedRange: string
  readonly startedAt: number | null
  readonly finishedAt: number | null
  readonly sessionId: string | null
  readonly message: string
}

const SESSION_KEY_PREFIX = 'no996:studio:session:'
const DEFAULT_WAIT_MS = 60_000

function storageKey(spaceId: string | null | undefined, pageId: StudioPageId): string {
  return `${SESSION_KEY_PREFIX}${spaceId || 'host'}:${pageId}`
}

function readBoundSessionId(spaceId: string | null | undefined, pageId: StudioPageId): string | null {
  try {
    return localStorage.getItem(storageKey(spaceId, pageId)) || null
  } catch {
    return null
  }
}

function writeBoundSessionId(spaceId: string | null | undefined, pageId: StudioPageId, sessionId: string | null): void {
  try {
    const key = storageKey(spaceId, pageId)
    if (sessionId) localStorage.setItem(key, sessionId)
    else localStorage.removeItem(key)
    // Also mirror to pageId-only key so workbench-sidebar's topbar button finds it immediately.
    const shortKey = `${SESSION_KEY_PREFIX}${pageId}`
    if (sessionId) localStorage.setItem(shortKey, sessionId)
    else localStorage.removeItem(shortKey)
  } catch {
    // Ignore storage errors in restricted contexts.
  }
}

function newRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `no996-studio-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export interface StudioExecutionBridge {
  readonly adapter: StudioExecutionAdapter
  readonly getSnapshot: () => StudioRunSnapshot
  readonly subscribe: (listener: () => void) => () => void
  readonly openProcess: (presentation?: 'dock' | 'float') => void
  readonly cancelActive: () => void
  readonly resetSession: () => void
  readonly refreshAvailability: () => Promise<boolean>
}

export function createStudioExecutionBridge(options: {
  pageId: StudioPageId
  spaceId?: string | null
  chatDock?: NativeChatDockHandle | null
}): StudioExecutionBridge {
  const { pageId, spaceId, chatDock } = options
  const recipe = getStudioRecipe(pageId)
  const listeners = new Set<() => void>()

  let modelAvailable: boolean | null = null
  let activeAbort: AbortController | null = null
  let snapshot: StudioRunSnapshot = {
    pageId,
    phase: 'idle',
    label: recipe.label,
    presetLabel: recipe.presetLabel,
    estimatedRange: recipe.estimatedRange,
    startedAt: null,
    finishedAt: null,
    sessionId: readBoundSessionId(spaceId, pageId),
    message: '',
  }

  const emit = (patch: Partial<StudioRunSnapshot>) => {
    snapshot = { ...snapshot, ...patch }
    for (const listener of listeners) {
      try { listener() } catch { /* ignore */ }
    }
  }

  const refreshAvailability = async (): Promise<boolean> => {
    try {
      const overview = await getProviderOverview()
      const hasAny = providerStatuses(overview).some((s) => s.models.length > 0)
      modelAvailable = hasAny
      return hasAny
    } catch {
      modelAvailable = false
      return false
    }
  }

  const ensureSession = async (signal: AbortSignal): Promise<string> => {
    const existing = readBoundSessionId(spaceId, pageId)
    if (existing) {
      try {
        await nativeRpc('session/state', { request: { sessionId: existing } }, signal)
        return existing
      } catch {
        // Stale session id; recreate cleanly below.
      }
    }
    const created = await nativeRpc<{ sessionId: string; agentPreset?: string }>(
      'session/create',
      { request: { agentPreset: recipe.presetId } },
      signal,
    )
    if (!created?.sessionId) {
      throw new Error('未能创建页面专属官方会话，请确认预设插件已启用。')
    }
    writeBoundSessionId(spaceId, pageId, created.sessionId)
    emit({ sessionId: created.sessionId })
    return created.sessionId
  }

  const adapter: StudioExecutionAdapter = {
    status: () => {
      if (modelAvailable === false) {
        return {
          state: 'unconfigured',
          reason: '当前空间尚未配置可用模型，请先前往「设置 → 模型接入」配置后再试。',
        }
      }
      return { state: 'ready' }
    },
    submit: async (input: StudioExecutionInput, externalSignal?: AbortSignal): Promise<StudioExecutionOutcome> => {
      const controller = new AbortController()
      activeAbort = controller
      const onExternalAbort = () => controller.abort()
      externalSignal?.addEventListener('abort', onExternalAbort, { once: true })

      const startedAt = Date.now()
      emit({
        phase: 'running',
        startedAt,
        finishedAt: null,
        message: `正在按「${recipe.presetLabel}」预设执行${recipe.label}…`,
      })

      try {
        const ready = await refreshAvailability()
        if (!ready) {
          emit({
            phase: 'failed',
            finishedAt: Date.now(),
            message: '当前空间尚未配置可用模型，无法提交。请前往「设置 → 模型接入」。',
          })
          return {
            status: 'failed',
            error: '当前空间尚未配置可用模型，请前往「设置 → 模型接入」。',
          }
        }

        const sessionId = await ensureSession(controller.signal)
        const stateBefore = await nativeRpc<{ cursor?: number }>(
          'session/state',
          { request: { sessionId } },
          controller.signal,
        )
        const afterSeq = typeof stateBefore?.cursor === 'number' ? stateBefore.cursor : undefined

        // If the right sidebar is ALREADY open, sync it to this active session without popping it open unasked.
        if (chatDock?.getSnapshot().mode !== 'closed') {
          chatDock?.open({ presentation: 'dock', target: sessionId })
        }

        const promptText = buildStudioPrompt(input)
        const requestId = newRequestId()
        await nativeRpc(
          'session/prompt',
          {
            request: {
              requestId,
              sessionId,
              mode: 'queue',
              content: [{ type: 'text', text: promptText }],
            },
          },
          controller.signal,
        )

        const waited = await nativeRpc<{
          reason?: 'idle' | 'input-required' | 'timeout'
          output?: { records?: unknown[] }
        }>(
          'session/wait',
          {
            request: {
              sessionId,
              timeoutMs: DEFAULT_WAIT_MS,
              maxMessages: 20,
              ...(afterSeq !== undefined ? { afterSeq } : {}),
            },
          },
          controller.signal,
        )

        if (waited?.reason === 'timeout') {
          emit({
            phase: 'running',
            message: '任务仍在右侧会话执行中，可点击「展开执行过程」实时查看。',
          })
          return {
            status: 'processing',
            receiptId: requestId,
            message: '任务仍在右侧官方会话执行中，可展开右侧栏查看进度。',
          }
        }

        const records = Array.isArray(waited?.output?.records) ? waited.output.records : []
        const text = extractTextFromHistoryRecords(records)
        if (!text) {
          emit({
            phase: 'completed',
            finishedAt: Date.now(),
            message: '会话已结束，未检测到可直接回写的文本结果；请在右侧展开查看详情。',
          })
          return {
            status: 'processing',
            receiptId: requestId,
            message: '会话已结束，请在右侧展开查看完整回执与附件。',
          }
        }

        const items = parseStudioItems(pageId, text)
        emit({
          phase: 'completed',
          finishedAt: Date.now(),
          message: `已完成（${Math.max(1, Math.round((Date.now() - startedAt) / 1000))} 秒），结果已回写。`,
        })
        return {
          status: 'completed',
          receiptId: requestId,
          text,
          items,
        }
      } catch (error) {
        if (controller.signal.aborted) {
          if (snapshot.sessionId) {
            nativeRpc('session/cancel', { request: { sessionId: snapshot.sessionId } }).catch(() => {})
          }
          emit({
            phase: 'cancelled',
            finishedAt: Date.now(),
            message: '已取消本次执行，草稿已保留。',
          })
          return { status: 'failed', error: '已取消本次执行。' }
        }
        const message = error instanceof Error ? error.message : String(error)
        emit({
          phase: 'failed',
          finishedAt: Date.now(),
          message: `执行失败：${message}`,
        })
        return { status: 'failed', error: message }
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
      const target = snapshot.sessionId ?? readBoundSessionId(spaceId, pageId) ?? undefined
      if (chatDock) {
        chatDock.open({ presentation, ...(target ? { target } : {}) })
      }
    },
    cancelActive: () => {
      activeAbort?.abort()
    },
    resetSession: () => {
      writeBoundSessionId(spaceId, pageId, null)
      emit({ sessionId: null, phase: 'idle', startedAt: null, finishedAt: null, message: '' })
    },
    refreshAvailability,
  }
}
