/**
 * U5 电商详情页 · 本地预览模型（纯逻辑，无 React / DOM / 网络 / 存储）。
 *
 * 数据只来自 `src/local/ui-reference` 的共享只读样例；这里的函数只做复制、
 * 组装、编辑与校验，供 DetailPage.tsx 和 Node 测试共同使用。函数参数不作就地修改，
 * 返回值与共享导出对象完全分离。
 */
import {
  DETAIL_FRAMEWORKS,
  DETAIL_THEME_BY_ID,
  DETAIL_THEMES,
  demoCognition,
  demoImages,
  demoProduct,
  demoSceneImages,
  demoSellingPoints,
  demoSourcePhotos,
  detailCopyVersions,
  detailHandoffByProduct,
  detailScreens,
  productById,
} from '../../local/ui-reference/index.ts'
import type {
  ReferenceDetailCopyVersion,
  ReferenceDetailCopyVersionId,
  ReferenceDetailFrameworkId,
  ReferenceDetailHistoryItem,
  ReferenceDetailScreen,
  ReferenceDetailThemeId,
  ReferenceImage,
  ReferenceDetailScreenLayout,
} from '../../local/ui-reference/index.ts'

/* ------------------------------------------------------------------ */
/* 常量与本地视图类型                                                   */
/* ------------------------------------------------------------------ */

/** 详情页成稿设计宽度（与外部导出 750px 长图一致）。 */
export const DETAIL_WIDTH = 750
/** 右侧手机预览的可视宽度。 */
export const PREVIEW_WIDTH = 330
/** 750px 成稿缩进 330px 手机框时的缩放比例。 */
export const PREVIEW_SCALE = PREVIEW_WIDTH / DETAIL_WIDTH
/** 至少保留的分屏数（与外部「详情页至少保留 3 屏」一致）。 */
export const MIN_DETAIL_SCREENS = 3

export type DetailStepNumber = 1 | 2 | 3 | 4 | 5
export type DetailPreviewMode = 'wire' | 'visual'
export type DetailLayoutId = ReferenceDetailScreenLayout
export type DetailImageRole = 'hero-product' | 'detail' | 'scene' | 'none'
export type DetailExportMode = 'full' | 'screens' | 'html'

export const LAYOUT_LABELS: Record<DetailLayoutId, string> = {
  hero: '首屏大图 + 大标题',
  split: '左文右图分栏',
  cards: '三张卖点卡',
  quote: '证据 / 引述强调',
  specs: '规格表 + 行动按钮',
  cta: '收尾行动卡',
}

export const IMAGE_ROLE_LABELS: Record<DetailImageRole, string> = {
  'hero-product': '产品主图',
  detail: '细节特写',
  scene: '场景图',
  none: '不放图（纯版式）',
}

/** 框架 → 进入第 3 步时默认选中的文案版本（与共享样例「场景代入 = B 版」一致）。 */
export const FRAMEWORK_COPY_DEFAULT: Record<ReferenceDetailFrameworkId, ReferenceDetailCopyVersionId> = {
  'pain-point': 'A',
  scenario: 'B',
  'ingredient-proof': 'C',
}

/** 合规检查禁用词（仅作演示提示，不是完整广告法审查）。 */
export const BANNED_WORDS: readonly string[] = [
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
  '稳赚不赔',
  '零风险',
  '立马见效',
]

export interface DetailHandoffSellingPoint {
  title: string
  benefit: string
  evidence: string
}

/**
 * 资料交接卡的本地可编辑视图：在共享 `ReferenceDetailHandoffCard` 的字段外，
 * 补上外部原页可编辑的定位 / 价格 / 规格 / 阻力 / 事实边界 / 沟通主线。
 * 缺资料产品的这些补充栏默认为空，不替它编造资料。
 */
export interface DetailHandoffView {
  productId: string
  productName: string
  brand: string
  category: string
  positioning: string
  price: string
  spec: string
  sellingPoints: DetailHandoffSellingPoint[]
  audiences: string[]
  scenes: string[]
  resistances: string[]
  canSay: string[]
  cannotSay: string[]
  mainline: string
  tone: string
  note: string
  materialsComplete: boolean
  missingMaterials: string[]
  confirmed: boolean
}

