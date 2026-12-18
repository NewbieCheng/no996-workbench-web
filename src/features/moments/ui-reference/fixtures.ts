import {
  demoProduct,
  missingMaterialsProduct,
} from '../../../local/ui-reference/index.ts'
import type {
  MomentsContent,
  MomentsPlanningMode,
  MomentsScheduleItem,
  MomentsVersionMeta,
  MomentsWeekEntry,
  MomentsWeekRecord,
  PersonaSample,
  QuickProductOption,
  QuickWork,
  WeekConfigFormState,
} from './types.ts'

/* -------------------------------------------------------------------------- */
/* 基础日期工具（只按传入的日期计算，不读取系统时钟；样例日期固定为虚构数据）       */
/* -------------------------------------------------------------------------- */

const MONTH_DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

export function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function weekRangeOf(anchor: Date | string): { weekStart: string; weekEnd: string; dates: string[] } {
  const base = typeof anchor === 'string' ? parseDateKey(anchor) : anchor
  const day = base.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diff)
  const dates: string[] = []
  for (let index = 0; index < 7; index += 1) {
    dates.push(toDateKey(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)))
  }
  return { weekStart: dates[0]!, weekEnd: dates[6]!, dates }
}

export function shiftWeekStart(weekStart: string, delta: number): string {
  const base = parseDateKey(weekStart)
  return toDateKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta * 7))
}

export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const date = new Date(year, month - 1 + delta, 1)
  return { year: date.getFullYear(), month: date.getMonth() + 1 }
}

const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

export function weekdayLabel(dateKey: string): string {
  return WEEKDAY_LABELS[parseDateKey(dateKey).getDay() ?? 0] ?? '周一'
}

export function weekdayShort(dateKey: string): string {
  return weekdayLabel(dateKey).replace(/^周/, '')
}

export function formatDayLabel(dateKey: string): string {
  const [, month, day] = dateKey.split('-')
  return `${month}-${day}`
}

export function formatWeekLabel(weekStart: string, weekEnd: string): string {
  const [sy, sm, sd] = weekStart.split('-').map(Number)
  const [ey, em, ed] = weekEnd.split('-').map(Number)
  if (sy === ey) return `${sm}月${sd}日 - ${em}月${ed}日`
  return `${sy}年${sm}月${sd}日 - ${ey}年${em}月${ed}日`
}

export interface MonthCalendarCell {
  date: string | null
  day: number | null
  inMonth: boolean
  weekStart: string | null
}

/** 周一起始的 6×7 月历格子；纯按传入年月计算。 */
export function buildMonthGrid(year: number, month: number): MonthCalendarCell[] {
  const first = new Date(year, month - 1, 1)
  const startDiff = (first.getDay() + 6) % 7
  const start = new Date(year, month - 1, 1 - startDiff)
  const cells: MonthCalendarCell[] = []
  for (let index = 0; index < 42; index += 1) {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
    const inMonth = date.getMonth() === month - 1
    if (!inMonth) {
      cells.push({ date: null, day: null, inMonth: false, weekStart: null })
      continue
    }
    const key = toDateKey(date)
    cells.push({ date: key, day: date.getDate(), inMonth: true, weekStart: weekRangeOf(key).weekStart })
  }
  return cells
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2 && ((year % 4 === 0 && year % 100 !== 0) || year % 400 === 0)) return 29
  return MONTH_DAYS[month - 1] ?? 30
}

/* -------------------------------------------------------------------------- */
/* 固定示例周期                                                              */
/* -------------------------------------------------------------------------- */

export const INITIAL_WEEK_START = '2026-12-14'
export const INITIAL_ACTIVE_DATE = '2026-12-15'
export const DEMO_TODAY = '2026-12-17'
export const INITIAL_WEEK_RANGE = weekRangeOf(INITIAL_WEEK_START)
export const EMPTY_DEMO_WEEK_START = shiftWeekStart(INITIAL_WEEK_START, 2) // 2026-12-28

export const UI_MOMENTS_TITLE = '朋友圈运营'
export const UI_MOMENTS_SUBTITLE =
  '用一周的朋友圈排期承接产品记忆与人设：先生成周计划，再为每天准备素材与三个版本的文案；也可以从快捷创作直接开始。'

export const VERSION_LABELS = ['一', '二', '三'] as const

/* -------------------------------------------------------------------------- */
/* 示例人设                                                                  */
/* -------------------------------------------------------------------------- */

export const SAMPLE_PERSONAS: readonly PersonaSample[] = [
  {
    id: 'persona-owner',
    name: '四海（示例人设）',
    role: 'AI落地创业者 / 今天不加班科技创始人',
    tone: '真实、口语、有实战和复盘感，不端着',
    stylePreferences: '多用短句和具体动作；讲清做了什么、遇到什么、怎么判断；不用“颠覆”“认知升级”这类大词，不承诺增长、降本、省人、成交。',
    samples: '昨天晚上把工作台里的测试数据全部改了一遍。改到一半才发现，最费时间的不是搭界面，是想清楚哪些是我自己的东西。',
    background: '做企业 AI 落地和业务增长，平时会在朋友圈记录见过的业务、踩过的坑和复盘。',
  },
  {
    id: 'persona-advisor',
    name: '增长头马（示例人设）',
    role: '公众号主理人 / AI增长观察',
    tone: '克制、有判断、讲证据',
    stylePreferences: '先给判断，再解释为什么；只写有依据的信息，不编造数据和案例。',
    samples: '看一个业务能不能用 AI，我会先问三件事：用户从哪里来、怎么转化、怎么经营。顺序比工具重要。',
    background: '写公众号「增长头马」，习惯把落地方法拆成能执行的步骤。',
  },
] as const

