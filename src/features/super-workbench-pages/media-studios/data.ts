/**
 * media-studios 离线样例数据：视觉、音频、朋友圈与采集九视图。
 * 全部为虚构演示数据，不连接模型、不上传素材、不读取浏览器扩展或真实登录态。
 */

/* ------------------------------ 通用 ------------------------------ */

export type ArtVariant = 'citrus' | 'apricot' | 'aqua' | 'peach' | 'berry'
export type ArtRatio = 'portrait' | 'square' | 'story' | 'banner'
export type ArtComposition = 'center' | 'split' | 'stack'

/* ------------------------------ 我的面板 ------------------------------ */

export type PanelCategory = 'commerce' | 'content' | 'review'
export type PanelCategoryFilter = PanelCategory | 'all'
export type PanelDeliverable = 'editable-doc' | 'checklist' | 'handoff'

export interface PanelTemplateStep {
  readonly title: string
  readonly detail: string
}

export interface PanelTemplate {
  readonly id: string
  readonly name: string
  readonly summary: string
  readonly fields: readonly string[]
  readonly category: PanelCategory
  readonly defaultProject: string
  readonly defaultRequirement: string
  readonly steps: readonly PanelTemplateStep[]
}

export const PANEL_CATEGORY_LABELS: Readonly<Record<PanelCategoryFilter, string>> = {
  all: '全部',
  commerce: '电商',
  content: '内容',
  review: '审核',
}

export const PANEL_CATEGORY_ORDER: readonly PanelCategoryFilter[] = ['all', 'commerce', 'content', 'review']

export const PANEL_DELIVERABLES: readonly { readonly value: PanelDeliverable; readonly label: string }[] = [
  { value: 'editable-doc', label: '可编辑文档' },
  { value: 'checklist', label: '检查清单' },
  { value: 'handoff', label: '分工说明' },
]

export const PANEL_TEMPLATES: readonly PanelTemplate[] = [
  {
    id: 'launch-check',
    name: '商品上新检查表',
    summary: '产品、目标人群、渠道逐项核对，避免漏掉上架前的关键信息。',
    fields: ['产品', '目标人群', '渠道'],
    category: 'commerce',
    defaultProject: '青柚气泡水上新',
    defaultRequirement: '列出执行步骤及审核岗位',
    steps: [
      { title: '核对产品资料', detail: '确认规格、口径与可对外使用的卖点，不夸大功效。' },
      { title: '对齐人群与场景', detail: '写明核心人群与典型饮用场景，避免泛泛而谈。' },
      { title: '检查渠道物料', detail: '按渠道列出主图、详情页与社媒笔记的缺口。' },
      { title: '列出待确认项', detail: '把价格、有效期与规格等敏感信息交回人工确认。' },
    ],
  },
  {
    id: 'social-outline',
    name: '社媒笔记提纲',
    summary: '从一个选题切角出发，组织卖点顺序并匹配账号表达风格。',
    fields: ['选题', '卖点', '风格'],
    category: 'content',
    defaultProject: '青柚气泡水 · 夏日笔记',
    defaultRequirement: '给出三个不同切入角度，并标注配图建议',
    steps: [
      { title: '确定选题切角', detail: '从场景、口感或提问中挑一个主切角，不同时铺开三条线。' },
      { title: '组织卖点顺序', detail: '第一段先写真实体验，再补充规格与饮用建议。' },
      { title: '匹配账号语气', detail: '沿用已确认的人设风格，避免夸张词与绝对化表述。' },
    ],
  },
  {
    id: 'poster-review',
    name: '海报审稿清单',
    summary: '从构图、用词到价格信息，按检查项回看海报样张。',
    fields: ['构图', '用词', '价格'],
    category: 'review',
    defaultProject: '青柚一夏 · 夏日海报',
    defaultRequirement: '逐项给出通过 / 待修改，并写明修改理由',
    steps: [
      { title: '检查构图层级', detail: '主标题、产品与角标是否一眼能分清，留白是否充足。' },
      { title: '核对用词边界', detail: '去掉绝对化、功效化用语，品牌名与规格逐字核对。' },
      { title: '比对价格规格', detail: '价格与规格属于敏感信息，只核对人工提供的版本，不自动改写。' },
    ],
  },
  {
    id: 'short-video-beats',
    name: '短视频脚本拆解',
    summary: '把一条 30 秒短视频拆成开场、镜头与收口，方便逐镜确认。',
    fields: ['开场', '镜头', '收口'],
    category: 'content',
    defaultProject: '一杯夏天 · 30 秒短视频',
    defaultRequirement: '按时间轴列出镜头、画面与口播，控制在 30 秒内',
    steps: [
      { title: '三秒开场钩子', detail: '用画面动作或一句提问留住注意力，不提前透支卖点。' },
      { title: '镜头与口播对应', detail: '每个时间段只安排一个画面重点，口播短句为主。' },
      { title: '结尾行动提示', detail: '收口回到产品名与饮用建议，避免虚构促销信息。' },
    ],
  },
  {
    id: 'live-runbook',
    name: '直播间流程单',
    summary: '安排暖场、产品演示与答疑节奏，确保直播段落不遗漏。',
    fields: ['开场', '演示', '答疑'],
    category: 'commerce',
    defaultProject: '夏日新品直播间',
    defaultRequirement: '按分钟列出段落目标与互动问题',
    steps: [
      { title: '暖场与主题', detail: '开场说明本场主题，用一个小问题收集观众口味偏好。' },
      { title: '产品演示节奏', detail: '先展示原味，再演示加冰与搭配，每一步说明观察点。' },
      { title: '集中答疑与回顾', detail: '汇总口感、规格与饮用方式问题，提醒查看商品说明。' },
    ],
  },
  {
    id: 'detail-copy-skeleton',
    name: '详情页文案骨架',
    summary: '拆出首屏、卖点分屏与规格说明，适合先写草稿再排版。',
    fields: ['首屏', '卖点', '规格'],
    category: 'content',
    defaultProject: '青柚气泡水 · 电商详情页',
    defaultRequirement: '每一段写成可直接排版的短文案',
    steps: [
      { title: '首屏主视觉文案', detail: '一句主标题 + 一句副标题，说清产品与第一感受。' },
      { title: '卖点分屏文案', detail: '每个分屏只讲一个卖点，正文控制在两到三句。' },
      { title: '规格与温馨提示', detail: '规格、类型与饮用建议按实际包装信息核对后再放行。' },
    ],
  },
]

