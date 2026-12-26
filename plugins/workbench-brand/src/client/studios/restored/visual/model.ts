/**
 * 视觉创作页纯函数：草稿归一化、页面描述、执行输入、候选回填与引用文本。
 *
 * 不依赖 React、DOM 或宿主；状态与副作用由页面 / Hook 负责。
 */
import {
  COMPOSITION_OPTIONS,
  DETAIL_ROLE_OPTIONS,
  DETAIL_STRUCTURES,
  DETAIL_TONE_OPTIONS,
  MAX_BADGE,
  MAX_EXTRA,
  MAX_KEEP,
  MAX_KEEP_TEXT,
  MAX_REPLACE,
  MAX_SCREEN_COPY,
  MAX_SCREEN_TITLE,
  MAX_SUBTITLE,
  MAX_TOPIC,
  POSTER_HIERARCHY_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  POSTER_VISUAL_OPTIONS,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  VISUAL_METHOD_INFO,
  sanitizeDetailState,
  sanitizePosterRemakeState,
  sanitizePostersState,
  sanitizeProductImagesState,
  visualOptionLabel,
  type VisualPageId,
  type VisualRefEntry,
} from '../../pages/visual-model.ts'
import type { StudioContext, StudioExecutionOutcome, StudioHandoff, StudioReference } from '../../types.ts'
import {
  MAX_PLAN,
  type DetailDraft,
  type ExecResultState,
  type PosterRemakeDraft,
  type PostersDraft,
  type ProductImagesDraft,
  type VisualCandidateField,
  type VisualInput,
  type VisualPageMeta,
} from './config.ts'
import {
  normalizeEvidenceList,
  type VisualEvidenceFields,
} from '../visual-chat/visual-evidence.ts'
import { normalizeDemoGallery } from '../../../../../../../shared/demo-lingzhi.ts'

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Keep verified image references attached to a draft without changing the
 * legacy form shape. Invalid/simulated evidence is dropped; references and
 * outputs remain separate lists.
 */
export function withVerifiedEvidence<T extends object>(base: T, raw: unknown): T & VisualEvidenceFields {
  if (!isRecord(raw)) return base
  const results = normalizeEvidenceList(raw.results, 'output')
  const quotes = normalizeEvidenceList(raw.quotes, 'reference')
  const demo = normalizeDemoGallery(raw.demo)
  return {
    ...base,
    ...(results.length > 0 ? { results } : {}),
    ...(quotes.length > 0 ? { quotes } : {}),
    ...(demo ? { demo } : {}),
  }
}

export function withPlan<T extends object>(base: T, raw: unknown): T & { aiPlan?: string } {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const plan = (raw as { aiPlan?: unknown }).aiPlan
    if (typeof plan === 'string' && plan.trim()) {
      return { ...base, aiPlan: plan.trim().slice(0, MAX_PLAN) }
    }
  }
  return base
}

export function normalizeProductImagesDraft(raw: unknown, context?: StudioContext): ProductImagesDraft {
  return withVerifiedEvidence(withPlan(sanitizeProductImagesState(raw, context), raw), raw)
}

export function normalizePostersDraft(raw: unknown, context?: StudioContext): PostersDraft {
  return withVerifiedEvidence(withPlan(sanitizePostersState(raw, context), raw), raw)
}

export function normalizePosterRemakeDraft(raw: unknown, context?: StudioContext): PosterRemakeDraft {
  return withVerifiedEvidence(withPlan(sanitizePosterRemakeState(raw, context), raw), raw)
}

export function normalizeDetailDraft(raw: unknown, context?: StudioContext): DetailDraft {
  return withVerifiedEvidence(withPlan(sanitizeDetailState(raw, context), raw), raw)
}

export function fieldValues(outcome: StudioExecutionOutcome, lengths: number[]): string[] {
  if (!outcome.sessionId || !outcome.receiptId || !outcome.seq || outcome.itemsTruncated || outcome.items?.length !== lengths.length) {
    throw Error('缺少完整的文字方案回执，原稿未改变。')
  }
  return outcome.items.map(({text},i) => {
    if (!text?.trim() || text.length>lengths[i]) throw Error('文字方案不完整或过长，原稿未改变。')
    return text
  })
}

