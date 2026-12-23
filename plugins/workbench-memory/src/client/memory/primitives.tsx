/**
 * Small shared presentational primitives for the 记忆 client.
 * Reuses shared workbench-ui Chip / EmptyState and the official DB icon;
 * no raw colors or native form controls live here.
 */
import type { ReactNode } from 'react'
import { IconDatabaseOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import { Chip, EmptyState } from '../../../../../shared/workbench-ui/client/ui'
import type { Tone } from './labels'

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  const sharedTone = tone === 'muted' ? 'neutral' : tone
  return <Chip tone={sharedTone} className={tone === 'muted' ? 'nwm-badge--muted' : undefined}>{children}</Chip>
}

export function EmptyBlock({
  title,
  hint,
  action,
  icon,
}: {
  title: string
  hint?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <EmptyState
      icon={icon ?? <IconDatabaseOutlineRegular size={20} />}
      title={title}
      hint={hint}
      action={action}
    />
  )
}

export function MemoryGlyph({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="3" width="16" height="18" rx="3.5" />
      <path d="M8.5 8h7M8.5 12h7M8.5 16h4.5" />
    </svg>
  )
}
