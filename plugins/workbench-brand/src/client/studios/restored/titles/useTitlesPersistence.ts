/**
 * Persistence, hydration and history actions for the title studio.
 *
 * Keeps the existing `titles:current` draft key, history contract and exact
 * toast messages; state itself stays in the page entry.
 */
import { useCallback, useEffect, useRef, type Dispatch, type SetStateAction } from 'react'
import type { StudioContext, StudioMethodConfig, StudioPageProps, StudioReference } from '../../types.ts'
import {
  useStudioHistory,
  type StudioHistoryEntry,
} from '../shared/history.tsx'
import { notify } from '../shared/restored.tsx'
import { normalizeTitlesDraft, validRefId } from './model.ts'
import type { ManualTitleItem, TitlePlatform, TitlesDraft } from './options.ts'

export interface TitlesDraftSetters {
  readonly setAudience: Dispatch<SetStateAction<string>>
  readonly setTopic: Dispatch<SetStateAction<string>>
  readonly setPlatform: Dispatch<SetStateAction<TitlePlatform>>
  readonly setToneIntensity: Dispatch<SetStateAction<number>>
  readonly setSupplement: Dispatch<SetStateAction<string>>
  readonly setProductRefId: Dispatch<SetStateAction<string>>
  readonly setPersonaRefId: Dispatch<SetStateAction<string>>
  readonly setGoal: Dispatch<SetStateAction<string>>
  readonly setCount: Dispatch<SetStateAction<string>>
  readonly setItems: Dispatch<SetStateAction<ManualTitleItem[]>>
  readonly setSelectedId: Dispatch<SetStateAction<string | null>>
  readonly setPageView: Dispatch<SetStateAction<'work' | 'history'>>
}

export interface UseTitlesPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly method: StudioMethodConfig
  readonly countOptions: readonly { readonly value: string; readonly label: string }[]
  readonly products: readonly StudioReference[]
  readonly personas: readonly StudioReference[]
  readonly snapshot: TitlesDraft
  readonly snapshotJson: string
  readonly composing: boolean
  readonly setters: TitlesDraftSetters
  /** Records an officially confirmed Session from this work after a real open. */
  readonly onVerifiedSession?: (sessionId: string) => void
  /** Source of the currently edited draft: AI receipt after apply, else manual. */
  readonly getDraftSource?: () => StudioHistoryEntry<TitlesDraft>['source'] | undefined
}

export function useTitlesPersistence(options: UseTitlesPersistenceOptions) {
  const {
    context, actions, method, countOptions, products, personas,
    snapshot, snapshotJson, composing, setters, onVerifiedSession, getDraftSource,
  } = options
  const history = useStudioHistory<TitlesDraft>(context, 'titles')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: TitlesDraft } | null>(null)

  const applyDraft = useCallback((raw: unknown): TitlesDraft => {
    const next = normalizeTitlesDraft(raw, method.itemMaxLength)
    setters.setAudience(next.audience)
    setters.setTopic(next.topic)
    setters.setPlatform(next.platform)
    setters.setToneIntensity(next.toneIntensity)
    setters.setSupplement(next.supplement)
    setters.setProductRefId(validRefId(products, next.productRefId))
    setters.setPersonaRefId(validRefId(personas, next.personaRefId))
    setters.setGoal(method.goals.some((option) => option.value === next.goal) ? next.goal : method.defaultGoal)
    setters.setCount(countOptions.some((option) => option.value === next.count) ? next.count : (method.defaultParams.count ?? countOptions[0]?.value ?? '5'))
    setters.setItems(next.items.map((item) => ({ ...item })))
    setters.setSelectedId(next.selectedId)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [countOptions, method, personas, products, setters])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // The user typed before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      // Empty server scope plus early local typing still needs the first
      // autosave; the only known persisted baseline is the initial snapshot.
      lastSavedJsonRef.current = snapshotJson === initialSnapshotJsonRef.current ? snapshotJson : ''
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: TitlesDraft,
    source?: StudioHistoryEntry<TitlesDraft>['source'],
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
          'titles:current',
          currentData.topic.trim() || currentData.audience.trim() || '爆款标题草稿',
          currentData,
          `${currentData.items.length} 条标题`,
          source,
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
      void persistSnapshot(snapshotJson, snapshot, getDraftSource?.() ?? { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot, getDraftSource])

  const historyTitle = (): string => snapshot.topic.trim() || snapshot.audience.trim() || '爆款标题草稿'

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      historyTitle(),
      snapshot,
      `${snapshot.items.length} 条标题 · ${snapshot.platform}`,
      getDraftSource?.() ?? { kind: 'manual' },
    )
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [snapshot, actions, getDraftSource])

  const restoreEntry = (entry: StudioHistoryEntry<TitlesDraft>): boolean => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return false
    }
    applyDraft(entry.data)
    setters.setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
    return true
  }

  const adoptEntry = async (entry: StudioHistoryEntry<TitlesDraft>): Promise<void> => {
    const adopted = normalizeTitlesDraft(entry.data, method.itemMaxLength)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      adopted.topic || adopted.audience || '采用的标题版本',
      adopted,
      `${adopted.items.length} 条标题 · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setters.setPageView('work')
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }

  const handleContinue = (entry: StudioHistoryEntry<TitlesDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '爆款标题 · 历史原会话')
    if (opened) onVerifiedSession?.(sessionId)
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<TitlesDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeTitlesDraft(entry.data, method.itemMaxLength)
    const selected = old.items.find((item) => item.id === old.selectedId) ?? old.items[0]
    if (!selected) {
      notify(actions, '这条历史记录没有可选中的标题。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, selected.text)
    if (result !== 'failed') onVerifiedSession?.(sessionId)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选标题放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选标题，请在官方输入框粘贴后由你发送。'
          : '未能引用所选标题，可恢复版本后手动复制。',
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
    lastSavedJsonRef,
    hydratedRef,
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
