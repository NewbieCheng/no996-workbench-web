/**
 * operations 纯逻辑：像素头像、协作架构增删连线、群聊草稿/筛选/发送（仅本地 UI）、
 * 成员栏宽度与详情选择。全部为无副作用函数，不接触 DOM、网络或存储。
 */
import {
  DEFAULT_ORG_GRAPH,
  GROUP_CHANNELS,
  GROUP_MENTION_TARGETS,
  ORG_BOARD_VIEWBOX,
  ORG_REMOVABLE_KINDS,
  PIXEL_PEOPLE,
  getPixelPerson,
  type GroupMessage,
  type OrgEdge,
  type OrgEdgeKind,
  type OrgGraph,
  type OrgNode,
  type OrgNodeKind,
} from './data.ts'

/* ---------------------------- 像素头像 ---------------------------- */

export interface PixelRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly fill: string
}

/** 把 12×12 字符画合并成连续色块矩形，用于生成清晰的 SVG 像素头像。 */
export function pixelAvatarRects(personId: string): readonly PixelRect[] {
  const person = getPixelPerson(personId)
  const rects: PixelRect[] = []
  for (let y = 0; y < person.rows.length; y++) {
    const row = person.rows[y] ?? ''
    let x = 0
    while (x < row.length) {
      const ch = row[x]!
      if (ch === '.' || ch === ' ') {
        x++
        continue
      }
      let run = 1
      while (x + run < row.length && row[x + run] === ch) run++
      rects.push({ x, y, w: run, h: 1, fill: person.pal[ch] ?? person.color })
      x += run
    }
  }
  return rects
}

/* ---------------------------- 输入 @ 提及 ---------------------------- */

export interface MentionInsertion {
  readonly value: string
  readonly caret: number
}

/** 在选区处插入 `@角色 ` 并补齐分隔空格；纯函数，越界与空角色安全处理。 */
export function insertMention(text: string, rawName: string, start = text.length, end = start): MentionInsertion {
  const source = typeof text === 'string' ? text : ''
  const name = String(rawName ?? '').trim().replace(/^@+/, '').trim()
  const clamp = (value: number) => {
    const n = Number.isFinite(value) ? Math.trunc(value) : source.length
    return Math.min(source.length, Math.max(0, n))
  }
  let from = clamp(start)
  let to = clamp(end)
  if (from > to) [from, to] = [to, from]
  if (!name) return { value: source, caret: from }
  const before = source.slice(0, from)
  const after = source.slice(to)
  const lead = before.length > 0 && !/\s$/.test(before) ? ' ' : ''
  // 选区后方已有空白时不再补尾随空格，避免出现双空格。
  const trail = after.length === 0 || !/^\s/.test(after) ? ' ' : ''
  const inserted = `${lead}@${name}${trail}`
  return { value: `${before}${inserted}${after}`, caret: before.length + inserted.length }
}

/* ---------------------------- 团队沟通 ---------------------------- */

export const GROUP_SIDE_MIN = 176
export const GROUP_SIDE_MAX = 340
export const GROUP_SIDE_DEFAULT = 256
export const GROUP_SIDE_COLLAPSED = 76
export const GROUP_SIDE_STEP = 12

export type GroupFilter = 'all' | 'mentions'
export type GroupSideKey = 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End' | string

export function clampGroupSideWidth(width: number): number {
  if (!Number.isFinite(width)) return GROUP_SIDE_DEFAULT
  return Math.round(Math.min(GROUP_SIDE_MAX, Math.max(GROUP_SIDE_MIN, width)))
}

export function nextGroupSideWidth(current: number, key: GroupSideKey, step = GROUP_SIDE_STEP): number | null {
  switch (key) {
    case 'ArrowLeft':
      return clampGroupSideWidth(current - step)
    case 'ArrowRight':
      return clampGroupSideWidth(current + step)
    case 'Home':
      return GROUP_SIDE_MIN
    case 'End':
      return GROUP_SIDE_MAX
    default:
      return null
  }
}

export function groupChannel(id: string) {
  return GROUP_CHANNELS.find((channel) => channel.id === id) ?? GROUP_CHANNELS[0]!
}

export function groupTargetLabel(pick: string): string {
  return groupChannel(pick).label
}

/** 频道消息：项目群聊看全部，成员频道看与其有关的交接，再叠加「@我」筛选。 */
export function filterGroupMessages(
  messages: readonly GroupMessage[],
  pick: string,
  filter: GroupFilter = 'all',
): readonly GroupMessage[] {
  const inChannel = pick === 'group'
    ? messages
    : messages.filter((message) => message.from === pick || message.to === pick)
  if (filter === 'all') return inChannel
  return inChannel.filter((message) => message.to === 'me' || message.text.includes('@我'))
}

