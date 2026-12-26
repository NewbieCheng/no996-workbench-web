/**
 * 视频脚本执行适配：生成、局部改写、参考稿拆解与「仅带到 AI 对话」。
 *
 * 只通过宿主 execution 适配器和 submitStudioAction 执行。所有 AI 结果先
 * 进入页面候选区（原内容 / 候选新内容），只有用户点「采用」才写入当前稿；
 * 改写候选绑定稳定的分镜 ID，排序不会改变目标。
 */
import { useRef, useState } from 'react'
import type { StudioExecutionOutcome, StudioPageProps, StudioReference } from '../../../types.ts'
import { notify, handoffDraft } from '../../shared/restored.tsx'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import { submitStudioAction } from '../../../studio-action.ts'
import {
  aiSourceFromOutcome,
  buildVideoDraftText,
  normalizeVideoDraft,
  normalizeVideoSegments,
  pendingStatusLabel,
} from '../model.ts'
import { buildVideoInput } from '../inputs.ts'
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
import type { ScriptOutputTab } from '../views/video-result.tsx'
import type {
  NoticeTone,
  RestoredVideoSegment,
  ScriptDraftConfig,
  VideoScriptDraft,
} from '../types.ts'

export interface VideoScriptExecutionArgs {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredVideoSegment[]
  readonly breakdown: readonly RestoredVideoSegment[]
  readonly material: string
  readonly purposeAuto: boolean
  readonly personaOn: boolean
  readonly viewMode: 'original' | 'reference'
  readonly productRef: StudioReference | null
  readonly personaRef: StudioReference | null
  readonly snapshot: VideoScriptDraft
  readonly snapshotJson: string
  readonly applyNormalized: (next: VideoScriptDraft) => void
  readonly persistCompletedVersion: (
    data: VideoScriptDraft,
    source: StudioHistoryEntry<VideoScriptDraft>['source'],
    summarySuffix?: string,
  ) => Promise<boolean>
  readonly announce: (text: string, tone?: NoticeTone) => void
  readonly setOutputTab: (tab: ScriptOutputTab) => void
}

type VideoDraftSource = StudioHistoryEntry<VideoScriptDraft>['source']

type VideoPendingCandidate =
  | {
      readonly kind: 'rewrite'
      readonly id: string
      readonly source: VideoDraftSource
      readonly targetId: string
      readonly targetName: string
      readonly previousSpoken: string
      readonly replacement: string
    }
  | {
      readonly kind: 'generate'
      readonly id: string
      readonly source: VideoDraftSource
      readonly previousSegments: readonly RestoredVideoSegment[]
      readonly nextSegments: readonly RestoredVideoSegment[]
    }
  | {
      readonly kind: 'breakdown'
      readonly id: string
      readonly source: VideoDraftSource
      readonly previousBreakdown: readonly RestoredVideoSegment[]
      readonly nextBreakdown: readonly RestoredVideoSegment[]
    }

function candidateToken(outcome: StudioExecutionOutcome): string {
  if (outcome.receiptId) return outcome.receiptId
  if (outcome.sessionId) return [outcome.sessionId, outcome.turn ?? '-', outcome.seq ?? '-'].join(':')
  return `local-${Date.now()}`
}

function candidateStatusOf(candidate: VideoPendingCandidate, base: VideoScriptDraft) {
  if (candidate.kind === 'rewrite') {
    return rewriteCandidateStatus(
      base.segments,
      candidate.targetId,
      candidate.previousSpoken,
      candidate.replacement,
    )
  }
  if (candidate.kind === 'generate') {
    return replaceCandidateStatus(
      segmentListJson(candidate.previousSegments),
      segmentListJson(base.segments),
      segmentListJson(candidate.nextSegments),
    )
  }
  return replaceCandidateStatus(
    segmentListJson(candidate.previousBreakdown),
    segmentListJson(base.breakdown),
    segmentListJson(candidate.nextBreakdown),
  )
}

