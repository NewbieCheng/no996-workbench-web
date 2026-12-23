import type { StudioApiRequest, StudioHttpClientOptions } from './config.ts'
import {
  mapHttpFailure,
  normalizeRequestFailure,
  type ClientErrorFactory,
} from './errors.ts'

export function normalizeBasePath(raw: string | undefined, prefix: string, make: ClientErrorFactory): string {
  const value = raw === undefined ? prefix : raw
  if (typeof value !== 'string' || value.length === 0) {
    throw make(`basePath 必须是以 ${prefix} 开头的同源路径。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  const trimmed = value.length > 1 ? value.replace(/\/+$/, '') : value
  if (trimmed === prefix) return prefix
  if (!trimmed.startsWith(`${prefix}/`)) {
    throw make(`basePath 必须是以 ${prefix} 开头的同源路径。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  const rest = trimmed.slice(prefix.length + 1)
  if (!/^[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*$/.test(rest)) {
    throw make(`basePath 必须是以 ${prefix} 开头的同源路径。`, 0, 'INVALID_BASE_PATH', 'none')
  }
  if (rest.split('/').some((segment) => segment === '.' || segment === '..')) {
    throw make('basePath 不能包含相对路径段。', 0, 'INVALID_BASE_PATH', 'none')
  }
  return trimmed
}

export function assertApiPath(path: string, prefix: string, make: ClientErrorFactory): void {
  if (typeof path !== 'string' || !(path === prefix || path.startsWith(`${prefix}/`))) {
    throw make(`请求路径必须位于 ${prefix} 下。`, 0, 'INVALID_PATH', 'none')
  }
  if (path.startsWith('//') || path.includes('\\') || /[\u0000-\u001f\u007f\s]/.test(path)) {
    throw make('请求路径必须是同源相对 API 路径。', 0, 'INVALID_PATH', 'none')
  }
  const pathname = path.split('?')[0].split('#')[0]
  if (pathname !== prefix && !pathname.startsWith(`${prefix}/`)) {
    throw make(`请求路径必须位于 ${prefix} 下。`, 0, 'INVALID_PATH', 'none')
  }
  if (pathname.split('/').some((segment) => segment === '.' || segment === '..')) {
    throw make('请求路径不能包含相对路径段。', 0, 'INVALID_PATH', 'none')
  }
}

export function createDefaultRequest(options: StudioHttpClientOptions, make: ClientErrorFactory): StudioApiRequest {
  const timeoutMs =
    typeof options.timeoutMs === 'number' && Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
      ? options.timeoutMs
      : 0
  const externalSignal = options.signal

  return async (method: string, path: string, body?: unknown): Promise<unknown> => {
    const hasBody = body !== undefined
    const controller = new AbortController()
    let timedOut = false
    let timer: ReturnType<typeof setTimeout> | null = null
    const onAbort = () => {
      try { controller.abort() } catch { /* ignore */ }
    }
    if (externalSignal) {
      if (externalSignal.aborted) onAbort()
      else externalSignal.addEventListener('abort', onAbort, { once: true })
    }
    if (timeoutMs > 0) {
      timer = setTimeout(() => {
        timedOut = true
        onAbort()
      }, timeoutMs)
    }
    try {
      const headers: Record<string, string> = { accept: 'application/json' }
      const init: RequestInit = {
        method,
        credentials: 'same-origin',
        cache: 'no-store',
        headers,
        signal: controller.signal,
      }
      if (hasBody) {
        headers['content-type'] = 'application/json'
        init.body = JSON.stringify(body)
      }
      let response: Response
      try {
        response = await fetch(path, init)
      } catch {
        if (externalSignal?.aborted) throw make('请求已取消。', 0, 'ABORTED', 'none')
        if (timedOut) throw make('请求超时，请稍后重试。', 0, 'TIMEOUT', 'retry')
        throw make('无法连接到当前空间的服务，请确认官方 Host 仍在运行。', 0, 'NETWORK_ERROR', 'retry')
      }
      let raw: string
      try {
        raw = await response.text()
      } catch {
        if (externalSignal?.aborted) throw make('请求已取消。', 0, 'ABORTED', 'none')
        if (timedOut) throw make('请求超时，请稍后重试。', 0, 'TIMEOUT', 'retry')
        throw make('读取服务响应失败，请稍后重试。', 0, 'NETWORK_ERROR', 'retry')
      }
      let payload: unknown = null
      let parsed = true
      if (raw.length > 0) {
        try {
          payload = JSON.parse(raw)
        } catch {
          parsed = false
        }
      }
      if (!response.ok) throw mapHttpFailure(response.status, payload, make)
      if (!parsed) throw make('读取服务响应失败，请稍后重试。', response.status, 'INVALID_RESPONSE', 'retry')
      return payload
    } finally {
      if (timer !== null) clearTimeout(timer)
      if (externalSignal) externalSignal.removeEventListener('abort', onAbort)
    }
  }
}

export function createTransport(
  options: StudioHttpClientOptions,
  prefix: string,
  make: ClientErrorFactory,
): (method: 'GET' | 'POST', subPath: string, body?: unknown) => Promise<unknown> {
  const base = normalizeBasePath(options.basePath, prefix, make)
  const injected = typeof options.request === 'function' ? options.request : null
  const transport = injected ?? createDefaultRequest(options, make)

  return async (method: 'GET' | 'POST', subPath: string, body?: unknown): Promise<unknown> => {
    if (
      typeof subPath !== 'string' ||
      !subPath.startsWith('/') ||
      subPath.startsWith('//') ||
      subPath.includes('\\') ||
      /[\u0000-\u001f\u007f]/.test(subPath)
    ) {
      throw make('请求路径无效。', 0, 'INVALID_PATH', 'none')
    }
    const fullPath = `${base}${subPath}`
    assertApiPath(fullPath, prefix, make)
    try {
      if (body === undefined) return await transport(method, fullPath)
      return await transport(method, fullPath, body)
    } catch (error) {
      throw normalizeRequestFailure(error, make)
    }
  }
}
