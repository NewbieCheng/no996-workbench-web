/**
 * Unified `创作 | 历史` view switcher and space-isolated History panel shared
 * across all restored studio pages.
 *
 * Storage specification:
 *   - Location: browser `localStorage` (automatic fallback to in-memory Map).
 *   - Key format: `no996:studio:history:v1:${spaceId || 'default'}:${pageId}`
 *   - Isolation: strictly partitioned by `spaceId` and `pageId`.
 *   - Retention: max 30 entries per page (newest first, FIFO eviction).
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { History, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { RestoredSelect } from './controls.tsx'

export const STUDIO_HISTORY_KEY_PREFIX = 'no996:studio:history:v1:'
export const STUDIO_HISTORY_DEFAULT_MAX = 30

export type StudioViewMode = 'work' | 'history'

export interface StudioHistoryEntry<T> {
  readonly id: string
  readonly pageId: string
  readonly title: string
  readonly summary?: string
  readonly savedAt: number
  readonly data: T
}

const memoryFallback = new Map<string, string>()

export function studioHistoryKey(spaceId: string | null | undefined, pageId: string): string {
  const safeSpace = (spaceId || 'default').replace(/[^A-Za-z0-9._-]/g, '_')
  const safePage = (pageId || 'page').replace(/[^A-Za-z0-9._-]/g, '_')
  return `${STUDIO_HISTORY_KEY_PREFIX}${safeSpace}:${safePage}`
}

function readRawHistory<T>(key: string): StudioHistoryEntry<T>[] {
  let raw: string | null = null
  try {
    raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null
  } catch {
    raw = null
  }
  if (raw === null) raw = memoryFallback.get(key) ?? null
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is StudioHistoryEntry<T> =>
      Boolean(item && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string' && typeof (item as { savedAt?: unknown }).savedAt === 'number'),
    )
  } catch {
    return []
  }
}

function writeRawHistory<T>(key: string, entries: readonly StudioHistoryEntry<T>[]): void {
  const serialized = JSON.stringify(entries)
  memoryFallback.set(key, serialized)
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, serialized)
    }
  } catch {
    // Fallback already holds the snapshot in memory for this session.
  }
}

export function useStudioHistory<T>(
  spaceId: string | null | undefined,
  pageId: string,
  max = STUDIO_HISTORY_DEFAULT_MAX,
) {
  const key = useMemo(() => studioHistoryKey(spaceId, pageId), [spaceId, pageId])
  const [entries, setEntries] = useState<StudioHistoryEntry<T>[]>(() => readRawHistory<T>(key))

  useEffect(() => {
    setEntries(readRawHistory<T>(key))
  }, [key])

  const save = useCallback(
    (title: string, data: T, summary?: string) => {
      const cleanTitle = title.trim() || '未命名草稿'
      const cleanSummary = summary?.trim() ? summary.trim().slice(0, 140) : undefined
      setEntries((prev) => {
        const next: StudioHistoryEntry<T>[] = [
          {
            id: `sh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
            pageId,
            title: cleanTitle,
            ...(cleanSummary ? { summary: cleanSummary } : {}),
            savedAt: Date.now(),
            data,
          },
          ...prev,
        ].slice(0, Math.max(1, max))
        writeRawHistory(key, next)
        return next
      })
    },
    [key, pageId, max],
  )

  const remove = useCallback(
    (id: string) => {
      setEntries((prev) => {
        const next = prev.filter((item) => item.id !== id)
        writeRawHistory(key, next)
        return next
      })
    },
    [key],
  )

  const clear = useCallback(() => {
    writeRawHistory(key, [])
    setEntries([])
  }, [key])

  return { key, entries, save, remove, clear }
}

/** Unified `[ 创作 | 历史 ]` segmented toggle matching `公众号工坊`. */
export function StudioViewSwitch({
  view,
  onChange,
  historyCount = 0,
  ariaLabel = '页面视图',
}: {
  readonly view: StudioViewMode
  readonly onChange: (next: StudioViewMode) => void
  readonly historyCount?: number
  readonly ariaLabel?: string
}) {
  return (
    <div className="no996-topbarSeg" role="tablist" aria-label={ariaLabel} style={{ flex: 'none' }}>
      <button
        type="button"
        role="tab"
        aria-selected={view === 'work'}
        className={view === 'work' ? 'is-active' : ''}
        onClick={() => onChange('work')}
        style={{ whiteSpace: 'nowrap' }}
      >
        创作
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={view === 'history'}
        className={view === 'history' ? 'is-active' : ''}
        onClick={() => onChange('history')}
        style={{ whiteSpace: 'nowrap' }}
      >
        {historyCount > 0 ? `历史 (${historyCount})` : '历史'}
      </button>
    </div>
  )
}

