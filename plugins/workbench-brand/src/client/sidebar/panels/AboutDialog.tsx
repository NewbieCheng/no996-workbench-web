import { Button, IconButton } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { BrandSymbol } from '../../shell/brand-logo.tsx'
import { BRAND_TITLE } from '../../tokens.ts'
import {
  ABOUT_CLOSE_LABEL,
  ABOUT_CONFIRM_LABEL,
  ABOUT_DESCRIPTION,
  ABOUT_DIALOG_LABEL,
  ABOUT_META_ROWS,
} from './about-content.ts'

export function InfoIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="9" r="6.8" />
      <path d="M9 8.4v4.1" />
      <circle cx="9" cy="5.7" r="0.7" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Controlled about dialog body; portal/focus lifecycle stays in the entry. */
export function AboutDialog({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="no996-about__backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="no996-about__dialog" role="dialog" aria-modal="true" aria-label={ABOUT_DIALOG_LABEL}>
        <div className="no996-about__head">
          <span className="no996-about__brand">
            <BrandSymbol size={24} />
            <strong>{BRAND_TITLE}</strong>
          </span>
          <IconButton
            label={ABOUT_CLOSE_LABEL}
            icon="×"
            size="sm"
            className="no996-about__close"
            onClick={onClose}
          />
        </div>
        <p className="no996-about__desc">{ABOUT_DESCRIPTION}</p>
        {ABOUT_META_ROWS.map((row) => (
          <div key={row.label} className="no996-about__meta">
            <span>{row.label}</span>
            <span>{row.value}</span>
          </div>
        ))}
        <div className="no996-about__actions">
          <Button variant="primary" onClick={onClose}>{ABOUT_CONFIRM_LABEL}</Button>
        </div>
      </div>
    </div>
  )
}