export function visualErrorText(message: string | undefined): string {
  if (!message) return ''
  return message
    .replace(/，再带到 AI 对话/g, '，再生成或仅带到 AI 对话')
    .replace(/后再单独带到对话/g, '后再生成')
}

export function candidateDisplayLabel(label: string | undefined): string {
  return (label ?? '').replace(/（[^）]*）/g, '').trim()
}

export function productRefOf(refId: string, context?: StudioContext): StudioReference | null {
  if (!refId) return null
  return (context?.products ?? []).find((item) => item.id === refId) ?? null
}

export function materialLabelOf(id: string, context?: StudioContext): string {
  if (!id) return ''
  const material = (context?.materials ?? []).find((item) => item.id === id)
  return material ? `${material.label}${material.version ? `（${material.version}）` : ''}` : ''
}

export function materialRefsOfIds(
  ids: readonly (string | undefined)[],
  context?: StudioContext,
): StudioReference[] {
  const materials = context?.materials ?? []
  const seen = new Set<string>()
  const resolved: StudioReference[] = []
  for (const id of ids) {
    if (!id || seen.has(id)) continue
    const material = materials.find((item) => item.id === id)
    if (!material) continue
    seen.add(id)
    resolved.push(material)
  }
  return resolved
}

export function materialRefsFromEntries(
  entries: readonly VisualRefEntry[],
  context?: StudioContext,
): StudioReference[] {
  return materialRefsOfIds(
    entries.map((entry) => (entry.kind === 'material' ? entry.materialId : undefined)),
    context,
  )
}

export function refEntriesText(entries: readonly VisualRefEntry[], context?: StudioContext): string {
  if (entries.length === 0) return ''
  return entries.map((entry, index) => {
    if (entry.kind === 'material') {
      const material = (context?.materials ?? []).find((item) => item.id === entry.materialId)
      const label = material
        ? `${material.label}${material.version ? `（${material.version}）` : ''}`
        : entry.label
      return `${index + 1}. ${label}（素材引用 ID：${entry.materialId ?? ''}）`
    }
    return `${index + 1}. ${entry.label}（本地手写/文件名记录，未上传）`
  }).join('；')
}

export function productDescription(state: { productRefId: string; productText: string }, context?: StudioContext): string {
  const ref = productRefOf(state.productRefId, context)
  const refLabel = ref ? `${ref.label}${ref.version ? `（${ref.version}）` : ''}` : ''
  const text = state.productText.trim()
  if (refLabel && text) return `${refLabel}（补充：${text}）`
  return refLabel || text || '未填写'
}

export function describeProductImages(state: ProductImagesDraft, context?: StudioContext): VisualPageMeta {
  const product = productRefOf(state.productRefId, context)
  const compositionLabel = visualOptionLabel(COMPOSITION_OPTIONS, state.composition)
  const ratioLabel = visualOptionLabel(PRODUCT_IMAGE_RATIO_OPTIONS, state.params.ratio) || state.params.ratio
  const styleLabel = visualOptionLabel(PRODUCT_IMAGE_STYLE_OPTIONS, state.params.style) || state.params.style
  const references = refEntriesText(state.references, context)
  const materialRefs = materialRefsFromEntries(state.references, context)
  const params: Record<string, string> = {
    subject: productDescription(state, context),
    composition: state.composition,
    compositionLabel,
    keepFeatures: state.keepFeatures.trim(),
    references,
    ratio: state.params.ratio,
    ratioLabel,
    style: state.params.style,
    styleLabel,
    extra: state.params.extra.trim(),
  }
  const topic = [
    compositionLabel,
    state.keepFeatures.trim() ? `保留：${state.keepFeatures.trim()}` : '',
  ].filter(Boolean).join('；') || productDescription(state, context)
  const draftLines = [
    '【产品细节图 · 需求草稿】',
    `产品：${productDescription(state, context)}`,
    `画面构图：${compositionLabel || '未选择'}`,
    `必须保留的特征：${state.keepFeatures.trim() || '未填写'}`,
    `参考图 / 素材：${references || '未添加'}`,
    `画幅：${ratioLabel}；画面风格：${styleLabel}`,
    ...(state.params.extra.trim() ? [`补充要求：${state.params.extra.trim()}`] : []),
    ...(state.aiPlan?.trim() ? [`已采用的文字方案：\n${state.aiPlan.trim()}`] : []),
    '请在官方对话中确认后再决定是否生成；真实出图与附件以官方工具回执为准。',
  ]
  return {
    title: state.productText.trim().slice(0, 40) || compositionLabel || '产品细节图草稿',
    summary: `${ratioLabel} · ${styleLabel}${state.productText.trim() ? ` · ${state.productText.trim().slice(0, 30)}` : ''}`,
    goal: state.composition,
    goalLabel: compositionLabel || '未选择构图',
    platform: '',
    product,
    persona: null,
    materials: materialRefs,
    form: {
      topic,
      productRefId: product?.id ?? '',
      productText: state.productText.trim(),
      personaRefId: '',
      personaText: '',
      goal: state.composition,
      platform: '',
      params,
    },
    params,
    draftText: draftLines.join('\n'),
  }
}

