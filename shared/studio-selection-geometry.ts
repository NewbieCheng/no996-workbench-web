/** 选区表面几何与客户端指针 → 作品坐标换算（纯函数）。 */

import type {
  StudioNormalizedPoint,
  StudioPointer,
  StudioPoint,
  StudioSelectionResult,
  StudioSurfaceGeometry,
} from './studio-selection-types.ts'
import {
  clamp01,
  clampNumber,
  EPSILON,
  fail,
  isFiniteNumber,
  isPositiveFinite,
  isRecord,
  ok,
} from './studio-selection-core.ts'

/* -------------------------------------------------------------------------- */
/* 表面几何与指针换算                                                          */
/* -------------------------------------------------------------------------- */

export interface ResolvedGeometry {
  readonly workWidth: number
  readonly workHeight: number
  readonly viewportLeft: number
  readonly viewportTop: number
  readonly viewportWidth: number
  readonly viewportHeight: number
  readonly contentWidth: number
  readonly contentHeight: number
  readonly scrollLeft: number
  readonly scrollTop: number
  readonly scale: number
  readonly rotationDeg: number
  readonly panX: number
  readonly panY: number
}

function optionalGeometryNumber(record: Record<string, unknown>, key: string, fallback: number): number | null {
  const value = record[key]
  if (value === undefined) return fallback
  return isFiniteNumber(value) ? value : null
}

export function resolveGeometry(geometry: unknown): StudioSelectionResult<ResolvedGeometry> {
  if (!isRecord(geometry)) return fail('INVALID_GEOMETRY', '缺少作品表面几何信息')
  const { workWidth, workHeight } = geometry
  if (!isPositiveFinite(workWidth) || !isPositiveFinite(workHeight)) {
    return fail('INVALID_GEOMETRY', 'workWidth/workHeight 必须为正的有限数')
  }
  const viewport = geometry.viewport
  if (!isRecord(viewport)) return fail('INVALID_GEOMETRY', '缺少可见容器框 viewport')
  const { left, top, width, height } = viewport
  if (!isFiniteNumber(left) || !isFiniteNumber(top) || !isPositiveFinite(width) || !isPositiveFinite(height)) {
    return fail('INVALID_GEOMETRY', 'viewport 必须是 left/top 有限且 width/height 为正的矩形')
  }
  const contentWidth = optionalGeometryNumber(geometry, 'contentWidth', width)
  const contentHeight = optionalGeometryNumber(geometry, 'contentHeight', height)
  if (contentWidth === null || contentWidth <= 0 || contentHeight === null || contentHeight <= 0) {
    return fail('INVALID_GEOMETRY', 'contentWidth/contentHeight 必须为正的有限数')
  }
  const scrollLeft = optionalGeometryNumber(geometry, 'scrollLeft', 0)
  const scrollTop = optionalGeometryNumber(geometry, 'scrollTop', 0)
  if (scrollLeft === null || scrollTop === null) return fail('INVALID_GEOMETRY', '滚动偏移必须为有限数')
  const scale = optionalGeometryNumber(geometry, 'scale', 1)
  if (scale === null || scale <= 0) return fail('INVALID_GEOMETRY', 'scale 必须为正的有限数')
  const rotationDeg = optionalGeometryNumber(geometry, 'rotationDeg', 0)
  if (rotationDeg === null) return fail('INVALID_GEOMETRY', 'rotationDeg 必须为有限数')
  const panX = optionalGeometryNumber(geometry, 'panX', 0)
  const panY = optionalGeometryNumber(geometry, 'panY', 0)
  if (panX === null || panY === null) return fail('INVALID_GEOMETRY', '平移量必须为有限数')
  const devicePixelRatio = optionalGeometryNumber(geometry, 'devicePixelRatio', 1)
  if (devicePixelRatio === null || devicePixelRatio <= 0) {
    return fail('INVALID_GEOMETRY', 'devicePixelRatio 必须为正的有限数')
  }
  // devicePixelRatio 仅参与合法性校验，永不进入坐标换算。
  return ok({
    workWidth,
    workHeight,
    viewportLeft: left,
    viewportTop: top,
    viewportWidth: width,
    viewportHeight: height,
    contentWidth,
    contentHeight,
    scrollLeft,
    scrollTop,
    scale,
    rotationDeg,
    panX,
    panY,
  })
}

