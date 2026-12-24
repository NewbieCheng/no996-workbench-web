import type { NativeMember, Stage3Role } from '../api.ts'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { resolveAgentEntry } from '../agentRouting.ts'

export interface MemberActionsProps {
  readonly role: Stage3Role
  /** True inside the work group (uses group data hooks), false inside TeamWork. */
  readonly group: boolean
  readonly roles: readonly Stage3Role[]
  readonly members: readonly NativeMember[]
  readonly boundMembers: Record<string, NativeMember>
  readonly boundSessionId: string
  readonly onOpenMember: (memberId: string) => void
  readonly onOpenDetail: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onOpenConversation: () => void
}

export function MemberActions({
  role,
  group,
  roles,
  members,
  boundMembers,
  boundSessionId,
  onOpenMember,
  onOpenDetail,
  onOpenConversation,
}: MemberActionsProps) {
  const member = boundMembers[role.id]
  const entry = resolveAgentEntry(role.id, roles, boundMembers, boundSessionId, {
    visibleMemberIds: members.map((item) => item.id),
  })
  const direct = Boolean(entry && !entry.isLead && entry.isContinuable && entry.sessionTarget)
  return <>
    {!role.lead && member && direct && (
      <Pressable className="no996-s3__btn no996-s3__btn--small"
        data-stage3-group-open-member={group ? member.id : undefined}
        data-stage3-team-open-member={group ? undefined : member.id}
        onClick={() => onOpenMember(member.id)}>成员对话</Pressable>
    )}
    {!role.lead && member && !direct && (
      <span className="no996-s3-tag" data-stage3-member-unavailable="" style={{ fontSize: 11, padding: '4px 8px' }}>
        {entry?.unavailableReason ?? '该成员不可续聊，请由主管处理'}
      </span>
    )}
    <Pressable className="no996-s3__btn no996-s3__btn--small"
      onClick={(event) => onOpenDetail(role.id, event.currentTarget)}>详情</Pressable>
    <Pressable className="no996-s3__btn no996-s3__btn--small no996-s3__btn--primary"
      data-stage3-group-open-main={group ? '' : undefined} data-stage3-team-open-main={group ? undefined : ''}
      onClick={onOpenConversation}>打开主对话</Pressable>
  </>
}
