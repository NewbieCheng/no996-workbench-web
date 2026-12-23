/**
 * Shared pure rules for the editorial illustration-outline panels.
 *
 * The helpers only decide limits, expiry, normalization and callback
 * payloads. Each page still owns its draft state, persistence and platform
 * validation. No image is ever generated or claimed by these helpers.
 */

export const OUTLINE_BLOCK_LIMIT = 5
export const OUTLINE_BLOCK_MAX_LENGTH = 1000
export const OUTLINE_STALE_MESSAGE = '标题或正文已变化，当前配图文字大纲可能已过期，可重新生成替换。'
export const OUTLINE_HINT = '仅文字大纲，不生成图片：这里只保存可编辑的文字大纲，不生成、不上传图片；可直接修改，也可重新生成替换。'

export function hasOutlineBlocks(blocks: readonly string[]): boolean {
  return blocks.length > 0
}

export function canAddOutlineBlock(
  blocks: readonly string[],
  limit: number = OUTLINE_BLOCK_LIMIT,
): boolean {
  return blocks.length < limit
}

export function isOutlineStale(
  blocks: readonly string[],
  savedFingerprint: string,
  currentFingerprint: string,
): boolean {
  return blocks.length > 0 && savedFingerprint !== currentFingerprint
}

export function editOutlineBlockAt(blocks: readonly string[], index: number, value: string): string[] {
  return blocks.map((item, current) =>
    current === index ? value.slice(0, OUTLINE_BLOCK_MAX_LENGTH) : item,
  )
}

/** Returns null when the limit is already reached so callers skip the write. */
export function appendOutlineBlock(
  blocks: readonly string[],
  limit: number = OUTLINE_BLOCK_LIMIT,
): string[] | null {
  if (!canAddOutlineBlock(blocks, limit)) return null
  return [...blocks, '']
}

export function removeOutlineBlockAt(blocks: readonly string[], index: number): string[] {
  return blocks.filter((_, current) => current !== index)
}

/** Same trimming/capping rules the editorial drafts have always applied. */
export function normalizeOutlineBlocks(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, OUTLINE_BLOCK_MAX_LENGTH))
    .filter(Boolean)
    .slice(0, OUTLINE_BLOCK_LIMIT)
}

/** The text-only outline block shown on a paginated preview page (page 0 has none). */
export function outlinePageText(blocks: readonly string[], pageIndex: number): string {
  return pageIndex > 0 ? (blocks[pageIndex - 1] ?? '').trim() : ''
}