export interface DetailVisualAsset {
  id: string
  name: string
  angle: string
  isMain: boolean
  image: ReferenceImage
}

export interface DetailVisualScreen {
  screenId: string
  layout: DetailLayoutId
  imageRole: DetailImageRole
  assetId: string
  prompt: string
}

export interface DetailVisualPlan {
  theme: ReferenceDetailThemeId
  screens: DetailVisualScreen[]
}

export type DetailCheckLevel = 'pass' | 'warn' | 'fail'

export interface DetailCheck {
  id: string
  label: string
  level: DetailCheckLevel
  detail: string
}

export interface DetailStepAccess {
  frameworkReady: boolean
  copiesReady: boolean
  hasPlan: boolean
}

/* ------------------------------------------------------------------ */
/* 本地虚构补充样例（仅演示态，不回写共享底座）                          */
/* ------------------------------------------------------------------ */

const DEMO_HANDOFF_EXTRAS = {
  price: '29,800 元 / 套（示例价格）',
  spec: '一台电脑一套 · 可远程或上门部署（示例规格）',
  resistances: ['AI 写出来会不会不像我？', '我的资料放到线上安不安全？', '买了工具，我自己能用起来吗？'],
  canSay: ['本地部署，一台电脑一套', '用个人经历、产品资料、过往作品当底稿', '按改稿和反馈持续更新写作要求'],
  cannotSay: ['不承诺「治愈」「减肥」等功效', '不使用「最强」「第一」等绝对化用语'],
  mainline: '每次写内容都要把业务重讲一遍——用本地部署的 AI超级助理，先替你写出像本人的初稿。',
} as const

const ALL_SOURCE_PHOTOS = [...demoSourcePhotos, ...demoSceneImages]

/* ------------------------------------------------------------------ */
/* 文本与交接卡                                                         */
/* ------------------------------------------------------------------ */

export function linesText(list: readonly string[]): string {
  return list.join('\n')
}

export function textLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

/**
 * 多行输入框专用：保留行数与末尾空行（刚按回车时不会被受控值吞掉），
 * 各条内容只做首尾去空白；空行在展示与校验时再过滤。
 */
export function editableLines(text: string): string[] {
  if (text === '') return []
  return text.split('\n').map((line) => line.trim())
}

export function formatSellingPointLines(points: readonly DetailHandoffSellingPoint[]): string {
  return points.map((item) => [item.title, item.benefit, item.evidence].filter(Boolean).join('｜')).join('\n')
}

export function parseSellingPointLines(text: string): DetailHandoffSellingPoint[] {
  return editableLines(text).map((line) => {
    const [title = '', benefit = '', evidence = ''] = line.split(/[｜|]/).map((part) => part.trim())
    return { title, benefit, evidence }
  })
}

/** 从共享样例组装本地交接卡视图；未知产品 ID 回落到演示产品。 */
export function createHandoffView(productId: string): DetailHandoffView {
  const resolvedId = productById[productId] ? productId : demoProduct.id
  const product = productById[resolvedId] ?? demoProduct
  const card = detailHandoffByProduct[resolvedId] ?? detailHandoffByProduct[demoProduct.id]!
  const isDemo = resolvedId === demoProduct.id

  const sellingPoints: DetailHandoffSellingPoint[] = card.sellingPoints.map((line, index) => {
    const point = isDemo ? demoSellingPoints[index] : undefined
    return {
      title: line,
      benefit: point?.description ?? '',
      evidence: point?.evidence ?? '',
    }
  })

  return {
    productId: resolvedId,
    productName: card.productName,
    brand: card.brand,
    category: card.category,
    positioning: isDemo ? demoCognition.positioning || product.tagline : '',
    price: isDemo ? DEMO_HANDOFF_EXTRAS.price : '',
    spec: isDemo ? DEMO_HANDOFF_EXTRAS.spec : '',
    sellingPoints,
    audiences: [...card.targetUsers],
    scenes: isDemo ? [...product.scenarios] : [],
    resistances: isDemo ? [...DEMO_HANDOFF_EXTRAS.resistances] : [],
    canSay: isDemo ? [...DEMO_HANDOFF_EXTRAS.canSay] : [],
    cannotSay: isDemo ? [...DEMO_HANDOFF_EXTRAS.cannotSay] : [],
    mainline: isDemo ? DEMO_HANDOFF_EXTRAS.mainline : '',
    tone: card.tone,
    note: card.note,
    materialsComplete: card.materialsComplete,
    missingMaterials: [...card.missingMaterials],
    confirmed: card.confirmed,
  }
}

