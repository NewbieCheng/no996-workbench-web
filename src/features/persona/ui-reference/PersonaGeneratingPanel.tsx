import { Check, CircleDot, Sparkles, X } from 'lucide-react'
import type { PersonaRecord } from './model.ts'

export interface PersonaGeneratingPanelProps {
  record: PersonaRecord
  onFinish: () => void
  onCancel: () => void
}

const STAGES = [
  { id: 'read', label: '读取问卷', detail: '已读取当前填写的人设问卷与补充说明。', state: 'done' as const },
  { id: 'distill', label: '归纳定位', detail: '已从问卷中提取身份、客户与差异化线索。', state: 'done' as const },
  { id: 'compose', label: '形成候选方案', detail: '将载入 3 套定位方案 × 3 套表达风格示例。', state: 'active' as const },
]

/**
 * 示例生成过程面板：不调用任何模型或任务队列，点「查看示例生成结果」后载入本地候选方案。
 */
export function PersonaGeneratingPanel({ record, onFinish, onCancel }: PersonaGeneratingPanelProps) {
  return (
    <section className="pr-generating" data-testid="persona-generating" aria-label="示例生成过程">
      <header className="pr-generating__head">
        <div>
          <span className="pr-eyebrow">UI 预览 · 示例生成</span>
          <h2 className="pr-card-title">正在为「{record.name}」准备示例方案</h2>
          <p className="pr-card-lead">
            这里是界面演示：不会调用模型、Agent 或网络。点击下方按钮即可载入预置的候选方案。
          </p>
        </div>
        <span className="pr-progress-pill">示例生成中</span>
      </header>

      <ol className="pr-generating__stages">
        {STAGES.map((stage, index) => (
          <li key={stage.id} className={`pr-generating__stage is-${stage.state}`}>
            <span className="pr-generating__mark" aria-hidden="true">
              {stage.state === 'done' ? <Check size={14} /> : <CircleDot size={14} />}
            </span>
            <div>
              <p className="pr-generating__stage-title">
                {index + 1}. {stage.label}
              </p>
              <p className="pr-generating__stage-detail">{stage.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="pr-generating__note" role="note">
        <strong>示例结果说明</strong>
        <p>
          候选方案是固定虚构样例：3 套定位方案（A 专业权威型 / B 垂直细分型 / C 实战差异化型）与 3 套账号包装建议（专业型 /
          亲和型 / 差异化型）。生成完成后可在下一步选择并保存主定位与表达风格。
        </p>
      </div>

      <footer className="pr-form-foot">
        <div className="pr-form-foot__left">
          <button type="button" className="pr-btn pr-btn--ghost pr-btn--sm" onClick={onCancel}>
            <X size={14} aria-hidden="true" />
            取消并返回问卷
          </button>
        </div>
        <div className="pr-form-foot__right">
          <button type="button" className="pr-btn pr-btn--primary" onClick={onFinish}>
            <Sparkles size={15} aria-hidden="true" />
            查看示例生成结果
          </button>
        </div>
      </footer>
    </section>
  )
}

export default PersonaGeneratingPanel
