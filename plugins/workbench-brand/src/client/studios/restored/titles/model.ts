/**
 * Pure title-studio rules: option resolution, draft normalization, draft text
 * formatting and local list edits. No React, DOM, host or storage access.
 */
import type { StudioContext, StudioReference } from '../../types.ts'
import {
  DEFAULT_TITLE_PLATFORM,
  PLATFORM_ALIASES,
  type ManualTitleItem,
  type TitlePlatform,
  type TitlesDraft,
} from './options.ts'

export function toneLabelOf(value: number): string {
  if (value < 34) return '克制'
  if (value < 67) return '抓人'
  return '犀利'
}

export function resolvePlatform(raw: string | undefined): TitlePlatform {
  if (!raw) return DEFAULT_TITLE_PLATFORM
  return PLATFORM_ALIASES[raw.trim()] ?? PLATFORM_ALIASES[raw.trim().toLowerCase()] ?? DEFAULT_TITLE_PLATFORM
}

export function validRefId(refs: readonly StudioReference[] | undefined, candidate: string | undefined): string {
  if (!candidate || !Array.isArray(refs)) return ''
  return refs.some((ref) => ref.id === candidate) ? candidate : ''
}

export function normalizeTitlesDraft(raw: unknown, maxLen: number): TitlesDraft {
  const value = raw && typeof raw === 'object' ? raw as Partial<TitlesDraft> : {}
  const rawItems = Array.isArray(value.items) ? value.items : []
  const seen = new Set<string>()
  const items: ManualTitleItem[] = []
  for (const item of rawItems.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; text?: unknown; origin?: unknown; favorite?: unknown }
    const text = typeof record.text === 'string' ? record.text.trim().slice(0, maxLen) : ''
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 160) : ''
    if (!text || !id || seen.has(id)) continue
    seen.add(id)
    items.push({
      id,
      text,
      origin: record.origin === 'ai' ? 'ai' : 'manual',
      ...(record.favorite === true ? { favorite: true } : {}),
    })
  }
  const rawTone = Number(value.toneIntensity)
  const selected = typeof value.selectedId === 'string' && items.some((item) => item.id === value.selectedId)
    ? value.selectedId
    : null
  return {
    audience: typeof value.audience === 'string' ? value.audience.slice(0, 200) : '',
    topic: typeof value.topic === 'string' ? value.topic.slice(0, 500) : '',
    platform: resolvePlatform(typeof value.platform === 'string' ? value.platform : undefined),
    toneIntensity: Number.isFinite(rawTone) ? Math.max(0, Math.min(100, rawTone)) : 50,
    supplement: typeof value.supplement === 'string' ? value.supplement.slice(0, 2000) : '',
    productRefId: typeof value.productRefId === 'string' ? value.productRefId.slice(0, 160) : '',
    personaRefId: typeof value.personaRefId === 'string' ? value.personaRefId.slice(0, 160) : '',
    goal: typeof value.goal === 'string' ? value.goal.slice(0, 80) : 'general',
    count: typeof value.count === 'string' && ['3', '5', '8'].includes(value.count) ? value.count : '5',
    items,
    selectedId: selected,
  }
}

export function scopeKeyOf(context: StudioContext | undefined): string {
  const base = [context?.spaceId ?? '', context?.projectId ?? '', context?.projectName ?? ''].join('::')
  return context?.documentId ? `${base}::doc:${context.documentId}` : base
}

export interface TitlesDraftTextInput {
  readonly audience: string
  readonly topic: string
  readonly platform: TitlePlatform
  readonly toneIntensity: number
  readonly supplement: string
  readonly product: StudioReference | null
  readonly persona: StudioReference | null
  readonly goalLabel: string
  readonly countLabel: string
  readonly items: readonly ManualTitleItem[]
}

