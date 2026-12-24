import { PanelRightOpen, Sparkles } from 'lucide-react'
import { Button, Chip, Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { KpiDisplayState } from '../PanoramaKpiGrid.tsx'
import type { IntelDisplayState } from '../PanoramaIntelligenceStrip.tsx'

export interface PanoramaMiniBarProps {
  readonly show: boolean
  readonly kpiMode: KpiDisplayState
  readonly intelMode: IntelDisplayState
  readonly hasTelemetry: boolean
  readonly hasFinalReport: boolean
  readonly pendingReviews: number
  readonly railOpen: boolean
  readonly onShowKpi: () => void
  readonly onShowIntel: () => void
  readonly onOpenReport: () => void
  readonly onShowRail: () => void
}

export function PanoramaMiniBar({
  show,
  kpiMode,
  intelMode,
  hasTelemetry,
  hasFinalReport,
  pendingReviews,
  railOpen,
  onShowKpi,
  onShowIntel,
  onOpenReport,
  onShowRail,
}: PanoramaMiniBarProps) {
  if (!show) return null
  return (
    <div className="no996-pano__miniBar">
      {kpiMode === 'hidden' ? (
        <Pressable className="no996-pano__dotPill" onClick={onShowKpi}>
          <span className="no996-pano__statusDot" style={{ '--dot-color': 'var(--s3-ink-2)' } as any} />
          显示指标
        </Pressable>
      ) : null}
      {intelMode === 'hidden' && hasTelemetry ? (
        <Pressable className="no996-pano__dotPill" onClick={onShowIntel}>
          <span className="no996-pano__statusDot" style={{ '--dot-color': 'var(--pano-teal)' } as any} />
          记忆/知识
        </Pressable>
      ) : null}
      {hasFinalReport ? (
        <Button variant="primary" size="sm" className="pano-btn--xs" onClick={onOpenReport}>
          <Sparkles size={12} />
          成果汇报
        </Button>
      ) : null}
      {!railOpen ? (
        <Button variant="outline" size="sm" className="pano-btn--xs pano-btn--glass" onClick={onShowRail}>
          <PanelRightOpen size={12} />
          审阅与日志
          {pendingReviews > 0 ? <Chip tone="warn">{pendingReviews}</Chip> : null}
        </Button>
      ) : null}
    </div>
  )
}
