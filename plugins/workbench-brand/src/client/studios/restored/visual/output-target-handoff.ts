/**
 * Pure orchestration for carrying one visual text-plan field selection to the
 * native chat as a rewrite request. Does not alter candidates, drafts or images.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import type { VisualCandidateField } from './config.ts'
import { candidateDisplayLabel } from './model.ts'
import {
  buildVisualOutputTargetDraftText,
  isVisualOutputTargetPageId,
  normalizeVisualOutputTargetExcerpt,
  normalizeVisualOutputTargetSource,
  visualOutputPageLabel,
  type VisualOutputTarget,
  type VisualOutputTargetOutcome,
  type VisualOutputTargetPageId,
} from './output-target.ts'

export interface VisualOutputTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly pageId: VisualOutputTargetPageId
  readonly running: boolean
  readonly stale?: boolean
  readonly rewritePending?: boolean
  /** Latest execution field for this key, read at handoff time. */
  readonly getField: (fieldKey: string) => VisualCandidateField | null | undefined
}

function validTarget(target: VisualOutputTarget | null | undefined): target is VisualOutputTarget {
  if (!target || typeof target !== 'object') return false
  if (typeof target.fieldKey !== 'string'
    || !/^[A-Za-z0-9_.:-]{1,120}$/.test(target.fieldKey)) return false
  if (typeof target.fieldLabel !== 'string' || !target.fieldLabel.trim()) return false
  if (target.mode !== 'selection' && target.mode !== 'whole') return false
  return typeof target.excerpt === 'string' && Boolean(target.excerpt.trim())
}

function invalidOutcome(): VisualOutputTargetOutcome {
  return { ok: false, message: '这项文字候选内容不完整，未带入修改说明；文字方案与草稿保持不变。' }
}

function normalizeLabel(raw: unknown): string {
  return typeof raw === 'string' ? raw.replace(/\s+/g, ' ').trim().slice(0, 40) : ''
}

export async function handoffVisualOutputTarget(
  deps: VisualOutputTargetDeps,
  target: VisualOutputTarget,
): Promise<VisualOutputTargetOutcome> {
  if (deps.running) {
    return { ok: false, message: '当前有视觉执行进行中，请稍候再带入修改说明；文字方案与草稿保持不变。' }
  }
  if (deps.rewritePending) {
    return { ok: false, message: '局部改写尚未完成回填，请稍候再带入修改说明；文字方案与草稿保持不变。' }
  }
  if (deps.stale) {
    return { ok: false, message: '左侧表单已变更，旧文字候选仅供复制；未带入修改说明，请重新生成后再试。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；文字方案与草稿保持不变。' }
  }
  if (!isVisualOutputTargetPageId(deps.pageId) || !validTarget(target)) return invalidOutcome()
  if (typeof deps.getField !== 'function') {
    return { ok: false, message: '无法核对当前文字方案，未带入旧修改说明；请重新选择后再试，文字方案与草稿保持不变。' }
  }
  let field: VisualCandidateField | null | undefined
  try {
    field = deps.getField(target.fieldKey)
  } catch {
    return { ok: false, message: '无法核对当前文字方案，未带入旧修改说明；请重新选择后再试，文字方案与草稿保持不变。' }
  }
  if (!field || typeof field !== 'object' || field.key !== target.fieldKey
    || typeof field.label !== 'string' || typeof field.value !== 'string') {
    return { ok: false, message: '这项文字候选已不存在或不可读取，未带入修改说明；请重新选择，文字方案与草稿保持不变。' }
  }
  const currentBody = normalizeVisualOutputTargetSource(field.value)
  const picked = normalizeVisualOutputTargetSource(target.excerpt)
  if (!currentBody || !picked) {
    return { ok: false, message: '这项文字候选为空或所选文字已失效，未带入修改说明；请重新选择，文字方案与草稿保持不变。' }
  }
  const canonicalLabel = normalizeLabel(candidateDisplayLabel(field.label))
  const rawLabel = normalizeLabel(field.label)
  const targetLabel = normalizeLabel(target.fieldLabel)
  if (!canonicalLabel || (targetLabel !== canonicalLabel && targetLabel !== rawLabel)) {
    return { ok: false, message: '这项文字的标签已变化，未带入旧修改说明；请重新选择后再试，文字方案与草稿保持不变。' }
  }
  if (target.mode === 'whole' ? picked !== currentBody : !currentBody.includes(picked)) {
    return { ok: false, message: '这项文字内容已变化，未带入旧修改说明；请重新选择后再试，文字方案与草稿保持不变。' }
  }
  const pageLabel = visualOutputPageLabel(deps.pageId)
  const fieldLabel = canonicalLabel
  const bounded = normalizeVisualOutputTargetExcerpt(picked).text
  const safeKey = target.fieldKey.replace(/[^A-Za-z0-9_-]/g, '-')
  const itemId = `visual-output-${safeKey}`
  const draftText = buildVisualOutputTargetDraftText({
    pageId: deps.pageId,
    target: { ...target, fieldLabel, excerpt: picked },
  })
  const ok = await handoffDraft(deps.actions, {
    pageId: deps.pageId,
    methodId: 'visual-output-targeted-selection',
    title: `${pageLabel} · ${fieldLabel}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${fieldLabel}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把文字修改说明带入原生对话，当前文字方案与草稿保持不变。', 'warning')
    return { ok: false, message: '未能把这项文字的修改位置带到原生对话；文字方案与草稿保持不变。' }
  }
  notify(deps.actions, '已把文字修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