export function describePosters(state: PostersDraft, context?: StudioContext): VisualPageMeta {
  const product = productRefOf(state.productRefId, context)
  const template = POSTER_TEMPLATES.find((option) => option.value === state.templateId)
  const templateLabel = template
    ? `${template.label}${template.description ? `（${template.description}）` : ''}`
    : ''
  const brandLabel = materialLabelOf(state.brandRefId, context)
  const materialRefs = materialRefsOfIds([state.brandRefId], context)
  const ratioLabel = visualOptionLabel(POSTER_RATIO_OPTIONS, state.params.ratio) || state.params.ratio
  const visualLabel = visualOptionLabel(POSTER_VISUAL_OPTIONS, state.params.visual) || state.params.visual
  const hierarchyLabel = visualOptionLabel(POSTER_HIERARCHY_OPTIONS, state.params.hierarchy) || state.params.hierarchy
  const params: Record<string, string> = {
    subject: productDescription(state, context),
    template: state.templateId,
    templateLabel,
    brandRef: brandLabel ? state.brandRefId : '',
    brandLabel,
    ratio: state.params.ratio,
    ratioLabel,
    visual: state.params.visual,
    visualLabel,
    hierarchy: state.params.hierarchy,
    hierarchyLabel,
    subtitle: state.params.subtitle.trim(),
    badge: state.params.badge.trim(),
    extra: state.params.extra.trim(),
  }
  const draftLines = [
    '【模板海报 · 需求草稿】',
    `模板版式：${templateLabel || '未选择'}`,
    `主标题：${state.topic.trim() || '未填写'}`,
    `副标题 / 卖点：${state.params.subtitle.trim() || '未填写'}`,
    `角标文案：${state.params.badge.trim() || '未填写'}`,
    `产品 / 主体说明：${productDescription(state, context)}`,
    `品牌素材引用：${brandLabel || '未引用'}`,
    `尺寸：${ratioLabel}；主视觉：${visualLabel}；信息层级：${hierarchyLabel}`,
    ...(state.params.extra.trim() ? [`补充要求：${state.params.extra.trim()}`] : []),
    ...(state.aiPlan?.trim() ? [`已采用的文字方案：\n${state.aiPlan.trim()}`] : []),
    '请在官方对话中确认后再决定是否生成；真实出图与附件以官方工具回执为准。',
  ]
  return {
    title: state.topic.trim().slice(0, 40) || '模板海报草稿',
    summary: [template?.label ?? '', state.params.subtitle.trim().slice(0, 24)].filter(Boolean).join(' · ') || '模板海报草稿',
    goal: state.templateId,
    goalLabel: visualOptionLabel(POSTER_TEMPLATES, state.templateId) || '未选择模板',
    platform: '',
    product,
    persona: null,
    materials: materialRefs,
    form: {
      topic: state.topic.trim(),
      productRefId: product?.id ?? '',
      productText: state.productText.trim(),
      personaRefId: '',
      personaText: '',
      goal: state.templateId,
      platform: '',
      params,
    },
    params,
    draftText: draftLines.join('\n'),
  }
}

