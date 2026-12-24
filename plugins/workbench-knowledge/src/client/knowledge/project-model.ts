/**
 * Pure view models for the 项目大厅 / 项目详情 / 技能库 / 最近更新 surfaces.
 *
 * Everything here derives only from the existing Host payloads (`/projects`,
 * `/skills`, `/changes`): no sample rows, no invented fields. Missing values
 * stay empty and the views hide the corresponding row instead of guessing.
 * No React, no DOM (localStorage reads/writes live in the panel).
 */

export type ProjectSortMode = 'pinned' | 'recent' | 'name'
export type RecentKindFilter = 'all' | 'project' | 'material' | 'skill'
export type RecentGroupKind = 'project' | 'material' | 'skill'

export interface RecentChangeItem {
  type: string
  label: string
  rel: string
  name: string
  at: string
  revision: number | null
}

export interface RecentGroup {
  key: string
  kind: RecentGroupKind
  projectId: string | null
  projectName: string | null
  skillRel: string | null
  title: string
  summary: string
  at: string
  items: RecentChangeItem[]
  changeCount: number
}

export interface RecentDay {
  key: string
  label: string
  groups: RecentGroup[]
}

/* --------------------------------- helpers -------------------------------- */

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function parseTimeMs(value: unknown): number | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const ms = new Date(value).getTime()
  return Number.isFinite(ms) ? ms : null
}

export function localDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

export function formatDayLabel(iso: unknown, now: number = Date.now()): string {
  const ms = parseTimeMs(iso)
  if (ms === null) return ''
  const date = new Date(ms)
  const today = new Date(now)
  if (localDayKey(date) === localDayKey(today)) return '今天'
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (localDayKey(date) === localDayKey(yesterday)) return '昨天'
  if (date.getFullYear() === today.getFullYear()) return `${date.getMonth() + 1}月${date.getDate()}日`
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}

