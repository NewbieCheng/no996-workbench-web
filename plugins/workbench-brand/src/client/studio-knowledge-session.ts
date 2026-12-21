import type { KnowledgeReferenceBuckets } from './studio-knowledge-refs.ts'

/**
 * In-memory knowledge references selected by the user for the current browser
 * session. Scoped by real space id; never written to browser storage and never
 * shared with another space. A reload intentionally requires an explicit pick.
 */
const registry = new Map<string, KnowledgeReferenceBuckets>()

export function knowledgeSessionKey(spaceId?: string | null): string {
  return typeof spaceId === 'string' && spaceId.trim() ? `space:${spaceId.trim()}` : 'space:<unknown>'
}

export function getKnowledgeSessionBuckets(key: string): KnowledgeReferenceBuckets | null {
  const stored = registry.get(key)
  if (!stored) return null
  return {
    products: [...stored.products],
    personas: [...stored.personas],
    materials: [...stored.materials],
  }
}

export function setKnowledgeSessionBuckets(key: string, buckets: KnowledgeReferenceBuckets): void {
  if (
    buckets.products.length === 0
    && buckets.personas.length === 0
    && buckets.materials.length === 0
  ) {
    registry.delete(key)
    return
  }
  registry.set(key, {
    products: [...buckets.products],
    personas: [...buckets.personas],
    materials: [...buckets.materials],
  })
}

export function clearKnowledgeSessionBuckets(key?: string): void {
  if (key === undefined) registry.clear()
  else registry.delete(key)
}
