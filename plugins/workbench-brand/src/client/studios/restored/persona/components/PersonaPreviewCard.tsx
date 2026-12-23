import { IconPanelLeftClose } from './icons.tsx'

export interface PreviewField {
  readonly id: string
  readonly label: string
  readonly value: string
}

export function PersonaPreviewCard({
  fields,
  filled,
  total,
  summaryTitle,
  summaryTag,
  stepHint,
  modeLabel,
  refLabel,
  isDefaultRef,
  onCollapse,
}: {
  readonly fields: readonly PreviewField[]
  readonly filled: number
  readonly total: number
  readonly summaryTitle: string
  readonly summaryTag: string
  readonly stepHint: string
  readonly modeLabel: string
  readonly refLabel: string | null
  readonly isDefaultRef: boolean
  readonly onCollapse?: () => void
}) {
  const progressLabel = `已填写 ${filled} / ${total} 项`
  return (
    <section className="persona-profile-card" aria-label="创作者定位预览">
      <header className="persona-profile-card__header">
        <div className="persona-profile-card__eyebrow">
          {onCollapse ? (
            <button
              type="button"
              className="persona-profile-card__collapse"
              aria-label="收起人设卡"
              onClick={onCollapse}
            >
              <IconPanelLeftClose size={15} />
            </button>
          ) : (
            <span className="persona-profile-card__collapseSpacer" aria-hidden="true" />
          )}
          <span className="persona-profile-card__heading">创作者定位</span>
          <div className="persona-profile-card__header-actions">
            {isDefaultRef ? <span className="persona-badge persona-badge--default">默认</span> : null}
            <span className="persona-badge persona-badge--mode">{modeLabel}</span>
          </div>
        </div>
      </header>
      <div className="persona-profile-card__content">
        <div className="persona-profile-card__summary persona-profile-card__summary--static">
          <div className="persona-profile-card__summary-leading">
            <p className="persona-profile-card__summary-title">
              <strong>{summaryTitle}</strong>
            </p>
            <div className="persona-profile-card__summary-meta">
              <span className="persona-profile-card__summary-tag">{summaryTag}</span>
              <span className="persona-profile-card__summary-divider" aria-hidden="true" />
              <span
                className="persona-profile-card__summary-progress"
                role="progressbar"
                aria-label={progressLabel}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={filled}
              >
                {progressLabel}
              </span>
            </div>
          </div>
        </div>
        {refLabel ? (
          <p className="persona-profile-card__refLine">
            引用人设：<strong>{refLabel}</strong>
          </p>
        ) : null}
        {isDefaultRef ? (
          <p className="persona-profile-card__default-hint">
            这是当前空间标注的默认人设；其他创作页会优先引用它。
          </p>
        ) : null}
        <p className="persona-profile-card__step-hint">当前步骤：{stepHint}</p>
        <dl className="persona-profile-card__fields">
          {fields.map((field) => (
            <div key={field.id} className="persona-profile-card__field">
              <dt>{field.label}</dt>
              <dd>{field.value.trim() || <span>待填写</span>}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
