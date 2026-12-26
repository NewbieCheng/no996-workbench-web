/**
 * Xiaohongshu official-AI text runs: generate, rewrite, reference breakdown
 * and suggestion generation. Every call goes through `submitStudioAction` on
 * the host adapter; completed outcomes are validated and staged as candidates,
 * never written into the draft until the user explicitly applies them.
 */
import { useRef, type Dispatch, type SetStateAction } from 'react'
import type {
  StudioContext,
  StudioExecutionInput,
  StudioPageProps,
} from '../../types.ts'
import { notify } from '../shared/restored.tsx'
import { submitStudioAction } from '../../studio-action.ts'
import type { HandoffState, XhsRunTask } from './options.ts'
import { pendingOutcomeLabel } from './model.ts'
import { createXhsCandidate, xhsCandidateWorkKey, type XhsCandidate } from './candidate.ts'
import type { XhsExtendedState, XhsImagePage } from './pages.ts'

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
  readonly stateRef: { current: XhsExtendedState }
  readonly aliveRef: { current: boolean }
  readonly hasReference: boolean
  readonly runState: XhsRunState
  readonly setRunState: Dispatch<SetStateAction<XhsRunState>>
  readonly setRunMessage: Dispatch<SetStateAction<string>>
  readonly setActiveTask: Dispatch<SetStateAction<XhsRunTask | null>>
  readonly setHandoffState: Dispatch<SetStateAction<HandoffState>>
  /** Add a validated candidate; false means the same receipt was already seen. */
  readonly offerCandidate: (candidate: XhsCandidate) => boolean
  readonly buildInput: XhsBuildInput
}

export function useXhsTextRuns(options: XhsTextRunsOptions) {
  const {
    context, actions, stateRef, aliveRef, hasReference,
    runState, setRunState, setRunMessage, setActiveTask, setHandoffState,
    offerCandidate, buildInput,
  } = options
  const abortRef = useRef<AbortController | null>(null)
  const requestSeq = useRef(0)

  const stage = (
    task: 'generate' | 'rewrite' | 'outline' | 'angles',
    base: XhsExtendedState,
    outcome: Parameters<typeof createXhsCandidate>[0]['outcome'],
    rows: readonly string[],
    requestToken: string,
    missingMessage: string,
    stagedMessage: string,
    duplicateMessage: string,
    notifyStaged: string,
  ): void => {
    const candidate = createXhsCandidate({
      workKey: xhsCandidateWorkKey(context),
      task,
      outcome,
      requestToken,
      state: base,
      rows,
      createdAt: Date.now(),
    })
    if (!candidate) throw Error(missingMessage)
    if (!offerCandidate(candidate)) {
      setRunState('done')
      setRunMessage(duplicateMessage)
      return
    }
    setRunState('done')
    setRunMessage(stagedMessage)
    notify(actions, notifyStaged, 'info')
  }

  const runTextGenerate = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    const base = stateRef.current
    if (!base.topic.trim()) {
      notify(actions, '请先在左侧写下这篇笔记想分享什么。', 'warning')
      return
    }
    if (base.workMode === 'wizard' && !hasReference) {
      notify(actions, '参考复刻请先粘贴参考笔记全文，或从本页参考草稿选择一篇。', 'warning')
      return
    }
    if (base.workMode === 'wizard' && base.breakdownBlocks.length === 0) {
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
    const requestToken = `request-${++requestSeq.current}`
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
      if (!aliveRef.current || controller.signal.aborted) return
      const rows = outcome.items?.map((item) => item.text?.trim() ?? '') ?? []
      stage(
        'generate',
        base,
        outcome,
        rows,
        requestToken,
        '缺少有效笔记候选',
        '官方 AI 已返回图文候选，尚未改动当前草稿；请在候选审阅区核对后采用或放弃。',
        '已收到相同回执，未重复添加候选；当前草稿保持不变。',
        '已收到图文候选，尚未写入当前草稿；请核对后采用或放弃。',
      )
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
    const base = stateRef.current
    if (!base.content.trim()) {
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
    const requestToken = `request-${++requestSeq.current}`
    const input = buildInput('rewrite', base.content.trim())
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
      if (!aliveRef.current || controller.signal.aborted) return
      const rows = outcome.items?.map((item) => item.text?.trim() ?? '') ?? []
      stage(
        'rewrite',
        base,
        outcome,
        rows,
        requestToken,
        '缺少有效改写候选',
        '官方 AI 已返回正文改写候选，尚未改动当前草稿；请在候选审阅区核对后采用或放弃。',
        '已收到相同回执，未重复添加候选；当前草稿保持不变。',
        '已收到正文改写候选，尚未写入当前草稿；请核对后采用或放弃。',
      )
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
      notify(actions, '请先粘贴参考笔记全文，或从本页参考草稿选择一篇。', 'warning')
      return
    }
    const base = stateRef.current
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
    const requestToken = `request-${++requestSeq.current}`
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
      if (!aliveRef.current || controller.signal.aborted) return
      const rows = outcome.items?.map((item) => item.text?.trim() ?? '') ?? []
      stage(
        'outline',
        base,
        outcome,
        rows,
        requestToken,
        '缺少经校验的拆解内容',
        '官方 AI 已返回参考拆解候选，尚未改动当前草稿；请在候选审阅区核对后采用或放弃。',
        '已收到相同回执，未重复添加候选；当前草稿保持不变。',
        '已收到参考拆解候选，尚未写入当前草稿；请核对后采用或放弃。',
      )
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

  /** 输入建议：用 angles 合同生成 3 条可点选建议，先进入候选，采用后只更新建议列表。 */
  const runSuggestions = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可直接使用下方静态建议。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    const base = stateRef.current
    if (!base.topic.trim()) {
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
    const requestToken = `request-${++requestSeq.current}`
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
      const rows = outcome.items?.map((item) => item.text?.trim() ?? '').filter(Boolean) ?? []
      stage(
        'angles',
        base,
        outcome,
        rows,
        requestToken,
        '缺少有效建议候选',
        '官方 AI 已返回输入建议候选，尚未改动当前草稿；请在候选审阅区核对后采用或放弃。',
        '已收到相同回执，未重复添加候选；当前草稿保持不变。',
        '已收到输入建议候选，尚未写入当前草稿；请核对后采用或放弃。',
      )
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
