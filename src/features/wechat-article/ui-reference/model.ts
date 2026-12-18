/**
 * U11 公众号工坊 · UI 参考页的纯数据与纯函数。
 *
 * 约束：
 * - 全部产品、人设、对标文章、模板、历史均为本地虚构样例，仅用于展示交互；
 * - 不导入旧页面、services、agent、storage，不读写浏览器存储；
 * - 不发起网络请求，不访问剪贴板，不生成危险 HTML 或真实文件；
 * - 文章“排版”由结构化数据交给 React 渲染，任何用户输入都只作为纯文本显示。
 */

export type WechatWorkMode = 'quick' | 'wizard' | 'advanced'
export type WechatContentMode = 'article' | 'image_text'
export type WechatStageView = 'preview' | 'edit'
export type WechatPageView = 'work' | 'history'
export type WechatLayoutView = 'wechat' | 'web'
export type WechatDevice = 'desktop' | 'mobile'
export type WechatThemeId = 'graphite-minimal' | 'olive-journal' | 'red-white'
export type WechatExpressionStyle = 'dry_goods' | 'seeding' | 'story' | 'review'
export type WechatLength = 'short' | 'standard' | 'long'
export type WechatVoiceTone = 'bestie' | 'professional' | 'humorous'
export type WechatDraftGenerator = 'local-draft' | 'skill'
export type WechatNoticeLevel = 'info' | 'success' | 'warn'

export type WechatReferenceNotice = {
  action: string
  target?: string
  label: string
  text: string
  level: WechatNoticeLevel
}

/** 所有动作统一给出“UI 预览”反馈，避免把示例状态说成真实保存、复制或发布。 */
export function wechatPreviewNotice(
  action: string,
  target?: string,
  options: { effect?: string; level?: WechatNoticeLevel } = {},
): WechatReferenceNotice {
  const effect = options.effect ?? '已切换到对应的本地示例状态'
  return {
    action,
    target,
    label: 'UI 预览',
    level: options.level ?? 'info',
    text: `${target ? `「${target}」：` : ''}${effect}。仅作 UI 预览，未连接真实服务，不会调用模型、上传、复制、写入存储或生成真实文件。`,
  }
}

export const WECHAT_UI_REFERENCE_LABEL = 'UI 预览 · 本地虚构样例'

/* ------------------------------------------------------------------ */
/* 共享只读样例：产品记忆、人设、排版 Skill                             */
/* ------------------------------------------------------------------ */

export interface WechatDemoProduct {
  id: string
  name: string
  positioning: string
  audience: string
  sellingPoints: readonly string[]
  pains: readonly string[]
  scenes: readonly string[]
  facts: readonly string[]
  memoryReady: boolean
}

export const WECHAT_DEMO_PRODUCTS: readonly WechatDemoProduct[] = [
  {
    id: 'wx-product-pomelo',
    name: 'AI超级助理',
    positioning: '把本人经历和业务资料，变成一台越用越像自己的本地 AI 助理。',
    audience: '企业老板、创业者、个人 IP 创作者和业务负责人',
    sellingPoints: ['本地部署，一台电脑一套', '个人经历、产品资料、过往作品当底稿', '按改稿和反馈持续更新写作要求'],
    pains: ['每次写内容都要把业务重讲一遍', '用过通用 AI 工具，但写出来不像自己'],
    scenes: ['朋友圈', '短视频口播', '公众号 / 小红书'],
    facts: ['价格 29,800 元/套，一台电脑一套，可远程或上门部署', '模型调用费由客户自行承担，上门交通住宿另计', '当前聚焦内容创作，客户经营、销售跟进、经营分析为后续规划'],
    memoryReady: true,
  },
  {
    id: 'wx-product-peach',
    name: 'AI超级助理 · 企业版（缺资料示例）',
    positioning: '面向客户经营、销售跟进的后续规划。',
    audience: '有客户经营、销售跟进需求的企业',
    sellingPoints: ['后续规划示例'],
    pains: ['资料待补充'],
    scenes: ['周末小聚'],
    facts: ['产品资料尚待核对'],
    memoryReady: false,
  },
]

export const WECHAT_DEFAULT_PRODUCT_ID = WECHAT_DEMO_PRODUCTS[0].id

export function wechatProductById(id: string | undefined | null): WechatDemoProduct {
  return WECHAT_DEMO_PRODUCTS.find((item) => item.id === id) ?? WECHAT_DEMO_PRODUCTS[0]
}

export const WECHAT_DEMO_PERSONA = {
  id: 'wx-persona-chenzhixing',
  name: '陈知行',
  account: '小团队增长手记',
  tone: '克制、具体，先给判断再讲做法',
}

export const WECHAT_QUICK_SKILL = {
  id: 'wechat-article-workflow',
  name: 'wechat-article-workflow',
  tag: '内置 · 快速模式',
  description: '先读取当前作者、样文与产品记忆；没有输入时自动从记忆取题；成稿后交 gzh-design 排版',
}

export interface WechatLayoutSkill {
  name: string
  builtin: boolean
  fileName?: string
  uploadedAt?: string
  content?: string
}

export const WECHAT_SKILL_BUILTIN: WechatLayoutSkill = {
  name: 'gzh-design',
  builtin: true,
  fileName: 'gzh-design（本机内置示例）',
}

/** “上传 Skill 文件”在 UI 参考中只登记这一份固定虚构样例，不读取磁盘。 */
export const WECHAT_SKILL_CUSTOM_SAMPLE: WechatLayoutSkill = {
  name: 'brand-serif（示例 Skill）',
  builtin: false,
  fileName: 'brand-serif.md',
  uploadedAt: '示例时间',
  content: '示例排版 Skill：数字标题、短段落、重点句加粗，具体样式仍由 gzh-design 三套主题演示。',
}

export const WECHAT_QUICK_PLACEHOLDER =
  '这篇公众号想写什么？写下一个观点、一个客户故事或一份资料要点，也可以直接上传资料。'

export const WECHAT_QUICK_IDEAS: readonly string[] = [
  '为什么小团队的选题会，总是开成进度汇报？',
  '把客户的一句抱怨，变成一篇真正有用的文章',
  '工作流里加工具之前，先算清这三笔账',
  '一篇文章讲清：我们的产品到底解决什么问题',
]

export function pickWechatIdea(round: number): string {
  const index = ((Math.trunc(round) % WECHAT_QUICK_IDEAS.length) + WECHAT_QUICK_IDEAS.length) % WECHAT_QUICK_IDEAS.length
  return WECHAT_QUICK_IDEAS[index]
}

export interface WechatMaterialItem {
  id: string
  label: string
  content?: string
}

export const WECHAT_QUICK_SAMPLE_MATERIALS: readonly WechatMaterialItem[] = [
  { id: 'wx-mat-1', label: '客户访谈纪要.md', content: '受访者提到：每次开会都在重复讨论选题标准，缺一份大家都能看到的依据。' },
  { id: 'wx-mat-2', label: '产品口径核对.txt', content: '本地部署，一台电脑一套，29,800 元/套；当前聚焦内容创作；所有表述以产品档案为准，不承诺增长、降本、省人、成交。' },
]

