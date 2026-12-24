/**
 * 视觉四页共享的页面编排 Hook：草稿/执行/历史与生成、改写、采用、交接、复制动作。
 *
 * 四个入口只在各自文件里声明业务字段与校验规则；请求构建、竞态保护、
 * 回执保存和提示语义统一收口在这里。视图仍通过 props 接收数据与回调。
 */
import { useState } from 'react'
import type { StudioActions, StudioContext } from '../../../types.ts'
import { notify } from '../../shared/restored.tsx'
import { useStudioDeliveryHistoryFocus, type StudioViewMode } from '../../shared/history.tsx'
import { copyTextToClipboard } from '../../../clipboard.ts'
import type { VisualErrors, VisualPageId } from '../../../pages/visual-model.ts'
import type {
  VisualCandidateField,
  VisualPageMeta,
} from '../config.ts'
import {
  buildVisualExecutionInput,
  buildVisualRewriteInput,
  buildVisualStudioHandoff,
  visualErrorText,
} from '../model.ts'
import { adoptVisualResult } from '../adoption.ts'
import { saveVisualVersion, useVisualDraftState } from './use-visual-draft-state.ts'
import { useVisualExecution } from './use-visual-execution.ts'
import { useVisualHistoryActions } from './use-visual-history-actions.ts'

export type VisualHandoffState = 'idle' | 'sending' | 'done' | 'error'

export interface VisualWorkbenchArgs<T extends object> {
  readonly pageId: VisualPageId
  readonly label: string
  readonly context: StudioContext | undefined
  readonly actions: StudioActions | undefined
  readonly createDefault: (ctx?: StudioContext) => T
  readonly normalize: (raw: unknown, ctx?: StudioContext) => T
  readonly describe: (data: T, ctx?: StudioContext) => VisualPageMeta
  readonly validate: (data: T, ctx?: StudioContext) => VisualErrors
  readonly referenceText: (data: T, ctx?: StudioContext) => string
  readonly applyCandidates: (prev: T, candidates: readonly VisualCandidateField[]) => T
  readonly runOptions?: (data: T) => { readonly existingScreens?: number } | undefined
}

export function useVisualWorkbench<T extends object>(args: VisualWorkbenchArgs<T>) {
  const {
    pageId, label, context, actions, createDefault, normalize, describe,
    validate, referenceText, applyCandidates, runOptions,
  } = args
  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus(pageId, () => setView('history'))
  const [notice, setNotice] = useState('')
  const [handoffState, setHandoffState] = useState<VisualHandoffState>('idle')
  const draft = useVisualDraftState<T>(pageId, context, createDefault, normalize, describe)
  const { data: state, history } = draft
  const formFingerprint = JSON.stringify(state)
  const exec = useVisualExecution(pageId, formFingerprint, context)
  const errors = validate(state, context)
  const historyActions = useVisualHistoryActions<T>({
    label, context, actions, draft, normalize, describe, referenceText, setView,
  })
  const studioReady = context?.execution?.status().state === 'ready'
  const running = exec.busy
  const stale = exec.result.phase === 'done'
    && Boolean(exec.result.formFingerprint)
    && exec.result.formFingerprint !== formFingerprint
  const persistError = context?.studioStorage
    && (history.conflict || (history.error && history.status !== 'unavailable'))
    ? `草稿保存状态：${history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；可在历史页保存为版本或重试读取。' : history.error}`
    : ''

  const handleSave = () => saveVisualVersion(draft, context, actions, setNotice)

  const handleGenerate = async (): Promise<void> => {
    if (running) return
    if (!studioReady) {
      const reason = context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      notify(actions, reason, 'warning')
      return
    }
    const firstError = visualErrorText(Object.values(errors)[0])
    if (firstError) {
      setNotice(firstError)
      notify(actions, firstError, 'warning')
      return
    }
    const meta = describe(state, context)
    const input = buildVisualExecutionInput(pageId, meta, context)
    const finished = await exec.run(input, runOptions?.(state))
    if (finished && finished.phase !== 'done') {
      setNotice(finished.message)
      notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
    } else if (finished?.phase === 'done') {
      notify(actions, '官方会话已完成，返回了可编辑的文字方案；请确认后采用到创作。', 'info')
    }
  }

  const handleAdopt = () => adoptVisualResult(
    draft,
    actions,
    setNotice,
    exec.result,
    applyCandidates,
    exec.markAdopted,
  )

  const handleRewrite = async (target: VisualCandidateField): Promise<void> => {
    if (exec.busy) return
    if (exec.result.phase !== 'done') {
      notify(actions, '只有已完成的结果才能局部改写。', 'warning')
      return
    }
    const current = exec.result.candidates.find((field) => field.key === target.key) ?? target
    const meta = describe(state, context)
    const input = buildVisualRewriteInput(pageId, meta, context, current, current.value)
    const finished = await exec.runRewrite(input, current)
    if (!finished) return
    setNotice(finished.message)
    notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending') return
    setHandoffState('sending')
    try {
      const meta = describe(state, context)
      const scopeKey = `${context?.spaceId ?? ''}::${context?.projectId ?? ''}`
      const handoff = buildVisualStudioHandoff(pageId, meta, context, scopeKey, history.revision || 1)
      const result = await actions.bringToConversation(handoff)
      if (result === false) {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
        return
      }
      setHandoffState('done')
      notify(actions, '已将需求草稿带到官方 AI 对话，请在官方对话中确认发送。', 'success')
    } catch {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
    }
  }

  const handleCopy = (text: string): void => {
    void copyTextToClipboard(text).then((result) => setNotice(result.ok ? '已复制到剪贴板' : '复制失败'))
  }

  return {
    view, setView, notice, handoffState, draft, exec, history, historyActions, errors,
    formFingerprint, studioReady, running, stale, persistError,
    handleSave, handleGenerate, handleAdopt, handleRewrite, handleHandoff, handleCopy,
  }
}
