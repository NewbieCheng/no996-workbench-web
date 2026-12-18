/**
 * U3 模板海报 · 纯数据与纯函数。
 *
 * 只供 `TemplatePostersPage.tsx` 与 Node 测试使用：不导入 React / DOM / 旧服务，
 * 不发起请求、不读写持久存储、不生成或下载文件。所有“保存 / 导出 / 历史”都只是
 * 当前页面组件内的临时状态，或共享只读样例。
 *
 * 样例来源：
 * - 选项与色板：`src/local/ui-reference` 的 POSTER_KINDS / POSTER_SIZES / POSTER_THEMES；
 * - 文案草稿：共享 posterCopies（原样映射）+ 由共享产品资料、洞察、卖点与母文档
 *   摘录组合的“页面示例变体”（名称标注 derived-preview，不写回共享样例）；
 * - 历史样张：共享 samplePosters 与 demoImages。
 */

import {
  DEMO_PRODUCT_ID,
  EMPTY_PRODUCT_ID,
  POSTER_KINDS,
  POSTER_SIZES,
  POSTER_THEME_BY_ID,
  demoCognition,
  demoDocs,
  demoInsights,
  demoProduct,
  demoProductList,
  demoSellingPoints,
  emptyProduct,
  posterCopies,
  posterCopyById,
  productById,
} from '../../local/ui-reference/index.ts'
import type {
  ReferencePosterCopy,
  ReferencePosterKindId,
  ReferencePosterPalette,
  ReferencePosterSizeId,
  ReferencePosterThemeId,
  ReferenceProduct,
} from '../../local/ui-reference/index.ts'

/* ------------------------------------------------------------------ */
/* 常量与小工具                                                         */
/* ------------------------------------------------------------------ */

