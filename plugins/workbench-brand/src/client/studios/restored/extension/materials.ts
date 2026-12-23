/**
 * 采集与素材页的宿主素材引用规则：清洗、去重、搜索、已选过滤与引用失效清理。
 *
 * 仅处理宿主转发的 `context.materials`，不读取本地存储、不发起网络请求。
 */
import type { StudioReference } from '../../types.ts'

export interface MaterialEntry {
  readonly key: string
  readonly id: string
  readonly label: string
  readonly version: string
  readonly hint: string
  readonly ref: StudioReference
}

export interface NormalizedMaterials {
  readonly entries: readonly MaterialEntry[]
  readonly invalidCount: number
  readonly duplicateCount: number
}

/** Unique per ID + version; identical references are shown once. */
export function materialKeyOf(id: string, version: string): string {
  return version ? `${id}@${version}` : id
}

export function normalizeMaterials(input: readonly StudioReference[] | undefined): NormalizedMaterials {
  if (!Array.isArray(input)) return { entries: [], invalidCount: 0, duplicateCount: 0 }
  const seen = new Set<string>()
  const entries: MaterialEntry[] = []
  let invalidCount = 0
  let duplicateCount = 0
  for (const item of input) {
    if (!item || typeof item !== 'object') {
      invalidCount += 1
      continue
    }
    const id = typeof item.id === 'string' ? item.id.trim().slice(0, 120) : ''
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 120) : ''
    if (!id || !label) {
      invalidCount += 1
      continue
    }
    const version = typeof item.version === 'string' ? item.version.trim().slice(0, 40) : ''
    const hint = typeof item.hint === 'string' ? item.hint.trim().slice(0, 240) : ''
    const key = materialKeyOf(id, version)
    if (seen.has(key)) {
      duplicateCount += 1
      continue
    }
    seen.add(key)
    entries.push({ key, id, label, version, hint, ref: item })
  }
  return { entries, invalidCount, duplicateCount }
}

export function matchesQuery(entry: MaterialEntry, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [entry.label, entry.id, entry.version, entry.hint].some((text) =>
    text.toLowerCase().includes(needle),
  )
}

export function materialTextOf(entry: MaterialEntry): string {
  return `${entry.label}（ID：${entry.id}，版本：${entry.version || '未标注'}）${entry.hint ? `：${entry.hint}` : ''}`
}

export function selectedMaterialEntries(
  entries: readonly MaterialEntry[],
  selectedKeys: ReadonlySet<string>,
): MaterialEntry[] {
  return entries.filter((entry) => selectedKeys.has(entry.key))
}

/** Apply the library's query and「仅看已选」filters without mutating selections. */
export function filterMaterialEntries(
  entries: readonly MaterialEntry[],
  query: string,
  onlySelected: boolean,
  selectedKeys: ReadonlySet<string>,
): MaterialEntry[] {
  const searched = entries.filter((entry) => matchesQuery(entry, query))
  return onlySelected ? searched.filter((entry) => selectedKeys.has(entry.key)) : searched
}

/** Add/remove one explicit selection; an unchanged set keeps its previous identity. */
export function setMaterialSelected(
  previous: ReadonlySet<string>,
  key: string,
  checked: boolean,
): ReadonlySet<string> {
  if (previous.has(key) === checked) return previous
  const next = new Set(previous)
  if (checked) next.add(key)
  else next.delete(key)
  return next
}

/** Drop selected keys that are no longer provided by the host; same set keeps identity. */
export function pruneSelectedKeys(
  previous: ReadonlySet<string>,
  validKeys: ReadonlySet<string>,
): ReadonlySet<string> {
  if (previous.size === 0) return previous
  let changed = false
  const next = new Set<string>()
  for (const key of previous) {
    if (validKeys.has(key)) next.add(key)
    else changed = true
  }
  return changed ? next : previous
}

/** Close the detail stage when the active reference disappears from the host list. */
export function pruneActiveKey(previous: string | null, validKeys: ReadonlySet<string>): string | null {
  return previous && validKeys.has(previous) ? previous : null
}
