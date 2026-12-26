/**
 * Explicit knowledge-reference inspection.
 *
 * A selection is inspected item by item: a missing, changed, unreadable or
 * invalid reference is preserved as an explicit state with a reason. Nothing is
 * dropped from the list and a newer library version is never applied silently;
 * the latest verified version is exposed only for an explicit user decision.
 */
import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import type { StudioReference } from '../studios/types.ts'
import type { KnowledgeReferenceCategory } from './refs-config.ts'
import { StudioKnowledgeRefsError } from './refs-error.ts'
import { loadKnowledgeReferences } from './refs-load.ts'
import { errorText } from './refs-normalize.ts'

/**
 * `verified` means this inspection actually read the item and its hash matched.
 * It does not include picker-only states such as "loaded earlier".
 */
export type KnowledgeReferenceState = 'verified' | 'changed' | 'missing' | 'unreadable' | 'invalid'

export interface KnowledgeReferenceInspectionInput {
  readonly rel: string
  readonly label?: string
  readonly category?: KnowledgeReferenceCategory
  /**
   * Hash the local selection was verified against. Omit for a fresh, explicit
   * load; an empty expectedHash is an invalid local selection, not "no hash".
   */
  readonly expectedHash?: string
}

export interface KnowledgeReferenceInspection {
  readonly rel: string
  readonly label: string
  readonly category?: KnowledgeReferenceCategory
  readonly state: KnowledgeReferenceState
  /** Local explanation only; never claims a server fact the client did not observe. */
  readonly reason: string
  readonly storedHash?: string
  readonly currentHash?: string
  readonly currentVersion?: string
  /**
   * Present only when the client actually read and verified a version. Callers
   * must not apply it without an explicit user action.
   */
  readonly latestReference?: StudioReference
}

export type StudioReferenceClassification =
  | { readonly kind: 'plain' }
  | {
    readonly kind: 'invalid'
    readonly rel: string
    readonly label: string
    readonly reason: string
    readonly storedHash?: string
  }
  | {
    readonly kind: 'verified'
    readonly rel: string
    readonly label: string
    readonly hash: string
  }

/**
 * Classify a `StudioReference` carried into an execution input.
 *
 * - `plain`: a host-owned reference with no knowledge metadata; untouched.
 * - `verified`: knowledge metadata is complete and can be revalidated.
 * - `invalid`: explicitly knowledge-shaped but missing metadata. This must fail
 *   closed instead of being filtered out before the guard runs.
 */
export function classifyStudioReference(reference: StudioReference | null | undefined): StudioReferenceClassification {
  if (!reference || typeof reference !== 'object') return { kind: 'plain' }
  const id = typeof reference.id === 'string' ? reference.id : ''
  const knowledgeId = id.startsWith('knowledge:')
  const rel = typeof reference.sourceRel === 'string' ? reference.sourceRel.trim().replace(/\\/g, '/') : ''
  const rawHash = typeof reference.contentHash === 'string' ? reference.contentHash.trim() : ''
  const hash = rawHash.toLowerCase()
  const relFromId = knowledgeId ? id.slice('knowledge:'.length).trim().replace(/\\/g, '/') : ''
  const label = typeof reference.label === 'string' && reference.label.trim()
    ? reference.label.trim()
    : (rel || relFromId || '资料')

  // Plain host-owned references (product/persona records, etc.) are outside
  // the knowledge picker contract. Do not invent knowledge metadata for them.
  if (!knowledgeId && !rel && !rawHash) return { kind: 'plain' }

  if (!rel) {
    return {
      kind: 'invalid',
      rel: relFromId,
      label,
      reason: '缺少知识库来源路径，无法核对',
      ...(hash ? { storedHash: hash } : {}),
    }
  }
  if (!hash) {
    return { kind: 'invalid', rel, label, reason: '缺少内容哈希，无法核对' }
  }
  if (knowledgeId && relFromId !== rel) {
    return {
      kind: 'invalid',
      rel,
      label,
      reason: '引用标识与来源路径不一致，无法核对',
      storedHash: hash,
    }
  }
  return { kind: 'verified', rel, label, hash }
}