/** 与原页一致：三档尺寸的画布像素（1080 宽基准，1:1 为方形）。 */
export const POSTER_SIZE_DIMENSIONS: Record<ReferencePosterSizeId, { width: number; height: number }> = {
  '3:4': { width: 1080, height: 1440 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
}

/** 原页预览区：最大宽 300 px，9:16 受高度 460 px 限制。 */
export const POSTER_PREVIEW_MAX_WIDTH = 300
export const POSTER_PREVIEW_MAX_HEIGHT = 460

/** 原页 `pickKind` 的默认配色：场景暖棕、卖点红白、成分翠绿。 */
export const DEFAULT_THEME_BY_KIND: Record<ReferencePosterKindId, ReferencePosterThemeId> = {
  'marketing-scene': 'warm-brown',
  'marketing-selling-point': 'red-white',
  'product-ingredient': 'emerald-green',
}

/** 原页三个模板各自的默认主视觉（均来自共享本地示例图）。 */
export const DEFAULT_IMAGE_BY_KIND: Record<ReferencePosterKindId, string> = {
  'marketing-scene': 'scene-ice',
  'marketing-selling-point': 'photo-front',
  'product-ingredient': 'photo-detail',
}

/** 迁移自原 `POSTER_KINDS[].source` 的来源说明（仅本页展示，不改共享 catalog）。 */
export const KIND_SOURCE_LABELS: Record<ReferencePosterKindId, string> = {
  'marketing-scene': '取用户洞察卡「消费场景触发」',
  'marketing-selling-point': '取核心卖点卡主卖点 + 事实依据',
  'product-ingredient': '取产品母文档核心组成与解决路径',
}

export const KIND_DEFAULT_BADGE: Record<ReferencePosterKindId, string> = {
  'marketing-scene': '营销场景',
  'marketing-selling-point': '核心卖点',
  'product-ingredient': '产品组成',
}

export function kindLabelOf(kind: ReferencePosterKindId): string {
  return POSTER_KINDS.find((item) => item.id === kind)?.label ?? kind
}

export interface PosterSizeMeta {
  id: ReferencePosterSizeId
  label: string
  ratio: string
  description: string
  width: number
  height: number
}

export function posterSizeMeta(size: ReferencePosterSizeId): PosterSizeMeta {
  const option = POSTER_SIZES.find((item) => item.id === size) ?? POSTER_SIZES[0]!
  const dimensions = POSTER_SIZE_DIMENSIONS[option.id] ?? POSTER_SIZE_DIMENSIONS['3:4']
  return { ...option, width: dimensions.width, height: dimensions.height }
}

export function posterThemePalette(theme: ReferencePosterThemeId): ReferencePosterPalette {
  return POSTER_THEME_BY_ID[theme] ?? POSTER_THEME_BY_ID['warm-brown']
}

/** 预览显示宽度：沿用原页 `min(300 / width, 460 / height)` 的比例换算，只取宽。 */
export function posterPreviewWidth(size: ReferencePosterSizeId): number {
  const meta = posterSizeMeta(size)
  return Math.round(Math.min(POSTER_PREVIEW_MAX_WIDTH, (POSTER_PREVIEW_MAX_HEIGHT * meta.width) / meta.height))
}

/* ------------------------------------------------------------------ */
/* 草稿与作品形状                                                       */
/* ------------------------------------------------------------------ */

export type PosterDraftOrigin = 'shared-sample' | 'derived-preview'

export interface PosterBullet {
  title: string
  desc: string
}

export interface PosterDraft {
  id: string
  kind: ReferencePosterKindId
  productId: string
  productName: string
  brand: string
  /** 左上角模板类别标签。 */
  badge: string
  /** 主标题，可含 `\n` 手动断行。 */
  title: string
  /** 副标题 / 一句利益。 */
  subtitle: string
  /**
   * 卖点条 / 组成项编辑区的原始文本：每行一条，可写 `标题｜说明`。
   * 保存原始文本是为了让输入过程中的半成品（例如刚输入的 `标题｜`）不被回写丢失。
   */
  bulletsText: string
  /** 脚注（证据 / 解决路径）。 */
  footnote: string
  /** 行动语（底部按钮文案）。 */
  callToAction: string
  /** 品牌落款。 */
  signature: string
  tone: string
  /** 版式主视觉图 id（共享 demoImages 的键）；空串表示使用缺图占位。 */
  imageId: string
  /** shared-sample = 共享 posterCopies 原文；derived-preview = 本页按共享资料组合的示例草稿。 */
  origin: PosterDraftOrigin
  sourceLabel: string
}

export interface PosterWork {
  id: string
  draft: PosterDraft
  size: ReferencePosterSizeId
  theme: ReferencePosterThemeId
}

export interface PosterCheck {
  id: string
  label: string
  level: 'pass' | 'warn' | 'fail'
  detail: string
}

export interface PosterEditorState {
  productId: string
  kind: ReferencePosterKindId
  size: ReferencePosterSizeId
  theme: ReferencePosterThemeId
  draftId: string | null
  draft: PosterDraft | null
}

export function cloneDraft(draft: PosterDraft): PosterDraft {
  return { ...draft }
}

/* ------------------------------------------------------------------ */
/* 卖点条 / 标题文本解析                                                */
/* ------------------------------------------------------------------ */

/** 每行一条；用全角 `｜` 或半角 `|` 分隔“标题 / 说明”。空行忽略。 */
export function parseBulletLines(text: string): PosterBullet[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const idx = line.search(/[｜|]/)
      if (idx > 0) return { title: line.slice(0, idx).trim(), desc: line.slice(idx + 1).trim() }
      return { title: line, desc: '' }
    })
}

export function bulletsToText(bullets: readonly PosterBullet[]): string {
  return bullets.map((item) => (item.desc ? `${item.title}｜${item.desc}` : item.title)).join('\n')
}

export function bulletsOf(draft: PosterDraft): PosterBullet[] {
  return parseBulletLines(draft.bulletsText)
}

/** 迁移原 `renderPosterFragment`：1:1 方形版式最多展示 3 条要点，其余版式最多 5 条。 */
export const POSTER_MAX_PREVIEW_BULLETS: Record<ReferencePosterSizeId, number> = {
  '3:4': 5,
  '9:16': 5,
  '1:1': 3,
}

export function previewBullets(draft: PosterDraft, size: ReferencePosterSizeId): PosterBullet[] {
  return bulletsOf(draft).slice(0, POSTER_MAX_PREVIEW_BULLETS[size] ?? 5)
}

export function hiddenBulletCount(draft: PosterDraft, size: ReferencePosterSizeId): number {
  return Math.max(0, bulletsOf(draft).length - (POSTER_MAX_PREVIEW_BULLETS[size] ?? 5))
}