export interface MessageRoute {
  readonly fromRole: string
  readonly fromName: string
  readonly toRole: string
  readonly toName: string
}

export function groupMessageRoute(message: Pick<GroupMessage, 'from' | 'to'>): MessageRoute {
  const from = message.from === 'me'
    ? { role: '我', name: '' }
    : PIXEL_PEOPLE[message.from]
      ? { role: getPixelPerson(message.from).role, name: getPixelPerson(message.from).name }
      : { role: '项目群聊', name: '' }
  const to = message.to === 'group'
    ? { role: '项目群聊', name: '' }
    : message.to === 'me'
      ? { role: '我', name: '' }
      : PIXEL_PEOPLE[message.to]
        ? { role: getPixelPerson(message.to).role, name: getPixelPerson(message.to).name }
        : { role: '项目群聊', name: '' }
  return { fromRole: from.role, fromName: from.name, toRole: to.role, toName: to.name }
}

export interface OutgoingGroupInput {
  readonly pick: string
  readonly text: string
  readonly attach: string | null
  readonly sequence: number
}

export type OutgoingGroupResult =
  | { readonly ok: true; readonly message: GroupMessage; readonly reason?: undefined }
  | { readonly ok: false; readonly reason: string; readonly message?: undefined }

/** 构造一条只追加到本页列表的新消息：不发送网络，也不代表成员已收到。 */
export function composeGroupOutgoing(input: OutgoingGroupInput): OutgoingGroupResult {
  const text = input.text.trim()
  const attach = input.attach?.trim() ?? ''
  if (!text && !attach) {
    return { ok: false, reason: '先写一条消息，或点回形针添加示例附件。' }
  }
  const message: GroupMessage = {
    id: `local-${input.sequence}`,
    from: 'me',
    to: groupChannel(input.pick).id,
    time: '刚刚',
    text: text || '请查收附件。',
    ...(attach ? { file: { name: attach, meta: '示例附件 · 仅本页' } } : {}),
  }
  return { ok: true, message }
}

/** 在当前角色后补一条本地消息；返回新数组，不修改入参。 */
export function appendLocalMessage(
  sent: readonly GroupMessage[],
  input: Omit<OutgoingGroupInput, 'sequence'>,
): { readonly sent: readonly GroupMessage[]; readonly result: OutgoingGroupResult } {
  const result = composeGroupOutgoing({ ...input, sequence: sent.length + 1 })
  return { sent: result.ok ? [...sent, result.message] : sent, result }
}

/** 点击 @ 快捷项时使用的岗位名（去掉 @ 前缀后的纯岗位名）。 */
export function mentionName(target: string): string {
  const name = target.trim().replace(/^@+/, '').trim()
  if (GROUP_MENTION_TARGETS.some((item) => item.mention === name)) return name
  return name
}

/* ---------------------------- 协作架构 ---------------------------- */

export function findOrgNode(graph: OrgGraph, id: string | null | undefined): OrgNode | null {
  if (!id) return null
  return graph.nodes.find((node) => node.id === id) ?? null
}

function vbPoint(node: OrgNode): { x: number; y: number } {
  return { x: node.x * (ORG_BOARD_VIEWBOX.width / 100), y: node.y * (ORG_BOARD_VIEWBOX.height / 100) }
}

/** 生成节点之间的 SVG 路径；退回修改边走外侧弧线。 */
export function orgEdgePath(from: OrgNode, to: OrgNode, kind: OrgEdgeKind): string {
  const a = vbPoint(from)
  const b = vbPoint(to)
  if (kind === 'return') {
    const out = Math.min(ORG_BOARD_VIEWBOX.width - 18, Math.max(a.x, b.x) + 72)
    return `M ${a.x} ${a.y} C ${out} ${a.y}, ${out} ${b.y}, ${b.x} ${b.y}`
  }
  if (Math.abs(b.y - a.y) >= Math.abs(b.x - a.x)) {
    const midY = (a.y + b.y) / 2
    return `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`
  }
  const midX = (a.x + b.x) / 2
  return `M ${a.x} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x} ${b.y}`
}

/** 连线标签坐标（viewBox 单位）。 */
export function orgEdgeLabelPoint(from: OrgNode, to: OrgNode): { x: number; y: number } {
  const a = vbPoint(from)
  const b = vbPoint(to)
  return { x: (a.x + b.x) / 2 + (b.x >= a.x ? 24 : -24), y: (a.y + b.y) / 2 - 6 }
}

export interface OrgRelations {
  readonly upstream: readonly OrgNode[]
  readonly downstream: readonly OrgNode[]
  readonly returnsToUpstream: readonly OrgNode[]
  readonly returnsToDownstream: readonly OrgNode[]
}

