import { useMemo, type RefObject } from 'react'
import type { NativeMember, NativeTask, Stage3Role } from './api.ts'
import { relatedPagesForRole } from './boardEntries.ts'

export interface RoleDetailProps {
  role: Stage3Role
  templateId: string
  member?: NativeMember
  tasks: NativeTask[]
  projectionEnabled: boolean
  instruction: string
  delivery: 'queue' | 'steer'
  sending: boolean
  receipt: string | null
  error: string | null
  pageNotice: string | null
  closeButtonRef?: RefObject<HTMLButtonElement>
  onInstructionChange: (value: string) => void
  onDeliveryChange: (value: 'queue' | 'steer') => void
  onSend: () => void
  onClose: () => void
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
  onOpenPage: (pageId: string) => void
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

function roleTaskList(role: Stage3Role, member: NativeMember | undefined, tasks: NativeTask[]): NativeTask[] {
  return tasks.filter((task) => {
    if (member && task.ownerId === member.id) return true
    const owner = task.ownerName
    return typeof owner === 'string' && owner.length > 0 && (owner === role.name || owner === member?.label || owner === member?.name)
  })
}

/**
 * On-demand role sheet. It is closed by default; only offered actions are
 * rendered, and targeted changes go through the official subagent prompt
 * receipt exactly once per explicit click.
 */
export function RoleDetail({
  role,
  templateId,
  member,
  tasks,
  projectionEnabled,
  instruction,
  delivery,
  sending,
  receipt,
  error,
  pageNotice,
  closeButtonRef,
  onInstructionChange,
  onDeliveryChange,
  onSend,
  onClose,
  onOpenMember,
  onOpenConversation,
  onOpenPage,
}: RoleDetailProps) {
  const pages = useMemo(() => relatedPagesForRole(role), [role])
  const relatedTasks = useMemo(() => roleTaskList(role, member, tasks), [role, member, tasks])
  const inputs = safeList(role.inputs)
  const outputs = safeList(role.outputs)
  const tools = safeList(role.tools)
  const acceptance = safeList(role.acceptance)
  const memberLabel = member ? member.label || member.name || '该成员' : ''
  const duty = role.duty ?? role.brief ?? '职责待补充'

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
        {role.lead || !member ? (
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--primary"
            data-stage3-open-main-conversation=""
            onClick={onOpenConversation}
          >
            到 AI 对话准备指令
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

      <details className="no996-s3-detail__more" open>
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
      </details>

      {!projectionEnabled && relatedTasks.length === 0 ? (
        <p className="no996-s3-detail__note">尚未读取到共享任务。成员启动或任务创建后，这里会显示真实关联任务。</p>
      ) : null}

      <div className="no996-s3-detail__actions">
        {member ? (
          <div className="no996-s3-target" data-stage3-open-member="" data-stage3-open-member-id={member.id}>
            <div className="no996-s3-target__head">
              <strong>与成员对话</strong>
              <span>{memberLabel} · 官方会话</span>
            </div>
            <p className="no996-s3-target__note">
              消息、附件、工具调用与审批都直接在官方 DSH 对话中输入和查看；工作台不重画聊天输入框，也不在后台另发一份消息。
            </p>
            <button
              type="button"
              className="no996-s3__btn no996-s3__btn--primary"
              data-stage3-open-member-conversation=""
              onClick={() => onOpenMember(member.id)}
            >
              在官方对话中打开
            </button>
          </div>
        ) : null}
      </div>
      <span className="no996-s3-srOnly" data-stage3-detail-context={`${templateId}:${role.id}`} />
    </aside>
  )
}
