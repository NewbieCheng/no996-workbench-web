/** Per-session memory activity store: polling, ref-counted subscriptions,
 * pause / aggregate / restore mutations and the observable adapter for
 * official session-panel activity rows. Host responses stay authoritative. */
import { useCallback, useSyncExternalStore } from 'react'
import { api, describeError, fetchAutoOverview, isBindableSessionId, publishAutoSignal, subscribeAutoSignal } from '../transport'
import { buildMemoryActivityItems, buildRecallActivityItems, buildRunActivityItems } from './activity-model'
import type { MemoryIntent, MemorySessionEntry, MemorySessionState } from './types'

type MutableSessionPatch = { -readonly [K in keyof MemorySessionState]?: MemorySessionState[K] }
const LOADING_MEMORY_SESSION_STATE: MemorySessionState = {
  meta: null,
  phase: 'loading',
  error: null,
  auto: null,
  autoError: null,
  binding: null,
  bindingUnavailable: false,
  bindingError: null,
  traces: [],
  traceTotal: 0,
  traceError: null,
  pendingCount: null,
  snapshotError: null,
  pauseBusy: false,
  pauseError: null,
  aggregateBusy: false,
  aggregateError: null,
  restoreBusy: null,
  restoreError: null,
}

const memorySessionEntries = new Map<string, MemorySessionEntry>()

function updateMemorySessionEntry(entry: MemorySessionEntry, patch: Partial<MemorySessionState>): void {
  if (!entry.alive) return
  entry.state = { ...entry.state, ...patch }
  for (const listener of [...entry.listeners]) {
    try {
      listener()
    } catch {
      // A stale listener must never break the store or another subscriber.
    }
  }
}

function createMemorySessionEntry(sessionId: string): MemorySessionEntry {
  return {
    sessionId,
    state: LOADING_MEMORY_SESSION_STATE,
    listeners: new Set(),
    refs: 0,
    autoReq: 0,
    secondaryReq: 0,
    autoInFlight: false,
    secondaryInFlight: false,
    ticks: 0,
    alive: false,
    timer: null,
    offSignal: null,
  }
}

async function loadMemorySessionAuto(entry: MemorySessionEntry): Promise<void> {
  if (!entry.alive) return
  const req = ++entry.autoReq
  const current = () => entry.alive && req === entry.autoReq
  try {
    const info = await api('/meta')
    if (!current()) return
    if (!info?.configured) {
      updateMemorySessionEntry(entry, { meta: info ?? null, error: null, auto: null, autoError: null, phase: 'unconfigured' })
      return
    }
    if (!entry.sessionId) {
      updateMemorySessionEntry(entry, { meta: info, error: null, auto: null, autoError: '缺少当前会话 ID，无法读取本会话自动记忆。', phase: 'ready' })
      return
    }
    try {
      const overview = await fetchAutoOverview(entry.sessionId)
      if (!current()) return
      updateMemorySessionEntry(entry, {
        meta: info,
        error: null,
        auto: overview ?? null,
        autoError: null,
        phase: overview?.configured === false ? 'unconfigured' : 'ready',
      })
    } catch (err) {
      if (!current()) return
      updateMemorySessionEntry(entry, { meta: info, error: null, autoError: describeError(err), phase: 'ready' })
    }
  } catch (err) {
    if (!current()) return
    updateMemorySessionEntry(entry, { error: describeError(err), phase: 'error' })
  }
}

async function loadMemorySessionSecondary(entry: MemorySessionEntry): Promise<void> {
  if (!entry.alive) return
  const req = ++entry.secondaryReq
  const current = () => entry.alive && req === entry.secondaryReq
  const bindable = isBindableSessionId(entry.sessionId)
  const patch: MutableSessionPatch = { bindingUnavailable: !bindable }
  if (!bindable) {
    patch.binding = null
    patch.bindingError = null
    patch.traces = []
    patch.traceTotal = 0
    patch.traceError = null
  }
  updateMemorySessionEntry(entry, patch)
  const tasks: Promise<void>[] = []
  tasks.push(
    api('/brain/snapshot', { method: 'POST', body: {} })
      .then((snap) => {
        if (!current()) return
        const proposals = Array.isArray(snap?.proposals) ? snap.proposals : []
        updateMemorySessionEntry(entry, {
          pendingCount: proposals.filter((proposal: any) => proposal.status === 'pending').length,
          snapshotError: null,
        })
      })
      .catch((err) => {
        if (!current()) return
        updateMemorySessionEntry(entry, { pendingCount: null, snapshotError: describeError(err) })
      }),
  )
  if (bindable) {
    tasks.push(
      api('/engine/binding/get', { method: 'POST', body: { conversationId: entry.sessionId } })
        .then((result) => {
          if (!current()) return
          updateMemorySessionEntry(entry, { binding: result?.binding ?? null, bindingError: null })
        })
        .catch((err) => {
          if (!current()) return
          updateMemorySessionEntry(entry, { binding: null, bindingError: describeError(err) })
        }),
    )
    tasks.push(
      api('/engine/traces', { method: 'POST', body: { conversationId: entry.sessionId, limit: 5 } })
        .then((result) => {
          if (!current()) return
          updateMemorySessionEntry(entry, {
            traces: Array.isArray(result?.traces) ? result.traces : [],
            traceTotal: Number(result?.total ?? 0),
            traceError: null,
          })
        })
        .catch((err) => {
          if (!current()) return
          updateMemorySessionEntry(entry, { traces: [], traceTotal: 0, traceError: describeError(err) })
        }),
    )
  }
  await Promise.all(tasks)
}

