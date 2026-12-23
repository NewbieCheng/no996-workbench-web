/**
 * Pure layout math for the restored page body, content-width handles and
 * resizable column divider. No React, DOM or host dependency.
 */

export const RESTORED_GUTTER_FALLBACK = 36
export const RESTORED_HANDLE_KEY_STEP = 16
export const DIVIDER_TRACK_PX = 12

/** Parse the CSS gutter token; invalid, zero or negative values use the fallback. */
export function parseRestoredGutter(raw: string): number {
  const parsed = Number.parseFloat(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : RESTORED_GUTTER_FALLBACK
}

export function availableRestoredBodyWidth(clientWidth: number, gutter: number): number {
  return Math.max(0, clientWidth - gutter * 2)
}

export function clampRestoredBodyWidth(requested: number, minWidth: number, available: number): number {
  const upper = Math.max(minWidth, available)
  return Math.round(Math.min(Math.max(requested, minWidth), upper))
}

export function restoredBodyWidth(fillMode: boolean, pref: number, available: number, minWidth: number): number {
  return fillMode ? Math.max(minWidth, available) : clampRestoredBodyWidth(pref, minWidth, available)
}

/** Maximum preview column width left by the divider track and main column. */
export function computePreviewMax(
  parentWidth: number,
  minMainWidth: number,
  maxPreviewWidth?: number,
  maxPreviewRatio?: number,
): number {
  const available = parentWidth - DIVIDER_TRACK_PX
  let max = Math.max(0, available - minMainWidth)
  if (maxPreviewWidth != null && maxPreviewWidth > 0) max = Math.min(max, maxPreviewWidth)
  if (maxPreviewRatio != null && maxPreviewRatio > 0 && maxPreviewRatio < 1) {
    max = Math.min(max, Math.floor(available * maxPreviewRatio))
  }
  return max
}

export interface DividerBounds {
  readonly min: number
  readonly max: number
}

export function computeDividerBounds(
  parentWidth: number,
  minWidth: number,
  minMainWidth: number,
  maxWidth?: number,
  maxPreviewRatio?: number,
): DividerBounds {
  const max = computePreviewMax(parentWidth, minMainWidth, maxWidth, maxPreviewRatio)
  return { min: max >= minWidth ? minWidth : 0, max: Math.max(0, max) }
}

export function clampDividerWidth(
  requested: number,
  parentWidth: number,
  minWidth: number,
  minMainWidth: number,
  maxWidth?: number,
  maxPreviewRatio?: number,
): number {
  const max = computePreviewMax(parentWidth, minMainWidth, maxWidth, maxPreviewRatio)
  const effectiveMax = Math.max(0, max)
  const effectiveMin = effectiveMax >= minWidth ? minWidth : 0
  return Math.round(Math.min(effectiveMax, Math.max(effectiveMin, requested)))
}

export function resolveDividerDefaultWidth(parentWidth: number, defaultWidth: number, defaultRatio?: number): number {
  if (defaultRatio != null && defaultRatio > 0 && defaultRatio < 1) {
    return Math.round((parentWidth - DIVIDER_TRACK_PX) * defaultRatio)
  }
  return defaultWidth
}

/** Keyboard target for the body content-width handles; `null` means ignore the key. */
export function widthHandleKeyTarget(
  key: string,
  side: 'left' | 'right',
  value: number,
  min: number,
  max: number,
  step = RESTORED_HANDLE_KEY_STEP,
): number | null {
  let next: number | null = null
  if (key === 'ArrowLeft') next = value + (side === 'right' ? -step : step)
  if (key === 'ArrowRight') next = value + (side === 'right' ? step : -step)
  if (key === 'Home') next = min
  if (key === 'End') next = max
  return next
}

/** Keyboard target for the column divider; `null` means ignore the key. */
export function dividerKeyTarget(
  key: string,
  width: number,
  min: number,
  max: number,
  invert: boolean,
  step: number,
): number | null {
  if (key === 'Home') return min
  if (key === 'End') return max
  let delta = 0
  if (key === 'ArrowLeft') delta = invert ? step : -step
  if (key === 'ArrowRight') delta = invert ? -step : step
  if (!delta) return null
  return width + delta
}
