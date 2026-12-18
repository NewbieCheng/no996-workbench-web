/**
 * U7 人设与写作记忆 · 本页示例（四海真实资料整理版）。
 *
 * 资料依据：
 * - 00-总控台/四海个人档案.md
 * - 00-总控台/2026-11-11_四海IP信息更新.md
 * - 00-总控台/2026-11-11_四海表达风格.md
 * - 00-总控台/业务全景图.md
 *
 * 约定：
 * - 第一份主记录（四海 · AI落地创业者）按上述真实资料整理；
 * - 另外两份记录只用于展示“待选 / 空白草稿”记录状态，同样取四海业务里的真实名称；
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

- 真实优势：约 12 年企业一线经历，做过私域运营、业务增长和运营工具；近两年在杭州创业，正在推进企业 AI 落地项目。
- 可放大的竞争力：把 AI 落到具体业务环节，而不是只讲概念；每讲一个方法，都能拿出自己项目里的做法、进度和复盘。

## 二、目标人群与需求

- 核心客户：大健康行业的创业者、品牌方老板、业务负责人和高管
- 典型场景：刷到同行用 AI 做增长的内容；团队商量怎么用 AI 提效；自己试过通用 AI 工具但落不到业务里
- 三大痛点：想用 AI 但不知道从哪个环节下手；生成的内容落不到业务动作上；老板自己不用，指望员工跑通
- 当前替代方案及其不足：自己写、交给运营同事写、用通用 AI 工具，每次都要重复交代业务、核对口径
- 购买动机：找到一个懂业务、能落到具体环节的 AI 落地帮手

## 三、3 套人设定位方案

### 定位方案 A：专业权威型

- 基础身份：AI 创业公司老板、AI 落地操盘手
- 核心优势：把 AI 用到获客、私域转化和经营管理，有正在推进的真实项目
- 精准用户：想认真把 AI 落到业务里的企业老板
- 核心需求：少走弯路，找一套能落地的方法
- 细分赛道：企业 AI 落地与业务增长
- 差异化价值：自己在一线做项目和培训，方法都来自实践
- 可信背书：杭州今天不加班科技创始人；付费知识星球「四海 AI 增长圈」主理人
- 产品承接：AI 业务增长培训、AI超级助理
- 一句话专业定位：用真实的项目实践，陪老板把 AI 落到业务增长里
- 三个人格标签：专业、实战、不端着
- 一句记忆点表达：AI 不是概念，是业务里的具体动作

### 定位方案 B：实战差异化型

- 基础身份：正在一线做 AI 落地的创业者
- 核心优势：把项目里做了什么、做到哪一步、怎么判断效果，原样讲出来
- 精准用户：怕被概念忽悠、想看真实做法的老板和业务负责人
- 核心需求：知道 AI 到底能解决自己业务里的哪个问题
- 细分赛道：大健康行业的 AI 业务增长
- 差异化价值：不吹效果，不编案例；已实践的讲实践，还在验证的讲进度
- 可信背书：九江双蒸 AI 落地项目已跑通获客与私域转化闭环（对外匿名）
- 产品承接：四海 AI 增长圈、AI超级助理
- 一句话专业定位：正在用 AI 做业务增长的操盘手，把做过的事讲明白
- 三个人格标签：真实、口语、有复盘
- 一句记忆点表达：我做过什么、踩了什么坑，都讲给你听

### 定位方案 C：垂直细分型

- 基础身份：只讲大健康企业 AI 落地的操盘手
- 核心优势：围绕一个行业把获客、私域转化和经营管理讲透
- 精准用户：大健康行业的创业者、品牌方老板和业务负责人
- 核心需求：同行的真实做法，能直接对照自己的业务
- 细分赛道：大健康行业 AI 落地
- 差异化价值：只讲自己验证过的环节，不跨行业拼观点
- 可信背书：正在服务大健康客户推进 AI 落地
- 产品承接：企业 AI 落地服务、大健康 AI 实战课
- 一句话专业定位：只讲大健康行业，把 AI 用到获客和转化的具体环节
- 三个人格标签：专注、懂行、能照做
- 一句记忆点表达：大健康用 AI，先看别人怎么落地

## 四、3 套账号包装建议

### 专业型

- 账号昵称建议：四海 · AI落地创业者
- 账号简介：杭州今天不加班科技创始人，讲 AI 在业务增长里的真实实践。
- 置顶内容主题：AI 增长获客怎么开始；私域转化里 AI 能做什么

### 亲和型

- 账号昵称建议：四海--AI落地创业者
- 账号简介：一个正在用 AI 做业务增长的创业者，分享真实项目、培训干货和个人思考。
- 置顶内容主题：我为什么开始做 AI 落地；客户项目做到哪一步了

### 差异化型

- 账号昵称建议：四海不吹 AI
- 账号简介：不吹概念、不编案例，讲自己做过、还在验证的 AI 落地实践。
- 置顶内容主题：用 AI 做增长前先想清楚的事；那些还没验证的设想

## 五、禁止事项与表达红线

- 人设红线：不装技术大神、全能顾问或创业导师；不编造客户案例、收入、增长数据或权威背书
- 内容红线：客户品牌与项目信息对外脱敏；不承诺“用了 AI 就一定增长、降本、省人、成交”
- 风格红线：不用“颠覆”“革命”“降维打击”“认知升级”等大词，不用“云股东”“公司自救”旧话术
`

/** 第一份完整人设问卷（高级版，四海真实资料）。 */
export const DEMO_QUESTIONNAIRE: PersonaQuestionnaire = {
  publicName: '四海',
  occupation: 'AI 创业公司老板 · AI 落地操盘手',
  industry: '企业 AI 落地与业务增长',
  role: 'AI 落地操盘手',
  primaryBusiness: '用 AI 帮大健康企业和经营团队做业务增长与提效：AI 工具与插件开发、AI 业务增长培训、付费知识星球「四海 AI 增长圈」',
  targetClients: '大健康行业的创业者、品牌方老板、业务负责人和高管',
  clientPainPoints: '想用 AI 但不知道从哪个环节下手；生成的内容落不到业务动作上；老板自己不用，指望员工跑通',
  desiredImage: '真实、口语、有实战和复盘感，专业但不端着',
  additionalInfo: '已公开案例需脱敏；对外只讲验证过的做法',
  education: '',
  workExperience:
    '约 12 年企业一线经历，做过私域运营、业务增长与运营工具；近两年在杭州创业，创办今天不加班科技，聚焦企业 AI 落地。',
  strengths:
    '把 AI 用到具体经营环节：先梳理用户从哪里来、如何一步步转化、公司如何经营管理，再判断 AI 用在哪；擅长把实践整理成可复用的 Skill、提示词和工作流。',
  cases:
    '九江双蒸 AI 落地项目：已实现 AI 增长获客和 AI 私域转化的完整闭环（对外匿名，不披露客户名称与业绩数据）。',
  results: '获客与私域转化两个闭环已跑通；具体业绩数据未确认、不对外披露。',
  proofNotes: '客户案例对外匿名并脱敏；不编造增长比例、收入或客户评价；公开引用前先确认授权。',
  reputation: '不做未经本人确认的外部评价与背书。',
  audiences: '大健康行业的创业者、品牌方老板、业务负责人和高管；四海 AI 增长圈同时面向希望用 AI 提效、做增长的个人用户。',
  clientSituations: '「业务想用 AI，但不知道从哪下手」「用 AI 写了文案，却落不到业务动作上」「老板自己不用，指望员工自己跑通」',
  paidStatus: 'yes',
  paidNotes: '四海 AI 增长圈为付费知识星球，已上线持续更新；工具在开发中，培训课件在制作中。',
  products: 'AI 工具与插件开发（开发中）｜AI 业务增长培训（课件制作中）｜四海 AI 增长圈（付费知识星球，已上线）',
  delivery: '增长圈权益包括学习资料、干货与实操案例、实践复盘、答疑、直播、工具使用与课程；具体开放状态以实际交付为准。',
  revenueNotes: '三块业务：工具开发、业务增长培训、知识星球；具体收入数据不公开。',
  accountGoals: ['influence', 'consult'],
  methods: '业务本身是核心，AI 是辅助工具：先梳理用户从哪里来、如何转化、公司如何经营管理，再从具体小场景切入；老板要先用起来。',
  competitors: '自己写、交给运营同事写、通用 AI 工具。',
  differentiation: '不卖概念；用真实项目的实践和复盘讲 AI，并用本地部署的 AI超级助理 把个人经验与业务资料沉淀成自己好用的助理。',
  platforms: '小红书、视频号、公众号同步推进；一套内容改编成文章、短视频或图文多平台分发，坚持日更，真人出镜。',
  keyword1: 'AI落地',
  keyword2: '业务增长',
  keyword3: '实战复盘',
  keywordNotes: '希望别人想用 AI 提效、做业务增长时，能想到「我朋友圈里有个人叫四海」。',
  contentThemes: 'AI 业务增长实操、项目干货与个人思考、行业资讯',
  signatureStory: '从线下招生销售做起，做过公众号涨粉、运营工具和私域增长；近两年在杭州创业，正在把 AI 用到客户的获客和私域转化里。',
  personaRedlines: '不装技术大神、全能顾问或创业导师；不编造客户案例、收入、增长数据或权威背书；不把开发中的工具写成已上线。',
  contentRedlines: '客户品牌与项目信息对外脱敏；不承诺“用了 AI 就一定增长、降本、省人、成交”；不编造会议、对话或项目情节。',
  styleRedlines: '不用“颠覆”“革命”“降维打击”“认知升级”等大词；不写成功学鸡血、官方通告腔、空泛口号或密集术语；不用“云股东”“公司自救”旧话术。',
  citePermission: 'anonymous',
  shareWillingness: 'public',
}

