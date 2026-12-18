import type {
  ReferenceDetailFrameworkOption,
  ReferenceDetailStepOption,
  ReferenceDetailTheme,
  ReferenceDetailThemeId,
  ReferenceOutputKindOption,
  ReferencePhotoAngleOption,
  ReferencePosterKindOption,
  ReferencePosterPalette,
  ReferencePosterRemakeStepOption,
  ReferencePosterSizeOption,
  ReferencePosterThemeId,
} from './types.ts'

/** 共享样例里虚构产品的稳定 ID（U1–U5 页面之间传递选择时使用）。 */
export const DEMO_PRODUCT_ID = 'demo-product'
export const MISSING_MATERIALS_PRODUCT_ID = 'missing-materials-product'
export const EMPTY_PRODUCT_ID = 'empty-product'

/** 产品细节图：与外部页面一致的八个拍摄角度。 */
export const PHOTO_ANGLES: readonly ReferencePhotoAngleOption[] = [
  { id: 'front', label: '正面', description: '白底正面主图，展示产品名称与品牌。' },
  { id: 'angle-45', label: '45°', description: '轻微侧转，展示工作台界面与层次。' },
  { id: 'side', label: '侧面', description: '侧面展示，适合搭配参数或卖点排版。' },
  { id: 'back', label: '背面', description: '背面信息区与规格说明示例。' },
  { id: 'top', label: '俯视', description: '俯视展示，突出入口与细节。' },
  { id: 'detail', label: '细节', description: '界面与资料库局部特写。' },
  { id: 'package', label: '包装', description: '整体交付物陈列示例。' },
  { id: 'scene', label: '场景', description: '朋友圈、短视频、公众号等内容创作场景图。' },
]

export const IMAGE_OUTPUT_KINDS: readonly ReferenceOutputKindOption[] = [
  { id: 'white-background', label: '白底主图', description: '干净浅色背景，突出产品本体。' },
  { id: 'scene', label: '场景图', description: '产品融入真实饮用时刻的示例画面。' },
  { id: 'selling-point-annotation', label: '卖点标注图', description: '在示例图上标注核心卖点与引线。' },
]

/** 产品中心的三步结构：1 产品资料 / 2 基础认知 / 3 三份母文档。 */
export const PRODUCT_HUB_STEPS = [
  { id: 'materials', label: '产品资料' },
  { id: 'cognition', label: '基础认知' },
  { id: 'docs', label: '三份母文档' },
] as const

export const POSTER_KINDS: readonly ReferencePosterKindOption[] = [
  { id: 'marketing-scene', label: '营销场景', description: '从朋友圈、短视频、公众号等内容创作场景带入产品。' },
  { id: 'marketing-selling-point', label: '营销卖点', description: '用清晰卖点卡直给利益点与依据。' },
  { id: 'product-ingredient', label: '产品成分', description: '放大原料与工艺，让成分自己说话。' },
]

export const POSTER_SIZES: readonly ReferencePosterSizeOption[] = [
  { id: '3:4', label: '3:4', ratio: '3 / 4', description: '笔记封面与社区种草常用竖版。' },
  { id: '9:16', label: '9:16', ratio: '9 / 16', description: '故事与短视频封面的全屏竖版。' },
  { id: '1:1', label: '1:1', ratio: '1 / 1', description: '信息流与商品主图的方形版。' },
]

export const POSTER_THEMES: readonly ReferencePosterPalette[] = [
  {
    id: 'warm-brown',
    label: '暖棕',
    background: '#f3e8d7',
    surface: '#fbf5ec',
    foreground: '#3b2a1a',
    muted: '#7b6550',
    accent: '#a95f37',
    accentForeground: '#fffaf2',
    border: '#e2d0ba',
  },
  {
    id: 'red-white',
    label: '红白',
    background: '#b52b25',
    surface: '#fbf1e7',
    foreground: '#fff7ef',
    muted: '#f6d9d1',
    accent: '#fff7ef',
    accentForeground: '#8f1f1b',
    border: '#f3d7cd',
  },
  {
    id: 'emerald-green',
    label: '翠绿',
    background: '#0f5c48',
    surface: '#eef7f1',
    foreground: '#f3f8e9',
    muted: '#c4dfd1',
    accent: '#d8f06d',
    accentForeground: '#173a2f',
    border: '#2f7763',
  },
]

