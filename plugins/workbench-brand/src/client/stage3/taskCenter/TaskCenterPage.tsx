import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { acquireSharedStyle } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  getDeliveryState,
  requestOpenDelivery,
  startDeliveryPolling,
  subscribeDeliveries,
} from '../../../../../../shared/workbench-delivery-store.ts'
import { describe } from '../home/model.ts'
import { getCollaborationState, getTeamProjection, teamRootKey, type CollaborationState, type NativeMember, type NativeTask } from '../api.ts'
import type { NavController } from '../../sidebar/nav-controller.ts'
import { requestStage3Dispatch } from '../home/stage3Requests.ts'
import { consumeTaskCenterViewRequest, subscribeTaskCenterViewRequests, type TaskCenterOpenRequest } from './bridge.ts'
import {
  DEFAULT_TASK_CENTER_FILTERS,
  buildTaskCenterData,
  findTaskRowByRequest,
  type TaskCenterFilters,
} from './model.ts'
import { TaskCenterView } from './TaskCenterView.tsx'
import taskCenterCss from './taskCenter.css'

export interface TaskCenterPageProps {
  readonly spaceId?: string | null
  readonly nav?: NavController
  readonly openWorkbench: () => void
  readonly openConversation?: () => void
  readonly sessions?: any
  readonly uiWorkspace?: { readonly openSession?: (sessionId: string) => void } | null
}

interface ProjectionLite {
  readonly enabled: boolean
  readonly tasks: readonly NativeTask[]
  readonly members: readonly NativeMember[]
}

/**
 * First-level read-only Task Center. It only reads existing official team
 * projections, the shared delivery store and the collaboration ledger. New
 * tasks stay in the Stage 3 official composer; advanced dispatch reopens the
 * existing Stage 3 confirmation dialog through a one-shot in-memory request.
 */
export function TaskCenterPage({
  spaceId,
  nav,
  openWorkbench,
  openConversation,
  uiWorkspace,
}: TaskCenterPageProps) {
  const deliveryState = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)
  const subscribeNav = useCallback((listener: () => void) => nav?.subscribe(listener) ?? (() => {}), [nav])
  const getNavSpace = useCallback(() => nav?.getSnapshot().spaceId ?? null, [nav])
  const navSpaceId = useSyncExternalStore(subscribeNav, getNavSpace, getNavSpace)
  const effectiveSpaceId = navSpaceId ?? spaceId ?? null
  const [root, setRoot] = useState('')
  const [projection, setProjection] = useState<ProjectionLite | null>(null)
  const [collaboration, setCollaboration] = useState<CollaborationState | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const [filters, setFilters] = useState<TaskCenterFilters>(DEFAULT_TASK_CENTER_FILTERS)
  const [selectedKey, setSelectedKey] = useState('')
  const [requested, setRequested] = useState<TaskCenterOpenRequest | null>(null)

  useEffect(() => {
    const releaseShared = acquireSharedStyle()
    const style = document.createElement('style')
    style.setAttribute('data-no996-task-center-css', '')
    style.textContent = taskCenterCss
    document.head.appendChild(style)
    return () => {
      style.remove()
      releaseShared()
    }
  }, [])

  useEffect(() => {
    try {
      return startDeliveryPolling()
    } catch {
      return undefined
    }
  }, [])

  const applyRequest = useCallback((request: TaskCenterOpenRequest) => {
    setFilters({
      ...DEFAULT_TASK_CENTER_FILTERS,
      ...(request.status ? { status: request.status } : {}),
      ...(request.pageId ? { pageId: request.pageId } : {}),
    })
    if (request.rowKey || request.taskId || request.deliveryId || request.historyId) {
      setRequested({ ...request })
      // A non-empty sentinel keeps the view from silently selecting rows[0]
      // while an exact target is still loading or is missing.
      setSelectedKey('__exact-target-pending__')
    } else {
      setRequested(null)
      setSelectedKey('')
    }
  }, [])

  useEffect(() => {
    const pending = consumeTaskCenterViewRequest()
    if (pending) applyRequest(pending)
    return subscribeTaskCenterViewRequests(() => {
      const next = consumeTaskCenterViewRequest()
      if (next) applyRequest(next)
    })
  }, [applyRequest])

  useEffect(() => {
    let alive = true
    const controller = new AbortController()
    let pinned = ''
    try {
      if (!nav || effectiveSpaceId) pinned = localStorage.getItem(teamRootKey(effectiveSpaceId)) || ''
    } catch { /* storage is optional */ }
    if (pinned !== root) setProjection(null)
    setRoot(pinned)
    setLoading(true)
    setError(null)

    const loadProjection = pinned
      ? getTeamProjection(pinned, controller.signal)
          .then((next) => {
            if (!alive || controller.signal.aborted) return
            setProjection({ enabled: next.enabled, tasks: next.tasks, members: next.members })
          })
          .catch((cause) => {
            if (!alive || controller.signal.aborted) return
            setProjection(null)
            setError(describe(cause))
          })
      : Promise.resolve().then(() => {
          if (alive) setProjection(null)
        })
    const loadCollaboration = getCollaborationState(controller.signal)
      .then((next) => {
        if (alive && !controller.signal.aborted) setCollaboration(next)
      })
      .catch(() => {
        if (alive && !controller.signal.aborted) setCollaboration(null)
      })
    void Promise.allSettled([loadProjection, loadCollaboration]).then(() => {
      if (alive && !controller.signal.aborted) setLoading(false)
    })
    return () => {
      alive = false
      controller.abort()
    }
  }, [effectiveSpaceId, nav, root, tick])

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) setTick((value) => value + 1)
    }, 8000)
    return () => window.clearInterval(timer)
  }, [])

  const data = useMemo(() => buildTaskCenterData({
    rootSessionId: root,
    officialTasks: projection?.tasks ?? [],
    officialMembers: projection?.members ?? [],
    studioDeliveries: deliveryState.deliveries,
    collaboration,
  }), [root, projection, deliveryState.deliveries, collaboration])

  useEffect(() => {
    if (!requested) return
    const row = findTaskRowByRequest(data.rows, requested)
    if (!row) return
    setSelectedKey(row.key)
    setRequested(null)
  }, [data.rows, requested])

  const handleFiltersChange = useCallback((patch: Partial<TaskCenterFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_TASK_CENTER_FILTERS)
  }, [])

  const handleOpenSession = useCallback((sessionId: string) => {
    try {
      if (typeof uiWorkspace?.openSession === 'function') {
        uiWorkspace.openSession(sessionId)
        return
      }
    } catch { /* fall through to the official main conversation */ }
    openConversation?.()
  }, [uiWorkspace, openConversation])

  const handleOpenDelivery = useCallback((delivery: Parameters<typeof requestOpenDelivery>[0]) => {
    requestOpenDelivery(delivery)
  }, [])

  const handleAdvancedDispatch = useCallback(() => {
    requestStage3Dispatch()
    openWorkbench()
  }, [openWorkbench])

  return (
    <TaskCenterView
      data={data}
      filters={filters}
      selectedKey={selectedKey}
      loading={loading}
      error={error}
      rootSessionId={root}
      projectionEnabled={projection?.enabled === true}
      onFiltersChange={handleFiltersChange}
      onSelectTask={setSelectedKey}
      onRefresh={() => setTick((value) => value + 1)}
      onOpenWorkbench={openWorkbench}
      onOpenSession={handleOpenSession}
      onOpenDelivery={handleOpenDelivery}
      onAdvancedDispatch={handleAdvancedDispatch}
      onClearFilters={handleClearFilters}
    />
  )
}
