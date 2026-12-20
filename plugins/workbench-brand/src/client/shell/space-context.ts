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

export function isAbortError(error: unknown): boolean {
  if (typeof DOMException !== 'undefined' && error instanceof DOMException && error.name === 'AbortError') return true
  return error instanceof Error && error.name === 'AbortError'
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

/** Read the current space context from the current Host origin. Never sends credentials elsewhere. */
export async function loadSpaceContext(signal?: AbortSignal): Promise<SpaceContext> {
  if (typeof fetch !== 'function') throw new Error('当前环境不支持读取空间信息')
  let response: Response
  try {
    response = await fetch(SPACE_CONTEXT_PATH, {
      method: 'GET',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json' },
      signal,
    })
  } catch (error) {
    if (isAbortError(error)) throw error
    throw new Error('无法连接到当前空间宿主，空间信息读取失败')
  }
  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    body = null
  }
  if (!response.ok) {
    const message = typeof (body as { error?: { message?: unknown } } | null)?.error?.message === 'string'
      ? String((body as { error: { message: string } }).error.message)
      : `读取空间信息失败（HTTP ${response.status}）`
    throw new Error(message)
  }
  return parseSpaceContext(body)
}
