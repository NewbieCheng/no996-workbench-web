/**
 * Official DSH Host RPC channel for the visual pages' real image results.
 *
 * Boundaries kept deliberately narrow:
 * - `session/create` only opens a fresh official session with the existing
 *   `no996-image` preset so the user can talk in the official conversation.
 * - `session/state`, `session/events` and `session/attachment` are read-only.
 * - `session/cancel` only asks the official Host to stop the tracked session.
 * - NO prompt submission, model request, credential read, second composer,
 *   retry/queue or directory scan exists here. The user sends messages only
 *   through the official conversation UI opened at the exact tracked session.
 */
import { nativeRpc } from '../../../stage3/api.ts'
import {
  base64ToBytes,
  sha256Hex,
  verifyAttachmentResponse,
  type AttachmentLoadResult,
  type ImageAttachmentRefLite,
} from './receipts.ts'

export const VISUAL_IMAGE_AGENT_PRESET = 'no996-image'
export const MAX_EVENT_PAGES = 12
const EVENTS_PAGE_SIZE = 100

export interface OfficialVisualSessionState {
  readonly running: boolean
  readonly active: boolean
  readonly cursor: number | null
  readonly waitingInput: boolean
}

export interface OfficialVisualEventsPage {
  readonly records: readonly unknown[]
  readonly truncated: boolean
  readonly cursor: number | null
}

export interface OfficialVisualRpc {
  (method: string, args: unknown, signal?: AbortSignal): Promise<any>
}

export interface VisualImageChannel {
  readonly createSession: () => Promise<{ readonly sessionId: string }>
  readonly readState: (sessionId: string, signal?: AbortSignal) => Promise<OfficialVisualSessionState>
  readonly readEvents: (sessionId: string, signal?: AbortSignal) => Promise<OfficialVisualEventsPage>
  readonly loadAttachment: (
    sessionId: string,
    attachment: ImageAttachmentRefLite,
    signal?: AbortSignal,
  ) => Promise<AttachmentLoadResult>
  readonly cancel: (sessionId: string) => Promise<void>
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return typeof error === 'string' ? error : '官方会话请求失败。'
}

function finiteSeq(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function eventSeqOf(record: unknown): number | null {
  if (!record || typeof record !== 'object') return null
  const event = (record as { event?: unknown }).event
  if (event && typeof event === 'object') return finiteSeq((event as { seq?: unknown }).seq)
  return finiteSeq((record as { seq?: unknown }).seq)
}

/** Build the official RPC channel; `rpc` is injectable for offline tests only. */
export function createOfficialVisualImageChannel(rpc: OfficialVisualRpc = nativeRpc): VisualImageChannel {
  const call = async <T>(method: string, args: unknown, signal?: AbortSignal): Promise<T> => {
    try {
      return await rpc(method, args, signal) as T
    } catch (error) {
      throw new Error(errorMessage(error))
    }
  }

  return {
    createSession: async () => {
      const value = await call<any>('session/create', {
        request: { agentPreset: VISUAL_IMAGE_AGENT_PRESET },
      })
      const sessionId = typeof value?.sessionId === 'string' ? value.sessionId.trim() : ''
      if (!sessionId) throw new Error('官方会话服务未返回有效的 sessionId。')
      if (typeof value?.agentPreset === 'string' && value.agentPreset && value.agentPreset !== VISUAL_IMAGE_AGENT_PRESET) {
        // Never silently present a session on a different preset as image-capable.
        throw new Error(`官方会话未按「${VISUAL_IMAGE_AGENT_PRESET}」预设创建（实际：${value.agentPreset}）。`)
      }
      return { sessionId }
    },

    readState: async (sessionId, signal) => {
      if (!sessionId) throw new Error('缺少官方会话标识。')
      const value = await call<any>('session/state', { request: { sessionId } }, signal)
      if (!value || typeof value !== 'object') throw new Error('官方会话状态响应无效。')
      const state = value as Record<string, unknown>
      return {
        running: state.running === true,
        active: state.active === true,
        cursor: finiteSeq(state.cursor),
        waitingInput: Array.isArray(state.pendingInput) && state.pendingInput.length > 0,
      }
    },

    readEvents: async (sessionId, signal) => {
      if (!sessionId) throw new Error('缺少官方会话标识。')
      const collected: Array<{ readonly seq: number | null; readonly record: unknown }> = []
      const seenSeqs = new Set<number>()
      let cursor: number | null = null
      let truncated = false
      let beforeSeq: number | undefined
      let reachedHistoryStart = false

      for (let page = 0; page < MAX_EVENT_PAGES; page += 1) {
        const request: Record<string, unknown> = {
          address: { kind: 'session', sessionId },
          maxMessages: EVENTS_PAGE_SIZE,
        }
        if (beforeSeq !== undefined) request.beforeSeq = beforeSeq
        const value = await call<any>('session/events', { request }, signal)
        if (!value || !Array.isArray(value.records)) throw new Error('官方会话事件响应缺少 records。')
        if (cursor === null && finiteSeq(value.cursor) !== null) cursor = finiteSeq(value.cursor)
        const pageRecords: Array<{ readonly seq: number | null; readonly record: unknown }> = []
        for (const record of value.records) {
          const seq = eventSeqOf(record)
          if (seq !== null) {
            if (seenSeqs.has(seq)) continue
            seenSeqs.add(seq)
          }
          pageRecords.push({ seq, record })
        }
        collected.push(...pageRecords)
        if (value.hasMore !== true) {
          reachedHistoryStart = true
          break
        }
        if (pageRecords.length === 0) break
        const seqs = pageRecords.map((item) => item.seq).filter((seq): seq is number => seq !== null)
        if (seqs.length === 0) break
        const earliest = Math.min(...seqs)
        // A backward cursor must strictly move earlier; otherwise stop rather
        // than spin on a malformed or non-advancing page.
        if (beforeSeq !== undefined && earliest >= beforeSeq) break
        beforeSeq = earliest
        if (page === MAX_EVENT_PAGES - 1) truncated = true
      }
      if (!reachedHistoryStart && !truncated) truncated = true

      collected.sort((a, b) => {
        if (a.seq === null && b.seq === null) return 0
        if (a.seq === null) return 1
        if (b.seq === null) return -1
        return a.seq - b.seq
      })
      return { records: collected.map((item) => item.record), truncated, cursor }
    },

    loadAttachment: async (sessionId, attachment, signal) => {
      if (!sessionId) {
        return { ok: false, code: 'MISSING_SESSION', message: '缺少官方会话标识，无法读取附件。' }
      }
      let response: unknown
      try {
        response = await call<unknown>('session/attachment', {
          request: { sessionId, attachment },
        }, signal)
      } catch (error) {
        return { ok: false, code: 'ATTACHMENT_READ_FAILED', message: `读取官方图片附件失败：${errorMessage(error)}` }
      }
      let digest: string | null = null
      const rawData = response && typeof response === 'object'
        ? (response as Record<string, unknown>).data
        : undefined
      const decoded = base64ToBytes(rawData)
      if (decoded) {
        // The digest is computed over the decoded bytes, not the base64 text.
        digest = await sha256Hex(decoded)
      }
      return verifyAttachmentResponse(attachment, response, digest)
    },

    cancel: async (sessionId) => {
      if (!sessionId) throw new Error('缺少官方会话标识。')
      await call('session/cancel', { request: { sessionId } })
    },
  }
}
