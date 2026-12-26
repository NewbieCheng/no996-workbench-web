/**
 * Persistence, hydration and history actions for the Xiaohongshu studio.
 *
 * Keeps the existing `xiaohongshu:current` draft key and image attachment
 * summary. All draft writes share one serial queue so image completion state,
 * autosave and candidate adoption never race or overwrite each other. No
 * browser confirm dialogs are used here; history restore/clear confirmation is
 * handled by the page's shared ConfirmDialog.
 */
import { useCallback, useEffect, useRef } from 'react'
import type { StudioContext, StudioPageProps } from '../../types.ts'
import { useStudioHistory, type StudioHistoryEntry } from '../shared/history.tsx'
import { notify } from '../shared/restored.tsx'
import { xhsDraftTitle, xhsReferenceText } from './model.ts'
import { xhsExtSummary, type XhsExtendedState } from './pages.ts'

export interface XhsPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly snapshot: XhsExtendedState
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => XhsExtendedState
  readonly applyNormalized: (next: XhsExtendedState) => void
  readonly onWork: () => void
}

export function useXhsPersistence(options: XhsPersistenceOptions) {
  const { context, actions, snapshot, snapshotJson, composing, normalize, applyNormalized, onWork } = options
  const history = useStudioHistory<XhsExtendedState>(context, 'xiaohongshu')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const serialRef = useRef<Promise<void>>(Promise.resolve())
  const draftId = 'xiaohongshu:current'

  /** Serialize every draft/version write; yield a macrotask so revision state settles. */
  const runSerial = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = serialRef.current.then(async () => {
      await new Promise<void>((resolve) => { setTimeout(resolve, 0) })
      return task()
    })
    serialRef.current = run.then(() => undefined, () => undefined)
    return run
  }, [])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote !== undefined && remote !== null && snapshotJson === initialSnapshotJsonRef.current) {
      const next = normalize(remote)
      applyNormalized(next)
      lastSavedJsonRef.current = JSON.stringify(next)
    } else if (remote !== undefined && remote !== null) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, normalize, applyNormalized])

  const persistSnapshot = useCallback((json: string, data: XhsExtendedState): Promise<boolean> => {
    return runSerial(async () => {
      if (json === lastSavedJsonRef.current) return true
      const controller = historyRef.current
      if (controller.status !== 'ready' || controller.conflict) return false
      const ok = await controller.saveDraft(
        draftId, xhsDraftTitle(data), data, xhsExtSummary(data), { kind: 'manual' },
      )
      if (ok) lastSavedJsonRef.current = json
      return ok
    })
  }, [runSerial])

  /** Explicit immediate draft persistence for verified image completion/failure state. */
  const persistDraftNow = useCallback((data: XhsExtendedState): Promise<boolean> => {
    return runSerial(async () => {
      const controller = historyRef.current
      if (controller.status !== 'ready' || controller.conflict) return false
      const ok = await controller.saveDraft(
        draftId, xhsDraftTitle(data), data, xhsExtSummary(data), { kind: 'manual' },
      )
      if (ok) lastSavedJsonRef.current = JSON.stringify(data)
      return ok
    })
  }, [runSerial])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot)
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await runSerial(async () => {
      return historyRef.current.save(
        xhsDraftTitle(snapshot), snapshot, xhsExtSummary(snapshot), { kind: 'manual' },
      )
    })
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot, runSerial])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<XhsExtendedState>): void => {
    applyNormalized(normalize(entry.data))
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<XhsExtendedState>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await runSerial(async () => {
      return historyRef.current.save(
        xhsDraftTitle(adopted),
        adopted,
        `${xhsExtSummary(adopted)} · 采用历史版本为新版`,
        { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
      )
    })
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork, runSerial])

  const handleContinue = useCallback((entry: StudioHistoryEntry<XhsExtendedState>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '小红书快捷创作 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<XhsExtendedState>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = xhsReferenceText(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的笔记内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将结果放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制结果，请在官方输入框粘贴后由你发送。'
          : '未能引用该结果，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }, [actions, normalize])

  const handleDeleteEntry = useCallback(async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const handleClearHistory = useCallback(async (): Promise<void> => {
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const persistCompletedVersion = useCallback(async (
    data: XhsExtendedState,
    source: StudioHistoryEntry<XhsExtendedState>['source'],
    summarySuffix: string,
  ): Promise<boolean> => {
    return runSerial(async () => {
      const controller = historyRef.current
      const title = xhsDraftTitle(data)
      const summary = `${xhsExtSummary(data)} · ${summarySuffix}`
      const draftOk = await controller.saveDraft(draftId, title, data, summary, source)
      if (draftOk) lastSavedJsonRef.current = JSON.stringify(data)
      const saved = await controller.save(title, data, summary, source)
      return draftOk && saved !== null
    })
  }, [runSerial])

  /** Save a separate history version without touching the current draft. */
  const saveNewVersion = useCallback(async (
    data: XhsExtendedState,
    source: StudioHistoryEntry<XhsExtendedState>['source'],
    summarySuffix: string,
  ): Promise<boolean> => {
    return runSerial(async () => {
      const saved = await historyRef.current.save(
        xhsDraftTitle(data),
        data,
        `${xhsExtSummary(data)} · ${summarySuffix}`,
        source,
      )
      return saved !== null
    })
  }, [runSerial])

  return {
    history,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
    persistCompletedVersion,
    persistDraftNow,
    saveNewVersion,
  }
}