export function buildTitlesDraftText(input: TitlesDraftTextInput): string {
  const trimmedAudience = input.audience.trim()
  const trimmedTopic = input.topic.trim()
  const trimmedSupplement = input.supplement.trim()
  if (
    !trimmedAudience &&
    !trimmedTopic &&
    !trimmedSupplement &&
    !input.product &&
    !input.persona &&
    input.items.length === 0
  ) {
    return ''
  }
  const lines: string[] = []
  lines.push(
    trimmedAudience || trimmedTopic
      ? `我想给「${trimmedAudience || '未填写受众'}」写一组「${trimmedTopic || '未填写主题'}」的标题，发在${input.platform}。`
      : '请帮我写一组爆款标题。',
  )
  lines.push(`标题强度：${toneLabelOf(input.toneIntensity)}（${input.toneIntensity}/100）`)
  if (trimmedSupplement) lines.push(`补充素材与约束：${trimmedSupplement}`)
  if (input.product) {
    lines.push(`关联产品：${input.product.label}${input.product.version ? `（${input.product.version}）` : ''}`)
  }
  if (input.persona) {
    lines.push(`关联人设：${input.persona.label}${input.persona.version ? `（${input.persona.version}）` : ''}`)
  }
  lines.push(`写作目标：${input.goalLabel}；候选数量：${input.countLabel}`)
  if (input.items.length > 0) {
    lines.push('我的本地标题草稿：')
    input.items.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.text}`)
    })
  }
  return lines.join('\n')
}

export type TitleListError = 'empty' | 'duplicate' | null

/** Append a manual title after trimming; duplicates compare trimmed text. */
export function appendTitleItem(
  items: readonly ManualTitleItem[],
  rawText: string,
  id: string,
  maxLen: number,
): { readonly items: ManualTitleItem[]; readonly error: TitleListError } {
  const text = rawText.trim()
  if (!text) return { items: [...items], error: 'empty' }
  if (items.some((item) => item.text === text)) return { items: [...items], error: 'duplicate' }
  return { items: [...items, { id, text: text.slice(0, maxLen) }], error: null }
}

/** Save an edited title; matches the original `{ id, text }` record shape. */
export function updateTitleItem(
  items: readonly ManualTitleItem[],
  id: string,
  rawText: string,
): { readonly items: ManualTitleItem[]; readonly error: TitleListError } {
  const text = rawText.trim()
  if (!text) return { items: [...items], error: 'empty' }
  return {
    items: items.map((item) => (item.id === id
      ? { id, text, ...(item.favorite ? { favorite: true } : {}) }
      : item)),
    error: null,
  }
}

export function removeTitleItem(items: readonly ManualTitleItem[], id: string): ManualTitleItem[] {
  return items.filter((item) => item.id !== id)
}

export function toggleFavoriteTitle(
  items: readonly ManualTitleItem[],
  id: string,
): ManualTitleItem[] {
  return items.map((item) => {
    if (item.id !== id) return item
    if (item.favorite) {
      const { favorite: _favorite, ...rest } = item
      return rest
    }
    return { ...item, favorite: true }
  })
}

/** Move one stable item by one position; order changes, identity does not. */
export function moveTitleItem(
  items: readonly ManualTitleItem[],
  id: string,
  direction: -1 | 1,
): ManualTitleItem[] {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return [...items]
  const next = [...items]
  const [moved] = next.splice(index, 1)
  next.splice(target, 0, moved!)
  return next
}

/**
 * Merge AI results: a single rewrite replaces only the selected title and
 * selects it; a fresh generation replaces prior AI rows and selects the first
 * new title while keeping manual drafts.
 */
export function mergeGeneratedTitles(
  items: readonly ManualTitleItem[],
  generated: readonly ManualTitleItem[],
  editTargetId: string | null,
): { readonly items: ManualTitleItem[]; readonly selectedId: string } {
  const first = generated[0]
  const editTarget = editTargetId ? items.find((item) => item.id === editTargetId) ?? null : null
  if (editTarget && first) {
    return {
      items: items.map((item) => (item.id === editTarget.id ? { ...item, text: first.text, origin: 'ai' as const } : item)),
      selectedId: editTarget.id,
    }
  }
  const nextItems = [...items.filter((item) => item.origin !== 'ai'), ...generated]
  return { items: nextItems, selectedId: first?.id ?? '' }
}
