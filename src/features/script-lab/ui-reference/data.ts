/**
 * 短视频脚本 / 直播脚本 UI 参考 · 只读选项与虚构样例。
 *
 * 这里的“可见选项”参照原版 ScriptLabPage、quick-create 与补丁中的列表整理，
 * 全部是页面内展示用的本地数据：不导入旧 agent 常量、不读旧 service、不发起请求。
 * 需要编辑的表单值请复制进页面自己的 state，不要修改这里的常量。
 */

export type ScriptReferenceMode = 'video' | 'live'
export type ScriptReferenceGoal = '获客' | '人设' | '观点干货' | '转化' | '流量' | '成交'
export type VideoPurposeId = 'acquisition' | 'persona' | 'opinion' | 'conversion'
export type ReplicaLength = 'auto' | 'short' | 'deep'

export type ReferenceStructureSelection =
  | { kind: 'auto' }
  | { kind: 'preset'; presetId: string }
  | { kind: 'custom'; text: string }

/** 页面自己持有的表单配置（只存在于 React state，不写存储）。 */
export type ReferenceScriptConfig = {
  mode: ScriptReferenceMode
  product: string
  intro: string
  durationSec: number
  goal: ScriptReferenceGoal
  purpose?: VideoPurposeId
  materials: Record<string, string>
  structure: ReferenceStructureSelection
  audience: string
  sellingPoints: string
  pain: string
  strength: number
  platform: string
  mustWords: string[]
  bannedWords: string[]
  offer: string
  interactionNodes: number
  refGood: string
  refCompetitor: string
}

export type DurationOption = { label: string; seconds: number }

/** 与原版一致：视频 5 档、直播 5 档。 */
export const VIDEO_DURATIONS: DurationOption[] = [
  { label: '30秒', seconds: 30 },
  { label: '60秒', seconds: 60 },
  { label: '120秒', seconds: 120 },
  { label: '180秒', seconds: 180 },
  { label: '300秒', seconds: 300 },
]

export const LIVE_DURATIONS: DurationOption[] = [
  { label: '5分钟', seconds: 300 },
  { label: '15分钟', seconds: 900 },
  { label: '30分钟', seconds: 1800 },
  { label: '1小时', seconds: 3600 },
  { label: '2小时', seconds: 7200 },
]

export const VIDEO_PLATFORMS: readonly string[] = ['抖音', '视频号', '小红书', '快手']
export const LIVE_PLATFORMS: readonly string[] = ['抖音', '视频号', '淘宝', '快手']

export type PlatformHint = { tagline: string; detail: string }

export const PLATFORM_HINTS: Record<ScriptReferenceMode, Record<string, PlatformHint>> = {
  video: {
    抖音: { tagline: '前 3 秒留人', detail: '节奏快，建议 30-60 秒起量' },
    视频号: { tagline: '熟人转发', detail: '适合讲清一件事，建议 60-120 秒' },
    小红书: { tagline: '重体验干货', detail: '真实体验与干货，建议 60-180 秒' },
    快手: { tagline: '口语信任', detail: '接地气、信任感优先，建议 60-120 秒' },
  },
  live: {
    抖音: { tagline: '流量场', detail: '互动与福利节奏要密' },
    视频号: { tagline: '私域转化', detail: '适合讲清信任与复购' },
    淘宝: { tagline: '成交场', detail: '福利与库存要说清' },
    快手: { tagline: '老铁经济', detail: '人设与福利并重' },
  },
}

export const GOAL_LABELS: Record<ScriptReferenceGoal, string> = {
  获客: '获客',
  人设: '人设',
  观点干货: '观点·干货',
  转化: '转化',
  流量: '流量',
  成交: '成交',
}

export const GOAL_HINTS: Record<ScriptReferenceGoal, string> = {
  获客: '引导加微信、留资、咨询',
  人设: '让观众理解并相信你',
  观点干货: '讲清一个判断和一个方法',
  转化: '讲清交付、证据与下一步',
  流量: '涨粉、破播放、引发评论',
  成交: '建立信任、拉升下单',
}

export const LIVE_GOALS: ScriptReferenceGoal[] = ['获客', '流量', '成交']

