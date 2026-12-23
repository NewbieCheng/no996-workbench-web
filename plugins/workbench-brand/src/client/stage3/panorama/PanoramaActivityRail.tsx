import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  Fragment,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, LayoutGrid, Pencil, Plus, PanelRightClose } from 'lucide-react'
import { GlassPanel } from '../../design-kit/index.ts'
import { EmptyState } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type {
  OrchestrationLogEntry,
  OrchestrationRecentTask,
  OrchestrationReviewItem,
  OrchestrationSnapshot,
} from '../orchestration/types.ts'
import type { TaskCenterOpenRequest } from '../taskCenter/bridge.ts'
import { PANO_WIDGET_META } from './widgets/catalog.ts'
import { LogsWidgetBody, RecentTasksWidgetBody, ReviewsWidgetBody, TeamWidgetBody } from './widgets/WidgetBodies.tsx'
import { WidgetItem } from './widgets/WidgetFrame.tsx'
import {
  addWidget,
  availableWidgetIds,
  clampRailWidth,
  clampWidgetHeight,
  defaultWidgetsConfig,
  dropIndexForRects,
  libraryWidgetIds,
  maxRailForContainer,
  MIN_RAIL_WIDTH,
  moveWidget,
  nudgeRailWidth,
  nudgeWidgetSize,
  PANO_WIDGET_TITLES,
  readWidgetScopeFromDom,
  readWidgetsConfig,
  removeWidget,
  reorderVisibleWidgets,
  resizeWidgetFromDrag,
  resolveWidgetScope,
  setRailWidth,
  setWidgetSize,
  widgetsInVisibleOrder,
  writeWidgetsConfig,
  WIDGET_RESIZE_STEP,
  type PanoWidgetId,
  type PanoWidgetsConfig,
  type ResizeAxis,
} from './widgets/model.ts'

export interface PanoramaActivityRailProps {
  readonly isDemo: boolean
  readonly loading?: boolean
  readonly reviews: readonly OrchestrationReviewItem[]
  readonly pendingCount: number
  readonly recentTasks?: readonly OrchestrationRecentTask[]
  readonly logs: readonly OrchestrationLogEntry[]
  readonly paused: boolean
  /** Developer-only diagnostics; hidden for ordinary users. */
  readonly showLogs?: boolean
  readonly onSelectRole: (roleId: string) => void
  readonly onOpenTaskCenter?: (request?: TaskCenterOpenRequest) => void
  readonly onOpenPanel?: (panelId: string) => void
  readonly onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
  readonly onCollapseRail: () => void
  readonly reviewSectionRef?: RefObject<HTMLDivElement | null>
  /**
   * Real orchestration snapshot. Optional: when absent, the "团队概览" widget
   * is not registered or shown (no fabricated values).
   */
  readonly snapshot?: OrchestrationSnapshot
  /**
   * Stable local-preference scope (e.g. the canvas `storageKey` which already
   * contains space + root). Missing/blank values fall back to `storageScope`,
   * then a stable DOM scope attribute, then `page`.
   */
  readonly storageKey?: string
  readonly storageScope?: string
}

const LEGACY_WIDGET_ATTRS: Record<PanoWidgetId, Record<string, string>> = {
  reviews: { 'data-pano-reviews': '' },
  recentTasks: { 'data-pano-recent-tasks': '' },
  team: { 'data-pano-team-overview': '' },
  logs: { 'data-pano-dev-logs': '' },
}

const LIBRARY_ID = 'pano-widgets-library'

/**
 * Right-rail customisable widget panel.
 *
 * Long-press or "编辑组件" enters edit mode: widgets can be reordered by a
 * dedicated drag handle (or Alt+Arrow when focused), resized from their right /
 * bottom / corner handles (or arrow keys), removed into the local widget
 * library and added back. Only UI preferences are persisted locally.
 */