/** 配图下拉的展示名（只读 UI 标签；未知 id 原样展示，不会访问网络）。 */
export const POSTER_IMAGE_LABELS: Record<string, string> = {
  'photo-front': '正面白底',
  'photo-angle-45': '45° 侧转',
  'photo-side': '侧面轮廓',
  'photo-back': '背面说明',
  'photo-top': '俯视包装',
  'photo-detail': '资料库细节特写',
  'photo-package': '整套交付物',
  'scene-ice': '内容创作场景',
  'scene-commute': '移动办公场景',
  'scene-party': '团队协作场景',
}

export function posterImageLabel(imageId: string): string {
  return POSTER_IMAGE_LABELS[imageId] ?? imageId
}

/**
 * 迁移原 `headlineHtml` 的断行规则：已有换行时保留；否则在超过 10 字时，
 * 优先于前 16 字内的第一个逗号 / 顿号 / 冒号 / 分号后断成两行。
 */
export function headlineLines(title: string): string[] {
  const normalized = title.replace(/\r\n?/g, '\n')
  if (normalized.includes('\n')) {
    return normalized
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
  }
  const text = normalized.trim()
  if (!text) return []
  if (text.length > 10) {
    const breakIndex = text.search(/[，、：:；;]/)
    if (breakIndex > 0 && breakIndex < text.length - 1 && breakIndex <= 16) {
      return [text.slice(0, breakIndex + 1), text.slice(breakIndex + 1)]
    }
  }
  return [text]
}

/** 给预览用的标题文本：保留手动换行并应用自动断行。 */
export function formatHeadline(title: string): string {
  return headlineLines(title).join('\n')
}

const TITLE_FONT_SIZES: Record<ReferencePosterSizeId, readonly [number, number, number, number]> = {
  '3:4': [86, 76, 64, 54],
  '9:16': [96, 84, 72, 60],
  '1:1': [70, 60, 50, 42],
}

/** 标题字号（1080 宽基准的设计像素）：字数越多字号越小，与原 `headlineSize` 同规则。 */
export function posterTitleFontSize(size: ReferencePosterSizeId, title: string): number {
  const length = Array.from(title.replace(/\s+/g, '')).length
  const sizes = TITLE_FONT_SIZES[size] ?? TITLE_FONT_SIZES['3:4']
  if (length > 32) return sizes[3]
  if (length > 22) return sizes[2]
  if (length > 14) return sizes[1]
  return sizes[0]
}

/* ------------------------------------------------------------------ */
/* 草稿构建：共享文案原样映射 + 由共享资料组合的示例变体                 */
/* ------------------------------------------------------------------ */

const SHARED_COPY_KIND: Record<string, ReferencePosterKindId> = {
  'copy-scene': 'marketing-scene',
  'copy-reference': 'marketing-scene',
  'copy-selling': 'marketing-selling-point',
  'copy-ingredient': 'product-ingredient',
}

const SHARED_COPY_IMAGE: Record<string, string> = {
  'copy-scene': 'scene-ice',
  'copy-reference': 'scene-ice',
  'copy-selling': 'photo-front',
  'copy-ingredient': 'photo-detail',
}

const INGREDIENT_SPEC_FOOTNOTE = '费用说明（示例）：29,800 元/套；一台电脑一套；客户自行承担模型调用费'

function signatureOf(product: ReferenceProduct): string {
  const name = product.name.trim() || '未命名产品'
  const brand = product.brand.trim()
  return brand && brand !== name ? `${name} · ${brand}` : name
}

function sharedCopyFootnote(copyId: string): string {
  if (copyId === 'copy-scene') return `${demoProduct.name} · ${demoProduct.tagline}`
  if (copyId === 'copy-selling') {
    const evidence = demoSellingPoints[1]?.evidence ?? ''
    return evidence ? `事实依据：${evidence}` : ''
  }
  if (copyId === 'copy-ingredient') return INGREDIENT_SPEC_FOOTNOTE
  return `${demoProduct.name} · ${demoCognition.positioning}`
}

