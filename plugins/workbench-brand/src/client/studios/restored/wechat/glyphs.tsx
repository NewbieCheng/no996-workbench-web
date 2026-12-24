/**
 * Inline line-art glyphs for the WeChat article studio.
 *
 * Kept in its own module so static option data stays React-free.
 */
import type { ReactNode } from 'react'
import type { GlyphName } from './options.ts'

const GLYPHS: Record<GlyphName, ReactNode> = {
  sparkles: (
    <>
      <path d="M10 2.5l1.4 3.8 3.8 1.4-3.8 1.4L10 12.9 8.6 9.1 4.8 7.7l3.8-1.4z" />
      <path d="M15.5 12.5l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" />
    </>
  ),
  wand: (
    <>
      <path d="M4 16l8.5-8.5" />
      <path d="M11.5 5.5l3 3" />
      <path d="M5 4v2M4 5h2M15 11v2M14 12h2" />
    </>
  ),
  close: <path d="M5 5l10 10M15 5L5 15" />,
  chevron: <path d="M5.5 7.5L10 12l4.5-4.5" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="13" height="11" rx="2.4" />
      <circle cx="7.6" cy="8.4" r="1.2" />
      <path d="M4.5 14l3.6-3.4 2.6 2.4 2-1.8 3 2.8" />
    </>
  ),
  send: (
    <>
      <path d="M3.5 10l13-6-4.2 12-2.6-4.6z" />
      <path d="M9.7 11.4l2.8-2.8" />
    </>
  ),
  reset: (
    <>
      <path d="M4.5 10a5.5 5.5 0 1 0 1.8-4.1" />
      <path d="M4.2 4.5v3h3" />
    </>
  ),
  shield: (
    <>
      <path d="M10 3l5.2 2v4.3c0 3.2-2 5.6-5.2 7.2-3.2-1.6-5.2-4-5.2-7.2V5z" />
      <path d="M7.4 9.8l1.8 1.8 3.4-3.6" />
    </>
  ),
  tag: (
    <>
      <path d="M4 5.2V4h1.2l8.4 8.4-1.2 1.2z" />
      <path d="M11.4 12.6l3.4-3.4" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="10" height="12" rx="2" />
      <path d="M8 4.2V3h4v1.2M7.8 8h4.4M7.8 11h4.4" />
    </>
  ),
  book: (
    <>
      <path d="M4 4.5h5c1 0 1.8.8 1.8 1.8v9.2c0-.8-.8-1.4-1.8-1.4H4z" />
      <path d="M16 4.5h-5c-1 0-1.8.8-1.8 1.8v9.2c0-.8.8-1.4 1.8-1.4H16z" />
    </>
  ),
  search: (
    <>
      <circle cx="9" cy="9" r="4.5" />
      <path d="M12.4 12.4L16.5 16.5" />
    </>
  ),
  palette: (
    <>
      <path d="M10 3.2a6.8 6.8 0 1 0 0 13.6c1 0 1.5-.7 1.5-1.5 0-.9.6-1.5 1.5-1.5h1.3a2.5 2.5 0 0 0 2.5-2.5c0-4.4-3-8.1-6.8-8.1z" />
      <circle cx="7" cy="8" r=".8" fill="currentColor" stroke="none" />
      <circle cx="10" cy="6.2" r=".8" fill="currentColor" stroke="none" />
      <circle cx="13" cy="8" r=".8" fill="currentColor" stroke="none" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="9" width="10" height="7" rx="1.8" />
      <path d="M7.2 9V7.2a2.8 2.8 0 0 1 5.6 0V9" />
    </>
  ),
}

export function Glyph({ name, size = 13, className = '' }: { readonly name: GlyphName; readonly size?: number; readonly className?: string }) {
  return (
    <svg
      className={`no996-glyph ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPHS[name]}
    </svg>
  )
}
