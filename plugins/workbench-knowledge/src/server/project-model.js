/**
 * No996 Workbench Knowledge — pure project template model.
 *
 * Knows the on-disk project layout (`04-业务项目/[分类]/<项目>/00-项目说明/README.md`,
 * with the classification layer optional for legacy folders), the frontmatter
 * keys a project README may carry, and the small history-line grammar. No IO:
 * the library supplies collected paths and file contents, this module only
 * classifies and parses so discovery stays unit-testable without a Host.
 */
import { resolve } from 'node:path'
import { PROJECT_SUBDIRS, RESERVED_OBJECT_KEYS } from './config.js'
import { normalizeField, oneLine, parseFrontmatter, sectionValue, sha256 } from './util.js'

export const PROJECT_ROOT_DIR = '04-业务项目'
export const PROJECT_README_DIR = '00-项目说明'
export const PROJECT_README_NAME = 'README.md'
export const PROJECT_MIN_TEMPLATE_SUBDIRS = 4

/** Stable registration id for a project at `rel` inside `root` (existing formula). */
export function projectIdForRel(root, rel) {
  return `prj_${sha256(`${resolve(root)}:${rel}`).slice(0, 12)}`
}

/** A frontmatter project_id is only trusted when it is a short, safe token. */
export function validProjectId(value) {
  if (typeof value !== 'string') return null
  const id = value.trim()
  if (!id || id.length < 3 || id.length > 80) return null
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(id)) return null
  if (RESERVED_OBJECT_KEYS.has(id)) return null
  return id
}

/**
 * Map a scanned README path to its project, or null when the path is not a
 * project template location. Accepts exactly two depths:
 * `04-业务项目/<项目>/00-项目说明/README.md` (legacy, no classification) and
 * `04-业务项目/<分类>/<项目>/00-项目说明/README.md`.
 */
export function projectFromReadmeRel(rel) {
  if (typeof rel !== 'string' || !rel) return null
  const parts = rel.split('/')
  if (parts[parts.length - 1] !== PROJECT_README_NAME) return null
  if (parts[parts.length - 2] !== PROJECT_README_DIR) return null
  if (parts[0] !== PROJECT_ROOT_DIR) return null
  if (parts.length === 4) {
    const name = parts[1]
    if (!name) return null
    return { rel: parts.slice(0, 2).join('/'), name, categorySegment: null }
  }
  if (parts.length === 5) {
    const category = parts[1]
    const name = parts[2]
    if (!category || !name) return null
    return { rel: parts.slice(0, 3).join('/'), name, categorySegment: category }
  }
  return null
}

/** Trimmed scalar frontmatter value for the first present key, else null. */
export function frontmatterScalar(data, keys) {
  for (const key of keys) {
    const value = data?.[key]
    if (typeof value !== 'string') continue
    const trimmed = value.trim()
    if (trimmed) return trimmed
  }
  return null
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DATE_TIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/

/** Keep date/datetime frontmatter values verbatim; anything else is not a date. */
export function projectDateValue(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (DATE_ONLY.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00.000Z`)
    return Number.isNaN(parsed.getTime()) ? null : trimmed
  }
  if (DATE_TIME.test(trimmed)) {
    const parsed = new Date(trimmed.includes('T') ? trimmed : trimmed.replace(' ', 'T'))
    return Number.isNaN(parsed.getTime()) ? null : trimmed
  }
  return null
}

function headingTitle(body) {
  for (const line of String(body ?? '').split(/\r?\n/)) {
    const match = /^#\s+(.+?)\s*$/.exec(line)
    if (match && match[1].trim()) return match[1].trim()
    if (/^#{2,6}\s/.test(line)) break
  }
  return null
}

/**
 * Parse a project README into the descriptive fields the panel consumes.
 * Missing sections stay empty strings; nothing is inferred from other files.
 */
export function parseProjectReadme(text, fallbackName = '') {
  const fm = parseFrontmatter(text)
  const data = fm.data || {}
  const body = fm.body || ''
  const section = (...titles) => {
    for (const title of titles) {
      const value = sectionValue(body, title)
      if (value) return value
    }
    return ''
  }
  return {
    data,
    title: frontmatterScalar(data, ['title']) || headingTitle(body) || (fallbackName || ''),
    category: frontmatterScalar(data, ['category']),
    owner: normalizeField(data.owner),
    status: frontmatterScalar(data, ['status']),
    startedAt: projectDateValue(data.started_at),
    updatedAt: projectDateValue(data.updated_at),
    projectId: validProjectId(data.project_id),
    goal: section('目标'),
    currentProgress: section('当前进展', '进展'),
    completed: section('已完成'),
    doing: section('正在做'),
    next: section('下一步'),
    background: section('说明', '项目背景'),
    history: parseProjectHistory(sectionValue(body, '项目历程')),
  }
}

/**
 * Parse `项目历程` lines: `- YYYY-MM-DD | 事件` or `- YYYY-MM-DD：事件`
 * (full-width/ASCII colon). Non-matching lines are skipped, order preserved.
 */
export function parseProjectHistory(text) {
  const history = []
  for (const line of String(text ?? '').split(/\r?\n/)) {
    const match = /^\s*[-*]\s*(\d{4}-\d{2}-\d{2})\s*(?:\||：|:)\s*(.+?)\s*$/.exec(line)
    if (!match) continue
    const event = match[2].trim()
    if (event) history.push({ date: match[1], text: event })
  }
  return history
}

/** Qualifies an unregistered README as a project without a trusted project_id. */
export function readmeQualifiesAsProject(parsed, presentSubdirCount) {
  if (!parsed) return false
  if (parsed.projectId) return true
  return Boolean(parsed.title && parsed.goal && Number(presentSubdirCount) >= PROJECT_MIN_TEMPLATE_SUBDIRS)
}

/** Count standard project subdirectories present in the collected directory set. */
export function presentProjectSubdirs(rel, dirSet) {
  let count = 0
  for (const sub of PROJECT_SUBDIRS) {
    if (dirSet.has(`${rel}/${sub}`)) count += 1
  }
  return count
}

/** Serialize history input (`[{date, text}]` or string lines) into README lines. */
export function formatProjectHistory(history) {
  if (!Array.isArray(history)) return []
  const lines = []
  for (const item of history) {
    let date = null
    let text = ''
    if (typeof item === 'string') {
      const parsed = parseProjectHistory(item)
      if (parsed[0]) { date = parsed[0].date; text = parsed[0].text }
    } else if (item && typeof item === 'object') {
      date = projectDateValue(typeof item.date === 'string' ? item.date : null)
      text = oneLine(item.text, 500)
    }
    if (date && DATE_ONLY.test(date) && text) lines.push(`- ${date} | ${text}`)
  }
  return lines
}
