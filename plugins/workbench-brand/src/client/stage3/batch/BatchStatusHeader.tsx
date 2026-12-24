import { ExternalLink, LoaderCircle, Plus, RefreshCw } from 'lucide-react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { BatchStatus } from '../studioBatchApi.ts'
import { BTN, PILL, SECTION } from './styles.ts'

export interface BatchStatusHeaderProps {
  readonly status: BatchStatus | null
  readonly statusLoading: boolean
  readonly statusError: string
  readonly savedMutationId: string
  readonly onRefresh: () => void
  readonly onOpenRoot: (rootSessionId: string) => void
  readonly onNewPlan: () => void
}

export function BatchStatusHeader({
  status,
  statusLoading,
  statusError,
  savedMutationId,
  onRefresh,
  onOpenRoot,
  onNewPlan,
}: BatchStatusHeaderProps) {
  const pendingCount = status?.rows.filter((row) => row.status === 'pending' || row.status === 'in_progress').length ?? 0
  const summaryTone = status?.receipt.status === 'ambiguous' ? '#9c2f1c' : 'var(--s3-ink)'
  return (
    <div style={{ ...SECTION, gap: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <strong style={{ fontSize: 13.5 }}>
          {status ? `批次 ${status.receipt.clientMutationId.slice(0, 8)}…` : `批次 ${savedMutationId.slice(0, 8)}…`}
        </strong>
        {status ? <span style={{ ...PILL, color: summaryTone, borderColor: summaryTone }}>{status.receipt.status === 'accepted' ? '已受理，读取官方进度' : status.receipt.status === 'ambiguous' ? '回执不明 · 不自动重发' : '登记中'}</span> : null}
        {status ? <span style={{ ...PILL }}>主管根 {status.root.sessionId.slice(0, 14)}…</span> : null}
        {status ? <span style={{ ...PILL }}>官方任务 {status.root.agentTeam.tasks.length} · 成员 {status.root.subagentCatalog.length}</span> : null}
        {pendingCount > 0 ? <span style={{ ...PILL, gap: 4 }}><LoaderCircle size={12} /> 待完成 {pendingCount}</span> : null}
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <Pressable style={BTN} data-batch-refresh="" disabled={statusLoading} onClick={onRefresh}>
          <RefreshCw size={13} /> {statusLoading ? '只读刷新中…' : '只读刷新官方任务板'}
        </Pressable>
        {status ? (
          <Pressable style={BTN} data-batch-open-root="" onClick={() => onOpenRoot(status.root.sessionId)}>
            <ExternalLink size={13} /> 打开官方主管会话
          </Pressable>
        ) : null}
        <Pressable style={BTN} data-batch-new="" onClick={onNewPlan}>
          <Plus size={13} /> 新建另一批
        </Pressable>
      </div>
      {statusError ? <div role="alert" data-batch-status-error="" style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>读取官方任务板失败：{statusError}。请只读刷新，不会重新确认或派工。</div> : null}
    </div>
  )
}