export const DEFAULT_PERSONA_ID = SAMPLE_PERSONAS[0]!.id

/* -------------------------------------------------------------------------- */
/* 产品记忆示例（复用共享 ui-reference 的虚构产品）                              */
/* -------------------------------------------------------------------------- */

export function createQuickProducts(): QuickProductOption[] {
  return [
    {
      id: demoProduct.id,
      name: demoProduct.name,
      docReady: true,
      description: demoProduct.description,
      sellingPoints: [...demoProduct.sellingPoints],
      hint: '已读取示例产品母文档与核心卖点',
    },
    {
      id: missingMaterialsProduct.id,
      name: missingMaterialsProduct.name,
      docReady: false,
      description: missingMaterialsProduct.description,
      sellingPoints: [],
      hint: '该产品还没生成母文档，建议先去产品中心生成',
    },
  ]
}

/* -------------------------------------------------------------------------- */
/* 内容类型 / 内容方向 / 配置预置                                             */
/* -------------------------------------------------------------------------- */

export interface MomentsCategorySample {
  id: 'tips' | 'opinion' | 'case' | 'product' | 'daily' | 'promo'
  name: string
  suitableFor: string
  structure: string
}

export const MOMENTS_CATEGORIES: readonly MomentsCategorySample[] = [
  {
    id: 'tips',
    name: '干货分享型',
    suitableFor: '想给读者一个能带走的方法或认知时',
    structure: '一句引子 → 一个具体做法（1–3 点） → 一句收尾',
  },
  {
    id: 'opinion',
    name: '观点态度型',
    suitableFor: '对行业现象有判断、想立住人设时',
    structure: '直接亮观点 → 为什么这么想 → 回到自己的坚持',
  },
  {
    id: 'case',
    name: '案例见证型',
    suitableFor: '有客户故事、前后对比或自己的真实变化时',
    structure: '具体场景 / 一句话提问 → 原来卡在哪 → 做了什么、结果如何',
  },
  {
    id: 'product',
    name: '产品种草型',
    suitableFor: '想讲清一个卖点和使用场景，又不显得硬广时',
    structure: '说中一个场景 → 一个核心卖点 → 适合谁 / 怎么试',
  },
  {
    id: 'daily',
    name: '生活日常型',
    suitableFor: '想拉近距离、露出真实工作或生活片段时',
    structure: '一个真实片段 → 顺带一句感受或想法 → 轻收尾',
  },
  {
    id: 'promo',
    name: '活动促销型',
    suitableFor: '有活动、福利、名额或时间节点要说清时',
    structure: '一句提醒 → 说清是什么 / 适合谁 → 时间和怎么参与',
  },
] as const

export function momentsCategoryById(id: string): MomentsCategorySample | null {
  return MOMENTS_CATEGORIES.find((item) => item.id === id) ?? null
}

export const DAILY_DIRECTIONS = ['专业价值', '用户互动', '业务证明', '真人生活'] as const
export const THEME_DIRECTIONS = [
  '场景 / 问题激活',
  '产品 / 价值认知',
  '证据与场景验证',
  '适配判断与行动准备',
] as const

export function contentDirectionOptions(mode: MomentsPlanningMode): string[] {
  return mode === 'theme' ? [...THEME_DIRECTIONS] : [...DAILY_DIRECTIONS]
}

export const CONFIG_STEPS = [
  { id: 'mode', label: '规划模式' },
  { id: 'publish', label: '发布节奏' },
  { id: 'goals', label: '经营目标' },
] as const

export function businessPurposePresets(mode: MomentsPlanningMode): readonly string[] {
  return mode === 'theme'
    ? [
        '让用户先理解这个产品能解决什么问题，再自然进入咨询和体验。',
        '把本周主题产品和真实场景绑在一起，降低硬广感。',
      ]
    : [
        '让熟人先建立对日常生活的真实感，再自然进入互动与私聊。',
        '让用户先理解你的专业价值，再引导到咨询或体验环节。',
      ]
}

export function coreTasksPresets(mode: MomentsPlanningMode): readonly string[] {
  return mode === 'theme'
    ? [
        '用场景和证据验证产品价值，铺垫本周的咨询或下单动作。',
        '完成从认知到意向的阶梯内容，避免一条圈讲完所有卖点。',
      ]
    : [
        '围绕真实生活场景建立信任，减少生硬的产品介绍。',
        '保持稳定更新节奏，让熟人持续看到你的专业与状态。',
      ]
}

