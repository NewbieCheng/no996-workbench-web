/**
 * Static options and copy for the WeChat article studio.
 *
 * These are display/business choices only: no permissions, services or
 * secrets live here. Pure normalization and derivation live in model.ts.
 */

export type ExpressionStyle = 'dry_goods' | 'seeding' | 'story' | 'review'
export type BriefLength = 'short' | 'standard' | 'long'
export type VoiceTone = 'bestie' | 'professional' | 'humorous'
export type WechatContentMode = 'article' | 'image_text'
export type WechatLayoutView = 'web' | 'wechat'
export type PreviewDevice = 'mobile' | 'pc'
export type WechatThemeKey = 'green' | 'default' | 'red' | 'purple' | 'dark'
export type ArticleTemplate = 'clean' | 'editorial' | 'warm'
export type WorkMode = 'advanced' | 'wizard'
export type HandoffState = 'idle' | 'sending' | 'done' | 'error'
export type WechatTask = 'generate' | 'rewrite' | 'angles' | 'outline'

export type GlyphName =
  | 'sparkles'
  | 'wand'
  | 'close'
  | 'chevron'
  | 'image'
  | 'send'
  | 'reset'
  | 'shield'
  | 'tag'
  | 'clipboard'
  | 'book'
  | 'search'
  | 'palette'
  | 'lock'

export const EXPRESSION_OPTIONS: readonly {
  readonly value: ExpressionStyle
  readonly label: string
  readonly sub: string
  readonly glyph: GlyphName
}[] = [
  { value: 'dry_goods', label: '干货清单', sub: '步骤清晰·高收藏', glyph: 'clipboard' },
  { value: 'seeding', label: '真诚种草', sub: '痛点直击·高转化', glyph: 'sparkles' },
  { value: 'story', label: '故事心路', sub: '反差起伏·高共鸣', glyph: 'book' },
  { value: 'review', label: '深度测评', sub: '多维对比·避坑指南', glyph: 'search' },
]

export const LENGTH_OPTIONS: readonly { readonly value: BriefLength; readonly label: string }[] = [
  { value: 'short', label: '简短' },
  { value: 'standard', label: '标准' },
  { value: 'long', label: '长文' },
]

export const VOICE_OPTIONS: readonly { readonly value: VoiceTone; readonly label: string }[] = [
  { value: 'bestie', label: '闺蜜亲切' },
  { value: 'professional', label: '专业严谨' },
  { value: 'humorous', label: '幽默风趣' },
]

export const THEMES: readonly { readonly key: WechatThemeKey; readonly name: string; readonly color: string }[] = [
  { key: 'green', name: '清新绿', color: 'var(--dsw-alias-state-success-primary, var(--primary))' },
  { key: 'default', name: '商务蓝', color: 'var(--dsw-alias-state-info-primary, var(--primary))' },
  { key: 'red', name: '热情红', color: 'var(--dsw-alias-state-error-primary, var(--destructive))' },
  {
    key: 'purple',
    name: '优雅紫',
    color:
      'color-mix(in srgb, var(--dsw-alias-state-info-primary, var(--primary)) 55%, var(--dsw-alias-state-error-primary, var(--destructive)))',
  },
  { key: 'dark', name: '极客黑', color: 'var(--dsw-alias-label-primary, var(--foreground))' },
]

export const TEMPLATES: readonly { readonly value: ArticleTemplate; readonly label: string }[] = [
  { value: 'clean', label: '简约商务' },
  { value: 'editorial', label: '人文排版' },
  { value: 'warm', label: '亲切明快' },
]

export const WECHAT_TITLE_MAX = 64

/* 轻选项：产品介绍 / 干货教程 / 观点分享（映射到既有 expressionStyle 契约值）。 */
export type ArticleKind = 'product' | 'tutorial' | 'opinion'
export const ARTICLE_KINDS: readonly {
  readonly value: ArticleKind
  readonly label: string
  readonly expressionStyle: ExpressionStyle
}[] = [
  { value: 'product', label: '产品介绍', expressionStyle: 'seeding' },
  { value: 'tutorial', label: '干货教程', expressionStyle: 'dry_goods' },
  { value: 'opinion', label: '观点分享', expressionStyle: 'review' },
]

export const WECHAT_TIPS = [
  '上面写文章方向，素材里放原话、数据和案例。可指定哪些内容要重点写。',
  '第一行写标题，段落之间空一行。用 ## 标出小标题，用 **包住需要强调的内容**。',
] as const

export const WECHAT_EXAMPLES = [
  '给第一次接触这款产品的顾客写一篇介绍。用三个具体动作讲清楚它是什么、里面有什么、怎么用，语气像当面介绍，别堆术语。',
  '教读者拿到产品后怎么看懂类别、配料和分量。用三个步骤讲清楚，每步只讲一个要点。',
  '从今天的一次讨论出发，聊聊为什么我想让用户打开工具就能开始写。',
] as const