export const QUICK_PURPOSE_ORDER: VideoPurposeId[] = ['opinion', 'acquisition', 'conversion', 'persona']
export const QUICK_PURPOSE_LABELS: Record<VideoPurposeId, string> = {
  opinion: '观点干货型',
  acquisition: '获客型',
  conversion: '转化型',
  persona: '人设型',
}

/* ------------------------------------------------------------------ */
/* 创作目的 + 叙事结构 + 关键事实字段（原版高级向导）                      */
/* ------------------------------------------------------------------ */

export type ReferencePurposeSegment = { name: string; purpose: string; share: number }
export type ReferencePurposeStructure = {
  id: string
  name: string
  summary: string
  segments: ReferencePurposeSegment[]
}
export type ReferenceMaterialField = {
  key: string
  label: string
  placeholder: string
  required?: boolean
  multiline?: boolean
  maxLength?: number
  presets?: string[]
}
export type ReferencePurpose = {
  id: VideoPurposeId
  label: string
  shortLabel: string
  summary: string
  structures: ReferencePurposeStructure[]
  materials: ReferenceMaterialField[]
}

function structure(
  id: string,
  name: string,
  summary: string,
  segments: Array<[string, string, number]>,
): ReferencePurposeStructure {
  return {
    id,
    name,
    summary,
    segments: segments.map(([segmentName, purpose, share]) => ({
      name: segmentName,
      purpose,
      share,
    })),
  }
}

