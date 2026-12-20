/**
 * Shared visual frame for every studio page and placeholder: header, project
 * scope, connection state, back action and plugin-owned stylesheet lifecycle.
 * Real pages and placeholders embed inside this one frame.
 */
import { useId, type KeyboardEvent, type ReactNode } from 'react'
import { StudioIcon } from './icons.tsx'
import { useStudioStyle } from './useStudioStyle.ts'
import type { StudioConnectionView } from './execution.ts'
import type { StudioPageDefinition } from './types.ts'

export interface StudioFrameProps {
  readonly page: StudioPageDefinition
  /** Omitted on placeholders (no execution claim is made there). */
  readonly connection?: StudioConnectionView
  readonly projectLabel?: string | null
  readonly projectId?: string | null
  readonly spaceId?: string | null
  readonly busy?: boolean
  readonly onBack?: () => void
  readonly onKeyDown?: (event: KeyboardEvent<HTMLElement>) => void
  readonly injectStyle?: boolean
  readonly children: ReactNode
}

export function StudioFrame({
  page,
  connection,
  projectLabel,
  projectId,
  spaceId,
  busy = false,
  onBack,
  onKeyDown,
  injectStyle = true,
  children,
}: StudioFrameProps) {
  useStudioStyle(injectStyle)
  const titleId = useId()
  const rootClass = 'no996-studio'

  return (
    <section
      className={rootClass}
      data-no996-studio-root=""
      data-studio-page={page.pageId}
      data-studio-connected={connection ? (connection.connected ? 'true' : 'false') : undefined}
      data-studio-busy={busy ? 'true' : 'false'}
      data-studio-project-id={projectId ?? ''}
      data-studio-space-id={spaceId ?? ''}
      aria-labelledby={titleId}
      aria-busy={busy ? true : undefined}
      onKeyDown={onKeyDown}
    >
      <header className="no996-studio__head" data-studio-header="">
        <div className="no996-studio__headMain">
          <span className="no996-studio__icon" aria-hidden="true">
            <StudioIcon name={page.icon} size={22} />
          </span>
          <div className="no996-studio__headText">
            <span className="no996-studio__eyebrow" data-studio-group={page.group}>
              {page.groupLabel} · 内容创作
            </span>
            <h1 className="no996-studio__title" id={titleId} data-studio-title="">
              {page.label}
            </h1>
            <p className="no996-studio__sub" data-studio-summary="">
              {page.summary}
            </p>
          </div>
        </div>
        <div className="no996-studio__headSide">
          {projectLabel !== undefined && projectLabel !== null ? (
            <span className="no996-studio__project" data-studio-project={projectId ?? ''}>
              项目：{projectLabel}
            </span>
          ) : null}
          {onBack ? (
            <button type="button" className="no996-studio__back" data-studio-back="" onClick={onBack}>
              返回
            </button>
          ) : null}
        </div>
      </header>

      {connection ? (
        <div
          className={`no996-studio__conn ${connection.connected ? 'is-connected' : 'is-disconnected'}`}
          data-studio-connection={connection.connected ? 'connected' : 'disconnected'}
          role="status"
          aria-live="polite"
        >
          <span className="no996-studio__connDot" aria-hidden="true" />
          <span className="no996-studio__connText">
            <strong className="no996-studio__connTitle">{connection.label}</strong>
            <span className="no996-studio__connDetail">{connection.detail}</span>
          </span>
        </div>
      ) : null}

      {children}
    </section>
  )
}