/** 交接卡当前缺失的必填字段（与外部 handoffMissing 对应的本地提示）。 */
export function handoffMissingFields(view: DetailHandoffView): string[] {
  const missing: string[] = []
  if (!view.positioning.trim()) missing.push('一句话定位')
  if (view.sellingPoints.length === 0 || view.sellingPoints.every((item) => !item.title.trim())) missing.push('核心卖点')
  if (!view.audiences.some((item) => item.trim())) missing.push('适用人群')
  if (!view.scenes.some((item) => item.trim())) missing.push('消费场景')
  if (!view.resistances.some((item) => item.trim())) missing.push('购买阻力')
  if (!view.canSay.some((item) => item.trim()) && !view.cannotSay.some((item) => item.trim())) missing.push('事实边界')
  return missing
}

/* ------------------------------------------------------------------ */
/* 内容框架 / 文案版本                                                  */
/* ------------------------------------------------------------------ */

export function frameworkLabel(id: ReferenceDetailFrameworkId | ''): string {
  return DETAIL_FRAMEWORKS.find((item) => item.id === id)?.label ?? '未选框架'
}

export function defaultCopyIdForFramework(frameworkId: ReferenceDetailFrameworkId): ReferenceDetailCopyVersionId {
  return FRAMEWORK_COPY_DEFAULT[frameworkId] ?? 'A'
}

export function canConfirmFramework(frameworkId: string, screens: readonly ReferenceDetailScreen[]): boolean {
  return Boolean(DETAIL_FRAMEWORKS.find((item) => item.id === frameworkId)) && screens.length >= MIN_DETAIL_SCREENS
}

export function cloneDetailCopies(): ReferenceDetailCopyVersion[] {
  return detailCopyVersions.map((copy) => ({
    ...copy,
    paragraphs: [...copy.paragraphs],
    bullets: [...copy.bullets],
  }))
}

function cloneCopy(copy: ReferenceDetailCopyVersion): ReferenceDetailCopyVersion {
  return { ...copy, paragraphs: [...copy.paragraphs], bullets: [...copy.bullets] }
}

export function patchCopyVersion(
  copies: readonly ReferenceDetailCopyVersion[],
  id: ReferenceDetailCopyVersionId,
  patch: Partial<Omit<ReferenceDetailCopyVersion, 'id'>>,
): ReferenceDetailCopyVersion[] {
  return copies.map((copy) => {
    if (copy.id !== id) return cloneCopy(copy)
    return {
      ...copy,
      ...patch,
      id: copy.id,
      paragraphs: patch.paragraphs ? [...patch.paragraphs] : [...copy.paragraphs],
      bullets: patch.bullets ? [...patch.bullets] : [...copy.bullets],
    }
  })
}

/** 「重新生成这一版」只恢复共享样例里的预置文案，不调用模型、不改事实。 */
export function resetCopyVersion(
  copies: readonly ReferenceDetailCopyVersion[],
  id: ReferenceDetailCopyVersionId,
): ReferenceDetailCopyVersion[] {
  const base = detailCopyVersions.find((copy) => copy.id === id)
  if (!base) return copies.map(cloneCopy)
  return copies.map((copy) => (copy.id === id ? cloneCopy(base) : cloneCopy(copy)))
}

export function isCopyEdited(copy: ReferenceDetailCopyVersion): boolean {
  const base = detailCopyVersions.find((item) => item.id === copy.id)
  if (!base) return false
  return (
    base.label !== copy.label ||
    base.angle !== copy.angle ||
    base.title !== copy.title ||
    base.subtitle !== copy.subtitle ||
    base.cta !== copy.cta ||
    linesText(base.paragraphs) !== linesText(copy.paragraphs) ||
    linesText(base.bullets) !== linesText(copy.bullets)
  )
}

