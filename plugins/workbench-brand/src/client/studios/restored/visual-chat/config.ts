/**
 * Display copy for the four visual pages' shared two-pane shell.
 * Copy only: no receipts, examples-as-results, data or capabilities live here.
 */
import type { VisualPageKind } from './useOfficialImageSession.ts'

export interface VisualTwoPaneCopy {
  readonly pageId: VisualPageKind
  /** Two-digit page index shown as an editorial overline. */
  readonly index: string
  readonly title: string
  /** Large guiding question in the left column when no official session exists yet. */
  readonly startTitle: string
  /** Shorter heading once an official session is bound (less explanation density). */
  readonly boundTitle: string
  /** One-line continuation hint shown instead of the long guide once bound. */
  readonly boundHint: string
  readonly chatLead: string
  readonly chatTips: readonly string[]
  /** Three honest, static steps derived from real session state (never fake progress). */
  readonly steps: readonly [string, string, string]
  readonly emptyTitle: string
  readonly emptyDesc: string
  /** Small overline above the empty-state title. */
  readonly emptyKicker: string
  /** Caption under the pure-line empty gallery sketch (no sample image). */
  readonly emptyCaption: string
  readonly stageLabel: string
  readonly versionPrefix: string
  /** Overline of the right-hand gallery. */
  readonly galleryKicker: string
  /** Short honest boundary note shown beside the gallery kicker. */
  readonly galleryHint: string
  /** Explicit label of the legacy text-plan workbench link. */
  readonly legacyLabel: string
  /** One-line note about what lives in the explicitly labelled legacy workbench. */
  readonly legacyHint: string
  /** Honest one-line description of what the right pane can contain. */
  readonly headHint: string
  /** Accessible name of the right-hand result region. */
  readonly resultAriaLabel: string
}

