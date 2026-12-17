/**
 * U7 人设与写作记忆 · 本页虚构样例（只读）。
 *
 * 约定：
 * - 这里的姓名、账号、经历、案例、样文全部为虚构演示内容，仅用于 UI 参考；
 * - 不读取旧版 `services/persona`、IndexedDB、真实账号或任何外部资料；
 * - 页面需要编辑时先复制进自己的 `useState`，不要修改本文件的导出对象。
 */

import type { PersonaQuestionnaire, UserProfileFormData, WritingMemoryState } from './model.ts'

export const DEMO_PERSONA_ID = 'persona-linwan'
export const DEMO_SELECT_PERSONA_ID = 'persona-weekend'
export const DEMO_DRAFT_PERSONA_ID = 'persona-coffee'
export const DEMO_WRITING_VERSION_ID = 'ver-seed-1'

/** 示例「人设候选方案」：3 套定位 × 3 套表达风格（账号包装）。 */
export const DEMO_CANDIDATES_MARKDOWN = `# 人设定位 Profile

## 一、人物优势

- 真实优势：跟拍过 12 家社区小店一整个季节，能把店主的一句原话讲成街坊愿意出门的理由。
- 可放大的竞争力：把一门手艺拆成「一个场景 + 一个细节 + 一句邀请」的三段式内容，店主自己就能拍。

## 二、目标人群与需求

- 核心客户：有一门拿手手艺、线上内容零散的社区店主
- 典型场景：午休刷到附近新店；朋友问「这条街有什么好吃的」
- 三大痛点：拍了没人看；只会喊好吃；一面对镜头就不知道说什么
- 当前替代方案及其不足：找代运营一次性拍完，内容像广告，店主自己接不住
- 购买动机：想用真实的内容带来稳定的回头客

## 三、3 套人设定位方案

### 定位方案 A：专业权威型

- 基础身份：8 年品牌内容顾问
- 核心优势：有一套可复用的门店内容方法
- 精准用户：想把内容做成长期资产的小店老板
- 核心需求：把内容做得专业、可复制
- 细分赛道：本地小店品牌内容
- 差异化价值：方法论完整，从定位到拍摄都有模板
- 可信背书：服务过 40 多家门店
- 产品承接：门店内容陪跑
- 一句话专业定位：用 8 年品牌经验，陪小店把内容做成长期资产
- 三个人格标签：专业、可靠、有章法
- 一句记忆点表达：不靠运气，靠方法

### 定位方案 B：垂直细分型

- 基础身份：只服务社区小店的探店内容编辑
- 核心优势：懂小店的手艺，也懂街坊爱看什么
- 精准用户：有一门拿手手艺的社区店主
- 核心需求：让附近的人看见并记住自己的店
- 细分赛道：社区小店探店内容
- 差异化价值：不拍大制作，只拍让人想出门的细节
- 可信背书：跟拍过 12 家社区小店的一整个季节
- 产品承接：3 天探店内容工作坊
- 一句话专业定位：只写社区小店，让街坊看完就愿意出门
- 三个人格标签：亲切、懂行、会讲故事
- 一句记忆点表达：这条街上的好店，我先替你看过了

### 定位方案 C：实战差异化型

- 基础身份：自己开过 3 年小馆子的内容顾问
- 核心优势：从店主的语言里找内容，不写广告腔
- 精准用户：怕内容太像广告的小店老板
- 核心需求：不用演，也能拍出被信任的内容
- 细分赛道：小店真实内容改造
- 差异化价值：老板出镜不尴尬，员工也能拍
- 可信背书：帮 6 家小店把老板账号做到稳定周更
- 产品承接：真实内容改造营
- 一句话专业定位：不教你演网红，只帮老板把真话拍出来
- 三个人格标签：实在、直接、不端着
- 一句记忆点表达：好店不用演

## 四、3 套账号包装建议

### 专业型

- 账号昵称建议：林晚 · 门店内容手记
- 账号简介：8 年品牌内容顾问，只写社区小店的方法与案例。
- 置顶内容主题：一条内容的三个镜头；小店老板的第一次出镜

### 亲和型

- 账号昵称建议：林晚逛小店
- 账号简介：替街坊先看一遍附近的好手艺，也教老板自己拍。
- 置顶内容主题：这家店只卖三样东西；老板的一天

### 差异化型

- 账号昵称建议：林晚不写广告
- 账号简介：不教老板演网红，只把真话拍成内容。
- 置顶内容主题：拒绝广告腔的 3 个改写；老板原话就是脚本

## 五、禁止事项与表达红线

- 人设红线：不装专家、不承诺涨粉数字、不编造探店经历
- 内容红线：不贬低同行、不用未经同意的店主原话
- 风格红线：少用黑话和感叹号，不用夸张标题
`

