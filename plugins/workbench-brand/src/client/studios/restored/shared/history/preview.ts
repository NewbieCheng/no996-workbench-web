/**
 * Human-readable projection of a persisted Studio version for the unified
 * history reader. Pure view-model only: no network, storage writes or AI.
 * Unknown fields are omitted rather than leaking ids/hashes into the reading UI.
 */
import {
  HISTORY_PREVIEW_LABELS,
  HISTORY_PREVIEW_SKIP_KEYS,
  HISTORY_PREVIEW_TEXT_KEYS,
} from './preview-config.ts'
import {
  parseStructuredText,
  structuredPlainText,
  structuredSections,
  textAlreadyContains,
  type HistoryPreviewField,
  type HistoryPreviewItem,
  type HistoryPreviewSection,
} from './format.ts'

export type {
  HistoryPreviewBlock,
  HistoryPreviewField,
  HistoryPreviewItem,
  HistoryPreviewSection,
} from './format.ts'

/** Array fields that carry richer article-like objects than plain text lists. */
const STRUCTURED_LIST_KEYS: ReadonlySet<string> = new Set([
  'segments', 'chapters', 'steps', 'slides', 'shots', 'scenes', 'sections', 'blocks',
  'weeks', 'daily', 'plans', 'schedule', 'outlineBlocks', 'products', 'sellingPoints',
  'suggestions', 'highlights', 'points', 'insights', 'risks',
])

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

function labelOf(key: string): string {
  return HISTORY_PREVIEW_LABELS[key] ?? words(key)
}

function readable(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    return value.map((entry) => {
      if (typeof entry === 'string') return entry.trim()
      const item = record(entry)
      if (!item) return ''
      for (const key of ['text', 'title', 'copy', 'label', 'name', 'value']) {
        if (typeof item[key] === 'string' && item[key].trim()) return item[key].trim()
      }
      return fieldsOf(item).map((field) => `${field.label}：${field.value}`).join('\n')
    }).filter(Boolean).join('\n')
  }
  const item = record(value)
  if (!item) return ''
  return fieldsOf(item).map((field) => `${field.label}：${field.value}`).join('\n')
}

function fieldsOf(source: Record<string, unknown>, prefix = ''): HistoryPreviewField[] {
  const fields: HistoryPreviewField[] = []
  for (const [key, value] of Object.entries(source)) {
    if (HISTORY_PREVIEW_SKIP_KEYS.has(key) || HISTORY_PREVIEW_TEXT_KEYS.has(key) || value === null || value === undefined) continue
    if (Array.isArray(value) || (typeof value === 'object')) {
      if (key === 'profile' || key === 'modules' || key === 'params') {
        const nested = record(value)
        if (nested) fields.push(...fieldsOf(nested, prefix))
      }
      continue
    }
    const text = readable(value)
    if (!text || /^[a-f0-9]{24,}$/i.test(text)) continue
    if (typeof value === 'string' && parseStructuredText(value)) continue
    fields.push({ label: labelOf(key), value: text })
  }
  return fields
}

function itemList(value: readonly unknown[], key: string): HistoryPreviewItem[] {
  const items: HistoryPreviewItem[] = []
  for (const raw of value) {
    if (typeof raw === 'string' && raw.trim()) { items.push({ text: raw.trim() }); continue }
    const item = record(raw)
    if (!item) continue
    let text = ''
    for (const candidate of ['text', 'title', 'copy', 'manuscript', 'script', 'content', 'value', 'name', 'description']) {
      if (typeof item[candidate] === 'string' && item[candidate].trim()) { text = item[candidate].trim(); break }
    }
    if (!text && key === 'screens' && typeof item.copy === 'string') text = item.copy.trim()
    if (!text) {
      const nested = fieldsOf(item)
      if (nested.length) items.push({ text: nested.map((field) => `${field.label}：${field.value}`).join('\n') })
      continue
    }
    const details: string[] = []
    if (typeof item.evidence === 'string' && item.evidence.trim()) details.push(`依据：${item.evidence.trim()}`)
    if (key === 'screens' && typeof item.copy === 'string' && item.copy.trim() && item.copy.trim() !== text) {
      details.push(item.copy.trim())
    }
    if (typeof item.summary === 'string' && item.summary.trim() && item.summary.trim() !== text) details.push(item.summary.trim())
    if (typeof item.field === 'string' && item.field.trim() && !HISTORY_PREVIEW_LABELS[item.field]) details.push(labelOf(item.field))
    items.push({ text, ...(details.length ? { detail: details.join('\n') } : {}) })
  }
  return items
}

