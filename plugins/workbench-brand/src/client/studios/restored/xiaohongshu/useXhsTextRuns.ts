/**
 * Xiaohongshu official-AI text runs: generate, rewrite, reference breakdown
 * and suggestion generation. Every call goes through `submitStudioAction` on
 * the host adapter; drafts are only written after `completed` outcomes are
 * validated against the current snapshot and the user confirms replacement.
 */
import { useRef, type Dispatch, type SetStateAction } from 'react'
import type {
  StudioContext,
  StudioExecutionInput,
  StudioPageProps,
} from '../../types.ts'
import { notify } from '../shared/restored.tsx'
import type { StudioHistoryEntry } from '../shared/history.tsx'
import { submitStudioAction } from '../../studio-action.ts'
import type { HandoffState, XhsRunTask } from './options.ts'
import { pendingOutcomeLabel, xhsAiSource } from './model.ts'
import {
  buildXhsPages,
  type XhsExtendedState,
  type XhsImagePage,
} from './pages.ts'

export type XhsRunState = 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'

export interface XhsBuildInput {
  (
    task: XhsRunTask,
    targetText?: string,
    imagePage?: { readonly index: number; readonly page: XhsImagePage; readonly totalPages?: number },
  ): StudioExecutionInput
}

export interface XhsTextRunsOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly state: XhsExtendedState
  readonly stateRef: { current: XhsExtendedState }
  readonly aliveRef: { current: boolean }
  readonly snapshotJson: string
  readonly hasReference: boolean
  readonly runState: XhsRunState
  readonly setRunState: Dispatch<SetStateAction<XhsRunState>>
  readonly setRunMessage: Dispatch<SetStateAction<string>>
  readonly setActiveTask: Dispatch<SetStateAction<XhsRunTask | null>>
  readonly setHandoffState: Dispatch<SetStateAction<HandoffState>>
  readonly applyNormalized: (next: XhsExtendedState) => void
  readonly update: (patch: Partial<XhsExtendedState>) => void
  readonly setActivePage: Dispatch<SetStateAction<number>>
  readonly persistCompletedVersion: (
    data: XhsExtendedState,
    source: StudioHistoryEntry<XhsExtendedState>['source'],
    summarySuffix: string,
  ) => Promise<boolean>
  readonly runAllPageImages: (total: number) => Promise<{ readonly done: number; readonly failed: number }>
  readonly buildInput: XhsBuildInput
}