function runMemorySessionAuto(entry: MemorySessionEntry): void {
  if (!entry.alive || entry.autoInFlight) return
  entry.autoInFlight = true
  void loadMemorySessionAuto(entry).finally(() => {
    entry.autoInFlight = false
  })
}

function runMemorySessionSecondary(entry: MemorySessionEntry): void {
  if (!entry.alive || entry.secondaryInFlight) return
  entry.secondaryInFlight = true
  void loadMemorySessionSecondary(entry).finally(() => {
    entry.secondaryInFlight = false
  })
}

function startMemorySessionEntry(entry: MemorySessionEntry): void {
  entry.alive = true
  entry.ticks = 0
  entry.offSignal = subscribeAutoSignal((signal) => {
    if (!entry.alive || signal.sessionId !== entry.sessionId) return
    const auto = entry.state.auto
    if (!auto) return
    if (typeof signal.paused === 'boolean' && typeof signal.aggregateEnabled === 'boolean') {
      updateMemorySessionEntry(entry, { auto: { ...auto, paused: signal.paused, aggregateEnabled: signal.aggregateEnabled } })
    } else if (typeof signal.paused === 'boolean') {
      updateMemorySessionEntry(entry, { auto: { ...auto, paused: signal.paused } })
    } else if (typeof signal.aggregateEnabled === 'boolean') {
      updateMemorySessionEntry(entry, { auto: { ...auto, aggregateEnabled: signal.aggregateEnabled } })
    }
  })
  runMemorySessionAuto(entry)
  runMemorySessionSecondary(entry)
  entry.timer = setInterval(() => {
    if (!entry.alive) return
    entry.ticks += 1
    const hidden = typeof document !== 'undefined' && document.visibilityState === 'hidden'
    if (hidden && entry.ticks % 5 !== 0) return
    runMemorySessionAuto(entry)
    if (!hidden && entry.ticks % 8 === 0) runMemorySessionSecondary(entry)
  }, 2_000)
}

function stopMemorySessionEntry(entry: MemorySessionEntry): void {
  entry.alive = false
  entry.autoReq += 1
  entry.secondaryReq += 1
  if (entry.timer !== null) {
    clearInterval(entry.timer)
    entry.timer = null
  }
  entry.offSignal?.()
  entry.offSignal = null
  entry.listeners.clear()
}

export function disposeMemorySessionEntries(): void {
  for (const entry of memorySessionEntries.values()) stopMemorySessionEntry(entry)
  memorySessionEntries.clear()
}

function subscribeMemorySession(sessionId: string, listener: () => void): () => void {
  if (!sessionId) return () => {}
  let entry = memorySessionEntries.get(sessionId)
  if (!entry) {
    entry = createMemorySessionEntry(sessionId)
    memorySessionEntries.set(sessionId, entry)
  }
  entry.refs += 1
  entry.listeners.add(listener)
  if (!entry.alive) startMemorySessionEntry(entry)
  let disposed = false
  return () => {
    if (disposed) return
    disposed = true
    const current = memorySessionEntries.get(sessionId)
    if (!current) return
    current.listeners.delete(listener)
    current.refs = Math.max(0, current.refs - 1)
    if (current.refs <= 0) {
      stopMemorySessionEntry(current)
      memorySessionEntries.delete(sessionId)
    }
  }
}

function getMemorySessionState(sessionId?: string | null): MemorySessionState {
  if (!sessionId) return LOADING_MEMORY_SESSION_STATE
  return memorySessionEntries.get(sessionId)?.state ?? LOADING_MEMORY_SESSION_STATE
}