export const SCRIPT_PURPOSES: ReferencePurpose[] = [
  {
    id: 'acquisition',
    label: '获客型',
    shortLabel: '获客',
    summary: '观众认出自己的问题，并愿意进一步了解',
    structures: [
      structure('acq-audience-callout', '人群点名型', '身份、阶段与问题都明确时，直接点名人群', [
        ['点名人群', '点名具体人群与所处阶段，让目标观众认出自己', 0.18],
        ['具体困境', '还原一个正在发生的具体困境，不用抽象痛点', 0.22],
        ['原因判断', '解释一个可能原因，区分已知事实与判断', 0.2],
        ['可执行办法', '给出一个观众今天就能执行的小办法', 0.22],
        ['沟通入口', '引导到一个真实、唯一的沟通入口', 0.18],
      ]),
      structure('acq-problem-diagnosis', '问题诊断型', '观众知道结果不理想，但不知道卡在哪一步', [
        ['症状提问', '提出观众能对号入座的问题症状', 0.16],
        ['检查清单', '给出具体检查项，数量与正文一致', 0.24],
        ['检查原理', '解释这些检查项为什么与问题有关', 0.2],
        ['先做一步', '提供一个可以立刻先做的动作', 0.22],
        ['进一步诊断', '引导观众继续诊断，只留一个真实入口', 0.18],
      ]),
      structure('acq-result-front', '结果前置型', '确实有可展示的交付物、流程或结果素材', [
        ['结果展示', '先展示真实交付物或结果，不伪造', 0.22],
        ['针对问题', '说明它解决的到底是什么具体问题', 0.18],
        ['关键步骤', '拆解形成它的关键步骤，可照着做', 0.24],
        ['适用边界', '交代适用条件与使用边界，不夸大普适', 0.18],
        ['了解入口', '引导观众通过真实入口进一步了解', 0.18],
      ]),
      structure('acq-scene-rescue', '场景急救型', '面对临近任务、直播、汇报等真实紧急情境', [
        ['紧急场景', '还原真实紧急场景，不编造截止时间', 0.18],
        ['低效代价', '指出一个低效做法与代价，无依据不虚构损失', 0.2],
        ['最小方案', '给出能立即执行的最小方案', 0.26],
        ['简单演示', '用现有素材或步骤做一次简单演示', 0.2],
        ['下一步行动', '引导一个真实、可执行的下一步', 0.16],
      ]),
    ],
    materials: [
      {
        key: 'problem',
        label: '具体问题',
        placeholder: '这类客户最常遇到的一个具体问题，越具体越好',
        required: true,
        multiline: true,
        maxLength: 200,
        presets: [
          '想把 AI 用进业务里，但不知道第一步该从哪下手',
          '老板想用 AI 写内容，又怕写出来不像自己',
          '用过不少 AI 工具，每次都要重复交代业务',
        ],
      },
      {
        key: 'method',
        label: '真实解决方式',
        placeholder: '你实际会怎么解决，或观众能马上做的第一步',
        required: true,
        multiline: true,
        maxLength: 300,
        presets: [
          '先梳理业务三件事：用户从哪里来、如何转化、怎么经营，再选一个具体场景',
          '用一个真实场景演示从素材到初稿：给素材、出初稿、改措辞',
          '拆成三步可执行动作，先交付一点价值再留沟通入口',
        ],
      },
      {
        key: 'channel',
        label: '沟通入口',
        placeholder: '真实可用的入口，例如「评论区回复」「私信」「已有的预约方式」',
        required: true,
        multiline: true,
        maxLength: 120,
        presets: [
          '评论区回复关键词，例如「AI落地」',
          '私信发送具体需求，方便一对一回复',
          '通过主页已有预约或表单入口了解',
        ],
      },
      {
        key: 'case',
        label: '可展示的交付物或案例',
        placeholder: '真实的交付物、流程截图或案例，没有可留空',
        multiline: true,
        maxLength: 300,
        presets: [
          '产品档案与交付清单示意（已脱敏）',
          '完整的产品资料卡示意（已脱敏）',
          '一个可复用的“三步看标签”检查清单',
        ],
      },
    ],
  },
  {
    id: 'persona',
    label: '人设型',
    shortLabel: '人设',
    summary: '观众理解并愿意相信这个人',
    structures: [
      structure('persona-turning-point', '经历转折型', '创业、转行、认知变化或方法形成', [
        ['过去的想法', '交代过去的想法或做法，且由本人确认', 0.18],
        ['真实事件', '说明真实发生的事件或问题', 0.22],
        ['关键转折', '呈现改变判断的那一次具体经历', 0.22],
        ['现在的做法', '说明现在实际怎么做，可执行可验证', 0.2],
        ['对观众的意义', '提炼对观众有启发的一点，不升华成普遍规律', 0.18],
      ]),
      structure('persona-choice-principle', '选择与原则型', '价值观、合作标准与业务取舍', [
        ['面临的选择', '提出当时真实面临的一个选择', 0.18],
        ['诱惑与代价', '说明真实存在的诱惑、压力或代价，不虚构高尚动机', 0.2],
        ['判断依据', '讲清作出判断的依据与当时的权衡', 0.24],
        ['体现的原则', '表明这次选择体现的原则', 0.2],
        ['对做事的影响', '说明原则如何影响实际合作或做事方式', 0.18],
      ]),
      structure('persona-behind-scenes', '工作幕后型', '项目交付、备课、方案修改、测试与客服', [
        ['工作现场', '展示真实工作现场或正在做的任务', 0.2],
        ['具体难点', '指出一个具体、可描述的难点', 0.2],
        ['处理过程', '展示本人实际采取的处理过程', 0.26],
        ['判断标准', '说明检查细节与判断标准', 0.18],
        ['真实体会', '表达真实工作体会，不总结成鸡汤', 0.16],
      ]),
      structure('persona-pitfall-review', '踩坑复盘型', '真实失败、项目复盘与经验总结', [
        ['真实错误', '承认一件真实发生的错误，不编造损失', 0.18],
        ['当时判断', '交代当时的判断与依据', 0.2],
        ['实际后果', '说明有事实依据的实际后果', 0.22],
        ['失准分析', '分析当时判断为何失准', 0.22],
        ['改进规则', '给出后来真正采用的改进规则', 0.18],
      ]),
    ],
    materials: [
      {
        key: 'trait',
        label: '想呈现的一个特点',
        placeholder: '希望观众记住的一个特点，例如「做产品会先做减法」',
        required: true,
        maxLength: 60,
      },
      {
        key: 'event',
        label: '一件真实事件',
        placeholder: '背景、当时的选择或动作、实际结果或体会',
        required: true,
        multiline: true,
        maxLength: 600,
      },
      {
        key: 'quote',
        label: '本人原话',
        placeholder: '想直接引用的原话；记不清就留空，改成转述',
        multiline: true,
        maxLength: 200,
      },
      {
        key: 'publicScope',
        label: '可公开范围',
        placeholder: '哪些内容可以公开、哪些不能，例如客户名称需匿名',
        maxLength: 200,
      },
    ],
  },
  {
    id: 'opinion',
    label: '观点·干货型',
    shortLabel: '干货',
    summary: '观众认可判断，并且知道方法怎么用',
    structures: [
      structure('opinion-counterintuitive', '反常识论证型', '纠正误区、表达专业判断或认知升级', [
        ['反常识判断', '提出与常见认知不同的具体判断', 0.2],
        ['常见做法的合理处', '承认常见做法里真实有效的部分', 0.18],
        ['适用条件与局限', '指出它的适用条件与局限', 0.2],
        ['有依据的例子', '用有依据的例子论证，不编造研究或数据', 0.24],
        ['更合适的做法', '给出更合适、可操作的做法', 0.18],
      ]),
      structure('opinion-step-teaching', '步骤教学型', '工具教程、实操教学、SOP 与方法分享', [
        ['明确任务', '明确观众要完成的任务与结果', 0.16],
        ['输入材料', '说明开始前需要的输入或材料', 0.18],
        ['操作步骤', '按顺序拆解操作步骤，动词可执行', 0.3],
        ['完成结果', '展示步骤完成后的输出或判断结果', 0.2],
        ['边界与常见错误', '提醒关键边界、常见错误与适用条件', 0.16],
      ]),
      structure('opinion-wrong-right', '错误与正确对照型', '提示词、文案、销售表达或流程改进', [
        ['常见做法', '展示一种常见的具体做法', 0.18],
        ['具体问题', '解释它在当前任务中的具体问题', 0.22],
        ['改进做法', '展示改进后的做法，条件可比', 0.24],
        ['差异与原因', '对照两种做法的差异及原因', 0.2],
        ['可复用原则', '总结观众可以复用的原则', 0.16],
      ]),
      structure('opinion-problem-breakdown', '问题拆解型', '经营分析、内容诊断或复杂问题拆解', [
        ['表象结果', '描述观众能识别的表象或结果', 0.18],
        ['可能原因', '列出可能原因，不急于定论', 0.24],
        ['原因区别', '说明不同原因之间的区别与识别条件', 0.22],
        ['判断顺序', '给出判断方法或检查顺序', 0.2],
        ['第一步行动', '提供与判断结果对应的第一步行动', 0.16],
      ]),
    ],
    materials: [
      {
        key: 'thesis',
        label: '核心判断',
        placeholder: '这一条要讲清的判断或结论，一句话说清',
        required: true,
        multiline: true,
        maxLength: 200,
      },
      {
        key: 'basis',
        label: '依据或步骤',
        placeholder: '判断成立的原因、适用条件，或可执行的操作步骤',
        required: true,
        multiline: true,
        maxLength: 600,
      },
      {
        key: 'example',
        label: '真实案例',
        placeholder: '真实的案例或过程；没有就留空，或用明确标注的假设示例',
        multiline: true,
        maxLength: 300,
      },
      {
        key: 'boundary',
        label: '适用边界',
        placeholder: '方法在什么前提下有效、什么情况下不适用',
        multiline: true,
        maxLength: 200,
      },
    ],
  },
  {
    id: 'conversion',
    label: '转化型',
    shortLabel: '转化',
    summary: '观众判断适不适合自己，并知道下一步',
    structures: [
      structure('conv-pain-solution', '痛点解决型（PAS）', '咨询服务、陪跑、问题导向的课程或产品', [
        ['具体问题', '提出具体问题，不放大焦虑', 0.16],
        ['现实影响', '说明有资料支持的现实影响', 0.18],
        ['解决机制', '解释产品或服务如何回应这个问题', 0.24],
        ['实际交付与边界', '介绍实际交付内容与服务边界', 0.22],
        ['适配与唯一行动', '说明适配条件并引导唯一行动', 0.2],
      ]),
      structure('conv-delivery-demo', '交付演示型', '工具、模板、课程、工作台或服务方案', [
        ['真实交付物', '展示用户最终会拿到的真实交付物', 0.24],
        ['可用于什么', '说明交付物能用于什么任务', 0.16],
        ['使用演示', '演示实际实现过程或使用步骤', 0.24],
        ['交付清单与边界', '列清交付内容、适用条件与边界', 0.2],
        ['唯一行动', '引导一个清楚、可执行的行动', 0.16],
      ]),
      structure('conv-objection-qa', '疑虑答疑型', '价格、难度、时间、效果、售后等真实顾虑', [
        ['主要顾虑', '提出用户真实存在的主要顾虑', 0.16],
        ['直接回答', '直接回答，不绕开问题', 0.24],
        ['条件与限制', '解释适用条件和限制', 0.22],
        ['已有支持', '说明已存在的支持方式，不承诺未提供的售后', 0.2],
        ['判断建议与下一步', '给出帮助判断的建议和唯一下一步', 0.18],
      ]),
      structure('conv-value-ladder', '价值递进型（AIDA）', '会员社群、课程介绍、服务招募或产品种草', [
        ['情境吸引', '用具体情境吸引注意，不用无法保证的结果', 0.18],
        ['与需求关联', '说明情境与目标用户需求的关联', 0.18],
        ['交付价值与证据', '展开具体交付价值、证据和适配条件', 0.28],
        ['适合与不适合', '说明适合与不适合的情况', 0.2],
        ['唯一行动', '给出唯一行动，与正文问题相连', 0.16],
      ]),
    ],
    materials: [
      {
        key: 'delivery',
        label: '实际交付',
        placeholder: '用户实际能拿到什么：内容、频次、期限、服务边界',
        required: true,
        multiline: true,
        maxLength: 400,
      },
      {
        key: 'fitFor',
        label: '适合对象',
        placeholder: '什么人、什么阶段、什么需求适合',
        required: true,
        multiline: true,
        maxLength: 200,
      },
      {
        key: 'action',
        label: '唯一行动入口',
        placeholder: '真实存在的下一步，例如「看产品资料页」「私信了解」「到店咨询」',
        required: true,
        multiline: true,
        maxLength: 120,
      },
      {
        key: 'notFor',
        label: '不适合对象',
        placeholder: '什么情况不建议买或报名',
        multiline: true,
        maxLength: 200,
      },
      {
        key: 'proof',
        label: '可展示证据',
        placeholder: '演示、案例、授权反馈或可核验材料；没有就留空',
        multiline: true,
        maxLength: 300,
      },
      {
        key: 'objection',
        label: '主要顾虑',
        placeholder: '用户最常问的一个顾虑',
        multiline: true,
        maxLength: 200,
      },
      {
        key: 'price',
        label: '价格与购买条件',
        placeholder: '只填真实信息；没提供就不写',
        maxLength: 120,
      },
    ],
  },
]

