/** Brand artwork and small line icons. No external assets or fonts. */

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg
      className="no996-brand-mark"
      data-no996-brand-mark=""
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0.75" y="0.75" width="22.5" height="22.5" rx="7.1" fill="#E96228" />
      <path d="M5.4 14.35a6.6 6.6 0 0 1 13.2 0" stroke="#FFF8F2" strokeWidth="2.15" strokeLinecap="round" />
      <path d="M4.6 17.45h14.8" stroke="#FFF8F2" strokeWidth="2.15" strokeLinecap="round" />
      <circle cx="12" cy="7.55" r="1.15" fill="#FFF8F2" />
    </svg>
  )
}

export function PanelIcon({ size = 18, active = false }: { size?: number; active?: boolean }) {
  const ink = active ? 'var(--no996-accent-ink)' : 'var(--no996-accent)'
  return (
    <svg
      className="no996-sidebar-icon"
      data-no996-sidebar-icon=""
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="1.2"
        y="1.2"
        width="17.6"
        height="17.6"
        rx="5.4"
        fill={active ? 'var(--no996-accent)' : 'var(--no996-accent-soft)'}
      />
      <path d="M4.7 11.5a5.3 5.3 0 0 1 10.6 0" stroke={ink} strokeWidth="1.75" strokeLinecap="round" />
      <path d="M4.2 14.2h11.6" stroke={ink} strokeWidth="1.75" strokeLinecap="round" />
      <circle cx="10" cy="5.35" r="0.95" fill={ink} />
    </svg>
  )
}

export function SparkIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M10 2.6 11.75 7.5 16.8 9.3 11.75 11.1 10 16 8.25 11.1 3.2 9.3 8.25 7.5 10 2.6Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlusIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path d="M10 4.5v11M4.5 10h11" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

export function ChatIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M4.2 5.2c0-.9.7-1.6 1.6-1.6h8.4c.9 0 1.6.7 1.6 1.6v6.3c0 .9-.7 1.6-1.6 1.6H9.1l-3.4 2.6c-.4.3-.9 0-.9-.4V5.2Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path d="M7 8.2h6M7 10.9h3.7" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
    </svg>
  )
}

export function PuzzleIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path
        d="M8.5 3.1a1.7 1.7 0 0 1 3.4 0c0 .5-.2.8-.4 1.1h3.2c.5 0 .9.4.9.9v3.1c.3-.2.7-.4 1.2-.4a1.7 1.7 0 0 1 0 3.4c-.5 0-.9-.2-1.2-.4v3.3c0 .5-.4.9-.9.9h-3.3c.2.3.4.7.4 1.2a1.7 1.7 0 0 1-3.4 0c0-.5.2-.9.4-1.2H5.7a.9.9 0 0 1-.9-.9v-3.3c-.3.2-.7.4-1.2.4a1.7 1.7 0 0 1 0-3.4c.5 0 .9.2 1.2.4V5.1c0-.5.4-.9.9-.9h3.2c-.2-.3-.4-.6-.4-1.1Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SlidersIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false">
      <path d="M4 6.2h12M4 13.8h12" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
      <circle cx="7.6" cy="6.2" r="2" fill="var(--no996-surface, transparent)" stroke="currentColor" strokeWidth="1.45" />
      <circle cx="12.8" cy="13.8" r="2" fill="var(--no996-surface, transparent)" stroke="currentColor" strokeWidth="1.45" />
    </svg>
  )
}

export function ArrowIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
      <path d="M3 8h9.4M8.8 4.2 12.6 8l-3.8 3.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