/* ------------------------------ 产品细节图 ------------------------------ */

export type ProductDetailId = 'ice' | 'bubbles' | 'mint'

export interface ProductImageOption {
  readonly id: string
  readonly name: string
  readonly hint: string
  readonly variant: ArtVariant
  readonly badge: string
  readonly defaultTitle: string
  readonly defaultSubtitle: string
  readonly defaultDetails: Readonly<Record<ProductDetailId, boolean>>
}

export const PRODUCT_IMAGES: readonly ProductImageOption[] = [
  {
    id: 'hero',
    name: '白底主图',
    hint: '干净留白，突出罐身与品牌名',
    variant: 'citrus',
    badge: '01 · 白底主图',
    defaultTitle: '青柚一夏',
    defaultSubtitle: '清爽微苦 · 330 ml',
    defaultDetails: { ice: false, bubbles: false, mint: true },
  },
  {
    id: 'texture',
    name: '口感细节',
    hint: '放大果肉与气泡，强调清爽口感',
    variant: 'apricot',
    badge: '02 · 口感细节',
    defaultTitle: '一口微苦',
    defaultSubtitle: '细密气泡 · 青柚回甘',
    defaultDetails: { ice: false, bubbles: true, mint: true },
  },
  {
    id: 'scene',
    name: '午后场景',
    hint: '加冰与窗边光线，带出午后休息感',
    variant: 'aqua',
    badge: '03 · 午后场景',
    defaultTitle: '午后加冰',
    defaultSubtitle: '给忙碌留一点轻松',
    defaultDetails: { ice: true, bubbles: true, mint: false },
  },
]

export const PRODUCT_DETAIL_OPTIONS: readonly { readonly id: ProductDetailId; readonly label: string }[] = [
  { id: 'ice', label: '加冰' },
  { id: 'bubbles', label: '气泡' },
  { id: 'mint', label: '青柚叶' },
]

export const ART_SIZE_OPTIONS: readonly {
  readonly value: ArtRatio
  readonly label: string
  readonly hint: string
}[] = [
  { value: 'portrait', label: '3 : 4 竖版', hint: '适合主图与详情首屏' },
  { value: 'square', label: '1 : 1 方图', hint: '适合信息流与朋友圈' },
  { value: 'story', label: '9 : 16 故事', hint: '适合竖屏故事与短片封面' },
]

/* ------------------------------ 模板海报 ------------------------------ */

