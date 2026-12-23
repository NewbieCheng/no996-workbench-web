import { KitButton } from '../../../design-kit/index.ts'
import { Dialog } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { OrchestrationFinalReport } from '../../orchestration/types.ts'

export interface PanoramaReportDialogProps {
  readonly open: boolean
  readonly report?: OrchestrationFinalReport
  readonly onClose: () => void
}

export function PanoramaReportDialog({ open, report, onClose }: PanoramaReportDialogProps) {
  return (
    <Dialog
      open={open && Boolean(report)}
      onClose={onClose}
      title={report?.headline ?? '成果汇报'}
      size="md"
      footer={<KitButton variant="primary" size="sm" onClick={onClose}>关闭</KitButton>}
    >
      {report ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
            {report.metrics.map((m) => (
              <div key={m.label} style={{ padding: 10, borderRadius: 11, border: '1px solid var(--wb-border)', background: 'var(--wb-surface-2)', textAlign: 'center' }}>
                <strong style={{ display: 'block', fontSize: 15 }}>{m.value}</strong>
                <span style={{ fontSize: 11, color: 'var(--wb-fg-2)' }}>{m.label}</span>
              </div>
            ))}
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
            {report.highlights.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </Dialog>
  )
}
