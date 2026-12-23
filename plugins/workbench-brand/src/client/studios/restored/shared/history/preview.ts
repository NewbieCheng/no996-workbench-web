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

export interface HistoryPreviewField {
  readonly label: string
  readonly value: string
}
export interface HistoryPreviewItem {
  readonly text: string
  readonly detail?: string
}
export interface HistoryPreviewSection {
  readonly id: string
  readonly label: string
  readonly kind: 'text' | 'fields' | 'items'
  readonly text?: string
  readonly fields?: readonly HistoryPreviewField[]
  readonly items?: readonly HistoryPreviewItem[]
  readonly tone?: 'default' | 'candidate'
}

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

/** Turn persisted page data (and optional verified delivery text) into sections. */
export function buildHistoryPreview(
  _pageId: string,
  rawData: unknown,
  delivery?: { readonly content?: string; readonly title?: string; readonly skillName?: string },
): HistoryPreviewSection[] {
  const sections: HistoryPreviewSection[] = []
  const data = record(rawData)
  if (data) {
    const fields = fieldsOf(data)
    if (fields.length) sections.push({ id: 'fields', label: '内容要点', kind: 'fields', fields })

    for (const [key, value] of Object.entries(data)) {
      if (!Array.isArray(value) || value.length === 0 || HISTORY_PREVIEW_SKIP_KEYS.has(key)) continue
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
      const text = readable(value)
      if (text && HISTORY_PREVIEW_TEXT_KEYS.has(key)) {
        sections.unshift({ id: `text-${key}`, label: labelOf(key), kind: 'text', text })
      }
    }
  }

  const deliveryText = delivery?.content?.trim() ?? ''
  if (deliveryText) {
    const trimmed = deliveryText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim()
    let structured = false
    try {
      const parsed = JSON.parse(trimmed)
      structured = parsed !== null && typeof parsed === 'object'
    } catch { structured = false }
    if (!structured) {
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
