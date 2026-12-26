/**
 * Shared navigation event for "全部已完成任务" from a Studio history view.
 * It carries only filter/selection identifiers in memory; no business data,
 * task store or sender lives here. The Studio shell queues the request and
 * selects the existing Task Center panel, whose page consumes it.
 */
export const STUDIO_OPEN_TASK_CENTER_EVENT = 'no996:studio-open-task-center'

export interface StudioTaskCenterOpenLink {
  readonly status?: string
  readonly taskId?: string
  readonly pageId?: string
  readonly rowKey?: string
  readonly rootSessionId?: string
  readonly deliveryId?: string
  readonly historyId?: string
  readonly sourceSpaceId?: string
}

export function dispatchStudioTaskCenterOpen(request: StudioTaskCenterOpenLink = {}): void {
  const host = globalThis as unknown as {
    dispatchEvent?: (event: unknown) => unknown
    CustomEvent?: new (type: string, init: { detail: unknown }) => unknown
  }
  if (typeof host.dispatchEvent !== 'function' || typeof host.CustomEvent !== 'function') return
  host.dispatchEvent(new host.CustomEvent(STUDIO_OPEN_TASK_CENTER_EVENT, { detail: { ...request } }))
}
