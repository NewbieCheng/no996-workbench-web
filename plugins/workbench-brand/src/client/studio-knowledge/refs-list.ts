/**
 * Bounded flat document index for explicit reference selection.
 *
 * Only `meta()` and `tree()` are called; document contents are never read here
 * and `projects()` is not needed for the flat picker list.
 */
import type { StudioKnowledgeClient } from '../studio-knowledge.ts'
import {
  MAX_KNOWLEDGE_DOCUMENT_OPTIONS,
  type KnowledgeDocumentOption,
} from './refs-config.ts'
import { StudioKnowledgeRefsError } from './refs-error.ts'
import {
  errorText,
  isRecord,
  knowledgeDocumentName,
  suggestKnowledgeReferenceCategory,
} from './refs-normalize.ts'

function isSelectableDocumentNode(node: Record<string, unknown>, rel: string): boolean {
  if (node.kind === 'document') return true
  if (typeof node.kind === 'string' && node.kind !== 'document') return false
  if (node.binary === true) return false
  return /\.(?:md|markdown|txt|json|jsonl|ya?ml|csv)$/i.test(rel)
}

export async function listKnowledgeDocuments(client: StudioKnowledgeClient): Promise<KnowledgeDocumentOption[]> {
  if (!client || typeof client.meta !== 'function' || typeof client.tree !== 'function') {
    throw new StudioKnowledgeRefsError('知识库客户端不可用，无法读取资料目录。', 'KNOWLEDGE_UNAVAILABLE')
  }
  let meta: unknown
  try {
    meta = await client.meta()
  } catch (error) {
    throw new StudioKnowledgeRefsError(`读取知识库状态失败：${errorText(error, '请稍后重试')}`, 'LIST_FAILED')
  }
  if (isRecord(meta)) {
    if (meta.configured === false || meta.missingRoot === true) {
      throw new StudioKnowledgeRefsError('知识库尚未连接或目录不可用，无法读取资料目录。', 'KNOWLEDGE_UNAVAILABLE')
    }
    if (meta.initialized === false) {
      throw new StudioKnowledgeRefsError('知识库尚未初始化，请先在知识库面板完成初始化。', 'KNOWLEDGE_NOT_INITIALIZED')
    }
  }
  let tree: unknown
  try {
    tree = await client.tree()
  } catch (error) {
    throw new StudioKnowledgeRefsError(`读取知识库目录失败：${errorText(error, '请稍后重试')}`, 'LIST_FAILED')
  }
  const entries: KnowledgeDocumentOption[] = []
  const seen = new Set<string>()
  const children = isRecord(tree) && Array.isArray(tree.children) ? tree.children : []
  const visit = (nodes: readonly unknown[], depth: number): void => {
    if (depth > 16 || entries.length >= MAX_KNOWLEDGE_DOCUMENT_OPTIONS) return
    for (const node of nodes) {
      if (entries.length >= MAX_KNOWLEDGE_DOCUMENT_OPTIONS) break
      if (!isRecord(node)) continue
      if (node.type === 'dir') {
        if (Array.isArray(node.children)) visit(node.children, depth + 1)
        continue
      }
      if (node.type !== 'file') continue
      const rel = typeof node.rel === 'string' ? node.rel.trim().replace(/\\/g, '/') : ''
      if (!rel || seen.has(rel)) continue
      if (!isSelectableDocumentNode(node, rel)) continue
      seen.add(rel)
      const path = rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : ''
      const name = typeof node.name === 'string' && node.name.trim() ? node.name.trim() : knowledgeDocumentName(rel)
      entries.push({
        rel,
        name,
        path,
        suggestedCategory: suggestKnowledgeReferenceCategory(rel),
      })
    }
  }
  visit(children, 0)
  return entries
}