export interface PosterTemplate {
  readonly id: string
  readonly name: string
  readonly layoutHint: string
  readonly variant: ArtVariant
  readonly defaultTitle: string
  readonly defaultSubtitle: string
  readonly defaultBadge: string
}

export interface PosterCopy {
  readonly title: string
  readonly subtitle: string
  readonly badge: string
}

export const POSTER_TEMPLATES: readonly PosterTemplate[] = [
  {
    id: 'fresh',
    name: '清新上新',
    layoutHint: '留白 · 居中构图',
    variant: 'citrus',
    defaultTitle: '青柚一夏',
    defaultSubtitle: '清爽微苦 · 冰镇更好喝',
    defaultBadge: '夏日上新',
  },
  {
    id: 'closeup',
    name: '夏日特写',
    layoutHint: '大字 · 特写构图',
    variant: 'apricot',
    defaultTitle: '一口青柚',
    defaultSubtitle: '细密气泡在舌尖散开',
    defaultBadge: '口感特写',
  },
  {
    id: 'picnic',
    name: '周末野餐',
    layoutHint: '场景 · 轻松氛围',
    variant: 'aqua',
    defaultTitle: '去野餐吧',
    defaultSubtitle: '把青柚气泡水装进野餐篮',
    defaultBadge: '周末限定',
  },
]

/* ------------------------------ 海报复刻 ------------------------------ */

export type RemakeLayoutId = 'center' | 'split' | 'stack'
export type RemakePaletteId = 'citrus' | 'apricot' | 'aqua'

export const REMAKE_LAYOUTS: readonly {
  readonly id: RemakeLayoutId
  readonly label: string
  readonly hint: string
}[] = [
  { id: 'center', label: '居中聚焦', hint: '标题居中，产品在下方' },
  { id: 'split', label: '左文右图', hint: '左侧文案，右侧产品' },
  { id: 'stack', label: '上下分栏', hint: '上方标题，下方场景' },
]

export const REMAKE_PALETTES: readonly {
  readonly id: RemakePaletteId
  readonly label: string
  readonly swatch: string
}[] = [
  { id: 'citrus', label: '清新绿', swatch: '#c7da95' },
  { id: 'apricot', label: '奶油杏', swatch: '#f1c98e' },
  { id: 'aqua', label: '海盐蓝', swatch: '#a7d7d9' },
]

/* ------------------------------ 电商详情页 ------------------------------ */

export type DetailStepId = 'handoff' | 'frame' | 'copy' | 'layout' | 'preview'
export type DetailSourceId = 'product' | 'selling' | 'brand' | 'art'
export type DetailSectionId = 'hero' | 'texture' | 'spec'
export type DetailSellingId = 'citrus' | 'bubble' | 'ice'

export const DETAIL_STEPS: readonly {
  readonly id: DetailStepId
  readonly label: string
  readonly hint: string
}[] = [
  { id: 'handoff', label: '资料交接', hint: '确认可用资料' },
  { id: 'frame', label: '内容框架', hint: '选择展示段落' },
  { id: 'copy', label: '文案', hint: '调整标题正文' },
  { id: 'layout', label: '分屏', hint: '选择卖点与色调' },
  { id: 'preview', label: '预览', hint: '检查整页样例' },
]

export const DETAIL_SOURCES: readonly {
  readonly id: DetailSourceId
  readonly label: string
  readonly detail: string
  readonly tag: string
}[] = [
  { id: 'product', label: '产品资料', detail: '青柚气泡水 · 330 ml · 青柚风味气泡饮料', tag: '示例资料' },
  { id: 'selling', label: '卖点清单', detail: '清新柚香 / 细密气泡 / 微苦回甘', tag: '示例卖点' },
  { id: 'brand', label: '品牌表达规范', detail: '自然、克制，不夸大功效，不写绝对化用语', tag: '示例规范' },
  { id: 'art', label: '画面样张', detail: '页内 CSS / SVG 自绘，不读取本地上传文件', tag: '页内自绘' },
]

export const DETAIL_SECTIONS: readonly {
  readonly id: DetailSectionId
  readonly label: string
  readonly detail: string
}[] = [
  { id: 'hero', label: '首屏主视觉', detail: '主标题 + 副标题 + 产品样张' },
  { id: 'texture', label: '卖点分屏', detail: '青柚与气泡的短文案与图标' },
  { id: 'spec', label: '规格说明', detail: '品名、净含量、类型与饮用建议' },
]

