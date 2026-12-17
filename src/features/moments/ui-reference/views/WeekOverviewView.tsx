import { useEffect } from 'react'
import type { Dispatch } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import {
  formatDayLabel,
  formatWeekLabel,
  weekdayLabel,
  weekdayShort,
  weekRangeOf,
} from '../fixtures.ts'
import {
  dayStatusLabel,
  getWeekView,
  itemsForDate,
  resolveDayStatus,
} from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsCalendarIndex, MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
  monthIndex: MomentsCalendarIndex
}

function Ring({ generated, total, label }: { generated: number; total: number; label: string }) {
  const safeTotal = Math.max(total, 1)
  const ratio = Math.min(1, Math.max(0, generated / safeTotal))
  const size = 46
  const stroke = 4
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - ratio)
  return (
    <div className="mr-ring" role="img" aria-label={label}>
      <svg width={size} height={size} aria-hidden="true">
        <circle className="mr-ring__track" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} />
        <circle
          className="mr-ring__fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <span className="mr-ring__text">
        <strong>{generated}</strong>/{total}
      </span>
    </div>
  )
}

export default function WeekOverviewView({ state, dispatch, monthIndex }: Props) {
  const range = weekRangeOf(state.anchorWeekStart)
  const week = getWeekView(state)
  const items = week?.items ?? []
  const contents = week?.contents ?? []
  const statusForDate = (date: string) =>
    resolveDayStatus(
      itemsForDate(week, date),
      contents.filter((row) => row.date === date),
    )
  const scheduledDates = range.dates.filter((date) => items.some((item) => item.date === date))
  const generatedCount = scheduledDates.filter((date) => statusForDate(date) === 'ready').length
  const scheduledDays = week?.scheduledDays ?? 0
  const rangeLabel = formatWeekLabel(range.weekStart, range.weekEnd)
  const focusDate = range.dates.includes(state.activeDate) ? state.activeDate : range.dates[0]!
  const focusItems = itemsForDate(week, focusDate)
  const focusStatus = statusForDate(focusDate)
  const confirmed = week?.week.status === 'confirmed'

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      const index = Math.max(0, range.dates.indexOf(focusDate))
      const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + range.dates.length) % range.dates.length
      dispatch({ type: 'set-active-date', date: range.dates[next]! })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch, focusDate, range.dates])

  if (state.loadingStatus === 'loading') {
    return (
      <div className="mr-overview mr-overview--loading" aria-busy="true" aria-label="正在加载本周排期（示例）">
        <div className="mr-skeleton" aria-hidden="true">
          <div className="mr-skeleton__head">
            <span className="mr-skeleton__bar mr-skeleton__bar--wide" />
            <span className="mr-skeleton__bar mr-skeleton__bar--round" />
          </div>
          <div className="mr-skeleton__days">
            {range.dates.map((date) => (
              <span key={date} className="mr-skeleton__day" />
            ))}
          </div>
          <div className="mr-skeleton__card">
            <span className="mr-skeleton__bar mr-skeleton__bar--title" />
            <span className="mr-skeleton__bar" />
            <span className="mr-skeleton__bar mr-skeleton__bar--short" />
            <span className="mr-skeleton__bar mr-skeleton__bar--button" />
          </div>
        </div>
        <p className="mr-loading-text" role="status">
          正在加载本周排期示例…（不读取真实数据）
        </p>
      </div>
    )
  }

  if (state.loadingStatus === 'error') {
    return (
      <div className="mr-overview mr-overview--error">
        <div className="mr-load-error" role="alert">
          <AlertCircle size={22} aria-hidden="true" />
          <h2>本周排期加载失败（示例）</h2>
          <p>{state.loadingError || '示例：本周排期加载失败。'}</p>
          <div className="mr-actions">
            <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'retry-load' })}>
              <RefreshCw size={15} aria-hidden="true" /> 重试加载
            </button>
            <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'show-sample-week' })}>
              查看示例数据
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mr-overview">
      <div className="mr-shell">
        <header className="mr-shell__chrome">
          <div className="mr-shell__chrome-left">
            <button
              type="button"
              className="mr-icon-btn"
              aria-label="上一周"
              onClick={() => dispatch({ type: 'shift-week', delta: -1 })}
            >
              <ChevronLeft size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mr-week-picker"
              aria-label={`打开月历，当前周 ${rangeLabel}`}
              onClick={() => dispatch({ type: 'open-calendar' })}
            >
              <CalendarDays size={15} aria-hidden="true" />
              <span>{rangeLabel}</span>
            </button>
            <button
              type="button"
              className="mr-icon-btn"
              aria-label="下一周"
              onClick={() => dispatch({ type: 'shift-week', delta: 1 })}
            >
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>
          <div className="mr-shell__chrome-right">
            <Ring generated={generatedCount} total={scheduledDays} label={`本周出稿进度：${generatedCount}/${scheduledDays}`} />
            <span className="mr-shell__progress-text">
              本周出稿进度：{generatedCount}/{scheduledDays}
            </span>
            {week ? (
              confirmed ? (
                <span className="mr-badge mr-badge--ok">
                  <CheckCircle2 size={12} aria-hidden="true" /> 已确认
                </span>
              ) : (
                <span className="mr-badge">草稿</span>
              )
            ) : null}
            <button
              type="button"
              className="mr-btn mr-btn--outline mr-btn--sm"
              disabled={!week || items.length === 0}
              onClick={() => dispatch({ type: 'open-plan' })}
            >
              <CalendarDays size={14} aria-hidden="true" /> 查看周计划
            </button>
          </div>
        </header>

        <div className="mr-rail">
          <div className="mr-rail__track" aria-hidden="true">
            <span
              className="mr-rail__track-fill"
              style={{ width: `${range.dates.length > 0 ? (generatedCount / range.dates.length) * 100 : 0}%` }}
            />
          </div>
          <div className="mr-rail__nodes" role="tablist" aria-label="一周日期进度">
            {range.dates.map((date) => {
              const status = statusForDate(date)
              const selected = date === focusDate
              return (
                <button
                  key={date}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`mr-rail__node${selected ? ' is-active' : ''}${status !== 'empty' ? ` mr-rail__node--${status}` : ''}`}
                  onClick={() => dispatch({ type: 'set-active-date', date })}
                >
                  <span className="mr-rail__weekday">{weekdayShort(date)}</span>
                  <span className="mr-rail__date">{formatDayLabel(date)}</span>
                  <span className="mr-rail__mark" aria-hidden="true">
                    {status === 'ready' ? (
                      <Check size={12} />
                    ) : status === 'failed' ? (
                      <span className="mr-dot mr-dot--failed" />
                    ) : status === 'generating' ? (
                      <span className="mr-dot mr-dot--generating" />
                    ) : status === 'planned' ? (
                      <span className="mr-dot" />
                    ) : null}
                  </span>
                  <span className="mr-sr-only">{dayStatusLabel(status)}</span>
                </button>
              )
            })}
          </div>
        </div>

        <section className="mr-focus" aria-label="当天目标">
          {!week ? (
            <div className="mr-empty">
              <span className="mr-empty__mark">
                <Sparkles size={20} aria-hidden="true" />
              </span>
              <h3 className="mr-empty__title">这一周还没有排期</h3>
              <p className="mr-empty__desc">
                先确认本周经营目的与发布节奏，再生成一周示例排期；排期只保存在当前页面预览中。
              </p>
              <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'open-config' })}>
                <Sparkles size={15} aria-hidden="true" /> 生成本周排期
              </button>
            </div>
          ) : (
            <>
              <header className="mr-focus__head">
                <div>
                  <h3 className="mr-focus__title">
                    {weekdayLabel(focusDate)} {formatDayLabel(focusDate)}
                  </h3>
                  <p className="mr-focus__subtitle">当天目标：围绕内容方向完成朋友圈发布，并保留可核对的真实素材。</p>
                </div>
                {focusItems.length > 0 ? (
                  <span className={`mr-status mr-status--${focusStatus}`}>{dayStatusLabel(focusStatus)}</span>
                ) : null}
              </header>

              {focusItems.length === 0 ? (
                <p className="mr-focus__empty">这一天还没有排期内容，可以先看看整周计划，或重新规划本周。</p>
              ) : (
                <ul className="mr-item-list">
                  {focusItems.map((item) => (
                    <li key={item.id} className="mr-item">
                      <div className="mr-item__meta">
                        <span className="mr-item__order">发布顺序 {String(item.publishOrder).padStart(2, '0')}</span>
                        <span className="mr-item__direction">{item.contentDirection}</span>
                      </div>
                      <p className="mr-item__topic">{item.topic}</p>
                      {item.captureSuggestion?.trim() ? (
                        <p className="mr-item__capture">建议优先捕捉：{item.captureSuggestion}</p>
                      ) : null}
                      {item.error ? <p className="mr-item__error">{item.error}</p> : null}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mr-focus__actions">
                {focusStatus === 'ready' ? (
                  <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'open-day', date: focusDate })}>
                    查看今日内容
                  </button>
                ) : focusStatus === 'generating' ? (
                  <button type="button" className="mr-btn mr-btn--outline" disabled>
                    生成中…
                  </button>
                ) : focusStatus === 'failed' ? (
                  <button
                    type="button"
                    className="mr-btn mr-btn--outline"
                    onClick={() => dispatch({ type: 'regenerate-day', date: focusDate })}
                  >
                    <RefreshCw size={14} aria-hidden="true" /> 重新生成
                  </button>
                ) : focusItems.length > 0 ? (
                  <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'open-day', date: focusDate })}>
                    生成今日文案
                  </button>
                ) : null}
                {focusItems.length === 0 ? (
                  <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'open-plan' })}>
                    查看周计划
                  </button>
                ) : null}
                {focusItems.length === 0 || focusStatus === 'ready' || focusStatus === 'failed' ? (
                  <button
                    type="button"
                    className="mr-btn mr-btn--ghost"
                    onClick={() =>
                      dispatch({ type: 'open-config' })
                    }
                  >
                    重新规划本周
                  </button>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>

      <p className="mr-hint">
        月历中带圆点的日期来自当前页面的示例周记录（本月已记录 {Object.keys(monthIndex.byDate).length} 个有排期的日期）。
      </p>
    </div>
  )
}
