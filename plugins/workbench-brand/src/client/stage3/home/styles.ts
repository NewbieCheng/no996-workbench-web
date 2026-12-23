import type { CSSProperties } from 'react'

export const DISPATCH_OVERLAY_STYLE: CSSProperties = {
  position: 'absolute', inset: 0, zIndex: 80, display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '24px 16px', background: 'rgba(9, 9, 11, 0.42)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)',
}
export const DISPATCH_CARD_STYLE: CSSProperties = {
  width: 'min(720px, 100%)', maxHeight: 'min(88vh, 100%)', overflow: 'auto', boxSizing: 'border-box',
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', border: '1px solid var(--s3-border)', borderRadius: 18,
  boxShadow: '0 24px 64px rgba(9, 9, 11, 0.24)', padding: 18, display: 'flex', flexDirection: 'column', gap: 12,
}
export const DISPATCH_PILL_PRIMARY: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', padding: '3px 9px', borderRadius: 999, fontSize: 12, fontWeight: 700,
  background: 'var(--s3-accent)', color: 'var(--s3-on-accent)', lineHeight: 1.5,
}
export const DISPATCH_PILL: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', padding: '3px 9px', borderRadius: 999, fontSize: 12, fontWeight: 600,
  background: 'var(--s3-surface)', color: 'var(--s3-ink-2)', border: '1px solid var(--s3-border)', lineHeight: 1.5,
}
export const DISPATCH_FIELD_STYLE: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }
export const DISPATCH_LABEL_STYLE: CSSProperties = { fontSize: 12.5, fontWeight: 600, color: 'var(--s3-ink)' }
export const DISPATCH_INPUT_STYLE: CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: '1px solid var(--s3-border)', borderRadius: 10,
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', padding: '8px 10px', fontSize: 12.5, lineHeight: 1.55,
}