/** 「填入本步示例」使用的本地虚构事实，键与上面的 materials 字段一一对应。 */
export const SAMPLE_MATERIALS: Record<VideoPurposeId, Record<string, string>> = {
  acquisition: {
    problem: '想把 AI 用进业务，但不知道第一步从哪下手。',
    method: '先梳理用户从哪里来、如何转化、怎么经营；再选一个最常见的场景，先让老板自己用起来，做出一个可演示的样例。',
    channel: '评论区回复「AI落地」，或通过主页的现有入口了解。',
  },
  persona: {
    trait: '做产品内容前，先做减法',
    event: '第一次给 AI超级助理 写介绍时，我堆了十几条卖点，后来删到只剩三条：本地部署、用自己的经历资料、按改稿持续更新要求。删完以后，客户反而一眼看懂了。',
  },
  opinion: {
    thesis: '想把 AI 用进业务，先梳理业务本身，再挑一个具体场景，不要只盯着工具。',
    basis: '第一步看用户从哪里来；第二步看如何转化；第三步看公司内部如何经营管理。三步梳理清楚，再决定 AI 用在哪。',
  },
  conversion: {
    delivery: 'AI超级助理（示例规格）：本地部署，一台电脑一套；价格 29,800 元/套。',
    fitFor: '企业老板、创业者、个人 IP 创作者和业务负责人，尤其是需要持续输出内容、又想保留自己语气的人。',
    action: '到产品资料页查看交付内容与验收建议，按自己的业务决定。',
  },
}

