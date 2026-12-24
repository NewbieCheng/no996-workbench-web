/**
 * Static options and limits for the Xiaohongshu studio.
 *
 * These are display/business choices only: no permissions, services or
 * secrets live here. Pure normalization and derivation live in model.ts.
 */

export type ExpressionStyle = 'dry_goods' | 'seeding' | 'story' | 'review'
export type BriefLength = 'short' | 'standard' | 'long'
export type VoiceTone = 'bestie' | 'professional' | 'humorous'
export type XhsContentMode = 'image_text' | 'article'
export type WorkMode = 'advanced' | 'wizard'
export type HandoffState = 'idle' | 'sending' | 'done' | 'error'
export type XhsTask = 'generate' | 'rewrite' | 'angles' | 'outline'
export type XhsRunTask = 'generate' | 'rewrite' | 'angles' | 'outline' | 'image'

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

export const XHS_TAG_MAX = 10
export const XHS_TAG_LENGTH_MAX = 16
export const XHS_TITLE_MAX = 40
export const XHS_ARTICLE_TITLE_MAX = 64

export const XHS_STRUCTURE_OPTIONS: readonly {
  readonly value: string
  readonly label: string
  readonly expressionStyle: ExpressionStyle | null
}[] = [
  { value: '', label: '自动匹配', expressionStyle: null },
  { value: '问题痛点型', label: '问题痛点型', expressionStyle: 'seeding' },
  { value: '清单干货型', label: '清单干货型', expressionStyle: 'dry_goods' },
  { value: '经验复盘型', label: '经验复盘型', expressionStyle: 'story' },
  { value: '对比避坑型', label: '对比避坑型', expressionStyle: 'review' },
  { value: '案例拆解型', label: '案例拆解型', expressionStyle: 'review' },
]

export const SUGGESTION_STARTERS: readonly string[] = [
  '从读者的一句提问开始，再补充你的回答',
  '可以从读者的一句提问开始，再补充你的回答、产品细节和想配的照片。',
  '先讲一个具体场景，再给可执行的做法',
  '把选择标准讲清，方便读者自查',
]
