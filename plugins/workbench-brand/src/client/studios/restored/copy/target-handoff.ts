/**
 * Pure orchestration for carrying a copy selection/version to the native chat.
 * Leaves the current output and history untouched; never sends.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildCopyTargetDraftText,
  normalizeCopyTargetExcerpt,
  normalizeCopyTargetSource,
} from './target-draft.ts'

export interface CopyTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface CopyTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly title: string
  readonly running: boolean
  /** Latest generated or hand-edited copy output, read at handoff time. */
  readonly getOutput: () => string
}

export async function handoffCopyTarget(
  deps: CopyTargetDeps,
  platformLabel: string,
  styleLabel: string,
  excerpt: string,
  mode: 'selection' | 'whole',
): Promise<CopyTargetOutcome> {
  if (deps.running) {
    return { ok: false, message: '正在生成文案，请稍候再带入修改说明；当前结果保持不变。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；当前文案保持不变。' }
  }
  if (mode !== 'selection' && mode !== 'whole') {
    return { ok: false, message: '未识别修改范围，未带入修改说明；当前文案和历史保持不变。' }
  }
  let currentOutput = ''
  try {
    const value = deps.getOutput()
    if (typeof value !== 'string') throw new TypeError('copy output unavailable')
    currentOutput = normalizeCopyTargetSource(value)
  } catch {
    return { ok: false, message: '无法核对当前文案，未带入旧修改说明；请重新选择后再试。' }
  }
  const picked = normalizeCopyTargetSource(excerpt)
  if (!picked || !currentOutput) {
    return { ok: false, message: '当前没有可带入的文案内容；请先生成或填入文案。' }
  }
  if (mode === 'whole' ? picked !== currentOutput : !currentOutput.includes(picked)) {
    return { ok: false, message: '所点文案已变化，未带入旧修改说明；请重新选择后再试，当前文案和历史保持不变。' }
  }
  const draftText = buildCopyTargetDraftText({ platformLabel, styleLabel, excerpt: picked, mode })
  const bounded = normalizeCopyTargetExcerpt(picked).text
  const ok = await handoffDraft(deps.actions, {
    pageId: 'copy',
    methodId: 'copy-targeted-selection',
    title: deps.title.trim() || '爆款文案草稿',
    draftText,
    context: deps.context,
    items: [{ id: 'copy-output', text: bounded }],
    selectedItemIds: ['copy-output'],
    targetItemId: 'copy-output',
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把文案修改说明带入原生对话，当前文案和历史保持不变。', 'warning')
    return { ok: false, message: '未能把这一版文案带到原生对话；当前文案和历史保持不变。' }
  }
  notify(deps.actions, '已把文案修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
