import { useEffect, useMemo, useReducer } from 'react'
import { AlertCircle, CheckCircle2, Download, X } from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  previewFooterNote,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'
import {
  SAMPLE_PERSONAS,
  UI_MOMENTS_SUBTITLE,
  UI_MOMENTS_TITLE,
} from './fixtures.ts'
import {
  buildCalendarIndex,
  createInitialMomentsState,
  momentsReferenceReducer,
} from './model.ts'
import type { MomentsRefState } from './types.ts'
import AgentRunningView from './views/AgentRunningView.tsx'
import ContentDetailDrawer from './views/ContentDetailDrawer.tsx'
import DayContentView from './views/DayContentView.tsx'
import DayMaterialView from './views/DayMaterialView.tsx'
import MomentFeedbackView from './views/MomentFeedbackView.tsx'
import MomentsExportDialog from './views/MomentsExportDialog.tsx'
import MonthCalendarDialog from './views/MonthCalendarDialog.tsx'
import QuickCreateView from './views/QuickCreateView.tsx'
import SchedulePlanView from './views/SchedulePlanView.tsx'
import WeekConfigView from './views/WeekConfigView.tsx'
import WeekOverviewView from './views/WeekOverviewView.tsx'
import './moments-reference.css'

export interface MomentsReferencePageProps {
  /**
   * 可选的外部提示接收器：每次产生共享的 UI 预览提示时回调一次。
   * 不传时只在本页顶部展示提示条；组件不要求任何必填 props。
   */
  onNotice?: (notice: UiPreviewNotice) => void
  /**
   * 仅供本地预览、SSR 测试或集成方注入起始的纯状态；不传即使用确定的初始样例。
   * 页面交互始终只改当前组件内存状态，刷新即回到初始样例。
   */
  initialState?: MomentsRefState
}

