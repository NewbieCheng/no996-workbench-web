import { useRef, useState } from 'react'
import { CloudOff, Pencil, Plus, RotateCcw, Send, ShieldPlus, Users, X } from 'lucide-react'
import type { SuperPageProps } from '../../super-workbench/page-contract.ts'
import { Button, Pressable, TextArea } from '../../../../shared/workbench-ui/client/ui.tsx'
import {
  DEFAULT_ORG_GRAPH,
  ORG_NODE_KIND_LABEL,
  type OrgGraph,
  type OrgNode,
} from './data.ts'
import {
  addOrgNode,
  findOrgNode,
  insertMention,
  orgRelations,
  orgStats,
  removeOrgNode,
  resetOrgGraph,
} from './logic.ts'
import { OrgBoard, OrgLegend } from './OrgBoard.tsx'
import { MissionTabs, OfflineHint, PixelAvatar, PreviewPageLink } from './shared.tsx'

const QUICK_MENTIONS: readonly string[] = ['运营策划', '视觉设计', '视频制作', '数据分析']

function relationSummary(graph: OrgGraph, node: OrgNode): string {
  const rel = orgRelations(graph, node.id)
  const parts: string[] = []
  if (rel.upstream.length) parts.push(`上游：${rel.upstream.map((item) => item.label).join('、')}`)
  if (rel.downstream.length) parts.push(`下游：${rel.downstream.map((item) => item.label).join('、')}`)
  if (rel.returnsToUpstream.length) parts.push(`退回自：${rel.returnsToUpstream.map((item) => item.label).join('、')}`)
  if (rel.returnsToDownstream.length) parts.push(`退回至：${rel.returnsToDownstream.map((item) => item.label).join('、')}`)
  return parts.join('；') || '暂未连接其他节点，可到「编辑架构」补充连线。'
}

function NodeGlyph({ node }: { readonly node: OrgNode }) {
  if (node.kind === 'role') return <PixelAvatar person={node.avatar ?? 'ops'} size={34} />
  if (node.kind === 'audit') return <span className="operations-node-ico is-audit"><ShieldPlus size={16} aria-hidden="true" /></span>
  if (node.kind === 'commander') return <span className="operations-node-ico is-commander"><Users size={16} aria-hidden="true" /></span>
  return <span className="operations-node-ico is-lead"><Users size={16} aria-hidden="true" /></span>
}

/**
 * operations · 平面指挥。精致多对多协作图：点击总指挥、岗位、业务审核节点查看说明，
 * 可将 @岗位 填入共享草稿，也可以在本页新增示例节点；一切改动仅本页预览。
 */
