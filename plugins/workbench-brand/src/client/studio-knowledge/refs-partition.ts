import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioExecutionInput, StudioReference } from '../studios/types.ts'
import {
  type KnowledgeReferenceBuckets,
  type KnowledgeReferenceCategory,
  type KnowledgeReferenceFreshness,
} from './refs-config.ts'
import {
  isKnowledgeReferenceCategory,
  knowledgeDocumentName,
  suggestKnowledgeReferenceCategory,
} from './refs-normalize.ts'
import {
  classifyStudioReference,
  inspectKnowledgeReferences,
  type KnowledgeReferenceInspection,
} from './refs-check.ts'

/**
 * Place verified references into studio context buckets using the caller's
 * explicit category map, falling back to the path suggestion when absent.
 */
export function partitionKnowledgeReferences(
  references: readonly StudioReference[],
  categories: Readonly<Record<string, KnowledgeReferenceCategory | undefined>> = {},
): KnowledgeReferenceBuckets {
  const products: StudioReference[] = []
  const personas: StudioReference[] = []
  const materials: StudioReference[] = []
  for (const reference of references) {
    const rel = reference.sourceRel
      ?? (reference.id.startsWith('knowledge:') ? reference.id.slice('knowledge:'.length) : '')
    const chosen = categories[rel]
    const category = isKnowledgeReferenceCategory(chosen) ? chosen : suggestKnowledgeReferenceCategory(rel)
    if (category === 'persona') personas.push(reference)
    else if (category === 'product') products.push(reference)
    else materials.push(reference)
  }
  return { products, personas, materials }
}

/**
 * Collect only the verified knowledge references that this execution input
 * will actually carry. Host-owned plain references without sourceRel/hash are
 * ignored here; they are not knowledge selections made through this picker.
 */
export function knowledgeReferencesInExecutionInput(input: StudioExecutionInput): StudioReference[] {
  const candidates: Array<StudioReference | null | undefined> = [
    input.product,
    input.persona,
    ...(Array.isArray(input.materials) ? input.materials : []),
  ]
  const seen = new Set<string>()
  const refs: StudioReference[] = []
  for (const ref of candidates) {
    if (!ref || typeof ref !== 'object') continue
    if (typeof ref.sourceRel !== 'string' || !ref.sourceRel) continue
    if (typeof ref.contentHash !== 'string' || !ref.contentHash) continue
    const key = `${ref.sourceRel}\u0000${ref.contentHash}`
    if (seen.has(key)) continue
    seen.add(key)
    refs.push(ref)
  }
  return refs
}

export interface InvalidKnowledgeReferenceInput {
  readonly rel: string
  readonly label: string
  readonly reason: string
  readonly storedHash?: string
}

export interface ExecutionInputKnowledgeReferences {
  /** Complete-metadata selections that can be revalidated against the library. */
  readonly refs: readonly {
    readonly reference: StudioReference
    readonly rel: string
    readonly label: string
    readonly hash: string
  }[]
  /** Explicit selections that cannot be revalidated (missing metadata or lost). */
  readonly invalid: readonly InvalidKnowledgeReferenceInput[]
}

/**
 * Collect every knowledge reference that the execution input claims to carry.
 *
 * Unlike `knowledgeReferencesInExecutionInput`, this keeps malformed explicit
 * selections and knowledge references that the page still selects in its form
 * but that are no longer present in the carried slots. Nothing here is
 * filtered out as "not verifiable"; the guard turns every entry into a
 * fail-closed result when a check fails.
 */
