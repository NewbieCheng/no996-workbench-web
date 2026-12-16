import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Minus, Move, Plus, RotateCcw, Scan } from 'lucide-react'
import { Avatar } from '../TeamViews'
import { handoffs, members, type FileKind, type Person } from '../demo'
import { PersonPanel, ReviewPanel } from './BoardPanels'
import {
  BOARD_PEOPLE,
  FEEDBACK_STEP,
  LAYOUTS,
  REVIEW_FILES,
  availableFiles,
  arrowPoints,
  boardStatus,
  edgePath,
  edgeState,
  handoffDuration,
  layoutDensity,
  motionState,
  pathLength,
  pointAt,
  resolveEdges,
  reviewerReceived,
  travelFor,
  type BoardDensity,
  type BoardLayout,
  type Moves,
} from './model'
import './board.css'

type View = { x: number; y: number; scale: number }
type Gesture =
  | { type: 'pan'; pointerId: number; startX: number; startY: number; baseX: number; baseY: number; moved: boolean }
  | { type: 'node'; pointerId: number; id: Person; startX: number; startY: number; baseX: number; baseY: number; moved: boolean }
  | { type: 'pinch'; distance: number; scale: number; worldX: number; worldY: number }

const MIN_SCALE = 0.3
const MAX_SCALE = 1.9

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function paddingFor(width: number) {
  return width <= 600
    ? { top: 66, right: 12, bottom: 128, left: 12 }
    : { top: 20, right: 22, bottom: 74, left: 22 }
}

function fitView(width: number, height: number, layout: BoardLayout): View {
  const padding = paddingFor(width)
  const availableWidth = Math.max(60, width - padding.left - padding.right)
  const availableHeight = Math.max(60, height - padding.top - padding.bottom)
  const scale = Math.min(availableWidth / layout.width, availableHeight / layout.height, 1.3)
  return {
    scale,
    x: padding.left + (availableWidth - layout.width * scale) / 2,
    y: padding.top + (availableHeight - layout.height * scale) / 2,
  }
}

function centeredView(
  id: Person,
  scale: number,
  width: number,
  height: number,
  layout: BoardLayout,
  moves: Moves,
): View {
  const rect = layout.nodes[id]
  const shift = moves[id] ?? { x: 0, y: 0 }
  const cx = rect.x + shift.x + rect.w / 2
  const cy = rect.y + shift.y + rect.h / 2
  const targetX = width / 2
  const targetY = width <= 600 ? Math.max(180, height * 0.43) : height / 2
  return { scale, x: targetX - cx * scale, y: targetY - cy * scale }
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(media.matches)
    media.addEventListener('change', change)
    return () => media.removeEventListener('change', change)
  }, [])
  return reduced
}

