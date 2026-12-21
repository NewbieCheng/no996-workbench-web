import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import {
  TASK_BOARD_NODE_ID,
  buildBoardLayout,
  centeredView,
  clampBoardScale,
  fitView,
  metricsForWidth,
  zoomViewAt,
  type BoardEdge,
  type BoardMoves,
  type BoardPadding,
  type BoardView,
} from './boardLayout.ts'
import {
  relatedPagesForRole,
  roleCategory,
  shortDuty,
  type RoleCategory,
} from './boardEntries.ts'
import { resolveRuntimeStatus } from './runtimeStatus.ts'

export interface BoardCanvasProps {
  template: Stage3Template | null
  roles: Stage3Role[]
  members: NativeMember[]
  /** Explicitly resolved roleId -> member bindings; never preset/first-match guesses. */
  boundMembers?: Record<string, NativeMember>
  tasks: NativeTask[]
  /** Official session activity for the current tree, independent of task status. */
  runningSessionIds?: readonly string[]
  selectedRoleId?: string
  loading?: boolean
  useReducedMotion?: boolean
  onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  onActivateRole?: (roleId: string) => void
  onOpenTaskBoard?: () => void
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
  onOpenTeam: (roleId: string) => void
  onOpenPage: (pageId: string, roleId: string) => void
}

const MIN_ZOOM = 0.32
const MAX_ZOOM = 2.2

function paddingFor(width: number): BoardPadding {
  if (width < 560) return { top: 62, right: 16, bottom: 128, left: 16 }
  if (width < 900) return { top: 64, right: 20, bottom: 136, left: 20 }
  return { top: 68, right: 28, bottom: 148, left: 28 }
}

/* -------------------------------------------------------------------------- */
/* Small inline icons (no external icon bundle).                               */
/* -------------------------------------------------------------------------- */

