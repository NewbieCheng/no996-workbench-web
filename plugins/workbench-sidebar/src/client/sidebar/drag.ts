/**
 * Pure drag-and-drop / keyboard sorting helpers for sidebar rows and buckets.
 * State mutations stay in SidebarRoot; these helpers only interpret pointer
 * geometry, transfer payloads and adjacent keyboard targets.
 */
import type { SidebarBucketId } from './layout-model.ts'

export type DropPosition = 'before' | 'after'

export interface DropIndicator {
  readonly bucket: SidebarBucketId
  readonly targetId: string | null
  readonly position: DropPosition
}

/** Top half of a row drops before it, bottom half drops after it. */
export function dropPositionAt(clientY: number, rectTop: number, rectHeight: number): DropPosition {
  return clientY - rectTop < rectHeight / 2 ? 'before' : 'after'
}

/** Prefer the live drag state, falling back to the transfer payload. */
export function resolveDraggedId(activeId: string | null, transferData: string): string | null {
  const sourceId = activeId || transferData
  return sourceId && sourceId.length > 0 ? sourceId : null
}

/** Adjacent item in the same bucket for Alt+Arrow reordering. */
export function adjacentMoveTarget<T extends { readonly id: string }>(
  items: readonly T[],
  id: string,
  offset: -1 | 1,
): T | null {
  const index = items.findIndex((item) => item.id === id)
  if (index < 0) return null
  const targetIndex = index + offset
  if (targetIndex < 0 || targetIndex >= items.length) return null
  return items[targetIndex] ?? null
}
