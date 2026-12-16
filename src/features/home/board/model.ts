// One coordinate grid owns the cards, ports and paths of the command board.
import { handoffs, type FileKind, type Person } from '../demo.ts'

export type BoardDensity = 'regular' | 'compact'
export type LaneTone = 'lead' | 'blue' | 'berry' | 'amber' | 'teal'
export type Point = { x: number; y: number }
export type BoardRect = Point & { w: number; h: number }
export type Moves = Partial<Record<Person, Point>>

export interface BoardEdge {
  key: string
  step: number
  from: Person
  to: Person
  lane: LaneTone
  /** x0 y0 x1 y1 x2 y2 x3 y3 of the outgoing cubic and its control handles. */
  p: readonly [number, number, number, number, number, number, number, number]
}

export interface BoardLayout {
  density: BoardDensity
  width: number
  height: number
  nodes: Record<Person, BoardRect>
  edges: BoardEdge[]
}

export const REVIEW_FILES = ['copy', 'poster', 'commerce', 'sales'] as const
export const BOARD_PEOPLE: Person[] = ['lead', 'product', 'writer', 'designer', 'commerce', 'sales', 'reviewer']
export const FEEDBACK_STEP = handoffs.length - 1

const regularNodes: Record<Person, BoardRect> = {
  lead: { x: 24, y: 248, w: 220, h: 228 },
  product: { x: 290, y: 238, w: 242, h: 250 },
  writer: { x: 594, y: 34, w: 282, h: 152 },
  designer: { x: 724, y: 214, w: 280, h: 152 },
  commerce: { x: 724, y: 396, w: 280, h: 152 },
  sales: { x: 594, y: 590, w: 282, h: 152 },
  reviewer: { x: 1036, y: 190, w: 260, h: 382 },
}

const compactNodes: Record<Person, BoardRect> = {
  lead: { x: 14, y: 168, w: 184, h: 158 },
  product: { x: 234, y: 158, w: 206, h: 184 },
  writer: { x: 492, y: 14, w: 232, h: 104 },
  designer: { x: 590, y: 150, w: 232, h: 104 },
  commerce: { x: 590, y: 270, w: 232, h: 104 },
  sales: { x: 492, y: 406, w: 232, h: 104 },
  reviewer: { x: 858, y: 126, w: 208, h: 268 },
}

// Lead -> product -> four separate lanes -> reviewer. The tenth handoff travels
// back along writer's arc as amber feedback instead of adding a crossing line.
const regularEdges: BoardEdge[] = [
  { key: 'lead-product', step: 0, from: 'lead', to: 'product', lane: 'lead', p: [244, 362, 258, 362, 274, 363, 290, 363] },
  { key: 'product-writer', step: 1, from: 'product', to: 'writer', lane: 'blue', p: [532, 300, 566, 300, 560, 110, 594, 110] },
  { key: 'product-designer', step: 2, from: 'product', to: 'designer', lane: 'berry', p: [532, 343, 640, 343, 632, 290, 724, 290] },
  { key: 'product-commerce', step: 3, from: 'product', to: 'commerce', lane: 'amber', p: [532, 378, 636, 378, 636, 472, 724, 472] },
  { key: 'product-sales', step: 4, from: 'product', to: 'sales', lane: 'teal', p: [532, 420, 566, 420, 560, 666, 594, 666] },
  { key: 'writer-reviewer', step: 5, from: 'writer', to: 'reviewer', lane: 'blue', p: [876, 110, 1052, 110, 1012, 292, 1036, 292] },
  { key: 'designer-reviewer', step: 6, from: 'designer', to: 'reviewer', lane: 'berry', p: [1004, 290, 1024, 290, 1022, 366, 1036, 366] },
  { key: 'commerce-reviewer', step: 7, from: 'commerce', to: 'reviewer', lane: 'amber', p: [1004, 472, 1024, 472, 1022, 444, 1036, 444] },
  { key: 'sales-reviewer', step: 8, from: 'sales', to: 'reviewer', lane: 'teal', p: [876, 666, 974, 666, 980, 522, 1036, 522] },
]

