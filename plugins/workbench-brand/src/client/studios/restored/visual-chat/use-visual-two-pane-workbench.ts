/**
 * Business draft/history controller for the default two-pane visual studios.
 *
 * Reuses the shared `useStudioHistory` / `useVisualDraftState` chain with the
 * same pageId and draft slot as the legacy visual workbench, so switching
 * between the two paths never writes to a second truth. Only verified image
 * references from the tracked official session enter the draft; bytes remain
 * in the official session.
 */
import { useEffect, useState } from 'react'
import type { StudioActions, StudioContext } from '../../types.ts'
import {
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from '../shared/history.tsx'
import { notify } from '../shared/restored.tsx'
import type {
  VisualDraftController,
  VisualHistoryActions,
} from '../visual/config.ts'
import { useVisualDraftState } from '../visual/hooks/use-visual-draft-state.ts'
import { useVisualHistoryActions } from '../visual/hooks/use-visual-history-actions.ts'
import type { OfficialImageSessionController, VisualPageKind } from './useOfficialImageSession.ts'
import {
  buildVisualDraftExport,
  syncVisualEvidence,
  visualEvidenceSource,
} from './visual-evidence.ts'
import {
  visualTwoPanePageConfig,
  type VisualTwoPaneDraft,
} from './visual-page-draft.ts'
import type { DemoGallery } from '../../../../../../../shared/demo-lingzhi.ts'

export interface VisualTwoPaneWorkbench {
  readonly view: StudioViewMode
  readonly setView: (view: StudioViewMode) => void
  readonly draft: VisualDraftController<VisualTwoPaneDraft>
  readonly demo?: DemoGallery
  readonly historyActions: VisualHistoryActions<VisualTwoPaneDraft>
  readonly plan: string
  readonly onPlanChange: (value: string) => void
  readonly onSaveDraft: () => void
  readonly onSaveVersion: () => void
  readonly onExportDraft: () => void
  readonly saving: boolean
  readonly historyCount: number
  readonly notice: string
  readonly persistError: string
}

function downloadTextFile(filename: string, text: string): boolean {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return false
  let href = ''
  try {
    href = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }))
    const anchor = document.createElement('a')
    anchor.href = href
    anchor.download = filename
    anchor.rel = 'noopener'
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return true
  } catch {
    return false
  } finally {
    if (href) setTimeout(() => URL.revokeObjectURL(href), 10_000)
  }
}

export function useVisualTwoPaneWorkbench(input: {
  readonly pageId: VisualPageKind
  readonly label: string
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly session: OfficialImageSessionController
}): VisualTwoPaneWorkbench {
  const { pageId, label, context, actions, session } = input
  const config = visualTwoPanePageConfig(pageId)
  const [view, setView] = useState<StudioViewMode>('work')
  const [notice, setNotice] = useState('')
  useStudioDeliveryHistoryFocus(pageId, () => setView('history'))
  const draft = useVisualDraftState<VisualTwoPaneDraft>(
    pageId,
    context,
    config.createDefault,
    config.normalize,
    config.describe,
  )
  const historyActions = useVisualHistoryActions<VisualTwoPaneDraft>({
    label,
    context,
    actions,
    draft,
    normalize: config.normalize,
    describe: config.describe,
    referenceText: config.referenceText,
    setView,
  })
  const { history } = draft
  const persistError = context?.studioStorage
    && (history.conflict || (history.error && history.status !== 'unavailable'))
    ? `草稿保存状态：${history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；可在历史页保存为版本或重试读取。' : history.error}`
    : ''

  // Keep stored evidence aligned with the exact tracked official session.
  // Unbound/restoring sessions keep the last saved snapshot; unauthorized
  // poster-remake clears both lists; a bound session replaces them atomically.
  useEffect(() => {
    const next = syncVisualEvidence(draft.data, {
      sessionId: session.sessionId,
      restoring: session.restoring,
      gateRequired: session.gateRequired,
      gateMet: session.gateMet,
      confirmRights: session.confirmRights,
      outputs: session.gateMet ? session.images : [],
      references: session.gateRequired && session.gateMet ? session.references : [],
    })
    if (next !== draft.data) draft.setData(next)
  }, [
    draft.data,
    draft.setData,
    session.sessionId,
    session.restoring,
    session.gateRequired,
    session.gateMet,
    session.confirmRights,
    session.images,
    session.references,
  ])

  const onPlanChange = (value: string) => {
    draft.update((prev) => ({ ...prev, aiPlan: value }))
  }

  const onSaveDraft = () => {
    void (async () => {
      const durable = Boolean(context?.studioStorage)
      const ok = await draft.saveDraftNow(draft.data, { kind: 'manual' })
      if (!durable) {
        setNotice('未连接业务存储：草稿仅保留在当前页面，刷新后会丢失。')
        notify(actions, '未连接业务存储，草稿未写入当前空间。', 'warning')
        return
      }
      setNotice(ok
        ? '草稿已保存到当前空间。'
        : '草稿保存失败或正在冲突中，当前内容仍保留在页面。')
      notify(actions, ok ? '草稿已保存到当前空间。' : '草稿未保存，当前内容仍保留。', ok ? 'success' : 'warning')
    })()
  }

  const onSaveVersion = () => {
    void (async () => {
      const source = visualEvidenceSource(draft.data, session.sessionId)
      let saved: StudioHistoryEntry<VisualTwoPaneDraft> | null = null
      try {
        saved = await draft.saveVersionNow(undefined, source)
      } catch {
        saved = null
      }
      if (!saved) {
        setNotice('保存版本失败，当前内容仍保留，请稍后重试。')
        notify(actions, '保存版本失败，当前内容仍保留，请稍后重试。', 'error')
        return
      }
      const durable = Boolean(context?.studioStorage)
      setNotice(durable ? '已保存历史版本到当前空间。' : '已保存临时版本（未连接业务存储）。')
      notify(
        actions,
        durable ? '已保存到当前空间的业务存储。' : '已保存为当前会话的临时版本（未连接业务存储）。',
        'success',
      )
    })()
  }

  const onExportDraft = () => {
    const data = draft.data
    const text = buildVisualDraftExport({
      pageId,
      pageLabel: label,
      plan: data.aiPlan ?? '',
      results: data.results ?? [],
      quotes: data.quotes ?? [],
      ...(pageId === 'detail-page' && 'screens' in data ? { screens: data.screens } : {}),
      liveSessionId: session.sessionId,
    })
    const ok = downloadTextFile(`no996-${pageId}-draft.md`, text)
    setNotice(ok
      ? '已开始下载当前稿（文字清单与已核验图片引用）；未包含未核验图片或拼图。'
      : '导出未能启动；可先复制文字方案。')
  }

  return {
    view,
    setView,
    draft,
    historyActions,
    plan: draft.data.aiPlan ?? '',
    demo: draft.data.demo,
    onPlanChange,
    onSaveDraft,
    onSaveVersion,
    onExportDraft,
    saving: history.saving,
    historyCount: history.entries.length,
    notice,
    persistError,
  }
}
