import { useLayoutEffect, useRef, type MutableRefObject } from 'react'
import { poses } from './characters'
import { useDaylight } from '../../../app/ThemeProvider'
import { mountStage } from './stage'
import './island.css'

const shortRoles: Record<string, string> = { product: '营销策划', reviewer: '合规审核' }

interface IslandProps {
  members: { id: string; name: string; role: string; task: string; color: string }[]
  selectedId?: string
  onSelect: (id: string) => void
  transfer?: { from: string; to: string; seq: number }
  controls: MutableRefObject<{ zoom: (direction: number) => void; reset: () => void } | null>
}

export default function Island({ members, selectedId, onSelect, transfer, controls }: IslandProps) {
  const root = useRef<HTMLDivElement>(null)
  const fallback = useRef<HTMLDivElement>(null)
  const packet = useRef<HTMLSpanElement>(null)
  const stage = useRef<ReturnType<typeof mountStage> | null>(null)
  const lighting = useDaylight()
  const selected = members.findIndex(m => m.id === selectedId)
  const from = members.findIndex(m => m.id === transfer?.from)
  const to = members.findIndex(m => m.id === transfer?.to)

  useLayoutEffect(() => {
    const world = mountStage(root.current!, fallback.current!, packet.current!)
    stage.current = world
    controls.current = { zoom: world.zoom, reset: world.reset }
    return () => {
      controls.current = null
      stage.current = null
      world.dispose()
    }
  }, [controls, members.length])
  useLayoutEffect(() => { stage.current?.setDaylight(lighting) }, [controls, members.length, lighting])
  useLayoutEffect(() => { stage.current?.select(selected) }, [controls, members.length, selected])
  useLayoutEffect(() => { stage.current?.send(from, to) }, [from, to, transfer?.seq])

  return (
    <div ref={root} className="home-island" role="group" aria-label="团队海岛，拖动旋转，滚轮或双指缩放">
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
      {members.slice(0, poses.length).map(member => (
        <button type="button" key={member.id} className="home-island__tag"
          aria-label={`${member.name}，${member.role}，${member.task}`}
          aria-pressed={member.id === selectedId} onClick={() => onSelect(member.id)}>
          <i style={{ backgroundColor: member.color }} />{shortRoles[member.id] ?? member.role}·{member.name}
        </button>
      ))}
      <span ref={packet} hidden aria-hidden="true" className="home-island__letter">
        <svg width="26" height="20" viewBox="0 0 26 20" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="1" y="1" width="24" height="18" rx="3" fill="white" />
          <path d="M2 3l11 8L24 3" />
        </svg>
      </span>
    </div>
  )
}
