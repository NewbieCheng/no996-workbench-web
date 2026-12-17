import type { Dispatch } from 'react'
import { AlertTriangle, Check, Loader2, RefreshCw, Sparkles } from 'lucide-react'
import {
  MOMENTS_COPY_STAGES,
  MOMENTS_PLAN_STAGES,
  RUNNING_STREAM_SAMPLE,
} from '../fixtures.ts'
import type { MomentsAction } from '../model.ts'
import type { MomentsRefState } from '../types.ts'

interface Props {
  state: MomentsRefState
  dispatch: Dispatch<MomentsAction>
}

const TITLES: Record<'plan' | 'copy' | 'rewrite', { title: string; desc: string; card: string; name: string }> = {
  plan: {
    title: '正在生成周排期',
    desc: '按规划模式、发布节奏与经营目标整理一周示例排期。',
    card: '朋友圈周排期 · 示例运行',
    name: '排期示例',
  },
  copy: {
    title: '正在生成今日文案',
    desc: '按已确认排期、示例人设与今日素材整理三个示例版本。',
    card: '今日朋友圈文案 · 示例运行',
    name: '文案示例',
  },
  rewrite: {
    title: '正在按优化指令重写文案',
    desc: '保留当前采用版本，重新整理三个示例版本的正文与建议。',
    card: '文案改写 · 示例运行',
    name: '改写示例',
  },
}

export default function AgentRunningView({ state, dispatch }: Props) {
  const running = state.running
  if (!running) return null
  const defs = running.kind === 'plan' ? MOMENTS_PLAN_STAGES : MOMENTS_COPY_STAGES
  const title = TITLES[running.kind]
  const failed = Boolean(running.error)
  const doneCount = Math.min(running.stage, defs.length)
  const progress = failed ? 45 : Math.round(((running.stage + 1) / Math.max(1, defs.length)) * 100)
  const streamSample = RUNNING_STREAM_SAMPLE[running.kind]

  return (
    <div className="mr-running">
      <header className="mr-running__head">
        <div>
          <h2>{failed ? '示例运行未完成' : title.title}</h2>
          <p>{title.desc}</p>
        </div>
        <div className="mr-subhead__actions">
          <button type="button" className="mr-btn mr-btn--outline mr-btn--sm" onClick={() => dispatch({ type: 'running-cancel' })}>
            停止
          </button>
          <button type="button" className="mr-btn mr-btn--ghost mr-btn--sm" onClick={() => dispatch({ type: 'running-back' })}>
            返回总览
          </button>
        </div>
      </header>
      <p className="mr-running__tip">
        <Sparkles size={13} aria-hidden="true" /> 示例运行：以下步骤与进度均为预置演示，不连接真实模型、不消耗额度；完成后只切换到预置示例结果。
      </p>

      {failed ? (
        <div className="mr-run-error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>示例运行失败</strong>
            <p>{running.error}</p>
          </div>
          <button
            type="button"
            className="mr-btn mr-btn--primary mr-btn--sm"
            onClick={() => dispatch({ type: 'running-retry' })}
          >
            <RefreshCw size={14} aria-hidden="true" /> 重新开始示例进度
          </button>
        </div>
      ) : null}

      <div className="mr-run-card" data-status={failed ? 'failed' : 'running'}>
        <header className="mr-run-card__head">
          <div>
            <div className="mr-run-card__title">{title.card}</div>
            <div className="mr-run-card__sub">
              {failed ? '失败示例' : `示例阶段 ${Math.min(running.stage + 1, defs.length)} / ${defs.length}`}
            </div>
          </div>
          <span className={`mr-badge${failed ? ' mr-badge--failed' : ' mr-badge--ok'}`}>
            {failed ? '示例失败' : (
              <>
                <Loader2 size={12} className="mr-spin" aria-hidden="true" /> 示例生成中
              </>
            )}
          </span>
        </header>
        <div className="mr-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="示例进度">
          <span className={`mr-progress__fill${failed ? ' mr-progress__fill--failed' : ''}`} style={{ width: `${progress}%` }} />
        </div>
        <ol className="mr-stages">
          {defs.map((stage, index) => {
            const done = index < running.stage
            const active = index === running.stage && !failed
            const failedHere = index === Math.min(running.stage, defs.length - 1) && failed
            return (
              <li
                key={stage.id}
                className={`mr-stage${done ? ' is-done' : ''}${active ? ' is-active' : ''}${failedHere ? ' is-failed' : ''}`}
              >
                <span className="mr-stage__icon" aria-hidden="true">
                  {done ? (
                    <Check size={13} />
                  ) : failedHere ? (
                    <AlertTriangle size={13} />
                  ) : active ? (
                    <Loader2 size={13} className="mr-spin" />
                  ) : (
                    index + 1
                  )}
                </span>
                <div className="mr-stage__body">
                  <div className="mr-stage__name">
                    <strong>{stage.roleName}</strong>
                    <span className="mr-chip">{stage.roleTag}</span>
                  </div>
                  <p>{stage.headline}</p>
                </div>
                <span className="mr-stage__state">
                  {done ? '已完成' : failedHere ? '示例失败' : active ? '进行中' : '等待中'}
                </span>
              </li>
            )
          })}
        </ol>
        <p className="mr-run-card__note">示例已完成 {doneCount} / {defs.length} 个阶段（预置进度，不代表真实模型执行）。</p>
      </div>

      <details className="mr-context mr-context--stream">
        <summary>查看示例输出片段（不是实时模型输出）</summary>
        <pre className="mr-context__text">{streamSample}</pre>
      </details>
    </div>
  )
}