/* ------------------------------------------------------------------ */
/* 快捷创作：内容框架、排版主题、草稿与结构化排版数据                   */
/* ------------------------------------------------------------------ */

export interface WechatFramework {
  id: 'opinion' | 'howto' | 'case' | 'list' | 'story' | 'product'
  name: string
  suitableFor: string
  sections: readonly string[]
}

export const WECHAT_FRAMEWORKS: readonly WechatFramework[] = [
  {
    id: 'opinion',
    name: '观点深度文',
    suitableFor: '对行业现象或客户问题有明确判断，想立住观点时',
    sections: ['现象', '原因', '我的判断', '怎么做', '写在最后'],
  },
  {
    id: 'howto',
    name: '干货教程文',
    suitableFor: '把一个方法、一套流程讲清楚，让读者照着做时',
    sections: ['你是不是也遇到', '具体怎么做', '容易踩的坑', '写在最后'],
  },
  {
    id: 'case',
    name: '案例复盘文',
    suitableFor: '有客户故事或自己的真实经历，可以复盘过程时',
    sections: ['事情是这样的', '原来卡在哪', '换了什么做法', '结果和变化', '一句话总结'],
  },
  {
    id: 'list',
    name: '清单盘点文',
    suitableFor: '有 3–5 个并列要点想一次讲明白时',
    sections: ['开头说明', '要点一', '要点二', '要点三', '写在最后'],
  },
  {
    id: 'story',
    name: '随笔手记文',
    suitableFor: '想记录一个场景、一段经历和感受时',
    sections: ['一个场景', '那一次的经历', '想明白的一件事', '写在最后'],
  },
  {
    id: 'product',
    name: '产品解读文',
    suitableFor: '把产品是什么、解决什么、适合谁讲清楚时',
    sections: ['它是什么', '它能解决什么', '适合谁', '怎么开始', '写在最后'],
  },
]

export function wechatFrameworkById(id: string | undefined | null): WechatFramework | null {
  if (!id) return null
  return WECHAT_FRAMEWORKS.find((item) => item.id === id) ?? null
}

export function wechatFrameworkStructureText(framework: WechatFramework): string {
  return framework.sections.map((section, index) => `${String(index + 1).padStart(2, '0')} ${section}`).join(' → ')
}

export interface WechatDesignTheme {
  id: WechatThemeId
  name: string
  swatch: string
  desc: string
}

export const WECHAT_DESIGN_THEMES: readonly WechatDesignTheme[] = [
  { id: 'graphite-minimal', name: '石墨极简', swatch: '#52525B', desc: '石墨灰 + 纯白 + 细线留白，适合科技评论、专业观点、高端品牌' },
  { id: 'olive-journal', name: '橄榄手记', swatch: '#ed7b2f', desc: '米白纸感 + 橄榄灰 + 橙色点睛，适合深度评测、案例复盘、系统说明' },
  { id: 'red-white', name: '红白色系', swatch: '#DC2626', desc: '正红点睛 + 淡粉下划线，适合观点、深度分析、盘点、教程' },
]

export function wechatThemeById(id: string | undefined | null): WechatDesignTheme {
  return WECHAT_DESIGN_THEMES.find((item) => item.id === id) ?? WECHAT_DESIGN_THEMES[2]
}

export interface WechatQuickDraft {
  title: string
  markdown: string
  frameworkName: string
  generator: WechatDraftGenerator
  createdAt: string
}

/** 固定示例时间，保证纯函数与快照可重复（不读取系统时钟）。 */
const SAMPLE_TIME = '2026-01-01T00:00:00.000Z'

const FRAMEWORK_TITLE: Record<string, string> = {
  opinion: '一篇讲清楚我们的判断',
  howto: '一份能照着做的实用方法',
  case: '一次真实的案例复盘',
  list: '先把这几件事做好',
  story: '写在路上的一份手记',
  product: '一篇讲清楚它是什么',
}

function cleanTopic(raw: string | undefined): string {
  const firstLine = (raw ?? '').trim().split('\n')[0]?.trim() ?? ''
  if (!firstLine || firstLine.length > 24) return ''
  if (/[「」]|写一条|朋友圈|口播|视频|脚本/.test(firstLine)) return ''
  return firstLine
}

