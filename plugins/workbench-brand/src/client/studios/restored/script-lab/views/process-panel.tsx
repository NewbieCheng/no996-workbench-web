/**
 * Honest run-process panel. It renders only steps observed in the official
 * execution bridge snapshot and says so when no snapshot was provided; it
 * never shows a fixed role/stage list, fake percentages, or timers.
 */
import { Icon } from '../icons.tsx'
import {
  formatRunStepClock,
  scriptRunPhaseLabel,
  scriptRunStepSourceLabel,
} from '../run-steps.ts'
import type { ScriptMode, ScriptRunSnapshotView } from '../types.ts'

export interface ProcessPanelProps {
  readonly mode: ScriptMode
  readonly phase: string
  readonly originAi: boolean
  /** Real snapshot from the execution bridge/host; absent means no steps are shown. */
  readonly runSnapshot?: ScriptRunSnapshotView | null
  /** True while an AI result is staged as a candidate awaiting apply/discard. */
  readonly reviewing?: boolean
}

function fallbackBadge(phase: string, originAi: boolean): string {
  if (phase === 'running') return '执行中'
  if (phase === 'pending') return '等待确认或官方返回'
  if (phase === 'cancelled') return '已取消'
  if (phase === 'error') return '执行失败'
  if (originAi) return '官方结果已回填'
  return '未执行'
}

export function ProcessPanel({
  mode,
  phase,
  originAi,
  runSnapshot = null,
  reviewing = false,
}: ProcessPanelProps) {
  const steps = runSnapshot?.steps ?? []
  const snapshotBadge = runSnapshot?.phase ? scriptRunPhaseLabel(runSnapshot.phase) : ''
  const badge = reviewing ? '等待你复核候选' : snapshotBadge || fallbackBadge(phase, originAi)
  const modeHint = mode === 'video'
    ? '本页只输出脚本文本，不生成视频成片、配音或数字人；未满足能力与成片回读时不显示视频交付。'
    : '本页只输出直播脚本与提词稿，不生成无依据的价格或库存，也不会自动开播。'
  const resultHint = originAi ? '上方结果由官方会话返回并回填。' : ''
  let emptyHint: string
  if (reviewing) {
    emptyHint = 'AI 结果已暂存为候选；在上方候选区核对原内容与建议后，选择采用或放弃。'
  } else if (runSnapshot) {
    emptyHint = '官方执行桥当前没有回传可展示的步骤。'
  } else if (phase === 'running') {
    emptyHint = '执行中；尚未收到可展示的步骤。'
  } else if (originAi) {
    emptyHint = '本次结果已回填，但宿主没有向本页提供执行步骤快照；不伪造步骤或进度。'
  } else {
    emptyHint = '还没有运行步骤；手动编辑不会产生执行步骤。'
  }
  return (
    <section className="slr-process" aria-label="创作过程">
      <div className="slr-process__head">
        <h3>
          <Icon name="sparkles" size={16} />
          创作过程
          <span className="slr-process__badge">{badge}</span>
        </h3>
        <span className="slr-timechip">只展示官方执行桥回传的步骤，不伪造进度</span>
      </div>
      {steps.length > 0 ? (
        <ol className="slr-process__flow">
          {steps.map((step, index) => (
            <li key={step.id} className="slr-process__step" data-run-step-id={step.id}>
              <b>{index + 1}</b>
              {step.message}
            </li>
          ))}
        </ol>
      ) : (
        <p className="slr-process__hint" role="status">{emptyHint}</p>
      )}
      <p className="slr-process__hint">{resultHint}{modeHint}</p>
      {steps.length > 0 ? (
        <details className="slr-process__details">
          <summary className="slr-process__summary">
            <Icon name="list" size={14} />
            查看真实步骤明细
          </summary>
          <ul className="slr-process__rows">
            {steps.map((step, index) => {
              const clock = formatRunStepClock(step.at)
              return (
                <li key={step.id} className="slr-process__row">
                  <span>
                    <b>{index + 1}</b>
                    {step.message}
                    <em>{scriptRunStepSourceLabel(step.source)}</em>
                  </span>
                  <small>
                    {scriptRunPhaseLabel(step.phase)}
                    {clock ? ` · ${clock}` : ''}
                  </small>
                </li>
              )
            })}
          </ul>
        </details>
      ) : null}
    </section>
  )
}
