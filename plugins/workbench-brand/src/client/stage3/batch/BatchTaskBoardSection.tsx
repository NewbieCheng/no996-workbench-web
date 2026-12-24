import { Users } from 'lucide-react'
import type { BatchStatus } from '../studioBatchApi.ts'
import { MUTED, PILL, SECTION } from './styles.ts'

export interface BatchTaskBoardSectionProps {
  readonly tasks: BatchStatus['root']['agentTeam']['tasks']
}

export function BatchTaskBoardSection({ tasks }: BatchTaskBoardSectionProps) {
  return (
    <section style={SECTION} data-batch-board="">
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, fontWeight: 700 }}><Users size={14} /> 官方共享任务板（只读投影）</div>
      {tasks.length === 0 ? <div style={MUTED}>官方任务板尚未出现任务；若回执不明，请刷新官方会话核对，不会自动重试。</div> : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {tasks.map((task) => (
          <div key={task.id} data-batch-task={task.id} data-batch-task-status={task.status} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '7px 9px', border: '1px solid var(--s3-border)', borderRadius: 9, fontSize: 12.5 }}>
            <strong>{task.subject}</strong>
            <span style={PILL}>{task.status}</span>
            <span style={MUTED}>任务 {task.id}</span>
            <span style={MUTED}>负责人 {task.ownerId ?? '待认领'}</span>
            {task.blockedBy.length ? <span style={MUTED}>依赖 {task.blockedBy.join('、')}</span> : null}
          </div>
        ))}
      </div>
    </section>
  )
}
