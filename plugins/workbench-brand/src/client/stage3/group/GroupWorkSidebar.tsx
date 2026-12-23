import { Search, Users } from 'lucide-react'
import type { NativeMember, NativeTask, Stage3Role } from '../api.ts'
import { resolveAgentEntry } from '../agentRouting.ts'
import { ownedBy, type GroupRoutingOptions } from './model.ts'

export interface GroupWorkSidebarProps {
  readonly roles: readonly Stage3Role[]
  readonly filteredRoles: readonly Stage3Role[]
  readonly boundMembers: Record<string, NativeMember>
  readonly boundSessionId: string
  readonly routingOptions: GroupRoutingOptions
  readonly runningSessionIds: readonly string[]
  readonly tasks: readonly NativeTask[]
  readonly architectureName: string
  readonly activeGroupRoleId: string
  readonly activeContinuable: boolean
  readonly isGroupRunning: boolean
  readonly query: string
  readonly onQueryChange: (value: string) => void
  readonly onSelectGroupRole?: (roleId: string) => void
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
}

export function GroupWorkSidebar({
  roles,
  filteredRoles,
  boundMembers,
  boundSessionId,
  routingOptions,
  runningSessionIds,
  tasks,
  architectureName,
  activeGroupRoleId,
  activeContinuable,
  isGroupRunning,
  query,
  onQueryChange,
  onSelectGroupRole,
  onSelectRole,
}: GroupWorkSidebarProps) {
  return (
    <aside className="no996-s3-wx__aside" aria-label="群聊与成员列表">
      <div className="no996-s3-wx__search">
        <Search size={14} strokeWidth={1.8} className="no996-s3-wx__searchIcon" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.currentTarget.value)}
          placeholder="搜索成员或群聊…"
          aria-label="搜索成员或群聊"
        />
      </div>

      <div className="no996-s3-wx__list" role="list">
        <button
          type="button"
          role="listitem"
          className={`no996-s3-wx__row${!activeContinuable && !activeGroupRoleId ? ' is-active' : ''}`}
          onClick={() => onSelectGroupRole?.('')}
        >
          <span className="no996-s3-wx__avatar is-group" aria-hidden="true">
            <Users size={16} strokeWidth={1.9} />
            {isGroupRunning ? <span className="no996-s3-wx__dot" /> : null}
          </span>
          <span className="no996-s3-wx__rowBody">
            <span className="no996-s3-wx__rowTop">
              <strong>全员工作群</strong>
              <span className="no996-s3-wx__badge is-group">{roles.length || 1} 人</span>
            </span>
            <span className="no996-s3-wx__rowDesc">
              {isGroupRunning ? '主管协作处理中…' : `${architectureName} · ${tasks.length} 项任务`}
            </span>
          </span>
        </button>

        <div className="no996-s3-wx__sectionLabel">团队成员 · {filteredRoles.length}</div>

        {filteredRoles.map((role) => {
          const member = boundMembers[role.id]
          const entry = resolveAgentEntry(role.id, roles, boundMembers, boundSessionId, routingOptions)
          const isContinuable = Boolean(entry && !entry.isLead && entry.isContinuable && entry.sessionTarget)
          const isRunning = Boolean(member ? runningSessionIds.includes(member.id) : (role.lead && isGroupRunning))
          const taskCount = ownedBy(tasks, member).length
          const selected = activeGroupRoleId === role.id
          return (
            <button
              key={role.id}
              type="button"
              role="listitem"
              data-stage3-group-member={role.id}
              aria-pressed={selected}
              title={!role.lead && !isContinuable ? (entry?.unavailableReason ?? '该成员不可续聊，请由主管处理') : undefined}
              className={`no996-s3-wx__row${selected ? ' is-active' : ''}`}
              onClick={() => {
                onSelectRole(role.id)
                onSelectGroupRole?.(role.id)
              }}
            >
              <span className={`no996-s3-wx__avatar${role.lead ? ' is-lead' : ''}`} aria-hidden="true">
                {role.name.slice(0, 1)}
                {isRunning ? <span className="no996-s3-wx__dot" /> : null}
              </span>
              <span className="no996-s3-wx__rowBody">
                <span className="no996-s3-wx__rowTop">
                  <strong>{role.name}</strong>
                  <span className={`no996-s3-wx__badge${isContinuable ? ' is-direct' : ''}`}>
                    {role.lead ? '主管' : isContinuable ? '可直聊' : '由主管处理'}
                  </span>
                </span>
                <span className="no996-s3-wx__rowDesc">
                  {isRunning ? '正在执行…' : taskCount > 0 ? `${taskCount} 项任务 · ${role.duty}` : role.duty}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </aside>
  )
}
