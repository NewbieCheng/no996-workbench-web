/**
 * Same-origin reader for the current space's loopback control origin and
 * stable space id. The Host route only returns `{spaceId,label,controlOrigin}`
 * for the authenticated owner; it exposes no token, path, or cross-Host data.
 */

export interface SpaceContext {
  readonly spaceId: string
  readonly label: string
  readonly controlOrigin: string
}

export const SPACE_CONTEXT_PATH = '/local/v1/space/context'

/** 空间信息读取超时；超过后以可读错误失败，由调用方展示重试入口（不要无限 loading）。 */
export const SPACE_CONTEXT_TIMEOUT_MS = 8000

export function isAbortError(error: unknown): boolean {
  if (typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError') return true
  return error instanceof Error && error.name === 'AbortError'
}

function createAbortError(): Error {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('The operation was aborted', 'AbortError') as unknown as Error
  }
  const error = new Error('The operation was aborted')
  error.name = 'AbortError'
  return error
}

function createTimeoutError(timeoutMs: number): Error {
  return new Error(`读取空间信息超时（${timeoutMs}ms），请重试`)
}

export function parseSpaceContext(body: unknown): SpaceContext {
  if (body === null || typeof body !== 'object') throw new Error('空间信息响应格式无效')
  const record = body as Record<string, unknown>
  if (record.ok !== true || typeof record.spaceId !== 'string' || record.spaceId.length === 0 || typeof record.controlOrigin !== 'string') {
    throw new Error(typeof (record.error as { message?: unknown } | undefined)?.message === 'string'
      ? String((record.error as { message: string }).message)
      : '读取空间信息失败')
  }
  if (record.spaceId.length > 160) throw new Error('空间标识无效')
  let origin: URL
  try {
    origin = new URL(record.controlOrigin)
  } catch {
    throw new Error('空间控制面地址无效')
  }
  if ((origin.protocol !== 'http:' && origin.protocol !== 'https:')
    || origin.username !== '' || origin.password !== ''
    || origin.pathname !== '/' || origin.search !== '' || origin.hash !== '') {
    throw new Error('空间控制面地址无效')
  }
  const label = typeof record.label === 'string' && record.label.trim().length > 0
    ? record.label.trim().slice(0, 60)
    : record.spaceId
  return { spaceId: record.spaceId, label, controlOrigin: origin.origin }
}

interface SpaceContextFetchState {
  originalFetch: typeof fetch
  cached: Response | null
  inflight: Promise<Response> | null
  controller: AbortController | null
}

const SPACE_CONTEXT_FETCH_STATE = Symbol.for('no996.space-context.fetch-state.v1')

function fetchStateOf(target: (Window & typeof globalThis) | null): SpaceContextFetchState | null {
  if (!target) return null
  return (target as unknown as Record<symbol, SpaceContextFetchState | undefined>)[SPACE_CONTEXT_FETCH_STATE] ?? null
}

