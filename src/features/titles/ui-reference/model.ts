/**
 * U8 多平台标题 · UI 参考模型（纯函数、仅当前页面内存）。
 *
 * - 标题示例、句式模板来自补丁 06 的虚构样例；全部是页面演示数据；
 * - 不调用旧 titles Agent、旧任务队列、旧服务、网络或持久存储；
 * - 生成、复制、导出、历史都只改变当前组件的本地状态。
 */

import { createPreviewNotice, type UiPreviewNotice } from '../../../local/ui-reference/index.ts'

/* -------------------------------------------------------------------------- */
/* 平台与常量                                                                   */
/* -------------------------------------------------------------------------- */

export type TargetPlatform = '抖音' | '小红书' | '公众号' | 'B站' | '视频号' | '知乎'

/** 页面平台下拉可选项（对齐补丁 06：把「B站」换成「视频号」）。 */
export const PLATFORM_OPTIONS: readonly TargetPlatform[] = ['小红书', '抖音', '公众号', '视频号']

export const PLATFORM_LIMITS: Record<TargetPlatform, number> = {
  抖音: 30,
  小红书: 20,
  公众号: 32,
  B站: 40,
  视频号: 30,
  知乎: 40,
}

export function maxCharsOf(platform: TargetPlatform): number {
  return PLATFORM_LIMITS[platform] ?? PLATFORM_LIMITS['小红书']
}

export const TITLE_TEMPLATE_GROUPS = ['全部', '提问', '避坑', '实用', '反差'] as const
export type TitleTemplateGroup = (typeof TITLE_TEMPLATE_GROUPS)[number]

export const TITLE_STAGES = [
  {
    id: 'understander',
    roleName: '理解员',
    roleTag: 'AI',
    principle: '把用户的一句话拆成结构化要点，明确痛点与目标，统一后续角色输入边界。',
  },
  {
    id: 'formula',
    roleName: '句式库',
    roleTag: '内置库',
    principle: '句式来自代码内置的可审计词表，不让模型凭空编造句式与历史表现。',
  },
  {
    id: 'retriever',
    roleName: '取词员',
    roleTag: '检索',
    principle: '真实联网检索主题相关的公开资料，作为标题里数字与说法的唯一事实来源；检索不到就不编。',
  },
  {
    id: 'writer',
    roleName: '写手',
    roleTag: 'AI',
    principle: '只用句式库里的句式与检索到的事实来写，严格执行平台字数上限。',
  },
  {
    id: 'hardcheck',
    roleName: '硬校验',
    roleTag: '纯算法',
    principle: '字数、违禁词、绝对化用语、无依据数字由代码判定，不通过的直接进必改清单。',
  },
  {
    id: 'reviewer',
    roleName: '评审',
    roleTag: '独立 AI',
    principle: '写评分离：评审是与写手独立的另一位专家，只看草稿与硬校验结果。',
  },
  {
    id: 'editor',
    roleName: '编辑',
    roleTag: 'AI 循环',
    principle: '只改被指出问题的标题，其余原样保留；越改越好才继续，没起色就收手。',
  },
  {
    id: 'optimizer',
    roleName: '选优',
    roleTag: '纯算法',
    principle: '由本机代码算 Pareto 前沿：结果确定、可复现。',
  },
] as const

/** 补丁 04 的 AI超级助理第 1 题正文；补丁 06 将它作为示例主题的「产品背景」。 */
export const AI_ASSISTANT_USAGE =
  '目前主打内容创作，面向企业老板、创业者、个人 IP 创作者和业务负责人。客户用自己的个人经历、产品资料、客户常见问题和过往作品建立资料库。以写朋友圈为例，提供当天的素材和想传达的观点，让助理参考本人语气和产品信息写出初稿。客户核对事实、修改措辞，把改稿和原因整理成下一次写作的参考。客户经营、销售跟进和经营分析列入后续规划，不在本次交付范围内。'

/* -------------------------------------------------------------------------- */
/* 补丁 06：标题示例与句式模板                                                   */
/* -------------------------------------------------------------------------- */

