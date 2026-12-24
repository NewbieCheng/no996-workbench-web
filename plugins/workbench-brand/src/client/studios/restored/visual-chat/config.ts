/**
 * Display copy for the three visual pages' shared two-pane shell.
 * Copy only: no receipts, examples-as-results, data or capabilities live here.
 */
import type { VisualPageKind } from './useOfficialImageSession.ts'

export interface VisualTwoPaneCopy {
  readonly pageId: VisualPageKind
  readonly title: string
  readonly chatLead: string
  readonly chatTips: readonly string[]
  readonly emptyTitle: string
  readonly emptyDesc: string
  readonly stageLabel: string
  readonly versionPrefix: string
}

export const VISUAL_TWO_PANE_COPY: Readonly<Record<VisualPageKind, VisualTwoPaneCopy>> = Object.freeze({
  'product-images': Object.freeze({
    pageId: 'product-images',
    title: '产品细节图',
    chatLead: '说说产品，想做主图、细节还是场景图；可引用当前产品资料。气质、角度、背景、必须保留的细节，都直接在对话里调整。',
    chatTips: Object.freeze([
      '例如：用当前产品资料做一张浅色背景的细节特写，保留杯身标志。',
      '接着在同一对话里说：保留构图，把杯身颜色改浅，去掉桌面文字。',
    ]),
    emptyTitle: '还没有成品',
    emptyDesc: '告诉官方 AI 你想做什么产品图；只有官方会话返回并通过回执与附件校验的图片才会出现在这里，文字描述不会被当作成品。',
    stageLabel: '当前成品',
    versionPrefix: '第',
  }),
  'poster-remake': Object.freeze({
    pageId: 'poster-remake',
    title: '海报复刻',
    chatLead: '先确认你拥有参考图的使用与复刻授权，再在官方对话中上传参考图，并说明要替换什么、保留什么。',
    chatTips: Object.freeze([
      '参考图可来自官方对话附件或已有授权知识库素材；本页不会新建素材库。',
      '未检测到本次会话中的授权参考图前，任何返回图片都不会作为复刻成品展示。',
    ]),
    emptyTitle: '还没有复刻成品',
    emptyDesc: '先在官方对话上传你有权使用的参考图并说明修改要求；检测到参考图且你已确认授权后，核验通过的新结果才会显示在这里。',
    stageLabel: '当前成品',
    versionPrefix: '结果',
  }),
  'detail-page': Object.freeze({
    pageId: 'detail-page',
    title: '电商详情页',
    chatLead: '先做哪一屏、想突出什么，就在对话里说；后续可以直接说“重做第三屏”或继续调整同一屏。',
    chatTips: Object.freeze([
      '逐屏做或重做：每张真实返回的画面都会保留并展示，不会用新图清空其它已核验画面。',
      '一次返回整张长图时，会在可滚动的整页视图里完整展示。',
    ]),
    emptyTitle: '还没有成品画面',
    emptyDesc: '告诉官方 AI 先做哪一屏、突出什么；只有官方返回并通过回执与附件校验的画面才会出现在这里。本页不会排序或拼造假长图。',
    stageLabel: '当前画面',
    versionPrefix: '画面',
  }),
})

export function visualTwoPaneCopy(pageId: VisualPageKind): VisualTwoPaneCopy {
  return VISUAL_TWO_PANE_COPY[pageId]
}

export function isTallImage(width: number, height: number): boolean {
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height / width >= 1.6
}
