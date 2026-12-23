/**
 * Panorama pure view model: stored display preferences, DOM anchor measuring,
 * edge geometry, department grouping and activity-log fallback.
 */
import type {
  OrchestrationAgentNode,
  OrchestrationEventItem,
  OrchestrationFinalReport,
  OrchestrationFlowEdge,
  OrchestrationLogEntry,
  OrchestrationSnapshot,
  SourceConnectionItem,
  WorkspaceTelemetrySnapshot,
} from '../../orchestration/types.ts'

export interface EdgeGeom {
  id: string
  d: string
  direction: 'dispatch' | 'report' | 'handoff'
  active: boolean
}

export function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const val = localStorage.getItem(key) as T | null
    if (val && allowed.includes(val)) return val
  } catch { /* ignore */ }
  return fallback
}

export interface AnchorRect {
  readonly x: number
  readonly y: number
  readonly top: number
  readonly bottom: number
  readonly left: number
  readonly right: number
}

export interface AnchorClientRect {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
  readonly bottom: number
}

export interface AnchorElement {
  getBoundingClientRect(): AnchorClientRect
}

export function anchorOf(el: AnchorElement | null | undefined, root: AnchorElement | null | undefined): AnchorRect | null {
  if (!el || !root) return null
  const r = el.getBoundingClientRect()
  const base = root.getBoundingClientRect()
  const left = r.left - base.left
  const right = left + r.width
  const top = r.top - base.top
  const bottom = top + r.height
  return {
    x: left + r.width / 2,
    y: top + r.height / 2,
    top,
    bottom,
    left,
    right,
  }
}

export const NODE_STATUS_COLOR: Record<string, string> = {
  running: 'var(--s3-accent)',
  handoff: 'var(--pano-amber)',
  review: '#6366f1',
  queued: 'var(--pano-amber)',
  done: 'var(--pano-emerald)',
  blocked: 'var(--pano-rose)',
  idle: 'var(--s3-ink-3)',
}

export interface PanoramaAnchors {
  readonly boss: AnchorRect | null
  readonly advisor?: AnchorRect | null
  readonly dispatcher?: AnchorRect | null
  /** Legacy shared-board anchor; only used when advisor/dispatcher were not measured. */
  readonly taskBoard?: AnchorRect | null
  readonly departments: ReadonlyMap<string, AnchorRect | null>
}

export function buildEdgeGeoms(
  edges: readonly OrchestrationFlowEdge[],
  anchors: PanoramaAnchors,
): EdgeGeom[] {
  const nodeAnchor = (id: string): AnchorRect | null => {
    if (id === 'boss') return anchors.boss
    if (id === 'advisor') return anchors.advisor ?? anchors.taskBoard ?? null
    if (id === 'dispatcher' || id === 'taskboard') return anchors.dispatcher ?? anchors.taskBoard ?? null
    return anchors.departments.get(id) ?? null
  }
  const next: EdgeGeom[] = []
  const seen = new Set<string>()
  const byKey = new Map<string, { fromId: string; toId: string; direction: OrchestrationFlowEdge['direction']; active: boolean }>()
  for (const edge of edges) {
    // A legacy edge that names the shared board maps to the dispatcher node.
    const normFrom = edge.fromId === 'taskboard' ? 'dispatcher' : edge.fromId
    const normTo = edge.toId === 'taskboard' ? 'dispatcher' : edge.toId
    if (normFrom === normTo) continue
    const dedupeKey = `${normFrom}->${normTo}:${edge.direction}`
    const existing = byKey.get(dedupeKey)
    if (existing) {
      // Keep the real edge's animation flag when a later real duplicate is active.
      if (edge.active) existing.active = true
      continue
    }
    if (!nodeAnchor(normFrom) || !nodeAnchor(normTo)) continue
    seen.add(dedupeKey)
    byKey.set(dedupeKey, { fromId: normFrom, toId: normTo, direction: edge.direction, active: edge.active })
  }

  // Structural command-chain baselines. Demo playbooks only list currently
  // active edges, so without these the middle cards and idle departments float
  // disconnected. They are static grey lines (never animated); a real edge
  // with the same pair/direction above keeps its genuine active flag.
  const structural: readonly [string, string][] = []
  if (anchors.boss && anchors.advisor) structural.push(['boss', 'advisor'])
  if (anchors.advisor && anchors.dispatcher) structural.push(['advisor', 'dispatcher'])
  if (anchors.dispatcher) {
    for (const [deptId, anchor] of anchors.departments) {
      if (anchor) structural.push(['dispatcher', deptId])
    }
  }
  for (const [fromId, toId] of structural) {
    const key = `${fromId}->${toId}:dispatch`
    if (seen.has(key)) continue
    if (fromId === toId) continue
    seen.add(key)
    byKey.set(key, { fromId, toId, direction: 'dispatch', active: false })
  }

  for (const [id, edge] of byKey) {
    const from = nodeAnchor(edge.fromId)
    const to = nodeAnchor(edge.toId)
    if (!from || !to) continue
    next.push({
      id,
      d: edgePath(from, to, edge.direction),
      direction: edge.direction,
      active: edge.active,
    })
  }
  return next
}

