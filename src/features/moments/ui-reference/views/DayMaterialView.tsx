import type { Dispatch, MouseEvent } from 'react'
import { ArrowLeft, CheckCircle2, Sparkles, X } from 'lucide-react'
import { formatDayLabel, weekdayLabel } from '../fixtures.ts'
import { getWeekView, itemsForDate } from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

export default function DayMaterialView({ state, dispatch }: Props) {
  const week = getWeekView(state)
  const items = itemsForDate(week, state.activeDate)
  const hasAnyMaterial = items.some((item) => (state.material.values[item.id] ?? '').trim().length > 0)
  const confirmOpen = state.material.skipConfirmOpen

  const onBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) dispatch({ type: 'material-close-skip' })
  }

  return (
    <div className="mr-material-page">
      <div className="mr-subhead">
        <div>
          <h2>准备今日素材</h2>
          <p>先补一句今天真实发生的片段，再生成今日文案；没有素材也可以跳过直接生成。</p>
        </div>
        <div className="mr-subhead__actions">
          <span className="mr-count">今日排期 {items.length} 条</span>
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'open-overview' })}>
            <ArrowLeft size={14} aria-hidden="true" /> 返回总览
          </button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mr-empty">
          <h3 className="mr-empty__title">今天还没有排期条目</h3>
          <p className="mr-empty__desc">先回到周计划，为这一天安排内容方向与选题。</p>
          <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'open-plan' })}>
            查看周计划
          </button>
        </div>
      ) : (
        <>
          <div className="mr-banner">
            <span className="mr-banner__weekday">{weekdayLabel(state.activeDate)}</span>
            <span className="mr-banner__date">{formatDayLabel(state.activeDate)}</span>
            <p>未手动补充时，会沿用排期里的选题与自动建议（示例）。</p>
          </div>

          <div className="mr-material__list">
            {items.map((item) => (
              <section key={item.id} className="mr-material__item">
                <header className="mr-material__item-head">
                  <span className="mr-material__order">
                    排期条目 {String(item.publishOrder).padStart(2, '0')}
                  </span>
                  <span className="mr-material__direction">
                    {item.contentDirection} · 发布顺序 {String(item.publishOrder).padStart(2, '0')}
                  </span>
                </header>
                <p className="mr-material__topic">{item.topic}</p>
                {item.captureSuggestion?.trim() ? (
                  <p className="mr-item__capture">建议优先捕捉：{item.captureSuggestion}</p>
                ) : null}
                {item.error ? <p className="mr-item__error">{item.error}</p> : null}
                <label className="mr-field">
                  <span className="mr-field__label">今日补充素材（可选）</span>
                  <textarea
                    id={`mr-material-${item.id}`}
                    className="mr-textarea"
                    rows={3}
                    value={state.material.values[item.id] ?? ''}
                    placeholder="写下一条今天的真实片段、原话或细节（只保存在当前页面预览）"
                    onChange={(event) =>
                      dispatch({ type: 'material-change', itemId: item.id, value: event.target.value })
                    }
                  />
                </label>
              </section>
            ))}
          </div>

          <div className="mr-material__actions">
            <button type="button" className="mr-btn mr-btn--ghost mr-btn--sm" onClick={() => dispatch({ type: 'material-fill-sample' })}>
              填入示例素材
            </button>
            <div className="mr-actions">
              <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'material-open-skip' })}>
                跳过素材直接生成
              </button>
              <button
                type="button"
                className="mr-btn mr-btn--primary"
                onClick={() => dispatch({ type: hasAnyMaterial ? 'run-copy' : 'material-open-skip' })}
              >
                <Sparkles size={15} aria-hidden="true" /> 生成今日文案
              </button>
            </div>
          </div>
          <p className="mr-hint">
            UI 预览：生成前会检查是否已选择人设、本周排期是否已确认；通过后只切换到预置示例文案，不会调用模型。
          </p>
        </>
      )}

      {confirmOpen ? (
        <div className="mr-overlay mr-overlay--center" onClick={onBackdrop}>
          <div className="mr-dialog" role="dialog" aria-modal="true" aria-label="没有补充素材，也可以先生成一版">
            <header className="mr-dialog__head">
              <h3>没有补充素材，也可以先生成一版</h3>
              <button
                type="button"
                className="mr-icon-btn"
                aria-label="关闭确认弹层"
                onClick={() => dispatch({ type: 'material-close-skip' })}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <p className="mr-dialog__desc">
              会沿用当前排期里的内容方向、选题与建议。也可以返回补一句今天的真实素材，结果会更贴近你的表达。
              （示例）
            </p>
            <div className="mr-dialog__foot">
              <button type="button" className="mr-btn mr-btn--outline" onClick={() => dispatch({ type: 'material-close-skip' })}>
                返回补充
              </button>
              <button type="button" className="mr-btn mr-btn--primary" onClick={() => dispatch({ type: 'material-confirm-skip' })}>
                <CheckCircle2 size={15} aria-hidden="true" /> 继续生成示例
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
