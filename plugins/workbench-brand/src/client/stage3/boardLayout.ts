/**
 * Deterministic layout model for the stage-3 command board.
 *
 * One coordinate model owns the node rectangles, every edge endpoint (card
 * side midpoints) and the curved paths. Nodes and SVG edges live in the same
 * transformed world layer, so panning, zooming, resizing or dragging a node
 * never detaches an endpoint from its card.
 */
import type { Stage3Role, Stage3Template } from './api.ts'

export type BoardOrientation = 'horizontal' | 'vertical'
export type BoardPoint = { x: number; y: number }
export type BoardRect = BoardPoint & { w: number; h: number }
export type BoardMoves = Record<string, { dx: number; dy: number }>
export type BoardRoute = 'forward' | 'back-top' | 'back-bottom' | 'back-right'
export type BoardEdgeKind = 'deliver' | 'review' | 'report' | 'return'

export interface BoardNodeBox {
  roleId: string
  rect: BoardRect
  column: number
  index: number
}

export interface BoardEdge {
  key: string
  from: string
  to: string
  kind: BoardEdgeKind
  label: string
  path: string
  fromPoint: BoardPoint
  toPoint: BoardPoint
  route: BoardRoute
  lane: number
  span: number
}

export interface BoardLayout {
  orientation: BoardOrientation
  width: number
  height: number
  nodes: Record<string, BoardRect>
  order: string[]
  columns: string[][]
  edges: BoardEdge[]
  padding: { top: number; right: number; bottom: number; left: number }
  metrics: BoardMetrics
}

export interface BoardMetrics {
  nodeW: number
  nodeH: number
  colGap: number
  rowGap: number
  wrap: number
}

export interface BoardLayoutOptions {
  /** Container width used to choose orientation, wrapping and node metrics. */
  width?: number
  orientation?: BoardOrientation
  metrics?: Partial<BoardMetrics>
  moves?: BoardMoves
}

export interface BoardView {
  x: number
  y: number
  scale: number
}

export interface BoardPadding {
  top: number
  right: number
  bottom: number
  left: number
}

interface RawEdge {
  from: string
  to: string
  kind: BoardEdgeKind
  label: string
}

const KINDS: ReadonlySet<string> = new Set(['deliver', 'review', 'report', 'return'])

