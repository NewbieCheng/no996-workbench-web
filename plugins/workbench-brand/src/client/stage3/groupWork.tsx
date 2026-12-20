import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type { NativeMember, NativeTask, Stage3Role, Stage3Template } from './api.ts'
import { CollaborationPanel } from './CollaborationPanel.tsx'
import { roleCategory } from './boardEntries.ts'

export interface GroupWorkProps {
  template: Stage3Template | null
  templates: Stage3Template[]
  roles: Stage3Role[]
  members: NativeMember[]
  boundMembers?: Record<string, NativeMember>
  tasks: NativeTask[]
  selectedRole: Stage3Role | null
  selectedMember?: NativeMember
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

const STATUS_LABEL: Record<string, string> = {
  pending: '待办',
  in_progress: '进行中',
  completed: '已完成',
  waiting: '待处理',
  blocked: '受阻',
}

function roleTasks(role: Stage3Role | null, member: NativeMember | undefined, tasks: NativeTask[]): NativeTask[] {
  if (!role) return []
  return tasks.filter((task) => {
    if (member && task.ownerId === member.id) return true
    const owner = task.ownerName
    return typeof owner === 'string' && owner.length > 0 && (owner === role.name || owner === member?.label || owner === member?.name)
  })
}

function ownerLabel(
  task: NativeTask,
  roles: Stage3Role[],
  members: NativeMember[],
  boundMembers: Record<string, NativeMember> = {},
): string {
  if (task.ownerName) return task.ownerName
  if (task.ownerId) {
    const member = members.find((item) => item.id === task.ownerId)
    if (member) return member.label || member.name || member.id
    const role = roles.find((item) => boundMembers[item.id]?.id === task.ownerId)
    if (role) return role.name
    return '已认领'
  }
  return '未认领'
}

/* -------------------------------------------------------------------------- */
/* 工作群                                                                      */
/* -------------------------------------------------------------------------- */

export function GroupWork({
  template,
  templates,
  roles,
  members,
  boundMembers = {},
  tasks,
  selectedRole,
  selectedMember,
  projectionEnabled,
  projectionLoading,
  projectionError,
  boundSessionId,
  onSelectRole,
  onOpenMember,
  onOpenConversation,
  onOpenDetail,
  onRefreshProjection,
}: GroupWorkProps) {
  const [tab, setTab] = useState<'activity' | 'review'>('activity')
  const taskSelectRef = useRef<HTMLDivElement>(null)
  const selectedId = selectedRole?.id ?? ''
  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])
  const selectedTasks = useMemo(() => roleTasks(selectedRole, selectedMember, tasks), [selectedRole, selectedMember, tasks])
  const memberLabel = selectedMember ? selectedMember.label || selectedMember.name || '该成员' : ''
  const canOpenMember = Boolean(selectedMember && !selectedRole?.lead)

  // If the selected role disappears after a template switch, keep the shared
  // state consistent by selecting the lead (handled upstream); here just keep
  // the panel usable with a clear empty state.
  const hasRoles = roles.length > 0

  return (
    <section className="no996-s3-groupView" data-stage3-group="" aria-label="工作群 · 真实任务动态与交付复核">
      <div className="no996-s3-group">
        <div className="no996-s3-group__members" role="group" aria-label="当前团队成员">
          <div className="no996-s3-group__membersHead">
            <span className="no996-s3__label">当前团队</span>
            <strong>{template?.name ?? '尚未选择团队'}</strong>
          </div>
          {hasRoles ? roles.map((role) => {
            const member = boundMembers[role.id]
            const selected = role.id === selectedId
            const owned = tasks.filter((task) => task.ownerId && member && task.ownerId === member.id).length
            return (
              <button
                key={role.id}
                type="button"
                className={`no996-s3-memberChip${selected ? ' is-selected' : ''}`}
                data-stage3-group-member={role.id}
                aria-pressed={selected}
                onClick={(event) => onSelectRole(role.id, event.currentTarget)}
              >
                <span className="no996-s3-node__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
                <span className="no996-s3-memberChip__name">{role.name}</span>
                <small className="no996-s3-memberChip__state">
                  {member ? (member.label || member.name || '已绑定成员') : '未绑定成员'}
                  {owned > 0 ? ` · ${owned} 项任务` : ''}
                </small>
              </button>
            )
          }) : (
            <p className="no996-s3-emptyText">当前团队还没有岗位。</p>
          )}
        </div>

        <div className="no996-s3-group__feed">
          <div className="no996-s3-group__bar">
            <div className="no996-s3-group__recipient">
              {selectedRole ? (
                <>
                  <span className="no996-s3-recipient" data-stage3-recipient={selectedRole.id}>
                    当前对接：{selectedRole.name}
                    {selectedMember
                      ? memberLabel && memberLabel !== selectedRole.name ? `（${memberLabel}）` : ''
                      : '（未绑定成员）'}
                  </span>
                  <span className="no996-s3-group__sub">
                    {selectedMember
                      ? '定向沟通进入该成员的官方原生对话；不伪造群聊。'
                      : '该岗位尚未绑定成员，可先进入官方对话准备任务或联系其他成员。'}
                  </span>
                </>
              ) : (
                <span className="no996-s3-group__sub">选择左侧岗位后查看对应任务动态与原生对话入口。</span>
              )}
            </div>
            <div className="no996-s3-group__actions">
              {selectedRole ? (
                <>
                  {canOpenMember && selectedMember ? (
                    <button
                      type="button"
                      className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small"
                      data-stage3-group-open-member={selectedMember.id}
                      onClick={() => onOpenMember(selectedMember.id)}
                    >
                      进入成员对话
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className={`no996-s3__btn no996-s3__btn--small${canOpenMember ? '' : ' no996-s3__btn--primary'}`}
                    data-stage3-group-open-main=""
                    onClick={onOpenConversation}
                  >
                    {selectedRole.lead || !selectedMember ? '进入主对话' : '打开主对话'}
                  </button>
                  <button
                    type="button"
                    className="no996-s3__btn no996-s3__btn--small"
                    data-stage3-group-open-detail={selectedRole.id}
                    onClick={(event) => onOpenDetail(selectedRole.id, event.currentTarget)}
                  >
                    详情与成员入口
                  </button>
                </>
              ) : null}
            </div>
          </div>

          <div className="no996-s3-group__tabs" role="tablist" aria-label="工作群内容">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'activity'}
              className={`no996-s3-group__tab${tab === 'activity' ? ' is-active' : ''}`}
              data-stage3-group-tab="activity"
              onClick={() => setTab('activity')}
            >
              任务动态
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'review'}
              className={`no996-s3-group__tab${tab === 'review' ? ' is-active' : ''}`}
              data-stage3-group-tab="review"
              onClick={() => setTab('review')}
            >
              交付复核
            </button>
            <span className="no996-s3-group__tabSpacer" />
            {projectionError ? (
              <button type="button" className="no996-s3__link" onClick={onRefreshProjection} data-stage3-group-retry="">
                重试读取
              </button>
            ) : null}
          </div>

          {tab === 'activity' ? (
            <div className="no996-s3-group__activity" data-stage3-group-activity="" role="tabpanel" aria-label="任务动态">
              {projectionEnabled && tasks.length > 0 ? (
                <ul className="no996-s3-group__tasks">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className="no996-s3-handoff"
                      data-stage3-handoff-task={task.id}
                      data-stage3-task-id={task.id}
                      data-stage3-task-status={task.status ?? ''}
                    >
                      <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>
                        {STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}
                      </span>
                      <div className="no996-s3-handoff__body">
                        <strong>{task.subject || task.id}</strong>
                        <p className="no996-s3-handoff__meta">
                          负责人：{ownerLabel(task, roles, members, boundMembers)}
                          {typeof task.revision === 'number' ? ` · 版本 ${task.revision}` : ''}
                        </p>
                        {task.description ? <p>{task.description}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : selectedTasks.length > 0 ? (
                <ul className="no996-s3-group__tasks">
                  {selectedTasks.map((task) => (
                    <li key={task.id} className="no996-s3-handoff" data-stage3-handoff-task={task.id} data-stage3-task-id={task.id}>
                      <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>
                        {STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}
                      </span>
                      <div className="no996-s3-handoff__body">
                        <strong>{task.subject || task.id}</strong>
                        <p className="no996-s3-handoff__meta">
                          负责人：{ownerLabel(task, roles, members, boundMembers)}
                          {typeof task.revision === 'number' ? ` · 版本 ${task.revision}` : ''}
                        </p>
                        {task.description ? <p>{task.description}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="no996-s3-empty" data-stage3-group-empty="">
                  <strong>
                    {projectionLoading
                      ? '正在读取团队动态…'
                      : projectionError
                        ? '团队动态读取失败'
                        : projectionEnabled
                          ? '还没有可显示的团队任务'
                          : boundSessionId
                            ? '当前主会话尚未开启团队协作'
                            : '尚未绑定主会话'}
                  </strong>
                  <p>
                    {projectionError
                      ? '请重试读取；页面不会伪造成员发言或任务进度。'
                      : projectionEnabled
                        ? '在官方对话中分解任务并分派后，真实任务与交接会显示在这里。'
                        : '打开 AI 对话，在官方主会话中开启团队并创建任务后，这里会显示真实动态。'}
                  </p>
                  <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={onOpenConversation}>
                    到 AI 对话下达指令
                  </button>
                </div>
              )}
              <p className="no996-s3-group__note">
                这里只显示真实任务与交接动态，成员发言与群消息请在官方原生对话中查看；不伪造群聊记录。
              </p>
            </div>
          ) : (
            <div className="no996-s3-group__review" data-stage3-group-review="" role="tabpanel" aria-label="交付复核">
              <CollaborationPanel
                template={template}
                templates={templates}
                roles={roles}
                members={members}
                tasks={tasks}
                projectionEnabled={projectionEnabled}
                boundSessionId={boundSessionId}
                selectedRole={selectedRole}
                selectedMember={selectedMember}
                refreshProjection={onRefreshProjection}
              />
            </div>
          )}
          <div ref={taskSelectRef} className="no996-s3-srOnly" aria-hidden="true" />
        </div>
      </div>
      <span className="no996-s3-srOnly" data-stage3-group-member-count={roles.length} />
    </section>
  )
}

/* -------------------------------------------------------------------------- */
/* 我的团队                                                                    */
/* -------------------------------------------------------------------------- */

export interface TeamWorkProps {
  template: Stage3Template | null
  roles: Stage3Role[]
  members: NativeMember[]
  boundMembers?: Record<string, NativeMember>
  tasks: NativeTask[]
  projectionEnabled: boolean
  projectionLoading: boolean
  projectionError: string | null
  boundSessionId: string
  selectedRoleId?: string
  unassignedMembers?: string[]
  onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  onOpenMember: (memberId: string) => void
  onOpenConversation: () => void
  onOpenDetail: (roleId: string, trigger?: HTMLElement | null) => void
  onOpenArchitectures: (trigger?: HTMLElement | null) => void
  onRefreshProjection: () => void
  onRetryLoad?: () => void
  loadError?: string | null
  closeButtonRef?: RefObject<HTMLButtonElement>
}

export function TeamWork({
  template,
  roles,
  members,
  boundMembers = {},
  tasks,
  projectionEnabled,
  projectionLoading,
  projectionError,
  boundSessionId,
  selectedRoleId,
  unassignedMembers = [],
  onSelectRole,
  onOpenMember,
  onOpenConversation,
  onOpenDetail,
  onOpenArchitectures,
  onRefreshProjection,
}: TeamWorkProps) {
  const [expandedRoleId, setExpandedRoleId] = useState<string | null>(null)
  const roleRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    setExpandedRoleId(null)
  }, [template?.id])

  const roleList = useMemo(() => roles.map((role) => {
    const member = boundMembers[role.id]
    return { role, member, owned: roleTasks(role, member, tasks) }
  }), [roles, boundMembers, tasks])

  return (
    <section className="no996-s3-teamView" data-stage3-team-view="" aria-label="我的团队">
      <div className="no996-s3-team__head">
        <div className="no996-s3-team__titleBlock">
          <h2>{template?.name ?? '我的团队'}</h2>
          {template?.tagline ? <p>{template.tagline}</p> : null}
        </div>
        <div className="no996-s3-team__headActions">
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--small"
            data-stage3-team-switch=""
            onClick={(event) => onOpenArchitectures(event.currentTarget)}
          >
            切换架构
          </button>
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--small"
            data-stage3-team-refresh=""
            disabled={projectionLoading}
            onClick={onRefreshProjection}
          >
            {projectionLoading ? '刷新中…' : '刷新任务'}
          </button>
        </div>
      </div>

      {projectionError ? (
        <div className="no996-s3-inlineAlert" role="alert" data-stage3-team-error="">
          <span>任务读取失败：{projectionError}</span>
          <button type="button" className="no996-s3__link" onClick={onRefreshProjection}>重试</button>
        </div>
      ) : null}

      {roleList.length === 0 ? (
        <div className="no996-s3-empty" data-stage3-team-empty="">
          <strong>还没有可管理的岗位</strong>
          <p>选择一套团队架构后，这里会显示岗位职责、绑定成员与真实任务。</p>
          <button type="button" className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small" onClick={(event) => onOpenArchitectures(event.currentTarget)}>
            选择团队架构
          </button>
        </div>
      ) : (
        <div className="no996-s3-team__list" role="list">
          {roleList.map(({ role, member, owned }) => {
            const expanded = expandedRoleId === role.id
            const selected = role.id === selectedRoleId
            const memberLabel = member ? member.label || member.name || '已绑定成员' : ''
            const memberId = member?.id
            const detailsId = `no996-team-role-${role.id}`
            const inputs = Array.isArray(role.inputs) ? role.inputs : []
            const outputs = Array.isArray(role.outputs) ? role.outputs : []
            const tools = Array.isArray(role.tools) ? role.tools : []
            const acceptance = Array.isArray(role.acceptance) ? role.acceptance : []
            return (
              <article
                key={role.id}
                className={`no996-s3-teamRole${expanded ? ' is-expanded' : ''}${selected ? ' is-selected' : ''}`}
                data-stage3-team-role={role.id}
                data-stage3-team-role-bound={member ? 'true' : 'false'}
                role="listitem"
              >
                <button
                  type="button"
                  ref={(element) => { roleRefs.current[role.id] = element }}
                  className="no996-s3-teamRole__head"
                  aria-expanded={expanded}
                  aria-controls={detailsId}
                  onClick={(event) => {
                    onSelectRole(role.id, event.currentTarget)
                    setExpandedRoleId((current) => (current === role.id ? null : role.id))
                  }}
                >
                  <span className="no996-s3-teamRole__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
                  <span className="no996-s3-teamRole__main">
                    <span className="no996-s3-teamRole__nameRow">
                      <strong>{role.name}</strong>
                      {role.lead ? <em className="no996-s3-tag">负责人</em> : null}
                      {role.reviewer ? <em className="no996-s3-tag no996-s3-tag--review">独立审核</em> : null}
                      <em className={`no996-s3-teamRole__bind${member ? ' is-bound' : ''}`}>
                        {member ? `已绑定 · ${memberLabel}` : '未绑定成员'}
                      </em>
                    </span>
                    <span className="no996-s3-teamRole__duty">{role.duty ?? role.brief ?? '职责待补充'}</span>
                  </span>
                  <span className="no996-s3-teamRole__side">
                    {owned.length > 0 ? <span className="no996-s3-teamRole__taskCount">{owned.length} 项任务</span> : null}
                    <span className="no996-s3-teamRole__chevron" aria-hidden="true">{expanded ? '收起' : '展开'}</span>
                  </span>
                </button>

                {expanded ? (
                  <div className="no996-s3-teamRole__body" id={detailsId}>
                    <div className="no996-s3-teamRole__section">
                      <h3>职责与交付</h3>
                      <p>{role.brief ?? role.duty ?? '职责待补充'}</p>
                    </div>
                    <div className="no996-s3-teamRole__grid">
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
                    <div className="no996-s3-teamRole__section">
                      <h3>真实任务与版本</h3>
                      {owned.length > 0 ? (
                        <ul className="no996-s3-teamRole__tasks">
                          {owned.map((task) => (
                            <li key={task.id} data-stage3-team-task={task.id}>
                              <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>
                                {STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}
                              </span>
                              <span className="no996-s3-teamRole__taskTitle">{task.subject || task.id}</span>
                              <span className="no996-s3-teamRole__taskMeta">
                                {ownerLabel(task, roles, members, boundMembers)}
                                {typeof task.revision === 'number' ? ` · 版本 ${task.revision}` : ''}
                              </span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="no996-s3-emptyText">
                          {!boundSessionId
                            ? '尚未绑定主会话，暂时无法读取任务。'
                            : projectionLoading
                              ? '正在读取任务…'
                              : !projectionEnabled
                                ? '当前主会话尚未开启团队协作，暂无真实任务。'
                                : '该岗位目前没有关联任务。'}
                        </p>
                      )}
                    </div>
                    <div className="no996-s3-teamRole__actions">
                      {role.lead || !memberId ? (
                        <button
                          type="button"
                          className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small"
                          data-stage3-team-open-main=""
                          onClick={onOpenConversation}
                        >
                          到 AI 对话准备指令
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="no996-s3__btn no996-s3__btn--primary no996-s3__btn--small"
                          data-stage3-team-open-member={memberId}
                          onClick={() => onOpenMember(memberId)}
                        >
                          进入 {memberLabel} 的原生对话
                        </button>
                      )}
                      <button
                        type="button"
                        className="no996-s3__btn no996-s3__btn--small"
                        data-stage3-team-open-detail={role.id}
                        onClick={(event) => onOpenDetail(role.id, event.currentTarget)}
                      >
                        详情与定向沟通
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            )
          })}
        </div>
      )}

      {projectionEnabled && tasks.length === 0 ? (
        <p className="no996-s3-team__foot">
          当前共享任务板还没有任务；在官方 AI 对话中分解并分派任务后，这里会显示真实版本与状态。
        </p>
      ) : null}
      {unassignedMembers.length > 0 ? (
        <p className="no996-s3-team__foot" data-stage3-unassigned-members={unassignedMembers.length}>
          尚未对应到当前岗位的成员：{unassignedMembers.join('、')}。可在官方对话中为其分派任务或等待身份绑定。
        </p>
      ) : null}
      {boundSessionId ? null : (
        <p className="no996-s3-team__foot">尚未绑定主会话；岗位职责可预览，真实成员与任务会在绑定后显示。</p>
      )}
      <span className="no996-s3-srOnly" data-stage3-team-mode={roleCategory(roles[0] ?? ({} as Stage3Role))} />
    </section>
  )
}
