/**
 * Small inline SVG glyphs that belong only to the sidebar chrome.
 */
export function CollapseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.2" y="2.8" width="13.6" height="12.4" rx="2.4" />
      <path d="M6.8 2.8v12.4" />
    </svg>
  )
}

export function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`no996-l4-bucket__chevron${open ? ' is-open' : ''}`}
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4.2 6.2 8 10l3.8-3.8" />
    </svg>
  )
}
