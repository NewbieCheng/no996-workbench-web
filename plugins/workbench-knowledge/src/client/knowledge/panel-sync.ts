/**
 * Cross-surface knowledge-selector sync event. Surfaces share a single custom
 * event on window; polling remains the fallback when events are unavailable.
 */

export const SELECTION_EVENT = 'no996:knowledge-selection-changed'

export function emitSelectionChanged(sessionId: string): void {
  if (!sessionId || typeof window === 'undefined') return
  try {
    window.dispatchEvent(new CustomEvent(SELECTION_EVENT, { detail: { sessionId } }))
  } catch { /* in-memory fallback is the poll */ }
}

export function subscribeSelectionChanged(handler: (sessionId: string) => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onEvent = (event: Event) => {
    const detail = (event as CustomEvent<{ sessionId?: string }>).detail
    const sid = typeof detail?.sessionId === 'string' ? detail.sessionId : ''
    if (sid) handler(sid)
  }
  window.addEventListener(SELECTION_EVENT, onEvent)
  return () => window.removeEventListener(SELECTION_EVENT, onEvent)
}
