/**
 * Pure orchestration for carrying a plan item's copy (or a selected excerpt)
 * to the native chat. It verifies the latest plan item before handing off,
 * and never mutates copy, suggested date/time, candidates or publishing.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import { KIND_LABEL, type MomentSchedule } from './options.ts'
import {
  buildMomentsScheduleTargetDraftText,
  normalizeMomentsTargetExcerpt,
  normalizeMomentsTargetSource,
} from './target-draft.ts'

export interface MomentsScheduleTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface MomentsScheduleTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly title: string
  readonly running: boolean
  /** Current schedule list, read at handoff time for stale-entry checks. */
  readonly getSchedules: () => readonly MomentSchedule[]
}

export async function handoffMomentsTargetSchedule(
  deps: MomentsScheduleTargetDeps,
  schedule: MomentSchedule,
  excerpt: string,
  mode: 'selection' | 'whole',
): Promise<MomentsScheduleTargetOutcome> {
  const fail = (message: string): MomentsScheduleTargetOutcome => ({ ok: false, message })
  if (deps.running) {
    return fail('正在生成中，请稍候再带入修改说明；当前文案与发布计划保持不变。')
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return fail('当前宿主未提供原生对话入口，未带入修改说明；文案与发布计划保持不变。')
  }
  let schedules: readonly MomentSchedule[]
  try {
    const current = deps.getSchedules()
    if (!Array.isArray(current)) throw new TypeError('schedule list unavailable')
    schedules = current
  } catch {
    return fail('无法核对当前发布计划，未带入旧修改说明；请重新选择后再试。')
  }
  const current = schedules.find((item) => item && item.id === schedule.id)
  if (!current || current.kind !== schedule.kind || current.body !== schedule.body) {
    return fail('这条发布计划或文案已变化，未带入旧修改说明；请重新选择后再试。')
  }
  if (mode !== 'selection' && mode !== 'whole') {
    return fail('未识别修改范围，未带入修改说明；发布计划保持不变。')
  }
  const source = normalizeMomentsTargetSource(excerpt)
  const currentBody = normalizeMomentsTargetSource(current.body)
  if (!source || !currentBody) {
    return fail('这条计划文案没有可带入的文字；发布计划保持不变。')
  }
  if (mode === 'whole' ? source !== currentBody : !currentBody.includes(source)) {
    return fail('选中的文字已不是当前发布计划中的内容，未带入旧修改说明；请重新选择后再试。')
  }
  const kindLabel = KIND_LABEL[current.kind]
  const draftText = buildMomentsScheduleTargetDraftText({ kindLabel, excerpt: source, mode })
  const bounded = normalizeMomentsTargetExcerpt(source).text
  const itemId = `schedule:${current.id}`
  const ok = await handoffDraft(deps.actions, {
    pageId: 'moments',
    methodId: 'moments-targeted-schedule',
    title: deps.title.trim() || '朋友圈快捷创作草稿',
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${kindLabel}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把发布计划的修改说明带入原生对话，文案、日期与时间建议保持不变。', 'warning')
    return fail('未能把这条计划文案带到原生对话；文案、日期、时间建议和候选草稿保持不变。')
  }
  notify(deps.actions, '已把发布计划中这条文案的修改位置带到原生对话，尚未发送；请在对话中确认。', 'ok')
  return {
    ok: true,
    message: '已把这条计划文案的修改位置和节选带到原生对话，尚未发送；建议日期、时间建议与发布计划未改变。',
  }
}