export function createDefaultConfigForm(week?: MomentsWeekRecord | null): WeekConfigFormState {
  if (!week) {
    return {
      mode: 'daily',
      productName: '',
      activityName: '',
      perWeek: 7,
      perDay: [1, 1, 1, 1, 1, 1, 1],
      splitByDay: false,
      businessPurpose: '',
      coreTasks: '',
    }
  }
  return {
    mode: week.planningMode,
    productName: week.productRef?.name ?? '',
    activityName: week.activityRef?.name ?? '',
    perWeek: week.publishSpec.kind === 'weekly' ? week.publishSpec.perWeek : 7,
    perDay: week.publishSpec.kind === 'daily' ? [...week.publishSpec.perDay] : [1, 1, 1, 1, 1, 1, 1],
    splitByDay: week.publishSpec.kind === 'daily',
    businessPurpose: week.businessPurpose,
    coreTasks: week.coreTasks,
  }
}

export function createExampleConfigForm(): WeekConfigFormState {
  return {
    mode: 'theme',
    productName: 'AI超级助理',
    activityName: '内容创作启动周（示例活动）',
    perWeek: 7,
    perDay: [1, 1, 1, 1, 1, 1, 1],
    splitByDay: false,
    businessPurpose: '把 AI超级助理 放进真实的日常内容创作场景，让熟人先看到“给素材、出初稿、改措辞”的过程，再自然聊到产品。',
    coreTasks: '完成 5 条不同切口的朋友圈排期：场景、认知、证据、适配与真实日常各一条，不写效果承诺。',
  }
}

/* -------------------------------------------------------------------------- */
/* 快捷创作示例                                                              */
/* -------------------------------------------------------------------------- */

export const QUICK_IDEAS: readonly string[] = [
  '写朋友圈最费时间的不是写，是每次都要把业务重讲一遍。今天聊聊，AI超级助理 怎么先出初稿。',
  '今天把个人经历、产品资料和过往作品整理进了本地资料库。资料越具体，初稿越像你。',
  '客户问我：AI 写出来会不会不像我？我的答案是先把改稿原因留下来，让它越用越像你。',
  '周五下班前，把这一周没做完的事写进下周的第一张便签。',
] as const

export const QUICK_VOICE_SAMPLE =
  '刚把今天的素材交给本地部署的 AI超级助理，先出了一版初稿，语气比我平时写得更正式，改了两句才像我。'

export interface QuickSampleMaterial {
  id: string
  label: string
  content: string
  sizeLabel: string
}

export const QUICK_SAMPLE_MATERIALS: readonly QuickSampleMaterial[] = [
  {
    id: 'note-store',
    label: '客户沟通记录.txt',
    content: '客户常问：AI 写出来会不会不像我？资料放在哪？我自己能学会吗？',
    sizeLabel: 'TXT · 示例文本',
  },
  {
    id: 'note-label',
    label: '产品资料要点.md',
    content: 'AI超级助理：本地部署，一台电脑一套，29,800 元/套；模型调用费客户自担；当前聚焦内容创作。',
    sizeLabel: 'Markdown · 示例文本',
  },
  {
    id: 'note-tasting',
    label: '内容创作复盘.txt',
    content: '这周试了 3 条朋友圈：给素材、出初稿、改措辞；改完把原因记下来，下一次更顺。',
    sizeLabel: 'TXT · 示例文本',
  },
] as const

export const QUICK_INITIAL_WORKS: readonly QuickWork[] = [
  {
    id: 'qw-sample-1',
    productName: 'AI超级助理',
    input: '写朋友圈之前，先把今天的素材交给助理。',
    variants: [
      {
        id: 'qw-sample-1-v1',
        angleTitle: '实操记录版',
        text: '今天试了个新流程：写朋友圈前，先把今天真实发生的一件事写下来，交给本地部署的 AI超级助理 先出一版初稿。\n\n它写得比我快，但第一次语气偏正式。我改了两句，再把改稿原因留下来，下一次应该会更像我。',
      },
      {
        id: 'qw-sample-1-v2',
        angleTitle: '真实感受版',
        text: '以前不是不想写，是每次都要重新交代一遍业务。现在资料放在自己电脑上，给个素材就能先出初稿，省下的时间用来想观点。',
      },
    ],
    generator: 'preview-sample',
    createdAtLabel: '昨天 18:20（示例）',
  },
  {
    id: 'qw-sample-2',
    productName: 'AI超级助理',
    input: '客户问：AI 写出来会不会不像我？',
    variants: [
      {
        id: 'qw-sample-2-v1',
        angleTitle: '客户问答版',
        text: '客户问我：AI 写出来会不会不像我？\n\n我的回答：先把你自己的经历、产品资料、客户常见问题和过往作品放进去，再按改稿持续更新要求。它不会一开始就像你，但会越用越像。',
      },
    ],
    generator: 'preview-sample',
    createdAtLabel: '上周日 21:05（示例）',
  },
] as const

/* -------------------------------------------------------------------------- */
/* 周排期 / 日内容 / 历史周样例                                                */
/* -------------------------------------------------------------------------- */

const FIXED_STAMP = '2026-12-13T10:00:00.000Z'
const FIXED_EDIT_STAMP = '2026-12-15T07:30:00.000Z'

function meta(version: number, angleTitle: string, imageSuggestion: string, naturalBridge = ''): MomentsVersionMeta {
  return {
    version,
    angleTitle,
    ...(imageSuggestion ? { imageSuggestion } : {}),
    ...(naturalBridge ? { naturalBridge } : {}),
  }
}