/** One clock per handoff. Freezing cancels the RAF without losing elapsed time. */
function useHandoffProgress(step: number, seq: number, paused: boolean, active: boolean, reduced: boolean) {
  const [progress, setProgress] = useState(() => (step === FEEDBACK_STEP && seq === 0 ? 1 : 0))
  const clock = useRef({ key: '', elapsed: 0, last: 0 })

  useLayoutEffect(() => {
    const key = `${step}:${seq}`
    const staticFinal = step === FEEDBACK_STEP && seq === 0
    if (clock.current.key !== key) {
      clock.current = { key, elapsed: staticFinal ? 1e9 : 0, last: performance.now() }
      setProgress(staticFinal ? 1 : 0)
      if (staticFinal) return
    }
    if (reduced) {
      clock.current.elapsed = 1e9
      setProgress(1)
      return
    }
    if (paused || !active) return
    const duration = handoffDuration(step)
    clock.current.last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const state = clock.current
      if (state.key !== key) return
      state.elapsed += Math.max(0, now - state.last)
      state.last = now
      const next = Math.min(1, state.elapsed / duration)
      setProgress(next)
      if (next < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [step, seq, paused, active, reduced])

  return progress
}

export interface CommandBoardProps {
  step: number
  seq?: number
  revised: boolean
  inspect: (id: Person) => void
  openFile: (kind: FileKind) => void
  /** True while the global demo is paused or a detail dialog is open. */
  paused?: boolean
}

export function CommandBoard({ step, seq = 0, revised, inspect, openFile, paused = false }: CommandBoardProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const density: BoardDensity = layoutDensity(size.width || 1400, size.height || 720)
  const layout = LAYOUTS[density]
  const narrow = size.width > 0 && size.width <= 600
  const reduced = useReducedMotion()
  const progress = useHandoffProgress(step, seq, paused, size.width > 0, reduced)

  const [view, setView] = useState<View>({ x: 0, y: 0, scale: 1 })
  const viewRef = useRef(view)
  const layoutRef = useRef(layout)
  layoutRef.current = layout
  const sizeRef = useRef(size)
  sizeRef.current = size
  const autoFit = useRef(true)
  const previousDensity = useRef<BoardDensity | null>(null)
  const [ready, setReady] = useState(false)
  const [free, setFree] = useState(false)
  const freeRef = useRef(free)
  freeRef.current = free
  const [moves, setMoves] = useState<Moves>({})
  const movesRef = useRef(moves)
  movesRef.current = moves
  const [focusedMember, setFocusedMember] = useState<Person>('lead')
  const focusedRef = useRef<Person>('lead')
  focusedRef.current = focusedMember
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const gesture = useRef<Gesture | null>(null)
  const [moving, setMoving] = useState(false)

  const edges = useMemo(() => resolveEdges(layout, moves), [layout, moves])
  const travel = useMemo(() => travelFor(edges, step), [edges, step])
  const current = handoffs[step]
  const arrived = progress >= 1
  const received = reviewerReceived(step, progress)
  const motion = motionState(step, progress)

  const applyView = useCallback((next: View) => {
    viewRef.current = next
    setView(next)
  }, [])

  const refit = useCallback(
    (manual = false) => {
      const { width, height } = sizeRef.current
      if (!width || !height) return
      const activeLayout = layoutRef.current
      const fitted = fitView(width, height, activeLayout)
      autoFit.current = true
      if (width <= 600 && !manual) {
        const scale = Math.max(fitted.scale, 0.7)
        applyView(centeredView(focusedRef.current, scale, width, height, activeLayout, movesRef.current))
      } else {
        applyView(fitted)
      }
    },
    [applyView],
  )

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => {
      const rect = root.getBoundingClientRect()
      setSize((previous) =>
        Math.abs(previous.width - rect.width) < 0.5 && Math.abs(previous.height - rect.height) < 0.5
          ? previous
          : { width: rect.width, height: rect.height },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!size.width || !size.height) return
    const modeChanged = previousDensity.current !== null && previousDensity.current !== density
    previousDensity.current = density
    if (modeChanged) {
      movesRef.current = {}
      setMoves({})
      autoFit.current = true
    }
    if (autoFit.current) {
      const fitted = fitView(size.width, size.height, layout)
      if (narrow) {
        applyView(centeredView(focusedRef.current, Math.max(fitted.scale, 0.7), size.width, size.height, layout, movesRef.current))
      } else {
        applyView(fitted)
      }
    }
    setReady(true)
  }, [applyView, density, layout, narrow, size.height, size.width])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const onWheel = (event: WheelEvent) => {
      if ((event.target as Element | null)?.closest('.tb-hud, .tb-mobile-nav')) return
      event.preventDefault()
      const rect = root.getBoundingClientRect()
      const delta = clamp(event.deltaY * (event.deltaMode === 1 ? 16 : 1), -120, 120)
      const factor = Math.pow(1.0018, -delta)
      const cx = event.clientX - rect.left
      const cy = event.clientY - rect.top
      const previous = viewRef.current
      const scale = clamp(previous.scale * factor, MIN_SCALE, MAX_SCALE)
      const ratio = scale / previous.scale
      autoFit.current = false
      applyView({ scale, x: cx - (cx - previous.x) * ratio, y: cy - (cy - previous.y) * ratio })
    }
    root.addEventListener('wheel', onWheel, { passive: false })
    return () => root.removeEventListener('wheel', onWheel)
  }, [applyView])

  const zoomAt = useCallback(
    (cx: number, cy: number, factor: number) => {
      const previous = viewRef.current
      const scale = clamp(previous.scale * factor, MIN_SCALE, MAX_SCALE)
      const ratio = scale / previous.scale
      autoFit.current = false
      applyView({ scale, x: cx - (cx - previous.x) * ratio, y: cy - (cy - previous.y) * ratio })
    },
    [applyView],
  )

  const zoomCenter = (factor: number) => {
    const root = rootRef.current
    if (!root) return
    zoomAt(root.clientWidth / 2, root.clientHeight / 2, factor)
  }

  const focusMember = useCallback((id: Person) => {
    const { width, height } = sizeRef.current
    if (!width || !height) return
    const scale = Math.max(viewRef.current.scale, width <= 600 ? 0.7 : 0.85)
    setFocusedMember(id)
    focusedRef.current = id
    autoFit.current = false
    applyView(centeredView(id, scale, width, height, layoutRef.current, movesRef.current))
  }, [applyView])

  const resetLayout = () => {
    movesRef.current = {}
    setMoves({})
    autoFit.current = true
    refit()
  }

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current
    if (!root) return
    const target = event.target as Element
    if (target.closest('button, a, input, textarea, select, label')) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const rect = root.getBoundingClientRect()

    if (pointers.current.size === 2) {
      const [first, second] = [...pointers.current.values()]
      const midX = (first.x + second.x) / 2 - rect.left
      const midY = (first.y + second.y) / 2 - rect.top
      const previous = viewRef.current
      const distance = Math.max(12, Math.hypot(first.x - second.x, first.y - second.y))
      gesture.current = {
        type: 'pinch',
        distance,
        scale: previous.scale,
        worldX: (midX - previous.x) / previous.scale,
        worldY: (midY - previous.y) / previous.scale,
      }
      autoFit.current = false
      for (const id of pointers.current.keys()) {
        try { root.setPointerCapture(id) } catch { /* The pointer may already be gone. */ }
      }
      return
    }
    if (pointers.current.size > 2) return

    try { root.setPointerCapture(event.pointerId) } catch { /* Ignore cancelled pointers. */ }
    if (freeRef.current) {
      const slot = target.closest<HTMLElement>('.tb-slot')
      if (slot?.dataset.person) {
        const id = slot.dataset.person as Person
        const base = movesRef.current[id] ?? { x: 0, y: 0 }
        gesture.current = {
          type: 'node', pointerId: event.pointerId, id,
          startX: event.clientX, startY: event.clientY, baseX: base.x, baseY: base.y, moved: false,
        }
        return
      }
    }
    gesture.current = {
      type: 'pan', pointerId: event.pointerId,
      startX: event.clientX, startY: event.clientY,
      baseX: viewRef.current.x, baseY: viewRef.current.y, moved: false,
    }
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const root = rootRef.current
    if (!root || !pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const action = gesture.current
    if (!action) return
    if (action.type === 'pinch') {
      if (pointers.current.size < 2) return
      const [first, second] = [...pointers.current.values()]
      const rect = root.getBoundingClientRect()
      const midX = (first.x + second.x) / 2 - rect.left
      const midY = (first.y + second.y) / 2 - rect.top
      const distance = Math.max(12, Math.hypot(first.x - second.x, first.y - second.y))
      const scale = clamp(action.scale * (distance / action.distance), MIN_SCALE, MAX_SCALE)
      autoFit.current = false
      applyView({ scale, x: midX - action.worldX * scale, y: midY - action.worldY * scale })
      return
    }
    if (action.pointerId !== event.pointerId) return
    const dx = event.clientX - action.startX
    const dy = event.clientY - action.startY
    if (!action.moved && Math.hypot(dx, dy) < 4) return
    action.moved = true
    if (action.type === 'pan') {
      autoFit.current = false
      applyView({ x: action.baseX + dx, y: action.baseY + dy, scale: viewRef.current.scale })
      return
    }
    setMoving(true)
    const activeLayout = layoutRef.current
    const rect = activeLayout.nodes[action.id]
    const worldDx = dx / viewRef.current.scale
    const worldDy = dy / viewRef.current.scale
    const nextX = clamp(rect.x + action.baseX + worldDx, 0, activeLayout.width - rect.w)
    const nextY = clamp(rect.y + action.baseY + worldDy, 0, activeLayout.height - rect.h)
    const nextMoves = { ...movesRef.current, [action.id]: { x: nextX - rect.x, y: nextY - rect.y } }
    movesRef.current = nextMoves
    setMoves(nextMoves)
    setFocusedMember(action.id)
    focusedRef.current = action.id
  }

  const finishPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId)
    const root = rootRef.current
    try { root?.releasePointerCapture(event.pointerId) } catch { /* Could already be released. */ }
    const action = gesture.current
    if (!action) return
    if (action.type === 'pinch') {
      if (pointers.current.size === 1) {
        const [pointerId, point] = [...pointers.current.entries()][0]
        gesture.current = {
          type: 'pan', pointerId, startX: point.x, startY: point.y,
          baseX: viewRef.current.x, baseY: viewRef.current.y, moved: true,
        }
      } else if (pointers.current.size === 0) {
        gesture.current = null
      }
      return
    }
    if (action.pointerId === event.pointerId) {
      gesture.current = null
      setMoving(false)
    }
  }

  const hasMoves = BOARD_PEOPLE.some((id) => {
    const move = moves[id]
    return !!move && (Math.abs(move.x) > 0.1 || Math.abs(move.y) > 0.1)
  })

  const length = useMemo(() => pathLength(travel.p), [travel])
  const headPoint = pointAt(travel.p, progress)
  const headDistance = length * progress
  const trailLength = Math.min(headDistance, Math.max(14, length * 0.34))
  const gradientStart = pointAt(travel.p, Math.max(0, progress - trailLength / Math.max(length, 0.001)))
  const trailStyle = {
    strokeDasharray: `${Math.max(0.01, trailLength)} ${length + 24}`,
    strokeDashoffset: trailLength - headDistance,
  }

  return (
    <div
      ref={rootRef}
      className="tb-root"
      data-density={density}
      data-free={free}
      data-step={step}
      data-seq={seq}
      data-moving={moving || undefined}
      data-paused={paused || undefined}
      role="region"
      aria-label="平面指挥画布，拖动空白平移，滚轮或双指缩放"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
    >
      <div
        className="tb-world"
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.scale})`,
          visibility: ready ? 'visible' : 'hidden',
        }}
      >
        <svg
          className="tb-links"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          fill="none"
          aria-hidden="true"
          style={{ '--tb-head-tip': `color-mix(in srgb, var(--tb-lane-${travel.tone}) 26%, white)` } as CSSProperties}
        >
          <defs>
            <linearGradient
              id="tb-trail-gradient"
              gradientUnits="userSpaceOnUse"
              x1={gradientStart.x} y1={gradientStart.y} x2={headPoint.x} y2={headPoint.y}
            >
              <stop offset="0" style={{ stopColor: `var(--tb-lane-${travel.tone})`, stopOpacity: 0 }} />
              <stop offset="0.5" style={{ stopColor: `var(--tb-lane-${travel.tone})`, stopOpacity: 0.82 }} />
              <stop offset="1" style={{ stopColor: 'var(--tb-head-tip)', stopOpacity: 1 }} />
            </linearGradient>
          </defs>
          {edges.map((edge) => {
            const state = edgeState(edge, step, progress)
            const tone = step === FEEDBACK_STEP && edge.key === 'writer-reviewer' ? 'amber' : edge.lane
            return (
              <g
                key={edge.key}
                className="tb-edge"
                data-edge={edge.key}
                data-state={state}
                style={{ '--tb-edge': `var(--tb-lane-${tone})` } as CSSProperties}
              >
                <path className="tb-edge-base" d={edgePath(edge.p)} />
                {reduced && (
                  <polygon
                    className="tb-edge-arrow"
                    points={travel.edge.key === edge.key ? arrowPoints(travel.p) : arrowPoints(edge.p)}
                  />
                )}
              </g>
            )
          })}
          {edges.map((edge) => {
            const state = edgeState(edge, step, progress)
            const tone = step === FEEDBACK_STEP && edge.key === 'writer-reviewer' ? 'amber' : edge.lane
            const q = edge.p
            return (
              <g
                key={`ports-${edge.key}`}
                className={`tb-ports tb-ports--${state}`}
                data-ports={edge.key}
                style={{ '--tb-edge': `var(--tb-lane-${tone})` } as CSSProperties}
              >
                <circle className="tb-port tb-port--from" cx={q[0]} cy={q[1]} r={4.2} />
                <circle className="tb-port tb-port--to" cx={q[6]} cy={q[7]} r={4.2} />
              </g>
            )
          })}
          {!reduced && progress > 0.002 && progress < 1 && (
            <g
              className="tb-transit"
              style={{ '--tb-head': `var(--tb-lane-${travel.tone})` } as CSSProperties}
            >
              <path className="tb-trail-glow" d={edgePath(travel.p)} style={trailStyle} />
              <path className="tb-trail-core" d={edgePath(travel.p)} style={trailStyle} />
              <circle className="tb-head-halo" cx={headPoint.x} cy={headPoint.y} r={13} />
              <circle className="tb-head" cx={headPoint.x} cy={headPoint.y} r={4.6} />
            </g>
          )}
          {!reduced && arrived && (
            <circle
              key={`arrival-${step}-${seq}`}
              className="tb-arrival"
              cx={travel.p[6]}
              cy={travel.p[7]}
              r={6}
              style={{ stroke: `var(--tb-lane-${travel.tone})` }}
            />
          )}
        </svg>

        {members.map((member) => {
          const rect = layout.nodes[member.id]
          const shift = moves[member.id] ?? { x: 0, y: 0 }
          const id = member.id
          const active = motion.activeId === id
          const transferring = !arrived && current.from === id
          return (
            <div
              key={id}
              className="tb-slot"
              data-person={id}
              style={{
                left: rect.x + shift.x,
                top: rect.y + shift.y,
                width: rect.w,
                height: rect.h,
                '--tb-tone': `var(--tb-person-${id})`,
              } as CSSProperties}
            >
              {id === 'reviewer' ? (
                <ReviewPanel
                  member={member}
                  status={boardStatus(id, step, revised, progress)}
                  active={active}
                  files={received}
                  allFiles={REVIEW_FILES}
                  movingFile={!arrived && current.to === 'reviewer' ? current.file : undefined}
                  feedbackReady={step === FEEDBACK_STEP && arrived}
                  feedbackMoving={step === FEEDBACK_STEP && !arrived}
                  revised={revised}
                  density={density}
                  onInspect={() => inspect(id)}
                  onOpenFile={openFile}
                  onOpenReview={() => openFile('review')}
                  onOpenCopy={() => openFile('copy')}
                />
              ) : (
                <PersonPanel
                  member={member}
                  status={boardStatus(id, step, revised, progress)}
                  active={active}
                  transferring={transferring}
                  availableFiles={availableFiles(id, step)}
                  movingFile={!arrived && current.from === id ? current.file : undefined}
                  density={density}
                  onInspect={() => inspect(id)}
                  onOpenFile={openFile}
                />
              )}
            </div>
          )
        })}
      </div>

      {narrow && ready && (
        <nav className="tb-mobile-nav" aria-label="定位团队成员">
          {members.map((member) => (
            <button
              key={member.id}
              type="button"
              data-person={member.id}
              aria-pressed={focusedMember === member.id}
              aria-label={`定位到${member.role}${member.name}`}
              onClick={() => focusMember(member.id)}
            >
              <Avatar member={member} size={20} />
              <span>{member.name}</span>
            </button>
          ))}
        </nav>
      )}

      {ready && (
        <div className="tb-hud" role="toolbar" aria-label="画布工具">
          <button type="button" aria-label="缩小画布" onClick={() => zoomCenter(1 / 1.18)}>
            <Minus size={15} />
          </button>
          <span className="tb-hud__zoom" aria-label="当前缩放比例">{Math.round(view.scale * 100)}%</span>
          <button type="button" aria-label="放大画布" onClick={() => zoomCenter(1.18)}>
            <Plus size={15} />
          </button>
          <span className="tb-hud__sep" aria-hidden="true" />
          <button type="button" aria-label="适应画布" onClick={() => refit(true)}>
            <Scan size={15} />
            <span className="tb-hud__label">适应画布</span>
          </button>
          <button
            type="button"
            aria-label="自由布局"
            aria-pressed={free}
            onClick={() => setFree((value) => !value)}
          >
            <Move size={15} />
            <span className="tb-hud__label">自由布局</span>
          </button>
          {(free || hasMoves) && (
            <button type="button" className="tb-hud__reset" aria-label="恢复默认布局" onClick={resetLayout}>
              <RotateCcw size={15} />
              <span className="tb-hud__label">恢复默认</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
