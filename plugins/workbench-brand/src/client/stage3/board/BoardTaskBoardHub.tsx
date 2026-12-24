import type { NativeTask } from '../api.ts'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { Svg } from './icons.tsx'

export interface BoardTaskBoardHubProps {
  readonly hub: { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
  readonly tasks: readonly NativeTask[]
  readonly onOpenTaskBoard?: () => void
}

export function BoardTaskBoardHub({ hub, tasks, onOpenTaskBoard }: BoardTaskBoardHubProps) {
  const inProg = tasks.filter((t) => t.status === 'in_progress').length
  const doneCount = tasks.filter((t) => t.status === 'completed').length
  return (
    <div
      className="no996-s3-plane__slot no996-s3-plane__hubSlot"
      style={{ left: hub.x, top: hub.y, width: hub.w, height: hub.h }}
      data-stage3-task-board=""
    >
      <Pressable
        className="no996-s3-hub"
        onClick={() => onOpenTaskBoard?.()}
        title="点击查看共享任务板 / 工作群"
      >
        <span className="no996-s3-hub__icon" aria-hidden="true">
          <Svg size={16}>
            <rect x="4" y="4" width="16" height="16" rx="3" />
            <path d="M8 9h8M8 13h5M8 17h3" />
          </Svg>
        </span>
        <span className="no996-s3-hub__body">
          <strong>共享任务板</strong>
          <small>
            {tasks.length > 0
              ? `进行中 ${inProg} · 已完成 ${doneCount} · 共 ${tasks.length} 项`
              : '主会话派单 · 成员认领 · 汇总交付'}
          </small>
        </span>
      </Pressable>
    </div>
  )
}