export function ControlPage({ appearance, draft, setDraft, assistant, notify }: SuperPageProps) {
  const [graph, setGraph] = useState<OrgGraph>(() => resetOrgGraph())
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const composerRef = useRef<HTMLTextAreaElement>(null)
  const node = findOrgNode(graph, selectedId)
  const stats = orgStats(graph)
  const dirty = graph.nodes.length !== DEFAULT_ORG_GRAPH.nodes.length || graph.edges.length !== DEFAULT_ORG_GRAPH.edges.length

  function focusComposer() {
    composerRef.current?.focus({ preventScroll: true })
  }

  function handleSelect(nodeId: string) {
    setSelectedId((previous) => (previous === nodeId ? null : nodeId))
  }

  function handleAdd(kind: 'role' | 'audit') {
    const result = addOrgNode(graph, kind)
    setGraph(result.graph)
    setSelectedId(result.node.id)
    notify(`仅本页预览：已新增${kind === 'role' ? '岗位' : '审核'}节点「${result.node.label}」，不会写入正式架构，也不会创建成员或派出任务。`)
  }

  function handleReset() {
    setGraph(resetOrgGraph())
    setSelectedId(null)
    notify('已恢复默认示例架构；本页新增的节点和连线已清除，未影响任何真实数据。')
  }

  function handleRemoveCustom() {
    if (!node || !node.custom) return
    const result = removeOrgNode(graph, node.id)
    if (!result.removed) return
    setGraph(result.graph)
    setSelectedId(null)
    notify(`仅本页预览：已移除新增节点「${node.label}」及其 ${result.removedEdges} 条连线，未写入正式架构。`)
  }

  function fillMention(label: string) {
    const result = insertMention(draft, label)
    if (result.value === draft) return
    setDraft(result.value)
    focusComposer()
    notify(`仅预览：已把 @${label} 填入共享草稿（未发送、未创建会话，也不会派出成员）。`)
  }

  function handleNodeAction() {
    if (!node) return
    if (node.kind === 'commander') {
      focusComposer()
      notify('仅预览：已定位共享草稿输入框；写下要求后只会保存在草稿，不会发送或启动成员。')
      return
    }
    if (node.kind === 'role') fillMention(node.label)
  }

  function previewCommand() {
    if (!draft.trim()) {
      focusComposer()
      notify('先写下要交办的要求，或点击岗位节点把 @岗位 填入共享草稿。')
      return
    }
    notify('仅预览：共享草稿已带到 AI 对话面板；未发送、未创建会话，也不会派出成员。')
    assistant.openPanel()
  }

  return (
    <div
      className="operations operations-control"
      data-operations-page="control"
      data-operations-dark={String(appearance.dark)}
      data-operations-glow={appearance.glow ? 'on' : 'off'}
    >
      <MissionTabs active="control">
        <PreviewPageLink pageId="team" className="operations-btn operations-btn-soft" title="查看我的团队（离线示例）">
          <Users size={15} aria-hidden="true" />新品上市团队
        </PreviewPageLink>
        <PreviewPageLink pageId="architecture" className="operations-btn operations-btn-soft" title="进入编辑架构（仅本页离线预览）">
          <Pencil size={15} aria-hidden="true" />编辑架构
        </PreviewPageLink>
      </MissionTabs>

      <section className="operations-board-card" aria-label="平面指挥协作图">
        <div className="operations-board-head">
          <div className="operations-board-title">
            <span className="operations-eyebrow">公司协作图 · 仅离线示例</span>
            <b>新品上市团队</b>
            <small data-operations-org-stats={`${stats.nodes}/${stats.edges}/${stats.returns}`}>
              {stats.nodes} 个节点 · {stats.edges} 条连线 · {stats.audits} 项业务审核 · {stats.returns} 条退回修改
            </small>
          </div>
          <div className="operations-board-actions">
            <Button className="operations-btn operations-btn-ghost" onClick={() => handleAdd('role')} aria-label="新增示例岗位（仅本页预览）" icon={<Plus size={15} aria-hidden="true" />}>
              新增岗位
            </Button>
            <Button className="operations-btn operations-btn-ghost" onClick={() => handleAdd('audit')} aria-label="新增示例审核（仅本页预览）" icon={<ShieldPlus size={15} aria-hidden="true" />}>
              新增审核
            </Button>
            <Button className="operations-btn operations-btn-ghost" onClick={handleReset} disabled={!dirty} aria-label="恢复默认示例架构" icon={<RotateCcw size={14} aria-hidden="true" />}>
              重置
            </Button>
          </div>
        </div>

        <OrgBoard graph={graph} selectedId={selectedId} onSelect={handleSelect} />
        <OrgLegend />
      </section>

      {node ? (
        <section className="operations-inspector" aria-label="节点说明" data-operations-inspector={node.id}>
          <div className="operations-inspector-main">
            <NodeGlyph node={node} />
            <div className="operations-inspector-copy">
              <span className="operations-tag">
                {ORG_NODE_KIND_LABEL[node.kind]}
                {node.custom ? ' · 本页新增（仅预览）' : ' · 离线示例'}
              </span>
              <b>{node.label}</b>
              <p>{node.hint}</p>
              <small>{relationSummary(graph, node)}</small>
            </div>
          </div>
          <div className="operations-inspector-actions">
            {node.kind === 'commander' || node.kind === 'role' ? (
              <Button className="operations-btn operations-btn-primary" onClick={handleNodeAction}>
                {node.kind === 'commander' ? '起草给总指挥的指令' : '@ 派活 · 填入草稿'}
              </Button>
            ) : null}
            {node.kind === 'lead' ? (
              <Button
                className="operations-btn"
                onClick={() => notify(`仅预览：「${node.label}」是示例负责人，仅用于展示汇报关系，不会派出任务或启动成员。`)}
              >
                负责人说明（预览）
              </Button>
            ) : null}
            {node.kind === 'audit' ? (
              <PreviewPageLink
                pageId="review"
                className="operations-btn operations-btn-primary"
                onClick={() => notify(`仅预览：正在前往「待我审核」查看「${node.label}」相关示例，不改变真实审核状态。`)}
              >
                查看待我审核
              </PreviewPageLink>
            ) : null}
            {node.kind === 'delivery' ? (
              <PreviewPageLink
                pageId="tasks"
                className="operations-btn operations-btn-primary"
                onClick={() => notify('仅预览：正在前往「我的任务」查看示例进度，不改变真实交付状态。')}
              >
                查看我的任务
              </PreviewPageLink>
            ) : null}
            {node.custom && (node.kind === 'role' || node.kind === 'audit') ? (
              <Button className="operations-btn operations-btn-ghost" onClick={handleRemoveCustom}>
                移除新增节点
              </Button>
            ) : null}
            <Pressable className="operations-icon-btn" onClick={() => setSelectedId(null)} aria-label="关闭节点说明" title="关闭节点说明">
              <X size={16} aria-hidden="true" />
            </Pressable>
          </div>
        </section>
      ) : (
        <div className="operations-inspector is-empty" data-operations-inspector="none">
          <div className="operations-inspector-main">
            <span className="operations-node-ico is-hint"><Pencil size={15} aria-hidden="true" /></span>
            <div className="operations-inspector-copy">
              <b>点击图中的总指挥、岗位或审核节点</b>
              <p>可查看连接关系并把 @岗位 填入指令草稿；虚线表示「退回修改」示例。新增节点只在本页内存生效，明确为离线预览。</p>
            </div>
          </div>
        </div>
      )}

      <section className="operations-command-bar" aria-label="指令草稿（仅本地预览）" data-operations-command="true">
        <div className="operations-command-head">
          <span className="operations-command-title">交给总指挥，或 @ 指定岗位…</span>
          <span className="operations-offline-tag"><CloudOff size={13} aria-hidden="true" />共享草稿 · 未发送</span>
        </div>
        <TextArea
          ref={composerRef}
          className="operations-command-shell"
          textareaClassName="operations-command-input"
          rows={2}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="写下要交办的要求，例如：@运营策划 先整理三周选题节奏…（仅本地共享草稿）"
          aria-label="给总指挥或岗位的指令草稿（与右侧助手共享，仅本地预览）"
          data-operations-draft-count={draft.length}
        />
        <div className="operations-command-foot">
          <div className="operations-command-chips" aria-label="快捷填入 @岗位">
            {QUICK_MENTIONS.map((label) => (
              <Pressable key={label} className="operations-chip-btn" onClick={() => fillMention(label)}>
                @{label}
              </Pressable>
            ))}
          </div>
          <span className="operations-command-count">{draft.length} 字 · 共享草稿，未发送</span>
          <Button
            className="operations-btn operations-btn-primary operations-send-btn"
            onClick={previewCommand}
            aria-label="交给总指挥（仅预览：打开 AI 对话面板，不发送）"
            icon={<Send size={15} aria-hidden="true" />}
          >
            交给总指挥
          </Button>
        </div>
      </section>

      <OfflineHint>
        所有节点、连线与审核均为虚构示例；新增节点、@岗位 与指令只在本页或共享草稿中生效，不会发送消息、创建会话、派出成员或改变真实审核状态。
      </OfflineHint>
    </div>
  )
}
