/**
 * Honest execution + handoff runners for the studio pages.
 *
 * `runStudioExecution` only calls the host-provided authorized adapter and
 * normalizes its outcome; it never invents items, progress, or success. When
 * no adapter is ready, the pages clearly show「未连接 AI 执行」and only hand a
 * user draft to the host fallback callback on an explicit click.
 */
import type {
  StudioContext,
  StudioActions,
  StudioExecutionAdapter,
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioHandoff,
  StudioHandoffMode,
} from './types.ts'
import { isStudioRecord, normalizeDraftText, normalizeStudioLine } from './model.ts'
import { submitStudioAction } from './studio-action.ts'

export const DEFAULT_EXECUTION_TIMEOUT_MS = 45_000
export const DEFAULT_HANDOFF_TIMEOUT_MS = 10_000

export interface StudioConnectionView {
  readonly connected: boolean
  readonly label: string
  readonly detail: string
}

/** Read the adapter's own availability; anything except `ready` stays disconnected. */
export function readStudioConnection(adapter?: StudioExecutionAdapter | null): StudioConnectionView {
  if (!adapter) {
    return {
      connected: false,
      label: '未连接 AI 执行',
      detail:
        '宿主未提供已授权的执行适配器；本页不会自动生成或提交内容，你仍可手写本地草稿，或点击「带到 AI 对话」把草稿交给宿主。',
    }
  }
  let status: unknown
  try {
    status = adapter.status()
  } catch {
    return {
      connected: false,
      label: '未连接 AI 执行',
      detail:
        '执行适配器状态读取失败；本页不会自动提交内容，你仍可手写本地草稿，或点击「带到 AI 对话」把草稿交给宿主。',
    }
  }
  if (isStudioRecord(status) && status.state === 'ready') {
    return {
      connected: true,
      label: '已连接 AI 执行',
      detail:
        '生成会提交到宿主提供的执行适配器；是否受理、处理中、完成或失败以真实回执为准，本页不显示虚构进度。',
    }
  }
  const state = isStudioRecord(status) && typeof status.state === 'string' ? status.state : ''
  const rawReason = isStudioRecord(status) && typeof status.reason === 'string' ? normalizeStudioLine(status.reason, 200) : ''
  const reason =
    rawReason ||
    (state === 'unconfigured' ? '执行适配器尚未配置。' : '执行适配器当前不可用。')
  return {
    connected: false,
    label: '未连接 AI 执行',
    detail: `${reason} 你仍可手写本地草稿，或点击「带到 AI 对话」把草稿交给宿主。`,
  }
}

export interface StudioExecutionResult {
  readonly kind: 'completed' | 'accepted' | 'processing' | 'failed' | 'timeout' | 'cancelled'
  readonly items: ReadonlyArray<{ readonly id?: string; readonly text: string }>
  readonly text: string | null
  readonly receiptId: string | null
  readonly message: string
  readonly error: string | null
}

function failedResult(message: string, receiptId: string | null = null, error: string | null = null): StudioExecutionResult {
  return { kind: 'failed', items: [], text: null, receiptId, message, error: error ?? message }
}

function cancelledResult(): StudioExecutionResult {
  return {
    kind: 'cancelled',
    items: [],
    text: null,
    receiptId: null,
    message: '已取消本次提交，输入与草稿已保留。',
    error: null,
  }
}

function formatDuration(ms: number): string {
  return ms >= 1000 ? `${Math.max(1, Math.round(ms / 1000))} 秒` : `${ms} 毫秒`
}

function timeoutResult(timeoutMs: number): StudioExecutionResult {
  return {
    kind: 'timeout',
    items: [],
    text: null,
    receiptId: null,
    message: `执行超时（${formatDuration(timeoutMs)}），未获得结果；输入与草稿已保留，可重试或改用「带到 AI 对话」。`,
    error: 'timeout',
  }
}

/** Normalize an adapter outcome; never converts accepted/processing into fake content. */
export function normalizeStudioOutcome(outcome: unknown, mode: StudioHandoffMode): StudioExecutionResult {
  if (!isStudioRecord(outcome)) {
    return failedResult('执行器返回格式无法识别，未生成内容。')
  }
  const status = typeof outcome.status === 'string' ? outcome.status : ''
  const receiptId =
    typeof outcome.receiptId === 'string' && outcome.receiptId.trim() ? outcome.receiptId.trim() : null

  if (status === 'accepted') {
    return {
      kind: 'accepted',
      items: [],
      text: null,
      receiptId,
      message: '执行已受理，尚未返回结果；本页不会显示虚构进度，输入与草稿已保留。',
      error: null,
    }
  }
  if (status === 'processing') {
    return {
      kind: 'processing',
      items: [],
      text: null,
      receiptId,
      message: '执行器表示正在处理，尚未返回结果；本页不会显示虚构进度，输入与草稿已保留。',
      error: null,
    }
  }
  if (status === 'failed' || status === 'rejected') {
    const detail =
      normalizeStudioLine(outcome.error, 300) ||
      normalizeStudioLine(outcome.message, 300) ||
      '执行器返回失败，未生成内容。'
    return failedResult(`执行失败：${detail}。输入与草稿已保留，可重试。`, receiptId, detail)
  }
  if (status !== 'completed') {
    const label = status ? `（${normalizeStudioLine(status, 40)}）` : ''
    return failedResult(`执行器返回了无法识别的状态${label}，未生成内容。`, receiptId)
  }

  const outcomeItems: Array<{ id?: string; text: string }> = []
  const seen = new Set<string>()
  const rawItems = outcome.items
  if (Array.isArray(rawItems)) {
    for (const entry of rawItems) {
      const rawText = typeof entry === 'string' ? entry : isStudioRecord(entry) ? entry.text : ''
      const text = normalizeDraftText(rawText)
      if (!text || seen.has(text)) continue
      seen.add(text)
      const id = isStudioRecord(entry) && typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim() : undefined
      const item: { id?: string; text: string } = { text }
      if (id) item.id = id
      outcomeItems.push(item)
      if (outcomeItems.length >= 30) break
    }
  }
  const rawText = typeof outcome.text === 'string' ? normalizeDraftText(outcome.text) : ''

  if (mode === 'rewrite') {
    const suggestion = rawText || outcomeItems[0]?.text || ''
    if (!suggestion) {
      return failedResult('执行已返回完成，但没有可用的改写内容；未改动原草稿。', receiptId)
    }
    return {
      kind: 'completed',
      items: [{ text: suggestion }],
      text: suggestion,
      receiptId,
      message: '改写已返回建议，请对照后再决定是否替换。',
      error: null,
    }
  }

  if (outcomeItems.length === 0 && rawText) outcomeItems.push({ text: rawText })
  if (outcomeItems.length === 0) {
    return failedResult('执行已返回完成，但没有可用的文本内容；没有生成任何草稿。', receiptId)
  }
  return {
    kind: 'completed',
    items: outcomeItems,
    text: rawText || null,
    receiptId,
    message: `执行完成，返回 ${outcomeItems.length} 条内容。`,
    error: null,
  }
}

