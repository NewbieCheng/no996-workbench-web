/**
 * History state controller for restored studios. Persistence is injected by
 * the host-owned `studioStorage` adapter; without one (SSR/preview) entries
 * stay in the current render's memory and status reports "unavailable".
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { StudioContext, StudioRecordScope, StudioStorageSnapshot } from '../../../types.ts'
import {
  STUDIO_HISTORY_DEFAULT_MAX,
  buildMemoryHistoryEntry,
  cleanHistorySummary,
  cleanHistoryTitle,
  historyContextOf,
  historyErrorMessage,
  insertMemoryHistoryEntry,
  normalizeHistorySnapshot,
  pickSavedHistoryEntry,
  studioHistoryKey,
  type StudioHistoryController,
  type StudioHistoryEntry,
  type StudioHistoryOptions,
  type StudioHistoryStatus,
} from './model.ts'

function mutationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `m-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function useStudioHistory<T>(
  contextOrSpace: StudioContext | string | null | undefined,
  pageId: string,
  options: number | StudioHistoryOptions = {},
): StudioHistoryController<T> {
  const context = historyContextOf(contextOrSpace)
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
    const normalized = normalizeHistorySnapshot<T>(snapshot)
    setEntries(normalized.entries)
    setDraft(normalized.draft)
    setRuns(normalized.runs)
    setRevision(normalized.revision)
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
      setError(historyErrorMessage(cause, '读取创作记录失败，请稍后重试'))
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
        const text = historyErrorMessage(cause, fallback)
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
    const cleanTitle = cleanHistoryTitle(title)
    const cleanSummary = cleanHistorySummary(summary)
    if (!storage) {
      const entry = buildMemoryHistoryEntry<T>({
        id: `sh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        now: Date.now(),
        revision: entries.length + 1,
        pageId: pageId as StudioRecordScope['pageId'],
        projectId,
        title: cleanTitle,
        ...(cleanSummary ? { summary: cleanSummary } : {}),
        data,
        ...(source ? { source } : {}),
      })
      setEntries(previous => insertMemoryHistoryEntry(previous, entry, opts.max ?? STUDIO_HISTORY_DEFAULT_MAX))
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
    return pickSavedHistoryEntry<T>(result.snapshot)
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
