/** 选区创建：元素点选、文字范围、框选矩形、画笔路径与蒙版标记语义。 */

import type {
  StudioAssetIdentity,
  StudioElementSelectionRef,
  StudioFrameMarkKind,
  StudioFrameSelectionRef,
  StudioNormalizedPath,
  StudioNormalizedPoint,
  StudioNormalizedRect,
  StudioPointer,
  StudioSelectionIdentity,
  StudioSelectionResult,
  StudioSurfaceGeometry,
} from './studio-selection-types.ts'
import { SELECTION_LIMITS, STUDIO_SELECTION_SCHEMA } from './studio-selection-types.ts'
import {
  digestText,
  fail,
  isPositiveFinite,
  isRecord,
  isRefString,
  ok,
  optionalBoolean,
  round6,
  validateAsset,
  validateIdentity,
  withSelectionId,
} from './studio-selection-core.ts'
import { mapClientPoint, resolveGeometry } from './studio-selection-geometry.ts'

/* -------------------------------------------------------------------------- */
/* 元素点选与文字范围                                                          */
/* -------------------------------------------------------------------------- */

export interface CreateElementSelectionInput {
  readonly identity: StudioSelectionIdentity
  readonly nodeId: string
  readonly fieldPath: string
  /** 该节点的原文；仅用于计算长度与校验摘要，不写入选区引用。 */
  readonly text: string
  readonly selectionId?: string
}

/** 点选整元素：稳定 nodeId/fieldPath + 原文长度与摘要；不做 CSS 路径猜测。 */
export function createElementSelection(input: CreateElementSelectionInput): StudioSelectionResult<StudioElementSelectionRef> {
  if (!isRecord(input)) return fail('INVALID_INPUT', '缺少元素选区入参')
  const identity = validateIdentity(input.identity)
  if (!identity.ok) return identity
  if (!isRefString(input.nodeId, 256)) return fail('INVALID_INPUT', 'nodeId 必须是稳定节点/字段 ID')
  if (!isRefString(input.fieldPath, 512)) return fail('INVALID_INPUT', 'fieldPath 无效')
  if (typeof input.text !== 'string') return fail('INVALID_INPUT', '缺少元素原文 text')
  if (input.text.trim().length === 0) return fail('EMPTY_SELECTION', '元素没有可引用的文字，未产生选区')
  if (input.text.length > SELECTION_LIMITS.maxTextLength) return fail('LIMIT_EXCEEDED', '原文超过选区摘要长度上限')
  const core = {
    schema: STUDIO_SELECTION_SCHEMA,
    kind: 'element',
    mode: 'element',
    ...identity.value,
    nodeId: input.nodeId,
    fieldPath: input.fieldPath,
    range: null,
    textLength: input.text.length,
    textDigest: digestText(input.text),
  } satisfies Omit<StudioElementSelectionRef, 'selectionId'>
  return withSelectionId(core, input.selectionId)
}

export interface CreateTextRangeSelectionInput {
  readonly identity: StudioSelectionIdentity
  readonly nodeId: string
  readonly fieldPath: string
  /** 节点完整原文；选区与摘要在其上计算。 */
  readonly text: string
  /** DOM Selection 锚点/焦点偏移（UTF-16 码元）；允许反向选择。 */
  readonly anchorOffset: number
  readonly focusOffset: number
  readonly selectionId?: string
}

/**
 * 文字范围选区：把锚点/焦点归一化为 [min,max)，反向选择等价；空范围、
 * 纯空白、越界或非整数偏移拒绝；摘要只覆盖选中的原文片段。
 */
