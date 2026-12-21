import { useMemo, type RefObject } from 'react'
import type { NativeMember, NativeTask, Stage3Role } from './api.ts'
import type { OrchestrationAgentNode } from './orchestration/types.ts'
import { relatedPagesForRole } from './boardEntries.ts'
import { AgentDeliveries } from './AgentDeliveries.tsx'

export interface RoleDetailProps {
  role: Stage3Role
  templateId: string
  member?: NativeMember
  tasks: NativeTask[]
  projectionEnabled: boolean
  pageNotice: string | null
  closeButtonRef?: RefObject<HTMLButtonElement>
  onClose: () => void
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
  onOpenPage: (pageId: string) => void
  agentNode?: OrchestrationAgentNode
  isDemo?: boolean
  onOpenPanel?: (panelId: string) => void
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待办',
  in_progress: '进行中',
  completed: '已完成',
  waiting: '待处理',
  blocked: '受阻',
}

function safeList(value: readonly string[] | undefined): string[] {
  return Array.isArray(value) ? value.filter((item) => typeof item === 'string' && item.length > 0) : []
}

/** Read-only member details. All messages stay in the native conversation. */
export function RoleDetail({
  role,
  templateId,
  member,
  tasks,
  projectionEnabled,
  pageNotice,
  closeButtonRef,
  onClose,
  onOpenMember,
  onOpenConversation,
  onOpenPage,
  agentNode,
  isDemo = false,
  onOpenPanel,
}: RoleDetailProps) {
  const pages = useMemo(() => relatedPagesForRole(role), [role])
  const relatedTasks = useMemo(() => member ? tasks.filter(task => task.ownerId === member.id) : [], [member, tasks])
  const inputs = safeList(role.inputs)
  const outputs = safeList(role.outputs)
  const tools = safeList(role.tools)
  const acceptance = safeList(role.acceptance)
  const memberLabel = member ? member.label || member.name || '该成员' : ''
  const duty = role.brief ?? role.duty ?? '暂无任务'

  return (
    <aside
      className="no996-s3-detail"
      data-stage3-detail=""
      data-stage3-detail-role={role.id}
      aria-label={`${role.name} 岗位详情`}
    >
      <div className="no996-s3-detail__head">
        <span className="no996-s3-detail__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
        <div className="no996-s3-detail__heading">
          <span className="no996-s3-detail__eyebrow">岗位详情</span>
          <h2>{role.name}</h2>
          <p>{member ? `已绑定成员：${memberLabel}` : '尚未绑定成员 · 未启动'}</p>
        </div>
        <button
          type="button"
          ref={closeButtonRef}
          className="no996-s3-detail__close"
          data-stage3-detail-close=""
          aria-label="关闭岗位详情"
          title="关闭"
          onClick={onClose}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>

      <div className="no996-s3-detail__chips">
        {role.lead ? <span className="no996-s3-tag">负责人</span> : null}
        {role.reviewer ? <span className="no996-s3-tag no996-s3-tag--review">独立审核</span> : null}
        {relatedTasks.length > 0 ? <span className="no996-s3-tag">{relatedTasks.length} 项关联任务</span> : null}
      </div>

      <div className="no996-s3-detail__section">
        <h3>职责</h3>
        <p>{duty}</p>
      </div>

      <div className="no996-s3-detail__actions no996-s3-detail__actions--primary">
        {agentNode?.panelId && onOpenPanel ? (
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--primary"
            data-stage3-open-plugin-panel={agentNode.panelId}
            onClick={() => onOpenPanel(agentNode.panelId!)}
          >
            打开视频创作台
          </button>
        ) : role.lead || member?.mode !== 'continuable' ? (
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--primary"
            data-stage3-open-main-conversation=""
            onClick={onOpenConversation}
          >
            {isDemo ? '打开真实主对话' : '打开主对话'}
          </button>
        ) : (
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--primary"
            data-stage3-open-selected-member={member.id}
            onClick={() => onOpenMember(member.id)}
          >
            打开与 {memberLabel} 的原生对话
          </button>
        )}
      </div>

      {member?.id ? (
        <div className="no996-s3-detail__section" data-stage3-detail-deliveries="">
          <AgentDeliveries memberId={member.id} />
        </div>
      ) : null}

      {agentNode ? (
        <div className="no996-s3-detail__section" data-stage3-detail-inspector="">
          <h3>{isDemo ? '实时运行透视（演示剧本）' : '实时运行透视'}</h3>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>{agentNode.currentAction}</p>
          {typeof agentNode.progress === 'number' ? (
            <div style={{ height: 5, borderRadius: 999, background: 'var(--s3-border)', overflow: 'hidden', marginBottom: 10 }}>
              <div style={{ height: '100%', width: `${Math.min(100, agentNode.progress)}%`, background: 'var(--s3-accent)', transition: 'width 260ms ease' }} />
            </div>
          ) : null}
          {agentNode.steps.length > 0 ? (
            <ul className="no996-s3-detail__tasks" style={{ marginBottom: 8 }}>
              {agentNode.steps.map((step) => (
                <li key={step.id} style={{ alignItems: 'flex-start' }}>
                  <span className={`no996-s3-status is-${step.status === 'done' ? 'completed' : step.status === 'running' ? 'in_progress' : 'pending'}`}>
                    {step.status === 'done' ? '完成' : step.status === 'running' ? '执行' : '待办'}
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div>{step.label}</div>
                    {step.tool ? <code style={{ fontSize: 10.5, opacity: 0.72 }}>{step.tool}</code> : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          {agentNode.deliverables.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
              <h3 style={{ fontSize: 12, margin: '4px 0 0' }}>已产出交付物</h3>
              {agentNode.deliverables.map((del) => (
                <div key={del.id} style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', fontSize: 12 }}>
                  <strong>{del.title}</strong>
                  <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'var(--s3-ink-2)' }}>{del.summary}</p>
                </div>
              ))}
            </div>
          ) : null}
          {agentNode.reportSummary ? (
            <div style={{ marginTop: 8, padding: '8px 10px', borderRadius: 9, border: '1px solid color-mix(in srgb, #10b981 36%, transparent)', background: 'color-mix(in srgb, #10b981 8%, transparent)', fontSize: 12 }}>
              <strong>汇报摘要：</strong>{agentNode.reportSummary}
            </div>
          ) : null}
        </div>
      ) : null}

      {pages.length > 0 ? (
        <div className="no996-s3-detail__section">
          <h3>相关创作</h3>
          <div className="no996-s3-detail__pages">
            {pages.map((page) => (
              <button
                key={page.pageId}
                type="button"
                className="no996-s3-detail__page"
                data-stage3-detail-page={page.pageId}
                onClick={() => onOpenPage(page.pageId)}
              >
                {page.label}
              </button>
            ))}
          </div>
          {pageNotice ? (
            <p className="no996-s3-detail__note" role="status" data-stage3-page-notice="">{pageNotice}</p>
          ) : null}
        </div>
      ) : null}

      {relatedTasks.length > 0 ? (
        <div className="no996-s3-detail__section">
          <h3>关联任务</h3>
          <ul className="no996-s3-detail__tasks">
            {relatedTasks.map((task) => (
              <li key={task.id} data-stage3-detail-task={task.id}>
                <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>{STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}</span>
                <span>{task.subject || task.id}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {inputs.length + outputs.length + tools.length + acceptance.length > 0 && <details className="no996-s3-detail__more" open>
        <summary>职责要求与交付</summary>
        <div className="no996-s3-detail__grid">
          <div>
            <h3>输入</h3>
            <ul>{inputs.length ? inputs.map((item, index) => <li key={`in-${index}`}>{item}</li>) : <li>待补充</li>}</ul>
          </div>
          <div>
            <h3>交付物</h3>
            <ul>{outputs.length ? outputs.map((item, index) => <li key={`out-${index}`}>{item}</li>) : <li>待补充</li>}</ul>
          </div>
          <div>
            <h3>可用能力</h3>
            <ul>{tools.length ? tools.map((item, index) => <li key={`tool-${index}`}>{item}</li>) : <li>按当前空间授权</li>}</ul>
          </div>
          <div>
            <h3>验收</h3>
            <ul>{acceptance.length ? acceptance.map((item, index) => <li key={`ac-${index}`}>{item}</li>) : <li>按交付要求验收</li>}</ul>
          </div>
        </div>
        <div className="no996-s3-detail__section">
          <h3>交接对象</h3>
          <p>{role.handoffTo && role.handoffTo.length ? `${role.handoffTo.length} 个下游岗位` : '由负责人按任务需要分派'}</p>
        </div>
      </details>}

      {!projectionEnabled && relatedTasks.length === 0 ? (
        <p className="no996-s3-detail__note">尚未读取到共享任务。成员启动或任务创建后，这里会显示真实关联任务。</p>
      ) : null}

      <span className="no996-s3-srOnly" data-stage3-detail-context={`${templateId}:${role.id}`} />
    </aside>
  )
}