/** Compact topbar fallback dropdown for narrow headers (never truncates). */
export function StudioViewCompactSelect({
  view,
  onChange,
  historyCount = 0,
  ariaLabel = '页面视图',
}: {
  readonly view: StudioViewMode
  readonly onChange: (next: StudioViewMode) => void
  readonly historyCount?: number
  readonly ariaLabel?: string
}) {
  return (
    <RestoredSelect
      variant="topbar"
      ariaLabel={ariaLabel}
      value={view}
      options={[
        { value: 'work', label: '创作' },
        { value: 'history', label: historyCount > 0 ? `历史 (${historyCount})` : '历史' },
      ]}
      onChange={(value) => onChange(value === 'history' ? 'history' : 'work')}
    />
  )
}

/** Unified full-page History panel rendered inside `<RestoredBody>`. */
export function StudioHistoryView<T>({
  pageLabel,
  entries,
  onSaveCurrent,
  onRestore,
  onDelete,
  onClear,
}: {
  readonly pageLabel: string
  readonly entries: readonly StudioHistoryEntry<T>[]
  readonly onSaveCurrent: () => void
  readonly onRestore: (entry: StudioHistoryEntry<T>) => void
  readonly onDelete: (id: string) => void
  readonly onClear?: () => void
}) {
  const [query, setQuery] = useState('')
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((item) =>
      item.title.toLowerCase().includes(q)
      || (item.summary?.toLowerCase().includes(q) ?? false),
    )
  }, [entries, query])

  return (
    <section
      className="no996-studio-history"
      aria-label={`${pageLabel}历史记录`}
      style={{
        width: '100%',
        maxWidth: 960,
        margin: '0 auto',
        padding: '20px 20px 40px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        fontFamily: 'var(--no996-font-sans, var(--dsw-font-family))',
        color: 'var(--dsw-alias-label-primary, #111827)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: '1 1 240px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              height: 34,
              padding: '0 11px',
              borderRadius: 10,
              border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1))',
              background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
              flex: '1 1 200px',
              maxWidth: 320,
            }}
          >
            <Search size={14} style={{ color: 'var(--dsw-alias-label-tertiary, #81858c)', flex: 'none' }} aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder={`搜索${pageLabel}历史…`}
              aria-label={`搜索${pageLabel}历史`}
              style={{
                border: 0,
                outline: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                fontSize: 13,
                width: '100%',
              }}
            />
          </div>
          <span style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)', whiteSpace: 'nowrap' }}>
            共 {entries.length} 条 · 本空间持久化
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className="no996-restored__topbarBtn no996-restored__topbarBtn--primary"
            onClick={onSaveCurrent}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 32, padding: '0 12px' }}
          >
            <Plus size={13} aria-hidden="true" />
            <span>保存当前</span>
          </button>
          {onClear && entries.length > 0 ? (
            <button
              type="button"
              className="no996-restored__topbarBtn"
              onClick={onClear}
              style={{ height: 32, padding: '0 11px' }}
            >
              清空
            </button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          style={{
            minHeight: 240,
            borderRadius: 16,
            background: 'color-mix(in srgb, var(--dsw-alias-bg-layer-1, #ffffff) 78%, transparent)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            padding: 28,
            textAlign: 'center',
            color: 'var(--dsw-alias-label-tertiary, #81858c)',
          }}
        >
          <History size={28} strokeWidth={1.5} aria-hidden="true" />
          <strong style={{ fontSize: 14, color: 'var(--dsw-alias-label-primary, #111827)' }}>
            {entries.length === 0 ? `暂无${pageLabel}历史记录` : '没有匹配的历史记录'}
          </strong>
          <span style={{ fontSize: 12.5 }}>
            {entries.length === 0 ? '点击右上角「保存当前」或在创作页生成结果后，记录会自动保存在当前空间。' : '换个关键词试试。'}
          </span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map((entry) => (
            <article
              key={entry.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                padding: '13px 16px',
                borderRadius: 14,
                border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
                background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
              }}
            >
              <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <strong style={{ fontSize: 13.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {entry.title}
                  </strong>
                  <span style={{ fontSize: 11.5, color: 'var(--dsw-alias-label-tertiary, #81858c)', flex: 'none' }}>
                    {new Date(entry.savedAt).toLocaleString()}
                  </span>
                </div>
                {entry.summary ? (
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--dsw-alias-label-secondary, #52525b)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {entry.summary}
                  </p>
                ) : null}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none' }}>
                <button
                  type="button"
                  className="no996-restored__topbarBtn"
                  onClick={() => onRestore(entry)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 4, height: 28, padding: '0 10px', fontSize: 12 }}
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  <span>恢复到创作</span>
                </button>
                <button
                  type="button"
                  aria-label="删除历史记录"
                  onClick={() => onDelete(entry.id)}
                  style={{
                    border: 0,
                    background: 'transparent',
                    color: 'var(--dsw-alias-label-tertiary, #81858c)',
                    cursor: 'pointer',
                    padding: 6,
                    borderRadius: 8,
                    display: 'inline-flex',
                  }}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
