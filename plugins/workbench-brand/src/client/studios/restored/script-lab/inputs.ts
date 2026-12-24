/**
 * 视频脚本 / 直播脚本的执行输入构建（纯函数，不依赖 React 或 DOM）。
 *
 * 统一把表单配置、草稿、引用与预填转换为官方 StudioExecutionInput；
 * 局部改写额外附带目标段落信息。
 */
import type { StudioExecutionInput, StudioPageProps, StudioReference } from '../../types.ts'
import { durationLabelOf, resolveStructures, scriptRefDisplay, strengthText } from './model.ts'
import type {
  RestoredLiveProduct,
  RestoredLiveSegment,
  RestoredVideoSegment,
  ScriptDraftConfig,
} from './types.ts'
import { videoLengthModeOf } from './model.ts'

export type ScriptTaskMode = 'generate' | 'rewrite'

export interface VideoInputArgs {
  readonly context: StudioPageProps['context']
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredVideoSegment[]
  readonly material: string
  readonly purposeAuto: boolean
  readonly breakdownMode?: boolean
  readonly personaOn: boolean
  readonly productRef: StudioReference | null
  readonly personaRef: StudioReference | null
  readonly taskMode: ScriptTaskMode
  readonly target?: RestoredVideoSegment
}

export type VideoScriptInput = StudioExecutionInput & { readonly actionId: string }

export function buildVideoInput({
  context, config, segments, material, purposeAuto, breakdownMode = false,
  personaOn, productRef, personaRef, taskMode, target,
}: VideoInputArgs): VideoScriptInput {
  const prefill = context?.prefill
  const lengthMode = videoLengthModeOf(config.durationSec)
  const effectiveGoal = breakdownMode ? '参考拆解' : purposeAuto ? '自动判断' : config.goal
  const effectiveStructureId = breakdownMode ? 'breakdown' : purposeAuto ? 'auto' : config.structureId
  const topicText = config.product.trim()
    || material.trim().split('\n').find((line) => line.trim())?.trim().slice(0, 200)
    || config.refCompetitor.trim().slice(0, 200)
  const materialIntro = [config.intro.trim(), material.trim()].filter(Boolean).join('\n\n')
  const params: Record<string, string> = {
    structureNames: breakdownMode
      ? '参考稿拆解（开头 → 转折 → 结尾）'
      : purposeAuto
        ? '由技能根据素材自动判断叙事结构'
        : resolveStructures('video', config.goal).find(item => item.id === config.structureId)?.segments.map(s => s.name).join(' → ') ?? '',
    durationSec: String(config.durationSec),
    durationLabel: breakdownMode ? '拆解参考稿' : lengthMode === 'auto' ? '按素材决定' : durationLabelOf('video', config.durationSec),
    goal: effectiveGoal,
    platform: config.platform,
    structureId: effectiveStructureId,
    customStructure: config.customStructure.trim(),
    intro: materialIntro.slice(0, 6000),
    audience: config.audience.trim(),
    sellingPoints: config.sellingPoints.trim(),
    pain: config.pain.trim(),
    strength: String(config.strength),
    strengthLabel: strengthText(config.strength),
    mustWords: config.mustWords.trim(),
    bannedWords: config.bannedWords.trim(),
    refGood: config.refGood.trim(),
    refCompetitor: config.refCompetitor.trim(),
    offer: config.offer.trim(),
    interactionNodes: String(config.interactionNodes),
    personaOn: String(personaOn),
    currentSegments: segments
      .map((seg, index) => `${index + 1}. ${seg.name.trim() || '未命名分镜'}：${seg.spoken.trim()}`)
      .join('\n')
      .slice(0, 6000),
    ...(target ? {
      targetName: target.name,
      targetPurpose: target.purpose,
      targetVisual: target.visual,
    } : {}),
  }
  const productText = scriptRefDisplay(productRef) || (prefill?.productText ?? '').trim() || config.product.trim()
  const personaText = personaOn ? (scriptRefDisplay(personaRef) || (prefill?.personaText ?? '').trim()) : ''
  const form = {
    topic: topicText,
    productRefId: productRef?.id ?? '',
    productText,
    personaRefId: personaOn ? (personaRef?.id ?? '') : '',
    personaText,
    goal: effectiveGoal,
    platform: config.platform,
    params,
  }
  const base: VideoScriptInput = {
    pageId: 'video-script',
    actionId: `video-script:${taskMode}`,
    methodId: 'video-script',
    mode: taskMode,
    form,
    product: productRef,
    persona: personaOn ? personaRef : null,
    goal: effectiveGoal,
    goalLabel: effectiveGoal,
    platform: config.platform,
    params,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
  }
  if (taskMode === 'rewrite' && target) {
    return { ...base, targetItemId: target.id, targetText: target.spoken.trim() }
  }
  return base
}