export function collectExecutionInputKnowledgeReferences(
  input: StudioExecutionInput,
): ExecutionInputKnowledgeReferences {
  const candidates: Array<StudioReference | null | undefined> = [
    input.product,
    input.persona,
    ...(Array.isArray(input.materials) ? input.materials : []),
  ]
  const refs: Array<{
    readonly reference: StudioReference
    readonly rel: string
    readonly label: string
    readonly hash: string
  }> = []
  const invalid: InvalidKnowledgeReferenceInput[] = []
  const seenRefs = new Set<string>()
  const seenInvalid = new Set<string>()
  const addInvalid = (issue: InvalidKnowledgeReferenceInput, key: string): void => {
    if (seenInvalid.has(key)) return
    seenInvalid.add(key)
    invalid.push(issue)
  }

  for (const candidate of candidates) {
    const classified = classifyStudioReference(candidate)
    if (classified.kind === 'plain') continue
    if (classified.kind === 'invalid') {
      addInvalid({
        rel: classified.rel,
        label: classified.label,
        reason: classified.reason,
        ...(classified.storedHash ? { storedHash: classified.storedHash } : {}),
      }, `invalid\u0000${classified.rel}\u0000${classified.reason}`)
      continue
    }
    const key = `${classified.rel}\u0000${classified.hash}`
    if (seenRefs.has(key)) continue
    seenRefs.add(key)
    refs.push({
      reference: candidate as StudioReference,
      rel: classified.rel,
      label: classified.label,
      hash: classified.hash,
    })
  }

  // Some pages keep the selected knowledge ID in the form even after the
  // matching bucket entry disappeared (for example when a reference is
  // removed while the form is still mounted). `product`/`persona` then turn
  // into null while the explicit selection remains visible in the form; never
  // treat that as "no knowledge selected".
  const form = input.form && typeof input.form === 'object' ? input.form : null
  const slots: ReadonlyArray<{
    readonly kind: 'product' | 'persona'
    readonly formId: unknown
    readonly present: StudioReference | null
  }> = [
    { kind: 'product', formId: form?.productRefId, present: input.product ?? null },
    { kind: 'persona', formId: form?.personaRefId, present: input.persona ?? null },
  ]
  for (const slot of slots) {
    if (typeof slot.formId !== 'string' || !slot.formId.startsWith('knowledge:')) continue
    const rel = slot.formId.slice('knowledge:'.length).trim().replace(/\\/g, '/')
    if (!rel) continue
    const name = knowledgeDocumentName(rel)
    const slotLabel = slot.kind === 'product' ? '产品资料' : '人设资料'
    if (!slot.present) {
      addInvalid({
        rel,
        label: `${slotLabel} ${name}`,
        reason: `当前稿已选用该${slot.kind === 'product' ? '产品' : '人设'}（${rel}），但本次携带的引用中没有它（可能已被移除或未载入）`,
      }, `missing-slot\u0000${slot.kind}\u0000${rel}`)
    } else if (slot.present.id !== slot.formId) {
      addInvalid({
        rel,
        label: `${slotLabel} ${name}`,
        reason: `当前稿所选${slot.kind === 'product' ? '产品' : '人设'}与本次携带的引用不一致（携带 ${slot.present.id || '无标识'}）`,
      }, `mismatch-slot\u0000${slot.kind}\u0000${rel}`)
    }
  }

  return { refs, invalid }
}

/**
 * Re-read each selected knowledge document immediately before a submit and
 * fail closed if its verified hash changed, it disappeared, or the library
 * cannot be read. Never silently sends the old excerpt.
 */
export async function verifyStudioInputKnowledgeReferences(
  client: StudioKnowledgeClient,
  input: StudioExecutionInput,
): Promise<KnowledgeReferenceFreshness> {
  const collected = collectExecutionInputKnowledgeReferences(input)
  if (collected.refs.length === 0 && collected.invalid.length === 0) return { ok: true }

  const inspections: KnowledgeReferenceInspection[] = collected.refs.length > 0
    ? await inspectKnowledgeReferences(
      client,
      collected.refs.map((item) => ({
        rel: item.rel,
        label: item.label,
        expectedHash: item.hash,
      })),
    )
    : []

  const failures: KnowledgeReferenceInspection[] = [
    ...collected.invalid.map((item) => ({
      rel: item.rel,
      label: item.label,
      state: 'invalid' as const,
      reason: item.reason,
      ...(item.storedHash ? { storedHash: item.storedHash } : {}),
    })),
    ...inspections.filter((item) => item.state !== 'verified'),
  ]
  if (failures.length === 0) return { ok: true }

  const labelOf = (item: KnowledgeReferenceInspection): string => item.label || item.rel || '资料'
  const staleLabels = Array.from(new Set(failures.map(labelOf)))
  const unreadable = failures.filter((item) => item.state === 'unreadable')
  const changed = failures.filter((item) => item.state !== 'unreadable')
  const parts: string[] = []

  if (unreadable.length > 0) {
    const labels = Array.from(new Set(unreadable.map(labelOf)))
    const detail = unreadable.map((item) => item.reason).find((value) => value.length > 0)
    const detailText = detail ? `（${detail.slice(0, 160)}）` : ''
    parts.push(
      `无法核对知识库资料「${labels.join('、')}」的最新版本${detailText}；本次未发送模型请求。请检查知识库连接，或清除后重新选择资料。`,
    )
  }
  if (changed.length > 0) {
    const labels = Array.from(new Set(changed.map(labelOf)))
    const reasons = Array.from(new Set(changed.map((item) => item.reason).filter((value) => value.length > 0)))
    const detailText = reasons.length > 0
      ? `（${reasons.slice(0, 3).map((value) => value.slice(0, 160)).join('；')}）`
      : ''
    parts.push(
      `知识库资料「${labels.join('、')}」已变更或不可读${detailText}；本次未发送模型请求。请在「知识库资料」核对后移除或重新载入所选资料。`,
    )
  }

  return { ok: false, staleLabels, message: parts.join(' ') }
}