/** 第二份记录：已生成候选方案、尚未选定主定位（简易版）。 */
export const DRAFT_SELECT_QUESTIONNAIRE: PersonaQuestionnaire = {
  publicName: '增长头马',
  occupation: '公众号主理人',
  industry: '企业 AI 落地',
  role: '公众号主理人',
  primaryBusiness: '分享用 AI 做业务增长和提效的真实实践',
  targetClients: '大健康行业的创业者、品牌方老板和业务负责人',
  clientPainPoints: '',
  desiredImage: '实用、克制、有案例',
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

/** 第三份记录：只填了简易版前两项的空白草稿。 */
export const SIMPLE_DRAFT_QUESTIONNAIRE: PersonaQuestionnaire = {
  ...DRAFT_SELECT_QUESTIONNAIRE,
  publicName: '四海AI增长圈',
  occupation: '知识星球主理人',
  industry: '知识付费',
  role: '主理人',
  primaryBusiness: '',
  targetClients: '',
  desiredImage: '',
}

/** 旧版人设原文片段（用于「包含旧版人设档案记录」折叠态）。 */
export const LEGACY_ORIGINAL_SAMPLE = `# 旧版人设档案

- 账号名称：四海
- 一句话介绍：AI 创业公司老板，也是一名 AI 落地操盘手
- 内容方向：AI 业务增长、私域转化、项目实操复盘
- 表达习惯：真实、口语、短句；专业，但不端着

> 说明：这是一段旧版档案原文，仅用于展示旧版档案折叠区。
`

/** 简易版「填入示例」使用的表单（四海真实资料）。 */
export const EXAMPLE_SIMPLE_FORM: UserProfileFormData = {
  industry: '企业 AI 落地与业务增长',
  role: 'AI 落地操盘手',
  primaryBusiness: '用 AI 帮大健康企业和经营团队做业务增长与提效',
  targetClients: '大健康行业的创业者、品牌方老板、业务负责人和高管',
  clientPainPoints: '想用 AI 但不知道从哪个环节下手；生成的内容落不到业务动作上',
  desiredImage: '真实、口语、有实战和复盘感，专业但不端着',
  additionalInfo: '客户案例对外匿名并脱敏',
}

/** 简易版 / 高级版输入建议（可点选的示例建议）。 */
export const FIELD_PRESETS: Readonly<Record<string, readonly string[]>> = {
  industry: ['企业 AI 落地', 'AI 业务增长培训', '知识付费', '大健康', '私域运营'],
  role: ['AI 落地操盘手', 'AI 创业公司老板', '知识星球主理人', 'AI 增长培训讲师', '企业 AI 落地顾问'],
  primaryBusiness: [
    '用 AI 帮大健康企业和经营团队做业务增长与提效',
    '用 AI 做获客增长、私域转化和经营管理',
    '把个人经验和业务资料沉淀成自己的本地 AI 助理',
  ],
  targetClients: [
    '大健康行业的创业者、品牌方老板、业务负责人和高管',
    '想用 AI 提效、做增长的个人用户',
    '刚开始用 AI 做内容的企业老板',
  ],
  clientPainPoints: [
    '想用 AI 但不知道从哪个环节下手',
    '用 AI 写了文案，却落不到业务动作上',
    '老板自己不用，指望员工自己跑通',
  ],
  desiredImage: ['真实、口语、有复盘感', '专业，但不端着', '讲得明白、能照做'],
  occupation: ['AI 落地操盘手', 'AI 创业公司老板', '知识付费主理人', 'AI 培训讲师', '企业增长顾问'],
  platforms: ['抖音', '小红书', '视频号', 'B站', '公众号', '快手'],
  contentThemes: ['AI 业务增长实操', '项目复盘', '行业资讯', '培训干货', '实操案例'],
  products: ['AI超级助理', '四海 AI 增长圈', 'AI 业务增长培训', '企业 AI 落地服务', 'AI 工具与插件开发'],
  audiences: ['企业老板', '创业者', '大健康品牌方', '业务负责人', '高管'],
}

/** 初始写作资料：四海确认过的表达偏好与近期样文。 */
export const DEMO_WRITING_STYLE = `真实、口语、短句，有实战和复盘感；专业但不端着，不堆技术术语。先讲清楚遇到什么问题、做了什么、观察到什么、有什么判断，不写成功学鸡血和空泛口号。`

export const DEMO_WRITING_SAMPLES = `今天帮客户把私域转化的流程梳理了一遍：客户从哪里来、在哪一步加微信、问完问题之后谁来跟进，一步一步写清楚。写完发现，AI 能接手的只是其中几个环节。先把业务讲清楚，再谈用 AI。

晚上把 AI超级助理 的部署流程又过了一遍。能远程的就别让客户跑一趟，能写进说明书的就别靠记性。工具不复杂，难的是让客户自己能用起来。`

export const DEMO_WRITING_SAMPLES_SECOND = `有人问我，用 AI 写文案是不是就不用想内容了。我说，你连昨天的素材都没有，AI 写一万遍也不像你。

我的做法是先挑一件真实发生的事，一句话说清楚：做了什么、遇到什么、怎么想的。剩下的，再让助理帮你写顺。`

/** 初始已确认写法规则与一条历史版本。 */
export const DEMO_WRITING_MEMORY_SEED: WritingMemoryState = {
  summary:
    '四海，AI 创业公司老板、AI 落地操盘手，围绕大健康行业做 AI 业务增长；表达真实、口语、短句，有实战和复盘感。',
  rules: [
    {
      id: 'rule-seed-1',
      text: '先说清楚遇到什么问题、做了什么、有什么判断，再讲方法。',
      basis: '作者手动维护',
      scope: '全部内容',
      source: 'manual',
      createdAt: '2026-12-10T09:00:00.000Z',
    },
    {
      id: 'rule-seed-2',
      text: '不堆技术术语，不用“颠覆”“认知升级”这类大词。',
      basis: '按四海表达风格整理',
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
      summary: '四海，AI 落地的创业者，真实、口语、短句。',
      writingStyle: '早先的写法：先铺背景，再给结论。',
      rules: [],
    },
  ],
  updatedAt: '2026-12-12T10:20:00.000Z',
}

/** 记录里的示例时间（固定字符串，避免测试受本地时区影响）。 */
export const DEMO_UPDATED_AT = '2026-12-15T09:30:00.000Z'
export const DRAFT_SELECT_UPDATED_AT = '2026-12-14T16:10:00.000Z'
export const DRAFT_SIMPLE_UPDATED_AT = '2026-12-13T11:05:00.000Z'