/** 汇总与某节点相连的上游、下游与退回修改关系，用于节点说明。 */
export function orgRelations(graph: OrgGraph, nodeId: string): OrgRelations {
  const collect = (predicate: (edge: OrgEdge) => boolean, otherId: (edge: OrgEdge) => string) => {
    const seen = new Set<string>()
    const list: OrgNode[] = []
    for (const edge of graph.edges) {
      if (!predicate(edge)) continue
      const other = findOrgNode(graph, otherId(edge))
      if (!other || seen.has(other.id)) continue
      seen.add(other.id)
      list.push(other)
    }
    return list
  }
  return {
    upstream: collect((edge) => edge.to === nodeId && edge.kind !== 'return', (edge) => edge.from),
    downstream: collect((edge) => edge.from === nodeId && edge.kind !== 'return', (edge) => edge.to),
    returnsToUpstream: collect((edge) => edge.to === nodeId && edge.kind === 'return', (edge) => edge.from),
    returnsToDownstream: collect((edge) => edge.from === nodeId && edge.kind === 'return', (edge) => edge.to),
  }
}

export function orgEdgeKindLabel(kind: OrgEdgeKind): string {
  if (kind === 'return') return '退回修改'
  if (kind === 'report') return '汇报'
  return '交接'
}

export function isOrgNodeRemovable(kind: OrgNodeKind): boolean {
  return ORG_REMOVABLE_KINDS.includes(kind)
}

export function resetOrgGraph(): OrgGraph {
  return { nodes: [...DEFAULT_ORG_GRAPH.nodes], edges: [...DEFAULT_ORG_GRAPH.edges] }
}

function nextCustomNumber(graph: OrgGraph, prefix: string): number {
  let next = 1
  for (const node of graph.nodes) {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(node.id)
    if (match) next = Math.max(next, Number(match[1]) + 1)
  }
  for (const edge of graph.edges) {
    const match = new RegExp(`^${prefix}-(\\d+)$`).exec(edge.id)
    if (match) next = Math.max(next, Number(match[1]) + 1)
  }
  return next
}

const ORG_CANDIDATE_SLOTS: readonly { x: number; y: number }[] = [
  { x: 15, y: 18 }, { x: 85, y: 18 }, { x: 50, y: 33 }, { x: 10, y: 69 },
  { x: 90, y: 69 }, { x: 20, y: 88 }, { x: 80, y: 88 }, { x: 36, y: 88 },
  { x: 64, y: 88 }, { x: 50, y: 64 }, { x: 24, y: 13 }, { x: 76, y: 13 },
]

/** 为新节点寻找不与已有节点重叠的落点（百分比坐标）。 */
export function suggestOrgPosition(graph: OrgGraph): { x: number; y: number } {
  const tooClose = (slot: { x: number; y: number }) => graph.nodes.some((node) => Math.abs(node.x - slot.x) < 9 && Math.abs(node.y - slot.y) < 9)
  for (const slot of ORG_CANDIDATE_SLOTS) {
    if (!tooClose(slot)) return { ...slot }
  }
  for (let y = 14; y <= 90; y += 8) {
    for (let x = 10; x <= 90; x += 10) {
      if (!tooClose({ x, y })) return { x, y }
    }
  }
  return { x: 50, y: 40 }
}

const ROLE_AVATARS = ['ops', 'designer', 'writer', 'data'] as const

export interface AddOrgNodeResult {
  readonly graph: OrgGraph
  readonly node: OrgNode
}

/** 新增示例岗位或审核节点；只返回新图，不修改原图。 */
export function addOrgNode(graph: OrgGraph, kind: 'role' | 'audit', label?: string): AddOrgNodeResult {
  const prefix = kind === 'role' ? 'role-custom' : 'audit-custom'
  const n = nextCustomNumber(graph, prefix)
  const position = suggestOrgPosition(graph)
  const roleCount = graph.nodes.filter((node) => node.kind === 'role' && node.custom).length
  const fallback = kind === 'role' ? `新岗位 ${n}` : `新审核 ${n}`
  const node: OrgNode = {
    id: `${prefix}-${n}`,
    kind,
    label: (label?.trim() || fallback).slice(0, 24),
    sub: kind === 'role' ? '新增示例岗位' : '新增示例审核',
    hint: '本页新增的示例节点，仅存在于当前页内存；不会写入正式架构，也不会创建成员。',
    x: position.x,
    y: position.y,
    ...(kind === 'role' ? { avatar: ROLE_AVATARS[roleCount % ROLE_AVATARS.length]! } : {}),
    custom: true,
  }
  return { graph: { nodes: [...graph.nodes, node], edges: graph.edges }, node }
}

export interface RemoveOrgNodeResult {
  readonly graph: OrgGraph
  readonly removed: boolean
  readonly removedEdges: number
}

