/**
 * Tiny in-memory hand-off for "open task center at this filter / task".
 * No persistence, network or business data: the task center and the home are
 * separate official panels, so a request only selects the panel and its view.
 */
export type TaskStatusFilter = 'all' | 'pending' | 'in_progress' | 'review' | 'completed' | 'blocked'

export interface TaskCenterOpenRequest {
  readonly status?: TaskStatusFilter
  readonly taskId?: string
  /** Keep only rows with at least one verified Studio delivery for this page. */
  readonly pageId?: string
  /** Exact in-memory row identity; must win over a same-id match in another root. */
  readonly rowKey?: string
  readonly rootSessionId?: string
  /** Prefer highlighting a concrete Studio delivery inside the selected row. */
  readonly deliveryId?: string
  readonly historyId?: string
  readonly sourceSpaceId?: string
}

export const STUDIO_OPEN_TASK_CENTER_EVENT = 'no996:studio-open-task-center'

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

/** Navigate through the existing Task Center panel and pass a typed selection. */
export function openTaskCenterView(request: TaskCenterOpenRequest = {}): void {
  requestTaskCenterView(request)
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(STUDIO_OPEN_TASK_CENTER_EVENT, { detail: { ...request } }))
}

export function subscribeTaskCenterViewRequests(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
