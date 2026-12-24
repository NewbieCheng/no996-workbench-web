/**
 * Native auto-memory orchestration: the knowledge-provider bridge wrapping the
 * official knowledge service, the `/auto/*` overview projection and the
 * `/auto/*` action dispatcher.
 *
 * These functions never write MyBrain directly. Settings, pauses, per-session
 * aggregate switches and source restoration all go through the existing
 * `createMemoryAutomation` service; restoration only reports `200` when the
 * service verified the source (`restored: true`), otherwise `409`.
 */

/**
 * Bounded, deterministic query terms used to widen knowledge search without
 * pulling in stop-words or unbounded user text. Pure.
 */
export function searchTerms(query) {
  const text = String(query ?? '').slice(0, 2000)
  const words = new Set()
  const clauses = text.split(/[，。？！；：、\n\r,?!;:]+/)
  for (const clause of clauses) {
    if (words.size >= 24) break
    let latinAdded = 0
    for (const match of clause.matchAll(/[A-Za-z0-9][A-Za-z0-9._-]{1,30}/g)) {
      if (latinAdded >= 2) break
      const word = match[0].toLowerCase()
      if (words.has(word)) continue
      words.add(word)
      latinAdded += 1
    }
    let chineseAdded = 0
    for (const match of clause.matchAll(/[\u3400-\u9fff]{2,}/g)) {
      const run = match[0]
      for (let i = 0; i < run.length - 1 && chineseAdded < 3 && words.size < 24; i++) {
        const pair = run.slice(i, i + 2)
        if (words.has(pair)) continue
        if (/什么|怎么|如何|哪些|哪个|我们|你们|应该|可以|需要|一下|这个|那个|是否|能否|请问|使用|要求|说明|根据|知识库|有什么|规范吗|不要|猜测|编造/.test(pair)) continue
        words.add(pair)
        chineseAdded += 1
      }
    }
  }
  return [...words]
}

/**
 * Wrap the official knowledge service into the shape the memory engine expects
 * (`search` / `resolve` / `offerCollection` / `getSessionBinding`). The wrapper
 * is cached per service instance; when the service is absent or throws the
 * provider returns `null` so auto-memory degrades without failing the turn.
 */
export function createKnowledgeProvider(getService) {
  let wrappedKnowledgeSource = null
  let wrappedKnowledge = null
  return function knowledgeProvider() {
    try {
      const service = typeof getService === 'function' ? getService() : getService
      if (!service) return null
      if (wrappedKnowledgeSource === service) return wrappedKnowledge
      wrappedKnowledgeSource = service
      wrappedKnowledge = {
        async search(query, options = {}) {
          const limit = Math.min(Math.max(Number(options?.limit) || 5, 1), 10)
          const rawScope = options?.scope
          const searchOptions = rawScope !== undefined ? { limit, scope: rawScope } : { limit }
          const ranked = new Map()
          let base = null
          let anyAvailable = false
          const run = typeof service.search === 'function' ? service.search.bind(service) : service.searchAuthorized.bind(service)
          const inputs = [String(query ?? '').slice(0, 200), ...searchTerms(query)]
          for (const term of inputs) {
            if (!term) continue
            let result = null
            try {
              result = await run(term, searchOptions)
            } catch {
              result = null
            }
            if (!result) continue
            base = base ?? result
            if (result.available) anyAvailable = true
            for (const item of result.items ?? []) {
              if (!item?.id) continue
              const key = item.rel || item.id
              const points = Number.isFinite(Number(item.score)) ? Number(item.score) : 1
              const previous = ranked.get(key)
              if (previous) {
                previous.points += points
                previous.hits += 1
              } else {
                ranked.set(key, { item, points, hits: 1 })
              }
            }
          }
          const items = [...ranked.values()]
            .sort((a, b) => b.hits - a.hits || b.points - a.points || String(a.item.rel ?? a.item.id).localeCompare(String(b.item.rel ?? b.item.id)))
            .slice(0, limit)
            .map((entry) => entry.item)
          return { ...(base ?? { items: [] }), available: anyAvailable || Boolean(base?.available), items }
        },
        resolve: (ref, options) => {
          const runResolve = typeof service.resolve === 'function' ? service.resolve.bind(service) : service.resolveAuthorized.bind(service)
          return options && typeof options === 'object' && options.scope !== undefined ? runResolve(ref, options) : runResolve(ref)
        },
        offerCollection: (input) => service.offerCollection(input),
        getSessionBinding: (sessionId) =>
          typeof service.getSessionBinding === 'function'
            ? service.getSessionBinding(sessionId)
            : { projectId: null, pinned: [] },
      }
      return wrappedKnowledge
    } catch {
      return null
    }
  }
}

/**
 * Read the live automation status/settings/state and project an overview for
 * one session (or for the whole space when `sessionId` is empty). The newest
 * turns/notes/receipts are returned first; lists are sliced after filtering
 * by session, exactly like the original Host handler.
 */
