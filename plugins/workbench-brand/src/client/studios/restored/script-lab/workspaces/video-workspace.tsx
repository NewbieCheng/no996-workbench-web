/**
 * 视频脚本工作区容器：竖屏预览播放、口播稿/分镜表切换与受控展示组合。
 *
 * 预览选中段落、自动轮播计时与清理都留在本容器内；展示组件仍为 views/ 下的受控视图。
 */
import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { RestoredColumnDivider } from '../../shared/restored.tsx'
import { Icon } from '../icons.tsx'
import type { RestoredVideoSegment } from '../types.ts'
import { VideoPhonePreview, VideoScriptRead, VideoStoryboard } from '../views/video-workspace.tsx'

/* ------------------------------------------------------------------ */
/* Video workspace: sticky phone + storyboard + process panel          */
/* ------------------------------------------------------------------ */

interface VideoWorkspaceProps {
  readonly tab: 'script' | 'storyboard'
  readonly product: string
  readonly segments: readonly RestoredVideoSegment[]
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly phonePreviewOpen: boolean
  readonly onTogglePhonePreview: () => void
  readonly onAdd: () => void
  readonly onRemove: (id: string) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredVideoSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredVideoSegment) => void
}

/** Local preview selection and autoplay timers stay in the page entry. */
function useVideoWorkspaceState(segments: readonly RestoredVideoSegment[]) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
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
    if (!playing || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setInterval(() => {
      setActive((prev) => {
        const next = prev + 1
        if (next >= segments.length) {
          setPlaying(false)
          return prev
        }
        return next
      })
    }, 2300)
    return () => window.clearInterval(timer)
  }, [playing, segments.length])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

  return { active, setActive, playing, setPlaying }
}

export function VideoWorkspaceView({
  tab,
  product,
  segments,
  editedIds,
  rewriteAvailable,
  running,
  phonePreviewOpen,
  onTogglePhonePreview,
  onAdd,
  onRemove,
  onUpdate,
  onCopy,
  onAlternate,
}: VideoWorkspaceProps) {
  const { active, setActive, playing, setPlaying } = useVideoWorkspaceState(segments)
  const readView = (
    <VideoScriptRead
      product={product}
      segments={segments}
      active={active}
      editedIds={editedIds}
      rewriteAvailable={rewriteAvailable}
      running={running}
      onSelect={setActive}
      onUpdate={onUpdate}
      onAdd={onAdd}
      onCopy={onCopy}
      onAlternate={onAlternate}
      onRemove={onRemove}
    />
  )
  return (
    <div className={`slr-video-view${tab === 'script' && !phonePreviewOpen ? ' slr-video-view--script-only' : ''}`}>
      {tab === 'script' ? (
        <>
          <div className="slr-video-view__bar">
            <span className="slr-video-view__bar-label">当前口播稿</span>
            <Button
              className="slr-btn slr-btn--sm"
              aria-expanded={phonePreviewOpen}
              title={phonePreviewOpen ? '收起竖屏手机预览，专注编辑口播稿' : '按当前分镜口播展开竖屏手机预览'}
              onClick={onTogglePhonePreview}
            >
              <Icon name="clapper" size={13} />
              {phonePreviewOpen ? '收起手机预览' : '手机预览'}
            </Button>
          </div>
          {phonePreviewOpen ? (
            <div className="slr-vid">
              <VideoPhonePreview
                segments={segments}
                active={active}
                playing={playing}
                onSelectSegment={(index) => {
                  setPlaying(false)
                  setActive(index)
                }}
                onTogglePlay={() => {
                  if (segments.length < 2) return
                  if (!playing) setActive(0)
                  setPlaying((prev) => !prev)
                }}
              />

              <RestoredColumnDivider
                className="slr-vid-divider"
                label="调整视频预览与口播稿宽度"
                previewSelector=".slr-phone-wrap"
                widthVariable="--slr-preview-width"
                defaultWidth={264}
                minWidth={220}
                minMainWidth={360}
                maxPreviewRatio={0.42}
              />

              {readView}
            </div>
          ) : (
            readView
          )}
        </>
      ) : (
        <VideoStoryboard
          product={product}
          segments={segments}
          active={active}
          rewriteAvailable={rewriteAvailable}
          running={running}
          onSelect={setActive}
          onUpdate={onUpdate}
          onAdd={onAdd}
          onCopy={onCopy}
          onAlternate={onAlternate}
          onRemove={onRemove}
        />
      )}
    </div>
  )
}
