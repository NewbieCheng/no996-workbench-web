import {
  KNOWLEDGE_REFERENCE_TRUNCATION_MARKER,
  MAX_KNOWLEDGE_REFERENCES,
  MAX_KNOWLEDGE_REFERENCE_CHARS,
  type KnowledgeReferenceCategory,
  type KnowledgeReferenceSelections,
  type VerifiedKnowledgeReferenceInput,
} from './refs-config.ts'
import { StudioKnowledgeRefsError } from './refs-error.ts'
import type { StudioReference } from '../studios/types.ts'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error && typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim().slice(0, 300)
  }
  return fallback
}

export function isKnowledgeReferenceCategory(value: unknown): value is KnowledgeReferenceCategory {
  return value === 'persona' || value === 'product' || value === 'material'
}

/** Path-based suggestion only; callers remain free to choose any category. */
export function suggestKnowledgeReferenceCategory(rel: string): KnowledgeReferenceCategory {
  const normalized = String(rel ?? '').replace(/\\/g, '/').replace(/^\/+/, '')
  if (normalized.startsWith('01-关于我/')) return 'persona'
  if (normalized.startsWith('04-业务项目/') || normalized.startsWith('02-用户与客户/')) return 'product'
  return 'material'
}

export function knowledgeDocumentName(rel: string): string {
  const normalized = String(rel ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
  const slash = normalized.lastIndexOf('/')
  return slash >= 0 ? normalized.slice(slash + 1) : normalized
}

export function normalizeKnowledgeReferenceText(raw: string): string {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

/**
 * Normalize line endings/control characters and bound carried text. Content is
 * never expanded beyond `maxChars`; truncation is marked explicitly.
 */
export function boundKnowledgeReferenceContent(
  raw: string,
  maxChars: number = MAX_KNOWLEDGE_REFERENCE_CHARS,
): { readonly content: string; readonly truncated: boolean; readonly originalChars: number } {
  const normalized = typeof raw === 'string' ? normalizeKnowledgeReferenceText(raw) : ''
  const originalChars = normalized.length
  const limit = typeof maxChars === 'number' && Number.isFinite(maxChars) ? Math.max(0, Math.floor(maxChars)) : MAX_KNOWLEDGE_REFERENCE_CHARS
  if (limit === 0) return { content: '', truncated: originalChars > 0, originalChars }
  if (originalChars <= limit) return { content: normalized, truncated: false, originalChars }
  if (limit <= KNOWLEDGE_REFERENCE_TRUNCATION_MARKER.length) {
    return { content: normalized.slice(0, limit), truncated: true, originalChars }
  }
  let cut = normalized.slice(0, limit - KNOWLEDGE_REFERENCE_TRUNCATION_MARKER.length).replace(/\s+$/, '')
  if (cut.length > 0) {
    const last = cut.charCodeAt(cut.length - 1)
    if (last >= 0xd800 && last <= 0xdbff) cut = cut.slice(0, -1)
  }
  return {
    content: `${cut}${KNOWLEDGE_REFERENCE_TRUNCATION_MARKER}`,
    truncated: true,
    originalChars,
  }
}

/**
 * Turn an already-verified document (content + hash) into the bounded
 * `StudioReference` shape used by studio pages. No network or state access.
 */
export function createKnowledgeReference(input: VerifiedKnowledgeReferenceInput): StudioReference {
  const rel = typeof input?.rel === 'string' ? input.rel.trim().replace(/\\/g, '/') : ''
  if (!rel) throw new StudioKnowledgeRefsError('知识库文档路径无效，未载入。', 'INVALID_SELECTION')
  const hash = typeof input.hash === 'string' ? input.hash.trim().toLowerCase() : ''
  if (!hash) throw new StudioKnowledgeRefsError(`「${rel}」缺少有效的内容哈希，未载入。`, 'INVALID_DOCUMENT', rel)
  const bounded = boundKnowledgeReferenceContent(typeof input.content === 'string' ? input.content : '')
  if (!bounded.content) {
    throw new StudioKnowledgeRefsError(`「${rel}」内容为空，未载入。`, 'EMPTY_DOCUMENT', rel)
  }
  const name = typeof input.name === 'string' && input.name.trim() ? input.name.trim() : knowledgeDocumentName(rel)
  const version = hash.slice(0, 8)
  const hashLabel = hash.length > 12 ? hash.slice(0, 12) : hash
  const hintParts = [`知识库：${rel}`, `哈希 ${hashLabel}`]
  if (bounded.truncated) hintParts.push(`已截断（原文 ${bounded.originalChars} 字）`)
  return {
    id: `knowledge:${rel}`,
    label: name,
    version,
    hint: hintParts.join(' · '),
    content: bounded.content,
    contentHash: hash,
    sourceRel: rel,
  }
}

export function normalizeSelections(
  selections: KnowledgeReferenceSelections,
): Array<{ rel: string; category: KnowledgeReferenceCategory }> {
  const raw: Array<{ rel: unknown; category: unknown }> = []
  if (Array.isArray(selections)) {
    for (const item of selections) {
      if (!isRecord(item)) throw new StudioKnowledgeRefsError('所选资料参数无效。', 'INVALID_SELECTION')
      raw.push({ rel: item.rel, category: item.category })
    }
  } else if (isRecord(selections)) {
    for (const [rel, category] of Object.entries(selections)) raw.push({ rel, category })
  } else {
    throw new StudioKnowledgeRefsError('所选资料参数无效。', 'INVALID_SELECTION')
  }
  const normalized: Array<{ rel: string; category: KnowledgeReferenceCategory }> = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item.rel !== 'string') throw new StudioKnowledgeRefsError('所选资料路径无效。', 'INVALID_SELECTION')
    const rel = item.rel.trim().replace(/\\/g, '/')
    if (!rel) throw new StudioKnowledgeRefsError('所选资料路径不能为空。', 'INVALID_SELECTION')
    if (seen.has(rel)) continue
    let category: KnowledgeReferenceCategory
    if (item.category === undefined) {
      category = suggestKnowledgeReferenceCategory(rel)
    } else if (isKnowledgeReferenceCategory(item.category)) {
      category = item.category
    } else {
      throw new StudioKnowledgeRefsError(`「${rel}」的资料分类无效。`, 'INVALID_CATEGORY', rel)
    }
    seen.add(rel)
    normalized.push({ rel, category })
  }
  if (normalized.length > MAX_KNOWLEDGE_REFERENCES) {
    throw new StudioKnowledgeRefsError(
      `一次最多载入 ${MAX_KNOWLEDGE_REFERENCES} 篇资料，请减少选择后重试。`,
      'TOO_MANY_SELECTIONS',
    )
  }
  return normalized
}
