import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  ArrowRight,
  Brain,
  Check,
  CircleCheck,
  GitBranch,
  Info,
  Plus,
  RotateCcw,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import {
  ARCH_NOTE,
  ORG_NODE_KIND_LABEL,
  type OrgEdgeKind,
  type OrgGraph,
  type OrgNode,
} from './data.ts'
import {
  addOrgEdge,
  addOrgNode,
  findOrgNode,
  isOrgNodeRemovable,
  orgEdgeKindLabel,
  orgStats,
  removeOrgEdge,
  removeOrgNode,
  renameOrgNode,
  resetOrgGraph,
  toggleOrgEdgeReturn,
} from './logic.ts'
import { OrgBoard, OrgLegend } from './OrgBoard.tsx'
import { PixelAvatar, PreviewPageLink } from './shared.tsx'

function ArchNodeIcon({ node }: { readonly node: OrgNode }) {
  if (node.kind === 'role') return <PixelAvatar person={node.avatar ?? 'ops'} size={36} />
  if (node.kind === 'commander') return <span className="ui02-node-ico is-commander"><Brain size={17} aria-hidden="true" /></span>
  if (node.kind === 'lead') return <span className="ui02-node-ico is-lead"><UserRound size={15} aria-hidden="true" /></span>
  if (node.kind === 'audit') return <span className="ui02-node-ico is-audit"><ShieldCheck size={15} aria-hidden="true" /></span>
  return <span className="ui02-node-ico is-delivery"><CircleCheck size={16} aria-hidden="true" /></span>
}

/**
 * UI-02 · 编辑架构。可在本页新增 / 重命名 / 删除岗位与审核节点、添加或移除连线，
 * 并把连线设为「退回修改」；所有修改只在本页内存生效，明确提示未写入正式架构。
 */
