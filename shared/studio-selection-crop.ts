/** 安全裁片边界、质量归一化与裁片产物尺寸/体积/质量上限。 */

import type {
  StudioNormalizedRect,
  StudioSelectionRef,
  StudioSelectionResult,
  StudioSize,
} from './studio-selection-types.ts'
import { SELECTION_LIMITS } from './studio-selection-types.ts'
import {
  clampNumber,
  EPSILON,
  fail,
  isFiniteNumber,
  isNonNegativeInteger,
  isPositiveInteger,
  isRecord,
  ok,
} from './studio-selection-core.ts'
import { parseSelectionRef } from './studio-selection-parse.ts'

/* -------------------------------------------------------------------------- */
/* 安全裁片边界与质量/尺寸限制                                                 */
/* -------------------------------------------------------------------------- */

export interface StudioCropOptions {
  /** 选区外上下文留白比例（相对选区最长边）；缺省 0.03。 */
  readonly paddingRatio?: number
  readonly minPaddingPx?: number
  readonly maxPaddingPx?: number
  readonly maxSidePx?: number
  readonly maxPixels?: number
}

export type StudioCropEdge = 'left' | 'top' | 'right' | 'bottom'

export interface StudioCropBounds {
  /** 原图像素边界，right/bottom 为开区间；总是落在 [0,width]×[0,height] 内。 */
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly width: number
  readonly height: number
  /** 实际采用的上下文像素留白（截边前）。 */
  readonly paddingPx: number
  readonly sourceWidth: number
  readonly sourceHeight: number
  /** 因触及原图边缘而被截断的方向。 */
  readonly clampedEdges: readonly StudioCropEdge[]
}

interface ResolvedCropOptions {
  readonly paddingRatio: number
  readonly minPaddingPx: number
  readonly maxPaddingPx: number
  readonly maxSidePx: number
  readonly maxPixels: number
}

function resolveCropOptions(options: unknown): StudioSelectionResult<ResolvedCropOptions> {
  if (options !== undefined && !isRecord(options)) return fail('INVALID_INPUT', '裁片参数必须是对象')
  const record = (options ?? {}) as Record<string, unknown>
  const paddingRatio = record.paddingRatio === undefined ? SELECTION_LIMITS.defaultCropPaddingRatio : record.paddingRatio
  if (!isFiniteNumber(paddingRatio) || paddingRatio < 0) return fail('INVALID_INPUT', 'paddingRatio 必须是非负有限数')
  const minPaddingPx = record.minPaddingPx === undefined ? SELECTION_LIMITS.minCropPaddingPx : record.minPaddingPx
  const maxPaddingPx = record.maxPaddingPx === undefined ? SELECTION_LIMITS.maxCropPaddingPx : record.maxPaddingPx
  if (!isNonNegativeInteger(minPaddingPx) || !isNonNegativeInteger(maxPaddingPx)) {
    return fail('INVALID_INPUT', '上下文留白像素必须是非负整数')
  }
  if (maxPaddingPx < minPaddingPx) return fail('INVALID_INPUT', 'maxPaddingPx 不能小于 minPaddingPx')
  const maxSidePx = record.maxSidePx === undefined ? SELECTION_LIMITS.maxCropSidePx : record.maxSidePx
  if (!isPositiveInteger(maxSidePx)) return fail('INVALID_INPUT', 'maxSidePx 必须是正整数')
  const maxPixels = record.maxPixels === undefined ? SELECTION_LIMITS.maxCropPixels : record.maxPixels
  if (!isPositiveInteger(maxPixels)) return fail('INVALID_INPUT', 'maxPixels 必须是正整数')
  return ok({ paddingRatio, minPaddingPx, maxPaddingPx, maxSidePx, maxPixels })
}

/**
 * 计算安全裁片边界（原图像素）：
 * - 左上向下取整、右下向上取整（并忽略浮点误差），保证完整包住选区；
 * - 按选区最长边留少量上下文，留白量夹在 [minPaddingPx, maxPaddingPx]；
 * - 触及原图四边即截边（clamp），永远包含在 [0,width]×[0,height]；
 * - 超过边长或总像素上限直接拒绝（LIMIT_EXCEEDED），由调用方退回文字/位置或手动选图。
 */
