/** Pure demo-gallery projection and the single image-download helper for visual studios. */
import type { DemoGallery, DemoGalleryAsset, DemoGalleryWork } from '../../../../../../../shared/demo-lingzhi.ts'
import type { DisplayImage } from './useOfficialImageSession.ts'
import { downloadFileName } from './receipts.ts'

export type ViewableImage = Pick<DisplayImage, 'id' | 'objectUrl' | 'attachment'>
  & { readonly turn?: number; readonly seq?: number }

export interface DemoResult {
  readonly image: ViewableImage
  readonly asset: DemoGalleryAsset
  readonly work: DemoGalleryWork
}

export function versionLabel(pageId: 'product-images' | 'posters' | 'poster-remake' | 'detail-page', index: number): string {
  if (pageId === 'detail-page') return `画面 ${index + 1}`
  if (pageId === 'poster-remake') return `结果 ${index + 1}`
  return `第 ${index + 1} 版`
}

export function downloadImageFile(image: ViewableImage, nameBase: string, version: number): boolean {
  if (typeof document === 'undefined') return false
  try {
    const anchor = document.createElement('a')
    anchor.href = image.objectUrl
    anchor.download = downloadFileName(nameBase, version, image.attachment.mediaType)
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return true
  } catch {
    return false
  }
}

export function buildDemoResults(demo: DemoGallery | undefined): readonly DemoResult[] {
  return (demo?.works ?? []).flatMap((work) => work.assets.map((asset) => ({
    image: {
      id: asset.assetId,
      objectUrl: asset.url,
      attachment: {
        width: asset.width,
        height: asset.height,
        bytes: asset.bytes,
        mediaType: asset.mediaType,
        attachmentId: asset.assetId,
      },
    },
    asset,
    work,
  })))
}

export function demoModeAvailable(input: {
  readonly gateRequired: boolean
  readonly sessionId: string | null
  readonly running: boolean
  readonly restoring: boolean
  readonly hasOfficialImages: boolean
}, results: readonly DemoResult[]): boolean {
  return results.length > 0 && !input.gateRequired && !input.sessionId && !input.running
    && !input.restoring && !input.hasOfficialImages
}

export function chooseDemo(
  demo: DemoGallery | undefined,
  results: readonly DemoResult[],
  selectedResultId: string | null,
  focusWorkId: string,
): { readonly work: DemoGalleryWork | null; readonly shown: DemoResult | null } {
  const work = demo?.works.find((item) => item.workId === focusWorkId) ?? demo?.works[0] ?? null
  const shown = results.find((item) => item.image.id === selectedResultId)
    ?? results.find((item) => item.work.workId === work?.workId)
    ?? results[0] ?? null
  return { work, shown }
}

export function demoIdentityKey(demo: DemoGallery | undefined): string {
  return demo
    ? `${demo.datasetVersion}:${demo.works.map((work) => `${work.workId}=${work.assets.map((asset) => asset.assetId).join(',')}`).join('|')}`
    : ''
}

export function firstDemoAssetId(demo: DemoGallery | undefined, workId: string): string | null {
  return demo?.works.find((work) => work.workId === workId)?.assets[0]?.assetId ?? null
}
