/**
 * 直播脚本执行适配：生成、局部改写与「仅带到 AI 对话」。
 *
 * 所有 AI 结果先进入页面候选区（原内容 / 候选新内容），只有用户点「采用」
 * 才写入当前稿；改写候选绑定稳定的环节 ID，排序不会改变目标。不自动开播。
 */
import { useRef, useState } from 'react'
import type { StudioExecutionOutcome, StudioPageProps, StudioReference } from '../../../types.ts'
import { notify, handoffDraft } from '../../shared/restored.tsx'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import { submitStudioAction } from '../../../studio-action.ts'
import {
  aiSourceFromOutcome,
  buildLiveDraftText,
  normalizeLiveDraft,
  normalizeLiveSegments,
  pendingStatusLabel,
} from '../model.ts'
import { buildLiveInput } from '../inputs.ts'
import { scriptItems } from '../outcome.ts'
import {
  candidateStatusNote,
  previewExcerpt,
  replaceCandidateStatus,
  reviewSegmentsText,
  rewriteCandidateStatus,
  scriptCandidateId,
  segmentListJson,
  type ScriptCandidateReviewItem,
} from '../candidate.ts'
import type { ScriptRunState } from '../views/notice.tsx'
import type {
  LiveScriptDraft,
  NoticeTone,
  RestoredLiveProduct,
  RestoredLiveSegment,
  ScriptDraftConfig,
} from '../types.ts'

export interface LiveScriptExecutionArgs {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredLiveSegment[]
  readonly products: readonly RestoredLiveProduct[]
  readonly personaOn: boolean
  readonly productRef: StudioReference | null
  readonly personaRef: StudioReference | null
  readonly snapshot: LiveScriptDraft
  readonly snapshotJson: string
  readonly applyNormalized: (next: LiveScriptDraft) => void
  readonly persistCompletedVersion: (
    data: LiveScriptDraft,
    source: StudioHistoryEntry<LiveScriptDraft>['source'],
    summarySuffix?: string,
  ) => Promise<boolean>
  readonly announce: (text: string, tone?: NoticeTone) => void
}

type LiveDraftSource = StudioHistoryEntry<LiveScriptDraft>['source']

type LivePendingCandidate =
  | {
      readonly kind: 'rewrite'
      readonly id: string
      readonly source: LiveDraftSource
      readonly targetId: string
      readonly targetName: string
      readonly previousSpoken: string
      readonly replacement: string
    }
  | {
      readonly kind: 'generate'
      readonly id: string
      readonly source: LiveDraftSource
      readonly previousSegments: readonly RestoredLiveSegment[]
      readonly nextSegments: readonly RestoredLiveSegment[]
    }

function candidateToken(outcome: StudioExecutionOutcome): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  return `local-${Date.now()}`
}

function candidateStatusOf(candidate: LivePendingCandidate, base: LiveScriptDraft) {
  if (candidate.kind === 'rewrite') {
    return rewriteCandidateStatus(
      base.segments,
      candidate.targetId,
      candidate.previousSpoken,
      candidate.replacement,
    )
  }
  return replaceCandidateStatus(
    segmentListJson(candidate.previousSegments),
    segmentListJson(base.segments),
    segmentListJson(candidate.nextSegments),
  )
}

function reviewOf(candidate: LivePendingCandidate, base: LiveScriptDraft): ScriptCandidateReviewItem {
  const status = candidateStatusOf(candidate, base)
  const note = candidateStatusNote(status, candidate.kind)
  if (candidate.kind === 'rewrite') {
    const index = base.segments.findIndex((segment) => segment.id === candidate.targetId)
    return {
      id: candidate.id,
      title: '改写候选',
      targetLabel: index >= 0
        ? `第 ${index + 1} 章 · ${candidate.targetName.trim() || '未命名环节'}`
        : '原改写目标已不存在',
      beforeText: previewExcerpt(candidate.previousSpoken) || '（未填写口播）',
      afterText: previewExcerpt(candidate.replacement),
      status,
      ...(note ? { note } : {}),
    }
  }
  return {
    id: candidate.id,
    title: 'AI 生成候选',
    targetLabel: `当前 ${candidate.previousSegments.length} 个环节 → AI ${candidate.nextSegments.length} 个环节`,
    beforeText: reviewSegmentsText(candidate.previousSegments, '（当前还没有直播环节）'),
    afterText: reviewSegmentsText(candidate.nextSegments, '（AI 未返回直播环节）'),
    status,
    ...(note ? { note } : {}),
  }
}

