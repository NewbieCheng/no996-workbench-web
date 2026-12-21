import { Activity, BookOpen, Building2, ChevronDown, ChevronUp, Database, Eye, X } from 'lucide-react'
import { GlassPanel, KitButton } from '../../design-kit/index.ts'
import type { OrchestrationKpi, WorkspaceTelemetrySnapshot } from '../orchestration/types.ts'

export type KpiDisplayState = 'expanded' | 'dots' | 'hidden'

export interface PanoramaKpiGridProps {
  readonly kpi: OrchestrationKpi
  readonly telemetry?: WorkspaceTelemetrySnapshot
  readonly displayState: KpiDisplayState
  readonly onChangeDisplayState: (next: KpiDisplayState) => void
  readonly onOpenTeam?: () => void
  readonly onOpenAssets: () => void
  readonly onFocusReviews: () => void
  readonly onFocusRunning: () => void
  readonly onOpenSources: () => void
}

export function PanoramaKpiGrid({
  kpi,
  telemetry,
  displayState,
  onChangeDisplayState,
  onOpenTeam,
  onOpenAssets,
  onFocusReviews,
  onFocusRunning,
  onOpenSources,
}: PanoramaKpiGridProps) {
  if (displayState === 'hidden') return null

  const memConnected = telemetry?.memory.state === 'connected'
  const kbConnected = telemetry?.knowledge.state === 'connected'
  const assetHint = telemetry
    ? kbConnected && memConnected
      ? `知识 ${telemetry.knowledge.documentCount} · 记忆 ${telemetry.memory.documentCount}`
      : kbConnected
        ? `知识 ${telemetry.knowledge.documentCount}`
        : memConnected
          ? `记忆 ${telemetry.memory.documentCount}`
          : '未连接'
    : '受控索引'

  const items = [
    {
      key: 'depts',
      label: '协作部门',
      value: String(kpi.departmentsCount),
      unit: '个',
      hint: `${kpi.rolesCount} 岗位`,
      dotColor: 'var(--s3-ink-2)',
      icon: Building2,
      pulse: false,
      onClick: onOpenTeam,
    },
    {
      key: 'assets',
      label: '知识与记忆',
      value: String(kpi.knowledgeAssets),
      unit: '项',
      hint: assetHint,
      dotColor: 'var(--pano-teal)',
      icon: BookOpen,
      pulse: false,
      onClick: onOpenAssets,
    },
    {
      key: 'reviews',
      label: '待审阅',
      value: String(kpi.pendingReviews),
      unit: '项',
      hint: kpi.pendingReviews > 0 ? '待拍板' : '已清空',
      dotColor: 'var(--pano-amber)',
      icon: Eye,
      pulse: kpi.pendingReviews > 0,
      onClick: onFocusReviews,
    },
    {
      key: 'running',
      label: '执行中',
      value: String(kpi.runningCount),
      unit: '项',
      hint: `完成 ${kpi.completedCount}`,
      dotColor: 'var(--s3-accent)',
      icon: Activity,
      pulse: kpi.runningCount > 0,
      onClick: onFocusRunning,
    },
    {
      key: 'sources',
      label: '资料连接',
      value: `${kpi.connectedSources}/${kpi.totalSources}`,
      unit: '',
      hint: '空间隔离',
      dotColor: 'var(--pano-emerald)',
      icon: Database,
      pulse: false,
      onClick: onOpenSources,
    },
  ] as const

  if (displayState === 'dots') {
    return (
      <div className="no996-pano__dotsBar" data-pano-kpi-mode="dots" role="region" aria-label="指标概览">
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            className="no996-pano__dotPill"
            onClick={item.onClick}
            title={`${item.label}：${item.value}${item.unit}（${item.hint}）`}
          >
            <span
              className={`no996-pano__statusDot${item.pulse ? ' is-pulse' : ''}`}
              style={{ '--dot-color': item.dotColor } as any}
              aria-hidden="true"
            />
            <span>{item.label}</span>
            <strong>{item.value}{item.unit}</strong>
          </button>
        ))}
        <KitButton variant="ghost" size="icon-sm" onClick={() => onChangeDisplayState('expanded')} title="展开卡片" aria-label="展开指标卡片">
          <ChevronDown size={13} />
        </KitButton>
        <KitButton variant="ghost" size="icon-sm" onClick={() => onChangeDisplayState('hidden')} title="隐藏" aria-label="隐藏指标栏">
          <X size={12} />
        </KitButton>
      </div>
    )
  }

  return (
    <div className="no996-pano__kpiWrap" data-pano-kpi-mode="expanded">
      <div className="no996-pano__kpiGrid" role="region" aria-label="核心运行指标">
        {items.map((item) => {
          const Icon = item.icon
          return (
            <GlassPanel key={item.key} className="is-interactive">
              <button type="button" className="no996-pano__kpiCard" onClick={item.onClick}>
                <span className="no996-pano__kpiIcon" aria-hidden="true">
                  <Icon size={15} strokeWidth={1.75} />
                </span>
                <span className="no996-pano__kpiBody">
                  <span className="no996-pano__kpiLabel">{item.label}</span>
                  <span className="no996-pano__kpiValue">
                    {item.value}
                    {item.unit ? <small>{item.unit}</small> : null}
                  </span>
                  <span className="no996-pano__kpiHint">{item.hint}</span>
                </span>
              </button>
            </GlassPanel>
          )
        })}
      </div>
      <div className="no996-pano__kpiCornerActions">
        <button
          type="button"
          className="no996-pano__collapseIconBtn"
          onClick={() => onChangeDisplayState('dots')}
          title="收起为圆点"
          aria-label="收起指标为圆点"
        >
          <ChevronUp size={13} />
        </button>
        <button
          type="button"
          className="no996-pano__collapseIconBtn"
          onClick={() => onChangeDisplayState('hidden')}
          title="隐藏指标栏"
          aria-label="隐藏指标栏"
        >
          <X size={12} />
        </button>
      </div>
    </div>
  )
}
