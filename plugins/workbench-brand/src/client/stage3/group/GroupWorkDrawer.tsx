import type { NativeMember, NativeTask } from '../api.ts'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { TaskList } from './TaskList.tsx'

export interface GroupWorkDrawerProps {
  readonly tasks: readonly NativeTask[]
  readonly lookupTasks: readonly NativeTask[]
  readonly boundMembers: Record<string, NativeMember>
  readonly projectionLoading: boolean
  readonly projectionError: string | null
  readonly projectionEnabled: boolean
  readonly onRefreshProjection: () => void
}

export function GroupWorkDrawer({
  tasks,
  lookupTasks,
  boundMembers,
  projectionLoading,
  projectionError,
  projectionEnabled,
  onRefreshProjection,
}: GroupWorkDrawerProps) {
  return (
    <aside className="no996-s3-wx__drawer" aria-label="共享任务看板">
      <div className="no996-s3-wx__drawerHead">
        <strong>共享任务 · {tasks.length}</strong>
        <Pressable className="no996-s3__link" disabled={projectionLoading} onClick={onRefreshProjection}>
          {projectionLoading ? '刷新中…' : '刷新'}
        </Pressable>
      </div>
      <div className="no996-s3-wx__drawerBody">
        <TaskList
          tasks={tasks}
          lookupTasks={lookupTasks}
          boundMembers={boundMembers}
          projectionLoading={projectionLoading}
          projectionError={projectionError}
          projectionEnabled={projectionEnabled}
        />
      </div>
    </aside>
  )
}
