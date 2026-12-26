/**
 * Pure orchestration for carrying one Moments candidate (or its selected
 * excerpt) to the native chat. It never saves or sends and never updates the
 * candidate/schedule state.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import { candidateKey } from './model.ts'
import { KIND_LABEL, type MomentCandidate } from './options.ts'
import {
  buildMomentsTargetDraftText,
  normalizeMomentsTargetExcerpt,
  normalizeMomentsTargetSource,
} from './target-draft.ts'

export interface MomentsTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface MomentsTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly title: string
  readonly running: boolean
  /** Current candidate rows, read at handoff time for identity and membership checks. */
  readonly getCandidates: () => readonly MomentCandidate[]
}

export async function handoffMomentsTargetCandidate(
  deps: MomentsTargetDeps,
  candidate: MomentCandidate,
  excerpt: string,
  mode: 'selection' | 'whole',
): Promise<MomentsTargetOutcome> {
  if (deps.running) {
    return { ok: false, message: '正在生成中，请稍候再带入修改说明；当前文案保持不变。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；文案保持不变。' }
  }
  if (mode !== 'selection' && mode !== 'whole') {
    return { ok: false, message: '未识别修改范围，未带入修改说明；候选文案和发布安排保持不变。' }
  }
  if (!candidate || typeof candidate.batchId !== 'string' || typeof candidate.kind !== 'string') {
    return { ok: false, message: '这一版文案已失效或为空，未带入修改说明；请重新选择。' }
  }
  let candidates: readonly MomentCandidate[]
  try {
    const value = deps.getCandidates()
    if (!Array.isArray(value)) throw new TypeError('candidate rows unavailable')
    candidates = value
  } catch {
    return { ok: false, message: '无法核对当前候选文案，未带入旧修改说明；请重新选择后再试。' }
  }
  const key = candidateKey(candidate)
  const current = candidates.find((item) => item && candidateKey(item) === key)
  const source = normalizeMomentsTargetSource(excerpt)
  const currentBody = normalizeMomentsTargetSource(current?.body)
  if (!current || !currentBody || !source) {
    return { ok: false, message: '这一版文案已失效或为空，未带入修改说明；请重新选择。' }
  }
  if (mode === 'whole' ? source !== currentBody : !currentBody.includes(source)) {
    return { ok: false, message: '这一版文案已变化，未带入旧修改说明；请重新选择后再试，候选文案和发布安排保持不变。' }
  }
  const kindLabel = KIND_LABEL[current.kind] || '文案'
  const versionLabel = current.kind === 'daily' ? '版本 A' : current.kind === 'opinion' ? '版本 B' : '当前版本'
  const draftText = buildMomentsTargetDraftText({ kindLabel, versionLabel, excerpt: source, mode })
  const bounded = normalizeMomentsTargetExcerpt(source).text
  const ok = await handoffDraft(deps.actions, {
    pageId: 'moments',
    methodId: 'moments-targeted-selection',
    title: deps.title.trim() || '朋友圈快捷创作草稿',
    draftText,
    context: deps.context,
    items: [{ id: key, text: `${versionLabel}：${bounded}` }],
    selectedItemIds: [key],
    targetItemId: key,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把这一版的修改说明带入原生对话，本地文案保持不变。', 'warning')
    return { ok: false, message: '未能把这一版带到原生对话；候选文案和发布安排保持不变。' }
  }
  notify(deps.actions, '已把这一版的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把这一版的修改位置和节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
