/**
 * content-studios · 内容创作与社媒九视图的离线示例数据与纯函数。
 *
 * 本文件不接触 DOM、网络或持久化；所有内容均为虚构样例，仅用于界面预览。
 * 页面状态由各组件保存在内存中，刷新即恢复样例。
 */

export const CONTENT_STUDIOS_PAGE_IDS = [
  'persona',
  'archive',
  'product-hub',
  'position',
  'titles',
  'video-script',
  'live-script',
  'xiaohongshu',
  'wechat-article',
] as const

export type ContentStudiosPageId = (typeof CONTENT_STUDIOS_PAGE_IDS)[number]

/* ------------------------------------------------------------------ */
/* 共享：草稿与文本工具                                                */
/* ------------------------------------------------------------------ */

export interface DraftAppendResult {
  readonly next: string
  readonly added: boolean
}

/** 将一段引用内容追加到共享草稿；已有完全相同的片段时不重复写入。 */
export function appendDraft(previous: string, block: string): DraftAppendResult {
  const trimmedBlock = block.trim()
  if (!trimmedBlock) return { next: previous, added: false }
  const normalized = previous.replace(/\r\n/g, '\n')
  if (normalized.includes(trimmedBlock)) return { next: previous, added: false }
  if (!normalized.trim()) return { next: trimmedBlock, added: true }
  return { next: `${normalized.trimEnd()}\n\n${trimmedBlock}`, added: true }
}

/** 按可见字符计数（去掉空白），用于标题、正文字数与阅读时长估算。 */
export function countChars(text: string): number {
  return Array.from(text.replace(/\s+/g, '')).length
}

export function draftCharCount(text: string): number {
  return Array.from(text).length
}

function draftLine(label: string, value: string): string {
  const trimmed = value.trim()
  return `${label}：${trimmed || '（待补充）'}`
}

export interface CheckItem {
  readonly id: string
  readonly label: string
  readonly ok: boolean
  readonly detail: string
}

export interface MemoryRef {
  readonly label: string
  readonly source: string
}

/* ------------------------------------------------------------------ */
/* 人设：账号卡 / 档案                                                 */
/* ------------------------------------------------------------------ */

export type StyleId = 'neighbor' | 'consultant' | 'host' | 'sharp'

export interface StyleOption {
  readonly id: StyleId
  readonly label: string
  readonly summary: string
  readonly keywords: string
  readonly sample: string
}

export const STYLE_OPTIONS: readonly StyleOption[] = [
  {
    id: 'neighbor',
    label: '邻家分享',
    summary: '像给隔壁工位的同事递一杯茶，先讲自己的真实感受。',
    keywords: '松弛 · 具体 · 有同理心',
    sample: '说真的，我第一次泡它，只是为了少喝一口奶茶。',
  },
  {
    id: 'consultant',
    label: '克制顾问',
    summary: '先给判断，再拆依据；少用形容词，多讲条件与取舍。',
    keywords: '冷静 · 有条理 · 留余地',
    sample: '如果你只在意三件事——不甜、不苦、不用烧水，那它值得试。',
  },
  {
    id: 'host',
    label: '热忱主理人',
    summary: '从原料与工艺讲起，把做产品的认真讲成看得见的细节。',
    keywords: '有温度 · 细节控 · 有主张',
    sample: '这袋茶我们改了四次配比，才把青柑香留在现在这个位置。',
  },
  {
    id: 'sharp',
    label: '犀利拆解',
    summary: '先指出常见误区，再用对比把结论说清楚，不绕弯子。',
    keywords: '直接 · 对照 · 有锋芒',
    sample: '别急着用热水冲。青柑乌龙用冷水泡，反而更清甜。',
  },
]

export function styleOption(id: StyleId): StyleOption {
  return STYLE_OPTIONS.find((option) => option.id === id) ?? STYLE_OPTIONS[0]
}

export interface PersonaCardData {
  account: string
  tagline: string
  audience: string
  voice: string
  pillars: string
  boundaries: string
  styleId: StyleId
}

export const PERSONA_CARD_SAMPLE: PersonaCardData = {
  account: '阿澄的工位茶单',
  tagline: '把工位下午三点，泡成一杯不费劲的好茶。',
  audience: '22–35 岁、久坐办公室、想喝点有味道又怕糖的上班族',
  voice: '先给结论，再讲体感；常用「说真的」「简单说」',
  pillars: '周一工位茶单 · 周三配料表拆解 · 周五冷泡实测',
  boundaries: '不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据。',
  styleId: 'neighbor',
}

export function buildPersonaCardDraft(data: PersonaCardData): string {
  const style = styleOption(data.styleId)
  return [
    '【人设账号卡 · 示例】',
    draftLine('账号', data.account),
    draftLine('一句话定位', data.tagline),
    draftLine('目标读者', data.audience),
    `表达风格：${style.label}（${style.keywords}）`,
    draftLine('语气关键词', data.voice),
    draftLine('内容支柱', data.pillars),
    draftLine('写作边界', data.boundaries),
  ].join('\n')
}

export interface ArchiveData {
  account: string
  identity: string
  tagline: string
  audience: string
  painPoints: string
  brandStory: string
  catchphrases: string
  columns: string
  sample: string
  boundaries: string
  styleId: StyleId
}

