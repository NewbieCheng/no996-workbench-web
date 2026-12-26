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
  type KnowledgeReferenceBuckets,
  type KnowledgeReferenceCategory,
} from './refs-config.ts'
import { StudioKnowledgeRefsError } from './refs-error.ts'
import { isKnowledgeReferenceCategory } from './refs-normalize.ts'
import type { KnowledgeReferenceInspection } from './refs-check.ts'
import type {
  KnowledgeLoadFailure,
  KnowledgePickerLoadPlan,
  LoadedKnowledgeReference,
  LoadedKnowledgeView,
  LoadedReferenceState,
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

/* ----------------------- loaded references (this work) -------------------- */

/** Stable document key used by loaded references and the work-selection buckets. */
export function loadedReferenceRel(reference: StudioReference): string {
  const rel = typeof reference?.sourceRel === 'string'
    ? reference.sourceRel.trim().replace(/\\/g, '/')
    : ''
  if (rel) return rel
  const id = typeof reference?.id === 'string' ? reference.id : ''
  return id.startsWith('knowledge:')
    ? id.slice('knowledge:'.length).trim().replace(/\\/g, '/')
    : id
}

export function loadedReferenceStateLabel(state: LoadedReferenceState): string {
  switch (state) {
    case 'loaded': return '已载入（载入时已校验）'
    case 'verified': return '本次核对通过'
    case 'changed': return '库中已变更'
    case 'missing': return '已不存在'
    case 'unreadable': return '无法核对'
    case 'invalid': return '引用无效'
  }
}

export function isLoadedReferenceProblem(state: LoadedReferenceState): boolean {
  return state !== 'loaded' && state !== 'verified'
}

/**
 * Normalize the shell-owned buckets into picker rows. A previous inspection
 * result is carried only for the same document + content hash; a replaced
 * version starts as freshly loaded and is never marked stale by mistake.
 */
export function loadedReferencesFromBuckets(
  buckets: KnowledgeReferenceBuckets | null | undefined,
  previous: readonly LoadedKnowledgeReference[] = [],
): LoadedKnowledgeReference[] {
  if (!buckets) return []
  const previousByRel = new Map<string, LoadedKnowledgeReference>()
  for (const entry of previous) {
    const rel = loadedReferenceRel(entry.reference)
    if (rel && !previousByRel.has(rel)) previousByRel.set(rel, entry)
  }
  const seen = new Set<string>()
  const entries: LoadedKnowledgeReference[] = []
  const push = (reference: StudioReference, category: KnowledgeReferenceCategory): void => {
    const rel = loadedReferenceRel(reference)
    const key = `${rel}\u0000${reference.contentHash ?? ''}\u0000${reference.id ?? ''}`
    if (seen.has(key)) return
    seen.add(key)
    const previousEntry = rel ? previousByRel.get(rel) : undefined
    const sameVersion = Boolean(previousEntry)
      && (previousEntry?.reference.contentHash ?? '') === (reference.contentHash ?? '')
    if (previousEntry && sameVersion) {
      entries.push({ ...previousEntry, reference, category })
    } else {
      entries.push({ reference, category, state: 'loaded', reason: '' })
    }
  }
  for (const reference of buckets.products) push(reference, 'product')
  for (const reference of buckets.personas) push(reference, 'persona')
  for (const reference of buckets.materials) push(reference, 'material')
  return entries
}

/**
 * Decide what can be shown for the current work's loaded references.
 * A count without identities stays explicitly unknown; the picker never
 * invents items or drops a previously known reference silently.
 */
export function resolveLoadedKnowledgeView(input: {
  readonly loadedBuckets?: KnowledgeReferenceBuckets | null
  readonly loadedCount: number
  readonly local: readonly LoadedKnowledgeReference[] | null
  readonly previous?: readonly LoadedKnowledgeReference[]
}): LoadedKnowledgeView {
  const count = Number.isFinite(input.loadedCount) ? Math.max(0, Math.floor(input.loadedCount)) : 0
  if (input.loadedBuckets) {
    const entries = loadedReferencesFromBuckets(input.loadedBuckets, input.previous ?? input.local ?? [])
    return { entries, count: entries.length, known: true }
  }
  if (count === 0) return { entries: [], count: 0, known: true }
  if (input.local && input.local.length === count) {
    return { entries: [...input.local], count, known: true }
  }
  return { entries: [], count, known: false }
}

/** Union loaded references by document key; an explicit re-load replaces that one rel. */
export function mergeLoadedReferences(
  existing: readonly LoadedKnowledgeReference[],
  incoming: readonly LoadedKnowledgeReference[],
): LoadedKnowledgeReference[] {
  const byRel = new Map<string, LoadedKnowledgeReference>()
  for (const entry of existing) byRel.set(loadedReferenceRel(entry.reference), entry)
  for (const entry of incoming) byRel.set(loadedReferenceRel(entry.reference), entry)
  return Array.from(byRel.values())
}

export function removeLoadedReference(
  loaded: readonly LoadedKnowledgeReference[],
  rel: string,
): LoadedKnowledgeReference[] {
  const target = String(rel ?? '').trim().replace(/\\/g, '/')
  const remaining = loaded.filter((entry) => loadedReferenceRel(entry.reference) !== target)
  return remaining.length === loaded.length ? [...loaded] : remaining
}

export function loadedReferencesOf(loaded: readonly LoadedKnowledgeReference[]): StudioReference[] {
  return loaded.map((entry) => entry.reference)
}

export function loadedCategoriesOf(
  loaded: readonly LoadedKnowledgeReference[],
): Record<string, KnowledgeReferenceCategory> {
  const categories: Record<string, KnowledgeReferenceCategory> = {}
  for (const entry of loaded) {
    const rel = loadedReferenceRel(entry.reference)
    if (rel) categories[rel] = entry.category
  }
  return categories
}

/** Apply an explicit recheck result without replacing any stored reference. */
export function applyKnowledgeInspections(
  loaded: readonly LoadedKnowledgeReference[],
  inspections: readonly KnowledgeReferenceInspection[],
): LoadedKnowledgeReference[] {
  const byRel = new Map<string, KnowledgeReferenceInspection>()
  for (const inspection of inspections) byRel.set(inspection.rel, inspection)
  return loaded.map((entry) => {
    const rel = loadedReferenceRel(entry.reference)
    const inspection = byRel.get(rel)
    if (!inspection) return entry
    // Never attach a result for a different local version to this entry.
    if (inspection.storedHash && entry.reference.contentHash
      && inspection.storedHash.toLowerCase() !== entry.reference.contentHash.toLowerCase()) {
      return entry
    }
    return {
      reference: entry.reference,
      category: entry.category,
      state: inspection.state,
      reason: inspection.reason,
      ...(inspection.storedHash || entry.storedHash
        ? { storedHash: inspection.storedHash ?? entry.storedHash }
        : {}),
      ...(inspection.currentHash ? { currentHash: inspection.currentHash } : {}),
      ...(inspection.currentVersion ? { currentVersion: inspection.currentVersion } : {}),
      ...(inspection.latestReference ? { latestReference: inspection.latestReference } : {}),
    }
  })
}

export function loadedEntryFromInspection(
  inspection: KnowledgeReferenceInspection,
  category: KnowledgeReferenceCategory,
): LoadedKnowledgeReference | null {
  if (inspection.state !== 'verified' || !inspection.latestReference) return null
  return { reference: inspection.latestReference, category, state: 'loaded', reason: '' }
}

export function loadFailureFromInspection(
  inspection: KnowledgeReferenceInspection,
  category?: KnowledgeReferenceCategory,
): KnowledgeLoadFailure {
  return {
    rel: inspection.rel,
    name: inspection.label,
    ...(category ? { category } : {}),
    state: inspection.state === 'verified' ? 'invalid' : inspection.state,
    reason: inspection.reason || '未通过校验',
  }
}

/**
 * Adopt the latest verified version for one changed reference. This is an
 * explicit user action; callers must not call it automatically after a check.
 */
export function adoptLatestLoadedReference(
  loaded: readonly LoadedKnowledgeReference[],
  rel: string,
): readonly LoadedKnowledgeReference[] {
  const target = String(rel ?? '').trim().replace(/\\/g, '/')
  let changed = false
  const next = loaded.map((entry) => {
    if (loadedReferenceRel(entry.reference) !== target) return entry
    if (entry.state !== 'changed' || !entry.latestReference) return entry
    if (entry.latestReference.contentHash === entry.reference.contentHash) return entry
    changed = true
    return {
      reference: entry.latestReference,
      category: entry.category,
      state: 'loaded' as const,
      reason: '',
    }
  })
  return changed ? next : loaded
}
