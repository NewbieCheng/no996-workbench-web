import type { ProviderSubscription } from '../../stage3/providers-api.ts'

/** Static decorative glyph per registered provider; never reflects live state. */
export function ProviderGlyph({ id }: { id: ProviderSubscription['id'] }) {
  if (id === 'codex-subscription') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-providers-glyph={id}>
        <path d="M10 2.4l1.9 5.7 5.7 1.9-5.7 1.9L10 17.6l-1.9-5.7L2.4 10l5.7-1.9L10 2.4z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    )
  }
  if (id === 'opencode-go') {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-providers-glyph={id}>
        <path d="M7.2 5.4 2.8 10l4.4 4.6M12.8 5.4 17.2 10l-4.4 4.6M11.2 4.4 8.8 15.6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" focusable="false" data-providers-glyph={id}>
      <path d="M10 3.2c3.6 0 6.3 2.2 6.3 5.6 0 3.8-3.1 7.9-6.3 7.9-3.1 0-6.3-3.9-6.3-7.6 0-3.5 2.5-5.9 6.3-5.9z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M6.7 9.5c1.1.7 2.3 1 3.5 1s2.3-.3 3.3-.9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}