/** 第一份完整人设问卷（高级版，虚构）。 */
export const DEMO_QUESTIONNAIRE: PersonaQuestionnaire = {
  publicName: '林晚',
  occupation: '品牌内容顾问 · 社区小店内容编辑',
  industry: '本地生活内容服务',
  role: '品牌内容顾问',
  primaryBusiness: '帮社区小店把真实手艺讲成街坊愿意出门的故事',
  targetClients: '有一门好手艺、线上内容零散的社区店主',
  clientPainPoints: '拍了没人看，只会喊好吃，不知道镜头该对哪里',
  desiredImage: '亲切、懂行、不端着',
  additionalInfo: '',
  education: '新闻学本科，读过一年视觉叙事工作坊',
  workExperience:
    '8 年品牌内容经验，近 3 年专注社区小店的探店与口播内容；跟拍过 12 家小店的一整个季节。',
  strengths: '能从老板的原话里找到最打动人的细节，把复杂生意拆成三段式内容，店主自己也能拍。',
  cases: '跟拍过 12 家社区小店一整个季节，帮 6 家店把老板账号做到稳定周更；其中一家面馆的「老板原话」系列成为店里客人主动提起的内容。',
  results: '3 家合作店在活动期的周末客流有提升（店主自述，未做第三方审计）',
  proofNotes: '可提供脱敏脚本与店主反馈截图，公开引用前会先征得同意。',
  reputation: '店主评价「像在跟熟人聊天，不端着」；合作过的编辑说「改稿意见都很具体」。',
  audiences: '35–55 岁、有一门拿手手艺的社区店主，最想先服务刚起步的夫妻店',
  clientSituations: '「拍了几十条没人看」「一面对镜头就不会说话」「客人都是路过，留不住」',
  paidStatus: 'yes',
  paidNotes: '以季度陪跑和工作坊为主，也有单次内容诊断。',
  products: '门店内容陪跑（季度）+ 3 天探店内容工作坊',
  delivery: '每周一次线上复盘，脚本逐条批改，不承诺涨粉数字，也不代剪代投。',
  revenueNotes: '陪跑订阅 + 工作坊，偶尔接单次诊断。',
  accountGoals: ['consult', 'influence'],
  methods: '先找真话，再定场景，最后才写脚本；每条内容只讲一件事。',
  competitors: '代运营团队、模板式短视频课程、自己随手拍的店员',
  differentiation: '不代剪不代投，只教老板用自己的话拍；从店主的原话里找开头。',
  platforms: '抖音主阵地，小红书同步图文切片；视频号只发熟客向内容。',
  keyword1: '懂行',
  keyword2: '实在',
  keyword3: '能照做',
  keywordNotes: '希望街坊觉得「这个人说的店，我想去试试」。',
  contentThemes: '探店细节、老板原话、小店内容避坑、一周复盘',
  signatureStory: '自己的第一条爆款，是把面馆老板的一句话原封不动放进了开头。',
  personaRedlines: '不装专家、不承诺涨粉数字、不编造探店经历',
  contentRedlines: '不贬低同行、不用未经同意的店主原话',
  styleRedlines: '少用黑话和感叹号，不用夸张标题',
  citePermission: 'anonymous',
  shareWillingness: 'public',
}

/** 第二份记录：已生成候选方案、尚未选定主定位（简易版，虚构）。 */
export const DRAFT_SELECT_QUESTIONNAIRE: PersonaQuestionnaire = {
  publicName: '周末小店观察',
  occupation: '内容编辑',
  industry: '本地生活',
  role: '内容编辑',
  primaryBusiness: '记录周末逛到的社区小店',
  targetClients: '喜欢探店的街坊',
  clientPainPoints: '',
  desiredImage: '真实、克制',
  additionalInfo: '',
  education: '',
  workExperience: '',
  strengths: '',
  cases: '',
  results: '',
  proofNotes: '',
  reputation: '',
  audiences: '',
  clientSituations: '',
  paidStatus: '',
  paidNotes: '',
  products: '',
  delivery: '',
  revenueNotes: '',
  accountGoals: [],
  methods: '',
  competitors: '',
  differentiation: '',
  platforms: '',
  keyword1: '',
  keyword2: '',
  keyword3: '',
  keywordNotes: '',
  contentThemes: '',
  signatureStory: '',
  personaRedlines: '',
  contentRedlines: '',
  styleRedlines: '',
  citePermission: '',
  shareWillingness: '',
}

/** 第三份记录：只填了简易版前两项的空白草稿（虚构）。 */
export const SIMPLE_DRAFT_QUESTIONNAIRE: PersonaQuestionnaire = {
  ...DRAFT_SELECT_QUESTIONNAIRE,
  publicName: '阿澄的咖啡笔记',
  occupation: '咖啡店主',
  industry: '精品咖啡',
  role: '咖啡店主',
  primaryBusiness: '',
  targetClients: '',
  desiredImage: '',
}

/** 旧版人设原文片段（用于「包含旧版人设档案记录」折叠态）。 */
export const LEGACY_ORIGINAL_SAMPLE = `# 旧版人设档案（示例原文）

- 账号名称：林晚
- 一句话介绍：一个替街坊先去看店的编辑
- 内容方向：社区小店、真实手艺、老板原话
- 表达习惯：像跟熟人聊天，少用感叹号

> 说明：这是一段虚构的旧版原文，仅用于展示旧版档案折叠区。
`

