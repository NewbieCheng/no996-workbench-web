/**
 * 视觉四页的只读摘要标签：只由业务状态派生展示文案，不持有状态或请求。
 */
import type {
  DetailDraft,
  PosterRemakeDraft,
  PostersDraft,
  ProductImagesDraft,
} from './config.ts'
import {
  COMPOSITION_OPTIONS,
  DETAIL_STRUCTURES,
  DETAIL_TONE_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  POSTER_VISUAL_OPTIONS,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  visualOptionLabel,
} from '../../pages/visual-model.ts'

export function productImagesSummary(state: ProductImagesDraft): string[] {
  return [
    visualOptionLabel(PRODUCT_IMAGE_RATIO_OPTIONS, state.params.ratio),
    visualOptionLabel(PRODUCT_IMAGE_STYLE_OPTIONS, state.params.style),
    visualOptionLabel(COMPOSITION_OPTIONS, state.composition),
  ]
}

export function postersSummary(state: PostersDraft): string[] {
  return [
    visualOptionLabel(POSTER_TEMPLATES, state.templateId),
    visualOptionLabel(POSTER_RATIO_OPTIONS, state.params.ratio),
    visualOptionLabel(POSTER_VISUAL_OPTIONS, state.params.visual),
  ]
}

export function posterRemakeSummary(state: PosterRemakeDraft): string[] {
  return [
    visualOptionLabel(REMAKE_RATIO_OPTIONS, state.params.ratio),
    visualOptionLabel(REMAKE_SCOPE_OPTIONS, state.params.scope),
    visualOptionLabel(REMAKE_TONE_OPTIONS, state.params.tone),
  ]
}

export function detailSummary(state: DetailDraft): string[] {
  return [
    visualOptionLabel(DETAIL_STRUCTURES, state.structureId),
    visualOptionLabel(DETAIL_TONE_OPTIONS, state.params.tone),
    `${state.screens.length} 屏`,
  ]
}