/** 今天 11:57 / 昨天 15:05 / 12月20日 — the card + recent-row clock form. */
export function formatRelativeDateTime(iso: unknown, now: number = Date.now()): string {
  const ms = parseTimeMs(iso)
  if (ms === null) return ''
  const date = new Date(ms)
  const day = formatDayLabel(iso, now)
  if (day === '今天' || day === '昨天') return `${day} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  return day
}

export function formatClockTime(iso: unknown): string {
  const ms = parseTimeMs(iso)
  if (ms === null) return ''
  const date = new Date(ms)
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
}

export function fileNameOfRel(rel: unknown): string {
  const text = typeof rel === 'string' ? rel.replace(/\\/g, '/').replace(/\/+$/, '') : ''
  if (!text) return ''
  const base = text.split('/').pop() ?? ''
  return base.replace(/\.(md|markdown|txt)$/i, '')
}

function dirNameOfRel(rel: string): string {
  const idx = rel.lastIndexOf('/')
  return idx >= 0 ? rel.slice(0, idx) : ''
}

/* --------------------------------- projects -------------------------------- */

const PREFERRED_CATEGORIES = ['工具与网站', '内容', '活动', '课程'] as const

export function projectCategory(project: any): string {
  return asText(project?.category) || '未分类'
}

export function projectDisplayName(project: any): string {
  return asText(project?.title) || asText(project?.name) || '未命名项目'
}

export function projectProgressText(project: any): string {
  return asText(project?.currentProgress) || asText(project?.doing) || asText(project?.next)
}

export function projectUpdatedMs(project: any): number {
  return (
    parseTimeMs(project?.updatedAt) ??
    parseTimeMs(project?.createdAt) ??
    parseTimeMs(project?.delivery?.updatedAt) ??
    0
  )
}

export function projectUpdatedAt(project: any): string | null {
  if (parseTimeMs(project?.updatedAt) !== null) return String(project.updatedAt)
  if (parseTimeMs(project?.createdAt) !== null) return String(project.createdAt)
  if (parseTimeMs(project?.delivery?.updatedAt) !== null) return String(project.delivery.updatedAt)
  return null
}

export function projectCategories(projects: any[]): string[] {
  const present: string[] = []
  for (const project of Array.isArray(projects) ? projects : []) {
    const category = projectCategory(project)
    if (!present.includes(category)) present.push(category)
  }
  const preferred = PREFERRED_CATEGORIES.filter((c) => present.includes(c))
  const rest = present.filter((c) => !PREFERRED_CATEGORIES.includes(c as (typeof PREFERRED_CATEGORIES)[number]))
  return ['全部', ...preferred, ...rest]
}

function compareNames(a: any, b: any): number {
  return projectDisplayName(a).localeCompare(projectDisplayName(b), 'zh')
}

export function sortProjects(
  projects: any[],
  starred: ReadonlySet<string> | readonly string[],
  mode: ProjectSortMode,
): any[] {
  const starredSet = starred instanceof Set ? starred : new Set(starred ?? [])
  const list = (Array.isArray(projects) ? projects : []).map((project, index) => ({ project, index }))
  const byUpdatedDesc = (a: (typeof list)[number], b: (typeof list)[number]) => {
    const diff = projectUpdatedMs(b.project) - projectUpdatedMs(a.project)
    return diff !== 0 ? diff : compareNames(a.project, b.project) || a.index - b.index
  }
  list.sort((a, b) => {
    if (mode === 'name') return compareNames(a.project, b.project) || a.index - b.index
    if (mode === 'pinned') {
      const pinDiff = Number(starredSet.has(String(b.project?.id))) - Number(starredSet.has(String(a.project?.id)))
      if (pinDiff !== 0) return pinDiff
    }
    return byUpdatedDesc(a, b)
  })
  return list.map((entry) => entry.project)
}

export function topProjects(projects: any[], starred: ReadonlySet<string> | readonly string[], limit = 5): any[] {
  return sortProjects(projects, starred, 'pinned').slice(0, Math.max(0, limit))
}

export function filterProjects(
  projects: any[],
  category: string,
  query: string,
  docNamesByProjectId?: Record<string, readonly string[]> | null,
): any[] {
  const q = query.trim().toLowerCase()
  return (Array.isArray(projects) ? projects : []).filter((project) => {
    if (category && category !== '全部' && projectCategory(project) !== category) return false
    if (!q) return true
    const docNames = docNamesByProjectId?.[String(project?.id)] ?? []
    const haystack = [
      project?.name,
      project?.title,
      project?.goal,
      project?.currentProgress,
      project?.doing,
      project?.next,
      project?.delivery?.name,
      ...docNames,
    ]
      .map((v) => (typeof v === 'string' ? v : ''))
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

export type DeliveryState = 'exists' | 'missing' | 'none'

export function deliveryStateOf(project: any): DeliveryState {
  const delivery = project?.delivery
  if (!delivery || typeof delivery !== 'object' || !delivery.rel) return 'none'
  return delivery.exists ? 'exists' : 'missing'
}

export function deliveryLabelOf(project: any): string {
  const state = deliveryStateOf(project)
  if (state === 'exists') {
    return asText(project.delivery?.name) || fileNameOfRel(project.delivery?.rel) || String(project.delivery.rel)
  }
  return state === 'missing' ? '原交付文件已不存在' : '尚未指定'
}

export function projectStatusLabel(status: unknown): string {
  const text = asText(status)
  switch (text) {
    case 'ongoing':
    case 'in-progress':
    case 'active':
      return '进行中'
    case 'completed':
    case 'done':
      return '已完成'
    case 'paused':
      return '已暂停'
    default:
      return text
  }
}

/* ------------------------------ starred （常用） ------------------------------ */

export function starredStorageKey(libraryKey: string): string {
  return `no996.knowledge.starred.v1:${libraryKey || 'default'}`
}

export function libraryKeyOfMeta(meta: any): string {
  return asText(meta?.libraryId) || asText(meta?.root)
}

export function parseStarredProjects(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const out: string[] = []
    for (const value of parsed) {
      if (typeof value === 'string' && value && !out.includes(value)) out.push(value)
    }
    return out
  } catch {
    return []
  }
}

export function toggleStarredProject(starred: readonly string[], projectId: string): string[] {
  if (!projectId) return [...starred]
  return starred.includes(projectId)
    ? starred.filter((id) => id !== projectId)
    : [...starred, projectId]
}

/* ---------------------------------- skills --------------------------------- */

export function skillCategories(skills: any[]): string[] {
  const out = ['全部']
  for (const skill of Array.isArray(skills) ? skills : []) {
    const category = asText(skill?.category)
    if (category && !out.includes(category)) out.push(category)
  }
  return out
}

export function filterSkills(skills: any[], category: string, query: string): any[] {
  const q = query.trim().toLowerCase()
  return (Array.isArray(skills) ? skills : []).filter((skill) => {
    if (category && category !== '全部' && asText(skill?.category) !== category) return false
    if (!q) return true
    const haystack = [skill?.name, skill?.displayName, skill?.description, skill?.category]
      .map((v) => (typeof v === 'string' ? v : ''))
      .join(' ')
      .toLowerCase()
    return haystack.includes(q)
  })
}

/* ------------------------------- recent changes ---------------------------- */

const SKILLS_ROOT = '08-AI工具与工作流/01-Skills技能库'

function changeVerb(type: string): string {
  switch (type) {
    case 'added':
      return '新增'
    case 'updated':
    case 'skill-updated':
      return '修改'
    case 'removed':
    case 'skill-removed':
      return '删除'
    case 'folder-added':
      return '新建文件夹'
    default:
      return '更新'
  }
}

function buildSummary(items: RecentChangeItem[], kind: RecentGroupKind): string {
  const segments: string[] = []
  const byVerb = new Map<string, string[]>()
  for (const item of items) {
    const verb = changeVerb(item.type)
    // The SKILL.md file itself is represented by the package event wording.
    if (kind === 'skill' && (item.name === 'SKILL' || item.type === 'skill-updated' || item.type === 'skill-removed')) {
      const label = '技能说明'
      const list = byVerb.get(verb) ?? []
      if (!list.includes(label)) list.push(label)
      byVerb.set(verb, list)
      continue
    }
    const list = byVerb.get(verb) ?? []
    if (item.name && !list.includes(item.name)) list.push(item.name)
    byVerb.set(verb, list)
  }
  for (const verb of ['新增', '修改', '删除', '新建文件夹', '更新']) {
    const names = byVerb.get(verb)
    if (!names || names.length === 0) continue
    const shown = names.slice(0, 2).join('、')
    const more = names.length > 2 ? `等 ${names.length} 个文件` : ''
    segments.push(`${verb}了${shown}${more}`)
  }
  return segments.join('，')
}

function projectOfRel(projects: any[], rel: string): any | null {
  let best: any | null = null
  for (const project of Array.isArray(projects) ? projects : []) {
    const projectRel = asText(project?.rel)
    if (!projectRel) continue
    if (rel === projectRel || rel.startsWith(`${projectRel}/`)) {
      if (!best || projectRel.length > String(best.rel).length) best = project
    }
  }
  return best
}

function skillPackageOf(rel: string, type: string): string | null {
  if (type === 'skill-updated' || type === 'skill-removed') return rel
  if (rel === SKILLS_ROOT || rel.startsWith(`${SKILLS_ROOT}/`)) {
    const rest = rel.slice(SKILLS_ROOT.length + 1)
    const first = rest.split('/')[0]
    return first ? `${SKILLS_ROOT}/${first}` : SKILLS_ROOT
  }
  return null
}

function skillTitleOf(skills: any[], packageRel: string): string {
  for (const skill of Array.isArray(skills) ? skills : []) {
    const rel = asText(skill?.rel)
    if (rel === packageRel) {
      return asText(skill?.displayName) || asText(skill?.name) || fileNameOfRel(packageRel)
    }
  }
  return fileNameOfRel(packageRel) || packageRel
}

/**
 * Group the retained change log by local day. Within a day, changes belonging
 * to one project collapse into a single row, skill-package events (and the
 * file events of the same package/revision) collapse by package directory,
 * and everything else collapses by directory. Groups sort newest-first.
 */
export function groupRecentChanges(
  changes: any[],
  projects: any[],
  skills: any[],
  now: number = Date.now(),
): RecentDay[] {
  type MutableGroup = RecentGroup & { dayKey: string }
  const byKey = new Map<string, MutableGroup>()
  for (const change of Array.isArray(changes) ? changes : []) {
    const rel = asText(change?.rel).replace(/\\/g, '/')
    const type = asText(change?.type)
    const at = asText(change?.at)
    if (!rel || !type || parseTimeMs(at) === null) continue
    const item: RecentChangeItem = {
      type,
      label: changeVerb(type),
      rel,
      name: fileNameOfRel(rel),
      at,
      revision: typeof change?.revision === 'number' ? change.revision : null,
    }
    const dayKey = localDayKey(new Date(parseTimeMs(at) as number))
    const skillPackage = skillPackageOf(rel, type)
    const project = skillPackage ? null : projectOfRel(projects, rel)
    let key: string
    let kind: RecentGroupKind
    let title: string
    let projectId: string | null = null
    let projectName: string | null = null
    let skillRel: string | null = null
    if (skillPackage) {
      kind = 'skill'
      skillRel = skillPackage
      key = `skill:${skillPackage}`
      title = skillTitleOf(skills, skillPackage)
    } else if (project) {
      kind = 'project'
      projectId = String(project.id ?? '')
      projectName = projectDisplayName(project)
      key = `project:${projectId || project.rel}`
      title = projectName
    } else {
      kind = 'material'
      const dir = dirNameOfRel(rel)
      key = `material:${dir}`
      const dirBase = dir ? fileNameOfRel(dir) : ''
      title = dirBase || item.name || rel
    }
    const groupKey = `${dayKey}|${key}`
    let group = byKey.get(groupKey)
    if (!group) {
      group = {
        key: groupKey, kind, dayKey, projectId, projectName, skillRel,
        title, summary: '', at, items: [], changeCount: 0,
      }
      byKey.set(groupKey, group)
    }
    group.items.push(item)
    if ((parseTimeMs(at) ?? 0) > (parseTimeMs(group.at) ?? 0)) group.at = at
  }

  const daysMap = new Map<string, RecentGroup[]>()
  for (const group of byKey.values()) {
    group.items.sort((a, b) => (parseTimeMs(b.at) ?? 0) - (parseTimeMs(a.at) ?? 0))
    group.changeCount = group.items.length
    group.summary = buildSummary(group.items, group.kind)
    const list = daysMap.get(group.dayKey) ?? []
    list.push(group)
    daysMap.set(group.dayKey, list)
  }
  const days: RecentDay[] = []
  for (const [dayKey, groups] of daysMap.entries()) {
    groups.sort((a, b) => (parseTimeMs(b.at) ?? 0) - (parseTimeMs(a.at) ?? 0) || a.title.localeCompare(b.title, 'zh'))
    days.push({ key: dayKey, label: formatDayLabel(groups[0]?.at ?? `${dayKey}T00:00:00`, now) || dayKey, groups })
  }
  days.sort((a, b) => b.key.localeCompare(a.key))
  return days
}

export function filterRecentDays(days: RecentDay[], kind: RecentKindFilter, query: string): RecentDay[] {
  const q = query.trim().toLowerCase()
  const out: RecentDay[] = []
  for (const day of days) {
    const groups = day.groups.filter((group) => {
      if (kind !== 'all' && group.kind !== kind) return false
      if (!q) return true
      const haystack = [
        group.title,
        group.projectName ?? '',
        group.summary,
        ...group.items.map((item) => `${item.name} ${item.rel}`),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
    if (groups.length > 0) out.push({ ...day, groups })
  }
  return out
}

/** Dated fallback history for a project that carries no explicit history[]. */
export function projectHistoryFromChanges(
  project: any,
  changes: any[],
  limit = 6,
  now: number = Date.now(),
): Array<{ date: string; text: string }> {
  const projectRel = asText(project?.rel)
  if (!projectRel || !Array.isArray(changes)) return []
  const rows = changes
    .filter((c) => {
      const rel = asText(c?.rel).replace(/\\/g, '/')
      return rel.startsWith(`${projectRel}/`) && parseTimeMs(c?.at) !== null && asText(c?.type)
    })
    .sort((a, b) => (parseTimeMs(b.at) ?? 0) - (parseTimeMs(a.at) ?? 0))
    .slice(0, Math.max(0, limit))
  return rows.map((c) => {
    const name = fileNameOfRel(asText(c.rel)) || asText(c.rel)
    return { date: formatDayLabel(c.at, now), text: `${changeVerb(asText(c.type))}了${name}` }
  })
}
