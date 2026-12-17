/**
 * 五页 UI 参考（U1–U5）共用的只读样例类型。
 *
 * 约定：
 * - 这里只描述“可展示的示例数据”，不代表真实业务数据库或服务契约；
 * - 页面不得把这些样例写回或当作持久化存储；
 * - 需要业务动作时，只能基于页面自己的局部状态展示示例结果，或用
 *   `previewNotice()` 明确提示“UI 预览，未连接真实服务”。
 */

export type UiReferenceLocale = 'zh-CN' | 'en-US'

export type ReferenceProductStatus = 'ready' | 'missing-materials' | 'empty'

export interface ReferenceProductMaterial {
  id: string
  kind: 'text' | 'document' | 'image'
  label: string
  content: string
  status: 'ready' | 'pending' | 'sample'
}

export interface ReferenceProduct {
  id: string
  name: string
  brand: string
  category: string
  tagline: string
  description: string
  targetUsers: string[]
  scenarios: string[]
  sellingPoints: string[]
  tone: string
  status: ReferenceProductStatus
  materials: ReferenceProductMaterial[]
  imageIds: string[]
}

export type ReferenceCognitionStatus = 'not-generated' | 'draft' | 'confirmed'

export interface ReferenceCognition {
  productId: string
  status: ReferenceCognitionStatus
  summary: string
  targetAudience: string
  positioning: string
  tone: string
  keywords: string[]
  confidence: 'low' | 'medium' | 'high' | null
}

export type ReferenceDocId = 'product-master-doc' | 'selling-point-card' | 'user-insight-card'

export interface ReferenceDocSection {
  heading: string
  paragraphs: string[]
}

export interface ReferenceMasterDoc {
  id: ReferenceDocId
  productId: string
  title: string
  summary: string
  sections: ReferenceDocSection[]
  status: 'draft' | 'confirmed'
  versionLabel: string
  updatedLabel: string
}

export interface ReferenceSellingPoint {
  id: string
  title: string
  description: string
  evidence: string
  scenario: string
  priority: 'high' | 'medium'
}

export interface ReferenceInsight {
  id: string
  title: string
  description: string
  quote: string
  opportunity: string
  tag: string
}

export interface ReferenceImage {
  id: string
  label: string
  alt: string
  width: number
  height: number
  /** 仅本机生成的 `data:image/svg+xml` 或同源静态地址；不引用外网热链。 */
  src: string
  palette: string[]
}

export type ReferencePhotoAngleId =
  | 'front'
  | 'angle-45'
  | 'side'
  | 'back'
  | 'top'
  | 'detail'
  | 'package'
  | 'scene'

export interface ReferencePhotoAngleOption {
  id: ReferencePhotoAngleId
  label: string
  description: string
}

export type ReferenceOutputKindId = 'white-background' | 'scene' | 'selling-point-annotation'

export interface ReferenceOutputKindOption {
  id: ReferenceOutputKindId
  label: string
  description: string
}

export interface ReferencePhotoAsset extends ReferenceImage {
  productId: string
  angle: ReferencePhotoAngleId
  role: 'source' | 'output'
  outputKind?: ReferenceOutputKindId
  isMain?: boolean
  sceneLabel?: string
}

export type ReferencePosterKindId =
  | 'marketing-scene'
  | 'marketing-selling-point'
  | 'product-ingredient'

export interface ReferencePosterKindOption {
  id: ReferencePosterKindId
  label: string
  description: string
}

export type ReferencePosterSizeId = '3:4' | '9:16' | '1:1'

export interface ReferencePosterSizeOption {
  id: ReferencePosterSizeId
  label: string
  ratio: string
  description: string
}

export type ReferencePosterThemeId = 'warm-brown' | 'red-white' | 'emerald-green'

export interface ReferencePosterPalette {
  id: ReferencePosterThemeId
  label: string
  background: string
  surface: string
  foreground: string
  muted: string
  accent: string
  accentForeground: string
  border: string
}

export interface ReferencePosterCopy {
  id: string
  label: string
  title: string
  subtitle: string
  bullets: string[]
  callToAction: string
  badge: string
  tone: string
}

export interface ReferencePoster {
  id: string
  productId: string
  title: string
  kind: ReferencePosterKindId
  size: ReferencePosterSizeId
  theme: ReferencePosterThemeId
  copyId: string
  /** 版式里可使用的底层产品 / 场景图。 */
  imageId: string
  /** U0 预渲染的只读样张，用于历史作品 / 对照展示。 */
  previewImageId: string
  status: 'reference' | 'draft' | 'finished'
  versionLabel: string
  templateLabel: string
}

export interface ReferencePosterRemakeStepOption {
  id: 'reference' | 'breakdown' | 'copy' | 'quality-check'
  label: string
  description: string
}

export interface ReferencePosterBreakdownItem {
  id: string
  label: string
  value: string
  dimension: 'color' | 'layout' | 'text'
  note: string
  editable: boolean
}

export interface ReferencePosterAnalysis {
  posterId: string
  status: 'idle' | 'ready'
  summary: string
  colorNotes: string[]
  layoutNotes: string[]
  textNotes: string[]
  items: ReferencePosterBreakdownItem[]
}

export type ReferenceDetailStepId = 'handoff' | 'framework' | 'copy' | 'wireframe' | 'visual'

export interface ReferenceDetailStepOption {
  id: ReferenceDetailStepId
  label: string
  description: string
}

export type ReferenceDetailFrameworkId = 'pain-point' | 'scenario' | 'ingredient-proof'

export interface ReferenceDetailFrameworkOption {
  id: ReferenceDetailFrameworkId
  label: string
  description: string
}

export type ReferenceDetailThemeId = 'red-white' | 'warm-brown' | 'deep-blue'

export interface ReferenceDetailTheme {
  id: ReferenceDetailThemeId
  label: string
  background: string
  surface: string
  foreground: string
  muted: string
  accent: string
  accentForeground: string
  border: string
}

export type ReferenceDetailCopyVersionId = 'A' | 'B' | 'C'

export interface ReferenceDetailHandoffCard {
  productId: string
  productName: string
  brand: string
  category: string
  targetUsers: string[]
  sellingPoints: string[]
  tone: string
  materialsComplete: boolean
  missingMaterials: string[]
  confirmed: boolean
  note: string
}

export interface ReferenceDetailCopyVersion {
  id: ReferenceDetailCopyVersionId
  label: string
  angle: string
  title: string
  subtitle: string
  paragraphs: string[]
  bullets: string[]
  cta: string
}

export type ReferenceDetailScreenLayout = 'hero' | 'split' | 'cards' | 'quote' | 'specs' | 'cta'

export interface ReferenceDetailScreen {
  id: string
  index: number
  role: string
  layout: ReferenceDetailScreenLayout
  title: string
  body: string
  bullets: string[]
  imageId: string
  note: string
}

export interface ReferenceDetailPageSample {
  id: string
  productId: string
  title: string
  framework: ReferenceDetailFrameworkId
  copyVersionId: ReferenceDetailCopyVersionId
  theme: ReferenceDetailThemeId
  handoff: ReferenceDetailHandoffCard
  screens: ReferenceDetailScreen[]
  status: 'sample' | 'draft' | 'finished'
  versionLabel: string
}

export interface ReferenceDetailHistoryItem {
  id: string
  title: string
  framework: ReferenceDetailFrameworkId
  copyVersionId: ReferenceDetailCopyVersionId
  theme: ReferenceDetailThemeId
  previewImageId: string
  versionLabel: string
}
