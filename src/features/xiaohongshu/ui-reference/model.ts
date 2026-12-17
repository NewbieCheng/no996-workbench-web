/**
 * U11 小红书工坊 · UI 参考页的纯数据与纯函数。
 *
 * 约束：
 * - 全部产品、人设、笔记、模板与历史均为本地虚构样例，仅用于展示交互；
 * - 不导入旧页面、services、agent、storage，不读写浏览器存储；
 * - 不发起网络请求，不访问剪贴板，不生成或下载真实文件；
 * - 页面需要编辑时务必把数据复制进自己的 state，不要改写这里导出的共享对象。
 */

export type XhsWorkMode = 'quick' | 'wizard' | 'advanced'
export type XhsContentMode = 'image_text' | 'article'
export type XhsStageView = 'preview' | 'edit'
export type XhsPageView = 'work' | 'history'
export type XhsPublishType = 'auto' | 'image_text' | 'article'
export type XhsExpressionStyle = 'dry_goods' | 'seeding' | 'story' | 'review'
export type XhsLength = 'short' | 'standard' | 'long'
export type XhsVoiceTone = 'bestie' | 'professional' | 'humorous'
export type XhsNoticeLevel = 'info' | 'success' | 'warn'

export type XhsReferenceNotice = {
  action: string
  target?: string
  label: string
  text: string
  level: XhsNoticeLevel
}

/** 所有页面动作统一走这一条预览提示：明确“UI 预览”，不假报真实生成/保存。 */
export function xhsPreviewNotice(
  action: string,
  target?: string,
  options: { effect?: string; level?: XhsNoticeLevel } = {},
): XhsReferenceNotice {
  const effect = options.effect ?? '已切换到对应的本地示例状态'
  return {
    action,
    target,
    label: 'UI 预览',
    level: options.level ?? 'info',
    text: `${target ? `「${target}」：` : ''}${effect}。仅作 UI 预览，未连接真实服务，不会调用模型、上传、写入存储或生成真实文件。`,
  }
}

export const XHS_UI_REFERENCE_LABEL = 'UI 预览 · 本地虚构样例'

/* ------------------------------------------------------------------ */
/* 共享只读样例：产品、人设、Skill                                     */
/* ------------------------------------------------------------------ */

export interface XhsDemoProduct {
  id: string
  name: string
  positioning: string
  audience: string
  sellingPoints: readonly string[]
  scenes: readonly string[]
  memoryReady: boolean
}

export const XHS_DEMO_PRODUCTS: readonly XhsDemoProduct[] = [
  {
    id: 'xhs-product-pomelo',
    name: '青柚气泡水',
    positioning: '把午后三点的那口清爽，装进随身的一罐气泡水。',
    audience: '午后容易犯困的年轻上班族',
    sellingPoints: ['真实青柚汁，不是香精味', '0 蔗糖 0 脂肪，轻负担', '细密气泡，开罐仍有清爽口感'],
    scenes: ['午后办公桌', '通勤包随身', '朋友周末野餐'],
    memoryReady: true,
  },
  {
    id: 'xhs-product-peach',
    name: '青柚气泡水 · 蜜桃限定（缺资料示例）',
    positioning: '蜜桃香与青柚气泡的限定组合，资料尚待补充。',
    audience: '喜欢低糖果味气泡水的人',
    sellingPoints: ['季节限定口味'],
    scenes: ['周末小聚'],
    memoryReady: false,
  },
]

export const XHS_DEFAULT_PRODUCT_ID = XHS_DEMO_PRODUCTS[0].id
export const XHS_DEMO_PERSONA = {
  id: 'xhs-persona-linxiaoman',
  name: '林小满',
  account: '小满的轻生活手记',
  tone: '像朋友分享真实体验，具体、不夸张',
}
export const XHS_QUICK_SKILL = {
  id: 'xhs-graphic-workflow',
  name: 'xhs-graphic-workflow',
  tag: '内置 · 快速模式',
  description: '先读取当前作者、样文与产品记忆；没有输入时自动从记忆取题；产出封面文案、正文、标签与逐页图文',
}

export const XHS_QUICK_PLACEHOLDER =
  '这篇小红书图文想写什么？写下主题、一个具体问题或一份资料要点，也可以直接上传资料。'

/** 没有输入时轮换取题（纯函数，不随时间变化）。 */
export const XHS_QUICK_IDEAS: readonly string[] = [
  '午后总犯困，除了咖啡还能怎么提神？',
  '通勤包里常备的 3 样轻负担小物',
  '周末野餐怎么拍，才不像摆拍广告',
  '挑气泡水时，我会先看配料表哪一行',
]

export function pickXhsIdea(round: number): string {
  const index = ((Math.trunc(round) % XHS_QUICK_IDEAS.length) + XHS_QUICK_IDEAS.length) % XHS_QUICK_IDEAS.length
  return XHS_QUICK_IDEAS[index]
}

export interface XhsMaterialItem {
  id: string
  label: string
  content?: string
}

export const XHS_QUICK_SAMPLE_MATERIALS: readonly XhsMaterialItem[] = [
  { id: 'mat-xhs-1', label: '午后场景访谈便签.txt', content: '同事提到下午三点最容易犯困，希望有不靠咖啡的清爽选择。' },
  { id: 'mat-xhs-2', label: '卖点核对清单.md', content: '真实青柚汁；0 蔗糖 0 脂肪；细密气泡。所有表述需与包装一致。' },
]