function buildDraftMarkdown(options: {
  productId?: string
  frameworkId?: string
  topic?: string
  generator: WechatDraftGenerator
}): WechatQuickDraft {
  const product = wechatProductById(options.productId)
  const framework = wechatFrameworkById(options.frameworkId)
  const [s0 = product.positioning, s1 = s0, s2 = s1] = product.sellingPoints
  const pain = product.pains[0] ?? '每次都要从零讲清楚自己在做什么'
  const scene = product.scenes[0] ?? pain
  const who = product.audience || '想把业务和内容理顺的人'
  const topic = cleanTopic(options.topic)
  const title =
    topic ||
    (framework
      ? `关于${product.name}：${FRAMEWORK_TITLE[framework.id] ?? framework.name}`
      : `关于 ${product.name}，想和你聊清楚这几件事`)
  const positioning = product.positioning
  const extraNote =
    options.generator === 'skill'
      ? '\n\n以上为本地示例成稿，正式发布前请按真实产品资料核对事实、口径与图片素材。'
      : ''
  const quote = `> ${positioning}`

  if (!framework) {
    const markdown = `# ${title}

${quote}

## 先说一个常见的处境

${pain}。这不是某一个人才有的问题，而是很多${who}都在反复经历的状态。

## 我的看法

**${s0}**。${s1 && s1 !== s0 ? `另外一点同样重要：${s1}。` : ''}

## 具体怎么做

${[s0, s1, s2].filter(Boolean).map((line, index) => `${index + 1}. ${line}`).join('\n')}

## 写在最后

${positioning}。如果你也正在面对「${scene}」，欢迎来找我聊聊。${extraNote}`
    return { title, markdown, frameworkName: '', generator: options.generator, createdAt: SAMPLE_TIME }
  }

  const second = (extra: string) =>
    s1 && s1 !== s0 ? `**${s1}**。${extra}` : `**${s0}**。${extra}`
  const boldPrefix = options.generator === 'skill' ? '**' : ''
  const boldSuffix = options.generator === 'skill' ? '**' : ''
  const selling = product.sellingPoints
  const sectionBody: Record<WechatFramework['id'], { heading: string; lines: string[] }[]> = {
    opinion: [
      { heading: '现象', lines: [`${pain}——这是最近被问到最多的一个问题。`, `很多${who}都有同样的感受：${scene}。`] },
      { heading: '原因', lines: ['为什么会这样？说到底，是没有把这些事变成一套可复用的流程。', '每次都从零开始，看起来是在认真，其实是在反复消耗自己。'] },
      { heading: '我的判断', lines: [`${boldPrefix}${positioning}${boldSuffix}`, second('真正拉开差距的，不是更多的工具，而是把自己的业务和说法沉淀下来。')] },
      { heading: '怎么做', lines: [selling.slice(0, 3).map((line, index) => `${index + 1}. ${line}`).join('\n')] },
      { heading: '写在最后', lines: [`${positioning}`, `如果你也在面对「${scene}」，欢迎来找我聊聊。`] },
    ],
    howto: [
      { heading: '你是不是也遇到', lines: [`${pain}`, product.scenes[1] ? `比如：${product.scenes[1]}。` : `这种情况在${who}身上特别常见。`] },
      { heading: '具体怎么做', lines: [selling.slice(0, 3).map((line, index) => `${index + 1}. ${line}`).join('\n'), '先把第一步做扎实，再考虑要不要加工具、加流程。'] },
      { heading: '容易踩的坑', lines: ['坑一：一上来就追求一步到位，结果哪一步都没落地。', '坑二：只学方法不结合自己的业务，最后变成照搬模板。'] },
      { heading: '写在最后', lines: [`**${positioning}**`, '想了解具体怎么用在自己的业务里，可以来找我聊聊。'] },
    ],
    case: [
      { heading: '事情是这样的', lines: [`前段时间遇到一位${who}，他跟我说：${pain}。`] },
      { heading: '原来卡在哪', lines: [`不是不努力，而是每次都在重复做同一件消耗人的事：${scene}。`] },
      { heading: '换了什么做法', lines: ['后来我们把这件事拆开来看：', selling.slice(0, 3).map((line, index) => `${index + 1}. ${line}`).join('\n')] },
      { heading: '结果和变化', lines: [`变化不是一天发生的，但能明显感觉到：**${s0}**带来的不只是省时间，而是整个人做事更有章法。`] },
      { heading: '一句话总结', lines: [`**${positioning}**`] },
    ],
    list: [
      { heading: '开头说明', lines: [`围绕「${pain}」，分享 ${Math.max(1, selling.length)} 个我觉得最值得先做好的点：`] },
      { heading: '要点一', lines: [`**${s0}**`, '先把这一点做好，很多后面的问题会自然少一半。'] },
      { heading: '要点二', lines: [`**${s1}**`, '这一点的价值在于：它让每一次产出都能留下可复用的东西。'] },
      { heading: '要点三', lines: [`**${s2}**`, '越是基础的环节，越值得一次性做对。'] },
      { heading: '写在最后', lines: [`${positioning}`, `如果你也正在面对「${scene}」，欢迎来找我聊聊。`] },
    ],
    story: [
      { heading: '一个场景', lines: [`${scene}。`, `如果你也是${who}，大概会懂那种感觉。`] },
      { heading: '那一次的经历', lines: [`那天听到一句：${pain}。`, '我忽然意识到，自己以前也一直在用同样的方式消耗时间。'] },
      { heading: '想明白的一件事', lines: [`**${s0}**。`, '不是要把事情做得更复杂，而是要把真正重要的部分留下来。'] },
      { heading: '写在最后', lines: [`${positioning}`, '愿我们都能把时间花在真正重要的事情上。'] },
    ],
    product: [
      { heading: '它是什么', lines: [`**${positioning}**`] },
      { heading: '它能解决什么', lines: [`如果${pain}也是你的日常，那么它想解决的就包括：`, selling.slice(0, 3).map((line, index) => `${index + 1}. ${line}`).join('\n')] },
      { heading: '适合谁', lines: [product.audience ? `- ${product.audience}` : `- ${who}`] },
      { heading: '怎么开始', lines: [product.facts.map((line) => `- ${line}`).join('\n') || '- 从第一步开始，把自己的业务和说法沉淀下来。', '想了解怎么用在自己的业务里，可以来找我聊聊。'] },
      { heading: '写在最后', lines: [`${positioning}`] },
    ],
  }

  const body = sectionBody[framework.id]
  const markdown = `# ${title}

${quote}

${body.map((section) => `## ${section.heading}\n\n${section.lines.join('\n\n')}`).join('\n\n')}${extraNote}`
  return { title, markdown, frameworkName: framework.name, generator: options.generator, createdAt: SAMPLE_TIME }
}

/** 本地草稿示例：沿用原版规则骨架，仅作排版预览（generator = local-draft）。 */
export function buildWechatLocalDraft(
  options: { productId?: string; frameworkId?: string; topic?: string } = {},
): WechatQuickDraft {
  return buildDraftMarkdown({ ...options, generator: 'local-draft' })
}

/** 快速模式成稿示例：走 Skill 形态的示例文案（generator = skill），实际仍为本地虚构样例。 */
export function buildWechatSkillDraft(
  options: { productId?: string; frameworkId?: string; topic?: string } = {},
): WechatQuickDraft {
  return buildDraftMarkdown({ ...options, generator: 'skill' })
}

/* ------------------------------------------------------------------ */
/* Markdown -> 结构化排版预览（不生成 HTML 字符串，交给 React 渲染）    */
/* ------------------------------------------------------------------ */

export interface WechatInlineSegment {
  text: string
  bold: boolean
}

/** 只拆分 **加粗** 与 `等宽` 标记；其余字符（含尖括号、脚本字样）原样作为纯文本。 */
export function splitWechatInline(text: string): WechatInlineSegment[] {
  const normalized = text.replace(/`([^`]+)`/g, '$1')
  const parts = normalized.split(/(\*\*[^*]+\*\*)/g).filter((part) => part.length > 0)
  return parts.map((part) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(part)
    return bold ? { text: bold[1], bold: true } : { text: part, bold: false }
  })
}

export type WechatLayoutBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'hr' }

/** 解析 Markdown 标题、段落、引用、列表与分隔线；不识别原始 HTML。 */
export function parseWechatMarkdown(markdown: string): WechatLayoutBlock[] {
  const blocks: WechatLayoutBlock[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null
  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', text: paragraph.join('\n') })
      paragraph = []
    }
  }
  const flushList = () => {
    if (list && list.items.length) blocks.push({ type: 'list', ordered: list.ordered, items: list.items })
    list = null
  }
  const flush = () => {
    flushParagraph()
    flushList()
  }
  for (const rawLine of markdown.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim()
    if (!line) {
      flush()
      continue
    }
    if (/^```/.test(line)) {
      flush()
      continue
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line)
    if (heading) {
      flush()
      blocks.push({ type: 'heading', level: heading[1].length as 1 | 2 | 3, text: heading[2].trim() })
      continue
    }
    if (/^(?:---+|\*\*\*+)$/.test(line)) {
      flush()
      blocks.push({ type: 'hr' })
      continue
    }
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      flush()
      blocks.push({ type: 'quote', text: quote[1].trim() })
      continue
    }
    const bullet = /^[-*+]\s+(.+)$/.exec(line)
    if (bullet) {
      flushParagraph()
      if (!list || list.ordered) {
        flushList()
        list = { ordered: false, items: [] }
      }
      list.items.push(bullet[1].trim())
      continue
    }
    const ordered = /^\d+[.)]\s+(.+)$/.exec(line)
    if (ordered) {
      flushParagraph()
      if (!list || !list.ordered) {
        flushList()
        list = { ordered: true, items: [] }
      }
      list.items.push(ordered[1].trim())
      continue
    }
    flushList()
    paragraph.push(line)
  }
  flush()
  return blocks
}

