import { Brain, CircleCheck, ShieldCheck, UserRound } from 'lucide-react'
import type { OrgGraph, OrgNode } from './data.ts'
import { findOrgNode, orgEdgeLabelPoint, orgEdgePath } from './logic.ts'
import { PixelAvatar } from './shared.tsx'

function NodeIcon({ node }: { readonly node: OrgNode }) {
  if (node.kind === 'commander') return <span className="ui02-node-ico is-commander"><Brain size={18} aria-hidden="true" /></span>
  if (node.kind === 'lead') return <span className="ui02-node-ico is-lead"><UserRound size={15} aria-hidden="true" /></span>
  if (node.kind === 'audit') return <span className="ui02-node-ico is-audit"><ShieldCheck size={15} aria-hidden="true" /></span>
  if (node.kind === 'delivery') return <span className="ui02-node-ico is-delivery"><CircleCheck size={16} aria-hidden="true" /></span>
  return <PixelAvatar person={node.avatar ?? 'ops'} size={28} />
}

function nodeAria(node: OrgNode): string {
  if (node.kind === 'commander') return '查看总大脑 · 总指挥（离线示例）'
  if (node.kind === 'role') return `查看岗位「${node.label}」并 @ 派活（离线示例）`
  if (node.kind === 'audit') return `查看业务审核「${node.label}」（离线示例）`
  if (node.kind === 'lead') return `查看负责人「${node.label}」（离线示例）`
  return `查看「${node.label}」（离线示例）`
}

export interface OrgBoardProps {
  readonly graph: OrgGraph
  readonly selectedId: string | null
  readonly onSelect: (nodeId: string) => void
  readonly label?: string
}

/**
 * 平面指挥 / 编辑架构共用的多对多协作图。
 * 节点以按钮绝对定位，连线是 SVG 曲线；所有位置与边都来自传入的示例图。
 */
export function OrgBoard({ graph, selectedId, onSelect, label = '公司协作图（离线示例，多对多交接）' }: OrgBoardProps) {
  const drawnEdges = graph.edges.flatMap((edge) => {
    const from = findOrgNode(graph, edge.from)
    const to = findOrgNode(graph, edge.to)
    if (!from || !to) return []
    return [{ edge, from, to }]
  })

  return (
    <div className="ui02-canvas-scroll">
      <div
        className="ui02-board"
        role="group"
        aria-label={label}
        data-ui02-org="true"
        data-ui02-node-count={graph.nodes.length}
        data-ui02-edge-count={graph.edges.length}
      >
        <svg
          className="ui02-edges"
          viewBox="0 0 1000 560"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          {drawnEdges.map(({ edge, from, to }) => {
            const active = selectedId !== null && (edge.from === selectedId || edge.to === selectedId)
            return (
              <path
                key={edge.id}
                d={orgEdgePath(from, to, edge.kind)}
                className={`ui02-edge${edge.kind === 'return' ? ' is-return' : ''}${active ? ' is-active' : ''}`}
                vectorEffect="non-scaling-stroke"
                data-ui02-edge={edge.id}
                data-ui02-edge-kind={edge.kind}
                data-ui02-edge-active={active ? 'true' : 'false'}
              />
            )
          })}
          {drawnEdges
            .filter(({ edge }) => edge.kind === 'return' && edge.label)
            .map(({ edge, from, to }) => {
              const point = orgEdgeLabelPoint(from, to)
              return (
                <text
                  key={`${edge.id}-label`}
                  x={point.x}
                  y={point.y}
                  textAnchor="middle"
                  className="ui02-edge-label"
                >
                  {edge.label}
                </text>
              )
            })}
        </svg>

        {graph.nodes.map((node) => {
          const selected = node.id === selectedId
          return (
            <button
              key={node.id}
              type="button"
              className={`ui02-node ui02-node-${node.kind}${selected ? ' is-selected' : ''}${node.custom ? ' is-custom' : ''}`}
              style={{ left: `${node.x}%`, top: `${node.y}%` }}
              aria-label={nodeAria(node)}
              aria-pressed={selected}
              data-ui02-node={node.id}
              data-ui02-node-kind={node.kind}
              data-ui02-custom={node.custom ? 'true' : 'false'}
              onClick={() => onSelect(node.id)}
            >
              <NodeIcon node={node} />
              <span className="ui02-node-txt">
                <b>{node.label}</b>
                {node.kind === 'role' ? <small>@ 派活</small> : null}
                {node.kind === 'audit' ? <small>业务审核</small> : null}
              </span>
              {node.custom ? <i className="ui02-node-new" aria-hidden="true">新增</i> : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function OrgLegend() {
  return (
    <div className="ui02-legend" aria-label="协作图图例">
      <span><i className="ui02-lg-dot is-commander" aria-hidden="true" />总指挥</span>
      <span><i className="ui02-lg-dot is-lead" aria-hidden="true" />负责人</span>
      <span><i className="ui02-lg-dot is-role" aria-hidden="true" />岗位（像素头像）</span>
      <span><i className="ui02-lg-dot is-audit" aria-hidden="true" />业务审核</span>
      <span><i className="ui02-lg-line" aria-hidden="true" />交接 / 汇报</span>
      <span><i className="ui02-lg-dash" aria-hidden="true" />退回修改</span>
      <em>连线为示例关系，不代表真实任务或执行路径</em>
    </div>
  )
}