/* ------------------------------------------------------------------ */
/* 快捷创作：内容结构 / 配图页数 / 示例图文结果                        */
/* ------------------------------------------------------------------ */

export interface XhsFramework {
  id: string
  name: string
  suitableFor: string
  structure: readonly string[]
}

export const XHS_FRAMEWORKS: readonly XhsFramework[] = [
  {
    id: 'problem',
    name: '问题痛点型',
    suitableFor: '读者有具体卡点，需要先被说中再给判断',
    structure: ['具体处境', '拆开原因', '给方法或判断', '轻行动收束'],
  },
  {
    id: 'list',
    name: '清单干货型',
    suitableFor: '有 3–6 条能直接执行的做法',
    structure: ['一句结论', '逐条讲清做法', '每条只讲一件事', '最后提醒边界'],
  },
  {
    id: 'story',
    name: '经验复盘型',
    suitableFor: '有真实经历或项目过程，可讲挑战与做法',
    structure: ['遇到的挑战', '具体做法', '结果与边界', '可复用经验'],
  },
  {
    id: 'compare',
    name: '对比避坑型',
    suitableFor: '常见误解和实际做法差异明显',
    structure: ['常见误解', '实际做法', '逐条对照', '适用边界'],
  },
  {
    id: 'case',
    name: '案例拆解型',
    suitableFor: '有一个真实素材或案例可拆清楚',
    structure: ['素材背景', '关键动作', '为什么有效', '能复用什么'],
  },
]

export const XHS_PAGE_COUNTS: readonly number[] = [6, 7, 8]

export function xhsFrameworkById(id: string | undefined | null): XhsFramework | null {
  if (!id) return null
  return XHS_FRAMEWORKS.find((item) => item.id === id) ?? null
}

export function xhsFrameworkStructureText(framework: XhsFramework): string {
  return framework.structure.join(' → ')
}

export type XhsQuickPageRole = 'cover' | 'scene' | 'steps' | 'detail' | 'compare' | 'checklist' | 'ending' | 'qa'

export interface XhsQuickPage {
  index: number
  role: XhsQuickPageRole
  badge: string
  headline: string
  supporting: string
  copy: string
  visual: string
}

export interface XhsQuickResult {
  title: string
  cover: { badge: string; main: string; sub: string }
  body: string
  tags: string[]
  pages: XhsQuickPage[]
  frameworkName: string
  generator: 'xhs-graphic-workflow'
}

const XHS_QUICK_PAGE_TEMPLATES: readonly Omit<XhsQuickPage, 'index'>[] = [
  {
    role: 'cover',
    badge: '午后灵感',
    headline: '午后三点的清爽\n藏在开罐那一声里',
    supporting: '青柚气泡水的 3 个轻负担喝法，写给容易犯困的上班族',
    copy: '今天不聊大道理，只想认真记录一罐气泡水，怎么把普通下午变得清爽一点。',
    visual: '午后办公桌靠窗位置，暖米色桌面，一罐青柚气泡水与翻开的书，自然侧光；画面留出标题空间，不出现可读文字。',
  },
  {
    role: 'scene',
    badge: '场景共鸣',
    headline: '下午三点，困意总是准时到',
    supporting: '会议、表格、待办排成一列，脑子却像关了静音',
    copy: '这时候不一定要再来一杯咖啡。拉开拉环，细密气泡往上走，注意力也跟着回来一点。',
    visual: '办公桌一角，电脑旁放着一罐气泡水，杯壁有水珠，午后阳光斜照，无文字。',
  },
  {
    role: 'steps',
    badge: '3 个喝法',
    headline: '一罐气泡水的 3 种轻负担喝法',
    supporting: '直接冰饮 / 加青柠片 / 配无糖茶冻',
    copy: '第一种最省事：冷藏后直接喝。第二种加两片青柠，香气更立体。第三种倒进装有无糖茶冻的杯子，口感像一道小甜点。',
    visual: '三只透明玻璃杯并排，分别呈现纯饮、青柠片和茶冻气泡饮，浅色台面俯拍，无文字。',
  },
  {
    role: 'detail',
    badge: '细节拆解',
    headline: '青柚味，不是香精的那种甜',
    supporting: '看配料表，也看开罐后的第一口',
    copy: '真实青柚汁带来一点微苦的果皮香，气泡细而密，入口先清爽再回甘。0 蔗糖 0 脂肪，下午喝也没有太重的负担。',
    visual: '切开的青柚与气泡水罐特写，气泡在杯壁上升，清透冷色调，无文字。',
  },
  {
    role: 'compare',
    badge: '对比避坑',
    headline: '气泡水怎么挑，先看这 3 点',
    supporting: '配料表 / 气泡细腻度 / 甜味来源',
    copy: '别只被包装上的大字吸引。先翻到背面看配料表，再留意气泡是粗大刺口还是细密绵长，最后确认甜味来自哪里。',
    visual: '两罐饮料放置在木桌上，一罐翻到配料表朝向镜头但保持模糊不可读，用浅色标记牌与色块区分，无文字。',
  },
  {
    role: 'checklist',
    badge: '随身清单',
    headline: '通勤包里，常备这一罐',
    supporting: '早会前、午饭后、加班时的小提醒',
    copy: '包里放一罐，办公室冰箱再存两罐。不是靠它解决所有疲惫，只是给忙乱的下午一个两分钟的停顿。',
    visual: '打开的通勤帆布包俯拍，露出笔记本、耳机与一罐气泡水，柔和自然光，无文字。',
  },
  {
    role: 'ending',
    badge: '轻行动',
    headline: '今天下午，给自己开一罐',
    supporting: '不必等到周末，才想起照顾自己的状态',
    copy: '如果你也想换个不靠咖啡的下午，就从冰一罐青柚气泡水开始。喝之前记得先确认自己的口味和身体情况。',
    visual: '一只手拉开易拉罐拉环的瞬间，气泡轻溢，背景虚化的窗边绿植，暖色自然光，无文字。',
  },
  {
    role: 'qa',
    badge: '加映',
    headline: '评论区常被问到的 2 个小问题',
    supporting: '可以加热吗？开封后能放多久？',
    copy: '气泡水不建议加热；开封后尽量一次喝完，未喝完请密封冷藏并尽快饮用。具体以包装说明为准。',
    visual: '窗边桌面上的气泡水罐与冰格，一杯加冰气泡水，明亮简约静物摄影，无文字。',
  },
]

