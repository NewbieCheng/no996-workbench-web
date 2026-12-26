/**
 * Pure orchestration for carrying one selling point/candidate modification
 * intent to the native chat. Does not edit, save, adopt, confirm or send.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildSellingPointTargetDraftText,
  normalizeSellingPointTargetExcerpt,
  type ProductSellingPointTarget,
  type ProductSellingPointTargetSource,
} from './selling-point-target-draft.ts'

export interface SellingPointTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface SellingPointTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly productName: string
  readonly running: boolean
}

interface ValidTarget {
  readonly source: ProductSellingPointTargetSource
  readonly id: string
  readonly text: string
  readonly evidence: string
  readonly selection: {
    readonly field: 'text' | 'evidence'
    readonly excerpt: string
  } | null
}

function validateTarget(target: ProductSellingPointTarget | null | undefined): ValidTarget | null {
  if (!target || typeof target !== 'object') return null
  if (target.source !== 'point' && target.source !== 'candidate') return null
  if (typeof target.id !== 'string') return null
  const id = target.id.trim()
  if (!id || id.length > 160 || /[\u0000-\u001f\u007f]/.test(id)) return null
  if (typeof target.text !== 'string' || typeof target.evidence !== 'string') return null
  if (target.mode !== 'selection' && target.mode !== 'whole') return null
  if (target.mode === 'selection') {
    if (target.field !== 'text' && target.field !== 'evidence') return null
    if (typeof target.excerpt !== 'string' || !target.excerpt.trim()) return null
    return {
      source: target.source,
      id,
      text: target.text,
      evidence: target.evidence,
      selection: { field: target.field, excerpt: target.excerpt },
    }
  }
  if (!target.text.trim() && !target.evidence.trim()) return null
  return {
    source: target.source,
    id,
    text: target.text,
    evidence: target.evidence,
    selection: null,
  }
}

function failureInvalid(): SellingPointTargetOutcome {
  return { ok: false, message: '这条卖点内容不完整，未带入修改说明；当前卖点与候选保持不变。' }
}

export async function handoffProductSellingPointTarget(
  deps: SellingPointTargetDeps,
  target: ProductSellingPointTarget,
): Promise<SellingPointTargetOutcome> {
  if (deps.running) {
    return { ok: false, message: '当前有 AI 执行进行中，请稍候再带入修改说明；卖点与候选保持不变。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；卖点与候选保持不变。' }
  }
  const valid = validateTarget(target)
  if (!valid) return failureInvalid()
  const sourceLabel = valid.source === 'candidate' ? 'AI 候选卖点' : '核心卖点'
  const productName = deps.productName.replace(/\s+/g, ' ').trim().slice(0, 60)
  const draftText = buildSellingPointTargetDraftText({
    productName,
    target: valid.selection
      ? { ...valid, mode: 'selection', field: valid.selection.field, excerpt: valid.selection.excerpt }
      : { ...valid, mode: 'whole' },
  })
  let itemText: string
  if (valid.selection) {
    const fieldLabel = valid.selection.field === 'evidence' ? '依据' : '卖点描述'
    itemText = `${sourceLabel}·${fieldLabel}：${normalizeSellingPointTargetExcerpt(valid.selection.excerpt).text}`
  } else {
    const description = normalizeSellingPointTargetExcerpt(valid.text).text
    const evidence = normalizeSellingPointTargetExcerpt(valid.evidence).text
    itemText = `${sourceLabel}：卖点描述：${description || '（未填写）'}；依据：${evidence || '（未填写）'}`
  }
  const itemId = `product-hub-${valid.source}-${valid.id}`
  const ok = await handoffDraft(deps.actions, {
    pageId: 'product-hub',
    methodId: 'product-hub-selling-point-targeted-selection',
    title: `${productName || '未命名产品'} · ${sourceLabel}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: itemText }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把卖点的修改说明带入原生对话，当前卖点、依据与候选保持不变。', 'warning')
    return { ok: false, message: '未能把这条卖点的修改位置带到原生对话；当前卖点、依据与候选保持不变。' }
  }
  notify(deps.actions, '已把这条卖点的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把修改位置和原文节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
