/**
 * 创作流程说明：只展示角色分工参考与当前执行阶段，不伪造分阶段进度。
 */
import { PROCESS_STAGES } from '../config.ts'
import { Icon } from '../icons.tsx'
import type { ScriptMode } from '../types.ts'

export interface ProcessPanelProps {
  readonly mode: ScriptMode
  readonly phase: string
  readonly originAi: boolean
}

export function ProcessPanel({ mode, phase, originAi }: ProcessPanelProps) {
  const badge = phase === 'running'
    ? '执行中'
    : phase === 'pending'
      ? '等待官方会话'
      : phase === 'cancelled'
        ? '已取消'
        : phase === 'error'
          ? '执行失败'
          : originAi
            ? '官方结果已回填'
            : '未执行'
  return (
    <section className="slr-process" aria-label="创作流程">
      <div className="slr-process__head">
        <h3>
          <Icon name="sparkles" size={16} />
          创作过程
          <span className="slr-process__badge">{badge}</span>
        </h3>
        <span className="slr-timechip">仅展示角色分工参考，不伪造分阶段进度</span>
      </div>
      <ol className="slr-process__flow">
        {PROCESS_STAGES.map((stage) => (
          <li key={stage.no} className="slr-process__step">
            <b>{stage.no}</b>
            {stage.name}
          </li>
        ))}
      </ol>
      <p className="slr-process__hint">
        {originAi
          ? '上方脚本由一次官方会话返回并回填；本页不展示未回传的分阶段状态，也不会伪造完成记录、时间码或指标。'
          : mode === 'video'
            ? '本页通过一次官方会话生成视频脚本；不会伪造预填、策划、结构、编剧、校验或评审的分阶段状态。'
            : '本页通过一次官方会话生成直播脚本；不会伪造策划、结构、编剧、校验或评审的分阶段状态。'}
      </p>
      <details className="slr-process__details">
        <summary className="slr-process__summary">
          <Icon name="list" size={14} />
          看看这一稿是怎么做出来的
        </summary>
        <ul className="slr-process__rows">
          {PROCESS_STAGES.map((stage) => (
            <li key={stage.no} className="slr-process__row">
              <span>
                <b>{stage.no}</b>
                {stage.name}
                <em>{stage.tag}</em>
              </span>
              <small>{phase === 'running' ? '执行中' : '未回传分阶段状态'}</small>
            </li>
          ))}
        </ul>
      </details>
    </section>
  )
}
