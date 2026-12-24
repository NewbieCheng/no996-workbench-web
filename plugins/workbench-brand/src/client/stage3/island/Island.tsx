import { useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { lightingForMode } from './daylight'
import { mapMembersToSeats, resolveSelectedSeat, type IslandMember } from './seating'
import { mountStage } from './stage'
import './island.css'

export { ISLAND_POSE_IDS, ISLAND_POSE_LABELS, ISLAND_SEAT_COUNT, ISLAND_SEATS, mapMembersToSeats, resolveSelectedSeat } from './seating'
export type { IslandMember, IslandOverflowEntry, IslandOverflowReason, IslandPlacedMember, IslandSeat, IslandSeating, MapMembersOptions } from './seating'
export { visibleSeatIndexSet, visibleSeats } from './runtime'
export type {
  HiddenSeat, HiddenSeatReason, IgnoredTask, IgnoredTaskReason, IslandActivityInput, IslandBindingInput,
  IslandMemberIdentityInput, IslandReworkActivity, IslandSeatRoleInput, IslandTaskInput, IslandWorkSnapshot,
  SeatVisibilityState, VisibleSeat, VisibleSeatsInput, VisibleSeatsResult,
} from './runtime'

const shortRoles: Record<string, string> = { product: '营销策划', reviewer: '合规审核' }
const fallbackColor = '#d5682c'

export interface IslandTransfer {
  from: string
  to: string
  seq: number
}

export interface IslandControls {
  zoom: (direction: number) => void
  reset: () => void
}

export interface IslandProps {
  /** Team members. Bind seats explicitly with `posesIndex` / `stationIndex` (0..6). */
  members?: IslandMember[]
  /** Preferred display id; kept in sync by the host. */
  selectedId?: string
  onSelectMember?: (id: string) => void
  /** First-version callback name, still accepted when `onSelectMember` is absent. */
  onSelect?: (id: string) => void
  /** Handoff event that drives the original enveloped-letter animation. */
  transfer?: IslandTransfer
  /** Notified when a valid transfer event is accepted (not animation completion). */
  onTransfer?: (transfer: IslandTransfer) => void
  /** Receives the original zoom/reset camera controls so the host can draw buttons. */
  controls?: MutableRefObject<IslandControls | null>
  /** Explicit daylight mode; defaults to plain daylight. `'auto'` follows the local clock. */
  daylight?: 'light' | 'dark' | 'auto'
  /** Overrides `daylight` when defined (`true` = night, `false` = day). */
  isNight?: boolean
  className?: string
  /** Gentle orbital showcase rotation; pauses automatically when user drags. */
  autoRotate?: boolean
  /**
   * Legacy ordered-roster filling for members without a seat index. Default
   * false keeps unbound members out of seats and lists them in overflowIds.
   */
  sequential?: boolean
}

function memberPresentation(member: IslandMember) {
  const name = member.name ?? member.id
  const role = shortRoles[member.id] ?? member.role
  const text = member.label ?? (role ? `${role}·${name}` : name)
  const ariaLabel = [member.label ? undefined : name, member.role, member.task]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join('，') || text
  return { text, ariaLabel, color: member.color ?? fallbackColor }
}

export function Island({
  members,
  selectedId,
  onSelectMember,
  onSelect,
  transfer,
  onTransfer,
  controls,
  daylight,
  isNight,
  className,
  autoRotate = false,
  sequential = false,
}: IslandProps) {
  const root = useRef<HTMLDivElement>(null)
  const fallback = useRef<HTMLDivElement>(null)
  const packet = useRef<HTMLSpanElement>(null)
  const stage = useRef<ReturnType<typeof mountStage> | null>(null)
  const lastTransferSeq = useRef<number | null>(null)
  const [staticMode, setStaticMode] = useState(false)
  const onTransferRef = useRef(onTransfer)
  onTransferRef.current = onTransfer

  const seating = useMemo(() => mapMembersToSeats(members, { sequential }), [members, sequential])
  const visibleIndexes = useMemo(() => seating.placed.map(entry => entry.index), [seating])
  const lighting = useMemo(() => lightingForMode(daylight, isNight), [daylight, isNight])
  const selected = resolveSelectedSeat(seating, selectedId)
  const from = transfer ? (seating.seatIndexById[transfer.from] ?? -1) : -1
  const to = transfer ? (seating.seatIndexById[transfer.to] ?? -1) : -1
  const transferVisible = Boolean(transfer && from >= 0 && to >= 0)
  const handleSelect = onSelectMember ?? onSelect

  useLayoutEffect(() => {
    let mounted = true
    const world = mountStage(root.current!, fallback.current!, packet.current!, {
      onStaticChange: (isStatic) => { if (mounted) setStaticMode(isStatic) },
    })
    stage.current = world
    if (controls) controls.current = { zoom: world.zoom, reset: world.reset }
    return () => {
      mounted = false
      if (controls) controls.current = null
      stage.current = null
      world.dispose()
    }
  }, [controls])
  useLayoutEffect(() => { stage.current?.setDaylight(lighting) }, [controls, lighting])
  useLayoutEffect(() => { stage.current?.setVisibleSeats(visibleIndexes) }, [controls, visibleIndexes])
  useLayoutEffect(() => { stage.current?.select(selected) }, [controls, selected, visibleIndexes])
  useLayoutEffect(() => { stage.current?.setAutoRotate(autoRotate) }, [controls, autoRotate])
  useLayoutEffect(() => {
    if (transferVisible && !staticMode) stage.current?.send(from, to)
    else stage.current?.cancelTransfer()
    if (transfer && transferVisible && !staticMode && stage.current?.isStatic() !== true && lastTransferSeq.current !== transfer.seq) {
      lastTransferSeq.current = transfer.seq
      onTransferRef.current?.(transfer)
    }
  }, [controls, from, to, transfer?.seq, transferVisible, staticMode])

  return (
    <div ref={root} className={className ? `home-island ${className}` : 'home-island'} role="group" aria-label="团队海岛，拖动旋转，滚轮或双指缩放">
      <svg className="home-island__sky" aria-hidden="true" width="100%" height="100%">
        <defs>
          <pattern id="isle-stars" width="339" height="201" patternUnits="userSpaceOnUse">
            <path fill="#fff2c2" d="M85 40h2v3h3v2h-3v3h-2v-3h-3v-2h3zM254 159h2v2h2v2h-2v2h-2v-2h-2v-2h2z" />
            <path fill="#d6eaff" d="M20 95h2v2h-2zM195 11h2v2h-2zM147 146h3v3h-3zM288 68h2v2h-2zM64 181h2v2h-2z" />
            <path fill="#97c1fe" d="M48 22h2v2h-2zM226 90h2v2h-2zM313 131h2v2h-2zM173 71h2v2h-2zM104 102h2v2h-2z" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#isle-stars)" />
      </svg>
      <svg className="home-island__sun" viewBox="0 0 14 14" aria-hidden="true" shapeRendering="crispEdges">
        <path fill="#ffaf49" d="M4 0h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z" />
        <path fill="#ffe395" d="M4 0h6v1h2v1h1v2h1v5h-2v1h-2v1H4v-1H2V9H0V4h1V2h1V1h2z" />
        <path fill="#fff2bf" d="M4 1h5v1H4v1H3v2H2V3h1V2h1z" />
      </svg>
      <svg className="home-island__moon" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
        <path fill="#fff6cf" d="M6 0h2v1H6v2H5v4h1v2h2v1h2v1h4v-1h2v2h-1v1h-1v1h-2v1h-2v1H6v-1H4v-1H3v-1H2v-1H1v-2H0V6h1V4h1V3h1V2h1V1h2z" />
        <path fill="#efcd92" d="M2 11h2v2h2v1h6v1h-2v1H6v-1H4v-1H3v-1H2z" />
      </svg>
      <div ref={fallback} className="home-island__still" hidden>
        <img alt="" draggable={false} />
        <img alt="" draggable={false} />
      </div>
      {seating.seats.map(seat => {
        const member = seat.member
        // Empty seats render no name tag, hit area, selection target or tab stop.
        if (member === null) return null
        const { text, ariaLabel, color } = memberPresentation(member)
        return (
          <Pressable key={`seat-${seat.index}`} className="home-island__tag"
            data-seat-index={seat.index} data-seat-id={seat.id} data-member-id={member.id}
            data-status={member.status ?? ''} data-work={Array.isArray(member.taskIds) ? (member.taskIds as string[]).join(',') : ''}
            aria-label={ariaLabel}
            aria-pressed={seat.index === selected}
            onClick={() => handleSelect?.(member.id)}>
            <i style={{ backgroundColor: color }} />{text}
          </Pressable>
        )
      })}
      <span ref={packet} hidden aria-hidden="true" className="home-island__letter">
        <svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="1" y="1" width="24" height="18" rx="3" fill="white" />
          <path d="M2 3l11 8L24 3" />
        </svg>
      </span>
      {staticMode ? (
        <div className="home-island__staticNote" role="status" data-island-static="true">
          静态降级 · 当前无 WebGL：场景不含人物，仅显示真实在岗成员，不播放交接动画
        </div>
      ) : null}
    </div>
  )
}

export default Island
