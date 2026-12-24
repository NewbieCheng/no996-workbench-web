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
        rows={6}
        value={value}
        maxLength={PROFILE_TEXT_MAX}
        aria-label={title ? `${title}的值` : '字段值'}
        data-persona-field-editor=""
        onChange={(event) => onValueChange(event.target.value)}
      />
      <StudioActionBar>
        <Button
          variant="secondary"
          size="sm"
          onClick={onCancel}
        >
          取消
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={onConfirm}
        >
          确认此项
        </Button>
      </StudioActionBar>
    </div>
  )
}
