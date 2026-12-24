/**
 * Pure form / filter / request helpers for the 记忆 main panel.
 *
 * The shared workbench controls and the existing `data-nwm-field` hooks stay
 * in the JSX; this module owns only the derived values and request bodies so
 * they can be verified without a browser or Host.
 */
import { matchesMemoryFilter, type MemoryCategoryFilter } from '../overview-model'
import { truncate } from './auto-model'
import type { EditorState } from './types'

export type ScopeFilter = 'all' | 'personal' | 'workspace' | 'project'
export type StatusFilter = 'active' | 'archived' | 'all'

export interface MemoryListFilters {
  scopeFilter: ScopeFilter
  statusFilter: StatusFilter
  categoryFilter: MemoryCategoryFilter
}

export interface MemoryListRow {
  doc: any
  snippet: string
  matchedIn: any
  score: any
}

export function sortDocumentsByUpdated(snapshot: any): any[] {
  const list = Array.isArray(snapshot?.documents) ? [...snapshot.documents] : []
  list.sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
  return list
}

export function filterMemoryDocuments(documents: any[], filters: MemoryListFilters): any[] {
  return documents.filter(
    (doc) =>
      (filters.scopeFilter === 'all' || doc.scope === filters.scopeFilter) &&
      (filters.statusFilter === 'all' || doc.status === filters.statusFilter) &&
      matchesMemoryFilter(doc, filters.categoryFilter),
  )
}

export function buildMemoryListItems(args: {
  hasQuery: boolean
  searchResult: any
  filteredDocuments: any[]
  categoryFilter: MemoryCategoryFilter
}): MemoryListRow[] {
  const { hasQuery, searchResult, filteredDocuments, categoryFilter } = args
  if (hasQuery) {
    const items = Array.isArray(searchResult?.items) ? searchResult.items : []
    return items
      .filter((item: any) => item?.document && matchesMemoryFilter(item.document, categoryFilter))
      .map((item: any) => ({
        doc: item.document,
        snippet: item.snippet,
        matchedIn: item.matchedIn,
        score: item.score,
      }))
  }
  return filteredDocuments.map((doc) => ({
    doc,
    snippet: truncate(doc.body, 96),
    matchedIn: null,
    score: null,
  }))
}

export function buildMemorySearchRequest(
  query: string,
  scopeFilter: ScopeFilter,
  statusFilter: StatusFilter,
): { query: string; mode: 'current'; limit: number; filters: Record<string, unknown> } {
  const filters: Record<string, unknown> = { status: statusFilter }
  if (scopeFilter !== 'all') filters.scope = scopeFilter
  return { query, mode: 'current', limit: 50, filters }
}

export function memoryFiltersActive(filters: MemoryListFilters): boolean {
  return filters.categoryFilter !== 'all' || filters.scopeFilter !== 'all' || filters.statusFilter !== 'active'
}

export function templateNameOf(templates: any[], key: string): string {
  return templates.find((item) => item.key === key)?.name ?? key
}

export function selectPendingProposals(snapshot: any): any[] {
  const proposals: any[] = Array.isArray(snapshot?.proposals) ? snapshot.proposals : []
  return proposals.filter((p) => p.status === 'pending')
}

export function selectReviewedProposals(snapshot: any): any[] {
  const proposals: any[] = Array.isArray(snapshot?.proposals) ? snapshot.proposals : []
  return proposals
    .filter((p) => p.status !== 'pending')
    .sort((a, b) => String(b.reviewedAt ?? b.updatedAt ?? '').localeCompare(String(a.reviewedAt ?? a.updatedAt ?? '')))
    .slice(0, 8)
}

export function buildEditorCreateState(templates: any[]): EditorState {
  const fallback = templates.some((t) => t.key === 'preference') ? 'preference' : templates[0]?.key ?? 'blank'
  return {
    mode: 'create',
    type: fallback,
    title: '',
    body: '',
    scope: 'personal',
    projectId: '',
    privacy: 'internal',
    tags: '',
    revisionNote: '',
  }
}

export function buildEditorEditState(doc: any): EditorState {
  return {
    mode: 'edit',
    id: doc.id,
    expectedRevision: doc.revision,
    expectedHash: doc.hash,
    type: doc.type,
    title: doc.title ?? '',
    body: doc.body ?? '',
    scope: doc.scope,
    projectId: doc.projectId ?? '',
    privacy: doc.privacy,
    tags: Array.isArray(doc.tags) ? doc.tags.join(', ') : '',
    revisionNote: '',
  }
}

export function validateEditorState(editor: EditorState): string | null {
  if (!editor.title.trim()) return '请填写标题。'
  if (editor.scope === 'project' && !editor.projectId.trim()) {
    return '项目范围必须填写项目 ID（projectId）。'
  }
  return null
}

export function buildDocumentSavePayload(editor: EditorState): Record<string, unknown> {
  const title = editor.title.trim()
  const payload: Record<string, unknown> = {
    title,
    body: editor.body,
    scope: editor.scope,
    projectId: editor.scope === 'project' ? editor.projectId.trim() : null,
    privacy: editor.privacy,
    tags: editor.tags
      .split(/[,，\n]/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    revisionNote: editor.revisionNote.trim(),
  }
  if (editor.mode === 'create') {
    payload.type = editor.type
  } else {
    payload.id = editor.id
    payload.expectedRevision = editor.expectedRevision
    payload.expectedHash = editor.expectedHash
  }
  return payload
}

export function describeDocumentSaveNotice(result: any, fallbackTitle: string): string {
  const doc = result?.document
  return result?.changed
    ? result?.created
      ? `已新建记忆「${doc?.title ?? fallbackTitle}」V${doc?.revision ?? 1}`
      : `已保存「${doc?.title ?? fallbackTitle}」为 V${doc?.revision ?? '?'}`
    : '内容没有变化，未生成新版本。'
}

export function buildProposalReviewBody(
  proposalId: string,
  decision: 'accept' | 'reject',
  resolution?: 'keep_both' | 'overwrite',
): Record<string, unknown> {
  const body: Record<string, unknown> = { proposalId, decision }
  if (resolution) body.resolution = resolution
  return body
}

export function describeProposalReviewResult(
  proposalId: string,
  fallbackTitle: string,
  result: any,
): { conflictId: string | null; notice: string } {
  if (result?.outcome === 'conflict') {
    return {
      conflictId: proposalId,
      notice: '目标记忆已有新版本：请选择“保留双方（另存新记忆）”或“覆盖当前目标”。',
    }
  }
  if (result?.outcome === 'accepted') {
    return {
      conflictId: null,
      notice: `已接受提案，写入正式记忆「${result.document?.title ?? fallbackTitle ?? ''}」V${result.document?.revision ?? '?'}。`,
    }
  }
  if (result?.outcome === 'rejected') {
    return { conflictId: null, notice: '已拒绝该提案，正式记忆未被修改。' }
  }
  return { conflictId: null, notice: '提案已处理。' }
}
