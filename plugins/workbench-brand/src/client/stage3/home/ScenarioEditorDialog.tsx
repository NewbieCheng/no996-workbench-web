import { X } from 'lucide-react'
import { DISPATCH_CARD_STYLE, DISPATCH_OVERLAY_STYLE } from './styles.ts'

export interface ScenarioEditorDialogProps {
  readonly draft: string
  readonly error: string
  readonly onChangeDraft: (value: string) => void
  readonly onCancel: () => void
  readonly onReset: () => void
  readonly onApply: () => void
}

/** Controlled local-only demo scenario JSON editor. */
export function ScenarioEditorDialog({
  draft,
  error,
  onChangeDraft,
  onCancel,
  onReset,
  onApply,
}: ScenarioEditorDialogProps) {
  return (
    <div style={DISPATCH_OVERLAY_STYLE} role="dialog" aria-modal="true" aria-label="替换演示剧本 JSON">
      <div style={DISPATCH_CARD_STYLE}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 15 }}>替换演示剧本数据（JSON）</strong>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={onCancel}><X size={14} /></button>
        </div>
        <p style={{ margin: 0, fontSize: 12, color: 'var(--s3-ink-2)' }}>
          所有部门名称（如商务部、老板部）、岗位节点、步骤、工具调用与最终汇报均可直接修改替换，仅保存在当前浏览器本地。
        </p>
        <textarea
          value={draft}
          onChange={(e) => onChangeDraft(e.currentTarget.value)}
          spellCheck={false}
          style={{ width: '100%', minHeight: 300, fontFamily: 'ui-monospace, Consolas, monospace', fontSize: 11.5, lineHeight: 1.5, padding: 10, borderRadius: 10, border: '1px solid var(--s3-border)', background: 'var(--s3-bg)', color: 'var(--s3-ink)', boxSizing: 'border-box' }}
        />
        {error ? <div role="alert" style={{ color: '#dc2626', fontSize: 12 }}>{error}</div> : null}
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={onReset}>恢复默认剧本</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={onCancel}>取消</button>
            <button type="button" className="no996-s3__btn no996-s3__btn--small no996-s3__btn--primary" data-stage3-demo-apply="" onClick={onApply}>应用并立即生效</button>
          </div>
        </div>
      </div>
    </div>
  )
}
