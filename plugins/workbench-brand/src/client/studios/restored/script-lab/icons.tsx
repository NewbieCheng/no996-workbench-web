/**
 * 视频脚本 / 直播脚本内联 SVG 图标，无外部依赖。
 */
import type { ReactNode } from 'react'

export type IconName =
  | 'chevron'
  | 'copy'
  | 'refresh'
  | 'trash'
  | 'plus'
  | 'play'
  | 'pause'
  | 'user'
  | 'expand'
  | 'sparkles'
  | 'clapper'
  | 'left'
  | 'right'
  | 'close'
  | 'list'
  | 'download'
  | 'up'
  | 'down'

export function Icon({ name, size = 14, className }: { readonly name: IconName; readonly size?: number; readonly className?: string }) {
  let body: ReactNode = null
  switch (name) {
    case 'chevron':
      body = <path d="M5 7.5l5 5 5-5" />
      break
    case 'copy':
      body = (
        <>
          <rect x="7" y="7" width="9" height="9" rx="2" />
          <path d="M5 13h-.5A1.5 1.5 0 0 1 3 11.5v-7A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5V5" />
        </>
      )
      break
    case 'refresh':
      body = (
        <>
          <path d="M16 10a6 6 0 1 1-1.8-4.3" />
          <path d="M16 4v4h-4" />
        </>
      )
      break
    case 'trash':
      body = <path d="M4 6h12M8 6V4h4v2M6 6l.7 10h6.6L14 6M8.5 9v4M11.5 9v4" />
      break
    case 'plus':
      body = <path d="M10 4v12M4 10h12" />
      break
    case 'play':
      body = <path d="M7 4.5l8 5.5-8 5.5z" fill="currentColor" stroke="none" />
      break
    case 'pause':
      body = <path d="M7 5v10M13 5v10" />
      break
    case 'user':
      body = (
        <>
          <circle cx="10" cy="7" r="2.8" />
          <path d="M4.5 16.5c.6-2.8 2.5-4.2 5.5-4.2s4.9 1.4 5.5 4.2" />
        </>
      )
      break
    case 'expand':
      body = <path d="M7 3.5H3.5V7M13 3.5h3.5V7M7 16.5H3.5V13M13 16.5h3.5V13" />
      break
    case 'sparkles':
      body = (
        <>
          <path d="M10 3l1.1 3.1L14 7.2l-2.9 1.1L10 11.4 8.9 8.3 6 7.2l2.9-1.1z" />
          <path d="M15.2 12.4l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6z" />
        </>
      )
      break
    case 'clapper':
      body = (
        <>
          <rect x="3" y="7" width="14" height="9" rx="1.6" />
          <path d="M3.5 7l1.6-3 12 2.4-1.2 2.6" />
        </>
      )
      break
    case 'left':
      body = <path d="M12 4.5L6.5 10l5.5 5.5" />
      break
    case 'right':
      body = <path d="M8 4.5l5.5 5.5L8 15.5" />
      break
    case 'close':
      body = <path d="M5 5l10 10M15 5L5 15" />
      break
    case 'list':
      body = <path d="M5 6h10M5 10h10M5 14h7" />
      break
    case 'download':
      body = (
        <>
          <path d="M10 3.5v9.5" />
          <path d="M6.5 9.5L10 13l3.5-3.5" />
          <path d="M4 15.5h12" />
        </>
      )
      break
    case 'up':
      body = <path d="M10 15.5V4.5M5.5 9L10 4.5 14.5 9" />
      break
    case 'down':
      body = <path d="M10 4.5v11M5.5 11l4.5 4.5 4.5-4.5" />
      break
    default:
      body = null
  }
  return (
    <svg
      className={`slr-icon${className ? ` ${className}` : ''}`}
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
      {body}
    </svg>
  )
}
