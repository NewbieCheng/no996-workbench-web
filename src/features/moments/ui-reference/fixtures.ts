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
    name: '青柚小老板（示例人设）',
    role: '社区饮品店店主',
    tone: '清爽、松弛、真诚，不夸大功效',
    stylePreferences: '少用感叹号，多写具体场景和动作；不写“最”“第一”这类绝对化表达。',
    samples: '今天试了新到的青柚，切开的时候果香很轻。午后的店里没什么人，我把音乐调小了一点。',
    background: '经营一家社区饮品小店，平时会在朋友圈记录选料、试饮和店里的日常。',
  },
  {
    id: 'persona-advisor',
    name: '独立顾问阿青（示例人设）',
    role: '饮品研发顾问',
    tone: '克制、有判断、讲证据',
    stylePreferences: '先给判断，再解释为什么；只写有依据的信息，不编造数据和案例。',
    samples: '看一款低糖饮料，我会先翻到背面看配料表。顺序比广告词诚实。',
    background: '为小型饮品品牌做配方与门店培训，习惯把方法拆成可执行的步骤。',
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
    productName: '青柚气泡水',
    activityName: '午后轻盈计划（示例活动）',
    perWeek: 7,
    perDay: [1, 1, 1, 1, 1, 1, 1],
    splitByDay: false,
    businessPurpose: '把本周主题产品和真实午后场景绑在一起，让熟人先感受到清爽的饮用时刻，再自然聊到产品。',
    coreTasks: '完成 5 条不同切口的朋友圈排期：场景、认知、证据、适配与真实日常各一条，不写夸大功效。',
  }
}

/* -------------------------------------------------------------------------- */
/* 快捷创作示例                                                              */
/* -------------------------------------------------------------------------- */

export const QUICK_IDEAS: readonly string[] = [
  '午后三点，办公室最需要的不是第三杯咖啡，而是一罐带细密气泡的青柚气泡水。今天想聊聊，低糖饮料怎么挑才不踩坑。',
  '今天开罐的时候特意听了那一声“呲”，气泡细细地往上冒。忙完一轮，给自己留五分钟。',
  '朋友问我：0 蔗糖的气泡水是不是就没味道？我把青柚气泡水递给她，让她先闻一下开罐的果香。',
  '周五下班前，把桌上没写完的便签收进抽屉。这一周慢慢来，也算数。',
] as const

export const QUICK_VOICE_SAMPLE =
  '刚忙完手头的事，开了一罐青柚气泡水，气泡很细，青柚味先出来，甜度不高。'

export interface QuickSampleMaterial {
  id: string
  label: string
  content: string
  sizeLabel: string
}

export const QUICK_SAMPLE_MATERIALS: readonly QuickSampleMaterial[] = [
  {
    id: 'note-store',
    label: '门店午后实拍观察.txt',
    content: '周三下午三点，靠窗的两桌客人都在喝带冰的气泡饮；有人问起青柚口味，店员推荐了低糖款。',
    sizeLabel: 'TXT · 示例文本',
  },
  {
    id: 'note-label',
    label: '关于配料表的三句话.md',
    content: '配料表前三位是水、青柚汁、赤藓糖醇；0 蔗糖 0 脂肪；每罐约 18 kcal。',
    sizeLabel: 'Markdown · 示例文本',
  },
  {
    id: 'note-tasting',
    label: '周末新品试饮记录.txt',
    content: '六位朋友盲测青柚与蜜桃两种口味，四位选了青柚，理由集中在“不甜、有柚香”。',
    sizeLabel: 'TXT · 示例文本',
  },
] as const

