/**
 * Pure mapping between actual Studio navigation/board events and the optional
 * `Stage3HomeProps.dispatchContext` background.
 *
 * It only describes where the user actually came from: a known Studio page and
 * optional role/template/source fields carried by a board event. It never picks
 * a recipient, never invents a project/action/reference, and never sends.
 */
import type { TeamDispatchContext } from './dispatchInstruction.ts'
import { normalizeBusinessPageId } from './boardEntries.ts'
import { findStudioPage } from '../studios/pages.ts'

export const STUDIO_PANEL_PREFIX = 'no996.studio.' as const

export type StudioDispatchSource = 'node' | 'detail'

export interface StudioBoardDispatchSource {
  /** Canonical Studio page id from the board entry event. */
  readonly pageId: string
  readonly roleId?: string
  readonly templateId?: string
  readonly source?: StudioDispatchSource
}

export interface StudioDispatchMemory {
  /** Canonical current/last Studio page id; null when no Studio page was visited. */
  readonly pageId: string | null
  /** Only present when the remembered page came from a board entry event. */
  readonly board?: StudioBoardDispatchSource
}

export const EMPTY_STUDIO_DISPATCH_MEMORY: StudioDispatchMemory = Object.freeze({ pageId: null })

/** Extract a canonical, known Studio page id from an active layout panel id. */
export function studioPageIdFromPanelId(panelId: string | null | undefined): string | null {
  if (typeof panelId !== 'string') return null
  const trimmed = panelId.trim()
  if (!trimmed.startsWith(STUDIO_PANEL_PREFIX)) return null
  const canonical = normalizeBusinessPageId(trimmed.slice(STUDIO_PANEL_PREFIX.length))
  if (!canonical || !findStudioPage(canonical)) return null
  return canonical
}

/** Build the official layout panel key for a canonical Studio page id. */
export function studioPanelIdForPage(pageId: string | null | undefined): string | null {
  const canonical = normalizeBusinessPageId(typeof pageId === 'string' ? pageId : '')
  if (!canonical || !findStudioPage(canonical)) return null
  return `${STUDIO_PANEL_PREFIX}${canonical}`
}

/**
 * Parse a `no996:open-business-page` detail. Legacy ids are normalized, but
 * unknown pages and non-string/blank source fields are ignored instead of
 * inventing context.
 */
export function parseBoardDispatchSource(detail: unknown): StudioBoardDispatchSource | null {
  if (!detail || typeof detail !== 'object') return null
  const value = detail as Record<string, unknown>
  const rawPageId = typeof value.pageId === 'string' ? value.pageId : ''
  const pageId = normalizeBusinessPageId(rawPageId)
  if (!pageId || !findStudioPage(pageId)) return null
  const roleId = typeof value.roleId === 'string' && value.roleId.trim() ? value.roleId.trim() : undefined
  const templateId = typeof value.templateId === 'string' && value.templateId.trim() ? value.templateId.trim() : undefined
  const source = value.source === 'node' || value.source === 'detail' ? value.source : undefined
  return {
    pageId,
    ...(roleId ? { roleId } : {}),
    ...(templateId ? { templateId } : {}),
    ...(source ? { source } : {}),
  }
}

/** Remember a board event before `openStudio` selects its panel. */
export function rememberBoardDispatchSource(
  memory: StudioDispatchMemory | null | undefined,
  detail: unknown,
): StudioDispatchMemory {
  const current = memory ?? EMPTY_STUDIO_DISPATCH_MEMORY
  const board = parseBoardDispatchSource(detail)
  if (!board) return current
  return { pageId: board.pageId, board }
}

/**
 * Apply an active layout panel id. Non-Studio panels keep the last Studio
 * page; switching to a different Studio page clears stale board source fields
 * (role/template/source) unless the board event already set that same page.
 */
export function applyStudioPanelChange(
  memory: StudioDispatchMemory | null | undefined,
  activePanelId: string | null | undefined,
): StudioDispatchMemory {
  const current = memory ?? EMPTY_STUDIO_DISPATCH_MEMORY
  const pageId = studioPageIdFromPanelId(activePanelId)
  if (!pageId) return current
  if (current.pageId === pageId) return current
  return { pageId }
}

/**
 * Build the exact dispatchContext for Stage3Home from remembered Studio state.
 * Empty project/action and no references are never fabricated; role/template
 * appear only when they belong to the remembered Studio page's board event.
 */
export function studioDispatchContextFromMemory(memory: StudioDispatchMemory | null | undefined): TeamDispatchContext | null {
  if (!memory || typeof memory.pageId !== 'string' || !memory.pageId) return null
  const pageId = normalizeBusinessPageId(memory.pageId)
  if (!pageId) return null
  const page = findStudioPage(pageId)
  if (!page) return null
  const board = memory.board && memory.board.pageId === pageId ? memory.board : undefined
  return {
    pageId,
    pageLabel: page.label,
    ...(board?.templateId ? { templateId: board.templateId } : {}),
    ...(board?.roleId ? { roleId: board.roleId } : {}),
    references: [],
  }
}