export const titleExamples: Array<{
  audience: string
  topic: string
  platform: TargetPlatform
  tone: number
  focus: string
  titles: Record<string, string>
}> = [
  {
    audience: '企业老板',
    topic: 'AI超级助理',
    platform: '小红书',
    tone: 50,
    focus:
      '从企业老板的角度，讲清本地部署后怎样用自己的业务资料做内容，以及如何独立修改和更新资料。',
    titles: {
      T01: '老板用AI超级助理，先教它什么？',
      T02: '教AI写产品，别只给它一份说明书',
      T03: '给老板的AI超级助理资料清单',
      T04: 'AI装好了，为什么还不懂你的生意？',
      T05: '为什么AI每次都要你重讲一遍业务？',
      T06: '拿一份产品资料，教AI写出第一条朋友圈',
      T07: '同一款产品，给AI看改稿前后有何不同？',
      T08: 'AI总写错卖点？先查它用的哪版资料',
      T09: '老板最想交给AI写的，是哪类内容？',
      T10: 'AI超级助理装在本地，还要付哪些钱？',
      T11: '给AI看客户案例前，先隐去哪些信息？',
      T12: 'AI写初稿，哪些话还得老板自己定？',
    },
  },
  {
    audience: '个人IP',
    topic: 'AI写朋友圈',
    platform: '公众号',
    tone: 45,
    focus:
      '用AI超级助理写朋友圈。围绕过往作品、当天的真实素材和逐次改稿，讲如何让文案更像本人。',
    titles: {
      T01: '想让AI写得像你，先给它看哪条朋友圈？',
      T02: '用AI写朋友圈，别让它替你编经历',
      T03: '让AI学你的口吻，先备好这些素材',
      T04: '提示词写得越长，朋友圈就越像你吗？',
      T05: '为什么AI一写朋友圈就像在发广告？',
      T06: '把当天的工作记录写成一条朋友圈',
      T07: '同一段经历，AI初稿和我的改稿差在哪？',
      T08: '改完AI写的朋友圈，记得告诉它原因',
      T09: '你会删掉AI文案里的哪句开场白？',
      T10: '朋友圈没有新素材，能给AI看什么？',
      T11: '写客户故事，哪些细节不能让AI补？',
      T12: '朋友圈哪段让AI写，哪句自己留着写？',
    },
  },
  {
    audience: '大健康创业者',
    topic: '短视频选题',
    platform: '抖音',
    tone: 55,
    focus:
      '从私域运营经验出发，用AI超级助理把脱敏后的客户常见问题整理成短视频选题。不要编造客户反馈或做功效承诺。',
    titles: {
      T01: '大健康老板，第一条视频拍什么？',
      T02: '做大健康选题，别把卖点当成客户问题',
      T03: '做大健康短视频，先整理这份客户问题清单',
      T04: '找选题，先翻评论区还是先看热榜？',
      T05: '产品讲得很细，为什么客户还是听不懂？',
      T06: '让AI把客户常问的问题拆成短视频选题',
      T07: '同一个卖点，老板和客户会怎么问？',
      T08: 'AI给的选题，客户真的问过吗？',
      T09: '客户买之前最常问你哪句话？',
      T10: '用AI找选题，要给它哪些产品资料？',
      T11: '大健康视频标题，别把个例写成承诺',
      T12: '一个客户问题，拍一条还是拆成系列？',
    },
  },
]

export const titleTemplates: ReadonlyArray<{
  id: string
  group: Exclude<TitleTemplateGroup, '全部'>
  name: string
  pattern: string
}> = [
  { id: 'T01', group: '提问', name: '从哪开始', pattern: '{主题}，{人群}从哪入手？' },
  { id: 'T02', group: '避坑', name: '新手误区', pattern: '{主题}，新手容易踩哪些坑？' },
  { id: 'T03', group: '实用', name: '人群清单', pattern: '给{人群}的{主题}入门清单' },
  { id: 'T04', group: '反差', name: '换个角度', pattern: '{主题}，越复杂越好吗？' },
  { id: 'T05', group: '提问', name: '追问原因', pattern: '为什么{主题}总让人犯难？' },
  { id: 'T06', group: '实用', name: '分步上手', pattern: '{主题}，跟着这几步试一次' },
  { id: 'T07', group: '反差', name: '预期对比', pattern: '想象中的{主题}，和实际差在哪？' },
  { id: 'T08', group: '避坑', name: '容易忽略', pattern: '{主题}，你漏了哪一步？' },
  { id: 'T09', group: '提问', name: '读者代入', pattern: '聊聊{主题}，你最在意什么？' },
  { id: 'T10', group: '实用', name: '新手问答', pattern: '{主题}入门，先弄懂这几个问题' },
  { id: 'T11', group: '避坑', name: '提前提醒', pattern: '关于{主题}，给{人群}提个醒' },
  { id: 'T12', group: '反差', name: '取舍对比', pattern: '{主题}，哪些要做，哪些可以省？' },
]

export function findTitleExample(topic: string, audience: string) {
  return titleExamples.find(
    (item) => item.topic === topic.trim() && item.audience === audience.trim(),
  )
}

export function previewTitle(pattern: string, topic: string, audience: string): string {
  return pattern.replace(/\{主题\}|\{人群\}/g, (key) =>
    key === '{主题}' ? topic.trim() || '【主题】' : audience.trim() || '【人群】',
  )
}

export function templatesFor(topic: string, audience: string) {
  const example = findTitleExample(topic, audience)
  if (!example) return titleTemplates
  return titleTemplates.map((item) => ({ ...item, pattern: example.titles[item.id] ?? item.pattern }))
}

export function visibleTemplates(topic: string, audience: string, group: TitleTemplateGroup) {
  const all = templatesFor(topic, audience)
  return group === '全部' ? all : all.filter((item) => item.group === group)
}

export function exampleDrafts(topic: string, audience: string, selected?: string) {
  if (!findTitleExample(topic, audience)) return undefined
  const templates = templatesFor(topic, audience)
  const choice = templates.find((item) => item.id === selected) ?? templates[7]
  const rest = templates.filter((item) => item !== choice)
  return [rest[0], choice, ...rest.slice(1, 5)]
}

export function productContextFor(topic: string, audience: string, enabled = true): string | undefined {
  const example = findTitleExample(topic, audience)
  if (!example || !enabled) return undefined
  return ['AI超级助理 · 内容创作', example.focus, AI_ASSISTANT_USAGE].filter(Boolean).join('\n')
}

export const SAMPLE_MATERIALS: ReadonlyArray<{ id: string; label: string; note: string }> = [
  { id: 'material-case', label: '客户案例摘录（示例）.md', note: '已脱敏 · 3 条' },
  { id: 'material-draft', label: '历史改稿对照（示例）.txt', note: 'AI 初稿 + 本人改稿' },
  { id: 'material-voice', label: '本人口吻说明（示例）.md', note: '语气与表达边界' },
]

/* -------------------------------------------------------------------------- */
/* 生成结果的数据结构（仅本页示例）                                              */
/* -------------------------------------------------------------------------- */

export interface UserInputSpec {
  audience: string
  topic: string
  platform: TargetPlatform
  toneIntensity: number
  supplement?: string
  templateId?: string
  productContext?: string
  materialIds?: string[]
}

