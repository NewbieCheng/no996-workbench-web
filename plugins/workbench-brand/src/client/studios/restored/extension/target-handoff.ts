/**
 * Pure orchestration for carrying an excerpt (or the whole note) from the
 * extension page's「AI 素材整理」textarea to the native chat as a rewrite hint.
 * Never edits the note, changes selection/history/run state, or sends.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildExtensionOrganizedTargetDraftText,
  normalizeExtensionOrganizedTargetExcerpt,
  normalizeExtensionOrganizedTargetValue,
  type ExtensionOrganizedTarget,
  type ExtensionOrganizedTargetOutcome,
} from './target-draft.ts'

export interface ExtensionOrganizedTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly text: string
  /** An official AI text-organize execution is running. */
  readonly running: boolean
  /** An official AI text-organize execution is waiting to fill the result. */
  readonly pending: boolean
  /** Another handoff from this page is currently being sent to the host. */
  readonly handoffBusy?: boolean
}

function invalidOutcome(message: string): ExtensionOrganizedTargetOutcome {
  return { ok: false, message }
}

function validTarget(target: ExtensionOrganizedTarget | null | undefined): target is ExtensionOrganizedTarget {
  if (!target || typeof target !== 'object') return false
  if (target.mode !== 'selection' && target.mode !== 'whole') return false
  return typeof target.excerpt === 'string' && Boolean(normalizeExtensionOrganizedTargetValue(target.excerpt))
}

export async function handoffExtensionOrganizedTarget(
  deps: ExtensionOrganizedTargetDeps,
  target: ExtensionOrganizedTarget,
): Promise<ExtensionOrganizedTargetOutcome> {
  if (deps.running || deps.pending) {
    return invalidOutcome('当前 AI 整理正在执行或等待回填，请稍候再带入修改说明；整理文字、素材勾选与历史版本保持不变。')
  }
  if (deps.handoffBusy) {
    return invalidOutcome('当前有素材交接正在进行，请稍候再带入修改说明；整理文字、素材勾选与历史版本保持不变。')
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return invalidOutcome('当前宿主未提供原生对话入口，未带入修改说明；整理文字、素材勾选与历史版本保持不变。')
  }
  if (!validTarget(target)) {
    return invalidOutcome('这段素材整理文字不完整或目标无效，未带入修改说明；整理文字与素材勾选保持不变。')
  }
  const current = normalizeExtensionOrganizedTargetValue(deps.text)
  if (!current) {
    return invalidOutcome('当前没有可带入的素材整理文字；请先手写或整理后再试，整理文字与素材勾选保持不变。')
  }
  const source = normalizeExtensionOrganizedTargetValue(target.excerpt)
  if (target.mode === 'whole' ? source !== current : !current.includes(source)) {
    return invalidOutcome('所选文字已变化，未带入旧修改说明；请重新选择当前整理文字后再试。')
  }

  const bounded = normalizeExtensionOrganizedTargetExcerpt(target.excerpt).text
  const itemId = 'extension-organized-text'
  const draftText = buildExtensionOrganizedTargetDraftText(target)
  const ok = await handoffDraft(deps.actions, {
    pageId: 'extension',
    methodId: 'extension-organized-target',
    title: '采集与素材 · AI 素材整理',
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `AI 素材整理：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把整理文字的修改说明带入原生对话，当前整理文字、素材勾选与历史版本保持不变。', 'warning')
    return invalidOutcome('未能把这段整理文字的修改位置带到原生对话；整理文字、素材勾选与历史版本保持不变。')
  }
  notify(deps.actions, '已把整理文字的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return {
    ok: true,
    message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  }
}
