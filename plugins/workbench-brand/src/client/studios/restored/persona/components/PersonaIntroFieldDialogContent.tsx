import { StudioActionBar } from '../../shared/studio-ui.tsx'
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
      <textarea
        className="persona-create-form__textarea"
        value={value}
        maxLength={PROFILE_TEXT_MAX}
        onChange={(event) => onValueChange(event.target.value)}
      />
      <StudioActionBar>
        <button
          type="button"
          className="persona-btn persona-btn--ghost persona-btn--sm"
          onClick={onCancel}
        >
          取消
        </button>
        <button
          type="button"
          className="persona-btn persona-btn--primary persona-btn--sm"
          onClick={onConfirm}
        >
          确认此项
        </button>
      </StudioActionBar>
    </div>
  )
}