/** Arrays of older "AI items" sometimes contain JSON strings; unwrap them. */
function parsedStructuredItems(value: readonly unknown[]): unknown[] | null {
  let changed = false
  const mapped: unknown[] = []
  for (const raw of value) {
    if (typeof raw === 'string') {
      const parsed = parseStructuredText(raw)
      if (parsed) {
        changed = true
        if (Array.isArray(parsed)) mapped.push(...parsed)
        else mapped.push(parsed)
        continue
      }
      mapped.push(raw)
      continue
    }
    const item = record(raw)
    if (item) {
      let replaced = false
      for (const candidate of ['text', 'title', 'copy', 'manuscript', 'script', 'content', 'value', 'name', 'description']) {
        const text = item[candidate]
        if (typeof text !== 'string') continue
        const parsed = parseStructuredText(text)
        if (parsed) {
          changed = true
          replaced = true
          if (Array.isArray(parsed)) mapped.push(...parsed)
          else mapped.push(parsed)
          break
        }
      }
      if (replaced) continue
    }
    mapped.push(raw)
  }
  return changed ? mapped : null
}

/** Turn persisted page data (and optional verified delivery text) into sections. */
export function buildHistoryPreview(
  _pageId: string,
  rawData: unknown,
  delivery?: { readonly content?: string; readonly title?: string; readonly skillName?: string },
): HistoryPreviewSection[] {
  const sections: HistoryPreviewSection[] = []
  const data = record(rawData)
  // Some older entries (or imported drafts) persisted the payload itself as a
  // JSON string/array instead of page fields. Render it as readable content.
  if (!data) {
    const parsedRaw = parseStructuredText(rawData)
    if (parsedRaw) {
      sections.push(...structuredSections(parsedRaw, { idPrefix: 'record', defaultLabel: '内容正文' }))
    }
  }
  if (data) {
    const fields = fieldsOf(data)
    if (fields.length) sections.push({ id: 'fields', label: '内容要点', kind: 'fields', fields })

    // Structured values stored inside fields: serialized arrays/objects are
    // formatted as sections/blocks, while profile/modules/params keep their
    // existing flattened field projection.
    for (const [key, value] of Object.entries(data)) {
      if (HISTORY_PREVIEW_SKIP_KEYS.has(key) || key === 'profile' || key === 'modules' || key === 'params') continue
      if (typeof value === 'string') {
        const parsed = parseStructuredText(value)
        if (parsed) {
          const label = labelOf(key)
          sections.push(...structuredSections(parsed, { idPrefix: `structured-${key}`, defaultLabel: label }))
        }
        continue
      }
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        sections.push(...structuredSections(value, { idPrefix: `structured-${key}`, defaultLabel: labelOf(key) }))
      }
    }

    for (const [key, value] of Object.entries(data)) {
      if (!Array.isArray(value) || value.length === 0 || HISTORY_PREVIEW_SKIP_KEYS.has(key)) continue
      const parsedItems = parsedStructuredItems(value)
      if (parsedItems) {
        sections.push(...structuredSections(parsedItems, { idPrefix: `structured-${key}`, defaultLabel: labelOf(key) }))
        continue
      }
      if (STRUCTURED_LIST_KEYS.has(key) && value.some((entry) => record(entry))) {
        sections.push(...structuredSections(value, { idPrefix: `structured-${key}`, defaultLabel: labelOf(key) }))
        continue
      }
      const items = itemList(value, key)
      if (!items.length) continue
      sections.push({
        id: `list-${key}`,
        label: labelOf(key),
        kind: 'items',
        items,
        ...(key === 'candidates' ? { tone: 'candidate' as const } : {}),
      })
    }
    // Narrative fields are the main reading surface after structured fields.
    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value) || value === null || value === undefined || HISTORY_PREVIEW_SKIP_KEYS.has(key)) continue
      if (record(value)) continue
      if (typeof value === 'string' && parseStructuredText(value)) continue
      const text = readable(value)
      if (text && HISTORY_PREVIEW_TEXT_KEYS.has(key)) {
        sections.unshift({ id: `text-${key}`, label: labelOf(key), kind: 'text', text })
      }
    }
  }

  const deliveryText = delivery?.content?.trim() ?? ''
  if (deliveryText) {
    const parsed = parseStructuredText(deliveryText)
    if (parsed) {
      const structured = structuredSections(parsed, {
        idPrefix: 'delivery',
        defaultLabel: sections.length > 0 ? '交付结果' : '本次交付内容',
      })
      const candidateText = structuredPlainText(structured)
      const existingText = structuredPlainText(sections)
      if (structured.length > 0 && !textAlreadyContains(existingText, candidateText)) {
        sections.push(...structured)
      }
    } else {
      const trimmed = deliveryText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim()
      const alreadyShown = sections.some((section) =>
        section.text?.includes(trimmed) || section.items?.some((item) => item.text.includes(trimmed)))
      if (!alreadyShown) {
        sections.push({
          id: 'delivery-original',
          label: sections.length > 0 ? '交付原文' : '本次交付内容',
          kind: 'text',
          text: trimmed,
        })
      }
    }
  }
  return sections
}
