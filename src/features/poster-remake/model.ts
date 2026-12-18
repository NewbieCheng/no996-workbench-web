/**
 * 海报复刻（U4）纯状态模型 —— 只做本地 UI 预览，不接真实服务。
 *
 * 约定（见 src/local/ui-reference/README.md 与 docs/dsh-workbench-integration-plan.md §2.4 / §10 U4）：
 * - 样例来自 `src/local/ui-reference` 的只读共享数据，本文件只读取、复制后放进页面状态；
 * - 所有“拆解 / 生成 / 导出 / 保存 / 历史”都是本地状态切换或明确提示，不发请求、
 *   不写 localStorage / IndexedDB、不创建文件、不下载、不调用模型或 OCR；
 * - 文案与拆解编辑只写进本页 reducer 返回的新对象，刷新后回到确定的初始示例；
 * - 纯 TS、无 React / DOM，可直接被 Node 测试导入。
 */
import {
  DEMO_PRODUCT_ID,
  POSTER_KINDS,
  POSTER_SIZES,
  POSTER_THEME_BY_ID,
  createPreviewNotice,
  demoProductList,
  getDemoImage,
  posterCopyById,
  previewNotice,
  referencePoster,
  referencePosterAnalysis,
  samplePosters,
} from '../../local/ui-reference/index.ts'
import type {
  ReferenceImage,
  ReferencePoster,
  ReferencePosterBreakdownItem,
  ReferencePosterCopy,
  ReferencePosterSizeId,
  ReferencePosterThemeId,
  ReferenceProduct,
  UiPreviewNotice,
} from '../../local/ui-reference/index.ts'

/* ------------------------------------------------------------------ */
/* 基础类型 / 选项（与原海报复刻页面对齐的可见选项）                      */
/* ------------------------------------------------------------------ */

export type RemakeStepId = 'reference' | 'breakdown' | 'copy' | 'quality-check'
export type RemakeStrength = 'layout' | 'layout-color' | 'full'
export type RemakeComposition = 'center' | 'left' | 'split'
export type RemakeTitlePosition = 'top' | 'bottom'
export type RemakeView = 'layout' | 'ai'
export type RemakeAnalysisStatus = 'idle' | 'loading' | 'ready' | 'failed'
export type RemakeHistoryFilter = 'all' | 'presets' | 'saved'
export type RemakeSourceId = 'product-brief' | 'product-master-doc' | 'selling-point-card' | 'user-insight-card'
export type RemakeConfirmKey = 'noOriginalBrand' | 'noCopyrightCopy' | 'productFidelity'
export type RemakeDetailKey = 'productDisplay' | 'background' | 'lighting' | 'fontMood' | 'decoration'
export type RemakeCheckLevel = 'pass' | 'warn' | 'fail'
export type RemakeExportFormat = 'png' | 'html'

export interface RemakeStrengthOption {
  id: RemakeStrength
  label: string
  hint: string
}

export const REMAKE_STRENGTH_OPTIONS: readonly RemakeStrengthOption[] = [
  { id: 'layout', label: '只借版式', hint: '复刻构图、层级与文字位置，配色用默认' },
  { id: 'layout-color', label: '版式 + 配色', hint: '复刻构图与层级，并沿用参考图取色' },
  { id: 'full', label: '版式 + 配色 + 质感', hint: '同时复刻光影、背景与装饰质感（本地预览只切换说明，不调用生图）' },
]

export interface RemakeCompositionOption {
  id: RemakeComposition
  label: string
  hint: string
}

export const REMAKE_COMPOSITION_OPTIONS: readonly RemakeCompositionOption[] = [
  { id: 'center', label: '居中对称', hint: '主标题与卖点全部居中，适合大标题海报' },
  { id: 'left', label: '左对齐杂志', hint: '左对齐排版，留白多，适合品牌感海报' },
  { id: 'split', label: '上下分区', hint: '上半标题区、下半卖点区，层次分明' },
]

export interface RemakeTitlePositionOption {
  id: RemakeTitlePosition
  label: string
  hint: string
}

export const REMAKE_TITLE_POSITION_OPTIONS: readonly RemakeTitlePositionOption[] = [
  { id: 'top', label: '画面上方', hint: '标题区位于卖点区上方' },
  { id: 'bottom', label: '画面下方', hint: '标题区移到卖点区下方' },
]

export interface RemakeSourceOption {
  id: RemakeSourceId
  label: string
  description: string
}

export const REMAKE_SOURCE_OPTIONS: readonly RemakeSourceOption[] = [
  { id: 'product-brief', label: '产品资料', description: '产品简报、规格配料与常见问题（示例）' },
  { id: 'product-master-doc', label: '产品母文档', description: '产品定位、人群与核心表达（示例）' },
  { id: 'selling-point-card', label: '核心卖点卡', description: '三条卖点与证据（示例）' },
  { id: 'user-insight-card', label: '用户洞察卡', description: '场景原话与机会点（示例）' },
]

export interface RemakeConfirmOption {
  key: RemakeConfirmKey
  label: string
}

/** 与原页第 4 步一致的三项版权 / 保真确认。 */
export const REMAKE_CONFIRM_OPTIONS: readonly RemakeConfirmOption[] = [
  { key: 'noOriginalBrand', label: '成图中不会出现参考海报的原品牌 Logo、原商品名称或原文案' },
  { key: 'noCopyrightCopy', label: '只借鉴构图、配色与版式逻辑，不照搬参考海报中受版权保护的角色、插画或独特标识' },
  { key: 'productFidelity', label: '成图里的产品外观会与我的真实实拍逐项核对，不改造型、不编造文字' },
]

export const REMAKE_CONFIRM_KEYS: readonly RemakeConfirmKey[] = REMAKE_CONFIRM_OPTIONS.map((item) => item.key)

export interface RemakeConfirmations {
  noOriginalBrand: boolean
  noCopyrightCopy: boolean
  productFidelity: boolean
}

function createConfirmations(): RemakeConfirmations {
  return { noOriginalBrand: false, noCopyrightCopy: false, productFidelity: false }
}

export const REMAKE_DETAIL_FIELDS: readonly { key: RemakeDetailKey; label: string }[] = [
  { key: 'productDisplay', label: '产品陈列' },
  { key: 'background', label: '背景环境' },
  { key: 'lighting', label: '光影' },
  { key: 'fontMood', label: '字体气质' },
  { key: 'decoration', label: '装饰与留白' },
]

const DETAIL_LABELS: Record<RemakeDetailKey, string> = {
  productDisplay: '产品陈列',
  background: '背景环境',
  lighting: '光影',
  fontMood: '字体气质',
  decoration: '装饰与留白',
}

/** 页面中“更多细节”的示例补全文本：点一下即可把「待核对」项补成示例描述。 */
export const REMAKE_FILLED_DETAILS: Readonly<Record<RemakeDetailKey, string>> = {
  productDisplay: '产品居中偏下，占画面约三分之一；顶部与底部保留留白。',
  background: '低饱和纯色背景叠加浅色信息卡，整体干净、无多余场景。',
  lighting: '柔和顶光，产品受光均匀，信息卡明度高于背景。',
  fontMood: '粗黑体主标题搭配常规黑体副标题，字号层级清晰。',
  decoration: '圆弧与色块少量点缀，卖点条与底部行动语收束画面。',
}

/** 草稿字段可输入范围（与原页“输入框 + 本地预览”的容错能力一致，防止长文本撑破样张）。 */
export const REMAKE_FIELD_LIMITS = {
  headline: 40,
  subline: 60,
  badge: 18,
  callToAction: 26,
  footnote: 64,
  signature: 18,
  pointTitle: 20,
  pointDesc: 36,
  maxPoints: 5,
  breakdownValue: 80,
  analysisDetail: 140,
} as const

const DRAFT_FIELD_LABELS: Record<string, string> = {
  badge: '徽标',
  headline: '主标题',
  subline: '副标题',
  points: '卖点条',
  callToAction: '行动语',
  footnote: '脚注',
  signature: '落款',
  size: '画面比例',
}

/* ------------------------------------------------------------------ */
/* 尺寸 / 预览度量                                                      */
/* ------------------------------------------------------------------ */

export interface RemakeSizeMeta {
  label: string
  width: number
  height: number
}

/** 与原页 live layout 画布一致的 1080 基准尺寸（使用共享目录开放的三档比例）。 */
export const REMAKE_SIZE_META: Readonly<Record<ReferencePosterSizeId, RemakeSizeMeta>> = {
  '3:4': { label: '3:4 小红书 / 朋友圈', width: 1080, height: 1440 },
  '9:16': { label: '9:16 竖版海报', width: 1080, height: 1920 },
  '1:1': { label: '1:1 方图', width: 1080, height: 1080 },
}

export const REMAKE_SIZE_OPTIONS = POSTER_SIZES

export function getRemakeSizeMeta(size: ReferencePosterSizeId): RemakeSizeMeta {
  return REMAKE_SIZE_META[size] ?? REMAKE_SIZE_META['3:4']
}

export interface RemakePreviewMetrics {
  designW: number
  designH: number
  scale: number
  previewW: number
  previewH: number
}

