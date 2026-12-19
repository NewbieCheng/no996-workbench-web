/**
 * UI-04 纯函数：选择、筛选、草稿引用与提案本地标记。
 * 不接触 DOM、网络、存储或真实记忆库；Node 测试可直接导入。
 */
import type {
  DocCategory,
  GraphEdge,
  KnowledgeDoc,
  MemoryProposal,
  MemoryRule,
  ProposalStatus,
  ScopeLevel,
} from './data.ts'

export type ScopeFilter = 'all' | ScopeLevel

export function filterRulesByScope(rules: readonly MemoryRule[], filter: ScopeFilter): readonly MemoryRule[] {
  if (filter === 'all') return rules
  return rules.filter((rule) => rule.scope === filter)
}

/** 筛选后保持选中项；若选中项不在当前列表里，回到第一条，没有结果时返回 null。 */
export function resolveRuleSelection(
  rules: readonly MemoryRule[],
  selectedId: string | null,
): MemoryRule | null {
  return rules.find((rule) => rule.id === selectedId) ?? rules[0] ?? null
}

export function resolveDocSelection(
  docs: readonly KnowledgeDoc[],
  selectedId: string | null,
): KnowledgeDoc | null {
  return docs.find((doc) => doc.id === selectedId) ?? docs[0] ?? null
}

export function filterDocs(docs: readonly KnowledgeDoc[], category: DocCategory): readonly KnowledgeDoc[] {
  return docs.filter((doc) => doc.category === category)
}

/** 仅按标题、摘要、类型、版本、归属与标签做本地样例过滤。 */
export function searchDocs(docs: readonly KnowledgeDoc[], query: string): readonly KnowledgeDoc[] {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return docs
  return docs.filter((doc) => {
    const haystack = [doc.title, doc.summary, doc.kind, doc.version, doc.owner, ...doc.tags].join(' ').toLowerCase()
    return haystack.includes(keyword)
  })
}

/** 在草稿末尾追加引用标注；不覆盖已有内容，不重复追加同一条。 */
export function appendDraftReference(previous: string, title: string, citation: string): string {
  const snippet = `> 引用《${title}》（${citation}）`
  const base = previous.replace(/\s+$/u, '')
  if (!base.trim()) return `请参考《${title}》（${citation}）：\n`
  if (base.endsWith(snippet)) return previous
  return `${base}\n\n${snippet}\n`
}

export type ProposalAction = 'ignore' | 'stage' | 'reset'

export function nextProposalStatus(_status: ProposalStatus, action: ProposalAction): ProposalStatus {
  if (action === 'reset') return 'pending'
  return action === 'ignore' ? 'ignored' : 'staged'
}

export function proposalStatusLabel(status: ProposalStatus): string {
  if (status === 'ignored') return '已忽略 · 本地预览'
  if (status === 'staged') return '已暂存 · 本地预览'
  return '待确认'
}

export function proposalIsPending(status: ProposalStatus): boolean {
  return status === 'pending'
}

export function summarizeProposalStatuses(
  proposals: readonly MemoryProposal[],
  statuses: Readonly<Record<string, ProposalStatus>>,
): { readonly pending: number; readonly ignored: number; readonly staged: number } {
  let pending = 0
  let ignored = 0
  let staged = 0
  for (const proposal of proposals) {
    const status = statuses[proposal.id] ?? 'pending'
    if (status === 'ignored') ignored += 1
    else if (status === 'staged') staged += 1
    else pending += 1
  }
  return { pending, ignored, staged }
}

/** 与某个节点相连的边；保持原始顺序。 */
export function edgesForNode(edges: readonly GraphEdge[], nodeId: string): readonly GraphEdge[] {
  return edges.filter((edge) => edge.from === nodeId || edge.to === nodeId)
}

/** 与某个节点直接相连的其他节点 id（去重，保持边出现顺序）。 */
export function relatedNodeIds(edges: readonly GraphEdge[], nodeId: string): readonly string[] {
  const result: string[] = []
  for (const edge of edges) {
    const other = edge.from === nodeId ? edge.to : edge.to === nodeId ? edge.from : null
    if (other && other !== nodeId && !result.includes(other)) result.push(other)
  }
  return result
}

export function toggleFlag(
  current: Readonly<Record<string, boolean>>,
  id: string,
): Readonly<Record<string, boolean>> {
  return { ...current, [id]: !current[id] }
}

export function countEnabledFlags(
  ids: readonly string[],
  flags: Readonly<Record<string, boolean>>,
): number {
  return ids.reduce((total, id) => total + (flags[id] ? 1 : 0), 0)
}
