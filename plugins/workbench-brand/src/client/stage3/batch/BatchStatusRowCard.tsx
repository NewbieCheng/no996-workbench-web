import { Check, ExternalLink, LoaderCircle } from 'lucide-react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import type { BatchStatusRow } from '../studioBatchApi.ts'
import { pageName } from './model.ts'
import { BTN, MUTED, PILL, PRIMARY } from './styles.ts'

export interface BatchAdoptionState {
  readonly state: 'adopting' | 'ok' | 'error'
  readonly message: string
}

export interface BatchStatusRowCardProps {
  readonly row: BatchStatusRow
  readonly rootSessionId: string
  readonly runningSessionIds: readonly string[]
  readonly adoptState?: BatchAdoptionState
  readonly onOpenSession?: (rootSessionId: string, memberId?: string) => void
  readonly onAdoptRow: (row: BatchStatusRow) => void
}

export function BatchStatusRowCard({
  row,
  rootSessionId,
  runningSessionIds,
  adoptState,
  onOpenSession,
  onAdoptRow,
}: BatchStatusRowCardProps) {
  const isModelRunning = Boolean(row.memberId && runningSessionIds.includes(row.memberId))
  const tone = row.status === 'candidate' ? '#14603f' : row.status === 'failed' ? '#9c2f1c' : isModelRunning ? '#c2410c' : '#8a5a00'
  const background = row.status === 'candidate' ? '#e9f8f0' : row.status === 'failed' ? '#fff1ef' : isModelRunning ? '#ffedd5' : '#fff7e6'
  const statusBadgeLabel = isModelRunning
    ? '模型运行中'
    : row.status === 'candidate'
      ? '候选 · 已校验'
      : row.status === 'failed'
        ? '失败 · 未生成候选'
        : row.runtimeState === 'task_active' || row.status === 'in_progress'
          ? '任务进行中'
          : '待办'
  return (
    <article data-batch-row-status={row.rowId} data-batch-row-state={row.status} data-batch-row-runtime={isModelRunning ? 'model_running' : (row.runtimeState ?? row.status)} style={{ border: '1px solid var(--s3-border)', borderRadius: 12, padding: 10, display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
        <strong style={{ fontSize: 13 }}>{row.label} <span style={MUTED}>（{row.rowId} · {row.actionId}）</span></strong>
        <span style={{ ...PILL, color: tone, borderColor: tone, background }} data-batch-row-status-label="">
          {statusBadgeLabel}
        </span>
        <span style={PILL}>Skill {row.skill.name} v{row.skill.version}</span>
        <span style={PILL}>预设 {row.presetId}</span>
        <span style={PILL}>目标页 {pageName(row.pageId)}</span>
      </div>
      <div style={{ ...MUTED, display: 'flex', flexWrap: 'wrap', gap: 9 }}>
        <span>成员 {row.memberName ?? '—'} · {row.memberId ?? '尚未创建'}</span>
        <span>任务 {row.taskId ?? '尚未创建'}{row.task ? ` · ${row.task.status}` : ''}</span>
        {row.dependsOn.length ? <span>依赖 {row.dependsOn.join('、')}</span> : null}
      </div>
      {row.error ? (
        <div role="alert" data-batch-row-error={row.rowId} style={{ padding: '7px 9px', borderRadius: 9, border: '1px solid #f0bfb5', background: '#fff1ef', color: '#9c2f1c', fontSize: 12.5 }}>
          {row.error.message}（{row.error.code}）
        </div>
      ) : null}
      {row.status !== 'candidate' && !row.error ? (
        <div style={MUTED}>{row.task && row.task.status === 'completed' ? '官方任务已完成，等待子成员最终答复与证据校验。' : row.task && row.task.blockedBy?.length && row.task.status === 'pending' ? '等待上游任务通过官方交接解锁。' : '官方任务仍在执行；面板只读刷新，不会催促或重复派工。'}</div>
      ) : null}
      {row.candidate && row.evidence ? (
        <>
          <div data-batch-candidate={row.rowId} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {row.candidate.items.map((item, index) => (
              <pre key={index} style={{ margin: 0, padding: '8px 9px', borderRadius: 9, background: 'var(--s3-surface-2, #f7f8fa)', border: '1px solid var(--s3-border)', whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12.5, fontFamily: 'inherit', lineHeight: 1.6 }} data-batch-candidate-item={index}>{item.text}</pre>
            ))}
            <details data-batch-evidence={row.rowId}>
              <summary style={{ cursor: 'pointer', fontSize: 12.5, fontWeight: 600 }}>真实 Skill 调用与模型证据</summary>
              <div style={{ ...MUTED, marginTop: 6, lineHeight: 1.7 }}>
                <div>Skill {row.evidence.skill.name}@{row.evidence.skill.version} · {row.evidence.skill.contentHash.slice(0, 12)}… · 预设 {row.evidence.presetId}</div>
                <div>模型 {row.evidence.model.provider}/{row.evidence.model.model} · 工具 {row.evidence.invocation.mode} · 来源 {row.evidence.invocation.sourceKind} · seq {row.evidence.invocation.seq}</div>
                <div>会话 {row.evidence.sessionId} · 任务 {row.evidence.taskId} · 成员 {row.evidence.memberId}</div>
                <div>输入摘要 {row.evidence.inputDigest.slice(0, 16)}… · 输出摘要 {row.evidence.outputDigest.slice(0, 16)}… · 校验 {row.evidence.validation} / {row.evidence.adoption}</div>
              </div>
            </details>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Pressable style={BTN} data-batch-open-member={row.memberId ?? ''} disabled={!row.memberId} onClick={() => onOpenSession?.(rootSessionId, row.memberId ?? undefined)}>
                <ExternalLink size={13} /> 打开成员会话
              </Pressable>
              <Pressable style={PRIMARY} data-batch-adopt={row.rowId} disabled={adoptState?.state === 'adopting' || adoptState?.state === 'ok'} onClick={() => onAdoptRow(row)}>
                {adoptState?.state === 'adopting' ? <LoaderCircle size={13} /> : <Check size={13} />}
                {adoptState?.state === 'ok' ? '已采用' : `采用到${pageName(row.pageId)}`}
              </Pressable>
              {adoptState?.message ? (
                <span role={adoptState.state === 'error' ? 'alert' : 'status'} data-batch-adoption={row.rowId} data-batch-adoption-state={adoptState.state} style={{ fontSize: 12, color: adoptState.state === 'error' ? '#9c2f1c' : '#14603f' }}>
                  {adoptState.message}
                </span>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        row.memberId ? (
          <div>
            <Pressable style={BTN} data-batch-open-member={row.memberId} onClick={() => onOpenSession?.(rootSessionId, row.memberId ?? undefined)}>
              <ExternalLink size={13} /> 打开成员会话
            </Pressable>
          </div>
        ) : null
      )}
    </article>
  )
}
