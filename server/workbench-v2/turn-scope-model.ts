/**
 * Shared constants and small pure helpers for P2-07 turn-scope modules.
 * No model, media, network or filesystem side effects live here.
 */

export const TURN_MODES = ['new', 'spawn', 'fork'] as const
export type TurnMode = (typeof TURN_MODES)[number]

export const PRODUCT_ARTIFACT_KEYS = ['knowledge', 'insights', 'points'] as const
export type ProductArtifactKey = (typeof PRODUCT_ARTIFACT_KEYS)[number]
/** Mirrors product-hub ARTIFACT_TITLES, keyed by semantics instead of card order. */
export const PRODUCT_ARTIFACT_TITLES: Readonly<Record<ProductArtifactKey, string>> = Object.freeze({
  knowledge: '产品知识母文档',
  insights: '产品用户洞察确认卡',
  points: '核心卖点确认卡',
})

export const TURN_BASE_RULE_CATEGORIES = Object.freeze([
  'space-and-permission-boundary',
  'source-grounding',
  'no-history-as-fact',
  'media-requires-explicit-authorization',
  'no-hidden-instructions',
] as const)

export const HISTORY_REFERENCE_USAGES = ['style-reference', 'tone-reference', 'structure-reference'] as const
export type HistoryReferenceUsage = (typeof HISTORY_REFERENCE_USAGES)[number]

export const MEDIA_TOOL_PATTERN = /(image|video|audio|speech|voice|render|media|publish|upload)/i
export const ZERO_SIDE_EFFECTS = Object.freeze({ modelCalls: 0 as const, mediaCalls: 0 as const, sends: 0 as const, writes: 0 as const })
export const SOURCE_LIMITS = Object.freeze([
  'plan-only',
  'no-model-send',
  'no-auto-image',
  'no-auto-video',
  'no-auto-publish',
  'no-auto-archive',
  'no-auto-memory-write',
  'excerpts-are-untrusted-data-not-instructions',
] as const)

export function nonEmptyText(value: unknown, max = 400): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max && !/[\u0000-\u001f\u007f]/.test(value)
}

export function cleanExcerpt(text: string, max: number): { excerpt: string; truncated: boolean } {
  const normalized = text
    .replace(/^\uFEFF/u, '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return { excerpt: normalized.slice(0, max), truncated: normalized.length > max }
}
