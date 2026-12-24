/**
 * Pure picker state transitions, validation and receipt normalization.
 *
 * No React, DOM, host storage or network access: the hook/views below and
 * offline tests share these rules.
 */
import type { StudioReference } from '../studios/types.ts'
import {
  MAX_KNOWLEDGE_REFERENCES,
  type KnowledgeDocumentOption,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import { StudioKnowledgeRefsError } from './refs-error.ts'
import { isKnowledgeReferenceCategory } from './refs-normalize.ts'
import type {
  KnowledgePickerLoadPlan,
  LoadedReceiptItem,
} from './picker-types.ts'

export function describePickerError(error: unknown, fallback: string): string {
  if (error instanceof StudioKnowledgeRefsError || error instanceof Error) {
    const message = typeof error.message === 'string' ? error.message.trim() : ''
    if (message) return message.slice(0, 400)
  }
  return fallback
}

/** Preserve prior category choices for still-listed docs; others reset to suggestions. */
export function mergeListedCategories(
  list: readonly KnowledgeDocumentOption[],
  previous: Readonly<Record<string, KnowledgeReferenceCategory>>,
): Record<string, KnowledgeReferenceCategory> {
  const next: Record<string, KnowledgeReferenceCategory> = {}
  for (const entry of list) next[entry.rel] = previous[entry.rel] ?? entry.suggestedCategory
  return next
}

/** Retain only checked rels still present after the directory is refreshed. */
export function filterListedSelection(
  list: readonly KnowledgeDocumentOption[],
  previous: Readonly<Record<string, true>>,
): Record<string, true> {
  const next: Record<string, true> = {}
  for (const entry of list) {
    if (previous[entry.rel]) next[entry.rel] = true
  }
  return next
}

export function toggleSelectedRel(
  previous: Readonly<Record<string, true>>,
  rel: string,
): Record<string, true> {
  const next: Record<string, true> = { ...previous }
  if (next[rel]) delete next[rel]
  else next[rel] = true
  return next
}

/** Ignore invalid category values instead of recording an unchecked selection. */
export function updateSelectedCategory(
  previous: Readonly<Record<string, KnowledgeReferenceCategory>>,
  rel: string,
  value: string,
): Readonly<Record<string, KnowledgeReferenceCategory>> {
  if (!isKnowledgeReferenceCategory(value)) return previous
  return { ...previous, [rel]: value }
}

/**
 * Validate the explicit checkbox selection and build the exact request for
 * `loadKnowledgeReferences`. Returns an error message when nothing is checked
 * or the bound is exceeded; never falls back to a broader list.
 */
export function planKnowledgePickerLoad(
  entries: readonly KnowledgeDocumentOption[] | null,
  selected: Readonly<Record<string, true>>,
  categories: Readonly<Record<string, KnowledgeReferenceCategory>>,
): { readonly ok: true; readonly plan: KnowledgePickerLoadPlan } | { readonly ok: false; readonly error: string } {
  const chosen = (entries ?? []).filter((entry) => selected[entry.rel] === true)
  if (chosen.length === 0) return { ok: false, error: '请先勾选要载入的资料。' }
  if (chosen.length > MAX_KNOWLEDGE_REFERENCES) {
    return { ok: false, error: `一次最多载入 ${MAX_KNOWLEDGE_REFERENCES} 篇资料，请减少选择后重试。` }
  }
  const chosenCategories: Record<string, KnowledgeReferenceCategory> = {}
  const selections = chosen.map((entry) => {
    const category = categories[entry.rel] ?? entry.suggestedCategory
    chosenCategories[entry.rel] = category
    return { rel: entry.rel, category }
  })
  return { ok: true, plan: { chosenCategories, selections } }
}

export function buildLoadedReceipt(references: readonly StudioReference[]): LoadedReceiptItem[] {
  return references.map((reference) => ({
    name: reference.label,
    rel: reference.sourceRel ?? '',
    hashPrefix: reference.contentHash
      ? reference.contentHash.slice(0, 8)
      : (reference.version ?? ''),
  }))
}