export const VISUAL_TWO_PANE_COPY: Readonly<Record<VisualPageKind, VisualTwoPaneCopy>> = Object.freeze({
  'product-images': Object.freeze({
    pageId: 'product-images',
    index: '01',
    title: '产品细节图',
    startTitle: '想做哪一张产品图？',
    boundTitle: '继续在官方对话里改这一张',
    boundHint: '在官方对话里接着说修改要求；新图核验通过后会作为新版本保留在右侧画廊。',
    chatLead: '说说产品，想做主图、细节还是场景图；可引用当前产品资料。气质、角度、背景、必须保留的细节，都直接在对话里调整。',
    chatTips: Object.freeze([
      '用当前产品资料做一张浅色背景的细节特写，保留杯身标志。',
      '保留构图，把杯身颜色改浅，去掉桌面文字。',
    ]),
    steps: Object.freeze(['打开官方对话', '上传产品实拍，说清角度与气质', '核验通过的成品进入画廊'] as const),
    emptyTitle: '还没有成品',
    emptyDesc: '告诉官方 AI 你想做什么产品图；只有官方会话返回并通过回执与附件校验的图片才会出现在这里，文字描述不会被当作成品。',
    emptyKicker: '画廊空位 · 等待真实成品',
    emptyCaption: '主图 · 细节 · 场景',
    stageLabel: '当前成品',
    versionPrefix: '第',
    galleryKicker: '成品画廊',
    galleryHint: '只收录官方会话中核验通过的图片',
    legacyLabel: '旧版文字方案（仅文字，不是图片）',
    legacyHint: '完整产品描述表单与旧版 AI 文字方案仍在旧版里；本页也可保存文字方案、草稿与历史。',
    headHint: '官方对话分屏 · 右栏真实成品',
    resultAriaLabel: '产品细节图真实成品',
  }),
  posters: Object.freeze({
    pageId: 'posters',
    index: '02',
    title: '模板海报',
    startTitle: '想做一张什么海报？',
    boundTitle: '继续在官方对话里出图',
    boundHint: '在官方对话里说明海报主题、主标题和主体画面；核验通过的图片才会进入右侧画廊。',
    chatLead: '在官方对话里说明海报主题、主标题和主体画面；模板选择与完整文字工作台仍在旧版入口。本页可写文字方案、保存草稿与历史，并只展示核验通过的图片。',
    chatTips: Object.freeze([
      '在官方对话里说明海报主题、主标题、卖点与主体画面。',
      '文字方案与模板版式不会被当作图片成品；没有图片时右侧保持空态。',
    ]),
    steps: Object.freeze(['打开官方对话', '描述主题、标题与主体画面', '核验通过的图片进入画廊'] as const),
    emptyTitle: '还没有已核验图片',
    emptyDesc: '模板海报只展示官方会话真实返回并通过核验的图片；模板选择与完整文字工作台请从左侧「旧版文字方案 / 模板选择」进入，本页可手动保存文字方案、草稿与历史。文字方案或未核验的返回不会作为成品显示。',
    emptyKicker: '画廊空位 · 仅真实核验图片',
    emptyCaption: '版式空位 · 模板选择请走旧版入口',
    stageLabel: '当前图片',
    versionPrefix: '第',
    galleryKicker: '海报画廊',
    galleryHint: '文字方案与历史可在本页保存；模板选择请走旧版入口',
    legacyLabel: '旧版文字方案 / 模板选择（仅文字，不是图片）',
    legacyHint: '模板选择、标题文案生成与旧版表单仍在旧版里；本页可保存文字方案、草稿与历史。',
    headHint: '官方对话分屏 · 右栏仅真实核验图片',
    resultAriaLabel: '模板海报已核验图片',
  }),
  'poster-remake': Object.freeze({
    pageId: 'poster-remake',
    index: '03',
    title: '海报复刻',
    startTitle: '想参考哪张海报复刻？',
    boundTitle: '继续在官方对话里对照调整',
    boundHint: '参考图只作依据。核验通过的新结果会保留为独立版本，可随时切换回看参考图。',
    chatLead: '先确认你拥有参考图的使用与复刻授权，再在官方对话中上传参考图，并说明要替换什么、保留什么。',
    chatTips: Object.freeze([
      '参考图可来自官方对话附件或已有授权的知识库素材；本页不会新建素材库。',
      '未检测到本次会话中的授权参考图前，任何返回图片都不会作为复刻成品展示。',
    ]),
    steps: Object.freeze(['勾选授权并打开官方对话', '上传参考海报，说明保留与替换', '核验通过的新稿进入画廊'] as const),
    emptyTitle: '还没有复刻成品',
    emptyDesc: '先在官方对话上传你有权使用的参考图并说明修改要求；检测到参考图且你已确认授权后，核验通过的新结果才会显示在这里。',
    emptyKicker: '等待授权参考图与核验新稿',
    emptyCaption: '授权参考图 → 核验通过的新稿',
    stageLabel: '当前成品',
    versionPrefix: '结果',
    galleryKicker: '复刻画廊',
    galleryHint: '参考图与新稿分开标注、独立下载',
    legacyLabel: '旧版文字方案（仅文字，不是图片）',
    legacyHint: '旧版文字复刻方案与表单仍在旧版里；本页也可保存文字方案、草稿与历史。',
    headHint: '官方对话分屏 · 右栏真实成品',
    resultAriaLabel: '海报复刻真实成品',
  }),
  'detail-page': Object.freeze({
    pageId: 'detail-page',
    index: '04',
    title: '电商详情页',
    startTitle: '先做哪一屏，想突出什么？',
    boundTitle: '继续按屏描述修改',
    boundHint: '在官方对话里直接说“重做第三屏”或继续调整同一屏；每张已核验画面都会保留在下方。',
    chatLead: '先做哪一屏、想突出什么，就在对话里说；后续可以直接说“重做第三屏”或继续调整同一屏。',
    chatTips: Object.freeze([
      '逐屏做或重做，每张真实返回的画面都会保留并展示。',
      '一次返回整张长图时，会在可滚动的整页视图里完整展示。',
    ]),
    steps: Object.freeze(['打开官方对话', '说明先做哪一屏、突出什么', '每张核验画面依次留在画廊'] as const),
    emptyTitle: '还没有成品画面',
    emptyDesc: '告诉官方 AI 先做哪一屏、突出什么；只有官方返回并通过回执与附件校验的画面才会出现在这里。本页不会排序或拼造假长图。',
    emptyKicker: '画廊空位 · 真实画面逐屏保留',
    emptyCaption: '逐屏画面 · 长图整页滚动查看',
    stageLabel: '当前画面',
    versionPrefix: '画面',
    galleryKicker: '详情页画廊',
    galleryHint: '逐屏保留 · 长图整页滚动查看',
    legacyLabel: '旧版文字方案（仅文字，不是图片）',
    legacyHint: '旧版分屏表单与历史仍在旧版里；本页也可保存文字方案、草稿与历史。',
    headHint: '官方对话分屏 · 右栏真实成品',
    resultAriaLabel: '电商详情页真实成品',
  }),
})

export function visualTwoPaneCopy(pageId: VisualPageKind): VisualTwoPaneCopy {
  return VISUAL_TWO_PANE_COPY[pageId]
}

export function isTallImage(width: number, height: number): boolean {
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height / width >= 1.6
}