export interface StructuredRequirement {
  theme: string
  audience: string
  painPoints: string
  goal: string
  platform: TargetPlatform
  toneIntensity: number
}

export interface VocabularyFormulaItem {
  id: string
  formulaName: string
  sourceTag: string
  templateWords: string
  applicablePlatforms: TargetPlatform[]
}

export interface TitleRound {
  round: number
  title: string
  ctr: number
  credibility: number
  score: number
  issue?: string
  improvement?: string
}

export interface TitleCandidate {
  id: number
  formulaName: string
  sourceTag: string
  title: string
  charCount: number
  maxCharCount: number
  ctr: number
  credibility: number
  score: number
  isParetoOptimal: boolean
  isRecommended: boolean
  rank: number
  rounds: TitleRound[]
}

export interface TitleReviewItem {
  id: number
  ctr: number
  credibility: number
  issue: string
  improvement: string
  mustFix: boolean
}

export interface TitleRoundSummary {
  round: number
  averageScore: number
  averageCtr: number
  averageCredibility: number
  mustFixCount: number
  hardCheckPass: boolean
}

export interface TitleReview {
  items: TitleReviewItem[]
  rounds: TitleRoundSummary[]
}

export interface HardCheckHit {
  segmentId?: number
  label: string
  detail: string
}

export interface HardCheckSummary {
  pass: boolean
  hits: HardCheckHit[]
  charCount: number
}

export interface TitleGeneratePayload {
  input: UserInputSpec
  requirement: StructuredRequirement
  formulas: VocabularyFormulaItem[]
  evidence: string[]
  candidates: TitleCandidate[]
  hardCheck: HardCheckSummary
  review: TitleReview
  run: null
  usedMock: boolean
  fallback?: boolean
}

/* -------------------------------------------------------------------------- */
/* 生成示例结果（确定性，不含时间 / 随机数）                                      */
/* -------------------------------------------------------------------------- */

const GENERIC_DRAFTS: Array<{ id: string; name: string; group: Exclude<TitleTemplateGroup, '全部'> }> = [
  { id: '#A07', name: '实用清单', group: '实用' },
  { id: '#B12', name: '避坑提醒', group: '避坑' },
  { id: '#C03', name: '人群指定', group: '实用' },
  { id: '#D15', name: '反差观点', group: '反差' },
  { id: '#E09', name: '追问原因', group: '提问' },
  { id: '#F21', name: '行动清单', group: '实用' },
]