/** 把示例 Markdown 投影为用于贴图小报预览的安全纯文本（不含 #、>、** 等标记）。 */
export function wechatPlainText(markdown: string): string {
  return parseWechatMarkdown(markdown)
    .filter((block) => block.type !== 'hr')
    .map((block) => {
      if (block.type === 'heading') return stripBold(block.text)
      if (block.type === 'paragraph' || block.type === 'quote') return stripBold(block.text)
      return block.items
        .map((item, index) => `${block.ordered ? `${index + 1}.` : '·'} ${stripBold(item)}`)
        .join('\n')
    })
    .join('\n\n')
}

export interface WechatLayoutPreview {
  title: string
  subtitle: string
  themeId: WechatThemeId
  themeName: string
  blocks: WechatLayoutBlock[]
  sectionCount: number
  markedCount: number
  authorName?: string
}

function stripBold(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1').trim()
}

function countBoldPhrases(text: string): number {
  return text.match(/\*\*[^*]+\*\*/g)?.length ?? 0
}

/** 按主题生成结构化“公众号排版”数据（标题、导语、正文块、章数与加粗强调数）。 */
export function layoutWechatArticle(
  markdown: string,
  themeId: string,
  authorName?: string,
): WechatLayoutPreview {
  const theme = wechatThemeById(themeId)
  const blocks = parseWechatMarkdown(markdown)
  const h1Index = blocks.findIndex((block) => block.type === 'heading' && block.level === 1)
  const h1 = h1Index >= 0 ? blocks[h1Index] : null
  const title = h1 && h1.type === 'heading' ? stripBold(h1.text) : '未命名文章'
  const quoteIndex = blocks.findIndex((block) => block.type === 'quote')
  const intro = quoteIndex >= 0 ? blocks[quoteIndex] : null
  const subtitle = intro && intro.type === 'quote' ? stripBold(intro.text) : ''
  const body = blocks.filter((_, index) => index !== h1Index && index !== quoteIndex)
  let sectionCount = 0
  let markedCount = 0
  for (const block of body) {
    if (block.type === 'heading' && block.level === 2) sectionCount += 1
    if (block.type === 'paragraph' || block.type === 'quote') markedCount += countBoldPhrases(block.text)
    if (block.type === 'list') {
      for (const item of block.items) markedCount += countBoldPhrases(item)
    }
  }
  return {
    title,
    subtitle,
    themeId: theme.id,
    themeName: theme.name,
    blocks: body,
    sectionCount,
    markedCount,
    authorName: authorName?.trim() || undefined,
  }
}

export interface WechatLayoutValidation {
  valid: boolean
  errors: string[]
  warnings: string[]
}

/**
 * 对应 gzh-design 的核心安全规则，只校验结构化排版数据：
 * 不允许脚本/样式/内联事件/危险协议出现在任何文字中；空标题或空正文给出警告。
 * 它不构建 HTML，因此也不存在可执行标记被拼进页面的路径。
 */
export function validateWechatLayout(layout: WechatLayoutPreview): WechatLayoutValidation {
  const errors: string[] = []
  const warnings: string[] = []
  const allText = [
    layout.title,
    layout.subtitle,
    ...layout.blocks.flatMap((block) => {
      if (block.type === 'list') return block.items
      if (block.type === 'hr') return []
      return [block.text]
    }),
  ].join('\n')
  if (/<\s*\/?\s*(script|style|iframe|object|embed)\b/i.test(allText)) {
    errors.push('正文包含禁用标签（script / style / iframe 等）')
  }
  if (/\son[a-z]+\s*=/i.test(allText)) errors.push('正文包含内联事件属性')
  if (/javascript\s*:/i.test(allText)) errors.push('正文包含危险链接协议')
  if (!layout.title.trim() || layout.title === '未命名文章') warnings.push('缺少 H1 文章标题')
  if (layout.blocks.length === 0) warnings.push('正文为空')
  if (layout.themeId !== 'graphite-minimal' && layout.themeId !== 'olive-journal' && layout.themeId !== 'red-white') {
    errors.push('未知排版主题')
  }
  return { valid: errors.length === 0, errors, warnings }
}

export function wechatLayoutSummary(layout: WechatLayoutPreview): string {
  const check = validateWechatLayout(layout)
  if (check.valid) {
    return `排版校验通过：无禁用样式，${layout.sectionCount} 个章节，${layout.markedCount} 处重点已按「${layout.themeName}」主题标记`
  }
  return `排版校验未通过：${check.errors.join('；')}`
}

/* ------------------------------------------------------------------ */
/* 本地示例画面（CSS 渐变占位，与小红书页共用同一套虚构产品世界观）     */
/* ------------------------------------------------------------------ */

export interface WechatArtwork {
  id: string
  label: string
  tone: 'coral' | 'sage' | 'amber' | 'cream' | 'rose' | 'sky' | 'mint'
  caption: string
}

export const WECHAT_ARTWORKS: readonly WechatArtwork[] = [
  { id: 'wx-art-desk', label: '书桌一角', tone: 'coral', caption: '窗边书桌 · 自然光线' },
  { id: 'wx-art-notebook', label: '会议笔记', tone: 'cream', caption: '摊开的笔记 · 手写批注' },
  { id: 'wx-art-table', label: '选题看板', tone: 'sage', caption: '便签与看板 · 团队协作' },
  { id: 'wx-art-drink', label: '电脑屏幕', tone: 'amber', caption: '工作台界面 · 屏幕特写' },
  { id: 'wx-art-window', label: '窗边留白', tone: 'sky', caption: '窗边 · 干净留白' },
  { id: 'wx-art-team', label: '围桌讨论', tone: 'mint', caption: '三人小会 · 俯拍桌面' },
  { id: 'wx-art-evening', label: '傍晚收工', tone: 'rose', caption: '落日余温 · 合上电脑' },
  { id: 'wx-art-plant', label: '窗边绿植', tone: 'sage', caption: '绿植与自然光' },
  { id: 'wx-art-ledger', label: '复盘记录', tone: 'cream', caption: '表格与批注 · 周五复盘' },
]

export function wechatArtworkById(id: string): WechatArtwork {
  return WECHAT_ARTWORKS.find((item) => item.id === id) ?? WECHAT_ARTWORKS[0]
}