export function useLiveScriptExecution(args: LiveScriptExecutionArgs) {
  const {
    context, actions, config, segments, products, personaOn, productRef, personaRef,
    snapshot, applyNormalized, persistCompletedVersion, announce,
  } = args
  const [runState, setRunState] = useState<ScriptRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [pending, setPending] = useState<LivePendingCandidate | null>(null)
  const pendingRef = useRef<LivePendingCandidate | null>(null)
  pendingRef.current = pending
  const abortRef = useRef<AbortController | null>(null)
  const latestSnapshotRef = useRef(snapshot)
  latestSnapshotRef.current = snapshot
  const running = runState === 'running'
  const review = pending ? reviewOf(pending, snapshot) : null

  function resetRun() {
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
    setPending(null)
  }

  async function runLiveTask(taskMode: 'generate' | 'rewrite', target?: RestoredLiveSegment) {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行生成；可继续手动编辑当前草稿。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (pendingRef.current) {
      announce('请先采用或放弃当前候选，再开始新的执行。', 'warning')
      return
    }
    if (taskMode === 'generate' && !config.product.trim()) {
      announce('先写下本场要卖的产品或主题。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && (!target?.spoken.trim() || !segments.some((seg) => seg.id === target.id))) {
      announce('请先选中已有口播的直播环节。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      announce(reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    const requestBaseSegments = segments.map((segment) => ({ ...segment }))
    setHandoffState('idle')
    setRunState('running')
    const targetIndex = target ? segments.findIndex((seg) => seg.id === target.id) : -1
    setRunMessage(taskMode === 'rewrite' && target
      ? `正在改写第 ${targetIndex + 1} 章口播…`
      : '正在调用官方 AI 生成直播脚本…')
    const input = buildLiveInput({
      context, config, segments, products, personaOn, productRef, personaRef, taskMode, target,
    })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有脚本未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有脚本保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      const token = candidateToken(outcome)

      if (taskMode === 'rewrite' && target) {
        const replacement = items[0]
        setPending({
          kind: 'rewrite',
          id: scriptCandidateId('live-script:rewrite', token),
          source,
          targetId: target.id,
          targetName: target.name,
          previousSpoken: target.spoken,
          replacement: replacement.slice(0, 20000),
        })
        setRunState('pending')
        setRunMessage('改写候选已返回，等待你核对原口播与建议后采用或放弃；当前稿尚未改变。')
        notify(actions, '改写候选已返回，请在候选区核对后采用或放弃；当前稿尚未改变。', 'info')
        return
      }

      const stamp = Date.now()
      const generated = normalizeLiveSegments(items.map((text, index) => {
        const parsed = JSON.parse(text) as Record<string, unknown>
        return { ...parsed, id: `ai-l-${stamp}-${index + 1}` }
      }))
      if (!generated.length) throw Error('脚本候选为空')
      setPending({
        kind: 'generate',
        id: scriptCandidateId('live-script:generate', token),
        source,
        previousSegments: requestBaseSegments,
        nextSegments: generated,
      })
      setRunState('pending')
      setRunMessage(`AI 已返回 ${generated.length} 个直播环节候选，等待你核对后采用或放弃；当前稿尚未改变。`)
      notify(actions, '直播脚本候选已返回，请在候选区核对后采用或放弃；当前稿尚未改变。', 'info')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有脚本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  async function applyCandidate() {
    const candidate = pendingRef.current
    if (!candidate) return
    const latestBase = latestSnapshotRef.current
    const status = candidateStatusOf(candidate, latestBase)
    if (status !== 'ready') {
      const reason = candidateStatusNote(status, candidate.kind) || '候选当前不可应用。'
      setRunState('error')
      setRunMessage(`未采用：${reason}`)
      notify(actions, `未采用：${reason}`, 'warning')
      return
    }

    let nextDraft: LiveScriptDraft
    let summarySuffix: string
    let doneNote: string
    if (candidate.kind === 'rewrite') {
      const liveTarget = latestBase.segments.find((seg) => seg.id === candidate.targetId)
      if (!liveTarget) {
        setRunState('error')
        setRunMessage('目标环节已不存在，结果未回填；现有脚本未改变。')
        notify(actions, '目标环节已不存在，结果未回填。', 'error')
        return
      }
      const nextSegments = latestBase.segments.map((seg) =>
        seg.id === candidate.targetId ? { ...seg, spoken: candidate.replacement.slice(0, 20000) } : seg,
      )
      nextDraft = normalizeLiveDraft({
        ...latestBase,
        segments: nextSegments,
        editedIds: latestBase.editedIds.filter((id) => id !== candidate.targetId),
        resultOrigin: 'ai',
        showResult: true,
      })
      summarySuffix = '局部改写'
      doneNote = `已改写「${liveTarget.name.trim() || '未命名环节'}」的口播，其余环节保持原样。`
    } else {
      nextDraft = normalizeLiveDraft({
        ...latestBase,
        segments: candidate.nextSegments.map((segment) => ({ ...segment })),
        editedIds: [],
        resultOrigin: 'ai',
        showResult: true,
      })
      summarySuffix = '官方 AI 生成'
      doneNote = `已回填 ${nextDraft.segments.length} 个直播环节。`
    }

    setPending(null)
    applyNormalized(nextDraft)
    const saved = await persistCompletedVersion(nextDraft, candidate.source, summarySuffix)
    const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
    setRunState(saved ? 'done' : 'error')
    setRunMessage(`${doneNote}${savedNote}`)
    notify(actions, `${doneNote}${savedNote}`, saved ? 'ok' : 'error')
  }

  function discardCandidate() {
    const candidate = pendingRef.current
    if (!candidate) return
    setPending(null)
    const message = candidate.kind === 'rewrite'
      ? '未采用改写，原稿已保留。可在官方会话查看候选。'
      : '未采用新环节，原稿已保留。可在官方会话查看候选。'
    setRunState('done')
    setRunMessage(message)
    notify(actions, message, 'info')
  }

  function noteUndo(label: string) {
    if (runState === 'running') return
    const message = `已撤销：${label}。当前稿已恢复。`
    setRunState('done')
    setRunMessage(message)
    notify(actions, message, 'info')
  }

  async function handleHandoff() {
    if (
      !actions?.bringToConversation
      || handoffState === 'sending'
      || runState === 'running'
      || pendingRef.current
    ) return
    if (!config.product.trim() && segments.length === 0) {
      announce('请先填写产品或主题，或手动添加直播环节。', 'warning')
      return
    }
    setHandoffState('sending')
    const product = config.product.trim()
    const ok = await handoffDraft(actions, {
      pageId: 'live-script',
      methodId: 'live-script',
      title: `直播脚本：${product || '未命名主题'}`,
      draftText: buildLiveDraftText(config, segments, products),
      context,
      items: segments.map((seg) => ({ id: seg.id, text: seg.spoken.trim() || seg.name.trim() })),
      selectedItemIds: segments.map((seg) => seg.id),
      mode: 'generate',
    })
    setHandoffState(ok ? 'done' : 'error')
    announce(
      ok ? '已仅把草稿带到 AI 对话（未自动发送，请在对话中确认）。' : '未能带入 AI 对话，当前草稿已保留。',
      ok ? 'ok' : 'error',
    )
  }

  return {
    runState, runMessage, handoffState, running, abortRef, resetRun,
    runTask: runLiveTask, handoff: handleHandoff,
    review, reviewing: pending !== null, applyCandidate, discardCandidate, noteUndo,
  }
}