function errorResult(error: unknown): StudioExecutionResult {
  const raw =
    error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const detail = normalizeStudioLine(raw, 200) || '执行器调用失败。'
  return failedResult(`执行失败：${detail}。输入与草稿已保留，可重试。`, null, detail)
}

export interface RunStudioExecutionOptions {
  readonly timeoutMs: number
  readonly signal?: AbortSignal
}

/**
 * Run one adapter submission with its own timeout and external cancellation.
 * Resolves (never rejects) promptly even if the adapter ignores abort.
 */
export function runStudioExecution(
  adapter: StudioExecutionAdapter,
  input: StudioExecutionInput,
  options: RunStudioExecutionOptions,
): Promise<StudioExecutionResult> {
  const timeoutMs = Math.max(1, Math.floor(Number.isFinite(options.timeoutMs) ? options.timeoutMs : DEFAULT_EXECUTION_TIMEOUT_MS))
  if (options.signal?.aborted) return Promise.resolve(cancelledResult())

  return new Promise<StudioExecutionResult>((resolve) => {
    let settled = false
    let timedOut = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const controller = new AbortController()

    const cleanup = (): void => {
      if (timer !== undefined) clearTimeout(timer)
      options.signal?.removeEventListener('abort', onExternalAbort)
    }
    const finish = (result: StudioExecutionResult): void => {
      if (settled) return
      settled = true
      cleanup()
      resolve(result)
    }
    const onExternalAbort = (): void => {
      controller.abort()
      finish(cancelledResult())
    }

    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
      finish(timeoutResult(timeoutMs))
    }, timeoutMs)
    options.signal?.addEventListener('abort', onExternalAbort, { once: true })

    let pending: Promise<StudioExecutionOutcome>
    try {
      pending = Promise.resolve(submitStudioAction(adapter, input, { signal: controller.signal, timeoutMs }))
    } catch (error) {
      finish(errorResult(error))
      return
    }
    pending.then(
      (outcome) => {
        if (settled || timedOut) return
        finish(normalizeStudioOutcome(outcome, input.mode))
      },
      (error) => {
        if (settled || timedOut) return
        finish(errorResult(error))
      },
    )
  })
}

export function resolveExecutionTimeout(context?: StudioContext): number {
  const value = context?.executionTimeoutMs
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.floor(value)
  return DEFAULT_EXECUTION_TIMEOUT_MS
}

export interface StudioHandoffResult {
  readonly kind: 'done' | 'error' | 'timeout'
  readonly message: string
}

function handoffErrorResult(error: unknown): StudioHandoffResult {
  const raw = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const detail = normalizeStudioLine(raw, 200) || '未知错误'
  return { kind: 'error', message: `交给宿主失败：${detail}；草稿已保留在本页。` }
}

/**
 * Hand a draft to the host's fallback callback. It never sends or generates
 * anything itself; it only reports whether the host accepted the handoff.
 */
export function runStudioHandoff(
  callback: StudioActions['bringToConversation'],
  handoff: StudioHandoff,
  options?: { readonly timeoutMs?: number },
): Promise<StudioHandoffResult> {
  if (typeof callback !== 'function') {
    return Promise.resolve({
      kind: 'error',
      message: '宿主未提供「带到 AI 对话」入口；草稿已保留在本页，可复制后到官方对话粘贴。',
    })
  }
  const timeoutMs = Math.max(
    1,
    Math.floor(options?.timeoutMs ?? DEFAULT_HANDOFF_TIMEOUT_MS),
  )
  return new Promise<StudioHandoffResult>((resolve) => {
    let settled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const finish = (result: StudioHandoffResult): void => {
      if (settled) return
      settled = true
      if (timer !== undefined) clearTimeout(timer)
      resolve(result)
    }
    timer = setTimeout(() => {
      finish({
        kind: 'timeout',
        message: `交给宿主超时（${formatDuration(timeoutMs)}），草稿已保留在本页；未确认发送。`,
      })
    }, timeoutMs)

    let pending: Promise<unknown>
    try {
      pending = Promise.resolve(callback(handoff))
    } catch (error) {
      finish(handoffErrorResult(error))
      return
    }
    pending.then(
      () => {
        finish({
          kind: 'done',
          message: '草稿已准备并打开官方对话；请核对输入框，必要时粘贴草稿后自行发送。本页不会自动发送，也不代表已生成或保存。',
        })
      },
      (error) => finish(handoffErrorResult(error)),
    )
  })
}
