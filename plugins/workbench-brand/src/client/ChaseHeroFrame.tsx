import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BrandSymbol } from './shell/brand-logo.tsx'

// DSH 0.3.0-rc.4 has no RunningStatus slot. Keep the native clock and shimmer.
function RunningBrand({ frame }: { frame: { current: HTMLDivElement | null } }) {
  const [icon, setIcon] = useState<Element | null>(null)
  useEffect(() => {
    const root = frame.current
    if (!root) return
    let restore = () => {}
    const sync = () => {
      const rows = root.querySelectorAll('[data-chat-running]:not([data-holding])')
      const row = rows.length === 1 ? rows[0] : null
      const shimmer = row?.querySelector(':scope > span > [data-shimmer]')
      const mark = shimmer?.previousElementSibling
      const text = shimmer?.querySelector(':scope > span:first-child > span')?.firstChild
      const copy = shimmer?.querySelector('[data-shimmer-text]')
      const live = row?.querySelector(':scope > [role="status"]')?.firstChild
      if (!mark?.matches('span[aria-hidden="true"]:has(> svg)') || !copy || !(text instanceof Text)
        || !(live instanceof Text) || !/^(深度求索中|正在工作中)$/.test(live.data)
        || !/^(深度求索中|正在工作中)(，|$)/.test(text.data)) {
        restore()
        restore = () => {}
        setIcon(null)
        return
      }
      const replace = (value: string) => value.replace(/^深度求索中(?=，|$)/, '正在工作中')
      const label = replace(text.data)
      if (text.data !== label) text.data = label
      if (live.data === '深度求索中') live.data = '正在工作中'
      if (copy.getAttribute('data-shimmer-text') !== label) copy.setAttribute('data-shimmer-text', label)
      restore = () => {
        if (text.data === label && label.startsWith('正在工作中')) {
          text.data = label.replace(/^正在工作中/, '深度求索中')
          copy.setAttribute('data-shimmer-text', text.data)
        }
        if (live.data === '正在工作中') live.data = '深度求索中'
      }
      setIcon(mark)
    }
    const observer = new MutationObserver(records => {
      if (records.some(record => record.type === 'childList' || record.target.parentElement?.closest('[data-chat-running]'))) sync()
    })
    observer.observe(root, { subtree: true, childList: true, characterData: true })
    sync()
    return () => { observer.disconnect(); restore() }
  }, [frame])
  return icon && createPortal(<BrandSymbol size={16} />, icon)
}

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
  const frame = useRef<HTMLDivElement>(null)

  // Replay whenever transitioning back into the blank home hero state.
  useEffect(() => {
    if (hero) setPlayKey(k => k + 1)
  }, [hero])

  const onClick = useCallback((event: MouseEvent<HTMLDivElement>) => {
    if (hero && isBlankClick(event)) setPlayKey(k => k + 1)
  }, [hero])

  return (
    <div ref={frame} className="no996-chase-layer" onClick={onClick}>
      {!hero && <RunningBrand frame={frame} />}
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