export function wechatImageIds(count: number, offset = 0): string[] {
  const total = Math.max(1, Math.min(9, Math.trunc(count)))
  const start = ((offset % WECHAT_ARTWORKS.length) + WECHAT_ARTWORKS.length) % WECHAT_ARTWORKS.length
  return Array.from({ length: total }, (_, index) => WECHAT_ARTWORKS[(start + index) % WECHAT_ARTWORKS.length].id)
}

/* ------------------------------------------------------------------ */
/* 灵感创作：输入模型、切入点、改写示例、示例成稿                       */
/* ------------------------------------------------------------------ */

export interface WechatBrief {
  topic: string
  audience: string
  expressionStyle: WechatExpressionStyle
  length: WechatLength
  imageCount: number
  voiceTone: WechatVoiceTone
  creativeRequirements: string
  referenceText: string
  themeId: WechatThemeId
  articleTemplate: 'clean' | 'editorial' | 'friendly'
  hardCheck: boolean
  autoTags: boolean
}

export function createDefaultWechatBrief(): WechatBrief {
  return {
    topic: '',
    audience: '',
    expressionStyle: 'dry_goods',
    length: 'standard',
    imageCount: 3,
    voiceTone: 'professional',
    creativeRequirements: '',
    referenceText: '',
    themeId: 'red-white',
    articleTemplate: 'clean',
    hardCheck: true,
    autoTags: true,
  }
}

export const WECHAT_SAMPLE_TOPIC = '让团队选题更有条理'
export const WECHAT_SAMPLE_AUDIENCE = '小团队的内容负责人'
export const WECHAT_SAMPLE_MATERIAL = '先记录受众问题，再整理候选选题，最后按实际反馈复盘。'

export const WECHAT_EXPRESSION_OPTIONS: readonly { value: WechatExpressionStyle; label: string; description: string }[] = [
  { value: 'dry_goods', label: '干货清单', description: '步骤清晰 · 高收藏' },
  { value: 'seeding', label: '真诚种草', description: '痛点直击 · 高转化' },
  { value: 'story', label: '故事心路', description: '反差起伏 · 高共鸣' },
  { value: 'review', label: '深度测评', description: '多维对比 · 避坑指南' },
]

export const WECHAT_LENGTH_OPTIONS: readonly { value: WechatLength; label: string }[] = [
  { value: 'short', label: '简短' },
  { value: 'standard', label: '标准' },
  { value: 'long', label: '长文' },
]

export const WECHAT_VOICE_OPTIONS: readonly { value: WechatVoiceTone; label: string }[] = [
  { value: 'bestie', label: '闺蜜亲切' },
  { value: 'professional', label: '专业严谨' },
  { value: 'humorous', label: '幽默风趣' },
]

export const WECHAT_ARTICLE_TEMPLATES: readonly { value: 'clean' | 'editorial' | 'friendly'; label: string }[] = [
  { value: 'clean', label: '简约商务' },
  { value: 'editorial', label: '人文排版' },
  { value: 'friendly', label: '亲切明快' },
]

export function clampWechatImageCount(value: number): number {
  if (!Number.isFinite(value)) return 3
  return Math.max(1, Math.min(9, Math.trunc(value)))
}

export interface WechatAngle {
  id: string
  title: string
  desc: string
  hook: string
}

export function buildWechatAngles(topic: string): WechatAngle[] {
  const subject = topic.trim() || WECHAT_SAMPLE_TOPIC
  return [
    {
      id: 'wx-angle-opinion',
      title: `先把判断说清楚：${subject}真正难的不是工具`,
      desc: '从团队反复踩同一个坑的现象切入，先给观点，再拆原因与做法。',
      hook: '很多团队以为自己在缺工具，其实缺的是一个大家都愿意打开的依据。',
    },
    {
      id: 'wx-angle-case',
      title: `一次真实复盘：${subject}前后，会开得更短了吗？`,
      desc: '用访谈里的具体片段讲过程变化，保留边界，不夸大结果。',
      hook: '同一个选题会，从 50 分钟缩到 25 分钟，不是因为我们更会开会，而是提前把判断标准写了下来。',
    },
    {
      id: 'wx-angle-howto',
      title: `一份能照着做的清单：${subject}的 4 个动作`,
      desc: '把方法拆成可以立刻执行的步骤，每一步说明适用条件和常见误区。',
      hook: '不需要先买新工具：先记录真实问题，再把候选主题放进同一个表格，最后给复盘留一个固定时间。',
    },
  ]
}

export interface WechatRewriteStyle {
  id: 'pain_leads' | 'contrarian_traffic' | 'pitfall_persona' | 'trust_persona' | 'tutorial_growth'
  label: string
  description: string
}

export const WECHAT_REWRITE_STYLES: readonly WechatRewriteStyle[] = [
  { id: 'pain_leads', label: '痛点切入', description: '先讲清读者正在经历的卡点' },
  { id: 'contrarian_traffic', label: '反常识观点', description: '用不同判断建立记忆点' },
  { id: 'pitfall_persona', label: '避坑复盘', description: '用踩过的坑建立信任' },
  { id: 'trust_persona', label: '专业人设', description: '结构化拆解，强调依据与边界' },
  { id: 'tutorial_growth', label: '教程成长', description: '步骤明确，方便照着执行' },
]

export const WECHAT_REWRITE_LENGTHS: readonly { value: 'refined' | 'balanced' | 'original' | 'expanded'; label: string }[] = [
  { value: 'refined', label: '精炼' },
  { value: 'balanced', label: '平衡' },
  { value: 'original', label: '保持原长' },
  { value: 'expanded', label: '扩写' },
]

export interface WechatRewriteSample {
  styleId: WechatRewriteStyle['id']
  styleLabel: string
  titles: string[]
  original: { title: string; body: string }
  rewritten: { title: string; body: string }
}

export function buildWechatRewriteSample(
  title: string,
  content: string,
  styleId: WechatRewriteStyle['id'] = 'pain_leads',
): WechatRewriteSample {
  const style = WECHAT_REWRITE_STYLES.find((item) => item.id === styleId) ?? WECHAT_REWRITE_STYLES[0]
  const subject = (title.trim() || WECHAT_SAMPLE_TOPIC).slice(0, 24)
  const originalBody = content.trim() || '先把受众问题写下来，再整理候选选题，最后按真实反馈复盘。'
  return {
    styleId: style.id,
    styleLabel: style.label,
    titles: [
      `为什么你的${subject}总是落不了地？`,
      `别再堆工具了：${subject}，先做好这一个动作`,
      `一篇讲清${subject}：从现象到可执行清单`,
      `我们复盘了 3 次后，决定把${subject}改成一个周习惯`,
      `${subject}：写给内容负责人的避坑笔记`,
    ],
    original: { title: title.trim() || '改写前的标题', body: originalBody },
    rewritten: {
      title: `为什么你的${subject}总是落不了地？`,
      body: [
        originalBody,
        '',
        `按照「${style.label}」的示例改写：先给出一个具体现象与判断，再用真实工作过程拆解原因，最后列出可执行动作和适用边界。`,
        '',
        '这里展示的是本地固定示例，不会把你的文字发送给任何服务。',
      ].join('\n'),
    },
  }
}

