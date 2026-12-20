import type { HTMLAttributes } from 'react'

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  glow?: boolean
}

export function GlassPanel({ glow = false, className = '', ...props }: GlassPanelProps) {
  const classes = ['no996-glass-panel', glow ? 'has-glow' : '', className].filter(Boolean).join(' ')
  return <div data-no996-glass-panel="" className={classes} {...props} />
}