/** 选填字段的行内示例（点击填入）。 */
export const FIELD_PRESETS: Record<'intro' | 'audience' | 'sellingPoints' | 'pain', string[]> = {
  intro: [
    '本地部署的 AI 工作台，把个人经历和业务资料变成自己的助理。',
    '一台电脑一套，可远程或上门部署，当前聚焦内容创作。',
    '给素材、出初稿、改措辞，改稿原因留下来，越用越像你。',
  ],
  audience: [
    '企业老板、创业者',
    '个人 IP 创作者',
    '需要持续输出内容的业务负责人',
  ],
  sellingPoints: [
    '本地部署，资料留在自己电脑上\n一台电脑一套，可远程或上门部署',
    '个人经历、产品资料、客户常见问题、过往作品\n都能作为助理的参考资料',
    '交付已部署的工作台\n一套可独立操作的创作流程\n以及持续训练优化助理的方法',
  ],
  pain: [
    '每次写内容都要把业务重讲一遍',
    '用过通用 AI 工具，但写出来不像自己',
    '想用 AI 做业务增长，不知道第一步从哪下手',
  ],
}

/* ------------------------------------------------------------------ */
/* 高级向导 · 直播结构预设与快捷段落                                     */
/* ------------------------------------------------------------------ */

export type LiveStructurePreset = {
  id: string
  name: string
  recommended?: boolean
  segmentLabels: string[]
  shares: number[]
}