export interface MappedPoint {
  readonly workX: number
  readonly workY: number
  readonly nx: number
  readonly ny: number
}

export function mapClientPoint(geometry: ResolvedGeometry, pointer: unknown): StudioSelectionResult<MappedPoint> {
  if (!isRecord(pointer) || !isFiniteNumber(pointer.clientX) || !isFiniteNumber(pointer.clientY)) {
    return fail('INVALID_INPUT', '指针坐标必须为有限数')
  }
  const { clientX, clientY } = pointer
  if (
    clientX < geometry.viewportLeft - EPSILON ||
    clientX > geometry.viewportLeft + geometry.viewportWidth + EPSILON ||
    clientY < geometry.viewportTop - EPSILON ||
    clientY > geometry.viewportTop + geometry.viewportHeight + EPSILON
  ) {
    return fail('OUT_OF_BOUNDS', '指针位于可见作品区域之外，不产生选区')
  }
  // 1) 客户端坐标 → 容器内坐标；2) 加滚动一次 → 滚动内容坐标。
  const cx = clientX - geometry.viewportLeft + geometry.scrollLeft
  const cy = clientY - geometry.viewportTop + geometry.scrollTop
  // 3) 相对作品中心（内容中心 + 平移）求差。
  const dx = cx - (geometry.contentWidth / 2 + geometry.panX)
  const dy = cy - (geometry.contentHeight / 2 + geometry.panY)
  // 4) 逆旋转（屏幕坐标 y 向下，顺时针为正）。
  const radians = (geometry.rotationDeg * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const rx = dx * cos + dy * sin
  const ry = -dx * sin + dy * cos
  // 5) 除以缩放，从作品中心还原为作品像素坐标。
  const workX = geometry.workWidth / 2 + rx / geometry.scale
  const workY = geometry.workHeight / 2 + ry / geometry.scale
  if (
    workX < -EPSILON ||
    workX > geometry.workWidth + EPSILON ||
    workY < -EPSILON ||
    workY > geometry.workHeight + EPSILON
  ) {
    return fail('OUT_OF_BOUNDS', '指针落在作品内容之外（留白/空区），不产生选区')
  }
  const clampedX = clampNumber(workX, 0, geometry.workWidth)
  const clampedY = clampNumber(workY, 0, geometry.workHeight)
  return ok({
    workX: clampedX,
    workY: clampedY,
    nx: clamp01(clampedX / geometry.workWidth),
    ny: clamp01(clampedY / geometry.workHeight),
  })
}

/** 客户端指针（CSS px）→ 作品像素坐标（含容器偏移、滚动、缩放、平移、旋转的逆变换）。 */
export function clientPointToWork(
  geometry: StudioSurfaceGeometry,
  pointer: StudioPointer,
): StudioSelectionResult<StudioPoint> {
  const resolved = resolveGeometry(geometry)
  if (!resolved.ok) return resolved
  const mapped = mapClientPoint(resolved.value, pointer)
  if (!mapped.ok) return mapped
  return ok({ x: mapped.value.workX, y: mapped.value.workY })
}

/** 客户端指针（CSS px）→ 作品归一化坐标 [0,1]×[0,1]（保留全精度）。 */
export function clientPointToNormalized(
  geometry: StudioSurfaceGeometry,
  pointer: StudioPointer,
): StudioSelectionResult<StudioNormalizedPoint> {
  const resolved = resolveGeometry(geometry)
  if (!resolved.ok) return resolved
  const mapped = mapClientPoint(resolved.value, pointer)
  if (!mapped.ok) return mapped
  return ok([mapped.value.nx, mapped.value.ny])
}
