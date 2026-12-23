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
  return {
    x: r.left - base.left + r.width / 2,
    y: r.top - base.top + r.height / 2,
    top: r.top - base.top,
    bottom: r.bottom - base.top,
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
  readonly taskBoard: AnchorRect | null
  readonly departments: ReadonlyMap<string, AnchorRect | null>
}

export function buildEdgeGeoms(
  edges: readonly OrchestrationFlowEdge[],
  anchors: PanoramaAnchors,
): EdgeGeom[] {
  const nodeAnchor = (id: string): AnchorRect | null => {
    if (id === 'boss') return anchors.boss
    if (id === 'advisor' || id === 'dispatcher' || id === 'taskboard') return anchors.taskBoard
    return anchors.departments.get(id) ?? null
  }
  const next: EdgeGeom[] = []
  const seen = new Set<string>()
  for (const edge of edges) {
    const normFrom = edge.fromId === 'advisor' || edge.fromId === 'dispatcher' ? 'taskboard' : edge.fromId
    const normTo = edge.toId === 'advisor' || edge.toId === 'dispatcher' ? 'taskboard' : edge.toId
    if (normFrom === normTo) continue
    const dedupeKey = `${normFrom}->${normTo}:${edge.direction}`
    if (seen.has(dedupeKey)) continue
    seen.add(dedupeKey)
    const from = nodeAnchor(normFrom)
    const to = nodeAnchor(normTo)
    if (!from || !to) continue
    let d: string
    if (edge.direction === 'handoff') {
      const midX = (from.x + to.x) / 2
      const curveY = Math.min(from.top, to.top) - 18
      d = `M ${from.x} ${from.top} Q ${midX} ${curveY} ${to.x} ${to.top}`
    } else if (edge.direction === 'dispatch') {
      const midY = from.bottom + (to.top - from.bottom) * 0.5
      d = `M ${from.x} ${from.bottom} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.top}`
    } else {
      const midY = from.top + (to.bottom - from.top) * 0.5
      d = `M ${from.x} ${from.top} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.bottom}`
    }
    next.push({ id: dedupeKey, d, direction: edge.direction, active: edge.active })
  }
  return next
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