const INITIAL_WEEK_RECORD: MomentsWeekRecord = {
  id: INITIAL_WEEK_START,
  weekStart: INITIAL_WEEK_START,
  weekEnd: INITIAL_WEEK_RANGE.weekEnd,
  planningMode: 'daily',
  status: 'confirmed',
  businessPurpose: '让熟人先看到用 AI超级助理 做内容创作的真实过程，再自然进入私聊询问。',
  coreTasks: '围绕内容创作场景完成 5 天朋友圈内容，保持稳定更新，不写效果承诺。',
  productRef: { id: demoProduct.id, name: demoProduct.name },
  activityRef: { name: '内容创作启动周（示例活动）' },
  publishSpec: { kind: 'weekly', perWeek: 7 },
  scheduleVersion: '2026-12-14@preview-confirmed',
  createdAt: FIXED_STAMP,
  updatedAt: FIXED_STAMP,
}

const INITIAL_ITEMS: MomentsScheduleItem[] = [
  {
    id: 'msi-1214-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-14',
    publishOrder: 1,
    contentDirection: '用户互动',
    topic: '周一开工：这周最想搞定的一件事是什么？',
    captureSuggestion: '拍下电脑桌面和便签，保留真实的光线。',
    generationStatus: 'pending',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1214-2',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-14',
    publishOrder: 2,
    contentDirection: '真人生活',
    topic: '上午十点，把今天的素材交给助理，看它先出什么稿。',
    captureSuggestion: '工作台界面的局部截图（示例图）。',
    generationStatus: 'pending',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1215-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-15',
    publishOrder: 1,
    contentDirection: '专业价值',
    topic: 'AI 写出来不像我？先看资料准备了三件事',
    captureSuggestion: '本地资料库界面局部（示例图）。',
    generationStatus: 'ready',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1215-2',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-15',
    publishOrder: 2,
    contentDirection: '业务证明',
    topic: '客户问：AI 写出来会不会不像我？',
    captureSuggestion: '',
    generationStatus: 'ready',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1216-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-16',
    publishOrder: 1,
    contentDirection: '用户互动',
    topic: '你更愿意自己写，还是先让 AI 出一版初稿？',
    generationStatus: 'failed',
    error: '示例失败：本次未返回完整结果',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1217-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-17',
    publishOrder: 1,
    contentDirection: '真人生活',
    topic: '收工前十分钟，把今天的改稿原因记在便签里。',
    captureSuggestion: '便签与键盘俯拍（示例图）。',
    generationStatus: 'pending',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1218-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-18',
    publishOrder: 1,
    contentDirection: '专业价值',
    topic: '改稿原因记下来，助理才会越用越像你',
    captureSuggestion: '改稿前后对比截图（示例图）。',
    generationStatus: 'generating',
    updatedAt: FIXED_STAMP,
  },
]

const INITIAL_CONTENTS: MomentsContent[] = [
  {
    id: 'mct-1215-1',
    scheduleItemId: 'msi-1215-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-15',
    publishOrder: 1,
    contentDirection: '专业价值',
    topic: 'AI 写出来不像我？先看资料准备了三件事',
    versions: [
      '想让 AI 写出来的内容像自己，先别急着换工具，先看资料准备了三件事：\n\n一是个人经历，做过什么、遇到过什么问题、怎么判断的；二是产品资料和客户常见问题；三是几篇你自己的过往作品，让它知道你的语气。\n\nAI超级助理 把这些资料放在你自己电脑上，当前聚焦内容创作。不是说放进去就万事大吉，而是资料越具体，初稿越像你。\n\n具体效果因人而异，发布前记得核对事实。',
      '很多老板问我：AI 写出来会不会不像我？\n\n我的经验是，先给素材，再改措辞。我自己写朋友圈的习惯是：先写今天真实发生的一件事，一句话说清做了什么、遇到什么、怎么想的，再让本地部署的 AI超级助理 出一版初稿。\n\n初稿不会一次就对，改完把原因留下来，下一次它会更懂你。',
      '为什么有的人用 AI 写出来像模板，有的人用起来像自己？差别常在资料和改稿。\n\nAI超级助理 是本地部署的，一台电脑一套。个人经历、产品资料、客户常见问题和过往作品都可以作为参考资料；改稿时把原因记下来，就是下一次写作的参考。\n\n当然，工具只是辅助，业务本身是核心。先梳理清楚自己做什么，再谈 AI 用在哪。',
    ],
    versionMeta: [
      meta(0, '资料准备版', '本地资料库界面局部（示例图）', '评论区可以留“你最想先整理哪份资料”。'),
      meta(1, '实操记录版', '电脑旁的便签与键盘，自然光（示例图）', '下一条接着发“改稿前后对比”。'),
      meta(2, '观点拆解版', '改稿前后两段文字并排（示例图）', '有人问细节时，再私聊介绍交付方式。'),
    ],
    currentVersion: 1,
    manuallyEdited: false,
    usedMock: true,
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'mct-1215-2',
    scheduleItemId: 'msi-1215-2',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-15',
    publishOrder: 2,
    contentDirection: '业务证明',
    topic: '客户问：AI 写出来会不会不像我？',
    versions: [
      '上周跟几位客户聊，大家问得最多的是同一个问题：AI 写出来会不会不像我？\n\n我的回答是：会先不像，再慢慢像。前提是你把个人经历、产品资料、客户常见问题和过往作品放进去，并且每次改稿都把原因留下来。\n\nAI超级助理 当前聚焦内容创作，交付的是已部署的工作台、客户可独立操作的创作流程，以及持续训练优化助理的方法。',
      '客户的三个常见问题，我整理了一下：\n\n一、资料放在哪？——本地部署，放在你自己电脑上，一台电脑一套。\n二、我不会写怎么办？——先写素材，助理出初稿，你负责核对事实和改措辞。\n三、多久能像自己？——看资料和改稿的积累，不承诺具体时间。\n\n把预期说清楚，比说“什么都能做”更让人放心。',
      '今天整理客户问答：AI 用起来不像自己怎么办？\n\n我的建议是先做一件小事：今天只写一条朋友圈，给素材、出初稿、改措辞，再把改稿原因记下来。\n\n你平时写内容，最卡在哪一步？评论区聊聊。',
    ],
    versionMeta: [
      meta(0, '问答整理版', '本地资料库界面局部（示例图）', '有人问价格时，再私聊发产品档案。'),
      meta(1, '清单说明版', '电脑屏幕与笔记本同框（示例图）'),
      meta(2, '轻量互动版', '', '评论区收集问题，下一条动态挑一个回答。'),
    ],
    currentVersion: 0,
    manuallyEdited: true,
    editedText:
      '（手动编辑示例）\n\n这周被问得最多的问题：AI 写出来会不会不像我？\n\n我的回答是：先把你自己的经历和业务资料放进去，再按改稿持续更新要求。AI超级助理 装在你自己电脑上，当前聚焦内容创作。\n\n不要指望一次就完全像你，先从一个具体场景开始，比如一条朋友圈。',
    usedMock: true,
    updatedAt: FIXED_EDIT_STAMP,
  },
]

