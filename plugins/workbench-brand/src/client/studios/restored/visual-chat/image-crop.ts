/**
 * Local-only crop of a verified result image for「指哪改」preview/copy.
 *
 * A browser might not expose a public native-attachment route. This helper
 * therefore creates a PNG the user can inspect, copy or download; it does not
 * upload, send, modify the original or persist a data/blob URL.
 */
import { computeSafeCropBounds } from '../../../../../../../shared/studio-selection.ts'
import type { NormalizedRegionRect } from './target-draft.ts'

export interface LocalCropArtifact {
  readonly blob: Blob
  readonly width: number
  readonly height: number
  readonly left: number
  readonly top: number
}

export type LocalCropResult =
  | { readonly ok: true; readonly value: LocalCropArtifact }
  | { readonly ok: false; readonly reason: string }

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('已验证图片暂时无法解码'))
    image.src = src
  })
}

function toPng(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), 'image/png'))
}

export async function cropVerifiedImage(
  src: string,
  region: NormalizedRegionRect,
  declaredWidth: number,
  declaredHeight: number,
): Promise<LocalCropResult> {
  if (typeof document === 'undefined' || typeof Image === 'undefined' || typeof URL === 'undefined') {
    return { ok: false, reason: '当前环境不能生成局部预览' }
  }
    const bounds = computeSafeCropBounds(region, { width: declaredWidth, height: declaredHeight })
    if (!bounds.ok) return { ok: false, reason: bounds.error.message }
    try {
      const image = await loadImage(src)
    if (image.naturalWidth !== declaredWidth || image.naturalHeight !== declaredHeight) {
      return { ok: false, reason: '图片尺寸已变化，请重新选择区域' }
    }
    const { left, top, width, height } = bounds.value
    if (!Number.isInteger(left) || !Number.isInteger(top) || !Number.isInteger(width) || !Number.isInteger(height)) {
      return { ok: false, reason: '局部边界无效，请重新框选' }
    }
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) return { ok: false, reason: '当前环境不能生成局部预览' }
    context.drawImage(image, left, top, width, height, 0, 0, width, height)
    const blob = await toPng(canvas)
    if (!blob || blob.size === 0) return { ok: false, reason: '局部图未能导出，请重新选择' }
    return { ok: true, value: { blob, width, height, left, top } }
  } catch (error) {
    return {
      ok: false,
      reason: error instanceof Error && error.message.trim() ? error.message : '局部图未能导出，请重新选择',
    }
  }
}

export async function copyLocalCropPng(blob: Blob): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.write
      || typeof ClipboardItem === 'undefined') return false
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
    return true
  } catch {
    return false
  }
}

export function downloadLocalCrop(blob: Blob, filename: string): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined') return false
  let href = ''
  try {
    href = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = filename
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return true
  } catch {
    return false
  } finally {
    if (href) setTimeout(() => URL.revokeObjectURL(href), 10_000)
  }
}
