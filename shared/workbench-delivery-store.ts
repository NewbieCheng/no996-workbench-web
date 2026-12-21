/**
 * One same-origin browser store shared by independently bundled workbench
 * plugins (sidebar, brand/history, Stage3). State lives on a Symbol.for key so
 * two bundles never subscribe to different copies. The Host ledger stays
 * authoritative; this mirrors it, polls read-only state and forwards explicit
 * viewed/adopted actions. No conversation, task, model call or scheduler.
 */
import {
  STUDIO_DELIVERY_ACTIONS,
  STUDIO_DELIVERY_API,
  STUDIO_DELIVERY_EVENT,
  STUDIO_DELIVERY_OPEN_EVENT,
  STUDIO_DELIVERY_PAGE_LABELS,
  STUDIO_DELIVERY_VIEW_EVENT,
  unreadCountsByPage,
  type StudioDelivery,
  type StudioDeliveryState,
} from './studio-delivery.ts'

type Listener = () => void
interface Bucket {
  state: StudioDeliveryState
  loaded: boolean
  error: string | null
  generation: number
  pollers: number
  timer: ReturnType<typeof setInterval> | null
  inFlight: Promise<void> | null
  listeners: Set<Listener>
  focusHandler: (() => void) | null
}
const EMPTY: StudioDeliveryState = Object.freeze({
  revision: 0,
  deliveries: Object.freeze([]) as readonly StudioDelivery[],
  unreadByPage: Object.freeze({}) as Readonly<Record<string, number>>,
})
const KEY = Symbol.for('no996.workbench.delivery-store.v1')
const bucket: Bucket = ((globalThis as any)[KEY] ??= {
  state: EMPTY,
  loaded: false,
  error: null,
  generation: 0,
  pollers: 0,
  timer: null,
  inFlight: null,
  listeners: new Set<Listener>(),
  focusHandler: null,
} as Bucket)

function emit(): void {
  for (const listener of Array.from(bucket.listeners)) {
    try { listener() } catch { /* one subscriber must not break others */ }
  }
}

function windowRef(): any {
  return (globalThis as any).window
}

function dispatchWindow(name: string, detail: unknown): void {
  const win = windowRef()
  if (!win?.dispatchEvent || typeof (globalThis as any).CustomEvent !== 'function') return
  win.dispatchEvent(new (globalThis as any).CustomEvent(name, { detail }))
}

function normalize(raw: unknown): StudioDeliveryState {
  if (!raw || typeof raw !== 'object') return EMPTY
  const value = raw as Partial<StudioDeliveryState>
  if (!Array.isArray(value.deliveries)) return EMPTY
  const deliveries = value.deliveries.filter((item): item is StudioDelivery =>
    Boolean(item) && typeof item === 'object' && typeof (item as any).id === 'string' &&
    typeof (item as any).pageId === 'string' && typeof (item as any).status === 'string',
  ).map((item) => ({ ...item, pageLabel: item.pageLabel || STUDIO_DELIVERY_PAGE_LABELS[item.pageId] || item.pageId }))
  return {
    revision: typeof value.revision === 'number' ? value.revision : 0,
    deliveries,
    unreadByPage: unreadCountsByPage(deliveries),
    ...(Array.isArray(value.pending) ? { pending: value.pending } : {}),
  }
}

