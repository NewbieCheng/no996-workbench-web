import type { PersonaDraft, PersonaSeedCard } from '../types.ts'
import { formatPersonaCardTime } from '../archive.ts'

export interface PersonaCardView {
  readonly seed: PersonaSeedCard
  readonly draft: PersonaDraft
  readonly filled: number
  readonly total: number
  readonly updatedAt: number
  readonly hasSavedVersion: boolean
  readonly dirty: boolean
}

export function PersonaCardTile({
  card,
  index,
  active,
  onSelect,
}: {
  readonly card: PersonaCardView
  readonly index: number
  readonly active: boolean
  readonly onSelect: () => void
}) {
  const percent = card.total > 0 ? Math.round((card.filled / card.total) * 100) : 0
  const timeLabel = card.dirty
    ? '未保存修改'
    : `${card.hasSavedVersion ? '最近更新' : '内置基准'} ${formatPersonaCardTime(card.updatedAt)}`
  return (
    <button
      type="button"
      className={`persona-card-tile${active ? ' is-active' : ''}${card.seed.isDefault ? ' is-default' : ''}`}
      data-persona-card={card.seed.id}
      aria-pressed={active}
      onClick={onSelect}
    >
      <span className="persona-card-tile__top">
        <span className="persona-card-tile__index" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="persona-card-tile__title">{card.seed.name}</span>
      </span>
      <span className="persona-card-tile__tagline">{card.seed.tagline}</span>
      <span className="persona-card-tile__tags">
        {card.seed.styleTags.map((tag) => (
          <span key={tag} className="persona-card-tile__styleTag">{tag}</span>
        ))}
      </span>
      <span className="persona-card-tile__progress">
        <span
          className="persona-card-tile__progressBar"
          role="progressbar"
          aria-label={`${card.seed.name} 已填写 ${card.filled} / ${card.total} 项`}
          aria-valuemin={0}
          aria-valuemax={card.total}
          aria-valuenow={card.filled}
        >
          <span className="persona-card-tile__progressFill" style={{ width: `${percent}%` }} />
        </span>
        <span className="persona-card-tile__progressText">已填写 {card.filled}/{card.total} 项</span>
      </span>
      <span className="persona-card-tile__foot">
        <time dateTime={new Date(card.updatedAt).toISOString()}>{timeLabel}</time>
        {active ? <span className="persona-card-tile__active">当前编辑</span> : null}
      </span>
    </button>
  )
}