/* ------------------------------------------------------------------ */
/* 分屏线框                                                             */
/* ------------------------------------------------------------------ */

export function cloneDetailScreens(): ReferenceDetailScreen[] {
  return detailScreens.map((screen, index) => ({
    ...screen,
    index,
    bullets: [...screen.bullets],
  }))
}

export function reindexScreens(screens: readonly ReferenceDetailScreen[]): ReferenceDetailScreen[] {
  return screens.map((screen, index) => ({
    ...screen,
    index,
    bullets: [...screen.bullets],
  }))
}

export function createExtraScreen(screens: readonly ReferenceDetailScreen[], id: string): ReferenceDetailScreen {
  return {
    id,
    index: screens.length,
    role: '补充卖点',
    layout: 'cards',
    title: '新的一屏（示例）',
    body: '补充说明，可在左侧直接编辑。',
    bullets: ['补充要点 1', '补充要点 2'],
    imageId: '',
    note: '新增示例屏，未连接真实生成',
  }
}

export function appendScreen(screens: readonly ReferenceDetailScreen[], id: string): ReferenceDetailScreen[] {
  return reindexScreens([...screens, createExtraScreen(screens, id)])
}

export function moveScreen(
  screens: readonly ReferenceDetailScreen[],
  index: number,
  direction: -1 | 1,
): ReferenceDetailScreen[] {
  const target = index + direction
  if (index < 0 || index >= screens.length || target < 0 || target >= screens.length) {
    return reindexScreens(screens)
  }
  const next = [...screens]
  const current = next[index]!
  next[index] = next[target]!
  next[target] = current
  return reindexScreens(next)
}

export function removeScreen(screens: readonly ReferenceDetailScreen[], index: number): ReferenceDetailScreen[] {
  if (screens.length <= MIN_DETAIL_SCREENS || index < 0 || index >= screens.length) {
    return reindexScreens(screens)
  }
  return reindexScreens(screens.filter((_, screenIndex) => screenIndex !== index))
}

export function patchScreen(
  screens: readonly ReferenceDetailScreen[],
  index: number,
  patch: Partial<Omit<ReferenceDetailScreen, 'id' | 'index'>>,
): ReferenceDetailScreen[] {
  if (index < 0 || index >= screens.length) return reindexScreens(screens)
  return reindexScreens(
    screens.map((screen, screenIndex) => {
      if (screenIndex !== index) return screen
      return {
        ...screen,
        ...patch,
        id: screen.id,
        index: screenIndex,
        bullets: patch.bullets ? [...patch.bullets] : [...screen.bullets],
      }
    }),
  )
}

/**
 * 把选中文案版本的标题、副标题、正文段与卖点映射到分屏线框（示意）：
 * - 第 1 屏（首屏）：主标题 / 副标题 / 卖点
 * - 第 2 屏（痛点共鸣）：正文第 1 段
 * - 第 3 屏（卖点拆解）：卖点条目
 * - 第 4 屏（场景证明）：正文第 2 段
 * 之后第 4 步的直接编辑以分屏状态为准；行动语由 `copy.cta` 直接渲染在最后一屏。
 */
export function applyCopyToScreens(
  screens: readonly ReferenceDetailScreen[],
  copy: ReferenceDetailCopyVersion,
): ReferenceDetailScreen[] {
  const heroTitle = copy.title
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('')
  const firstParagraph = copy.paragraphs[0] ?? ''
  const secondParagraph = copy.paragraphs[1] ?? firstParagraph

  return screens.map((screen, index) => {
    if (index === 0) {
      return { ...screen, title: heroTitle, body: copy.subtitle, bullets: [...copy.bullets] }
    }
    if (index === 1) return { ...screen, body: firstParagraph || screen.body }
    if (index === 2) return { ...screen, bullets: [...copy.bullets] }
    if (index === 3) return { ...screen, body: secondParagraph || screen.body }
    return { ...screen, bullets: [...screen.bullets] }
  })
}

