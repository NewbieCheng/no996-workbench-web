/**
 * 建立人设页的模块配置、步骤、选项与字段上限。
 * 展示名与持久化值分离；纯常量，不依赖 React、DOM 或宿主。
 */
import type { IntroGroup, ModuleDef, PackagingId, PositioningId } from './types.ts'

export const POSITIONING_IDS: readonly PositioningId[] = ['A', 'B', 'C']
export const POSITIONING_LABELS: Record<PositioningId, string> = {
  A: '专业权威型',
  B: '垂直细分型',
  C: '实战差异化型',
}
export const PACKAGING_IDS: readonly PackagingId[] = ['professional', 'warm', 'differentiated']
export const PACKAGING_LABELS: Record<PackagingId, string> = {
  professional: '专业型',
  warm: '亲和型',
  differentiated: '差异化型',
}

export const POSITIONING_FIELDS = [
  '基础身份',
  '核心优势',
  '精准用户',
  '核心需求',
  '细分赛道',
  '差异化价值',
  '可信背书',
  '产品承接',
  '一句话专业定位',
  '三个人格标签',
  '一句记忆点表达',
] as const
export const PACKAGING_FIELDS = ['账号昵称建议', '账号简介', '置顶内容主题'] as const
export const AUDIENCE_FIELDS = [
  '核心客户',
  '典型场景',
  '三大痛点',
  '当前替代方案及其不足',
  '购买动机',
] as const
export const ADVANTAGE_FIELDS = ['真实优势', '可放大的竞争力'] as const
export const REDLINE_FIELDS = ['人设红线', '内容红线', '风格红线'] as const

export const MODULE_DEFS: ReadonlyArray<ModuleDef> = [
  { id: 'advantages', num: '01', title: '人物优势', fields: ADVANTAGE_FIELDS },
  { id: 'audience', num: '02', title: '目标人群与需求', fields: AUDIENCE_FIELDS },
  { id: 'positioning', num: '03', title: '人设定位方案', fields: POSITIONING_FIELDS },
  { id: 'packaging', num: '04', title: '账号包装建议', fields: PACKAGING_FIELDS },
  { id: 'redlines', num: '05', title: '禁止事项与表达红线', fields: REDLINE_FIELDS },
]

export const SIMPLE_STEPS = [
  { id: 'identity', label: '亮相', title: '先亮个相', lead: '把下面这句话补完整，让别人一眼知道你是谁。' },
  { id: 'business', label: '本事', title: '说说你的本事', lead: '讲清楚你提供什么，以及主要服务谁。' },
  { id: 'edge', label: '锋芒', title: '亮出你的锋芒', lead: '补充优势和资料，让其他创作工具更了解你。' },
] as const

export const ADVANCED_STEPS = [
  {
    id: 'identity',
    label: '身份经历',
    title: '第 1 页｜身份与经历',
    lead: '公开姓名、职业身份、经历、擅长与案例。',
  },
  {
    id: 'audience',
    label: '用户与产品',
    title: '第 2 页｜用户与产品',
    lead: '服务人群、付费情况、产品服务与账号目标。',
  },
  {
    id: 'method',
    label: '方法差异',
    title: '第 3 页｜方法与差异',
    lead: '工作方法、竞品与真实差异。',
  },
  {
    id: 'account',
    label: '账号表达',
    title: '第 4 页｜账号与表达',
    lead: '平台、关键词、内容主题与表达红线。',
  },
] as const

export const INDUSTRY_OPTIONS = [
  '内容创作与营销',
  '教育培训',
  '零售与电商',
  '软件与信息技术服务',
  '金融与保险',
  '工业制造',
  '医疗健康',
  '专业服务与咨询',
  '农业',
  '物流与交通运输',
  '文旅、住宿与餐饮',
  '政务与公共服务',
] as const
export const ROLE_OPTIONS = [
  '企业经营者 / 创业者',
  '内容创作者',
  '运营人员',
  '市场营销人员',
  '咨询顾问 / 教练',
  '教师 / 培训师',
  '销售人员',
  '设计师',
  '自由职业者',
  '团队管理者',
] as const

export const ACCOUNT_GOALS: ReadonlyArray<{ readonly value: string; readonly label: string }> = [
  { value: 'consult', label: '获取咨询' },
  { value: 'service', label: '销售服务' },
  { value: 'product', label: '销售产品' },
  { value: 'influence', label: '建立影响力' },
  { value: 'other', label: '其他' },
]
export const PAID_STATUS_OPTIONS: ReadonlyArray<{ readonly value: string; readonly label: string }> = [
  { value: 'yes', label: '有付费客户' },
  { value: 'none', label: '暂无付费客户' },
  { value: 'unsure', label: '暂不确定' },
]

export const PROFILE_TEXT_MAX = 4000
export const INTRO_TEXT_MAX = 4000

export const INTRO_GROUPS: ReadonlyArray<IntroGroup> = [
  {
    label: '个人基础信息',
    fields: [
      { label: '所属行业', key: 'industry' },
      { label: '职业身份', key: 'role' },
      { label: '核心产品/服务', key: 'products' },
      { label: '业务特色', key: 'primaryBusiness' },
    ],
  },
  {
    label: '目标用户画像',
    fields: [
      { label: '年龄段', key: 'ageRange' },
      { label: '客户单次消费水平', key: 'priceRange' },
      { label: '地域', key: 'regions' },
      { label: '职业特征', key: 'targetClients' },
    ],
  },
  {
    label: '用户特征',
    fields: [
      { label: '现状', key: 'clientSituations' },
      { label: '困扰', key: 'clientPainPoints' },
      { label: '需求', key: 'audiences' },
      { label: '障碍', key: 'clientObstacles' },
    ],
  },
]
export const INTRO_FIELD_LABELS: readonly string[] = INTRO_GROUPS.flatMap((g) => g.fields.map((f) => f.label))
export const INTRO_SOURCE_FROM_USER = '来自你的描述'
export const INTRO_SOURCE_SUGGESTED = '补全示例 · 待确认'

export const MODULE_VALUE_MAX = 4000
export const MAX_PERSONA_CANDIDATES = 60

export const PERSONA_PROPOSAL_TITLE_MAX = 200
export const PERSONA_PROPOSAL_BODY_MAX = 60000
export const PERSONA_PROPOSAL_SOURCE_MAX = 20000
export const PERSONA_MEMORY_ENTITY_NAME_MAX = 80
