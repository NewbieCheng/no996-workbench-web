import type { CSSProperties } from 'react'

export const OVERLAY: CSSProperties = {
  position: 'fixed', inset: 0, zIndex: 140, display: 'flex', alignItems: 'center', justifyContent: 'center',
  padding: '18px 14px', background: 'rgba(9, 9, 11, 0.46)', backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)',
}
export const CARD: CSSProperties = {
  width: 'min(1080px, 100%)', maxHeight: '92vh', overflow: 'auto', boxSizing: 'border-box',
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', border: '1px solid var(--s3-border)',
  borderRadius: 18, boxShadow: '0 24px 64px rgba(9, 9, 11, 0.28)', padding: 18,
  display: 'flex', flexDirection: 'column', gap: 12,
}
export const BTN: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 11px', borderRadius: 9,
  border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', color: 'var(--s3-ink)',
  fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
}
export const PRIMARY: CSSProperties = {
  ...BTN, background: 'var(--s3-accent)', color: 'var(--s3-on-accent)', borderColor: 'var(--s3-accent)',
}
export const INPUT: CSSProperties = {
  width: '100%', boxSizing: 'border-box', border: '1px solid var(--s3-border)', borderRadius: 9,
  background: 'var(--s3-surface)', color: 'var(--s3-ink)', padding: '7px 9px', fontSize: 12.5, lineHeight: 1.5,
}
export const FIELD: CSSProperties = { display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0 }
export const PILL: CSSProperties = {
  display: 'inline-flex', alignItems: 'center', padding: '2px 8px', borderRadius: 999, fontSize: 11.5,
  fontWeight: 600, border: '1px solid var(--s3-border)', background: 'var(--s3-surface)', color: 'var(--s3-ink-2)',
}
export const MUTED: CSSProperties = { color: 'var(--s3-ink-2)', fontSize: 12 }
export const SECTION: CSSProperties = {
  border: '1px solid var(--s3-border)', borderRadius: 12, padding: 12, display: 'flex', flexDirection: 'column', gap: 10,
}
