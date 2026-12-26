import { useId } from 'react'
import { Download, Undo2 } from 'lucide-react'
import { Button } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { groupPlanByDate } from '../model.ts'
import type { MomentPlanItem } from '../options.ts'
import { DayPlanSection } from './DayPlanSection.tsx'
import { PlanComposer } from './PlanComposer.tsx'

export interface MomentsPlanPanelProps {
  readonly schedules: readonly MomentPlanItem[]
  readonly disabled: boolean
  readonly targetDisabled?: boolean
  readonly canUndo: boolean
  readonly undoLabel: string
  readonly defaultDate: string
  readonly onUndo: () => void
  readonly onDownload: () => void
  readonly onAddManual: (input: { readonly body: string; readonly date: string; readonly timeHint: string }) => void
  readonly onUpdateDate: (id: string, date: string) => void
  readonly onUpdateTimeHint: (id: string, timeHint: string) => void
  readonly onUpdateBody: (id: string, body: string) => void
  readonly onMove: (id: string, direction: -1 | 1) => void
  readonly onCopy: (item: MomentPlanItem) => void
  readonly onRemove: (id: string) => void
  readonly onTarget?: (
    schedule: MomentPlanItem,
    excerpt: string,
    mode: 'selection' | 'whole',
  ) => Promise<{ readonly ok: boolean; readonly message: string }>
}

/** Date-grouped publish plan with manual add, Markdown download and undo. */
export function MomentsPlanPanel({
  schedules,
  disabled,
  targetDisabled = false,
  canUndo,
  undoLabel,
  defaultDate,
  onUndo,
  onDownload,
  onAddManual,
  onUpdateDate,
  onUpdateTimeHint,
  onUpdateBody,
  onMove,
  onCopy,
  onRemove,
  onTarget,
}: MomentsPlanPanelProps) {
  const uid = useId()
  const days = groupPlanByDate(schedules)
  return (
    <section className="mm-scheduleBand" aria-labelledby={`${uid}-planTitle`} data-mm-plan-panel="">
      <header className="mm-secHead mm-scheduleBand__head">
        <div className="mm-secHead__copy">
          <h2 id={`${uid}-planTitle`} className="mm-secHead__title">发布计划</h2>
          <p className="mm-secHead__note">
            按日期分组；时间只是建议文本，发布由你手动完成，不会自动定时或发送。
          </p>
        </div>
        <div className="mm-scheduleBand__meta">
          <span className="mm-countTag">
            {schedules.length > 0 ? `${schedules.length} 条计划` : '计划为空'}
          </span>
          <span className="mm-stamp">手动发布，不会自动发送</span>
          <Button
            size="sm"
            disabled={schedules.length === 0}
            onClick={onDownload}
            icon={<Download size={12} aria-hidden="true" />}
          >
            下载 Markdown
          </Button>
          <Button
            size="sm"
            disabled={!canUndo}
            onClick={onUndo}
            icon={<Undo2 size={12} aria-hidden="true" />}
            title={canUndo ? `撤销：${undoLabel}` : '暂无可撤销操作'}
          >
            撤销{canUndo ? `：${undoLabel}` : ''}
          </Button>
        </div>
      </header>

      {days.length > 0 ? (
        <div className="mm-dayGroups">
          {days.map((day) => (
            <DayPlanSection
              key={day.id}
              day={day}
              disabled={disabled}
              targetDisabled={targetDisabled}
              onUpdateDate={onUpdateDate}
              onUpdateTimeHint={onUpdateTimeHint}
              onUpdateBody={onUpdateBody}
              onMove={onMove}
              onCopy={onCopy}
              onRemove={onRemove}
              onTarget={onTarget}
            />
          ))}
        </div>
      ) : (
        <div className="mm-timelineEmpty" role="status">
          <span className="mm-timelineEmpty__mark" aria-hidden="true" />
          <div className="mm-timelineEmpty__copy">
            <p className="mm-timelineEmpty__title">发布计划还空着</p>
            <p className="mm-timelineEmpty__text">
              在候选里挑一版点「采纳」，或在下方手动添加一条；每条都会带上日期与时间建议，移动日期不会改动文案，也不会自动发出。
            </p>
          </div>
        </div>
      )}

      <PlanComposer disabled={disabled} defaultDate={defaultDate} onAdd={onAddManual} />
    </section>
  )
}
