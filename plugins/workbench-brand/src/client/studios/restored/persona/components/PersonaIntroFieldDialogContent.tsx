import { StudioActionBar } from '../../shared/studio-ui.tsx'
import { Button, TextArea } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { PROFILE_TEXT_MAX } from '../options.ts'

export function PersonaIntroFieldDialogContent({
  title,
  value,
  onValueChange,
  onCancel,
  onConfirm,
}: {
  readonly title: string | undefined
  readonly value: string
  readonly onValueChange: (value: string) => void
  readonly onCancel: () => void
  readonly onConfirm: () => void
}) {
  return (
    <div className="persona-create-form">
      <h2>{title}</h2>
      <TextArea
        className="persona-plain-textarea"
        containerClassName="persona-plain-field"
        textareaClassName="persona-create-form__textarea"
        value={value}
        maxLength={PROFILE_TEXT_MAX}
        onChange={(event) => onValueChange(event.target.value)}
      />
      <StudioActionBar>
        <Button
          variant="ghost"
          size="sm"
          className="persona-btn persona-btn--ghost persona-btn--sm"
          onClick={onCancel}
        >
          取消
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="persona-btn persona-btn--primary persona-btn--sm"
          onClick={onConfirm}
        >
          确认此项
        </Button>
      </StudioActionBar>
    </div>
  )
}