export function describePosterRemake(state: PosterRemakeDraft, context?: StudioContext): VisualPageMeta {
  const references = refEntriesText(state.references, context)
  const productImageLabel = materialLabelOf(state.productImageRefId, context)
  const materialRefs = materialRefsOfIds(
    [
      ...state.references.map((entry) => (entry.kind === 'material' ? entry.materialId : undefined)),
      state.productImageRefId,
    ],
    context,
  )
  const ratioLabel = visualOptionLabel(REMAKE_RATIO_OPTIONS, state.params.ratio) || state.params.ratio
  const scopeLabel = visualOptionLabel(REMAKE_SCOPE_OPTIONS, state.params.scope) || state.params.scope
  const toneLabel = visualOptionLabel(REMAKE_TONE_OPTIONS, state.params.tone) || state.params.tone
  const params: Record<string, string> = {
    scope: state.params.scope,
    scopeLabel,
    ratio: state.params.ratio,
    ratioLabel,
    tone: state.params.tone,
    toneLabel,
    replaceText: state.replaceText.trim(),
    keepText: state.keepText.trim(),
    references,
    productImageRef: productImageLabel ? state.productImageRefId : '',
    productImageLabel,
    extra: state.params.extra.trim(),
  }
  const draftLines = [
    '【海报复刻 · 需求草稿】',
    `参考海报图：${references || '未选择参考图'}`,
    `产品图引用：${productImageLabel || '未引用'}`,
    `要替换的内容：${state.replaceText.trim() || '未填写'}`,
    `要保留的元素：${state.keepText.trim() || '未填写'}`,
    `尺寸：${ratioLabel}；替换范围：${scopeLabel}；色调：${toneLabel}`,
    ...(state.params.extra.trim() ? [`补充要求：${state.params.extra.trim()}`] : []),
    ...(state.aiPlan?.trim() ? [`已采用的文字方案：\n${state.aiPlan.trim()}`] : []),
    '参考图外发需在官方对话中由你授权确认；真实出图与附件以官方工具回执为准。',
  ]
  return {
    title: state.replaceText.trim().slice(0, 24) || '海报复刻草稿',
    summary: state.keepText.trim().slice(0, 40) || scopeLabel || '海报复刻草稿',
    goal: state.params.scope,
    goalLabel: scopeLabel || '未选择替换范围',
    platform: '',
    product: null,
    persona: null,
    materials: materialRefs,
    form: {
      topic: state.replaceText.trim(),
      productRefId: '',
      productText: '',
      personaRefId: '',
      personaText: '',
      goal: state.params.scope,
      platform: '',
      params,
    },
    params,
    draftText: draftLines.join('\n'),
  }
}

export function describeDetail(state: DetailDraft, context?: StudioContext): VisualPageMeta {
  const product = productRefOf(state.productRefId, context)
  const structureLabel = visualOptionLabel(DETAIL_STRUCTURES, state.structureId) || state.structureId
  const toneLabel = visualOptionLabel(DETAIL_TONE_OPTIONS, state.params.tone) || state.params.tone
  const screenSummary = state.screens.map((screen, index) => {
    const roleLabel = visualOptionLabel(DETAIL_ROLE_OPTIONS, screen.role) || screen.role
    return `第 ${index + 1} 屏（${roleLabel}）标题：${screen.title.trim() || '未填写'}；文案：${screen.copy.trim() || '未填写'}；${screen.needsImage ? '需要配图' : '不需要配图'}`
  }).join('\n')
  const params: Record<string, string> = {
    subject: productDescription(state, context),
    structure: state.structureId,
    structureLabel,
    tone: state.params.tone,
    toneLabel,
    screenCount: String(state.screens.length),
    screens: screenSummary,
    extra: state.params.extra.trim(),
  }
  const draftLines = [
    '【电商详情页 · 需求草稿】',
    `产品：${productDescription(state, context)}`,
    `详情结构：${structureLabel}`,
    `文案语气：${toneLabel}`,
    ...(state.params.extra.trim() ? [`补充要求：${state.params.extra.trim()}`] : []),
    `分屏提纲（共 ${state.screens.length} 屏）：`,
    ...(state.screens.length === 0 ? ['（暂无分屏）'] : [screenSummary]),
    ...(state.aiPlan?.trim() ? [`已采用的文字方案：\n${state.aiPlan.trim()}`] : []),
    '文字方案不代表整屏完成；真实出图与附件以官方工具回执为准，请在官方对话中确认。',
  ]
  return {
    title: state.productText.trim().slice(0, 40) || `${structureLabel || '电商详情页'}草稿`,
    summary: `${structureLabel || '详情结构'} · ${state.screens.length} 屏`,
    goal: state.structureId,
    goalLabel: structureLabel || '标准转化结构',
    platform: '',
    product,
    persona: null,
    materials: [],
    form: {
      topic: `详情页结构：${structureLabel}（${state.screens.length} 屏）`,
      productRefId: product?.id ?? '',
      productText: state.productText.trim(),
      personaRefId: '',
      personaText: '',
      goal: state.structureId,
      platform: '',
      params,
    },
    params,
    draftText: draftLines.join('\n'),
  }
}


