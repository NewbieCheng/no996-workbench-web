import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import {
  TASK_BOARD_NODE_ID,
  buildBoardLayout,
  centeredView,
  fitView,
  metricsForWidth,
  zoomViewAt,
  type BoardMoves,
  type BoardView,
} from './boardLayout.ts'
import { EdgeLayer } from './board/BoardEdgeLayer.tsx'
import { BoardEmpty, BoardStaticNotice, BoardToolbar } from './board/BoardChrome.tsx'
import { BoardRoleNode } from './board/BoardRoleNode.tsx'
import { BoardTaskBoardHub } from './board/BoardTaskBoardHub.tsx'
import {
  MAX_ZOOM,
  MIN_ZOOM,
  memberNodeStateOf,
  nodeEntries,
  paddingFor,
  taskCountByMemberOf,
} from './board/model.ts'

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
  void members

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
  const taskCountByMember = useMemo(() => taskCountByMemberOf(tasks), [tasks])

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
        {layout.nodes[TASK_BOARD_NODE_ID] ? (
          <BoardTaskBoardHub
            hub={layout.nodes[TASK_BOARD_NODE_ID]!}
            tasks={tasks}
            onOpenTaskBoard={onOpenTaskBoard}
          />
        ) : null}
        {roles.map((role) => {
          const rect = layout.nodes[role.id]
          if (!rect) return null
          const member = boundMembers?.[role.id]
          const nodeState = memberNodeStateOf({
            member,
            tasks,
            runningSessionIds,
            activeTasks: member ? taskCountByMember.get(member.id) ?? 0 : 0,
          })
          return (
            <BoardRoleNode
              key={role.id}
              role={role}
              rect={rect}
              columnIndex={layout.columns.findIndex((column) => column.includes(role.id))}
              selected={selectedRoleId === role.id}
              member={member}
              entries={nodeEntries(role, member)}
              runtime={nodeState.runtime}
              working={nodeState.working}
              activeTasks={nodeState.activeTasks}
              onSelectRole={onSelectRole}
              onActivateRole={onActivateRole}
              onOpenMember={onOpenMember}
              onOpenConversation={onOpenConversation}
              onOpenTeam={onOpenTeam}
              onOpenPage={onOpenPage}
            />
          )
        })}
      </div>

      {roles.length === 0 ? <BoardEmpty loading={loading} /> : null}

      {ready && roles.length > 0 ? (
        <BoardToolbar
          scale={view.scale}
          freeMode={freeMode}
          hasMoves={hasMoves}
          onZoomOut={() => zoomCenter(1 / 1.16)}
          onZoomIn={() => zoomCenter(1.16)}
          onFit={() => fitNow(true)}
          onToggleFree={() => setFreeMode((value) => !value)}
          onReset={resetLayout}
        />
      ) : null}

      {useReducedMotion && ready && roles.length > 0 ? <BoardStaticNotice /> : null}
    </div>
  )
}