export const ARCHIVE_SAMPLE: ArchiveData = {
  account: '阿澄的工位茶单',
  identity: '山野冷萃联合主理人 · 前快消品牌内容策划（示例身份）',
  tagline: '不劝你戒奶茶，只帮你把下午那杯泡得更好喝。',
  audience: '22–35 岁、每天在工位坐满 8 小时的上班族，以及刚入职场、想低成本改善下午茶的新人。',
  painPoints: '想喝有味道的饮品又怕糖；想自己泡茶但嫌烧水洗杯麻烦；看了很多配料表术语，还是不知道怎么选。',
  brandStory: '我在办公室喝了五年下午茶，最常做的动作是：在奶茶软件里加入购物车，再默默删掉。后来开始自己带茶，又发现烧水、洗杯、等降温，每一步都在劝退。山野冷萃想做的，是把「认真喝一杯好茶」的门槛降到一只手就能完成。',
  catchphrases: '先别急着烧水。 / 好喝这件事，可以省事一点。 / 配料表不会骗人，但口味要自己试。',
  columns: '周一工位茶单（场景种草） / 周三配料表拆解（知识科普） / 周五冷泡实测（对比测评）',
  sample: '第一次冷泡青柑乌龙，我只用了半瓶常温矿泉水，放进冰箱就去开会了。回来的时候茶汤是浅浅的金色，入口先是青柑的清香，咽下去才慢慢返出乌龙的回甘。那一刻我确认：省事的茶，也可以是好喝的茶。',
  boundaries: '不承诺疗效或减脂；不制造身材焦虑；不贬低竞品；不编造检测数据；商务合作单独标注，不与日常推荐混写。',
  styleId: 'consultant',
}