export function buildVisualExecutionInput(
  pageId: VisualPageId,
  meta: VisualPageMeta,
  context?: StudioContext,
): VisualInput {
  return {
    pageId,
    actionId: `${pageId}:plan`,
    methodId: pageId,
    mode: 'generate',
    form: meta.form,
    product: meta.product,
    persona: meta.persona,
    ...(meta.materials.length > 0 ? { materials: meta.materials } : {}),
    goal: meta.goal,
    goalLabel: meta.goalLabel,
    platform: meta.platform,
    params: meta.params,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
  }
}

export function buildVisualRewriteInput(
  pageId: VisualPageId,
  meta: VisualPageMeta,
  context: StudioContext | undefined,
  target: { readonly key: string; readonly label: string },
  targetText: string,
): VisualInput {
  const base = buildVisualExecutionInput(pageId, meta, context)
  return {
    ...base,
    actionId: `${pageId}:rewrite`,
    mode: 'rewrite',
    targetItemId: target.key,
    targetText,
  }
}

export function buildVisualStudioHandoff(
  pageId: VisualPageId,
  meta: VisualPageMeta,
  context: StudioContext | undefined,
  scopeKey: string,
  revision: number,
): StudioHandoff {
  const info = VISUAL_METHOD_INFO[pageId]
  return {
    kind: 'no996-studio-handoff',
    pageId,
    ...info,
    mode: 'generate',
    title: `${info.methodLabel} · 需求草稿`,
    draftId: `studio:${scopeKey}`,
    version: revision,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
    selectedItemIds: ['visual-draft'],
    targetItemId: null,
    form: meta.form,
    items: [{ id: 'visual-draft', text: meta.draftText }],
    draftText: meta.draftText,
  }
}

/* -------------------------- candidate adoption -------------------------- */

export function candidateValue(candidates: readonly VisualCandidateField[], key: string): string {
  return candidates.find((field) => field.key === key)?.value.trim() ?? ''
}

export function applyProductImagesCandidates(
  prev: ProductImagesDraft,
  candidates: readonly VisualCandidateField[],
): ProductImagesDraft {
  const keepFeatures = candidateValue(candidates, 'keepFeatures').slice(0, MAX_KEEP)
  const extra = candidateValue(candidates, 'extra').slice(0, MAX_EXTRA)
  const plan = candidateValue(candidates, 'aiPlan').slice(0, MAX_PLAN)
  return {
    ...prev,
    ...(keepFeatures ? { keepFeatures } : {}),
    params: { ...prev.params, ...(extra ? { extra } : {}) },
    ...(plan ? { aiPlan: plan } : {}),
  }
}

export function applyPostersCandidates(
  prev: PostersDraft,
  candidates: readonly VisualCandidateField[],
): PostersDraft {
  const topic = candidateValue(candidates, 'topic').slice(0, MAX_TOPIC)
  const subtitle = candidateValue(candidates, 'subtitle').slice(0, MAX_SUBTITLE)
  const badge = candidateValue(candidates, 'badge').slice(0, MAX_BADGE)
  const plan = candidateValue(candidates, 'aiPlan').slice(0, MAX_PLAN)
  return {
    ...prev,
    ...(topic ? { topic } : {}),
    params: {
      ...prev.params,
      ...(subtitle ? { subtitle } : {}),
      ...(badge ? { badge } : {}),
    },
    ...(plan ? { aiPlan: plan } : {}),
  }
}