export function PanoramaActivityRail({
  isDemo,
  loading = false,
  reviews,
  pendingCount,
  recentTasks = [],
  logs,
  paused,
  showLogs = false,
  onSelectRole,
  onOpenTaskCenter,
  onOpenPanel,
  onDecideReview,
  onCollapseRail,
  reviewSectionRef,
  snapshot,
  storageKey,
  storageScope,
}: PanoramaActivityRailProps) {
  const scope = resolveWidgetScope(storageScope, storageKey, readWidgetScopeFromDom())

  const [config, setConfig] = useState<PanoWidgetsConfig>(() => defaultWidgetsConfig())
  const [editing, setEditing] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null)
  const [announce, setAnnounce] = useState('')
  const [draggingId, setDraggingId] = useState<PanoWidgetId | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)
  const [resizePreview, setResizePreview] = useState<{
    id: PanoWidgetId
    width: number | null
    height: number | null
  } | null>(null)
  const [railPreview, setRailPreview] = useState<number | null>(null)
  const [containerWidth, setContainerWidth] = useState(1440)

  const configRef = useRef(config)
  const scopeRef = useRef(scope)
  scopeRef.current = scope
  const asideRef = useRef<HTMLElement | null>(null)
  const menuWrapRef = useRef<HTMLDivElement | null>(null)
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null)
  const listRef = useRef<HTMLDivElement | null>(null)
  const dragRectsRef = useRef<Array<{ id: string; top: number; bottom: number }>>([])

  const commit = useCallback((next: PanoWidgetsConfig) => {
    configRef.current = next
    setConfig(next)
    writeWidgetsConfig(scopeRef.current, next)
  }, [])

  const availableIds = useMemo(
    () => availableWidgetIds({ hasSnapshot: Boolean(snapshot), showLogs, logCount: logs.length }),
    [snapshot, showLogs, logs.length],
  )
  const visibleIds = useMemo(() => widgetsInVisibleOrder(config, availableIds), [config, availableIds])
  const libraryIds = useMemo(() => libraryWidgetIds(config, availableIds), [config, availableIds])
  const maxRail = maxRailForContainer(containerWidth)
  const shownRailWidth = clampRailWidth(railPreview ?? config.railWidth, maxRail)

  // Load this scope's local layout after mount (SSR always renders defaults).
  useEffect(() => {
    const loaded = readWidgetsConfig(scope)
    configRef.current = loaded
    setConfig(loaded)
    setEditing(false)
    setMenuOpen(false)
    setDraggingId(null)
    setDropIndex(null)
    setResizePreview(null)
    setRailPreview(null)
    setAnnounce('')
  }, [scope])

  // The compact toolbar is portalled into the stage top bar so the rail keeps
  // its full height for the actual review and task widgets.
  useEffect(() => {
    setPortalHost(document.querySelector<HTMLElement>('[data-no996-widget-menu-slot]'))
  }, [])

  // Let the panorama root reserve the right column width without editing the
  // canvas component: class + CSS variable are owned here and cleaned up here.
  useEffect(() => {
    const root = asideRef.current?.closest('.no996-pano') as HTMLElement | null
    if (!root) return undefined
    root.classList.add('has-pano-widgets')
    const measure = () => {
      const width = root.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0) || 1440
      setContainerWidth(width)
    }
    measure()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null
    ro?.observe(root)
    window.addEventListener('resize', measure)
    return () => {
      ro?.disconnect()
      window.removeEventListener('resize', measure)
      root.classList.remove('has-pano-widgets')
      root.style.removeProperty('--pano-rail-w')
    }
  }, [])

  useEffect(() => {
    const root = asideRef.current?.closest('.no996-pano') as HTMLElement | null
    if (!root) return
    root.style.setProperty('--pano-rail-w', `${shownRailWidth}px`)
  }, [shownRailWidth])

  // Escape leaves edit mode from anywhere inside the page.
  useEffect(() => {
    if (!editing) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setEditing(false)
      setMenuOpen(false)
      setDraggingId(null)
      setDropIndex(null)
      setResizePreview(null)
      setRailPreview(null)
      setAnnounce('已退出编辑模式')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [editing])

  // Outside click and Escape close the top-bar widget menu.
  useEffect(() => {
    if (!menuOpen) return undefined
    const onPointerDown = (event: PointerEvent) => {
      if (menuWrapRef.current?.contains(event.target as Node)) return
      setMenuOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuTriggerRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  const enterEdit = useCallback((id?: PanoWidgetId) => {
    setEditing(true)
    setAnnounce(id ? `已进入编辑模式：${PANO_WIDGET_TITLES[id]}` : '已进入编辑模式，可拖动排序、调整大小或删除组件')
  }, [])

  const finishEdit = () => {
    setEditing(false)
    setMenuOpen(false)
    setDraggingId(null)
    setDropIndex(null)
    setResizePreview(null)
    setRailPreview(null)
    setAnnounce('已退出编辑模式')
  }

  const handleRemove = (id: PanoWidgetId) => {
    commit(removeWidget(configRef.current, id))
    setResizePreview(null)
    setAnnounce(`已从面板移除「${PANO_WIDGET_TITLES[id]}」，可在添加组件中加回`)
  }

  const handleAdd = (id: PanoWidgetId) => {
    commit(addWidget(configRef.current, id))
    setAnnounce(`已添加「${PANO_WIDGET_TITLES[id]}」`)
  }

  const handleResetSize = (id: PanoWidgetId) => {
    commit(setWidgetSize(configRef.current, id, { width: null, height: null }))
    setResizePreview(null)
    setAnnounce(`已恢复「${PANO_WIDGET_TITLES[id]}」的自适应大小`)
  }

  /* ------------------------------ drag sorting ------------------------------ */

  const handleDragStart = (id: PanoWidgetId, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!editing || event.button !== 0) return
    event.preventDefault()
    const list = listRef.current
    const visibleAtStart = visibleIds
    const startIndex = visibleAtStart.indexOf(id)
    if (!list || startIndex < 0 || visibleAtStart.length < 2) return
    const rects = Array.from(list.querySelectorAll<HTMLElement>('[data-pano-widget-item]'))
      .map((el) => {
        const rect = el.getBoundingClientRect()
        return { id: el.getAttribute('data-pano-widget-item') || '', top: rect.top, bottom: rect.bottom }
      })
      .filter((rect) => rect.id && rect.id !== id)
    const handle = event.currentTarget
    const pointerId = event.pointerId
    let latest = startIndex
    dragRectsRef.current = rects
    setDraggingId(id)
    setDropIndex(startIndex)
    setAnnounce(`正在拖动「${PANO_WIDGET_TITLES[id]}」，当前第 ${startIndex + 1} 位`)
    try { handle.setPointerCapture(pointerId) } catch { /* ignore */ }

    const onMove = (moveEvent: PointerEvent) => {
      const next = dropIndexForRects(dragRectsRef.current, moveEvent.clientY, id)
      latest = next
      setDropIndex(next)
      setAnnounce(`「${PANO_WIDGET_TITLES[id]}」将移动到第 ${next + 1} 位`)
    }
    const teardown = (commitChange: boolean) => {
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('pointerup', onUp)
      handle.removeEventListener('pointercancel', onCancel)
      try { handle.releasePointerCapture(pointerId) } catch { /* ignore */ }
      setDraggingId(null)
      setDropIndex(null)
      dragRectsRef.current = []
      if (!commitChange) return
      const nextVisible = moveWidget(visibleAtStart, id, latest)
      if (nextVisible.some((value, index) => value !== visibleAtStart[index])) {
        commit(reorderVisibleWidgets(configRef.current, visibleAtStart, nextVisible))
        setAnnounce(`已将「${PANO_WIDGET_TITLES[id]}」移动到第 ${latest + 1} 位`)
      }
    }
    const onUp = () => teardown(true)
    const onCancel = () => teardown(false)
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('pointerup', onUp)
    handle.addEventListener('pointercancel', onCancel)
  }

  const handleDragKeyDown = (id: PanoWidgetId, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (!event.altKey || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    event.stopPropagation()
    const current = visibleIds
    const from = current.indexOf(id)
    if (from < 0) return
    const target = from + (event.key === 'ArrowUp' ? -1 : 1)
    if (target < 0 || target >= current.length) {
      setAnnounce('已到边界，无法继续移动')
      return
    }
    const handle = event.currentTarget
    commit(reorderVisibleWidgets(configRef.current, current, moveWidget(current, id, target)))
    setAnnounce(`已将「${PANO_WIDGET_TITLES[id]}」移动到第 ${target + 1} 位`)
    requestAnimationFrame(() => { try { handle.focus() } catch { /* ignore */ } })
  }

  /* -------------------------------- resize --------------------------------- */

  const handleResizeStart = (id: PanoWidgetId, axis: ResizeAxis, event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!editing || event.button !== 0) return
    event.preventDefault()
    const handle = event.currentTarget
    const card = handle.closest<HTMLElement>('[data-pano-widget]')
    const list = listRef.current
    const pref = configRef.current.widgets.find((widget) => widget.id === id)
    if (!card || !list || !pref) return
    const startRect = card.getBoundingClientRect()
    const maxWidth = list.clientWidth || startRect.width
    const startX = event.clientX
    const startY = event.clientY
    const pointerId = event.pointerId
    let latest: { width: number | null; height: number | null } = { width: pref.width, height: pref.height }
    setResizePreview({ id, width: pref.width, height: pref.height })
    try { handle.setPointerCapture(pointerId) } catch { /* ignore */ }

    const onMove = (moveEvent: PointerEvent) => {
      const result = resizeWidgetFromDrag({
        axis,
        startWidth: startRect.width,
        startHeight: startRect.height,
        dx: moveEvent.clientX - startX,
        dy: moveEvent.clientY - startY,
        maxWidth,
      })
      latest = { width: result.width ?? pref.width, height: result.height ?? pref.height }
      setResizePreview({ id, ...latest })
    }
    const teardown = (commitChange: boolean) => {
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('pointerup', onUp)
      handle.removeEventListener('pointercancel', onCancel)
      try { handle.releasePointerCapture(pointerId) } catch { /* ignore */ }
      setResizePreview(null)
      if (!commitChange) return
      if (latest.width === pref.width && latest.height === pref.height) return
      commit(setWidgetSize(configRef.current, id, latest))
      setAnnounce(`已调整「${PANO_WIDGET_TITLES[id]}」大小`)
    }
    const onUp = () => teardown(true)
    const onCancel = () => teardown(false)
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('pointerup', onUp)
    handle.addEventListener('pointercancel', onCancel)
  }

  const handleResizeKeyDown = (id: PanoWidgetId, axis: ResizeAxis, event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const horizontal = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
    const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown'
    if (!horizontal && !vertical) return
    if (axis === 'x' && !horizontal) return
    if (axis === 'y' && !vertical) return
    event.preventDefault()
    event.stopPropagation()
    const pref = configRef.current.widgets.find((widget) => widget.id === id)
    if (!pref) return
    const step = event.shiftKey ? WIDGET_RESIZE_STEP * 2 : WIDGET_RESIZE_STEP
    const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? step : -step
    const listWidth = listRef.current?.clientWidth || 292
    const baseWidth = pref.width ?? Math.min(listWidth, 520)
    const card = event.currentTarget.closest<HTMLElement>('[data-pano-widget]')
    const baseHeight = pref.height ?? Math.round(card?.getBoundingClientRect().height ?? 120)
    const result = nudgeWidgetSize(baseWidth, baseHeight, axis, delta)
    const patch: { width?: number | null; height?: number | null } = {}
    if (axis !== 'y') {
      patch.width = result.width === null ? pref.width : Math.min(result.width, Math.max(MIN_RAIL_WIDTH - 60, listWidth))
    }
    if (axis !== 'x') {
      patch.height = result.height === null ? pref.height : clampWidgetHeight(result.height)
    }
    commit(setWidgetSize(configRef.current, id, patch))
    setAnnounce(`已调整「${PANO_WIDGET_TITLES[id]}」${axis === 'y' ? '高度' : axis === 'x' ? '宽度' : '宽高'}`)
  }

  /* ------------------------------ rail resize ------------------------------- */

  const handleRailResizeStart = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    const handle = event.currentTarget
    const startX = event.clientX
    const startWidth = clampRailWidth(railPreview ?? configRef.current.railWidth, maxRail)
    const pointerId = event.pointerId
    let latest = startWidth
    setRailPreview(startWidth)
    try { handle.setPointerCapture(pointerId) } catch { /* ignore */ }

    const onMove = (moveEvent: PointerEvent) => {
      latest = nudgeRailWidth(startWidth, startX - moveEvent.clientX, maxRail)
      setRailPreview(latest)
    }
    const teardown = (commitChange: boolean) => {
      handle.removeEventListener('pointermove', onMove)
      handle.removeEventListener('pointerup', onUp)
      handle.removeEventListener('pointercancel', onCancel)
      try { handle.releasePointerCapture(pointerId) } catch { /* ignore */ }
      setRailPreview(null)
      if (commitChange) {
        commit(setRailWidth(configRef.current, latest, maxRail))
        setAnnounce(`组件面板宽度 ${latest} 像素`)
      }
    }
    const onUp = () => teardown(true)
    const onCancel = () => teardown(false)
    handle.addEventListener('pointermove', onMove)
    handle.addEventListener('pointerup', onUp)
    handle.addEventListener('pointercancel', onCancel)
  }

  const handleRailResizeKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    event.stopPropagation()
    const delta = event.key === 'ArrowLeft' ? WIDGET_RESIZE_STEP : -WIDGET_RESIZE_STEP
    const next = nudgeRailWidth(railPreview ?? configRef.current.railWidth, delta, maxRail)
    commit(setRailWidth(configRef.current, next, maxRail))
    setAnnounce(`组件面板宽度 ${next} 像素`)
  }

  const renderBody = (id: PanoWidgetId) => {
    switch (id) {
      case 'reviews':
        return (
          <ReviewsWidgetBody
            isDemo={isDemo}
            reviews={reviews}
            pendingCount={pendingCount}
            onSelectRole={onSelectRole}
            onOpenTaskCenter={onOpenTaskCenter}
            onDecideReview={onDecideReview}
          />
        )
      case 'recentTasks':
        return (
          <RecentTasksWidgetBody
            isDemo={isDemo}
            recentTasks={recentTasks}
            onOpenTaskCenter={onOpenTaskCenter}
          />
        )
      case 'team':
        return snapshot
          ? <TeamWidgetBody snapshot={snapshot} onSelectRole={onSelectRole} />
          : null
      case 'logs':
        return (
          <LogsWidgetBody
            isDemo={isDemo}
            loading={loading}
            paused={paused}
            logs={logs}
            onSelectRole={onSelectRole}
            onOpenPanel={onOpenPanel}
          />
        )
      default:
        return null
    }
  }

  const restIds = draggingId ? visibleIds.filter((id) => id !== draggingId) : []

  const menuOverlay = portalHost ? createPortal(
    <div className="pano-widgets__topWrap" ref={menuWrapRef}>
      <button
        ref={menuTriggerRef}
        type="button"
        className={`no996-s3__mode pano-widgets__menuTrigger${editing ? ' is-active' : ''}`}
        data-pano-widgets-menu-trigger=""
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        aria-controls={LIBRARY_ID}
        title="编辑组件：进入编辑、添加组件或收起右侧栏"
        onClick={() => setMenuOpen((open) => !open)}
      >
        {editing ? <Check size={14} aria-hidden="true" /> : <Pencil size={14} aria-hidden="true" />}
        <span>{editing ? '完成编辑' : '编辑组件'}</span>
        <ChevronDown
          size={13}
          strokeWidth={2}
          aria-hidden="true"
          style={{ opacity: 0.85, transform: menuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 160ms ease' }}
        />
      </button>

      {menuOpen ? (
        <div
          className="no996-s3__hudMenu is-down pano-widgets__menu"
          id={LIBRARY_ID}
          role="menu"
          aria-label="编辑组件菜单"
          data-pano-widgets-menu=""
        >
          <div className="no996-s3__hudMenuLabel pano-widgets__menuCount" role="presentation">
            <span>组件</span>
            <span className="pano-widgets__barCount">{visibleIds.length}/{availableIds.length} 已显示</span>
          </div>
          <button
            type="button"
            role="menuitem"
            className="no996-s3__hudMenuItem pano-widgets__menuItem"
            data-pano-widgets-menu-edit=""
            data-pano-widgets-edit-toggle=""
            aria-pressed={editing}
            onClick={() => {
              if (editing) finishEdit()
              else {
                enterEdit()
                setMenuOpen(false)
              }
            }}
          >
            {editing ? <Check size={14} aria-hidden="true" /> : <Pencil size={14} aria-hidden="true" />}
            <span>{editing ? '完成编辑' : '编辑组件'}</span>
            <span className="pano-widgets__menuHint">{editing ? 'Esc 可退出' : '长按卡片也可进入'}</span>
          </button>
          <div className="no996-s3__hudMenuSep" role="separator" />
          <div className="no996-s3__hudMenuLabel pano-widgets__menuSection" role="presentation">
            <Plus size={12} aria-hidden="true" />
            添加组件
          </div>
          <div data-pano-widgets-library="">
            <ul className="pano-widgets__libraryList">
              {libraryIds.map((id) => {
                const meta = PANO_WIDGET_META[id]
                const Icon = meta.icon
                const added = visibleIds.includes(id)
                return (
                  <li key={id} className="pano-widgets__libraryItem" data-pano-widgets-library-item={id}>
                    <span className="pano-widgets__libraryIcon" aria-hidden="true"><Icon size={14} /></span>
                    <span className="pano-widgets__libraryText">
                      <strong>{meta.title}</strong>
                      <span>{meta.description}</span>
                    </span>
                    <button
                      type="button"
                      role="menuitem"
                      className="pano-widgets__btn"
                      data-pano-widgets-add-widget={id}
                      disabled={added}
                      aria-label={added ? `${meta.title}已添加` : `添加组件：${meta.title}`}
                      onClick={() => handleAdd(id)}
                    >
                      {added ? '已添加' : '添加'}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="no996-s3__hudMenuSep" role="separator" />
          <button
            type="button"
            role="menuitem"
            className="no996-s3__hudMenuItem pano-widgets__menuItem"
            data-pano-widgets-menu-collapse=""
            onClick={() => {
              setMenuOpen(false)
              onCollapseRail()
            }}
          >
            <PanelRightClose size={14} aria-hidden="true" />
            <span>收起右侧栏</span>
          </button>
        </div>
      ) : null}
    </div>,
    portalHost,
  ) : null

  return (
    <aside
      ref={asideRef}
      className="no996-pano__rail pano-widgets"
      aria-label="可自定义组件面板：待审阅、最近任务与更多真实数据"
      data-pano-rail=""
      data-pano-widgets-root=""
    >
      {menuOverlay}
      {/* Legacy developer hook: logs are a widget only when real logs exist. */}
      {showLogs && logs.length === 0 ? <span hidden data-pano-dev-logs="" /> : null}

      <div
        className="pano-widgets__railResize"
        data-pano-rail-resize=""
        role="separator"
        aria-orientation="vertical"
        aria-label="调整组件面板宽度"
        aria-valuenow={Math.round(shownRailWidth)}
        aria-valuemin={MIN_RAIL_WIDTH}
        aria-valuemax={Math.round(maxRail)}
        aria-valuetext={`面板宽度 ${Math.round(shownRailWidth)} 像素`}
        tabIndex={0}
        title="拖动调整右侧组件面板宽度；主画布始终保留最小可用空间"
        onPointerDown={handleRailResizeStart}
        onKeyDown={handleRailResizeKeyDown}
      >
        <span aria-hidden="true" />
      </div>

      <div className="pano-widgets__list" ref={listRef} data-pano-widgets-list="">
        {visibleIds.length === 0 ? (
          <GlassPanel className="pano-widgets__empty" data-pano-widgets-empty="">
            <EmptyState
              compact
              icon={<LayoutGrid size={16} />}
              title="暂无组件"
              hint="组件已全部移除，审阅与任务数据仍然安全保留。点右上角「编辑组件」可随时加回。"
              action={(
                <button
                  type="button"
                  className="pano-widgets__btn is-primary"
                  data-pano-widgets-empty-add=""
                  onClick={() => { setMenuOpen(true); menuTriggerRef.current?.focus(); setAnnounce('已打开组件菜单') }}
                >
                  <Plus size={12} aria-hidden="true" />
                  添加组件
                </button>
              )}
            />
          </GlassPanel>
        ) : null}

        {visibleIds.map((id) => {
          const pref = config.widgets.find((widget) => widget.id === id)
            ?? { id, visible: true, width: null, height: null }
          const restIndex = draggingId && id !== draggingId ? restIds.indexOf(id) : -1
          const showLineBefore = draggingId !== null
            && dropIndex !== null
            && restIndex >= 0
            && dropIndex === restIndex
          return (
            <Fragment key={id}>
              {showLineBefore ? (
                <div className="pano-widgets__dropLine" data-pano-widgets-drop-index={restIndex} aria-hidden="true" />
              ) : null}
              <WidgetItem
                id={id}
                pref={pref}
                editing={editing}
                dragging={draggingId === id}
                preview={resizePreview && resizePreview.id === id ? resizePreview : null}
                legacyAttrs={LEGACY_WIDGET_ATTRS[id]}
                onEnterEdit={(widgetId) => enterEdit(widgetId)}
                onRemove={handleRemove}
                onDragStart={handleDragStart}
                onDragKeyDown={handleDragKeyDown}
                onResizeStart={handleResizeStart}
                onResizeKeyDown={handleResizeKeyDown}
                onResetSize={handleResetSize}
              >
                <div
                  className="pano-widget__body"
                  data-pano-widget-bodywrap={id}
                  ref={id === 'reviews' ? reviewSectionRef : undefined}
                >
                  {renderBody(id)}
                </div>
              </WidgetItem>
            </Fragment>
          )
        })}

        {draggingId !== null && dropIndex !== null && dropIndex >= restIds.length ? (
          <div className="pano-widgets__dropLine" data-pano-widgets-drop-index={dropIndex} aria-hidden="true" />
        ) : null}
      </div>

      <span className="pano-widgets__sr" role="status" aria-live="polite" data-pano-widgets-status="">
        {announce}
      </span>
    </aside>
  )
}
