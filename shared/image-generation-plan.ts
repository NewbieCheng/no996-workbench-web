/**
 * P4-19 四专业页单张入口：参考图、文字方案与分屏校验。
 */

import {
  IMAGE_PRO_PAGES, type ImageProPageId, type Result, pass, fail, isRecord, text,
  normalizeItem, ATTACHMENT_ID_RE, IMAGE_MEDIA_RE,
} from './image-generation-contract.ts'

// ── 2. 四专业页、参考与文字方案 ─────────────────────────────────────────────

export type ImageReferenceRole = 'product' | 'original-poster' | 'style' | 'other'
export interface ImageReference {
  readonly id: string; readonly role: ImageReferenceRole; readonly attachmentId: string; readonly mediaType: string
  readonly bytes: number; readonly width: number; readonly height: number
  readonly authorized: true; readonly readable: true; readonly spaceId: string
}
export interface ImagePageSpec {
  readonly page: ImageProPageId; readonly label: string; readonly actionId: string; readonly editActionId: string
  readonly requiredReferenceRoles: readonly ImageReferenceRole[]; readonly requiredFields: readonly string[]
}
export const IMAGE_PAGE_SPECS: Readonly<Record<ImageProPageId, ImagePageSpec>> = Object.freeze({
  'product-images': Object.freeze({ page: 'product-images', label: '产品图', actionId: 'product-images:generate', editActionId: 'product-images:edit-image', requiredReferenceRoles: Object.freeze(['product'] as const), requiredFields: Object.freeze(['productFeatures', 'viewpoint'] as const) }),
  posters: Object.freeze({ page: 'posters', label: '海报', actionId: 'posters:generate', editActionId: 'posters:edit-image', requiredReferenceRoles: Object.freeze([] as const), requiredFields: Object.freeze(['mainTitle', 'subtitle', 'layout', 'ratio'] as const) }),
  'poster-remake': Object.freeze({ page: 'poster-remake', label: '海报复刻', actionId: 'poster-remake:generate', editActionId: 'poster-remake:edit-image', requiredReferenceRoles: Object.freeze(['original-poster'] as const), requiredFields: Object.freeze(['keepItems', 'replaceItems'] as const) }),
  'detail-page': Object.freeze({ page: 'detail-page', label: '详情页', actionId: 'detail-page:generate', editActionId: 'detail-page:edit-image', requiredReferenceRoles: Object.freeze(['product'] as const), requiredFields: Object.freeze(['screens'] as const) }),
})

export interface ImageSize { readonly size: string; readonly width: number; readonly height: number }
export function parseImageSize(raw: unknown): Result<ImageSize> {
  if (typeof raw !== 'string') return fail('INVALID_SIZE', '图片尺寸必须形如 1024x1536')
  const m = /^([1-9]\d*)x([1-9]\d*)$/.exec(raw.trim())
  if (!m) return fail('INVALID_SIZE', '图片尺寸必须形如 1024x1536')
  const width = Number(m[1])
  const height = Number(m[2])
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 64 || height < 64 || width > 8192 || height > 8192) {
    return fail('INVALID_SIZE', '图片宽高必须在 64–8192 像素之间')
  }
  return pass(Object.freeze({ size: `${width}x${height}`, width, height }))
}