function Svg({ children, size = 15, className }: { children: ReactNode; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

const ROLE_ICON_PATHS: Record<RoleCategory, ReactNode> = {
  lead: <><path d="M12 3v4" /><path d="M5 8l1.6 2.6L4 14l4 2 1 4h6l1-4 4-2-2.6-3.4L19 8l-3.5 1.2L12 6l-3.5 3.2L5 8z" /></>,
  review: <><path d="M12 3l7 3v6c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V6l7-3z" /><path d="M9 12l2 2 4-4" /></>,
  plan: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1" /><path d="M9 10h6M9 14h6M9 18h4" /></>,
  visual: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="M4 17l5-4 4 3 3-2 4 3" /></>,
  writing: <><path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" /><path d="M14 5l3 3" /><path d="M4 20h5" /></>,
  video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3z" /></>,
  general: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1.2-4 4-6 7-6s5.8 2 7 6" /></>,
}

function NodeIcon({ role }: { role: Stage3Role }) {
  const category = roleCategory(role)
  return <Svg size={16} className="no996-s3-node__glyph">{ROLE_ICON_PATHS[category]}</Svg>
}

function ToolIcon({ name }: { name: 'minus' | 'plus' | 'fit' | 'move' | 'reset' | 'lock' }) {
  switch (name) {
    case 'minus':
      return <Svg size={15}><path d="M5 12h14" /></Svg>
    case 'plus':
      return <Svg size={15}><path d="M12 5v14M5 12h14" /></Svg>
    case 'fit':
      return <Svg size={15}><path d="M4 9V5a1 1 0 011-1h4M20 9V5a1 1 0 00-1-1h-4M4 15v4a1 1 0 001 1h4M20 15v4a1 1 0 01-1 1h-4" /></Svg>
    case 'move':
      return <Svg size={15}><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></Svg>
    case 'reset':
      return <Svg size={15}><path d="M4 4v6h6" /><path d="M5.5 15a7 7 0 102.2-8.6L4 10" /></Svg>
    case 'lock':
      return <Svg size={15}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></Svg>
  }
}

interface NodeEntry {
  key: string
  label: string
  kind: 'page' | 'member' | 'conversation' | 'team'
  pageId?: string
  memberId?: string
}

function nodeEntries(role: Stage3Role, member: NativeMember | undefined): NodeEntry[] {
  const pages = relatedPagesForRole(role)
  const entries: NodeEntry[] = pages.slice(0, member ? 1 : 2).map((page) => ({
    key: `page-${page.pageId}`,
    label: page.label,
    kind: 'page',
    pageId: page.pageId,
  }))
  if (entries.length < 2) {
    if (member?.mode === 'continuable' && !role.lead) {
      entries.push({ key: 'member', label: '对话', kind: 'member', memberId: member.id })
    } else if (entries.length === 0) {
      entries.push(role.lead
        ? { key: 'conversation', label: '主对话', kind: 'conversation' }
        : { key: 'team', label: '团队', kind: 'team' })
    } else if (!role.lead && !role.reviewer) {
      entries.push({ key: 'team', label: '团队', kind: 'team' })
    }
  }
  return entries
}

function EdgeLayer({ edges, width, height }: { edges: BoardEdge[]; width: number; height: number }) {
  return (
    <svg
      className="no996-s3-plane__edges"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <marker id="no996-s3-arrow-flow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0.8L7.4 4 0 7.2 1.7 4z" fill="context-stroke" />
        </marker>
      </defs>
      {edges.map((edge) => (
        <g
          key={edge.key}
          className={`no996-s3-edge no996-s3-edge--${edge.kind} no996-s3-edge--${edge.route}`}
          data-stage3-edge={`${edge.from}->${edge.to}:${edge.kind}`}
          data-stage3-edge-from={edge.from}
          data-stage3-edge-to={edge.to}
          data-stage3-edge-kind={edge.kind}
          data-stage3-edge-route={edge.route}
          data-stage3-edge-lane={edge.lane}
        >
          <title>{edge.label || `${edge.from} → ${edge.to}`}</title>
          <path
            className="no996-s3-edge__path"
            d={edge.path}
            markerEnd={edge.route === 'forward' ? 'url(#no996-s3-arrow-flow)' : undefined}
            data-stage3-edge-path=""
          />
          <circle
            className="no996-s3-edge__port no996-s3-edge__port--from"
            cx={edge.fromPoint.x}
            cy={edge.fromPoint.y}
            r={2.8}
            data-stage3-edge-port="from"
            data-x={edge.fromPoint.x}
            data-y={edge.fromPoint.y}
          />
          <circle
            className="no996-s3-edge__port no996-s3-edge__port--to"
            cx={edge.toPoint.x}
            cy={edge.toPoint.y}
            r={2.8}
            data-stage3-edge-port="to"
            data-x={edge.toPoint.x}
            data-y={edge.toPoint.y}
          />
        </g>
      ))}
    </svg>
  )
}

export function BoardCanvas({
  template,
  roles,
  members,
  boundMembers,
  tasks,
  runningSessionIds,
  selectedRoleId,
  loading = false,
  useReducedMotion = false,
  onSelectRole,
  onActivateRole,
  onOpenTaskBoard,
  onOpenMember,
  onOpenConversation,
  onOpenTeam,
  onOpenPage,
}: BoardCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [moves, setMoves] = useState<BoardMoves>({})
  const movesRef = useRef<BoardMoves>(moves)
  movesRef.current = moves
  const [freeMode, setFreeMode] = useState(false)
  const freeRef = useRef(freeMode)
  freeRef.current = freeMode
  const [view, setView] = useState<BoardView>({ x: 0, y: 0, scale: 1 })
  const viewRef = useRef(view)
  viewRef.current = view
  const [ready, setReady] = useState(false)
  const autoFitRef = useRef(true)
  const resizeStateRef = useRef('')
  const gestureRef = useRef<
    | { type: 'pan'; pointerId: number; startX: number; startY: number; baseX: number; baseY: number }
    | { type: 'node'; pointerId: number; roleId: string; startX: number; startY: number; baseX: number; baseY: number; moved: boolean }
    | null
  >(null)
  const suppressClickRef = useRef(false)
  const selectedRoleRef = useRef<string | undefined>(selectedRoleId)
  selectedRoleRef.current = selectedRoleId

  const metrics = useMemo(() => metricsForWidth(size.width || 1200), [size.width])
  const layout = useMemo(
    () => buildBoardLayout(template, { width: size.width || 1200, orientation: metrics.orientation, metrics: metrics.metrics, moves }),
    [template, size.width, metrics, moves],
  )
  const layoutLatest = useRef(layout)
  layoutLatest.current = layout

  const applyView = useCallback((next: BoardView) => {
    const previous = viewRef.current
    if (Math.abs(previous.x - next.x) < 0.01 && Math.abs(previous.y - next.y) < 0.01 && Math.abs(previous.scale - next.scale) < 0.0005) return
    viewRef.current = next
    setView(next)
  }, [])

  const fitNow = useCallback((manual = false) => {
    const root = rootRef.current
    if (!root) return
    const width = root.clientWidth
    const height = root.clientHeight
    if (!width || !height) return
    const active = layoutLatest.current
    const padding = paddingFor(width)
    const fitted = fitView(width, height, active.width, active.height, padding)
    autoFitRef.current = true
    if (width < 560 && !manual && fitted.scale < 0.66) {
      const scale = Math.min(MAX_ZOOM, 0.66)
      const centered = centeredView(active, selectedRoleRef.current ?? null, width, height, scale)
      const minY = padding.top
      const maxY = height - padding.bottom - active.height * scale
      const safeY = maxY >= minY ? Math.min(Math.max(centered.y, minY), maxY) : centered.y
      applyView({ ...centered, y: safeY })
    } else {
      applyView(fitted)
    }
  }, [applyView])

  // Measure the actual canvas container; right rail / drawer / window changes re-run this.
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const measure = () => {
      const width = root.clientWidth
      const height = root.clientHeight
      setSize((previous) => (Math.abs(previous.width - width) < 0.5 && Math.abs(previous.height - height) < 0.5 ? previous : { width, height }))
    }
    measure()
    let observer: ResizeObserver | undefined
    try {
      observer = new ResizeObserver(measure)
      observer.observe(root)
    } catch {
      observer = undefined
    }
    window.addEventListener('resize', measure)
    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  // Refit on container, template, orientation or font changes while the user has not taken over.
  useLayoutEffect(() => {
    if (!size.width || !size.height) return
    const key = `${template?.id ?? 'none'}:${metrics.orientation}:${metrics.metrics.wrap}:${layout.width}x${layout.height}`
    const changed = resizeStateRef.current !== key
    if (changed) {
      resizeStateRef.current = key
      if (Object.keys(movesRef.current).length > 0) {
        movesRef.current = {}
        setMoves({})
      }
      autoFitRef.current = true
    }
    if (autoFitRef.current) fitNow()
    setReady(true)
    // `fitNow` reads latest layout via ref; size/layout dimensions and metrics are the triggers.
  }, [size.width, size.height, template?.id, metrics.orientation, metrics.metrics.wrap, layout.width, layout.height, fitNow])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined
    const onWheel = (event: WheelEvent) => {
      if ((event.target as Element | null)?.closest('[data-stage3-plane-tools]')) return
      event.preventDefault()
      const rect = root.getBoundingClientRect()
      const cx = event.clientX - rect.left
      const cy = event.clientY - rect.top
      const delta = Math.max(-160, Math.min(160, event.deltaY * (event.deltaMode === 1 ? 16 : 1)))
      const factor = Math.pow(1.0018, -delta)
      autoFitRef.current = false
      applyView(zoomViewAt(viewRef.current, cx, cy, factor, MIN_ZOOM, MAX_ZOOM))
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => root.removeEventListener('wheel', onWheel)
  }, [applyView])

  const zoomCenter = useCallback((factor: number) => {
    const root = rootRef.current
    if (!root) return
    autoFitRef.current = false
    applyView(zoomViewAt(viewRef.current, root.clientWidth / 2, root.clientHeight / 2, factor, MIN_ZOOM, MAX_ZOOM))
  }, [applyView])

  const resetLayout = useCallback(() => {
    movesRef.current = {}
    setMoves({})
    autoFitRef.current = true
    fitNow(true)
  }, [fitNow])

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current
    if (!root) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const target = event.target as Element | null
    if (target?.closest('[data-stage3-plane-tools]')) return
    if (target?.closest('input, select, textarea, a')) return

    if (freeRef.current) {
      const node = target?.closest<HTMLElement>('[data-stage3-role-node]')
      if (node?.dataset.stage3RoleNode) {
        const roleId = node.dataset.stage3RoleNode
        const base = movesRef.current[roleId] ?? { dx: 0, dy: 0 }
        gestureRef.current = {
          type: 'node', pointerId: event.pointerId, roleId,
          startX: event.clientX, startY: event.clientY,
          baseX: base.dx, baseY: base.dy, moved: false,
        }
        return
      }
    }
    if (target?.closest('button, [role="button"], label')) return

    try { root.setPointerCapture(event.pointerId) } catch { /* Pointer may already be gone. */ }
    gestureRef.current = {
      type: 'pan', pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY,
      baseX: viewRef.current.x, baseY: viewRef.current.y,
    }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current
    const gesture = gestureRef.current
    if (!root || !gesture || gesture.pointerId !== event.pointerId) return
    const dx = event.clientX - gesture.startX
    const dy = event.clientY - gesture.startY
    if (gesture.type === 'pan') {
      autoFitRef.current = false
      applyView({ ...viewRef.current, x: gesture.baseX + dx, y: gesture.baseY + dy })
      return
    }
    if (!gesture.moved && Math.hypot(dx, dy) < 4) return
    if (!gesture.moved) {
      gesture.moved = true
      suppressClickRef.current = true
      try { root.setPointerCapture(event.pointerId) } catch { /* ignore */ }
    }
    const scale = viewRef.current.scale || 1
    const next = { ...movesRef.current, [gesture.roleId]: { dx: gesture.baseX + dx / scale, dy: gesture.baseY + dy / scale } }
    movesRef.current = next
    setMoves(next)
  }

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current
    const gesture = gestureRef.current
    if (gesture && gesture.pointerId === event.pointerId) {
      if (gesture.type === 'node' && gesture.moved) {
        window.setTimeout(() => { suppressClickRef.current = false }, 40)
      }
      gestureRef.current = null
    }
    try { root?.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
  }

  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return
    suppressClickRef.current = false
    event.preventDefault()
    event.stopPropagation()
  }

  const onCanvasKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null
    if (target && target !== event.currentTarget && target.closest('button, input, select, textarea, a, [role="button"]')) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      autoFitRef.current = false
      const step = event.shiftKey ? 80 : 36
      const dx = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0
      const dy = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0
      applyView({ ...viewRef.current, x: viewRef.current.x + dx, y: viewRef.current.y + dy })
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault()
      zoomCenter(1.16)
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault()
      zoomCenter(1 / 1.16)
    } else if (event.key === '0') {
      event.preventDefault()
      fitNow(true)
    }
  }

  const hasMoves = Object.values(moves).some((move) => Math.abs(move.dx) > 0.5 || Math.abs(move.dy) > 0.5)
  const taskCountByMember = useMemo(() => {
    const map = new Map<string, number>()
    for (const task of tasks) {
      if (task.ownerId && task.status === 'in_progress') {
        map.set(task.ownerId, (map.get(task.ownerId) ?? 0) + 1)
      }
    }
    return map
  }, [tasks])

  return (
    <div
      ref={rootRef}
      className={`no996-s3-plane no996-s3-plane__canvas${freeMode ? ' is-free' : ''}${ready ? ' is-ready' : ''}`}
      data-stage3-plane=""
      data-stage3-motion={useReducedMotion ? 'reduced' : 'auto'}
      data-stage3-free={freeMode ? 'true' : 'false'}
      data-stage3-orientation={layout.orientation}
      data-stage3-view-scale={Math.round(view.scale * 100) / 100}
      role="region"
      aria-label="平面指挥画布，可拖动空白平移、滚轮缩放、方向键平移、加减号缩放"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onClickCapture={onClickCapture}
      onKeyDown={onCanvasKeyDown}
    >
      <div
        className="no996-s3-plane__world"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
          visibility: ready ? 'visible' : 'hidden',
        }}
      >
        <EdgeLayer edges={layout.edges} width={layout.width} height={layout.height} />
        {layout.nodes[TASK_BOARD_NODE_ID] ? (() => {
          const hub = layout.nodes[TASK_BOARD_NODE_ID]!
          const inProg = tasks.filter(t => t.status === 'in_progress').length
          const doneCount = tasks.filter(t => t.status === 'completed').length
          return (
            <div
              key={TASK_BOARD_NODE_ID}
              className="no996-s3-plane__slot no996-s3-plane__hubSlot"
              style={{ left: hub.x, top: hub.y, width: hub.w, height: hub.h }}
              data-stage3-task-board=""
            >
              <button
                type="button"
                className="no996-s3-hub"
                onClick={() => onOpenTaskBoard?.()}
                title="点击查看共享任务板 / 工作群"
              >
                <span className="no996-s3-hub__icon" aria-hidden="true">
                  <Svg size={16}>
                    <rect x="4" y="4" width="16" height="16" rx="3" />
                    <path d="M8 9h8M8 13h5M8 17h3" />
                  </Svg>
                </span>
                <span className="no996-s3-hub__body">
                  <strong>共享任务板</strong>
                  <small>
                    {tasks.length > 0
                      ? `进行中 ${inProg} · 已完成 ${doneCount} · 共 ${tasks.length} 项`
                      : '主会话派单 · 成员认领 · 汇总交付'}
                  </small>
                </span>
              </button>
            </div>
          )
        })() : null}
        {roles.map((role) => {
          const rect = layout.nodes[role.id]
          if (!rect) return null
          void members
          const member = boundMembers?.[role.id]
          const selected = selectedRoleId === role.id
          const entries = nodeEntries(role, member)
          const memberTasks = member ? tasks.filter((t) => t.ownerId === member.id) : []
          const activeTasks = member ? taskCountByMember.get(member.id) ?? 0 : 0
          const runtime = resolveRuntimeStatus({
            sessionId: member?.id,
            runningSessionIds,
            tasks: memberTasks,
          })
          const working = runtime.isModelRunning || activeTasks > 0
          const style: CSSProperties = { left: rect.x, top: rect.y, width: rect.w, height: rect.h }
          return (
            <div
              key={role.id}
              className="no996-s3-plane__slot"
              style={style}
              data-stage3-role-node={role.id}
              data-stage3-selected={selected ? 'true' : 'false'}
              data-stage3-node-column={layout.columns.findIndex((column) => column.includes(role.id))}
              data-stage3-member={member?.id ?? ''}
              data-stage3-runtime-state={runtime.kind}
              data-stage3-working={working ? 'true' : undefined}
            >
              <div
                className={`no996-s3-node${selected ? ' is-selected' : ''}${member ? ' has-member' : ''}`}
                title={`${role.name} · ${runtime.label}${member ? ` · 已绑定成员 ${member.label || member.name || ''}` : ''} · 双击直接对话`}
              >
                {runtime.isModelRunning && (
                  <svg className="no996-s3-node__flow" aria-hidden="true" focusable="false">
                    <rect x="1" y="1" width={rect.w - 2} height={rect.h - 2} rx="12" pathLength="100" />
                  </svg>
                )}
                <button
                  type="button"
                  className="no996-s3-node__main"
                  onClick={(event) => onSelectRole(role.id, event.currentTarget)}
                  onDoubleClick={(event) => {
                    event.stopPropagation()
                    onActivateRole?.(role.id)
                  }}
                  aria-pressed={selected}
                  aria-label={`选择岗位 ${role.name}${member ? `，已绑定成员 ${member.label || member.name || ''}` : '，尚未绑定成员'}，双击直接对话`}
                  data-stage3-node-select={role.id}
                >
                  <span className="no996-s3-node__icon" aria-hidden="true"><NodeIcon role={role} /></span>
                  <span className="no996-s3-node__text">
                    <span className="no996-s3-node__headline">
                      <strong>{role.name}</strong>
                      {member ? <em className="no996-s3-node__member">{member.label || member.name || '成员'}</em> : null}
                      {activeTasks > 0 ? (
                        <span className="no996-s3-node__work" title={`${activeTasks} 项进行中的任务`} aria-label={`${activeTasks} 项进行中的任务`}>
                          {activeTasks}
                        </span>
                      ) : null}
                    </span>
                    <small>{shortDuty(role)}</small>
                  </span>
                </button>
                {entries.length > 0 ? (
                  <div className="no996-s3-node__entries" aria-label={`${role.name}相关入口`}>
                    {entries.map((entry) => {
                      const common = {
                        key: entry.key,
                        type: 'button' as const,
                        className: 'no996-s3-node__entry',
                        'data-stage3-node-entry': entry.kind,
                        'data-stage3-page-entry': entry.pageId,
                        onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
                          event.stopPropagation()
                          if (entry.kind === 'page' && entry.pageId) onOpenPage(entry.pageId, role.id)
                          else if (entry.kind === 'member' && entry.memberId) onOpenMember(entry.memberId)
                          else if (entry.kind === 'conversation') onOpenConversation()
                          else if (entry.kind === 'team') onOpenTeam(role.id)
                        },
                      }
                      return <button {...common}>{entry.label}</button>
                    })}
                  </div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>

      {roles.length === 0 ? (
        <div className="no996-s3-plane__empty" data-stage3-plane-empty="">
          <strong>{loading ? '正在读取成员…' : '尚未连接团队'}</strong>
          {loading ? null : <p>在工作群开始协作后，这里会显示成员和任务依赖。</p>}
        </div>
      ) : null}

      {ready && roles.length > 0 ? (
        <div className="no996-s3-plane__tools" data-stage3-plane-tools="" role="toolbar" aria-label="画布工具">
          <button type="button" className="no996-s3-toolBtn" data-stage3-zoom-out="" aria-label="缩小画布" title="缩小画布" onClick={() => zoomCenter(1 / 1.16)}>
            <ToolIcon name="minus" />
          </button>
          <span className="no996-s3-plane__zoom" aria-live="off" data-stage3-zoom-label="">{Math.round(view.scale * 100)}%</span>
          <button type="button" className="no996-s3-toolBtn" data-stage3-zoom-in="" aria-label="放大画布" title="放大画布" onClick={() => zoomCenter(1.16)}>
            <ToolIcon name="plus" />
          </button>
          <span className="no996-s3-plane__toolSep" aria-hidden="true" />
          <button type="button" className="no996-s3-toolBtn" data-stage3-zoom-fit="" aria-label="适应画布" title="适应画布" onClick={() => fitNow(true)}>
            <ToolIcon name="fit" /><span className="no996-s3-toolBtn__label">适应</span>
          </button>
          <button
            type="button"
            className="no996-s3-toolBtn"
            data-stage3-free-toggle=""
            aria-label="自由移动岗位节点"
            aria-pressed={freeMode}
            title={freeMode ? '拖动节点调整布局' : '自由移动岗位节点'}
            onClick={() => setFreeMode((value) => !value)}
          >
            <ToolIcon name={freeMode ? 'move' : 'lock'} /><span className="no996-s3-toolBtn__label">移动</span>
          </button>
          {hasMoves || freeMode ? (
            <button type="button" className="no996-s3-toolBtn" data-stage3-layout-reset="" aria-label="恢复默认布局" title="恢复默认布局" onClick={resetLayout}>
              <ToolIcon name="reset" /><span className="no996-s3-toolBtn__label">复位</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {useReducedMotion && ready && roles.length > 0 ? (
        <span className="no996-s3-srOnly" data-stage3-plane-static="">已按减少动态效果静态显示</span>
      ) : null}
    </div>
  )
}
