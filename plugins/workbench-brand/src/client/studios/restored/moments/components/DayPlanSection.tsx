import { CalendarDays } from 'lucide-react'
import type { MomentDayPlan, MomentPlanItem } from '../options.ts'
import { formatPlanDateLabel } from '../model.ts'
import { SchedulePlanRow } from './SchedulePlanRow.tsx'

export interface DayPlanSectionProps {
  readonly day: MomentDayPlan
  readonly disabled: boolean
  readonly targetDisabled?: boolean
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

/** One date section of the publish plan; items keep their stable ids when moved. */
export function DayPlanSection({ day, ...rest }: DayPlanSectionProps) {
  return (
    <section
      className="mm-dayGroup"
      data-mm-day-id={day.id}
      data-mm-day-date={day.date}
      aria-label={`${formatPlanDateLabel(day.date)}发布计划`}
    >
      <header className="mm-dayGroup__head">
        <span className="mm-dayGroup__date">
          <CalendarDays size={13} aria-hidden="true" />
          {formatPlanDateLabel(day.date)}
        </span>
        <span className="mm-countTag">{day.items.length} 条</span>
      </header>
      <ol className="mm-planList">
        {day.items.map((item) => (
          <SchedulePlanRow key={item.id} schedule={item} {...rest} />
        ))}
      </ol>
    </section>
  )
}