/** Responsive metrics. Narrow containers flip to a top-to-bottom flow. */
export function metricsForWidth(width: number): { orientation: BoardOrientation; metrics: BoardMetrics } {
  if (width >= 940) {
    return {
      orientation: 'horizontal',
      metrics: { nodeW: 198, nodeH: 114, colGap: 46, rowGap: 38, wrap: 1 },
    }
  }
  if (width >= 560) {
    return {
      orientation: 'vertical',
      metrics: { nodeW: 214, nodeH: 108, colGap: 34, rowGap: 32, wrap: 2 },
    }
  }
  return {
    orientation: 'vertical',
    metrics: { nodeW: 228, nodeH: 104, colGap: 26, rowGap: 26, wrap: 1 },
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function roleEdges(template: Stage3Template | null, roles: Stage3Role[]): RawEdge[] {
  const roleIds = new Set(roles.map((role) => role.id))
  const result: RawEdge[] = []
  const seen = new Set<string>()
  const push = (from: unknown, to: unknown, kind: unknown, label: unknown): void => {
    if (typeof from !== 'string' || typeof to !== 'string') return
    if (!roleIds.has(from) || !roleIds.has(to) || from === to) return
    const normalizedKind: BoardEdgeKind = typeof kind === 'string' && KINDS.has(kind) ? kind as BoardEdgeKind : 'deliver'
    const key = `${from}->${to}:${normalizedKind}`
    if (seen.has(key)) return
    seen.add(key)
    result.push({ from, to, kind: normalizedKind, label: typeof label === 'string' ? label : '' })
  }

  const declared = template?.layout?.handoffEdges
  if (Array.isArray(declared) && declared.length > 0) {
    for (const edge of declared) {
      const item = edge as { from?: unknown; to?: unknown; kind?: unknown; label?: unknown }
      push(item.from, item.to, item.kind, item.label)
    }
    return result
  }

  const leadId = roles.find((role) => role.lead)?.id ?? null
  for (const role of roles) {
    for (const target of role.handoffTo ?? []) {
      const kind: BoardEdgeKind = target === leadId ? 'report' : target && roles.find((item) => item.id === target)?.reviewer ? 'review' : 'deliver'
      push(role.id, target, kind, '')
    }
    if (role.managerId) {
      const kind: BoardEdgeKind = role.managerId === leadId ? 'report' : 'deliver'
      push(role.id, role.managerId, kind, '')
    }
  }
  return result
}

/**
 * Columns flow from the lead on the left (horizontal) or top (vertical).
 * Dependencies and the manager chain push downstream roles further away;
 * edges that report back into the lead, and explicit return edges, do not.
 */
function assignColumns(roles: Stage3Role[], edges: RawEdge[]): Map<string, number> {
  const roleById = new Map(roles.map((role) => [role.id, role]))
  const lead = roles.find((role) => role.lead) ?? roles[0]
  const leadId = lead?.id ?? ''
  const columns = new Map<string, number>()
  for (const role of roles) columns.set(role.id, role.id === leadId ? 0 : 1)
  if (!leadId) return columns

  const forward = edges.filter((edge) => edge.kind !== 'return'
    && edge.to !== leadId
    && edge.from !== edge.to
    && roleById.has(edge.from)
    && roleById.has(edge.to))

  lid: for (let pass = 0; pass < roles.length * 3; pass += 1) {
    let changed = false
    for (const role of roles) {
      if (role.id === leadId) continue
      const current = columns.get(role.id) ?? 0
      let need = current
      if (role.managerId && role.managerId !== role.id && columns.has(role.managerId)) {
        need = Math.max(need, (columns.get(role.managerId) ?? 0) + 1)
      }
      for (const edge of forward) {
        if (edge.to !== role.id) continue
        need = Math.max(need, (columns.get(edge.from) ?? 0) + 1)
      }
      if (need !== current) {
        columns.set(role.id, need)
        changed = true
      }
    }
    if (!changed) break lid
  }
  // Contiguous from zero in case a template only had manager-less branches.
  const used = [...new Set(columns.values())].sort((a, b) => a - b)
  const remap = new Map(used.map((value, index) => [value, index]))
  for (const [id, value] of columns) columns.set(id, remap.get(value) ?? 0)
  return columns
}

/** Order nodes inside one column to reduce crossings against the previous column. */
function orderColumns(roles: Stage3Role[], edges: RawEdge[], columns: Map<string, number>): string[][] {
  const roleIndex = new Map(roles.map((role, index) => [role.id, index]))
  const buckets = Array.from({ length: Math.max(0, ...columns.values()) + 1 }, () => [] as string[])
  for (const role of roles) {
    const col = columns.get(role.id) ?? 0
    const bucket = buckets[col]
    if (bucket) bucket.push(role.id)
  }
  const predecessors = new Map<string, string[]>()
  for (const edge of edges) {
    if (edge.kind === 'return') continue
    const list = predecessors.get(edge.to) ?? []
    list.push(edge.from)
    predecessors.set(edge.to, list)
  }
  for (let col = 1; col < buckets.length; col += 1) {
    const previous = new Map(buckets[col - 1].map((id, index) => [id, index]))
    const bucket = buckets[col]
    bucket.sort((a, b) => {
      const score = (id: string): number => {
        const preds = (predecessors.get(id) ?? []).filter((from) => previous.has(from))
        if (preds.length === 0) return Number.POSITIVE_INFINITY
        return preds.reduce((sum, from) => sum + (previous.get(from) ?? 0), 0) / preds.length
      }
      const sa = score(a)
      const sb = score(b)
      if (sa !== sb) return sa - sb
      return (roleIndex.get(a) ?? 0) - (roleIndex.get(b) ?? 0)
    })
  }
  return buckets
}

interface BasePosition {
  x: number
  y: number
}

function buildEdges(
  rawEdges: RawEdge[],
  nodes: Record<string, BoardRect>,
  columns: Map<string, number>,
  orientation: BoardOrientation,
  padding: BoardPadding,
  width: number,
  height: number,
): BoardEdge[] {
  const edges: BoardEdge[] = []
  const ordered = [...rawEdges].sort((a, b) => {
    const fromA = nodes[a.from]
    const fromB = nodes[b.from]
    const toA = nodes[a.to]
    const toB = nodes[b.to]
    const spanA = fromA && toA ? Math.hypot((fromA.x + fromA.w / 2) - (toA.x + toA.w / 2), (fromA.y + fromA.h / 2) - (toA.y + toA.h / 2)) : 0
    const spanB = fromB && toB ? Math.hypot((fromB.x + fromB.w / 2) - (toB.x + toB.w / 2), (fromB.y + fromB.h / 2) - (toB.y + toB.h / 2)) : 0
    if (spanA !== spanB) return spanA - spanB
    return `${a.from}->${a.to}:${a.kind}`.localeCompare(`${b.from}->${b.to}:${b.kind}`)
  })

  const topLane = new Map<string, number>()
  const bottomLane = new Map<string, number>()
  const rightLane = new Map<string, number>()
  let topCount = 0
  let bottomCount = 0
  let rightCount = 0

  for (const edge of ordered) {
    const fromRect = nodes[edge.from]
    const toRect = nodes[edge.to]
    if (!fromRect || !toRect) continue
    const edgeKey = `${edge.kind}:${edge.from}->${edge.to}`
    const fromCol = columns.get(edge.from) ?? 0
    const toCol = columns.get(edge.to) ?? 0
    let forward = edge.kind !== 'return' && toCol > fromCol
    if (orientation === 'vertical' && edge.kind !== 'return' && toCol === fromCol) forward = true
    if (forward) {
      const fromPoint = orientation === 'horizontal'
        ? { x: fromRect.x + fromRect.w, y: fromRect.y + fromRect.h / 2 }
        : { x: fromRect.x + fromRect.w / 2, y: fromRect.y + fromRect.h }
      const toPoint = orientation === 'horizontal'
        ? { x: toRect.x, y: toRect.y + toRect.h / 2 }
        : { x: toRect.x + toRect.w / 2, y: toRect.y }
      const dx = toPoint.x - fromPoint.x
      const dy = toPoint.y - fromPoint.y
      let path: string
      if (orientation === 'horizontal') {
        const bend = Math.max(18, Math.abs(dx) * 0.45)
        path = `M${fromPoint.x} ${fromPoint.y}C${fromPoint.x + bend} ${fromPoint.y} ${toPoint.x - bend} ${toPoint.y} ${toPoint.x} ${toPoint.y}`
      } else {
        const bend = Math.max(18, Math.abs(dy) * 0.45)
        path = `M${fromPoint.x} ${fromPoint.y}C${fromPoint.x} ${fromPoint.y + bend} ${toPoint.x} ${toPoint.y - bend} ${toPoint.x} ${toPoint.y}`
      }
      edges.push({
        key: `${edge.kind}:${edge.from}->${edge.to}`,
        from: edge.from,
        to: edge.to,
        kind: edge.kind,
        label: edge.label,
        path,
        fromPoint,
        toPoint,
        route: 'forward',
        lane: 0,
        span: Math.hypot(dx, dy),
      })
      continue
    }

    if (orientation === 'horizontal') {
      const fromPoint = { x: fromRect.x + fromRect.w, y: fromRect.y + fromRect.h / 2 }
      const toPoint = { x: toRect.x, y: toRect.y + toRect.h / 2 }
      if (edge.kind === 'return') {
        const lane = bottomLane.get(edgeKey) ?? bottomCount
        if (!bottomLane.has(edgeKey)) { bottomLane.set(edgeKey, bottomCount); bottomCount += 1 }
        const laneY = height - padding.bottom + 16 + lane * 16
        const corner = 22
        const sx = fromPoint.x
        const sy = fromPoint.y
        const tx = toPoint.x
        const ty = toPoint.y
        const path = `M${sx} ${sy}C${sx + corner} ${sy} ${sx + corner} ${laneY} ${sx + corner} ${laneY}L${tx - corner} ${laneY}C${tx - corner} ${laneY} ${tx - corner} ${ty} ${tx} ${ty}`
        edges.push({ key: edgeKey, from: edge.from, to: edge.to, kind: edge.kind, label: edge.label, path, fromPoint, toPoint, route: 'back-bottom', lane, span: Math.abs(fromPoint.x - toPoint.x) })
      } else {
        const lane = topLane.get(edgeKey) ?? topCount
        if (!topLane.has(edgeKey)) { topLane.set(edgeKey, topCount); topCount += 1 }
        const laneY = padding.top - 16 - lane * 16
        const corner = 22
        const sx = fromPoint.x
        const sy = fromPoint.y
        const tx = toPoint.x
        const ty = toPoint.y
        const path = `M${sx} ${sy}C${sx + corner} ${sy} ${sx + corner} ${laneY} ${sx + corner} ${laneY}L${tx - corner} ${laneY}C${tx - corner} ${laneY} ${tx - corner} ${ty} ${tx} ${ty}`
        edges.push({ key: edgeKey, from: edge.from, to: edge.to, kind: edge.kind, label: edge.label, path, fromPoint, toPoint, route: 'back-top', lane, span: Math.abs(fromPoint.x - toPoint.x) })
      }
      continue
    }

    // Vertical backward edge: route along the right-hand lane from right-mid to right-mid.
    const fromPoint = { x: fromRect.x + fromRect.w, y: fromRect.y + fromRect.h / 2 }
    const toPoint = { x: toRect.x + toRect.w, y: toRect.y + toRect.h / 2 }
    const lane = rightLane.get(edgeKey) ?? rightCount
    if (!rightLane.has(edgeKey)) { rightLane.set(edgeKey, rightCount); rightCount += 1 }
    const maxRight = width - padding.right
    const laneX = maxRight + 16 + lane * 16
    const sx = fromPoint.x
    const sy = fromPoint.y
    const tx = toPoint.x
    const ty = toPoint.y
    const path = `M${sx} ${sy}C${sx + 12} ${sy} ${laneX - 10} ${sy} ${laneX} ${sy}L${laneX} ${ty}C${laneX - 10} ${ty} ${tx + 12} ${ty} ${tx} ${ty}`
    edges.push({ key: edgeKey, from: edge.from, to: edge.to, kind: edge.kind, label: edge.label, path, fromPoint, toPoint, route: 'back-right', lane, span: Math.abs(fromPoint.y - toPoint.y) })
  }
  return edges
}

/**
 * Build the complete board layout.
 * World width/height stay stable under node moves (nodes are clamped inside
 * the padded world), so dragging never triggers a disorienting refit.
 */
export function buildBoardLayout(template: Stage3Template | null, options: BoardLayoutOptions = {}): BoardLayout {
  const roles = template?.roles ?? []
  const widthHint = typeof options.width === 'number' && options.width > 0 ? options.width : 1200
  const derived = metricsForWidth(widthHint)
  const orientation = options.orientation ?? derived.orientation
  const metrics: BoardMetrics = { ...derived.metrics, ...(options.metrics ?? {}) }
  if (orientation === 'horizontal') metrics.wrap = 1
  const moves = options.moves ?? {}
  const lead = roles.find((role) => role.lead) ?? roles[0] ?? null
  const leadId = lead?.id ?? ''

  if (roles.length === 0) {
    return {
      orientation,
      width: 640,
      height: 360,
      nodes: {},
      order: [],
      columns: [],
      edges: [],
      padding: { top: 24, right: 24, bottom: 24, left: 24 },
      metrics,
    }
  }

  const edgesRaw = roleEdges(template, roles)
  const columnMap = assignColumns(roles, edgesRaw)
  const columns = orderColumns(roles, edgesRaw, columnMap)
  const nodeW = metrics.nodeW
  const nodeH = metrics.nodeH
  const { colGap, rowGap } = metrics

  // Determine lane reserves before final node placement.
  const backwardReturn = edgesRaw.filter((edge) => edge.kind === 'return').length
  const backwardOther = edgesRaw.filter((edge) => {
    if (edge.kind === 'return') return false
    const fromCol = columnMap.get(edge.from) ?? 0
    const toCol = columnMap.get(edge.to) ?? 0
    return toCol <= fromCol
  }).length

  const margin = orientation === 'horizontal' ? 28 : 22
  let padding: BoardPadding
  if (orientation === 'horizontal') {
    const topReserve = backwardOther > 0 ? 12 + backwardOther * 16 : 0
    const bottomReserve = backwardReturn > 0 ? 12 + backwardReturn * 16 : 0
    padding = { top: 24 + topReserve, right: 28, bottom: 24 + bottomReserve, left: 28 }
  } else {
    const rightReserve = backwardOther + backwardReturn > 0 ? 12 + (backwardOther + backwardReturn) * 16 : 0
    padding = { top: margin, right: margin + rightReserve, bottom: margin, left: margin }
  }

  let width = 0
  let height = 0
  const nodes: Record<string, BoardRect> = {}
  const order: string[] = []

  if (orientation === 'horizontal') {
    const maxRows = Math.max(1, ...columns.map((column) => column.length))
    const maxColHeight = maxRows * nodeH + (maxRows - 1) * rowGap
    const colCount = columns.length
    width = padding.left + colCount * nodeW + Math.max(0, colCount - 1) * colGap + padding.right
    height = padding.top + maxColHeight + padding.bottom
    columns.forEach((column, colIndex) => {
      const x = padding.left + colIndex * (nodeW + colGap)
      const columnHeight = column.length * nodeH + Math.max(0, column.length - 1) * rowGap
      const yStart = padding.top + (maxColHeight - columnHeight) / 2
      column.forEach((roleId, rowIndex) => {
        const base: BasePosition = { x, y: yStart + rowIndex * (nodeH + rowGap) }
        const move = moves[roleId]
        const movedX = clamp(base.x + (move?.dx ?? 0), padding.left, width - padding.right - nodeW)
        const movedY = clamp(base.y + (move?.dy ?? 0), padding.top, height - padding.bottom - nodeH)
        nodes[roleId] = { x: movedX, y: movedY, w: nodeW, h: nodeH }
        order.push(roleId)
      })
    })
  } else {
    const wrap = Math.max(1, Math.floor(metrics.wrap))
    const rows: string[][] = []
    for (const column of columns) {
      for (let start = 0; start < column.length; start += wrap) {
        rows.push(column.slice(start, start + wrap))
      }
    }
    const maxPerRow = Math.max(1, ...rows.map((row) => row.length))
    const maxRowWidth = maxPerRow * nodeW + (maxPerRow - 1) * colGap
    width = padding.left + maxRowWidth + padding.right
    height = padding.top + rows.length * nodeH + Math.max(0, rows.length - 1) * rowGap + padding.bottom
    rows.forEach((row, rowIndex) => {
      const rowWidth = row.length * nodeW + Math.max(0, row.length - 1) * colGap
      const xStart = padding.left + (maxRowWidth - rowWidth) / 2
      const y = padding.top + rowIndex * (nodeH + rowGap)
      row.forEach((roleId, colIndex) => {
        const base: BasePosition = { x: xStart + colIndex * (nodeW + colGap), y }
        const move = moves[roleId]
        const movedX = clamp(base.x + (move?.dx ?? 0), padding.left, width - padding.right - nodeW)
        const movedY = clamp(base.y + (move?.dy ?? 0), padding.top, height - padding.bottom - nodeH)
        nodes[roleId] = { x: movedX, y: movedY, w: nodeW, h: nodeH }
        order.push(roleId)
      })
    })
  }

  void leadId
  const edges = buildEdges(edgesRaw, nodes, columnMap, orientation, padding, width, height)
  return { orientation, width, height, nodes, order, columns, edges, padding, metrics }
}

/** Fit the world inside a container while leaving safe areas for floating controls. */
export function fitView(
  containerW: number,
  containerH: number,
  worldW: number,
  worldH: number,
  padding: BoardPadding,
): BoardView {
  const availableW = Math.max(60, containerW - padding.left - padding.right)
  const availableH = Math.max(60, containerH - padding.top - padding.bottom)
  const scale = Math.min(availableW / Math.max(1, worldW), availableH / Math.max(1, worldH), 1.2)
  return {
    scale,
    x: padding.left + (availableW - worldW * scale) / 2,
    y: padding.top + (availableH - worldH * scale) / 2,
  }
}

export function clampBoardScale(scale: number): number {
  return clamp(scale, 0.32, 2.2)
}

/** Zoom around a canvas-local point. */
export function zoomViewAt(view: BoardView, cx: number, cy: number, factor: number, min = 0.32, max = 2.2): BoardView {
  const scale = Math.min(max, Math.max(min, view.scale * factor))
  const ratio = scale / view.scale
  return {
    scale,
    x: cx - (cx - view.x) * ratio,
    y: cy - (cy - view.y) * ratio,
  }
}

/** Find a role's node rectangle (or the lead) and compute a view centered on it. */
export function centeredView(
  layout: BoardLayout,
  roleId: string | null,
  containerW: number,
  containerH: number,
  scale: number,
): BoardView {
  const fallbackId = roleId && layout.nodes[roleId] ? roleId : layout.order[0]
  const rect = fallbackId ? layout.nodes[fallbackId] : null
  if (!rect) return { scale, x: 0, y: 0 }
  const cx = rect.x + rect.w / 2
  const cy = rect.y + rect.h / 2
  const targetX = containerW / 2
  const targetY = containerH * (containerW < 560 ? 0.42 : 0.46)
  return { scale, x: targetX - cx * scale, y: targetY - cy * scale }
}
