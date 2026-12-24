/** Small line glyphs owned by the brand shell (uniform 20-grid, 1.5 stroke). */
import type { ReactNode } from 'react'

export interface ShellIconProps {
  size?: number
  active?: boolean
}

function GlyphFrame({ size = 18, active = false, kind, children }: ShellIconProps & { kind: string; children: ReactNode }) {
  return (
    <svg
      className={`no996-side-glyph${active ? ' is-active' : ''}`}
      data-no996-side-icon={kind}
      data-no996-side-icon-active={active ? 'true' : 'false'}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="no996-side-glyph__bg" x="1.2" y="1.2" width="17.6" height="17.6" rx="5.4" />
      {children}
    </svg>
  )
}

/** 总控台: four calm panes, no letterform mark. */
export function ControlIcon({ size = 18, active = false }: ShellIconProps) {
  return (
    <GlyphFrame size={size} active={active} kind="control">
      <rect className="no996-side-glyph__stroke" x="5.2" y="5.2" width="4" height="4" rx="1.1" strokeWidth="1.45" />
      <rect className="no996-side-glyph__stroke" x="10.8" y="5.2" width="4" height="4" rx="1.1" strokeWidth="1.45" />
      <rect className="no996-side-glyph__stroke" x="5.2" y="10.8" width="4" height="4" rx="1.1" strokeWidth="1.45" />
      <rect className="no996-side-glyph__dot" x="11.6" y="11.6" width="2.4" height="2.4" rx="0.9" />
    </GlyphFrame>
  )
}

/** Settings section glyph for the sidebar editor. */
export function SidebarLayoutIcon({ size = 18, active = false }: ShellIconProps) {
  return (
    <GlyphFrame size={size} active={active} kind="sidebar">
      <rect className="no996-side-glyph__stroke" x="4.4" y="4.6" width="11.2" height="10.8" rx="2" strokeWidth="1.45" />
      <path className="no996-side-glyph__stroke" d="M8 4.8v10.4" strokeWidth="1.45" strokeLinecap="round" />
      <circle className="no996-side-glyph__dot" cx="6.3" cy="7.3" r="0.8" />
      <circle className="no996-side-glyph__dot" cx="6.3" cy="9.9" r="0.8" />
      <circle className="no996-side-glyph__dot" cx="6.3" cy="12.5" r="0.8" />
    </GlyphFrame>
  )
}
