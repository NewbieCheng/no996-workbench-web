/**
 * Controlled NavEditor footer: reset draft, cancel and commit triggers.
 */
import { Check, RotateCcw, X } from 'lucide-react'
import { Button } from '../../../../../../shared/workbench-ui/client/ui.tsx'

export interface NavEditorFooterProps {
  readonly describedBy?: string
  readonly onReset: () => void
  readonly onCancel: () => void
  readonly onCommit: () => void
}

export function NavEditorFooter({ describedBy, onReset, onCancel, onCommit }: NavEditorFooterProps) {
  return (
    <footer className="no996-nav-editor__footer">
      <Button
        variant="ghost"
        className="no996-nav-editor__btn no996-nav-editor__btn--ghost"
        onClick={onReset}
        data-no996-nav-action="reset"
        icon={<RotateCcw size={14} strokeWidth={1.85} aria-hidden="true" />}
      >
        恢复默认
      </Button>
      <span className="no996-nav-editor__footerEnd">
        <Button
          variant="outline"
          className="no996-nav-editor__btn"
          onClick={onCancel}
          data-no996-nav-action="cancel"
          icon={<X size={14} strokeWidth={1.9} aria-hidden="true" />}
        >
          取消
        </Button>
        <Button
          variant="primary"
          className="no996-nav-editor__btn no996-nav-editor__btn--primary"
          onClick={onCommit}
          data-no996-nav-action="done"
          aria-describedby={describedBy}
          icon={<Check size={15} strokeWidth={2.1} aria-hidden="true" />}
        >
          完成
        </Button>
      </span>
    </footer>
  )
}
