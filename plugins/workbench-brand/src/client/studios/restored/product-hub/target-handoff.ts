/**
 * Pure orchestration for carrying a selected product-doc excerpt to the native
 * chat as a rewrite request. Does not edit, save, confirm, archive or send.
 */
import type { StudioActions, StudioContext } from '../../types.ts'
import { ARTIFACT_TITLES } from './options.ts'
import { handoffDraft, notify } from '../shared/shell/handoff.ts'
import {
  buildProductTargetDraftText,
  normalizeProductTargetExcerpt,
  normalizeProductTargetSource,
  type ProductDocTargetKey,
} from './target-draft.ts'

export interface ProductDocTargetSnapshot {
  readonly content: string
}

export interface ProductDocTargetOutcome {
  readonly ok: boolean
  readonly message: string
}

export interface ProductDocTargetDeps {
  readonly actions?: StudioActions
  readonly context?: StudioContext
  readonly productName: string
  readonly running: boolean
  /** Latest stage document for the requested key, read at handoff time. */
  readonly getDoc: (artifactKey: ProductDocTargetKey) => ProductDocTargetSnapshot | null | undefined
}

function artifactTitleOf(key: ProductDocTargetKey): string {
  return key === 'knowledge' ? ARTIFACT_TITLES[0] : ARTIFACT_TITLES[1]
}

export async function handoffProductDocTarget(
  deps: ProductDocTargetDeps,
  artifactKey: ProductDocTargetKey,
  excerpt: string,
  mode: 'selection' | 'whole',
): Promise<ProductDocTargetOutcome> {
  if (deps.running) {
    return { ok: false, message: '当前有 AI 执行进行中，请稍候再带入修改说明；产品文档保持不变。' }
  }
  if (typeof deps.actions?.bringToConversation !== 'function') {
    return { ok: false, message: '当前宿主未提供原生对话入口，未带入修改说明；产品文档保持不变。' }
  }
  if (artifactKey !== 'knowledge' && artifactKey !== 'insights') {
    return { ok: false, message: '这份阶段结果暂不支持选区改稿；产品文档保持不变。' }
  }
  if (mode !== 'selection' && mode !== 'whole') {
    return { ok: false, message: '未识别修改范围，未带入修改说明；产品文档保持不变。' }
  }
  const source = normalizeProductTargetSource(excerpt)
  if (!source) {
    return { ok: false, message: '当前没有可带入的产品文档内容；请先生成或填写正文。' }
  }
  let doc: ProductDocTargetSnapshot | null | undefined
  try {
    doc = deps.getDoc(artifactKey)
  } catch {
    return { ok: false, message: '无法核对当前阶段文档，未带入旧修改说明；请重新选择后再试。' }
  }
  const current = normalizeProductTargetSource(doc?.content)
  if (!doc || !current) {
    return { ok: false, message: '这份阶段文档已不存在或没有正文，未带入修改说明；产品文档保持不变。' }
  }
  if (mode === 'whole' ? source !== current : !current.includes(source)) {
    return { ok: false, message: '所选文字已变化，未带入旧修改说明；请重新选择当前文档中的文字后再试，当前文档与确认状态保持不变。' }
  }
  const artifactTitle = artifactTitleOf(artifactKey)
  const bounded = normalizeProductTargetExcerpt(source).text
  const productName = deps.productName.replace(/\s+/g, ' ').trim().slice(0, 60)
  const draftText = buildProductTargetDraftText({
    productName,
    artifactTitle,
    excerpt: source,
    mode,
  })
  const itemId = `product-hub-${artifactKey}-doc`
  const ok = await handoffDraft(deps.actions, {
    pageId: 'product-hub',
    methodId: 'product-hub-doc-targeted-selection',
    title: `${productName || '未命名产品'} · ${artifactTitle}`,
    draftText,
    context: deps.context,
    items: [{ id: itemId, text: `${artifactTitle}：${bounded}` }],
    selectedItemIds: [itemId],
    targetItemId: itemId,
    mode: 'rewrite',
  })
  if (!ok) {
    notify(deps.actions, '未能把产品文档修改说明带入原生对话，当前文档与确认状态保持不变。', 'warning')
    return { ok: false, message: '未能把这份产品文档的修改位置带到原生对话；当前文档与确认状态保持不变。' }
  }
  notify(deps.actions, '已把产品文档的修改位置带到原生对话，尚未发送；请补充要求后自行发送。', 'ok')
  return { ok: true, message: '已把修改位置和文档节选带到原生对话，尚未发送；请补充修改要求后自行发送。' }
}