/** 构造一份固定、可重复的示例图文结果（6 / 7 / 8 页，含封面）。 */
export function buildXhsQuickResult(
  options: { pageCount?: number; frameworkId?: string; topic?: string; productName?: string } = {},
): XhsQuickResult {
  const pageCount = XHS_PAGE_COUNTS.includes(Number(options.pageCount)) ? Number(options.pageCount) : 6
  const framework = xhsFrameworkById(options.frameworkId)
  const topic = (options.topic ?? '').trim()
  const productName = (options.productName ?? '').trim() || '青柚气泡水'
  const defaultTitle = '午后三点的清爽，不靠第二杯咖啡'
  const title = topic ? `${topic.slice(0, 26)}｜示例图文方案` : defaultTitle
  const cover = {
    badge: XHS_QUICK_PAGE_TEMPLATES[0].badge,
    main: topic ? `${topic.slice(0, 18)}\n写给想轻松一点的你` : XHS_QUICK_PAGE_TEMPLATES[0].headline,
    sub: `${productName}的轻量图文示例，3:4 逐页文案共 ${pageCount} 页`,
  }
  const pages: XhsQuickPage[] = XHS_QUICK_PAGE_TEMPLATES.slice(0, pageCount).map((template, index) => {
    const item: XhsQuickPage = {
      index: index + 1,
      role: template.role,
      badge: framework && index === 2 ? framework.name : template.badge,
      headline: index === 0 ? cover.main : template.headline,
      supporting: index === 0 ? cover.sub : template.supporting,
      copy:
        framework && index === 2
          ? `按「${framework.name}」组织：${framework.structure.join(' → ')}。落在这一页，就是先描述下午三点的真实处境，再给出可执行的轻量做法。`
          : template.copy,
      visual: template.visual,
    }
    return item
  })
  const body = [
    '下午三点，是一天里最容易松劲的时候。',
    '',
    '与其硬撑，不如给状态一个小小的转折：开一罐青柚气泡水，听气泡往上走，再回到手头的事。',
    '',
    `这次围绕「${topic || '午后状态'}」整理了 ${pages.length} 页图文，页面文案、画面提示词都在本地示例里，发布前请按真实体验核对。`,
  ].join('\n')
  return {
    title,
    cover,
    body,
    tags: ['#青柚气泡水', '#午后灵感', '#轻负担日常', '#上班族生活'],
    pages,
    frameworkName: framework?.name ?? '不指定',
    generator: 'xhs-graphic-workflow',
  }
}