export function validateImageReferences(
  raw: unknown,
  options: { readonly spaceId: string; readonly requiredRoles?: readonly ImageReferenceRole[] },
): Result<readonly ImageReference[]> {
  const requiredRoles = options.requiredRoles ?? []
  if (raw === undefined || raw === null) {
    return requiredRoles.length
      ? fail('MISSING_REQUIRED_REFERENCE', `缺少必需参考图（${requiredRoles.join(' / ')}）`)
      : pass(Object.freeze([]))
  }
  if (!Array.isArray(raw)) return fail('INVALID_REFERENCES', '参考图必须是数组')
  const refs: ImageReference[] = []
  const ids = new Set<string>()
  const attachmentIds = new Set<string>()
  for (const item of raw) {
    if (!isRecord(item)) return fail('INVALID_REFERENCE', '参考图条目必须是对象')
    const id = text(item.id, '参考图 ID', 120)
    if (!id.ok) return id
    const role = item.role
    if (role !== 'product' && role !== 'original-poster' && role !== 'style' && role !== 'other') {
      return fail('INVALID_REFERENCE_ROLE', `参考图 ${id.value} 的用途不合法`)
    }
    const attachmentId = typeof item.attachmentId === 'string' ? item.attachmentId.trim() : ''
    if (!ATTACHMENT_ID_RE.test(attachmentId)) return fail('INVALID_REFERENCE', `参考图 ${id.value} 的附件 ID 无效`)
    if (typeof item.mediaType !== 'string' || !IMAGE_MEDIA_RE.test(item.mediaType)) {
      return fail('INVALID_REFERENCE', `参考图 ${id.value} 的媒体类型不是可核验的栅格图片`)
    }
    const { bytes, width, height } = item
    if (
      typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes <= 0 ||
      typeof width !== 'number' || !Number.isSafeInteger(width) || width <= 0 || width > 20000 ||
      typeof height !== 'number' || !Number.isSafeInteger(height) || height <= 0 || height > 20000
    ) return fail('INVALID_REFERENCE', `参考图 ${id.value} 的字节或尺寸无效`)
    if (item.authorized !== true) return fail('REFERENCE_NOT_AUTHORIZED', `参考图 ${id.value} 未获授权`)
    if (item.readable !== true) return fail('REFERENCE_NOT_READABLE', `参考图 ${id.value} 不可读`)
    if (item.spaceId !== options.spaceId) return fail('REFERENCE_WRONG_SPACE', `参考图 ${id.value} 不属于当前空间`)
    if (ids.has(id.value) || attachmentIds.has(attachmentId.toLowerCase())) {
      return fail('REFERENCE_DUPLICATE', `参考图 ${id.value} 重复`)
    }
    ids.add(id.value)
    attachmentIds.add(attachmentId.toLowerCase())
    refs.push(Object.freeze({
      id: id.value, role, attachmentId: attachmentId.toLowerCase(), mediaType: item.mediaType.toLowerCase(),
      bytes, width, height, authorized: true as const, readable: true as const, spaceId: options.spaceId,
    }))
  }
  for (const role of requiredRoles) {
    if (!refs.some((ref) => ref.role === role)) {
      return fail('MISSING_REQUIRED_REFERENCE', `缺少必需参考图（${role}），不能用无关图片替代`)
    }
  }
  return pass(Object.freeze(refs))
}

export interface ImageTargetPlan {
  readonly targetId: string
  readonly index: number | null
  readonly label: string
  readonly prompt: string
  readonly size: string
  readonly width: number
  readonly height: number
}
export interface ValidatedImagePlan {
  readonly page: ImageProPageId
  readonly label: string
  readonly aiPlan: string
  readonly size: string
  readonly width: number
  readonly height: number
  readonly references: readonly ImageReference[]
  readonly targets: readonly ImageTargetPlan[]
  readonly fields: Readonly<Record<string, unknown>>
  readonly fingerprint: string
}
export function detailScreenTargetId(index: number): string {
  return `screen:${index}`
}

function parseItems(raw: unknown, label: string): Result<readonly string[]> {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 20) return fail('INVALID_FIELD', `${label} 必须包含 1–20 项`)
  const out: string[] = []
  const seen = new Set<string>()
  for (const entry of raw) {
    if (typeof entry !== 'string') return fail('INVALID_FIELD', `${label} 的每一项必须是文字`)
    const value = entry.trim()
    if (!value || value.length > 200) return fail('INVALID_FIELD', `${label} 的每一项不能为空或超过 200 字`)
    const key = normalizeItem(value)
    if (seen.has(key)) return fail('ITEM_DUPLICATE', `${label} 存在重复项`)
    seen.add(key)
    out.push(value)
  }
  return pass(Object.freeze(out))
}