export function buildArchiveDraft(data: ArchiveData): string {
  const style = styleOption(data.styleId)
  return [
    '【人设档案 · 示例】',
    draftLine('账号', data.account),
    draftLine('身份背景', data.identity),
    draftLine('一句话定位', data.tagline),
    draftLine('目标读者', data.audience),
    draftLine('受众痛点', data.painPoints),
    `表达风格：${style.label}（${style.keywords}）`,
    draftLine('品牌故事', data.brandStory),
    draftLine('口头禅', data.catchphrases),
    draftLine('内容栏目', data.columns),
    draftLine('代表样例', data.sample),
    draftLine('写作边界', data.boundaries),
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* 产品中心 / 产品定位                                                 */
/* ------------------------------------------------------------------ */

export interface ProductHubData {
  name: string
  category: string
  spec: string
  price: string
  ingredients: string
  craft: string
  audience: string
  sellingPoints: string[]
  caution: string
  masterDoc: string
}

export const PRODUCT_HUB_SAMPLE: ProductHubData = {
  name: '山野冷萃 · 青柑乌龙',
  category: '无糖冷泡茶（袋泡）',
  spec: '8g × 12 袋 / 盒；单袋独立铝箔包装',
  price: '49 元 / 盒（建议零售价）',
  ingredients: '乌龙茶、青柑皮、柑橘果皮提取物；0 糖、0 脂肪配方。',
  craft: '整叶乌龙轻度焙火，青柑皮低温干燥；支持冷水直接浸泡，冷藏 4 小时风味最佳。',
  audience: '办公室久坐人群、控糖人群、出差与通勤时想喝有味道饮品的人。',
  sellingPoints: [
    '冷水也能出香：不用烧水，一瓶常温水即可冷泡。',
    '青柑配乌龙：果香在前、茶韵在后，不靠甜味撑口感。',
    '独立小袋：8g 一袋，放进口袋或抽屉，办公室随取随泡。',
  ],
  caution: '避免使用「刮油、降糖、治疗」等功效化表述；冲泡时间与风味描述需与真实检测保持一致。',
  masterDoc: `【产品一页纸 · 示例母文档】
一、它是什么
山野冷萃·青柑乌龙是一款面向办公室人群的无糖冷泡茶。把「烧水、洗杯、等茶凉」压缩成三步：撕袋、放进随行杯、加常温水。

二、为什么做它
下午三点，很多人想要的不是第二杯咖啡，而是一口有味道、又不甜腻的水。瓶装茶饮方便但口味单一，传统热泡茶又需要设备与时间。

三、怎么泡
8g 茶袋 + 500ml 常温水，室温静置 2 小时或冷藏 4 小时。风味最清甜的时间窗是 4–6 小时，不建议隔夜。

四、怎么讲
先说场景，再说「不用烧水、0 糖、独立小袋」三个理由；口感上诚实描述青柑果香与乌龙回甘，不夸大。

五、不能说什么
不承诺疗效、减脂、降糖；不把「0 糖」延伸成「随便喝」。价格、规格与保质期以正式产品资料为准。`,
}

export function productCompleteness(data: ProductHubData): { filled: number; total: number } {
  const values: Array<string | readonly string[]> = [
    data.name, data.category, data.spec, data.price, data.ingredients, data.craft,
    data.audience, data.sellingPoints, data.caution, data.masterDoc,
  ]
  const filled = values.filter((value) => (
    typeof value === 'string'
      ? value.trim().length > 0
      : value.some((item) => item.trim().length > 0)
  )).length
  return { filled, total: values.length }
}

export function buildProductHubDraft(data: ProductHubData): string {
  const points = data.sellingPoints.filter((point) => point.trim()).map((point, index) => `${index + 1}. ${point.trim()}`)
  return [
    '【产品中心 · 资料卡（示例）】',
    draftLine('产品名', data.name),
    draftLine('品类', data.category),
    draftLine('规格', data.spec),
    draftLine('建议零售价', data.price),
    draftLine('配方与成分', data.ingredients),
    draftLine('工艺与冲泡', data.craft),
    draftLine('适用人群', data.audience),
    `核心卖点：\n${points.length > 0 ? points.join('\n') : '（待补充）'}`,
    draftLine('表达注意', data.caution),
    `母文档：\n${data.masterDoc.trim() || '（待补充）'}`,
  ].join('\n')
}

export interface PositionData {
  coreAudience: string
  painPoints: string
  scenes: string
  alternatives: string
  differences: string
  proof: string
  claim: string
  guardrail: string
}

export const POSITION_SAMPLE: PositionData = {
  coreAudience: '22–35 岁、每天在工位坐 6 小时以上、下午想喝有味道饮品又在意糖分的上班族；也包括经常出差、住酒店不方便烧水的人。',
  painPoints: '奶茶和含糖饮料喝完有负担；热泡茶要烧水、洗杯、等降温；无糖瓶装茶选择少，常被评价为「像喝水」。',
  scenes: '下午三点的工位、连续开会后的间隙、通勤地铁上提前泡好、出差住酒店用矿泉水冷泡。',
  alternatives: '含糖瓶装茶饮与现制奶茶、便利店热泡茶、咖啡、自己买散茶配茶具。',
  differences: '与含糖茶饮比，0 糖且果香来自青柑皮；与热泡茶比，冷泡不苦、无需热水；与普通无糖茶比，青柑香气更有辨识度，独立小袋更适合随行。',
  proof: '计划用三组真实测评支撑：4 小时冷泡风味记录、与 3 款无糖瓶装茶的盲测偏好、办公室 30 人一周复泡意愿。当前均未执行，仅作方案示例。',
  claim: '给办公室下午三点的一杯无糖冷泡青柑乌龙：不用烧水，拧开一瓶常温矿泉水就能泡。',
  guardrail: '对外不使用「减脂、刮油、降糖、提神抗疲劳」等功效词；「不苦」「果香」以真实评测记录为准；价格与规格发布前二次校验。',
}

export const POSITION_CHECKS: ReadonlyArray<{ id: keyof PositionData; label: string }> = [
  { id: 'coreAudience', label: '核心人群具体到生活状态' },
  { id: 'scenes', label: '至少写清两个消费场景' },
  { id: 'differences', label: '差异点有明确参照对象' },
  { id: 'proof', label: '支撑证据注明是否已执行' },
  { id: 'claim', label: '一句话主张包含人群与利益' },
  { id: 'guardrail', label: '写出对外表达的合规边界' },
]

export function positionChecks(data: PositionData): CheckItem[] {
  return POSITION_CHECKS.map((item) => {
    const length = data[item.id].trim().length
    const extraOk = item.id === 'claim' ? length > 0 && length <= 60 : length >= 8
    return {
      id: item.id,
      label: item.label,
      ok: extraOk,
      detail: item.id === 'claim' ? `主张 ${length}/60 字` : (length > 0 ? `已写 ${length} 字` : '尚未填写'),
    }
  })
}

export function buildPositionDraft(data: PositionData): string {
  return [
    '【产品定位 · 一页纸（示例）】',
    draftLine('核心人群', data.coreAudience),
    draftLine('人群痛点', data.painPoints),
    draftLine('典型场景', data.scenes),
    draftLine('现有替代方案', data.alternatives),
    draftLine('差异点', data.differences),
    draftLine('支撑证据', data.proof),
    draftLine('一句话定位', data.claim),
    draftLine('表达边界', data.guardrail),
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* 爆款标题                                                            */
/* ------------------------------------------------------------------ */

export const TITLE_TOPIC_SAMPLE = '山野冷萃青柑乌龙新品上市：0 糖、不用烧水、青柑配乌龙，面向办公室下午三点想喝点有味道的人。'

export type TitleAngle = 'curiosity' | 'scene' | 'benefit' | 'contrarian' | 'list'
export type TitleAngleFilter = TitleAngle | 'all'
export type TitleAngleTag = TitleAngle | 'custom'

export const TITLE_ANGLES: ReadonlyArray<{ id: TitleAngle; label: string }> = [
  { id: 'curiosity', label: '好奇' },
  { id: 'scene', label: '场景' },
  { id: 'benefit', label: '利益' },
  { id: 'contrarian', label: '反常识' },
  { id: 'list', label: '清单' },
]

export function titleAngleLabel(tag: TitleAngleTag | TitleAngleFilter): string {
  if (tag === 'all') return '全部'
  if (tag === 'custom') return '我的草稿'
  return TITLE_ANGLES.find((angle) => angle.id === tag)?.label ?? '其他'
}

export interface TitleCandidate {
  readonly id: string
  readonly angle: TitleAngleTag
  readonly title: string
  readonly why: string
  readonly placement: string
}

export const TITLE_CANDIDATES: readonly TitleCandidate[] = [
  { id: 't01', angle: 'curiosity', title: '办公室下午三点，为什么同事都在泡一袋青柑？', why: '用「同事都在做」制造轻微从众好奇，不点名品牌，留出点开理由。', placement: '封面大字 · 信息流首行' },
  { id: 't02', angle: 'scene', title: '开会前 3 分钟，我把奶茶换成了这杯青柑乌龙', why: '具体时间点加可复制的替代动作，让读者立刻想到自己的下午。', placement: '小红书标题 · 短视频开场' },
  { id: 't03', angle: 'benefit', title: '0 糖也能有果香？这杯冷泡茶把下午的嘴馋接住了', why: '把「0 糖」与「有果香」的疑问摆出来，再用「嘴馋」贴近真实动机。', placement: '信息流投放 · 商品卡' },
  { id: 't04', angle: 'contrarian', title: '冷泡茶不苦，可能不是茶叶的功劳', why: '反常识句式让人想看解释，正文可以自然带出青柑皮与冷泡工艺。', placement: '公众号次条 · 视频封面' },
  { id: 't05', angle: 'list', title: '工位抽屉里常备的 5 样东西，第 4 样救了我的下午', why: '清单加悬念数字，信息密度高，适合收藏型笔记。', placement: '小红书收藏向 · 微信次条' },
  { id: 't06', angle: 'scene', title: '只有一瓶矿泉水，也能泡出一杯像样的乌龙茶', why: '把「不用烧水」的条件限制变成画面，适合出差与办公室场景。', placement: '短视频口播开头 · 朋友圈' },
  { id: 't07', angle: 'curiosity', title: '第一口像橘子皮，第二口才懂它的好', why: '用真实、略带反差的口感描述勾起好奇，同时管理预期。', placement: '测评笔记 · 评论区置顶' },
  { id: 't08', angle: 'benefit', title: '不用烧水、不用洗杯子，打工人下午茶可以这么省事', why: '连续两个「不用」直接说清省事利益，目标人群一眼能懂。', placement: '职场号转载 · 信息流' },
  { id: 't09', angle: 'contrarian', title: '别急着用热水泡青柑乌龙，冷着喝反而更清甜', why: '以纠错口吻给出行动指令，能激发「我是不是泡错了」的点击。', placement: '公众号主标题 · 短视频钩子' },
  { id: 't10', angle: 'list', title: '三分钟能做完的工位下午茶，我只留了这一个办法', why: '「三分钟」降低行动门槛，「只留一个」强化推荐感。', placement: '收藏向笔记 · 社群分享' },
]

export function filterTitleCandidates(
  candidates: readonly TitleCandidate[],
  filter: TitleAngleFilter,
): TitleCandidate[] {
  return filter === 'all' ? [...candidates] : candidates.filter((candidate) => candidate.angle === filter)
}

export function countTitleCandidates(
  candidates: readonly TitleCandidate[],
  filter: TitleAngleFilter,
): number {
  return filter === 'all' ? candidates.length : candidates.filter((candidate) => candidate.angle === filter).length
}

export function buildTitleDraft(candidate: TitleCandidate): string {
  return [
    `【标题引用 · ${titleAngleLabel(candidate.angle)}】`,
    `标题：${candidate.title}`,
    `切入角度：${titleAngleLabel(candidate.angle)}`,
    `适用位置：${candidate.placement}`,
    `为什么可能有效：${candidate.why}`,
  ].join('\n')
}

export function makeCustomCandidate(seq: number, title: string): TitleCandidate {
  const clean = title.trim()
  return {
    id: `custom-${seq}`,
    angle: 'custom',
    title: clean,
    why: '由你在本页补充的标题草稿，未经过外部数据验证。',
    placement: '自定义候选 · 待人工评估',
  }
}

/* ------------------------------------------------------------------ */
/* 脚本：视频 / 直播                                                   */
/* ------------------------------------------------------------------ */

export interface VideoShot {
  readonly id: string
  title: string
  duration: number
  visual: string
  line: string
  subtitle: string
}

export interface VideoScriptData {
  title: string
  goal: string
  shots: VideoShot[]
}

export const VIDEO_SCRIPT_SAMPLE: VideoScriptData = {
  title: '三十秒讲清：办公室下午三点，怎么泡一杯青柑乌龙',
  goal: '新品上市种草｜让办公室人群记住「不用烧水、0 糖、青柑乌龙」三个关键词。',
  shots: [
    { id: 'v1', title: '开场钩子', duration: 3, visual: '办公室下午三点，主角盯着电脑，手边是一杯没喝完的奶茶。屏幕大字：下午三点，别再硬扛。', line: '下午三点，你是不是又想点一杯奶茶？先别急，给我三十秒。', subtitle: '下午三点，先别点奶茶' },
    { id: 'v2', title: '痛点共鸣', duration: 6, visual: '快速切三个画面：打哈欠、看配料表皱眉、外卖软件里奶茶加入购物车又删掉。', line: '想喝点有味道的，又怕太甜；想自己泡茶，又懒得烧水洗杯子。', subtitle: '有味道 / 又怕甜 / 懒得烧水' },
    { id: 'v3', title: '产品亮相', duration: 6, visual: '桌面推近：一盒山野冷萃青柑乌龙，抽出独立茶袋，青柑皮与乌龙茶叶特写。', line: '我最近换成了这个——山野冷萃青柑乌龙，独立小袋，撕开就能泡。', subtitle: '青柑乌龙 · 独立小袋' },
    { id: 'v4', title: '冷泡演示', duration: 8, visual: '分屏演示：撕袋、放进随行杯、倒入一瓶常温矿泉水；时间字幕跳到冷藏 4 小时。', line: '不用烧水。一袋茶、一瓶常温水，放进冰箱四个小时，就有一杯带果香的乌龙。', subtitle: '一袋 + 一瓶常温水 + 4 小时' },
    { id: 'v5', title: '口感与信任', duration: 8, visual: '倒茶入杯，青柑香气与茶汤特写；屏幕角标：0 糖配方。主角真实试喝，点头。', line: '第一口是青柑的清香，后面是乌龙的茶韵，不甜也不苦。最打动我的是，它真的省事。', subtitle: '青柑清香 · 乌龙回韵 · 0 糖' },
    { id: 'v6', title: '收尾行动', duration: 5, visual: '主角把茶盒放进工位抽屉，对镜头举杯；屏幕出现「工位茶单 · 04」收藏提示，不出现购买二维码。', line: '想换掉下午那杯甜饮的，先收藏这期工位茶单；下期我们测冷泡 6 小时和 8 小时的区别。', subtitle: '收藏工位茶单 · 下期见' },
  ],
}

export const VIDEO_PLATFORMS = ['小红书视频', '抖音', '视频号'] as const
export type VideoPlatform = (typeof VIDEO_PLATFORMS)[number]

export const VIDEO_RATIOS = [
  { id: '9:16', label: '9:16 竖屏' },
  { id: '3:4', label: '3:4 幕布' },
  { id: '16:9', label: '16:9 横屏' },
] as const
export type VideoRatio = (typeof VIDEO_RATIOS)[number]['id']

export interface TimelineBeat {
  readonly index: number
  readonly start: number
  readonly end: number
  readonly duration: number
}

export function sanitizeDuration(value: number, max = 600): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(max, Math.max(0, Math.round(value)))
}

/** 根据每段时长累计出起止时间；空数组返回空时间轴。 */
export function buildTimeline(durations: readonly number[]): TimelineBeat[] {
  let cursor = 0
  return durations.map((raw, index) => {
    const duration = sanitizeDuration(raw)
    const start = cursor
    cursor += duration
    return { index: index + 1, start, end: cursor, duration }
  })
}

export function timelineTotal(durations: readonly number[]): number {
  const beats = buildTimeline(durations)
  return beats.length > 0 ? beats[beats.length - 1].end : 0
}

export function formatTimecode(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.round(totalSeconds)) : 0
  const minutes = Math.floor(safe / 60)
  const seconds = safe % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatShotCode(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function buildVideoScriptDraft(
  data: VideoScriptData,
  conditions: { platform: VideoPlatform; ratio: VideoRatio },
): string {
  const beats = buildTimeline(data.shots.map((shot) => shot.duration))
  const total = beats.length > 0 ? beats[beats.length - 1].end : 0
  const head = [
    '【视频脚本 · 初稿（示例）】',
    draftLine('标题', data.title),
    draftLine('目标', data.goal),
    `平台 / 画幅：${conditions.platform} · ${conditions.ratio}`,
    `总时长：${formatTimecode(total)}`,
  ].join('\n')
  const body = data.shots.map((shot, index) => {
    const beat = beats[index] ?? { start: 0, end: 0, duration: 0, index: index + 1 }
    return [
      `${formatTimecode(beat.start)}–${formatTimecode(beat.end)}｜镜头 ${formatShotCode(index)} ${shot.title.trim() || '未命名镜头'}`,
      draftLine('画面', shot.visual),
      draftLine('口播', shot.line),
      draftLine('字幕', shot.subtitle),
    ].join('\n')
  })
  return [head, ...body].join('\n\n')
}

export interface LiveSegment {
  readonly id: string
  name: string
  minutes: number
  visual: string
  talk: string
  interaction: string
}

export interface LiveScriptData {
  title: string
  goal: string
  segments: LiveSegment[]
}

export const LIVE_SCRIPT_SAMPLE: LiveScriptData = {
  title: '新品首发直播｜山野冷萃青柑乌龙 · 晚间场',
  goal: '让新观众在 40 分钟内记住「不用烧水、0 糖、青柑乌龙」，完成一次冷泡演示与集中答疑。',
  segments: [
    { id: 'l1', name: '暖场与今日主题', minutes: 5, visual: '主播在桌前展示随行杯与一瓶常温水，背景屏显示直播主题，助播在评论区置顶今日流程。', talk: '晚上好，欢迎来到山野冷萃的新品尝鲜场。今晚只做一件事：把青柑乌龙怎么泡、适合谁、喝起来是什么味道，用四十分钟讲清楚。', interaction: '评论区扣「工位」，看看今晚有多少人和我们一样，下午三点总想喝点有味道的。' },
    { id: 'l2', name: '下午三点的难题', minutes: 7, visual: '镜头切到三张手卡：奶茶、热泡茶、无糖瓶装茶，分别对应「怕甜」「嫌麻烦」「不够香」。', talk: '先说个熟悉的场景：下午三点，想喝点什么，但奶茶太甜，自己泡茶又要烧水洗杯，最后只好灌两口白水。', interaction: '你是哪一种？扣 1 怕甜，扣 2 嫌麻烦，扣 3 觉得无糖茶没味道。' },
    { id: 'l3', name: '新品亮相与三个理由', minutes: 10, visual: '产品盒与青柑皮、乌龙茶叶特写，屏幕依次出现三个关键词：不用烧水、青柑加乌龙、独立小袋。', talk: '所以我们带来了山野冷萃青柑乌龙。第一个理由，不用烧水；第二个理由，青柑的果香配乌龙的茶韵；第三个理由，8 克独立小袋，抽屉里放两袋就能出门。', interaction: '喜欢青柑香气的扣「柑」，更在意茶味的扣「茶」，我看看今晚哪边的朋友多。' },
    { id: 'l4', name: '冷泡演示与口感描述', minutes: 8, visual: '主播撕袋、把茶袋放进透明随行杯、倒入常温矿泉水，展示提前冷藏 4 小时的成品；倒出一小杯试喝。', talk: '看，撕开、放进杯子、倒常温水，就这么三步。这杯是提前泡了四个小时的。倒出来颜色是清亮的浅金，闻起来先是青柑的清香，喝下去后面有乌龙的回甘，不甜，也不涩。', interaction: '家里没有冰箱也能做吗？能的，常温放两小时，记得别放隔夜。想试冷泡的扣「泡」。' },
    { id: 'l5', name: '答疑与下单提醒', minutes: 10, visual: '主播回到桌前，屏幕滚动展示高频问题：多少钱、多少袋、保质期、能不能热泡；旁边展示购物车序号。', talk: '最后集中回答几个问题：一盒 12 袋，每袋 8 克，建议零售价 49 元；保质期和具体批次以包装标注为准。想喝热的也可以，但用 85 度左右的水快速出汤，别闷太久。', interaction: '还有问题打在评论区，助播会逐条记下。喜欢的家人可以点开购物车 1 号链接看看，不着急下单，先去评论区告诉我们你最想先试冷泡还是热泡。' },
  ],
}

export const LIVE_PLATFORMS = ['视频号', '抖音', '小红书直播'] as const
export type LivePlatform = (typeof LIVE_PLATFORMS)[number]

export function buildLiveScriptDraft(
  data: LiveScriptData,
  conditions: { platform: LivePlatform },
): string {
  const beats = buildTimeline(data.segments.map((segment) => segment.minutes))
  const total = beats.length > 0 ? beats[beats.length - 1].end : 0
  const head = [
    '【直播脚本 · 初稿（示例）】',
    draftLine('主题', data.title),
    draftLine('目标', data.goal),
    `平台：${conditions.platform}`,
    `总时长：${total} 分钟（${beats.length} 个段落）`,
  ].join('\n')
  const body = data.segments.map((segment, index) => {
    const beat = beats[index] ?? { start: 0, end: 0, duration: 0, index: index + 1 }
    return [
      `${formatTimecode(beat.start * 60)}–${formatTimecode(beat.end * 60)}｜第 ${beat.index} 段 ${segment.name.trim() || '未命名段落'}（${beat.duration} 分钟）`,
      draftLine('画面 / 动作', segment.visual),
      draftLine('讲解', segment.talk),
      draftLine('互动', segment.interaction),
    ].join('\n')
  })
  return [head, ...body].join('\n\n')
}

/* ------------------------------------------------------------------ */
/* 小红书工坊                                                          */
/* ------------------------------------------------------------------ */

export interface XhsNoteData {
  title: string
  cover: string
  body: string
  tags: string[]
}

export const XHS_SAMPLE: XhsNoteData = {
  title: '工位下午茶｜青柑乌龙冷泡，真的不苦吗？',
  cover: '下午三点，泡一袋青柑',
  body: `下午三点，我又开始在工位上翻零食了。

以前我的解决办法是点奶茶，但连续喝一周，最先腻的是钱包，第二是舌头——甜味过去以后，嘴里反而更干。

这周换成冷泡茶：一袋青柑乌龙 + 一瓶常温水，出门前放进冰箱，到公司刚好能喝。

先说味道。
第一口是青柑皮那种清清爽爽的柑橘香，不冲；咽下去之后才有乌龙的回甘。它不甜，所以如果你平时只喝全糖奶茶，第一口可能会觉得淡。

再说三个我觉得值得的理由：
1. 不用烧水。办公室里只要有饮水机或常温矿泉水就行。
2. 独立小袋。抽屉里放两个，临时开会也能带上。
3. 0 糖。下午想喝点有味道的东西，不用再靠甜饮料撑过去。

要注意的是：冷泡放冰箱 4 小时更好喝，别放到隔夜；如果你喜欢浓一点的茶味，可以少加一点水。

你们下午三点最想喝什么？评论区告诉我，下周我继续测同系列另一款。`,
  tags: ['办公室下午茶', '冷泡茶', '无糖茶饮', '工位好物', '青柑乌龙'],
}

export const XHS_COVERS = [
  { id: 'warm', label: '青柑暖橙', hint: '用主色做暖调封面' },
  { id: 'ink', label: '墨色书签', hint: '深色底、浅色字' },
  { id: 'paper', label: '素纸留白', hint: '浅底、细描边' },
] as const
export type XhsCoverTone = (typeof XHS_COVERS)[number]['id']

export const XHS_LAYOUTS = [
  { id: 'journal', label: '日记体', hint: '自然分段，保留叙述感' },
  { id: 'checklist', label: '清单体', hint: '每段前加序号标记，突出条理' },
] as const
export type XhsLayoutId = (typeof XHS_LAYOUTS)[number]['id']

export function normalizeTag(raw: string): string {
  return raw.replace(/^[#＃\s]+/g, '').replace(/\s+/g, '').trim()
}

export interface AddTagResult {
  readonly tags: string[]
  readonly added: boolean
  readonly reason?: 'empty' | 'duplicate' | 'limit' | 'too-long'
}

export function addTag(tags: readonly string[], raw: string): AddTagResult {
  const normalized = normalizeTag(raw)
  if (!normalized) return { tags: [...tags], added: false, reason: 'empty' }
  if (tags.includes(normalized)) return { tags: [...tags], added: false, reason: 'duplicate' }
  if (normalized.length > 16) return { tags: [...tags], added: false, reason: 'too-long' }
  if (tags.length >= 10) return { tags: [...tags], added: false, reason: 'limit' }
  return { tags: [...tags, normalized], added: true }
}

export function removeTag(tags: readonly string[], target: string): string[] {
  return tags.filter((tag) => tag !== target)
}

export interface XhsStats {
  readonly titleLength: number
  readonly bodyLength: number
  readonly paragraphCount: number
  readonly tagCount: number
  readonly coverLength: number
}

export function xhsStats(data: XhsNoteData): XhsStats {
  const paragraphs = data.body.split(/\n+/).map((line) => line.trim()).filter(Boolean)
  return {
    titleLength: countChars(data.title),
    bodyLength: countChars(data.body),
    paragraphCount: paragraphs.length,
    tagCount: data.tags.length,
    coverLength: countChars(data.cover),
  }
}

export function xhsChecks(data: XhsNoteData): CheckItem[] {
  const stats = xhsStats(data)
  return [
    { id: 'title', label: '标题在 20 字以内', ok: stats.titleLength > 0 && stats.titleLength <= 20, detail: `${stats.titleLength}/20 字` },
    { id: 'body', label: '正文不超过 1000 字', ok: stats.bodyLength > 0 && stats.bodyLength <= 1000, detail: `${stats.bodyLength}/1000 字` },
    { id: 'paragraph', label: '正文至少 3 段短段', ok: stats.paragraphCount >= 3, detail: `当前 ${stats.paragraphCount} 段` },
    { id: 'tags', label: '话题 3–10 个', ok: stats.tagCount >= 3 && stats.tagCount <= 10, detail: `当前 ${stats.tagCount} 个` },
    { id: 'question', label: '结尾有互动提问', ok: /[？?]/.test(data.body), detail: /[？?]/.test(data.body) ? '检测到问句' : '暂未检测到问句' },
    { id: 'cover', label: '封面文案 16 字以内', ok: stats.coverLength > 0 && stats.coverLength <= 16, detail: `${stats.coverLength}/16 字` },
  ]
}

export function buildXhsDraft(data: XhsNoteData): string {
  const tags = data.tags.map((tag) => `#${tag}`).join(' ')
  return [
    '【小红书笔记 · 初稿（示例）】',
    draftLine('标题', data.title),
    draftLine('封面文案', data.cover),
    '',
    data.body.trim() || '（正文待补充）',
    '',
    `话题：${tags || '（未添加话题）'}`,
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* 公众号工坊                                                          */
/* ------------------------------------------------------------------ */

export interface WechatArticleData {
  title: string
  digest: string
  body: string
}

export const WECHAT_SAMPLE: WechatArticleData = {
  title: '把下午三点还给自己：一杯无糖冷泡茶的工位实践',
  digest: '不烧水、不加糖。一只随行杯和一瓶常温水，如何在工位上泡出一杯带果香的乌龙？',
  body: `下午三点，是工位上最容易破功的时刻。

手头的方案还没收尾，脑子已经开始找甜的。以前我靠奶茶撑过去，直到发现，真正想要的不是「甜」，而是「有味道的一杯东西」。

## 先解决麻烦，再谈风味
很多办公室茶饮败在第一步：要烧水。饮水机的水温不够，烧水壶要等，泡开了还要等它凉。等这一切做完，想喝的那点兴致也没了。

冷泡把顺序倒了过来。撕开一袋青柑乌龙，丢进随行杯，倒一瓶常温水，剩下的交给时间。

> 好喝这件事，不必先买一套茶具。

## 一杯冷泡的三步
第一步，选水。常温矿泉水或直饮水都可以，500 毫升左右最稳妥。

第二步，控时。室温放两小时，或者出门前放进冰箱冷藏四小时。四到六小时是青柑香气最清楚的窗口，不建议放到隔夜。

第三步，喝之前轻晃两下，让茶汤上下均匀。第一口先闻香，青柑皮的气息会先到；咽下去之后，乌龙的回甘才慢慢返上来。

## 它适合谁，也不适合谁
如果你下午想喝点有味道的、又不想摄入糖分，或者经常出差、酒店里没有烧水壶，冷泡茶是一个省事的选择。

但如果你只爱全糖奶茶的浓甜，第一口可能会觉得淡；如果你追求滚烫的茶气，它也给不了。它解决的是「方便地喝到一杯有果香的茶」，不是所有人的所有时刻。

## 把下午三点还给自己
现在我每天出门前只多做一步：往杯子里放一袋茶。到公司打开冰箱，下午三点就有了一杯清亮的浅金色。

不用排队，不用等外卖，也不用为了一杯甜饮和自己较劲。

明天下午三点，不妨也给自己泡一杯。`,
}

export const WECHAT_THEMES = [
  { id: 'magazine', label: '留白杂志', hint: '大留白、细线分隔，适合品牌观察' },
  { id: 'scroll', label: '书卷夜读', hint: '衬线正文，适合随笔与故事' },
  { id: 'brief', label: '清爽简报', hint: '小标题更醒目，适合方法清单' },
] as const
export type WechatThemeId = (typeof WECHAT_THEMES)[number]['id']

export type ArticleBlockKind = 'heading' | 'quote' | 'paragraph'

export interface ArticleBlock {
  readonly kind: ArticleBlockKind
  readonly text: string
}

/** 极简排版解析：`## ` 开头为小标题，`> ` 开头为引用，其余非空行成段。 */
export function parseArticleBlocks(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = []
  for (const rawLine of body.replace(/\r\n/g, '\n').split('\n')) {
    const line = rawLine.trim()
    if (!line) continue
    if (line.startsWith('## ')) {
      const text = line.slice(3).trim()
      if (text) blocks.push({ kind: 'heading', text })
    } else if (line.startsWith('> ')) {
      const text = line.slice(2).trim()
      if (text) blocks.push({ kind: 'quote', text })
    } else {
      blocks.push({ kind: 'paragraph', text: line })
    }
  }
  return blocks
}

export interface WechatStats {
  readonly titleLength: number
  readonly digestLength: number
  readonly bodyLength: number
  readonly readingMinutes: number
  readonly headingCount: number
  readonly paragraphCount: number
  readonly blockCount: number
}

export function wechatStats(data: WechatArticleData): WechatStats {
  const blocks = parseArticleBlocks(data.body)
  return {
    titleLength: countChars(data.title),
    digestLength: countChars(data.digest),
    bodyLength: countChars(data.body),
    readingMinutes: Math.max(1, Math.ceil(countChars(data.body) / 400)),
    headingCount: blocks.filter((block) => block.kind === 'heading').length,
    paragraphCount: blocks.filter((block) => block.kind === 'paragraph').length,
    blockCount: blocks.length,
  }
}

export function wechatChecks(data: WechatArticleData): CheckItem[] {
  const stats = wechatStats(data)
  return [
    { id: 'title', label: '标题在 64 字以内', ok: stats.titleLength > 0 && stats.titleLength <= 64, detail: `${stats.titleLength}/64 字` },
    { id: 'digest', label: '摘要不超过 120 字', ok: stats.digestLength > 0 && stats.digestLength <= 120, detail: `${stats.digestLength}/120 字` },
    { id: 'headings', label: '至少 2 个小标题', ok: stats.headingCount >= 2, detail: `当前 ${stats.headingCount} 个` },
    { id: 'length', label: '正文不少于 200 字', ok: stats.bodyLength >= 200, detail: `当前 ${stats.bodyLength} 字` },
    { id: 'paragraph', label: '至少 3 个正文段落', ok: stats.paragraphCount >= 3, detail: `当前 ${stats.paragraphCount} 段` },
  ]
}

export function buildWechatDraft(data: WechatArticleData): string {
  return [
    '【公众号文章 · 初稿（示例）】',
    draftLine('标题', data.title),
    draftLine('摘要', data.digest),
    '',
    data.body.trim() || '（正文待补充）',
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* 条件栏 · 只读示例记忆引用                                            */
/* ------------------------------------------------------------------ */

export const CONTENT_STUDIOS_MEMORY_REFS: Record<ContentStudiosPageId, readonly MemoryRef[]> = {
  persona: [
    { label: '表达偏好：先给结论，再讲体感', source: '人设与写作风格 / 风格卡（示例）' },
    { label: '禁用词：最、第一、绝对', source: '品牌规范 / 广告用语（示例）' },
  ],
  archive: [
    { label: '受众洞察：下午三点嘴馋但怕甜', source: '项目资料 / 消费者访谈摘要（示例）' },
    { label: '代表样例：冷泡实测笔记 3 篇', source: '知识库 / 风格范例（示例）' },
  ],
  'product-hub': [
    { label: '规格与价格以正式产品卡为准', source: '知识库 / 产品与规则（示例）' },
    { label: '冷泡 4 小时风味最佳', source: '产品手册 / 冲泡说明（示例）' },
  ],
  position: [
    { label: '核心人群：办公室久坐、怕甜怕麻烦', source: '项目资料 / 上市简报（示例）' },
    { label: '禁用功效词：刮油、降糖、减脂', source: '品牌规范 / 合规清单（示例）' },
  ],
  titles: [
    { label: '高收藏标题多用具体时间点与清单', source: '知识库 / 爆款标题样例（示例）' },
    { label: '口吻：像同事分享，不像广告', source: '人设与写作风格（示例）' },
  ],
  'video-script': [
    { label: '前三秒必须出现具体场景或问题', source: '方法卡 / 短视频脚本（示例）' },
    { label: '不出现功效承诺与夸张对比', source: '品牌规范 / 合规清单（示例）' },
  ],
  'live-script': [
    { label: '价格与规格口径以正式产品卡为准', source: '知识库 / 产品与规则（示例）' },
    { label: '互动优先用二选一或数字回复', source: '方法卡 / 直播话术（示例）' },
  ],
  xiaohongshu: [
    { label: '正文短段，一段不超过三行', source: '人设与写作风格（示例）' },
    { label: '不承诺疗效，不写「喝了就瘦」', source: '品牌规范 / 合规清单（示例）' },
  ],
  'wechat-article': [
    { label: '长文结构：场景切入 → 拆解 → 边界 → 收束', source: '方法卡 / 公众号写作（示例）' },
    { label: '引用数据必须标注来源与时间', source: '品牌规范 / 内容审核（示例）' },
  ],
}