function edgePath(
  from: AnchorRect,
  to: AnchorRect,
  direction: OrchestrationFlowEdge['direction'],
): string {
  const num = (value: number) => Math.round(value * 100) / 100
  // Handoffs keep the existing compact arc above both department cards.
  if (direction === 'handoff') {
    const midX = (from.x + to.x) / 2
    const curveY = Math.min(from.top, to.top) - 18
    return `M ${num(from.x)} ${num(from.top)} Q ${num(midX)} ${num(curveY)} ${num(to.x)} ${num(to.top)}`
  }

  const fromHeight = from.bottom - from.top
  const toHeight = to.bottom - to.top
  const sameRow = Math.abs(from.y - to.y) < Math.min(24, Math.max(8, Math.min(fromHeight, toHeight) * 0.5))
  const hasHorizontalGap = from.right <= to.left + 1 || to.right <= from.left + 1
  if (sameRow && hasHorizontalGap) {
    // Same-tier command cards (总参谋 ↔ 调度员): connect the facing card
    // edges through the real gap. Center-to-center curves are completely
    // covered by the opaque cards and read as no connection at all.
    // Dispatch/report use a 2px vertical offset so opposite directions can
    // coexist as parallel visible strokes instead of hiding each other.
    const offset = direction === 'report' ? 2 : -2
    const atEdge = (rect: AnchorRect) => {
      const half = Math.max(0, (rect.bottom - rect.top) / 2 - 3)
      return Math.max(rect.y - half, Math.min(rect.y + half, rect.y + offset))
    }
    const forward = from.x <= to.x
    const startX = forward ? from.right : from.left
    const endX = forward ? to.left : to.right
    return `M ${num(startX)} ${num(atEdge(from))} L ${num(endX)} ${num(atEdge(to))}`
  }

  if (to.y >= from.y) {
    // Downward command edges start at the source's bottom edge and finish at
    // the target's top edge (owner → advisor → dispatcher → departments).
    const midY = from.bottom + (to.top - from.bottom) * 0.5
    return `M ${num(from.x)} ${num(from.bottom)} C ${num(from.x)} ${num(midY)}, ${num(to.x)} ${num(midY)}, ${num(to.x)} ${num(to.top)}`
  }
  // Upward report edges start and finish at real card edges as well.
  const midY = from.top + (to.bottom - from.top) * 0.5
  return `M ${num(from.x)} ${num(from.top)} C ${num(from.x)} ${num(midY)}, ${num(to.x)} ${num(midY)}, ${num(to.x)} ${num(to.bottom)}`
}

export function groupAgentsByDept(
  agents: readonly OrchestrationAgentNode[],
): Map<string, OrchestrationAgentNode[]> {
  const map = new Map<string, OrchestrationAgentNode[]>()
  for (const agent of agents) {
    const list = map.get(agent.departmentId) ?? []
    list.push(agent)
    map.set(agent.departmentId, list)
  }
  return map
}

export function logsFromSnapshot(
  snapshot: Pick<OrchestrationSnapshot, 'activityLogs' | 'events'>,
): readonly OrchestrationLogEntry[] {
  if (snapshot.activityLogs && snapshot.activityLogs.length > 0) return snapshot.activityLogs
  return snapshot.events.map((ev: OrchestrationEventItem) => ({
    id: ev.id,
    category: (ev.kind === 'review' ? 'review' : ev.kind === 'delivered' ? 'delivery' : 'agent') as any,
    title: ev.label,
    summary: ev.targetName ? `${ev.actorName} → ${ev.targetName}` : ev.actorName,
    actor: ev.actorName,
    status: (ev.kind === 'running' ? 'running' : 'ok') as any,
    timestamp: ev.timestamp,
    target: ev.roleId ? { kind: 'role' as const, id: ev.roleId } : undefined,
  }))
}

export interface MiniToolbarInput {
  readonly kpiMode: string
  readonly intelMode: string
  readonly telemetry?: WorkspaceTelemetrySnapshot
  readonly finalReport?: OrchestrationFinalReport
  readonly railOpen: boolean
}

export function shouldShowMiniToolbar(input: MiniToolbarInput): boolean {
  const { kpiMode, intelMode, telemetry, finalReport, railOpen } = input
  return kpiMode === 'hidden'
    || (intelMode === 'hidden' && Boolean(telemetry))
    || Boolean(finalReport?.ready)
    || !railOpen
}

export function deptHasRunning(agents: readonly OrchestrationAgentNode[]): boolean {
  return agents.some((a) => a.status === 'running' || a.status === 'handoff' || a.status === 'review')
}

export function clampProgress(value: number | undefined): number {
  return Math.max(0, Math.min(100, value ?? 0))
}

export type { SourceConnectionItem }
