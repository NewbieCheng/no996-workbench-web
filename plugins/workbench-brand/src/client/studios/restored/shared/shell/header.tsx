/**
 * Compact main-branch style studio topbar. Kept as its own shell module; the
 * public export remains `RestoredHeader` from `../restored.tsx`.
 */
import type { ReactNode } from 'react'
import { Pressable } from '../../../../../../../../shared/workbench-ui/client/ui.tsx'
import { useStudioTopbarExtras } from '../StudioTopbarExtras.tsx'

export interface RestoredHeaderProps {
  /** Main-branch style page title. */
  readonly title: string
  /** Kept for API compatibility; the restored topbar intentionally shows no icon. */
  readonly icon?: ReactNode
  /** Compact AI execution availability dot shown directly before the page title. */
  readonly aiStatus?: 'ready' | 'unavailable'
  /** Tooltip / accessible label describing the AI execution status dot. */
  readonly aiStatusTitle?: string
  /** Controls placed inline immediately after the page title (tabs / mode). */
  readonly leading?: ReactNode
  /** Compact fallback controls (e.g. selects) for narrow topbars. */
  readonly compact?: ReactNode
  readonly actions?: ReactNode
  /** The page back action from StudioHost actions. */
  readonly onBack?: () => void
  /** Optional id for the page h1 so the root can reference it with aria-labelledby. */
  readonly titleId?: string
  /** Hide host-injected topbar extras when the page moves them into its own menu. */
  readonly hideTopbarExtras?: boolean
}

/**
 * Compact main-branch style header: title on the left (with optional green/red
 * AI execution dot), concise controls on the right. The real DSH panel chrome
 * stays untouched.
 */
export function RestoredHeader({
  title,
  aiStatus,
  aiStatusTitle,
  leading,
  compact,
  actions,
  titleId,
  hideTopbarExtras,
}: RestoredHeaderProps) {
  const topbarExtras = useStudioTopbarExtras()
  const dotLabel = aiStatusTitle
    || (aiStatus === 'ready' ? '已连接 AI 执行' : '未连接 AI 执行')
  return (
    <header className="no996-restored__pageHead">
      <div className="no996-restored__pageHeadRow">
        <div className="no996-restored__titleGroup">
          {aiStatus ? (
            <Pressable
              className={`no996-restored__aiDot is-${aiStatus}`}
              data-studio-ai-status={aiStatus}
              title={dotLabel}
              aria-label={dotLabel}
            />
          ) : null}
          <h1 className="no996-restored__pageTitle" id={titleId}>
            {title}
          </h1>
        </div>
        {leading ? <div className="no996-restored__topbarLead">{leading}</div> : null}
        {compact ? <div className="no996-restored__topbarCompact">{compact}</div> : null}
        {actions || topbarExtras ? (
          <div className="no996-restored__topbarSide">
            <div className="no996-restored__topbarActions">
              {(!hideTopbarExtras && topbarExtras) ? topbarExtras : null}
              {actions}
            </div>
          </div>
        ) : null}
      </div>
    </header>
  )
}
