/**
 * Unified `创作 | 历史` view switcher and history panel shared by the restored
 * studio pages. Persistence is injected by StudioPanel through the Host-owned
 * `studioStorage` adapter; this file only manages screen state and callbacks.
 * Without an adapter (SSR/preview) entries stay in the current render's memory
 * and the panel states that durable storage is not connected.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Check, Copy, FileText, History, MessageSquare, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { RestoredSelect } from './controls.tsx'
import { RestoredTopbarButton } from './controls.tsx'
import type { StudioContext, StudioRecordScope, StudioStorage, StudioStorageSnapshot, StudioVersionRecord } from '../../types.ts'
import { announceDeliveryViewed, getDeliveryState, subscribeDeliveries } from '../../../../../../../shared/workbench-delivery-store.ts'
import { STUDIO_DELIVERY_FOCUS_EVENT, type StudioDeliveryFocusDetail } from '../../../../../../../shared/studio-delivery.ts'
import { buildHistoryPreview } from './history-preview.ts'
import { useRestoredBodyFit } from './restored.tsx'
import historyCss from './history.css'

export const STUDIO_HISTORY_DEFAULT_MAX = 500

function historyCssText(): string {
  return typeof historyCss === 'string'
    ? historyCss
    : String((historyCss as { default?: string } | undefined)?.default ?? '')
}

/**
 * Lets a delivery click switch the mounted page to its history tab. The
 * history component owns focusing the concrete persisted entry, so no page
 * receives fake result data or a second chat state.
 */