export interface LiveInputArgs {
  readonly context: StudioPageProps['context']
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredLiveSegment[]
  readonly products: readonly RestoredLiveProduct[]
  readonly personaOn: boolean
  readonly productRef: StudioReference | null
  readonly personaRef: StudioReference | null
  readonly taskMode: ScriptTaskMode
  readonly target?: RestoredLiveSegment
}

export type LiveScriptInput = StudioExecutionInput & { readonly actionId: string }

export function buildLiveInput({
  context, config, segments, products, personaOn, productRef, personaRef, taskMode, target,
}: LiveInputArgs): LiveScriptInput {
  const prefill = context?.prefill
  const params: Record<string, string> = {
    structureNames: resolveStructures('live', config.goal).find(item => item.id === config.structureId)?.segments.map(s => s.name).join(' → ') ?? '',
    durationSec: String(config.durationSec),
    durationLabel: durationLabelOf('live', config.durationSec),
    goal: config.goal,
    platform: config.platform,
    structureId: config.structureId,
    customStructure: config.customStructure.trim(),
    intro: config.intro.trim(),
    audience: config.audience.trim(),
    sellingPoints: config.sellingPoints.trim(),
    pain: config.pain.trim(),
    strength: String(config.strength),
    strengthLabel: strengthText(config.strength),
    mustWords: config.mustWords.trim(),
    bannedWords: config.bannedWords.trim(),
    refGood: config.refGood.trim(),
    refCompetitor: config.refCompetitor.trim(),
    offer: config.offer.trim(),
    interactionNodes: String(config.interactionNodes),
    products: products
      .filter((item) => item.name.trim() || item.note.trim())
      .map((item, index) => `${index + 1}. ${item.name.trim() || '未命名商品'}${item.note.trim() ? ` — ${item.note.trim()}` : ''}`)
      .join('；')
      .slice(0, 4000),
    personaOn: String(personaOn),
    currentSegments: segments
      .map((seg, index) => `${index + 1}. ${seg.name.trim() || '未命名环节'}：${seg.spoken.trim()}`)
      .join('\n')
      .slice(0, 6000),
    ...(target ? {
      targetName: target.name,
      targetPurpose: target.purpose,
      targetAction: target.action,
    } : {}),
  }
  const productText = scriptRefDisplay(productRef) || (prefill?.productText ?? '').trim() || config.product.trim()
  const personaText = personaOn ? (scriptRefDisplay(personaRef) || (prefill?.personaText ?? '').trim()) : ''
  const form = {
    topic: config.product.trim(),
    productRefId: productRef?.id ?? '',
    productText,
    personaRefId: personaOn ? (personaRef?.id ?? '') : '',
    personaText,
    goal: config.goal,
    platform: config.platform,
    params,
  }
  const base: LiveScriptInput = {
    pageId: 'live-script',
    actionId: `live-script:${taskMode}`,
    methodId: 'live-script',
    mode: taskMode,
    form,
    product: productRef,
    persona: personaOn ? personaRef : null,
    goal: config.goal,
    goalLabel: config.goal,
    platform: config.platform,
    params,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
  }
  if (taskMode === 'rewrite' && target) {
    return { ...base, targetItemId: target.id, targetText: target.spoken.trim() }
  }
  return base
}
