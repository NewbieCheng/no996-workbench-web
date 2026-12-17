import type { Dispatch, MouseEvent } from 'react'
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import {
  DEMO_TODAY,
  buildMonthGrid,
  formatDayLabel,
  formatWeekLabel,
  parseDateKey,
  weekRangeOf,
} from '../fixtures.ts'
import { buildCalendarIndex, getDayRollup, getWeekRollup } from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

const WEEKDAY_HEADERS = ['一', '二', '三', '四', '五', '六', '日'] as const

export default function MonthCalendarDialog({ state, dispatch }: Props) {
  const calendar = state.calendar
  if (!calendar.open) return null
  const index = buildCalendarIndex(state.weeks)
  const cells = buildMonthGrid(calendar.year, calendar.month)
  const weekStart = weekRangeOf(state.anchorWeekStart).weekStart

  const onBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) dispatch({ type: 'close-calendar' })
  }

  return (
    <div className="mr-overlay mr-overlay--center" onClick={onBackdrop}>
      <div
        className="mr-dialog mr-month-cal"
        role="dialog"
        aria-modal="true"
        aria-label="朋友圈排期月历（示例）"
      >
        <header className="mr-dialog__head">
          <h3>朋友圈排期月历（示例）</h3>
          <button type="button" className="mr-icon-btn" aria-label="关闭月历" onClick={() => dispatch({ type: 'close-calendar' })}>
            <X size={16} aria-hidden="true" />
          </button>
        </header>
        <div className="mr-month-cal__head">
          <button
            type="button"
            className="mr-icon-btn"
            aria-label="上个月"
            onClick={() => dispatch({ type: 'calendar-shift', delta: -1 })}
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <span className="mr-month-cal__title">
            {calendar.year}年{calendar.month}月
          </span>
          <button
            type="button"
            className="mr-icon-btn"
            aria-label="下个月"
            onClick={() => dispatch({ type: 'calendar-shift', delta: 1 })}
          >
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
        <p className="mr-hint">
          当前视图周：{formatWeekLabel(weekStart, weekRangeOf(weekStart).weekEnd)}。点击任意日期即可切换到该日期所在周。
        </p>
        <div className="mr-month-cal__weekdays" aria-hidden="true">
          {WEEKDAY_HEADERS.map((label) => (
            <span key={label}>{label}</span>
          ))}
        </div>
        <div className="mr-month-cal__grid">
          {cells.map((cell, cellIndex) => {
            if (!cell.date || !cell.weekStart) {
              return <span key={`blank-${cellIndex}`} className="mr-month-cal__cell mr-month-cal__cell--blank" aria-hidden="true" />
            }
            const date = cell.date
            const dayRollup = getDayRollup(index, date)
            const weekRollup = getWeekRollup(index, cell.weekStart)
            const inAnchorWeek = cell.weekStart === weekStart
            const isToday = date === DEMO_TODAY
            const isMonday = parseDateKey(date).getDay() === 1
            const active = date === state.activeDate
            return (
              <button
                key={date}
                type="button"
                className={[
                  'mr-month-cal__cell',
                  inAnchorWeek ? 'is-week' : '',
                  isToday ? 'is-today' : '',
                  active ? 'is-active' : '',
                  dayRollup !== 'empty' ? `mr-month-cal__cell--${dayRollup}` : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                title={`${date} ${weekdayName(date)}${dayRollup === 'empty' ? ' · 暂无排期' : ` · ${statusText(dayRollup)}`}`}
                onClick={() => dispatch({ type: 'pick-date', date })}
              >
                <span className="mr-month-cal__day">{cell.day}</span>
                <span className="mr-month-cal__mark" aria-hidden="true">
                  {dayRollup === 'ready' ? (
                    <Check size={10} />
                  ) : dayRollup === 'planned' ? (
                    <span className="mr-dot" />
                  ) : dayRollup === 'generating' ? (
                    <span className="mr-dot mr-dot--generating" />
                  ) : dayRollup === 'failed' ? (
                    <span className="mr-dot mr-dot--failed" />
                  ) : null}
                </span>
                {isMonday && weekRollup.confirmed ? (
                  <span className="mr-month-cal__week-badge" title="这周排期已确认（示例）">
                    <Check size={8} aria-hidden="true" />
                  </span>
                ) : null}
                <span className="mr-sr-only">
                  {formatDayLabel(date)} {weekdayName(date)}
                </span>
              </button>
            )
          })}
        </div>
        <div className="mr-month-cal__legend">
          <span>
            <i className="mr-legend-dot mr-legend-dot--ready" /> 已出稿
          </span>
          <span>
            <i className="mr-legend-dot" /> 待生成
          </span>
          <span>
            <i className="mr-legend-dot mr-legend-dot--failed" /> 生成失败
          </span>
          <span>
            <i className="mr-legend-dot mr-legend-dot--empty" /> 暂无排期
          </span>
          <span>今天：{DEMO_TODAY}（虚构样例日期）</span>
        </div>
      </div>
    </div>
  )
}

function weekdayName(dateKey: string): string {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][parseDateKey(dateKey).getDay() ?? 0] ?? ''
}

function statusText(status: string): string {
  if (status === 'ready') return '已出稿'
  if (status === 'planned') return '待生成'
  if (status === 'generating') return '生成中'
  if (status === 'failed') return '生成失败'
  return '暂无排期'
}