export function fitRemakePreview(
  size: ReferencePosterSizeId,
  maxWidth = 300,
  maxHeight = 440,
): RemakePreviewMetrics {
  const meta = getRemakeSizeMeta(size)
  const scale = Math.min(maxWidth / meta.width, maxHeight / meta.height)
  return {
    designW: meta.width,
    designH: meta.height,
    scale,
    previewW: Math.round(meta.width * scale),
    previewH: Math.round(meta.height * scale),
  }
}

function isValidSize(value: string): value is ReferencePosterSizeId {
  return POSTER_SIZES.some((item) => item.id === value)
}

/* ------------------------------------------------------------------ */
/* 参考海报样例（全部取自共享本地示例图）                                 */
/* ------------------------------------------------------------------ */

export interface RemakeReferenceSample {
  id: string
  posterId: string
  imageId: string
  name: string
  size: ReferencePosterSizeId
  themeId: ReferencePosterThemeId
  themeLabel: string
  width: number
  height: number
  note: string
}

function buildReferenceSample(poster: ReferencePoster): RemakeReferenceSample {
  const image = getDemoImage(poster.previewImageId)
  const theme = POSTER_THEME_BY_ID[poster.theme]
  const isReference = poster.id === referencePoster.id
  return {
    id: poster.id,
    posterId: poster.id,
    imageId: poster.previewImageId,
    name: isReference ? '夏日上新参考海报（示例）' : `${poster.title}（成品样张参考）`,
    size: poster.size,
    themeId: poster.theme,
    themeLabel: theme.label,
    width: image?.width ?? 720,
    height: image?.height ?? 960,
    note: isReference
      ? '暖棕 3:4 参考版式，附完整示例拆解（原页参考场景）'
      : `${theme.label} ${poster.size} 成品样张，可作参考图重新体验示例拆解`,
  }
}

/** 参考图选择器里的虚构示例：1 张参考海报 + 3 张成品样张，均可“重选 / 清空”。 */
export const REMAKE_REFERENCE_SAMPLES: readonly RemakeReferenceSample[] = [referencePoster, ...samplePosters].map(
  buildReferenceSample,
)

export interface RemakeReferenceState {
  sampleId: string
  posterId: string
  imageId: string
  name: string
  size: ReferencePosterSizeId
  width: number
  height: number
  themeId: ReferencePosterThemeId
  themeLabel: string
  note: string
}

function referenceStateFromSample(sample: RemakeReferenceSample): RemakeReferenceState {
  return {
    sampleId: sample.id,
    posterId: sample.posterId,
    imageId: sample.imageId,
    name: sample.name,
    size: sample.size,
    width: sample.width,
    height: sample.height,
    themeId: sample.themeId,
    themeLabel: sample.themeLabel,
    note: sample.note,
  }
}

/** 只返回共享目录里、来源被限制为本地 SVG data URL 或同源路径的示例图。 */
export function getSafeDemoImage(imageId: string): ReferenceImage | null {
  const image = getDemoImage(imageId)
  if (!image) return null
  const safe =
    image.src.startsWith('data:image/svg+xml;charset=utf-8,')
    || image.src.startsWith('data:image/svg+xml,')
    || image.src.startsWith('/')
  return safe ? image : null
}

/* ------------------------------------------------------------------ */
/* 拆解状态与示例预设                                                   */
/* ------------------------------------------------------------------ */

export interface RemakeAnalysisState {
  posterId: string | null
  status: RemakeAnalysisStatus
  palette: string[]
  bg: string
  fg: string
  accent: string
  ratio: ReferencePosterSizeId
  composition: RemakeComposition
  titlePosition: RemakeTitlePosition
  strength: RemakeStrength
  productDisplay: string
  background: string
  lighting: string
  fontMood: string
  decoration: string
  summary: string
  colorNotes: string[]
  layoutNotes: string[]
  textNotes: string[]
  items: ReferencePosterBreakdownItem[]
  selectedItemId: string | null
  lastEditedItemId: string | null
  simulatedFailure: boolean
  errorMessage: string | null
}

function createIdleAnalysis(): RemakeAnalysisState {
  return {
    posterId: null,
    status: 'idle',
    palette: [],
    bg: '#1f1712',
    fg: '#fff7ec',
    accent: '#f59e0b',
    ratio: '3:4',
    composition: 'left',
    titlePosition: 'top',
    strength: 'layout-color',
    productDisplay: '',
    background: '',
    lighting: '',
    fontMood: '',
    decoration: '',
    summary: '',
    colorNotes: [],
    layoutNotes: [],
    textNotes: [],
    items: [],
    selectedItemId: null,
    lastEditedItemId: null,
    simulatedFailure: false,
    errorMessage: null,
  }
}

function cloneBreakdownItems(items: readonly ReferencePosterBreakdownItem[]): ReferencePosterBreakdownItem[] {
  return items.map((item) => ({ ...item }))
}

/**
 * 根据参考图 id 生成一份全新的示例拆解（不修改共享只读对象）。
 * - 主参考海报直接使用共享 `referencePosterAnalysis` 的拆解点、说明与色彩；
 * - 其它成品样张用主题色板 + 其文案生成固定示例拆解，细节保留「待核对」以演示提示项。
 */
export function buildAnalysisPreset(posterId: string): RemakeAnalysisState | null {
  if (posterId === referencePoster.id) {
    const theme = POSTER_THEME_BY_ID[referencePoster.theme]
    return {
      posterId,
      status: 'ready',
      palette: [theme.background, theme.surface, theme.accent, theme.foreground, theme.muted],
      bg: theme.background,
      fg: theme.foreground,
      accent: theme.accent,
      ratio: referencePoster.size,
      composition: 'split',
      titlePosition: 'top',
      strength: 'layout-color',
      productDisplay: '产品居中偏下，占画面约三分之一；顶部 1/3 留给标题，四周留白。',
      background: '低饱和暖棕纯色背景叠加奶油白信息卡，整体干净、无多余场景。',
      lighting: '柔和顶光，产品受光均匀，信息卡明度高于背景。',
      fontMood: '粗黑体主标题搭配常规黑体副标题，字号层级清晰。',
      decoration: '圆弧与色块少量点缀，卖点条与底部行动语收束画面。',
      summary: referencePosterAnalysis.summary,
      colorNotes: [...referencePosterAnalysis.colorNotes],
      layoutNotes: [...referencePosterAnalysis.layoutNotes],
      textNotes: [...referencePosterAnalysis.textNotes],
      items: cloneBreakdownItems(referencePosterAnalysis.items),
      selectedItemId: null,
      lastEditedItemId: null,
      simulatedFailure: false,
      errorMessage: null,
    }
  }

  const poster = samplePosters.find((item) => item.id === posterId)
  if (!poster) return null
  const theme = POSTER_THEME_BY_ID[poster.theme]
  const copy = posterCopyById[poster.copyId] ?? posterCopyById['copy-reference']!
  const headline = copy.title.replace(/\n/g, ' / ')
  const layout = poster.size === '1:1' ? '方形三段式' : '纵向三段式'
  const items: ReferencePosterBreakdownItem[] = [
    {
      id: 'breakdown-color-main',
      label: '主色',
      value: `${theme.label}（${theme.background} / ${theme.surface} / ${theme.accent}）`,
      dimension: 'color',
      note: '示例自动取色，可在上方点色块或颜色输入微调强调色、背景与文字色。',
      editable: false,
    },
    {
      id: 'breakdown-layout-hero',
      label: '主体位置',
      value: '产品居中，占画面中部约三分之一，四周留白',
      dimension: 'layout',
      note: '主体不被文字遮挡，底部卖点区保持呼吸感。',
      editable: true,
    },
    {
      id: 'breakdown-layout-structure',
      label: '版式结构',
      value: `上标题 / 中主体 / 下卖点条（${layout}）`,
      dimension: 'layout',
      note: '阅读路径自上而下；可在下方切换构图与标题位置。',
      editable: true,
    },
    {
      id: 'breakdown-text-title',
      label: '主标题',
      value: headline,
      dimension: 'text',
      note: '两行断句，字号最大，放在画面上方。',
      editable: true,
    },
    {
      id: 'breakdown-text-selling',
      label: '卖点文案',
      value: copy.bullets.join(' / '),
      dimension: 'text',
      note: '三条短句等宽排布，避免长段落。',
      editable: true,
    },
    {
      id: 'breakdown-text-cta',
      label: '行动语',
      value: copy.callToAction,
      dimension: 'text',
      note: '放在底部强调条，不作虚假紧迫感承诺。',
      editable: true,
    },
  ]
  return {
    posterId,
    status: 'ready',
    palette: [theme.background, theme.surface, theme.accent, theme.foreground, theme.muted],
    bg: theme.background,
    fg: theme.foreground,
    accent: theme.accent,
    ratio: poster.size,
    composition: poster.theme === 'red-white' ? 'center' : 'left',
    titlePosition: 'top',
    strength: 'layout-color',
    productDisplay: '待核对：产品放在画面哪一侧、占多大比例',
    background: '待核对：背景的环境、台面与道具',
    lighting: '待核对：主光方向与明暗层次',
    fontMood: '粗黑体标题，字号层级清晰（示例预设）。',
    decoration: '待核对：装饰元素与留白比例',
    summary: `以「${theme.label}」为主色，${poster.size} ${layout}：主标题「${headline}」置顶，中部放产品主体，底部三条卖点与行动语收束。`,
    colorNotes: [
      `背景主色 ${theme.background}，信息卡 ${theme.surface}，强调色 ${theme.accent}。`,
      `标题使用 ${theme.foreground}，与背景保持明度差。`,
      '主色与强调色分工明确，不堆叠额外高饱和色。',
    ],
    layoutNotes: [
      poster.size === '1:1' ? '方形画幅：顶部标题、中部主体、底部卖点条。' : '竖版画幅：顶部 1/3 留给徽标与主标题。',
      '产品主体居中，不被文字遮挡。',
      '底部横向排布三条卖点，最后以行动语收尾。',
    ],
    textNotes: [
      `主标题：${headline}。`,
      `副标题：${copy.subtitle}。`,
      '卖点短句控制在 8–10 字，避免夸大功效。',
    ],
    items,
    selectedItemId: null,
    lastEditedItemId: null,
    simulatedFailure: false,
    errorMessage: null,
  }
}

