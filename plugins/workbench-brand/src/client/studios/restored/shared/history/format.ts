/**
 * Formats persisted Studio history (including older AI deliveries whose
 * summary/content is raw JSON) into article-like view data for every studio.
 * Pure presentation helpers: no network, storage, model or DOM dependency.
 */
import {
  HISTORY_PREVIEW_LABELS,
  HISTORY_PREVIEW_SKIP_KEYS,
} from './preview-config.ts'

export interface HistoryPreviewField {
  readonly label: string
  readonly value: string
}
export interface HistoryPreviewItem {
  readonly text: string
  readonly detail?: string
}
export interface HistoryPreviewBlock {
  readonly title?: string
  readonly subtitle?: string
  readonly paragraphs?: readonly string[]
  readonly fields?: readonly HistoryPreviewField[]
}
export interface HistoryPreviewSection {
  readonly id: string
  readonly label: string
  readonly kind: 'text' | 'fields' | 'items' | 'article'
  readonly text?: string
  readonly fields?: readonly HistoryPreviewField[]
  readonly items?: readonly HistoryPreviewItem[]
  readonly blocks?: readonly HistoryPreviewBlock[]
  readonly tone?: 'default' | 'candidate'
}

export interface HistoryEntryLike {
  readonly title?: unknown
  readonly summary?: unknown
  readonly data?: unknown
  readonly source?: {
    readonly delivery?: { readonly content?: unknown }
  }
}