export function createTextRangeSelection(input: CreateTextRangeSelectionInput): StudioSelectionResult<StudioElementSelectionRef> {
  if (!isRecord(input)) return fail('INVALID_INPUT', '缺少文字范围选区入参')
  const identity = validateIdentity(input.identity)
  if (!identity.ok) return identity
  if (!isRefString(input.nodeId, 256)) return fail('INVALID_INPUT', 'nodeId 必须是稳定节点/字段 ID')
  if (!isRefString(input.fieldPath, 512)) return fail('INVALID_INPUT', 'fieldPath 无效')
  if (typeof input.text !== 'string') return fail('INVALID_INPUT', '缺少节点原文 text')
  if (input.text.length > SELECTION_LIMITS.maxTextLength) return fail('LIMIT_EXCEEDED', '原文超过选区摘要长度上限')
  const { anchorOffset, focusOffset } = input
  if (typeof anchorOffset !== 'number' || typeof focusOffset !== 'number' || !Number.isInteger(anchorOffset) || !Number.isInteger(focusOffset)) {
    return fail('INVALID_INPUT', '文字偏移必须是整数（UTF-16 码元）')
  }
  const length = input.text.length
  if (anchorOffset < 0 || anchorOffset > length || focusOffset < 0 || focusOffset > length) {
    return fail('OUT_OF_BOUNDS', '文字偏移超出原文范围')
  }
  const start = Math.min(anchorOffset, focusOffset)
  const end = Math.max(anchorOffset, focusOffset)
  if (start === end) return fail('EMPTY_SELECTION', '文字范围为空，未产生选区')
  const selected = input.text.slice(start, end)
  if (selected.trim().length === 0) return fail('EMPTY_SELECTION', '所选文字只有空白，未产生选区')
  const core = {
    schema: STUDIO_SELECTION_SCHEMA,
    kind: 'element',
    mode: 'text-range',
    ...identity.value,
    nodeId: input.nodeId,
    fieldPath: input.fieldPath,
    range: { start, end },
    textLength: length,
    textDigest: digestText(selected),
  } satisfies Omit<StudioElementSelectionRef, 'selectionId'>
  return withSelectionId(core, input.selectionId)
}

/* -------------------------------------------------------------------------- */
/* 画面选区：矩形与画笔                                                        */
/* -------------------------------------------------------------------------- */

export interface CreateRegionSelectionInput {
  readonly identity: StudioSelectionIdentity
  readonly asset: StudioAssetIdentity
  readonly geometry: StudioSurfaceGeometry
  /** 框选拖拽起止点（客户端 CSS 像素）；反向拖拽自动归一为左上到右下。 */
  readonly start: StudioPointer
  readonly end: StudioPointer
  /** 工具是否明确支持真实二值蒙版；否则标记仅为参考标注（整张重新生成）。 */
  readonly maskSupported?: boolean
  readonly selectionId?: string
  /** 指针操作被取消（pointercancel / Esc）；取消不产生选区。 */
  readonly cancelled?: boolean
}

/** 框选矩形：两端点都换算到作品归一化坐标，任一越界/留白/取消即拒绝。 */
export function createRegionSelection(input: CreateRegionSelectionInput): StudioSelectionResult<StudioFrameSelectionRef> {
  if (!isRecord(input)) return fail('INVALID_INPUT', '缺少框选入参')
  if (input.cancelled === true) return fail('CANCELLED', '指针操作已取消，不产生选区')
  const identity = validateIdentity(input.identity)
  if (!identity.ok) return identity
  const asset = validateAsset(input.asset)
  if (!asset.ok) return asset
  const geometry = resolveGeometry(input.geometry)
  if (!geometry.ok) return geometry
  if (asset.value.width !== geometry.value.workWidth || asset.value.height !== geometry.value.workHeight) {
    return fail('INVALID_GEOMETRY', '作品表面几何尺寸与原图资产不一致，不能套用坐标')
  }
  const maskSupported = optionalBoolean(input.maskSupported, 'maskSupported')
  if (!maskSupported.ok) return maskSupported
  const start = mapClientPoint(geometry.value, input.start)
  if (!start.ok) return start
  const end = mapClientPoint(geometry.value, input.end)
  if (!end.ok) return end

  const x = round6(Math.min(start.value.nx, end.value.nx))
  const right = round6(Math.max(start.value.nx, end.value.nx))
  const y = round6(Math.min(start.value.ny, end.value.ny))
  const bottom = round6(Math.max(start.value.ny, end.value.ny))
  const width = round6(right - x)
  const height = round6(bottom - y)
  if (width < SELECTION_LIMITS.minExtent01 || height < SELECTION_LIMITS.minExtent01) {
    return fail('EMPTY_SELECTION', '框选区域为空或过小（误触），未产生选区')
  }
  const core = {
    schema: STUDIO_SELECTION_SCHEMA,
    kind: 'frame',
    mode: 'region',
    ...identity.value,
    assetRef: asset.value.assetRef,
    assetHash: asset.value.assetHash,
    width: asset.value.width,
    height: asset.value.height,
    rect01: { x, y, width, height },
    paths01: [] as readonly StudioNormalizedPath[],
    strokeWidth01: null,
    markKind: (maskSupported.value ? 'binary-mask' : 'reference-overlay') as StudioFrameMarkKind,
    markersBakedIn: false as const,
    baseLayer: 'clean-asset' as const,
  } satisfies Omit<StudioFrameSelectionRef, 'selectionId'>
  return withSelectionId(core, input.selectionId)
}