export const LIVE_STRUCTURE_PRESETS: LiveStructurePreset[] = [
  {
    id: 'live-five-chapter',
    name: '固定五章',
    recommended: true,
    segmentLabels: ['开场暖场', '产品介绍', '痛点共鸣', '促单环节', '复盘收尾'],
    shares: [0.1, 0.25, 0.2, 0.3, 0.15],
  },
  {
    id: 'live-single-product',
    name: '单品爆破',
    segmentLabels: ['开场留人', '痛点场景', '产品演示', '信任证据', '福利说明', '促单收尾'],
    shares: [0.1, 0.18, 0.24, 0.16, 0.14, 0.18],
  },
  {
    id: 'live-knowledge',
    name: '知识直播',
    segmentLabels: ['开场提问', '问题拆解', '方法讲解', '案例演示', '答疑互动', '复盘收尾'],
    shares: [0.1, 0.18, 0.26, 0.2, 0.14, 0.12],
  },
  {
    id: 'live-qna',
    name: '答疑直播',
    segmentLabels: ['开场暖场', '常见问题一', '常见问题二', '现场答疑', '行动引导', '复盘收尾'],
    shares: [0.1, 0.2, 0.2, 0.24, 0.14, 0.12],
  },
]

export const LIVE_QUICK_SEGMENTS: readonly string[] = [
  '开场暖场',
  '产品介绍',
  '痛点共鸣',
  '互动问答',
  '实物演示',
  '信任证据',
  '福利发放',
  '促单环节',
  '答疑',
  '复盘收尾',
  '下场预告',
]

export const VIDEO_QUICK_SEGMENTS: readonly string[] = [
  '生活场景',
  '人物对话',
  '痛点场景',
  '操作演示',
  '烹饪过程',
  '产品植入',
  '卖点与证据',
  '成品品尝',
  '自然引导',
]

export const SEGMENT_WEIGHTS: Record<string, number> = {
  生活场景: 1.0,
  人物对话: 1.1,
  痛点场景: 1.0,
  开场钩子: 0.9,
  钩子: 0.9,
  操作演示: 1.7,
  烹饪过程: 1.7,
  产品植入: 1.3,
  备菜下料: 1.5,
  调味技巧: 1.4,
  卖点讲解: 1.3,
  卖点与证据: 1.3,
  配料证据: 1.2,
  干货解法: 1.6,
  真实经历: 1.4,
  自做对比: 1.4,
  对比测评: 1.4,
  成品展示: 1.0,
  成品品尝: 1.0,
  互动收尾: 0.9,
  自然引导: 0.9,
  心得号召: 0.9,
  行动建议: 0.8,
  留资引导: 0.9,
  行动号召: 0.8,
}

export const DEFAULT_CUSTOM_VIDEO_LABELS = ['痛点', '共情', '干货', '送钩子']
export const DEFAULT_CUSTOM_LIVE_LABELS = ['开场暖场', '产品介绍', '互动问答', '促单环节', '复盘收尾']
export const MAX_CUSTOM_SEGMENTS: Record<ScriptReferenceMode, number> = { video: 7, live: 10 }

/* ------------------------------------------------------------------ */
/* 补丁新增 · 短视频快捷创作：创作目的 / 内容框架 / 爆款复刻               */
/* ------------------------------------------------------------------ */

export type QuickFrameworkSegment = { label: string; timing: string; hint: string }
export type QuickVideoFramework = {
  id: string
  name: string
  suitableFor: string
  segments: QuickFrameworkSegment[]
}

