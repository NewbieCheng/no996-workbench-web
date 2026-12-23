/**
 * Tiny in-memory hand-off for "open task center at this filter / task".
 * No persistence, network or business data: the task center and the home are
 * separate official panels, so a request only selects the panel and its view.
 */
export type TaskStatusFilter = 'all' | 'pending' | 'in_progress' | 'review' | 'completed' | 'blocked'

export interface TaskCenterOpenRequest {
  readonly status?: TaskStatusFilter
  readonly taskId?: string
}

let pending: TaskCenterOpenRequest | null = null
const listeners = new Set<() => void>()

export function requestTaskCenterView(request: TaskCenterOpenRequest = {}): void {
  pending = { ...request }
  for (const listener of [...listeners]) {
    try { listener() } catch { /* one subscriber must not block others */ }
  }
}

export function consumeTaskCenterViewRequest(): TaskCenterOpenRequest | null {
  const next = pending
  pending = null
  return next
}

export function peekTaskCenterViewRequest(): TaskCenterOpenRequest | null {
  return pending
}

export function subscribeTaskCenterViewRequests(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