export interface WechatAdvancedDraft {
  title: string
  content: string
  tags: string[]
  images: string[]
  summary: string
}

/** 按灵感输入拼出本地示例文章/贴图小报（纯函数；variant 用于切换不同示例版本）。 */
export function buildWechatAdvancedDraft(input: {
  brief: WechatBrief
  contentMode: WechatContentMode
  variant?: number
}): WechatAdvancedDraft {
  const { brief, contentMode } = input
  const variant = Math.abs(Math.trunc(input.variant ?? 0))
  const topic = brief.topic.trim() || WECHAT_SAMPLE_TOPIC
  const audience = brief.audience.trim() || WECHAT_SAMPLE_AUDIENCE
  const shortTopic = topic.length > 22 ? `${topic.slice(0, 22)}…` : topic
  const imageIds = wechatImageIds(brief.imageCount, variant + 2)
  const reference = brief.referenceText.trim() || WECHAT_SAMPLE_MATERIAL
  const requirement = brief.creativeRequirements.trim()
  if (contentMode === 'image_text') {
    const titles = [
      `一张小报讲清：${shortTopic}，先做这 3 件事`,
      `${audience}的周报小贴士｜${shortTopic}`,
      `别急着加工具：${shortTopic}的三个小动作`,
    ]
    const content = [
      `**先说结论**：把「${shortTopic}」变成一个每周会打开的小习惯，比再收藏十套模板更有用。`,
      '',
      '**动作一 · 记下真实问题**',
      '只记受众原话和具体场景，不急着给结论。',
      '',
      '**动作二 · 放进同一个入口**',
      '候选主题、判断依据和负责人放在同一张表里，减少来回找。',
      '',
      `**动作三 · 留固定复盘时间**`,
      requirement || '每周留 20 分钟看反馈，删掉没人再打开的记录。',
      '',
      `参考样例：${reference}`,
      '',
      brief.hardCheck ? '发布前请核对事实与产品口径，不使用绝对化承诺。' : '发布前请自行核对事实。',
      '',
      '（本地虚构示例，仅用于 UI 预览。）',
    ].join('\n')
    return {
      title: titles[variant % titles.length],
      content,
      tags: brief.autoTags ? ['#小团队管理', '#内容运营', '#工作小报'] : [],
      images: imageIds.slice(0, 1),
      summary: `写给${audience}的一张示例小报，主题是「${shortTopic}」。`,
    }
  }
  const titles = [
    `把「${shortTopic}」变成团队习惯：写给${audience}的 4 步`,
    `${shortTopic}：从收集问题到复盘，一份小团队工作法`,
    `为什么你的${shortTopic}总是落不了地？先改这 3 处`,
  ]
  const content = [
    `> ${reference}`,
    '',
    '## 一、先说一个常见处境',
    `${audience}大概都经历过：问题收集了一堆，候选主题也记了不少，真到要开会决定时，还是各自凭感觉。`,
    '',
    `这并不说明大家不认真，而是「${shortTopic}」还停留在零散记录，没有变成**一个人人愿意打开的入口**。`,
    '',
    '## 二、原因不在工具，而在判断标准',
    `很多团队急着找新工具，却很少先把**判断标准**写下来：什么问题值得记录、什么主题先做、做完以后拿什么复盘。`,
    '',
    `> 先把判断写清楚，工具才有落点。——${WECHAT_DEMO_PERSONA.account}`,
    '',
    '## 三、可以照着做的四个动作',
    '1. **只保留一个入口**：真实问题、候选主题、已验证表达放进同一张表。',
    '2. **每条只写一句判断**：先说为什么值得做，再补资料。',
    '3. **给复盘留固定时间**：每周一次，只删改，不推倒重来。',
    '4. **把口径写进记录**：发布前逐项核对事实与产品信息。',
    '',
    '## 四、适用边界与下一步',
    '需要强合规审核或跨团队高频协作的场景，请先核对流程与口径，再决定是否直接套用。',
    requirement || '先从一个会真正打开的小动作开始，再决定要不要加工具。',
    '',
    '（本段为本地虚构示例成稿，仅用于 UI 预览；请用真实业务资料替换后再核对事实。）',
  ].join('\n')
  return {
    title: titles[variant % titles.length],
    content,
    tags: brief.autoTags ? ['#内容运营', '#小团队管理', '#工作方法'] : [],
    images: imageIds,
    summary: `围绕「${shortTopic}」写给${audience}的示例长文。`,
  }
}

export function buildWechatAdvancedSample(contentMode: WechatContentMode): WechatAdvancedDraft {
  return buildWechatAdvancedDraft({
    brief: {
      ...createDefaultWechatBrief(),
      topic: WECHAT_SAMPLE_TOPIC,
      audience: WECHAT_SAMPLE_AUDIENCE,
      referenceText: WECHAT_SAMPLE_MATERIAL,
    },
    contentMode,
  })
}

/* ------------------------------------------------------------------ */
/* 爆款复刻向导：样例文章、模板、调整项、大纲与生成结果                 */
/* ------------------------------------------------------------------ */

export type WechatWizardStep = 'search' | 'benchmark' | 'template' | 'custom' | 'outline' | 'generating'
export type WechatCreationOrigin = 'benchmark_clone' | 'topic_ideation'

export const WECHAT_WIZARD_STEPS: readonly { key: WechatWizardStep; label: string; hint: string }[] = [
  { key: 'search', label: '创作起点', hint: '选一篇对标爆款，或用主题灵感开始' },
  { key: 'benchmark', label: '选择爆款', hint: '选定对标长文；主题灵感则挑选切入点' },
  { key: 'template', label: '选择模板', hint: '挑一套头图与内页版式' },
  { key: 'custom', label: '其他调整', hint: '按需定制字数、画质与内容要求' },
  { key: 'outline', label: '内容规划', hint: '核对或修改示例大纲' },
  { key: 'generating', label: 'AI生成', hint: '示例成稿完成后可一键进入创作画布' },
]

export function wechatWizardStepLabel(step: WechatWizardStep, origin: WechatCreationOrigin): string {
  if (step === 'benchmark' && origin === 'topic_ideation') return '策划切入点'
  return WECHAT_WIZARD_STEPS.find((item) => item.key === step)?.label ?? step
}

export interface WechatBenchmark {
  id: string
  title: string
  author: string
  reads: string
  likes: string
  tag: string
  tone: WechatArtwork['tone']
  excerpt: string
}