export const QUICK_VIDEO_FRAMEWORKS: QuickVideoFramework[] = [
  {
    id: 'pain-reversal',
    name: '痛点反转型',
    suitableFor: '有明确痛点，且你的观点和常规说法不一样时',
    segments: [
      { label: '痛点场景', timing: '0–3 秒', hint: '一句话说中目标人群正在经历的处境' },
      { label: '反常识观点', timing: '3–10 秒', hint: '打破惯性说法，给出你的判断' },
      { label: '讲清做法', timing: '10–35 秒', hint: '2–3 个要点，结合产品能怎么帮上忙' },
      { label: '收尾行动', timing: '35–45 秒', hint: '一句自然的行动指引，不硬广' },
    ],
  },
  {
    id: 'list',
    name: '干货清单型',
    suitableFor: '产品有 3 个左右清楚的卖点，适合快速讲明白',
    segments: [
      { label: '开头承诺', timing: '0–5 秒', hint: '说清这条视频能帮观众带走 3 件事' },
      { label: '要点一', timing: '5–15 秒', hint: '第一个卖点 + 一句用户能感知的收益' },
      { label: '要点二', timing: '15–25 秒', hint: '第二个卖点 + 一句用户能感知的收益' },
      { label: '要点三', timing: '25–38 秒', hint: '第三个卖点 + 一句用户能感知的收益' },
      { label: '收尾行动', timing: '38–45 秒', hint: '总结一句 + 行动指引' },
    ],
  },
  {
    id: 'opinion',
    name: '观点表达型',
    suitableFor: '老板 / 个人 IP 想输出判断、立住人设时',
    segments: [
      { label: '抛出观点', timing: '0–5 秒', hint: '直接说你的判断，不绕弯' },
      { label: '为什么这么想', timing: '5–20 秒', hint: '用经历或观察说明来源' },
      { label: '拆开讲原因', timing: '20–35 秒', hint: '两三条理由，讲清背后的逻辑' },
      { label: '给出判断', timing: '35–45 秒', hint: '回到观点，给观众一个可执行的动作' },
    ],
  },
  {
    id: 'story',
    name: '故事经历型',
    suitableFor: '有真实经历、客户故事或自己的踩坑故事时',
    segments: [
      { label: '场景开头', timing: '0–5 秒', hint: '某天、某个客户、某件事，直接进入画面' },
      { label: '冲突与转折', timing: '5–20 秒', hint: '遇到了什么问题，哪里卡住了' },
      { label: '怎么解决的', timing: '20–35 秒', hint: '你做了什么，产品在其中起了什么作用' },
      { label: '得到什么启发', timing: '35–45 秒', hint: '一句总结 + 自然收尾' },
    ],
  },
  {
    id: 'avoid-pit',
    name: '避坑提醒型',
    suitableFor: '目标人群常犯某个错误、你可以指出正确做法时',
    segments: [
      { label: '警告钩子', timing: '0–5 秒', hint: '「千万别再……」「这几种做法最费钱」' },
      { label: '常见错误一', timing: '5–15 秒', hint: '第一个坑：错在哪、后果是什么' },
      { label: '常见错误二', timing: '15–28 秒', hint: '第二个坑：错在哪、后果是什么' },
      { label: '正确做法', timing: '28–38 秒', hint: '应该怎么做，产品如何承接' },
      { label: '收尾行动', timing: '38–45 秒', hint: '一句提醒 + 行动指引' },
    ],
  },
]

export type QuickVideoPurpose = {
  id: VideoPurposeId
  name: string
  structures: Array<{ id: string; name: string }>
}

/** 快捷创作区的「创作目的 → 叙事结构」可见选项（取自原版四种目的下的 16 套结构）。 */
export const QUICK_VIDEO_PURPOSES: QuickVideoPurpose[] = QUICK_PURPOSE_ORDER.map((purposeId) => {
  const purpose = SCRIPT_PURPOSES.find((item) => item.id === purposeId)
  return {
    id: purposeId,
    name: QUICK_PURPOSE_LABELS[purposeId],
    structures: (purpose?.structures ?? []).map((item) => ({ id: item.id, name: item.name })),
  }
})

export const QUICK_REPLICA_LENGTH_OPTIONS: Array<{ value: ReplicaLength; label: string }> = [
  { value: 'auto', label: '按素材决定' },
  { value: 'short', label: '短稿' },
  { value: 'deep', label: '深度稿' },
]

