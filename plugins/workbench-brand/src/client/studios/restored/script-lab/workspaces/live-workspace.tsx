/**
 * 直播脚本工作区容器：时间轴分页、提词面板与控场清单的三栏控制室。
 *
 * 当前章节、清单勾选、分页与预览计时都留在本容器内；纯分页/清单规则来自 model.ts。
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  buildLiveChecklist,
  liveChecklistDone,
  paginateLiveChecklist,
  paginateLiveTimeline,
  timelinePageOfActive,
} from '../model.ts'
import type { RestoredLiveSegment } from '../types.ts'
import { LiveChecklistPanel, LivePrompterPanel, LiveTimelinePanel } from '../views/live-workspace.tsx'

interface LiveWorkspaceProps {
  readonly product: string
  readonly segments: readonly RestoredLiveSegment[]
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onAdd: () => void
  readonly onRemove: (id: string) => void
  readonly onMove: (id: string, direction: -1 | 1) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredLiveSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredLiveSegment) => void
  readonly onOpenPrompter: () => void
}

/** Selection, checklist ticks, pagination and preview timers stay in the entry. */
function useLiveWorkspaceState(segments: readonly RestoredLiveSegment[]) {
  const [activeId, setActiveId] = useState<string | null>(() => segments[0]?.id ?? null)
  const [playing, setPlaying] = useState(false)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [checklistPage, setChecklistPage] = useState(0)
  const [timelinePage, setTimelinePage] = useState(0)
  const previousRef = useRef({ ids: segments.map((segment) => segment.id), activeIndex: 0 })

  useEffect(() => {
    const previous = previousRef.current
    const ids = segments.map((segment) => segment.id)
    let nextId = activeId
    const newIds = ids.filter((id) => !previous.ids.includes(id))
    if (newIds.length > 0) {
      nextId = newIds[newIds.length - 1] ?? null
      setActiveId(nextId)
    } else if (!activeId || !ids.includes(activeId)) {
      nextId = ids.length ? ids[Math.min(previous.activeIndex, ids.length - 1)] ?? null : null
      setActiveId(nextId)
    }
    const nextIndex = nextId ? ids.indexOf(nextId) : -1
    previousRef.current = { ids, activeIndex: nextIndex >= 0 ? nextIndex : 0 }
  }, [segments, activeId])

  useEffect(() => {
    if (!playing || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setTimeout(() => {
      setActiveId((previousId) => {
        const index = segments.findIndex((segment) => segment.id === previousId)
        if (index < 0 || index >= segments.length - 1) {
          setPlaying(false)
          return previousId
        }
        return segments[index + 1]?.id ?? previousId
      })
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [playing, activeId, segments])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

  const active = activeId ? Math.max(0, segments.findIndex((segment) => segment.id === activeId)) : 0
  const setActive = (index: number) => setActiveId(segments[index]?.id ?? null)

  useEffect(() => {
    setTimelinePage(timelinePageOfActive(active))
  }, [active])

  return {
    active, setActive, playing, setPlaying, checked, setChecked,
    checklistPage, setChecklistPage, timelinePage, setTimelinePage,
  }
}

export function LiveWorkspaceView({
  product,
  segments,
  editedIds,
  rewriteAvailable,
  running,
  onAdd,
  onRemove,
  onMove,
  onUpdate,
  onCopy,
  onAlternate,
  onOpenPrompter,
}: LiveWorkspaceProps) {
  const {
    active, setActive, playing, setPlaying, checked, setChecked,
    checklistPage, setChecklistPage, timelinePage, setTimelinePage,
  } = useLiveWorkspaceState(segments)

  const checklist = useMemo(() => buildLiveChecklist(segments), [segments])
  const done = liveChecklistDone(checklist, checked)
  const checklistPager = paginateLiveChecklist(checklist, checklistPage)
  const checklistPageCount = checklistPager.pageCount
  const safeChecklistPage = checklistPager.page
  const checklistSlice = checklistPager.items
  const timelinePager = paginateLiveTimeline(segments, timelinePage)
  const timelinePageCount = timelinePager.pageCount
  const safeTimelinePage = timelinePager.page
  const timelineSlice = timelinePager.items

  return (
    <div className="slr-liv">
      <LiveTimelinePanel
        product={product}
        segments={segments}
        active={active}
        timelinePage={safeTimelinePage}
        timelinePageCount={timelinePageCount}
        timelineItems={timelineSlice}
        onAdd={onAdd}
        onSelect={setActive}
        onPageChange={setTimelinePage}
      />

      <LivePrompterPanel
        segments={segments}
        active={active}
        playing={playing}
        editedIds={editedIds}
        rewriteAvailable={rewriteAvailable}
        running={running}
        onPrevChapter={() => setActive(Math.max(0, active - 1))}
        onNextChapter={() => setActive(Math.min(segments.length - 1, active + 1))}
        onMove={onMove}
        onTogglePlay={() => {
          if (segments.length < 2) return
          if (!playing) setActive(0)
          setPlaying((prev) => !prev)
        }}
        onOpenPrompter={onOpenPrompter}
        onCopy={onCopy}
        onRemove={onRemove}
        onUpdate={onUpdate}
        onAlternate={onAlternate}
        onAdd={onAdd}
      />

      <LiveChecklistPanel
        checklist={checklist}
        done={done}
        page={safeChecklistPage}
        pageCount={checklistPageCount}
        items={checklistSlice}
        checked={checked}
        onCheckedChange={(key, value) => setChecked((prev) => ({ ...prev, [key]: value }))}
        onPageChange={setChecklistPage}
      />
    </div>
  )
}
