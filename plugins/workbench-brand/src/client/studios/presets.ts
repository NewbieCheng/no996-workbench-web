/**
 * Shared professional-preset concept for content creation.
 *
 * Titles and Moments both belong to the same `content-creation` preset and
 * submit different business methods (`titles` vs `moments`). This module does
 * NOT claim any Skill is installed or executed: the real Skill id/version must
 * be resolved and recorded by the authorized adapter after the routing owner
 * verifies it (docs/rework/10-routing.md).
 */
import type { StudioChoiceOption, StudioMethodConfig, StudioSecondaryField } from './types.ts'

export const CONTENT_CREATION_PRESET = {
  id: 'content-creation',
  label: '内容创作',
  note: '标题与朋友圈共用同一专业预设概念；按业务方法区分，不在此声明或假定具体 Skill 已安装。',
} as const

const TITLES_SECONDARY: readonly StudioSecondaryField[] = [
  {
    key: 'count',
    label: '候选数量',
    kind: 'select',
    options: [
      { value: '3', label: '3 条' },
      { value: '5', label: '5 条' },
      { value: '8', label: '8 条' },
    ],
  },
  {
    key: 'tone',
    label: '语气',
    kind: 'select',
    options: [
      { value: 'natural', label: '自然' },
      { value: 'professional', label: '专业' },
      { value: 'warm', label: '亲切' },
      { value: 'sharp', label: '犀利' },
      { value: 'humor', label: '幽默' },
    ],
  },
  {
    key: 'constraints',
    label: '额外限制',
    kind: 'text',
    placeholder: '例如：每条不超过 20 字，避免夸张词',
    maxLength: 200,
  },
]

const MOMENTS_SECONDARY: readonly StudioSecondaryField[] = [
  {
    key: 'style',
    label: '风格',
    kind: 'select',
    options: [
      { value: 'daily', label: '日常' },
      { value: 'professional', label: '专业' },
      { value: 'casual', label: '轻松' },
      { value: 'restrained', label: '克制' },
    ],
  },
  {
    key: 'length',
    label: '篇幅',
    kind: 'select',
    options: [
      { value: 'short', label: '短' },
      { value: 'medium', label: '中' },
      { value: 'long', label: '长' },
    ],
  },
  {
    key: 'schedule',
    label: '计划发布节奏（仅文字计划）',
    kind: 'text',
    placeholder: '例如：周四晚 8 点发一条，周末补一条；不会自动排期或发布',
    hint: '只是写给自己看的计划文字，不会创建定时任务、不会发布。',
    maxLength: 120,
  },
]

const TITLES_GOALS: readonly StudioChoiceOption[] = [
  { value: 'general', label: '通用' },
  { value: 'click', label: '吸引点击' },
  { value: 'engage', label: '提升互动' },
  { value: 'trust', label: '建立信任' },
  { value: 'convert', label: '促进转化' },
]

const MOMENTS_GOALS: readonly StudioChoiceOption[] = [
  { value: 'daily', label: '日常分享' },
  { value: 'trust', label: '建立信任' },
  { value: 'launch', label: '新品预热' },
  { value: 'engage', label: '互动种草' },
  { value: 'event', label: '活动通知' },
]

const TITLES_PLATFORMS: readonly StudioChoiceOption[] = [
  { value: '', label: '不指定平台' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音' },
  { value: 'wechat', label: '公众号' },
  { value: 'moments', label: '朋友圈' },
  { value: 'general', label: '通用场景' },
]

export const STUDIO_METHODS: Readonly<Record<'titles' | 'moments', StudioMethodConfig>> = {
  titles: {
    pageId: 'titles',
    presetId: CONTENT_CREATION_PRESET.id,
    methodId: 'titles',
    methodLabel: '爆款标题',
    topicLabel: '主题与背景',
    topicPlaceholder: '例如：春季新茶上市，想突出回甘和适合办公室冲泡',
    topicHint: '写清产品、场景或想表达的卖点；这是唯一必填项。',
    topicMaxLength: 2000,
    productLabel: '产品',
    personaLabel: '人设',
    goalLabel: '写作目标',
    goals: TITLES_GOALS,
    defaultGoal: 'general',
    platformLabel: '目标平台（可选）',
    platformOptions: TITLES_PLATFORMS,
    secondarySummary: '数量、语气、额外限制',
    secondaryFields: TITLES_SECONDARY,
    defaultParams: { count: '5', tone: 'natural', constraints: '' },
    generateLabel: '生成标题',
    itemPlaceholder: '在这里写下或修改一条标题草稿',
    itemRows: 2,
    addHeading: '写一条自己的标题草稿',
    addLabel: '添加到草稿',
    addPlaceholder: '例如：手写的候选标题',
    emptyHint:
      '还没有草稿。你可以在下方手写一条标题草稿，或使用左侧操作；手写内容仅保存在本页内存，刷新后丢失。',
    draftNoun: '标题',
    supportsRewrite: false,
    itemMaxLength: 300,
  },
  moments: {
    pageId: 'moments',
    presetId: CONTENT_CREATION_PRESET.id,
    methodId: 'moments',
    methodLabel: '朋友圈运营',
    topicLabel: '今天想说什么',
    topicPlaceholder: '例如：新茶到店，想分享一个适合下午三点喝茶的小场景',
    topicHint: '写清这条朋友圈想表达的主题或场景；这是唯一必填项。',
    topicMaxLength: 2000,
    productLabel: '产品或活动',
    personaLabel: '人设或口吻',
    goalLabel: '发圈目标',
    goals: MOMENTS_GOALS,
    defaultGoal: 'daily',
    secondarySummary: '风格、篇幅、计划节奏',
    secondaryFields: MOMENTS_SECONDARY,
    defaultParams: { style: 'daily', length: 'medium', schedule: '' },
    generateLabel: '生成朋友圈草稿',
    itemPlaceholder: '在这里写下或修改一条朋友圈正文',
    itemRows: 4,
    addHeading: '写一条自己的朋友圈草稿',
    addLabel: '添加到草稿',
    addPlaceholder: '例如：手写的一段朋友圈正文',
    emptyHint:
      '还没有草稿。你可以在下方手写一段朋友圈正文，或使用左侧操作；手写内容仅保存在本页内存，刷新后丢失。',
    draftNoun: '朋友圈草稿',
    supportsRewrite: true,
    itemMaxLength: 2000,
  },
}

export function getStudioMethodConfig(pageId: 'titles' | 'moments'): StudioMethodConfig {
  return STUDIO_METHODS[pageId]
}

/** Human-readable label of a secondary parameter value; never leaks raw ids. */
export function secondaryOptionLabel(config: StudioMethodConfig, key: string, value: string): string {
  if (key === 'tone' || key === 'style' || key === 'length' || key === 'count') {
    const field = config.secondaryFields.find((item) => item.key === key)
    const found = field?.options?.find((option) => option.value === value)
    if (found) return found.label
  }
  const field = config.secondaryFields.find((item) => item.key === key)
  const found = field?.options?.find((option) => option.value === value)
  return found ? found.label : value
}
