/**
 * Shared workbench-ui configuration vocabulary.
 *
 * Pure types and numeric constants only: no React, DOM or host imports, so
 * pure mapping helpers and plugins can depend on this module freely.
 */

export type Tone = 'neutral' | 'accent' | 'ok' | 'warn' | 'danger'
export type DataAttrs = Record<string, string | number | boolean | undefined>

export type WbButtonVariant = 'primary' | 'secondary'
export type WbButtonTone = 'neutral' | 'danger'
export type WbButtonSize = 'md' | 'sm'

export type SelectOption = { value: string; label: string; disabled?: boolean }

/* ------------------------------ popup geometry ----------------------------- */

export const POPUP_EDGE_GAP = 8
export const POPUP_OFFSET = 6
export const POPUP_MIN_HEIGHT = 120
export const POPUP_MAX_HEIGHT = 300
export const POPUP_WIDTH_GAP = 16
export const SELECT_FLIP_THRESHOLD = 200
export const MENU_FLIP_THRESHOLD = 180
export const DEFAULT_SELECT_MENU_MIN_WIDTH = 176
export const DEFAULT_MENU_WIDTH = 208

/* ------------------------------- select timing ----------------------------- */

/** Select type-ahead buffer resets after this pause. */
export const TYPEAHEAD_RESET_MS = 600

/* ------------------------------ skeleton rows ------------------------------ */

export const DEFAULT_SKELETON_ROWS = 3
export const SKELETON_ROW_MIN_WIDTH = 40
export const SKELETON_ROW_BASE_WIDTH = 88
export const SKELETON_ROW_STEP = 12