/* ------------------------------------------------------------------ */
/* 文案草稿与字段编辑                                                    */
/* ------------------------------------------------------------------ */

export interface RemakeDraftPoint {
  title: string
  desc: string
}

export interface RemakeDraftState {
  copyId: string
  sourceId: RemakeSourceId
  productId: string
  productName: string
  brand: string
  badge: string
  headline: string
  subline: string
  points: RemakeDraftPoint[]
  callToAction: string
  footnote: string
  signature: string
  size: ReferencePosterSizeId
}

export type RemakeDraftPatch = Partial<
  Pick<
    RemakeDraftState,
    'badge' | 'headline' | 'subline' | 'points' | 'callToAction' | 'footnote' | 'signature' | 'size' | 'sourceId'
  >
>

function clampText(value: unknown, max: number): string {
  return String(value ?? '').replace(/\r\n/g, '\n').slice(0, max)
}

function sourceIdForCopy(copyId: string): RemakeSourceId {
  if (copyId === 'copy-scene') return 'user-insight-card'
  if (copyId === 'copy-selling') return 'selling-point-card'
  if (copyId === 'copy-ingredient') return 'product-master-doc'
  return 'product-master-doc'
}

function splitBullet(bullet: string): RemakeDraftPoint {
  const idx = bullet.search(/[，,；;：:]/)
  if (idx > 0 && idx < bullet.length - 1) {
    return {
      title: clampText(bullet.slice(0, idx).trim(), REMAKE_FIELD_LIMITS.pointTitle),
      desc: clampText(bullet.slice(idx + 1).trim(), REMAKE_FIELD_LIMITS.pointDesc),
    }
  }
  return { title: clampText(bullet.trim(), REMAKE_FIELD_LIMITS.pointTitle), desc: '' }
}

export function normalizePoints(points: readonly RemakeDraftPoint[]): RemakeDraftPoint[] {
  const out: RemakeDraftPoint[] = []
  for (const point of points) {
    if (out.length >= REMAKE_FIELD_LIMITS.maxPoints) break
    const title = clampText(point.title, REMAKE_FIELD_LIMITS.pointTitle).trim()
    const desc = clampText(point.desc, REMAKE_FIELD_LIMITS.pointDesc).trim()
    if (!title && !desc) continue
    out.push({ title, desc })
  }
  return out
}

/** 卖点条在 textarea 里的文本形式：每行一条，“标题｜说明”；说明为空时只写标题。 */
export function pointsToText(points: readonly RemakeDraftPoint[]): string {
  return points.map((point) => (point.desc ? `${point.title}｜${point.desc}` : point.title)).join('\n')
}

/** 把 textarea 文本解析回卖点条（最多 5 条，自动截断超长标题/说明）。 */
export function textToPoints(text: string): RemakeDraftPoint[] {
  const out: RemakeDraftPoint[] = []
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim()
    if (!line) continue
    if (out.length >= REMAKE_FIELD_LIMITS.maxPoints) break
    const idx = line.search(/[｜|]/)
    const title = (idx >= 0 ? line.slice(0, idx) : line).trim()
    const desc = (idx >= 0 ? line.slice(idx + 1) : '').trim()
    if (!title && !desc) continue
    out.push({
      title: clampText(title, REMAKE_FIELD_LIMITS.pointTitle),
      desc: clampText(desc, REMAKE_FIELD_LIMITS.pointDesc),
    })
  }
  return out
}

/** 从共享文案草稿生成一份可编辑的本地草稿（新对象，不改共享样例）。 */
export function buildDraftFromCopy(
  product: ReferenceProduct,
  copy: ReferencePosterCopy,
  size: ReferencePosterSizeId = '3:4',
): RemakeDraftState {
  return {
    copyId: copy.id,
    sourceId: sourceIdForCopy(copy.id),
    productId: product.id,
    productName: product.name.trim() || '未命名产品',
    brand: product.brand,
    badge: clampText(copy.badge, REMAKE_FIELD_LIMITS.badge),
    headline: clampText(copy.title, REMAKE_FIELD_LIMITS.headline),
    subline: clampText(copy.subtitle, REMAKE_FIELD_LIMITS.subline),
    points: normalizePoints(copy.bullets.map(splitBullet)),
    callToAction: clampText(copy.callToAction, REMAKE_FIELD_LIMITS.callToAction),
    footnote: '示例文案 · 图片与数据均为虚构演示',
    signature: clampText(product.brand || product.name || '示例品牌', REMAKE_FIELD_LIMITS.signature),
    size,
  }
}

/** 缺资料 / 非 ready 产品的初始草稿：刻意保留未填完字段以展示“未填完的提示”。 */
function buildFallbackDraft(product: ReferenceProduct, size: ReferencePosterSizeId): RemakeDraftState {
  return {
    copyId: 'custom',
    sourceId: 'product-brief',
    productId: product.id,
    productName: product.name.trim() || '未命名产品',
    brand: product.brand,
    badge: '资料待补全',
    headline: clampText(product.name.trim() || '未命名产品', REMAKE_FIELD_LIMITS.headline),
    subline: clampText(product.description, REMAKE_FIELD_LIMITS.subline),
    points: [],
    callToAction: '',
    footnote: '',
    signature: clampText(product.brand || product.name || '示例品牌', REMAKE_FIELD_LIMITS.signature),
    size,
  }
}

function buildDraftForProduct(
  product: ReferenceProduct,
  preferredCopyId: string,
  size: ReferencePosterSizeId,
): RemakeDraftState {
  if (product.status !== 'ready') return buildFallbackDraft(product, size)
  const copy = posterCopyById[preferredCopyId] ?? posterCopyById['copy-selling'] ?? posterCopyById['copy-scene']!
  return buildDraftFromCopy(product, copy, size)
}

export interface RemakeCompleteness {
  missing: string[]
  complete: boolean
}

export function getDraftCompleteness(draft: RemakeDraftState | null): RemakeCompleteness {
  const missing: string[] = []
  if (!draft || !draft.headline.trim()) missing.push('主标题')
  if (!draft || !draft.subline.trim()) missing.push('副标题')
  if (!draft || draft.points.length === 0 || draft.points.some((point) => !point.title.trim())) missing.push('卖点条')
  if (!draft || !draft.callToAction.trim()) missing.push('行动语')
  return { missing, complete: missing.length === 0 }
}

/* ------------------------------------------------------------------ */
/* 质检清单                                                             */
/* ------------------------------------------------------------------ */

export interface RemakeCheckItem {
  id: string
  label: string
  level: RemakeCheckLevel
  detail: string
}

export function allConfirmedRemake(confirmations: RemakeConfirmations): boolean {
  return REMAKE_CONFIRM_KEYS.every((key) => confirmations[key])
}