export default function MomentsReferencePage({ onNotice, initialState }: MomentsReferencePageProps = {}) {
  const [state, dispatch] = useReducer(
    momentsReferenceReducer,
    initialState,
    (seed: MomentsRefState | undefined): MomentsRefState => seed ?? createInitialMomentsState(),
  )

  const calendarIndex = useMemo(() => buildCalendarIndex(state.weeks), [state.weeks])

  /* 示例加载：只在本页进度条与骨架屏之间切换，不读取真实数据。 */
  useEffect(() => {
    if (state.loadingStatus !== 'loading' || state.view !== 'overview') return
    const timer = window.setTimeout(() => dispatch({ type: 'week-load-complete' }), 600)
    return () => window.clearTimeout(timer)
  }, [state.loadingStatus, state.view])

  /* 快捷创作：模拟约 0.6 秒的示例整理态，随后切换到本地预置结果。 */
  useEffect(() => {
    if (!state.quick.generating) return
    const timer = window.setTimeout(() => dispatch({ type: 'quick-generated' }), 600)
    return () => window.clearTimeout(timer)
  }, [state.quick.generating])

  /* 示例运行：逐阶段推进预置进度，最后只切换到示例结果。 */
  useEffect(() => {
    if (state.view !== 'running' || !state.running || state.running.error) return
    const timer = window.setTimeout(() => dispatch({ type: 'running-tick' }), 360)
    return () => window.clearTimeout(timer)
  }, [state.view, state.running])

  useEffect(() => {
    if (onNotice && state.notice && state.notice.kind !== 'error') onNotice(state.notice)
  }, [state.notice, onNotice])

  return (
    <section className="moments-ref" data-page="moments" data-view={state.view} aria-label="朋友圈运营（UI 预览）">
      <header className="mr-header">
        <div className="mr-header__main">
          <div className="mr-header__title-row">
            <h1>{UI_MOMENTS_TITLE}</h1>
            <span className="mr-preview-badge">{UI_REFERENCE_LABEL}</span>
          </div>
          <p className="mr-header__desc">{UI_MOMENTS_SUBTITLE}</p>
        </div>
        <div className="mr-header__actions">
          <label className="mr-persona-picker">
            <span className="mr-label">人设</span>
            <select
              className="mr-select"
              aria-label="选择示例人设"
              value={state.personaId ?? ''}
              onChange={(event) => dispatch({ type: 'select-persona', id: event.target.value || null })}
            >
              <option value="">未选择人设卡</option>
              {SAMPLE_PERSONAS.map((persona) => (
                <option key={persona.id} value={persona.id}>
                  {persona.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="mr-btn mr-btn--outline mr-btn--sm"
            onClick={() => dispatch({ type: 'open-export' })}
          >
            <Download size={14} aria-hidden="true" /> 导出
          </button>
          {state.view !== 'quick' ? (
            <button type="button" className="mr-btn mr-btn--ghost mr-btn--sm" onClick={() => dispatch({ type: 'open-quick' })}>
              返回快捷创作
            </button>
          ) : null}
        </div>
      </header>

      <div className="mr-demo-bar" role="group" aria-label="预览状态切换（示例）">
        <span className="mr-demo-bar__label">预览状态切换（示例）</span>
        <button
          type="button"
          className={`mr-demo-chip${state.view === 'quick' ? ' is-active' : ''}`}
          aria-pressed={state.view === 'quick'}
          onClick={() => dispatch({ type: 'open-quick' })}
        >
          快捷创作
        </button>
        <button
          type="button"
          className={`mr-demo-chip${state.view === 'overview' && state.loadingStatus === 'loaded' ? ' is-active' : ''}`}
          aria-pressed={state.view === 'overview' && state.loadingStatus === 'loaded'}
          onClick={() => dispatch({ type: 'open-overview' })}
        >
          周总览
        </button>
        <button type="button" className="mr-demo-chip" onClick={() => dispatch({ type: 'demo-loading' })}>
          加载中
        </button>
        <button type="button" className="mr-demo-chip" onClick={() => dispatch({ type: 'demo-load-error' })}>
          加载失败
        </button>
        <button type="button" className="mr-demo-chip" onClick={() => dispatch({ type: 'demo-empty-week' })}>
          空周
        </button>
        <button type="button" className="mr-demo-chip" onClick={() => dispatch({ type: 'open-plan' })}>
          周排期
        </button>
        <button type="button" className="mr-demo-chip" onClick={() => dispatch({ type: 'demo-feedback', code: 'QC_FAILED' })}>
          生成失败
        </button>
        <button
          type="button"
          className="mr-demo-chip"
          onClick={() => dispatch({ type: 'demo-feedback', code: 'USER_PROFILE_REQUIRED' })}
        >
          缺人设
        </button>
        <button type="button" className="mr-demo-chip" onClick={() => dispatch({ type: 'demo-running-error' })}>
          执行失败
        </button>
      </div>

      {state.notice ? (
        <div
          className={`mr-notice mr-notice--${state.notice.kind}`}
          data-notice-kind={state.notice.kind}
          role={state.notice.kind === 'error' ? 'alert' : 'status'}
          aria-live={state.notice.kind === 'error' ? 'assertive' : 'polite'}
        >
          <span className="mr-notice__label">
            {state.notice.kind === 'error' ? (
              <AlertCircle size={13} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={13} aria-hidden="true" />
            )}
            {state.notice.label}
          </span>
          <p className="mr-notice__text">{state.notice.text}</p>
          <button
            type="button"
            className="mr-icon-btn"
            aria-label="关闭提示"
            onClick={() => dispatch({ type: 'dismiss-notice' })}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <main className="mr-main" data-current-view={state.view}>
        {state.view === 'quick' ? <QuickCreateView state={state} dispatch={dispatch} /> : null}
        {state.view === 'overview' ? (
          <WeekOverviewView state={state} dispatch={dispatch} monthIndex={calendarIndex} />
        ) : null}
        {state.view === 'config' ? <WeekConfigView state={state} dispatch={dispatch} /> : null}
        {state.view === 'plan' ? <SchedulePlanView state={state} dispatch={dispatch} /> : null}
        {state.view === 'material' ? <DayMaterialView state={state} dispatch={dispatch} /> : null}
        {state.view === 'day-content' ? <DayContentView state={state} dispatch={dispatch} /> : null}
        {state.view === 'running' ? <AgentRunningView state={state} dispatch={dispatch} /> : null}
        {state.view === 'feedback' ? <MomentFeedbackView state={state} dispatch={dispatch} /> : null}
      </main>

      <ContentDetailDrawer state={state} dispatch={dispatch} />
      <MonthCalendarDialog state={state} dispatch={dispatch} />
      <MomentsExportDialog state={state} dispatch={dispatch} />

      <footer className="mr-footer">
        <p>{previewFooterNote('zh-CN')}</p>
        <p className="mr-footer__note">
          本页为朋友圈运营独立 UI 参考：周排期、文案、人设、产品记忆、作品记录与导出内容均为本机虚构样例，仅保存在当前组件内存中，刷新即回到初始样例。
        </p>
      </footer>
    </section>
  )
}
