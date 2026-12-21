/**
 * Unified `创作 | 历史` view switcher and history panel shared by the restored
 * studio pages. Persistence is injected by StudioPanel through the Host-owned
 * `studioStorage` adapter; this file only manages screen state and callbacks.
 * Without an adapter (SSR/preview) entries stay in the current render's memory
 * and the panel states that durable storage is not connected.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { History, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { RestoredSelect } from './controls.tsx'
import type { StudioContext, StudioRecordScope, StudioStorage, StudioStorageSnapshot, StudioVersionRecord } from '../../types.ts'

export const STUDIO_HISTORY_DEFAULT_MAX = 500

export type StudioViewMode = 'work' | 'history'

export type StudioHistoryEntry<T> = StudioVersionRecord<T>
export type StudioHistoryStatus = 'loading' | 'ready' | 'unavailable' | 'error'

export function studioHistoryKey(spaceId: string | null | undefined, pageId: string, projectId: string | null = null): string {
  const safeSpace = (spaceId || 'default').replace(/[^A-Za-z0-9._-]/g, '_')
  const safeProject = (projectId || 'no-project').replace(/[^A-Za-z0-9._-]/g, '_')
  return `studio:${safeSpace}:${safeProject}:${pageId}`
}

function mutationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `m-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function messageOf(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

function contextOf(
  input: StudioContext | string | null | undefined,
): Pick<StudioContext, 'studioStorage' | 'projectId' | 'spaceId'> {
  if (input && typeof input === 'object') return input
  return { spaceId: typeof input === 'string' ? input : undefined, projectId: null }
}

export interface StudioHistoryController<T> {
  readonly key: string
  readonly entries: StudioHistoryEntry<T>[]
  readonly draft: StudioStorageSnapshot<T>['draft']
  readonly runs: StudioStorageSnapshot['runs']
  readonly revision: number
  readonly status: StudioHistoryStatus
  readonly error: string | null
  readonly conflict: boolean
  readonly saving: boolean
  readonly save: (
    title: string,
    data: T,
    summary?: string,
    source?: StudioHistoryEntry<T>['source'],
  ) => Promise<StudioHistoryEntry<T> | null>
  readonly saveDraft: (
    draftId: string,
    title: string,
    data: T,
    summary?: string,
    source?: StudioHistoryEntry<T>['source'],
  ) => Promise<boolean>
  readonly remove: (id: string) => Promise<boolean>
  readonly clear: () => Promise<boolean>
  readonly reload: () => Promise<void>
}

export interface StudioHistoryOptions {
  readonly max?: number
  /** Test/offline injection; production uses context.studioStorage. */
  readonly storage?: StudioStorage | null
  readonly projectId?: string | null
}

