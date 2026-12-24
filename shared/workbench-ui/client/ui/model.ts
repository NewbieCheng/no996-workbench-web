/**
 * Pure class-name and geometry mappings for workbench-ui.
 *
 * No React, DOM or host dependency: every helper takes plain option lists or
 * measured rectangles, so behavior can be unit tested without a browser.
 */
import {
  MENU_FLIP_THRESHOLD,
  POPUP_EDGE_GAP,
  POPUP_MAX_HEIGHT,
  POPUP_MIN_HEIGHT,
  POPUP_OFFSET,
  POPUP_WIDTH_GAP,
  SELECT_FLIP_THRESHOLD,
  SKELETON_ROW_BASE_WIDTH,
  SKELETON_ROW_MIN_WIDTH,
  SKELETON_ROW_STEP,
} from './config.ts'
import type { SelectOption, Tone, WbButtonSize, WbButtonTone, WbButtonVariant } from './config.ts'

export type PopupRect = { left: number; right: number; top: number; bottom: number; width: number }
export type PopupViewport = { width: number; height: number }
export type PopupStyle = { left: number; width: number; maxHeight: number; top: number | 'auto'; bottom: number | 'auto' }

export type WbBannerTone = 'info' | 'ok' | 'warn' | 'error'

/* -------------------------------- class maps ------------------------------- */

export function buttonClassName(input: {
  variant: WbButtonVariant
  tone?: WbButtonTone
  size: WbButtonSize
  iconOnly: boolean
  className?: string
}): string {
  return [
    'wb-btn',
    `wb-btn--${input.variant}`,
    input.tone === 'danger' ? 'wb-btn--danger' : '',
    input.size === 'md' ? '' : `wb-btn--${input.size}`,
    input.iconOnly ? 'wb-btn--icon' : '',
    input.className ?? '',
  ].filter(Boolean).join(' ')
}

export function chipClassName(tone: Tone, className = ''): string {
  const toneClass = tone === 'neutral' ? '' : `wb-chip--${tone}`
  return `wb-chip ${toneClass} ${className}`.trim()
}

export function bannerClassName(tone: WbBannerTone, className = ''): string {
  return `wb-banner wb-banner--${tone} ${className}`.trim()
}

export function segmentedClassName(size: 'md' | 'sm', className = ''): string {
  return `wb-seg ${size === 'sm' ? 'wb-seg--sm' : ''} ${className}`.trim()
}

export function segmentedVariantClassName(input: {
  appearance?: 'default' | 'toolbar'
  mode?: 'tabs' | 'toggle'
  wrap?: boolean
}): string {
  return [
    input.appearance === 'toolbar' ? 'wb-seg--toolbar' : '',
    input.mode === 'toggle' ? 'wb-seg--toggle' : '',
    input.wrap ? 'wb-seg--wrap' : '',
  ].filter(Boolean).join(' ')
}

export function segmentedItemClassName(active: boolean): string {
  return `wb-seg__item ${active ? 'is-active' : ''}`.trim()
}

/* ------------------------------ popup placement ---------------------------- */

function verticalPlacement(
  rect: PopupRect,
  viewport: PopupViewport,
  flipThreshold: number,
): Pick<PopupStyle, 'maxHeight' | 'top' | 'bottom'> {
  const spaceBelow = viewport.height - rect.bottom - POPUP_EDGE_GAP
  const spaceAbove = rect.top - POPUP_EDGE_GAP
  const openUp = spaceBelow < flipThreshold && spaceAbove > spaceBelow
  const maxHeight = Math.max(POPUP_MIN_HEIGHT, Math.min(POPUP_MAX_HEIGHT, openUp ? spaceAbove : spaceBelow))
  return openUp
    ? { maxHeight, top: 'auto', bottom: viewport.height - rect.top + POPUP_OFFSET }
    : { maxHeight, top: rect.bottom + POPUP_OFFSET, bottom: 'auto' }
}

