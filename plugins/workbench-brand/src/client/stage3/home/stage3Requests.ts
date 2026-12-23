/**
 * In-memory request used by the task center's advanced-dispatch entry.
 * Stage3Home consumes it and opens its existing confirmation dialog; no second
 * dispatch implementation or sender exists here.
 */
let pending = false
const listeners = new Set<() => void>()

export function requestStage3Dispatch(): void {
  pending = true
  for (const listener of [...listeners]) {
    try { listener() } catch { /* one subscriber must not block others */ }
  }
}

export function consumeStage3DispatchRequest(): boolean {
  if (!pending) return false
  pending = false
  return true
}

export function subscribeStage3DispatchRequests(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