function draftFromSharedCopy(product: ReferenceProduct, copyId: string): PosterDraft {
  const copy: ReferencePosterCopy = posterCopyById[copyId] ?? posterCopies[0]!
  const kind = SHARED_COPY_KIND[copyId] ?? 'marketing-scene'
  return {
    id: copy.id,
    kind,
    productId: product.id,
    productName: product.name.trim() || '未命名产品',
    brand: product.brand.trim(),
    badge: copy.badge,
    title: copy.title,
    subtitle: copy.subtitle,
    bulletsText: copy.bullets.join('\n'),
    footnote: sharedCopyFootnote(copyId),
    callToAction: copy.callToAction,
    signature: signatureOf(product),
    tone: copy.tone,
    imageId: SHARED_COPY_IMAGE[copyId] ?? DEFAULT_IMAGE_BY_KIND[kind],
    origin: 'shared-sample',
    sourceLabel: KIND_SOURCE_LABELS[kind],
  }
}

interface DerivedSeed {
  id: string
  kind: ReferencePosterKindId
  badge: string
  title: string
  subtitle: string
  bullets: string[]
  footnote: string
  callToAction: string
  imageId: string
  tone: string
}

function buildDerivedDrafts(product: ReferenceProduct): PosterDraft[] {
  const sceneCopy = posterCopyById['copy-scene'] ?? posterCopies[0]!
  const sellingCopy = posterCopyById['copy-selling'] ?? posterCopies[0]!
  const ingredientCopy = posterCopyById['copy-ingredient'] ?? posterCopies[0]!
  const commuteInsight = demoInsights.find((item) => item.id === 'insight-commute') ?? demoInsights[0]
  const realJuice = demoSellingPoints[0]
  const bubbles = demoSellingPoints[2]
  const positioning = `${product.name.trim() || demoProduct.name} · ${demoCognition.positioning}`

  const seeds: DerivedSeed[] = [
    {
      id: 'copy-scene-commute',
      kind: 'marketing-scene',
      badge: product.scenarios[1]?.trim() || '短视频',
      title: commuteInsight?.title ?? '写内容前，先把素材交给助理',
      subtitle: commuteInsight?.description ?? '本地部署，一台电脑一套，资料留在自己电脑上。',
      bullets: [...sceneCopy.bullets],
      footnote: positioning,
      callToAction: '先写一版像你的初稿',
      imageId: 'scene-commute',
      tone: sceneCopy.tone,
    },
    {
      id: 'copy-scene-party',
      kind: 'marketing-scene',
      badge: '团队协作',
      title: product.scenarios[2]?.trim() || '公众号 / 小红书',
      subtitle: '把个人经历、产品资料和过往作品放进本地资料库。',
      bullets: [...sceneCopy.bullets],
      footnote: positioning,
      callToAction: '从一次内容创作开始',
      imageId: 'scene-party',
      tone: sceneCopy.tone,
    },
    {
      id: 'copy-selling-juice',
      kind: 'marketing-selling-point',
      badge: '本地部署',
      title: realJuice?.title ?? '本地部署，一台电脑一套',
      subtitle: realJuice?.description ?? '工作台部署在自己电脑上，资料留在本地。',
      bullets: ['可远程或上门部署', '一台电脑一套', '当前聚焦内容创作'],
      footnote: `事实依据：${realJuice?.evidence ?? ''}`,
      callToAction: sellingCopy.callToAction,
      imageId: 'photo-angle-45',
      tone: sellingCopy.tone,
    },
    {
      id: 'copy-selling-bubbles',
      kind: 'marketing-selling-point',
      badge: '持续更新',
      title: bubbles?.title ?? '按改稿持续更新写作要求',
      subtitle: bubbles?.description ?? '把改稿和原因整理成下一次写作的参考。',
      bullets: ['个人经历与业务资料', '按改稿持续更新', '越用越像本人'],
      footnote: `事实依据：${bubbles?.evidence ?? ''}`,
      callToAction: sellingCopy.callToAction,
      imageId: 'photo-side',
      tone: sellingCopy.tone,
    },
    {
      id: 'copy-ingredient-juice',
      kind: 'product-ingredient',
      badge: '交付内容',
      title: '一套内容创作流程',
      subtitle: '交付后客户可独立操作的内容创作流程。',
      bullets: ['已部署的工作台', '可独立操作的创作流程', '持续训练和优化助理的方法'],
      footnote: INGREDIENT_SPEC_FOOTNOTE,
      callToAction: ingredientCopy.callToAction,
      imageId: 'photo-angle-45',
      tone: ingredientCopy.tone,
    },
    {
      id: 'copy-ingredient-bubbles',
      kind: 'product-ingredient',
      badge: '训练资料',
      title: '个人经历与业务资料',
      subtitle: '个人经历、产品资料、客户常见问题和过往作品。',
      bullets: ['个人经历', '产品资料', '过往作品'],
      footnote: INGREDIENT_SPEC_FOOTNOTE,
      callToAction: ingredientCopy.callToAction,
      imageId: 'photo-package',
      tone: ingredientCopy.tone,
    },
  ]

  return seeds.map((seed) => ({
    ...seed,
    bulletsText: seed.bullets.join('\n'),
    productId: product.id,
    productName: product.name.trim() || '未命名产品',
    brand: product.brand.trim(),
    signature: signatureOf(product),
    origin: 'derived-preview' as const,
    sourceLabel: KIND_SOURCE_LABELS[seed.kind],
  }))
}