const TITLE_KEYS = ['title', 'headline', 'subject', 'theme', 'topic'] as const
const SUBTITLE_KEYS = ['subtitle', 'summary', 'description', 'tagline'] as const
const NESTED_TITLE_KEYS = ['name', 'title', 'label', 'heading', 'role', 'segment', 'step', 'topic'] as const
const NESTED_SUBTITLE_KEYS = ['purpose', 'subtitle', 'summary', 'goal', 'description', 'tagline', 'question'] as const
const NARRATIVE_KEYS = new Set([
  'spoken', 'script', 'content', 'copy', 'text', 'body', 'manuscript', 'speech',
  'dialogue', 'lines', 'scriptText', 'output', 'rewrite', 'fullText', 'article', 'post', 'answer',
])
const NOISY_KEY = /(^id$|^ids$|_?ids?$|hash|checksum|digest|revision|timestamp|createdAt|updatedAt|savedAt)/i
const NOISY_VALUE = /^[a-f0-9]{24,}$/i

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function words(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function labelOf(key: string, nested = false): string {
  if (nested && key === 'name') return '名称'
  if (nested && key === 'title') return '标题'
  return HISTORY_PREVIEW_LABELS[key] ?? words(key)
}

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

function stripFence(text: string): string {
  const match = text.trim().match(/^```(?:json|JSON)?\s*([\s\S]*?)\s*```$/)
  return match ? match[1].trim() : text.trim()
}

/** True when a stored summary/title looks like raw JSON (complete or truncated). */
export function looksLikeStructuredText(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const text = stripFence(value)
  return text.startsWith('{') || text.startsWith('[')
}

/**
 * Parse a JSON string (including fenced JSON) into an object/array. Returns
 * null for ordinary prose or malformed/truncated JSON — callers then keep a
 * readable text fallback instead of showing invented structure.
 */
export function parseStructuredText(value: unknown): unknown | null {
  if (typeof value !== 'string') return record(value) ?? (Array.isArray(value) ? value : null)
  let text = stripFence(value)
  if (!text || (!text.startsWith('{') && !text.startsWith('['))) return null
  try {
    let parsed: unknown = JSON.parse(text)
    if (typeof parsed === 'string') {
      const inner = stripFence(parsed)
      if (inner.startsWith('{') || inner.startsWith('[')) {
        try { parsed = JSON.parse(inner) } catch { return null }
      }
    }
    return parsed !== null && typeof parsed === 'object' ? parsed : null
  } catch { /* try concatenated JSON documents below */ }
  // Some older deliveries/items contain two or more complete JSON objects
  // back-to-back separated by blank lines. Parse each top-level document.
  const documents: string[] = []
  let cursor = 0
  while (cursor < text.length) {
    while (cursor < text.length && /\s/.test(text[cursor])) cursor += 1
    if (cursor >= text.length) break
    if (text[cursor] !== '{' && text[cursor] !== '[') return null
    let depth = 0
    let inString = false
    let escaped = false
    let end = -1
    for (let i = cursor; i < text.length; i += 1) {
      const ch = text[i]
      if (inString) {
        if (escaped) escaped = false
        else if (ch === '\\') escaped = true
        else if (ch === '"') inString = false
        continue
      }
      if (ch === '"') { inString = true; continue }
      if (ch === '{' || ch === '[') depth += 1
      else if (ch === '}' || ch === ']') {
        depth -= 1
        if (depth === 0) { end = i + 1; break }
      }
    }
    if (end < 0) return null
    documents.push(text.slice(cursor, end))
    cursor = end
  }
  if (documents.length < 2) return null
  const parsedDocuments: unknown[] = []
  for (const document of documents) {
    try {
      const parsed: unknown = JSON.parse(document)
      if (parsed === null || typeof parsed !== 'object') return null
      parsedDocuments.push(parsed)
    } catch { return null }
  }
  return parsedDocuments
}

function decodeJsonFragment(raw: string): string {
  try {
    const decoded: unknown = JSON.parse(`"${raw}"`)
    return typeof decoded === 'string' ? decoded : ''
  } catch {
    return raw
  }
}

/** Recover readable string values from a truncated raw-JSON summary. */
export function salvageStructuredSummary(raw: string): string {
  const fragments: string[] = []
  const pair = /"((?:\\.|[^"\\])*)"\s*:\s*"((?:\\.|[^"\\])*)"/g
  let match: RegExpExecArray | null
  while ((match = pair.exec(raw)) !== null && fragments.length < 8) {
    const key = decodeJsonFragment(match[1])
    const value = collapse(decodeJsonFragment(match[2]))
    if (!value || NOISY_KEY.test(key) || NOISY_VALUE.test(value) || /^(https?:|\/|data:)/.test(value)) continue
    if (/^[a-f0-9-]{16,}$/i.test(value)) continue
    if (!fragments.includes(value)) fragments.push(value)
  }
  return fragments.join(' · ')
}

function primitive(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  return ''
}

function isPrimitive(value: unknown): boolean {
  return value === null || ['string', 'number', 'boolean'].includes(typeof value)
}

function inline(value: unknown, depth = 0): string {
  if (isPrimitive(value)) {
    if (value === null || value === undefined) return ''
    const text = primitive(value)
    return text.startsWith('{') || text.startsWith('[') ? '' : text
  }
  if (depth > 2) return ''
  if (Array.isArray(value)) {
    return value.map((entry) => inline(entry, depth + 1)).filter(Boolean).join('、')
  }
  const item = record(value)
  if (!item) return ''
  return Object.entries(item)
    .filter(([key, entry]) => entry !== null && entry !== undefined && !skipKey(key, entry))
    .map(([key, entry]) => `${labelOf(key, true)}：${inline(entry, depth + 1)}`)
    .filter((text) => !text.endsWith('：'))
    .join('；')
}

function skipKey(key: string, value: unknown): boolean {
  if (HISTORY_PREVIEW_SKIP_KEYS.has(key) || NOISY_KEY.test(key)) return true
  if (typeof value === 'string' && NOISY_VALUE.test(value.trim())) return true
  return false
}

/** Human summary for a structured payload (one short line, no braces/quotes). */
export function summarizeStructured(value: unknown): string {
  let text = ''
  if (Array.isArray(value)) {
    const records = value.filter(record)
    if (records.length === value.length && records.length > 0) {
      const names = records.map((item) => nestedTitle(item)).filter(Boolean)
      text = names.length
        ? `共 ${value.length} 项 · ${names.slice(0, 3).join(' / ')}${value.length > 3 ? ' 等' : ''}`
        : value.map((item) => inline(item)).filter(Boolean).join(' · ')
    } else {
      text = value.map((item) => inline(item)).filter(Boolean).join('、')
    }
  } else {
    const item = record(value)
    if (item) {
      const headline = firstText(item, [...TITLE_KEYS, 'name'])
      const summary = typeof item.summary === 'string' && !looksLikeStructuredText(item.summary)
        ? collapse(item.summary)
        : firstText(item, ['subtitle', 'tagline', 'description'])
      const arrays = Object.entries(item)
        .filter(([key, entry]) => Array.isArray(entry) && entry.length > 0 && !skipKey(key, entry))
      const objectArray = arrays.find(([, entry]) =>
        (entry as unknown[]).every((v) => record(v)) &&
        (entry as unknown[]).some((v) => nestedTitle(record(v) as Record<string, unknown>)))
      if (objectArray) {
        const [key, entry] = objectArray
        const list = entry as unknown[]
        const names = list.map((v) => record(v) ? nestedTitle(record(v) as Record<string, unknown>) : primitive(v))
          .filter(Boolean)
        const listSummary = `${labelOf(key)} ${list.length} 项 · ${names.slice(0, 3).join(' / ')}${list.length > 3 ? ' 等' : ''}`
        text = headline ? `${headline} · ${listSummary}` : listSummary
      } else if (headline && summary) {
        text = `${headline} · ${summary}`
      } else if (summary) {
        text = summary
      } else if (headline) {
        const content = firstText(item, ['content', 'body', 'text', 'answer'])
        text = content ? `${headline} · ${content.slice(0, 48)}` : headline
      } else if (arrays.length > 0) {
        const [key, entry] = arrays[0]
        const list = entry as unknown[]
        const names = list.map((v) => inline(v)).filter(Boolean)
        text = `${labelOf(key)} ${list.length} 项${names.length ? ` · ${names.slice(0, 3).join(' / ')}` : ''}`
      } else {
        const fields = scalarFields(item).slice(0, 3).map((field) => `${field.label}：${field.value}`)
        text = fields.join(' · ')
      }
    } else {
      text = primitive(value)
    }
  }
  const clean = collapse(text).replace(/^[{\[]|[}\]]$/g, '')
  return clean.length > 180 ? `${clean.slice(0, 179)}…` : clean
}

function firstText(item: Record<string, unknown>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = item[key]
    if (typeof value === 'string') {
      const text = collapse(value)
      if (text && !looksLikeStructuredText(text) && !NOISY_VALUE.test(text)) return text
    }
  }
  return ''
}

function nestedTitle(item: Record<string, unknown>): string {
  for (const key of NESTED_TITLE_KEYS) {
    const value = item[key]
    if (typeof value === 'string') {
      const text = collapse(value)
      if (text && !looksLikeStructuredText(text) && !NOISY_VALUE.test(text)) return text.slice(0, 48)
    }
  }
  return ''
}

function scalarFields(item: Record<string, unknown>): HistoryPreviewField[] {
  const fields: HistoryPreviewField[] = []
  for (const [key, value] of Object.entries(item)) {
    if (skipKey(key, value) || NARRATIVE_KEYS.has(key) || TITLE_KEYS.includes(key as typeof TITLE_KEYS[number]) ||
      SUBTITLE_KEYS.includes(key as typeof SUBTITLE_KEYS[number])) continue
    if (value === null || value === undefined || typeof value === 'function') continue
    const text = inline(value)
    if (!text || NOISY_VALUE.test(text) || looksLikeStructuredText(text)) continue
    fields.push({ label: labelOf(key), value: text })
  }
  return fields
}

function blockFromRecord(item: Record<string, unknown>): HistoryPreviewBlock {
  let title = ''
  let titleKey = ''
  for (const key of NESTED_TITLE_KEYS) {
    if (typeof item[key] === 'string' && collapse(item[key] as string)) {
      title = collapse(item[key] as string)
      titleKey = key
      break
    }
  }
  let subtitle = ''
  let subtitleKey = ''
  for (const key of NESTED_SUBTITLE_KEYS) {
    if (key === titleKey) continue
    if (typeof item[key] === 'string' && collapse(item[key] as string)) {
      subtitle = collapse(item[key] as string)
      subtitleKey = key
      break
    }
  }
  const paragraphs: string[] = []
  const fields: HistoryPreviewField[] = []
  for (const [key, value] of Object.entries(item)) {
    if (key === titleKey || key === subtitleKey || skipKey(key, value)) continue
    if (value === null || value === undefined || typeof value === 'function') continue
    if (NARRATIVE_KEYS.has(key)) {
      const text = inline(value)
      if (text) paragraphs.push(text)
      continue
    }
    // Arrays of long sentences inside an item are body text, not a tag list.
    if (Array.isArray(value) && value.length > 0) {
      const strings = value.map(primitive)
      if (strings.every(Boolean) && strings.some((text) => text.length > 36)) {
        paragraphs.push(strings.join('\n'))
        continue
      }
    }
    const text = inline(value)
    if (!text || NOISY_VALUE.test(text) || looksLikeStructuredText(text)) continue
    fields.push({ label: labelOf(key, true), value: text })
  }
  return {
    ...(title ? { title } : {}),
    ...(subtitle ? { subtitle } : {}),
    ...(paragraphs.length ? { paragraphs } : {}),
    ...(fields.length ? { fields } : {}),
  }
}

function hasBlockContent(block: HistoryPreviewBlock): boolean {
  return Boolean(block.title || block.subtitle || block.paragraphs?.length || block.fields?.length)
}

/**
 * Build readable sections from arbitrary JSON data. Object arrays such as
 * live-script segments become article blocks with headings, purpose lines,
 * spoken paragraphs and compact metadata — never serialized JSON.
 */
export function structuredSections(
  value: unknown,
  options: { readonly idPrefix?: string; readonly defaultLabel?: string } = {},
): HistoryPreviewSection[] {
  const prefix = options.idPrefix ?? 'structured'
  const defaultLabel = options.defaultLabel ?? '内容正文'
  if (Array.isArray(value)) {
    if (value.length === 0) return []
    const expanded = value.flatMap((entry) => {
      if (typeof entry !== 'string') return [entry]
      const parsed = parseStructuredText(entry)
      if (!parsed) return [entry]
      return Array.isArray(parsed) ? parsed : [parsed]
    })
    if (expanded.every(isPrimitive)) {
      const items = expanded.map((entry) => primitive(entry)).filter(Boolean).map((text) => ({ text }))
      return items.length ? [{ id: prefix, label: defaultLabel, kind: 'items', items }] : []
    }
    const blocks = expanded
      .map((entry) => record(entry) ? blockFromRecord(record(entry) as Record<string, unknown>) : { paragraphs: [inline(entry)] })
      .filter(hasBlockContent)
    return blocks.length ? [{ id: prefix, label: defaultLabel, kind: 'article', blocks }] : []
  }
  const item = record(value)
  if (!item) return []
  const sections: HistoryPreviewSection[] = []
  const overview: HistoryPreviewBlock = {}
  let title = ''
  let subtitle = ''
  const paragraphs: string[] = []
  const fields: HistoryPreviewField[] = []
  for (const [key, entry] of Object.entries(item)) {
    if (entry === null || entry === undefined || skipKey(key, entry)) continue
    if (typeof entry === 'string') {
      const parsed = parseStructuredText(entry)
      if (parsed) {
        sections.push(...structuredSections(parsed, { idPrefix: `${prefix}-${key}`, defaultLabel: labelOf(key) }))
        continue
      }
    }
    if (Array.isArray(entry)) {
      if (entry.length === 0) continue
      const expanded = entry.flatMap((v) => {
        if (typeof v !== 'string') return [v]
        const parsed = parseStructuredText(v)
        if (!parsed) return [v]
        return Array.isArray(parsed) ? parsed : [parsed]
      })
      if (expanded.every(isPrimitive)) {
        const items = expanded.map((v) => primitive(v)).filter(Boolean).map((text) => ({ text }))
        if (items.length) sections.push({ id: `${prefix}-${key}`, label: labelOf(key), kind: 'items', items })
      } else {
        const blocks = expanded
          .map((v) => record(v) ? blockFromRecord(record(v) as Record<string, unknown>) : { paragraphs: [inline(v)] })
          .filter(hasBlockContent)
        if (blocks.length) sections.push({ id: `${prefix}-${key}`, label: labelOf(key), kind: 'article', blocks })
      }
      continue
    }
    if (typeof entry === 'object') {
      const nested = record(entry)
      if (nested) {
        const block = blockFromRecord(nested)
        if (hasBlockContent(block)) sections.push({ id: `${prefix}-${key}`, label: labelOf(key), kind: 'article', blocks: [block] })
      }
      continue
    }
    const text = inline(entry)
    if (!text) continue
    if (!title && TITLE_KEYS.includes(key as typeof TITLE_KEYS[number]) && !looksLikeStructuredText(text)) {
      title = collapse(text)
      continue
    }
    if (!subtitle && SUBTITLE_KEYS.includes(key as typeof SUBTITLE_KEYS[number])) {
      subtitle = collapse(text)
      continue
    }
    if (NARRATIVE_KEYS.has(key)) {
      paragraphs.push(text)
      continue
    }
    if (looksLikeStructuredText(text) || NOISY_VALUE.test(text)) continue
    fields.push({ label: labelOf(key), value: text })
  }
  if (title) overview.title = title
  if (subtitle) overview.subtitle = subtitle
  if (paragraphs.length) overview.paragraphs = paragraphs
  if (hasBlockContent(overview)) {
    sections.unshift({ id: `${prefix}-overview`, label: defaultLabel, kind: 'article', blocks: [overview] })
  }
  if (fields.length) {
    sections.push({ id: `${prefix}-fields`, label: sections.length ? '补充信息' : defaultLabel, kind: 'fields', fields })
  }
  return sections
}

/** Flatten preview sections to plain text for dedupe/search helpers. */
export function structuredPlainText(sections: readonly HistoryPreviewSection[]): string {
  const lines: string[] = []
  for (const section of sections) {
    if (section.text) lines.push(section.text)
    for (const field of section.fields ?? []) lines.push(`${field.label}：${field.value}`)
    for (const item of section.items ?? []) {
      lines.push(item.text)
      if (item.detail) lines.push(item.detail)
    }
    for (const block of section.blocks ?? []) {
      if (block.title) lines.push(block.title)
      if (block.subtitle) lines.push(block.subtitle)
      for (const paragraph of block.paragraphs ?? []) lines.push(paragraph)
      for (const field of block.fields ?? []) lines.push(`${field.label}：${field.value}`)
    }
  }
  return lines.join('\n')
}

/** True when at least one meaningful delivery fragment is already visible. */
export function textAlreadyContains(existing: string, candidate: string): boolean {
  const haystack = collapse(existing)
  if (!haystack || !candidate.trim()) return false
  const fragments = candidate.split(/\n+/).map(collapse).filter((text) => text.length >= 8 && !/^\d+$/.test(text))
  if (!fragments.length) return false
  return fragments.some((text) => haystack.includes(text.slice(0, 28)))
}

/** Human title of a history entry; raw JSON titles fall back to extracted headline. */
export function historyEntryTitle(entry: HistoryEntryLike): string {
  const raw = typeof entry.title === 'string' ? entry.title.trim() : ''
  if (!raw) return '创作版本'
  if (!looksLikeStructuredText(raw)) return raw
  const parsed = parseStructuredText(raw)
  if (parsed && !Array.isArray(parsed)) {
    const item = record(parsed)
    const headline = item ? firstText(item, [...TITLE_KEYS, 'name']) : ''
    if (headline) return headline.slice(0, 120)
  }
  const salvaged = salvageStructuredSummary(raw)
  return salvaged ? salvaged.slice(0, 80) : '创作版本'
}

/**
 * Human summary of a history entry. Older AI deliveries stored a raw,
 * sometimes truncated JSON snippet as the summary; prefer the verified full
 * delivery payload, then recover readable values from the stored snippet.
 */
export function historyEntrySummary(entry: HistoryEntryLike): string | undefined {
  const rawSummary = typeof entry.summary === 'string' ? entry.summary.trim() : ''
  const deliveryRaw = entry.source?.delivery?.content
  const deliveryStructured = typeof deliveryRaw === 'string' ? parseStructuredText(deliveryRaw) : null
  if (rawSummary && looksLikeStructuredText(rawSummary)) {
    const parsed = parseStructuredText(rawSummary)
    if (parsed) {
      const summary = summarizeStructured(parsed)
      if (summary) return summary
    }
    if (deliveryStructured) {
      const summary = summarizeStructured(deliveryStructured)
      if (summary) return summary
    }
    const salvaged = salvageStructuredSummary(rawSummary)
    if (salvaged) return salvaged.length > 180 ? `${salvaged.slice(0, 179)}…` : salvaged
  }
  if (rawSummary) return collapse(rawSummary)
  if (deliveryStructured) {
    const summary = summarizeStructured(deliveryStructured)
    if (summary) return summary
  }
  if (typeof deliveryRaw === 'string' && deliveryRaw.trim()) return collapse(deliveryRaw).slice(0, 180)
  return undefined
}