export function useXhsTextRuns(options: XhsTextRunsOptions) {
  const {
    context, actions, state, stateRef, aliveRef, snapshotJson,
    hasReference,
    runState, setRunState, setRunMessage, setActiveTask, setHandoffState,
    applyNormalized, update, setActivePage, persistCompletedVersion, runAllPageImages, buildInput,
  } = options
  const abortRef = useRef<AbortController | null>(null)

  const runTextGenerate = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!state.topic.trim()) {
      notify(actions, '请先在左侧写下这篇笔记想分享什么。', 'warning')
      return
    }
    if (state.workMode === 'wizard' && !hasReference) {
      notify(actions, '参考复刻请先粘贴参考笔记全文，或从参考库选择一篇。', 'warning')
      return
    }
    if (state.workMode === 'wizard' && state.breakdownBlocks.length === 0) {
      notify(actions, '请先点「拆解参考并预览复刻」，看清拆解后再用自己的素材生成。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      notify(actions, reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask('generate')
    setRunState('running')
    setRunMessage('正在调用官方 AI 生成笔记图文（标题、正文与话题）…')
    const input = buildInput('generate')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次生成，输入与现有草稿保留。')
        notify(actions, '已取消本次生成，输入与现有草稿保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有草稿未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有草稿保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingOutcomeLabel(status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, 'info')
        return
      }
      const base = stateRef.current
      const source = xhsAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('生成期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (!rows.length || rows.some(row => !row)) throw Error('缺少经校验的候选内容')
      const [title, content, summary, ...tags] = rows
      if (!title || !content || !summary) throw Error('缺少有效笔记候选')
      if ((base.title || base.content || base.summary || (base.autoTags && base.tags.length)) &&
          !window.confirm(`采用新笔记并替换当前标题、摘要、正文${base.autoTags ? '及标签' : ''}？逐页图片将按新文案重新生成。\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('未采用新笔记，原稿已保留。')
        return
      }
      const pages = buildXhsPages(title, content, base.imageCount)
      const next: XhsExtendedState = {
        ...base, title, content, summary, tags: base.autoTags ? tags : base.tags, pages,
      }
      applyNormalized(next)
      setActivePage(0)
      const saved = await persistCompletedVersion(next, source, '官方 AI 生成图文')
      const savedNote = saved ? '文字稿已保存到业务历史。' : '文字稿已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`标题与正文已回填，共 ${pages.length} 页；正在按封面与内页顺序逐页生成图片，单页失败可单独重试。${savedNote}`)
      notify(actions, `笔记文字已回填（${pages.length} 页），正在逐页生成图片。`, saved ? 'ok' : 'error')
      const imageResult = await runAllPageImages(pages.length)
      if (!aliveRef.current) return
      const imageNote = imageResult.failed === 0
        ? `全部 ${imageResult.done} 页图片已核验完成。`
        : `图片完成 ${imageResult.done}/${pages.length} 页，${imageResult.failed} 页失败；在预览区切到该页点「重试本页」即可，不影响其他页。`
      setRunMessage(`图文处理完成：${imageNote}${savedNote}`)
      notify(actions, imageNote, imageResult.failed === 0 ? 'ok' : 'warning')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  const runRewrite = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!state.content.trim()) {
      notify(actions, '请先填写正文，或先生成初稿后再改写。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      notify(actions, reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask('rewrite')
    setRunState('running')
    setRunMessage('正在调用官方 AI 改写当前正文…')
    const input = buildInput('rewrite', state.content.trim())
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次改写，输入与现有草稿保留。')
        notify(actions, '已取消本次改写，输入与现有草稿保留。', 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        setRunState(failed ? 'error' : 'pending')
        setRunMessage(failed ? `执行失败：${message}。现有草稿未改变。` : `任务尚未完成（${pendingOutcomeLabel(outcome.status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      const base = stateRef.current
      const source = xhsAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('改写期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (rows.length !== 1 || !rows[0]) throw Error('缺少有效改写候选')
      if (!window.confirm(`仅替换笔记正文，保留其他字段与已有图片。采用此改写？\n\n${rows[0]}`)) {
        setRunState('idle')
        setRunMessage('未采用改写，原稿已保留。')
        return
      }
      const next = { ...base, content: rows[0] }
      applyNormalized(next)
      const saved = await persistCompletedVersion(next, source, '智能改写')
      const note = '已改写正文；标题、标签与已有图片保持原样，图上文字如需同步请更换图片。'
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  /** 参考复刻第一步：用 outline 合同拆解参考笔记结构（仅文字预览，不是图片）。 */
  const runBreakdown = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!hasReference) {
      notify(actions, '请先粘贴参考笔记全文，或从参考库选择一篇。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      notify(actions, reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask('outline')
    setRunState('running')
    setRunMessage('正在拆解参考笔记的结构…')
    const input = buildInput('outline')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次拆解，参考笔记与现有草稿保留。')
        notify(actions, '已取消本次拆解，参考笔记与现有草稿保留。', 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        setRunState(failed ? 'error' : 'pending')
        setRunMessage(failed ? `拆解失败：${message}。现有草稿未改变。` : `拆解尚未完成（${pendingOutcomeLabel(outcome.status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      const base = stateRef.current
      const source = xhsAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('拆解期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (!rows.length || rows.some(row => !row)) throw Error('缺少经校验的拆解内容')
      if (base.breakdownBlocks.length && !window.confirm(`替换已有拆解（${base.breakdownBlocks.length} 条）？\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('已保留原有拆解。')
        return
      }
      const next = { ...base, breakdownBlocks: rows }
      applyNormalized(next)
      const saved = await persistCompletedVersion(next, source, '参考笔记拆解')
      const savedNote = saved ? '拆解已保存到业务历史。' : '拆解已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`已拆解参考笔记 ${rows.length} 个结构块（仅文字预览，不是图片）。对照右侧拆解与素材，再点「用我的素材生成图文」。${savedNote}`)
      notify(actions, `已拆解 ${rows.length} 个结构块，请对照后用自己的素材生成。`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`拆解失败：${message}。现有草稿未改变。`)
        notify(actions, `拆解失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  /** 输入建议：用 angles 合同生成 3 条可点选建议，点选只填入主题框。 */
  const runSuggestions = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可直接使用下方静态建议。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!state.topic.trim()) {
      notify(actions, '请先写下这篇笔记想分享什么，再生成建议。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      notify(actions, reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask('angles')
    setRunState('running')
    setRunMessage('正在生成输入建议…')
    const input = buildInput('angles')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次建议生成，现有输入保留。')
        return
      }
      if (outcome.status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState(outcome.status === 'failed' || outcome.status === 'rejected' ? 'error' : 'pending')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(stateRef.current) !== snapshotJson) throw Error('生成建议期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '').filter(Boolean) ?? []
      if (!rows.length) throw Error('缺少有效建议候选')
      update({ suggestions: rows.slice(0, 3) })
      setRunState('done')
      setRunMessage('已生成 3 条输入建议；点选任意一条只会填进左侧主题框，不会改动正文。')
      notify(actions, '已生成输入建议，点选即可填入主题框。', 'info')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次建议生成，现有输入保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`建议生成失败：${message}。现有输入未改变。`)
        notify(actions, `建议生成失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  return {
    abortRef,
    runTextGenerate,
    runRewrite,
    runBreakdown,
    runSuggestions,
  }
}
