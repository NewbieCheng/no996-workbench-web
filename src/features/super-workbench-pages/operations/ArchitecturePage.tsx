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
import { Button, Checkbox, Input, Pressable, Select } from '../../../../shared/workbench-ui/client/ui.tsx'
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
  if (node.kind === 'commander') return <span className="operations-node-ico is-commander"><Brain size={17} aria-hidden="true" /></span>
  if (node.kind === 'lead') return <span className="operations-node-ico is-lead"><UserRound size={15} aria-hidden="true" /></span>
  if (node.kind === 'audit') return <span className="operations-node-ico is-audit"><ShieldCheck size={15} aria-hidden="true" /></span>
  return <span className="operations-node-ico is-delivery"><CircleCheck size={16} aria-hidden="true" /></span>
}

/**
 * operations · 编辑架构。可在本页新增 / 重命名 / 删除岗位与审核节点、添加或移除连线，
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
  const nodeOptions = graph.nodes.map((item) => ({ value: item.id, label: item.label }))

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
      className="operations operations-arch"
      data-operations-page="architecture"
      data-operations-dark={String(appearance.dark)}
      data-operations-glow={appearance.glow ? 'on' : 'off'}
    >
      <div className="operations-bar operations-bar-wrap">
        <div className="operations-bar-title">
          <span className="operations-eyebrow">架构编辑 · 仅本页离线预览</span>
          <b>示例协作图</b>
          <small data-operations-arch-stats={`${stats.nodes}/${stats.edges}/${stats.returns}`}>{stats.nodes} 个节点 · {stats.edges} 条连线 · {stats.returns} 条退回修改</small>
        </div>
        <div className="operations-bar-side">
          <Button className="operations-btn operations-btn-ghost" onClick={() => handleAdd('role')} aria-label="添加示例岗位节点（仅本页预览）" icon={<Plus size={15} aria-hidden="true" />}>
            添加岗位
          </Button>
          <Button className="operations-btn operations-btn-ghost" onClick={() => handleAdd('audit')} aria-label="添加示例审核节点（仅本页预览）" icon={<ShieldPlus size={15} aria-hidden="true" />}>
            添加审核
          </Button>
          <Button className="operations-btn operations-btn-ghost" onClick={handleReset} aria-label="恢复默认示例架构" icon={<RotateCcw size={14} aria-hidden="true" />}>
            恢复默认
          </Button>
          <PreviewPageLink
            pageId="control"
            className="operations-btn operations-btn-primary"
            onClick={() => notify('已返回平面指挥；编辑架构的改动仅保留在本页，返回后恢复默认示例，不会写入正式架构。')}
          >
            <Check size={15} aria-hidden="true" />返回平面指挥
          </PreviewPageLink>
        </div>
      </div>

      <p className="operations-arch-banner" role="note">
        <Info size={14} aria-hidden="true" />
        <span>{ARCH_NOTE}</span>
      </p>

      <div className="operations-arch-grid">
        <section className="operations-board-card" aria-label="可编辑协作图（离线示例）">
          <div className="operations-board-head">
            <div className="operations-board-title">
              <span className="operations-eyebrow">编辑模式 · 离线示例</span>
              <b>点击节点后可重命名或移除；连线在右侧面板设置</b>
            </div>
          </div>
          <OrgBoard graph={graph} selectedId={selectedId} onSelect={setSelectedId} label="编辑架构（离线示例，可增删节点与连线）" />
          <OrgLegend />
        </section>

        <aside className="operations-arch-panel" aria-label="架构编辑面板">
          <section className="operations-panel-section" aria-label="节点编辑">
            <h2>节点</h2>
            {node ? (
              <>
                <div className="operations-arch-current">
                  <ArchNodeIcon node={node} />
                  <div>
                    <span className="operations-tag">
                      {ORG_NODE_KIND_LABEL[node.kind]}
                      {node.custom ? ' · 本页新增' : ''}
                    </span>
                    <b>{node.label}</b>
                  </div>
                </div>
                <Input
                  containerClassName="operations-field"
                  label="节点名称"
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
                <p className="operations-panel-note">{node.hint}</p>
                {isOrgNodeRemovable(node.kind) ? (
                  <Button className="operations-btn operations-btn-danger" onClick={handleRemoveSelected} aria-label={`移除节点「${node.label}」及其连线（仅本页预览）`} icon={<Trash2 size={14} aria-hidden="true" />}>
                    移除节点及其连线
                  </Button>
                ) : (
                  <p className="operations-panel-note is-fixed">总指挥、负责人与交付确认为固定示例节点，不可移除；可移除自己新增的岗位与审核。</p>
                )}
              </>
            ) : (
              <p className="operations-panel-note">先点击左侧协作图中的一个岗位或审核节点，即可重命名或移除它。</p>
            )}
          </section>

          <section className="operations-panel-section" aria-label="连线编辑">
            <h2>连线</h2>
            <form className="operations-edge-form" onSubmit={handleAddEdge}>
              <div className="operations-field-row">
                <Select
                  className="operations-field"
                  variant="field"
                  label="起点"
                  ariaLabel="连线起点节点"
                  value={fromValue}
                  options={nodeOptions}
                  onChange={(value) => setFromId(value)}
                />
                <Select
                  className="operations-field"
                  variant="field"
                  label="终点"
                  ariaLabel="连线终点节点"
                  value={toValue}
                  options={nodeOptions}
                  onChange={(value) => setToId(value)}
                />
              </div>
              <Checkbox
                className="operations-check"
                checked={returnKind}
                onChange={setReturnKind}
                label="设为「退回修改」（橙色虚线）"
              />
              <Button type="submit" className="operations-btn operations-btn-soft" aria-label="添加连线（仅本页预览）" icon={<GitBranch size={14} aria-hidden="true" />}>
                添加连线
              </Button>
            </form>

            <ul className="operations-edge-list" aria-label="当前连线（仅本页预览）">
              {graph.edges.map((edge) => {
                const from = findOrgNode(graph, edge.from)
                const to = findOrgNode(graph, edge.to)
                const isReturn = edge.kind === 'return'
                return (
                  <li key={edge.id} className={`operations-edge-item${isReturn ? ' is-return' : ''}`} data-operations-edge-item={edge.id}>
                    <span className="operations-edge-route">
                      <b>{from?.label ?? '已移除'}</b>
                      <ArrowRight size={12} aria-hidden="true" />
                      <b>{to?.label ?? '已移除'}</b>
                    </span>
                    <span className={`operations-edge-kind${isReturn ? ' is-return' : ''}`}>{orgEdgeKindLabel(edge.kind)}</span>
                    <span className="operations-edge-tools">
                      <Pressable
                        className="operations-mini-btn"
                        onClick={() => handleToggleReturn(edge.id)}
                        aria-label={isReturn ? '取消该连线的退回修改标记' : '把该连线设为退回修改'}
                      >
                        {isReturn ? '取消退回' : '设为退回'}
                      </Pressable>
                      <Pressable
                        className="operations-mini-icon"
                        onClick={() => handleRemoveEdge(edge.id)}
                        aria-label={`移除连线「${from?.label ?? ''} → ${to?.label ?? ''}」`}
                        title="移除连线"
                      >
                        <X size={13} aria-hidden="true" />
                      </Pressable>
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