/* ------------------------------------------------------------------ */
/* 视觉资产与逐屏视觉                                                   */
/* ------------------------------------------------------------------ */

/** 当前产品的本地只读示例图资产；缺资料产品没有产品图，返回空数组。 */
export function buildDetailAssets(productId: string): DetailVisualAsset[] {
  const product = productById[productId]
  if (!product || product.imageIds.length === 0) return []
  const assets: DetailVisualAsset[] = []
  const seen = new Set<string>()
  for (const imageId of product.imageIds) {
    if (seen.has(imageId)) continue
    seen.add(imageId)
    const image = demoImages[imageId]
    if (!image) continue
    const photo = ALL_SOURCE_PHOTOS.find((item) => item.id === imageId)
    const label = photo?.label ?? image.label
    assets.push({
      id: imageId,
      name: photo?.sceneLabel ? `${label} · ${photo.sceneLabel}` : label,
      angle: photo?.angle ?? 'scene',
      isMain: Boolean(photo?.isMain),
      image,
    })
  }
  return assets
}

function pickAsset(assets: readonly DetailVisualAsset[], preferAngles: readonly string[]): DetailVisualAsset | null {
  if (assets.length === 0) return null
  for (const angle of preferAngles) {
    const found = assets.find((item) => item.angle === angle)
    if (found) return found
  }
  return assets.find((item) => item.isMain) ?? assets[0] ?? null
}

/** 指定图位角色时的首选本地资产 id；没有资产时返回空字符串（界面显示占位）。 */
export function pickAssetIdForRole(role: DetailImageRole, assets: readonly DetailVisualAsset[]): string {
  if (role === 'none') return ''
  const prefer =
    role === 'hero-product'
      ? ['front', 'angle-45', 'package']
      : role === 'detail'
        ? ['detail', 'angle-45', 'front']
        : ['scene', 'front']
  return pickAsset(assets, prefer)?.id ?? ''
}

export function defaultVisualForScreen(
  screen: ReferenceDetailScreen,
  index: number,
  assets: readonly DetailVisualAsset[],
): { layout: DetailLayoutId; imageRole: DetailImageRole; assetId: string } {
  const layout = screen.layout
  const explicit = assets.find((item) => item.id === screen.imageId) ?? null
  let imageRole: DetailImageRole
  let asset: DetailVisualAsset | null = explicit

  if (index === 0 || layout === 'hero') {
    imageRole = 'hero-product'
    asset = explicit ?? pickAsset(assets, ['front', 'angle-45'])
  } else if (layout === 'split') {
    imageRole = 'detail'
    asset = explicit ?? pickAsset(assets, ['detail', 'angle-45', 'front'])
  } else if (layout === 'cards') {
    imageRole = 'hero-product'
    asset = explicit ?? pickAsset(assets, ['front', 'angle-45', 'side'])
  } else if (layout === 'quote') {
    asset = explicit ?? pickAsset(assets, ['scene'])
    imageRole = asset ? 'scene' : 'none'
  } else if (layout === 'specs') {
    imageRole = explicit ? 'detail' : 'none'
    asset = explicit
  } else if (layout === 'cta') {
    imageRole = 'hero-product'
    asset = explicit ?? pickAsset(assets, ['front', 'package', 'angle-45'])
  } else {
    imageRole = explicit ? 'hero-product' : 'none'
    asset = explicit
  }

  return {
    layout,
    imageRole,
    assetId: imageRole === 'none' ? '' : asset?.id ?? '',
  }
}

export interface ScreenPromptOptions {
  assetName?: string
  total?: number
  cta?: string
}