export function runRemakeChecks(
  draft: RemakeDraftState | null,
  analysis: RemakeAnalysisState | null,
  product: ReferenceProduct | null,
  confirmations: RemakeConfirmations,
): RemakeCheckItem[] {
  const checks: RemakeCheckItem[] = []

  // 1. 标题 / 副标题 / 行动语
  if (!draft) {
    checks.push({ id: 'copy-title', label: '标题与行动语', level: 'fail', detail: '请先选择产品（示例）并填写主标题、副标题与行动语' })
  } else {
    const missing = [
      !draft.headline.trim() ? '主标题' : '',
      !draft.subline.trim() ? '副标题' : '',
      !draft.callToAction.trim() ? '行动语' : '',
    ].filter(Boolean)
    if (missing.length > 0) {
      checks.push({ id: 'copy-title', label: '标题与行动语', level: 'fail', detail: `还缺：${missing.join('、')}（主标题、副标题、行动语为必填）` })
    } else if (draft.headline.trim().length > 18) {
      checks.push({ id: 'copy-title', label: '标题与行动语', level: 'warn', detail: '主标题较长，小尺寸下可能换行；建议控制在 18 字内' })
    } else {
      checks.push({ id: 'copy-title', label: '标题与行动语', level: 'pass', detail: '主标题、副标题与行动语已填写' })
    }
  }

  // 2. 卖点条
  if (!draft || draft.points.length === 0) {
    checks.push({ id: 'copy-points', label: '卖点条', level: 'fail', detail: '至少填写一条卖点，格式：标题｜说明' })
  } else if (draft.points.some((point) => !point.title.trim())) {
    checks.push({ id: 'copy-points', label: '卖点条', level: 'fail', detail: '卖点条里有缺少标题的行，请补全或删除' })
  } else if (draft.points.length > 3) {
    checks.push({ id: 'copy-points', label: '卖点条', level: 'warn', detail: `已填写 ${draft.points.length} 条卖点，版式预览较紧凑，建议精简到 3 条内` })
  } else {
    checks.push({ id: 'copy-points', label: '卖点条', level: 'pass', detail: `已填写 ${draft.points.length} 条卖点，版式预览已同步` })
  }

  // 3. 产品资料
  if (!product) {
    checks.push({ id: 'product', label: '产品资料', level: 'fail', detail: '请先在顶部选择一个产品（示例）' })
  } else if (product.status === 'missing-materials') {
    checks.push({ id: 'product', label: '产品资料', level: 'warn', detail: '产品资料不完整（缺资料示例）：缺少资料、卖点与实拍，成图前需人工核对' })
  } else if (product.status === 'empty') {
    checks.push({ id: 'product', label: '产品资料', level: 'fail', detail: '当前产品没有可用的示例资料' })
  } else {
    checks.push({ id: 'product', label: '产品资料', level: 'pass', detail: `产品资料完整：${product.name}（虚构示例）` })
  }

  // 4. 拆解完整度
  if (!analysis || analysis.status === 'idle') {
    checks.push({ id: 'analysis', label: '拆解完整度', level: 'fail', detail: '还没有参考海报拆解示例' })
  } else if (analysis.status === 'loading') {
    checks.push({ id: 'analysis', label: '拆解完整度', level: 'fail', detail: '参考海报拆解示例加载中，请稍候' })
  } else if (analysis.status === 'failed') {
    checks.push({ id: 'analysis', label: '拆解完整度', level: 'fail', detail: '参考海报拆解示例加载失败，请重试示例拆解' })
  } else {
    const pending = REMAKE_DETAIL_FIELDS.some(({ key }) => analysis[key].includes('待核对'))
    if (pending) {
      checks.push({ id: 'analysis', label: '拆解完整度', level: 'warn', detail: '拆解里还有「待核对」项，复刻前建议对照参考海报补全' })
    } else {
      checks.push({ id: 'analysis', label: '拆解完整度', level: 'pass', detail: '构图、色彩、陈列、背景、光影、字体与装饰均已拆解' })
    }
  }

  // 5. 版权与原创
  if (allConfirmedRemake(confirmations)) {
    checks.push({ id: 'copyright', label: '版权与原创', level: 'pass', detail: '已确认不复用原品牌素材、不照搬受版权保护元素、成图产品与实拍一致' })
  } else {
    checks.push({
      id: 'copyright',
      label: '版权与原创',
      level: 'warn',
      detail: '请勾选下方三项原创与保真确认（原品牌 Logo/商品/文案不复用、不照搬受版权元素、成图产品与实拍一致）',
    })
  }

  return checks
}

/* ------------------------------------------------------------------ */
/* 预置样张 / 历史 / 提示词                                             */
/* ------------------------------------------------------------------ */

export interface RemakeGeneratedState {
  sampleId: string
  imageId: string
  title: string
  templateLabel: string
  versionLabel: string
  size: ReferencePosterSizeId
  note: string
}

/** 生成只切换到与当前画幅一致的预置样张（每种画幅各有一张共享成品样张）。 */
export function pickSamplePosterForDraft(draft: RemakeDraftState): ReferencePoster {
  return samplePosters.find((poster) => poster.size === draft.size) ?? samplePosters[0]!
}

export interface RemakeHistoryPreset {
  id: string
  title: string
  templateLabel: string
  kindLabel: string
  size: ReferencePosterSizeId
  versionLabel: string
  imageId: string
}

export const REMAKE_HISTORY_PRESETS: readonly RemakeHistoryPreset[] = samplePosters.map((poster) => ({
  id: poster.id,
  title: poster.title,
  templateLabel: poster.templateLabel,
  kindLabel: POSTER_KINDS.find((kind) => kind.id === poster.kind)?.label ?? poster.kind,
  size: poster.size,
  versionLabel: poster.versionLabel,
  imageId: poster.previewImageId,
}))

function strengthLabel(value: RemakeStrength): string {
  return REMAKE_STRENGTH_OPTIONS.find((item) => item.id === value)?.label ?? value
}

function compositionLabel(value: RemakeComposition): string {
  return REMAKE_COMPOSITION_OPTIONS.find((item) => item.id === value)?.label ?? value
}

function titlePositionLabel(value: RemakeTitlePosition): string {
  return REMAKE_TITLE_POSITION_OPTIONS.find((item) => item.id === value)?.label ?? value
}

/** 原页“高级：复制复刻提示词到外部工具（手动模式）”的提示词文本（纯文本示例）。 */
export function buildRemakePrompt(draft: RemakeDraftState, analysis: RemakeAnalysisState): string {
  const points = draft.points
    .map((point, index) => `  ${index + 1}. ${point.title}${point.desc ? `：${point.desc}` : ''}`)
    .join('\n')
  return `你是一名资深电商视觉设计师与海报复刻专家。请复刻我上传的「参考海报」，把其中的原商品、原品牌信息全部替换为我的产品「${draft.productName}」，输出一张围绕我的产品重新设计的商业海报。

【参考海报拆解（已确认）】
- 参考强度：${strengthLabel(analysis.strength)}
- 构图：${compositionLabel(analysis.composition)}
- 标题位置：${titlePositionLabel(analysis.titlePosition)}
- 主色板：背景 ${analysis.bg} / 文字 ${analysis.fg} / 强调色 ${analysis.accent}（参考图取色：${analysis.palette.join('、') || '未取到'}）
- 产品陈列：${analysis.productDisplay}
- 背景环境：${analysis.background}
- 光影：${analysis.lighting}
- 字体气质：${analysis.fontMood}
- 装饰与留白：${analysis.decoration}

【必须替换成的我的文案】
- 产品名称：${draft.productName}${draft.brand ? `（品牌：${draft.brand}）` : ''}
- 徽标：${draft.badge || '（无）'}
- 主标题：${draft.headline}
- 副标题：${draft.subline}
- 卖点：
${points || '  （无）'}
- 行动语：${draft.callToAction || '（无）'}
- 脚注：${draft.footnote || '（无）'}
- 落款：${draft.signature}

【画面输出参数】
- 比例：${draft.size}
- 风格：高端商业摄影 + 专业电商海报设计

【最高优先级原则】
1. 我的产品参考图具有最高优先级：严格保留产品真实造型、比例、包装结构、颜色、材质、标签、Logo、文字区域、配件与数量；不得重新设计包装、修改 Logo 或改变商品造型。
2. 参考海报只决定构图、色彩体系、视觉节奏、光影与信息层级，不决定我的商品长什么样。
3. 参考海报中的原商品、原品牌 Logo、品牌名、原文案、价格、二维码、活动信息全部删除，不得保留或混淆；不得照搬原海报中受版权保护的角色、插画或独特标识。
4. 成图必须让人感觉与参考海报属于同一种视觉设计方向，但画面是围绕我的产品重新完成的商业设计，不是简单贴图。
5. 中文文字必须清晰准确，不编造功效、数据、认证或奖项；复杂小字拿不准时宁可留白，或交给工作台文字层叠加。
6. 若参考风格与我的产品品类冲突，保留构图/灯光/配色/层级，把不合理的品类元素替换为适合我的产品的视觉表达。

参考图：图 1 = 参考海报（只借鉴设计逻辑）；图 2 起 = 我的产品实拍（商品身份唯一依据）。`
}

/** HTML 导出弹层里展示的纯文本摘要（不是 HTML 文件，也不下载）。 */
export function buildExportSummary(
  draft: RemakeDraftState,
  analysis: RemakeAnalysisState,
  generated: RemakeGeneratedState | null,
): string {
  const meta = getRemakeSizeMeta(draft.size)
  const points = draft.points.map((point, index) => `${index + 1}. ${point.title}${point.desc ? `｜${point.desc}` : ''}`)
  return [
    '【海报复刻 · HTML 导出预览（纯文本示例）】',
    '导出类型：HTML 版式（仅 UI 预览，不会生成、保存或下载文件）',
    `产品：${draft.productName}${draft.brand ? `（${draft.brand}）` : ''}`,
    `画幅：${draft.size} · ${meta.width} × ${meta.height} px`,
    `主色：背景 ${analysis.bg} / 文字 ${analysis.fg} / 强调 ${analysis.accent}`,
    `拆解：${strengthLabel(analysis.strength)} · ${compositionLabel(analysis.composition)} · 标题${titlePositionLabel(analysis.titlePosition)}`,
    `徽标：${draft.badge || '（无）'}`,
    `主标题：${draft.headline.replace(/\n/g, ' / ')}`,
    `副标题：${draft.subline || '（无）'}`,
    `卖点：${points.length > 0 ? points.join('；') : '（未填写）'}`,
    `行动语：${draft.callToAction || '（未填写）'}`,
    `脚注：${draft.footnote || '（无）'} · 落款：${draft.signature || '（无）'}`,
    generated
      ? `生成结果：预置示例样张「${generated.title}」（${generated.templateLabel} · ${generated.size}）`
      : '生成结果：尚未生成示例结果',
    '说明：真实 HTML 文件与图片导出未连接；本摘要只作界面演示。',
  ].join('\n')
}

