/**
 * 脚本草稿持久化：宿主历史控制器的水合、串行自动保存、版本历史操作。
 *
 * 视频脚本 / 直播脚本共用；只通过注入的 studioStorage 历史控制器读写，
 * 不直接访问浏览器持久化或网络。
 */
import { useCallback, useEffect, useRef } from 'react'
import type { StudioPageProps } from '../../../types.ts'
import { notify } from '../../shared/restored.tsx'
import { useStudioHistory, type StudioHistoryEntry } from '../../shared/history.tsx'

interface ScriptPersistenceOptions<T> {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly pageId: 'video-script' | 'live-script'
  readonly pageLabel: string
  readonly draftId: string
  readonly snapshot: T
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => T
  readonly applyNormalized: (next: T) => void
  readonly titleOf: (data: T) => string
  readonly summaryOf: (data: T) => string
  readonly referenceTextOf: (data: T) => string
  readonly onWork: () => void
}

export function useScriptPersistence<T>(options: ScriptPersistenceOptions<T>) {
  const {
    context, actions, pageId, pageLabel, draftId, snapshot, snapshotJson, composing,
    normalize, applyNormalized, titleOf, summaryOf, referenceTextOf, onWork,
  } = options
  const history = useStudioHistory<T>(context, pageId)
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: T } | null>(null)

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

  const persistSnapshot = useCallback(async (
    json: string,
    data: T,
    source?: StudioHistoryEntry<T>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          draftId, titleOf(currentData), currentData, summaryOf(currentData), source ?? { kind: 'manual' },
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [draftId, titleOf, summaryOf])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(titleOf(snapshot), snapshot, summaryOf(snapshot), { kind: 'manual' })
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot, titleOf, summaryOf])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<T>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    const next = normalize(entry.data)
    applyNormalized(next)
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      titleOf(adopted),
      adopted,
      `${summaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork, summaryOf, titleOf])

  const handleContinue = useCallback((entry: StudioHistoryEntry<T>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, `${pageLabel} · 历史原会话`)
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions, pageLabel])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = referenceTextOf(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的脚本内容。', 'warning')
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
  }, [actions, normalize, referenceTextOf])

  const handleDeleteEntry = useCallback(async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const handleClearHistory = useCallback(async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const persistCompletedVersion = useCallback(async (
    data: T,
    source: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = titleOf(data)
    const baseSummary = summaryOf(data)
    const summary = summarySuffix ? `${baseSummary} · ${summarySuffix}` : baseSummary
    const draftOk = await controller.saveDraft(draftId, title, data, summary, source)
    if (draftOk) lastSavedJsonRef.current = JSON.stringify(data)
    const saved = await controller.save(title, data, summary, source)
    return saved !== null
  }, [draftId, summaryOf, titleOf])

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
  }
}