/** 单屏生图提示词：只接受受控的示例字段，拼成给人阅读 / 复制的纯文本，不执行也不输出 HTML。 */
export function buildScreenPrompt(
  screen: ReferenceDetailScreen,
  index: number,
  layout: DetailLayoutId,
  themeId: ReferenceDetailThemeId,
  imageRole: DetailImageRole,
  options: ScreenPromptOptions = {},
): string {
  const theme = DETAIL_THEME_BY_ID[themeId] ?? DETAIL_THEMES[0]!
  const isLast = options.total ? index === options.total - 1 : false
  const imageLine =
    imageRole === 'none'
      ? `${IMAGE_ROLE_LABELS.none}（不放产品图，用纯版式与色块）`
      : `${IMAGE_ROLE_LABELS[imageRole]}${options.assetName ? `（${options.assetName}）` : '（未选到产品图资产，使用占位）'}`
  const textLines = [
    `标题：${screen.title}`,
    screen.body.trim() ? `正文：${screen.body.trim()}` : '',
    ...screen.bullets.filter(Boolean).map((line, i) => `条目 ${i + 1}：${line}`),
    isLast && options.cta?.trim() ? `行动语：${options.cta.trim()}` : '',
  ].filter(Boolean)

  return `你是资深电商详情页设计师。请为下面这一屏生成 750px 宽的竖版电商详情页单屏图。

【单屏信息】
- 屏序号：第 ${index + 1} 屏（${screen.role || '未命名角色'}）
- 版式：${LAYOUT_LABELS[layout]}
- 风格主题：${theme.label}（背景 ${theme.background} / 主文字 ${theme.foreground} / 强调色 ${theme.accent}）
- 产品图位：${imageLine}

【文字层（必须逐字准确，不增不减、不改写、不编造）】
${textLines.map((line) => `- ${line}`).join('\n') || '- （本屏暂无文字）'}

【画面要求】
1. 输出宽度 750px，高度 900–1200px，竖版手机详情页；文字全部清晰可读，不出现乱码、错字或多余小字。
2. 配色严格使用上面的背景 / 主文字 / 强调色；标题最大，条目用卡片或编号列表，留白充分。
3. 若带产品图位：严格保留产品的真实造型、颜色、材质、包装结构与上面的文字；不编造功效、数据、认证、奖项、客户评价或优惠信息。
4. 复杂小字拿不准时宁可留白，复杂文字交给 HTML 排版层，不要在图中硬写。
5. 不出现与当前屏无关的品牌 Logo、水印或二维码。`
}

export function buildVisualPlan(
  screens: readonly ReferenceDetailScreen[],
  assets: readonly DetailVisualAsset[],
  themeId: ReferenceDetailThemeId,
  copy?: ReferenceDetailCopyVersion,
): DetailVisualPlan {
  return {
    theme: themeId,
    screens: screens.map((screen, index) => {
      const preset = defaultVisualForScreen(screen, index, assets)
      const asset = preset.assetId ? assets.find((item) => item.id === preset.assetId) : undefined
      return {
        screenId: screen.id,
        layout: preset.layout,
        imageRole: preset.imageRole,
        assetId: preset.assetId,
        prompt: buildScreenPrompt(screen, index, preset.layout, themeId, preset.imageRole, {
          assetName: asset?.name,
          total: screens.length,
          cta: copy?.cta,
        }),
      }
    }),
  }
}

/** 修改某一屏的版式 / 图位 / 资产，只重算这一屏的提示词；切换成「不放图」时清空资产。 */
export function patchVisualScreen(
  plan: DetailVisualPlan,
  screens: readonly ReferenceDetailScreen[],
  assets: readonly DetailVisualAsset[],
  index: number,
  patch: Partial<Pick<DetailVisualScreen, 'layout' | 'imageRole' | 'assetId'>>,
  copy?: ReferenceDetailCopyVersion,
): DetailVisualPlan {
  const screen = screens[index]
  const current = plan.screens[index]
  if (!screen || !current) return plan

  const layout = patch.layout ?? current.layout
  const imageRole = patch.imageRole ?? current.imageRole
  const hasAssetPatch = Object.prototype.hasOwnProperty.call(patch, 'assetId')
  const roleChanged = patch.imageRole !== undefined && patch.imageRole !== current.imageRole
  let assetId = imageRole === 'none' ? '' : hasAssetPatch ? patch.assetId ?? '' : current.assetId
  if (imageRole !== 'none') {
    if (assetId && !assets.some((item) => item.id === assetId)) {
      assetId = ''
    }
    // 明确把资产改成空字符串表示「无图 / 文字占位」，应保留占位而不是自动补图。
    if (!assetId && roleChanged && !hasAssetPatch) {
      assetId = pickAssetIdForRole(imageRole, assets)
    }
  } else {
    assetId = ''
  }
  const asset = assetId ? assets.find((item) => item.id === assetId) : undefined
  const next: DetailVisualScreen = {
    screenId: screen.id,
    layout,
    imageRole,
    assetId,
    prompt: buildScreenPrompt(screen, index, layout, plan.theme, imageRole, {
      assetName: asset?.name,
      total: screens.length,
      cta: copy?.cta,
    }),
  }
  return { ...plan, screens: plan.screens.map((item, itemIndex) => (itemIndex === index ? next : item)) }
}

