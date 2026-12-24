/**
 * Module-level runtime shared by the knowledge panel and right-sidebar reader:
 * native right-sidebar service presence, pending split feedback, mount waits,
 * panel intents and per-session seen revisions. No React imports; the client
 * entry registers slots and renders against this state.
 */
import {
  ApiError,
  describeWorkbenchError,
} from '../../../../../shared/workbench-ui/client/api.ts'

export type Tab = 'home' | 'library' | 'projects' | 'skills' | 'recent'

export type KnowledgeIntent = {
  projectId?: string | null
  docRel?: string | null
  tab?: Tab
  at: number
}

export const sidebarRuntime: {
  service: any | null
  pending: Set<() => void>
  listeners: Set<() => void>
} = { service: null, pending: new Set(), listeners: new Set() }

export function setSidebarService(service: any | null): void {
  sidebarRuntime.service = service
  for (const listener of [...sidebarRuntime.listeners]) {
    try { listener() } catch { /* ignore */ }
  }
}

let pendingSplitFeedback: { message: string; at: number } | null = null

export function recordPendingSplitFeedback(message: string, at: number = Date.now()): void {
  pendingSplitFeedback = { message, at }
}

export function takePendingSplitFeedback(now: number = Date.now()): string | null {
  if (!pendingSplitFeedback) return null
  const { message, at } = pendingSplitFeedback
  pendingSplitFeedback = null
  return now - at <= 5000 ? message : null
}

/** Wait for the on-screen conversation session the right sidebar follows, bounded to ~1.5s. */
export function waitForSidebarSession(service: any): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let unsubscribe: (() => void) | null = null
    const current = () => {
      try { return Boolean(service?.mounted?.getSnapshot?.()) } catch { return false }
    }
    const finish = (ok: boolean) => {
      if (done) return
      done = true
      if (timer) clearTimeout(timer)
      sidebarRuntime.pending.delete(cancel)
      try { unsubscribe?.() } catch { /* ignore */ }
      resolve(ok)
    }
    const cancel = () => finish(false)
    sidebarRuntime.pending.add(cancel)
    if (current()) { finish(true); return }
    try {
      const mounted = service?.mounted
      if (mounted && typeof mounted.subscribe === 'function') {
        unsubscribe = mounted.subscribe(() => { if (current()) finish(true) })
      }
    } catch { /* the timeout below reports the missing session */ }
    if (current()) { finish(true); return }
    timer = setTimeout(() => finish(current()), 1500)
  })
}

export function waitSidebarFrame(): Promise<void> {
  return new Promise((resolve) => {
    let done = false
    let timer: ReturnType<typeof setTimeout> | null = null
    let raf = 0
    const finish = () => {
      if (done) return
      done = true
      if (timer) clearTimeout(timer)
      if (raf && typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(raf) } catch { /* ignore */ }
      }
      sidebarRuntime.pending.delete(cancel)
      resolve()
    }
    const cancel = () => finish()
    sidebarRuntime.pending.add(cancel)
    if (typeof requestAnimationFrame === 'function') {
      raf = requestAnimationFrame(() => {
        raf = 0
        timer = setTimeout(finish, 0)
      })
    } else {
      timer = setTimeout(finish, 0)
    }
  })
}

export function waitSidebarDelay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    let done = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const finish = () => {
      if (done) return
      done = true
      if (timer) clearTimeout(timer)
      sidebarRuntime.pending.delete(cancel)
      resolve()
    }
    const cancel = () => finish()
    sidebarRuntime.pending.add(cancel)
    timer = setTimeout(finish, ms)
  })
}

export function friendlySplitOpenError(error: unknown): string {
  if (error instanceof ApiError) return describeWorkbenchError(error, '无法在右侧栏打开阅读标签，请稍后重试。')
  const message = error instanceof Error ? error.message : ''
  if (message && /[\u4e00-\u9fff]/.test(message)) return message
  return '无法在右侧栏打开阅读标签，请稍后重试。'
}

/* --------------------------- module-level intent ------------------------- */

let pendingIntent: KnowledgeIntent | null = null
const intentSubscribers = new Set<() => void>()

export function requestKnowledgeIntent(intent?: { projectId?: string | null; docRel?: string | null; tab?: Tab }): void {
  pendingIntent = { ...(intent ?? {}), at: Date.now() }
  for (const listener of [...intentSubscribers]) {
    try { listener() } catch { /* ignore */ }
  }
}

export function takePendingIntent(): KnowledgeIntent | null {
  const intent = pendingIntent
  pendingIntent = null
  return intent
}

export function subscribeKnowledgeIntent(listener: () => void): () => void {
  intentSubscribers.add(listener)
  return () => { intentSubscribers.delete(listener) }
}

/* --------------------------- per-session seen rev ------------------------ */

const seenMemory = new Map<string, number>()

export function seenStorageKey(sessionId: string, libKey: string): string {
  return `no996:knowledge:seen:${sessionId}:${libKey}`
}

export function readSeen(key: string): number | null {
  let raw: string | null = null
  try {
    if (typeof window !== 'undefined' && window.localStorage) raw = window.localStorage.getItem(key)
  } catch { raw = null }
  if (raw === null || raw === undefined) {
    const mem = seenMemory.get(key)
    return typeof mem === 'number' && Number.isFinite(mem) ? mem : null
  }
  const n = Number(raw)
  if (!Number.isFinite(n)) return null
  return n
}

export function writeSeen(key: string, revision: number): void {
  seenMemory.set(key, revision)
  try {
    if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(key, String(revision))
  } catch { /* in-memory fallback already written */ }
}

/** Test hook: forget in-memory seen revisions (never called by the client). */
export function clearSeenMemory(): void {
  seenMemory.clear()
}
