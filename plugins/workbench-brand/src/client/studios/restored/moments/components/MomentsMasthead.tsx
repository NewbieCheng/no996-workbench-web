import type { MomentsRunState } from '../options.ts'

export interface MomentsMastheadProps {
  readonly titleId: string
  readonly candidateCount: number
  readonly scheduleCount: number
  readonly runState: MomentsRunState
  /** True only when the host reports a ready execution channel. */
  readonly ready: boolean
}

const RUN_LABEL: Readonly<Record<Exclude<MomentsRunState, 'idle'>, string>> = {
  running: '生成中',
  cancelled: '已取消',
  error: '上次失败',
  done: '两版已就绪',
}

/**
 * Editorial masthead for the Moments desk. Purely presentational: every
 * number and status comes from real page state supplied by the session.
 */
export function MomentsMasthead({
  titleId,
  candidateCount,
  scheduleCount,
  runState,
  ready,
}: MomentsMastheadProps) {
  const runLabel = runState === 'idle'
    ? (ready ? '就绪 · 待生成' : '执行未就绪')
    : RUN_LABEL[runState]

  return (
    <header className="mm-masthead">
      <div className="mm-masthead__bar">
        <span className="mm-masthead__kicker">MOMENTS DESK · 今日朋友圈编辑台</span>
        <span className="mm-masthead__folio">本地草稿 · 手动发布</span>
      </div>
      <div className="mm-masthead__row">
        <div className="mm-masthead__lead">
          <h2 id={titleId} className="mm-masthead__title">今天想发点什么？</h2>
          <p className="mm-masthead__lede">
            先把今天的经历、一个感受或一个观点写下来，再从右边挑一版最像你的话；发布由你手动完成。
          </p>
        </div>
        <dl className="mm-masthead__stats" aria-label="当前编辑台概览">
          <div className="mm-stat">
            <dt>候选</dt>
            <dd>
              <strong className="mm-stat__num">{candidateCount}</strong>
              <span className="mm-stat__unit">/ 2 版</span>
            </dd>
          </div>
          <div className="mm-stat">
            <dt>待发布安排</dt>
            <dd>
              <strong className="mm-stat__num">{scheduleCount}</strong>
              <span className="mm-stat__unit">条</span>
            </dd>
          </div>
          <div className={`mm-stat mm-stat--run${runState === 'running' ? ' is-live' : runState === 'error' ? ' is-error' : ''}`}>
            <dt>AI 执行</dt>
            <dd>
              <span className="mm-runDot" aria-hidden="true" />
              <span className="mm-stat__run" data-moments-desk-run="">{runLabel}</span>
            </dd>
          </div>
        </dl>
      </div>
    </header>
  )
}
