import type { KnowledgeReferenceBuckets } from './studio-knowledge-refs.ts'

/**
 * In-memory knowledge references selected by the user for the current work
 * key (space, project, document and page). Never written to browser storage
 * and never shared across work keys. A reload intentionally requires an
 * explicit pick.
 */
const registry = new Map<string, KnowledgeReferenceBuckets>()

export interface KnowledgeSessionScope {
  readonly projectId?: string | null
  readonly documentId?: string | null
  readonly pageId?: string | null
}

function scopePart(value: string | null | undefined): string {
  return typeof value === 'string' && value.trim() ? value.trim() : '-'
}

/**
 * Selected references belong to one work key, not to the whole space. The
 * loaded library catalogue is still fetched per explicit picker open; these
 * buckets are only the user's current per-work selection.
 */
export function knowledgeSessionKey(spaceId?: string | null, scope: KnowledgeSessionScope = {}): string {
  const space = scopePart(spaceId)
  return `space:${space}:project:${scopePart(scope.projectId)}:document:${scopePart(scope.documentId)}:page:${scopePart(scope.pageId)}`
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
