/**
 * Draft persistence, hydration and history actions for the Moments studio.
 *
 * Keeps the existing `moments:current` draft key, legacy-shape normalization
 * and exact toast texts; page state stays in the entry.
 */
import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { StudioContext, StudioPageProps, StudioReference } from '../../types.ts'
import { useStudioHistory, type StudioHistoryEntry } from '../shared/history.tsx'
import { notify } from '../shared/restored.tsx'
import {
  momentsSummaryOf,
  momentsTitleOf,
  normalizeMomentsDraft,
} from './model.ts'
import type { MomentCandidate, MomentSchedule, MomentsDraft } from './options.ts'

export interface MomentsDraftSetters {
  readonly setIdea: Dispatch<SetStateAction<string>>
  readonly setPersonaRefId: Dispatch<SetStateAction<string>>
  readonly setProductRefId: Dispatch<SetStateAction<string>>
  readonly setCandidates: Dispatch<SetStateAction<readonly MomentCandidate[]>>
  readonly setSchedules: Dispatch<SetStateAction<readonly MomentSchedule[]>>
  readonly setPageView: Dispatch<SetStateAction<'work' | 'history'>>
}

export interface UseMomentsPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly products: readonly StudioReference[]
  readonly personas: readonly StudioReference[]
  readonly snapshot: MomentsDraft
  readonly snapshotJson: string
  readonly composing: boolean
  readonly setters: MomentsDraftSetters
  /** Provenance of the current draft (AI source only after explicit apply). */
  readonly getDraftSource?: () => StudioHistoryEntry<MomentsDraft>['source']
  /** Called after a draft is hydrated/restored so transient review state can reset. */
  readonly onDraftApplied?: () => void
}

export function useMomentsPersistence(options: UseMomentsPersistenceOptions) {
  const {
    context, actions, products, personas, snapshot, snapshotJson, composing, setters,
    getDraftSource, onDraftApplied,
  } = options
  const history = useStudioHistory<MomentsDraft>(context, 'moments')
  const historyRef = useRef(history)
  historyRef.current = history
  const getDraftSourceRef = useRef(getDraftSource)
  getDraftSourceRef.current = getDraftSource
  const onDraftAppliedRef = useRef(onDraftApplied)
  onDraftAppliedRef.current = onDraftApplied
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: MomentsDraft } | null>(null)

  const applyDraft = useCallback(
    (raw: unknown): MomentsDraft => {
      const next = normalizeMomentsDraft(raw, products, personas)
      setters.setIdea(next.idea)
      setters.setPersonaRefId(next.personaRefId)
      setters.setProductRefId(next.productRefId)
      setters.setCandidates(next.candidates)
      setters.setSchedules(next.schedules)
      lastSavedJsonRef.current = JSON.stringify(next)
      onDraftAppliedRef.current?.()
      return next
    },
    [personas, products, setters],
  )

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (json: string, data: MomentsDraft): Promise<boolean> => {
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
          'moments:current',
          momentsTitleOf(currentData),
          currentData,
          momentsSummaryOf(currentData),
          getDraftSourceRef.current?.() ?? { kind: 'manual' },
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
    const saved = await historyRef.current.save(momentsTitleOf(snapshot), snapshot, momentsSummaryOf(snapshot), {
      ...(getDraftSourceRef.current?.() ?? { kind: 'manual' }),
    })
    if (saved) {
      notify(
        actions,
        context?.studioStorage ? '已保存到当前空间的业务存储。' : '当前预览未连接业务存储，记录仅保留在本次会话内存中。',
        context?.studioStorage ? 'ok' : 'warning',
      )
    } else {
      notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    }
  }, [actions, context?.studioStorage, snapshot])

  const restoreEntry = (entry: StudioHistoryEntry<MomentsDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setters.setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<MomentsDraft>): Promise<void> => {
    const adopted = normalizeMomentsDraft(entry.data, products, personas)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      momentsTitleOf(adopted),
      adopted,
      `${momentsSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setters.setPageView('work')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<MomentsDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '朋友圈快捷创作 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<MomentsDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeMomentsDraft(entry.data, products, personas)
    const text = old.schedules[0]?.body || old.candidates[0]?.body || old.idea
    if (!text.trim()) {
      notify(actions, '这条历史记录没有可引用的文本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text.trim())
    notify(
      actions,
      result === 'referenced'
        ? '已将所选内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选内容，请在官方输入框粘贴后由你发送。'
          : '未能引用所选内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  return {
    history,
    historyRef,
    applyDraft,
    persistSnapshot,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
  }
}