export function useStudioHistory<T>(
  contextOrSpace: StudioContext | string | null | undefined,
  pageId: string,
  options: number | StudioHistoryOptions = {},
): StudioHistoryController<T> {
  const context = contextOf(contextOrSpace)
  const opts: StudioHistoryOptions = typeof options === 'number' ? { max: options } : options
  const storage = opts.storage ?? context.studioStorage ?? null
  const projectId = opts.projectId !== undefined ? opts.projectId : (context.projectId ?? null)
  const key = useMemo(() => studioHistoryKey(context.spaceId, pageId, projectId), [context.spaceId, pageId, projectId])
  const scope = useMemo<StudioRecordScope>(() => ({ pageId: pageId as StudioRecordScope['pageId'], projectId }), [pageId, projectId])
  const [entries, setEntries] = useState<StudioHistoryEntry<T>[]>([])
  const [draft, setDraft] = useState<StudioStorageSnapshot<T>['draft']>(null)
  const [runs, setRuns] = useState<StudioStorageSnapshot['runs']>([])
  const [revision, setRevision] = useState(0)
  const [status, setStatus] = useState<StudioHistoryStatus>(storage ? 'loading' : 'unavailable')
  const [error, setError] = useState<string | null>(null)
  const [conflict, setConflict] = useState(false)
  const [saving, setSaving] = useState(false)
  const inFlight = useRef(0)
  const mounted = useRef(true)

  const applySnapshot = useCallback((snapshot: StudioStorageSnapshot) => {
    if (!mounted.current) return
    setEntries((snapshot.history ?? []) as StudioHistoryEntry<T>[])
    setDraft((snapshot.draft ?? null) as StudioStorageSnapshot<T>['draft'])
    setRuns(snapshot.runs ?? [])
    setRevision(snapshot.revision ?? 0)
    setStatus('ready')
    setError(null)
    setConflict(false)
  }, [])

  const reload = useCallback(async (): Promise<void> => {
    if (!storage) {
      if (mounted.current) setStatus('unavailable')
      return
    }
    if (mounted.current) {
      setStatus(current => (current === 'ready' ? current : 'loading'))
      setError(null)
    }
    try {
      const snapshot = await storage.snapshot<T>(scope)
      applySnapshot(snapshot)
    } catch (cause) {
      if (!mounted.current) return
      setStatus('error')
      setError(messageOf(cause, '读取创作记录失败，请稍后重试'))
    }
  }, [storage, scope, applySnapshot])

  useEffect(() => {
    mounted.current = true
    void reload()
    return () => { mounted.current = false }
  }, [reload])

  const runMutation = useCallback(async (
    operation: () => Promise<StudioStorageSnapshot>,
    fallback: string,
  ): Promise<{ ok: true; snapshot: StudioStorageSnapshot } | { ok: false }> => {
    const token = ++inFlight.current
    setSaving(true)
    setError(null)
    try {
      const snapshot = await operation()
      if (token === inFlight.current && mounted.current) {
        applySnapshot(snapshot)
        setSaving(false)
      }
      return { ok: true, snapshot }
    } catch (cause) {
      if (token === inFlight.current && mounted.current) {
        const text = messageOf(cause, fallback)
        setError(text)
        if ((cause as { code?: unknown })?.code === 'REQUEST_CONFLICT') setConflict(true)
        setSaving(false)
      }
      return { ok: false }
    }
  }, [applySnapshot])

  const save = useCallback(async (
    title: string,
    data: T,
    summary?: string,
    source?: StudioHistoryEntry<T>['source'],
  ): Promise<StudioHistoryEntry<T> | null> => {
    const cleanTitle = title.trim().slice(0, 200) || '未命名草稿'
    const cleanSummary = summary?.trim() ? summary.trim().slice(0, 500) : undefined
    if (!storage) {
      const entry: StudioHistoryEntry<T> = {
        id: `sh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        pageId: pageId as StudioRecordScope['pageId'], projectId, title: cleanTitle,
        ...(cleanSummary ? { summary: cleanSummary } : {}), savedAt: Date.now(), updatedAt: Date.now(),
        revision: entries.length + 1, data, ...(source ? { source } : {}),
      }
      setEntries(previous => [entry, ...previous].slice(0, Math.max(1, opts.max ?? STUDIO_HISTORY_DEFAULT_MAX)))
      return entry
    }
    const result = await runMutation(
      () => storage.saveVersion<T>({
        ...scope, mutationId: mutationId(), title: cleanTitle,
        ...(cleanSummary ? { summary: cleanSummary } : {}), data,
        ...(source ? { source } : {}),
      }),
      '保存版本失败，当前内容仍在页面',
    )
    if (!result.ok) return null
    const savedId = result.snapshot.history[0]?.id
    return (savedId ? result.snapshot.history.find((item) => item.id === savedId) : result.snapshot.history[0]) as StudioHistoryEntry<T> | undefined ?? null
  }, [storage, pageId, projectId, scope, opts.max, entries.length, runMutation])

  const saveDraft = useCallback(async (
    draftId: string,
    title: string,
    data: T,
    summary?: string,
    source?: StudioHistoryEntry<T>['source'],
  ): Promise<boolean> => {
    if (!storage) return false
    const result = await runMutation(
      () => storage.saveDraft<T>({
        ...scope, draftId, mutationId: mutationId(), expectedRevision: revision,
        title: title.trim().slice(0, 200) || '未命名草稿',
        ...(summary?.trim() ? { summary: summary.trim().slice(0, 500) } : {}),
        data, ...(source ? { source } : {}),
      }),
      '草稿暂存失败，当前内容尚未保存',
    )
    return result.ok
  }, [storage, scope, revision, runMutation])

  const remove = useCallback(async (id: string): Promise<boolean> => {
    if (!storage) {
      setEntries(previous => previous.filter((item) => item.id !== id))
      return true
    }
    const result = await runMutation(
      () => storage.deleteVersion({ ...scope, id, mutationId: mutationId() }),
      '删除记录失败，原记录仍保留',
    )
    return result.ok
  }, [storage, scope, runMutation])

  const clear = useCallback(async (): Promise<boolean> => {
    if (!storage) {
      setEntries([])
      return true
    }
    const result = await runMutation(
      () => storage.clearHistory({ ...scope, mutationId: mutationId() }),
      '清空记录失败，原记录仍保留',
    )
    return result.ok
  }, [storage, scope, runMutation])

  return {
    key, entries, draft, runs, revision, status, error, conflict, saving,
    save, saveDraft, remove, clear, reload,
  }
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
  status = 'unavailable',
  error = null,
  saving = false,
  conflict = false,
  onRetry,
  onContinue,
  onReference,
  onAdopt,
}: {
  readonly pageLabel: string
  readonly entries: readonly StudioHistoryEntry<T>[]
  readonly onSaveCurrent: () => void
  readonly onRestore: (entry: StudioHistoryEntry<T>) => void
  readonly onDelete: (id: string) => void
  readonly onClear?: () => void
  readonly status?: StudioHistoryStatus
  readonly error?: string | null
  readonly saving?: boolean
  readonly conflict?: boolean
  readonly onRetry?: () => void
  readonly onContinue?: (entry: StudioHistoryEntry<T>) => void
  readonly onReference?: (entry: StudioHistoryEntry<T>) => void
  readonly onAdopt?: (entry: StudioHistoryEntry<T>) => void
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
          <span
            role="status"
            aria-live="polite"
            style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)', whiteSpace: 'nowrap' }}
          >
            {saving
              ? '正在保存…'
              : conflict
                ? '保存冲突：当前草稿未覆盖，请保留或复制本页修改'
                : status === 'loading'
                  ? '正在读取…'
                  : status === 'error'
                    ? '读取失败'
                    : status === 'unavailable'
                      ? '未连接业务存储'
                      : `共 ${entries.length} 条 · 已连接业务存储`}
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
            <span>{saving ? '正在保存…' : '保存当前'}</span>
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

      {error ? (
        <div
          role="alert"
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
            padding: '10px 12px', borderRadius: 10, border: '1px solid var(--dsw-alias-border-l1, rgba(15,23,42,.12))',
            background: 'var(--dsw-alias-bg-layer-1, #ffffff)', fontSize: 12.5,
          }}
        >
          <span>{error}。当前页面内容仍保留，不会显示为已保存。</span>
          {onRetry ? <button type="button" className="no996-restored__topbarBtn" onClick={onRetry}>重试读取</button> : null}
        </div>
      ) : null}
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
            {status === 'loading'
              ? '正在读取历史记录'
              : entries.length === 0 ? `暂无${pageLabel}历史记录` : '没有匹配的历史记录'}
          </strong>
          <span style={{ fontSize: 12.5 }}>
            {status === 'loading'
              ? '请稍候，正在从当前空间的业务存储读取。'
              : status === 'unavailable'
                ? '当前预览未连接业务存储；正式工作台会通过当前空间保存记录。'
                : entries.length === 0 ? '点击右上角「保存当前」，保存后可在这里恢复。' : '换个关键词试试。'}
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
                {entry.source?.sessionId ? (
                  <span style={{ fontSize: 11.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                    来源会话：{entry.source.sessionId}
                    {typeof entry.source.turn === 'number' ? ` · 第 ${entry.source.turn} 轮` : ''}
                    {entry.source.execution ? (
                      <>
                        <br />
                        {entry.source.execution.actionId} · {entry.source.execution.skill}@{entry.source.execution.version}
                        {entry.source.execution.contentHash ? ` · #${entry.source.execution.contentHash.slice(0, 8)}` : ''}
                        {entry.source.execution.presetId ? ` · 预设 ${entry.source.execution.presetId}` : ''}
                        {entry.source.execution.model ? ` · ${entry.source.execution.model.provider}/${entry.source.execution.model.model}` : ''}
                        {' · '}{{candidate:'候选版本',filled:'已回填草稿',adopted:'已采用'}[entry.source.execution.adoption]}
                        {entry.source.kind==='manual'?' · 含人工编辑':''}
                      </>
                    ) : null}
                    {entry.source.batch ? (
                      <>
                        <br />
                        批量任务：{entry.source.batch.taskId} · 成员 {entry.source.batch.memberId}（行 {entry.source.batch.rowId}）
                      </>
                    ) : null}
                  </span>
                ) : entry.source?.kind === 'manual' ? (
                  <span style={{ fontSize: 11.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>本人手写 · 无模型会话</span>
                ) : null}
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                {onContinue && entry.source?.sessionId ? (
                  <button type="button" className="no996-restored__topbarBtn" onClick={() => onContinue(entry)}>
                    继续对话
                  </button>
                ) : null}
                {onReference ? (
                  <button type="button" className="no996-restored__topbarBtn" onClick={() => onReference(entry)}>
                    引用结果
                  </button>
                ) : null}
                {onAdopt ? (
                  <button type="button" className="no996-restored__topbarBtn" onClick={() => onAdopt(entry)}>
                    采用为新版
                  </button>
                ) : null}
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