export function knowledgeReferenceStateLabel(state: KnowledgeReferenceState): string {
  switch (state) {
    case 'verified': return '已核对'
    case 'changed': return '库中已变更'
    case 'missing': return '已不存在'
    case 'unreadable': return '无法核对'
    case 'invalid': return '引用无效'
  }
}

export function isKnowledgeReferenceProblem(state: KnowledgeReferenceState): boolean {
  return state !== 'verified'
}

function failureState(error: unknown): KnowledgeReferenceState {
  if (error instanceof StudioKnowledgeRefsError) {
    const cause = error.causeCode ?? ''
    if (error.status === 404 || cause === 'DOCUMENT_NOT_FOUND' || cause === 'NOT_FOUND' || cause === 'ASSET_NOT_FOUND') {
      return 'missing'
    }
    if (error.code === 'REL_MISMATCH' || error.code === 'HASH_MISMATCH' || error.code === 'LIBRARY_MISMATCH') {
      return error.code === 'LIBRARY_MISMATCH' ? 'unreadable' : 'changed'
    }
    if (
      error.code === 'INVALID_DOCUMENT'
      || error.code === 'EMPTY_DOCUMENT'
      || error.code === 'BINARY_DOCUMENT'
      || error.code === 'DOCUMENT_TOO_LARGE'
    ) {
      return 'invalid'
    }
    if (error.code === 'READ_FAILED') {
      return /不存在|已删除|已移动|not found/i.test(error.message) ? 'missing' : 'unreadable'
    }
  }
  return 'unreadable'
}

/**
 * Inspect each input separately. Per-item failures are returned as items with
 * a state and reason; the list itself is never filtered or reordered.
 */
export async function inspectKnowledgeReferences(
  client: StudioKnowledgeClient,
  inputs: readonly KnowledgeReferenceInspectionInput[],
): Promise<KnowledgeReferenceInspection[]> {
  const results: KnowledgeReferenceInspection[] = []
  for (const input of inputs) {
    const rel = typeof input?.rel === 'string' ? input.rel.trim().replace(/\\/g, '/') : ''
    const label = typeof input?.label === 'string' && input.label.trim() ? input.label.trim() : (rel || '资料')
    const category = input?.category
    const expectedHash = typeof input?.expectedHash === 'string' ? input.expectedHash.trim().toLowerCase() : ''
    const base = { rel, label, ...(category ? { category } : {}) }

    if (!rel) {
      results.push({ ...base, state: 'invalid', reason: '缺少知识库来源路径，无法核对' })
      continue
    }
    if (input?.expectedHash !== undefined && !expectedHash) {
      results.push({ ...base, state: 'invalid', reason: '缺少内容哈希，无法核对' })
      continue
    }
    if (!client || typeof client.readDocument !== 'function') {
      results.push({
        ...base,
        state: 'unreadable',
        reason: '当前未提供可用的知识库客户端，无法核对',
        ...(expectedHash ? { storedHash: expectedHash } : {}),
      })
      continue
    }

    try {
      const [loaded] = await loadKnowledgeReferences(client, [{ rel, category: category ?? 'material' }])
      const currentHash = typeof loaded?.contentHash === 'string' ? loaded.contentHash.toLowerCase() : ''
      if (!loaded || !currentHash) {
        results.push({
          ...base,
          state: 'invalid',
          reason: '知识库未返回可核对的哈希，无法载入',
          ...(expectedHash ? { storedHash: expectedHash } : {}),
        })
        continue
      }
      if (expectedHash && currentHash !== expectedHash) {
        results.push({
          ...base,
          state: 'changed',
          reason: '知识库中的正文哈希已变化；未自动替换当前引用',
          storedHash: expectedHash,
          currentHash,
          currentVersion: loaded.version,
          latestReference: loaded,
        })
      } else {
        results.push({
          ...base,
          state: 'verified',
          reason: '',
          ...(expectedHash ? { storedHash: expectedHash } : {}),
          currentHash,
          currentVersion: loaded.version,
          latestReference: loaded,
        })
      }
    } catch (error) {
      results.push({
        ...base,
        state: failureState(error),
        reason: errorText(error, '读取失败'),
        ...(expectedHash ? { storedHash: expectedHash } : {}),
      })
    }
  }
  return results
}
