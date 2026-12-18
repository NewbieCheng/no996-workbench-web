import type { Dispatch } from 'react'
import {
  ArrowLeft,
  Check,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  WandSparkles,
} from 'lucide-react'
import {
  contentDirectionOptions,
  formatDayLabel,
  weekdayLabel,
  weekdayShort,
  weekRangeOf,
} from '../fixtures.ts'
import {
  getWeekView,
  itemsForDate,
  resolveDayStatus,
} from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

function publishSpecLabel(week: NonNullable<ReturnType<typeof getWeekView>>): string {
  const spec = week.week.publishSpec
  if (spec.kind === 'weekly') return `每周 ${spec.perWeek} 条`
  return `按天：${spec.perDay.map((count, index) => `${weekdayShort(weekRangeOf(week.week.weekStart).dates[index] ?? '')}${count}`).join(' ')}`
}

export default function SchedulePlanView({ state, dispatch }: Props) {
  const week = getWeekView(state)
  const range = weekRangeOf(state.anchorWeekStart)

  if (!week) {
    return (
      <div className="mr-plan">
        <div className="mr-subhead">
          <div>
            <h2>本周朋友圈排期</h2>
            <p>AI 生成的排期只是候选，确认前可以改内容方向、选题与捕捉建议。</p>
          </div>
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'open-overview' })}>
            <ArrowLeft size={14} aria-hidden="true" /> 返回总览
          </button>
        </div>
        <div className="mr-empty">
          <span className="mr-empty__mark">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <h3 className="mr-empty__title">这一周还没有排期</h3>
          <p className="mr-empty__desc">先配置规划模式与经营目标，生成一份示例周排期后再编辑。</p>
          <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'open-config' })}>
            <Sparkles size={15} aria-hidden="true" /> 生成本周排期
          </button>
        </div>
      </div>
    )
  }

  const items = week.items
  const contents = week.contents
  const focusDate = range.dates.includes(state.activeDate) ? state.activeDate : range.dates[0]!
  const dayItems = itemsForDate(week, focusDate)
  const confirmed = week.week.status === 'confirmed'
  const mode = week.week.planningMode
  const modeLabel = mode === 'theme' ? '主题推广周' : '日常经营周'
  const directionOptions = contentDirectionOptions(mode)
  const statusForDate = (date: string) =>
    resolveDayStatus(
      itemsForDate(week, date),
      contents.filter((row) => row.date === date),
    )
  const editing = state.planEditing
  const editingItem = editing ? items.find((item) => item.id === editing.itemId) ?? null : null
  const editingOnFocus = Boolean(editing && editingItem && editingItem.date === focusDate)

  return (
    <div className="mr-plan">
      <div className="mr-subhead">
        <div>
          <h2>本周朋友圈排期</h2>
          <p>排期结果只是候选，确认前可以逐条修改内容方向、选题与建议优先捕捉的细节。</p>
        </div>
        <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'open-overview' })}>
          <ArrowLeft size={14} aria-hidden="true" /> 返回总览
        </button>
      </div>

      <div className="mr-plan-shell">
        <header className="mr-plan-summary">
          <div className="mr-plan-summary__row">
            <span className="mr-badge">{modeLabel}</span>
            {confirmed ? (
              <span className="mr-badge mr-badge--ok">
                <Check size={12} aria-hidden="true" /> 已确认
              </span>
            ) : (
              <span className="mr-badge">草稿</span>
            )}
            {week.week.scheduleVersion ? (
              <span className="mr-hint">排期版本：{week.week.scheduleVersion}</span>
            ) : null}
          </div>
          <p className="mr-plan-summary__purpose">{week.week.businessPurpose || '（尚未填写本周经营目的）'}</p>
          <div className="mr-plan-summary__chips">
            <span className="mr-plan-summary__chip">{week.week.coreTasks || '（尚未填写本周核心任务）'}</span>
            {week.week.productRef ? (
              <span className="mr-plan-summary__chip">产品：{week.week.productRef.name}</span>
            ) : null}
            {week.week.activityRef ? (
              <span className="mr-plan-summary__chip">活动：{week.week.activityRef.name}</span>
            ) : null}
            <span className="mr-plan-summary__chip">{publishSpecLabel(week)}</span>
          </div>
        </header>

        <div className="mr-divider" />

        <section className="mr-plan-result" aria-label="示例排期结果">
          <header className="mr-plan-result__head">
            <div>
              <h3>AI 排期结果（示例）</h3>
              <p>以下是本地预置的示例排期，不来自真实模型；可以按天切换、逐条编辑。</p>
            </div>
          </header>

          <div className="mr-rail">
            <div className="mr-rail__nodes" role="tablist" aria-label="按天查看示例排期">
              {range.dates.map((date) => {
                const selected = date === focusDate
                const status = statusForDate(date)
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
                      ) : status === 'empty' ? null : status === 'failed' ? (
                        <span className="mr-dot mr-dot--failed" />
                      ) : status === 'generating' ? (
                        <span className="mr-dot mr-dot--generating" />
                      ) : (
                        <span className="mr-dot" />
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mr-deck">
            <header className="mr-deck__head">
              <div>
                <span className="mr-deck__weekday">{weekdayLabel(focusDate)}</span>
                <span className="mr-deck__date">{formatDayLabel(focusDate)}</span>
              </div>
              <div className="mr-deck__head-actions">
                {dayItems.map((item) =>
                  editing?.itemId === item.id ? null : (
                    <button
                      key={item.id}
                      type="button"
                      className="mr-edit-btn"
                      onClick={() => dispatch({ type: 'plan-edit-start', itemId: item.id })}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      {dayItems.length > 1 ? `编辑 ${String(item.publishOrder).padStart(2, '0')}` : '编辑'}
                    </button>
                  ),
                )}
              </div>
            </header>

            <div className="mr-deck__body">
              {dayItems.length === 0 ? (
                <p className="mr-deck__empty">这一天还没有排期内容，可以切换到其他日期，或重新规划本周。</p>
              ) : (
                <ul className="mr-item-list">
                  {dayItems.map((item) => {
                    const isEditing = editing?.itemId === item.id
                    if (isEditing && editing) {
                      return (
                        <li key={item.id} className="mr-item mr-item--editing">
                          <div className="mr-item__form">
                            <label className="mr-field">
                              <span className="mr-field__label">内容方向</span>
                              <input
                                className="mr-input"
                                value={editing.contentDirection}
                                onChange={(event) =>
                                  dispatch({ type: 'plan-edit-change', patch: { contentDirection: event.target.value } })
                                }
                              />
                            </label>
                            <div className="mr-preset-row">
                              {directionOptions.map((option) => (
                                <button
                                  key={option}
                                  type="button"
                                  className={`mr-preset${editing.contentDirection === option ? ' is-active' : ''}`}
                                  onClick={() =>
                                    dispatch({ type: 'plan-edit-change', patch: { contentDirection: option } })
                                  }
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              className="mr-assist-btn"
                              onClick={() => dispatch({ type: 'plan-edit-assist' })}
                            >
                              <Sparkles size={14} aria-hidden="true" /> AI 优化方向（示例）
                            </button>
                            {editing.suggestion ? (
                              <div className="mr-assist" role="status">
                                <div className="mr-assist__head">
                                  <span>示例建议（未调用模型）</span>
                                  <button
                                    type="button"
                                    className="mr-text-btn"
                                    onClick={() => dispatch({ type: 'plan-edit-assist-dismiss' })}
                                  >
                                    关闭
                                  </button>
                                </div>
                                <p>建议将内容方向调整为「{editing.suggestion}」，再围绕具体场景补一个可核对的细节。</p>
                                <div className="mr-assist__actions">
                                  <button
                                    type="button"
                                    className="mr-btn mr-btn--primary mr-btn--sm"
                                    onClick={() => dispatch({ type: 'plan-edit-assist-apply' })}
                                  >
                                    <Check size={13} aria-hidden="true" /> 采用建议
                                  </button>
                                </div>
                              </div>
                            ) : null}
                            <label className="mr-field">
                              <span className="mr-field__label">选题</span>
                              <input
                                className="mr-input"
                                value={editing.topic}
                                onChange={(event) =>
                                  dispatch({ type: 'plan-edit-change', patch: { topic: event.target.value } })
                                }
                              />
                            </label>
                            <label className="mr-field">
                              <span className="mr-field__label">建议优先捕捉（可选）</span>
                              <input
                                className="mr-input"
                                value={editing.captureSuggestion}
                                onChange={(event) =>
                                  dispatch({ type: 'plan-edit-change', patch: { captureSuggestion: event.target.value } })
                                }
                              />
                            </label>
                            {editing.error ? (
                              <p className="mr-inline-error" role="alert">
                                {editing.error}
                              </p>
                            ) : null}
                            <div className="mr-item__form-actions">
                              <button
                                type="button"
                                className="mr-btn mr-btn--ghost mr-btn--sm"
                                onClick={() => dispatch({ type: 'plan-edit-cancel' })}
                              >
                                取消
                              </button>
                              <button
                                type="button"
                                className="mr-btn mr-btn--primary mr-btn--sm"
                                onClick={() => dispatch({ type: 'plan-edit-save' })}
                              >
                                <Check size={14} aria-hidden="true" /> 保存
                              </button>
                            </div>
                          </div>
                        </li>
                      )
                    }
                    return (
                      <li key={item.id} className="mr-item">
                        <div className="mr-item__meta">
                          <span className="mr-item__order">发布顺序 {String(item.publishOrder).padStart(2, '0')}</span>
                          {item.contentDirection?.trim() ? (
                            <span className="mr-item__direction">{item.contentDirection}</span>
                          ) : null}
                        </div>
                        <p className="mr-item__topic">{item.topic}</p>
                        {item.captureSuggestion?.trim() ? (
                          <p className="mr-item__capture">建议优先捕捉：{item.captureSuggestion}</p>
                        ) : null}
                      </li>
                    )
                  })}
                </ul>
              )}
              {confirmed && dayItems.length > 0 && !editingOnFocus ? (
                <div className="mr-deck__day-actions">
                  <button
                    type="button"
                    className="mr-btn mr-btn--primary mr-btn--sm"
                    onClick={() => dispatch({ type: 'open-day', date: focusDate })}
                  >
                    <Sparkles size={14} aria-hidden="true" /> 生成今日文案
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </section>

        <div className="mr-divider" />

        <section className="mr-revise" aria-label="按意见修改排期">
          <h3>不满意这份排期？直接说要怎么改</h3>
          <p>写下修改意见后重新生成示例排期，或者先逐条编辑再确认保存。</p>
          <textarea
            className="mr-textarea"
            rows={3}
            value={state.planRevision}
            placeholder="例如：第 3 天想换成客户问答场景；整体少一点产品介绍。"
            onChange={(event) => dispatch({ type: 'plan-revision-change', value: event.target.value })}
          />
          <button
            type="button"
            className="mr-assist-btn"
            onClick={() => dispatch({ type: 'plan-revision-assist' })}
          >
            <Sparkles size={14} aria-hidden="true" /> AI 优化修改意见（示例）
          </button>
          {state.planRevisionSuggestion ? (
            <div className="mr-assist" role="status">
              <div className="mr-assist__head">
                <span>示例修改意见（未调用模型）</span>
                <button type="button" className="mr-text-btn" onClick={() => dispatch({ type: 'plan-revision-assist-dismiss' })}>
                  关闭
                </button>
              </div>
              <p>{state.planRevisionSuggestion}</p>
              <div className="mr-assist__actions">
                <button
                  type="button"
                  className="mr-btn mr-btn--primary mr-btn--sm"
                  onClick={() => dispatch({ type: 'plan-revision-assist-apply' })}
                >
                  <Check size={13} aria-hidden="true" /> 采用意见
                </button>
              </div>
            </div>
          ) : null}
          <div className="mr-revise__actions">
            <button
              type="button"
              className="mr-btn mr-btn--outline"
              disabled={!state.planRevision.trim()}
              onClick={() => dispatch({ type: 'plan-revise' })}
            >
              <RefreshCw size={15} aria-hidden="true" /> 按意见重新生成排期
            </button>
            <button
              type="button"
              className="mr-btn mr-btn--primary"
              disabled={confirmed}
              onClick={() => dispatch({ type: 'plan-confirm' })}
            >
              {confirmed ? (
                <>
                  <Check size={15} aria-hidden="true" /> 周排期已确认
                </>
              ) : (
                <>
                  <WandSparkles size={15} aria-hidden="true" /> 确认并保存排期
                </>
              )}
            </button>
            {!confirmed ? (
              <span className="mr-hint">
                <Plus size={12} aria-hidden="true" /> 确认后才可以为某一天准备素材并生成文案。
              </span>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  )
}