export function useStudioDeliveryHistoryFocus(pageId: string, showHistory: () => void): void {
  const showRef = useRef(showHistory)
  showRef.current = showHistory
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onFocus = (event: Event): void => {
      const detail = (event as CustomEvent<Partial<StudioDeliveryFocusDetail>>).detail
      if (!detail || detail.pageId !== pageId) return
      showRef.current()
    }
    window.addEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
    return () => window.removeEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
  }, [pageId])
}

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
  // While history is mounted it takes the full available column; the native
  // side handles remain draggable if the user wants to narrow it again.
  useRestoredBodyFit(true)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusHistoryId, setFocusHistoryId] = useState<string | null>(null)
  const announcedViewRef = useRef(new Set<string>())
  const deliveryState = useSyncExternalStore(subscribeDeliveries, getDeliveryState, getDeliveryState)

  const applyFocus = useCallback((target: any): void => {
    if (!target?.historyId) return
    setFocusHistoryId(target.historyId)
    setSelectedId(target.historyId)
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onFocus = (event: Event): void => {
      applyFocus((event as CustomEvent<Partial<StudioDeliveryFocusDetail>>).detail)
    }
    window.addEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
    // Navigation can dispatch before this page's history view mounts.
    applyFocus((window as any).__no996DeliveryFocus)
    return () => window.removeEventListener(STUDIO_DELIVERY_FOCUS_EVENT, onFocus)
  }, [applyFocus])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((item) =>
      item.title.toLowerCase().includes(q)
      || (item.summary?.toLowerCase().includes(q) ?? false)
      || (item.source?.delivery?.memberName?.toLowerCase().includes(q) ?? false))
  }, [entries, query])

  const selectedEntry = useMemo(() => {
    return filtered.find((entry) => entry.id === selectedId)
      ?? filtered.find((entry) => entry.id === focusHistoryId)
      ?? filtered[0]
      ?? null
  }, [entries, filtered, selectedId, focusHistoryId])

  const selectedDeliveryLive = selectedEntry?.source?.delivery?.id
    ? deliveryState.deliveries.find((item) => item.id === selectedEntry.source?.delivery?.id)
    : undefined

  const preview = useMemo(() => selectedEntry
    ? buildHistoryPreview(selectedEntry.pageId, selectedEntry.data, selectedEntry.source?.delivery)
    : [], [selectedEntry])

  useEffect(() => {
    if (!selectedEntry) return undefined
    const deliveryId = selectedEntry.source?.delivery?.id
    if (deliveryId && !announcedViewRef.current.has(deliveryId)) {
      announcedViewRef.current.add(deliveryId)
      announceDeliveryViewed(deliveryId)
    }
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector<HTMLElement>(`[data-studio-history-entry="${CSS.escape(selectedEntry.id)}"]`)
      target?.scrollIntoView({ block: 'nearest' })
    })
    return () => cancelAnimationFrame(frame)
  }, [selectedEntry])

  const statusText = saving
    ? '正在保存…'
    : conflict
      ? '保存冲突 · 当前草稿未被覆盖'
      : status === 'loading'
        ? '正在读取历史记录…'
        : status === 'error'
          ? '历史记录读取失败'
          : status === 'unavailable'
            ? '未连接业务存储'
            : `${entries.length} 条版本 · 已连接业务存储`

  const statusTone = conflict || status === 'error'
    ? 'is-error'
    : status === 'ready' && !saving ? '' : 'is-idle'

  const saveDisabled = saving || status !== 'ready'
  const saveTitle = status !== 'ready'
    ? '业务存储尚未就绪，暂不能保存历史版本'
    : saving ? '正在保存当前草稿为历史版本' : '将当前草稿保存为新的历史版本'

  const sourceKind = selectedEntry?.source?.kind
  const execution = selectedEntry?.source?.execution
  const deliveryMeta = selectedEntry?.source?.delivery

  return (
    <section
      className="no996-history no996-studio-history"
      aria-label={`${pageLabel}历史记录`}
      data-studio-history-workspace={pageLabel}
    >
      <style data-no996-history-css="">{historyCssText()}</style>

      <header className="no996-history__toolbar">
        <label className="no996-history__search">
          <Search size={15} strokeWidth={1.8} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={`搜索${pageLabel}历史…`}
            aria-label={`搜索${pageLabel}历史`}
          />
        </label>
        <span className="no996-history__status" role="status" aria-live="polite" data-studio-history-status={status}>
          <i className={`no996-history__statusDot ${statusTone}`} aria-hidden="true" />
          {statusText}
        </span>
        <div className="no996-history__tools">
          <RestoredTopbarButton
            variant="primary"
            onClick={onSaveCurrent}
            disabled={saveDisabled}
            title={saveTitle}
            data-studio-history-save=""
          >
            <Plus size={14} strokeWidth={2} aria-hidden="true" />
            <span>{saving ? '正在保存…' : '保存当前版本'}</span>
          </RestoredTopbarButton>
          {onClear && entries.length > 0 ? (
            <RestoredTopbarButton
              className="no996-restored__topbarBtn--danger"
              onClick={onClear}
              title="清空本页历史版本，不影响当前草稿和原会话"
              data-studio-history-clear=""
            >
              <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>清空记录</span>
            </RestoredTopbarButton>
          ) : null}
        </div>
      </header>

      {error ? (
        <div className="no996-history__alert" role="alert">
          <span>{error}。当前草稿仍保留，不会显示为已保存。</span>
          {onRetry ? (
            <RestoredTopbarButton onClick={onRetry} data-studio-history-retry="">
              重试读取
            </RestoredTopbarButton>
          ) : null}
        </div>
      ) : conflict ? (
        <div className="no996-history__alert" role="alert">
          <span>草稿已在其他窗口更新。当前人工稿未被覆盖，可继续把修改保存为新版本。</span>
        </div>
      ) : null}

      {filtered.length === 0 ? (
        <div className="no996-history__empty" data-studio-history-empty={entries.length === 0 ? 'none' : 'search'}>
          <span className="no996-history__emptyIcon" aria-hidden="true">
            <History size={20} strokeWidth={1.65} />
          </span>
          <strong>
            {status === 'loading'
              ? '正在读取历史记录'
              : entries.length === 0 ? `暂无${pageLabel}历史版本` : '没有匹配的历史版本'}
          </strong>
          <span>
            {status === 'loading'
              ? '请稍候，正在从当前空间的业务存储读取。'
              : status === 'unavailable'
                ? '当前预览未连接业务存储；正式工作台会通过当前空间保存记录。'
                : entries.length === 0
                  ? '在创作页完成内容后，点击右上角「保存当前版本」，记录会出现在这里。'
                  : '换一个标题、成果摘要或成员名称再试。'}
          </span>
        </div>
      ) : (
        <div className="no996-history__workspace">
          <aside className="no996-history__rail" aria-label={`${pageLabel}版本列表`}>
            <div className="no996-history__railHead">
              <span>版本记录</span>
              <span className="no996-history__railCount">
                {filtered.length === entries.length ? `${entries.length} 条` : `${filtered.length} / ${entries.length} 条`}
              </span>
            </div>
            <div className="no996-history__list" role="listbox" aria-label="选择要查看的历史版本">
              {filtered.map((entry) => {
                const active = selectedEntry?.id === entry.id
                const isDelivery = Boolean(entry.source?.delivery)
                const unread = entry.source?.delivery
                  ? (deliveryState.deliveries.find((item) => item.id === entry.source?.delivery?.id)?.status ?? entry.source.delivery.status) === 'unread'
                  : false
                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className="no996-history__item"
                    data-studio-history-entry={entry.id}
                    data-studio-history-focus={focusHistoryId === entry.id && active ? 'true' : undefined}
                    data-history-unread={isDelivery && unread ? 'true' : undefined}
                    onClick={() => setSelectedId(entry.id)}
                  >
                    <span className="no996-history__itemMeta">
                      <time className="no996-history__itemTime" dateTime={new Date(entry.savedAt).toISOString()}>
                        {new Date(entry.savedAt).toLocaleString([], {
                          month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
                        })}
                      </time>
                      <span className="no996-history__itemTags">
                        {isDelivery && unread ? <span className="no996-history__tag no996-history__tag--unread">新交付</span> : null}
                        {entry.source?.execution?.adoption === 'adopted'
                          ? <span className="no996-history__tag">已采用</span>
                          : entry.source?.execution?.adoption === 'candidate' && !isDelivery
                            ? <span className="no996-history__tag">候选</span>
                            : null}
                        <span className={`no996-history__tag${entry.source?.kind === 'ai' || isDelivery ? ' no996-history__tag--ai' : ''}`}>
                          {isDelivery ? 'AI 交付' : sourceLabel(entry.source)}
                        </span>
                      </span>
                    </span>
                    <span className="no996-history__itemTitle">{entry.title}</span>
                    {entry.summary ? <span className="no996-history__itemSummary">{entry.summary}</span> : null}
                  </button>
                )
              })}
            </div>
          </aside>

          {selectedEntry ? (
            <article
              className="no996-history__reader"
              data-studio-history-detail={selectedEntry.id}
              data-studio-delivery-content={deliveryMeta?.id}
              aria-label={`${selectedEntry.title} 详情`}
            >
              <header className="no996-history__readerHead">
                <div className="no996-history__topline">
                  <div className="no996-history__eyebrow">
                    <time
                      dateTime={new Date(selectedEntry.savedAt).toISOString()}
                      title={new Date(selectedEntry.savedAt).toLocaleString()}
                    >
                      {new Date(selectedEntry.savedAt).toLocaleString([], {
                        month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
                      })}
                    </time>
                    <span aria-hidden="true">·</span>
                    <span>{pageLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {deliveryMeta
                        ? selectedDeliveryLive?.adoptedAt ? '已采用'
                          : selectedDeliveryLive?.status === 'viewed' || deliveryMeta.status === 'viewed' ? '已查看'
                            : '新交付'
                        : sourceLabel(selectedEntry.source)}
                    </span>
                  </div>
                  <div className="no996-history__actions" aria-label="当前版本操作">
                  {onContinue && selectedEntry.source?.sessionId ? (
                    <RestoredTopbarButton
                      onClick={() => onContinue(selectedEntry)}
                      title="回到执行这次任务的原始会话继续沟通"
                      data-history-action="continue"
                    >
                      <MessageSquare size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>继续对话</span>
                    </RestoredTopbarButton>
                  ) : null}
                  {onReference ? (
                    <RestoredTopbarButton
                      onClick={() => onReference(selectedEntry)}
                      title="引用这条成果中的内容"
                      data-history-action="reference"
                    >
                      <Copy size={14} strokeWidth={1.8} aria-hidden="true" />
                      <span>引用结果</span>
                    </RestoredTopbarButton>
                  ) : null}
                  {onAdopt ? (
                    <RestoredTopbarButton
                      variant="primary"
                      onClick={() => onAdopt(selectedEntry)}
                      title="采用这条历史版本为新版，旧版本仍保留"
                      data-history-action="adopt"
                    >
                      <Check size={14} strokeWidth={2} aria-hidden="true" />
                      <span>采用为新版</span>
                    </RestoredTopbarButton>
                  ) : null}
                  <RestoredTopbarButton
                    onClick={() => onRestore(selectedEntry)}
                    title="恢复为当前页面的创作副本，不修改原历史版本"
                    data-history-action="restore"
                  >
                    <RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" />
                    <span>恢复到创作</span>
                  </RestoredTopbarButton>
                  <button
                    type="button"
                    className="no996-history__delete"
                    aria-label="删除历史记录"
                    title="删除这条历史记录"
                    onClick={() => onDelete(selectedEntry.id)}
                  >
                    <Trash2 size={14} strokeWidth={1.8} aria-hidden="true" />
                  </button>
                  </div>
                </div>
                <div className="no996-history__heading">
                  <h2 className="no996-history__title">{selectedEntry.title}</h2>
                  {selectedEntry.summary ? <p className="no996-history__summary">{selectedEntry.summary}</p> : null}
                </div>
              </header>

              <div className="no996-history__rule" aria-hidden="true" />

              <div className="no996-history__readerBody">
                {preview.length > 0 ? preview.map((section) => (
                  <section
                    key={section.id}
                    className="no996-history__section"
                    data-history-section={section.id}
                    data-tone={section.tone ?? 'default'}
                  >
                    <h3 className="no996-history__sectionLabel">{section.label}</h3>
                    {section.kind === 'text' ? (
                      <p className="no996-history__text">{section.text}</p>
                    ) : null}
                    {section.kind === 'fields' && section.fields?.length ? (
                      <dl className="no996-history__fields">
                        {section.fields.map((field, index) => (
                          <div className="no996-history__field" key={`${field.label}-${index}`}>
                            <dt>{field.label}</dt>
                            <dd>{field.value}</dd>
                          </div>
                        ))}
                      </dl>
                    ) : null}
                    {section.kind === 'items' && section.items?.length ? (
                      <ol className="no996-history__items no996-history__sections" data-tone={section.tone ?? 'default'}>
                        {section.items.map((item, index) => (
                          <li className="no996-history__itemRow" key={`${item.text.slice(0, 22)}-${index}`}>
                            <span className="no996-history__itemIndex" aria-hidden="true">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <div className="no996-history__itemBody">
                              <span className="no996-history__itemText">{item.text}</span>
                              {item.detail ? <span className="no996-history__itemDetail">{item.detail}</span> : null}
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </section>
                )) : (
                  <div className="no996-history__empty">
                    <span className="no996-history__emptyIcon" aria-hidden="true"><FileText size={18} strokeWidth={1.7} /></span>
                    <strong>这条历史版本暂无可读内容</strong>
                    <span>仍可恢复到创作页继续编辑，或删除后重新保存版本。</span>
                  </div>
                )}

                <details className="no996-history__details" data-studio-history-provenance="">
                  <summary>生成来源与版本信息</summary>
                  <dl className="no996-history__provenance">
                    <div><dt>保存时间</dt><dd>{new Date(selectedEntry.savedAt).toLocaleString()}</dd></div>
                    <div><dt>版本修订</dt><dd>修订 {selectedEntry.revision ?? '—'}</dd></div>
                    <div><dt>来源</dt><dd>{provenanceSource(selectedEntry.source)}</dd></div>
                    {selectedEntry.source?.sessionId ? (
                      <div><dt>原始会话</dt><dd title={selectedEntry.source.sessionId}>{selectedEntry.source.sessionId}</dd></div>
                    ) : null}
                    {deliveryMeta?.memberName ? (
                      <div><dt>执行成员</dt><dd>{deliveryMeta.memberName}</dd></div>
                    ) : null}
                    {deliveryMeta?.taskId ? (
                      <div><dt>对应任务</dt><dd>{deliveryMeta.taskId}</dd></div>
                    ) : null}
                    {execution ? (
                      <>
                        <div><dt>执行预设</dt><dd>{execution.presetId ?? '默认预设'}</dd></div>
                        <div><dt>动作标识</dt><dd>{execution.actionId}</dd></div>
                        <div>
                          <dt>技能版本</dt>
                          <dd>{execution.skill}@{execution.version}</dd>
                        </div>
                        {execution.model ? (
                          <div><dt>执行模型</dt><dd>{execution.model.provider} / {execution.model.model}</dd></div>
                        ) : null}
                        {execution.contentHash ? (
                          <div><dt>内容校验</dt><dd>{execution.contentHash.slice(0, 12)}…</dd></div>
                        ) : null}
                      </>
                    ) : null}
                    {selectedEntry.source?.batch ? (
                      <div>
                        <dt>批量任务</dt>
                        <dd>{selectedEntry.source.batch.rowId} · {selectedEntry.source.batch.taskId}</dd>
                      </div>
                    ) : null}
                  </dl>
                </details>
              </div>
            </article>
          ) : null}
        </div>
      )}
    </section>
  )
}

function sourceLabel(source: StudioHistoryEntry<unknown>['source']): string {
  if (!source) return '手动保存'
  if (source.delivery) return 'AI 交付'
  if (source.kind === 'ai') return 'AI 生成'
  if (source.kind === 'restored') return '恢复版本'
  if (source.kind === 'handoff') return '交接内容'
  return '手动保存'
}

function provenanceSource(source: StudioHistoryEntry<unknown>['source']): string {
  if (!source) return '手动保存 · 无模型会话'
  if (source.delivery) return '总控台任务真实交付 · 已核验并保存'
  if (source.kind === 'ai') return 'AI 创作 · 会话来源'
  if (source.kind === 'restored') return '由历史版本恢复'
  if (source.kind === 'handoff') return '创作页交接'
  return '手动保存'
}
