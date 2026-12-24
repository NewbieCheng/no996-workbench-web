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
  readonly onUpdate: (id: string, patch: Partial<RestoredLiveSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredLiveSegment) => void
  readonly onOpenPrompter: () => void
}

/** Selection, checklist ticks, pagination and preview timers stay in the entry. */
function useLiveWorkspaceState(segments: readonly RestoredLiveSegment[]) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [checklistPage, setChecklistPage] = useState(0)
  const [timelinePage, setTimelinePage] = useState(0)
  const previousLength = useRef(segments.length)

  useEffect(() => {
    if (segments.length > previousLength.current) {
      setActive(segments.length - 1)
    } else if (active > segments.length - 1) {
      setActive(Math.max(0, segments.length - 1))
    }
    previousLength.current = segments.length
  }, [segments.length, active])

  useEffect(() => {
    if (!playing || !segments.length || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setTimeout(() => {
      setActive((prev) => {
        const next = prev + 1
        if (next >= segments.length) {
          setPlaying(false)
          return prev
        }
        return next
      })
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [playing, active, segments.length])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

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
        onPrevChapter={() => setActive((value) => Math.max(0, value - 1))}
        onNextChapter={() => setActive((value) => Math.min(segments.length - 1, value + 1))}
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
