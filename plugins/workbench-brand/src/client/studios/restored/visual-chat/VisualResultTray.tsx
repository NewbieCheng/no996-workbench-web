/** Official verified-version and document-example trays; both are explicitly labelled. */
import { Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import { versionLabel, type DemoResult, type ViewableImage } from './visual-demo.ts'
import type { VisualPageKind } from './useOfficialImageSession.ts'

export function VisualResultTray(props: {
  readonly pageId: VisualPageKind
  readonly images: readonly ViewableImage[]
  readonly demoResults: readonly DemoResult[]
  readonly demoEnabled: boolean
  readonly selectedId: string | null
  readonly latestId: string | null
  readonly viewingReference: boolean
  readonly onSelect: (imageId: string, demoWorkId?: string) => void
  readonly onLatest: () => void
}) {
  const { pageId, images, demoResults, demoEnabled, selectedId, latestId, viewingReference, onSelect, onLatest } = props
  if (images.length === 0) return null
  return (
    <div className="vc-tray" data-vc-versions="">
      <div className="vc-trayHead">
        <span className="vc-trayTitle">{demoEnabled ? '文档示例图片（无生成回执）' : pageId === 'detail-page' ? '已核验画面（逐次保留）' : '已核验版本'}</span>
        <span className="vc-trayMeta">{images.length} 张{pageId === 'poster-remake' ? '' : ' · 可切换查看'}</span>
      </div>
      <div className="vc-versions" role="group" aria-label={demoEnabled ? '文档示例图片' : '已核验版本'}>
        {images.map((image, index) => {
          const demo = demoEnabled ? demoResults.find((item) => item.image.id === image.id) ?? null : null
          const label = demo ? `示例 ${index + 1}` : versionLabel(pageId, index)
          const active = !viewingReference && selectedId === image.id
          return (
            <Pressable
              key={image.id}
              type="button"
              className={`vc-versionBtn${active ? ' is-active' : ''}`}
              aria-pressed={active}
              data-vc-version={index + 1}
              {...(demo ? { 'data-demo-thumb': demo.asset.assetId } : { 'data-verified-thumb': image.id })}
              title={demo
                ? `${demo.work.title} · ${demo.asset.attemptLabel} · ${demo.asset.caption}`
                : `${label} · ${image.attachment.width}×${image.attachment.height}`}
              onClick={() => onSelect(image.id, demo?.work.workId)}
            >
              <img src={image.objectUrl} alt={`${label} 缩略图`} loading="lazy" />
              <span>{label}</span>
            </Pressable>
          )
        })}
      </div>
      {selectedId && latestId && selectedId !== latestId && !viewingReference ? (
        <Pressable type="button" className="vc-linkBtn" data-vc-action="latest" onClick={onLatest}>
          {demoEnabled ? '查看最后一张示例' : '回到最新一版'}
        </Pressable>
      ) : null}
    </div>
  )
}