export const WECHAT_BENCHMARKS: readonly WechatBenchmark[] = [
  {
    id: 'wx-benchmark-meeting',
    title: '小团队如何把周会缩短一半：一份可照做的议程模板',
    author: '知行工作笔记',
    reads: '3.2w',
    likes: '1,286',
    tag: '对标样本 · 管理方法',
    tone: 'cream',
    excerpt: '先同步决定事项，再讨论分歧，最后只留明确负责人和时间点的待办。',
  },
  {
    id: 'wx-benchmark-library',
    title: '为什么你的选题库越建越乱：先砍掉这 3 类记录',
    author: '慢半拍编辑室',
    reads: '2.6w',
    likes: '942',
    tag: '对标样本 · 内容运营',
    tone: 'sage',
    excerpt: '没有判断标准的记录只会越堆越多，先删掉重复、无场景、无负责人的条目。',
  },
  {
    id: 'wx-benchmark-tool',
    title: '工作流里加工具之前，先算清这三笔账',
    author: '陈知行的增长手记',
    reads: '1.9w',
    likes: '768',
    tag: '对标样本 · 工具观',
    tone: 'amber',
    excerpt: '时间账、口径账、交接账。工具不是答案，能稳定复用的流程才是。',
  },
]

export function wechatBenchmarkById(id: string | undefined | null): WechatBenchmark | null {
  if (!id) return null
  return WECHAT_BENCHMARKS.find((item) => item.id === id) ?? null
}

export const WECHAT_TOPIC_STYLES: readonly { id: string; label: string }[] = [
  { id: 'dry_goods', label: '干货清单' },
  { id: 'seeding', label: '真诚种草' },
  { id: 'story', label: '故事心路' },
  { id: 'review', label: '深度测评' },
]

export interface WechatCoverTemplate {
  id: string
  name: string
  tagLabel: string
  description: string
  ratio: string
  tone: WechatArtwork['tone']
  badge?: string
}

export const WECHAT_COVER_TEMPLATES: readonly WechatCoverTemplate[] = [
  {
    id: 'clean-no-cover',
    name: '不生成封面',
    tagLabel: '纯内页',
    description: '仅生成内页配图与文案，适合已有头图的账号',
    ratio: '3:4',
    tone: 'cream',
  },
  {
    id: 'editorial-cover',
    name: '编辑式长文头图',
    tagLabel: '深度长文',
    description: '大留白标题卡，适合观点、方法与复盘文章',
    ratio: '16:9',
    tone: 'sage',
    badge: '高完读',
  },
  {
    id: 'big-opinion',
    name: '大字观点卡',
    tagLabel: '强观点',
    description: '一句话判断放大呈现，适合反常识与行业观察',
    ratio: '16:9',
    tone: 'coral',
    badge: '高打开',
  },
  {
    id: 'paper-note',
    name: '手记纸感版',
    tagLabel: '真实手记',
    description: '暖米色纸张肌理与批注，适合案例、手记和访谈',
    ratio: '16:9',
    tone: 'amber',
  },
]

export function wechatCoverTemplateById(id: string | undefined | null): WechatCoverTemplate {
  return WECHAT_COVER_TEMPLATES.find((item) => item.id === id) ?? WECHAT_COVER_TEMPLATES[1]
}

export interface WechatWizardCustomConfig {
  wordCount: '300' | '500' | 'same_as_original'
  useEmoji: boolean
  imageResolution: 'standard' | 'high'
  keepOriginalImages: boolean
  customRequirement: string
}

export function createDefaultWechatWizardConfig(): WechatWizardCustomConfig {
  return {
    wordCount: '500',
    useEmoji: true,
    imageResolution: 'standard',
    keepOriginalImages: false,
    customRequirement: '',
  }
}

export const WECHAT_WIZARD_PRESET_REQUIREMENTS: readonly string[] = [
  '活人感分享，口语化表达，拒绝硬广感',
  '突出小团队高频协作痛点，增强代入感',
  '结构清晰，条理分明，多用数字与小标题',
  '语言严谨合规，不出现任何夸大承诺或绝对化用语',
  '加入一句可回味的金句，引导读者留言交流',
]

export interface WechatOutlineSection {
  headline: string
  visualDescription: string
  bodyDraft: string
}

export interface WechatOutlineImagePlan {
  index: number
  role: 'cover' | 'section'
  sectionIndex?: number
  titleText: string
  supportingText: string
  badgeText: string
  visualDescription: string
}

export interface WechatWizardOutline {
  suggestedTitles: string[]
  hook: string
  sections: WechatOutlineSection[]
  conclusion: string
  visualStyle: string
  imagePlans: WechatOutlineImagePlan[]
}

export function buildWechatWizardOutline(
  options: { topic?: string; benchmarkTitle?: string; angleTitle?: string; templateId?: string } = {},
): WechatWizardOutline {
  const subject = (options.topic ?? '').trim() || (options.benchmarkTitle ?? '').trim() || '小团队选题库整理'
  const short = subject.length > 18 ? `${subject.slice(0, 18)}…` : subject
  const angle = (options.angleTitle ?? '').trim() || '先把判断标准写清楚'
  const template = wechatCoverTemplateById(options.templateId)
  const withCover = template.id !== 'clean-no-cover'
  return {
    suggestedTitles: [
      `为什么你的${short}总是落不了地？先改这 3 处`,
      `一篇讲清${short}：从现象到可执行清单`,
      `我们复盘了 3 次后，决定把${short}变成一个周习惯`,
    ],
    hook: `这是「${short}」的开篇示例：先描述一个人人见过的具体场景，再说明为什么老办法一直消耗人。`,
    sections: [
      {
        headline: '现象：问题不在努力，而在没有共用依据',
        visualDescription: '俯拍桌面：摊开的会议笔记、三张颜色不同的便签与一杯水',
        bodyDraft: `围绕「${short}」，很多${WECHAT_SAMPLE_AUDIENCE}都经历过：记录很多，真到决策时还是各自凭感觉。`,
      },
      {
        headline: '原因与判断：先写清标准，再谈工具',
        visualDescription: '三步流程卡片，使用清晰编号和留白',
        bodyDraft: `结合「${angle}」，把真实问题、候选主题和已验证表达放进同一个入口，每条只写一句判断。`,
      },
      {
        headline: '做法与边界：能照做，也知道何时不适用',
        visualDescription: '检查清单与重点标注的收尾画面',
        bodyDraft: '先从每周 20 分钟的整理开始；需要强合规审核或跨团队高频协作时，先核对流程与口径。',
      },
    ],
    conclusion: '今天先留下一个会真正打开的小动作，发布前逐项核对事实与产品信息。',
    visualStyle: '米白纸感底、深青与陶土橘点缀，克制的编辑式构图与清晰留白。',
    imagePlans: Array.from({ length: 4 }, (_, index) => {
      const isCover = withCover && index === 0
      const sectionIndex = withCover ? (isCover ? undefined : index) : index + 1
      const section = sectionIndex ? [0, 1, 2][Math.min(2, Math.max(0, sectionIndex - 1))] : null
      return {
        index: index + 1,
        role: isCover ? ('cover' as const) : ('section' as const),
        sectionIndex: isCover ? undefined : sectionIndex,
        titleText: isCover ? short : section === null ? '' : ['先看见问题', '只留一个入口', '留出复盘时间'][section],
        supportingText: isCover ? '写给普通人的方法与边界' : '示例结构，发布前请替换为核实后的信息',
        badgeText: isCover ? template.tagLabel : `第 ${index} 页`,
        visualDescription: isCover
          ? '窗边木桌、暖色自然光与打开的笔记本，画面留出标题空间，不出现可读文字。'
          : section === null
            ? '简洁留白画面'
            : ['会议桌俯拍：笔记本、便利贴与一只茶杯，无文字。', '一张三列表格被色块标出重点，无文字。', '日历上一处被圈出的周五下午，无文字。'][section],
      }
    }),
  }
}

