/**
 * Pure view-model helpers for the overview-first 记忆 panel.
 *
 * Everything here is derived strictly from the existing Host responses:
 *   - POST /brain/snapshot  -> documents / templates / proposals / activities
 *   - GET  /brain/status    -> counts (optional context)
 *
 * No sample rows, no keyword classification, no fabricated counts. A missing
 * field becomes `null`/`available: false` and the view hides or marks it
 * unavailable instead of showing a zero or an example number.
 */

export type MemoryCategoryKey = 'profile' | 'preference' | 'business' | 'experience' | 'uncategorized'
export type MemoryCategoryFilter = 'all' | 'case' | MemoryCategoryKey

export interface MemoryCategoryDef {
  key: MemoryCategoryKey
  label: string
  summary: string
  templates: readonly string[]
}

/**
 * Explicit template-key mapping only. Do not infer a category from title,
 * body, tags or file names: an unknown or custom template stays 未分类 and is
 * still reachable through 「全部条目」 and the category filter.
 */
export const MEMORY_CATEGORIES: readonly MemoryCategoryDef[] = [
  {
    key: 'profile',
    label: '个人档案',
    summary: '身份、经历、人设与长期定位',
    templates: ['profile', 'persona'],
  },
  {
    key: 'preference',
    label: '个人偏好',
    summary: '写作风格、表达边界与适用任务',
    templates: ['preference', 'writing_rule'],
  },
  {
    key: 'business',
    label: '业务知识',
    summary: '产品、服务与客户依据，保留资料来源',
    templates: ['product_fact', 'selling_point', 'audience_insight', 'knowledge', 'decision', 'project_state'],
  },
  {
    key: 'experience',
    label: '能力经验',
    summary: '可复用的经验复盘与案例',
    templates: ['experience', 'case'],
  },
  {
    key: 'uncategorized',
    label: '未分类',
    summary: '自定义模板或未标记模板的正式记忆',
    templates: [],
  },
]

/** The five overview rows: four memory categories + the updates entry. */
export const OVERVIEW_CATEGORIES: readonly MemoryCategoryDef[] = MEMORY_CATEGORIES.filter(
  (category) => category.key !== 'uncategorized',
)

export const MEMORY_ACTIVITY_LABEL: Record<string, string> = {
  'document.created': '新建记忆',
  'document.updated': '修改记忆',
  'document.archived': '归档记忆',
  'document.unarchived': '恢复生效',
  'document.restored': '还原版本',
  'document.deleted': '删除记忆',
  'proposal.created': '新增待确认提案',
  'proposal.updated': '更新待确认提案',
  'proposal.accepted': '确认提案并写入',
  'proposal.rejected': '拒绝提案',
  'proposal.conflict': '提案遇到版本冲突',
  'entity.created': '新建主体',
  'entity.renamed': '重命名主体',
  'entity.archived': '归档主体',
  'template.saved': '保存模板',
  'settings.updated': '更新设置',
}

export function memoryCategoryOf(doc: any): MemoryCategoryKey {
  const key = docTemplateKey(doc)
  if (!key) return 'uncategorized'
  for (const category of MEMORY_CATEGORIES) {
    if (category.templates.includes(key)) return category.key
  }
  return 'uncategorized'
}

export function matchesMemoryFilter(doc: any, filter: MemoryCategoryFilter): boolean {
  if (filter === 'all') return true
  if (filter === 'case') return isExplicitCaseDoc(doc)
  return memoryCategoryOf(doc) === filter
}

export function memoryCategoryLabel(key: MemoryCategoryFilter): string {
  if (key === 'all') return '全部分类'
  if (key === 'case') return '优秀案例'
  return MEMORY_CATEGORIES.find((category) => category.key === key)?.label ?? '未分类'
}

/** Explicit case marker only: a real `case` template, never every memory. */
export function isExplicitCaseDoc(doc: any): boolean {
  return docTemplateKey(doc) === 'case'
}

export function docTemplateKey(doc: any): string | null {
  if (!doc || typeof doc !== 'object') return null
  if (typeof doc.templateKey === 'string' && doc.templateKey.trim()) return doc.templateKey.trim()
  if (typeof doc.type === 'string' && doc.type.trim()) return doc.type.trim()
  return null
}

export function activityKindLabel(kind: unknown): string {
  const key = typeof kind === 'string' ? kind : ''
  return MEMORY_ACTIVITY_LABEL[key] ?? (key || '操作记录')
}

export interface MemoryUpdateItem {
  id: string
  kind: string
  kindLabel: string
  summary: string
  at: string | null
  documentId: string | null
  documentTitle: string | null
  actor: string | null
}

export interface MemoryOverviewModel {
  ready: boolean
  /** Deduped active formal documents (excludes proposals/archived/tombstones). */
  documents: any[]
  categoryCounts: Record<MemoryCategoryKey, number> | null
  entries: number | null
  archived: number | null
  caseStat: { available: boolean; count: number | null }
  pending: number | null
  updates: { available: boolean; items: MemoryUpdateItem[] }
  recentDocuments: Array<{
    id: string
    title: string
    revision: number | null
    updatedAt: string | null
    status: string | null
    templateKey: string | null
  }>
  templates: Array<{ key: string; name: string }>
}

function isObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function dedupeDocuments(list: unknown): any[] {
  if (!Array.isArray(list)) return []
  const seen = new Set<string>()
  const out: any[] = []
  for (const doc of list) {
    if (!isObject(doc)) continue
    const id = typeof doc.id === 'string' && doc.id ? doc.id : null
    if (!id) continue
    if (seen.has(id)) continue
    seen.add(id)
    out.push(doc)
  }
  return out
}

function emptyCategoryCounts(): Record<MemoryCategoryKey, number> {
  return { profile: 0, preference: 0, business: 0, experience: 0, uncategorized: 0 }
}

/**
 * Derive the landing overview from a `/brain/snapshot` payload.
 * Returns `ready: false` for missing/malformed snapshots so callers can show
 * an unavailable state rather than zeros.
 */
export function buildMemoryOverview(snapshot: any): MemoryOverviewModel {
  if (!isObject(snapshot)) {
    return {
      ready: false,
      documents: [],
      categoryCounts: null,
      entries: null,
      archived: null,
      caseStat: { available: false, count: null },
      pending: null,
      updates: { available: false, items: [] },
      recentDocuments: [],
      templates: [],
    }
  }

  const docsFieldAvailable = Array.isArray(snapshot.documents)
  const deduped = dedupeDocuments(snapshot.documents)
  const activeDocs = deduped.filter((doc) => doc.status !== 'archived' && doc.status !== 'removed')
  const archived = docsFieldAvailable ? deduped.filter((doc) => doc.status === 'archived').length : null

  const categoryCounts = docsFieldAvailable ? emptyCategoryCounts() : null
  if (categoryCounts) {
    for (const doc of activeDocs) categoryCounts[memoryCategoryOf(doc)] += 1
  }

  const templates = Array.isArray(snapshot.templates)
    ? snapshot.templates
        .filter((template: any) => isObject(template) && typeof template.key === 'string')
        .map((template: any) => ({ key: template.key, name: typeof template.name === 'string' ? template.name : template.key }))
    : []
  const hasCaseTemplate = templates.some((template) => template.key === 'case')
  const markerFieldObserved = deduped.some(
    (doc) => (typeof doc.templateKey === 'string' && doc.templateKey.trim().length > 0)
      || (typeof doc.type === 'string' && doc.type.trim().length > 0),
  )
  const caseAvailable = docsFieldAvailable && (hasCaseTemplate || markerFieldObserved)
  const caseCount = caseAvailable ? activeDocs.filter(isExplicitCaseDoc).length : null

  const pending = Array.isArray(snapshot.proposals)
    ? snapshot.proposals.filter((proposal: any) => isObject(proposal) && proposal.status === 'pending').length
    : null

  const titleById = new Map<string, string>()
  for (const doc of deduped) {
    if (typeof doc.title === 'string' && doc.title) titleById.set(doc.id, doc.title)
  }

  const updatesAvailable = Array.isArray(snapshot.activities)
  const updates: MemoryUpdateItem[] = updatesAvailable
    ? snapshot.activities
        .filter((activity: any) => isObject(activity))
        .map((activity: any, index: number) => {
          const kind = typeof activity.kind === 'string' ? activity.kind : ''
          const documentId = typeof activity.documentId === 'string' ? activity.documentId : null
          return {
            id: typeof activity.id === 'string' && activity.id ? activity.id : `activity:${index}`,
            kind,
            kindLabel: activityKindLabel(kind),
            summary: typeof activity.summary === 'string' ? activity.summary : '',
            at: typeof activity.at === 'string' ? activity.at : null,
            documentId,
            documentTitle: documentId ? titleById.get(documentId) ?? null : null,
            actor: typeof activity.actor === 'string' ? activity.actor : null,
          }
        })
        .sort((a: MemoryUpdateItem, b: MemoryUpdateItem) => String(b.at ?? '').localeCompare(String(a.at ?? '')))
    : []

  const recentDocuments = [...deduped]
    .sort((a, b) => String(b.updatedAt ?? '').localeCompare(String(a.updatedAt ?? '')))
    .slice(0, 10)
    .map((doc) => ({
      id: doc.id,
      title: typeof doc.title === 'string' && doc.title ? doc.title : doc.id,
      revision: typeof doc.revision === 'number' ? doc.revision : null,
      updatedAt: typeof doc.updatedAt === 'string' ? doc.updatedAt : null,
      status: typeof doc.status === 'string' ? doc.status : null,
      templateKey: docTemplateKey(doc),
    }))

  return {
    ready: docsFieldAvailable,
    documents: activeDocs,
    categoryCounts,
    entries: docsFieldAvailable ? activeDocs.length : null,
    archived,
    caseStat: { available: caseAvailable, count: caseCount },
    pending,
    updates: { available: updatesAvailable, items: updates },
    recentDocuments,
    templates,
  }
}