/** 校验四专业页之一的文字方案、必需参考与字段；输出只含计划，不含任何成图。 */
export function validateImagePlan(raw: unknown): Result<ValidatedImagePlan> {
  if (!isRecord(raw)) return fail('INVALID_PLAN', '文字方案必须是对象')
  const page = raw.page
  if (typeof page !== 'string' || !IMAGE_PRO_PAGES.includes(page as ImageProPageId)) {
    return fail('UNKNOWN_PAGE', '只有产品图、海报、海报复刻、详情页四个专业页有单张入口')
  }
  const pageId = page as ImageProPageId
  const spec = IMAGE_PAGE_SPECS[pageId]
  const aiPlan = text(raw.aiPlan, '文字方案', 4000)
  if (!aiPlan.ok) return aiPlan
  const size = parseImageSize(raw.size)
  if (!size.ok) return size
  const references = validateImageReferences(raw.references, { spaceId: typeof raw.spaceId === 'string' ? raw.spaceId.trim() : '', requiredRoles: spec.requiredReferenceRoles })
  if (!references.ok) return references
  const base = { page: pageId, label: spec.label, aiPlan: aiPlan.value, ...size.value, references: references.value }
  const refSummary = references.value.map((ref) => `${ref.role}:${ref.id}`).join('、') || '无'
  let fields: Readonly<Record<string, unknown>>
  let targets: readonly ImageTargetPlan[]
  if (pageId === 'product-images') {
    const productFeatures = text(raw.productFeatures, '产品特征', 200)
    if (!productFeatures.ok) return productFeatures
    const viewpoint = text(raw.viewpoint, '视角', 80)
    if (!viewpoint.ok) return viewpoint
    fields = Object.freeze({ productFeatures: productFeatures.value, viewpoint: viewpoint.value })
    targets = Object.freeze([Object.freeze({
      targetId: 'primary', index: null, label: '产品图', ...size.value,
      prompt: `【产品图】\n${aiPlan.value}\n必须保留的产品特征：${productFeatures.value}\n视角：${viewpoint.value}\n参考图：${refSummary}`,
    })])
  } else if (pageId === 'posters') {
    const mainTitle = text(raw.mainTitle, '主标题', 40)
    if (!mainTitle.ok) return mainTitle
    const subtitle = text(raw.subtitle, '副标题', 60)
    if (!subtitle.ok) return subtitle
    const layout = text(raw.layout, '版式', 80)
    if (!layout.ok) return layout
    const ratioRaw = typeof raw.ratio === 'string' ? raw.ratio.trim() : ''
    const ratio = /^([1-9]\d*):([1-9]\d*)$/.exec(ratioRaw)
    if (!ratio) return fail('INVALID_RATIO', '海报比例必须形如 3:4')
    if (size.value.width * Number(ratio[2]) !== size.value.height * Number(ratio[1])) {
      return fail('RATIO_SIZE_MISMATCH', '海报比例与输出尺寸不一致')
    }
    fields = Object.freeze({ mainTitle: mainTitle.value, subtitle: subtitle.value, layout: layout.value, ratio: ratioRaw })
    targets = Object.freeze([Object.freeze({
      targetId: 'primary', index: null, label: '海报', ...size.value,
      prompt: `【海报】\n${aiPlan.value}\n主标题：${mainTitle.value}\n副标题：${subtitle.value}\n版式：${layout.value}\n比例：${ratioRaw}\n参考图：${refSummary}`,
    })])
  } else if (pageId === 'poster-remake') {
    const keepItems = parseItems(raw.keepItems, '保留项')
    if (!keepItems.ok) return keepItems
    const replaceItems = parseItems(raw.replaceItems, '替换项')
    if (!replaceItems.ok) return replaceItems
    const keepSet = new Set(keepItems.value.map(normalizeItem))
    if (replaceItems.value.some((item) => keepSet.has(normalizeItem(item)))) {
      return fail('ITEM_CONFLICT', '同一项不能既保留又替换')
    }
    fields = Object.freeze({ keepItems: keepItems.value, replaceItems: replaceItems.value })
    targets = Object.freeze([Object.freeze({
      targetId: 'primary', index: null, label: '海报复刻', ...size.value,
      prompt: `【海报复刻·仅使用获授权原图】\n${aiPlan.value}\n保留项：${keepItems.value.join('；')}\n替换项：${replaceItems.value.join('；')}\n参考图：${refSummary}`,
    })])
  } else {
    if (!Array.isArray(raw.screens) || raw.screens.length < 1 || raw.screens.length > 12) {
      return fail('INVALID_SCREENS', '详情页必须包含 1–12 个有序分屏')
    }
    const screens: Array<{ index: number; title: string; copy: string; size: string; width: number; height: number }> = []
    const prompts: ImageTargetPlan[] = []
    for (let i = 0; i < raw.screens.length; i += 1) {
      const screen = raw.screens[i]
      if (!isRecord(screen)) return fail('INVALID_SCREENS', `第 ${i + 1} 屏必须是对象`)
      if (screen.index !== i + 1) return fail('SCREEN_ORDER_INVALID', `第 ${i + 1} 屏编号必须为 ${i + 1}`)
      const title = text(screen.title, `第 ${i + 1} 屏标题`, 40)
      if (!title.ok) return title
      const copy = text(screen.copy, `第 ${i + 1} 屏文案`, 400)
      if (!copy.ok) return copy
      const screenSize = screen.size === undefined ? size : parseImageSize(screen.size)
      if (!screenSize.ok) return screenSize
      screens.push(Object.freeze({ index: i + 1, title: title.value, copy: copy.value, ...screenSize.value }))
      prompts.push(Object.freeze({
        targetId: detailScreenTargetId(i + 1), index: i + 1, label: `第 ${i + 1} 屏`, ...screenSize.value,
        prompt: `【详情页 第 ${i + 1} 屏 / 共 ${raw.screens.length} 屏】\n${aiPlan.value}\n本屏标题：${title.value}\n本屏文案：${copy.value}\n参考图：${refSummary}`,
      }))
    }
    fields = Object.freeze({ screens: Object.freeze(screens) })
    targets = Object.freeze(prompts)
  }
  const fingerprint = JSON.stringify({ page: pageId, aiPlan: aiPlan.value, size: size.value.size, references: references.value, fields })
  return pass(Object.freeze({ ...base, targets, fields, fingerprint }))
}

