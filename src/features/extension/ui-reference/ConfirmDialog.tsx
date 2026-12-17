import { AlertTriangle } from 'lucide-react'

export interface ExtensionConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

/** 页面内预览确认弹层：只确认当前页面的内存示例操作，不执行真实删除或写入。 */
export default function ExtensionConfirmDialog({
  title,
  message,
  confirmLabel,
  tone = 'danger',
  onConfirm,
  onCancel,
}: ExtensionConfirmDialogProps) {
  return (
    <div className="extref-modal-backdrop" role="presentation">
      <div
        className="extref-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="extref-confirm-title"
        aria-describedby="extref-confirm-desc"
      >
        <div className="extref-modal__icon" aria-hidden="true">
          <AlertTriangle size={20} />
        </div>
        <h3 id="extref-confirm-title" className="extref-modal__title">
          {title}
        </h3>
        <p id="extref-confirm-desc" className="extref-modal__text">
          {message}
        </p>
        <div className="extref-modal__actions">
          <button type="button" className="extref-btn extref-btn--outline extref-btn--sm" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className={`extref-btn extref-btn--sm ${tone === 'danger' ? 'extref-btn--danger' : 'extref-btn--primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
