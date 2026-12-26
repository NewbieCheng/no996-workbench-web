/** 可序列化选区引用的解析与当前状态复核（过期版本、换图、空选、越界、取消）。 */

import type {
  StudioAssetIdentity,
  StudioElementSelectionRef,
  StudioFrameSelectionRef,
  StudioNormalizedPath,
  StudioNormalizedPoint,
  StudioNormalizedRect,
  StudioSelectionIdentity,
  StudioSelectionRef,
  StudioSelectionResult,
  StudioTextRange,
} from './studio-selection-types.ts'
import { SELECTION_LIMITS, STUDIO_SELECTION_SCHEMA } from './studio-selection-types.ts'
import {
  digestText,
  EPSILON,
  fail,
  isFiniteNumber,
  isNonNegativeInteger,
  isPositiveFinite,
  isPositiveInteger,
  isRecord,
  isRefString,
  ok,
  TEXT_DIGEST_RE,
  validateIdentity,
} from './studio-selection-core.ts'

/* -------------------------------------------------------------------------- */
/* 反序列化与复核                                                              */
/* -------------------------------------------------------------------------- */

function parseElementRef(
  value: Record<string, unknown>,
  identity: StudioSelectionIdentity,
  selectionId: string,
): StudioSelectionResult<StudioElementSelectionRef> {
  const { nodeId, fieldPath, mode, textLength, textDigest, range } = value
  if (!isRefString(nodeId, 256)) return fail('INVALID_SELECTION', 'nodeId 无效')
  if (!isRefString(fieldPath, 512)) return fail('INVALID_SELECTION', 'fieldPath 无效')
  if (mode !== 'element' && mode !== 'text-range') return fail('INVALID_SELECTION', '元素选区 mode 无效')
  if (!isNonNegativeInteger(textLength)) return fail('INVALID_SELECTION', 'textLength 无效')
  if (typeof textDigest !== 'string' || !TEXT_DIGEST_RE.test(textDigest)) return fail('INVALID_SELECTION', 'textDigest 无效')
  if (textLength === 0) return fail('EMPTY_SELECTION', '元素选区引用的原文为空')
  let normalizedRange: StudioTextRange | null = null
  if (mode === 'element') {
    if (range !== null) return fail('INVALID_SELECTION', '整元素选区不应携带 range')
  } else {
    if (!isRecord(range)) return fail('INVALID_SELECTION', '文字范围选区缺少 range')
    const { start, end } = range
    if (typeof start !== 'number' || typeof end !== 'number' || !Number.isInteger(start) || !Number.isInteger(end)) {
      return fail('INVALID_SELECTION', 'range 必须是整数偏移')
    }
    if (start < 0 || end > textLength) return fail('OUT_OF_BOUNDS', '文字范围超出原文长度')
    if (start === end) return fail('EMPTY_SELECTION', '文字范围为空')
    if (start > end) return fail('INVALID_SELECTION', '文字范围必须是归一化后的 [start,end)')
    normalizedRange = { start, end }
  }
  return ok({
    schema: STUDIO_SELECTION_SCHEMA,
    kind: 'element',
    selectionId,
    ...identity,
    mode,
    nodeId,
    fieldPath,
    range: normalizedRange,
    textLength,
    textDigest,
  })
}