export function applyPosterRemakeCandidates(
  prev: PosterRemakeDraft,
  candidates: readonly VisualCandidateField[],
): PosterRemakeDraft {
  const replaceText = candidateValue(candidates, 'replaceText').slice(0, MAX_REPLACE)
  const keepText = candidateValue(candidates, 'keepText').slice(0, MAX_KEEP_TEXT)
  const extra = candidateValue(candidates, 'extra').slice(0, MAX_EXTRA)
  const plan = candidateValue(candidates, 'aiPlan').slice(0, MAX_PLAN)
  return {
    ...prev,
    ...(replaceText ? { replaceText } : {}),
    ...(keepText ? { keepText } : {}),
    params: { ...prev.params, ...(extra ? { extra } : {}) },
    ...(plan ? { aiPlan: plan } : {}),
  }
}

export function applyDetailCandidates(
  prev: DetailDraft,
  candidates: readonly VisualCandidateField[],
): DetailDraft {
  const plan = candidateValue(candidates, 'aiPlan').slice(0, MAX_PLAN)
  const hasScreenFields = candidates.some((field) => field.key.startsWith('screen:'))
  const screens = hasScreenFields
    ? prev.screens.map((screen, index) => {
      const title = candidateValue(candidates, `screen:${index}:title`).slice(0, MAX_SCREEN_TITLE)
      const copy = candidateValue(candidates, `screen:${index}:copy`).slice(0, MAX_SCREEN_COPY)
      return {
        ...screen,
        ...(title ? { title } : {}),
        ...(copy ? { copy } : {}),
      }
    })
    : prev.screens
  return {
    ...prev,
    ...(hasScreenFields ? { screens } : {}),
    ...(plan ? { aiPlan: plan } : {}),
  }
}

export function productImagesReferenceText(state: ProductImagesDraft): string {
  if (state.aiPlan?.trim()) return state.aiPlan.trim()
  return [
    state.productText.trim() ? `产品：${state.productText.trim()}` : '',
    state.keepFeatures.trim() ? `必须保留的特征：${state.keepFeatures.trim()}` : '',
    state.params.extra.trim() ? `补充要求：${state.params.extra.trim()}` : '',
  ].filter(Boolean).join('\n')
}

export function postersReferenceText(state: PostersDraft): string {
  if (state.aiPlan?.trim()) return state.aiPlan.trim()
  return [
    state.topic.trim() ? `主标题：${state.topic.trim()}` : '',
    state.params.subtitle.trim() ? `副标题：${state.params.subtitle.trim()}` : '',
    state.params.badge.trim() ? `角标：${state.params.badge.trim()}` : '',
    state.productText.trim() ? `产品 / 主体：${state.productText.trim()}` : '',
  ].filter(Boolean).join('\n')
}

export function posterRemakeReferenceText(state: PosterRemakeDraft): string {
  if (state.aiPlan?.trim()) return state.aiPlan.trim()
  return [
    state.replaceText.trim() ? `要替换的内容：${state.replaceText.trim()}` : '',
    state.keepText.trim() ? `要保留的元素：${state.keepText.trim()}` : '',
    state.params.extra.trim() ? `补充要求：${state.params.extra.trim()}` : '',
  ].filter(Boolean).join('\n')
}

export function detailReferenceText(state: DetailDraft): string {
  if (state.aiPlan?.trim()) return state.aiPlan.trim()
  return state.screens
    .map((screen, index) => {
      const title = screen.title.trim()
      const copy = screen.copy.trim()
      if (!title && !copy) return ''
      return `第 ${index + 1} 屏${title ? `：${title}` : ''}${copy ? `\n${copy}` : ''}`
    })
    .filter(Boolean)
    .join('\n\n')
}

export function appendSummarySuffix(summary: string, suffix?: string): string {
  const base = summary.trim()
  const extra = suffix?.trim()
  if (!extra) return base
  return base ? `${base} · ${extra}` : extra
}

export function adoptSummarySuffix(result: ExecResultState): string | undefined {
  if (result.lastMode !== 'rewrite') return undefined
  const label = candidateDisplayLabel(result.rewriteTargetLabel)
  return label ? `局部改写：${label}` : '局部改写'
}
