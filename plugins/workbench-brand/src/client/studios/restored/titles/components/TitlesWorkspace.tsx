import { RELAY_STAGES } from '../options.ts'

/** Placeholder metrics: never fabricates numbers before real results exist. */
export function TitlesMetrics() {
  return (
    <dl className="tl-metrics" aria-label="标题方案指标">
      <div className="tl-metric">
        <dt>首选综合分</dt>
        <dd className="tl-metric__value">—</dd>
        <span className="tl-metric__hint">阈值 85 · 尚无结果</span>
      </div>
      <div className="tl-metric">
        <dt>预估点击率</dt>
        <dd className="tl-metric__value">—</dd>
        <span className="tl-metric__hint">模型评审预估，非真实数据</span>
      </div>
      <div className="tl-metric">
        <dt>可信度</dt>
        <dd className="tl-metric__value">—</dd>
        <span className="tl-metric__hint">0–100</span>
      </div>
      <div className="tl-metric">
        <dt>最优曲线</dt>
        <dd className="tl-metric__value">—</dd>
        <span className="tl-metric__hint">尚无候选</span>
      </div>
      <div className="tl-metric">
        <dt>迭代轮次</dt>
        <dd className="tl-metric__value">—</dd>
        <span className="tl-metric__hint">上限 3 轮</span>
      </div>
    </dl>
  )
}

/** Static relay stage explainer; only a流程 preview, never real results. */
export function TitlesRelay() {
  return (
    <aside className="tl-relay" aria-label="接力过程">
      <div className="tl-relay__head">
        <h2 className="tl-relay__title">接力过程</h2>
        <p className="tl-hint">点任意一步看它的原理与产出摘要；提示词属内部实现，不展示。</p>
      </div>
      <div className="tl-relay__round">
        <span className="tl-roundChip">第 0 轮 · 待接入</span>
        <span className="tl-relay__roundHint">尚未运行，接入 AI 对话后由官方对话执行</span>
      </div>
      <ol className="tl-stages">
        {RELAY_STAGES.map((stage) => (
          <li key={stage.id} className="tl-stage">
            <span className="tl-stage__num" aria-hidden="true">
              {stage.order}
            </span>
            <div className="tl-stage__head">
              <span className="tl-stage__role">{stage.roleName}</span>
              <span className="tl-stage__tag">{stage.roleTag}</span>
              <span className="tl-stage__status">待接入</span>
            </div>
            <p className="tl-stage__principle">{stage.principle}</p>
          </li>
        ))}
      </ol>
    </aside>
  )
}
