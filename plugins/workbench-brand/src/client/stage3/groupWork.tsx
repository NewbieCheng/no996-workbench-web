import { useState } from 'react'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'

interface TeamViewProps {
  template: Stage3Template | null
  roles: Stage3Role[]
  members: NativeMember[]
  boundMembers?: Record<string, NativeMember>
  tasks: NativeTask[]
  projectionEnabled: boolean
  projectionLoading: boolean
  projectionError: string | null
  boundSessionId: string
  onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
  onOpenDetail: (roleId: string, trigger?: HTMLElement | null) => void
  onRefreshProjection: () => void
}

export interface GroupWorkProps extends TeamViewProps {
  templates?: Stage3Template[]
  selectedRole: Stage3Role | null
  selectedMember?: NativeMember
}

export interface TeamWorkProps extends TeamViewProps {
  selectedRoleId?: string
  unassignedMembers?: string[]
  onOpenArchitectures: (trigger?: HTMLElement | null) => void
}

const STATUS_LABEL: Record<string, string> = {
  pending: '待办', in_progress: '进行中', completed: '已完成', blocked: '受阻', waiting: '待处理',
}

function memberLabel(member: NativeMember) {
  return member.label || member.name || member.id
}

function ownedBy(tasks: NativeTask[], member?: NativeMember) {
  return member ? tasks.filter(task => task.ownerId === member.id) : []
}

function MemberActions({ view, role }: { view: TeamViewProps; role: Stage3Role }) {
  const member = view.boundMembers?.[role.id]
  const group = 'selectedRole' in view
  return <>
    {!role.lead && member?.mode === 'continuable' && (
      <button type="button" className="no996-s3__btn no996-s3__btn--small"
        data-stage3-group-open-member={group ? member.id : undefined}
        data-stage3-team-open-member={group ? undefined : member.id}
        onClick={() => view.onOpenMember(member.id)}>成员对话</button>
    )}
    <button type="button" className="no996-s3__btn no996-s3__btn--small"
      onClick={event => view.onOpenDetail(role.id, event.currentTarget)}>详情</button>
    <button type="button" className="no996-s3__btn no996-s3__btn--small no996-s3__btn--primary"
      data-stage3-group-open-main={group ? '' : undefined} data-stage3-team-open-main={group ? undefined : ''}
      onClick={view.onOpenConversation}>打开主对话</button>
  </>
}

function EmptyTeam({ view }: { view: TeamViewProps }) {
  const { projectionError, projectionLoading, boundSessionId } = view
  return (
    <div className="no996-s3-empty" data-stage3-group-empty="">
      <strong>{projectionError ? '读取团队失败' : projectionLoading ? '正在读取成员…' : '尚未连接团队'}</strong>
      {!projectionLoading && <>
        <p>{projectionError || '在主对话中说明需求，主管会按需安排成员。'}</p>
        <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small"
          onClick={projectionError && boundSessionId ? view.onRefreshProjection : view.onOpenConversation}>
          {projectionError && boundSessionId ? '重试' : boundSessionId ? '打开主对话' : '开始团队协作'}
        </button>
      </>}
    </div>
  )
}