function clampPopupLeft(desired: number, width: number, viewportWidth: number): number {
  return Math.max(POPUP_EDGE_GAP, Math.min(desired, Math.max(POPUP_EDGE_GAP, viewportWidth - width - POPUP_EDGE_GAP)))
}

export function selectMenuStyle(
  rect: PopupRect,
  viewport: PopupViewport,
  options: { align: 'start' | 'end'; minWidth: number },
): PopupStyle {
  const resolvedWidth = Math.min(Math.max(rect.width, options.minWidth), viewport.width - POPUP_WIDTH_GAP)
  const desiredLeft = options.align === 'end' ? rect.right - resolvedWidth : rect.left
  return {
    left: clampPopupLeft(desiredLeft, resolvedWidth, viewport.width),
    width: resolvedWidth,
    ...verticalPlacement(rect, viewport, SELECT_FLIP_THRESHOLD),
  }
}

export function menuPopupStyle(
  rect: PopupRect,
  viewport: PopupViewport,
  options: { align: 'start' | 'end'; menuWidth: number },
): PopupStyle {
  const width = Math.min(options.menuWidth, viewport.width - POPUP_WIDTH_GAP)
  const desiredLeft = options.align === 'end' ? rect.right - width : rect.left
  return {
    left: clampPopupLeft(desiredLeft, width, viewport.width),
    width,
    ...verticalPlacement(rect, viewport, MENU_FLIP_THRESHOLD),
  }
}

/* ------------------------------- select model ------------------------------ */

export function enabledOptionIndexes(options: readonly SelectOption[]): number[] {
  return options.map((option, index) => (option.disabled ? -1 : index)).filter((index) => index >= 0)
}

export function initialActiveOptionIndex(
  options: readonly SelectOption[],
  selectedIndex: number,
  enabledIndexes: readonly number[],
): number {
  if (selectedIndex >= 0 && !options[selectedIndex]?.disabled) return selectedIndex
  return enabledIndexes[0] ?? -1
}

export function moveActiveOptionIndex(
  enabledIndexes: readonly number[],
  activeIndex: number,
  step: 1 | -1,
): number | null {
  if (enabledIndexes.length === 0) return null
  const currentPos = enabledIndexes.indexOf(activeIndex)
  const nextPos = currentPos < 0
    ? (step > 0 ? 0 : enabledIndexes.length - 1)
    : (currentPos + step + enabledIndexes.length) % enabledIndexes.length
  return enabledIndexes[nextPos] ?? -1
}

export function nextTypeaheadQuery(prefix: string, key: string): string {
  return `${prefix}${key.toLowerCase()}`
}

export function matchTypeaheadOption(
  options: readonly SelectOption[],
  enabledIndexes: readonly number[],
  query: string,
): number | undefined {
  return enabledIndexes.find((index) => options[index]?.label.toLowerCase().startsWith(query) ?? false)
}

/* --------------------------------- skeleton -------------------------------- */

export type SkeletonShape = { width?: number | string; height?: number | string; radius?: number | string }
export type SkeletonInlineStyle = { width?: string; height?: string; borderRadius?: string }

export function cssDimension(value: number | string): string {
  return typeof value === 'number' ? `${value}px` : value
}

export function skeletonStyle(shape: SkeletonShape): SkeletonInlineStyle {
  const style: SkeletonInlineStyle = {}
  if (shape.width !== undefined) style.width = cssDimension(shape.width)
  if (shape.height !== undefined) style.height = cssDimension(shape.height)
  if (shape.radius !== undefined) style.borderRadius = cssDimension(shape.radius)
  return style
}

export function skeletonRowWidth(index: number, widths?: readonly number[]): string {
  return `${widths?.[index] ?? Math.max(SKELETON_ROW_MIN_WIDTH, SKELETON_ROW_BASE_WIDTH - index * SKELETON_ROW_STEP)}%`
}