export async function readAutoOverview(auto, options = {}) {
  const {
    sessionId = '',
    limit = 10,
    knowledgeProvider,
    nativeTurnInjection = false,
    now = () => new Date().toISOString(),
  } = options
  const [status, settings, state] = await Promise.all([auto.status(), auto.getSettings(), auto.listState()])
  const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
  const max = Math.min(Math.max(Number.isFinite(Number(limit)) ? Math.floor(Number(limit)) : 10, 1), 30)
  const turns = state.turns.filter((row) => !sid || row.sessionId === sid).slice(-max).reverse()
  const notes = state.notes.filter((row) => !sid || row.sessionId === sid).slice(-15).reverse()
  const receipts = state.receipts.filter((row) => !sid || row.sessionId === sid).slice(-15).reverse()
  const allCandidates = Array.isArray(state.candidates) ? state.candidates : []
  const candidates = allCandidates
    .filter((row) => row && (!sid || row.sessionId === sid))
    .slice()
    .sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    .slice(0, 15)
    .map((row) => ({ ...row }))
  const activeTurn = sid
    ? [...state.turns].reverse().find((row) => row.sessionId === sid && ['claimed', 'assembled', 'carried'].includes(row.status)) ?? null
    : null
  let knowledgeAvailable = false
  try {
    const provider = knowledgeProvider?.()
    knowledgeAvailable = Boolean(provider && typeof provider.search === 'function' && typeof provider.resolve === 'function')
  } catch {
    knowledgeAvailable = false
  }
  return {
    configured: true,
    native: true,
    nativeTurnInjection: Boolean(nativeTurnInjection),
    settings,
    status,
    paused: Boolean(
      sid &&
        ((Array.isArray(state.pendingPauses) && state.pendingPauses.some((row) => row.sessionId === sid)) ||
          activeTurn?.paused),
    ),
    aggregateEnabled: Boolean(
      sid &&
        Array.isArray(state.sessions) &&
        state.sessions.some((row) => row.sessionId === sid && row.aggregate === true),
    ),
    knowledgeAvailable,
    activeTurn,
    turns,
    notes,
    receipts,
    candidates,
    sources: state.sources,
    degraded: Boolean(state.degraded),
    lastErrorCode: state.lastErrorCode ?? null,
    observedAt: now(),
  }
}

/**
 * Dispatch a `/api/workbench-memory/auto/*` request against the existing
 * automation service. Returns `{ status, body }` or `null` when the method /
 * route combination is unsupported (the HTTP adapter maps that to 404).
 */
export async function handleAutoRoute({ method, rest, body, url, auto, knowledgeProvider, nativeTurnInjection = false }) {
  const bad = (message) => ({ status: 400, body: { error: { code: 'INVALID_INPUT', message, action: 'none' } } })
  const overview = (sessionId, limit) =>
    readAutoOverview(auto, { sessionId, limit, knowledgeProvider, nativeTurnInjection })
  if (rest === 'overview' && method === 'GET') {
    return {
      status: 200,
      body: await overview(url.searchParams.get('sessionId') ?? '', url.searchParams.get('limit') ?? 10),
    }
  }
  if (rest === 'status' && method === 'GET') {
    const result = await overview(url.searchParams.get('sessionId') ?? '', 1)
    return {
      status: 200,
      body: {
        ...result.status,
        configured: true,
        nativeTurnInjection: result.nativeTurnInjection,
        paused: result.paused,
        settings: result.settings,
        knowledgeAvailable: result.knowledgeAvailable,
      },
    }
  }
  if (method !== 'POST') return null
  const payload = body && typeof body === 'object' && !Array.isArray(body) ? body : {}
  if (rest === 'settings') {
    const result = await auto.saveSettings(payload)
    return { status: 200, body: { ...result, settings: result.settings } }
  }
  if (rest === 'pause') {
    if (typeof payload.sessionId !== 'string' || !payload.sessionId.trim() || typeof payload.paused !== 'boolean') {
      return bad('请提供 { sessionId, paused }')
    }
    const sessionId = payload.sessionId.trim()
    if (payload.paused) await auto.pauseNext({ sessionId })
    else if (typeof auto.resumeNext === 'function') await auto.resumeNext(sessionId)
    else await auto.resumeNext?.({ sessionId })
    return { status: 200, body: { sessionId, paused: payload.paused } }
  }
  if (rest === 'aggregate') {
    if (typeof payload.sessionId !== 'string' || !payload.sessionId.trim() || typeof payload.enabled !== 'boolean') {
      return bad('请提供 { sessionId, enabled }')
    }
    const result = await auto.setSessionAggregate({ sessionId: payload.sessionId.trim(), enabled: payload.enabled })
    return { status: 200, body: { sessionId: result.sessionId, enabled: result.aggregate } }
  }
  if (rest === 'revalidate') {
    const result = await auto.revalidateSources()
    return { status: 200, body: { sources: result } }
  }
  if (rest === 'restore') {
    const ref = payload.ref ?? payload.sourceKey ?? payload.id ?? payload.rel
    if (typeof ref !== 'string' || !ref.trim()) return bad('请提供要重新确认的知识来源 ref')
    const result = await auto.restoreSource(ref.trim())
    return {
      status: result?.restored ? 200 : 409,
      body: result?.restored
        ? result
        : {
            ...result,
            error: {
              code: 'SOURCE_NOT_RESTORED',
              message: '来源仍不可用或版本尚未确认，暂停召回保持不变',
              action: 'none',
            },
          },
    }
  }
  return null
}
