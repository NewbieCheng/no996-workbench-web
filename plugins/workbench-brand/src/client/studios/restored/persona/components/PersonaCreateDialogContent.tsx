import { StudioActionBar } from '../../shared/studio-ui.tsx'

export function PersonaCreateDialogContent({
  business,
  name,
  onBusinessChange,
  onNameChange,
  onCancel,
  onCreate,
}: {
  readonly business: string
  readonly name: string
  readonly onBusinessChange: (value: string) => void
  readonly onNameChange: (value: string) => void
  readonly onCancel: () => void
  readonly onCreate: () => void
}) {
  return (
    <div className="persona-create-form">
      <h2>新建人设</h2>
      <label>
        <span>所属业务</span>
        <input
          type="text"
          value={business}
          maxLength={40}
          placeholder="选择已有业务，或直接输入新业务"
          onChange={(event) => onBusinessChange(event.target.value)}
        />
      </label>
      <label>
        <span>人设名称</span>
        <input
          type="text"
          value={name}
          maxLength={40}
          placeholder="例如，林峰博士 · 研发顾问"
          onChange={(event) => onNameChange(event.target.value)}
        />
      </label>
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
          disabled={!business.trim() || !name.trim()}
          onClick={onCreate}
        >
          创建并开始
        </button>
      </StudioActionBar>
    </div>
  )
}