function parseFrameRef(
  value: Record<string, unknown>,
  identity: StudioSelectionIdentity,
  selectionId: string,
): StudioSelectionResult<StudioFrameSelectionRef> {
  const { mode, assetRef, assetHash, width: assetWidth, height: assetHeight, rect01, paths01, strokeWidth01, markKind } = value
  if (mode !== 'region' && mode !== 'pen') return fail('INVALID_SELECTION', '画面选区 mode 无效')
  if (!isRefString(assetRef, 512)) return fail('INVALID_ASSET_REF', 'assetRef 不能是 data:/blob: 内嵌数据')
  if (!isRefString(assetHash, 256)) return fail('INVALID_ASSET_REF', 'assetHash 无效')
  if (!isPositiveInteger(assetWidth) || !isPositiveInteger(assetHeight)) return fail('INVALID_SELECTION', '画面选区原图宽高无效')
  if (markKind !== 'reference-overlay' && markKind !== 'binary-mask') return fail('INVALID_SELECTION', 'markKind 无效')
  if (value.markersBakedIn !== false) return fail('INVALID_SELECTION', '选区引用必须声明标记不入成品')
  if (value.baseLayer !== 'clean-asset') return fail('INVALID_SELECTION', '画面选区必须引用无标记干净底图')
  if (!isRecord(rect01)) return fail('INVALID_SELECTION', '画面选区缺少 rect01')
  const { x, y, width: rectWidth, height: rectHeight } = rect01
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(rectWidth) || !isFiniteNumber(rectHeight)) {
    return fail('INVALID_SELECTION', 'rect01 坐标必须为有限数')
  }
  if (x < 0 || y < 0 || rectWidth < 0 || rectHeight < 0 || x + rectWidth > 1 + EPSILON || y + rectHeight > 1 + EPSILON) {
    return fail('OUT_OF_BOUNDS', '选区坐标超出作品范围 [0,1]')
  }
  const normalizedRect: StudioNormalizedRect = { x, y, width: rectWidth, height: rectHeight }

  if (mode === 'region') {
    if (rectWidth <= 0 || rectHeight <= 0) return fail('EMPTY_SELECTION', '框选区域为空')
    if (!Array.isArray(paths01) || paths01.length !== 0) return fail('INVALID_SELECTION', '矩形选区不应携带 paths01')
    if (strokeWidth01 !== null) return fail('INVALID_SELECTION', '矩形选区不应携带 strokeWidth01')
    return ok({
      schema: STUDIO_SELECTION_SCHEMA,
      kind: 'frame',
      selectionId,
      ...identity,
      mode: 'region',
      assetRef,
      assetHash,
      width: assetWidth,
      height: assetHeight,
      rect01: normalizedRect,
      paths01: [],
      strokeWidth01: null,
      markKind,
      markersBakedIn: false,
      baseLayer: 'clean-asset',
    })
  }

  if (rectWidth <= 0 && rectHeight <= 0) return fail('EMPTY_SELECTION', '画笔选区外接矩形为空')
  if (!Array.isArray(paths01) || paths01.length === 0) return fail('EMPTY_SELECTION', '画笔路径为空')
  if (paths01.length > SELECTION_LIMITS.maxPaths) return fail('LIMIT_EXCEEDED', '画笔笔画数超过上限')
  const paths: StudioNormalizedPath[] = []
  let totalPoints = 0
  for (const rawPath of paths01) {
    if (!Array.isArray(rawPath) || rawPath.length === 0) return fail('INVALID_SELECTION', '画笔路径格式无效')
    if (rawPath.length > SELECTION_LIMITS.maxPointsPerPath) return fail('LIMIT_EXCEEDED', '单笔采样点超过上限')
    totalPoints += rawPath.length
    if (totalPoints > SELECTION_LIMITS.maxTotalPoints) return fail('LIMIT_EXCEEDED', '画笔采样点总数超过上限')
    const points: StudioNormalizedPoint[] = []
    for (const rawPoint of rawPath) {
      if (!Array.isArray(rawPoint) || rawPoint.length !== 2 || !isFiniteNumber(rawPoint[0]) || !isFiniteNumber(rawPoint[1])) {
        return fail('INVALID_SELECTION', '画笔点格式无效')
      }
      const px = rawPoint[0]
      const py = rawPoint[1]
      if (px < 0 || px > 1 || py < 0 || py > 1) return fail('OUT_OF_BOUNDS', '画笔坐标超出作品范围')
      points.push([px, py])
    }
    paths.push(points)
  }
  if (!isPositiveFinite(strokeWidth01) || strokeWidth01 > 1) return fail('INVALID_SELECTION', 'strokeWidth01 无效')
  return ok({
    schema: STUDIO_SELECTION_SCHEMA,
    kind: 'frame',
    selectionId,
    ...identity,
    mode: 'pen',
    assetRef,
    assetHash,
    width: assetWidth,
    height: assetHeight,
    rect01: normalizedRect,
    paths01: paths,
    strokeWidth01,
    markKind,
    markersBakedIn: false,
    baseLayer: 'clean-asset',
  })
}

/**
 * 解析/校验可序列化的选区引用（接受 JSON 字符串或已解析对象）。
 * 拒绝未知 schema、内嵌 data:/blob:、越界坐标、空选与超限路径；不访问 DOM/网络。
 */
export function parseSelectionRef(raw: unknown): StudioSelectionResult<StudioSelectionRef> {
  let value: unknown = raw
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw) as unknown
    } catch {
      return fail('INVALID_SELECTION', '选区引用不是合法 JSON')
    }
  }
  if (!isRecord(value)) return fail('INVALID_SELECTION', '选区引用必须是对象')
  if (value.schema !== STUDIO_SELECTION_SCHEMA) return fail('INVALID_SELECTION', '选区引用 schema 不匹配')
  const { selectionId } = value
  if (!isRefString(selectionId, 128)) return fail('INVALID_SELECTION', 'selectionId 无效')
  const identity = validateIdentity(value)
  if (!identity.ok) return fail('INVALID_SELECTION', identity.error.message)
  if (value.kind === 'element') return parseElementRef(value, identity.value, selectionId)
  if (value.kind === 'frame') return parseFrameRef(value, identity.value, selectionId)
  return fail('INVALID_SELECTION', '未知的选区类型')
}