export interface StudioPenStroke {
  /** 一笔的有序指针采样（客户端 CSS 像素）。 */
  readonly points: readonly StudioPointer[]
}

export interface CreatePenSelectionInput {
  readonly identity: StudioSelectionIdentity
  readonly asset: StudioAssetIdentity
  readonly geometry: StudioSurfaceGeometry
  /** 多笔路径；撤销一笔由调用方移除对应项。空路径被忽略。 */
  readonly strokes: readonly StudioPenStroke[]
  /** 屏幕上的笔宽（客户端 CSS 像素），缺省 3；按几何缩放换算并归一化到作品宽度。 */
  readonly strokeWidthPx?: number
  readonly maskSupported?: boolean
  readonly selectionId?: string
  readonly cancelled?: boolean
}

/** 画笔选区：多笔、多点归一化；相邻重复点折叠；任一点越界/留白/取消即整体拒绝。 */
export function createPenSelection(input: CreatePenSelectionInput): StudioSelectionResult<StudioFrameSelectionRef> {
  if (!isRecord(input)) return fail('INVALID_INPUT', '缺少画笔选区入参')
  if (input.cancelled === true) return fail('CANCELLED', '指针操作已取消，不产生选区')
  const identity = validateIdentity(input.identity)
  if (!identity.ok) return identity
  const asset = validateAsset(input.asset)
  if (!asset.ok) return asset
  const geometry = resolveGeometry(input.geometry)
  if (!geometry.ok) return geometry
  if (asset.value.width !== geometry.value.workWidth || asset.value.height !== geometry.value.workHeight) {
    return fail('INVALID_GEOMETRY', '作品表面几何尺寸与原图资产不一致，不能套用坐标')
  }
  const maskSupported = optionalBoolean(input.maskSupported, 'maskSupported')
  if (!maskSupported.ok) return maskSupported

  const strokeWidthPx = input.strokeWidthPx === undefined ? SELECTION_LIMITS.defaultStrokeWidthCssPx : input.strokeWidthPx
  if (!isPositiveFinite(strokeWidthPx)) return fail('INVALID_INPUT', 'strokeWidthPx 必须为正的有限数')
  if (strokeWidthPx > SELECTION_LIMITS.maxStrokeWidthCssPx) return fail('LIMIT_EXCEEDED', '画笔笔宽超过上限')

  if (!Array.isArray(input.strokes)) return fail('INVALID_INPUT', '缺少画笔路径 strokes')
  if (input.strokes.length > SELECTION_LIMITS.maxPaths) return fail('LIMIT_EXCEEDED', '画笔笔画数超过上限')

  const paths01: StudioNormalizedPath[] = []
  let totalPoints = 0
  let minX = 1
  let minY = 1
  let maxX = 0
  let maxY = 0
  for (const stroke of input.strokes) {
    if (!isRecord(stroke) || !Array.isArray(stroke.points)) return fail('INVALID_INPUT', '画笔笔画格式无效')
    if (stroke.points.length === 0) continue
    if (stroke.points.length > SELECTION_LIMITS.maxPointsPerPath) return fail('LIMIT_EXCEEDED', '单笔采样点超过上限')
    totalPoints += stroke.points.length
    if (totalPoints > SELECTION_LIMITS.maxTotalPoints) return fail('LIMIT_EXCEEDED', '画笔采样点总数超过上限')
    const points: StudioNormalizedPoint[] = []
    for (const rawPoint of stroke.points) {
      const mapped = mapClientPoint(geometry.value, rawPoint)
      if (!mapped.ok) return mapped
      const px = round6(mapped.value.nx)
      const py = round6(mapped.value.ny)
      const previous = points[points.length - 1]
      if (previous && previous[0] === px && previous[1] === py) continue
      points.push([px, py])
      if (px < minX) minX = px
      if (px > maxX) maxX = px
      if (py < minY) minY = py
      if (py > maxY) maxY = py
    }
    if (points.length > 0) paths01.push(points)
  }
  if (paths01.length === 0) return fail('EMPTY_SELECTION', '画笔路径为空，未产生选区')

  const x = round6(minX)
  const y = round6(minY)
  const right = round6(maxX)
  const bottom = round6(maxY)
  const rect01: StudioNormalizedRect = {
    x,
    y,
    width: round6(right - x),
    height: round6(bottom - y),
  }
  const rawStrokeWidth01 = strokeWidthPx / geometry.value.scale / geometry.value.workWidth
  if (rawStrokeWidth01 > 1) return fail('LIMIT_EXCEEDED', '画笔换算后的笔宽超过作品宽度')
  const strokeWidth01 = Math.max(round6(rawStrokeWidth01), 0.000001)

  const core = {
    schema: STUDIO_SELECTION_SCHEMA,
    kind: 'frame',
    mode: 'pen',
    ...identity.value,
    assetRef: asset.value.assetRef,
    assetHash: asset.value.assetHash,
    width: asset.value.width,
    height: asset.value.height,
    rect01,
    paths01,
    strokeWidth01,
    markKind: (maskSupported.value ? 'binary-mask' : 'reference-overlay') as StudioFrameMarkKind,
    markersBakedIn: false as const,
    baseLayer: 'clean-asset' as const,
  } satisfies Omit<StudioFrameSelectionRef, 'selectionId'>
  return withSelectionId(core, input.selectionId)
}