export interface WechatWizardResult {
  title: string
  content: string
  summary: string
  images: string[]
  tags: string[]
  origin: WechatCreationOrigin
  benchmarkTitle?: string
  angleTitle?: string
  templateName: string
}

export function buildWechatWizardResult(options: {
  outline: WechatWizardOutline
  selectedTitle?: string
  templateId?: string
  origin?: WechatCreationOrigin
  benchmarkTitle?: string
  angleTitle?: string
}): WechatWizardResult {
  const { outline } = options
  const template = wechatCoverTemplateById(options.templateId)
  const title = (options.selectedTitle ?? '').trim() || outline.suggestedTitles[0] || '公众号长文示例成稿'
  const content = [
    `> ${outline.hook}`,
    '',
    ...outline.sections.flatMap((section) => [`## ${section.headline}`, '', section.bodyDraft, '']),
    outline.conclusion,
  ].join('\n')
  return {
    title,
    content,
    summary: outline.hook,
    images: wechatImageIds(4, 1),
    tags: ['#内容运营', '#小团队管理', '#工作方法'],
    origin: options.origin ?? 'benchmark_clone',
    benchmarkTitle: options.benchmarkTitle,
    angleTitle: options.angleTitle,
    templateName: template.name,
  }
}

/* ------------------------------------------------------------------ */
/* 历史作品：3 条预置示例（可打开、清空后展示空态、可恢复）             */
/* ------------------------------------------------------------------ */

export interface WechatHistoryItem {
  id: string
  title: string
  summary: string
  mode: WechatContentMode
  content: string
  frameworkName: string
  themeId: WechatThemeId
  images: string[]
  tags: string[]
  meta: string
  source: 'preset' | 'saved'
}

export const WECHAT_HISTORY_ITEMS: readonly WechatHistoryItem[] = [
  {
    id: 'wx-history-opinion',
    title: '为什么你的选题库总是落不了地？先改这 3 处',
    summary: '爆款复刻 · 观点深度文 · 石墨极简',
    mode: 'article',
    frameworkName: '观点深度文',
    themeId: 'graphite-minimal',
    content: [
      '## 一、现象：记录很多，开会还是凭感觉',
      '很多小团队都建过选题库，但真正要决定下周写什么时，大家还是会回到聊天记录里翻找。',
      '',
      '## 二、原因：缺的不是工具，是共用判断标准',
      '如果一条选题没有写清面向谁、解决什么具体问题、为什么现在值得做，它就只是收藏夹里的另一条链接。',
      '',
      '## 三、我的判断：先写标准，再选工具',
      '**先把判断标准写下来**，再考虑用哪张表、哪个软件。标准越具体，协作越省力。',
      '',
      '## 四、今天就能做的三个动作',
      '1. 每条记录只补一句判断；2. 约一个固定的周五复盘时间；3. 删掉三个月没人打开过的记录。',
      '',
      '## 五、写在最后',
      '工具不会替团队做判断，但一个好的入口，能让判断被看见、被复用。',
    ].join('\n'),
    images: ['wx-art-table', 'wx-art-notebook'],
    tags: ['#内容运营', '#小团队管理'],
    meta: '预置历史样张 · 长文',
    source: 'preset',
  },
  {
    id: 'wx-history-case',
    title: '一次真实复盘：把周会缩短一半后，团队多了什么',
    summary: '灵感创作 · 案例复盘文 · 橄榄手记',
    mode: 'article',
    frameworkName: '案例复盘文',
    themeId: 'olive-journal',
    content: [
      '> 同一个周会，从 50 分钟缩短到 25 分钟，不是因为我们更会开会，而是提前把决定事项和分歧分开。',
      '',
      '## 事情是这样的',
      '一个三人内容小团队，每周一上午开选题会，经常从讨论选题变成同步进度，真正要决定的事反而拖到会后。',
      '',
      '## 原来卡在哪',
      '会前没有共同材料，会上只能先花时间补背景；遇到分歧时，又没有写清楚各自的判断依据。',
      '',
      '## 换了什么做法',
      '会前 24 小时把候选选题放进同一张表，每条只写**面向谁、解决什么、为什么现在做**。',
      '',
      '## 结果和边界',
      '会议时间明显缩短，但这个方法需要成员愿意提前十分钟看材料；如果来不及准备，就不如直接改期。',
      '',
      '## 一句话总结',
      '**省下来的不是开会时间，而是反复解释同一个背景的时间。**',
    ].join('\n'),
    images: ['wx-art-team', 'wx-art-desk'],
    tags: ['#团队复盘', '#会议效率'],
    meta: '预置历史样张 · 长文',
    source: 'preset',
  },
  {
    id: 'wx-history-sticker',
    title: '周五小报：先把这 3 件小事做好，选题会就不吵了',
    summary: '快捷创作 · 清单盘点文 · 红白色系 · 贴图小报',
    mode: 'image_text',
    frameworkName: '清单盘点文',
    themeId: 'red-white',
    content: [
      '**本周小报**：不需要新的软件，先把选题会前要做的 3 件小事定下来。',
      '',
      '**01 · 每条只写一句判断**——为什么是现在、写给谁，用一句话说清。',
      '',
      '**02 · 把分歧留到会上**——会前各自看表，只把不同意见带到讨论里。',
      '',
      '**03 · 周五只做删改**——不推倒重来，只删掉没人再打开的记录。',
      '',
      '发布前记得核对资料与口径，具体做法请结合实际团队情况调整。',
    ].join('\n'),
    images: ['wx-art-notebook'],
    tags: ['#团队小报', '#每周清单'],
    meta: '预置历史样张 · 贴图',
    source: 'preset',
  },
]

export function wechatHistoryItemToDraft(item: WechatHistoryItem): {
  title: string
  content: string
  mode: WechatContentMode
  images: string[]
  tags: string[]
  themeId: WechatThemeId
} {
  return {
    title: item.title,
    content: item.content,
    mode: item.mode,
    images: [...item.images],
    tags: [...item.tags],
    themeId: item.themeId,
  }
}
