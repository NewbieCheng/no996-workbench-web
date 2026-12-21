/**
 * Restored main-branch UI for 视频脚本 / 直播脚本.
 *
 * The primary action executes through the host-owned `context.execution`
 * adapter and only backfills a completed result. Drafts are stored through the
 * injected `studioStorage` history controller; handing a draft to the official
 * conversation remains an explicit secondary action and never auto-sends.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioPageProps,
  StudioReference,
} from '../types.ts'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarBind,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  useStudioHistory,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import restoredCss from './shared/restored.css'
import scriptLabCss from './script-lab.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import { StudioToastStack } from './shared/StudioToast.tsx'

const RESTORED_PAGE_CSS = `${restoredCss}\n${scriptLabCss}`

/* ------------------------------------------------------------------ */
/* Data (kept local so the restored page has no legacy imports)        */
/* ------------------------------------------------------------------ */

type ScriptMode = 'video' | 'live'
type PageView = 'work' | 'history'
type NoticeTone = 'info' | 'ok' | 'warning' | 'error'

type VideoGoal = '获客' | '人设' | '观点干货' | '转化'
type LiveGoal = '获客' | '流量' | '成交'

const VIDEO_GOALS: readonly VideoGoal[] = ['获客', '人设', '观点干货', '转化']
const LIVE_GOALS: readonly LiveGoal[] = ['获客', '流量', '成交']

const GOAL_HINTS: Record<string, string> = {
  获客: '引导加微信、留资、咨询',
  人设: '让观众理解并相信你',
  观点干货: '讲清一个判断和一个方法',
  转化: '讲清交付、证据与下一步',
  流量: '涨粉、破播放、引发评论',
  成交: '建立信任、拉升下单',
}

const VIDEO_PLATFORMS = ['抖音', '视频号', '小红书', '快手'] as const
const LIVE_PLATFORMS = ['抖音', '视频号', '淘宝', '快手'] as const

interface DurationOption {
  readonly label: string
  readonly seconds: number
  readonly num: string
  readonly unit: string
}

const VIDEO_DURATIONS: readonly DurationOption[] = [
  { label: '30秒', seconds: 30, num: '30', unit: '秒' },
  { label: '60秒', seconds: 60, num: '60', unit: '秒' },
  { label: '120秒', seconds: 120, num: '120', unit: '秒' },
  { label: '180秒', seconds: 180, num: '180', unit: '秒' },
  { label: '300秒', seconds: 300, num: '300', unit: '秒' },
]

const LIVE_DURATIONS: readonly DurationOption[] = [
  { label: '5分钟', seconds: 300, num: '5', unit: '分钟' },
  { label: '15分钟', seconds: 900, num: '15', unit: '分钟' },
  { label: '30分钟', seconds: 1800, num: '30', unit: '分钟' },
  { label: '1小时', seconds: 3600, num: '1', unit: '小时' },
  { label: '2小时', seconds: 7200, num: '2', unit: '小时' },
]

const VIDEO_EXAMPLES = ['儿童保温杯', '租房投影仪', '宠物自动喂食器']
const LIVE_EXAMPLES = ['秋冬护手霜', '平价羽绒服', '办公室颈椎枕']

const PLATFORM_HINTS: Record<ScriptMode, Record<string, string>> = {
  video: { 抖音: '前 3 秒留人', 视频号: '熟人转发', 小红书: '重体验干货', 快手: '口语信任' },
  live: { 抖音: '流量场', 视频号: '私域转化', 淘宝: '成交场', 快手: '老铁经济' },
}

const VIDEO_QUICK_SEGMENTS = [
  '生活场景',
  '人物对话',
  '痛点场景',
  '操作演示',
  '产品植入',
  '卖点与证据',
  '自然引导',
  '行动号召',
] as const

const LIVE_QUICK_SEGMENTS = [
  '开场暖场',
  '产品介绍',
  '痛点共鸣',
  '互动问答',
  '实物演示',
  '信任证据',
  '福利发放',
  '促单环节',
  '复盘收尾',
] as const

interface StructureSegment {
  readonly name: string
  readonly purpose: string
  readonly share: number
}

interface StructureOption {
  readonly id: string
  readonly name: string
  readonly summary: string
  readonly recommended?: boolean
  readonly segments: readonly StructureSegment[]
}

const VIDEO_STRUCTURES: Record<VideoGoal, readonly StructureOption[]> = {
  获客: [
    {
      id: 'acq-audience-callout',
      name: '人群点名型',
      summary: '身份、阶段与问题都明确时，直接点名人群',
      segments: [
        { name: '点名人群', purpose: '点名具体人群与所处阶段，让目标观众认出自己', share: 0.18 },
        { name: '具体困境', purpose: '还原一个正在发生的具体困境，不用抽象痛点', share: 0.22 },
        { name: '原因判断', purpose: '解释一个可能原因，区分已知事实与判断', share: 0.2 },
        { name: '可执行办法', purpose: '给出一个观众今天就能执行的小办法', share: 0.22 },
        { name: '沟通入口', purpose: '引导到一个真实、唯一的沟通入口', share: 0.18 },
      ],
    },
    {
      id: 'acq-problem-diagnosis',
      name: '问题诊断型',
      summary: '观众知道结果不理想，但不知道卡在哪一步',
      segments: [
        { name: '症状提问', purpose: '提出观众能对号入座的问题症状', share: 0.16 },
        { name: '检查清单', purpose: '给出具体检查项，数量与正文一致', share: 0.24 },
        { name: '检查原理', purpose: '解释这些检查项为什么与问题有关', share: 0.2 },
        { name: '先做一步', purpose: '提供一个可以立刻先做的动作', share: 0.22 },
        { name: '进一步诊断', purpose: '引导观众继续诊断，只留一个真实入口', share: 0.18 },
      ],
    },
    {
      id: 'acq-scene-rescue',
      name: '场景急救型',
      summary: '面对临近任务、直播、汇报等真实紧急情境',
      segments: [
        { name: '紧急场景', purpose: '还原真实紧急场景，不编造截止时间', share: 0.18 },
        { name: '低效代价', purpose: '指出一个低效做法与代价，无依据不虚构损失', share: 0.2 },
        { name: '最小方案', purpose: '给出能立即执行的最小方案', share: 0.26 },
        { name: '简单演示', purpose: '用现有素材或步骤做一次简单演示', share: 0.2 },
        { name: '下一步行动', purpose: '引导一个真实、可执行的下一步', share: 0.16 },
      ],
    },
  ],
  人设: [
    {
      id: 'persona-turning-point',
      name: '经历转折型',
      summary: '创业、转行、认知变化或方法形成',
      segments: [
        { name: '过去的想法', purpose: '交代过去的想法或做法，且由本人确认', share: 0.18 },
        { name: '真实事件', purpose: '说明真实发生的事件或问题', share: 0.22 },
        { name: '关键转折', purpose: '呈现改变判断的那一次具体经历', share: 0.22 },
        { name: '现在的做法', purpose: '说明现在实际怎么做，可执行可验证', share: 0.2 },
        { name: '对观众的意义', purpose: '提炼对观众有启发的一点，不升华成普遍规律', share: 0.18 },
      ],
    },
    {
      id: 'persona-behind-scenes',
      name: '工作幕后型',
      summary: '项目交付、备课、方案修改、测试与客服',
      segments: [
        { name: '工作现场', purpose: '展示真实工作现场或正在做的任务', share: 0.2 },
        { name: '具体难点', purpose: '指出一个具体、可描述的难点', share: 0.2 },
        { name: '处理过程', purpose: '展示本人实际采取的处理过程', share: 0.26 },
        { name: '判断标准', purpose: '说明检查细节与判断标准', share: 0.18 },
        { name: '真实体会', purpose: '表达真实工作体会，不总结成鸡汤', share: 0.16 },
      ],
    },
  ],
  观点干货: [
    {
      id: 'opinion-step-teaching',
      name: '步骤教学型',
      summary: '工具教程、实操教学、SOP 与方法分享',
      segments: [
        { name: '明确任务', purpose: '明确观众要完成的任务与结果', share: 0.16 },
        { name: '输入材料', purpose: '说明开始前需要的输入或材料', share: 0.18 },
        { name: '操作步骤', purpose: '按顺序拆解操作步骤，动词可执行', share: 0.3 },
        { name: '完成结果', purpose: '展示步骤完成后的输出或判断结果', share: 0.2 },
        { name: '边界与常见错误', purpose: '提醒关键边界、常见错误与适用条件', share: 0.16 },
      ],
    },
    {
      id: 'opinion-counterintuitive',
      name: '反常识论证型',
      summary: '纠正误区、表达专业判断或认知升级',
      segments: [
        { name: '反常识判断', purpose: '提出与常见认知不同的具体判断', share: 0.2 },
        { name: '常见做法的合理处', purpose: '承认常见做法里真实有效的部分', share: 0.18 },
        { name: '适用条件与局限', purpose: '指出它的适用条件与局限', share: 0.2 },
        { name: '有依据的例子', purpose: '用有依据的例子论证，不编造研究或数据', share: 0.24 },
        { name: '更合适的做法', purpose: '给出更合适、可操作的做法', share: 0.18 },
      ],
    },
  ],
  转化: [
    {
      id: 'conv-pain-solution',
      name: '痛点解决型（PAS）',
      summary: '咨询服务、陪跑、问题导向的课程或产品',
      segments: [
        { name: '具体问题', purpose: '提出具体问题，不放大焦虑', share: 0.16 },
        { name: '现实影响', purpose: '说明有资料支持的现实影响', share: 0.18 },
        { name: '解决机制', purpose: '解释产品或服务如何回应这个问题', share: 0.24 },
        { name: '实际交付与边界', purpose: '介绍实际交付内容与服务边界', share: 0.22 },
        { name: '适配与唯一行动', purpose: '说明适配条件并引导唯一行动', share: 0.2 },
      ],
    },
    {
      id: 'conv-delivery-demo',
      name: '交付演示型',
      summary: '工具、模板、课程、工作台或服务方案',
      segments: [
        { name: '真实交付物', purpose: '展示用户最终会拿到的真实交付物', share: 0.24 },
        { name: '可用于什么', purpose: '说明交付物能用于什么任务', share: 0.16 },
        { name: '使用演示', purpose: '演示实际实现过程或使用步骤', share: 0.24 },
        { name: '交付清单与边界', purpose: '列清交付内容、适用条件与边界', share: 0.2 },
        { name: '唯一行动', purpose: '引导一个清楚、可执行的行动', share: 0.16 },
      ],
    },
  ],
}

const LIVE_STRUCTURES: readonly StructureOption[] = [
  {
    id: 'live-five-chapter',
    name: '固定五章',
    summary: '开场暖场 → 产品介绍 → 痛点共鸣 → 促单环节 → 复盘收尾',
    recommended: true,
    segments: [
      { name: '开场暖场', purpose: '留住划过人群，建立第一印象并拉升互动停留', share: 0.1 },
      { name: '产品介绍', purpose: '讲透核心卖点与痛点解决，树立购买信心', share: 0.25 },
      { name: '痛点共鸣', purpose: '结合真实生活场景深挖痛点与决策障碍', share: 0.2 },
      { name: '促单环节', purpose: '解释真实条件、证据与购买顾虑，给出清楚的行动', share: 0.3 },
      { name: '复盘收尾', purpose: '总结核心优势，引导关注与下场预告', share: 0.15 },
    ],
  },
  {
    id: 'live-single-product',
    name: '单品爆破',
    summary: '开场留人 → 痛点场景 → 产品演示 → 信任证据 → 福利说明 → 促单收尾',
    segments: [
      { name: '开场留人', purpose: '快速说明本场主题与对象', share: 0.1 },
      { name: '痛点场景', purpose: '还原真实使用场景与痛点', share: 0.18 },
      { name: '产品演示', purpose: '展示产品使用过程与效果', share: 0.24 },
      { name: '信任证据', purpose: '展示可核验的材质、售后或案例', share: 0.16 },
      { name: '福利说明', purpose: '讲清真实福利条件与库存', share: 0.14 },
      { name: '促单收尾', purpose: '回应顾虑并引导下单', share: 0.18 },
    ],
  },
  {
    id: 'live-knowledge',
    name: '知识直播',
    summary: '开场提问 → 问题拆解 → 方法讲解 → 案例演示 → 答疑互动 → 复盘收尾',
    segments: [
      { name: '开场提问', purpose: '用问题引发共鸣并说明本场主题', share: 0.1 },
      { name: '问题拆解', purpose: '拆解问题原因与判断依据', share: 0.18 },
      { name: '方法讲解', purpose: '讲清可执行的方法与步骤', share: 0.26 },
      { name: '案例演示', purpose: '用真实或标注假设的案例演示', share: 0.2 },
      { name: '答疑互动', purpose: '回应评论区问题并互动', share: 0.14 },
      { name: '复盘收尾', purpose: '总结要点并引导关注', share: 0.12 },
    ],
  },
  {
    id: 'live-qna',
    name: '答疑直播',
    summary: '开场暖场 → 常见问题一 → 常见问题二 → 现场答疑 → 行动引导 → 复盘收尾',
    segments: [
      { name: '开场暖场', purpose: '说明答疑范围与节奏', share: 0.1 },
      { name: '常见问题一', purpose: '回答第一个高频问题', share: 0.2 },
      { name: '常见问题二', purpose: '回答第二个高频问题', share: 0.2 },
      { name: '现场答疑', purpose: '挑选评论区问题现场解答', share: 0.24 },
      { name: '行动引导', purpose: '给出清楚的下一步行动', share: 0.14 },
      { name: '复盘收尾', purpose: '总结并预告下一场', share: 0.12 },
    ],
  },
]

const PROCESS_STAGES: readonly { readonly no: number; readonly name: string; readonly tag: string }[] = [
  { no: 1, name: '预填', tag: 'AI 轻量' },
  { no: 2, name: '策划员', tag: 'AI' },
  { no: 3, name: '结构师', tag: 'AI + 检索' },
  { no: 4, name: '编剧', tag: 'AI' },
  { no: 5, name: '硬校验', tag: '纯算法' },
  { no: 6, name: '评审', tag: '独立 AI' },
  { no: 7, name: '编辑', tag: 'AI 循环' },
  { no: 8, name: '定稿', tag: '纯算法' },
]

/* ------------------------------------------------------------------ */
/* Local state types                                                   */
/* ------------------------------------------------------------------ */

export interface RestoredVideoSegment {
  readonly id: string
  readonly name: string
  readonly purpose: string
  readonly spoken: string
  readonly visual: string
}

export interface RestoredLiveSegment {
  readonly id: string
  readonly name: string
  readonly purpose: string
  readonly spoken: string
  readonly action: string
}

export interface RestoredLiveProduct {
  readonly id: string
  readonly name: string
  readonly note: string
}

interface ScriptDraftConfig {
  readonly mode: ScriptMode
  readonly product: string
  readonly durationSec: number
  readonly goal: string
  readonly platform: string
  readonly structureId: string
  readonly customStructure: string
  readonly intro: string
  readonly audience: string
  readonly sellingPoints: string
  readonly pain: string
  readonly strength: number
  readonly mustWords: string
  readonly bannedWords: string
  readonly refGood: string
  readonly refCompetitor: string
  readonly offer: string
  readonly interactionNodes: number
}

