/**
 * Pure orchestration for carrying one title's targeted rewrite note to the
 * native chat. Local selection, draft text and history are left untouched.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildTitlesTargetDraftText,
  normalizeTitlesTargetExcerpt,
  normalizeTitlesTargetSource,
} from './target-draft.ts'
import type { ManualTitleItem } from './options.ts'

export interface TitlesTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface TitlesTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly title: string
  readonly running: boolean
  /** Exact original official Session already verified for this work, if any. */
  readonly targetSessionId?: string | null
  /** Latest local title rows, read at handoff time for identity and membership checks. */
  readonly getItems: () => readonly ManualTitleItem[]
}

export async function handoffTitlesTarget(
  deps: TitlesTargetDeps,
  itemId: string,
  platformLabel: string,
  excerpt: string,
  mode: 'selection' | 'whole',
): Promise<TitlesTargetOutcome> {
  if (deps.running) {
    return { ok: false, message: '正在生成标题，请稍候再带入修改说明；当前草稿保持不变。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；本地草稿保持不变。' }
  }
  if (!itemId.trim() || !excerpt.trim()) {
    return { ok: false, message: '这一条标题已失效或为空，未带入修改说明；请重新选择。' }
  }
  if (mode !== 'selection' && mode !== 'whole') {
    return { ok: false, message: '未识别修改范围，未带入修改说明；本地草稿保持不变。' }
  }
  let items: readonly ManualTitleItem[]
  try {
    const value = deps.getItems()
    if (!Array.isArray(value)) throw new TypeError('title rows unavailable')
    items = value
  } catch {
    return { ok: false, message: '无法核对当前标题草稿，未带入旧修改说明；请重新选择后再试。' }
  }
  const index = items.findIndex((entry) => Boolean(entry) && entry.id === itemId)
  const current = index >= 0 ? items[index] : undefined
  const picked = normalizeTitlesTargetSource(excerpt)
  const currentText = normalizeTitlesTargetSource(current?.text)
  if (!current || !currentText || !picked) {
    return { ok: false, message: '这一条标题已失效或为空，未带入修改说明；请重新选择。' }
  }
  if (mode === 'whole' ? picked !== currentText : !currentText.includes(picked)) {
    return { ok: false, message: '这一条标题已变化，未带入旧修改说明；请重新选择后再试，本地草稿保持不变。' }
  }
  const positionLabel = `第 ${index + 1} 条`
  const draftText = buildTitlesTargetDraftText({ platformLabel, positionLabel, excerpt: picked, mode })
  const bounded = normalizeTitlesTargetExcerpt(picked).text
  const ok = await handoffDraft(deps.actions, {
    pageId: 'titles',
    methodId: 'titles-targeted-selection',
    title: deps.title.trim() || '爆款标题草稿',
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${positionLabel}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
    ...(typeof deps.targetSessionId === 'string' && deps.targetSessionId.trim()
      ? { targetSessionId: deps.targetSessionId.trim() }
      : {}),
  })
  if (!ok) {
    notify(deps.actions, '未能把这一条标题的修改说明带入原生对话，本地草稿保持不变。', 'warning')
    return { ok: false, message: '未能把这一条标题带到原生对话；本地草稿保持不变。' }
  }
  notify(deps.actions, '已把这一条标题的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把这一条标题的修改位置和节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
