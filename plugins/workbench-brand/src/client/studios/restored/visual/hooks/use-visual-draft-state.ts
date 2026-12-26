/**
 * 视觉四页共享草稿控制器：宿主历史水合、串行草稿保存、版本归档。
 *
 * 只通过注入的 studioStorage 历史控制器写入，不新增浏览器持久化。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { notify } from '../../shared/restored.tsx'
import { useStudioHistory, type StudioHistoryEntry } from '../../shared/history.tsx'
import type { StudioActions, StudioContext } from '../../../types.ts'
import type { VisualPageId } from '../../../pages/visual-model.ts'
import { appendSummarySuffix } from '../model.ts'
import type { VisualDraftController } from '../config.ts'
import {
  visualEvidenceSource,
  type VisualEvidenceFields,
} from '../../visual-chat/visual-evidence.ts'

export function useVisualDraftState<T extends object>(
  pageId: VisualPageId,
  context: StudioContext | undefined,
  createDefault: (ctx?: StudioContext) => T,
  normalize: (raw: unknown, ctx?: StudioContext) => T,
  describe: (data: T, ctx?: StudioContext) => { readonly title: string; readonly summary: string },
): VisualDraftController<T> {
  const history = useStudioHistory<T>(context, pageId)
  const [data, setDataState] = useState<T>(() => createDefault(context))
  const [composing, setComposing] = useState(false)
  const historyRef = useRef(history)
  historyRef.current = history
  const dataRef = useRef(data)
  dataRef.current = data
  const contextRef = useRef(context)
  contextRef.current = context
  const describeRef = useRef(describe)
  describeRef.current = describe
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialJsonRef = useRef('')
  if (!initialJsonRef.current) initialJsonRef.current = JSON.stringify(data)
  const chainRef = useRef<Promise<boolean>>(Promise.resolve(true))
  const snapshotJson = useMemo(() => JSON.stringify(data), [data])

  const setData = useCallback((next: T) => {
    dataRef.current = next
    setDataState(next)
  }, [])

  const applyDraft = useCallback((raw: unknown): T => {
    const next = normalize(raw, contextRef.current)
    dataRef.current = next
    setDataState(next)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [normalize])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // The user typed before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson === initialJsonRef.current ? snapshotJson : ''
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const saveDraftNow = useCallback((
    nextData: T,
    source?: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<boolean> => {
    const json = JSON.stringify(nextData)
    const task = chainRef.current.catch(() => false).then(async () => {
      // Let useStudioHistory publish the previous snapshot's revision before
      // the next expectedRevision write starts.
      await new Promise<void>((resolve) => setTimeout(resolve, 20))
      const controller = historyRef.current
      if (!contextRef.current?.studioStorage || controller.status !== 'ready' || controller.conflict) return false
      const meta = describeRef.current(nextData, contextRef.current)
      const summary = appendSummarySuffix(meta.summary, summarySuffix)
      const ok = await controller.saveDraft(`${pageId}:current`, meta.title, nextData, summary, source)
      if (ok) lastSavedJsonRef.current = json
      return ok
    })
    chainRef.current = task.catch(() => false)
    return task
  }, [pageId])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      if (JSON.stringify(dataRef.current) === lastSavedJsonRef.current) return
      void saveDraftNow(dataRef.current, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, data, history.status, history.conflict, composing, context?.studioStorage, saveDraftNow])

  const saveVersionNow = useCallback(async (
    nextData?: T,
    source?: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<StudioHistoryEntry<T> | null> => {
    const value = nextData ?? dataRef.current
    const meta = describeRef.current(value, contextRef.current)
    const summary = appendSummarySuffix(meta.summary, summarySuffix)
    // Preserve verified-image provenance even when a version is saved from
    // the legacy text workbench that shares the same draft slot.
    const saved = await historyRef.current.save(
      meta.title,
      value,
      summary,
      source ?? visualEvidenceSource(value as VisualEvidenceFields, undefined),
    )
    return saved
  }, [])

  const update = useCallback((updater: (prev: T) => T) => {
    const next = updater(dataRef.current)
    dataRef.current = next
    setDataState(next)
  }, [])

  const isDirty = useCallback(() => JSON.stringify(dataRef.current) !== lastSavedJsonRef.current, [])
  const removeEntry = useCallback((id: string) => historyRef.current.remove(id), [])
  const clearEntries = useCallback(() => historyRef.current.clear(), [])

  return {
    history,
    data,
    setData,
    update,
    applyDraft,
    composing,
    setComposing,
    isDirty,
    saveDraftNow,
    saveVersionNow,
    removeEntry,
    clearEntries,
  }
}

export async function saveVisualVersion<T extends object>(
  draft: VisualDraftController<T>,
  context: StudioContext | undefined,
  actions: StudioActions | undefined,
  setNotice: (message: string) => void,
): Promise<void> {
  let saved: StudioHistoryEntry<T> | null = null
  try {
    saved = await draft.saveVersionNow()
  } catch {
    saved = null
  }
  if (!saved) {
    setNotice('保存失败，当前内容仍保留，请稍后重试。')
    notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    return
  }
  const durable = Boolean(context?.studioStorage)
  const message = durable
    ? '已保存到当前空间的业务存储。'
    : '已保存为当前会话的临时版本（未连接业务存储）。'
  setNotice(durable ? '已保存历史版本到当前空间。' : '已保存临时版本（未连接业务存储）。')
  notify(actions, message, 'success')
}
