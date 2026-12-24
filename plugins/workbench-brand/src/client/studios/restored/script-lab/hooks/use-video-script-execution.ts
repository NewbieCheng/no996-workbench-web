/**
 * 视频脚本执行适配：生成、局部改写、参考稿拆解与「仅带到 AI 对话」。
 *
 * 只通过宿主 execution 适配器和 submitStudioAction 执行；所有状态文案、
 * 竞态保护（快照指纹）与结果回填保存保持原语义。
 */
import { useRef, useState } from 'react'
import type { StudioPageProps, StudioReference } from '../../../types.ts'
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

export function useVideoScriptExecution(args: VideoScriptExecutionArgs) {
  const {
    context, actions, config, segments, breakdown, material, purposeAuto, personaOn, viewMode,
    productRef, personaRef, snapshot, snapshotJson, applyNormalized, persistCompletedVersion,
    announce, setOutputTab,
  } = args
  const [runState, setRunState] = useState<ScriptRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [breakdownRunning, setBreakdownRunning] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const latestSnapshotRef = useRef(snapshot)
  latestSnapshotRef.current = snapshot
  const running = runState === 'running'

  function resetRun() {
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
  }

    async function runVideoTask(taskMode: 'generate' | 'rewrite', target?: RestoredVideoSegment) {
      const adapter = context?.execution
      if (!adapter) {
        announce('当前宿主未提供 AI 执行入口，未执行生成；可继续手动编辑当前草稿。', 'warning')
        return
      }
      if (runState === 'running' || abortRef.current) return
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
        const latestBase = latestSnapshotRef.current
        if (JSON.stringify(latestBase) !== snapshotJson) throw Error('生成期间草稿有变更，请在官方会话查看候选')
        const items = scriptItems(outcome)
        const source = aiSourceFromOutcome(outcome)
        if (taskMode === 'rewrite' && target) {
          const liveTarget = latestBase.segments.find((seg) => seg.id === target.id)
          if (!liveTarget) {
            setRunState('error')
            setRunMessage('目标分镜已不存在，结果未回填；现有脚本未改变。')
            notify(actions, '目标分镜已不存在，结果未回填。', 'error')
            return
          }
          const replacement = items[0]
          if (!window.confirm(`仅替换选中分镜的口播？\n\n${replacement}`)) {
            setRunState('done')
            setRunMessage('未采用改写，原稿已保留。可在官方会话查看候选。')
            return
          }
          const nextSegments = latestBase.segments.map((seg) =>
            seg.id === target.id ? { ...seg, spoken: replacement.slice(0, 20000) } : seg,
          )
          const nextDraft = normalizeVideoDraft({
            ...latestBase,
            segments: nextSegments,
            editedIds: latestBase.editedIds.filter((id) => id !== target.id),
            resultOrigin: 'ai',
            showResult: true,
          })
          applyNormalized(nextDraft)
          const saved = await persistCompletedVersion(nextDraft, source, '局部改写')
          const currentIndex = latestBase.segments.findIndex((seg) => seg.id === target.id)
          const note = `已改写第 ${currentIndex + 1} 段口播，其余分镜保持原样。`
          const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
          setRunState(saved ? 'done' : 'error')
          setRunMessage(`${note}${savedNote}`)
          notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
          return
        }
        const stamp = Date.now()
        const generated = items.map((text, index) => ({ ...JSON.parse(text), id: `ai-v-${stamp}-${index}` }))
        if (segments.length && !window.confirm(`采用 ${generated.length} 段新分镜，替换当前脚本？\n${generated.map(s => s.name).join(' → ')}`)) {
          setRunState('done')
          setRunMessage('未采用新分镜，原稿已保留。可在官方会话查看候选。')
          return
        }
        const nextDraft = normalizeVideoDraft({
          ...latestBase,
          segments: generated,
          editedIds: [],
          resultOrigin: 'ai',
          showResult: true,
        })
        applyNormalized(nextDraft)
        const saved = await persistCompletedVersion(nextDraft, source, '官方 AI 生成')
        const countNote = `已回填 ${nextDraft.segments.length} 段分镜。`
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${countNote}${savedNote}`)
        notify(actions, `${countNote}${savedNote}`, saved ? 'ok' : 'error')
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
        const latestBase = latestSnapshotRef.current
        if (JSON.stringify(latestBase) !== snapshotJson) throw Error('拆解期间草稿有变更，请在官方会话查看候选')
        const items = scriptItems(outcome)
        const source = aiSourceFromOutcome(outcome)
        const stamp = Date.now()
        const rows = normalizeVideoSegments(items.map((text) => ({ ...JSON.parse(text), id: `ai-bd-${stamp}` })))
        if (!rows.length) throw Error('拆解结果为空')
        if (latestBase.breakdown.length && !window.confirm(`替换已有 ${latestBase.breakdown.length} 段拆解？\n${rows.map((row) => row.name).join(' → ')}`)) {
          setRunState('done')
          setRunMessage('未采用新拆解，原拆解已保留。可在官方会话查看候选。')
          return
        }
        const nextDraft = normalizeVideoDraft({ ...latestBase, breakdown: rows })
        applyNormalized(nextDraft)
        const saved = await persistCompletedVersion(nextDraft, source, '参考稿拆解')
        const note = `已拆解参考稿 ${nextDraft.breakdown.length} 段；请对照右侧拆解与素材，再用自己的素材写稿。`
        const savedNote = saved ? '拆解结果已保存到业务历史。' : '拆解已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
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

    async function handleHandoff() {
      if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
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
  }
}