/** 简易版「填入示例」使用的虚构表单。 */
export const EXAMPLE_SIMPLE_FORM: UserProfileFormData = {
  industry: '本地生活内容服务',
  role: '品牌内容顾问',
  primaryBusiness: '帮社区小店把真实手艺讲成街坊愿意出门的故事',
  targetClients: '有一门好手艺、线上内容零散的社区店主',
  clientPainPoints: '拍了没人看，只会喊好吃，不知道镜头该对哪里',
  desiredImage: '亲切、懂行、不端着',
  additionalInfo: '可提供脱敏的探店脚本样例',
}

/** 简易版 / 高级版输入建议（来自旧版问卷预设，保持可点选）。 */
export const FIELD_PRESETS: Readonly<Record<string, readonly string[]>> = {
  industry: ['本地生活内容服务', '品牌咨询', '精品咖啡', '餐饮小店', '知识付费'],
  role: ['品牌内容顾问', '探店内容编辑', '咖啡店主', '短视频运营顾问', '企业品牌顾问'],
  primaryBusiness: [
    '帮社区小店把真实手艺讲成街坊愿意出门的故事',
    '为小微团队提供选题策划与口播脚本辅导',
    '记录独立咖啡馆的豆子与日常',
  ],
  targetClients: [
    '有一门好手艺、线上内容零散的社区店主',
    '刚开始做短视频的个体创业者',
    '喜欢探店的街坊与自由职业者',
  ],
  clientPainPoints: [
    '拍了没人看，只会喊好吃，不知道镜头该对哪里',
    '选题发散、表达没有固定人设',
    '内容像广告，店主自己接不住',
  ],
  desiredImage: ['亲切、懂行、不端着', '专业、可靠、有章法', '真实、克制、有细节'],
  occupation: ['品牌内容顾问', '知识付费讲师', '本地生活探店博主', '企业品牌顾问', '健身教练'],
  platforms: ['抖音', '小红书', '视频号', 'B站', '公众号', '快手'],
  contentThemes: ['起号避坑', '案例拆解', '方法论', '日常 vlog', '直播预告'],
  products: ['1v1 咨询', '陪跑订阅', '线下课', '线上训练营', '代运营诊断'],
  audiences: ['小微企业主', '职场新人', '本地商家', '宝妈群体', '自由职业者'],
}

/** 初始写作资料：作者确认过的表达偏好与近期样文（虚构）。 */
export const DEMO_WRITING_STYLE = `像跟熟客交代安排：先用一句话说清缘由，再给具体安排；短句为主，少用感叹号和空泛抒情。`

export const DEMO_WRITING_SAMPLES = `今天试了三种豆子，最后留下的是那支水洗。原因很简单：酸得干净，放凉了也好喝。

菜单先不改，周末两天做手冲，一杯一杯来。`

export const DEMO_WRITING_SAMPLES_SECOND = `老板问我，拍视频要不要先写脚本。我说，先把昨天客人夸你的那句话记下来。真话比脚本好用。

下次来，我教你把这句话放在开头。`

/** 初始已确认写法规则与一条历史版本（虚构）。 */
export const DEMO_WRITING_MEMORY_SEED: WritingMemoryState = {
  summary:
    '林晚，品牌内容顾问，面向社区小店店主；跟拍过 12 家社区小店，擅长从店主原话里找内容。',
  rules: [
    {
      id: 'rule-seed-1',
      text: '先说缘由，再给安排；能用短句就不用长句。',
      basis: '作者手动维护',
      scope: '全部内容',
      source: 'manual',
      createdAt: '2026-12-10T09:00:00.000Z',
    },
    {
      id: 'rule-seed-2',
      text: '少用感叹号，不靠情绪词撑语气。',
      basis: '样文 2 句未出现感叹号',
      scope: '所有公开内容',
      source: 'sample',
      createdAt: '2026-12-12T10:20:00.000Z',
    },
  ],
  pendingCandidates: [],
  rejected: [],
  todoItems: [],
  lastAnalysis: undefined,
  lastSentences: undefined,
  versions: [
    {
      id: 'ver-seed-1',
      label: '手动修改写作资料',
      createdAt: '2026-12-12T10:20:00.000Z',
      summary: '林晚，品牌内容顾问，面向社区小店店主。',
      writingStyle: '早先的写法：多讲感受，少讲安排。',
      rules: [],
    },
  ],
  updatedAt: '2026-12-12T10:20:00.000Z',
}

/** 记录里的示例时间（固定字符串，避免测试受本地时区影响）。 */
export const DEMO_UPDATED_AT = '2026-12-15T09:30:00.000Z'
export const DRAFT_SELECT_UPDATED_AT = '2026-12-14T16:10:00.000Z'
export const DRAFT_SIMPLE_UPDATED_AT = '2026-12-13T11:05:00.000Z'