/* ------------------------------------------------------------------ */
/* 状态                                                                 */
/* ------------------------------------------------------------------ */

export interface RemakeSavedWork {
  id: string
  title: string
  meta: string
  savedAtLabel: string
  draft: RemakeDraftState
  analysis: RemakeAnalysisState
  reference: RemakeReferenceState | null
  generated: RemakeGeneratedState | null
  view: RemakeView
  step: RemakeStepId
}

export type RemakeDialog =
  | { type: 'reference-picker' }
  | { type: 'history'; filter: RemakeHistoryFilter }
  | { type: 'export'; format: RemakeExportFormat }
  | null

export interface PosterRemakeState {
  productId: string | null
  reference: RemakeReferenceState | null
  analysis: RemakeAnalysisState
  draft: RemakeDraftState | null
  step: RemakeStepId
  confirmations: RemakeConfirmations
  generated: RemakeGeneratedState | null
  view: RemakeView
  generating: boolean
  savedWorks: RemakeSavedWork[]
  savedCounter: number
  dialog: RemakeDialog
  historyFilter: RemakeHistoryFilter
  notice: UiPreviewNotice | null
}

export type PosterRemakeAction =
  | { type: 'select-product'; productId: string | null }
  | { type: 'choose-reference'; sampleId: string; simulateFailure?: boolean }
  | { type: 'analysis-resolved' }
  | { type: 'analysis-failed' }
  | { type: 'retry-analysis' }
  | { type: 'show-analysis-failure' }
  | { type: 'clear-reference' }
  | { type: 'go-step'; step: RemakeStepId }
  | { type: 'select-breakdown-item'; itemId: string }
  | { type: 'update-breakdown-item'; itemId: string; value: string }
  | { type: 'set-analysis-option'; key: 'strength' | 'composition' | 'titlePosition'; value: string }
  | { type: 'set-analysis-detail'; key: RemakeDetailKey; value: string }
  | { type: 'select-analysis-color'; key: 'bg' | 'fg' | 'accent'; value: string }
  | { type: 'select-swatch'; value: string }
  | { type: 'autofill-analysis' }
  | { type: 'pick-copy'; copyId: string }
  | { type: 'select-source'; sourceId: RemakeSourceId }
  | { type: 'update-draft'; patch: RemakeDraftPatch }
  | { type: 'toggle-confirm'; key: RemakeConfirmKey; checked?: boolean }
  | { type: 'begin-generate' }
  | { type: 'generate-resolved' }
  | { type: 'cancel-generate' }
  | { type: 'switch-view'; view: RemakeView }
  | { type: 'save-work' }
  | { type: 'open-work'; workId: string }
  | { type: 'delete-work'; workId: string }
  | { type: 'open-reference-picker' }
  | { type: 'open-history'; filter?: RemakeHistoryFilter }
  | { type: 'set-history-filter'; filter: RemakeHistoryFilter }
  | { type: 'open-export'; format: RemakeExportFormat }
  | { type: 'close-dialog' }
  | { type: 'copy-prompt-notice' }
  | { type: 'reset-all' }

export function createInitialPosterRemakeState(): PosterRemakeState {
  const product = demoProductList[0]!
  return {
    productId: product.id,
    reference: null,
    analysis: createIdleAnalysis(),
    draft: buildDraftForProduct(product, 'copy-selling', '3:4'),
    step: 'reference',
    confirmations: createConfirmations(),
    generated: null,
    view: 'layout',
    generating: false,
    savedWorks: [],
    savedCounter: 0,
    dialog: null,
    historyFilter: 'all',
    notice: null,
  }
}

export function getSelectedProduct(state: PosterRemakeState): ReferenceProduct | null {
  if (!state.productId) return null
  return demoProductList.find((product) => product.id === state.productId) ?? null
}

export function getRemakeChecks(state: PosterRemakeState): RemakeCheckItem[] {
  return runRemakeChecks(state.draft, state.analysis, getSelectedProduct(state), state.confirmations)
}

/** 步骤锁：返回无法进入该步骤的原因；null 表示可进入。 */
export function getStepBlockReason(state: PosterRemakeState, step: RemakeStepId): string | null {
  if (step === 'reference') return null
  if (!state.reference) return '还没有选择参考海报（示例）'
  if (step === 'breakdown') return null
  if (state.analysis.status !== 'ready') return '参考海报拆解尚未完成'
  if (!state.draft) return '还没有选择产品（示例）'
  return null
}

/** 返回无法进入“示例生成”的原因；null 表示可生成（仅切到预置样张）。 */
export function getGenerateBlockReason(state: PosterRemakeState): string | null {
  if (!state.reference) return '请先选择一张示例参考海报'
  if (state.analysis.status === 'idle') return '参考海报尚未拆解'
  if (state.analysis.status === 'loading') return '参考海报拆解示例加载中，请稍候'
  if (state.analysis.status === 'failed') return '参考海报拆解失败，请先重试示例拆解'
  if (!state.draft) return '请先在顶部选择一个产品（示例）'
  if (state.generating) return '示例样张拼装中…'
  const checks = getRemakeChecks(state)
  if (checks.some((item) => item.level === 'fail')) return '质检有未通过项，请先修改文案'
  if (!allConfirmedRemake(state.confirmations)) return '请先在第 4 步完成三项版权与质检确认'
  return null
}

export function canGenerateRemake(state: PosterRemakeState): boolean {
  return getGenerateBlockReason(state) === null
}

/* ------------------------------------------------------------------ */
/* 克隆（作品库快照与共享样例隔离）                                       */
/* ------------------------------------------------------------------ */

function cloneDraft(draft: RemakeDraftState): RemakeDraftState {
  return { ...draft, points: draft.points.map((point) => ({ ...point })) }
}

function cloneAnalysis(analysis: RemakeAnalysisState): RemakeAnalysisState {
  return {
    ...analysis,
    palette: [...analysis.palette],
    colorNotes: [...analysis.colorNotes],
    layoutNotes: [...analysis.layoutNotes],
    textNotes: [...analysis.textNotes],
    items: cloneBreakdownItems(analysis.items),
  }
}

function cloneReference(reference: RemakeReferenceState | null): RemakeReferenceState | null {
  return reference ? { ...reference } : null
}

function cloneGenerated(generated: RemakeGeneratedState | null): RemakeGeneratedState | null {
  return generated ? { ...generated } : null
}

/* ------------------------------------------------------------------ */
/* 草稿字段归一化                                                        */
/* ------------------------------------------------------------------ */

interface DraftPatchResult {
  draft: RemakeDraftState
  changedContent: boolean
  changedSize: boolean
  targetLabel: string
}

function applyDraftPatch(current: RemakeDraftState, patch: RemakeDraftPatch): DraftPatchResult {
  const next: RemakeDraftState = { ...current, points: current.points }
  let changedContent = false
  let changedSize = false
  let targetLabel = ''

  const markContent = (label: string) => {
    changedContent = true
    if (!targetLabel) targetLabel = label
  }

  if (patch.badge !== undefined) {
    const value = clampText(patch.badge, REMAKE_FIELD_LIMITS.badge)
    if (value !== next.badge) {
      next.badge = value
      markContent(DRAFT_FIELD_LABELS.badge ?? '徽标')
    }
  }
  if (patch.headline !== undefined) {
    const value = clampText(patch.headline, REMAKE_FIELD_LIMITS.headline)
    if (value !== next.headline) {
      next.headline = value
      markContent(DRAFT_FIELD_LABELS.headline ?? '主标题')
    }
  }
  if (patch.subline !== undefined) {
    const value = clampText(patch.subline, REMAKE_FIELD_LIMITS.subline)
    if (value !== next.subline) {
      next.subline = value
      markContent(DRAFT_FIELD_LABELS.subline ?? '副标题')
    }
  }
  if (patch.points !== undefined) {
    const value = normalizePoints(patch.points)
    if (pointsToText(value) !== pointsToText(next.points) || value.length !== next.points.length) {
      next.points = value
      markContent(DRAFT_FIELD_LABELS.points ?? '卖点条')
    }
  }
  if (patch.callToAction !== undefined) {
    const value = clampText(patch.callToAction, REMAKE_FIELD_LIMITS.callToAction)
    if (value !== next.callToAction) {
      next.callToAction = value
      markContent(DRAFT_FIELD_LABELS.callToAction ?? '行动语')
    }
  }
  if (patch.footnote !== undefined) {
    const value = clampText(patch.footnote, REMAKE_FIELD_LIMITS.footnote)
    if (value !== next.footnote) {
      next.footnote = value
      markContent(DRAFT_FIELD_LABELS.footnote ?? '脚注')
    }
  }
  if (patch.signature !== undefined) {
    const value = clampText(patch.signature, REMAKE_FIELD_LIMITS.signature)
    if (value !== next.signature) {
      next.signature = value
      markContent(DRAFT_FIELD_LABELS.signature ?? '落款')
    }
  }
  if (patch.size !== undefined && isValidSize(patch.size) && patch.size !== next.size) {
    next.size = patch.size
    changedSize = true
    if (!targetLabel) targetLabel = DRAFT_FIELD_LABELS.size ?? '画面比例'
  }
  if (patch.sourceId !== undefined && REMAKE_SOURCE_OPTIONS.some((item) => item.id === patch.sourceId) && patch.sourceId !== next.sourceId) {
    next.sourceId = patch.sourceId
  }

  if (!changedContent && !changedSize && patch.sourceId === undefined) return { draft: current, changedContent, changedSize, targetLabel }
  if (changedContent) next.copyId = 'custom'
  return { draft: next, changedContent, changedSize, targetLabel }
}

