export interface CandidatePlaceholderProps {
  readonly kindLabel: string
  readonly versionLabel: string
  /** True once the user has typed a real idea; only changes the waiting copy. */
  readonly hasIdea: boolean
}

/**
 * Waiting slot for a candidate that has not been generated yet. It never
 * contains sample copy or fake scores; it only names the version that will
 * appear after the user asks for generation.
 */
export function CandidatePlaceholder({
  kindLabel,
  versionLabel,
  hasIdea,
}: CandidatePlaceholderProps) {
  return (
    <article className="mm-contentCard mm-contentCard--placeholder">
      <header className="mm-contentCard__head">
        <span className="mm-contentCard__order">{kindLabel} · {versionLabel}</span>
        <span className="mm-demoChip">待生成</span>
      </header>
      <p className="mm-slotHint">
        {hasIdea
          ? '想法已经写下。点「生成朋友圈文案」后，这一版会出现在这里。'
          : '先写下今天的经历或观点，这一版会出现在这里。'}
      </p>
      <div className="mm-slotRule" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
    </article>
  )
}
