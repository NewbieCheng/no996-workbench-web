import { Search, Users } from 'lucide-react'
import type {
  OrchestrationAgentNode,
  OrchestrationGroupMessage,
  OrchestrationSnapshot,
} from '../orchestration/types.ts'

export interface GroupWorkDemoProps {
  readonly orchestration: OrchestrationSnapshot
  readonly query: string
  readonly onQueryChange: (value: string) => void
  readonly demoAgents: readonly OrchestrationAgentNode[]
  readonly selectedDemoAgent: OrchestrationAgentNode | null
  readonly visibleMessages: readonly OrchestrationGroupMessage[]
  readonly onSelectGroupRole?: (roleId: string) => void
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onOpenDetail: (roleId: string, trigger?: HTMLElement | null) => void
}

export function GroupWorkDemo({
  orchestration,
  query,
  onQueryChange,
  demoAgents,
  selectedDemoAgent,
  visibleMessages,
  onSelectGroupRole,
  onSelectRole,
  onOpenDetail,
}: GroupWorkDemoProps) {
  const deptById = new Map(orchestration.departments.map((d) => [d.id, d]))
  return (
    <section className="no996-s3-wx" data-stage3-group="" data-stage3-group-demo="true" aria-label="工作群（演示剧本）">
      <aside className="no996-s3-wx__aside" aria-label="演示群聊与成员列表">
        <div className="no996-s3-wx__search">
          <Search size={14} strokeWidth={1.8} className="no996-s3-wx__searchIcon" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.currentTarget.value)}
            placeholder="搜索部门或 Agent…"
            aria-label="搜索部门或 Agent"
          />
        </div>
        <div className="no996-s3-wx__list" role="list">
          <button
            type="button"
            role="listitem"
            className={`no996-s3-wx__row${!selectedDemoAgent ? ' is-active' : ''}`}
            onClick={() => onSelectGroupRole?.('')}
          >
            <span className="no996-s3-wx__avatar is-group" aria-hidden="true">
              <Users size={16} strokeWidth={1.9} />
              <span className="no996-s3-wx__dot" />
            </span>
            <span className="no996-s3-wx__rowBody">
              <span className="no996-s3-wx__rowTop">
                <strong>全员工作群（演示）</strong>
                <span className="no996-s3-wx__badge is-group">{orchestration.agents.length} 人</span>
              </span>
              <span className="no996-s3-wx__rowDesc">{orchestration.stepTitle || '多部门协作演练中'}</span>
            </span>
          </button>
          <div className="no996-s3-wx__sectionLabel">在岗 Agent · {demoAgents.length}</div>
          {demoAgents.map((agent) => {
            const dept = deptById.get(agent.departmentId)
            const active = selectedDemoAgent?.roleId === agent.roleId
            const isWorking = agent.status === 'running' || agent.status === 'review' || agent.status === 'handoff'
            return (
              <button
                key={agent.roleId}
                type="button"
                role="listitem"
                data-stage3-group-demo-member={agent.roleId}
                className={`no996-s3-wx__row${active ? ' is-active' : ''}`}
                onClick={() => {
                  onSelectRole(agent.roleId)
                  onSelectGroupRole?.(agent.roleId)
                }}
              >
                <span className="no996-s3-wx__avatar" aria-hidden="true" style={{ borderColor: dept?.accent }}>
                  {agent.name.slice(0, 1)}
                  {isWorking ? <span className="no996-s3-wx__dot" /> : null}
                </span>
                <span className="no996-s3-wx__rowBody">
                  <span className="no996-s3-wx__rowTop">
                    <strong>{agent.name}</strong>
                    <span className="no996-s3-wx__badge is-direct">{dept?.name ?? agent.roleTitle}</span>
                  </span>
                  <span className="no996-s3-wx__rowDesc">{agent.currentAction}</span>
                </span>
              </button>
            )
          })}
        </div>
      </aside>

      <div className="no996-s3-wx__main">
        <header className="no996-s3-wx__head">
          <div className="no996-s3-wx__headInfo">
            <strong>{selectedDemoAgent ? `${selectedDemoAgent.name} · 执行明细` : `${orchestration.scenarioTitle} · 群协作流`}</strong>
            <span>演示剧本 · 可替换数据（不调用真实模型，不写入真实会话）</span>
          </div>
          <div className="no996-s3-wx__headActions">
            {selectedDemoAgent ? (
              <button type="button" className="no996-s3-wx__toolBtn" onClick={() => onOpenDetail(selectedDemoAgent.roleId)}>
                <span>查看节点透视</span>
              </button>
            ) : null}
            <span className="no996-s3-wx__badge" style={{ background: 'color-mix(in srgb, #f59e0b 16%, transparent)', color: '#b45309' }}>
              阶段 {(orchestration.stepIndex ?? 0) + 1}/{orchestration.stepCount ?? 1}
            </span>
          </div>
        </header>

        <div style={{ flex: '1 1 auto', overflow: 'auto', padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {selectedDemoAgent ? (
            <div style={{ padding: '12px 14px', borderRadius: 12, border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{selectedDemoAgent.name} · {selectedDemoAgent.roleTitle}</strong>
                <span style={{ fontSize: 12, opacity: 0.78 }}>{selectedDemoAgent.progress ?? 0}%</span>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--s3-ink-2)' }}>{selectedDemoAgent.currentAction}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {selectedDemoAgent.steps.map((s) => (
                  <span key={s.id} style={{ padding: '3px 9px', borderRadius: 999, fontSize: 11.5, border: '1px solid var(--s3-border)', background: s.status === 'done' ? 'color-mix(in srgb, #10b981 12%, transparent)' : s.status === 'running' ? 'color-mix(in srgb, #6366f1 12%, transparent)' : 'transparent' }}>
                    {s.status === 'done' ? '✓ ' : s.status === 'running' ? '● ' : '○ '}{s.label}
                  </span>
                ))}
              </div>
            </div>
          ) : null}

          {visibleMessages.length > 0 ? visibleMessages.map((msg) => (
            <div
              key={msg.id}
              style={{
                display: 'flex', flexDirection: 'column', gap: 5,
                padding: '11px 14px', borderRadius: 13,
                border: '1px solid var(--s3-border)',
                background: msg.kind === 'report'
                  ? 'color-mix(in srgb, #14b8a6 8%, var(--s3-surface))'
                  : msg.kind === 'handoff'
                    ? 'color-mix(in srgb, #f59e0b 8%, var(--s3-surface))'
                    : 'var(--s3-surface)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                <strong>{msg.senderName}</strong>
                <span style={{ padding: '1px 7px', borderRadius: 999, fontSize: 10.5, border: '1px solid var(--s3-border)', color: 'var(--s3-ink-2)' }}>
                  {msg.senderDept}
                </span>
                {msg.handoffTo ? <span style={{ fontSize: 11, color: '#b45309', fontWeight: 600 }}>→ 交接给 {msg.handoffTo}</span> : null}
                <span style={{ marginLeft: 'auto', fontSize: 10.5, color: 'var(--s3-ink-2)' }}>{msg.timestamp}</span>
              </div>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55 }}>{msg.text}</p>
              {msg.toolCall ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, alignSelf: 'flex-start', padding: '4px 10px', borderRadius: 8, background: 'color-mix(in srgb, #6366f1 10%, transparent)', fontSize: 11.5 }}>
                  <code>{msg.toolCall.name}</code>
                  <span style={{ color: 'var(--s3-ink-2)' }}>{msg.toolCall.summary}</span>
                  <strong>{msg.toolCall.status === 'done' ? '完成' : '执行中'}</strong>
                </div>
              ) : null}
            </div>
          )) : (
            <div style={{ padding: 24, textAlign: 'center', fontSize: 12.5, color: 'var(--s3-ink-2)' }}>
              当前成员暂无协作发言，推进演示阶段后将实时更新。
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
