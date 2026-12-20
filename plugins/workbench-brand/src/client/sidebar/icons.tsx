/** Line glyphs for the additive `sidebar.panellist` entries. */
import type { ReactNode } from 'react'

interface GlyphProps {
  size?: number
  active?: boolean
}

function GlyphFrame({
  size = 18,
  active = false,
  kind,
  children,
}: GlyphProps & { kind: 'agents' | 'tools' | 'projects'; children: ReactNode }) {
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

export function AgentsIcon({ size = 18, active = false }: GlyphProps) {
  return (
    <GlyphFrame size={size} active={active} kind="agents">
      <circle className="no996-side-glyph__stroke" cx="10" cy="7.4" r="2.1" strokeWidth="1.5" />
      <path className="no996-side-glyph__stroke" d="M6.3 14c.5-1.8 1.9-2.8 3.7-2.8s3.2 1 3.7 2.8" strokeWidth="1.5" strokeLinecap="round" />
      <circle className="no996-side-glyph__dot" cx="4.6" cy="9.3" r="1" />
      <circle className="no996-side-glyph__dot" cx="15.4" cy="9.3" r="1" />
    </GlyphFrame>
  )
}

export function ToolsIcon({ size = 18, active = false }: GlyphProps) {
  return (
    <GlyphFrame size={size} active={active} kind="tools">
      <path className="no996-side-glyph__stroke" d="M10 4.9 14 7.2v4.6L10 14.1 6 11.8V7.2z" strokeWidth="1.45" strokeLinejoin="round" />
      <circle className="no996-side-glyph__stroke" cx="10" cy="9.5" r="1.7" strokeWidth="1.45" />
    </GlyphFrame>
  )
}

export function ProjectsIcon({ size = 18, active = false }: GlyphProps) {
  return (
    <GlyphFrame size={size} active={active} kind="projects">
      <path
        className="no996-side-glyph__stroke"
        d="M4.4 6.3c0-.7.5-1.2 1.2-1.2h2.5l1.4 1.5h4.9c.7 0 1.2.5 1.2 1.2v5.4c0 .7-.5 1.2-1.2 1.2H5.6c-.7 0-1.2-.5-1.2-1.2z"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <path className="no996-side-glyph__stroke" d="M4.6 8.4h10.8" strokeWidth="1.3" strokeLinecap="round" />
    </GlyphFrame>
  )
}
