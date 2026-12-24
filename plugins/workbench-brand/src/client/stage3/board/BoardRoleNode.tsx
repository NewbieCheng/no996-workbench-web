import type { CSSProperties, MouseEvent as ReactMouseEvent } from 'react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { NativeMember, Stage3Role } from '../api.ts'
import { shortDuty } from '../boardEntries.ts'
import type { RuntimeStatusMeta } from '../runtimeStatus.ts'
import { NodeIcon } from './icons.tsx'
import type { NodeEntry } from './model.ts'

export interface BoardRoleNodeProps {
  readonly role: Stage3Role
  readonly rect: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
  readonly columnIndex: number
  readonly selected: boolean
  readonly member?: NativeMember
  readonly entries: readonly NodeEntry[]
  readonly runtime: RuntimeStatusMeta
  readonly working: boolean
  readonly activeTasks: number
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onActivateRole?: (roleId: string) => void
  readonly onOpenMember: (memberId: string) => void
  readonly onOpenConversation: () => void
  readonly onOpenTeam: (roleId: string) => void
  readonly onOpenPage: (pageId: string, roleId: string) => void
}

export function BoardRoleNode({
  role,
  rect,
  columnIndex,
  selected,
  member,
  entries,
  runtime,
  working,
  activeTasks,
  onSelectRole,
  onActivateRole,
  onOpenMember,
  onOpenConversation,
  onOpenTeam,
  onOpenPage,
}: BoardRoleNodeProps) {
  const style: CSSProperties = { left: rect.x, top: rect.y, width: rect.w, height: rect.h }
  return (
    <div
      className="no996-s3-plane__slot"
      style={style}
      data-stage3-role-node={role.id}
      data-stage3-selected={selected ? 'true' : 'false'}
      data-stage3-node-column={columnIndex}
      data-stage3-member={member?.id ?? ''}
      data-stage3-runtime-state={runtime.kind}
      data-stage3-working={working ? 'true' : undefined}
    >
      <div
        className={`no996-s3-node${selected ? ' is-selected' : ''}${member ? ' has-member' : ''}`}
        title={`${role.name} · ${runtime.label}${member ? ` · 已绑定成员 ${member.label || member.name || ''}` : ''} · 双击直接对话`}
      >
        {runtime.isModelRunning && (
          <svg className="no996-s3-node__flow" aria-hidden="true" focusable="false">
            <rect x="1" y="1" width={rect.w - 2} height={rect.h - 2} rx="12" pathLength="100" />
          </svg>
        )}
        <Pressable
          className="no996-s3-node__main"
          onClick={(event) => onSelectRole(role.id, event.currentTarget)}
          onDoubleClick={(event) => {
            event.stopPropagation()
            onActivateRole?.(role.id)
          }}
          aria-pressed={selected}
          aria-label={`选择岗位 ${role.name}${member ? `，已绑定成员 ${member.label || member.name || ''}` : '，尚未绑定成员'}，双击直接对话`}
          data-stage3-node-select={role.id}
        >
          <span className="no996-s3-node__icon" aria-hidden="true"><NodeIcon role={role} /></span>
          <span className="no996-s3-node__text">
            <span className="no996-s3-node__headline">
              <strong>{role.name}</strong>
              {member ? <em className="no996-s3-node__member">{member.label || member.name || '成员'}</em> : null}
              {activeTasks > 0 ? (
                <span className="no996-s3-node__work" title={`${activeTasks} 项进行中的任务`} aria-label={`${activeTasks} 项进行中的任务`}>
                  {activeTasks}
                </span>
              ) : null}
            </span>
            <small>{shortDuty(role)}</small>
          </span>
        </Pressable>
        {entries.length > 0 ? (
          <div className="no996-s3-node__entries" aria-label={`${role.name}相关入口`}>
            {entries.map((entry) => {
              const common = {
                key: entry.key,
                type: 'button' as const,
                className: 'no996-s3-node__entry',
                'data-stage3-node-entry': entry.kind,
                'data-stage3-page-entry': entry.pageId,
                onClick: (event: ReactMouseEvent<HTMLButtonElement>) => {
                  event.stopPropagation()
                  if (entry.kind === 'page' && entry.pageId) onOpenPage(entry.pageId, role.id)
                  else if (entry.kind === 'member' && entry.memberId) onOpenMember(entry.memberId)
                  else if (entry.kind === 'conversation') onOpenConversation()
                  else if (entry.kind === 'team') onOpenTeam(role.id)
                },
              }
              return <Pressable {...common}>{entry.label}</Pressable>
            })}
          </div>
        ) : null}
      </div>
    </div>
  )
}