export const QUICK_INITIAL_WORKS: readonly QuickWork[] = [
  {
    id: 'qw-sample-1',
    productName: '青柚气泡水',
    input: '午后三点，办公室里最需要的一点清爽。',
    variants: [
      {
        id: 'qw-sample-1-v1',
        angleTitle: '午后场景版',
        text: '午后三点，电脑右下角的时间总是走得特别慢。\n\n冰过的青柚气泡水开罐时声音很轻，细密气泡带着一点柚皮的微苦和清香，喝两口，像给忙乱的下午留了五分钟空白。',
      },
      {
        id: 'qw-sample-1-v2',
        angleTitle: '真实感受版',
        text: '最近下午不太想喝第三杯咖啡了，换成青柚气泡水，甜度低，气泡细，喝完嘴里不发黏。',
      },
    ],
    generator: 'preview-sample',
    createdAtLabel: '昨天 18:20（示例）',
  },
  {
    id: 'qw-sample-2',
    productName: '青柚气泡水',
    input: '周末和朋友在家小聚，提前冰好了一排。',
    variants: [
      {
        id: 'qw-sample-2-v1',
        angleTitle: '聚会记录版',
        text: '周末小聚，吃完火锅最抢手的不是甜饮，是冰箱里那几罐带细密气泡的青柚气泡水。0 蔗糖 0 脂肪，解腻又不齁。',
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
  businessPurpose: '让熟人先感受到青柚气泡水的真实午后场景，再自然进入私聊询问。',
  coreTasks: '围绕午后与办公场景完成 5 天朋友圈内容，保持稳定更新，避免硬广和功效承诺。',
  productRef: { id: demoProduct.id, name: demoProduct.name },
  activityRef: { name: '午后轻盈计划（示例活动）' },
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
    topic: '周一开工：你今天的续命饮品是什么？',
    captureSuggestion: '拍下办公桌一角，保留真实的光线和杯子。',
    generationStatus: 'pending',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1214-2',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-14',
    publishOrder: 2,
    contentDirection: '真人生活',
    topic: '上午十点的一罐青柚气泡水，先记录开罐那一声。',
    captureSuggestion: '气泡上浮的 3 秒特写。',
    generationStatus: 'pending',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1215-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-15',
    publishOrder: 1,
    contentDirection: '专业价值',
    topic: '低糖气泡饮怎么挑？看这三个标签就够了',
    captureSuggestion: '罐身配料表与营养成分表（示例图）。',
    generationStatus: 'ready',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1215-2',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-15',
    publishOrder: 2,
    contentDirection: '业务证明',
    topic: '午后三点，试过青柚搭配的三位上班族这样说',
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
    topic: '如果午休只能选一种口味，你会选哪一个？',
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
    topic: '收工前十分钟，把今天的琐事留在便签里。',
    captureSuggestion: '便签与桌面小物俯拍（示例图）。',
    generationStatus: 'pending',
    updatedAt: FIXED_STAMP,
  },
  {
    id: 'msi-1218-1',
    weekId: INITIAL_WEEK_START,
    date: '2026-12-18',
    publishOrder: 1,
    contentDirection: '专业价值',
    topic: '青柚气泡水里的“细密气泡”是怎么做到的？',
    captureSuggestion: '气泡上升的微距画面（示例图）。',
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
    topic: '低糖气泡饮怎么挑？看这三个标签就够了',
    versions: [
      '挑低糖气泡饮，我一般先翻到罐身背面看三件事：一是配料表前几位是什么，二是甜味从哪里来，三是每 100 毫升大概多少能量。\n\n像这款青柚气泡水，配料里有真实青柚汁和赤藓糖醇，0 蔗糖 0 脂肪，一罐约 18 kcal。不是说它多神奇，只是下午想喝点有气泡、又不想太甜的时候，它是个负担小一点的选择。\n\n买之前记得看自己的口味和配料耐受，别一次囤太多。',
      '下午三点，电脑右下角的时间总是走得特别慢。\n\n我最近的习惯是：先去接一杯常温水，再从冰箱拿一罐冰过的青柚气泡水。开罐那一声很轻，细密气泡带着一点柚皮的微苦和清香，喝两口，脑子像被重新开机。\n\n0 蔗糖 0 脂肪，午后解腻不齁。今天不劝你买，只想把这五分钟的松弛分你一半。',
      '为什么有的气泡水喝完嘴里发黏，有的却清爽？差别常在甜味剂和气泡强度。\n\n青柚气泡水用的是赤藓糖醇搭配细密气泡，入口先是青柚果香，咽下去之后嘴里不会留一层甜腻的膜。每罐约 18 kcal，适合午后加冰慢喝。\n\n当然，喜欢浓甜口感的人可能会觉得它偏清淡，这点先说在前面。',
    ],
    versionMeta: [
      meta(0, '标签避坑版', '手持罐身对准货架配料表特写（示例构图）', '评论区放一张配料表特写，不刷屏。'),
      meta(1, '午后场景版', '办公桌靠窗自然光，罐身水珠与便签同框（示例图）', '下一条动态接着发“开罐声音”，做成小连载。'),
      meta(2, '轻科普版', '青柚切片与罐身气泡微距（示例图）', '有人问口味差别时，再私聊发口味说明。'),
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
    topic: '午后三点，试过青柚搭配的三位上班族这样说',
    versions: [
      '上周把青柚气泡水分给办公室三位同事试喝，大家的反馈很一致：第一口先闻到青柚香，气泡细，甜度低，喝完不腻。\n\n当然也有人觉得偏淡，这很正常，口味本来就是主观的。\n\n我自己最喜欢的是午后加冰：凉度上来以后，柚香会更清楚。',
      '试喝时我特意准备了三杯，分别常温、加冰和加柠檬片。\n\n最后大家选得最多的是加冰：细密气泡更明显，青柚的微苦回甘也被带出来了。常温版则更适合怕凉的人。\n\n一款饮料没有标准喝法，找到自己舒服的那一杯就好。',
      '今天做了一次很小的试饮：三位同事，两罐青柚气泡水，几个一次性杯。\n\n有人爱冰的清爽，有人选常温的柔和。如果是你，会怎么喝？评论区告诉我，我下次照着试。',
    ],
    versionMeta: [
      meta(0, '真实反馈版', '三只试饮小杯与一罐产品并排（示例图）', '有人问口味差别时，再补一条口味对比。'),
      meta(1, '细节记录版', '常温 / 加冰 / 加柠檬片三种喝法俯拍（示例图）'),
      meta(2, '轻量互动版', '', '评论区收集喝法，下一条动态整理回复。'),
    ],
    currentVersion: 0,
    manuallyEdited: true,
    editedText:
      '（手动编辑示例）\n\n午后三点，办公室里最常见的三个问题：困、渴、想吃点甜的。\n\n我拿了青柚气泡水给同事试喝，大家说甜度不高、气泡很细，第一口是清楚的青柚香。也有人更喜欢常温，觉得加冰会盖住果香。\n\n没有标准答案，选你当下舒服的那一杯就好。',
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
  businessPurpose: '把青柚气泡水带进朋友聚会的真实场景，先建立好感。',
  coreTasks: '完成聚会场景与产品轻科普各一条，不硬推优惠。',
  productRef: { id: demoProduct.id, name: demoProduct.name },
  activityRef: { name: '周末小聚试饮（示例）' },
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
    topic: '周末小聚前，冰箱里先冰上两罐青柚气泡水',
    captureSuggestion: '冰箱门打开的一角，能看到并排的罐身（示例图）。',
    generationStatus: 'ready',
    updatedAt: '2026-12-06T09:00:00.000Z',
  },
  {
    id: 'msi-1210-1',
    weekId: HISTORY_WEEK_START,
    date: '2026-12-10',
    publishOrder: 1,
    contentDirection: '产品 / 价值认知',
    topic: '朋友聚会不想喝太甜，这罐可以试试',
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
    topic: '聚会结束后的冰箱收纳小记',
    captureSuggestion: '冰箱里剩下的罐身与购物袋（示例图）。',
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
    topic: '周末小聚前，冰箱里先冰上两罐青柚气泡水',
    versions: [
      '周末朋友来家里小聚，我提前一晚把青柚气泡水放进冰箱。\n\n不为了摆拍，就是想着大家吃完东西嘴里腻的时候，能有一罐带细密气泡、甜度不高的饮料。\n\n第二天果然最先空的是它。',
      '聚会前最容易被忽略的，是冰箱里有没有一瓶“解腻”的饮料。\n\n这次我提前冰了两罐青柚气泡水，真实青柚汁加细密气泡，0 蔗糖 0 脂肪。配火锅、配烤物都清爽。',
      '明天有朋友来家里吃饭，今晚的第一件事：把青柚气泡水放进冷藏。\n\n你们聚会一般会准备什么饮料？',
    ],
    versionMeta: [
      meta(0, '日常铺垫版', '冰箱门半开，罐身并排（示例图）', '第二天再发一条开罐特写。'),
      meta(1, '场景说明版', '餐桌上的饮品杯（示例图）'),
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
    topic: '朋友聚会不想喝太甜，这罐可以试试',
    versions: [
      '聚会时总有人说“不想喝太甜的”，这次我准备了青柚气泡水。\n\n甜度低，气泡细，入口先是青柚果香，配着小食喝也不抢味。',
      '不喝甜饮不代表只能喝白水。青柚气泡水 0 蔗糖 0 脂肪，每罐约 18 kcal，清爽又有气泡感。',
      '你会怎么给朋友安利一款不甜的饮料？我的答案：先递一罐冰过的，喝一口再说。',
    ],
    versionMeta: [
      meta(0, '真实场景版', '聚会桌面与小食、饮品（示例图）', '评论区收集大家的无糖饮料清单。'),
      meta(1, '卖点直给版', '罐身与营养成分表（示例图）'),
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
  businessPurpose: '用圣诞前夕的桌面布置和冬日热饮搭配，轻轻带出青柚气泡水的清爽。',
  coreTasks: '草稿：准备两条冬日场景内容，具体选题待确认。',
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
    topic: '冬日办公桌上的一罐清爽',
    captureSuggestion: '暖色台灯下的桌面一角（示例图）。',
    generationStatus: 'pending',
    updatedAt: '2026-12-17T09:00:00.000Z',
  },
  {
    id: 'msi-1224-1',
    weekId: DRAFT_WEEK_START,
    date: '2026-12-24',
    publishOrder: 1,
    contentDirection: '用户互动',
    topic: '平安夜的小聚会，你准备带点什么？',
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
      topic: '周一开工前，先给自己倒一杯温水',
      capture: '窗边水杯与便签（示例图）',
    },
    {
      date: '2026-12-15',
      direction: '专业价值',
      topic: '低糖气泡饮怎么挑？三个标签帮你看明白',
      capture: '罐身配料表特写（示例图）',
    },
    {
      date: '2026-12-16',
      direction: '用户互动',
      topic: '下午三点，你会选气泡水还是咖啡？',
      capture: '',
    },
    {
      date: '2026-12-17',
      direction: '业务证明',
      topic: '三位同事的午后试饮记录：口味与温度怎么选',
      capture: '三只试杯并排（示例图）',
    },
    {
      date: '2026-12-18',
      direction: '真人生活',
      topic: '周五收尾：把这一周的小事装进便签',
      capture: '',
    },
  ],
  theme: [
    {
      date: '2026-12-14',
      direction: '场景 / 问题激活',
      topic: '午后三点又困又渴？先看看你在喝什么',
      capture: '办公桌上的空杯与便签（示例图）',
    },
    {
      date: '2026-12-15',
      direction: '产品 / 价值认知',
      topic: '青柚气泡水是什么：真实青柚汁加细密气泡',
      capture: '罐身与青柚切片（示例图）',
    },
    {
      date: '2026-12-16',
      direction: '证据与场景验证',
      topic: '三位同事的试饮记录：加冰、常温怎么选',
      capture: '三只试杯与产品并排（示例图）',
    },
    {
      date: '2026-12-17',
      direction: '适配判断与行动准备',
      topic: '0 蔗糖 0 脂肪，哪些人更适合这一罐？',
      capture: '营养标签与配料表（示例图）',
    },
    {
      date: '2026-12-18',
      direction: '真人生活',
      topic: '周五收尾：把这一周的午后片段收进抽屉',
      capture: '',
    },
  ],
}

const REVISED_PLAN_TOPICS: Array<{ topic: string; direction: string }> = [
  { topic: '周一不急着立目标，先把桌面收出一块空白', direction: '真人生活' },
  { topic: '低糖气泡饮挑选笔记：配料表、甜味来源与能量', direction: '专业价值' },
  { topic: '午休只有十分钟，你会怎么给自己充电？', direction: '用户互动' },
  { topic: '三杯试饮的细节：常温、加冰和加一片柠檬', direction: '业务证明' },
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
    `今天想聊聊「${topic}」。\n\n忙起来的时候，人很容易忽略自己渴不渴、想不想喝点有味道的。我的办法是提前在冰箱冰一罐青柚气泡水，想吃点甜的时候不用临时纠结。\n\n真实青柚汁加细密气泡，0 蔗糖 0 脂肪，午后加冰刚刚好。`,
    `换个更口语的说法：${topic}。\n\n我自己试下来，最有用的是把动作拆小一点——先接水，再开罐，坐下来慢慢喝两口。气泡细、甜度低，嘴里不会发黏，下午继续做事也清爽。\n\n口味是很个人的事，喜欢浓甜的朋友可能会觉得它偏淡。`,
    `随手记一条：${topic}。\n\n今天没有特别大的道理，就是忙完一阵以后，给自己留了五分钟。冰过的青柚气泡水，开罐有淡淡的柚香。\n\n你们下午通常会喝点什么？评论区告诉我。`,
  ]
  const versionMeta = [
    meta(0, DAY_COPY_ANGLES[0], '桌面上的罐身与便签同框（示例图）', '下一条接着发开罐特写。'),
    meta(1, DAY_COPY_ANGLES[1], '手拿罐身靠窗自然光（示例图）'),
    meta(2, DAY_COPY_ANGLES[2], '', '评论区收集大家的下午饮品。'),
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
    `按「${brief}」重新写了一版：\n\n说起「${topic}」，这次不绕弯子。青柚气泡水最直接的感受是气泡细、甜度低，青柚香先出来，喝完嘴里不发黏。\n\n午后想喝点有味道又不想太甜的时候，可以试试加冰。`,
    `换个切口，再写一遍「${topic}」。\n\n我把这次的重点放在一个具体动作上：开罐、倒进装了冰块的杯子，看着细密气泡往上走。0 蔗糖 0 脂肪，适合喜欢清爽口感的人；偏爱浓甜的话可能会觉得偏淡。\n\n（示例改写要求：${brief}）`,
    `轻一点收尾：\n\n关于「${topic}」，今天只记录一个真实瞬间——忙完手里的活，拧开一罐冰过的青柚气泡水，听那一声轻轻的气泡声。\n\n不用每件事都讲出大道理，先照顾好这一刻的自己。`,
  ]
  const versionMeta = [
    meta(0, '更口语版', '手持罐身随手拍（示例图）', '有人问口感时再补一句真实感受。'),
    meta(1, '更具体版', '加冰与青柚切片俯拍（示例图）'),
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
  plan: '{\n  "days": [\n    { "date": "2026-12-14", "items": [{ "publishOrder": 1, "contentDirection": "真人生活", "topic": "周一开工前，先给自己倒一杯温水" }] },\n    … 示例片段，仅用于界面预览\n  ]\n}',
  copy: '示例流式片段：\n“下午三点，电脑右下角的时间总是走得特别慢。我最近的习惯是，先去接一杯常温水，再从冰箱拿一罐冰过的青柚气泡水……”',
  rewrite: '示例流式片段：\n“按你的优化意见重新组织三个版本：一版更口语，一版更具体，一版更松弛……”',
}
