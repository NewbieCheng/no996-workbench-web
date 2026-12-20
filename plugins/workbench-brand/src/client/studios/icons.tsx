/** Self-contained line glyphs for the 17 studio pages (no icon dependency). */
import type { ReactNode } from 'react'
import type { StudioIconName } from './types.ts'

const ICONS: Record<StudioIconName, ReactNode> = {
  persona: (
    <>
      <circle cx="10" cy="7" r="2.6" />
      <path d="M5 16.2c.6-2.6 2.4-3.9 5-3.9s4.4 1.3 5 3.9" />
    </>
  ),
  product: (
    <>
      <path d="M4 7.2 10 4l6 3.2v5.6L10 16l-6-3.2z" />
      <path d="M4 7.2 10 10.4l6-3.2" />
      <path d="M10 10.4V16" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="13" height="11" rx="2.4" />
      <circle cx="7.6" cy="8.4" r="1.2" />
      <path d="M4.5 14l3.6-3.4 2.6 2.4 2-1.8 3 2.8" />
    </>
  ),
  poster: (
    <>
      <rect x="4.5" y="3.5" width="11" height="13" rx="1.8" />
      <path d="M7.2 7h5.6M7.2 10h5.6M7.2 13h3.4" />
    </>
  ),
  remake: (
    <>
      <rect x="3" y="5" width="9" height="9" rx="2" />
      <circle cx="6.4" cy="8.2" r="1" />
      <path d="M3.8 12.6 6.2 10.4l1.8 1.6" />
      <path d="M13 6.6h3.2l-1.3-1.3M16.2 13.4H13l1.3 1.3" />
    </>
  ),
  detail: (
    <>
      <rect x="3.5" y="4" width="13" height="12" rx="2" />
      <path d="M9.5 4v12M11.6 7.6h2.9M11.6 10h2.9M11.6 12.4h1.9" />
    </>
  ),
  position: (
    <>
      <circle cx="10" cy="10" r="5.6" />
      <circle cx="10" cy="10" r="1.6" />
      <path d="M10 2.8v2.4M10 14.8v2.4M2.8 10h2.4M14.8 10h2.4" />
    </>
  ),
  titles: (
    <>
      <path d="M3.8 6.2h7.4M7.5 6.2v8" />
      <path d="M14.7 4.6l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
      <path d="M12.8 14.8h4" />
    </>
  ),
  video: (
    <>
      <rect x="3.5" y="5" width="13" height="10" rx="2.2" />
      <path d="M8.5 8l4 2-4 2z" />
    </>
  ),
  live: (
    <>
      <circle cx="10" cy="10" r="2.1" />
      <path d="M6.5 6.5a5 5 0 0 0 0 7M13.5 6.5a5 5 0 0 1 0 7" />
      <path d="M4.2 4.2a8.2 8.2 0 0 0 0 11.6M15.8 4.2a8.2 8.2 0 0 1 0 11.6" />
    </>
  ),
  xiaohongshu: (
    <>
      <rect x="4" y="3.5" width="12" height="13" rx="2.4" />
      <path d="M7 7.4h6M7 10.4h6M7 13.4h4" />
    </>
  ),
  wechat: (
    <>
      <rect x="4" y="3.5" width="12" height="13" rx="2" />
      <path d="M7.2 7.4h5.6M7.2 10.4h5.6M7.2 13.4h3.4" />
    </>
  ),
  moments: (
    <>
      <path d="M4 6.2c0-1 .8-1.8 1.8-1.8h8.4c1 0 1.8.8 1.8 1.8v5c0 1-.8 1.8-1.8 1.8H9l-3.2 2.6v-2.6h-.2C4.7 13 4 12.2 4 11.2z" />
      <circle cx="7.6" cy="9.1" r=".9" fill="currentColor" stroke="none" />
      <circle cx="10" cy="9.1" r=".9" fill="currentColor" stroke="none" />
      <circle cx="12.4" cy="9.1" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  copy: (
    <>
      <path d="M4.5 5.5h11M4.5 9h8M4.5 12.5h5.5" />
      <path d="M12.6 12.2l3.2 0-.6 3.2-2.6-3.2z" />
    </>
  ),
  voice: (
    <>
      <rect x="8" y="3.5" width="4" height="7" rx="2" />
      <path d="M5.5 9.5a4.5 4.5 0 0 0 9 0M10 14v2.5M7.5 16.5h5" />
    </>
  ),
  avatar: (
    <>
      <circle cx="9.4" cy="7.2" r="2.6" />
      <path d="M4.4 16.2c.6-2.6 2.4-3.9 5-3.9s4.4 1.3 5 3.9" />
      <circle cx="15.2" cy="5.4" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  materials: (
    <>
      <path d="M3.5 6.2c0-.8.6-1.4 1.4-1.4h3l1.4 1.6h5.8c.8 0 1.4.6 1.4 1.4v6.2c0 .8-.6 1.4-1.4 1.4H4.9c-.8 0-1.4-.6-1.4-1.4z" />
      <path d="M6.4 11.4l2-1.8 1.8 1.6 1.4-1.2 2 1.8" />
    </>
  ),
}

export function StudioIcon({ name, size = 20 }: { readonly name: StudioIconName; readonly size?: number }) {
  return (
    <svg
      className="no996-studio__glyph"
      data-studio-icon={name}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
