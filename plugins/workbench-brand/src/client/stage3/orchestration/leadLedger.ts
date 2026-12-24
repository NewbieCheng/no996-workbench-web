import type { CollaborationState } from '../api.ts'

/** Task numbers repeat across leads. Scope by delivery ID, never by task ID. */
export function leadLedger(state: CollaborationState | null, rootSessionId: string) {
  if (!state || !rootSessionId) return null
  const deliveries = state.deliveries.filter(item => item.rootSessionId === rootSessionId)
  const ids = new Set(deliveries.map(item => item.id))
  const reviews = state.reviews.filter(item => ids.has(item.deliveryId))
  return {
    deliveries,
    reviews,
    events: state.events.filter(item => ids.has(item.deliveryId)),
    summary: {
      deliveryCount: deliveries.length,
      approvedCount: reviews.filter(item => item.decision === 'approved').length,
      returnedCount: reviews.filter(item => item.decision === 'returned').length,
    },
  }
}
