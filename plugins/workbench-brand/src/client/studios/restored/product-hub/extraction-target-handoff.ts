/**
 * Pure orchestration for carrying one product-extraction candidate excerpt
 * (or its whole value) to the native chat as a rewrite hint.
 *
 * Never edits the candidate/intake/form, toggles checks, applies or confirms,
 * re-runs extraction, saves a version, or sends.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import { EXTRACTION_FIELD_LABELS } from './extraction.ts'
import {
  buildExtractionTargetDraftText,
  normalizeExtractionTargetExcerpt,
  normalizeExtractionTargetValue,
  type ExtractionTargetOutcome,
  type ProductExtractionTarget,
} from './extraction-target-draft.ts'
import type { ExtractionBatch, ExtractionCandidate } from './types.ts'

export interface ExtractionTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly productName: string
  readonly currentKey: string
  readonly sourceText: string
  readonly batch: ExtractionBatch | null
  readonly running: boolean
  readonly now?: number
}

function fail(message: string): ExtractionTargetOutcome {
  return { ok: false, message }
}

function validTarget(target: ProductExtractionTarget | null | undefined): target is ProductExtractionTarget {
  if (!target || typeof target !== 'object') return false
  if (typeof target.candidateId !== 'string' || !/^[A-Za-z0-9_.:-]{1,200}$/.test(target.candidateId)) return false
  if (target.mode !== 'selection' && target.mode !== 'whole') return false
  return typeof target.excerpt === 'string' && Boolean(normalizeExtractionTargetValue(target.excerpt))
}

export async function handoffProductExtractionTarget(
  deps: ExtractionTargetDeps,
  target: ProductExtractionTarget,
): Promise<ExtractionTargetOutcome> {
  if (deps.running) {
    return fail('当前有 AI 识别、生成或核验进行中，请稍候再带入修改说明；候选、勾选与草稿保持不变。')
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return fail('当前宿主未提供原生对话入口，未带入修改说明；候选、勾选与草稿保持不变。')
  }
  if (!validTarget(target)) {
    return fail('这条识别候选或选区无效，未带入修改说明；候选、勾选与草稿保持不变。')
  }
  const batch = deps.batch
  if (!batch || !Array.isArray(batch.candidates)) {
    return fail('当前没有有效的识别候选，未带入修改说明；请重新识别后再试，草稿保持不变。')
  }
  if (batch.productKey !== deps.currentKey
    || (typeof deps.sourceText === 'string' ? deps.sourceText.trim() : '') !== batch.sourceText) {
    return fail('产品已切换或原始资料已修改，旧候选已作废，未带入修改说明；草稿保持不变。')
  }
  const now = deps.now ?? Date.now()
  if (now > batch.expiresAt) {
    return fail('识别候选已过期，未带入修改说明；请重新识别后再试，候选、勾选与草稿保持不变。')
  }
  const candidates = batch.candidates as readonly ExtractionCandidate[]
  const candidate = candidates.find((item) => item && item.id === target.candidateId)
  if (!candidate) {
    return fail('这条识别候选已不存在或已被处理，未带入修改说明；候选、勾选与草稿保持不变。')
  }
  const value = normalizeExtractionTargetValue(candidate.value)
  const source = normalizeExtractionTargetValue(target.excerpt)
  if (!value || (target.mode === 'whole' ? value !== source : !value.includes(source))) {
    return fail('候选文字已变化，未带入旧修改说明；请重新选择当前候选中的文字后再试，候选、勾选与草稿保持不变。')
  }

  const fieldLabel = EXTRACTION_FIELD_LABELS[candidate.field] ?? '识别候选'
  const bounded = normalizeExtractionTargetExcerpt(target.excerpt).text
  const productName = deps.productName.replace(/\s+/g, ' ').trim().slice(0, 60)
  const itemId = `product-extract-${candidate.id.replace(/[^A-Za-z0-9_-]/g, '-')}`
  const draftText = buildExtractionTargetDraftText({ productName, fieldLabel, target })
  const ok = await handoffDraft(deps.actions, {
    pageId: 'product-hub',
    methodId: 'product-hub-extraction-candidate-target',
    title: `${productName || '未命名产品'} · 识别字段候选 · ${fieldLabel}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `识别候选·${fieldLabel}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把识别候选的修改说明带入原生对话，当前候选、勾选与草稿保持不变。', 'warning')
    return fail('未能把这条识别候选的修改位置带到原生对话；候选、勾选与草稿保持不变。')
  }
  notify(deps.actions, '已把识别候选的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return {
    ok: true,
    message: '已把修改位置和候选节选带到原生对话，尚未发送；请补充修改要求后自行发送。',
  }
}
