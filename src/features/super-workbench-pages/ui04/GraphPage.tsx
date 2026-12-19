import { useState, type KeyboardEvent } from 'react'
import { ChevronRight, Lightbulb, Quote } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  GRAPH_EDGES,
  GRAPH_KIND_LABELS,
  GRAPH_NODES,
  type GraphNodeKind,
} from './data.ts'
import { edgesForNode, relatedNodeIds } from './model.ts'
import { PageLead, Pill, ReferenceAction } from './Shared.tsx'

const KINDS: readonly GraphNodeKind[] = ['product', 'persona', 'rule', 'fact', 'project', 'process']

export function GraphPage({ setDraft, notify }: SuperPageProps) {
  const [selectedId, setSelectedId] = useState(GRAPH_NODES[0].id)
  const selected = GRAPH_NODES.find((node) => node.id === selectedId) ?? GRAPH_NODES[0]
  const selectedEdges = edgesForNode(GRAPH_EDGES, selected.id)
  const relatedIds = relatedNodeIds(GRAPH_EDGES, selected.id)
  const relatedNodes = GRAPH_NODES.filter((node) => relatedIds.includes(node.id))

  const handleNodeKey = (event: KeyboardEvent<SVGGElement>, nodeId: string): void => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      setSelectedId(nodeId)
    }
  }

  return (
    <div className="u04 u04-graph">
      <PageLead
        eyebrow={`神经记忆图谱 · ${GRAPH_NODES.length} 个节点 / ${GRAPH_EDGES.length} 条关联（示例）`}
        text="选择节点，查看这条记忆的来源和使用范围。连线只表示示例关联，不代表真实召回、自动注入或任何执行结果。"
      >
        <Pill tone="neutral">离线 SVG 示意</Pill>
      </PageLead>

      <div className="u04-workbench">
        <section className="u04-card u04-pane u04-graph-pane" aria-label="记忆关联图谱">
          <div className="u04-pane-head">
            <div className="u04-pane-copy">
              <h2>记忆关联</h2>
              <p>点击节点，或用 Tab 聚焦后按 Enter / 空格切换选中项；下方也可快速选择。</p>
            </div>
            <div className="u04-legend" aria-label="节点类型图例">
              {KINDS.map((kind) => (
                <span key={kind} className={`u04-legend-item u04-kind-${kind}`}>
                  <i aria-hidden="true" />{GRAPH_KIND_LABELS[kind]}
                </span>
              ))}
            </div>
          </div>

          <div className="u04-graph-stage">
            <svg
              className="u04-graph-svg"
              viewBox="0 0 100 60"
              role="group"
              aria-label="记忆关联图谱示例：选择节点查看来源与适用范围"
            >
              {GRAPH_EDGES.map((edge) => {
                const from = GRAPH_NODES.find((node) => node.id === edge.from)
                const to = GRAPH_NODES.find((node) => node.id === edge.to)
                if (!from || !to) return null
                const active = edge.from === selected.id || edge.to === selected.id
                return (
                  <line
                    key={`${edge.from}-${edge.to}`}
                    className={`u04-graph-edge${active ? ' is-active' : ''}`}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                  />
                )
              })}
              {GRAPH_NODES.map((node) => {
                const active = node.id === selected.id
                return (
                  <g
                    key={node.id}
                    className={`u04-graph-node u04-kind-${node.kind}${active ? ' is-selected' : ''}`}
                    role="button"
                    tabIndex={0}
                    aria-pressed={active}
                    aria-label={`${node.label}，${GRAPH_KIND_LABELS[node.kind]}节点，查看详情`}
                    onClick={() => setSelectedId(node.id)}
                    onKeyDown={(event) => handleNodeKey(event, node.id)}
                  >
                    <circle className="u04-node-hit" cx={node.x} cy={node.y} r={7} />
                    <circle className="u04-node-ring" cx={node.x} cy={node.y} r={4.4} />
                    <circle className="u04-node-dot" cx={node.x} cy={node.y} r={3} />
                    <text className="u04-node-label" x={node.x} y={node.y + 8.4} textAnchor="middle">
                      {node.label}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>

          <div className="u04-node-strip" role="group" aria-label="节点快捷选择">
            {GRAPH_NODES.map((node) => (
              <button
                key={node.id}
                type="button"
                className={`u04-node-chip u04-kind-${node.kind}`}
                aria-pressed={node.id === selected.id}
                onClick={() => setSelectedId(node.id)}
              >
                <i aria-hidden="true" />
                <span>{node.label}</span>
                <em>{GRAPH_KIND_LABELS[node.kind]}</em>
              </button>
            ))}
          </div>
        </section>

        <aside className="u04-card u04-detail" aria-label="节点详情">
          <div className="u04-detail-head">
            <span className="u04-eyebrow">节点详情</span>
            <Pill tone="neutral">{GRAPH_KIND_LABELS[selected.kind]}</Pill>
          </div>
          <h3 className="u04-detail-title">{selected.label}</h3>
          <p className="u04-detail-summary">{selected.summary}</p>

          <div className="u04-rule-quote">
            <Quote size={16} aria-hidden="true" />
            <p>{selected.detail}</p>
          </div>

          <dl className="u04-facts">
            <div>
              <dt>来源</dt>
              <dd>{selected.source}</dd>
            </div>
            <div>
              <dt>作用范围</dt>
              <dd>{selected.scopeLabel}</dd>
            </div>
            <div>
              <dt>更新时间</dt>
              <dd>{selected.updated}</dd>
            </div>
          </dl>

          <div className="u04-detail-section">
            <div className="u04-section-head">
              <span className="u04-mini-label">直接关联</span>
              <Pill tone="neutral">{relatedNodes.length} 个节点</Pill>
            </div>
            <div className="u04-related-list">
              {relatedNodes.map((node) => {
                const edge = selectedEdges.find((item) => item.from === node.id || item.to === node.id)
                return (
                  <button
                    key={node.id}
                    type="button"
                    className="u04-related-row"
                    onClick={() => setSelectedId(node.id)}
                  >
                    <i className={`u04-related-dot u04-kind-${node.kind}`} aria-hidden="true" />
                    <span className="u04-related-name">{node.label}</span>
                    <em>{edge?.label}</em>
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                )
              })}
            </div>
          </div>

          <div className="u04-tag-row">
            {selected.tags.map((tag) => <span key={tag} className="u04-tag">#{tag}</span>)}
          </div>

          <div className="u04-hint">
            <Lightbulb size={15} aria-hidden="true" />
            <p>图谱只做来源与范围的可视化；引用来自 {selected.source}，不会自动写入或调用模型。</p>
          </div>

          <div className="u04-actions">
            <ReferenceAction
              title={selected.draftTitle}
              citation={selected.citation}
              setDraft={setDraft}
              notify={notify}
            />
          </div>
        </aside>
      </div>
    </div>
  )
}