function TaskList({ view, tasks }: { view: TeamViewProps; tasks: NativeTask[] }) {
  const byId = new Map(view.tasks.map(task => [task.id, task]))
  const people = new Map(Object.values(view.boundMembers ?? {}).map(member => [member.id, memberLabel(member)]))
  if (!tasks.length) return <p className="no996-s3-emptyText">
    {view.projectionLoading ? '正在读取任务…' : view.projectionError ? '暂时无法读取任务。' : view.projectionEnabled ? '暂无共享任务。' : '团队协作未开启。'}
  </p>
  return (
    <ul className="no996-s3-group__tasks">
      {tasks.map(task => (
        <li key={task.id} className="no996-s3-handoff" data-stage3-task-id={task.id} data-stage3-task-status={task.status}>
          <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>{STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}</span>
          <div className="no996-s3-handoff__body">
            <strong>{task.subject || task.id}</strong>
            <p className="no996-s3-handoff__meta">
              {task.ownerId ? people.get(task.ownerId) || task.ownerName || '已认领' : '未认领'}
              {typeof task.revision === 'number' && ` · 版本 ${task.revision}`}
            </p>
            {task.blockedBy?.length ? <p>前置任务：{task.blockedBy.map(id => byId.get(id)?.subject || id).join('、')}</p> : null}
            {task.description && <p>{task.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** The shared board never copies messages, attachments or approval state. */
export function GroupWork(view: GroupWorkProps) {
  const { roles, selectedRole, selectedMember, tasks, boundMembers = {} } = view
  const [filterRoot, setFilterRoot] = useState('')
  const filtered = !!selectedMember && !!filterRoot && filterRoot === view.boundSessionId
  return (
    <section className="no996-s3-groupView" data-stage3-group="" aria-label="工作群">
      {!roles.length ? <EmptyTeam view={view} /> : (
        <div className="no996-s3-group">
          <div className="no996-s3-group__members" role="group" aria-label="当前团队成员">
            <div className="no996-s3-group__membersHead"><strong>成员 · {roles.length}</strong></div>
            {roles.map(role => {
              const member = boundMembers[role.id]
              const selected = role.id === selectedRole?.id
              return (
                <button key={role.id} type="button" className={`no996-s3-memberChip${selected ? ' is-selected' : ''}`}
                  data-stage3-group-member={role.id} aria-pressed={selected}
                  onClick={event => view.onSelectRole(role.id, event.currentTarget)}>
                  <span className="no996-s3-node__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
                  <span className="no996-s3-memberChip__name">{role.name}</span>
                  <small className="no996-s3-memberChip__state">{member && memberLabel(member)} · {ownedBy(tasks, member).length} 项任务</small>
                </button>
              )
            })}
          </div>
          <div className="no996-s3-group__feed">
            {selectedRole && <div className="no996-s3-group__bar">
              <div className="no996-s3-group__recipient">
                <span className="no996-s3-recipient" data-stage3-recipient={selectedRole.id}>{selectedRole.name}</span>
                <span className="no996-s3-group__sub">{selectedRole.duty}</span>
              </div>
              <div className="no996-s3-group__actions"><MemberActions view={view} role={selectedRole} /></div>
            </div>}
            <div className="no996-s3-group__tabs" role="group" aria-label="任务范围">
              <button type="button" aria-pressed={!filtered} className={`no996-s3-group__tab${!filtered ? ' is-active' : ''}`}
                onClick={() => setFilterRoot('')}>全部任务</button>
              <button type="button" aria-pressed={filtered} disabled={!selectedMember} className={`no996-s3-group__tab${filtered ? ' is-active' : ''}`}
                onClick={() => setFilterRoot(view.boundSessionId)}>当前成员</button>
              <span className="no996-s3-group__tabSpacer" />
              <button type="button" className="no996-s3__link" data-stage3-group-review=""
                onClick={() => selectedMember?.mode === 'continuable' ? view.onOpenMember(selectedMember.id) : view.onOpenConversation}>
                {selectedMember?.mode === 'continuable' ? '查看成员成果' : '查看主对话'}</button>
            </div>
            <div className="no996-s3-group__activity" data-stage3-group-activity="" role="region" aria-label="共享任务">
              {view.projectionError && <button type="button" className="no996-s3__link" onClick={view.onRefreshProjection}>重试读取</button>}
              <TaskList view={view} tasks={filtered ? ownedBy(tasks, selectedMember) : tasks} />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export function TeamWork(view: TeamWorkProps) {
  const { template, roles, boundMembers = {}, tasks, selectedRoleId } = view
  const [expandedId, setExpandedId] = useState<string | null>(null)
  return (
    <section className="no996-s3-teamView" data-stage3-team-view="" aria-label="我的团队">
      <div className="no996-s3-team__head">
        <div className="no996-s3-team__titleBlock">
          <h2>我的团队</h2>
          {template?.tagline && <p>{template.tagline}</p>}
        </div>
        <div className="no996-s3-team__headActions">
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-team-switch=""
            onClick={event => view.onOpenArchitectures(event.currentTarget)}>工作群设置</button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-team-refresh=""
            disabled={view.projectionLoading} onClick={view.onRefreshProjection}>{view.projectionLoading ? '刷新中…' : '刷新任务'}</button>
        </div>
      </div>
      {!roles.length ? <EmptyTeam view={view} /> : (
        <div className="no996-s3-team__list" role="list">
          {roles.map(role => {
            const member = boundMembers[role.id]
            if (!member) return null
            const owned = ownedBy(tasks, member)
            const expanded = expandedId === member.id
            return (
              <article key={member.id} role="listitem" data-stage3-team-role={role.id}
                className={`no996-s3-teamRole${expanded ? ' is-expanded' : ''}${role.id === selectedRoleId ? ' is-selected' : ''}`}>
                <button type="button" className="no996-s3-teamRole__head" aria-expanded={expanded}
                  onClick={event => { view.onSelectRole(role.id, event.currentTarget); setExpandedId(expanded ? null : member.id) }}>
                  <span className="no996-s3-teamRole__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
                  <span className="no996-s3-teamRole__main">
                    <span className="no996-s3-teamRole__nameRow">
                      <strong>{role.name}</strong>
                      <em className="no996-s3-teamRole__bind is-bound">{memberLabel(member)}</em>
                    </span>
                    <span className="no996-s3-teamRole__duty">{role.duty}</span>
                  </span>
                  <span className="no996-s3-teamRole__side">
                    <span className="no996-s3-teamRole__taskCount">{owned.length} 项任务</span>
                    <span className="no996-s3-teamRole__chevron" aria-hidden="true">{expanded ? '收起' : '展开'}</span>
                  </span>
                </button>
                {expanded && <div className="no996-s3-teamRole__body">
                  {role.brief && <p>{role.brief}</p>}
                  <TaskList view={view} tasks={owned} />
                  <div className="no996-s3-teamRole__actions"><MemberActions view={view} role={role} /></div>
                </div>}
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
