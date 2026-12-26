/**
 * Per-page business draft configuration for the default two-pane visual
 * studios. It reuses the exact legacy normalizers/describers so the shared
 * studioStorage draft is compatible in both directions; the two-pane path only
 * adds the verified-image evidence fields (kept by the normalizers).
 */
import type { StudioContext } from '../../types.ts'
import {
  createDefaultDetailState,
  createDefaultPosterRemakeState,
  createDefaultPostersState,
  createDefaultProductImagesState,
} from '../../pages/visual-model.ts'
import type {
  DetailDraft,
  PosterRemakeDraft,
  PostersDraft,
  ProductImagesDraft,
  VisualPageMeta,
} from '../visual/config.ts'
import type { VisualEvidenceFields, VisualPageKind } from './visual-evidence.ts'
import {
  describeDetail,
  describePosterRemake,
  describePosters,
  describeProductImages,
  detailReferenceText,
  normalizeDetailDraft,
  normalizePosterRemakeDraft,
  normalizePostersDraft,
  normalizeProductImagesDraft,
  posterRemakeReferenceText,
  postersReferenceText,
  productImagesReferenceText,
} from '../visual/model.ts'

export type VisualTwoPaneDraft =
  | ProductImagesDraft
  | PostersDraft
  | PosterRemakeDraft
  | DetailDraft

export interface VisualTwoPanePageConfig {
  readonly pageId: VisualPageKind
  readonly label: string
  readonly createDefault: (context?: StudioContext) => VisualTwoPaneDraft
  readonly normalize: (raw: unknown, context?: StudioContext) => VisualTwoPaneDraft
  readonly describe: (data: VisualTwoPaneDraft, context?: StudioContext) => VisualPageMeta
  readonly referenceText: (data: VisualTwoPaneDraft) => string
}

function composeMeta(meta: VisualPageMeta, data: VisualTwoPaneDraft): VisualPageMeta {
  const planLine = (data.aiPlan ?? '').trim().split(/\r?\n/)[0]?.replace(/\s+/g, ' ').trim().slice(0, 40) ?? ''
  const outputCount = data.results?.length ?? 0
  const referenceCount = data.quotes?.length ?? 0
  const demoCount = data.demo?.works.reduce((sum, work) => sum + work.assets.length, 0) ?? 0
  const parts = [
    outputCount > 0 ? `已核验图片 ${outputCount} 张` : '',
    demoCount > 0 ? `文档示例图 ${demoCount} 张（无回执）` : '',
    referenceCount > 0 ? `授权参考图 ${referenceCount} 张` : '',
    meta.summary,
  ].filter(Boolean)
  return {
    ...meta,
    title: planLine || meta.title,
    summary: parts.join(' · ') || meta.summary,
  }
}

function composeReferenceText(data: VisualTwoPaneDraft, base: string): string {
  if (base.trim()) return base
  return [
    ...(data.results ?? []).map((item, index) => `已核验图片 ${index + 1}：${item.title}（${item.summary}）`),
    ...(data.quotes ?? []).map((item, index) => `授权参考图 ${index + 1}（只读依据）：${item.title}`),
    ...(data.demo?.works ?? []).flatMap((work) =>
      work.assets.map((asset, index) => `文档示例图 · ${work.title} ${index + 1}：${asset.caption || '未命名图示'}（无生成回执）`)),
  ].join('\n')
}

function evidenceFields(): VisualEvidenceFields {
  return { results: [], quotes: [] }
}

const PRODUCT_IMAGES: VisualTwoPanePageConfig = {
  pageId: 'product-images',
  label: '产品细节图',
  createDefault: (context) => ({ ...createDefaultProductImagesState(context), ...evidenceFields() }),
  normalize: (raw, context) => normalizeProductImagesDraft(raw, context),
  describe: (data, context) => composeMeta(
    describeProductImages(data as ProductImagesDraft, context),
    data,
  ),
  referenceText: (data) => composeReferenceText(
    data,
    productImagesReferenceText(data as ProductImagesDraft),
  ),
}

const POSTERS: VisualTwoPanePageConfig = {
  pageId: 'posters',
  label: '模板海报',
  createDefault: (context) => ({ ...createDefaultPostersState(context), ...evidenceFields() }),
  normalize: (raw, context) => normalizePostersDraft(raw, context),
  describe: (data, context) => composeMeta(
    describePosters(data as PostersDraft, context),
    data,
  ),
  referenceText: (data) => composeReferenceText(
    data,
    postersReferenceText(data as PostersDraft),
  ),
}

const POSTER_REMAKE: VisualTwoPanePageConfig = {
  pageId: 'poster-remake',
  label: '海报复刻',
  createDefault: (context) => ({ ...createDefaultPosterRemakeState(context), ...evidenceFields() }),
  normalize: (raw, context) => normalizePosterRemakeDraft(raw, context),
  describe: (data, context) => composeMeta(
    describePosterRemake(data as PosterRemakeDraft, context),
    data,
  ),
  referenceText: (data) => composeReferenceText(
    data,
    posterRemakeReferenceText(data as PosterRemakeDraft),
  ),
}

const DETAIL_PAGE: VisualTwoPanePageConfig = {
  pageId: 'detail-page',
  label: '电商详情页',
  createDefault: (context) => ({ ...createDefaultDetailState(context), ...evidenceFields() }),
  normalize: (raw, context) => normalizeDetailDraft(raw, context),
  describe: (data, context) => composeMeta(
    describeDetail(data as DetailDraft, context),
    data,
  ),
  referenceText: (data) => composeReferenceText(
    data,
    detailReferenceText(data as DetailDraft),
  ),
}

const CONFIGS: Readonly<Record<VisualPageKind, VisualTwoPanePageConfig>> = Object.freeze({
  'product-images': PRODUCT_IMAGES,
  posters: POSTERS,
  'poster-remake': POSTER_REMAKE,
  'detail-page': DETAIL_PAGE,
})

export function visualTwoPanePageConfig(pageId: VisualPageKind): VisualTwoPanePageConfig {
  return CONFIGS[pageId]
}