function reviewOf(candidate: VideoPendingCandidate, base: VideoScriptDraft): ScriptCandidateReviewItem {
  const status = candidateStatusOf(candidate, base)
  const note = candidateStatusNote(status, candidate.kind)
  if (candidate.kind === 'rewrite') {
    const index = base.segments.findIndex((segment) => segment.id === candidate.targetId)
    return {
      id: candidate.id,
      title: '改写候选',
      targetLabel: index >= 0
        ? `第 ${index + 1} 段 · ${candidate.targetName.trim() || '未命名分镜'}`
        : '原改写目标已不存在',
      beforeText: previewExcerpt(candidate.previousSpoken) || '（未填写口播）',
      afterText: previewExcerpt(candidate.replacement),
      status,
      ...(note ? { note } : {}),
    }
  }
  if (candidate.kind === 'generate') {
    return {
      id: candidate.id,
      title: 'AI 生成候选',
      targetLabel: `当前 ${candidate.previousSegments.length} 段 → AI ${candidate.nextSegments.length} 段`,
      beforeText: reviewSegmentsText(candidate.previousSegments, '（当前还没有分镜）'),
      afterText: reviewSegmentsText(candidate.nextSegments, '（AI 未返回分镜）'),
      status,
      ...(note ? { note } : {}),
    }
  }
  return {
    id: candidate.id,
    title: '拆解候选',
    targetLabel: `当前拆解 ${candidate.previousBreakdown.length} 段 → AI ${candidate.nextBreakdown.length} 段`,
    beforeText: reviewSegmentsText(candidate.previousBreakdown, '（当前没有拆解）'),
    afterText: reviewSegmentsText(candidate.nextBreakdown, '（AI 未返回拆解）'),
    status,
    ...(note ? { note } : {}),
  }
}