/* -------------------------------------------------------------------------- */
/* 蒙版/标记语义                                                               */
/* -------------------------------------------------------------------------- */

export type StudioFrameEditMode = 'local-inpaint' | 'whole-image-regenerate'

export interface StudioFrameMarkPolicy {
  readonly markKind: StudioFrameMarkKind
  readonly editMode: StudioFrameEditMode
  /** 只有真实二值蒙版才可作为局部重绘依据。 */
  readonly supportsLocalInpaint: boolean
  /** 标记/蒙版永不烘入成品。 */
  readonly markersBakedIn: false
  /** 真正编辑引用的底图始终是无标记原图。 */
  readonly editBase: 'clean-asset'
  readonly notice: string
}

/** 由标记类型给出可对外说明的编辑能力；reference-overlay 绝不宣称局部重绘。 */
export function frameMarkPolicy(markKind: StudioFrameMarkKind): StudioFrameMarkPolicy {
  if (markKind === 'binary-mask') {
    return {
      markKind: 'binary-mask',
      editMode: 'local-inpaint',
      supportsLocalInpaint: true,
      markersBakedIn: false,
      editBase: 'clean-asset',
      notice: '已生成真实二值蒙版：仅支持局部重绘的工具可用于局部修改；编辑底图仍为核验后的无标记原图，蒙版不入成品。',
    }
  }
  return {
    markKind: 'reference-overlay',
    editMode: 'whole-image-regenerate',
    supportsLocalInpaint: false,
    markersBakedIn: false,
    editBase: 'clean-asset',
    notice: '参考标记只说明要改的位置：将参考标记重新生成整张，其他区域也可能变化；标记不会烘入成品。',
  }
}
