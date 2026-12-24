/**
 * Memory client transport + cross-panel intent / auto-state signals.
 * Keeps the single authenticated API client and session-id validation;
 * Host routes remain the only source of truth.
 */
import { createApiClient, describeWorkbenchError } from '../../../../shared/workbench-ui/client/api'
import type { MemoryIntent } from './memory/types'

const API_PREFIX = '/api/workbench-memory'
export const api = createApiClient(API_PREFIX, {
  networkMessage: '无法连接到当前空间的记忆服务，请确认官方 Host 仍在运行。',
  forbiddenMessage: '当前身份无权访问该记忆数据根。',
  notFoundMessage: '记忆插件路由未挂载（404）。',
})

export function describeError(error: unknown): string {
  return describeWorkbenchError(error)
}

/* --------------------------- main-panel intents -------------------------- */

export let pendingIntent: MemoryIntent | null = null
export const intentListeners = new Set<(intent: MemoryIntent) => void>()

export function publishIntent(intent: MemoryIntent): void {
  pendingIntent = intent
  for (const listener of [...intentListeners]) {
    try {
      listener(intent)
    } catch {
      // A stale listener must never break the session panel action.
    }
  }
}

export function takePendingIntent(): MemoryIntent | null {
  const intent = pendingIntent
  pendingIntent = null
  return intent
}

/* Lightweight in-module signal so the composer toggle and the session
 * summary reflect a pause/aggregate write immediately; the Host remains the
 * single source of truth and both still re-read /auto/overview periodically. */
export type AutoSignal = { sessionId?: string | null; paused?: boolean; aggregateEnabled?: boolean }
const autoSignalListeners = new Set<(signal: AutoSignal) => void>()

export function publishAutoSignal(signal: AutoSignal): void {
  for (const listener of [...autoSignalListeners]) {
    try {
      listener(signal)
    } catch {
      // A stale listener must never break the toggle action.
    }
  }
}

export function subscribeAutoSignal(listener: (signal: AutoSignal) => void): () => void {
  autoSignalListeners.add(listener)
  return () => {
    autoSignalListeners.delete(listener)
  }
}

export async function fetchAutoOverview(sessionId?: string | null): Promise<any> {
  const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
  return api(`/auto/overview${query}`)
}

export function isBindableSessionId(value: unknown): value is string {
  // Mirrors the backend MEMORY_CONVERSATION_ID contract: official session-* IDs
  // and UUIDs are both bindable; leading char alphanumeric, then . _ : - allowed.
  return typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/.test(value)
}