const compactEdges: BoardEdge[] = [
  { key: 'lead-product', step: 0, from: 'lead', to: 'product', lane: 'lead', p: [198, 247, 210, 247, 222, 250, 234, 250] },
  { key: 'product-writer', step: 1, from: 'product', to: 'writer', lane: 'blue', p: [440, 200, 468, 200, 462, 66, 492, 66] },
  { key: 'product-designer', step: 2, from: 'product', to: 'designer', lane: 'berry', p: [440, 230, 512, 230, 520, 202, 590, 202] },
  { key: 'product-commerce', step: 3, from: 'product', to: 'commerce', lane: 'amber', p: [440, 258, 512, 258, 520, 322, 590, 322] },
  { key: 'product-sales', step: 4, from: 'product', to: 'sales', lane: 'teal', p: [440, 290, 468, 290, 462, 458, 492, 458] },
  { key: 'writer-reviewer', step: 5, from: 'writer', to: 'reviewer', lane: 'blue', p: [724, 66, 866, 66, 834, 190, 858, 190] },
  { key: 'designer-reviewer', step: 6, from: 'designer', to: 'reviewer', lane: 'berry', p: [822, 202, 840, 202, 846, 242, 858, 242] },
  { key: 'commerce-reviewer', step: 7, from: 'commerce', to: 'reviewer', lane: 'amber', p: [822, 322, 840, 322, 846, 296, 858, 296] },
  { key: 'sales-reviewer', step: 8, from: 'sales', to: 'reviewer', lane: 'teal', p: [724, 458, 804, 458, 808, 350, 858, 350] },
]

export const LAYOUTS: Record<BoardDensity, BoardLayout> = {
  regular: { density: 'regular', width: 1320, height: 756, nodes: regularNodes, edges: regularEdges },
  compact: { density: 'compact', width: 1080, height: 520, nodes: compactNodes, edges: compactEdges },
}

/** Pick the roomier composition only when it stays comfortably legible. */
export function layoutDensity(width: number, height: number): BoardDensity {
  if (width <= 600) return 'compact'
  const regular = Math.min((width - 44) / 1320, (height - 88) / 756)
  return regular >= 0.86 ? 'regular' : 'compact'
}

/** Move connected curves with the cards so ports never detach while dragging. */
export function resolveEdges(layout: BoardLayout, moves: Moves = {}): BoardEdge[] {
  return layout.edges.map((edge) => {
    const a = moves[edge.from] ?? { x: 0, y: 0 }
    const b = moves[edge.to] ?? { x: 0, y: 0 }
    const q = edge.p
    return {
      ...edge,
      p: [
        q[0] + a.x, q[1] + a.y, q[2] + a.x, q[3] + a.y,
        q[4] + b.x, q[5] + b.y, q[6] + b.x, q[7] + b.y,
      ],
    }
  })
}

export function edgePath(p: BoardEdge['p']): string {
  return `M${p[0]} ${p[1]}C${p[2]} ${p[3]} ${p[4]} ${p[5]} ${p[6]} ${p[7]}`
}

export function pointAt(p: BoardEdge['p'], t: number): Point {
  const u = 1 - t
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t
  return { x: a * p[0] + b * p[2] + c * p[4] + d * p[6], y: a * p[1] + b * p[3] + c * p[5] + d * p[7] }
}

export function tangentAt(p: BoardEdge['p'], t: number): Point {
  const u = 1 - t
  return {
    x: 3 * u * u * (p[2] - p[0]) + 6 * u * t * (p[4] - p[2]) + 3 * t * t * (p[6] - p[4]),
    y: 3 * u * u * (p[3] - p[1]) + 6 * u * t * (p[5] - p[3]) + 3 * t * t * (p[7] - p[5]),
  }
}

export function pathLength(p: BoardEdge['p'], samples = 48): number {
  let total = 0
  let previous = { x: p[0], y: p[1] }
  for (let i = 1; i <= samples; i += 1) {
    const next = pointAt(p, i / samples)
    total += Math.hypot(next.x - previous.x, next.y - previous.y)
    previous = next
  }
  return total
}

/** The destination is the visual anchor, so return arrow points for reduced motion. */
export function arrowPoints(p: BoardEdge['p'], t = 0.88): string {
  const point = pointAt(p, t)
  const tangent = tangentAt(p, t)
  const length = Math.hypot(tangent.x, tangent.y) || 1
  const ux = tangent.x / length, uy = tangent.y / length
  const tip = { x: point.x + ux * 6, y: point.y + uy * 6 }
  const backX = point.x - ux * 3, backY = point.y - uy * 3
  const wx = -uy * 3.3, wy = ux * 3.3
  return `${tip.x},${tip.y} ${backX + wx},${backY + wy} ${backX - wx},${backY - wy}`
}

export interface Travel {
  key: string
  step: number
  from: Person
  to: Person
  tone: LaneTone
  reverse: boolean
  p: BoardEdge['p']
  edge: BoardEdge
}