export function computeSafeCropBounds(
  rect01: StudioNormalizedRect,
  source: StudioSize,
  options?: StudioCropOptions,
): StudioSelectionResult<StudioCropBounds> {
  if (!isRecord(rect01)) return fail('INVALID_INPUT', '缺少选区矩形 rect01')
  const { x, y, width: rw, height: rh } = rect01 as unknown as Record<string, unknown>
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(rw) || !isFiniteNumber(rh)) {
    return fail('INVALID_INPUT', '选区矩形坐标必须为有限数')
  }
  if (rw <= 0 || rh <= 0) return fail('EMPTY_SELECTION', '选区矩形为空，不能裁片')
  if (x < 0 || y < 0 || x + rw > 1 + EPSILON || y + rh > 1 + EPSILON) {
    return fail('OUT_OF_BOUNDS', '选区矩形超出作品范围，不能裁片')
  }
  if (!isRecord(source) || !isPositiveInteger(source.width) || !isPositiveInteger(source.height)) {
    return fail('INVALID_INPUT', '原图宽高必须为正整数')
  }
  const resolvedOptions = resolveCropOptions(options)
  if (!resolvedOptions.ok) return resolvedOptions
  const opt = resolvedOptions.value
  const sourceWidth = source.width
  const sourceHeight = source.height

  // 左上向下取整、右下向上取整；EPSILON 抵消浮点误差，避免整数边界被多取/少取 1px。
  const left = clampNumber(Math.floor(x * sourceWidth + EPSILON), 0, sourceWidth - 1)
  const top = clampNumber(Math.floor(y * sourceHeight + EPSILON), 0, sourceHeight - 1)
  let right = clampNumber(Math.ceil((x + rw) * sourceWidth - EPSILON), left + 1, sourceWidth)
  let bottom = clampNumber(Math.ceil((y + rh) * sourceHeight - EPSILON), top + 1, sourceHeight)
  if (right <= left) right = Math.min(sourceWidth, left + 1)
  if (bottom <= top) bottom = Math.min(sourceHeight, top + 1)

  const span = Math.max(right - left, bottom - top)
  const rawPad = Math.ceil(span * opt.paddingRatio - EPSILON)
  const paddingPx = Math.min(opt.maxPaddingPx, Math.max(opt.minPaddingPx, rawPad))

  const clampedEdges: StudioCropEdge[] = []
  let finalLeft = left - paddingPx
  if (finalLeft < 0) {
    finalLeft = 0
    clampedEdges.push('left')
  }
  let finalTop = top - paddingPx
  if (finalTop < 0) {
    finalTop = 0
    clampedEdges.push('top')
  }
  let finalRight = right + paddingPx
  if (finalRight > sourceWidth) {
    finalRight = sourceWidth
    clampedEdges.push('right')
  }
  let finalBottom = bottom + paddingPx
  if (finalBottom > sourceHeight) {
    finalBottom = sourceHeight
    clampedEdges.push('bottom')
  }
  finalLeft = clampNumber(finalLeft, 0, sourceWidth)
  finalTop = clampNumber(finalTop, 0, sourceHeight)
  finalRight = clampNumber(finalRight, finalLeft, sourceWidth)
  finalBottom = clampNumber(finalBottom, finalTop, sourceHeight)

  const width = finalRight - finalLeft
  const height = finalBottom - finalTop
  if (width <= 0 || height <= 0) return fail('EMPTY_SELECTION', '裁片边界为空')
  if (width > opt.maxSidePx || height > opt.maxSidePx || width * height > opt.maxPixels) {
    return fail('LIMIT_EXCEEDED', `裁片尺寸 ${width}×${height} 超出安全上限（单边≤${opt.maxSidePx}px，总像素≤${opt.maxPixels}）`)
  }
  return ok({
    left: finalLeft,
    top: finalTop,
    right: finalRight,
    bottom: finalBottom,
    width,
    height,
    paddingPx,
    sourceWidth,
    sourceHeight,
    clampedEdges,
  })
}

/** 由画面选区引用直接解析安全裁片边界；元素选区或不合法引用被拒绝。 */
export function resolveCropBounds(
  selection: StudioSelectionRef,
  options?: StudioCropOptions,
): StudioSelectionResult<StudioCropBounds> {
  const checked = parseSelectionRef(selection)
  if (!checked.ok) return checked
  if (checked.value.kind !== 'frame') return fail('INVALID_SELECTION', '只有画面选区可以解析裁片边界')
  return computeSafeCropBounds(checked.value.rect01, { width: checked.value.width, height: checked.value.height }, options)
}

export interface StudioCropQualityOptions {
  readonly min?: number
  readonly max?: number
  readonly fallback?: number
}