function isSpaceContextGet(input: RequestInfo | URL, init: RequestInit | undefined, target: Window & typeof globalThis): boolean {
  try {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const url = new URL(raw, target.location.href)
    const method = String(init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase()
    return method === 'GET' && url.origin === target.location.origin && url.pathname === SPACE_CONTEXT_PATH && url.search === ''
  } catch {
    return false
  }
}

/**
 * 同一 Host 页面里品牌插件与受保护左栏各自读取一次空间上下文。左栏源码不可改，
 * 因此这里在页面 fetch 层按「同源 GET /local/v1/space/context」合并请求：
 * - 飞行中的调用共享同一网络请求，并各拿一份 Response.clone()；
 * - 成功的响应留作本页缓存，后续挂载/重试不再重复发请求；
 * - 失败/非 2xx 不缓存，下一次调用可重新尝试；
 * - 共享请求不绑定某个调用方的 AbortSignal，避免一方卸载取消另一方的读取；
 *   超时由 `loadSpaceContext` 的竞速处理，并在超时时主动放弃并中止本次共享请求。
 * 其他任何 URL 或方法原样透传，不改变官方应用网络行为。
 */
export function installSpaceContextFetchCoalescing(
  target: (Window & typeof globalThis) | null = typeof window !== 'undefined' ? window : null,
): void {
  if (!target || typeof target.fetch !== 'function' || fetchStateOf(target)) return
  const originalFetch = target.fetch.bind(target)
  const state: SpaceContextFetchState = { originalFetch, cached: null, inflight: null, controller: null }
  ;(target as unknown as Record<symbol, SpaceContextFetchState>)[SPACE_CONTEXT_FETCH_STATE] = state
  target.fetch = ((input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    if (!isSpaceContextGet(input, init, target)) return originalFetch(input, init)
    if (state.cached) return Promise.resolve(state.cached.clone())
    if (state.inflight) return state.inflight.then((response) => response.clone())
    const controller = new AbortController()
    const { signal: _callerSignal, ...passthrough } = init ?? {}
    const request = originalFetch(input, { ...passthrough, method: 'GET', signal: controller.signal })
    state.controller = controller
    state.inflight = request
    void request.then(
      (response) => {
        if (state.inflight === request) {
          state.inflight = null
          state.controller = null
          if (response.ok) state.cached = response
        }
      },
      () => {
        if (state.inflight === request) {
          state.inflight = null
          state.controller = null
        }
      },
    )
    return request.then((response) => response.clone())
  }) as typeof fetch
}

function abandonSharedSpaceContextRequest(target: (Window & typeof globalThis) | null = typeof window !== 'undefined' ? window : null): void {
  const state = fetchStateOf(target)
  if (!state) return
  const controller = state.controller
  state.inflight = null
  state.controller = null
  try { controller?.abort() } catch { /* ignore */ }
}

/** 测试辅助：清空模块缓存与页面级请求缓存。 */
export function resetSpaceContextForTests(): void {
  cachedSpaceContext = null
  spaceContextInFlight = null
  const state = fetchStateOf(typeof window !== 'undefined' ? window : null)
  if (state) {
    state.cached = null
    const controller = state.controller
    state.inflight = null
    state.controller = null
    try { controller?.abort() } catch { /* ignore */ }
  }
}

async function requestSpaceContext(timeoutMs: number): Promise<SpaceContext> {
  if (typeof fetch !== 'function') throw new Error('当前环境不支持读取空间信息')
  let timedOut = false
  let rejectOnTimeout: ((error: Error) => void) | null = null
  const timeoutPromise = new Promise<never>((_resolve, reject) => { rejectOnTimeout = reject })
  const timer = setTimeout(() => {
    timedOut = true
    rejectOnTimeout?.(createTimeoutError(timeoutMs))
    abandonSharedSpaceContextRequest()
  }, timeoutMs)

  const operation = (async (): Promise<SpaceContext> => {
    let response: Response
    try {
      response = await fetch(SPACE_CONTEXT_PATH, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { accept: 'application/json' },
      })
    } catch (error) {
      if (timedOut) throw createTimeoutError(timeoutMs)
      if (isAbortError(error)) throw error
      throw new Error('无法连接到当前空间宿主，空间信息读取失败')
    }
    if (timedOut) throw createTimeoutError(timeoutMs)
    let body: unknown = null
    try {
      body = await response.json()
    } catch (error) {
      if (timedOut) throw createTimeoutError(timeoutMs)
      if (isAbortError(error)) throw error
      body = null
    }
    if (!response.ok) {
      const message = typeof (body as { error?: { message?: unknown } } | null)?.error?.message === 'string'
        ? String((body as { error: { message: string } }).error.message)
        : `读取空间信息失败（HTTP ${response.status}）`
      throw new Error(message)
    }
    return parseSpaceContext(body)
  })()

  try {
    // 与超时竞速：即使 fetch 实现忽略 AbortSignal，超时也必须结束等待。
    return await Promise.race([operation, timeoutPromise])
  } catch (error) {
    if (timedOut) throw createTimeoutError(timeoutMs)
    throw error
  } finally {
    clearTimeout(timer)
  }
}

function withCallerSignal<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise
  if (signal.aborted) return Promise.reject(createAbortError())
  return new Promise<T>((resolve, reject) => {
    const onAbort = (): void => {
      signal.removeEventListener('abort', onAbort)
      reject(createAbortError())
    }
    signal.addEventListener('abort', onAbort, { once: true })
    promise.then(
      (value) => {
        signal.removeEventListener('abort', onAbort)
        resolve(value)
      },
      (error: unknown) => {
        signal.removeEventListener('abort', onAbort)
        reject(error)
      },
    )
  })
}

/**
 * 模块级单飞 + 成功缓存：同一页面的并发/后续读取共享一次
 * `/local/v1/space/context` 请求。失败不缓存，下一次调用（例如点击重试）
 * 会重新请求；每个调用方自己的 AbortSignal 只取消自己的等待，不取消共享请求。
 */
let spaceContextInFlight: Promise<SpaceContext> | null = null
let cachedSpaceContext: SpaceContext | null = null

/** Read the current space context from the current Host origin. Never sends credentials elsewhere. */
export function loadSpaceContext(
  signal?: AbortSignal,
  timeoutMs: number = SPACE_CONTEXT_TIMEOUT_MS,
): Promise<SpaceContext> {
  if (signal?.aborted) return Promise.reject(createAbortError())
  if (cachedSpaceContext !== null) return withCallerSignal(Promise.resolve(cachedSpaceContext), signal)
  if (spaceContextInFlight === null) {
    const promise = requestSpaceContext(timeoutMs).then((context) => {
      cachedSpaceContext = context
      return context
    })
    spaceContextInFlight = promise
    const clearInFlight = (): void => {
      if (spaceContextInFlight === promise) spaceContextInFlight = null
    }
    void promise.then(clearInFlight, clearInFlight)
  }
  return withCallerSignal(spaceContextInFlight, signal)
}

// 浏览器入口在模块求值时安装，早于任何 React effect（受保护左栏的读取也会命中）。
installSpaceContextFetchCoalescing()
