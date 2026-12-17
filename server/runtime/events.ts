/**
 * Notification and session-event conversion.
 *
 * The locked SDK 0.3.0-rc.3 protocol streams durable `session.event` records
 * and `session.status` transitions. It exposes no verified incremental
 * assistant text before the final `assistant/message` commit, so the adapter
 * truthfully reports `final` mode and never fabricates deltas.
 */
import type { Failure, StreamMode } from '../../shared/workbench-contract.ts'
import { failureFromTurnErrorCode, makeFailure } from './errors.ts'

export const RUNTIME_STREAM_MODE: StreamMode = 'final'

export interface RuntimeNotification {
  method: string
  params: Record<string, unknown>
}

/** Sanitized notification facts: names, root match, and lengths only. */
export interface NotificationObservation {
  method: string
  root: boolean
  eventType?: string
  status?: string
  finishKind?: string
  textLength?: number
}

function safeToken(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const cleaned = value.replace(/[^A-Za-z0-9_.:/-]/g, '').slice(0, maxLength)
  return cleaned.length > 0 ? cleaned : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function textLengthOfAssistantMessage(event: Record<string, unknown>): number | undefined {
  const data = event.data
  if (!isRecord(data)) return undefined
  const message = data.message
  if (!isRecord(message)) return undefined
  const content = message.content
  if (!Array.isArray(content)) return undefined
  let length = 0
  for (const block of content) {
    if (isRecord(block) && block.type === 'text' && typeof block.text === 'string') {
      length += block.text.length
    }
  }
  return length
}

export function observeNotification(
  notification: RuntimeNotification,
  nativeSessionId: string,
): NotificationObservation {
  const method = safeToken(notification?.method, 80) ?? 'unknown'
  const params = isRecord(notification?.params) ? notification.params : {}
  const root = params.sessionId === nativeSessionId
  const observation: NotificationObservation = { method, root }

  if (method === 'session.status') {
    if (params.status === 'idle' || params.status === 'running') observation.status = params.status
    return observation
  }
  if (method === 'session.event') {
    const event = isRecord(params.event) ? params.event : undefined
    if (event !== undefined) {
      observation.eventType = safeToken(event.type, 80)
      if (event.type === 'assistant/message') {
        const length = textLengthOfAssistantMessage(event)
        if (length !== undefined) observation.textLength = length
      }
      if (event.type === 'turn/end' && isRecord(event.data) && isRecord(event.data.reason)) {
        observation.finishKind = safeToken(event.data.reason.kind, 40)
      }
    }
  }
  return observation
}

/**
 * Read the structured failure from the last committed `turn/end` error.
 * Only the canonical error code is used; raw provider text is discarded.
 */
export function extractTurnEndFailure(events: unknown): Failure | null {
  if (!Array.isArray(events)) return null
  for (let index = events.length - 1; index >= 0; index--) {
    const event = events[index]
    if (!isRecord(event) || event.type !== 'turn/end') continue
    const data = event.data
    if (!isRecord(data) || !isRecord(data.reason)) continue
    const reason = data.reason
    if (reason.kind !== 'error') return null
    const error = reason.error
    if (isRecord(error) && typeof error.code === 'string') {
      const mapped = failureFromTurnErrorCode(error.code)
      if (mapped !== null) return mapped
    }
    return makeFailure('RUNTIME_FAILED', '模型未完成本轮回复。', 'review')
  }
  return null
}