export const POSTER_THEME_BY_ID: Record<ReferencePosterThemeId, ReferencePosterPalette> = {
  'warm-brown': POSTER_THEMES[0]!,
  'red-white': POSTER_THEMES[1]!,
  'emerald-green': POSTER_THEMES[2]!,
}

export const POSTER_REMAKE_STEPS: readonly ReferencePosterRemakeStepOption[] = [
  { id: 'reference', label: '参考海报', description: '选择或查看一张虚构参考海报。' },
  { id: 'breakdown', label: '拆解要点', description: '查看色彩、版式与文本区域的可编辑示例拆解。' },
  { id: 'copy', label: '我的文案', description: '从共享样例中选产品与草稿，填写替换文案。' },
  { id: 'quality-check', label: '质检生成', description: '勾选三项确认后，查看预置样张与版式对照。' },
]

export const DETAIL_STEPS: readonly ReferenceDetailStepOption[] = [
  { id: 'handoff', label: '资料交接卡', description: '核对产品、人群、卖点与缺失资料。' },
  { id: 'framework', label: '内容框架', description: '选择痛点到场景的内容叙事骨架。' },
  { id: 'copy', label: '选定文案', description: '对比 A / B / C 三版文案并选定一版。' },
  { id: 'wireframe', label: '分屏线框', description: '查看五屏结构、增删与重排示例。' },
  { id: 'visual', label: '视觉导出', description: '切换主题与逐屏视觉，查看长图样张。' },
]

export const DETAIL_FRAMEWORKS: readonly ReferenceDetailFrameworkOption[] = [
  { id: 'pain-point', label: '痛点直击', description: '先说出“每次都要重讲业务”的冲突，再给出产品解法。' },
  { id: 'scenario', label: '场景代入', description: '从写朋友圈、写脚本等具体时刻带入产品。' },
  { id: 'ingredient-proof', label: '成分实证', description: '先摆交付内容与费用，再用真实口径收束。' },
]

export const DETAIL_THEMES: readonly ReferenceDetailTheme[] = [
  {
    id: 'red-white',
    label: '红白',
    background: '#fff8f4',
    surface: '#ffffff',
    foreground: '#2b1a18',
    muted: '#7d625d',
    accent: '#c7352b',
    accentForeground: '#ffffff',
    border: '#ecd6cf',
  },
  {
    id: 'warm-brown',
    label: '暖棕',
    background: '#f6eee2',
    surface: '#fffaf3',
    foreground: '#3a2a1c',
    muted: '#7b6854',
    accent: '#a8653a',
    accentForeground: '#fffaf3',
    border: '#e3d1bc',
  },
  {
    id: 'deep-blue',
    label: '深蓝',
    background: '#0f1f33',
    surface: '#162c45',
    foreground: '#f2f7fc',
    muted: '#a9bdd0',
    accent: '#f2b84b',
    accentForeground: '#1c2633',
    border: '#294765',
  },
]

export const DETAIL_THEME_BY_ID: Record<ReferenceDetailThemeId, ReferenceDetailTheme> = {
  'red-white': DETAIL_THEMES[0]!,
  'warm-brown': DETAIL_THEMES[1]!,
  'deep-blue': DETAIL_THEMES[2]!,
}

/** 五页 UI 预览的固定标识（与 i18n 的 uiReferencePreviewBadge 保持一致）。 */
export const UI_REFERENCE_LABEL = 'UI 预览'