/* 上一周（历史记录样例） */

const HISTORY_WEEK_START = '2026-12-07'
const HISTORY_WEEK_RANGE = weekRangeOf(HISTORY_WEEK_START)

const HISTORY_WEEK_RECORD: MomentsWeekRecord = {
  id: HISTORY_WEEK_START,
  weekStart: HISTORY_WEEK_START,
  weekEnd: HISTORY_WEEK_RANGE.weekEnd,
  planningMode: 'theme',
  status: 'confirmed',
  businessPurpose: '把 AI超级助理 带进真实的日常内容创作场景，先建立好感。',
  coreTasks: '完成内容创作与产品说明各一条，不硬推优惠。',
  productRef: { id: demoProduct.id, name: demoProduct.name },
  activityRef: { name: '内容创作打卡周（示例）' },
  publishSpec: { kind: 'daily', perDay: [1, 0, 0, 0, 1, 1, 0] },
  scheduleVersion: '2026-12-07@preview-confirmed',
  createdAt: '2026-12-06T09:00:00.000Z',
  updatedAt: '2026-12-06T09:30:00.000Z',
}

const HISTORY_ITEMS: MomentsScheduleItem[] = [
  {
    id: 'msi-1208-1',
    weekId: HISTORY_WEEK_START,
    date: '2026-12-08',
    publishOrder: 1,
    contentDirection: '场景 / 问题激活',
    topic: '周一写朋友圈前，先把素材交给本地助理',
    captureSuggestion: '电脑屏幕与便签同框（示例图）。',
    generationStatus: 'ready',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
  {
    id: 'msi-1210-1',
    weekId: HISTORY_WEEK_START,
    date: '2026-12-10',
    publishOrder: 1,
    contentDirection: '产品 / 价值认知',
    topic: 'AI 写出来不像我？先把这三类资料放进去',
    captureSuggestion: '',
    generationStatus: 'ready',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
  {
    id: 'msi-1212-1',
    weekId: HISTORY_WEEK_START,
    date: '2026-12-12',
    publishOrder: 1,
    contentDirection: '真人生活',
    topic: '一周改稿小记：把改稿原因留下来',
    captureSuggestion: '笔记本上的改稿记录（示例图）。',
    generationStatus: 'pending',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
]

const HISTORY_CONTENTS: MomentsContent[] = [
  {
    id: 'mct-1208-1',
    scheduleItemId: 'msi-1208-1',
    weekId: HISTORY_WEEK_START,
    date: '2026-12-08',
    publishOrder: 1,
    contentDirection: '场景 / 问题激活',
    topic: '周一写朋友圈前，先把素材交给本地助理',
    versions: [
      '这周开始试一个新流程：写朋友圈前，先把今天真实发生的一件事写下来，交给本地部署的 AI超级助理 出一版初稿。\n\n不为了省事就不改，恰恰相反，改稿的过程最像在和它对齐。',
      '写内容前最容易被忽略的，是手边有没有自己的资料。\n\n现在的做法：个人经历、产品资料、客户常见问题和过往作品分开放好，写之前选好这次要参考的那一份。\n\n资料是自己的，工作台也装在自己电脑上，一台电脑一套。',
      '明天要写一条产品相关的内容，今晚先把素材和资料准备好。\n\n你们写内容前，会先列提纲还是直接写？',
    ],
    versionMeta: [
      meta(0, '日常记录版', '电脑屏幕与便签（示例图）', '下一条发“改稿前后对比”。'),
      meta(1, '场景说明版', '桌面上的资料夹（示例图）'),
      meta(2, '轻互动版', ''),
    ],
    currentVersion: 0,
    manuallyEdited: false,
    usedMock: true,
    updatedAt: '2026-12-08T10:00:00.000Z',
  },
  {
    id: 'mct-1210-1',
    scheduleItemId: 'msi-1210-1',
    weekId: HISTORY_WEEK_START,
    date: '2026-12-10',
    publishOrder: 1,
    contentDirection: '产品 / 价值认知',
    topic: 'AI 写出来不像我？先把这三类资料放进去',
    versions: [
      '常有人问：AI 写出来不像我怎么办？我的经验是先把三类资料放进去：个人经历、产品资料和过往作品。\n\n资料越具体，初稿越像你。',
      '不是把工具买回来就能用。个人经历、产品资料、客户常见问题和过往作品，都是助理的参考资料；模型调用费由客户自行承担，价格 29,800 元/套。',
      '你会先整理哪一份资料：个人经历、产品资料，还是过往作品？评论区告诉我。',
    ],
    versionMeta: [
      meta(0, '真实经验版', '本地资料库界面局部（示例图）', '评论区收集大家最想整理的资料。'),
      meta(1, '产品说明版', '产品档案要点截图（示例图）'),
      meta(2, '互动提问版', ''),
    ],
    currentVersion: 1,
    manuallyEdited: false,
    usedMock: true,
    updatedAt: '2026-12-10T10:00:00.000Z',
  },
]

/* 下一周草稿（供月历和跨周切换展示） */

const DRAFT_WEEK_START = '2026-12-21'
const DRAFT_WEEK_RANGE = weekRangeOf(DRAFT_WEEK_START)

const DRAFT_WEEK_RECORD: MomentsWeekRecord = {
  id: DRAFT_WEEK_START,
  weekStart: DRAFT_WEEK_START,
  weekEnd: DRAFT_WEEK_RANGE.weekEnd,
  planningMode: 'daily',
  status: 'draft',
  businessPurpose: '围绕新一周的内容规划，准备几条内容创作与复盘方向的内容。',
  coreTasks: '草稿：准备两条内容规划场景的选题，具体待确认。',
  productRef: { id: demoProduct.id, name: demoProduct.name },
  publishSpec: { kind: 'weekly', perWeek: 4 },
  createdAt: '2026-12-17T09:00:00.000Z',
  updatedAt: '2026-12-17T09:00:00.000Z',
}

const DRAFT_ITEMS: MomentsScheduleItem[] = [
  {
    id: 'msi-1222-1',
    weekId: DRAFT_WEEK_START,
    date: '2026-12-22',
    publishOrder: 1,
    contentDirection: '真人生活',
    topic: '年底了，先把明年的内容素材整理一遍',
    captureSuggestion: '台灯下的电脑桌面（示例图）。',
    generationStatus: 'pending',
    updatedAt: '2026-12-17T09:00:00.000Z',
  },
  {
    id: 'msi-1224-1',
    weekId: DRAFT_WEEK_START,
    date: '2026-12-24',
    publishOrder: 1,
    contentDirection: '用户互动',
    topic: '平安夜，你今年最满意的一条内容是什么？',
    captureSuggestion: '',
    generationStatus: 'pending',
    updatedAt: '2026-12-17T09:00:00.000Z',
  },
]

export function createInitialWeeks(): Record<string, MomentsWeekEntry> {
  return {
    [INITIAL_WEEK_START]: {
      week: { ...INITIAL_WEEK_RECORD, productRef: { ...INITIAL_WEEK_RECORD.productRef! }, activityRef: { ...INITIAL_WEEK_RECORD.activityRef! }, publishSpec: { ...(INITIAL_WEEK_RECORD.publishSpec as { kind: 'weekly'; perWeek: number }) } },
      items: INITIAL_ITEMS.map((item) => ({ ...item })),
      contents: INITIAL_CONTENTS.map((content) => ({
        ...content,
        versions: [...content.versions],
        versionMeta: content.versionMeta.map((row) => ({ ...row })),
      })),
    },
    [HISTORY_WEEK_START]: {
      week: { ...HISTORY_WEEK_RECORD, productRef: { ...HISTORY_WEEK_RECORD.productRef! }, activityRef: { ...HISTORY_WEEK_RECORD.activityRef! }, publishSpec: { kind: 'daily', perDay: [...(HISTORY_WEEK_RECORD.publishSpec as { kind: 'daily'; perDay: number[] }).perDay] } },
      items: HISTORY_ITEMS.map((item) => ({ ...item })),
      contents: HISTORY_CONTENTS.map((content) => ({
        ...content,
        versions: [...content.versions],
        versionMeta: content.versionMeta.map((row) => ({ ...row })),
      })),
    },
    [DRAFT_WEEK_START]: {
      week: { ...DRAFT_WEEK_RECORD, productRef: { ...DRAFT_WEEK_RECORD.productRef! }, publishSpec: { kind: 'weekly', perWeek: 4 } },
      items: DRAFT_ITEMS.map((item) => ({ ...item })),
      contents: [],
    },
  }
}

/* -------------------------------------------------------------------------- */
/* 示例生成结果（排期 / 日文案 / 改写）                                         */
/* -------------------------------------------------------------------------- */

const GENERATED_PLAN_TOPICS: Record<MomentsPlanningMode, Array<{ date: string; direction: string; topic: string; capture: string }>> = {
  daily: [
    {
      date: '2026-12-14',
      direction: '真人生活',
      topic: '周一开工前，先把这周的素材列个清单',
      capture: '桌面便签与电脑（示例图）',
    },
    {
      date: '2026-12-15',
      direction: '专业价值',
      topic: 'AI 写出来不像我？先看资料准备了三件事',
      capture: '本地资料库界面局部（示例图）',
    },
    {
      date: '2026-12-16',
      direction: '用户互动',
      topic: '写内容时，你更愿意自己写还是先让 AI 出初稿？',
      capture: '',
    },
    {
      date: '2026-12-17',
      direction: '业务证明',
      topic: '客户问：AI 写出来会不会不像我？',
      capture: '客户问答笔记（示例图）',
    },
    {
      date: '2026-12-18',
      direction: '真人生活',
      topic: '周五收尾：把这一周的改稿原因收进便签',
      capture: '',
    },
  ],
  theme: [
    {
      date: '2026-12-14',
      direction: '场景 / 问题激活',
      topic: '每天写内容很费时间？先看看你把哪一步交给了工具',
      capture: '电脑桌面与便签（示例图）',
    },
    {
      date: '2026-12-15',
      direction: '产品 / 价值认知',
      topic: 'AI超级助理是什么：本地部署的 AI 工作台',
      capture: '产品档案截图（示例图）',
    },
    {
      date: '2026-12-16',
      direction: '证据与场景验证',
      topic: '一次内容创作的完整过程：给素材、出初稿、改措辞',
      capture: '工作台界面局部（示例图）',
    },
    {
      date: '2026-12-17',
      direction: '适配判断与行动准备',
      topic: '本地部署、一台电脑一套，适合哪些人？',
      capture: '产品档案要点（示例图）',
    },
    {
      date: '2026-12-18',
      direction: '真人生活',
      topic: '周五收尾：把这一周的内容片段收进抽屉',
      capture: '',
    },
  ],
}

const REVISED_PLAN_TOPICS: Array<{ topic: string; direction: string }> = [
  { topic: '周一不急着立目标，先把这周的素材收进一个资料夹', direction: '真人生活' },
  { topic: '内容创作挑选笔记：素材、资料与改稿原因', direction: '专业价值' },
  { topic: '写内容只有十分钟，你会先做哪一步？', direction: '用户互动' },
  { topic: '一次改稿前后对比：初稿和终稿差在哪', direction: '业务证明' },
  { topic: '把这一周的忙乱折好，放进周五的便签里', direction: '真人生活' },
]

export function buildPlanItems(
  form: WeekConfigFormState,
  weekId: string,
  revise = false,
): MomentsScheduleItem[] {
  const range = weekRangeOf(weekId)
  const source = GENERATED_PLAN_TOPICS[form.mode]
  const stamp = '2026-12-17T12:00:00.000Z'
  return source.map((row, index) => {
    const date = range.dates[index] ?? range.dates[0]!
    const revised = REVISED_PLAN_TOPICS[index]
    return {
      id: `${weekId}-plan-${index + 1}`,
      weekId,
      date,
      publishOrder: 1,
      contentDirection: revise && revised ? revised.direction : row.direction,
      topic: revise && revised ? revised.topic : row.topic,
      ...(row.capture ? { captureSuggestion: row.capture } : {}),
      generationStatus: 'pending',
      updatedAt: stamp,
    }
  })
}

export function createWeekRecordFromConfig(
  form: WeekConfigFormState,
  weekId: string,
  status: 'draft' | 'confirmed',
): MomentsWeekRecord {
  const range = weekRangeOf(weekId)
  const publishSpec = form.splitByDay
    ? { kind: 'daily' as const, perDay: [...form.perDay] }
    : { kind: 'weekly' as const, perWeek: form.perWeek }
  return {
    id: weekId,
    weekStart: range.weekStart,
    weekEnd: range.weekEnd,
    planningMode: form.mode,
    status,
    businessPurpose: form.businessPurpose.trim(),
    coreTasks: form.coreTasks.trim(),
    ...(form.productName.trim() ? { productRef: { id: demoProduct.id, name: form.productName.trim() } } : {}),
    ...(form.activityName.trim() ? { activityRef: { name: form.activityName.trim() } } : {}),
    publishSpec,
    createdAt: '2026-12-17T11:00:00.000Z',
    updatedAt: '2026-12-17T12:00:00.000Z',
  }
}

const DAY_COPY_ANGLES = ['真实场景版', '口语拆解版', '轻互动版'] as const

export function buildDayContentDrafts(item: MomentsScheduleItem): { versions: string[]; versionMeta: MomentsVersionMeta[] } {
  const topic = item.topic.trim() || '今天的朋友圈小记'
  const versions = [
    `今天想聊聊「${topic}」。\n\n忙起来的时候，人很容易被“今天写什么”卡住。我的办法是先把今天真实发生的一件事写下来，交给本地部署的 AI超级助理 出一版初稿，再核对事实、改措辞。`,
    `换个更口语的说法：${topic}。\n\n我自己试下来，最有用的是把动作拆小一点——先写素材，再选资料，最后改稿。改完把原因记下来，下一次助理会更懂你。\n\n工具是辅助，业务本身还是核心。`,
    `随手记一条：${topic}。\n\n今天没有特别大的道理，就是忙完一阵以后，把脑子里的事写成了几行字。资料在自己电脑上，写起来反而没那么慌。\n\n你们平时写内容，最卡在哪一步？评论区告诉我。`,
  ]
  const versionMeta = [
    meta(0, DAY_COPY_ANGLES[0], '电脑屏幕与便签同框（示例图）', '下一条接着发改稿前后对比。'),
    meta(1, DAY_COPY_ANGLES[1], '手写便签靠窗自然光（示例图）'),
    meta(2, DAY_COPY_ANGLES[2], '', '评论区收集大家写内容卡住的环节。'),
  ]
  return { versions, versionMeta }
}

export function buildRewrittenDayVersions(
  content: MomentsContent,
  instruction: string,
): { versions: string[]; versionMeta: MomentsVersionMeta[] } {
  const brief = instruction.trim().replace(/\s+/g, ' ').slice(0, 48) || '更口语化一点'
  const topic = content.topic
  const versions = [
    `按「${brief}」重新写了一版：\n\n说起「${topic}」，这次不绕弯子。AI超级助理 是本地部署的，一台电脑一套。写内容前先给素材，让它出一版初稿，再自己核对事实、改措辞。`,
    `换个切口，再写一遍「${topic}」。\n\n我把这次的重点放在一个具体动作上：把个人经历、产品资料、客户常见问题和过往作品放进本地资料库，再按改稿记录更新写作要求。\n\n（示例改写要求：${brief}）`,
    `轻一点收尾：\n\n关于「${topic}」，今天只记录一个真实瞬间——忙完手里的活，打开电脑，把今天的素材交给助理，看它先写出什么。\n\n不用每件事都讲出大道理，先从一个具体场景开始。`,
  ]
  const versionMeta = [
    meta(0, '更口语版', '电脑屏幕随手拍（示例图）', '有人问产品时再补一句真实体验。'),
    meta(1, '更具体版', '资料库界面局部（示例图）'),
    meta(2, '更松弛版', '', '不用每条都带产品，日常也可以继续。'),
  ]
  return { versions, versionMeta }
}

/* -------------------------------------------------------------------------- */
/* 运行阶段示例（只展示步骤与示例进度，不调用真实模型）                         */
/* -------------------------------------------------------------------------- */

export interface StageDef {
  id: string
  roleName: string
  roleTag: string
  headline: string
}

export const MOMENTS_PLAN_STAGES: readonly StageDef[] = [
  { id: 'normalize', roleName: '校验员', roleTag: '纯算法', headline: '正在归一化并校验规划输入' },
  { id: 'seasonal', roleName: '时令检索', roleTag: '示例步骤', headline: '正在补充节气、节日与公开热点示例' },
  { id: 'draft', roleName: '规划写手', roleTag: '示例输出', headline: '正在按规划模式形成候选排期' },
  { id: 'qc', roleName: '结构校验', roleTag: '纯算法', headline: '正在执行排期质量检查' },
  { id: 'finalize', roleName: '整理', roleTag: '纯算法', headline: '正在整理正式周排期' },
] as const

export const MOMENTS_COPY_STAGES: readonly StageDef[] = [
  { id: 'validate', roleName: '校验员', roleTag: '纯算法', headline: '正在校验已确认排期与示例人设' },
  { id: 'persona', roleName: '人设对齐', roleTag: '示例步骤', headline: '正在整理人设与当天表达节奏' },
  { id: 'versions', roleName: '文案写手', roleTag: '示例输出', headline: '正在为每条排期生成三个版本' },
  { id: 'hardcheck', roleName: '硬校验', roleTag: '示例步骤', headline: '正在检查绝对化用语与无来源数字' },
  { id: 'finalize', roleName: '整理', roleTag: '纯算法', headline: '正在整理正式文案结果' },
] as const

export const RUNNING_STREAM_SAMPLE: Record<'plan' | 'copy' | 'rewrite', string> = {
  plan: '{\n  "days": [\n    { "date": "2026-12-14", "items": [{ "publishOrder": 1, "contentDirection": "真人生活", "topic": "周一开工前，先把这周的素材列个清单" }] },\n    … 示例片段，仅用于界面预览\n  ]\n}',
  copy: '示例流式片段：\n“写内容前最容易被忽略的，是手边有没有自己的资料。我现在的做法是，先把今天的素材写下来，再交给本地部署的 AI超级助理……”',
  rewrite: '示例流式片段：\n“按你的优化意见重新组织三个版本：一版更口语，一版更具体，一版更松弛……”',
}