/** 删除岗位/审核节点并清理相关连线；总指挥、负责人与交付节点保持固定。 */
export function removeOrgNode(graph: OrgGraph, nodeId: string): RemoveOrgNodeResult {
  const node = findOrgNode(graph, nodeId)
  if (!node || !isOrgNodeRemovable(node.kind)) return { graph, removed: false, removedEdges: 0 }
  const edges = graph.edges.filter((edge) => edge.from !== nodeId && edge.to !== nodeId)
  return {
    graph: { nodes: graph.nodes.filter((item) => item.id !== nodeId), edges },
    removed: true,
    removedEdges: graph.edges.length - edges.length,
  }
}

/** 重命名节点：压缩首尾与重复空白，限制 24 字；空名保持原样。 */
export function renameOrgNode(graph: OrgGraph, nodeId: string, rawLabel: string): OrgGraph {
  const node = findOrgNode(graph, nodeId)
  if (!node) return graph
  const label = rawLabel.trim().replace(/\s+/g, ' ').slice(0, 24)
  if (!label || label === node.label) return graph
  return { nodes: graph.nodes.map((item) => (item.id === nodeId ? { ...item, label } : item)), edges: graph.edges }
}

export interface AddOrgEdgeResult {
  readonly graph: OrgGraph
  readonly edge: OrgEdge | null
  readonly reason: string | null
}

/** 新增连线；拒绝不存在的节点、自连与重复连线，可标记为「退回修改」。 */
export function addOrgEdge(graph: OrgGraph, from: string, to: string, kind: OrgEdgeKind = 'handoff'): AddOrgEdgeResult {
  if (!findOrgNode(graph, from) || !findOrgNode(graph, to)) {
    return { graph, edge: null, reason: '请选择两个存在的节点。' }
  }
  if (from === to) return { graph, edge: null, reason: '不能把节点连接到它自己。' }
  if (graph.edges.some((edge) => edge.from === from && edge.to === to)) {
    return { graph, edge: null, reason: '这两个节点之间已经有连线。' }
  }
  const n = nextCustomNumber(graph, 'edge-custom')
  const edge: OrgEdge = {
    id: `edge-custom-${n}`,
    from,
    to,
    kind,
    ...(kind === 'return' ? { label: '退回修改' } : {}),
  }
  return { graph: { nodes: graph.nodes, edges: [...graph.edges, edge] }, edge, reason: null }
}

export function removeOrgEdge(graph: OrgGraph, edgeId: string): { readonly graph: OrgGraph; readonly removed: boolean } {
  if (!graph.edges.some((edge) => edge.id === edgeId)) return { graph, removed: false }
  return { graph: { nodes: graph.nodes, edges: graph.edges.filter((edge) => edge.id !== edgeId) }, removed: true }
}

/** 在「退回修改」与普通交接之间切换某条边。 */
export function toggleOrgEdgeReturn(graph: OrgGraph, edgeId: string): OrgGraph {
  let changed = false
  const edges = graph.edges.map((edge) => {
    if (edge.id !== edgeId) return edge
    changed = true
    if (edge.kind === 'return') {
      const next: OrgEdge = { id: edge.id, from: edge.from, to: edge.to, kind: 'handoff' }
      return next
    }
    return { id: edge.id, from: edge.from, to: edge.to, kind: 'return' as const, label: '退回修改' }
  })
  return changed ? { nodes: graph.nodes, edges } : graph
}

export interface OrgStats {
  readonly nodes: number
  readonly edges: number
  readonly roles: number
  readonly audits: number
  readonly returns: number
  readonly custom: number
}

export function orgStats(graph: OrgGraph): OrgStats {
  return {
    nodes: graph.nodes.length,
    edges: graph.edges.length,
    roles: graph.nodes.filter((node) => node.kind === 'role').length,
    audits: graph.nodes.filter((node) => node.kind === 'audit').length,
    returns: graph.edges.filter((edge) => edge.kind === 'return').length,
    custom: graph.nodes.filter((node) => node.custom).length,
  }
}

/* ---------------------------- 列表选择辅助 ---------------------------- */

export function findById<T extends { readonly id: string }>(items: readonly T[], id: string): T {
  return items.find((item) => item.id === id) ?? items[0]!
}

export type StatusTone = 'ok' | 'warn' | 'danger' | 'info' | 'neutral' | 'accent'

export const TASK_STATUS_TONE: Readonly<Record<string, StatusTone>> = {
  review: 'warn',
  revise: 'danger',
  deliver: 'info',
  done: 'ok',
}

export const PROJECT_STATUS_TONE: Readonly<Record<string, StatusTone>> = {
  review: 'warn',
  active: 'info',
  archived: 'neutral',
}
