/**
 * Draft persistence, hydration and history actions for the WeChat studio.
 *
 * Keeps the existing `wechat-article:current` draft key and exact messages;
 * page state and execution stay in the entry.
 */
import { useCallback, useEffect, useRef } from 'react'
import type { StudioContext, StudioPageProps } from '../../types.ts'
import { useStudioHistory, type StudioHistoryEntry } from '../shared/history.tsx'
import { notify } from '../shared/restored.tsx'
import type { WechatConfirmHandler } from './confirm.ts'
import {
  wechatDraftSummary,
  wechatDraftTitle,
  wechatReferenceText,
  type WechatState,
} from './model.ts'

export interface WechatPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly snapshot: WechatState
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => WechatState
  readonly applyNormalized: (next: WechatState) => void
  readonly onWork: () => void
  /** Shared-dialog confirmation for dirty restore / clear history. */
  readonly confirm: WechatConfirmHandler
}

export function useWechatPersistence(options: WechatPersistenceOptions) {
  const { context, actions, snapshot, snapshotJson, composing, normalize, applyNormalized, onWork, confirm } = options
  const history = useStudioHistory<WechatState>(context, 'wechat-article')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: WechatState } | null>(null)
  const draftId = 'wechat-article:current'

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

  const persistSnapshot = useCallback(async (json: string, data: WechatState): Promise<boolean> => {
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
          draftId, wechatDraftTitle(currentData), currentData, wechatDraftSummary(currentData), { kind: 'manual' },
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
  }, [])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot)
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      wechatDraftTitle(snapshot), snapshot, wechatDraftSummary(snapshot), { kind: 'manual' },
    )
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot])

  const restoreEntry = useCallback(async (entry: StudioHistoryEntry<WechatState>): Promise<void> => {
    if (snapshotJson !== lastSavedJsonRef.current) {
      const ok = await confirm({
        title: '恢复为当前页面副本？',
        message: '当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。取消会保留当前页面。',
        confirmLabel: '恢复副本',
        cancelLabel: '保留当前',
      })
      if (!ok) return
    }
    applyNormalized(normalize(entry.data))
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, confirm, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<WechatState>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      wechatDraftTitle(adopted),
      adopted,
      `${wechatDraftSummary(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork])

  const handleContinue = useCallback((entry: StudioHistoryEntry<WechatState>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '公众号快捷创作 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<WechatState>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = wechatReferenceText(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文章内容。', 'warning')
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
    const approved = await confirm({
      title: '清空本页的历史版本？',
      message: '将删除本页保存的历史版本；当前草稿和原会话不会被删除。取消会保留全部历史版本。',
      confirmLabel: '清空历史版本',
      cancelLabel: '保留历史',
      tone: 'danger',
    })
    if (!approved) return
    const cleared = await historyRef.current.clear()
    notify(actions, cleared ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', cleared ? 'info' : 'error')
  }, [actions, confirm])

  const persistCompletedVersion = useCallback(async (
    data: WechatState,
    source: StudioHistoryEntry<WechatState>['source'],
    summarySuffix: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = wechatDraftTitle(data)
    const summary = `${wechatDraftSummary(data)} · ${summarySuffix}`
    const draftOk = await controller.saveDraft(draftId, title, data, summary, source)
    if (draftOk) lastSavedJsonRef.current = JSON.stringify(data)
    const saved = await controller.save(title, data, summary, source)
    return saved !== null
  }, [])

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
