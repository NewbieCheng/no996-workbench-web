/**
 * Pure orchestration for carrying one Xiaohongshu title/body/caption/item
 * excerpt (or whole field) to the native chat as a rewrite hint.
 *
 * Resolves stable field/page/item IDs against the live draft first, so an
 * edit or reorder of other fields/pages does not misdirect the target and a
 * changed/deleted target fails closed. Never edits the draft, tags, captions,
 * page images, history or persistence, and never triggers generation, image
 * redraw, publish or sending.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import type { XhsExtendedState } from './pages.ts'
import {
  buildXhsTextTargetDraftText,
  isXhsTextTargetField,
  normalizeXhsTextTargetExcerpt,
  normalizeXhsTextTargetValue,
  resolveXhsTextTarget,
  xhsTextTargetFieldLabel,
  type XhsTextTarget,
  type XhsTextTargetOutcome,
} from './text-target-draft.ts'

export interface XhsTextTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly getState: () => XhsExtendedState
  readonly running: boolean
}

function fail(message: string): XhsTextTargetOutcome {
  return { ok: false, message }
}

function validTarget(target: XhsTextTarget | null | undefined): target is XhsTextTarget {
  if (!target || typeof target !== 'object') return false
  if (!isXhsTextTargetField(target.field)) return false
  if (target.mode !== 'selection' && target.mode !== 'whole') return false
  if (typeof target.excerpt !== 'string' || !normalizeXhsTextTargetValue(target.excerpt)) return false
  if (target.field === 'caption') {
    const hasStable = (typeof target.pageId === 'string' && target.pageId.trim().length > 0)
      || (typeof target.targetId === 'string' && target.targetId.startsWith('page:'))
    const hasIndex = typeof target.pageIndex === 'number'
      && Number.isInteger(target.pageIndex)
      && target.pageIndex >= 0
    return hasStable || hasIndex
  }
  if (target.field === 'suggestion' || target.field === 'breakdown') {
    const hasStable = (typeof target.itemId === 'string' && target.itemId.trim().length > 0)
      || (typeof target.targetId === 'string'
        && (target.targetId.startsWith('suggestion:') || target.targetId.startsWith('breakdown:')))
    const hasIndex = typeof target.itemIndex === 'number'
      && Number.isInteger(target.itemIndex)
      && target.itemIndex >= 0
    return hasStable || hasIndex
  }
  return true
}

export async function handoffXhsTextTarget(
  deps: XhsTextTargetDeps,
  target: XhsTextTarget,
): Promise<XhsTextTargetOutcome> {
  if (deps.running) {
    return fail('当前有小红书 AI 任务进行中，请稍候再带入修改说明；草稿、逐页图片与历史保持不变。')
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return fail('当前宿主未提供原生对话入口，未带入修改说明；草稿、逐页图片与历史保持不变。')
  }
  if (!validTarget(target)) {
    return fail('这段笔记文字或目标无效，未带入修改说明；草稿、逐页图片与历史保持不变。')
  }
  let state: XhsExtendedState
  try {
    state = deps.getState()
  } catch {
    return fail('当前笔记草稿状态暂时不可用，未带入修改说明；草稿、逐页图片与历史保持不变。')
  }
  const resolved = resolveXhsTextTarget(state, target)
  if (!resolved.ok) return fail(resolved.message)

  const displayTarget: XhsTextTarget = {
    ...target,
    ...(target.field === 'caption' && resolved.index !== undefined ? { pageIndex: resolved.index } : {}),
    ...(target.field === 'suggestion' || target.field === 'breakdown'
      ? { itemIndex: resolved.index }
      : {}),
  }
  const label = xhsTextTargetFieldLabel(target.field, resolved.index)
  const itemId = resolved.nativeItemId
  const workTitle = state.title.trim() || state.topic.trim() || '未命名作品'
  const draftText = buildXhsTextTargetDraftText(displayTarget)
  const bounded = normalizeXhsTextTargetExcerpt(target.excerpt).text
  const ok = await handoffDraft(deps.actions, {
    pageId: 'xiaohongshu',
    methodId: 'xiaohongshu-text-target',
    title: `${workTitle} · ${label}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${label}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把笔记文字的修改说明带入原生对话，当前草稿、逐页图片与历史保持不变。', 'warning')
    return fail('未能把这段笔记文字的修改位置带到原生对话；草稿、逐页图片与历史保持不变。')
  }
  notify(deps.actions, '已把笔记文字的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return {
    ok: true,
    message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  }
}

/** Display label for one target at its current resolved index. */
export function xhsTextTargetLabel(target: XhsTextTarget, index?: number): string {
  return xhsTextTargetFieldLabel(target.field, index)
}
