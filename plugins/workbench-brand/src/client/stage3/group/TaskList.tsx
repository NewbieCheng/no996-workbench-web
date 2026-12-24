import type { NativeMember, NativeTask } from '../api.ts'
import { STATUS_LABEL, memberLabel } from './model.ts'

export interface TaskListProps {
  readonly tasks: readonly NativeTask[]
  /** All tasks of the current team, used to resolve `blockedBy` subjects. */
  readonly lookupTasks: readonly NativeTask[]
  readonly boundMembers?: Record<string, NativeMember>
  readonly projectionLoading: boolean
  readonly projectionError: string | null
  readonly projectionEnabled: boolean
}

export function TaskList({
  tasks,
  lookupTasks,
  boundMembers,
  projectionLoading,
  projectionError,
  projectionEnabled,
}: TaskListProps) {
  const byId = new Map(lookupTasks.map((task) => [task.id, task]))
  const people = new Map(Object.values(boundMembers ?? {}).map((member) => [member.id, memberLabel(member)]))
  if (!tasks.length) return <p className="no996-s3-emptyText">
    {projectionLoading ? '正在读取任务…' : projectionError ? '暂时无法读取任务。' : projectionEnabled ? '暂无共享任务。' : '团队协作未开启。'}
  </p>
  return (
    <ul className="no996-s3-group__tasks">
      {tasks.map((task) => (
        <li key={task.id} className="no996-s3-handoff" data-stage3-task-id={task.id} data-stage3-task-status={task.status}>
          <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>{STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}</span>
          <div className="no996-s3-handoff__body">
            <strong>{task.subject || task.id}</strong>
            <p className="no996-s3-handoff__meta">
              {task.ownerId ? people.get(task.ownerId) || task.ownerName || '已认领' : '未认领'}
              {typeof task.revision === 'number' && ` · 版本 ${task.revision}`}
            </p>
            {task.blockedBy?.length ? <p>前置任务：{task.blockedBy.map((id) => byId.get(id)?.subject || id).join('、')}</p> : null}
            {task.description && <p>{task.description}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}