export interface RestoredVideoScriptStudioProps extends StudioPageProps {
  /** Optional local seed for previews / SSR verification; never presented as generated output. */
  readonly initialSegments?: readonly RestoredVideoSegment[]
}

export interface RestoredLiveScriptStudioProps extends StudioPageProps {
  /** Optional local seed for previews / SSR verification; never presented as generated output. */
  readonly initialSegments?: readonly RestoredLiveSegment[]
  readonly initialProducts?: readonly RestoredLiveProduct[]
}

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function resolveStructures(mode: ScriptMode, goal: string): readonly StructureOption[] {
  if (mode === 'video') {
    return VIDEO_STRUCTURES[goal as VideoGoal] ?? VIDEO_STRUCTURES['获客']
  }
  return LIVE_STRUCTURES
}

function splitStructureText(text: string): string[] {
  return text
    .split(/[+＋]/)
    .map((part) => part.trim())
    .filter(Boolean)
}

function videoTargetChars(seconds: number): number {
  return Math.round((seconds * 25) / 6)
}

function strengthText(value: number): string {
  if (value < 34) return '软种草'
  if (value < 67) return '平衡'
  return '强促单'
}

function durationOptions(mode: ScriptMode): readonly DurationOption[] {
  return mode === 'video' ? VIDEO_DURATIONS : LIVE_DURATIONS
}

function durationLabelOf(mode: ScriptMode, seconds: number): string {
  const hit = durationOptions(mode).find((item) => item.seconds === seconds)
  if (hit) return hit.label
  return mode === 'video' ? `${seconds}秒` : `${Math.max(1, Math.round(seconds / 60))}分钟`
}

function defaultStructureId(mode: ScriptMode, goal: string): string {
  return resolveStructures(mode, goal)[0]?.id ?? 'custom'
}

function createInitialConfig(mode: ScriptMode, context: StudioPageProps['context']): ScriptDraftConfig {
  const isVideo = mode === 'video'
  const goals = isVideo ? VIDEO_GOALS : LIVE_GOALS
  const platforms = isVideo ? VIDEO_PLATFORMS : LIVE_PLATFORMS
  const prefill = context?.prefill
  const prefillGoal = prefill?.goal
  const prefillPlatform = prefill?.platform
  const goal = prefillGoal && (goals as readonly string[]).includes(prefillGoal)
    ? prefillGoal
    : (isVideo ? '获客' : '成交')
  const platform = prefillPlatform && (platforms as readonly string[]).includes(prefillPlatform)
    ? prefillPlatform
    : '抖音'
  return {
    mode,
    product: (prefill?.topic ?? prefill?.productText ?? '').trim(),
    durationSec: isVideo ? 60 : 1800,
    goal,
    platform,
    structureId: defaultStructureId(mode, goal),
    customStructure: '',
    intro: '',
    audience: prefill?.params?.['audience'] ?? '',
    sellingPoints: prefill?.params?.['sellingPoints'] ?? '',
    pain: prefill?.params?.['pain'] ?? '',
    strength: 50,
    mustWords: '',
    bannedWords: '',
    refGood: '',
    refCompetitor: '',
    offer: '',
    interactionNodes: 3,
  }
}

function nextLocalId(prefix: string, existing: readonly { readonly id: string }[]): string {
  const used = new Set(existing.map((item) => item.id))
  let n = existing.length + 1
  let id = `${prefix}-${n}`
  while (used.has(id)) {
    n += 1
    id = `${prefix}-${n}`
  }
  return id
}

function optionalFieldCount(config: ScriptDraftConfig): number {
  const isVideo = config.mode === 'video'
  const checks = [
    Boolean(config.intro.trim()),
    Boolean(config.audience.trim()),
    Boolean(config.sellingPoints.trim()),
    Boolean(config.pain.trim()),
    config.strength !== 50,
    Boolean(config.mustWords.trim()),
    Boolean(config.bannedWords.trim()),
    Boolean(config.refGood.trim()),
    Boolean(config.refCompetitor.trim()),
    !isVideo && Boolean(config.offer.trim()),
    !isVideo && config.interactionNodes !== 3,
  ]
  return (isVideo ? checks.slice(0, 8) : checks).filter(Boolean).length
}

function structureSummaryLines(config: ScriptDraftConfig): { name: string; purpose: string; share?: number }[] {
  const structures = resolveStructures(config.mode, config.goal)
  if (config.structureId === 'custom') {
    return splitStructureText(config.customStructure).map((name) => ({ name, purpose: '自定义环节' }))
  }
  const structure = structures.find((item) => item.id === config.structureId) ?? structures[0]
  return structure ? structure.segments.map((seg) => ({ ...seg })) : []
}

function buildVideoDraftText(config: ScriptDraftConfig, segments: readonly RestoredVideoSegment[]): string {
  const structures = resolveStructures('video', config.goal)
  const structure = structures.find((item) => item.id === config.structureId)
  const structureLabel = config.structureId === 'custom'
    ? (config.customStructure.trim() || '自定义结构（未填写）')
    : structure
      ? `${structure.name}（${structure.segments.map((seg) => seg.name).join(' + ')}）`
      : '未指定'
  const lines = [
    '【视频脚本草稿】',
    `产品/主题：${config.product.trim()}`,
    `时长：${durationLabelOf('video', config.durationSec)}（目标字数约 ${videoTargetChars(config.durationSec)} 字）`,
    `目标：${config.goal}`,
    `平台：${config.platform}`,
    `结构：${structureLabel}`,
    `转化强度：${strengthText(config.strength)}（${config.strength}）`,
  ]
  if (config.intro.trim()) lines.push(`产品介绍：${config.intro.trim()}`)
  if (config.audience.trim()) lines.push(`目标人群：${config.audience.trim()}`)
  if (config.sellingPoints.trim()) lines.push(`核心卖点：${config.sellingPoints.trim()}`)
  if (config.pain.trim()) lines.push(`用户痛点：${config.pain.trim()}`)
  if (config.mustWords.trim()) lines.push(`必须出现：${config.mustWords.trim()}`)
  if (config.bannedWords.trim()) lines.push(`避免出现：${config.bannedWords.trim()}`)
  if (config.refGood.trim()) lines.push(`参考脚本（自己）：${config.refGood.trim()}`)
  if (config.refCompetitor.trim()) lines.push(`对标脚本：${config.refCompetitor.trim()}`)
  if (segments.length) {
    lines.push('', `当前分镜（${segments.length} 段）：`)
    segments.forEach((seg, index) => {
      lines.push(`${index + 1}. ${seg.name.trim() || '未命名分镜'}${seg.purpose.trim() ? `（${seg.purpose.trim()}）` : ''}`)
      lines.push(`   口播：${seg.spoken.trim() || '（未填写）'}`)
      if (seg.visual.trim()) lines.push(`   画面：${seg.visual.trim()}`)
    })
  } else {
    lines.push('', '分镜：暂无。请按上面的配置生成可拍摄分镜与口播，不要虚构产品事实。')
  }
  return lines.join('\n')
}

