/**
 * 爆款文案的选项、别名解析与草稿纯逻辑。
 *
 * 页面保留执行、保存与视图交互；本模块不依赖 React 或 DOM。
 */
import type {
  StudioExecutionOutcome,
  StudioPageProps,
  StudioReference,
} from '../../types.ts'

export const PLATFORM_OPTIONS = [
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音口播' },
  { value: 'wechat', label: '公众号' },
  { value: 'moments', label: '朋友圈' },
  { value: 'general', label: '通用营销' },
] as const

export const STYLE_OPTIONS = [
  { value: 'conversion', label: '种草转化' },
  { value: 'tutorial', label: '干货教程' },
  { value: 'contrast', label: '痛点反差' },
  { value: 'story', label: '故事共鸣' },
] as const

export const GOAL_OPTIONS = [
  { value: 'conversion', label: '促进转化' },
  { value: 'engagement', label: '提升互动' },
  { value: 'education', label: '干货科普' },
  { value: 'trust', label: '建立信任' },
] as const

export const PLATFORM_ALIASES: Readonly<Record<string, string>> = {
  xiaohongshu: 'xiaohongshu',
  '小红书': 'xiaohongshu',
  douyin: 'douyin',
  '抖音': 'douyin',
  '抖音口播': 'douyin',
  wechat: 'wechat',
  '公众号': 'wechat',
  moments: 'moments',
  '朋友圈': 'moments',
  general: 'general',
  '通用': 'general',
  '通用营销': 'general',
}

export interface CopyDraft {
  readonly topic: string
  readonly sellingPoints: string
  readonly audience: string
  readonly extra: string
  readonly platform: string
  readonly style: string
  readonly productRefId: string
  readonly personaRefId: string
  readonly goal: string
  readonly output: string
}

export function resolvePlatform(raw: string | undefined): string {
  if (!raw) return 'xiaohongshu'
  return PLATFORM_ALIASES[raw.trim()] ?? PLATFORM_ALIASES[raw.trim().toLowerCase()] ?? 'xiaohongshu'
}

export function resolveStyle(raw: string | undefined): string {
  if (!raw) return 'conversion'
  const trimmed = raw.trim()
  return STYLE_OPTIONS.find((option) => option.value === trimmed || option.label === trimmed)?.value ?? 'conversion'
}

export function resolveGoal(raw: string | undefined): string {
  if (!raw) return 'conversion'
  const trimmed = raw.trim()
  return GOAL_OPTIONS.find((option) => option.value === trimmed || option.label === trimmed)?.value ?? 'conversion'
}

export function platformLabelOf(value: string): string {
  return PLATFORM_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export function styleLabelOf(value: string): string {
  return STYLE_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export function goalLabelOf(value: string): string {
  return GOAL_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export function validRefId(refs: readonly StudioReference[] | undefined, candidate: string | undefined): string {
  if (!candidate || !Array.isArray(refs)) return ''
  return refs.some((ref) => ref.id === candidate) ? candidate : ''
}

export function normalizeCopyDraft(raw: unknown): CopyDraft {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const text = (key: keyof CopyDraft, max: number): string =>
    typeof value[key] === 'string' ? (value[key] as string).slice(0, max) : ''
  return {
    topic: text('topic', 200),
    sellingPoints: text('sellingPoints', 2000),
    audience: text('audience', 300),
    extra: text('extra', 2000),
    platform: resolvePlatform(typeof value.platform === 'string' ? value.platform : undefined),
    style: resolveStyle(typeof value.style === 'string' ? value.style : undefined),
    productRefId: text('productRefId', 160),
    personaRefId: text('personaRefId', 160),
    goal: resolveGoal(typeof value.goal === 'string' ? value.goal : undefined),
    output: text('output', 80000),
  }
}

export function copyTitleOf(draft: CopyDraft): string {
  return draft.topic.trim() || `${platformLabelOf(draft.platform)} · ${styleLabelOf(draft.style)}`
}

export function copySummaryOf(draft: CopyDraft): string {
  const output = draft.output.trim()
  return `${platformLabelOf(draft.platform)} · ${styleLabelOf(draft.style)} · ${output ? `含 ${output.length} 字文案` : '尚无文案'}`
}

export function completedCopyOf(outcome: StudioExecutionOutcome): string {
  const fromItems = (outcome.items ?? [])
    .map((item) => (typeof item?.text === 'string' ? item.text.trim() : ''))
    .filter((text) => text.length > 0)
    .join('\n\n')
  const fromText = typeof outcome.text === 'string' ? outcome.text.trim() : ''
  return fromText || fromItems
}

export function scopeKeyOf(context: StudioPageProps['context']): string {
  return [context?.spaceId ?? '', context?.projectId ?? '', context?.projectName ?? ''].join('::')
}
