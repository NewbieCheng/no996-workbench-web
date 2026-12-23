/**
 * Pure static configuration and basic logic for the shared restored controls:
 * class composition, option-index navigation and dropdown menu placement.
 * No React, DOM or host dependency.
 */

export const RESTORED_SELECT_MENU_MIN_WIDTH = 168
export const RESTORED_SELECT_MENU_EDGE = 8
export const RESTORED_SELECT_MENU_MIN_HEIGHT = 120
export const RESTORED_SELECT_MENU_MAX_HEIGHT = 268
export const RESTORED_SELECT_MENU_GAP = 6
export const RESTORED_SELECT_FLIP_THRESHOLD = 200

export type RestoredSelectVariant = 'topbar' | 'field' | 'inline'
export type RestoredButtonVariant = 'default' | 'primary'

export interface RestoredSelectOptionLike {
  readonly value?: string
  readonly disabled?: boolean
}

export interface RestoredSelectAnchor {
  readonly top: number
  readonly bottom: number
  readonly left: number
  readonly width: number
}

export interface RestoredSelectPlacement {
  readonly left: number
  readonly width: number
  readonly maxHeight: number
  readonly top: number | 'auto'
  readonly bottom: number | 'auto'
}

export function restoredTopbarButtonClass(variant: RestoredButtonVariant, className = ''): string {
  return `no996-restored__topbarBtn${
    variant === 'primary' ? ' no996-restored__topbarBtn--primary' : ''
  }${className ? ` ${className}` : ''}`
}

export function restoredTopbarBindClass(active: boolean, className = ''): string {
  return `no996-restored__topbarBind${active ? ' is-on' : ''}${className ? ` ${className}` : ''}`
}

export function restoredTopbarStatusClass(className = ''): string {
  return `no996-restored__topbarStatus${className ? ` ${className}` : ''}`
}

export function restoredSelectRootClass(
  variant: RestoredSelectVariant,
  open: boolean,
  disabled: boolean,
  className = '',
): string {
  return `no996-restored-select no996-restored-select--${variant}${open ? ' is-open' : ''}${
    disabled ? ' is-disabled' : ''
  }${className ? ` ${className}` : ''}`
}

/** Indices that can receive keyboard/mouse activation. */
export function enabledOptionIndexes(options: readonly RestoredSelectOptionLike[]): number[] {
  return options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0)
}

export function selectedOptionIndex(options: readonly RestoredSelectOptionLike[], value: string): number {
  return options.findIndex((option) => option.value === value)
}

/** Initial active index while the menu is closed (mirrors the original state init). */
export function initialActiveOptionIndex(options: readonly RestoredSelectOptionLike[], value: string): number {
  const selectedIndex = selectedOptionIndex(options, value)
  return selectedIndex >= 0 ? selectedIndex : -1
}

/** Active index right after opening the menu. */
export function openMenuActiveOptionIndex(options: readonly RestoredSelectOptionLike[], value: string): number {
  const selectedIndex = selectedOptionIndex(options, value)
  if (selectedIndex >= 0 && !options[selectedIndex]?.disabled) return selectedIndex
  return enabledOptionIndexes(options)[0] ?? -1
}

export function moveActiveOptionIndex(
  enabledIndexes: readonly number[],
  activeIndex: number,
  step: 1 | -1,
): number {
  if (enabledIndexes.length === 0) return -1
  const currentPos = enabledIndexes.indexOf(activeIndex)
  const nextPos =
    currentPos < 0
      ? step > 0
        ? 0
        : enabledIndexes.length - 1
      : (currentPos + step + enabledIndexes.length) % enabledIndexes.length
  return enabledIndexes[nextPos] ?? -1
}

export function edgeActiveOptionIndex(enabledIndexes: readonly number[], edge: 'first' | 'last'): number | null {
  const next = edge === 'first' ? enabledIndexes[0] : enabledIndexes[enabledIndexes.length - 1]
  return next != null ? next : null
}

/**
 * Fixed-position menu placement in viewport coordinates. Mirrors the original
 * inline menu math: clamp the width/left into the viewport, then flip upward
 * when there is little room below and more room above.
 */
export function computeSelectMenuPlacement(
  anchor: RestoredSelectAnchor,
  viewportWidth: number,
  viewportHeight: number,
): RestoredSelectPlacement {
  const width = Math.min(
    Math.max(anchor.width, RESTORED_SELECT_MENU_MIN_WIDTH),
    viewportWidth - RESTORED_SELECT_MENU_EDGE * 2,
  )
  const left = Math.max(
    RESTORED_SELECT_MENU_EDGE,
    Math.min(anchor.left, viewportWidth - width - RESTORED_SELECT_MENU_EDGE),
  )
  const below = viewportHeight - anchor.bottom - RESTORED_SELECT_MENU_EDGE
  const above = anchor.top - RESTORED_SELECT_MENU_EDGE
  const openUp = below < RESTORED_SELECT_FLIP_THRESHOLD && above > below
  const maxHeight = Math.max(
    RESTORED_SELECT_MENU_MIN_HEIGHT,
    Math.min(RESTORED_SELECT_MENU_MAX_HEIGHT, openUp ? above : below),
  )
  return {
    left,
    width,
    maxHeight,
    top: openUp ? 'auto' : Math.round(anchor.bottom + RESTORED_SELECT_MENU_GAP),
    bottom: openUp ? Math.round(viewportHeight - anchor.top + RESTORED_SELECT_MENU_GAP) : 'auto',
  }
}
