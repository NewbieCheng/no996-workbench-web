/**
 * Pure text composition for「指哪改」on visual results.
 *
 * A rectangle is only a location hint. This module never claims a screenshot,
 * binary mask or uploaded attachment, and it does not modify the original.
 */

export interface NormalizedRegionRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export interface VisualTargetDraftInput {
  readonly pageLabel: string
  readonly title: string
  readonly versionLabel: string
  readonly region: NormalizedRegionRect
}

function percent(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value * 100)))
}

/** Human-readable location in percentages; no storage or DOM dependency. */
export function visualRegionLocation(region: NormalizedRegionRect): string {
  const x = percent(region.x)
  const y = percent(region.y)
  const width = percent(region.x + region.width) - x
  const height = percent(region.y + region.height) - y
  return `左起 ${x}% · 上起 ${y}% · 宽 ${width}% · 高 ${height}%`
}

export function buildVisualTargetDraftText(input: VisualTargetDraftInput): string {
  const page = input.pageLabel.replace(/\s+/g, ' ').trim().slice(0, 24) || '创作'
  const title = input.title.replace(/\s+/g, ' ').trim().slice(0, 32) || '未命名作品'
  const version = input.versionLabel.replace(/\s+/g, ' ').trim().slice(0, 32) || '当前画面'
  return [
    `〔指哪改｜${page} · ${title}｜${version}｜${visualRegionLocation(input.region)}〕`,
    '请只修改这里：',
  ].join('\n')
}

export interface PointerRegion {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
}

/** Build a normalized rectangle from two corner points, rejecting a tiny tap. */
export function regionFromCorners(
  a: { readonly x: number; readonly y: number },
  b: { readonly x: number; readonly y: number },
  minimumExtent = 0.01,
): NormalizedRegionRect | null {
  if (![a.x, a.y, b.x, b.y, minimumExtent].every(Number.isFinite)) return null
  const stable = (value: number) => Math.round(value * 1_000_000) / 1_000_000
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  const width = Math.max(a.x, b.x) - x
  const height = Math.max(a.y, b.y) - y
  if (width < minimumExtent || height < minimumExtent) return null
  if (x < 0 || y < 0 || width <= 0 || height <= 0) return null
  if (x + width > 1.0000001 || y + height > 1.0000001) return null
  return {
    x: stable(x),
    y: stable(y),
    width: stable(Math.min(width, 1 - x)),
    height: stable(Math.min(height, 1 - y)),
  }
}