/** 复核选区时由 Host/渲染器提供的当前事实；只信当前回读，不信客户端传回的旧事实。 */
export interface StudioSelectionCurrentState {
  /** 指针操作被取消（pointercancel / Esc）。 */
  readonly cancelled?: boolean
  /** 目标作品/版本/节点已被删除或不再可用。 */
  readonly targetRemoved?: boolean
  readonly documentId?: string
  /** 当前作品修订号；必须与选区 baseRevision 相同。 */
  readonly revision?: number
  readonly versionId?: string
  readonly sessionId?: string
  readonly bindingVersion?: number
  readonly targetId?: string
  /** 元素选区：当前节点原文（用于重算摘要与范围）。 */
  readonly text?: string
  /** 画面选区：当前可信资产身份（原图引用、内容哈希、尺寸）。 */
  readonly asset?: StudioAssetIdentity
  /** 当前编辑面是否支持真实二值蒙版；显式 false 时 binary-mask 选区失效。 */
  readonly maskSupported?: boolean
}

/**
 * 复核选区引用是否仍可用于当前状态。任一条件不满足即拒绝：
 * 取消 → CANCELLED；目标/绑定/会话/作品切换或删除 → TARGET_CHANGED；
 * revision/versionId 前进 → STALE_REVISION；换图/原图内容或尺寸变化 → ASSET_CHANGED；
 * 原文变化或摘要不符 → TEXT_CHANGED / OUT_OF_BOUNDS / EMPTY_SELECTION；
 * 真实蒙版能力丧失 → MASK_UNSUPPORTED。通过时原样返回规范化引用。
 */
export function revalidateSelection(
  selection: StudioSelectionRef,
  current: StudioSelectionCurrentState,
): StudioSelectionResult<StudioSelectionRef> {
  if (!isRecord(current)) return fail('INVALID_INPUT', '缺少当前作品状态，无法复核选区')
  if (current.cancelled === true) return fail('CANCELLED', '指针操作已取消，不产生或使用选区')
  const checked = parseSelectionRef(selection)
  if (!checked.ok) return checked
  const ref = checked.value

  if (current.targetRemoved === true) return fail('TARGET_CHANGED', '目标作品或节点已删除，选区失效')
  if (current.documentId !== ref.documentId) return fail('TARGET_CHANGED', '作品已切换，不能沿用旧选区')
  if (current.sessionId !== ref.sessionId) return fail('TARGET_CHANGED', '会话已切换，不能沿用旧选区')
  if (current.targetId !== ref.targetId) return fail('TARGET_CHANGED', '目标已切换，不能沿用旧选区')
  if (current.bindingVersion !== ref.bindingVersion) return fail('TARGET_CHANGED', '会话与本作的绑定已变化，请重新选择')

  if (!isNonNegativeInteger(current.revision)) return fail('INVALID_INPUT', '复核时必须提供当前作品 revision')
  if (current.revision !== ref.baseRevision) return fail('STALE_REVISION', '作品版本已变化，旧选区不能套用到新版本')
  if (ref.versionId !== undefined && current.versionId !== ref.versionId) {
    return fail('STALE_REVISION', '作品版本快照已变化，旧选区失效')
  }

  if (ref.kind === 'element') {
    if (typeof current.text !== 'string') return fail('INVALID_INPUT', '复核元素选区时必须提供当前原文')
    if (current.text.length > SELECTION_LIMITS.maxTextLength) return fail('LIMIT_EXCEEDED', '原文超过选区摘要长度上限')
    let selected: string
    if (ref.mode === 'element') {
      selected = current.text
    } else {
      const range = ref.range
      if (range === null) return fail('INVALID_SELECTION', '文字范围选区缺少 range')
      if (range.end > current.text.length) return fail('OUT_OF_BOUNDS', '选区文字范围超出当前原文长度')
      selected = current.text.slice(range.start, range.end)
    }
    if (selected.trim().length === 0) return fail('EMPTY_SELECTION', '所选文字已为空或仅剩空白，未产生有效选区')
    if (digestText(selected) !== ref.textDigest) return fail('TEXT_CHANGED', '所选原文已变化，选区摘要校验不通过')
    return ok(ref)
  }

  if (!isRecord(current.asset)) return fail('INVALID_INPUT', '复核画面选区时必须提供当前资产身份')
  const { assetRef, assetHash, width, height } = current.asset
  if (assetRef !== ref.assetRef || assetHash !== ref.assetHash || width !== ref.width || height !== ref.height) {
    return fail('ASSET_CHANGED', '作品已换图或原图内容/尺寸已变化，旧选区坐标不能套用')
  }
  if (current.maskSupported !== undefined && typeof current.maskSupported !== 'boolean') {
    return fail('INVALID_INPUT', 'maskSupported 必须是布尔值')
  }
  if (ref.markKind === 'binary-mask' && current.maskSupported === false) {
    return fail('MASK_UNSUPPORTED', '当前编辑面不支持真实二值蒙版，不能沿用局部重绘选区')
  }
  return ok(ref)
}