export function useMemorySessionState(sessionId?: string): MemorySessionState {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const subscribe = useCallback((listener: () => void) => (key ? subscribeMemorySession(key, listener) : () => {}), [key])
  const getSnapshot = useCallback(() => (key ? getMemorySessionState(key) : LOADING_MEMORY_SESSION_STATE), [key])
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

export async function pauseMemorySession(sessionId?: string): Promise<void> {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry || entry.state.pauseBusy || !entry.state.auto) return
  const nextPaused = !(entry.state.auto.paused === true)
  updateMemorySessionEntry(entry, { pauseBusy: true, pauseError: null })
  try {
    const result = await api('/auto/pause', { method: 'POST', body: { sessionId: key, paused: nextPaused } })
    if (!entry.alive) return
    const serverPaused = typeof result?.paused === 'boolean' ? result.paused : nextPaused
    const auto = entry.state.auto
    updateMemorySessionEntry(entry, { auto: auto ? { ...auto, paused: serverPaused } : auto })
    publishAutoSignal({ sessionId: key, paused: serverPaused })
    void loadMemorySessionAuto(entry)
  } catch (err) {
    if (entry.alive) updateMemorySessionEntry(entry, { pauseError: describeError(err) })
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { pauseBusy: false })
  }
}

export async function setMemorySessionAggregate(sessionId: string | undefined, enabled: boolean): Promise<void> {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry || entry.state.aggregateBusy || !entry.state.auto) return
  const previous = entry.state.auto.aggregateEnabled === true
  updateMemorySessionEntry(entry, {
    aggregateBusy: true,
    aggregateError: null,
    auto: { ...entry.state.auto, aggregateEnabled: enabled },
  })
  publishAutoSignal({ sessionId: key, aggregateEnabled: enabled })
  try {
    const result = await api('/auto/aggregate', { method: 'POST', body: { sessionId: key, enabled } })
    if (!entry.alive) return
    const serverEnabled = typeof result?.enabled === 'boolean' ? result.enabled : enabled
    const auto = entry.state.auto
    updateMemorySessionEntry(entry, { auto: auto ? { ...auto, aggregateEnabled: serverEnabled } : auto })
    publishAutoSignal({ sessionId: key, aggregateEnabled: serverEnabled })
    void loadMemorySessionAuto(entry)
  } catch (err) {
    if (!entry.alive) return
    const auto = entry.state.auto
    updateMemorySessionEntry(entry, {
      auto: auto ? { ...auto, aggregateEnabled: previous } : auto,
      aggregateError: describeError(err),
    })
    publishAutoSignal({ sessionId: key, aggregateEnabled: previous })
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { aggregateBusy: false })
  }
}

export async function restoreMemorySessionSource(sessionId: string | undefined, source: any, busyKey: string): Promise<void> {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry || entry.state.restoreBusy !== null) return
  const ref = String(source?.sourceKey ?? source?.id ?? source?.rel ?? '').trim()
  if (!ref) {
    updateMemorySessionEntry(entry, { restoreError: '重新确认失败：该知识源缺少可用的来源引用。' })
    return
  }
  updateMemorySessionEntry(entry, { restoreBusy: busyKey, restoreError: null })
  try {
    const result = await api('/auto/restore', { method: 'POST', body: { ref } })
    if (!entry.alive) return
    const title = source.title || source.rel || source.id || ref
    if (result && result.restored === false) {
      updateMemorySessionEntry(entry, { restoreError: `重新确认「${title}」失败：来源仍不可用或版本尚未确认。` })
    } else {
      updateMemorySessionEntry(entry, { restoreError: null })
    }
    void loadMemorySessionAuto(entry)
  } catch (err) {
    if (entry.alive) {
      const title = source.title || source.rel || source.id || ref
      updateMemorySessionEntry(entry, { restoreError: `重新确认「${title}」失败：${describeError(err)}` })
    }
  } finally {
    if (entry.alive) updateMemorySessionEntry(entry, { restoreBusy: null })
  }
}

export function refreshMemorySession(sessionId?: string): void {
  const key = typeof sessionId === 'string' ? sessionId : ''
  const entry = key ? memorySessionEntries.get(key) : undefined
  if (!entry) return
  void loadMemorySessionAuto(entry)
  void loadMemorySessionSecondary(entry)
}

export function memoryActivityObservable(activityId: string, sessionId: string, openMain: (intent: MemoryIntent) => void) {
  let cachedState: MemorySessionState | null = null
  let cached: readonly any[] = []
  const compute = () => {
    const state = getMemorySessionState(sessionId)
    if (state !== cachedState) {
      cachedState = state
      if (activityId === 'no996.memory.summary') cached = buildMemoryActivityItems(state, openMain)
      else if (activityId === 'memory-recall') cached = buildRecallActivityItems(state)
      else cached = buildRunActivityItems(state)
    }
    return cached
  }
  return {
    getSnapshot: compute,
    subscribe(listener: () => void) {
      return subscribeMemorySession(sessionId, () => {
        compute()
        listener()
      })
    },
  }
}
