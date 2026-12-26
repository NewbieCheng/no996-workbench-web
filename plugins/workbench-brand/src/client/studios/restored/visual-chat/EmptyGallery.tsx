/**
 * Editorial empty gallery: honest copy on the left, an abstract wireframe on
 * a matte easel on the right. Pure presentation; it never renders a sample
 * image, fake result or progress bar. All state text is supplied from real
 * session state by the caller.
 */
import type { VisualPageKind } from './useOfficialImageSession.ts'
import { StageSketch, type StageSketchMode } from './StageSketch.tsx'

export interface EmptyGalleryProps {
  readonly pageId: VisualPageKind
  readonly mode: StageSketchMode
  readonly kicker: string
  readonly title: string
  readonly desc: string
  readonly caption: string
  readonly heldCount?: number
  readonly heldMessage?: string
  readonly dataGate?: 'confirm' | 'reference'
  readonly waiting?: boolean
  readonly emptyKind?: 'no-session' | 'no-image'
  readonly live?: boolean
}

export function EmptyGallery({
  pageId,
  mode,
  kicker,
  title,
  desc,
  caption,
  heldCount,
  heldMessage,
  dataGate,
  waiting,
  emptyKind,
  live,
}: EmptyGalleryProps) {
  return (
    <div
      className="vc-empty"
      role="status"
      aria-live={live ? 'polite' : undefined}
      data-vc-gate={dataGate}
      data-vc-waiting={waiting ? 'running' : undefined}
      data-vc-empty={emptyKind}
    >
      <div className="vc-emptyCopy">
        <span className="vc-emptyKicker">{kicker}</span>
        <p className="vc-emptyTitle">{title}</p>
        <p className="vc-emptyDesc">{desc}</p>
        {heldCount && heldCount > 0 && heldMessage ? (
          <p className="vc-message is-warning">{heldMessage}</p>
        ) : null}
      </div>
      <div className="vc-easel" aria-hidden="true">
        <StageSketch pageId={pageId} mode={mode} />
        <span className="vc-easelCaption">{caption}</span>
      </div>
    </div>
  )
}