export const DETAIL_SELLING_POINTS: readonly { readonly id: DetailSellingId; readonly label: string }[] = [
  { id: 'citrus', label: '青柚清香' },
  { id: 'bubble', label: '细密气泡' },
  { id: 'ice', label: '冰镇更佳' },
]

export const DETAIL_PALETTES: readonly { readonly id: 'citrus' | 'apricot' | 'aqua'; readonly label: string }[] = [
  { id: 'citrus', label: '清新绿' },
  { id: 'aqua', label: '海盐蓝' },
  { id: 'apricot', label: '奶油杏' },
]

export const DETAIL_SPEC_ROWS: readonly { readonly label: string; readonly value: string }[] = [
  { label: '品名', value: '青柚气泡水（示例）' },
  { label: '净含量', value: '330 ml' },
  { label: '产品类型', value: '青柚风味气泡饮料' },
  { label: '饮用建议', value: '冰镇后饮用，开罐后请尽快饮用' },
]

export const DETAIL_DEFAULT_COPY = {
  heroTitle: '青柚一夏',
  heroSubtitle: '第一口微苦，第二口全是青柚香',
  textureTitle: '青柚与气泡',
  textureBody: '细密气泡沿着杯壁往上走，青柚的清香慢慢散开。',
  specTitle: '规格说明',
  specBody: '青柚风味气泡饮料 · 330 ml · 建议冰镇饮用',
} as const

export type DetailCopyKey = keyof typeof DETAIL_DEFAULT_COPY

/* ------------------------------ 朋友圈运营 ------------------------------ */

export type MomentDayId = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'
export type MomentFilter = MomentDayId | 'all'
export type MomentGoalId = 'seed' | 'scene' | 'engage'
export type MomentRhythmId = 'three' | 'five'

export interface MomentDay {
  readonly id: MomentDayId
  readonly short: string
  readonly label: string
  readonly date: number
}

export interface MomentPost {
  readonly id: string
  readonly dayId: MomentDayId
  readonly time: string
  readonly kind: string
  readonly title: string
  readonly defaultCopy: string
  readonly variant: ArtVariant
}

export interface MomentAccount {
  readonly id: string
  readonly label: string
}

export const MOMENT_WEEK_LABEL = '6 月 15 日至 21 日'

export const MOMENT_DAYS: readonly MomentDay[] = [
  { id: 'mon', short: '周一', label: '周一', date: 15 },
  { id: 'tue', short: '周二', label: '周二', date: 16 },
  { id: 'wed', short: '周三', label: '周三', date: 17 },
  { id: 'thu', short: '周四', label: '周四', date: 18 },
  { id: 'fri', short: '周五', label: '周五', date: 19 },
  { id: 'sat', short: '周六', label: '周六', date: 20 },
  { id: 'sun', short: '周日', label: '周日', date: 21 },
]

export const MOMENT_POSTS: readonly MomentPost[] = [
  {
    id: 'mon-warmup',
    dayId: 'mon',
    time: '09:30',
    kind: '新品预告',
    title: '办公桌上的青柚香',
    defaultCopy: '今天的办公桌多了一点青柚香。下午三点，给自己开一罐清爽。',
    variant: 'citrus',
  },
  {
    id: 'wed-scene',
    dayId: 'wed',
    time: '14:00',
    kind: '场景分享',
    title: '午后加冰时刻',
    defaultCopy: '一杯加冰青柚，配一段午后休息。微苦之后，是细细的气泡和回甘。',
    variant: 'apricot',
  },
  {
    id: 'fri-engage',
    dayId: 'fri',
    time: '17:30',
    kind: '周末互动',
    title: '野餐篮里带什么',
    defaultCopy: '周末去野餐，篮子里一定要带什么？评论区聊聊你的清单。',
    variant: 'aqua',
  },
]

export const MOMENT_ACCOUNTS: readonly MomentAccount[] = [
  { id: 'linwan', label: '林晚 · 品牌内容顾问' },
  { id: 'unselected', label: '未选择人设卡' },
]

export const MOMENT_GOALS: readonly { readonly id: MomentGoalId; readonly label: string }[] = [
  { id: 'seed', label: '新品种草' },
  { id: 'scene', label: '场景教育' },
  { id: 'engage', label: '互动升温' },
]

export const MOMENT_RHYTHMS: readonly {
  readonly id: MomentRhythmId
  readonly label: string
  readonly target: number
}[] = [
  { id: 'three', label: '每周三条', target: 3 },
  { id: 'five', label: '每周五条', target: 5 },
]

