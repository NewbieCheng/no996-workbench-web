/**
 * Static options, page examples and draft shapes for the title studio.
 *
 * Display/business choices only: no React, host access, permissions or
 * persistence live here.
 */

export const PLATFORMS = ['小红书', '抖音', '公众号', 'B站'] as const
export type TitlePlatform = (typeof PLATFORMS)[number]

export const PAGE_VIEW_OPTIONS = [
  { value: 'work', label: '创作' },
  { value: 'history', label: '历史' },
] as const

export const PLATFORM_ALIASES: Readonly<Record<string, TitlePlatform>> = {
  xiaohongshu: '小红书',
  douyin: '抖音',
  wechat: '公众号',
  bilibili: 'B站',
  b站: 'B站',
  小红书: '小红书',
  抖音: '抖音',
  公众号: '公众号',
}

export const DEFAULT_TITLE_PLATFORM: TitlePlatform = '小红书'

/** 示例只用于启发本次输入；点击示例按钮才会写入表单。 */
export const EXAMPLES: ReadonlyArray<{ audience: string; topic: string; platform: TitlePlatform; tone: number }> = [
  { audience: '上班族', topic: '早八通勤穿搭', platform: '小红书', tone: 50 },
  { audience: '新手博主', topic: '短视频选题流程', platform: '抖音', tone: 65 },
  { audience: '职场新人', topic: '三个月减脂记录', platform: 'B站', tone: 40 },
]

export interface RelayStage {
  readonly id: string
  readonly order: number
  readonly roleName: string
  readonly roleTag: string
  readonly principle: string
}

/** 与 main 分支 `TITLES_STAGES` 对齐的角色说明数据；当前页面没有真实阶段回执时不渲染。 */
export const RELAY_STAGES: readonly RelayStage[] = [
  {
    id: 'understander',
    order: 1,
    roleName: '理解员',
    roleTag: 'AI',
    principle: '把用户的一句话拆成结构化要点，明确痛点与目标，统一后续角色输入边界。',
  },
  {
    id: 'formula',
    order: 2,
    roleName: '句式库',
    roleTag: '内置库',
    principle: '句式来自代码内置的可审计词表，不让模型凭空编造句式与历史表现。',
  },
  {
    id: 'retriever',
    order: 3,
    roleName: '取词员',
    roleTag: '检索',
    principle: '真实联网检索主题相关的公开资料，作为标题里数字与说法的唯一事实来源；检索不到就不编。',
  },
  {
    id: 'writer',
    order: 4,
    roleName: '写手',
    roleTag: 'AI',
    principle: '只用句式库里的句式与检索到的事实来写，严格执行平台字数上限。',
  },
  {
    id: 'hardcheck',
    order: 5,
    roleName: '硬校验',
    roleTag: '纯算法',
    principle: '字数、违禁词、绝对化用语、无依据数字由代码判定，不通过的直接进必改清单。',
  },
  {
    id: 'reviewer',
    order: 6,
    roleName: '评审',
    roleTag: '独立 AI',
    principle: '写评分离：评审是与写手独立的另一位专家，只看草稿与硬校验结果，不给自己打分。',
  },
  {
    id: 'editor',
    order: 7,
    roleName: '编辑',
    roleTag: 'AI 循环',
    principle: '只改被指出问题的标题，其余原样保留；改完回到评审重新打分，越改越好才继续，没起色就收手。',
  },
  {
    id: 'optimizer',
    order: 8,
    roleName: '选优',
    roleTag: '纯算法',
    principle: '由本机代码算 Pareto 前沿：结果确定、可复现，不花积分也不会被随机数影响。',
  },
]

export const TONE_STOPS = { min: 0, max: 100, step: 5 } as const

export const DEFAULT_COUNT_OPTIONS: readonly { readonly value: string; readonly label: string }[] = [
  { value: '3', label: '3 条' },
  { value: '5', label: '5 条' },
  { value: '8', label: '8 条' },
]

export interface ManualTitleItem {
  readonly id: string
  readonly text: string
  readonly origin?: 'manual' | 'ai'
  readonly favorite?: boolean
}

export interface TitlesDraft {
  readonly audience: string
  readonly topic: string
  readonly platform: TitlePlatform
  readonly toneIntensity: number
  readonly supplement: string
  readonly productRefId: string
  readonly personaRefId: string
  readonly goal: string
  readonly count: string
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
}