interface DraftCard {
  id: string
  name: string
  group: Exclude<TitleTemplateGroup, '全部'>
  pattern: string
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

function toneShift(toneIntensity: number): number {
  return toneIntensity >= 67 ? 2 : toneIntensity < 34 ? -2 : 0
}

export function buildSamplePayload(input: UserInputSpec): TitleGeneratePayload {
  const audience = input.audience.trim() || '目标读者'
  const topic = input.topic.trim() || '未命名主题'
  const platform = input.platform
  const toneIntensity = clamp(input.toneIntensity, 0, 100)
  const example = findTitleExample(topic, audience)
  const shift = toneShift(toneIntensity)
  const maxCharCount = maxCharsOf(platform)

  let drafts: DraftCard[]
  if (example) {
    const picked = exampleDrafts(topic, audience, input.templateId) ?? []
    drafts = picked.map((item) => ({
      id: item.id,
      name: item.name,
      group: item.group,
      pattern: item.pattern,
    }))
  } else {
    const titles = [
      `${topic}实用指南：先把这几条理清`,
      `大多数人做${topic}都忽视了这一步`,
      `写给${audience}的${topic}参考建议`,
      `别再盲目做${topic}了，多数人想反了`,
      `为什么你的${topic}总是没起色？`,
      `${topic}落地清单：照抄就行，建议留存`,
    ]
    drafts = GENERIC_DRAFTS.map((draft, index) => ({
      ...draft,
      pattern: titles[index] ?? '',
    }))
    const choice = titleTemplates.find((item) => item.id === input.templateId)
    if (choice && drafts[1]) {
      drafts = drafts.map((draft, index) =>
        index === 1
          ? { id: choice.id, name: choice.name, group: choice.group, pattern: choice.pattern }
          : draft,
      )
    }
  }

  const baseScores = [88, 85, 82, 79, 76, 73]
  const baseCtr = [9.2, 8.8, 8.4, 8.0, 7.6, 7.2]
  const baseCredibility = [86, 88, 82, 84, 78, 80]
  const paretoIndexes = new Set([0, 1, 3])

  const candidates: TitleCandidate[] = drafts.slice(0, 6).map((draft, index) => {
    const title = example
      ? draft.pattern
      : index === 1 && input.templateId
        ? previewTitle(draft.pattern, topic, audience)
        : draft.pattern
    const score = clamp((baseScores[index] ?? 72) + shift, 40, 98)
    const ctr = round1((baseCtr[index] ?? 7) + shift * 0.2)
    const credibility = clamp(baseCredibility[index] ?? 80, 0, 100)
    const charCount = title.length
    const finalRound: TitleRound = {
      round: index === 0 ? 3 : 1,
      title,
      ctr,
      credibility,
      score,
    }
    const rounds: TitleRound[] =
      index === 0
        ? [
            {
              round: 1,
              title: `${topic}怎么做才对：给${audience}的参考`,
              ctr: round1(ctr - 2.6),
              credibility: clamp(credibility - 8, 40, 100),
              score: clamp(score - 20, 30, 99),
              issue: '初稿结尾缺少明确的下一步动作，读者看完不知道要做什么。',
              improvement: '在结尾加一句具体、可执行的引导。',
            },
            {
              round: 2,
              title,
              ctr: round1(ctr - 0.7),
              credibility: clamp(credibility - 3, 40, 100),
              score: clamp(score - 9, 30, 99),
            },
            finalRound,
          ]
        : [finalRound]
    return {
      id: index + 1,
      formulaName: draft.name,
      sourceTag: example ? `四海大脑 · ${draft.group}` : '内置句式库',
      title,
      charCount,
      maxCharCount,
      ctr,
      credibility,
      score,
      isParetoOptimal: paretoIndexes.has(index),
      isRecommended: index === 0,
      rank: index + 1,
      rounds,
    }
  })

  const overLimit = candidates.filter((candidate) => candidate.charCount > candidate.maxCharCount)
  const hardCheck: HardCheckSummary = {
    pass: overLimit.length === 0,
    hits: overLimit.map((candidate) => ({
      segmentId: candidate.id,
      label: '超出平台字数上限',
      detail: `「${candidate.title}」共 ${candidate.charCount} 字，超过${platform} ${candidate.maxCharCount} 字上限（示例）。`,
    })),
    charCount: candidates[0]?.charCount ?? 0,
  }

  const formulaSource: DraftCard[] =
    drafts.length > 0 ? drafts : GENERIC_DRAFTS.map((draft) => ({ ...draft, pattern: '' }))
  const formulas: VocabularyFormulaItem[] = formulaSource.map((draft, index) => ({
    id: draft.id,
    formulaName: draft.name,
    sourceTag: example ? `四海大脑 · ${draft.group}` : '内置句式库',
    templateWords: `${draft.pattern}（第 ${index + 1} 条参考写法，仅参考角度，按素材改写）`,
    applicablePlatforms: [platform],
  }))

  const averageScore = round1(
    candidates.reduce((sum, candidate) => sum + candidate.score, 0) / Math.max(1, candidates.length),
  )
  const averageCtr = round1(
    candidates.reduce((sum, candidate) => sum + candidate.ctr, 0) / Math.max(1, candidates.length),
  )
  const averageCredibility = round1(
    candidates.reduce((sum, candidate) => sum + candidate.credibility, 0) /
      Math.max(1, candidates.length),
  )

  return {
    input: {
      audience,
      topic,
      platform,
      toneIntensity,
      ...(input.templateId ? { templateId: input.templateId } : {}),
      ...(input.supplement?.trim() ? { supplement: input.supplement.trim() } : {}),
      ...(input.productContext ? { productContext: input.productContext } : {}),
      ...(input.materialIds?.length ? { materialIds: [...input.materialIds] } : {}),
    },
    requirement: {
      theme: topic,
      audience,
      painPoints: `${topic}缺少可执行的方法与判断标准`,
      goal: '点击',
      platform,
      toneIntensity,
    },
    formulas,
    evidence: ['演示检索结果（示例）：未联网，仅用于界面演示，不可作为事实依据。'],
    candidates,
    hardCheck,
    review: {
      items: candidates.map((candidate, index) => ({
        id: candidate.id,
        ctr: candidate.ctr,
        credibility: candidate.credibility,
        issue:
          index === 0
            ? '各维度均衡优秀'
            : '示例评审：结尾行动感可以更具体',
        improvement:
          index === 0 ? '保持自然' : '示例评审：把结尾换成可执行的自查或收藏引导',
        mustFix: false,
      })),
      rounds: [
        {
          round: 1,
          averageScore: clamp(averageScore - 10, 30, 99),
          averageCtr: round1(averageCtr - 1.2),
          averageCredibility: clamp(averageCredibility - 4, 40, 100),
          mustFixCount: 1,
          hardCheckPass: hardCheck.pass,
        },
        {
          round: 2,
          averageScore,
          averageCtr,
          averageCredibility,
          mustFixCount: 0,
          hardCheckPass: hardCheck.pass,
        },
      ],
    },
    run: null,
    usedMock: true,
  }
}

/* -------------------------------------------------------------------------- */
/* 状态与 reducer                                                              */
/* -------------------------------------------------------------------------- */

export type TitleResultView = 'list' | 'chart'
export type TitleHistoryLayout = 'cards' | 'list'
export type TitlePageView = 'work' | 'history'

export interface TitlesDraft {
  audience: string
  topic: string
  platform: TargetPlatform
  toneIntensity: number
  supplement: string
  templateId?: string
  materialIds: string[]
  productContextEnabled: boolean
}

export interface TitlesHistoryItem {
  id: string
  kind: 'success' | 'failure'
  title: string
  createdAtLabel: string
  summary: string
  input: TitlesDraft
  payload?: TitleGeneratePayload
  error?: string
}

export interface TitlesState extends TitlesDraft {
  pageView: TitlePageView
  historyLayout: TitleHistoryLayout
  resultView: TitleResultView
  templateGroup: TitleTemplateGroup
  templatesOpen: boolean
  busy: boolean
  stageIndex: number
  error: string | null
  fatalError: string | null
  submittedLabel: string | null
  payload: TitleGeneratePayload | null
  selectedCandidateId: number | null
  expandedCandidateId: number | null
  copiedCandidateId: number | null
  history: TitlesHistoryItem[]
  activeHistoryId: string | null
  chartZoomed: boolean
  canvasOpen: boolean
  notice: UiPreviewNotice | null
  nextHistorySeq: number
}

function specOfDraft(draft: TitlesDraft, topic = draft.topic, audience = draft.audience): UserInputSpec {
  const productContext = productContextFor(topic, audience, draft.productContextEnabled)
  const supplement = draft.supplement.trim()
  return {
    audience: audience.trim(),
    topic: topic.trim(),
    platform: draft.platform,
    toneIntensity: draft.toneIntensity,
    ...(draft.templateId ? { templateId: draft.templateId } : {}),
    ...(supplement ? { supplement } : {}),
    ...(productContext ? { productContext } : {}),
    ...(draft.materialIds.length ? { materialIds: [...draft.materialIds] } : {}),
  }
}

export function inputOfState(state: TitlesState): UserInputSpec {
  return specOfDraft(state)
}

function draftOfHistoryItem(input: TitlesDraft): TitlesDraft {
  return {
    audience: input.audience,
    topic: input.topic,
    platform: input.platform,
    toneIntensity: input.toneIntensity,
    supplement: input.supplement,
    ...(input.templateId ? { templateId: input.templateId } : {}),
    materialIds: [...input.materialIds],
    productContextEnabled: input.productContextEnabled,
  }
}

function summaryOfPayload(payload: TitleGeneratePayload): string {
  const recommended = payload.candidates[0]
  if (!recommended) return '没有候选标题（示例）。'
  return `推荐：${recommended.title} · 综合分 ${recommended.score} · 预估点击率 ${recommended.ctr}%`
}

function createSeedHistory(): TitlesHistoryItem[] {
  const firstDraft: TitlesDraft = {
    audience: '企业老板',
    topic: 'AI超级助理',
    platform: '小红书',
    toneIntensity: 50,
    supplement: '账号名称统一为 AI超级助理（示例）。',
    templateId: 'T01',
    materialIds: ['material-case'],
    productContextEnabled: true,
  }
  const firstPayload = buildSamplePayload(specOfDraft(firstDraft))
  const secondDraft: TitlesDraft = {
    audience: '个人IP',
    topic: 'AI写朋友圈',
    platform: '公众号',
    toneIntensity: 45,
    supplement: '',
    templateId: 'T05',
    materialIds: [],
    productContextEnabled: true,
  }
  const secondPayload = buildSamplePayload(specOfDraft(secondDraft))
  const failedDraft: TitlesDraft = {
    audience: '大健康创业者',
    topic: '短视频选题',
    platform: '抖音',
    toneIntensity: 55,
    supplement: '',
    materialIds: [],
    productContextEnabled: true,
  }
  return [
    {
      id: 'history-seed-1',
      kind: 'success',
      title: 'AI超级助理 · 标题方案',
      createdAtLabel: '2026-12-16 09:30（示例）',
      summary: summaryOfPayload(firstPayload),
      input: firstDraft,
      payload: firstPayload,
    },
    {
      id: 'history-seed-2',
      kind: 'success',
      title: 'AI写朋友圈 · 标题方案',
      createdAtLabel: '2026-12-15 15:10（示例）',
      summary: summaryOfPayload(secondPayload),
      input: secondDraft,
      payload: secondPayload,
    },
    {
      id: 'history-seed-3',
      kind: 'failure',
      title: '短视频选题 · 标题方案（失败示例）',
      createdAtLabel: '2026-12-13 18:40（示例）',
      summary: '没有生成候选标题',
      input: failedDraft,
      error: '示例失败：演示检索未返回结果，已保留输入，可重试。',
    },
  ]
}

export function createInitialTitlesState(): TitlesState {
  const example = titleExamples[0]
  return {
    audience: example.audience,
    topic: example.topic,
    platform: '小红书',
    toneIntensity: 50,
    supplement: '',
    templateId: undefined,
    materialIds: [],
    productContextEnabled: true,
    pageView: 'work',
    historyLayout: 'cards',
    resultView: 'list',
    templateGroup: '全部',
    templatesOpen: true,
    busy: false,
    stageIndex: 0,
    error: null,
    fatalError: null,
    submittedLabel: null,
    payload: null,
    selectedCandidateId: null,
    expandedCandidateId: null,
    copiedCandidateId: null,
    history: createSeedHistory(),
    activeHistoryId: null,
    chartZoomed: false,
    canvasOpen: false,
    notice: null,
    nextHistorySeq: 1,
  }
}

export function recommendedCandidate(payload: TitleGeneratePayload | null): TitleCandidate | null {
  if (!payload) return null
  return (
    payload.candidates.find((candidate) => candidate.isRecommended) ??
    payload.candidates[0] ??
    null
  )
}

export function selectedTemplate(state: TitlesState) {
  return titleTemplates.find((template) => template.id === state.templateId)
}

export function productContextOfState(state: TitlesState): string | undefined {
  return productContextFor(state.topic, state.audience, state.productContextEnabled)
}

export function materialFilledCount(state: TitlesState): number {
  return (
    (state.supplement.trim() ? 1 : 0) +
    (productContextOfState(state) ? 1 : 0) +
    state.materialIds.length
  )
}

export function toneLabel(toneIntensity: number): string {
  return toneIntensity < 34 ? '克制' : toneIntensity < 67 ? '抓人' : '犀利'
}

export function isPayloadStale(state: TitlesState): boolean {
  const payload = state.payload
  if (!payload) return false
  return (
    state.audience.trim() !== (payload.input.audience ?? '').trim() ||
    state.topic.trim() !== (payload.input.topic ?? '').trim() ||
    state.platform !== payload.input.platform ||
    state.toneIntensity !== payload.input.toneIntensity ||
    state.templateId !== payload.input.templateId ||
    state.supplement.trim() !== (payload.input.supplement ?? '').trim() ||
    state.materialIds.join(',') !== (payload.input.materialIds ?? []).join(',')
  )
}

export function buildTitleMarkdown(payload: TitleGeneratePayload): string {
  const { input, requirement, candidates, hardCheck, review } = payload
  const lines: string[] = [`# 爆款标题 · ${requirement.theme}`, '']
  lines.push('> 演示：以下内容为 UI 参考的虚构示例，未经正式模型评审。', '')
  lines.push(
    `- 受众：${input.audience || '未填写'}`,
    `- 主题：${input.topic || '未填写'}`,
    `- 平台：${input.platform}`,
    `- 语气强度：${input.toneIntensity}/100`,
    `- 标题模板：${input.templateId ?? '未套用'}`,
    `- 目标：${requirement.goal}`,
    `- 字数上限：${candidates[0]?.maxCharCount ?? 0} 字`,
    '',
  )
  const recommended = candidates.find((candidate) => candidate.isRecommended)
  if (recommended) {
    lines.push('## 首选推荐', '', `**${recommended.title}**`, '')
    lines.push(
      `- 句式：${recommended.formulaName}（${recommended.sourceTag}）`,
      `- 预估点击率：${recommended.ctr}%`,
      `- 可信度：${recommended.credibility}`,
      `- 综合分：${recommended.score}`,
      '',
    )
  }
  lines.push('## 全部候选', '')
  lines.push('| 排名 | 标题 | 句式 | 字数 | 预估点击率 | 可信度 | 综合分 | 最优曲线 |')
  lines.push('| --- | --- | --- | --- | --- | --- | --- | --- |')
  for (const candidate of candidates) {
    lines.push(
      `| ${candidate.rank} | ${candidate.title} | ${candidate.formulaName} | ${candidate.charCount}/${candidate.maxCharCount} | ${candidate.ctr}% | ${candidate.credibility} | ${candidate.score} | ${candidate.isParetoOptimal ? '是' : ''} |`,
    )
  }
  lines.push('')
  const multiRound = candidates.some((candidate) => candidate.rounds.length > 1)
  if (multiRound) {
    lines.push('## 改写轨迹', '')
    for (const candidate of candidates) {
      if (candidate.rounds.length < 2) continue
      lines.push(`### ${candidate.formulaName}`, '')
      for (const round of candidate.rounds) {
        lines.push(
          `- 第 ${round.round} 轮：${round.title}（点击率 ${round.ctr}% · 可信度 ${round.credibility} · 综合分 ${round.score}）`,
        )
        if (round.issue) lines.push(`  - 问题：${round.issue}`)
        if (round.improvement) lines.push(`  - 方向：${round.improvement}`)
      }
      lines.push('')
    }
  }
  lines.push('## 合规硬校验', '')
  if (hardCheck.pass) {
    lines.push('- 通过（字数、违禁词、绝对化用语、无依据数字均已检查；示例数据）。', '')
  } else {
    for (const hit of hardCheck.hits) {
      lines.push(`- ${hit.segmentId ? `第 ${hit.segmentId} 条 ` : ''}${hit.label}：${hit.detail}`)
    }
    lines.push('')
  }
  if (review.rounds.length > 0) {
    lines.push('## 迭代轮次', '')
    for (const round of review.rounds) {
      lines.push(
        `- 第 ${round.round} 轮：平均综合分 ${round.averageScore}，平均点击率 ${round.averageCtr}%，平均可信度 ${round.averageCredibility}，必改 ${round.mustFixCount} 条`,
      )
    }
    lines.push('')
  }
  lines.push('---', '', 'UI 预览 · 仅在当前页面内展示，不写入真实历史、不生成文件、不写入剪贴板。', '')
  return lines.join('\n')
}

export type TitlesAction =
  | { type: 'set-audience'; value: string }
  | { type: 'set-topic'; value: string }
  | { type: 'set-platform'; value: TargetPlatform }
  | { type: 'set-tone'; value: number }
  | { type: 'set-supplement'; value: string }
  | { type: 'apply-example'; topic: string }
  | { type: 'select-template'; id?: string }
  | { type: 'set-template-group'; group: TitleTemplateGroup }
  | { type: 'toggle-templates'; open?: boolean }
  | { type: 'set-page-view'; view: TitlePageView }
  | { type: 'set-history-layout'; layout: TitleHistoryLayout }
  | { type: 'set-result-view'; view: TitleResultView }
  | { type: 'toggle-material'; id: string }
  | { type: 'toggle-product-context' }
  | { type: 'reset-form' }
  | { type: 'generate-start' }
  | { type: 'advance-stage' }
  | { type: 'generate-complete' }
  | { type: 'generate-fail'; error?: string }
  | { type: 'cancel-generate' }
  | { type: 'select-candidate'; id: number }
  | { type: 'toggle-expanded'; id: number }
  | { type: 'copy-candidate'; id: number }
  | { type: 'open-history-item'; id: string }
  | { type: 'clear-history' }
  | { type: 'restore-sample-history' }
  | { type: 'zoom-chart'; open: boolean }
  | { type: 'set-canvas-open'; open: boolean }
  | { type: 'notify'; notice: UiPreviewNotice }
  | { type: 'dismiss-notice' }

function clearFormError(state: TitlesState): string | null {
  return state.error === '请先填写受众与主题。' ? null : state.error
}

function restoreInputFromHistory(state: TitlesState, item: TitlesHistoryItem): TitlesState {
  return {
    ...state,
    ...draftOfHistoryItem(item.input),
  }
}

export function titlesReducer(state: TitlesState, action: TitlesAction): TitlesState {
  switch (action.type) {
    case 'set-audience':
      return { ...state, audience: action.value, error: clearFormError(state) }
    case 'set-topic':
      return { ...state, topic: action.value, error: clearFormError(state) }
    case 'set-platform':
      return { ...state, platform: action.value }
    case 'set-tone':
      return { ...state, toneIntensity: clamp(action.value, 0, 100) }
    case 'set-supplement':
      return { ...state, supplement: action.value }
    case 'apply-example': {
      const example = titleExamples.find((item) => item.topic === action.topic)
      if (!example) return state
      return {
        ...state,
        audience: example.audience,
        topic: example.topic,
        platform: example.platform,
        toneIntensity: example.tone,
        error: null,
        notice: createPreviewNotice('套用示例', {
          target: example.topic,
          effect: '已把示例受众、主题、平台与语气强度填到表单。',
        }),
      }
    }
    case 'select-template': {
      if (action.id !== undefined && !titleTemplates.some((item) => item.id === action.id)) {
        return state
      }
      const nextId = action.id === undefined || state.templateId === action.id ? undefined : action.id
      const template = titleTemplates.find((item) => item.id === nextId)
      return {
        ...state,
        templateId: nextId,
        notice: createPreviewNotice(nextId ? '选择标题模板' : '取消套用标题模板', {
          target: template ? `${template.group} · ${template.name}` : '标题模板',
          effect: nextId
            ? '已选中的句式会在生成的一组标题中保留一条参考位置（示例）。'
            : '生成时恢复默认的通用句式。',
        }),
      }
    }
    case 'set-template-group':
      return { ...state, templateGroup: action.group, templatesOpen: true }
    case 'toggle-templates':
      return { ...state, templatesOpen: action.open ?? !state.templatesOpen }
    case 'set-page-view':
      return state.pageView === action.view ? state : { ...state, pageView: action.view }
    case 'set-history-layout':
      return state.historyLayout === action.layout ? state : { ...state, historyLayout: action.layout }
    case 'set-result-view':
      return state.resultView === action.view ? state : { ...state, resultView: action.view }
    case 'toggle-material': {
      const sample = SAMPLE_MATERIALS.find((item) => item.id === action.id)
      if (!sample) return state
      const selected = state.materialIds.includes(action.id)
      return {
        ...state,
        materialIds: selected
          ? state.materialIds.filter((id) => id !== action.id)
          : [...state.materialIds, action.id],
        notice: createPreviewNotice(selected ? '移除示例素材' : '选择示例素材', {
          target: sample.label,
          effect: '仅作为示例素材占位，不会被真实解析或上传。',
        }),
      }
    }
    case 'toggle-product-context': {
      const enabled = !state.productContextEnabled
      return {
        ...state,
        productContextEnabled: enabled,
        notice: createPreviewNotice('切换 AI 助手背景', {
          target: 'AI超级助理（示例）',
          effect: enabled
            ? '已带回 AI超级助理的虚构产品背景，不读取真实产品资料。'
            : '已移除 AI超级助理背景（示例）。',
        }),
      }
    }
    case 'reset-form':
      return {
        ...state,
        audience: '',
        topic: '',
        platform: '小红书',
        toneIntensity: 50,
        supplement: '',
        templateId: undefined,
        materialIds: [],
        productContextEnabled: true,
        pageView: 'work',
        resultView: 'list',
        templateGroup: '全部',
        templatesOpen: true,
        busy: false,
        stageIndex: 0,
        error: null,
        fatalError: null,
        submittedLabel: null,
        payload: null,
        selectedCandidateId: null,
        expandedCandidateId: null,
        copiedCandidateId: null,
        activeHistoryId: null,
        chartZoomed: false,
        canvasOpen: false,
        notice: createPreviewNotice('重置创作表单', {
          effect: '已清空输入与当前结果，示例历史记录保留。',
        }),
      }
    case 'generate-start': {
      if (state.busy) return state
      if (!state.audience.trim() || !state.topic.trim()) {
        return {
          ...state,
          error: '请先填写受众与主题。',
          notice: createPreviewNotice('生成爆款标题', {
            effect: '请先填写受众与主题，尚未开始生成。',
          }),
        }
      }
      return {
        ...state,
        busy: true,
        stageIndex: 0,
        error: null,
        fatalError: null,
        submittedLabel: '刚刚（示例）',
        payload: null,
        selectedCandidateId: null,
        expandedCandidateId: null,
        copiedCandidateId: null,
        activeHistoryId: null,
        pageView: 'work',
        chartZoomed: false,
        notice: createPreviewNotice('生成爆款标题', {
          target: `${state.topic.trim()} · ${state.audience.trim()}`,
          effect: '正在展示 8 个示例处理阶段，不调用模型。',
        }),
      }
    }
    case 'advance-stage': {
      if (!state.busy) return state
      if (state.stageIndex >= TITLE_STAGES.length - 1) return state
      return { ...state, stageIndex: state.stageIndex + 1 }
    }
    case 'generate-complete': {
      if (!state.busy) return state
      const payload = buildSamplePayload(inputOfState(state))
      const recommended = recommendedCandidate(payload)
      const entryId = `local-history-${state.nextHistorySeq}`
      const historyItem: TitlesHistoryItem = {
        id: entryId,
        kind: 'success',
        title: `${state.topic.trim() || '未命名主题'} · 标题方案`,
        createdAtLabel: '示例生成 · 刚刚（本地预览）',
        summary: summaryOfPayload(payload),
        input: {
          audience: state.audience,
          topic: state.topic,
          platform: state.platform,
          toneIntensity: state.toneIntensity,
          supplement: state.supplement,
          ...(state.templateId ? { templateId: state.templateId } : {}),
          materialIds: [...state.materialIds],
          productContextEnabled: state.productContextEnabled,
        },
        payload,
      }
      return {
        ...state,
        busy: false,
        stageIndex: 0,
        payload,
        selectedCandidateId: recommended?.id ?? null,
        expandedCandidateId: null,
        copiedCandidateId: null,
        fatalError: null,
        error: null,
        history: [historyItem, ...state.history],
        activeHistoryId: entryId,
        nextHistorySeq: state.nextHistorySeq + 1,
        notice: createPreviewNotice('生成爆款标题', {
          target: state.topic.trim() || '未命名主题',
          effect: '已切换到示例候选结果；候选标题与指标均为虚构演示，未调用模型。',
        }),
      }
    }
    case 'generate-fail': {
      const error =
        action.error ?? '示例失败：演示检索未返回结果，已保留输入，可重试。'
      const entryId = `local-history-${state.nextHistorySeq}`
      const historyItem: TitlesHistoryItem = {
        id: entryId,
        kind: 'failure',
        title: `${state.topic.trim() || '未命名主题'} · 标题方案（失败示例）`,
        createdAtLabel: '示例失败 · 刚刚（本地预览）',
        summary: '没有生成候选标题',
        input: {
          audience: state.audience,
          topic: state.topic,
          platform: state.platform,
          toneIntensity: state.toneIntensity,
          supplement: state.supplement,
          ...(state.templateId ? { templateId: state.templateId } : {}),
          materialIds: [...state.materialIds],
          productContextEnabled: state.productContextEnabled,
        },
        error,
      }
      return {
        ...state,
        busy: false,
        stageIndex: 0,
        payload: null,
        selectedCandidateId: null,
        expandedCandidateId: null,
        copiedCandidateId: null,
        fatalError: error,
        error: null,
        submittedLabel: state.submittedLabel ?? '刚刚（示例）',
        pageView: 'work',
        history: [historyItem, ...state.history],
        activeHistoryId: entryId,
        nextHistorySeq: state.nextHistorySeq + 1,
        notice: createPreviewNotice('查看失败示例', {
          effect: '已展示失败状态与错误提示，没有生成候选标题。',
        }),
      }
    }
    case 'cancel-generate': {
      if (!state.busy) return state
      return {
        ...state,
        busy: false,
        stageIndex: 0,
        notice: createPreviewNotice('停止示例生成', {
          effect: '已停止示例进度展示，没有调用模型或创建任务。',
        }),
      }
    }
    case 'select-candidate': {
      if (!state.payload?.candidates.some((candidate) => candidate.id === action.id)) return state
      return state.selectedCandidateId === action.id
        ? state
        : { ...state, selectedCandidateId: action.id }
    }
    case 'toggle-expanded': {
      if (!state.payload?.candidates.some((candidate) => candidate.id === action.id)) return state
      return {
        ...state,
        expandedCandidateId: state.expandedCandidateId === action.id ? null : action.id,
        selectedCandidateId: action.id,
      }
    }
    case 'copy-candidate': {
      const candidate = state.payload?.candidates.find((item) => item.id === action.id)
      if (!candidate) return state
      return {
        ...state,
        copiedCandidateId: action.id,
        selectedCandidateId: action.id,
        notice: createPreviewNotice('复制候选标题', {
          target: candidate.title,
          effect: '已高亮该标题；UI 预览不会写入系统剪贴板。',
        }),
      }
    }
    case 'open-history-item': {
      if (state.busy) return state
      const item = state.history.find((row) => row.id === action.id)
      if (!item) return state
      if (item.kind === 'success' && item.payload) {
        const restored = restoreInputFromHistory(state, item)
        const recommended = recommendedCandidate(item.payload)
        return {
          ...restored,
          pageView: 'work',
          payload: item.payload,
          selectedCandidateId: recommended?.id ?? null,
          expandedCandidateId: null,
          copiedCandidateId: null,
          fatalError: null,
          error: null,
          busy: false,
          stageIndex: 0,
          submittedLabel: item.createdAtLabel,
          activeHistoryId: item.id,
          chartZoomed: false,
          canvasOpen: false,
          notice: createPreviewNotice('载入历史方案', {
            target: item.title,
            effect: '已恢复该次示例输入与候选结果。',
          }),
        }
      }
      const restored = restoreInputFromHistory(state, item)
      return {
        ...restored,
        pageView: 'work',
        payload: null,
        selectedCandidateId: null,
        expandedCandidateId: null,
        copiedCandidateId: null,
        fatalError: item.error ?? '示例失败：该次生成没有返回结果。',
        error: null,
        busy: false,
        stageIndex: 0,
        submittedLabel: item.createdAtLabel,
        activeHistoryId: item.id,
        chartZoomed: false,
        canvasOpen: false,
        notice: createPreviewNotice('查看失败记录', {
          target: item.title,
          effect: '已恢复该次示例输入与失败说明，没有候选结果。',
        }),
      }
    }
    case 'clear-history': {
      if (state.history.length === 0) return state
      return {
        ...state,
        history: [],
        activeHistoryId: null,
        notice: createPreviewNotice('清空示例历史', {
          effect: '仅清空当前页面的示例记录，刷新或恢复示例历史可找回。',
        }),
      }
    }
    case 'restore-sample-history':
      return {
        ...state,
        history: createSeedHistory(),
        activeHistoryId: null,
        notice: createPreviewNotice('恢复示例历史', {
          effect: '已恢复 3 条虚构示例历史（仅本地预览）。',
        }),
      }
    case 'zoom-chart':
      return state.chartZoomed === action.open ? state : { ...state, chartZoomed: action.open }
    case 'set-canvas-open':
      return state.canvasOpen === action.open ? state : { ...state, canvasOpen: action.open }
    case 'notify':
      return { ...state, notice: action.notice }
    case 'dismiss-notice':
      return state.notice === null ? state : { ...state, notice: null }
    default:
      return state
  }
}
