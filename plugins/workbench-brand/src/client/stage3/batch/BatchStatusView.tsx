import { LoaderCircle } from 'lucide-react'
import type { BatchStatus, BatchStatusRow } from '../studioBatchApi.ts'
import { BatchStatusHeader } from './BatchStatusHeader.tsx'
import { BatchStatusRowCard, type BatchAdoptionState } from './BatchStatusRowCard.tsx'
import { BatchTaskBoardSection } from './BatchTaskBoardSection.tsx'
import { MUTED } from './styles.ts'

export interface BatchStatusViewProps {
  readonly status: BatchStatus | null
  readonly statusLoading: boolean
  readonly statusError: string
  readonly savedMutationId: string
  readonly adoption: Record<string, BatchAdoptionState>
  readonly runningSessionIds: readonly string[]
  readonly onRefresh: () => void
  readonly onOpenRoot: (rootSessionId: string) => void
  readonly onNewPlan: () => void
  readonly onOpenSession?: (rootSessionId: string, memberId?: string) => void
  readonly onAdoptRow: (row: BatchStatusRow) => void
}

export function BatchStatusView({
  status,
  statusLoading,
  statusError,
  savedMutationId,
  adoption,
  runningSessionIds,
  onRefresh,
  onOpenRoot,
  onNewPlan,
  onOpenSession,
  onAdoptRow,
}: BatchStatusViewProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }} data-batch-status-view="">
      <BatchStatusHeader
        status={status}
        statusLoading={statusLoading}
        statusError={statusError}
        savedMutationId={savedMutationId}
        onRefresh={onRefresh}
        onOpenRoot={onOpenRoot}
        onNewPlan={onNewPlan}
      />

      {status ? (
        <>
          <BatchTaskBoardSection tasks={status.root.agentTeam.tasks} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {status.rows.map((row) => (
              <BatchStatusRowCard
                key={row.rowId}
                row={row}
                rootSessionId={status.root.sessionId}
                runningSessionIds={runningSessionIds}
                adoptState={adoption[row.rowId]}
                onOpenSession={onOpenSession}
                onAdoptRow={onAdoptRow}
              />
            ))}
          </div>
        </>
      ) : statusLoading ? (
        <div style={{ ...MUTED, display: 'flex', alignItems: 'center', gap: 6 }}><LoaderCircle size={14} /> 正在只读读取官方主管根、任务板与子成员证据…</div>
      ) : null}
    </div>
  )
}