export function ArchitecturePage({ appearance, notify }: SuperPageProps) {
  const [graph, setGraph] = useState<OrgGraph>(() => resetOrgGraph())
  const [selectedId, setSelectedId] = useState<string | null>('role-visual')
  const [labelDraft, setLabelDraft] = useState('视觉设计')
  const [fromId, setFromId] = useState('role-ops')
  const [toId, setToId] = useState('audit-goods')
  const [returnKind, setReturnKind] = useState(false)

  const node = findOrgNode(graph, selectedId)
  const stats = orgStats(graph)
  const fromValue = findOrgNode(graph, fromId) ? fromId : (graph.nodes[0]?.id ?? '')
  const toValue = findOrgNode(graph, toId) ? toId : (graph.nodes[1]?.id ?? graph.nodes[0]?.id ?? '')

  useEffect(() => {
    setLabelDraft(findOrgNode(graph, selectedId)?.label ?? '')
    // 只在切换选中节点时同步名称输入框；重命名与增删通过本页事件更新。
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId])

  function handleAdd(kind: 'role' | 'audit') {
    const result = addOrgNode(graph, kind)
    setGraph(result.graph)
    setSelectedId(result.node.id)
    notify(`仅本页预览：已添加${kind === 'role' ? '岗位' : '审核'}节点「${result.node.label}」，尚未连线；不会写入正式架构。`)
  }

  function handleRemoveSelected() {
    if (!node) return
    const result = removeOrgNode(graph, node.id)
    if (!result.removed) {
      notify(`仅预览：「${node.label}」是固定示例节点，不能移除。`)
      return
    }
    setGraph(result.graph)
    setSelectedId(null)
    notify(`仅本页预览：已移除「${node.label}」及其 ${result.removedEdges} 条连线；未写入正式架构，也未改变任何真实任务。`)
  }

  function commitRename() {
    if (!node) return
    const next = renameOrgNode(graph, node.id, labelDraft)
    if (next === graph) {
      setLabelDraft(node.label)
      if (labelDraft.trim() === '') notify('节点名称不能为空，已保留原名称（仅本页预览）。')
      return
    }
    const finalLabel = findOrgNode(next, node.id)?.label ?? node.label
    setGraph(next)
    setLabelDraft(finalLabel)
    notify(`仅本页预览：节点已重命名为「${finalLabel}」，未写入正式架构。`)
  }

  function handleReset() {
    setGraph(resetOrgGraph())
    setSelectedId('role-visual')
    setLabelDraft('视觉设计')
    setFromId('role-ops')
    setToId('audit-goods')
    setReturnKind(false)
    notify('已恢复默认示例架构；本页所有新增、删除、重命名与连线改动均已丢弃。')
  }

  function handleAddEdge(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const kind: OrgEdgeKind = returnKind ? 'return' : 'handoff'
    const result = addOrgEdge(graph, fromValue, toValue, kind)
    if (!result.edge) {
      notify(`仅本页预览：无法添加连线——${result.reason ?? '请检查所选节点。'}`)
      return
    }
    const from = findOrgNode(result.graph, fromValue)
    const to = findOrgNode(result.graph, toValue)
    setGraph(result.graph)
    notify(`仅本页预览：已连接「${from?.label ?? '起点'} → ${to?.label ?? '终点'}」${returnKind ? '，标记为退回修改' : ''}；不会改变真实流程，也不会通知成员。`)
  }

  function handleToggleReturn(edgeId: string) {
    const next = toggleOrgEdgeReturn(graph, edgeId)
    if (next === graph) return
    const isReturn = next.edges.find((edge) => edge.id === edgeId)?.kind === 'return'
    setGraph(next)
    notify(isReturn
      ? '仅本页预览：该连线已改为「退回修改」（橙色虚线）；不会真的退回任何稿件或通知成员。'
      : '仅本页预览：该连线已取消「退回修改」，恢复为普通交接；不会改变真实流程。')
  }

  function handleRemoveEdge(edgeId: string) {
    const result = removeOrgEdge(graph, edgeId)
    if (!result.removed) return
    setGraph(result.graph)
    notify('仅本页预览：已移除该连线；未写入正式架构，也不会改变真实流程。')
  }

  return (
    <div
      className="ui02 ui02-arch"
      data-ui02-page="architecture"
      data-ui02-dark={String(appearance.dark)}
      data-ui02-glow={appearance.glow ? 'on' : 'off'}
    >
      <div className="ui02-bar ui02-bar-wrap">
        <div className="ui02-bar-title">
          <span className="ui02-eyebrow">架构编辑 · 仅本页离线预览</span>
          <b>示例协作图</b>
          <small data-ui02-arch-stats={`${stats.nodes}/${stats.edges}/${stats.returns}`}>{stats.nodes} 个节点 · {stats.edges} 条连线 · {stats.returns} 条退回修改</small>
        </div>
        <div className="ui02-bar-side">
          <button type="button" className="ui02-btn ui02-btn-ghost" onClick={() => handleAdd('role')} aria-label="添加示例岗位节点（仅本页预览）">
            <Plus size={15} aria-hidden="true" />添加岗位
          </button>
          <button type="button" className="ui02-btn ui02-btn-ghost" onClick={() => handleAdd('audit')} aria-label="添加示例审核节点（仅本页预览）">
            <ShieldPlus size={15} aria-hidden="true" />添加审核
          </button>
          <button type="button" className="ui02-btn ui02-btn-ghost" onClick={handleReset} aria-label="恢复默认示例架构">
            <RotateCcw size={14} aria-hidden="true" />恢复默认
          </button>
          <PreviewPageLink
            pageId="control"
            className="ui02-btn ui02-btn-primary"
            onClick={() => notify('已返回平面指挥；编辑架构的改动仅保留在本页，返回后恢复默认示例，不会写入正式架构。')}
          >
            <Check size={15} aria-hidden="true" />返回平面指挥
          </PreviewPageLink>
        </div>
      </div>

      <p className="ui02-arch-banner" role="note">
        <Info size={14} aria-hidden="true" />
        <span>{ARCH_NOTE}</span>
      </p>

      <div className="ui02-arch-grid">
        <section className="ui02-board-card" aria-label="可编辑协作图（离线示例）">
          <div className="ui02-board-head">
            <div className="ui02-board-title">
              <span className="ui02-eyebrow">编辑模式 · 离线示例</span>
              <b>点击节点后可重命名或移除；连线在右侧面板设置</b>
            </div>
          </div>
          <OrgBoard graph={graph} selectedId={selectedId} onSelect={setSelectedId} label="编辑架构（离线示例，可增删节点与连线）" />
          <OrgLegend />
        </section>

        <aside className="ui02-arch-panel" aria-label="架构编辑面板">
          <section className="ui02-panel-section" aria-label="节点编辑">
            <h2>节点</h2>
            {node ? (
              <>
                <div className="ui02-arch-current">
                  <ArchNodeIcon node={node} />
                  <div>
                    <span className="ui02-tag">
                      {ORG_NODE_KIND_LABEL[node.kind]}
                      {node.custom ? ' · 本页新增' : ''}
                    </span>
                    <b>{node.label}</b>
                  </div>
                </div>
                <label className="ui02-field">
                  <span>节点名称</span>
                  <input
                    type="text"
                    value={labelDraft}
                    maxLength={24}
                    onChange={(event) => setLabelDraft(event.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        event.currentTarget.blur()
                      }
                    }}
                    aria-label="节点名称（仅本页预览）"
                    placeholder="输入节点名称"
                  />
                </label>
                <p className="ui02-panel-note">{node.hint}</p>
                {isOrgNodeRemovable(node.kind) ? (
                  <button type="button" className="ui02-btn ui02-btn-danger" onClick={handleRemoveSelected} aria-label={`移除节点「${node.label}」及其连线（仅本页预览）`}>
                    <Trash2 size={14} aria-hidden="true" />移除节点及其连线
                  </button>
                ) : (
                  <p className="ui02-panel-note is-fixed">总指挥、负责人与交付确认为固定示例节点，不可移除；可移除自己新增的岗位与审核。</p>
                )}
              </>
            ) : (
              <p className="ui02-panel-note">先点击左侧协作图中的一个岗位或审核节点，即可重命名或移除它。</p>
            )}
          </section>

          <section className="ui02-panel-section" aria-label="连线编辑">
            <h2>连线</h2>
            <form className="ui02-edge-form" onSubmit={handleAddEdge}>
              <div className="ui02-field-row">
                <label className="ui02-field">
                  <span>起点</span>
                  <select value={fromValue} onChange={(event) => setFromId(event.target.value)} aria-label="连线起点节点">
                    {graph.nodes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </label>
                <label className="ui02-field">
                  <span>终点</span>
                  <select value={toValue} onChange={(event) => setToId(event.target.value)} aria-label="连线终点节点">
                    {graph.nodes.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </label>
              </div>
              <label className="ui02-check">
                <input type="checkbox" checked={returnKind} onChange={(event) => setReturnKind(event.target.checked)} />
                <span>设为「退回修改」（橙色虚线）</span>
              </label>
              <button type="submit" className="ui02-btn ui02-btn-soft" aria-label="添加连线（仅本页预览）">
                <GitBranch size={14} aria-hidden="true" />添加连线
              </button>
            </form>

            <ul className="ui02-edge-list" aria-label="当前连线（仅本页预览）">
              {graph.edges.map((edge) => {
                const from = findOrgNode(graph, edge.from)
                const to = findOrgNode(graph, edge.to)
                const isReturn = edge.kind === 'return'
                return (
                  <li key={edge.id} className={`ui02-edge-item${isReturn ? ' is-return' : ''}`} data-ui02-edge-item={edge.id}>
                    <span className="ui02-edge-route">
                      <b>{from?.label ?? '已移除'}</b>
                      <ArrowRight size={12} aria-hidden="true" />
                      <b>{to?.label ?? '已移除'}</b>
                    </span>
                    <span className={`ui02-edge-kind${isReturn ? ' is-return' : ''}`}>{orgEdgeKindLabel(edge.kind)}</span>
                    <span className="ui02-edge-tools">
                      <button
                        type="button"
                        className="ui02-mini-btn"
                        onClick={() => handleToggleReturn(edge.id)}
                        aria-label={isReturn ? '取消该连线的退回修改标记' : '把该连线设为退回修改'}
                      >
                        {isReturn ? '取消退回' : '设为退回'}
                      </button>
                      <button
                        type="button"
                        className="ui02-mini-icon"
                        onClick={() => handleRemoveEdge(edge.id)}
                        aria-label={`移除连线「${from?.label ?? ''} → ${to?.label ?? ''}」`}
                        title="移除连线"
                      >
                        <X size={13} aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  )
}
