/**
 * 视频脚本 / 直播脚本的静态选项与配置。
 *
 * 目标、平台、时长、示例、结构模板与流程阶段集中在这里；新增选项只改本文件
 * 与测试，展示名与旧持久化值保持原样。模块不依赖 React、DOM 或宿主。
 */
import type {
  DurationOption,
  LiveGoal,
  ScriptMode,
  StructureOption,
  VideoGoal,
} from './types.ts'

export const VIDEO_GOALS: readonly VideoGoal[] = ['获客', '人设', '观点干货', '转化']
export const LIVE_GOALS: readonly LiveGoal[] = ['获客', '流量', '成交']

export const GOAL_HINTS: Record<string, string> = {
  获客: '引导加微信、留资、咨询',
  人设: '让观众理解并相信你',
  观点干货: '讲清一个判断和一个方法',
  转化: '讲清交付、证据与下一步',
  流量: '涨粉、破播放、引发评论',
  成交: '建立信任、拉升下单',
}

export const VIDEO_PLATFORMS = ['抖音', '视频号', '小红书', '快手'] as const
export const LIVE_PLATFORMS = ['抖音', '视频号', '淘宝', '快手'] as const

export const VIDEO_DURATIONS: readonly DurationOption[] = [
  { label: '30秒', seconds: 30, num: '30', unit: '秒' },
  { label: '60秒', seconds: 60, num: '60', unit: '秒' },
  { label: '120秒', seconds: 120, num: '120', unit: '秒' },
  { label: '180秒', seconds: 180, num: '180', unit: '秒' },
  { label: '300秒', seconds: 300, num: '300', unit: '秒' },
]

export const LIVE_DURATIONS: readonly DurationOption[] = [
  { label: '5分钟', seconds: 300, num: '5', unit: '分钟' },
  { label: '15分钟', seconds: 900, num: '15', unit: '分钟' },
  { label: '30分钟', seconds: 1800, num: '30', unit: '分钟' },
  { label: '1小时', seconds: 3600, num: '1', unit: '小时' },
  { label: '2小时', seconds: 7200, num: '2', unit: '小时' },
]

export const VIDEO_EXAMPLES = ['儿童保温杯', '租房投影仪', '宠物自动喂食器']

/** 左侧「输入建议」的可点选起手句，仅把建议文字填进素材框，不生成内容。 */
export const VIDEO_SUGGESTIONS: readonly string[] = [
  '从读者正在经历的一个具体场景开头',
  '先讲清这条视频是讲给谁听的',
  '用一个自己的真实案例或经历说明',
  '把一个判断拆成可执行的一步',
  '结尾给一个不夸张的小行动',
]

/** 「载入参考稿」填入的本地示例参考稿，明确只是示例、不是真实参考素材。 */
export const VIDEO_REFERENCE_EXAMPLE = '示例参考稿：每天只喝三杯水的人，后来怎么样了？先说结论，再看我记下来的三天记录……（这是本地示例，请替换成你自己的参考稿再拆解。）'

/** 「套用示例」填入的产品与素材示例，仅供改写成自己的内容。 */
export const VIDEO_MATERIAL_EXAMPLE = '我想讲给上班族听：早上赶时间时，保温杯先装热水再放茶叶，十分钟后茶叶不苦、入口还是温的。我的实际做法是先焖一分钟再拧紧，通勤路上就能喝。想提醒大家先确认杯子能不能装滚烫的液体。'
export const LIVE_EXAMPLES = ['秋冬护手霜', '平价羽绒服', '办公室颈椎枕']

export const PLATFORM_HINTS: Record<ScriptMode, Record<string, string>> = {
  video: { 抖音: '前 3 秒留人', 视频号: '熟人转发', 小红书: '重体验干货', 快手: '口语信任' },
  live: { 抖音: '流量场', 视频号: '私域转化', 淘宝: '成交场', 快手: '老铁经济' },
}

export const VIDEO_QUICK_SEGMENTS = [
  '生活场景',
  '人物对话',
  '痛点场景',
  '操作演示',
  '产品植入',
  '卖点与证据',
  '自然引导',
  '行动号召',
] as const

export const LIVE_QUICK_SEGMENTS = [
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

export const VIDEO_STRUCTURES: Record<VideoGoal, readonly StructureOption[]> = {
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

export const LIVE_STRUCTURES: readonly StructureOption[] = [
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

export const PROCESS_STAGES: readonly { readonly no: number; readonly name: string; readonly tag: string }[] = [
  { no: 1, name: '预填', tag: 'AI 轻量' },
  { no: 2, name: '策划员', tag: 'AI' },
  { no: 3, name: '结构师', tag: 'AI + 检索' },
  { no: 4, name: '编剧', tag: 'AI' },
  { no: 5, name: '硬校验', tag: '纯算法' },
  { no: 6, name: '评审', tag: '独立 AI' },
  { no: 7, name: '编辑', tag: 'AI 循环' },
  { no: 8, name: '定稿', tag: '纯算法' },
]

export const LIVE_CHECKLIST_PAGE_SIZE = 6
export const LIVE_TIMELINE_PAGE_SIZE = 5
