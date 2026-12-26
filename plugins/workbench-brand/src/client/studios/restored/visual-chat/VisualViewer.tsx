/**
 * Full-screen viewer for a single verified official image attachment.
 * Rendered through a portal; the mount wrapper re-establishes the page's
 * token scope (and wb-ui for the shared buttons) without taking layout space.
 */
import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Download } from 'lucide-react'
import { Button } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { formatImageBytes } from './receipts.ts'
import type { DisplayImage } from './useOfficialImageSession.ts'

type ViewableImage = Pick<DisplayImage, 'id' | 'objectUrl' | 'attachment'>

export interface ViewerState {
  readonly image: ViewableImage
  /** 文档示例图；没有官方回执，界面不得标成已核验原图。 */
  readonly demo?: boolean
  readonly label: string
  readonly tall: boolean
  readonly nameBase: string
  readonly version: number
}

export interface ImageViewerProps {
  readonly viewer: ViewerState
  readonly onClose: () => void
  readonly onDownload: (image: ViewableImage, nameBase: string, version: number) => void
}

export function ImageViewer({ viewer, onClose, onDownload }: ImageViewerProps) {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  if (typeof document === 'undefined') return null
  const { image, label, tall, nameBase, version } = viewer
  const alt = `${label}（${viewer.demo ? '文档示例图，无生成回执' : '已核验官方图片附件'}）`
  return createPortal(
    <div className="no996-restored wb-ui vc-viewerMount">
      <div
        className={`vc-viewer${tall ? ' is-tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={`全屏查看：${label}`}
        data-vc-viewer=""
        onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      >
        <div className="vc-viewerTop">
          <span className="vc-viewerTitle">{label}</span>
          <span className="vc-viewerMeta">{image.attachment.width}×{image.attachment.height} · {formatImageBytes(image.attachment.bytes)}</span>
          <span className="vc-viewerActions">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              icon={<Download size={13} aria-hidden="true" />}
              onClick={() => { onDownload(image, nameBase, version) }}
            >
              {viewer.demo ? '下载示例图' : '下载原图'}
            </Button>
            <Button type="button" variant="secondary" size="sm" data-vc-viewer-close="" onClick={onClose}>关闭（Esc）</Button>
          </span>
        </div>
        <div className="vc-viewerScroll">
          <img
            className="vc-viewerImg"
            src={image.objectUrl}
            alt={alt}
            {...(viewer.demo ? { 'data-demo-image-full': image.id } : { 'data-verified-image-full': image.id })}
          />
        </div>
      </div>
    </div>,
    document.body,
  )
}
