/**
 * 采集与素材页动作适配：显式素材引用交接与「AI 整理素材（仅文本）」。
 *
 * 不采集、不上传、不发布；只把用户显式勾选的素材引用交给官方会话入口，
 * 结果仅以可编辑文本回填并通过宿主历史保存。
 */
import { useRef, useState } from 'react'
import type { StudioPageProps } from '../../../types.ts'
import { handoffDraft, notify } from '../../shared/restored.tsx'
import type { StudioHistoryEntry } from '../../shared/history.tsx'
import { submitStudioAction } from '../../../studio-action.ts'
import {
  extensionSummaryOf,
  extensionTitleOf,
  type ExtensionDraft,
  type ExtensionRunState,
  type HandoffState,
} from '../options.ts'
import { selectedMaterialEntries } from '../materials.ts'
import { buildMaterialHandoff, buildOrganizeRequest } from '../requests.ts'
import { handoffExtensionOrganizedTarget } from '../target-handoff.ts'
import type { ExtensionOrganizedTarget, ExtensionOrganizedTargetOutcome } from '../target-draft.ts'
import type { useExtensionDraftState } from './use-extension-draft.ts'

export function useExtensionActions({
  context,
  actions,
  draft,
}: {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly draft: ReturnType<typeof useExtensionDraftState>
}) {
  const {
    entries, selectedKeys, selectedEntries, snapshot, snapshotJson, latestDraft, persistOrganizedText,
  } = draft
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [handoffMessage, setHandoffMessage] = useState('')
  const [runState, setRunState] = useState<ExtensionRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const handoffBusyRef = useRef(false)
  const targetBusyRef = useRef(false)
  const runBusyRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)

  const resetHandoff = (): void => {
    setHandoffState('idle')
    setHandoffMessage('')
  }

  const runHandoff = async (): Promise<void> => {
    if (handoffBusyRef.current || targetBusyRef.current) return
    const chosen = selectedMaterialEntries(entries, selectedKeys)
    if (chosen.length === 0) {
      setHandoffState('error')
      setHandoffMessage('请先勾选至少一条素材引用，再仅带到 AI 对话。')
      return
    }
    handoffBusyRef.current = true
    setHandoffState('sending')
    setHandoffMessage('正在把显式勾选的素材引用交给宿主…')
    const payload = buildMaterialHandoff(chosen)
    const ok = await handoffDraft(actions, {
      pageId: 'extension',
      methodId: 'extension',
      title: '采集与素材 · 素材引用',
      draftText: payload.draftText,
      context,
      items: payload.items,
      selectedItemIds: payload.selectedItemIds,
    })
    handoffBusyRef.current = false
    if (ok) {
      setHandoffState('done')
      setHandoffMessage(
        `仅已把 ${chosen.length} 条素材引用带到 AI 对话；不会自动发送，请在对话中确认后再提交。`,
      )
      notify(actions, `仅已把 ${chosen.length} 条素材引用带到 AI 对话。`, 'info')
    } else {
      setHandoffState('error')
      setHandoffMessage('宿主未提供或未接受对话交接入口；所选素材引用仍保留在本页，未发送任何内容。')
      notify(actions, '未能带到 AI 对话：宿主未提供交接入口。', 'error')
    }
  }

  /**
   * Carry a selected excerpt (or the whole note) of the local organized text
   * to the native chat as a rewrite hint. Never alters the note, selections,
   * run state or history, and never starts capture/upload/publish/send.
   */
  const handleOrganizedTarget = async (
    target: ExtensionOrganizedTarget,
  ): Promise<ExtensionOrganizedTargetOutcome> => {
    if (targetBusyRef.current) {
      return { ok: false, message: '上一段整理文字仍在带入原生对话；当前整理文字与素材勾选保持不变。' }
    }
    targetBusyRef.current = true
    try {
      return await handoffExtensionOrganizedTarget({
        actions,
        context,
        text: draft.organizedText,
        running: runBusyRef.current || runState === 'running',
        pending: runState === 'pending',
        handoffBusy: handoffBusyRef.current,
      }, target)
    } finally {
      targetBusyRef.current = false
    }
  }

  /* ---------------- 官方 AI 直接执行（仅文本整理素材，不采集/不上传） ---------------- */

  const handleOrganize = async (): Promise<void> => {
    if (runState === 'running') return
    const chosen = selectedMaterialEntries(entries, selectedKeys)
    if (chosen.length === 0) {
      notify(actions, '请先勾选至少一条素材引用，再让 AI 整理文本。', 'warning')
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手选引用或仅带到对话。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    runBusyRef.current = true
    setRunState('running')
    setRunMessage('正在整理所选素材的文本说明…')
    const previousText = draft.organizedText.trim()
    const { input } = buildOrganizeRequest({
      draft: snapshot,
      chosen,
      projectName: context?.projectName?.trim() ?? '',
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted || outcome.status === 'cancelled') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文本保留。')
        notify(actions, '已取消本次执行。', 'info')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        setRunState('pending')
        const pendingMessage = outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。'
        setRunMessage(pendingMessage)
        notify(actions, pendingMessage, 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const failure = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${failure}。现有文本未改变。`)
        notify(actions, `执行失败：${failure}`, 'error')
        return
      }
      let resultText = typeof outcome.text === 'string' ? outcome.text.trim() : ''
      if (!resultText && Array.isArray(outcome.items)) {
        resultText = outcome.items
          .map((item) => (item && typeof item.text === 'string' ? item.text.trim() : ''))
          .filter(Boolean)
          .join('\n\n')
      }
      if (!resultText) {
        setRunState('error')
        setRunMessage('官方会话已完成，但没有可回填的有效文本；现有文本未改变。')
        notify(actions, '没有可回填的有效文本，现有文本未改变。', 'error')
        return
      }
      if (latestDraft.current !== snapshotJson || (previousText && !window.confirm(`采用新整理结果？\n${resultText}`))) {
        setRunState('cancelled')
        setRunMessage('保留当前素材说明，可在本次官方会话查看候选。')
        return
      }
      const source: StudioHistoryEntry<ExtensionDraft>['source'] = {
        kind: 'ai',
        ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      }
      const { saved } = await persistOrganizedText(resultText, source)
      const truncated = resultText.length > 20000 ? '（超出 20000 字的部分已截断）' : ''
      const note = `已回填 AI 整理的文本${truncated}；未采集、未上传、未发布任何内容。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文本保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有文本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      runBusyRef.current = false
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  return {
    handoffState, handoffMessage, runState, runMessage, abortRef,
    resetHandoff, runHandoff, handleOrganizedTarget, handleOrganize,
  }
}
