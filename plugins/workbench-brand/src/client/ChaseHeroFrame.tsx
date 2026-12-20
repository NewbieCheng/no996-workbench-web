import { useCallback, useEffect, useState, type MouseEvent, type ReactNode } from 'react'

/** Interactive descendants whose clicks belong to the control, not to blank home space. */
const CONTROLS = 'button, a, input, textarea, select, label, [contenteditable], [role="button"], [role="dialog"], [role="menu"], [role="listbox"], [data-composer-card]'

const LETTERS = ['C', 'H', 'A', 'S', 'E'] as const

function isBlankClick(event: MouseEvent<HTMLDivElement>): boolean {
  const target = event.target as Element
  const frame = event.currentTarget
  const selection = window.getSelection()
  return event.button === 0
    && frame.contains(target)
    && target.closest(CONTROLS) === null
    && !(selection !== null && !selection.isCollapsed && frame.contains(selection.anchorNode))
}

export interface ChaseHeroFrameProps {
  hero?: boolean
  children?: ReactNode
}

/**
 * Layout-neutral `conversation.hero.frame` layer rendering a subtle, staggered
 * "CHASE" fade-in / fade-out watermark behind the branded hero logo.
 * Plays automatically when entering the blank home and replays on blank-space click.
 */
export function ChaseHeroFrame({ hero = false, children }: ChaseHeroFrameProps) {
  const [playKey, setPlayKey] = useState(0)

  // Replay whenever transitioning back into the blank home hero state.
  useEffect(() => {
    if (hero) setPlayKey(k => k + 1)
  }, [hero])

  const onClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (hero && isBlankClick(event)) setPlayKey(k => k + 1)
  }, [hero])

  return (
    <div className="no996-chase-layer" onClick={onClick}>
      {hero && (
        <div
          key={playKey}
          className="no996-chase-bg"
          data-no996-chase-bg=""
          aria-hidden="true"
        >
          <span className="no996-chase-word">
            {LETTERS.map((char, index) => (
              <span
                key={`${char}-${index}`}
                className="no996-chase-letter"
                style={{ animationDelay: `${index * 75}ms` }}
              >
                {char}
              </span>
            ))}
          </span>
        </div>
      )}
      {children}
    </div>
  )
}
