/**
 * Pure orchestration for carrying one Xiaohongshu title/body/caption excerpt
 * (or whole field) to the native chat as a rewrite hint.
 *
 * Never edits the draft, tags, captions, page images, history or persistence,
 * and never triggers generation, image redraw, publish or sending.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import type { XhsExtendedState } from './pages.ts'
import {
  buildXhsTextTargetDraftText,
  isXhsTextTargetField,
  normalizeXhsTextTargetExcerpt,
  normalizeXhsTextTargetValue,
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
    return typeof target.pageIndex === 'number'
      && Number.isInteger(target.pageIndex)
      && target.pageIndex >= 0
  }
  if (target.field === 'suggestion' || target.field === 'breakdown') {
    return typeof target.itemIndex === 'number'
      && Number.isInteger(target.itemIndex)
      && target.itemIndex >= 0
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
  let current = ''
  if (target.field === 'title') current = state.title
  else if (target.field === 'content') current = state.content
  else if (target.field === 'caption') {
    const page = Array.isArray(state.pages) ? state.pages[target.pageIndex!] : undefined
    if (!page) {
      return fail('当前页或草稿已变化，未带入旧修改说明；请重新选择当前页副标题后再试，草稿、逐页图片与历史保持不变。')
    }
    current = page.caption
  } else {
    const isBreakdown = target.field === 'breakdown'
    if (isBreakdown && state.workMode !== 'wizard') {
      return fail('当前已不在参考拆解视图，未带入旧修改说明；请重新选择当前参考拆解后再试，草稿、逐页图片与历史保持不变。')
    }
    const items: readonly string[] | undefined = isBreakdown ? state.breakdownBlocks : state.suggestions
    const item = Array.isArray(items) ? items[target.itemIndex!] : undefined
    if (typeof item !== 'string') {
      return fail('当前建议、拆解或草稿状态已变化，未带入旧修改说明；请重新选择当前文字后再试，草稿、逐页图片与历史保持不变。')
    }
    current = item
  }
  const normalizedCurrent = normalizeXhsTextTargetValue(current)
  const normalizedExcerpt = normalizeXhsTextTargetValue(target.excerpt)
  if (!normalizedCurrent) {
    return fail('当前没有可带入的笔记文字；请先填写或生成后再试，草稿、逐页图片与历史保持不变。')
  }
  if (target.mode === 'whole'
    ? normalizedCurrent !== normalizedExcerpt
    : !normalizedCurrent.includes(normalizedExcerpt)) {
    return fail('所选文字已变化，未带入旧修改说明；请重新选择当前笔记中的文字后再试，草稿、逐页图片与历史保持不变。')
  }

  const itemIndex = target.field === 'caption' ? target.pageIndex : target.itemIndex
  const fieldLabel = xhsTextTargetFieldLabel(target.field, itemIndex)
  const bounded = normalizeXhsTextTargetExcerpt(target.excerpt).text
  const workTitle = state.title.trim() || state.topic.trim() || '未命名作品'
  const itemSuffix = target.field === 'caption'
    ? `-${target.pageIndex}`
    : target.field === 'suggestion' || target.field === 'breakdown'
      ? `-${target.itemIndex}`
      : ''
  const itemId = `xhs-text-${target.field}${itemSuffix}`
  const draftText = buildXhsTextTargetDraftText(target)
  const ok = await handoffDraft(deps.actions, {
    pageId: 'xiaohongshu',
    methodId: 'xiaohongshu-text-target',
    title: `${workTitle} · ${fieldLabel}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${fieldLabel}：${bounded}` }],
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