export function travelFor(edges: BoardEdge[], step: number): Travel {
  const reverse = step === FEEDBACK_STEP
  const edge = edges.find((item) => item.step === (reverse ? 5 : step))!
  const q = edge.p
  const p: BoardEdge['p'] = reverse ? [q[6], q[7], q[4], q[5], q[2], q[3], q[0], q[1]] : q
  return {
    key: edge.key, step, from: reverse ? edge.to : edge.from, to: reverse ? edge.from : edge.to, edge, p,
    tone: reverse ? 'amber' : edge.lane, reverse,
  }
}

export function handoffDuration(step: number, edges?: BoardEdge[]): number {
  const list = edges ?? LAYOUTS.compact.edges
  const travel = travelFor(list, step)
  return Math.round(Math.min(980, Math.max(560, pathLength(travel.p) * 1.16)))
}

export function edgeState(edge: BoardEdge, step: number, progress: number): 'future' | 'active' | 'done' | 'feedback' {
  if (step === FEEDBACK_STEP && edge.key === 'writer-reviewer') return progress >= 1 ? 'done' : 'feedback'
  if (edge.step < step) return 'done'
  if (edge.step === step) return progress >= 1 ? 'done' : 'active'
  return 'future'
}

/** Reviewer receipts are counted only after each file lands, and reset cleanly on replay. */
export function reviewerReceived(step: number, progress: number): FileKind[] {
  const arrived = progress >= 1
  const received = new Set<FileKind>()
  for (let i = 0; i < step; i += 1) {
    const file = handoffs[i].file
    if (handoffs[i].to === 'reviewer' && file) received.add(file)
  }
  if (arrived && step < FEEDBACK_STEP) {
    const file = handoffs[step].file
    if (handoffs[step].to === 'reviewer' && file) received.add(file)
  }
  return REVIEW_FILES.filter((file) => received.has(file))
}

export function motionState(step: number, progress: number) {
  const current = handoffs[step]
  const arrived = progress >= 1
  return {
    arrived,
    activeId: arrived ? current.to : current.from,
    movingFile: !arrived && current.file ? current.file : undefined,
    reverse: step === FEEDBACK_STEP,
  }
}

export function boardStatus(id: Person, step: number, revised: boolean, progress: number): string {
  const arrived = progress >= 1
  const current = handoffs[step]
  const feedback = step === FEEDBACK_STEP
  switch (id) {
    case 'lead':
      return current.from === 'lead' && !arrived ? '派发中' : '已派发'
    case 'product':
      if (!arrived && current.from === 'product') return '传输中'
      if (step === 0) return arrived ? '整理中' : '待接收'
      if (step < 4) return '分发中'
      return arrived ? '已分发' : step === 4 ? '分发中' : '已分发'
    case 'reviewer':
      if (feedback) return !arrived ? '反馈中' : revised ? '待复核' : '已反馈'
      if (step < 5) return '待接收'
      if (step === 5) return arrived ? '审核中' : '待接收'
      return '审核中'
    case 'writer':
      if (feedback) return arrived ? (revised ? '待复核' : '待修改') : '待审核'
      if (step < 1) return '待接收'
      if (step === 1) return arrived ? '撰写中' : '待接收'
      if (step === 5) return arrived ? '待审核' : '传输中'
      return step > 5 ? '待审核' : '撰写中'
    case 'designer':
      if (step < 2) return '待接收'
      if (step === 2) return arrived ? '设计中' : '待接收'
      if (step === 6) return arrived ? '已交付' : '传输中'
      return step > 6 ? '已交付' : '设计中'
    case 'commerce':
      if (step < 3) return '待接收'
      if (step === 3) return arrived ? '编排中' : '待接收'
      if (step === 7) return arrived ? '已交付' : '传输中'
      return step > 7 ? '已交付' : '编排中'
    case 'sales':
      if (step < 4) return '待接收'
      if (step === 4) return arrived ? '整理中' : '待接收'
      if (step === 8) return arrived ? '已交付' : '传输中'
      return step > 8 ? '已交付' : '整理中'
  }
}

const OWNER_FILE: Partial<Record<Person, { at: number; file: FileKind }>> = {
  product: { at: 1, file: 'selling' },
  writer: { at: 5, file: 'copy' },
  designer: { at: 6, file: 'poster' },
  commerce: { at: 7, file: 'commerce' },
  sales: { at: 8, file: 'sales' },
}

/** A file is only available after its owner has made it. The lead opens a brief instead. */
export function availableFiles(id: Person, step: number): FileKind[] {
  const owned = OWNER_FILE[id]
  return owned && step >= owned.at ? [owned.file] : []
}