/** 该产品当前可用的全部示例草稿；只有共享的完整样例产品会生成，其余返回空数组（未生成态）。 */
export function buildPosterDrafts(product: ReferenceProduct): PosterDraft[] {
  if (product.id !== DEMO_PRODUCT_ID || product.status !== 'ready') return []
  const derived = buildDerivedDrafts(product)
  const pick = (id: string): PosterDraft => derived.find((item) => item.id === id)!
  return [
    draftFromSharedCopy(product, 'copy-scene'),
    draftFromSharedCopy(product, 'copy-reference'),
    pick('copy-scene-commute'),
    pick('copy-scene-party'),
    draftFromSharedCopy(product, 'copy-selling'),
    pick('copy-selling-juice'),
    pick('copy-selling-bubbles'),
    draftFromSharedCopy(product, 'copy-ingredient'),
    pick('copy-ingredient-juice'),
    pick('copy-ingredient-bubbles'),
  ]
}

export function draftsForKind(drafts: readonly PosterDraft[], kind: ReferencePosterKindId): PosterDraft[] {
  return drafts.filter((draft) => draft.kind === kind)
}

export function countDraftsByKind(drafts: readonly PosterDraft[]): Record<ReferencePosterKindId, number> {
  const counts: Record<ReferencePosterKindId, number> = {
    'marketing-scene': 0,
    'marketing-selling-point': 0,
    'product-ingredient': 0,
  }
  for (const draft of drafts) counts[draft.kind] += 1
  return counts
}

/** 页面的确定初始状态：完整样例产品 + 营销场景模板 + 首个共享草稿 + 3:4 + 暖棕。 */
export function createInitialPosterEditorState(): PosterEditorState {
  const product = productById[DEMO_PRODUCT_ID] ?? demoProduct
  const kind: ReferencePosterKindId = 'marketing-scene'
  const first = draftsForKind(buildPosterDrafts(product), kind)[0] ?? null
  return {
    productId: DEMO_PRODUCT_ID,
    kind,
    size: '3:4',
    theme: DEFAULT_THEME_BY_KIND[kind],
    draftId: first?.id ?? null,
    draft: first ? cloneDraft(first) : null,
  }
}

/* ------------------------------------------------------------------ */
/* 长文案示例（仅页面内按钮使用，不写回共享样例）                       */
/* ------------------------------------------------------------------ */

export const LONG_COPY_SAMPLE = {
  title:
    '每天写朋友圈之前，先把今天的素材和观点交给本地部署的 AI超级助理，让它参考你的语气和产品信息，先写出一版像你的初稿',
  subtitle:
    '把本人经历和业务资料，变成一台越用越像你的本地 AI 助理；你核对事实、修改措辞，再把改稿原因留作下一次的参考。',
  bulletsText: [
    '本地部署，一台电脑一套｜资料留在自己的电脑上，可远程部署或上门部署',
    '个人经历、产品资料、过往作品｜都能作为助理的参考资料，不用每次重复交代业务',
    '按改稿持续更新要求｜把改稿和原因整理成下一次写作的参考，让助理越用越像本人',
  ].join('\n'),
  footnote:
    '费用说明（示例）：29,800 元/套，一台电脑一套；客户自行承担模型调用费；以上内容为示例，仅用于版式预览。',
  callToAction: '先从一条朋友圈开始，试试 AI超级助理',
} as const