/** 主题 / 文案 / 分屏变化后，按屏 id 保留已选版式与图位并重算全部提示词。 */
export function refreshVisualPlan(
  plan: DetailVisualPlan,
  screens: readonly ReferenceDetailScreen[],
  assets: readonly DetailVisualAsset[],
  themeId: ReferenceDetailThemeId,
  copy?: ReferenceDetailCopyVersion,
): DetailVisualPlan {
  return {
    theme: themeId,
    screens: screens.map((screen, index) => {
      const current = plan.screens.find((item) => item.screenId === screen.id) ?? plan.screens[index]
      let layout: DetailLayoutId
      let imageRole: DetailImageRole
      let assetId: string
      if (current) {
        layout = current.layout
        imageRole = current.imageRole
        assetId = imageRole === 'none' ? '' : current.assetId
      } else {
        const preset = defaultVisualForScreen(screen, index, assets)
        layout = preset.layout
        imageRole = preset.imageRole
        assetId = preset.assetId
      }
      if (imageRole === 'none') assetId = ''
      // 保留用户明确选择的文字占位（空 assetId）；只丢弃已不存在的资产 id。
      else if (assetId && !assets.some((item) => item.id === assetId)) assetId = ''
      const asset = assetId ? assets.find((item) => item.id === assetId) : undefined
      return {
        screenId: screen.id,
        layout,
        imageRole,
        assetId,
        prompt: buildScreenPrompt(screen, index, layout, themeId, imageRole, {
          assetName: asset?.name,
          total: screens.length,
          cta: copy?.cta,
        }),
      }
    }),
  }
}

/* ------------------------------------------------------------------ */
/* 质检、步骤访问、导出命名、历史                                       */
/* ------------------------------------------------------------------ */