export const MOMENT_DEFAULT_NOTE = '主打午后加冰场景，语气轻松克制，不写功效承诺。'

/* ------------------------------ 配音工坊 ------------------------------ */

export type VoiceMode = 'primary' | 'advanced'
export type VoiceAdvancedId = 'autoSplit' | 'stress' | 'pause'

export interface VoiceOption {
  readonly id: string
  readonly name: string
  readonly tag: string
}

export const VOICE_SAMPLE_TEXT = [
  '嗨，欢迎来到今天的运营分享。',
  '',
  '青柚气泡水上市啦！真实青柚汁搭配细密气泡，入口清爽，微苦回甘。',
  '',
  '午后加冰，或者通勤随身带一罐，给忙碌的下午留一点轻松时刻。',
].join('\n')

export const VOICE_DEFAULT_SETTINGS = {
  mode: 'primary' as VoiceMode,
  voiceId: 'lingxin',
  tone: '自然',
  rate: 1,
  volume: 50,
  pitch: 1,
}

export const VOICE_MODES: readonly {
  readonly id: VoiceMode
  readonly name: string
  readonly desc: string
}[] = [
  { id: 'primary', name: '初级配音', desc: '整篇直出 · 快速试听' },
  { id: 'advanced', name: '高级配音', desc: '拆段停顿 · 精细调节' },
]

export const VOICE_OPTIONS: readonly VoiceOption[] = [
  { id: 'mine', name: '我的主播音', tag: '我的音色 · 示例' },
  { id: 'lingxin', name: '龙安灵心（女声）', tag: '知识分享 · 清晰亲和' },
  { id: 'huan', name: '龙安欢', tag: '教程课程 · 活泼明亮' },
  { id: 'lufeng', name: '龙安陆风（男声）', tag: '商业口播 · 沉稳有力' },
  { id: 'lingxi', name: '龙安灵犀', tag: '故事讲述 · 细腻舒缓' },
]

export const VOICE_TONES: readonly string[] = ['自然', '热情', '沉稳', '亲切', '开心轻松']

export const VOICE_ADVANCED_OPTIONS: readonly { readonly id: VoiceAdvancedId; readonly label: string }[] = [
  { id: 'autoSplit', label: 'AI 自动拆段' },
  { id: 'stress', label: '标注重音' },
  { id: 'pause', label: '插入停顿' },
]

export interface VoiceRangeSpec {
  readonly min: number
  readonly max: number
  readonly step: number
  readonly unit: string
  readonly label: string
}

export const VOICE_RANGES: Readonly<Record<'rate' | 'volume' | 'pitch', VoiceRangeSpec>> = {
  rate: { min: 0.5, max: 2, step: 0.1, unit: '×', label: '语速' },
  volume: { min: 0, max: 100, step: 1, unit: '', label: '音量' },
  pitch: { min: 0.5, max: 2, step: 0.1, unit: '×', label: '音调' },
}

/* ------------------------------ 数字人 ------------------------------ */

export type DigitalHumanStepId = 'look' | 'voice' | 'script' | 'check'
export type DigitalHumanRatio = 'portrait' | 'wide' | 'square'
export type DigitalHumanBackdropId = 'morning' | 'cream' | 'soda'

export interface DigitalHumanLook {
  readonly id: string
  readonly name: string
  readonly tag: string
  readonly hair: 'bob' | 'pony' | 'short'
  readonly palette: ArtVariant
  readonly hairColor: string
  readonly topColor: string
  readonly pinColor: string
}

export const DIGITAL_HUMAN_STEPS: readonly {
  readonly id: DigitalHumanStepId
  readonly label: string
  readonly hint: string
  readonly badge: string
}[] = [
  { id: 'look', label: '选形象', hint: '挑一个口播数字形象', badge: '第 1 步' },
  { id: 'voice', label: '配声音', hint: '选择示例音色与语速', badge: '第 2 步' },
  { id: 'script', label: '写口播', hint: '调整文稿与画面比例', badge: '第 3 步' },
  { id: 'check', label: '查口型', hint: '检查配置后再预览', badge: '第 4 步' },
]