/** 把长文案示例填入当前草稿（返回新对象，不改入参）。 */
export function withLongCopySample(draft: PosterDraft): PosterDraft {
  return { ...draft, ...LONG_COPY_SAMPLE }
}

/* ------------------------------------------------------------------ */
/* 质检：必填 / 事实核对 / 错字与标点 / 合规禁用词                       */
/* ------------------------------------------------------------------ */

const BANNED_WORDS = [
  '最',
  '第一',
  '绝对',
  '100%',
  '保证',
  '治愈',
  '根治',
  '包治',
  '永久',
  '彻底',
  '国家级',
  '顶级',
  '唯一',
  '秒杀',
  '稳赚',
] as const

function normalizeFactText(text: string): string {
  return text.replace(/[\s，。、；：！？,.;:!?（）()「」“”"'·\-—]/g, '')
}

function collectFactSource(product: ReferenceProduct): string {
  const chunks: string[] = [
    product.name,
    product.brand,
    product.category,
    product.tagline,
    product.description,
    ...product.targetUsers,
    ...product.scenarios,
    ...product.sellingPoints,
    product.tone,
    ...product.materials.map((material) => `${material.label}\n${material.content}`),
  ]
  if (product.id === DEMO_PRODUCT_ID) {
    for (const copy of posterCopies) {
      chunks.push(copy.label, copy.title, copy.subtitle, ...copy.bullets, copy.callToAction, copy.badge, copy.tone)
    }
    for (const doc of demoDocs) {
      chunks.push(doc.title, doc.summary)
      for (const section of doc.sections) chunks.push(section.heading, ...section.paragraphs)
    }
    chunks.push(
      demoCognition.summary,
      demoCognition.targetAudience,
      demoCognition.positioning,
      demoCognition.tone,
      ...demoCognition.keywords,
    )
    for (const point of demoSellingPoints) chunks.push(point.title, point.description, point.evidence, point.scenario)
    for (const insight of demoInsights) chunks.push(insight.title, insight.description, insight.quote, insight.opportunity, insight.tag)
  }
  return chunks.filter((chunk) => chunk.trim().length > 0).join('\n')
}

function draftPlainText(draft: PosterDraft): string {
  const bullets = bulletsOf(draft)
  return [
    draft.badge,
    draft.title,
    draft.subtitle,
    ...bullets.flatMap((item) => [item.title, item.desc]),
    draft.footnote,
    draft.callToAction,
    draft.signature,
  ]
    .filter((part) => part.trim().length > 0)
    .join(' ')
}

/** 质检：必填文案、事实核对（对照共享样例与产品资料）、错字/标点、合规禁用词。 */
export function runPosterChecks(draft: PosterDraft, product: ReferenceProduct): PosterCheck[] {
  const checks: PosterCheck[] = []
  const bullets = bulletsOf(draft)
  const text = draftPlainText(draft)

  // 1. 必填
  const missing = !draft.title.trim() || !draft.subtitle.trim() || bullets.length === 0
  checks.push({
    id: 'required',
    label: '必填文案',
    level: missing ? 'fail' : 'pass',
    detail: missing ? '主标题、副标题或卖点条为空，请补全' : '主标题、副标题、卖点条齐全',
  })

  // 2. 事实核对：标题与要点能否在来源资料 / 共享样例中找到原文
  const source = collectFactSource(product)
  const normalizedSource = normalizeFactText(source)
  const parts = [draft.title, ...bullets.map((item) => item.title)].filter((part) => normalizeFactText(part).length > 1)
  const unmatched = parts.filter((part) => {
    const key = normalizeFactText(part.replace(/…+$/, ''))
    if (!key) return false
    if (normalizedSource.includes(key)) return false
    // 允许标题被截断：取前 6 个字再核对
    return !normalizedSource.includes(key.slice(0, Math.min(6, key.length)))
  })
  checks.push({
    id: 'fact',
    label: '事实核对',
    level: normalizedSource.length === 0 ? 'warn' : unmatched.length > 0 ? 'warn' : 'pass',
    detail:
      normalizedSource.length === 0
        ? '来源资料为空，无法回源核对'
        : unmatched.length > 0
          ? `以下文案未在来源样例中找到原文，请人工核对：${unmatched.slice(0, 3).join(' / ')}`
          : '主标题与卖点条均能在共享样例 / 产品资料中找到原文',
  })

  // 3. 错字 / 标点
  const issues: string[] = []
  if (/。。|，，|、、|；；/.test(text)) issues.push('出现重复标点')
  if (/\s{2,}\S/.test(text)) issues.push('出现多余空格')
  if (/(.{2,6})\1\1/.test(text)) issues.push('疑似重复用词')
  if (/\b([a-zA-Z]+)\s+\1\b/i.test(text)) issues.push('疑似重复英文词')
  checks.push({
    id: 'typo',
    label: '错字与标点',
    level: issues.length > 0 ? 'warn' : 'pass',
    detail: issues.length > 0 ? issues.join('；') : '未发现重复标点或明显重复用词（成图后请再人工扫一眼）',
  })

  // 4. 合规
  const hits = BANNED_WORDS.filter((word) => text.includes(word))
  checks.push({
    id: 'compliance',
    label: '合规禁用词',
    level: hits.length > 0 ? 'fail' : 'pass',
    detail: hits.length > 0 ? `出现极限词/承诺词：${hits.join('、')}，请修改文案` : '未出现极限词、疗效或收益承诺',
  })
  return checks
}

export function posterHasFail(checks: readonly PosterCheck[]): boolean {
  return checks.some((check) => check.level === 'fail')
}

export function posterHasWarn(checks: readonly PosterCheck[]): boolean {
  return checks.some((check) => check.level === 'warn')
}

/* ------------------------------------------------------------------ */
/* 标签与文件名的展示辅助（仅用于界面文本，不触碰磁盘）                 */
/* ------------------------------------------------------------------ */

/** 草稿标签：标题压成单行，默认超过 18 字加省略号（与原页草稿按钮一致）。 */
export function draftChipLabel(draft: PosterDraft, limit = 18): string {
  const singleLine = draft.title.replace(/\s*\n\s*/g, ' ').trim() || draft.badge.trim() || '未命名草稿'
  const chars = Array.from(singleLine)
  return chars.length > limit ? `${chars.slice(0, limit).join('')}…` : singleLine
}

export function workTitle(work: PosterWork): string {
  return work.draft.title.replace(/\s*\n\s*/g, ' ').trim() || work.draft.badge.trim() || '未命名作品'
}

/** 供“导出预览”展示的建议文件名（纯文本，不写入磁盘）。 */
export function suggestedExportFileName(draft: PosterDraft, extension: 'png' | 'html'): string {
  const clean = (value: string, fallback: string): string => {
    const text = value.replace(/\s+/g, ' ').replace(/[\\/:*?"<>|]/g, ' ').trim()
    return text || fallback
  }
  return `${clean(draft.productName, '未命名产品')}-${clean(draft.badge, kindLabelOf(draft.kind))}.${extension}`
}

/* ------------------------------------------------------------------ */
/* 产品选择项（含可到达的空态预览）                                     */
/* ------------------------------------------------------------------ */

export interface PosterProductOption {
  id: string
  label: string
  status: ReferenceProduct['status']
}

/** 原页顶部“产品”下拉：两个共享产品 + 一个明确标注的空档案选项，用于演示空态。 */
export const POSTER_PRODUCT_OPTIONS: readonly PosterProductOption[] = [
  ...demoProductList.map((product) => ({
    id: product.id,
    label: `${product.name.trim() || '未命名产品'}${product.status === 'missing-materials' ? '（缺资料示例）' : '（完整样例）'}`,
    status: product.status,
  })),
  { id: EMPTY_PRODUCT_ID, label: '空态预览 · 尚无产品档案', status: emptyProduct.status },
]

export function productOptionLabel(productId: string): string {
  return POSTER_PRODUCT_OPTIONS.find((option) => option.id === productId)?.label ?? '未知产品'
}