/** 从交接卡「不能写」中提取带引号的禁用表述，与外部 forbiddenTerms 同样的示例语义。 */
export function forbiddenTermsFrom(lines: readonly string[]): string[] {
  const terms: string[] = []
  const joined = lines.join('；')
  for (const match of joined.matchAll(/[「『“"]([^」』”"]+)[」』”"]/g)) {
    for (const part of match[1]!.split(/[、，,]/)) {
      if (part.trim()) terms.push(part.trim())
    }
  }
  const noPromise = joined.match(/不承诺([^；。]+?)(?:等|$)/)
  if (noPromise) {
    // 已用引号列出的词由上面的分支提取；这里只处理「不承诺 A、B」这类无引号写法。
    const plain = noPromise[1]!.replace(/[「『“"][^」』”"]*[」』”"]/g, '、')
    for (const part of plain.split(/[、，,]/)) {
      if (part.trim().length >= 2) terms.push(part.trim())
    }
  }
  return [...new Set(terms)]
}

export function hasBlockingChecks(checks: readonly DetailCheck[]): boolean {
  return checks.some((item) => item.level === 'fail')
}

const REPEATED_PUNCTUATION = /([，。；：！？])\1|,\s*,| {2,}/

/** 预览版质检：必填、错字标点、合规禁用词、事实边界。只提示，不冒充真实审查。 */
export function runDetailChecks(
  handoff: DetailHandoffView,
  copy: ReferenceDetailCopyVersion,
  screens: readonly ReferenceDetailScreen[],
): DetailCheck[] {
  const checks: DetailCheck[] = []
  const emptyTitles = screens.filter((screen) => !screen.title.trim()).length
  const requiredMissing =
    screens.length < MIN_DETAIL_SCREENS ||
    emptyTitles > 0 ||
    !copy.title.trim() ||
    (!copy.subtitle.trim() && !copy.bullets.some((item) => item.trim()))
  checks.push({
    id: 'required',
    label: '必填文案',
    level: requiredMissing ? 'fail' : 'pass',
    detail: requiredMissing
      ? `至少 ${MIN_DETAIL_SCREENS} 屏、每屏要有标题，并补齐文案主标题与副标题 / 卖点`
      : `${screens.length} 屏齐全，文案有主标题与副标题 / 卖点`,
  })

  const text = [
    copy.title,
    copy.subtitle,
    ...copy.paragraphs,
    ...copy.bullets,
    copy.cta,
    ...screens.flatMap((screen) => [screen.title, screen.body, ...screen.bullets]),
  ].join('\n')
  const badPunctuation = REPEATED_PUNCTUATION.test(text)
  checks.push({
    id: 'typo',
    label: '错字与标点',
    level: badPunctuation ? 'warn' : 'pass',
    detail: badPunctuation ? '发现重复标点或连续空格，请扫一眼' : '未发现重复标点或明显重复字符（成稿后请再人工核对）',
  })

  const hits = BANNED_WORDS.filter((word) => text.includes(word))
  checks.push({
    id: 'compliance',
    label: '合规禁用词',
    level: hits.length > 0 ? 'fail' : 'pass',
    detail:
      hits.length > 0
        ? `出现极限词 / 承诺词：${[...new Set(hits)].join('、')}。请改写为可佐证的表达`
        : '未出现极限词、疗效或收益承诺',
  })

  const forbidden = forbiddenTermsFrom(handoff.cannotSay)
  const boundaryHits: string[] = []
  for (const term of forbidden) {
    if (term.length >= 2 && text.includes(term)) boundaryHits.push(`「${term}」`)
  }
  checks.push({
    id: 'boundary',
    label: '事实边界',
    level: boundaryHits.length > 0 ? 'fail' : forbidden.length === 0 ? 'warn' : 'pass',
    detail:
      boundaryHits.length > 0
        ? `把不能写的表述写进了文案：${boundaryHits.slice(0, 3).join('、')}，请改写或删掉`
        : forbidden.length > 0
          ? `未把 ${forbidden.length} 个禁用表述写进文案`
          : '交接卡没有登记禁用表述，建议补全事实边界',
  })

  return checks
}

export function canJumpToStep(target: DetailStepNumber, current: DetailStepNumber, access: DetailStepAccess): boolean {
  if (target < 1 || target > 5) return false
  if (target === 1) return true
  if (target > current + 1) return false
  if (target === 2) return access.frameworkReady
  if (target === 3 || target === 4) return access.copiesReady
  return access.hasPlan
}

/** 只用于导出预览弹层的文件名 / 分屏命名展示，不触发任何下载或文件写入。 */
export function detailExportFileNames(productName: string, screenCount: number) {
  const safeName = productName.trim() || '产品'
  const count = Math.max(0, Math.floor(screenCount))
  return {
    full: `${safeName}-详情页-750长图.png`,
    zip: `${safeName}-详情页-分屏图（${count}屏）.zip`,
    html: `${safeName}-详情页.html`,
    screens: Array.from({ length: count }, (_, index) => `screen-${String(index + 1).padStart(2, '0')}.png`),
  }
}

/** 在页面内存里追加一条历史示例；不写入 localStorage / IndexedDB，刷新后恢复共享样例。 */
export function createLocalHistoryItem(input: {
  id: string
  title: string
  frameworkId: ReferenceDetailFrameworkId
  copyVersionId: ReferenceDetailCopyVersionId
  themeId: ReferenceDetailThemeId
  versionLabel?: string
}): ReferenceDetailHistoryItem {
  return {
    id: input.id,
    title: input.title,
    framework: input.frameworkId,
    copyVersionId: input.copyVersionId,
    theme: input.themeId,
    previewImageId: `detail-preview-${input.themeId}`,
    versionLabel: input.versionLabel ?? '本页示例 · 未写入存储',
  }
}
