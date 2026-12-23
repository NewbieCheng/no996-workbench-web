import type { ReactNode } from 'react'
import { roleCategory, type RoleCategory } from '../boardEntries.ts'
import type { Stage3Role } from '../api.ts'

export function Svg({ children, size = 15, className }: { children: ReactNode; size?: number; className?: string }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export const ROLE_ICON_PATHS: Record<RoleCategory, ReactNode> = {
  lead: <><path d="M12 3v4" /><path d="M5 8l1.6 2.6L4 14l4 2 1 4h6l1-4 4-2-2.6-3.4L19 8l-3.5 1.2L12 6l-3.5 3.2L5 8z" /></>,
  review: <><path d="M12 3l7 3v6c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V6l7-3z" /><path d="M9 12l2 2 4-4" /></>,
  plan: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1" /><path d="M9 10h6M9 14h6M9 18h4" /></>,
  visual: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="M4 17l5-4 4 3 3-2 4 3" /></>,
  writing: <><path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" /><path d="M14 5l3 3" /><path d="M4 20h5" /></>,
  video: <><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3z" /></>,
  general: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1.2-4 4-6 7-6s5.8 2 7 6" /></>,
}

export function NodeIcon({ role }: { role: Stage3Role }) {
  const category = roleCategory(role)
  return <Svg size={16} className="no996-s3-node__glyph">{ROLE_ICON_PATHS[category]}</Svg>
}

export function ToolIcon({ name }: { name: 'minus' | 'plus' | 'fit' | 'move' | 'reset' | 'lock' }) {
  switch (name) {
    case 'minus':
      return <Svg size={15}><path d="M5 12h14" /></Svg>
    case 'plus':
      return <Svg size={15}><path d="M12 5v14M5 12h14" /></Svg>
    case 'fit':
      return <Svg size={15}><path d="M4 9V5a1 1 0 011-1h4M20 9V5a1 1 0 00-1-1h-4M4 15v4a1 1 0 001 1h4M20 15v4a1 1 0 01-1 1h-4" /></Svg>
    case 'move':
      return <Svg size={15}><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" /></Svg>
    case 'reset':
      return <Svg size={15}><path d="M4 4v6h6" /><path d="M5.5 15a7 7 0 102.2-8.6L4 10" /></Svg>
    case 'lock':
      return <Svg size={15}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></Svg>
  }
}