export const DIGITAL_HUMAN_LOOKS: readonly DigitalHumanLook[] = [
  {
    id: 'guide',
    name: '夏日讲解员',
    tag: '清爽 · 元气口播',
    hair: 'bob',
    palette: 'citrus',
    hairColor: '#4b332a',
    topColor: '#f3f7e6',
    pinColor: '#f27b2c',
  },
  {
    id: 'clerk',
    name: '清新店员',
    tag: '亲切 · 产品介绍',
    hair: 'pony',
    palette: 'peach',
    hairColor: '#6a4230',
    topColor: '#fff1e6',
    pinColor: '#d95a4e',
  },
  {
    id: 'owner',
    name: '品牌主理人',
    tag: '沉稳 · 品牌故事',
    hair: 'short',
    palette: 'aqua',
    hairColor: '#2f3c44',
    topColor: '#e7f4f4',
    pinColor: '#2e7f86',
  },
]

export const DIGITAL_HUMAN_VOICES: readonly VoiceOption[] = [
  { id: 'lingxin', name: '龙安灵心（女声）', tag: '自然亲切 · 示例音色' },
  { id: 'lufeng', name: '龙安陆风（男声）', tag: '沉稳清晰 · 示例音色' },
  { id: 'huan', name: '龙安欢', tag: '明快活泼 · 示例音色' },
  { id: 'lingxi', name: '龙安灵犀', tag: '细腻舒缓 · 示例音色' },
]

export const DIGITAL_HUMAN_RATIOS: readonly {
  readonly id: DigitalHumanRatio
  readonly label: string
  readonly hint: string
}[] = [
  { id: 'portrait', label: '9 : 16 竖屏', hint: '短视频与故事' },
  { id: 'wide', label: '16 : 9 横屏', hint: '课程与直播回放' },
  { id: 'square', label: '1 : 1 方图', hint: '信息流与朋友圈' },
]

export const DIGITAL_HUMAN_BACKDROPS: readonly {
  readonly id: DigitalHumanBackdropId
  readonly label: string
  readonly palette: ArtVariant
}[] = [
  { id: 'morning', label: '青柚清晨', palette: 'citrus' },
  { id: 'cream', label: '奶油午后', palette: 'apricot' },
  { id: 'soda', label: '海盐气泡', palette: 'aqua' },
]

export const DIGITAL_HUMAN_DEFAULT_SCRIPT = [
  '大家好，今天想跟你分享一杯清爽的夏日饮品。',
  '',
  '青柚气泡水，入口微苦，回甘清爽。',
  '',
  '午后加冰刚刚好，给忙碌的下午留一点轻松时刻。',
].join('\n')

/* ------------------------------ 采集与素材 ------------------------------ */

export type ExtensionBrowserId = 'chrome' | 'edge' | 'firefox' | 'qq'

export interface ExtensionBrowser {
  readonly id: ExtensionBrowserId
  readonly label: string
  readonly mark: string
  readonly color: string
  readonly url: string
  readonly folder: string
}

export interface ExtensionStep {
  readonly title: string
  readonly badge: string
  readonly desc: string
}

export interface ExtensionSite {
  readonly id: string
  readonly label: string
  readonly detail: string
}

export const EXTENSION_BROWSERS: readonly ExtensionBrowser[] = [
  { id: 'chrome', label: 'Chrome', mark: 'C', color: '#4b8bf4', url: 'chrome://extensions', folder: 'zhiyuan-chrome' },
  { id: 'edge', label: 'Edge', mark: 'E', color: '#12a594', url: 'edge://extensions', folder: 'zhiyuan-edge' },
  {
    id: 'firefox',
    label: 'Firefox',
    mark: 'F',
    color: '#f97316',
    url: 'about:debugging#/runtime/this-firefox',
    folder: 'zhiyuan-firefox',
  },
  {
    id: 'qq',
    label: 'QQ 浏览器',
    mark: 'Q',
    color: '#2563eb',
    url: 'qqbrowser://extensions',
    folder: 'zhiyuan-qq',
  },
]

export const EXTENSION_SITES: readonly ExtensionSite[] = [
  { id: 'xiaohongshu', label: '小红书', detail: '图文笔记与视频素材' },
  { id: 'douyin', label: '抖音', detail: '短视频与口播参考' },
  { id: 'bilibili', label: 'B 站', detail: '长视频与专栏内容' },
  { id: 'wechat', label: '公众号', detail: '图文正文与配图' },
]

export const EXTENSION_PLATFORM_LABELS = ['小红书', '抖音', 'B 站', '公众号'] as const

export const EXTENSION_AFTER_FLOW: readonly string[] = [
  '打开小红书 / 抖音页面',
  '点击工具栏里的「知源」',
  '选素材一键入库',
]

export const EXTENSION_DEFAULT_FOLDER = '本机素材库 / 夏日饮品'
