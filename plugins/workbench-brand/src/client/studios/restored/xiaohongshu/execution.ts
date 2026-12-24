/**
 * Xiaohongshu action binding and pure execution-input assembly.
 *
 * All inputs go through the existing studio-action bridge; this module never
 * calls a model, network or storage directly.
 */
import type {
  StudioContext,
  StudioExecutionInput,
  StudioReference,
} from '../../types.ts'
import { studioBinding } from '../../studio-action.ts'
import { XHS_STRUCTURE_OPTIONS, type XhsRunTask } from './options.ts'
import { xhsImagePrompt, type XhsExtendedState, type XhsImagePage } from './pages.ts'

export function xhsBinding(task: XhsRunTask | 'image') {
  try { return { ready: true, label: studioBinding(`xiaohongshu:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

export interface XhsExecutionInputOptions {
  readonly state: XhsExtendedState
  readonly selectedProduct: StudioReference | null
  readonly selectedPersona: StudioReference | null
  readonly selectedMaterials: readonly StudioReference[]
  readonly context?: StudioContext
  readonly task: XhsRunTask
  readonly targetText?: string
  readonly imagePage?: {
    readonly index: number
    readonly page: XhsImagePage
    readonly totalPages?: number
  }
}

export function buildXhsExecutionInput(options: XhsExecutionInputOptions): StudioExecutionInput {
  const {
    state, selectedProduct, selectedPersona, selectedMaterials, context, task,
    targetText = '', imagePage,
  } = options
  const taskMode = task === 'rewrite' ? 'rewrite' : 'generate'
  const platform = '小红书'
  const goal = state.goal.trim()
  const expressionStyle = XHS_STRUCTURE_OPTIONS.find((option) => option.value === state.structure)?.expressionStyle ?? null
  const productDisplay = selectedProduct
    ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`
    : ''
  const personaDisplay = selectedPersona
    ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`
    : ''
  const productText = [productDisplay, state.productText.trim()].filter(Boolean).join('；')
  const personaText = [personaDisplay, state.personaText.trim()].filter(Boolean).join('；')
  const structureRequirement = state.structure
    ? `笔记结构：${state.structure}（请按此结构组织封面与内页）`
    : '笔记结构：自动匹配（请按主题自动选择问题痛点、清单干货、经验复盘、对比避坑或案例拆解结构）'
  const params: Record<string, string> = {
    contentMode: 'image_text',
    audience: state.audience.trim(),
    expressionStyle: expressionStyle ?? state.expressionStyle,
    length: state.length,
    voiceTone: state.voiceTone,
    creativeRequirements: [structureRequirement, state.creativeRequirements.trim()].filter(Boolean).join('\n'),
    referenceText: state.referenceText.trim(),
    autoTags: String(state.autoTags),
    hardCheck: String(state.hardCheck),
    extraParams: state.extraParams.trim(),
    materialText: state.materialText.trim(),
    summary: state.summary.trim(),
    tags: state.tags.join(','),
  }
  if (task === 'outline' || task === 'rewrite') params.title = state.title.trim()
  if (task === 'outline') {
    params.imageCount = String(state.imageCount)
    params.content = state.referenceText.trim()
  }
  if (task === 'image' && imagePage) {
    const totalPages = imagePage.totalPages ?? state.pages.length
    params.pageIndex = String(imagePage.index)
    params.pageRole = imagePage.page.role
    params.caption = imagePage.page.caption.trim()
    params.imagePrompt = xhsImagePrompt(
      imagePage.page,
      imagePage.index,
      totalPages,
      state.topic,
      state.title,
      productText,
    )
    params.structure = state.structure || '自动匹配'
  }
  const topicForTask = task === 'outline'
    ? state.topic.trim() || state.referenceText.trim().slice(0, 200)
    : task === 'image'
      ? state.topic.trim() || state.title.trim()
      : state.topic.trim()
  const form = {
    topic: topicForTask,
    productRefId: selectedProduct?.id ?? '',
    productText,
    personaRefId: selectedPersona?.id ?? '',
    personaText,
    goal,
    platform,
    params,
  }
  const base: StudioExecutionInput = {
    pageId: 'xiaohongshu',
    actionId: `xiaohongshu:${task}`,
    methodId: 'xiaohongshu',
    mode: taskMode,
    form,
    product: selectedProduct,
    persona: selectedPersona,
    ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
    goal,
    goalLabel: goal,
    platform,
    params,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
  }
  if (task === 'rewrite') return { ...base, targetItemId: 'content', targetText }
  return base
}
