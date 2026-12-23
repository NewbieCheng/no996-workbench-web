/**
 * Controlled NavEditor footer: reset draft, cancel and commit triggers.
 */
import { Check, RotateCcw, X } from 'lucide-react'

export interface NavEditorFooterProps {
  readonly describedBy?: string
  readonly onReset: () => void
  readonly onCancel: () => void
  readonly onCommit: () => void
}

export function NavEditorFooter({ describedBy, onReset, onCancel, onCommit }: NavEditorFooterProps) {
  return (
    <footer className="no996-nav-editor__footer">
      <button
        type="button"
        className="no996-nav-editor__btn no996-nav-editor__btn--ghost"
        onClick={onReset}
        data-no996-nav-action="reset"
      >
        <RotateCcw size={14} strokeWidth={1.85} aria-hidden="true" />
        <span>恢复默认</span>
      </button>
      <span className="no996-nav-editor__footerEnd">
        <button
          type="button"
          className="no996-nav-editor__btn"
          onClick={onCancel}
          data-no996-nav-action="cancel"
        >
          <X size={14} strokeWidth={1.9} aria-hidden="true" />
          <span>取消</span>
        </button>
        <button
          type="button"
          className="no996-nav-editor__btn no996-nav-editor__btn--primary"
          onClick={onCommit}
          data-no996-nav-action="done"
          aria-describedby={describedBy}
        >
          <Check size={15} strokeWidth={2.1} aria-hidden="true" />
          <span>完成</span>
        </button>
      </span>
    </footer>
  )
}
