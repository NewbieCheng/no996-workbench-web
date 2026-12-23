import type { resolveComposerRecipient } from './model.ts'

export interface ComposerRecipientProps {
  readonly recipient: ReturnType<typeof resolveComposerRecipient>
}

/** Read-only "将发给：…" pill; it never creates or sends a composer. */
export function ComposerRecipient({ recipient }: ComposerRecipientProps) {
  return (
    <div
      className="no996-s3__composerRecipient"
      data-stage3-composer-recipient={recipient.kind}
      title={recipient.title}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 10px',
        borderRadius: 999, border: '1px solid var(--s3-border)',
        background: 'color-mix(in srgb, var(--s3-surface) 92%, transparent)',
        color: 'var(--s3-ink-2)', fontSize: 11.5, lineHeight: 1, whiteSpace: 'nowrap',
        flex: 'none',
      }}
    >
      <span style={{
        width: 6, height: 6, borderRadius: '50%', flex: 'none',
        background: recipient.dotColor,
      }} aria-hidden="true" />
      <span style={{ color: recipient.labelColor, fontWeight: 500 }}>
        {recipient.label}
      </span>
    </div>
  )
}