function buildLiveDraftText(
  config: ScriptDraftConfig,
  segments: readonly RestoredLiveSegment[],
  products: readonly RestoredLiveProduct[],
): string {
  const structures = resolveStructures('live', config.goal)
  const structure = structures.find((item) => item.id === config.structureId)
  const structureLabel = config.structureId === 'custom'
    ? (config.customStructure.trim() || '自定义结构（未填写）')
    : structure
      ? `${structure.name}（${structure.segments.map((seg) => seg.name).join(' + ')}）`
      : '未指定'
  const lines = [
    '【直播脚本草稿】',
    `产品/主题：${config.product.trim()}`,
    `时长：${durationLabelOf('live', config.durationSec)}`,
    `目标：${config.goal}`,
    `平台：${config.platform}`,
    `结构：${structureLabel}`,
    `转化强度：${strengthText(config.strength)}（${config.strength}）`,
    `互动节点数量：${config.interactionNodes}`,
  ]
  if (config.intro.trim()) lines.push(`产品介绍：${config.intro.trim()}`)
  if (config.audience.trim()) lines.push(`目标人群：${config.audience.trim()}`)
  if (config.sellingPoints.trim()) lines.push(`核心卖点：${config.sellingPoints.trim()}`)
  if (config.pain.trim()) lines.push(`用户痛点：${config.pain.trim()}`)
  if (config.offer.trim()) lines.push(`福利或优惠（真实）：${config.offer.trim()}`)
  if (config.mustWords.trim()) lines.push(`必须出现：${config.mustWords.trim()}`)
  if (config.bannedWords.trim()) lines.push(`避免出现：${config.bannedWords.trim()}`)
  const namedProducts = products.filter((item) => item.name.trim() || item.note.trim())
  if (namedProducts.length) {
    lines.push('', `本场商品（${namedProducts.length} 个）：`)
    namedProducts.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.name.trim() || '未命名商品'}${item.note.trim() ? ` — ${item.note.trim()}` : ''}`)
    })
  }
  if (segments.length) {
    lines.push('', `当前环节（${segments.length} 个）：`)
    segments.forEach((seg, index) => {
      lines.push(`${index + 1}. ${seg.name.trim() || '未命名环节'}${seg.purpose.trim() ? `（${seg.purpose.trim()}）` : ''}`)
      lines.push(`   口播：${seg.spoken.trim() || '（未填写）'}`)
      lines.push(`   互动与动作：${seg.action.trim() || '（未填写）'}`)
    })
  } else {
    lines.push('', '环节：暂无。请按上面的配置生成可开播的章节脚本、提词稿与控场清单。')
  }
  return lines.join('\n')
}

function buildVideoCopyText(segments: readonly RestoredVideoSegment[]): string {
  return segments
    .map((seg, index) => {
      const head = `${index + 1}. ${seg.name.trim() || '未命名分镜'}`
      const visual = seg.visual.trim() ? `\n画面：${seg.visual.trim()}` : ''
      return `${head}${visual}\n${seg.spoken.trim()}`
    })
    .join('\n\n')
}

function buildLiveCopyText(segments: readonly RestoredLiveSegment[]): string {
  return segments
    .map((seg, index) => {
      const head = `第 ${index + 1} 章 ${seg.name.trim() || '未命名环节'}`
      const action = seg.action.trim() ? `\n互动与动作：${seg.action.trim()}` : ''
      return `${head}${action}\n${seg.spoken.trim()}`
    })
    .join('\n\n')
}

/* ------------------------------------------------------------------ */
/* Execution helpers, draft snapshots and history persistence          */
/* ------------------------------------------------------------------ */

function pickScriptRef(refs: readonly StudioReference[] | undefined, candidate: unknown): StudioReference | null {
  if (typeof candidate !== 'string' || !candidate) return null
  return refs?.find((ref) => ref.id === candidate) ?? null
}

function scriptRefDisplay(ref: StudioReference | null): string {
  if (!ref) return ''
  return ref.version ? `${ref.label}（${ref.version}）` : ref.label
}

function scriptItems(outcome: StudioExecutionOutcome) {
  // EditableText commits only on blur; the current snapshot cannot see typing yet.
  if (typeof document !== 'undefined' && document.activeElement?.matches('.slr-editable')) {
    throw Error('正在编辑脚本，请在官方会话查看候选')
  }
  if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整脚本候选')
  return outcome.items.map(item => {
    if (!item.text?.trim()) throw Error('脚本候选为空')
    return item.text
  })
}

function pendingStatusLabel(status: string | undefined): string {
  if (status === 'accepted') return '已受理'
  if (status === 'processing') return '处理中'
  if (status === 'input-required') return '需要你补充确认'
  return '等待官方返回'
}

type ScriptDraftSource = NonNullable<StudioHistoryEntry<unknown>['source']>

function aiSourceFromOutcome(outcome: StudioExecutionOutcome): ScriptDraftSource {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

function normalizeScriptConfig(raw: unknown, mode: ScriptMode): ScriptDraftConfig {
  const base = createInitialConfig(mode, undefined)
  const value = raw && typeof raw === 'object' ? raw as Partial<ScriptDraftConfig> : {}
  const goals = mode === 'video' ? VIDEO_GOALS : LIVE_GOALS
  const platforms = mode === 'video' ? VIDEO_PLATFORMS : LIVE_PLATFORMS
  const rawDuration = Number(value.durationSec)
  const durationSec = durationOptions(mode).some((option) => option.seconds === rawDuration) ? rawDuration : base.durationSec
  const goal = typeof value.goal === 'string' && (goals as readonly string[]).includes(value.goal) ? value.goal : base.goal
  const platform = typeof value.platform === 'string' && (platforms as readonly string[]).includes(value.platform)
    ? value.platform
    : base.platform
  const structures = resolveStructures(mode, goal)
  const rawStructure = typeof value.structureId === 'string' ? value.structureId : ''
  const structureId = rawStructure === 'custom' || structures.some((item) => item.id === rawStructure)
    ? rawStructure
    : defaultStructureId(mode, goal)
  const rawStrength = Number(value.strength)
  const rawNodes = Number(value.interactionNodes)
  const text = (candidate: unknown, max: number): string => (typeof candidate === 'string' ? candidate.slice(0, max) : '')
  return {
    mode,
    product: text(value.product, 200),
    durationSec,
    goal,
    platform,
    structureId,
    customStructure: text(value.customStructure, 500),
    intro: text(value.intro, 400),
    audience: text(value.audience, 200),
    sellingPoints: text(value.sellingPoints, 1000),
    pain: text(value.pain, 1000),
    strength: Number.isFinite(rawStrength) ? Math.max(0, Math.min(100, Math.round(rawStrength))) : 50,
    mustWords: text(value.mustWords, 400),
    bannedWords: text(value.bannedWords, 400),
    refGood: text(value.refGood, 4000),
    refCompetitor: text(value.refCompetitor, 4000),
    offer: text(value.offer, 400),
    interactionNodes: Number.isFinite(rawNodes) ? Math.max(1, Math.min(5, Math.round(rawNodes))) : 3,
  }
}

function normalizeVideoSegments(raw: unknown): RestoredVideoSegment[] {
  const list = Array.isArray(raw) ? raw : []
  const result: RestoredVideoSegment[] = []
  const seen = new Set<string>()
  for (let index = 0; index < list.length && result.length < 100; index += 1) {
    const item = list[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 80) : `v-saved-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`.slice(0, 80)
    seen.add(id)
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    result.push({
      id,
      name: text(record.name, 120),
      purpose: text(record.purpose, 300),
      spoken: text(record.spoken, 20000),
      visual: text(record.visual, 2000),
    })
  }
  return result
}

function normalizeLiveSegments(raw: unknown): RestoredLiveSegment[] {
  const list = Array.isArray(raw) ? raw : []
  const result: RestoredLiveSegment[] = []
  const seen = new Set<string>()
  for (let index = 0; index < list.length && result.length < 100; index += 1) {
    const item = list[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 80) : `l-saved-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`.slice(0, 80)
    seen.add(id)
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    result.push({
      id,
      name: text(record.name, 120),
      purpose: text(record.purpose, 300),
      spoken: text(record.spoken, 20000),
      action: text(record.action, 2000),
    })
  }
  return result
}

function normalizeLiveProducts(raw: unknown): RestoredLiveProduct[] {
  const list = Array.isArray(raw) ? raw : []
  const result: RestoredLiveProduct[] = []
  const seen = new Set<string>()
  for (let index = 0; index < list.length && result.length < 100; index += 1) {
    const item = list[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 80) : `p-saved-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`.slice(0, 80)
    seen.add(id)
    result.push({
      id,
      name: typeof record.name === 'string' ? record.name.slice(0, 120) : '',
      note: typeof record.note === 'string' ? record.note.slice(0, 500) : '',
    })
  }
  return result
}

interface VideoScriptDraft {
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredVideoSegment[]
  readonly editedIds: readonly string[]
  readonly personaOn: boolean
  readonly resultOrigin: 'manual' | 'ai'
  readonly showResult: boolean
}

interface LiveScriptDraft {
  readonly config: ScriptDraftConfig
  readonly segments: readonly RestoredLiveSegment[]
  readonly products: readonly RestoredLiveProduct[]
  readonly editedIds: readonly string[]
  readonly personaOn: boolean
  readonly resultOrigin: 'manual' | 'ai'
  readonly showResult: boolean
}

function normalizeVideoDraft(raw: unknown): VideoScriptDraft {
  const value = raw && typeof raw === 'object' ? raw as Partial<VideoScriptDraft> : {}
  const segments = normalizeVideoSegments(value.segments)
  const validIds = new Set(segments.map((segment) => segment.id))
  const rawEdited: unknown = value.editedIds
  const editedIds = Array.isArray(rawEdited)
    ? Array.from(new Set(rawEdited.filter((id): id is string => typeof id === 'string' && validIds.has(id))))
    : []
  return {
    config: normalizeScriptConfig(value.config, 'video'),
    segments,
    editedIds,
    personaOn: Boolean(value.personaOn),
    resultOrigin: value.resultOrigin === 'ai' ? 'ai' : 'manual',
    showResult: Boolean(value.showResult) || segments.length > 0,
  }
}

function normalizeLiveDraft(raw: unknown): LiveScriptDraft {
  const value = raw && typeof raw === 'object' ? raw as Partial<LiveScriptDraft> : {}
  const segments = normalizeLiveSegments(value.segments)
  const validIds = new Set(segments.map((segment) => segment.id))
  const rawEdited: unknown = value.editedIds
  const editedIds = Array.isArray(rawEdited)
    ? Array.from(new Set(rawEdited.filter((id): id is string => typeof id === 'string' && validIds.has(id))))
    : []
  return {
    config: normalizeScriptConfig(value.config, 'live'),
    segments,
    products: normalizeLiveProducts(value.products),
    editedIds,
    personaOn: Boolean(value.personaOn),
    resultOrigin: value.resultOrigin === 'ai' ? 'ai' : 'manual',
    showResult: Boolean(value.showResult) || segments.length > 0,
  }
}

function videoDraftTitle(data: VideoScriptDraft): string {
  return data.config.product.trim() || '视频脚本草稿'
}

function videoDraftSummary(data: VideoScriptDraft): string {
  return `${data.segments.length} 个分镜 · ${data.config.goal} · ${data.config.platform}`
}

function videoReferenceText(data: VideoScriptDraft): string {
  return buildVideoCopyText(data.segments).trim()
}

function liveDraftTitle(data: LiveScriptDraft): string {
  return data.config.product.trim() || '直播脚本草稿'
}

function liveDraftSummary(data: LiveScriptDraft): string {
  return `${data.segments.length} 个环节 · ${data.products.length} 个商品 · ${data.config.goal} · ${data.config.platform}`
}

function liveReferenceText(data: LiveScriptDraft): string {
  return buildLiveCopyText(data.segments).trim()
}

interface ScriptPersistenceOptions<T> {
  readonly context: StudioPageProps['context']
  readonly actions: StudioPageProps['actions']
  readonly pageId: 'video-script' | 'live-script'
  readonly pageLabel: string
  readonly draftId: string
  readonly snapshot: T
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => T
  readonly applyNormalized: (next: T) => void
  readonly titleOf: (data: T) => string
  readonly summaryOf: (data: T) => string
  readonly referenceTextOf: (data: T) => string
  readonly onWork: () => void
}

function useScriptPersistence<T>(options: ScriptPersistenceOptions<T>) {
  const {
    context, actions, pageId, pageLabel, draftId, snapshot, snapshotJson, composing,
    normalize, applyNormalized, titleOf, summaryOf, referenceTextOf, onWork,
  } = options
  const history = useStudioHistory<T>(context, pageId)
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: T } | null>(null)

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote !== undefined && remote !== null && snapshotJson === initialSnapshotJsonRef.current) {
      const next = normalize(remote)
      applyNormalized(next)
      lastSavedJsonRef.current = JSON.stringify(next)
    } else if (remote !== undefined && remote !== null) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, normalize, applyNormalized])

  const persistSnapshot = useCallback(async (
    json: string,
    data: T,
    source?: StudioHistoryEntry<T>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          draftId, titleOf(currentData), currentData, summaryOf(currentData), source ?? { kind: 'manual' },
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [draftId, titleOf, summaryOf])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(titleOf(snapshot), snapshot, summaryOf(snapshot), { kind: 'manual' })
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot, titleOf, summaryOf])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<T>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    const next = normalize(entry.data)
    applyNormalized(next)
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      titleOf(adopted),
      adopted,
      `${summaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork, summaryOf, titleOf])

  const handleContinue = useCallback((entry: StudioHistoryEntry<T>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, `${pageLabel} · 历史原会话`)
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions, pageLabel])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = referenceTextOf(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的脚本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将结果放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制结果，请在官方输入框粘贴后由你发送。'
          : '未能引用该结果，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }, [actions, normalize, referenceTextOf])

  const handleDeleteEntry = useCallback(async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const handleClearHistory = useCallback(async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const persistCompletedVersion = useCallback(async (
    data: T,
    source: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = titleOf(data)
    const baseSummary = summaryOf(data)
    const summary = summarySuffix ? `${baseSummary} · ${summarySuffix}` : baseSummary
    const draftOk = await controller.saveDraft(draftId, title, data, summary, source)
    if (draftOk) lastSavedJsonRef.current = JSON.stringify(data)
    const saved = await controller.save(title, data, summary, source)
    return saved !== null
  }, [draftId, summaryOf, titleOf])

  return {
    history,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
    persistCompletedVersion,
  }
}

/* ------------------------------------------------------------------ */
/* Icons (inline SVG, no dependency)                                   */
/* ------------------------------------------------------------------ */

type IconName =
  | 'chevron'
  | 'copy'
  | 'refresh'
  | 'trash'
  | 'plus'
  | 'play'
  | 'pause'
  | 'user'
  | 'expand'
  | 'sparkles'
  | 'clapper'
  | 'left'
  | 'right'
  | 'close'
  | 'list'

function Icon({ name, size = 14, className }: { readonly name: IconName; readonly size?: number; readonly className?: string }) {
  let body: ReactNode = null
  switch (name) {
    case 'chevron':
      body = <path d="M5 7.5l5 5 5-5" />
      break
    case 'copy':
      body = (
        <>
          <rect x="7" y="7" width="9" height="9" rx="2" />
          <path d="M5 13h-.5A1.5 1.5 0 0 1 3 11.5v-7A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5V5" />
        </>
      )
      break
    case 'refresh':
      body = (
        <>
          <path d="M16 10a6 6 0 1 1-1.8-4.3" />
          <path d="M16 4v4h-4" />
        </>
      )
      break
    case 'trash':
      body = <path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6M8.5 9v4M11.5 9v4" />
      break
    case 'plus':
      body = <path d="M10 4v12M4 10h12" />
      break
    case 'play':
      body = <path d="M7 4.5l8 5.5-8 5.5z" fill="currentColor" stroke="none" />
      break
    case 'pause':
      body = <path d="M7 5v10M13 5v10" />
      break
    case 'user':
      body = (
        <>
          <circle cx="10" cy="7" r="2.8" />
          <path d="M4.5 16.5c.6-2.8 2.5-4.2 5.5-4.2s4.9 1.4 5.5 4.2" />
        </>
      )
      break
    case 'expand':
      body = <path d="M7 3.5H3.5V7M13 3.5h3.5V7M7 16.5H3.5V13M13 16.5h3.5V13" />
      break
    case 'sparkles':
      body = (
        <>
          <path d="M10 3l1.1 3.1L14 7.2l-2.9 1.1L10 11.4 8.9 8.3 6 7.2l2.9-1.1z" />
          <path d="M15.2 12.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
        </>
      )
      break
    case 'clapper':
      body = (
        <>
          <rect x="3" y="7" width="14" height="9" rx="1.6" />
          <path d="M3.5 7l1.6-3 12 2.4-1.2 2.6" />
        </>
      )
      break
    case 'left':
      body = <path d="M12 4.5L6.5 10l5.5 5.5" />
      break
    case 'right':
      body = <path d="M8 4.5l5.5 5.5L8 15.5" />
      break
    case 'close':
      body = <path d="M5 5l10 10M15 5L5 15" />
      break
    case 'list':
      body = <path d="M5 6h10M5 10h10M5 14h7" />
      break
    default:
      body = null
  }
  return (
    <svg
      className={`slr-icon${className ? ` ${className}` : ''}`}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {body}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Inline editable text (contenteditable, SSR-safe)                    */
/* ------------------------------------------------------------------ */

interface EditableTextProps {
  readonly value: string
  readonly onCommit: (next: string) => void
  readonly ariaLabel: string
  readonly placeholder?: string
  readonly className?: string
  readonly singleLine?: boolean
}

function EditableText({ value, onCommit, ariaLabel, placeholder, className, singleLine }: EditableTextProps) {
  const ref = useRef<HTMLDivElement | null>(null)
  const focused = useRef(false)
  const lastValue = useRef(value)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (focused.current) {
      lastValue.current = value
      return
    }
    if (value !== lastValue.current || el.textContent !== value) {
      el.textContent = value
      lastValue.current = value
    }
  }, [value])

  const insertPlainText = (target: HTMLDivElement, text: string) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return
    const selection = window.getSelection()
    if (!selection || !selection.rangeCount) return
    const range = selection.getRangeAt(0)
    range.deleteContents()
    const node = document.createTextNode(text)
    range.insertNode(node)
    range.setStartAfter(node)
    range.collapse(true)
    selection.removeAllRanges()
    selection.addRange(range)
    target.normalize()
  }

  return (
    <div
      ref={ref}
      className={`slr-editable${className ? ` ${className}` : ''}`}
      contentEditable
      role="textbox"
      aria-multiline={!singleLine}
      aria-label={ariaLabel}
      data-placeholder={placeholder ?? ''}
      data-empty={!value ? '' : undefined}
      spellCheck={false}
      suppressContentEditableWarning
      onFocus={() => {
        focused.current = true
      }}
      onBlur={() => {
        focused.current = false
        const next = ref.current?.textContent ?? ''
        if (next !== lastValue.current) {
          lastValue.current = next
          onCommit(next)
        }
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          event.currentTarget.blur()
          return
        }
        if (!event.nativeEvent.isComposing && event.key === 'Enter') {
          if (singleLine) {
            event.preventDefault()
            event.currentTarget.blur()
            return
          }
          event.preventDefault()
          insertPlainText(event.currentTarget, '\n')
        }
      }}
      onPaste={(event) => {
        event.preventDefault()
        const text = event.clipboardData.getData('text/plain')
        if (singleLine) {
          insertPlainText(event.currentTarget, text.replace(/\s+/g, ' '))
        } else {
          insertPlainText(event.currentTarget, text)
        }
      }}
    >
      {value}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Header / tabs / persona switch                                      */
/* ------------------------------------------------------------------ */

interface HeaderProps {
  readonly titleId: string
  readonly mode: ScriptMode
  readonly view: PageView
  readonly onViewChange: (next: PageView) => void
  readonly personaOn: boolean
  readonly onTogglePersona: () => void
  readonly onBack?: () => void
}

function ScriptPageHeader({
  titleId,
  mode,
  view,
  onViewChange,
  personaOn,
  onTogglePersona,
  onBack,
}: HeaderProps) {
  const isVideo = mode === 'video'
  return (
    <RestoredHeader
      titleId={titleId}
      title={isVideo ? '爆款视频脚本' : '直播脚本'}
      onBack={onBack}
      leading={
        <div className="slr-tabs no996-topbarSeg" role="tablist" aria-label="页面视图">
          <button
            type="button"
            role="tab"
            className="slr-tab"
            aria-selected={view === 'work'}
            onClick={() => onViewChange('work')}
          >
            创作
          </button>
          <button
            type="button"
            role="tab"
            className="slr-tab"
            aria-selected={view === 'history'}
            onClick={() => onViewChange('history')}
          >
            历史
          </button>
        </div>
      }
      compact={
        <RestoredSelect
          variant="topbar"
          ariaLabel="页面视图"
          value={view}
          options={[
            { value: 'work', label: '创作' },
            { value: 'history', label: '历史' },
          ]}
          onChange={(value) => onViewChange(value as PageView)}
        />
      }
      actions={
        <RestoredTopbarBind
          className="slr-persona"
          active={personaOn}
          ariaPressed={personaOn}
          ariaLabel={personaOn ? '已选用人设，点击关闭' : '未选用人设，点击开启'}
          title="控制本次执行是否附带可用的人设引用或人设文本"
          onClick={onTogglePersona}
        >
          <Icon name="user" size={14} />
          <span>{personaOn ? '已附加人设' : '未附加人设'}</span>
          <span className="slr-switch" aria-hidden="true" />
        </RestoredTopbarBind>
      }
    />
  )
}

/* ------------------------------------------------------------------ */
/* Process / flow panel (honest: never claims completed stages)        */
/* ------------------------------------------------------------------ */

function ProcessPanel({
  mode,
  phase,
  originAi,
}: {
  readonly mode: ScriptMode
  readonly phase: string
  readonly originAi: boolean
}) {
  const badge = phase === 'running'
    ? '执行中'
    : phase === 'pending'
      ? '等待官方会话'
      : phase === 'cancelled'
        ? '已取消'
        : phase === 'error'
          ? '执行失败'
          : originAi
            ? '官方结果已回填'
            : '未执行'
  return (
    <section className="slr-process" aria-label="创作流程">
      <div className="slr-process__head">
        <h3>
          <Icon name="sparkles" size={16} />
          创作过程
          <span className="slr-process__badge">{badge}</span>
        </h3>
        <span className="slr-timechip">仅展示角色分工参考，不伪造分阶段进度</span>
      </div>
      <ol className="slr-process__flow">
        {PROCESS_STAGES.map((stage) => (
          <li key={stage.no} className="slr-process__step">
            <b>{stage.no}</b>
            {stage.name}
          </li>
        ))}
      </ol>
      <p className="slr-process__hint">
        {originAi
          ? '上方脚本由一次官方会话返回并回填；本页不展示未回传的分阶段状态，也不会伪造完成记录、时间码或指标。'
          : mode === 'video'
            ? '本页通过一次官方会话生成视频脚本；不会伪造预填、策划、结构、编剧、校验或评审的分阶段状态。'
            : '本页通过一次官方会话生成直播脚本；不会伪造策划、结构、编剧、校验或评审的分阶段状态。'}
      </p>
      <details className="slr-process__details">
        <summary className="slr-process__summary">
          <Icon name="list" size={14} />
          看看这一稿是怎么做出来的
        </summary>
        <ul className="slr-process__rows">
          {PROCESS_STAGES.map((stage) => (
            <li key={stage.no} className="slr-process__row">
              <span>
                <b>{stage.no}</b>
                {stage.name}
                <em>{stage.tag}</em>
              </span>
              <small>{phase === 'running' ? '执行中' : '未回传分阶段状态'}</small>
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Input form (shared between video / live, skinned by root class)     */
/* ------------------------------------------------------------------ */

interface ScriptInputFormProps {
  readonly mode: ScriptMode
  readonly config: ScriptDraftConfig
  readonly onConfigChange: (patch: Partial<ScriptDraftConfig>) => void
  readonly advancedOpen: boolean
  readonly onToggleAdvanced: () => void
  readonly breakdownOpen: boolean
  readonly onToggleBreakdown: () => void
  readonly executionReady: boolean
  readonly executionReason?: string
  readonly running: boolean
  readonly handoffAvailable: boolean
  readonly canHandoff: boolean
  readonly handoffSending: boolean
  readonly onGenerate: () => void
  readonly onCancel: () => void
  readonly onHandoff: () => void
  readonly onReset: () => void
  readonly liveProducts?: readonly RestoredLiveProduct[]
  readonly onAddProduct?: () => void
  readonly onUpdateProduct?: (id: string, patch: Partial<RestoredLiveProduct>) => void
  readonly onRemoveProduct?: (id: string) => void
}

function ScriptInputForm({
  mode,
  config,
  onConfigChange,
  advancedOpen,
  onToggleAdvanced,
  breakdownOpen,
  onToggleBreakdown,
  executionReady,
  executionReason,
  running,
  handoffAvailable,
  canHandoff,
  handoffSending,
  onGenerate,
  onCancel,
  onHandoff,
  onReset,
  liveProducts,
  onAddProduct,
  onUpdateProduct,
  onRemoveProduct,
}: ScriptInputFormProps) {
  const isVideo = mode === 'video'
  const durations = durationOptions(mode)
  const goals = isVideo ? VIDEO_GOALS : LIVE_GOALS
  const platforms = isVideo ? VIDEO_PLATFORMS : LIVE_PLATFORMS
  const structures = resolveStructures(mode, config.goal)
  const selectedStructure = structures.find((item) => item.id === config.structureId) ?? structures[0]
  const isCustom = config.structureId === 'custom'
  const customNames = splitStructureText(config.customStructure)
  const quickSegments = isVideo ? VIDEO_QUICK_SEGMENTS : LIVE_QUICK_SEGMENTS
  const maxSegments = isVideo ? 7 : 10
  const examples = isVideo ? VIDEO_EXAMPLES : LIVE_EXAMPLES
  const changedCount = optionalFieldCount(config)
  const targetChars = videoTargetChars(config.durationSec)
  const strength = strengthText(config.strength)
  const canSubmit = config.product.trim().length > 0
  const primaryLabel = running
    ? (isVideo ? '正在生成视频脚本…' : '正在生成直播脚本…')
    : executionReady
      ? (isVideo ? '生成视频脚本' : '生成直播脚本')
      : 'AI 执行未就绪'
  const primaryDisabled = !executionReady || !canSubmit || running

  const filledParts = [
    { label: '人群', value: config.audience.trim() },
    { label: '卖点', value: config.sellingPoints.trim() },
    { label: '痛点', value: config.pain.trim() },
  ].filter((part) => part.value)

  function selectGoal(nextGoal: string) {
    const nextStructures = resolveStructures(mode, nextGoal)
    const patch: { goal: string; structureId?: string } = { goal: nextGoal }
    if (config.structureId !== 'custom' && !nextStructures.some((item) => item.id === config.structureId)) {
      patch.structureId = nextStructures[0]?.id ?? 'custom'
    }
    onConfigChange(patch)
  }

  function addCustomSegment(name: string) {
    if (customNames.includes(name) || customNames.length >= maxSegments) return
    onConfigChange({ customStructure: [...customNames, name].join(' + ') })
  }

  return (
    <form
      className="slr-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onGenerate()
      }}
    >
      <section className="slr-inputCard" aria-label={isVideo ? '视频脚本输入' : '直播脚本输入'}>
        <div className="slr-box">
          <span className="slr-box__tag">{isVideo ? '竖屏 9:16' : '直播中'}</span>
          <input
            className="slr-box__input"
            value={config.product}
            maxLength={60}
            autoComplete="off"
            aria-label={isVideo ? '要推的产品或主题' : '要卖的产品或主题'}
            placeholder={isVideo ? '输入要推的产品或主题，例如：儿童保温杯' : '输入本场要卖的产品或主题，例如：秋冬护手霜'}
            onChange={(event) => onConfigChange({ product: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                onGenerate()
              }
            }}
          />
          <button
            type="submit"
            className="slr-box__go"
            data-studio-primary=""
            data-script-primary=""
            disabled={primaryDisabled}
            aria-label={primaryLabel}
            title={
              !executionReady
                ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
                : !canSubmit
                  ? '先填写产品或主题'
                  : '调用官方 AI 执行生成脚本并回填本页'
            }
          >
            {primaryLabel}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginTop: 8 }}>
          {running ? (
            <button type="button" className="slr-btn slr-btn--sm" onClick={onCancel}>
              取消执行
            </button>
          ) : null}
          <button
            type="button"
            className="slr-btn slr-btn--sm"
            data-script-handoff=""
            disabled={!canHandoff || handoffSending || running}
            title={
              !handoffAvailable
                ? '当前宿主未提供 AI 对话交接入口'
                : !canHandoff
                  ? '先填写产品或主题，或手动添加内容'
                  : '仅把当前草稿带到官方 AI 对话（不会自动发送）'
            }
            onClick={onHandoff}
          >
            {handoffSending ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
          </button>
        </div>

        {!executionReady ? (
          <p className="slr-note slr-note--warn" role="note">
            AI 执行未就绪：{executionReason || '当前宿主未提供可用的 AI 执行入口'}。你仍可手动添加
            {isVideo ? '分镜' : '直播环节与商品'}并编辑当前草稿
            {handoffAvailable ? '；也可以仅把草稿带到 AI 对话（不会自动发送）。' : '。'}
          </p>
        ) : null}

        <div className="slr-basic">
          <div className="slr-basic__row" role="group" aria-label={isVideo ? '视频时长' : '直播时长'}>
            <span>时长</span>
            <div className="slr-pills">
              {durations.map((item) => (
                <button
                  key={item.seconds}
                  type="button"
                  className="slr-chip"
                  aria-pressed={config.durationSec === item.seconds}
                  onClick={() => onConfigChange({ durationSec: item.seconds })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="slr-basic__row" role="group" aria-label="流量目标">
            <span>目标</span>
            <div className="slr-pills">
              {goals.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  className="slr-chip"
                  aria-pressed={config.goal === goal}
                  title={GOAL_HINTS[goal]}
                  onClick={() => selectGoal(goal)}
                >
                  {goal}
                </button>
              ))}
            </div>
          </div>
          <div className="slr-basic__row" role="group" aria-label="发布平台">
            <span>平台</span>
            <div className="slr-pills">
              {platforms.map((platform) => (
                <button
                  key={platform}
                  type="button"
                  className="slr-chip"
                  aria-pressed={config.platform === platform}
                  title={PLATFORM_HINTS[mode][platform]}
                  onClick={() => onConfigChange({ platform })}
                >
                  {platform}
                </button>
              ))}
            </div>
          </div>
          <div className="slr-basic__row" role="group" aria-label="脚本结构">
            <span>结构</span>
            <div className="slr-pills">
              {structures.map((structure) => (
                <button
                  key={structure.id}
                  type="button"
                  className="slr-chip"
                  aria-pressed={config.structureId === structure.id}
                  title={structure.summary}
                  onClick={() => onConfigChange({ structureId: structure.id })}
                >
                  {structure.name}
                  {structure.recommended ? <em className="slr-chip__rec">推荐</em> : null}
                </button>
              ))}
              <button
                type="button"
                className="slr-chip"
                aria-pressed={isCustom}
                onClick={() => onConfigChange({ structureId: 'custom' })}
              >
                自定义
              </button>
              <button
                type="button"
                className="slr-link"
                aria-expanded={breakdownOpen}
                onClick={onToggleBreakdown}
              >
                {breakdownOpen ? '收起结构拆解' : isVideo ? '结构拆解' : '结构预览'}
              </button>
            </div>
          </div>
        </div>

        {isCustom ? (
          <div className="slr-customStruct">
            <label>
              <span>自定义结构（用 + 分隔，至少 2 段，最多 {maxSegments} 段）</span>
              <input
                className="slr-input"
                value={config.customStructure}
                maxLength={120}
                placeholder={
                  isVideo
                    ? '例如：痛点场景 + 操作演示 + 卖点与证据 + 自然引导'
                    : '例如：开场暖场 + 产品介绍 + 互动问答 + 促单环节 + 复盘收尾'
                }
                onChange={(event) => onConfigChange({ customStructure: event.target.value })}
              />
            </label>
            <div className="slr-quick">
              <span>快捷添加：</span>
              {quickSegments
                .filter((name) => !customNames.includes(name))
                .map((name) => (
                  <button key={name} type="button" onClick={() => addCustomSegment(name)}>
                    +{name}
                  </button>
                ))}
            </div>
          </div>
        ) : null}

        {breakdownOpen ? (
          <div className="slr-breakdown" role="region" aria-label="结构拆解">
            <div className="slr-breakdown__head">
              <b>
                {isCustom
                  ? `自定义结构（${customNames.length} 段）`
                  : selectedStructure
                    ? `${selectedStructure.name}：${selectedStructure.summary}`
                    : '未选择结构'}
              </b>
              <span>结构参考，非生成结果；当前不显示伪造的时间码与指标</span>
            </div>
            {structureSummaryLines(config).length ? (
              <ol className="slr-breakdown__list">
                {structureSummaryLines(config).map((seg, index) => (
                  <li key={`${seg.name}-${index}`} className="slr-breakdown__item">
                    <span className="slr-breakdown__name">
                      {String(index + 1).padStart(2, '0')} {seg.name}
                    </span>
                    <span className="slr-breakdown__purpose">{seg.purpose}</span>
                    {typeof seg.share === 'number' ? (
                      <span className="slr-breakdown__share">{Math.round(seg.share * 100)}%</span>
                    ) : (
                      <span className="slr-breakdown__share">参考</span>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="slr-breakdown__purpose">
                {isCustom ? '在上方输入环节名称，或点快捷添加。' : '选择「自定义」后可自定义环节。'}
              </p>
            )}
          </div>
        ) : null}

        <p className="slr-sum">
          将按 <b>{durationLabelOf(mode, config.durationSec)}</b>、<b>{config.goal}</b>、<b>{strength}</b> 生成。
          {filledParts.length ? (
            <>
              {' '}已填写：
              {filledParts.map((part, index) => (
                <span key={part.label}>
                  {index > 0 ? '，' : ''}
                  {part.label} <b>{part.value}</b>
                </span>
              ))}
              。
            </>
          ) : null}
          {isVideo ? (
            <>
              {' '}目标字数约 <b>{targetChars}</b> 字。
            </>
          ) : null}
        </p>

        <div className="slr-exs">
          <span>试试：</span>
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              className="slr-link"
              onClick={() => onConfigChange({ product: example })}
            >
              {example}
            </button>
          ))}
          <span className="slr-exs__spacer" />
          <button type="button" className="slr-link" onClick={onReset}>
            重置
          </button>
        </div>

        <div className="slr-adv">
          <div className="slr-struct__line">
            <button
              type="button"
              className="slr-chip slr-chip--adv"
              aria-expanded={advancedOpen}
              onClick={onToggleAdvanced}
            >
              <Icon name="chevron" size={13} className={`slr-chip__chevron${advancedOpen ? ' is-open' : ''}`} />
              {advancedOpen
                ? `收起更多设置${changedCount ? `（已填 ${changedCount} 项）` : ''}`
                : `更多设置（选填）${changedCount ? ` · 已填 ${changedCount} 项` : ''}`}
            </button>
            <span className="slr-form__group-hint">留空的字段将由接入后的 Agent 推断，写了的不会被覆盖。</span>
          </div>

          {advancedOpen ? (
            <div className="slr-adv__grid">
              <div className="slr-adv__group">
                <h4>内容</h4>
                <label className="slr-field">
                  <span>产品一句话介绍</span>
                  <input
                    className="slr-input"
                    maxLength={160}
                    value={config.intro}
                    placeholder="一句话说清产品是什么、适合谁"
                    onChange={(event) => onConfigChange({ intro: event.target.value })}
                  />
                </label>
                <label className="slr-field">
                  <span>目标人群</span>
                  <input
                    className="slr-input"
                    maxLength={60}
                    value={config.audience}
                    placeholder="留空则由接入后的 Agent 推断"
                    onChange={(event) => onConfigChange({ audience: event.target.value })}
                  />
                </label>
                <label className="slr-field">
                  <span>核心卖点</span>
                  <textarea
                    className="slr-textarea"
                    maxLength={300}
                    value={config.sellingPoints}
                    placeholder="留空则由接入后的 Agent 推断；多条换行分隔"
                    onChange={(event) => onConfigChange({ sellingPoints: event.target.value })}
                  />
                </label>
                <label className="slr-field">
                  <span>用户痛点</span>
                  <textarea
                    className="slr-textarea"
                    maxLength={300}
                    value={config.pain}
                    placeholder="留空则由接入后的 Agent 推断"
                    onChange={(event) => onConfigChange({ pain: event.target.value })}
                  />
                </label>
              </div>

              <div className="slr-adv__group">
                <h4>风格</h4>
                <label className="slr-field">
                  <span>
                    转化强度 <em>{strength}</em>
                  </span>
                  <input
                    className="slr-range"
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={config.strength}
                    aria-label="转化强度"
                    onChange={(event) => onConfigChange({ strength: Number(event.target.value) })}
                  />
                  <span className="slr-range__scale">
                    <span>软种草</span>
                    <span>{config.strength}</span>
                    <span>强促单</span>
                  </span>
                </label>
                {!isVideo ? (
                  <>
                    <label className="slr-field">
                      <span>福利或优惠（只填真实的）</span>
                      <textarea
                        className="slr-textarea"
                        maxLength={200}
                        value={config.offer}
                        placeholder="留空则脚本不会编造库存与限时"
                        onChange={(event) => onConfigChange({ offer: event.target.value })}
                      />
                    </label>
                    <label className="slr-field">
                      <span>互动节点数量</span>
                      <input
                        className="slr-range"
                        type="range"
                        min={1}
                        max={5}
                        step={1}
                        value={config.interactionNodes}
                        aria-label="互动节点数量"
                        onChange={(event) => onConfigChange({ interactionNodes: Number(event.target.value) })}
                      />
                      <span className="slr-range__scale">
                        <span>1 个</span>
                        <span>{config.interactionNodes} 个</span>
                        <span>5 个</span>
                      </span>
                    </label>
                  </>
                ) : null}
              </div>

              <div className="slr-adv__group">
                <h4>用词</h4>
                <label className="slr-field">
                  <span>必须出现</span>
                  <textarea
                    className="slr-textarea"
                    maxLength={200}
                    value={config.mustWords}
                    placeholder="多个词用顿号或换行分隔"
                    onChange={(event) => onConfigChange({ mustWords: event.target.value })}
                  />
                </label>
                <label className="slr-field">
                  <span>避免出现</span>
                  <textarea
                    className="slr-textarea"
                    maxLength={200}
                    value={config.bannedWords}
                    placeholder="多个词用顿号或换行分隔"
                    onChange={(event) => onConfigChange({ bannedWords: event.target.value })}
                  />
                </label>
              </div>

              <div className="slr-adv__group slr-adv--wide">
                <h4>参考</h4>
                <label className="slr-field">
                  <span>你自己表现好的脚本（学节奏与语气，不照抄）</span>
                  <textarea
                    className="slr-textarea"
                    maxLength={1200}
                    value={config.refGood}
                    placeholder="可选；贴一段你满意的脚本"
                    onChange={(event) => onConfigChange({ refGood: event.target.value })}
                  />
                </label>
                <label className="slr-field">
                  <span>对标账号脚本（只用于对比差异）</span>
                  <textarea
                    className="slr-textarea"
                    maxLength={1200}
                    value={config.refCompetitor}
                    placeholder="可选"
                    onChange={(event) => onConfigChange({ refCompetitor: event.target.value })}
                  />
                </label>
              </div>
            </div>
          ) : null}
        </div>

        {!isVideo ? (
          <section className="slr-products" aria-label="本场商品">
            <div className="slr-products__head">
              <h4>本场商品（手写清单）</h4>
              <span>手动维护并随草稿自动保存；不会自动生成讲解或伪造库存价格。</span>
            </div>
            {liveProducts && liveProducts.length ? (
              <ul className="slr-products__list">
                {liveProducts.map((product, index) => (
                  <li key={product.id} className="slr-products__row">
                    <input
                      className="slr-input"
                      aria-label={`第 ${index + 1} 个商品名称`}
                      value={product.name}
                      maxLength={60}
                      placeholder="商品名称"
                      onChange={(event) => onUpdateProduct?.(product.id, { name: event.target.value })}
                    />
                    <input
                      className="slr-input"
                      aria-label={`第 ${index + 1} 个商品备注`}
                      value={product.note}
                      maxLength={120}
                      placeholder="卖点 / 价格 / 库存备注（可选）"
                      onChange={(event) => onUpdateProduct?.(product.id, { note: event.target.value })}
                    />
                    <button
                      type="button"
                      className="slr-btn slr-btn--sm slr-btn--danger"
                      aria-label={`删除第 ${index + 1} 个商品`}
                      onClick={() => onRemoveProduct?.(product.id)}
                    >
                      <Icon name="trash" size={13} />
                      删除
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="slr-products__empty">还没有商品。可手动添加本场要讲的产品。</p>
            )}
            <div>
              <button type="button" className="slr-btn slr-btn--sm" onClick={onAddProduct}>
                <Icon name="plus" size={13} />
                添加商品
              </button>
            </div>
          </section>
        ) : null}

      </section>
    </form>
  )
}

/* ------------------------------------------------------------------ */
/* Video workspace: sticky phone + storyboard + process panel          */
/* ------------------------------------------------------------------ */

interface VideoWorkspaceProps {
  readonly product: string
  readonly segments: readonly RestoredVideoSegment[]
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onAdd: () => void
  readonly onRemove: (id: string) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredVideoSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredVideoSegment) => void
}

function VideoWorkspaceView({
  product,
  segments,
  editedIds,
  rewriteAvailable,
  running,
  onAdd,
  onRemove,
  onUpdate,
  onCopy,
  onAlternate,
}: VideoWorkspaceProps) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const previousLength = useRef(segments.length)

  useEffect(() => {
    if (segments.length > previousLength.current) {
      setActive(segments.length - 1)
    } else if (active > segments.length - 1) {
      setActive(Math.max(0, segments.length - 1))
    }
    previousLength.current = segments.length
  }, [segments.length, active])

  useEffect(() => {
    if (!playing || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setInterval(() => {
      setActive((prev) => {
        const next = prev + 1
        if (next >= segments.length) {
          setPlaying(false)
          return prev
        }
        return next
      })
    }, 2300)
    return () => window.clearInterval(timer)
  }, [playing, segments.length])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

  const current = segments.length ? segments[Math.min(active, segments.length - 1)] : null

  return (
    <div className="slr-vid">
      <div className="slr-phone-wrap">
        {current ? (
          <div className="slr-phone" role="img" aria-label="竖屏手机预览">
            <div className="slr-phone__meta">
              <span className="slr-phone__seg-tag">
                {String(active + 1).padStart(2, '0')} · {current.name.trim() || '未命名分镜'}
              </span>
              <span className="slr-phone__timecode">当前稿</span>
            </div>
            <div className="slr-phone__body">
              <p
                className={`slr-phone__cap${
                  current.spoken.length > 80
                    ? ' slr-phone__cap--compact'
                    : current.spoken.length > 40
                      ? ' slr-phone__cap--medium'
                      : ''
                }`}
              >
                {current.spoken.trim() || '这一段还没有口播内容。'}
              </p>
            </div>
            {current.visual.trim() ? (
              <div className="slr-phone__hint">
                <div className="slr-phone__hint-label">
                  <Icon name="clapper" size={11} />
                  <span>画面：</span>
                </div>
                <div className="slr-phone__hint-text">{current.visual.trim()}</div>
              </div>
            ) : null}
            <div className="slr-phone__bar">
              {segments.map((seg, index) => (
                <button
                  key={seg.id}
                  type="button"
                  style={{ flex: 1 }}
                  data-on={index === active || undefined}
                  aria-label={`跳到第 ${index + 1} 段：${seg.name.trim() || '未命名分镜'}`}
                  aria-pressed={index === active}
                  onClick={() => {
                    setPlaying(false)
                    setActive(index)
                  }}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="slr-phone slr-phone--empty" role="img" aria-label="竖屏手机预览（暂无分镜）">
            <div className="slr-phone__meta">
              <span className="slr-phone__seg-tag">竖屏 9:16</span>
              <span className="slr-phone__timecode">当前稿</span>
            </div>
            <div className="slr-phone__body">
              <p className="slr-phone__cap slr-phone__cap--compact">添加分镜后，这里会显示当前段口播。</p>
            </div>
            <div className="slr-phone__bar" aria-hidden="true">
              <span />
            </div>
          </div>
        )}
        <div className="slr-phone__play">
          <button
            type="button"
            className={`slr-btn slr-btn--sm slr-phone__play-btn${playing ? ' slr-phone__play-btn--active' : ''}`}
            aria-pressed={playing}
            disabled={segments.length < 2}
            title={segments.length < 2 ? '至少两段分镜后可预演节奏' : '本地预演节奏（不代表真实时长）'}
            onClick={() => {
              if (segments.length < 2) return
              if (!playing) setActive(0)
              setPlaying((prev) => !prev)
            }}
          >
            <Icon name={playing ? 'pause' : 'play'} size={12} />
            <span>{playing ? '暂停预演' : '预演节奏'}</span>
          </button>
        </div>
      </div>

      <RestoredColumnDivider
        className="slr-vid-divider"
        label="调整视频预览与分镜列表宽度"
        previewSelector=".slr-phone-wrap"
        widthVariable="--slr-preview-width"
        defaultWidth={290}
        minWidth={220}
        minMainWidth={420}
        maxPreviewRatio={0.45}
      />

      <div className="slr-story" aria-label="分镜列表">
        {segments.length === 0 ? (
          <div className="slr-empty">
            <h3>还没有分镜</h3>
            <p>
              手动添加一条分镜，或填好上方主题后点击「生成视频脚本」。
              {product.trim() ? ` 当前主题：${product.trim()}。` : ' 当前还没有填写主题。'}
            </p>
            <button type="button" className="slr-btn slr-btn--sm slr-btn--primary" onClick={onAdd}>
              <Icon name="plus" size={13} />
              添加分镜
            </button>
          </div>
        ) : (
          segments.map((seg, index) => (
            <article
              key={seg.id}
              className="slr-story__row"
              data-sel={index === active || undefined}
              tabIndex={0}
              aria-label={`第 ${index + 1} 段 ${seg.name.trim() || '未命名分镜'}`}
              onClick={() => setActive(index)}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  setActive(index)
                }
              }}
            >
              <div className="slr-story__no">
                <b>{String(index + 1).padStart(2, '0')}</b>
                <span>草稿</span>
              </div>
              <div className="slr-story__main">
                <div className="slr-story__head">
                  <EditableText
                    value={seg.name}
                    onCommit={(next) => onUpdate(seg.id, { name: next.trim() || '未命名分镜' })}
                    ariaLabel={`第 ${index + 1} 段名称`}
                    placeholder="分镜名称"
                    className="slr-story__name"
                    singleLine
                  />
                  {seg.purpose.trim() ? <span className="slr-story__purpose">{seg.purpose.trim()}</span> : null}
                  {editedIds.has(seg.id) ? <span className="slr-flag">已手工修改</span> : null}
                </div>
                <EditableText
                  value={seg.spoken}
                  onCommit={(next) => onUpdate(seg.id, { spoken: next })}
                  ariaLabel={`第 ${index + 1} 段口播，可直接编辑`}
                  placeholder="写下这一段的台词或口播…"
                  className="slr-story__spoken"
                />
                <div className="slr-story__visualRow">
                  <span className="slr-story__visualLabel">画面：</span>
                  <EditableText
                    value={seg.visual}
                    onCommit={(next) => onUpdate(seg.id, { visual: next })}
                    ariaLabel={`第 ${index + 1} 段画面提示`}
                    placeholder="补充画面提示（可选）"
                    className="slr-story__visual"
                    singleLine
                  />
                </div>
                <div className="slr-story__tools">
                  <button
                    type="button"
                    className="slr-btn slr-btn--sm"
                    onClick={(event) => {
                      event.stopPropagation()
                      onCopy(seg.spoken.trim() || seg.name.trim())
                    }}
                  >
                    <Icon name="copy" size={13} />
                    复制
                  </button>
                  <button
                    type="button"
                    className="slr-btn slr-btn--sm"
                    disabled={!rewriteAvailable || running}
                    title={
                      !rewriteAvailable
                        ? 'AI 执行未就绪，暂不能换一版'
                        : running
                          ? '当前有任务执行中'
                          : '调用官方 AI 改写这一段口播'
                    }
                    onClick={(event) => {
                      event.stopPropagation()
                      onAlternate(seg)
                    }}
                  >
                    <Icon name="refresh" size={13} />
                    换一版
                  </button>
                  {!rewriteAvailable ? <span className="slr-flag slr-flag--muted">换一版需 AI 执行就绪</span> : null}
                  <span className="slr-timechip">可手动编辑</span>
                  <button
                    type="button"
                    className="slr-btn slr-btn--sm slr-btn--danger"
                    aria-label={`删除第 ${index + 1} 段`}
                    onClick={(event) => {
                      event.stopPropagation()
                      onRemove(seg.id)
                    }}
                  >
                    <Icon name="trash" size={13} />
                    删除
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Live workspace: 3-column control room                               */
/* ------------------------------------------------------------------ */

interface LiveWorkspaceProps {
  readonly product: string
  readonly segments: readonly RestoredLiveSegment[]
  readonly editedIds: ReadonlySet<string>
  readonly rewriteAvailable: boolean
  readonly running: boolean
  readonly onAdd: () => void
  readonly onRemove: (id: string) => void
  readonly onUpdate: (id: string, patch: Partial<RestoredLiveSegment>) => void
  readonly onCopy: (text: string) => void
  readonly onAlternate: (seg: RestoredLiveSegment) => void
  readonly onOpenPrompter: () => void
}

const LIVE_CHECKLIST_PAGE_SIZE = 6
const LIVE_TIMELINE_PAGE_SIZE = 5

function SidePanelPager({
  page,
  pageCount,
  onPageChange,
  className,
}: {
  readonly page: number
  readonly pageCount: number
  readonly onPageChange: (next: number) => void
  readonly className?: string
}) {
  if (pageCount <= 1) return null
  return (
    <div className={className ? `slr-side-pager ${className}` : 'slr-side-pager'}>
      <button
        type="button"
        className="slr-btn slr-btn--sm slr-side-pager__btn"
        disabled={page === 0}
        onClick={() => onPageChange(Math.max(0, page - 1))}
        aria-label="上一页"
      >
        <Icon name="left" size={14} />
        上一页
      </button>
      <span className="slr-side-pager__meta" aria-live="polite">
        {page + 1} / {pageCount}
      </span>
      <button
        type="button"
        className="slr-btn slr-btn--sm slr-side-pager__btn"
        disabled={page >= pageCount - 1}
        onClick={() => onPageChange(Math.min(pageCount - 1, page + 1))}
        aria-label="下一页"
      >
        下一页
        <Icon name="right" size={14} />
      </button>
    </div>
  )
}

function LiveWorkspaceView({
  product,
  segments,
  editedIds,
  rewriteAvailable,
  running,
  onAdd,
  onRemove,
  onUpdate,
  onCopy,
  onAlternate,
  onOpenPrompter,
}: LiveWorkspaceProps) {
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [checked, setChecked] = useState<Record<string, boolean>>({})
  const [checklistPage, setChecklistPage] = useState(0)
  const [timelinePage, setTimelinePage] = useState(0)
  const previousLength = useRef(segments.length)

  useEffect(() => {
    if (segments.length > previousLength.current) {
      setActive(segments.length - 1)
    } else if (active > segments.length - 1) {
      setActive(Math.max(0, segments.length - 1))
    }
    previousLength.current = segments.length
  }, [segments.length, active])

  useEffect(() => {
    if (!playing || !segments.length || segments.length < 2) return undefined
    if (typeof window === 'undefined') return undefined
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
    if (reduce) return undefined
    const timer = window.setTimeout(() => {
      setActive((prev) => {
        const next = prev + 1
        if (next >= segments.length) {
          setPlaying(false)
          return prev
        }
        return next
      })
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [playing, active, segments.length])

  useEffect(() => {
    if (segments.length < 2 && playing) setPlaying(false)
  }, [segments.length, playing])

  useEffect(() => {
    setTimelinePage(Math.floor(active / LIVE_TIMELINE_PAGE_SIZE))
  }, [active])

  const current = segments.length ? segments[Math.min(active, segments.length - 1)] : null

  const checklist = useMemo(() => {
    const items: { key: string; label: string; text: string }[] = [
      { key: 'pre', label: '开播前', text: '检查灯光、产品、福利链接与网络。' },
    ]
    segments.forEach((seg, index) => {
      const action = seg.action.trim()
      items.push({
        key: `${seg.id}-${action ? 'a' : 'n'}`,
        label: `第 ${index + 1} 章${seg.name.trim() ? ` · ${seg.name.trim()}` : ''}`,
        text: action || '未填写互动与动作（在中间提词面板补充）',
      })
    })
    return items
  }, [segments])

  const done = checklist.filter((item) => checked[item.key]).length
  const checklistPageCount = Math.max(1, Math.ceil(checklist.length / LIVE_CHECKLIST_PAGE_SIZE))
  const safeChecklistPage = Math.min(checklistPage, checklistPageCount - 1)
  const checklistSlice = checklist.slice(
    safeChecklistPage * LIVE_CHECKLIST_PAGE_SIZE,
    safeChecklistPage * LIVE_CHECKLIST_PAGE_SIZE + LIVE_CHECKLIST_PAGE_SIZE,
  )
  const timelinePageCount = Math.max(1, Math.ceil(segments.length / LIVE_TIMELINE_PAGE_SIZE))
  const safeTimelinePage = Math.min(timelinePage, timelinePageCount - 1)
  const timelineSlice = segments.slice(
    safeTimelinePage * LIVE_TIMELINE_PAGE_SIZE,
    safeTimelinePage * LIVE_TIMELINE_PAGE_SIZE + LIVE_TIMELINE_PAGE_SIZE,
  )

  return (
    <div className="slr-liv">
      <nav className="slr-tl" aria-label="流程时间轴">
        <div className="slr-tl__list">
          {segments.length === 0 ? (
            <div className="slr-tl__empty">
              <h3>暂无环节</h3>
              <p>
                手动添加一个直播环节，或填好上方主题后点击「生成直播脚本」。
                {product.trim() ? ` 本场主题：${product.trim()}。` : ''}
              </p>
              <button type="button" className="slr-btn slr-btn--sm slr-btn--primary" onClick={onAdd}>
                <Icon name="plus" size={13} />
                添加环节
              </button>
            </div>
          ) : (
            timelineSlice.map((seg, localIndex) => {
              const index = safeTimelinePage * LIVE_TIMELINE_PAGE_SIZE + localIndex
              return (
                <button
                  key={seg.id}
                  type="button"
                  className="slr-tl__block"
                  data-sel={index === active || undefined}
                  style={{ flex: '1 1 0', minHeight: '74px' }}
                  onClick={() => setActive(index)}
                >
                  <small>第 {String(index + 1).padStart(2, '0')} 章</small>
                  <b>{seg.name.trim() || '未命名环节'}</b>
                  {seg.action.trim() ? (
                    <span className="slr-tl__nodes">
                      <span className="slr-node slr-node--互动">互动</span>
                    </span>
                  ) : null}
                </button>
              )
            })
          )}
        </div>
        <SidePanelPager
          page={safeTimelinePage}
          pageCount={segments.length ? timelinePageCount : 1}
          onPageChange={setTimelinePage}
          className="slr-tl__pager"
        />
      </nav>

      <section className="slr-pm" aria-label="主播提词面板">
        {current ? (
          <>
            <div className="slr-pm__head">
              <span>第 {active + 1} 章 · 当前稿</span>
              <EditableText
                value={current.name}
                onCommit={(next) => onUpdate(current.id, { name: next.trim() || '未命名环节' })}
                ariaLabel={`第 ${active + 1} 章名称`}
                placeholder="章节名称"
                className="slr-pm__name"
                singleLine
              />
            </div>
            <div className="slr-pm__scroll">
              <EditableText
                value={current.spoken}
                onCommit={(next) => onUpdate(current.id, { spoken: next })}
                ariaLabel={`第 ${active + 1} 章口播，可直接编辑`}
                placeholder="写下这一章的主播口播…"
                className="slr-pm__body"
              />
              <div className="slr-pm__note">
                {current.purpose.trim() ? (
                  <p>
                    本章目的：<b>{current.purpose.trim()}</b>
                  </p>
                ) : null}
                <div className="slr-pm__actionRow">
                  <span>互动与动作：</span>
                  <EditableText
                    value={current.action}
                    onCommit={(next) => onUpdate(current.id, { action: next })}
                    ariaLabel={`第 ${active + 1} 章互动与动作`}
                    placeholder="补充互动或动作（可选）"
                    className="slr-pm__action"
                    singleLine
                  />
                </div>
                {editedIds.has(current.id) ? <p className="slr-flag">已手工修改</p> : null}
              </div>
            </div>
            <div className="slr-pm__foot">
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                disabled={active === 0}
                onClick={() => setActive((value) => Math.max(0, value - 1))}
              >
                上一章
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                disabled={active >= segments.length - 1}
                onClick={() => setActive((value) => Math.min(segments.length - 1, value + 1))}
              >
                下一章
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                disabled={!rewriteAvailable || running}
                title={
                  !rewriteAvailable
                    ? 'AI 执行未就绪，暂不能换一版'
                    : running
                      ? '当前有任务执行中'
                      : '调用官方 AI 改写这一章口播'
                }
                onClick={() => onAlternate(current)}
              >
                <Icon name="refresh" size={13} />
                换一版
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                aria-pressed={playing}
                disabled={segments.length < 2}
                title={segments.length < 2 ? '至少两章后可预演流程' : '本地预演流程（不代表真实时长）'}
                onClick={() => {
                  if (segments.length < 2) return
                  if (!playing) setActive(0)
                  setPlaying((prev) => !prev)
                }}
              >
                <Icon name={playing ? 'pause' : 'play'} size={13} />
                {playing ? '暂停预演' : '预演流程'}
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                onClick={onOpenPrompter}
              >
                <Icon name="expand" size={13} />
                全屏提词器
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm"
                onClick={() => onCopy(current.spoken.trim() || current.name.trim())}
              >
                <Icon name="copy" size={13} />
                复制本章
              </button>
              <button
                type="button"
                className="slr-btn slr-btn--sm slr-btn--danger"
                aria-label={`删除第 ${active + 1} 章`}
                onClick={() => onRemove(current.id)}
              >
                <Icon name="trash" size={13} />
                删除
              </button>
            </div>
            {!rewriteAvailable ? <p className="slr-flag slr-flag--muted">换一版需 AI 执行就绪</p> : null}
          </>
        ) : (
          <div className="slr-pm__empty">
            <h3>还没有直播章节</h3>
            <p>手动添加一个环节开始编辑，或填好上方主题后点击「生成直播脚本」。</p>
            <button type="button" className="slr-btn slr-btn--sm slr-btn--primary" onClick={onAdd}>
              <Icon name="plus" size={13} />
              添加环节
            </button>
          </div>
        )}
      </section>

      <aside className="slr-liv__aside">
        <div className="slr-ck">
          <h5>
            控场清单（{done}/{checklist.length}）
          </h5>
          <div className="slr-ck__list">
            {checklistSlice.map((item) => (
              <label key={item.key}>
                <input
                  type="checkbox"
                  checked={Boolean(checked[item.key])}
                  onChange={(event) =>
                    setChecked((prev) => ({ ...prev, [item.key]: event.target.checked }))
                  }
                />
                <span>
                  {item.text}
                  <small>{item.label}</small>
                </span>
              </label>
            ))}
          </div>
          <SidePanelPager
            page={safeChecklistPage}
            pageCount={checklistPageCount}
            onPageChange={setChecklistPage}
            className="slr-ck__pager"
          />
        </div>
      </aside>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Local fullscreen teleprompter                                       */
/* ------------------------------------------------------------------ */

interface PrompterItem {
  readonly id: string
  readonly name: string
  readonly spoken: string
  readonly aside: string
  readonly purpose: string
}

function TeleprompterOverlay({
  mode,
  product,
  items,
  onClose,
}: {
  readonly mode: ScriptMode
  readonly product: string
  readonly items: readonly PrompterItem[]
  readonly onClose: () => void
}) {
  const [speed, setSpeed] = useState(2)
  const [fontSize, setFontSize] = useState(40)
  const [playing, setPlaying] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const isVideo = mode === 'video'

  useEffect(() => {
    if (typeof window === 'undefined') return
    setReduceMotion(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true)
  }, [])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKey(event: globalThis.KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const tag = target?.tagName ?? ''
      const interactive = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || target?.isContentEditable === true
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key === ' ' && !interactive) {
        event.preventDefault()
        if (reduceMotion) return
        setPlaying((value) => !value)
        return
      }
      if (event.key === 'Home') {
        stageRef.current?.scrollTo({ top: 0 })
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [onClose, reduceMotion])

  useEffect(() => {
    if (!playing || reduceMotion || typeof window === 'undefined') return undefined
    const timer = window.setInterval(() => {
      const el = stageRef.current
      if (el) el.scrollTop += speed
    }, 30)
    return () => window.clearInterval(timer)
  }, [playing, speed, reduceMotion])

  return (
    <div className="slr-prompter" role="dialog" aria-modal="true" aria-label="全屏提词器">
      <div className="slr-prompter__bar">
        <div className="slr-prompter__brand">
          <span className="slr-prompter__badge">{isVideo ? '视频分镜' : '直播控场'}</span>
          <strong className="slr-prompter__title">
            {product.trim() || '未命名主题'}
            <span className="slr-prompter__sub"> · 全屏提词器</span>
          </strong>
        </div>
        <div className="slr-prompter__controls">
          <label className="slr-prompter__control" title="调整自动滚屏速度">
            <span className="slr-prompter__control-label">速度</span>
            <input
              type="range"
              min={1}
              max={8}
              step={1}
              value={speed}
              aria-label="滚屏速度"
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
            <span className="slr-prompter__val">{speed}x</span>
          </label>
          <label className="slr-prompter__control" title="调整提词正文字号">
            <span className="slr-prompter__control-label">字号</span>
            <input
              type="range"
              min={24}
              max={64}
              step={2}
              value={fontSize}
              aria-label="提词字号"
              onChange={(event) => setFontSize(Number(event.target.value))}
            />
            <span className="slr-prompter__val">{fontSize}px</span>
          </label>
        </div>
        <div className="slr-prompter__actions">
          <button
            type="button"
            className={`slr-prompter__btn-play${playing ? ' is-playing' : ''}`}
            aria-pressed={playing}
            disabled={reduceMotion}
            title="快捷键：空格键"
            onClick={() => setPlaying((value) => !value)}
          >
            <Icon name={playing ? 'pause' : 'play'} size={13} />
            <span>{reduceMotion ? '已停用滚动' : playing ? '暂停' : '开始提词'}</span>
          </button>
          <button
            type="button"
            className="slr-prompter__btn-ghost"
            title="回到开头（Home）"
            onClick={() => stageRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <Icon name="refresh" size={13} />
            <span>回到开头</span>
          </button>
          <button
            type="button"
            className="slr-prompter__btn-close"
            aria-label="关闭提词器"
            title="退出提词（Esc）"
            onClick={onClose}
          >
            <Icon name="close" size={14} />
            <span>关闭</span>
            <kbd className="slr-prompter__kbd">Esc</kbd>
          </button>
        </div>
      </div>
      <div className="slr-prompter__stage" ref={stageRef}>
        <div className="slr-prompter__text" style={{ fontSize }}>
          {items.map((item, index) => (
            <div key={item.id} className="slr-prompter__segment">
              <div className="slr-prompter__seg-header" style={{ fontSize: Math.max(14, fontSize * 0.38) }}>
                <span className="slr-prompter__seg-no">#{String(index + 1).padStart(2, '0')}</span>
                <span className="slr-prompter__seg-name">{item.name.trim() || '未命名'}</span>
                {item.purpose.trim() ? (
                  <span className="slr-prompter__seg-purpose">· {item.purpose.trim()}</span>
                ) : null}
              </div>
              <div className="slr-prompter__seg-spoken">{item.spoken.trim() || '（未填写口播）'}</div>
              {item.aside.trim() ? (
                <div className="slr-prompter__seg-aside" style={{ fontSize: Math.max(12, fontSize * 0.32) }}>
                  <span className="slr-prompter__aside-tag">{isVideo ? '画面：' : '互动与动作：'}</span>
                  <span>{item.aside.trim()}</span>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </div>
      <div className="slr-prompter__foot">
        <div className="slr-prompter__shortcuts">
          <span>
            <kbd className="slr-prompter__kbd">空格键</kbd> 播放/暂停
          </span>
          <span>
            <kbd className="slr-prompter__kbd">Esc</kbd> 退出提词
          </span>
          <span>
            <kbd className="slr-prompter__kbd">Home</kbd> 回到开头
          </span>
        </div>
        <div className="slr-prompter__meta-info">共 {items.length} 个分段 · 当前稿</div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Shared notice + history panel                                       */
/* ------------------------------------------------------------------ */

function NoticeBar({ notice }: { readonly notice: { tone: NoticeTone; text: string } | null }) {
  if (!notice) return null
  return (
    <p
      className={`slr-notice slr-notice--${notice.tone}`}
      role={notice.tone === 'error' || notice.tone === 'warning' ? 'alert' : 'status'}
    >
      {notice.text}
    </p>
  )
}

/* ------------------------------------------------------------------ */
/* Shared page behaviors                                               */
/* ------------------------------------------------------------------ */

function useScriptNotice(actions: StudioPageProps['actions']) {
  const [notice, setNotice] = useState<{ tone: NoticeTone; text: string } | null>(null)
  function announce(text: string, tone: NoticeTone = 'info') {
    setNotice({ tone, text })
    notify(actions, text, tone)
  }
  return { notice, announce, clearNotice: () => setNotice(null) }
}

async function copyToClipboard(text: string, announce: (text: string, tone?: NoticeTone) => void) {
  const value = text.trim()
  if (!value) {
    announce('没有可复制的内容。', 'warning')
    return
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      announce('已复制到剪贴板。', 'ok')
    } else {
      announce('当前环境不支持自动复制，请手动选择文本复制。', 'warning')
    }
  } catch {
    announce('复制失败，请手动选择文本复制。', 'error')
  }
}

/* ------------------------------------------------------------------ */
/* Exported page: 视频脚本                                             */
/* ------------------------------------------------------------------ */

export function RestoredVideoScriptStudio(props: RestoredVideoScriptStudioProps) {
  const { context, actions, initialSegments, injectStyle = true } = props
  useRestoredStyle('video-script', injectStyle ? RESTORED_PAGE_CSS : '')
  const titleId = useId()
  const [view, setView] = useState<PageView>('work')
  const [config, setConfig] = useState<ScriptDraftConfig>(() => createInitialConfig('video', context))
  const [segments, setSegments] = useState<RestoredVideoSegment[]>(() =>
    (initialSegments ?? []).map((segment) => ({ ...segment })),
  )
  const [editedIds, setEditedIds] = useState<Set<string>>(() => new Set())
  const [personaOn, setPersonaOn] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [showResult, setShowResult] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [resultOrigin, setResultOrigin] = useState<'manual' | 'ai'>('manual')
  const [prompterOpen, setPrompterOpen] = useState(false)
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const abortRef = useRef<AbortController | null>(null)
  const { notice, announce } = useScriptNotice(actions)
  const handoffAvailable = typeof actions?.bringToConversation === 'function'
  const execution = context?.execution
  const executionStatus = execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const prefill = context?.prefill
  const productRef = pickScriptRef(context?.products, prefill?.productRefId) ?? pickScriptRef(context?.products, context?.defaultProductId)
  const personaRef = pickScriptRef(context?.personas, prefill?.personaRefId) ?? pickScriptRef(context?.personas, context?.defaultPersonaId)
  const editedIdList = useMemo(() => Array.from(editedIds), [editedIds])
  const snapshot = useMemo<VideoScriptDraft>(() => ({
    config, segments, editedIds: editedIdList, personaOn, resultOrigin, showResult,
  }), [config, segments, editedIdList, personaOn, resultOrigin, showResult])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestSnapshotRef = useRef(snapshot)
  latestSnapshotRef.current = snapshot
  const onWork = useCallback(() => setView('work'), [])
  const applyNormalized = useCallback((next: VideoScriptDraft) => {
    setConfig(next.config)
    setSegments(next.segments.map((segment) => ({ ...segment })))
    setEditedIds(new Set(next.editedIds))
    setPersonaOn(next.personaOn)
    setResultOrigin(next.resultOrigin)
    setShowResult(next.showResult)
  }, [])
  const store = useScriptPersistence<VideoScriptDraft>({
    context, actions, pageId: 'video-script', pageLabel: '视频脚本', draftId: 'video-script:current',
    snapshot, snapshotJson, composing,
    normalize: normalizeVideoDraft,
    applyNormalized,
    titleOf: videoDraftTitle,
    summaryOf: videoDraftSummary,
    referenceTextOf: videoReferenceText,
    onWork,
  })
  const { history } = store

  function updateConfig(patch: Partial<ScriptDraftConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function updateSegment(id: string, patch: Partial<RestoredVideoSegment>) {
    setSegments((prev) => prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)))
    setEditedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function addSegment() {
    setShowResult(true)
    setSegments((prev) => [
      ...prev,
      {
        id: nextLocalId('v', prev),
        name: `新分镜 ${prev.length + 1}`,
        purpose: '',
        spoken: '',
        visual: '',
      },
    ])
  }

  function removeSegment(id: string) {
    setSegments((prev) => prev.filter((seg) => seg.id !== id))
    setEditedIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  function resetAll() {
    if (runState === 'running') {
      announce('正在执行中，请先取消本次执行再重置。', 'warning')
      return
    }
    setConfig(createInitialConfig('video', undefined))
    setSegments([])
    setEditedIds(new Set())
    setAdvancedOpen(false)
    setBreakdownOpen(false)
    setPrompterOpen(false)
    setPersonaOn(false)
    setView('work')
    setShowResult(false)
    setResultOrigin('manual')
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
    announce('已重置为空白草稿。', 'info')
  }

  function buildVideoInput(taskMode: 'generate' | 'rewrite', target?: RestoredVideoSegment) {
    const params: Record<string, string> = {
      structureNames: resolveStructures('video', config.goal).find(item => item.id === config.structureId)?.segments.map(s => s.name).join(' → ') ?? '',
      durationSec: String(config.durationSec),
      durationLabel: durationLabelOf('video', config.durationSec),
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
      topic: config.product.trim(),
      productRefId: productRef?.id ?? '',
      productText,
      personaRefId: personaOn ? (personaRef?.id ?? '') : '',
      personaText,
      goal: config.goal,
      platform: config.platform,
      params,
    }
    const base: StudioExecutionInput & {actionId: string} = {
      pageId: 'video-script',
      actionId: `video-script:${taskMode}`,
      methodId: 'video-script',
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

  async function runVideoTask(taskMode: 'generate' | 'rewrite', target?: RestoredVideoSegment) {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行生成；可继续手动编辑当前草稿。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (taskMode === 'generate' && !config.product.trim()) {
      announce('先写下你要推的产品或主题。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && (!target?.spoken.trim() || !segments.some((seg) => seg.id === target.id))) {
      announce('请先选中已有口播的分镜。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      announce(reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setRunState('running')
    const targetIndex = target ? segments.findIndex((seg) => seg.id === target.id) : -1
    setRunMessage(taskMode === 'rewrite' && target
      ? `正在改写第 ${targetIndex + 1} 段口播…`
      : '正在调用官方 AI 生成视频脚本…')
    const input = buildVideoInput(taskMode, target)
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有脚本未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有脚本保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const latestBase = latestSnapshotRef.current
      if (JSON.stringify(latestBase) !== snapshotJson) throw Error('生成期间草稿有变更，请在官方会话查看候选')
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      if (taskMode === 'rewrite' && target) {
        const liveTarget = latestBase.segments.find((seg) => seg.id === target.id)
        if (!liveTarget) {
          setRunState('error')
          setRunMessage('目标分镜已不存在，结果未回填；现有脚本未改变。')
          notify(actions, '目标分镜已不存在，结果未回填。', 'error')
          return
        }
        const replacement = items[0]
        if (!window.confirm(`仅替换选中分镜的口播？\n\n${replacement}`)) {
          setRunState('done')
          setRunMessage('未采用改写，原稿已保留。可在官方会话查看候选。')
          return
        }
        const nextSegments = latestBase.segments.map((seg) =>
          seg.id === target.id ? { ...seg, spoken: replacement.slice(0, 20000) } : seg,
        )
        const nextDraft = normalizeVideoDraft({
          ...latestBase,
          segments: nextSegments,
          editedIds: latestBase.editedIds.filter((id) => id !== target.id),
          resultOrigin: 'ai',
          showResult: true,
        })
        applyNormalized(nextDraft)
        const saved = await store.persistCompletedVersion(nextDraft, source, '局部改写')
        const currentIndex = latestBase.segments.findIndex((seg) => seg.id === target.id)
        const note = `已改写第 ${currentIndex + 1} 段口播，其余分镜保持原样。`
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const stamp = Date.now()
      const generated = items.map((text, index) => ({ ...JSON.parse(text), id: `ai-v-${stamp}-${index}` }))
      if (segments.length && !window.confirm(`采用 ${generated.length} 段新分镜，替换当前脚本？\n${generated.map(s => s.name).join(' → ')}`)) {
        setRunState('done')
        setRunMessage('未采用新分镜，原稿已保留。可在官方会话查看候选。')
        return
      }
      const nextDraft = normalizeVideoDraft({
        ...latestBase,
        segments: generated,
        editedIds: [],
        resultOrigin: 'ai',
        showResult: true,
      })
      applyNormalized(nextDraft)
      const saved = await store.persistCompletedVersion(nextDraft, source, '官方 AI 生成')
      const countNote = `已回填 ${nextDraft.segments.length} 段分镜。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${countNote}${savedNote}`)
      notify(actions, `${countNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有脚本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  async function handleHandoff() {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    if (!config.product.trim() && segments.length === 0) {
      announce('请先填写产品或主题，或手动添加分镜。', 'warning')
      return
    }
    setHandoffState('sending')
    const product = config.product.trim()
    const ok = await handoffDraft(actions, {
      pageId: 'video-script',
      methodId: 'video-script',
      title: `视频脚本：${product || '未命名主题'}`,
      draftText: buildVideoDraftText(config, segments),
      context,
      items: segments.map((seg) => ({ id: seg.id, text: seg.spoken.trim() || seg.name.trim() })),
      selectedItemIds: segments.map((seg) => seg.id),
      mode: 'generate',
    })
    setHandoffState(ok ? 'done' : 'error')
    announce(
      ok ? '已仅把草稿带到 AI 对话（未自动发送，请在对话中确认）。' : '未能带入 AI 对话，当前草稿已保留。',
      ok ? 'ok' : 'error',
    )
  }

  const prompterItems: PrompterItem[] = segments.map((seg) => ({
    id: seg.id,
    name: seg.name,
    spoken: seg.spoken,
    aside: seg.visual,
    purpose: seg.purpose,
  }))
  const productLabel = config.product.trim() || '未填写主题'
  const canHandoff = handoffAvailable && Boolean(config.product.trim() || segments.length > 0)
  const running = runState === 'running'

  return (
    <RestoredRoot pageId="video-script" className="slr-root slr-root--video" labelledBy={titleId}>
      <ScriptPageHeader
        titleId={titleId}
        mode="video"
        view={view}
        onViewChange={setView}
        personaOn={personaOn}
        onTogglePersona={() => {
          const next = !personaOn
          setPersonaOn(next)
          announce(next ? '已打开人设附加：本次执行会附带可用的人设引用或人设文本。' : '已关闭人设附加：本次执行不会附带人设。', 'info')
        }}
        onBack={actions?.onBack}
      />
      <RestoredBody defaultWidth={1240} minWidth={720}>
        <div className="slr-script">
        <NoticeBar notice={notice} />
        <small>生成：{studioBinding('video-script:generate')} · 口播改写：{studioBinding('video-script:rewrite')}</small>
        {runState !== 'idle' && runMessage ? (
          <p
            className={`slr-notice slr-notice--${runState === 'done' ? 'ok' : runState === 'error' ? 'error' : runState === 'pending' ? 'warning' : 'info'}`}
            role={runState === 'error' ? 'alert' : 'status'}
            aria-live="polite"
          >
            {runMessage}
          </p>
        ) : null}
        {view === 'history' ? (
          <div role="tabpanel" aria-label="视频脚本历史">
            <StudioHistoryView
              pageLabel="视频脚本"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onSaveCurrent={() => void store.saveCurrentVersion()}
              onRetry={() => void history.reload()}
              onRestore={store.restoreEntry}
              onAdopt={(entry) => void store.adoptEntry(entry)}
              onContinue={store.handleContinue}
              onReference={(entry) => void store.handleReference(entry)}
              onDelete={(id) => void store.handleDeleteEntry(id)}
              onClear={() => void store.handleClearHistory()}
            />
          </div>
        ) : (
          <div
            className="slr-stack"
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
          >
            {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
              <StudioToastStack
                items={[{
                  id: 'video-draft-error',
                  tone: 'error',
                  text: `草稿保存状态：${history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}`,
                }]}
              />
            ) : null}
            <ScriptInputForm
              mode="video"
              config={config}
              onConfigChange={updateConfig}
              advancedOpen={advancedOpen}
              onToggleAdvanced={() => setAdvancedOpen((value) => !value)}
              breakdownOpen={breakdownOpen}
              onToggleBreakdown={() => setBreakdownOpen((value) => !value)}
              executionReady={executionReady}
              executionReason={executionReason}
              running={running}
              handoffAvailable={handoffAvailable}
              canHandoff={canHandoff}
              handoffSending={handoffState === 'sending'}
              onGenerate={() => void runVideoTask('generate')}
              onCancel={() => abortRef.current?.abort()}
              onHandoff={() => void handleHandoff()}
              onReset={resetAll}
            />

            {(segments.length > 0 || showResult) ? (
            <section className="slr-result" aria-label="视频脚本结果区">
              <header className="slr-resultHead">
                <div className="slr-resultHead__info">
                  <div className="slr-badges">
                    <strong>{productLabel}</strong>
                    <span>
                      目标 {config.goal} · 平台 {config.platform} · {durationLabelOf('video', config.durationSec)}
                    </span>
                    <span className="slr-badge slr-badge--local">{resultOrigin === 'ai' ? 'AI 结果已回填' : '本地草稿'}</span>
                    <span className="slr-badge">{resultOrigin === 'ai' ? '可继续手动编辑' : '手动编辑'}</span>
                    {segments.length ? (
                      <span className="slr-badge slr-badge--warn">{segments.length} 段分镜</span>
                    ) : null}
                  </div>
                  <p className="slr-resultHead__hint">
                    {segments.length
                      ? resultOrigin === 'ai'
                        ? '以下脚本由官方会话返回并回填，可继续手动编辑；未回传的时间码、评审与指标不展示。'
                        : '以下内容由你在本页手动编辑；填写主题后可直接生成，结果会回填到这里。'
                      : '手动添加分镜后即可预览与编辑；也可以填好主题后直接生成。'}
                  </p>
                </div>
                <div className="slr-resultHead__actions">
                  <button type="button" className="slr-btn slr-btn--sm slr-btn--primary" onClick={addSegment}>
                    <Icon name="plus" size={13} />
                    添加分镜
                  </button>
                  <button
                    type="button"
                    className="slr-btn slr-btn--sm"
                    disabled={!segments.length}
                    onClick={() => setPrompterOpen(true)}
                  >
                    <Icon name="expand" size={13} />
                    全屏提词器
                  </button>
                  <button
                    type="button"
                    className="slr-btn slr-btn--sm"
                    disabled={!segments.length}
                    onClick={() => void copyToClipboard(buildVideoCopyText(segments), announce)}
                  >
                    <Icon name="copy" size={13} />
                    复制全文
                  </button>
                </div>
              </header>

              <VideoWorkspaceView
                product={config.product}
                segments={segments}
                editedIds={editedIds}
                rewriteAvailable={executionReady}
                running={running}
                onAdd={addSegment}
                onRemove={removeSegment}
                onUpdate={updateSegment}
                onCopy={(text) => void copyToClipboard(text, announce)}
                onAlternate={(seg) => void runVideoTask('rewrite', seg)}
              />

              <ProcessPanel mode="video" phase={runState} originAi={resultOrigin === 'ai'} />
            </section>
            ) : null}
          </div>
        )}

        {prompterOpen && segments.length ? (
          <TeleprompterOverlay
            mode="video"
            product={config.product}
            items={prompterItems}
            onClose={() => setPrompterOpen(false)}
          />
        ) : null}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}

/* ------------------------------------------------------------------ */
/* Exported page: 直播脚本                                             */
/* ------------------------------------------------------------------ */

export function RestoredLiveScriptStudio(props: RestoredLiveScriptStudioProps) {
  const { context, actions, initialSegments, initialProducts, injectStyle = true } = props
  useRestoredStyle('live-script', injectStyle ? RESTORED_PAGE_CSS : '')
  const titleId = useId()
  const [view, setView] = useState<PageView>('work')
  const [config, setConfig] = useState<ScriptDraftConfig>(() => createInitialConfig('live', context))
  const [segments, setSegments] = useState<RestoredLiveSegment[]>(() =>
    (initialSegments ?? []).map((segment) => ({ ...segment })),
  )
  const [products, setProducts] = useState<RestoredLiveProduct[]>(() =>
    (initialProducts ?? []).map((product) => ({ ...product })),
  )
  const [editedIds, setEditedIds] = useState<Set<string>>(() => new Set())
  const [personaOn, setPersonaOn] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [showResult, setShowResult] = useState(() => (initialSegments?.length ?? 0) > 0)
  const [resultOrigin, setResultOrigin] = useState<'manual' | 'ai'>('manual')
  const [prompterOpen, setPrompterOpen] = useState(false)
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const abortRef = useRef<AbortController | null>(null)
  const { notice, announce } = useScriptNotice(actions)
  const handoffAvailable = typeof actions?.bringToConversation === 'function'
  const execution = context?.execution
  const executionStatus = execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const prefill = context?.prefill
  const productRef = pickScriptRef(context?.products, prefill?.productRefId) ?? pickScriptRef(context?.products, context?.defaultProductId)
  const personaRef = pickScriptRef(context?.personas, prefill?.personaRefId) ?? pickScriptRef(context?.personas, context?.defaultPersonaId)
  const editedIdList = useMemo(() => Array.from(editedIds), [editedIds])
  const snapshot = useMemo<LiveScriptDraft>(() => ({
    config, segments, products, editedIds: editedIdList, personaOn, resultOrigin, showResult,
  }), [config, segments, products, editedIdList, personaOn, resultOrigin, showResult])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestSnapshotRef = useRef(snapshot)
  latestSnapshotRef.current = snapshot
  const onWork = useCallback(() => setView('work'), [])
  const applyNormalized = useCallback((next: LiveScriptDraft) => {
    setConfig(next.config)
    setSegments(next.segments.map((segment) => ({ ...segment })))
    setProducts(next.products.map((product) => ({ ...product })))
    setEditedIds(new Set(next.editedIds))
    setPersonaOn(next.personaOn)
    setResultOrigin(next.resultOrigin)
    setShowResult(next.showResult)
  }, [])
  const store = useScriptPersistence<LiveScriptDraft>({
    context, actions, pageId: 'live-script', pageLabel: '直播脚本', draftId: 'live-script:current',
    snapshot, snapshotJson, composing,
    normalize: normalizeLiveDraft,
    applyNormalized,
    titleOf: liveDraftTitle,
    summaryOf: liveDraftSummary,
    referenceTextOf: liveReferenceText,
    onWork,
  })
  const { history } = store

  function updateConfig(patch: Partial<ScriptDraftConfig>) {
    setConfig((prev) => ({ ...prev, ...patch }))
  }

  function updateSegment(id: string, patch: Partial<RestoredLiveSegment>) {
    setSegments((prev) => prev.map((seg) => (seg.id === id ? { ...seg, ...patch } : seg)))
    setEditedIds((prev) => {
      const next = new Set(prev)
      next.add(id)
      return next
    })
  }

  function addSegment() {
    setShowResult(true)
    setSegments((prev) => [
      ...prev,
      {
        id: nextLocalId('l', prev),
        name: `新环节 ${prev.length + 1}`,
        purpose: '',
        spoken: '',
        action: '',
      },
    ])
  }

  function removeSegment(id: string) {
    setSegments((prev) => prev.filter((seg) => seg.id !== id))
    setEditedIds((prev) => {
      if (!prev.has(id)) return prev
      const next = new Set(prev)
      next.delete(id)
      return next
    })
  }

  function addProduct() {
    setProducts((prev) => [...prev, { id: nextLocalId('p', prev), name: '', note: '' }])
  }

  function updateProduct(id: string, patch: Partial<RestoredLiveProduct>) {
    setProducts((prev) => prev.map((product) => (product.id === id ? { ...product, ...patch } : product)))
  }

  function removeProduct(id: string) {
    setProducts((prev) => prev.filter((product) => product.id !== id))
  }

  function resetAll() {
    if (runState === 'running') {
      announce('正在执行中，请先取消本次执行再重置。', 'warning')
      return
    }
    setConfig(createInitialConfig('live', undefined))
    setSegments([])
    setProducts([])
    setEditedIds(new Set())
    setAdvancedOpen(false)
    setBreakdownOpen(false)
    setPrompterOpen(false)
    setPersonaOn(false)
    setView('work')
    setShowResult(false)
    setResultOrigin('manual')
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
    announce('已重置为空白草稿。', 'info')
  }

  function buildLiveInput(taskMode: 'generate' | 'rewrite', target?: RestoredLiveSegment) {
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
    const base: StudioExecutionInput & {actionId: string} = {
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

  async function runLiveTask(taskMode: 'generate' | 'rewrite', target?: RestoredLiveSegment) {
    const adapter = context?.execution
    if (!adapter) {
      announce('当前宿主未提供 AI 执行入口，未执行生成；可继续手动编辑当前草稿。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (taskMode === 'generate' && !config.product.trim()) {
      announce('先写下本场要卖的产品或主题。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && (!target?.spoken.trim() || !segments.some((seg) => seg.id === target.id))) {
      announce('请先选中已有口播的直播环节。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      announce(reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setRunState('running')
    const targetIndex = target ? segments.findIndex((seg) => seg.id === target.id) : -1
    setRunMessage(taskMode === 'rewrite' && target
      ? `正在改写第 ${targetIndex + 1} 章口播…`
      : '正在调用官方 AI 生成直播脚本…')
    const input = buildLiveInput(taskMode, target)
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有脚本未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有脚本保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingStatusLabel(status)}）：${message} 现有脚本未改变。`)
        notify(actions, message, 'info')
        return
      }
      const latestBase = latestSnapshotRef.current
      if (JSON.stringify(latestBase) !== snapshotJson) throw Error('生成期间草稿有变更，请在官方会话查看候选')
      const items = scriptItems(outcome)
      const source = aiSourceFromOutcome(outcome)
      if (taskMode === 'rewrite' && target) {
        const liveTarget = latestBase.segments.find((seg) => seg.id === target.id)
        if (!liveTarget) {
          setRunState('error')
          setRunMessage('目标环节已不存在，结果未回填；现有脚本未改变。')
          notify(actions, '目标环节已不存在，结果未回填。', 'error')
          return
        }
        const replacement = items[0]
        if (!window.confirm(`仅替换选中环节的口播？\n\n${replacement}`)) {
          setRunState('done')
          setRunMessage('未采用改写，原稿已保留。可在官方会话查看候选。')
          return
        }
        const nextSegments = latestBase.segments.map((seg) =>
          seg.id === target.id ? { ...seg, spoken: replacement.slice(0, 20000) } : seg,
        )
        const nextDraft = normalizeLiveDraft({
          ...latestBase,
          segments: nextSegments,
          editedIds: latestBase.editedIds.filter((id) => id !== target.id),
          resultOrigin: 'ai',
          showResult: true,
        })
        applyNormalized(nextDraft)
        const saved = await store.persistCompletedVersion(nextDraft, source, '局部改写')
        const currentIndex = latestBase.segments.findIndex((seg) => seg.id === target.id)
        const note = `已改写第 ${currentIndex + 1} 章口播，其余环节保持原样。`
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const stamp = Date.now()
      const generated = items.map((text, index) => ({ ...JSON.parse(text), id: `ai-l-${stamp}-${index}` }))
      if (segments.length && !window.confirm(`采用 ${generated.length} 个新环节，替换当前脚本？\n${generated.map(s => s.name).join(' → ')}`)) {
        setRunState('done')
        setRunMessage('未采用新环节，原稿已保留。可在官方会话查看候选。')
        return
      }
      const nextDraft = normalizeLiveDraft({
        ...latestBase,
        segments: generated,
        editedIds: [],
        resultOrigin: 'ai',
        showResult: true,
      })
      applyNormalized(nextDraft)
      const saved = await store.persistCompletedVersion(nextDraft, source, '官方 AI 生成')
      const countNote = `已回填 ${nextDraft.segments.length} 个直播环节。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${countNote}${savedNote}`)
      notify(actions, `${countNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有脚本保留。')
        notify(actions, '已取消本次执行，输入与现有脚本保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有脚本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  async function handleHandoff() {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    if (!config.product.trim() && segments.length === 0) {
      announce('请先填写产品或主题，或手动添加直播环节。', 'warning')
      return
    }
    setHandoffState('sending')
    const product = config.product.trim()
    const ok = await handoffDraft(actions, {
      pageId: 'live-script',
      methodId: 'live-script',
      title: `直播脚本：${product || '未命名主题'}`,
      draftText: buildLiveDraftText(config, segments, products),
      context,
      items: segments.map((seg) => ({ id: seg.id, text: seg.spoken.trim() || seg.name.trim() })),
      selectedItemIds: segments.map((seg) => seg.id),
      mode: 'generate',
    })
    setHandoffState(ok ? 'done' : 'error')
    announce(
      ok ? '已仅把草稿带到 AI 对话（未自动发送，请在对话中确认）。' : '未能带入 AI 对话，当前草稿已保留。',
      ok ? 'ok' : 'error',
    )
  }

  const prompterItems: PrompterItem[] = segments.map((seg) => ({
    id: seg.id,
    name: seg.name,
    spoken: seg.spoken,
    aside: seg.action,
    purpose: seg.purpose,
  }))
  const productLabel = config.product.trim() || '未填写主题'
  const canHandoff = handoffAvailable && Boolean(config.product.trim() || segments.length > 0)
  const running = runState === 'running'

  return (
    <RestoredRoot pageId="live-script" className="slr-root slr-root--live" labelledBy={titleId}>
      <ScriptPageHeader
        titleId={titleId}
        mode="live"
        view={view}
        onViewChange={setView}
        personaOn={personaOn}
        onTogglePersona={() => {
          const next = !personaOn
          setPersonaOn(next)
          announce(next ? '已打开人设附加：本次执行会附带可用的人设引用或人设文本。' : '已关闭人设附加：本次执行不会附带人设。', 'info')
        }}
        onBack={actions?.onBack}
      />
      <RestoredBody defaultWidth={1240} minWidth={720}>
        <div className="slr-script">
          <div className="slr-page">
          <NoticeBar notice={notice} />
          <small>生成：{studioBinding('live-script:generate')} · 口播改写：{studioBinding('live-script:rewrite')}</small>
          {runState !== 'idle' && runMessage ? (
            <p
              className={`slr-notice slr-notice--${runState === 'done' ? 'ok' : runState === 'error' ? 'error' : runState === 'pending' ? 'warning' : 'info'}`}
              role={runState === 'error' ? 'alert' : 'status'}
              aria-live="polite"
            >
              {runMessage}
            </p>
          ) : null}
          {view === 'history' ? (
            <div role="tabpanel" aria-label="直播脚本历史">
              <StudioHistoryView
                pageLabel="直播脚本"
                entries={history.entries}
                status={history.status}
                error={history.error}
                saving={history.saving}
                conflict={history.conflict}
                onSaveCurrent={() => void store.saveCurrentVersion()}
                onRetry={() => void history.reload()}
                onRestore={store.restoreEntry}
                onAdopt={(entry) => void store.adoptEntry(entry)}
                onContinue={store.handleContinue}
                onReference={(entry) => void store.handleReference(entry)}
                onDelete={(id) => void store.handleDeleteEntry(id)}
                onClear={() => void store.handleClearHistory()}
              />
            </div>
          ) : (
            <div
              className="slr-stack"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <StudioToastStack
                  items={[{
                    id: 'live-draft-error',
                    tone: 'error',
                    text: `草稿保存状态：${history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}`,
                  }]}
                />
              ) : null}
              <ScriptInputForm
                mode="live"
                config={config}
                onConfigChange={updateConfig}
                advancedOpen={advancedOpen}
                onToggleAdvanced={() => setAdvancedOpen((value) => !value)}
                breakdownOpen={breakdownOpen}
                onToggleBreakdown={() => setBreakdownOpen((value) => !value)}
                executionReady={executionReady}
                executionReason={executionReason}
                running={running}
                handoffAvailable={handoffAvailable}
                canHandoff={canHandoff}
                handoffSending={handoffState === 'sending'}
                onGenerate={() => void runLiveTask('generate')}
                onCancel={() => abortRef.current?.abort()}
                onHandoff={() => void handleHandoff()}
                onReset={resetAll}
                liveProducts={products}
                onAddProduct={addProduct}
                onUpdateProduct={updateProduct}
                onRemoveProduct={removeProduct}
              />

              {(segments.length > 0 || showResult) ? (
              <section className="slr-result" aria-label="直播脚本结果区">
                <header className="slr-resultHead">
                  <div className="slr-resultHead__info">
                    <div className="slr-badges">
                      <strong>{productLabel}</strong>
                      <span>
                        目标 {config.goal} · 平台 {config.platform} · {durationLabelOf('live', config.durationSec)}
                      </span>
                      <span className="slr-badge slr-badge--local">{resultOrigin === 'ai' ? 'AI 结果已回填' : '本地草稿'}</span>
                      <span className="slr-badge">{resultOrigin === 'ai' ? '可继续手动编辑' : '手动编辑'}</span>
                      {segments.length ? (
                        <span className="slr-badge slr-badge--warn">{segments.length} 个环节</span>
                      ) : null}
                      {products.length ? (
                        <span className="slr-badge">{products.length} 个手写商品</span>
                      ) : null}
                    </div>
                    <p className="slr-resultHead__hint">
                      {segments.length
                        ? resultOrigin === 'ai'
                          ? '以下脚本由官方会话返回并回填，可继续手动编辑；未回传的时间码、留存曲线与评审不展示。'
                          : '以下环节与口播由你在本页手动编辑；填写主题后可直接生成，结果会回填到这里。'
                        : '手动添加直播环节后即可编辑提词稿与控场清单；也可以填好主题后直接生成。'}
                    </p>
                  </div>
                  <div className="slr-resultHead__actions">
                    <button type="button" className="slr-btn slr-btn--sm slr-btn--primary" onClick={addSegment}>
                      <Icon name="plus" size={13} />
                      添加环节
                    </button>
                    <button
                      type="button"
                      className="slr-btn slr-btn--sm"
                      disabled={!segments.length}
                      onClick={() => setPrompterOpen(true)}
                    >
                      <Icon name="expand" size={13} />
                      全屏提词器
                    </button>
                    <button
                      type="button"
                      className="slr-btn slr-btn--sm"
                      disabled={!segments.length}
                      onClick={() => void copyToClipboard(buildLiveCopyText(segments), announce)}
                    >
                      <Icon name="copy" size={13} />
                      复制全文
                    </button>
                  </div>
                </header>

                <LiveWorkspaceView
                  product={config.product}
                  segments={segments}
                  editedIds={editedIds}
                  rewriteAvailable={executionReady}
                  running={running}
                  onAdd={addSegment}
                  onRemove={removeSegment}
                  onUpdate={updateSegment}
                  onCopy={(text) => void copyToClipboard(text, announce)}
                  onAlternate={(seg) => void runLiveTask('rewrite', seg)}
                  onOpenPrompter={() => setPrompterOpen(true)}
                />

                <ProcessPanel mode="live" phase={runState} originAi={resultOrigin === 'ai'} />
              </section>
              ) : null}
            </div>
          )}

          {prompterOpen && segments.length ? (
            <TeleprompterOverlay
              mode="live"
              product={config.product}
              items={prompterItems}
              onClose={() => setPrompterOpen(false)}
            />
          ) : null}
          </div>
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
