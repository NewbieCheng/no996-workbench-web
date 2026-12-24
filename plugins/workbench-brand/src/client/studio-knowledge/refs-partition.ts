import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioExecutionInput, StudioReference } from '../studios/types.ts'
import {
  type KnowledgeReferenceBuckets,
  type KnowledgeReferenceCategory,
  type KnowledgeReferenceFreshness,
} from './refs-config.ts'
import {
  isKnowledgeReferenceCategory,
  suggestKnowledgeReferenceCategory,
} from './refs-normalize.ts'
import { loadKnowledgeReferences } from './refs-load.ts'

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

/**
 * Re-read each selected knowledge document immediately before a submit and
 * fail closed if its verified hash changed, it disappeared, or the library
 * cannot be read. Never silently sends the old excerpt.
 */
export async function verifyStudioInputKnowledgeReferences(
  client: StudioKnowledgeClient,
  input: StudioExecutionInput,
): Promise<KnowledgeReferenceFreshness> {
  const refs = knowledgeReferencesInExecutionInput(input)
  if (refs.length === 0) return { ok: true }
  try {
    const fresh = await loadKnowledgeReferences(
      client,
      refs.map((ref) => ({ rel: ref.sourceRel as string, category: 'material' as const })),
    )
    const byRel = new Map(fresh.map((item) => [item.sourceRel, item]))
    const stale: string[] = []
    for (const ref of refs) {
      const next = byRel.get(ref.sourceRel)
      if (!next || next.contentHash !== ref.contentHash) stale.push(ref.label || ref.sourceRel || '资料')
    }
    if (stale.length > 0) {
      const labels = Array.from(new Set(stale))
      return {
        ok: false,
        staleLabels: labels,
        message: `知识库资料「${labels.join('、')}」已变更或不可读；本次未发送模型请求。请重新在「知识库资料」核对并载入所选后再试。`,
      }
    }
    return { ok: true }
  } catch (error) {
    const detail = error instanceof Error && error.message ? error.message.slice(0, 160) : '读取失败'
    const labels = Array.from(new Set(refs.map((ref) => ref.label || ref.sourceRel || '资料')))
    return {
      ok: false,
      staleLabels: labels,
      message: `无法核对知识库资料「${labels.join('、')}」的最新版本（${detail}）；本次未发送模型请求。请检查知识库连接，或清除后重新选择资料。`,
    }
  }
}
