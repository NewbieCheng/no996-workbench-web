/**
 * Pure view-model helpers for the overview-first 知识库 panel.
 *
 * Sources are only the existing Host responses:
 *   - GET /meta      -> docsCount / projectsCount / skillsCount / revision
 *   - GET /tree      -> classified browsable files
 *   - GET /projects  -> project list
 *   - GET /changes   -> retained change log (timestamps)
 *
 * Full totals always come from `/meta`; the tree is never used as a substitute
 * for the total document count. Category filters use the library's existing
 * top-level directory classification only — never file extensions or keyword
 * guessing — and anything unmatched stays reachable through 全部资料.
 */

export type KnowledgeCategory = 'all' | 'corpus' | 'styles' | 'projects' | 'recent'
export type KnowledgeDocCategory = 'corpus' | 'styles' | 'other'

export const KNOWLEDGE_RECENT_WINDOW_DAYS = 7
const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Existing 11-directory classification mapped to the two common material
 * groups. Only the first path segment is consulted (the original category).
 */
export const KNOWLEDGE_CATEGORY_DIRS: Record<Exclude<KnowledgeDocCategory, 'other'>, readonly string[]> = {
  corpus: ['04-业务项目', '06-知识与方法论', '08-AI工具与工作流'],
  styles: ['01-关于我', '07-内容资产'],
}

export interface KnowledgeEntryDef {
  key: KnowledgeCategory
  label: string
  summary: string
}

export const KNOWLEDGE_ENTRIES: readonly KnowledgeEntryDef[] = [
  { key: 'all', label: '全部资料', summary: '按目录浏览、搜索并打开全部文档' },
  { key: 'corpus', label: '产品与规则', summary: '产品业务、方法论与工作流规则资料' },
  { key: 'styles', label: '人设与写作风格', summary: '个人定位、表达风格与内容资产' },
  { key: 'projects', label: '项目资料', summary: '项目目标、下一步与最新交付' },
  { key: 'recent', label: '最近更新', summary: '近 7 天变化与索引同步状态' },
]

export function topLevelDirOfRel(rel: unknown): string | null {
  if (typeof rel !== 'string') return null
  const normalized = rel.replace(/\\/g, '/').replace(/^\/+/, '')
  if (!normalized) return null
  const first = normalized.split('/')[0]
  return first || null
}

export function knowledgeCategoryOfRel(rel: unknown): KnowledgeDocCategory {
  const top = topLevelDirOfRel(rel)
  if (!top) return 'other'
  if (KNOWLEDGE_CATEGORY_DIRS.corpus.includes(top)) return 'corpus'
  if (KNOWLEDGE_CATEGORY_DIRS.styles.includes(top)) return 'styles'
  return 'other'
}

export function matchingKnowledgeTopDirs(category: KnowledgeCategory): readonly string[] | null {
  if (category === 'corpus') return KNOWLEDGE_CATEGORY_DIRS.corpus
  if (category === 'styles') return KNOWLEDGE_CATEGORY_DIRS.styles
  if (category === 'all') return null
  return []
}

/** Filter top-level tree nodes while preserving their original structure. */
export function filterKnowledgeTree<T extends { rel?: string; name?: string; type?: string; children?: T[] }>(
  nodes: T[],
  category: KnowledgeCategory,
): T[] {
  if (!Array.isArray(nodes)) return []
  if (category === 'all') return nodes
  const dirs = matchingKnowledgeTopDirs(category)
  if (!dirs) return nodes
  if (dirs.length === 0) return nodes
  const allowed = new Set(dirs)
  return nodes.filter((node) => allowed.has(node.rel ?? node.name ?? ''))
}

export function knowledgeCategoryLabel(category: KnowledgeCategory): string {
  return KNOWLEDGE_ENTRIES.find((entry) => entry.key === category)?.label ?? '全部资料'
}

function isObject(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function finiteCount(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null
}

export type ChangeLogState = 'idle' | 'loading' | 'ready' | 'error'

export interface KnowledgeOverviewModel {
  docsCount: number | null
  projectsCount: number | null
  skillsCount: number | null
  categoryCounts: Record<KnowledgeCategory, number | null>
  recent: {
    available: boolean
    pending: boolean
    count: number | null
    windowDays: number
    trackedCount: number | null
  }
  revision: number | null
  lastChangeAt: string | null
  lastScanAt: string | null
}

function countTreeFiles(nodes: any): number {
  if (!Array.isArray(nodes)) return 0
  let total = 0
  for (const node of nodes) {
    if (!isObject(node)) continue
    if (node.type === 'file') total += 1
    else if (Array.isArray(node.children)) total += countTreeFiles(node.children)
  }
  return total
}

export function buildKnowledgeOverview(input: {
  meta: any
  tree?: any[] | null
  projects?: any[] | null
  changeLog?: any[] | null
  changeLogState?: ChangeLogState
  now?: number
}): KnowledgeOverviewModel {
  const { meta, tree, projects, changeLog, changeLogState = 'idle' } = input
  const nowMs = typeof input.now === 'number' && Number.isFinite(input.now) ? input.now : Date.now()
  const metaObject = isObject(meta) ? meta : null

  const docsCount = metaObject ? finiteCount(metaObject.docsCount) : null
  let projectsCount = metaObject ? finiteCount(metaObject.projectsCount) : null
  if (projectsCount === null && Array.isArray(projects)) projectsCount = projects.length
  const skillsCount = metaObject ? finiteCount(metaObject.skillsCount) : null

  const treeAvailable = Array.isArray(tree) && docsCount !== null
  const filteredCorpus = treeAvailable ? filterKnowledgeTree(tree as any[], 'corpus') : []
  const filteredStyles = treeAvailable ? filterKnowledgeTree(tree as any[], 'styles') : []

  const recentAvailable = changeLogState === 'ready' && Array.isArray(changeLog)
  const recentPending = changeLogState === 'idle' || changeLogState === 'loading'
  let recentCount: number | null = null
  if (recentAvailable) {
    const cutoff = nowMs - KNOWLEDGE_RECENT_WINDOW_DAYS * DAY_MS
    recentCount = 0
    for (const change of changeLog as any[]) {
      if (!isObject(change) || typeof change.at !== 'string' || !change.at) continue
      const at = new Date(change.at).getTime()
      if (Number.isNaN(at)) continue
      if (at >= cutoff) recentCount += 1
    }
  }

  return {
    docsCount,
    projectsCount,
    skillsCount,
    categoryCounts: {
      all: docsCount,
      corpus: treeAvailable ? countTreeFiles(filteredCorpus) : null,
      styles: treeAvailable ? countTreeFiles(filteredStyles) : null,
      projects: projectsCount,
      recent: recentCount,
    },
    recent: {
      available: recentAvailable,
      pending: recentPending,
      count: recentCount,
      windowDays: KNOWLEDGE_RECENT_WINDOW_DAYS,
      trackedCount: Array.isArray(changeLog) ? changeLog.length : null,
    },
    revision: metaObject ? finiteCount(metaObject.revision) : null,
    lastChangeAt: metaObject && typeof metaObject.lastChangeAt === 'string' ? metaObject.lastChangeAt : null,
    lastScanAt: metaObject && typeof metaObject.lastScanAt === 'string' ? metaObject.lastScanAt : null,
  }
}
