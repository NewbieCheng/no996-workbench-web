import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import type { BatchPreview } from '../studioBatchApi.ts'
import { MUTED, PILL, SECTION } from './styles.ts'

export interface BatchPreviewSectionProps {
  readonly preview: BatchPreview
  readonly draftsLength: number
}

export function BatchPreviewSection({ preview, draftsLength }: BatchPreviewSectionProps) {
  return (
    <section style={{ ...SECTION, borderColor: preview.valid ? '#7ccca2' : '#f0bfb5' }} data-batch-preview-result="" data-batch-preview-valid={preview.valid ? 'true' : 'false'}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <strong style={{ fontSize: 12.5, color: preview.valid ? '#14603f' : '#9c2f1c' }}>
          {preview.valid ? '预览通过：可以一次确认' : `预览有 ${preview.issues.length} 项缺口，暂不可确认`}
        </strong>
        <span style={{ ...PILL }}>合同 v{preview.contractVersion}</span>
        {preview.planDigest ? <span style={{ ...PILL }} data-batch-plan-digest={preview.planDigest}>计划摘要 {preview.planDigest.slice(0, 12)}…</span> : null}
        <span style={PILL}>主管根 {preview.lead.mode === 'existing' ? `现有 ${preview.lead.sessionId?.slice(0, 12) ?? ''}…` : '确认时新建官方空白根'}</span>
        {preview.lead.capacity ? <span style={PILL}>成员容量 需要 {preview.lead.capacity.required ?? draftsLength} / 可用 {preview.lead.capacity.available ?? '待确认'}</span> : null}
        {preview.lead.model ? <span style={PILL}>模型 {preview.lead.model.provider}/{preview.lead.model.model}</span> : null}
      </div>
      {preview.issues.length ? (
        <ul style={{ margin: 0, padding: '0 0 0 18px', color: '#9c2f1c', fontSize: 12.5 }}>
          {preview.issues.map((issue, index) => <li key={index}>{issue.rowId ? `[${issue.rowId}] ` : ''}{issue.message}（{issue.code}）</li>)}
        </ul>
      ) : (
        <div style={{ ...MUTED }}>预览不创建会话、任务或成员，也不调用模型。确认只在点击下方按钮后发生一次；受理回执不等于完成，结果需在官方任务板与校验证据出现后采用。</div>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 2 }}>
        {preview.rows.map((row) => (
          <div key={row.rowId} data-batch-preview-row={row.rowId} style={{ ...PILL, gap: 5, padding: '4px 8px', borderRadius: 8, fontWeight: 500 }}>
            <span style={{ fontWeight: 700 }}>{row.rowId}</span>
            <span>{row.skill?.name ?? row.actionId}@{row.skill?.version ?? '?'}</span>
            <span>→ {row.resolvedPresetId ?? '未路由'}</span>
            {row.valid ? <CheckCircle2 size={12} color="#14603f" /> : <AlertTriangle size={12} color="#9c2f1c" />}
          </div>
        ))}
      </div>
    </section>
  )
}