async function post(action: string, body: unknown, signal?: AbortSignal): Promise<StudioDeliveryState> {
  const response = await (globalThis as any).fetch(`${STUDIO_DELIVERY_API}/${action}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify(body ?? {}),
    signal,
  })
  const text = await response.text().catch(() => '')
  let parsed: any = null
  try { parsed = text ? JSON.parse(text) : null } catch { parsed = null }
  if (!response.ok || parsed?.ok !== true) {
    const message = typeof parsed?.error?.message === 'string' ? parsed.error.message : `交付状态读取失败（${response.status || '网络'}）`
    throw Error(message)
  }
  return normalize(parsed.data)
}

export function getDeliveryState(): StudioDeliveryState {
  return bucket.state
}

export function getDeliveryLoaded(): boolean {
  return bucket.loaded
}

export function getDeliveryError(): string | null {
  return bucket.error
}

export function subscribeDeliveries(listener: Listener): () => void {
  bucket.listeners.add(listener)
  return () => { bucket.listeners.delete(listener) }
}

export function refreshDeliveries(): Promise<void> {
  if (typeof (globalThis as any).fetch !== 'function') return Promise.resolve()
  if (bucket.inFlight) return bucket.inFlight
  const mine = bucket.generation
  let next: Promise<void> | null = null
  next = (async () => {
    try {
      const fresh = await post(STUDIO_DELIVERY_ACTIONS.state, {})
      if (mine !== bucket.generation) return
      bucket.state = fresh
      bucket.loaded = true
      bucket.error = null
    } catch (cause) {
      if (mine !== bucket.generation) return
      bucket.error = cause instanceof Error ? cause.message : '交付状态暂时无法读取'
    } finally {
      emit()
      if (bucket.inFlight === next) bucket.inFlight = null
    }
  })()
  bucket.inFlight = next
  return next
}

/** Start one read-only poll for the mounted shell. Reference-counted globally. */
export function startDeliveryPolling(intervalMs = 5000): () => void {
  bucket.pollers += 1
  const win = windowRef()
  if (bucket.pollers === 1 && win) {
    if (bucket.focusHandler) {
      win.removeEventListener('focus', bucket.focusHandler)
      win.removeEventListener('no996:delivery-refresh', bucket.focusHandler)
    }
    bucket.focusHandler = () => { void refreshDeliveries() }
    void refreshDeliveries()
    bucket.timer = setInterval(() => { void refreshDeliveries() }, intervalMs)
    win.addEventListener('focus', bucket.focusHandler)
    win.addEventListener('no996:delivery-refresh', bucket.focusHandler)
  }
  let stopped = false
  return () => {
    if (stopped) return
    stopped = true
    bucket.pollers = Math.max(0, bucket.pollers - 1)
    if (bucket.pollers === 0 && win) {
      if (bucket.timer) clearInterval(bucket.timer)
      bucket.timer = null
      if (bucket.focusHandler) {
        win.removeEventListener('focus', bucket.focusHandler)
        win.removeEventListener('no996:delivery-refresh', bucket.focusHandler)
        bucket.focusHandler = null
      }
    }
  }
}

async function mutate(action: string, body: Record<string, unknown>): Promise<StudioDeliveryState | null> {
  try {
    const fresh = await post(action, body)
    bucket.state = fresh
    bucket.loaded = true
    bucket.error = null
    emit()
    dispatchWindow(STUDIO_DELIVERY_EVENT, fresh)
    return fresh
  } catch (cause) {
    bucket.error = cause instanceof Error ? cause.message : '交付状态更新失败'
    emit()
    return null
  }
}

async function mark(action: string, id: string): Promise<StudioDeliveryState | null> {
  // Another bundle may have refreshed first, or the store may not have loaded
  // yet. Confirm against the Host instead of silently ignoring a real click.
  if (!bucket.loaded && !bucket.inFlight) await refreshDeliveries()
  const found = bucket.state.deliveries.find((item) => item.id === id)
  if (!found) return null
  if (action === STUDIO_DELIVERY_ACTIONS.viewed && found.status === 'viewed') return bucket.state
  if (action === STUDIO_DELIVERY_ACTIONS.adopt && found.adoptedAt) return bucket.state
  return mutate(action, { id })
}

/** Mark one concrete history result as viewed. Never clears sibling results. */
export function markDeliveryViewed(id: string): Promise<StudioDeliveryState | null> {
  return mark(STUDIO_DELIVERY_ACTIONS.viewed, id)
}

/** Mark one delivery as adopted once the target page has saved/accepted it. */
export function markDeliveryAdopted(id: string): Promise<StudioDeliveryState | null> {
  return mark(STUDIO_DELIVERY_ACTIONS.adopt, id)
}

export function deliveriesForAgent(
  deliveries: readonly StudioDelivery[],
  matches: (delivery: StudioDelivery) => boolean,
): StudioDelivery[] {
  return deliveries.filter(matches).sort((a, b) => b.createdAt - a.createdAt)
}

/** Navigate to a concrete result through the existing Studio routing seam. */
export function requestOpenDelivery(delivery: StudioDelivery): void {
  dispatchWindow(STUDIO_DELIVERY_OPEN_EVENT, {
    id: delivery.id,
    pageId: delivery.pageId,
    historyId: delivery.historyId,
  })
}

/** History view announces that the user actually opened a result. */
export function announceDeliveryViewed(id: string): void {
  dispatchWindow(STUDIO_DELIVERY_VIEW_EVENT, { id })
  void markDeliveryViewed(id)
}

/** Reset the browser singleton between unit tests. */
export function resetDeliveryStoreForTests(): void {
  bucket.generation += 1
  bucket.state = EMPTY
  bucket.loaded = false
  bucket.error = null
  bucket.inFlight = null
  bucket.listeners.clear()
}