/* ------------------------------------------------------------------ */
/* Reducer                                                              */
/* ------------------------------------------------------------------ */

function withNotice(state: PosterRemakeState, notice: UiPreviewNotice): PosterRemakeState {
  return { ...state, notice }
}

const HEX_COLOR = /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/

export function posterRemakeReducer(state: PosterRemakeState, action: PosterRemakeAction): PosterRemakeState {
  switch (action.type) {
    case 'reset-all': {
      const next = createInitialPosterRemakeState()
      return withNotice(next, createPreviewNotice('重置示例', { effect: '已恢复到未选择参考海报的初始示例状态（产品默认 AI超级助理）。' }))
    }

    case 'select-product': {
      const product = action.productId ? demoProductList.find((item) => item.id === action.productId) ?? null : null
      if (action.productId && !product) {
        return withNotice(state, createPreviewNotice('切换产品', { effect: '没有找到该示例产品，保持当前选择不变。' }))
      }
      if ((state.productId ?? null) === (product?.id ?? null)) return state
      if (!product) {
        const nextStep: RemakeStepId = state.step === 'quality-check' || state.step === 'copy' ? 'copy' : state.step
        return withNotice(
          {
            ...state,
            productId: null,
            draft: null,
            generated: null,
            view: 'layout',
            generating: false,
            dialog: null,
            step: nextStep,
          },
          previewNotice('select-product', {
            target: '无产品空态示例',
            effect: '已切换到无产品空态示例：右侧预览回到空态，文案不可编辑；可在顶部重新选择示例产品。',
          }),
        )
      }
      const size = state.draft?.size ?? '3:4'
      const preferredCopyId = state.draft && state.draft.copyId !== 'custom' ? state.draft.copyId : 'copy-selling'
      const draft = buildDraftForProduct(product, preferredCopyId, size)
      return withNotice(
        {
          ...state,
          productId: product.id,
          draft,
          generated: null,
          view: 'layout',
          generating: false,
          dialog: null,
        },
        previewNotice('select-product', {
          target: product.name,
          effect:
            product.status === 'missing-materials'
              ? '已切到缺资料示例：文案回到未填完的初始状态（卖点条、行动语待补），可手动填写字段。'
              : '已切换到该示例产品的默认文案草稿（仅本地预览，依据虚构示例资料）。',
        }),
      )
    }

    case 'choose-reference': {
      const sample = REMAKE_REFERENCE_SAMPLES.find((item) => item.id === action.sampleId)
      if (!sample) {
        return withNotice(state, createPreviewNotice('选择参考海报', { effect: '没有找到该示例参考图，当前状态不变。' }))
      }
      const reference = referenceStateFromSample(sample)
      const analysis: RemakeAnalysisState = {
        ...createIdleAnalysis(),
        posterId: sample.posterId,
        ratio: sample.size,
        status: 'loading',
        simulatedFailure: Boolean(action.simulateFailure),
      }
      const draft = state.draft ? { ...state.draft, size: sample.size } : null
      const failureNote = action.simulateFailure
        ? `已选中「${sample.name}」，并准备了加载失败示例；只做本地示例切换，不会读取图片像素或调用 OCR。`
        : `已选中本地示例参考图「${sample.name}」（${sample.width} × ${sample.height}px · ${sample.size}），正在做示例拆解。`
      return withNotice(
        {
          ...state,
          reference,
          analysis,
          draft,
          step: 'breakdown',
          generated: null,
          view: 'layout',
          generating: false,
          dialog: null,
        },
        previewNotice('select-reference-poster', { target: sample.name, effect: failureNote }),
      )
    }

    case 'analysis-resolved': {
      if (!state.reference || state.analysis.status !== 'loading') return state
      if (state.analysis.simulatedFailure) {
        return withNotice(
          {
            ...state,
            analysis: {
              ...state.analysis,
              status: 'failed',
              errorMessage: '示例拆解失败：模拟取色与比例识别超时。本次演示没有发起任何真实请求，可点「重试拆解示例」继续。',
            },
          },
          createPreviewNotice('拆解参考海报', {
            target: state.reference.name,
            effect: '已进入加载失败示例；点「重试拆解示例」回到示例加载，或换一张参考海报。',
          }),
        )
      }
      const preset = buildAnalysisPreset(state.reference.posterId)
      if (!preset) {
        return withNotice(
          {
            ...state,
            analysis: {
              ...state.analysis,
              status: 'failed',
              errorMessage: '没有该参考图的示例拆解数据（UI 预览）。',
            },
          },
          createPreviewNotice('拆解参考海报', { target: state.reference.name, effect: '没有该参考图的示例拆解数据，当前保持失败示例。' }),
        )
      }
      const analysis: RemakeAnalysisState = {
        ...preset,
        posterId: state.reference.posterId,
        status: 'ready',
        simulatedFailure: false,
        errorMessage: null,
        selectedItemId: null,
        lastEditedItemId: null,
      }
      return withNotice(
        { ...state, analysis },
        previewNotice('analyze-reference-poster', {
          target: state.reference.name,
          effect: `已切换到示例拆解：${analysis.ratio} 比例、${analysis.palette.length} 个取色、${analysis.items.length} 条拆解点，可继续核对与编辑。`,
        }),
      )
    }

    case 'analysis-failed': {
      if (!state.reference || state.analysis.status !== 'loading') return state
      return withNotice(
        {
          ...state,
          analysis: {
            ...state.analysis,
            status: 'failed',
            errorMessage: '示例拆解失败：模拟取色与比例识别超时。本次演示没有发起任何真实请求，可点「重试拆解示例」继续。',
          },
        },
        createPreviewNotice('拆解参考海报', {
          target: state.reference.name,
          effect: '已展示加载失败示例；可点「重试拆解示例」重新体验示例加载。',
        }),
      )
    }

    case 'retry-analysis': {
      if (!state.reference) {
        return withNotice(state, createPreviewNotice('重试拆解示例', { effect: '请先选择一张示例参考海报，再重试拆解。' }))
      }
      return withNotice(
        {
          ...state,
          analysis: {
            ...state.analysis,
            posterId: state.reference.posterId,
            ratio: state.reference.size,
            status: 'loading',
            simulatedFailure: false,
            errorMessage: null,
          },
        },
        createPreviewNotice('重试拆解示例', {
          target: state.reference.name,
          effect: '已重新进入示例拆解加载；不会读取真实图片或调用 OCR / AI。',
        }),
      )
    }

    case 'show-analysis-failure': {
      if (!state.reference) {
        return withNotice(state, createPreviewNotice('查看拆解失败示例', { effect: '请先选择一张示例参考海报，再查看拆解失败示例。' }))
      }
      return withNotice(
        {
          ...state,
          step: 'breakdown',
          dialog: null,
          analysis: {
            ...state.analysis,
            posterId: state.reference.posterId,
            ratio: state.reference.size,
            status: 'loading',
            simulatedFailure: true,
            errorMessage: null,
          },
        },
        createPreviewNotice('查看拆解失败示例', {
          target: state.reference.name,
          effect: '已重新进入示例加载，稍后会展示失败示例（仅 UI 预览，无真实请求）。',
        }),
      )
    }

    case 'clear-reference': {
      return withNotice(
        {
          ...state,
          reference: null,
          analysis: createIdleAnalysis(),
          generated: null,
          view: 'layout',
          generating: false,
          step: 'reference',
          dialog: null,
        },
        createPreviewNotice('清空参考海报', {
          effect: '已清空参考海报与拆解示例，回到未选择状态；产品与文案草稿保留，可重新选择示例参考图。',
        }),
      )
    }

    case 'go-step': {
      const reason = getStepBlockReason(state, action.step)
      if (reason) {
        return withNotice(state, createPreviewNotice('切换步骤', { effect: `${reason}，暂时无法进入该步骤。` }))
      }
      if (state.step === action.step) return state
      return { ...state, step: action.step }
    }

    case 'select-breakdown-item': {
      if (state.analysis.status !== 'ready') return state
      const item = state.analysis.items.find((entry) => entry.id === action.itemId)
      if (!item || state.analysis.selectedItemId === item.id) return state
      return withNotice(
        { ...state, analysis: { ...state.analysis, selectedItemId: item.id } },
        createPreviewNotice('选择拆解要点', {
          target: `${item.label}：${item.value}`,
          effect: item.editable
            ? `已选中该拆解点，可在下方直接修改（当前${item.note ? `说明：${item.note}` : '为可编辑示例'}）。`
            : `已选中该拆解点；它是自动识别示例，不可编辑（${item.note}）。`,
        }),
      )
    }

    case 'update-breakdown-item': {
      if (state.analysis.status !== 'ready') return state
      const item = state.analysis.items.find((entry) => entry.id === action.itemId)
      if (!item || !item.editable) return state
      const value = clampText(action.value, REMAKE_FIELD_LIMITS.breakdownValue)
      if (value === item.value) return state
      return withNotice(
        {
          ...state,
          analysis: {
            ...state.analysis,
            lastEditedItemId: item.id,
            items: state.analysis.items.map((entry) => (entry.id === item.id ? { ...entry, value } : entry)),
          },
        },
        previewNotice('edit-breakdown', {
          target: item.label,
          effect: '已更新为该示例文本，拆解与预览同步变化（仅当前页面状态，不会写回共享样例）。',
        }),
      )
    }

    case 'set-analysis-option': {
      if (state.analysis.status !== 'ready') return state
      const { key, value } = action
      let label = ''
      if (key === 'strength' && REMAKE_STRENGTH_OPTIONS.some((item) => item.id === value)) {
        if (state.analysis.strength === value) return state
        label = REMAKE_STRENGTH_OPTIONS.find((item) => item.id === value)?.label ?? value
        return withNotice(
          { ...state, analysis: { ...state.analysis, strength: value as RemakeStrength } },
          previewNotice('edit-breakdown', {
            target: '复刻强度',
            effect: `已把「复刻强度」切换为「${label}」，版式预览与提示词同步更新（本地演示，不调用生图）。`,
          }),
        )
      }
      if (key === 'composition' && REMAKE_COMPOSITION_OPTIONS.some((item) => item.id === value)) {
        if (state.analysis.composition === value) return state
        label = REMAKE_COMPOSITION_OPTIONS.find((item) => item.id === value)?.label ?? value
        return withNotice(
          { ...state, analysis: { ...state.analysis, composition: value as RemakeComposition } },
          previewNotice('edit-breakdown', {
            target: '构图',
            effect: `已把「构图」切换为「${label}」，右侧版式预览同步变化。`,
          }),
        )
      }
      if (key === 'titlePosition' && REMAKE_TITLE_POSITION_OPTIONS.some((item) => item.id === value)) {
        if (state.analysis.titlePosition === value) return state
        label = REMAKE_TITLE_POSITION_OPTIONS.find((item) => item.id === value)?.label ?? value
        return withNotice(
          { ...state, analysis: { ...state.analysis, titlePosition: value as RemakeTitlePosition } },
          previewNotice('edit-breakdown', {
            target: '标题位置',
            effect: `已把「标题位置」切换为「${label}」，右侧版式预览同步变化。`,
          }),
        )
      }
      return state
    }

    case 'set-analysis-detail': {
      if (state.analysis.status !== 'ready') return state
      if (!REMAKE_DETAIL_FIELDS.some((item) => item.key === action.key)) return state
      const value = clampText(action.value, REMAKE_FIELD_LIMITS.analysisDetail)
      if (value === state.analysis[action.key]) return state
      return withNotice(
        {
          ...state,
          analysis: { ...state.analysis, [action.key]: value },
        },
        previewNotice('edit-breakdown', {
          target: DETAIL_LABELS[action.key],
          effect: `已更新「${DETAIL_LABELS[action.key]}」的示例描述，质检与提示词会同步更新。`,
        }),
      )
    }

    case 'select-analysis-color': {
      if (state.analysis.status !== 'ready') return state
      const { key, value } = action
      if (!HEX_COLOR.test(value)) return state
      if (state.analysis[key] === value) return state
      const label = key === 'bg' ? '背景色' : key === 'fg' ? '文字色' : '强调色'
      return withNotice(
        { ...state, analysis: { ...state.analysis, [key]: value } },
        previewNotice('edit-breakdown', {
          target: label,
          effect: `已把${label}调整为 ${value}，右侧版式预览同步更新（仅本地颜色）。`,
        }),
      )
    }

    case 'select-swatch': {
      if (state.analysis.status !== 'ready') return state
      if (!state.analysis.palette.includes(action.value)) return state
      if (state.analysis.accent === action.value) return state
      return withNotice(
        { ...state, analysis: { ...state.analysis, accent: action.value } },
        previewNotice('edit-breakdown', {
          target: `强调色 ${action.value}`,
          effect: '已把该取色设为强调色，右侧版式预览与提示词同步更新。',
        }),
      )
    }

    case 'autofill-analysis': {
      if (state.analysis.status !== 'ready') return state
      return withNotice(
        {
          ...state,
          analysis: {
            ...state.analysis,
            ...REMAKE_FILLED_DETAILS,
          },
        },
        previewNotice('edit-breakdown', {
          target: '更多细节',
          effect: '已把「待核对」项补为示例描述，可继续手动修改；质检提示项会同步更新。',
        }),
      )
    }

    case 'pick-copy': {
      const copy = posterCopyById[action.copyId]
      if (!copy) {
        return withNotice(state, createPreviewNotice('选择文案草稿', { effect: '没有找到该示例文案草稿，当前状态不变。' }))
      }
      const product = getSelectedProduct(state)
      if (!state.draft || !product) {
        return withNotice(
          state,
          createPreviewNotice('选择文案草稿', {
            target: copy.label,
            effect: '当前为无产品空态，请先在顶部选择一个示例产品，再选择文案草稿。',
          }),
        )
      }
      const draft = buildDraftFromCopy(product, copy, state.draft.size)
      return withNotice(
        { ...state, draft },
        previewNotice('edit-remake-copy', {
          target: copy.label,
          effect: '已切换为该示例文案草稿并同步到右侧版式预览，可继续编辑字段；不会读取真实产品档案。',
        }),
      )
    }

    case 'select-source': {
      if (!state.draft) {
        return withNotice(state, createPreviewNotice('切换资料来源', { effect: '请先选择产品并准备文案草稿。' }))
      }
      const source = REMAKE_SOURCE_OPTIONS.find((item) => item.id === action.sourceId)
      if (!source) return state
      if (state.draft.sourceId === source.id) return state
      return withNotice(
        { ...state, draft: { ...state.draft, sourceId: source.id } },
        createPreviewNotice('切换资料来源', {
          target: source.label,
          effect: '只更新「资料来源」的展示标记，用于演示从产品档案选起点；不会读取真实产品档案。',
        }),
      )
    }

    case 'update-draft': {
      if (!state.draft) return state
      const result = applyDraftPatch(state.draft, action.patch)
      if (result.draft === state.draft) return state
      const notice = result.changedContent
        ? previewNotice('edit-remake-copy', {
            target: result.targetLabel || '文案字段',
            effect: '已更新本地示例文案，右侧版式预览同步变化（不会写入真实档案或持久存储）。',
          })
        : previewNotice('switch-size', {
            target: result.draft.size,
            effect: `画面比例已切换为 ${result.draft.size}，右侧版式预览同步调整；示例样张需重新点击生成切换。`,
          })
      return withNotice({ ...state, draft: result.draft }, notice)
    }

    case 'toggle-confirm': {
      if (!REMAKE_CONFIRM_KEYS.includes(action.key)) return state
      const current = state.confirmations[action.key]
      const nextValue = action.checked ?? !current
      if (nextValue === current) return state
      const label = REMAKE_CONFIRM_OPTIONS.find((item) => item.key === action.key)?.label ?? action.key
      return withNotice(
        { ...state, confirmations: { ...state.confirmations, [action.key]: nextValue } },
        previewNotice('toggle-remake-confirm', {
          target: label,
          effect: `该项已${nextValue ? '勾选' : '取消勾选'}；三项全部勾选且质检无未通过项后，才可切换到预置示例样张。`,
        }),
      )
    }

    case 'begin-generate': {
      if (state.generating) return state
      const reason = getGenerateBlockReason(state)
      if (reason) {
        let step: RemakeStepId = state.step
        if (!state.reference) step = 'reference'
        else if (state.analysis.status !== 'ready') step = 'breakdown'
        else if (!state.draft) step = 'copy'
        else step = 'quality-check'
        return withNotice(
          { ...state, step },
          createPreviewNotice('质检生成复刻海报', {
            target: state.draft?.productName,
            effect: `未能进入示例生成：${reason}。请按提示补齐后重试。`,
          }),
        )
      }
      const draft = state.draft!
      const sample = pickSamplePosterForDraft(draft)
      return withNotice(
        { ...state, generating: true, dialog: null },
        previewNotice('generate-remake', {
          target: draft.productName,
          effect: `正在拼装预置示例样张「${sample.title}」；不会调用 Codex、AI 或任何模型。`,
        }),
      )
    }

    case 'generate-resolved': {
      if (!state.generating || !state.draft) return state
      const draft = state.draft
      const sample = pickSamplePosterForDraft(draft)
      const image = getSafeDemoImage(sample.previewImageId)
      if (!image) {
        return withNotice(
          { ...state, generating: false },
          createPreviewNotice('质检生成复刻海报', {
            effect: '预置示例样张图片缺失，未能切换；没有调用任何生成服务。',
          }),
        )
      }
      const generated: RemakeGeneratedState = {
        sampleId: sample.id,
        imageId: sample.previewImageId,
        title: sample.title,
        templateLabel: sample.templateLabel,
        versionLabel: sample.versionLabel,
        size: sample.size,
        note: `预置示例样张 · ${sample.templateLabel} · 与当前编辑文案或取色可能不同，仅用于版式对照。`,
      }
      return withNotice(
        { ...state, generating: false, generated, view: 'ai' },
        previewNotice('generate-remake', {
          target: draft.productName,
          effect: `已切换到预置示例样张「${sample.title}」（${sample.templateLabel} · ${sample.size}）；它是固定示例，与你的编辑文案可能不同。`,
        }),
      )
    }

    case 'cancel-generate': {
      if (!state.generating) return state
      return withNotice(
        { ...state, generating: false },
        createPreviewNotice('取消示例生成', { effect: '已停止示例样张拼装，可重新点击「直接生成海报」；没有调用任何生成服务。' }),
      )
    }

    case 'switch-view': {
      if (action.view === state.view) return state
      if (!state.generated) {
        return withNotice(
          state,
          createPreviewNotice('切换版式与 AI 对照', {
            effect: '尚无预置示例结果：请先在第 4 步完成三项确认并点击「直接生成海报」。',
          }),
        )
      }
      return withNotice(
        { ...state, view: action.view },
        previewNotice('switch-remake-view', {
          target: action.view === 'ai' ? '生成结果' : '版式预览',
          effect:
            action.view === 'ai'
              ? '已切换到预置成品样张视图（静态示例图）。'
              : '已切换到实时版式预览（随当前文案、拆解与配色更新）。',
        }),
      )
    }

    case 'save-work': {
      if (!state.draft || state.analysis.status !== 'ready') {
        return withNotice(
          state,
          createPreviewNotice('保存复刻作品', { effect: '当前尚无可保存的文案或拆解示例，请先完成参考海报与文案步骤。' }),
        )
      }
      const counter = state.savedCounter + 1
      const title = (state.draft.headline.split('\n')[0] || state.draft.productName || '海报复刻').trim().slice(0, 24)
      const work: RemakeSavedWork = {
        id: `saved-remake-${counter}`,
        title,
        meta: `${state.draft.productName} · ${state.draft.size} · 本次会话保存`,
        savedAtLabel: `示例时间 · 第 ${counter} 次保存`,
        draft: cloneDraft(state.draft),
        analysis: cloneAnalysis(state.analysis),
        reference: cloneReference(state.reference),
        generated: cloneGenerated(state.generated),
        view: state.generated ? state.view : 'layout',
        step: state.step,
      }
      return withNotice(
        { ...state, savedWorks: [work, ...state.savedWorks], savedCounter: counter },
        previewNotice('save-remake', {
          target: title,
          effect: '已加入「作品库」的本次会话示例（仅当前页面，刷新即清除），可在作品库或复刻历史中重新打开。',
        }),
      )
    }

    case 'open-work': {
      const saved = state.savedWorks.find((work) => work.id === action.workId)
      if (saved) {
        const productExists = demoProductList.some((product) => product.id === saved.draft.productId)
        return withNotice(
          {
            ...state,
            productId: productExists ? saved.draft.productId : DEMO_PRODUCT_ID,
            draft: cloneDraft(saved.draft),
            analysis: cloneAnalysis(saved.analysis),
            reference: cloneReference(saved.reference),
            generated: cloneGenerated(saved.generated),
            view: saved.view,
            step: saved.step,
            generating: false,
            confirmations: createConfirmations(),
            dialog: null,
          },
          createPreviewNotice('打开复刻历史', {
            target: saved.title,
            effect: '已恢复该示例作品保存时的文案、拆解与预览（本次会话内保存）；三项确认已重置，生成前需要重新勾选。',
          }),
        )
      }
      const poster = samplePosters.find((item) => item.id === action.workId)
      if (poster) {
        const primary = REMAKE_REFERENCE_SAMPLES[0]!
        const preset = buildAnalysisPreset(primary.posterId)
        const image = getSafeDemoImage(poster.previewImageId)
        const product = demoProductList.find((item) => item.id === poster.productId) ?? demoProductList[0]!
        const copy = posterCopyById[poster.copyId]
        if (!preset || !image || !copy) {
          return withNotice(state, createPreviewNotice('打开复刻历史', { effect: '该预置历史样张的示例数据不完整，未更改当前预览。' }))
        }
        const draft = buildDraftFromCopy(product, copy, poster.size)
        const generated: RemakeGeneratedState = {
          sampleId: poster.id,
          imageId: poster.previewImageId,
          title: poster.title,
          templateLabel: poster.templateLabel,
          versionLabel: poster.versionLabel,
          size: poster.size,
          note: `预置示例样张 · ${poster.templateLabel} · 与当前编辑文案或取色可能不同，仅用于版式对照。`,
        }
        return withNotice(
          {
            ...state,
            productId: product.id,
            draft,
            analysis: { ...preset, status: 'ready', simulatedFailure: false, errorMessage: null, selectedItemId: null, lastEditedItemId: null },
            reference: referenceStateFromSample(primary),
            generated,
            view: 'ai',
            step: 'quality-check',
            generating: false,
            confirmations: createConfirmations(),
            dialog: null,
          },
          createPreviewNotice('打开复刻历史', {
            target: poster.title,
            effect: `已打开预置历史样张「${poster.title}」（${poster.templateLabel} · ${poster.size}）；三项确认已重置，可切回「版式预览」查看实时版式。`,
          }),
        )
      }
      return withNotice(state, createPreviewNotice('打开复刻历史', { effect: '该历史作品已不存在，未更改当前预览。' }))
    }

    case 'delete-work': {
      const work = state.savedWorks.find((item) => item.id === action.workId)
      if (!work) return state
      return withNotice(
        { ...state, savedWorks: state.savedWorks.filter((item) => item.id !== action.workId) },
        createPreviewNotice('移除示例作品', {
          target: work.title,
          effect: '已从本次预览的「作品库」中移除，不会影响任何真实存储。',
        }),
      )
    }

    case 'open-reference-picker': {
      return withNotice(
        { ...state, dialog: { type: 'reference-picker' } },
        createPreviewNotice('选择示例参考图', { effect: '已打开本地示例参考图弹层；不会读取或上传本机文件。' }),
      )
    }

    case 'open-history': {
      const filter = action.filter ?? state.historyFilter
      return withNotice(
        { ...state, dialog: { type: 'history', filter }, historyFilter: filter },
        previewNotice('open-remake-history', { effect: '已打开复刻历史弹层；预置样张与本次保存都只在本页展示。' }),
      )
    }

    case 'set-history-filter': {
      if (action.filter !== 'all' && action.filter !== 'presets' && action.filter !== 'saved') return state
      const dialog = state.dialog?.type === 'history' ? { type: 'history' as const, filter: action.filter } : state.dialog
      return { ...state, historyFilter: action.filter, dialog }
    }

    case 'open-export': {
      if (!state.draft || state.analysis.status !== 'ready') {
        return withNotice(
          state,
          createPreviewNotice('导出复刻作品', { effect: '当前尚无可导出的文案或拆解示例，请先完成前几步。' }),
        )
      }
      if (action.format === 'png' && getRemakeChecks(state).some((item) => item.level === 'fail')) {
        return withNotice(
          state,
          createPreviewNotice('导出 PNG', { target: state.draft.productName, effect: '质检有未通过项，请先在「质检生成」修改文案后再试。' }),
        )
      }
      const target = state.draft.productName
      return withNotice(
        { ...state, dialog: { type: 'export', format: action.format } },
        previewNotice('export-remake', {
          target,
          effect:
            action.format === 'png'
              ? '已打开 PNG 导出预览弹层（界面演示）；不会生成、保存或下载图片文件。'
              : '已打开 HTML 导出预览弹层（界面演示）；不会生成、保存或下载文件。',
        }),
      )
    }

    case 'close-dialog': {
      if (!state.dialog) return state
      return { ...state, dialog: null }
    }

    case 'copy-prompt-notice': {
      return withNotice(
        state,
        createPreviewNotice('复制复刻提示词', {
          effect: '已展开页面内的示例提示词，可手动选择文本；UI 预览不会写入剪贴板或调用外部工具。',
        }),
      )
    }

    default:
      return state
  }
}
