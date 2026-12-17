import type { Dispatch } from 'react'
import { ArrowLeft, Copy, RefreshCw, Sparkles } from 'lucide-react'
import {
  VERSION_LABELS,
  formatDayLabel,
  weekdayLabel,
} from '../fixtures.ts'
import {
  clampVersionIndex,
  contentsForDate,
  getVersionMeta,
  getWeekView,
  resolveContentBody,
} from '../model.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

export default function DayContentView({ state, dispatch }: Props) {
  const week = getWeekView(state)
  const ordered = contentsForDate(week, state.activeDate)
  const theme = ordered[0]?.topic ?? ''

  return (
    <div className="mr-day-content">
      <div className="mr-subhead">
        <div>
          <h2>今日朋友圈内容</h2>
          {theme ? <p>今日主题：{theme}</p> : <p>按发布顺序排列，每条内容提供三个版本。</p>}
        </div>
        <div className="mr-subhead__actions">
          <span className="mr-count">今日共 {ordered.length} 条</span>
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'open-overview' })}>
            <ArrowLeft size={14} aria-hidden="true" /> 返回总览
          </button>
        </div>
      </div>

      {ordered.length === 0 ? (
        <div className="mr-empty">
          <span className="mr-empty__mark">
            <Sparkles size={20} aria-hidden="true" />
          </span>
          <h3 className="mr-empty__title">今天还没有文案</h3>
          <p className="mr-empty__desc">先准备今天的素材，生成三个示例版本后再回到这里查看。</p>
          <button
            type="button"
            className="mr-btn mr-btn--primary"
            onClick={() => dispatch({ type: 'regenerate-day', date: state.activeDate })}
          >
            <Sparkles size={15} aria-hidden="true" /> 准备素材并生成
          </button>
        </div>
      ) : (
        <>
          <div className="mr-banner">
            <span className="mr-banner__weekday">{weekdayLabel(state.activeDate)}</span>
            <span className="mr-banner__date">{formatDayLabel(state.activeDate)}</span>
          </div>
          <p className="mr-hint">
            每条内容提供三个版本，当前采用的版本显示在卡片上；点击「查看详情」可切换、编辑与优化。
          </p>

          <div className="mr-day-content__list">
            {ordered.map((content) => {
              const versionIndex = clampVersionIndex(content.currentVersion)
              const meta = getVersionMeta(content, versionIndex)
              const body = resolveContentBody(content)
              return (
                <article key={content.id} className="mr-content-card">
                  <header className="mr-content-card__head">
                    <span className="mr-content-card__order">
                      {String(content.publishOrder).padStart(2, '0')} · {content.topic}
                    </span>
                    <span className="mr-content-card__chips">
                      <span className="mr-chip">{content.contentDirection}</span>
                      {content.usedMock ? <span className="mr-chip mr-chip--demo">示例</span> : null}
                      {content.manuallyEdited ? <span className="mr-chip mr-chip--edit">已手动编辑</span> : null}
                    </span>
                  </header>
                  <p className="mr-content-card__body">{body}</p>
                  <footer className="mr-content-card__foot">
                    <span className="mr-content-card__current">
                      当前采用：版本{VERSION_LABELS[versionIndex] ?? '一'}
                      {meta?.angleTitle ? ` · ${meta.angleTitle}` : ''}
                      {content.manuallyEdited ? ' · 已手动编辑' : ''}
                    </span>
                    <div className="mr-content-card__actions">
                      <button
                        type="button"
                        className="mr-btn mr-btn--outline mr-btn--sm"
                        onClick={() => dispatch({ type: 'open-drawer', contentId: content.id })}
                      >
                        查看详情
                      </button>
                      <button
                        type="button"
                        className="mr-btn mr-btn--ghost mr-btn--sm"
                        onClick={() =>
                          dispatch({ type: 'preview-copy', label: '复制正文', target: content.topic })
                        }
                      >
                        <Copy size={13} aria-hidden="true" /> 复制
                      </button>
                    </div>
                  </footer>
                </article>
              )
            })}
          </div>

          <div className="mr-day-content__foot">
            <button
              type="button"
              className="mr-btn mr-btn--outline mr-btn--sm"
              onClick={() => dispatch({ type: 'regenerate-day', date: state.activeDate })}
            >
              <RefreshCw size={14} aria-hidden="true" /> 重新准备素材并生成
            </button>
            <span className="mr-hint">复制、导出与历史均为界面预览，不会写入剪贴板或持久存储。</span>
          </div>
        </>
      )}
    </div>
  )
}