/** 虚构参考口播样文：只用于本地规则拆解，不来自任何真实账号或作品。 */
export const SAMPLE_REFERENCE_TEXT =
  '你有没有发现，同样一个 AI 工具，有人用它写出像自己的内容，有人用几次就放下了？其实大家想要的很简单：写出初稿、像自己、还能持续变好。第一，先看资料有没有放进去；第二，再看改稿有没有留下来；第三，看看是不是装在自己电脑上。如果你也想用 AI 做内容创作，先把这三件事看清楚，再决定从哪开始。'

/** 快捷创作里“没有想法”时填入的方向模板（含 {product} 占位）。 */
export const QUICK_IDEA_TEMPLATES: string[] = [
  '用三步讲清怎么开始用{product}：先梳理素材，再看资料，最后看适不适合自己。',
  '很多人用{product}只盯着工具，其实先做这三件事更重要。',
  '同样是用{product}写内容，为什么有的像模板、有的像自己？今天把差别讲明白。',
  '如果你是第一次了解{product}，这条视频先帮你避开三个常见的误区。',
]

export const QUICK_SAMPLE_FILE: { label: string; content: string } = {
  label: '示例素材 · AI超级助理产品摘要.txt',
  content:
    '示例：AI超级助理；本地部署，一台电脑一套；价格 29,800 元/套；模型调用费客户自担；当前聚焦内容创作；面向企业老板、创业者、个人 IP 创作者和业务负责人。',
}

export const QUICK_SAMPLE_VOICE_TEXT = '想说清楚 AI超级助理 怎么先出一版像你的内容初稿，顺便讲清本地部署和资料准备。'

/* ------------------------------------------------------------------ */
/* 静态流程画布与本地提示                                                */
/* ------------------------------------------------------------------ */

export type ReferenceWorkflowStage = {
  id: string
  roleName: string
  roleTag: string
  kind: 'model' | 'algo'
  principle: string
}

/** 原版八阶段流程的只读说明；本页只展示静态卡片，不运行任何阶段。 */
export const SCRIPT_WORKFLOW_STAGES: ReferenceWorkflowStage[] = [
  {
    id: 'autofill',
    roleName: '预填',
    roleTag: 'AI 轻量',
    kind: 'model',
    principle: '产品名一填好，先猜出人群、卖点和痛点，用户不管也能继续。',
  },
  {
    id: 'planner',
    roleName: '策划员',
    roleTag: 'AI',
    kind: 'model',
    principle: '只拆目标、场景、事实与购买障碍；目标、时长和转化强度由用户配置锁定，缺失事实不靠假设升级。',
  },
  {
    id: 'structurer',
    roleName: '结构师',
    roleTag: 'AI + 检索',
    kind: 'model',
    principle: '只从既有结构库选公式并写 purpose/share；宿主锁定段数、名称、顺序和稳定 id，并归一化 share。',
  },
  {
    id: 'writer',
    roleName: '编剧',
    roleTag: 'AI',
    kind: 'model',
    principle: '按宿主锁定的 id、顺序、预算逐段写口播与画面/动作；只使用给定事实，long 直播按章生成后合并。',
  },
  {
    id: 'hardcheck',
    roleName: '硬校验',
    roleTag: '纯算法',
    kind: 'algo',
    principle: '字数、违禁词、必含词、医疗与收益承诺、虚假紧迫感交给代码判定，不交给模型。',
  },
  {
    id: 'reviewer',
    roleName: '评审',
    roleTag: '独立 AI',
    kind: 'model',
    principle: '评审只依据文本与硬校验给模拟内容分，不冒充真实留存；硬错误必须标 mustFix，未知 id 由宿主拦截。',
  },
  {
    id: 'editor',
    roleName: '编辑',
    roleTag: 'AI 循环',
    kind: 'model',
    principle: 'targets 携带完整原稿与授权 id；模型返回全文但宿主只合并目标段字段，失败保留上一有效版本。',
  },
  {
    id: 'finalize',
    roleName: '定稿',
    roleTag: '纯算法',
    kind: 'algo',
    principle: '补齐时间码并复核硬错误；仍有未解除问题时如实标注待修改项后照常交付，不整份丢弃成稿。',
  },
]

export const SAMPLE_PERSONA_NAME = '四海（示例）'