export function useVideoScriptExecution(args: VideoScriptExecutionArgs) {
  const {
    context, actions, config, segments, breakdown, material, purposeAuto, personaOn, viewMode,
    productRef, personaRef, snapshot, applyNormalized, persistCompletedVersion,
    announce, setOutputTab,
  } = args
  const [runState, setRunState] = useState<ScriptRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [breakdownRunning, setBreakdownRunning] = useState(false)
  const [pending, setPending] = useState<VideoPendingCandidate | null>(null)
  const pendingRef = useRef<VideoPendingCandidate | null>(null)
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
    setBreakdownRunning(false)
    setPending(null)
  }

  async function runVideoTask(taskMode: 'generate' | 'rewrite', target?: RestoredVideoSegment) {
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
    if (taskMode === 'generate' && !config.product.trim() && !material.trim()) {
      announce('先在左侧写下这条视频想讲什么（观点、案例、想讲给谁听）。', 'warning')
      return
    }
    if (taskMode === 'generate' && viewMode === 'reference' && !config.refCompetitor.trim()) {
      announce('请先在左侧粘贴参考口播全文，再生成自己的口播稿。', 'warning')
      return
    }
    if (taskMode === 'generate' && viewMode === 'reference' && breakdown.length === 0) {
      announce('请先点「拆解参考稿」，看清结构与素材对照后再用自己的素材写稿。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && (!target?.spoken.trim() || !segments.some((seg) => seg.id === target.id))) {
      announce('请先选中已有口播的分镜。', 'warning')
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
      ? `正在改写第 ${targetIndex + 1} 段口播…`
      : '正在调用官方 AI 生成视频脚本…')
    const input = buildVideoInput({
      context, config, segments, material, purposeAuto, personaOn, productRef, personaRef, taskMode, target,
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
          id: scriptCandidateId('video-script:rewrite', token),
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
      const generated = normalizeVideoSegments(items.map((text, index) => {
        const parsed = JSON.parse(text) as Record<string, unknown>
        return { ...parsed, id: `ai-v-${stamp}-${index + 1}` }
      }))
      if (!generated.length) throw Error('脚本候选为空')
      setPending({
        kind: 'generate',
        id: scriptCandidateId('video-script:generate', token),
        source,
        previousSegments: requestBaseSegments,
        nextSegments: generated,
      })
      setRunState('pending')
      setRunMessage(`AI 已返回 ${generated.length} 段分镜候选，等待你核对后采用或放弃；当前稿尚未改变。`)
      notify(actions, '视频脚本候选已返回，请在候选区核对后采用或放弃；当前稿尚未改变。', 'info')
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

  async function runVideoBreakdown() {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行拆解；可继续手动填写素材对照。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (pendingRef.current) {
      announce('请先采用或放弃当前候选，再开始新的拆解。', 'warning')
      return
    }
    if (!config.refCompetitor.trim()) {
      announce('请先在左侧粘贴参考口播全文。', 'warning')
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
    const requestBaseBreakdown = breakdown.map((row) => ({ ...row }))
    setHandoffState('idle')
    setBreakdownRunning(true)
    setRunState('running')
    setRunMessage('正在拆解参考稿的结构…')
    setOutputTab('breakdown')
    const input = buildVideoInput({
      context, config, segments, material, purposeAuto, breakdownMode: true, personaOn, productRef, personaRef, taskMode: 'generate',
    })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次拆解，参考稿与现有脚本保留。')
        notify(actions, '已取消本次拆解，参考稿与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`拆解失败：${reason}。现有脚本未改变。`)
        notify(actions, `拆解失败：${reason}`, 'error')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`拆解尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      const stamp = Date.now()
      const rows = normalizeVideoSegments(items.map((text, index) => ({
        ...(JSON.parse(text) as Record<string, unknown>),
        id: `ai-bd-${stamp}-${index + 1}`,
      })))
      if (!rows.length) throw Error('拆解结果为空')
      setPending({
        kind: 'breakdown',
        id: scriptCandidateId('video-script:breakdown', candidateToken(outcome)),
        source,
        previousBreakdown: requestBaseBreakdown,
        nextBreakdown: rows,
      })
      setRunState('pending')
      setRunMessage(`参考稿拆解候选已返回（${rows.length} 段），等待你核对后采用或放弃；当前拆解尚未改变。`)
      notify(actions, '参考稿拆解候选已返回，请在候选区核对后采用或放弃。', 'info')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次拆解，输入与现有脚本保留。')
        notify(actions, '已取消本次拆解，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`拆解失败：${message}。现有脚本未改变。`)
        notify(actions, `拆解失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setBreakdownRunning(false)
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

    let nextDraft: VideoScriptDraft
    let summarySuffix: string
    let doneNote: string
    if (candidate.kind === 'rewrite') {
      const liveTarget = latestBase.segments.find((seg) => seg.id === candidate.targetId)
      if (!liveTarget) {
        setRunState('error')
        setRunMessage('目标分镜已不存在，结果未回填；现有脚本未改变。')
        notify(actions, '目标分镜已不存在，结果未回填。', 'error')
        return
      }
      const nextSegments = latestBase.segments.map((seg) =>
        seg.id === candidate.targetId ? { ...seg, spoken: candidate.replacement.slice(0, 20000) } : seg,
      )
      nextDraft = normalizeVideoDraft({
        ...latestBase,
        segments: nextSegments,
        editedIds: latestBase.editedIds.filter((id) => id !== candidate.targetId),
        resultOrigin: 'ai',
        showResult: true,
      })
      summarySuffix = '局部改写'
      doneNote = `已改写「${liveTarget.name.trim() || '未命名分镜'}」的口播，其余分镜保持原样。`
    } else if (candidate.kind === 'generate') {
      nextDraft = normalizeVideoDraft({
        ...latestBase,
        segments: candidate.nextSegments.map((segment) => ({ ...segment })),
        editedIds: [],
        resultOrigin: 'ai',
        showResult: true,
      })
      summarySuffix = '官方 AI 生成'
      doneNote = `已回填 ${nextDraft.segments.length} 段分镜。`
    } else {
      nextDraft = normalizeVideoDraft({
        ...latestBase,
        breakdown: candidate.nextBreakdown.map((row) => ({ ...row })),
      })
      summarySuffix = '参考稿拆解'
      doneNote = `已采用参考稿拆解 ${nextDraft.breakdown.length} 段；请对照拆解与素材，再用自己的素材写稿。`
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
      : candidate.kind === 'generate'
        ? '未采用新分镜，原稿已保留。可在官方会话查看候选。'
        : '未采用新拆解，原拆解已保留。可在官方会话查看候选。'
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
    if (!config.product.trim() && !material.trim() && segments.length === 0) {
      announce('请先填写产品或主题、素材，或手动添加分镜。', 'warning')
      return
    }
    setHandoffState('sending')
    const product = config.product.trim()
    const ok = await handoffDraft(actions, {
      pageId: 'video-script',
      methodId: 'video-script',
      title: `视频脚本：${product || '未命名主题'}`,
      draftText: buildVideoDraftText(config, segments, material, breakdown),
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
    runState, runMessage, handoffState, breakdownRunning, running, abortRef, resetRun,
    runTask: runVideoTask, runBreakdown: runVideoBreakdown, handoff: handleHandoff,
    review, reviewing: pending !== null, applyCandidate, discardCandidate, noteUndo,
  }
}