/** 归一化裁片导出质量：缺省 0.9，夹在 [0.5, 0.95]；非有限数拒绝。 */
export function normalizeCropQuality(
  requested: number | undefined,
  options?: StudioCropQualityOptions,
): StudioSelectionResult<number> {
  if (options !== undefined && !isRecord(options)) return fail('INVALID_INPUT', '质量参数必须是对象')
  const record = (options ?? {}) as StudioCropQualityOptions
  const min = record.min === undefined ? SELECTION_LIMITS.minCropQuality : record.min
  const max = record.max === undefined ? SELECTION_LIMITS.maxCropQuality : record.max
  const fallback = record.fallback === undefined ? SELECTION_LIMITS.defaultCropQuality : record.fallback
  if (!isFiniteNumber(min) || !isFiniteNumber(max) || !isFiniteNumber(fallback)) {
    return fail('INVALID_INPUT', '质量上下限与默认值必须为有限数')
  }
  if (min <= 0 || max > 1 || min > max) return fail('INVALID_INPUT', '质量上下限必须满足 0 < min ≤ max ≤ 1')
  if (requested === undefined) return ok(clampNumber(fallback, min, max))
  if (!isFiniteNumber(requested)) return fail('INVALID_INPUT', '裁片质量必须为有限数')
  return ok(clampNumber(requested, min, max))
}

export interface StudioCropArtifact {
  readonly bytes: number
  readonly width: number
  readonly height: number
  readonly quality: number
}

export interface StudioCropArtifactLimits {
  readonly maxBytes?: number
  readonly maxSidePx?: number
  readonly maxPixels?: number
  readonly minQuality?: number
  readonly maxQuality?: number
}

/**
 * 校验真实编码后的裁片（PNG/JPEG 等）是否满足体积、尺寸与质量上限。
 * 只接受数字元数据，不接触字节内容或 data: URL。
 */
export function validateCropArtifact(
  artifact: StudioCropArtifact,
  limits?: StudioCropArtifactLimits,
): StudioSelectionResult<StudioCropArtifact> {
  if (!isRecord(artifact)) return fail('INVALID_INPUT', '缺少裁片产物元数据')
  const { bytes, width, height, quality } = artifact
  if (!isPositiveInteger(bytes)) return fail('INVALID_INPUT', '裁片字节数必须为正整数')
  if (!isPositiveInteger(width) || !isPositiveInteger(height)) return fail('INVALID_INPUT', '裁片宽高必须为正整数')
  if (!isFiniteNumber(quality) || quality <= 0 || quality > 1) return fail('INVALID_INPUT', '裁片质量必须在 (0,1] 内')
  if (limits !== undefined && !isRecord(limits)) return fail('INVALID_INPUT', '裁片上限必须是对象')
  const record = (limits ?? {}) as StudioCropArtifactLimits
  const maxBytes = record.maxBytes === undefined ? SELECTION_LIMITS.maxCropBytes : record.maxBytes
  const maxSidePx = record.maxSidePx === undefined ? SELECTION_LIMITS.maxCropSidePx : record.maxSidePx
  const maxPixels = record.maxPixels === undefined ? SELECTION_LIMITS.maxCropPixels : record.maxPixels
  const minQuality = record.minQuality === undefined ? SELECTION_LIMITS.minCropQuality : record.minQuality
  const maxQuality = record.maxQuality === undefined ? SELECTION_LIMITS.maxCropQuality : record.maxQuality
  if (!isPositiveInteger(maxBytes)) return fail('INVALID_INPUT', 'maxBytes 必须是正整数')
  if (!isPositiveInteger(maxSidePx) || !isPositiveInteger(maxPixels)) return fail('INVALID_INPUT', '尺寸上限必须是正整数')
  if (!isFiniteNumber(minQuality) || !isFiniteNumber(maxQuality) || minQuality <= 0 || maxQuality > 1 || minQuality > maxQuality) {
    return fail('INVALID_INPUT', '质量上下限必须满足 0 < min ≤ max ≤ 1')
  }
  if (quality < minQuality || quality > maxQuality) {
    return fail('INVALID_INPUT', `裁片质量 ${quality} 不在允许范围 [${minQuality}, ${maxQuality}]，请先归一化`)
  }
  if (bytes > maxBytes) return fail('LIMIT_EXCEEDED', `裁片体积 ${bytes} 字节超过上限 ${maxBytes} 字节`)
  if (width > maxSidePx || height > maxSidePx) return fail('LIMIT_EXCEEDED', `裁片尺寸 ${width}×${height} 超过单边上限 ${maxSidePx}px`)
  if (width * height > maxPixels) return fail('LIMIT_EXCEEDED', `裁片总像素 ${width * height} 超过上限 ${maxPixels}`)
  return ok({ bytes, width, height, quality })
}