/** 供“复制”动作展示的纯文本摘要；不含任何 HTML 或可执行片段。 */
export function xhsQuickResultText(result: XhsQuickResult): string {
  return [
    `标题：${result.title}`,
    `封面：${result.cover.badge}｜${result.cover.main.replace(/\n/g, ' ')}｜${result.cover.sub}`,
    '',
    result.body,
    '',
    result.tags.join(' '),
    '',
    ...result.pages.map(
      (page) => `第${page.index}页｜${page.headline.replace(/\n/g, ' ')}\n${page.supporting}\n${page.copy}\n画面：${page.visual}`,
    ),
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* 文章化图文：本地矢量画面占位（CSS 渐变 + 文案，无外链图片）         */
/* ------------------------------------------------------------------ */

export interface XhsArtwork {
  id: string
  label: string
  tone: 'coral' | 'sage' | 'amber' | 'cream' | 'rose' | 'sky' | 'mint'
  caption: string
}

export const XHS_ARTWORKS: readonly XhsArtwork[] = [
  { id: 'xhs-art-ice', label: '午后加冰', tone: 'coral', caption: '窗边桌面 · 午后加冰' },
  { id: 'xhs-art-desk', label: '工位一隅', tone: 'sage', caption: '屏幕旁 · 两分钟停顿' },
  { id: 'xhs-art-picnic', label: '周末野餐', tone: 'amber', caption: '草地野餐垫 · 周末' },
  { id: 'xhs-art-can', label: '开罐瞬间', tone: 'rose', caption: '拉环特写 · 气泡轻溢' },
  { id: 'xhs-art-bag', label: '通勤随身', tone: 'sky', caption: '帆布包 · 常备一罐' },
  { id: 'xhs-art-mint', label: '清爽特写', tone: 'mint', caption: '青柚切片 · 冷色调' },
  { id: 'xhs-art-cream', label: '手记页面', tone: 'cream', caption: '米色手记 · 排版留白' },
  { id: 'xhs-art-rose', label: '傍晚余温', tone: 'rose', caption: '落日窗边 · 柔和暖光' },
  { id: 'xhs-art-night', label: '灯下时刻', tone: 'sky', caption: '桌面暖灯 · 傍晚手记' },
]

export function xhsArtworkById(id: string): XhsArtwork {
  return XHS_ARTWORKS.find((item) => item.id === id) ?? XHS_ARTWORKS[0]
}

export function xhsImageIds(count: number, offset = 0): string[] {
  const total = Math.max(1, Math.min(9, Math.trunc(count)))
  const start = ((offset % XHS_ARTWORKS.length) + XHS_ARTWORKS.length) % XHS_ARTWORKS.length
  return Array.from({ length: total }, (_, index) => XHS_ARTWORKS[(start + index) % XHS_ARTWORKS.length].id)
}

/* ------------------------------------------------------------------ */
/* 灵感创作：输入模型、切入点、改写示例、示例成稿                      */
/* ------------------------------------------------------------------ */

export interface XhsBrief {
  topic: string
  audience: string
  expressionStyle: XhsExpressionStyle
  length: XhsLength
  imageCount: number
  voiceTone: XhsVoiceTone
  creativeRequirements: string
  referenceText: string
  hardCheck: boolean
  autoTags: boolean
  publishType: XhsPublishType
}

export function createDefaultXhsBrief(): XhsBrief {
  return {
    topic: '',
    audience: '',
    expressionStyle: 'dry_goods',
    length: 'standard',
    imageCount: 4,
    voiceTone: 'bestie',
    creativeRequirements: '',
    referenceText: '',
    hardCheck: true,
    autoTags: true,
    publishType: 'auto',
  }
}

export const XHS_SAMPLE_TOPIC = '小团队的选题库整理方法'
export const XHS_SAMPLE_AUDIENCE = '内容运营新人'

export const XHS_EXPRESSION_OPTIONS: readonly { value: XhsExpressionStyle; label: string; description: string }[] = [
  { value: 'dry_goods', label: '干货清单', description: '步骤清晰 · 高收藏' },
  { value: 'seeding', label: '真诚种草', description: '痛点直击 · 高转化' },
  { value: 'story', label: '故事心路', description: '反差起伏 · 高共鸣' },
  { value: 'review', label: '深度测评', description: '多维对比 · 避坑指南' },
]

export const XHS_LENGTH_OPTIONS: readonly { value: XhsLength; label: string }[] = [
  { value: 'short', label: '简短' },
  { value: 'standard', label: '标准' },
  { value: 'long', label: '长文' },
]

export const XHS_VOICE_OPTIONS: readonly { value: XhsVoiceTone; label: string }[] = [
  { value: 'bestie', label: '闺蜜亲切' },
  { value: 'professional', label: '专业严谨' },
  { value: 'humorous', label: '幽默风趣' },
]

export function clampXhsImageCount(value: number): number {
  if (!Number.isFinite(value)) return 4
  return Math.max(1, Math.min(9, Math.trunc(value)))
}

export interface XhsAngle {
  id: string
  title: string
  desc: string
  hook: string
}

export function buildXhsAngles(topic: string): XhsAngle[] {
  const subject = topic.trim() || XHS_SAMPLE_TOPIC
  return [
    {
      id: 'xhs-angle-pain',
      title: `先别急着找更多方法：${subject}的 3 个卡点`,
      desc: `从「收藏了一堆模板，真正要用时还是从零开始」的处境切入，先让${XHS_SAMPLE_AUDIENCE}觉得被说中。`,
      hook: '不是你不努力，是每次都在重复做同一件消耗人的事。',
    },
    {
      id: 'xhs-angle-contrast',
      title: `把「${subject}」反过来做，反而更顺`,
      desc: '用常见误解 vs 实际做法形成对照，给出可立刻照做的判断标准。',
      hook: '我停掉了每天加新表格的习惯，只留下一个每周五会打开的动作。',
    },
    {
      id: 'xhs-angle-case',
      title: `一个真实的小团队案例：${subject}前后差在哪`,
      desc: '以具体场景和过程拆解关键动作，强调边界和可复用部分。',
      hook: '同一个选题库，改了三处放置方式，开会时终于没人再问“这个放哪”。',
    },
  ]
}

export interface XhsRewriteStyle {
  id: 'pain_leads' | 'contrarian_traffic' | 'pitfall_persona' | 'trust_persona' | 'tutorial_growth'
  label: string
  description: string
}

export const XHS_REWRITE_STYLES: readonly XhsRewriteStyle[] = [
  { id: 'pain_leads', label: '痛点切入', description: '先说中最常见的卡点' },
  { id: 'contrarian_traffic', label: '反常识观点', description: '用反差判断吸引停留' },
  { id: 'pitfall_persona', label: '避坑人设', description: '以踩坑复盘建立信任' },
  { id: 'trust_persona', label: '信任人设', description: '真实经历和细节打底' },
  { id: 'tutorial_growth', label: '教程成长', description: '步骤明确，给人收藏理由' },
]

export const XHS_REWRITE_LENGTHS: readonly { value: 'refined' | 'balanced' | 'original' | 'expanded'; label: string }[] = [
  { value: 'refined', label: '精炼' },
  { value: 'balanced', label: '平衡' },
  { value: 'original', label: '保持原长' },
  { value: 'expanded', label: '扩写' },
]

export interface XhsRewriteSample {
  styleId: XhsRewriteStyle['id']
  styleLabel: string
  titles: string[]
  original: { title: string; body: string }
  rewritten: { title: string; body: string }
}

/** 智能改写对比的固定示例：不请求模型，只展示可切换的 5 个标题与一版对照正文。 */
export function buildXhsRewriteSample(
  title: string,
  content: string,
  styleId: XhsRewriteStyle['id'] = 'pain_leads',
): XhsRewriteSample {
  const style = XHS_REWRITE_STYLES.find((item) => item.id === styleId) ?? XHS_REWRITE_STYLES[0]
  const subject = (title.trim() || XHS_SAMPLE_TOPIC).slice(0, 24)
  const originalBody = content.trim() || '把常用模板和真实问题放在同一个表格里，每周只留一次整理时间。'
  return {
    styleId: style.id,
    styleLabel: style.label,
    titles: [
      `别再堆模板了：${subject}，先做这一步`,
      `收藏了 100 条方法，不如先试这个最小动作`,
      `如果只能保留一个习惯，我会选它`,
      `从每天加班到准时收工，我们只改了一张表`,
      `${subject}的避坑清单：新手最容易忽略的 3 件事`,
    ],
    original: { title: title.trim() || '改写前的标题', body: originalBody },
    rewritten: {
      title: `别再堆模板了：${subject}，先做这一步`,
      body: [
        originalBody,
        '',
        `按照「${style.label}」的示例改写：先写清楚读者此刻的具体卡点，再给一个今天就能试的小动作，最后提醒适用边界。`,
        '这里展示的是本地固定示例，不会把你的文字发送给任何服务。',
      ].join('\n'),
    },
  }
}

export interface XhsAdvancedDraft {
  title: string
  content: string
  tags: string[]
  images: string[]
  summary: string
}

/** 按灵感输入拼出一份本地示例成稿（纯函数；variant 让连续点击能看到不同示例）。 */
export function buildXhsAdvancedDraft(input: {
  brief: XhsBrief
  contentMode: XhsContentMode
  variant?: number
}): XhsAdvancedDraft {
  const { brief, contentMode } = input
  const variant = Math.abs(Math.trunc(input.variant ?? 0))
  const topic = brief.topic.trim() || XHS_SAMPLE_TOPIC
  const audience = brief.audience.trim() || XHS_SAMPLE_AUDIENCE
  const shortTopic = topic.length > 22 ? `${topic.slice(0, 22)}…` : topic
  const imageIds = xhsImageIds(brief.imageCount, variant + 1)
  if (contentMode === 'article') {
    const titles = [
      `把「${shortTopic}」变成可复用流程：写给${audience}的 4 步`,
      `${shortTopic}：从收集到复盘，一份小团队工作法`,
      `我们怎样把${shortTopic}做成每周都会打开的表`,
    ]
    const content = [
      `一、先承认问题：不是不努力，而是每次都在从零开始`,
      `对${audience}来说，「${topic}」最难的往往不是没有方法，而是方法散落在收藏夹、聊天记录和临时文档里。`,
      '',
      `二、只保留一个入口`,
      `把真实问题、候选主题和已验证的表达放在同一张表里。每次只新增一行，不追求一次设计得很完美。`,
      '',
      `三、给整理留固定时间`,
      `每周留 20 分钟回看：哪些内容被反复问到，哪些说法需要核对事实，哪些可以直接删掉。`,
      '',
      `四、用真实反馈决定下一步`,
      `记录一次真实互动、一个追问或一个被忽略的点，比单看数字更能帮助下一轮选题。`,
      '',
      `补充示例：${brief.referenceText.trim() || '先把受众问题写下来，再整理候选主题，最后按实际反馈复盘。'}`,
      '',
      '（本段为本地虚构示例成稿，仅用于 UI 预览；请用真实业务资料替换后再核对事实。）',
    ].join('\n')
    return {
      title: titles[variant % titles.length],
      content,
      tags: brief.autoTags ? ['#内容运营', '#工作方法', '#小团队', '#选题库'] : [],
      images: imageIds.slice(0, 2),
      summary: `围绕「${shortTopic}」的示例长文，写给${audience}。`,
    }
  }
  const titles = [
    `小团队的选题库，怎么整理才不越用越乱`,
    `别再收藏一堆模板了：${shortTopic}先做这 3 步`,
    `${shortTopic}｜${audience}可以直接照着做的版本`,
  ]
  const content = [
    `说实话，${audience}最不缺的就是方法，最缺的是一个真的会打开的整理入口。`,
    '',
    '我们试过把「' + topic + '」拆成三个抽屉：',
    '1. 真实问题：只记受众原话，不急着写标题；',
    '2. 候选主题：每条只写一句判断，方便开会时快速取舍；',
    '3. 已验证表达：附上口径提醒，避免下次重复踩坑。',
    '',
    brief.creativeRequirements.trim() || '每周五只留 20 分钟整理，其余时间不反复改表格。',
    '',
    brief.hardCheck ? '发布前提醒：不夸大承诺，不使用绝对化用语，数据与产品信息需逐项核对。' : '发布前请自行核对内容与事实。',
  ].join('\n')
  return {
    title: titles[variant % titles.length],
    content,
    tags: brief.autoTags ? ['#内容运营', '#选题库', '#工作方法', '#小团队'] : [],
    images: imageIds,
    summary: `写给${audience}的示例图文，主题是「${shortTopic}」。`,
  }
}

/** 一键填入示例成稿（保留原有“填入样例”入口）。 */
export function buildXhsAdvancedSample(contentMode: XhsContentMode): XhsAdvancedDraft {
  return buildXhsAdvancedDraft({
    brief: {
      ...createDefaultXhsBrief(),
      topic: XHS_SAMPLE_TOPIC,
      audience: XHS_SAMPLE_AUDIENCE,
      referenceText: '先记录受众问题，再整理候选选题，最后按实际反馈复盘。',
    },
    contentMode,
  })
}

/* ------------------------------------------------------------------ */
/* 爆款复刻向导：样例爆款、模板、调整项、大纲与生成结果                */
/* ------------------------------------------------------------------ */

export type XhsWizardStep = 'search' | 'benchmark' | 'template' | 'custom' | 'outline' | 'generating'
export type XhsCreationOrigin = 'benchmark_clone' | 'topic_ideation'

export const XHS_WIZARD_STEPS: readonly { key: XhsWizardStep; label: string; hint: string }[] = [
  { key: 'search', label: '创作起点', hint: '选一个爆款方向，或用主题灵感开始' },
  { key: 'benchmark', label: '选择爆款', hint: '点击卡片选定对标样本；主题灵感则挑选切入点' },
  { key: 'template', label: '选择模板', hint: '挑一套封面与内页版式' },
  { key: 'custom', label: '其他调整', hint: '按需定制字数、画质与内容要求' },
  { key: 'outline', label: '内容规划', hint: '核对或修改示例大纲' },
  { key: 'generating', label: 'AI生成', hint: '示例成稿完成后可一键进入创作画布' },
]

export function xhsWizardStepLabel(step: XhsWizardStep, origin: XhsCreationOrigin): string {
  if (step === 'benchmark' && origin === 'topic_ideation') return '策划切入点'
  return XHS_WIZARD_STEPS.find((item) => item.key === step)?.label ?? step
}

export interface XhsBenchmark {
  id: string
  title: string
  author: string
  likes: string
  collects: string
  tag: string
  tone: XhsArtwork['tone']
  excerpt: string
}

export const XHS_BENCHMARKS: readonly XhsBenchmark[] = [
  {
    id: 'xhs-benchmark-desk',
    title: '出租屋书桌改造：百元以内把工位变清爽',
    author: '小满的轻生活手记',
    likes: '2.4w',
    collects: '1.1w',
    tag: '爆款样本 · 生活',
    tone: 'cream',
    excerpt: '用布、收纳盒和一盏灯，把杂乱桌面改成愿意坐下来的角落。',
  },
  {
    id: 'xhs-benchmark-commute',
    title: '早八通勤包里，我只留这 5 样东西',
    author: '阿梨的日常清单',
    likes: '1.8w',
    collects: '9,632',
    tag: '高收藏 · 清单',
    tone: 'sage',
    excerpt: '逐件说明为什么留下、什么时候用得上，最后提醒按通勤方式取舍。',
  },
  {
    id: 'xhs-benchmark-picnic',
    title: '周末野餐清单：一罐气泡水的 3 种喝法',
    author: '周末慢半拍',
    likes: '1.2w',
    collects: '6,418',
    tag: '高互动 · 场景',
    tone: 'amber',
    excerpt: '把产品自然放进野餐准备过程，用具体动作代替形容词。',
  },
]

export function xhsBenchmarkById(id: string | undefined | null): XhsBenchmark | null {
  if (!id) return null
  return XHS_BENCHMARKS.find((item) => item.id === id) ?? null
}

export const XHS_TOPIC_STYLES: readonly { id: string; label: string }[] = [
  { id: 'dry_goods', label: '干货清单' },
  { id: 'seeding', label: '真诚种草' },
  { id: 'story', label: '故事心路' },
  { id: 'review', label: '深度测评' },
]

export interface XhsCoverTemplate {
  id: string
  name: string
  tagLabel: string
  description: string
  ratio: string
  tone: XhsArtwork['tone']
  badge?: string
}

export const XHS_COVER_TEMPLATES: readonly XhsCoverTemplate[] = [
  {
    id: 'clean-no-cover',
    name: '不生成封面',
    tagLabel: '纯内页',
    description: '仅生成内页配图与文案，适合已有封面的创作者',
    ratio: '3:4',
    tone: 'cream',
  },
  {
    id: 'big-text-warning',
    name: '大字警示冲击版',
    tagLabel: '干货爆款',
    description: '强对比大字、避坑警示，第一秒锁住视线',
    ratio: '3:4',
    tone: 'coral',
    badge: '高点击率',
  },
  {
    id: 'bento-guide',
    name: '清爽便当盒图解',
    tagLabel: '知识科普',
    description: '模块化卡片、步骤指引，信息架构一目了然',
    ratio: '3:4',
    tone: 'sage',
    badge: '高收藏',
  },
  {
    id: 'warm-journal',
    name: '治愈手账随手记',
    tagLabel: '真实分享',
    description: '暖色纸感、手写批注，适合生活与体验记录',
    ratio: '3:4',
    tone: 'amber',
    badge: '氛围感',
  },
]

export function xhsCoverTemplateById(id: string | undefined | null): XhsCoverTemplate {
  return XHS_COVER_TEMPLATES.find((item) => item.id === id) ?? XHS_COVER_TEMPLATES[1]
}

export interface XhsWizardCustomConfig {
  wordCount: '100' | '300' | '500' | 'same_as_original'
  useEmoji: boolean
  imageResolution: 'standard' | 'high'
  keepOriginalImages: boolean
  customRequirement: string
}

export function createDefaultXhsWizardConfig(): XhsWizardCustomConfig {
  return {
    wordCount: '300',
    useEmoji: true,
    imageResolution: 'standard',
    keepOriginalImages: false,
    customRequirement: '',
  }
}

export const XHS_WIZARD_PRESET_REQUIREMENTS: readonly string[] = [
  '活人感分享，口语化表达，拒绝硬广感',
  '突出打工人通勤省时痛点，增强代入感',
  '结构清晰，条理分明，多用数字与小标题',
  '语言严谨合规，不出现任何夸大承诺或绝对化用语',
  '加入幽默调侃金句，引发读者在评论区互动吐槽',
]

export interface XhsOutlineSection {
  headline: string
  visualDescription: string
  bodyDraft: string
}

export interface XhsOutlineImagePlan {
  index: number
  role: 'cover' | 'section'
  sectionIndex?: number
  titleText: string
  supportingText: string
  badgeText: string
  visualDescription: string
}

export interface XhsWizardOutline {
  suggestedTitles: string[]
  hook: string
  sections: XhsOutlineSection[]
  conclusion: string
  visualStyle: string
  imagePlans: XhsOutlineImagePlan[]
}

export function buildXhsWizardOutline(
  options: { topic?: string; benchmarkTitle?: string; angleTitle?: string; templateId?: string } = {},
): XhsWizardOutline {
  const subject = (options.topic ?? '').trim() || (options.benchmarkTitle ?? '').trim() || '小团队选题库整理'
  const short = subject.length > 18 ? `${subject.slice(0, 18)}…` : subject
  const angle = (options.angleTitle ?? '').trim() || '先被说中，再给判断'
  const template = xhsCoverTemplateById(options.templateId)
  const withCover = template.id !== 'clean-no-cover'
  return {
    suggestedTitles: [
      `别再堆模板了：${short}，先做这 3 步`,
      `小团队也能照做：把「${short}」变成每周习惯`,
      `从每天加班到准时收工，我们只改了${short}`,
    ],
    hook: `围绕「${short}」，先写一个几乎每个人都遇到过的具体处境，再说明为什么老办法越用越累。`,
    sections: [
      {
        headline: '先承认问题：为什么越整理越乱',
        visualDescription: '桌面俯拍：一摞便利贴、两台设备与刚刚打开的空白表格',
        bodyDraft: '不是不努力，而是方法散落在收藏夹、聊天记录和临时文档里，每次都要从零开始。',
      },
      {
        headline: '只保留一个入口的三个动作',
        visualDescription: '三步流程卡片，使用清晰编号和留白',
        bodyDraft: `结合「${angle}」，把真实问题、候选主题与已验证表达放进同一张表，每次只新增一行。`,
      },
      {
        headline: '边界与复盘：哪些情况不适用',
        visualDescription: '检查清单与重点标注的收尾画面',
        bodyDraft: '需要跨团队高频协作或强合规审核的场景，请先核对流程与口径，再决定是否直接套用。',
      },
    ],
    conclusion: '今天先留下一个会真正打开的小动作，发布前逐项核对事实与产品信息。',
    visualStyle: '暖米白底色、自然窗光、低饱和陶土橘点缀，统一的编辑式构图与留白。',
    imagePlans: Array.from({ length: 4 }, (_, index) => {
      const isCover = withCover && index === 0
      const sectionIndex = withCover ? (isCover ? undefined : index) : index + 1
      const section = sectionIndex ? [0, 1, 2][Math.min(2, Math.max(0, sectionIndex - 1))] : null
      return {
        index: index + 1,
        role: isCover ? ('cover' as const) : ('section' as const),
        sectionIndex: isCover ? undefined : sectionIndex,
        titleText: isCover ? `${short}的轻量方法` : section === null ? '' : ['先找到真问题', '只留一个入口', '留出复盘时间'][section],
        supportingText: isCover ? '一篇写给普通人的图文清单' : '示例结构，发布前请替换为核实后的信息',
        badgeText: isCover ? template.tagLabel : `第 ${index} 页`,
        visualDescription: isCover
          ? '窗边木桌、暖色自然光与一罐气泡水，留出标题空间，不出现可读文字。'
          : section === null
            ? '简洁留白画面'
            : ['三张便利贴与一支笔的特写，浅色台面，无文字。', '同一张表的三行记录用色块区分，无文字。', '日历上一处被圈出的周五下午，无文字。'][section],
      }
    }),
  }
}

export interface XhsWizardResult {
  title: string
  content: string
  summary: string
  images: string[]
  tags: string[]
  origin: XhsCreationOrigin
  selectedBenchmarkTitle?: string
  angleTitle?: string
  templateName: string
}

export function buildXhsWizardResult(options: {
  outline: XhsWizardOutline
  selectedTitle?: string
  templateId?: string
  origin?: XhsCreationOrigin
  benchmarkTitle?: string
  angleTitle?: string
}): XhsWizardResult {
  const { outline } = options
  const template = xhsCoverTemplateById(options.templateId)
  const title = (options.selectedTitle ?? '').trim() || outline.suggestedTitles[0] || '小红书图文示例成稿'
  const content = [
    outline.hook,
    '',
    ...outline.sections.flatMap((section) => [section.headline, section.bodyDraft, '']),
    outline.conclusion,
  ].join('\n')
  return {
    title,
    content,
    summary: outline.hook,
    images: xhsImageIds(4, 0),
    tags: ['#内容运营', '#工作方法', '#图文示例'],
    origin: options.origin ?? 'benchmark_clone',
    selectedBenchmarkTitle: options.benchmarkTitle,
    angleTitle: options.angleTitle,
    templateName: template.name,
  }
}

/* ------------------------------------------------------------------ */
/* 历史作品：3 条预置示例（可打开、清空后展示空态、可恢复）             */
/* ------------------------------------------------------------------ */

export interface XhsHistoryItem {
  id: string
  title: string
  summary: string
  mode: XhsContentMode
  content: string
  images: string[]
  tags: string[]
  meta: string
  source: 'preset' | 'saved'
}

export const XHS_HISTORY_ITEMS: readonly XhsHistoryItem[] = [
  {
    id: 'xhs-history-desk',
    title: '出租屋书桌改造：百元以内把工位变清爽',
    summary: '爆款复刻 · 大字警示冲击版 · 4 张配图',
    mode: 'image_text',
    content: [
      '一张愿意坐下来的书桌，不一定需要换掉所有家具。',
      '',
      '我先做的三件事：把桌面只留下今天要用的东西；用一块米色棉麻布遮住旧桌面的划痕；把台灯换成暖光。',
      '',
      '最后提醒：租房改造先确认是否可以恢复原状，别在不可拆的家具上使用强力胶。',
    ].join('\n'),
    images: ['xhs-art-desk', 'xhs-art-cream', 'xhs-art-rose', 'xhs-art-ice'],
    tags: ['#出租屋改造', '#书桌整理', '#低预算生活'],
    meta: '预置历史样张 · 图文',
    source: 'preset',
  },
  {
    id: 'xhs-history-commute',
    title: '早八通勤包里，我只留这 5 样东西',
    summary: '灵感创作 · 清单干货 · 长文章',
    mode: 'article',
    content: [
      '一、为什么通勤包越轻，出门越从容',
      '把随身物品按「每天一定用」「每周可能用」「紧急才用」分成三类，只把第一类留在包里。',
      '',
      '二、真正值得留下的 5 样',
      '耳机、折叠伞、一罐气泡水、小包装纸巾、备用充电线。每一样都有明确的使用时刻。',
      '',
      '三、给清单设一个复查日',
      '每周日晚上花两分钟，把这一周没用过的物品拿出来，包里就不会重新变重。',
    ].join('\n'),
    images: ['xhs-art-bag', 'xhs-art-ice'],
    tags: ['#通勤清单', '#轻装出门', '#生活整理'],
    meta: '预置历史样张 · 长文',
    source: 'preset',
  },
  {
    id: 'xhs-history-picnic',
    title: '周末野餐清单：一罐气泡水的 3 种喝法',
    summary: '快捷创作 · 问题痛点型 · 6 页图文',
    mode: 'image_text',
    content: [
      '野餐带什么，最怕准备一堆最后又原样带回家。',
      '',
      '这次只带三样核心：一块野餐垫、一盒切好的水果、两罐冷藏过的青柚气泡水。',
      '',
      '三种喝法写在最后：纯饮、加青柠片、兑无糖茶冻。记得把冰袋和垃圾袋也放进包里。',
    ].join('\n'),
    images: ['xhs-art-picnic', 'xhs-art-mint', 'xhs-art-can'],
    tags: ['#周末野餐', '#气泡水喝法', '#轻量出行'],
    meta: '预置历史样张 · 图文',
    source: 'preset',
  },
]

export function xhsHistoryItemToDraft(item: XhsHistoryItem): {
  title: string
  content: string
  mode: XhsContentMode
  images: string[]
  tags: string[]
} {
  return {
    title: item.title,
    content: item.content,
    mode: item.mode,
    images: [...item.images],
    tags: [...item.tags],
  }
}
