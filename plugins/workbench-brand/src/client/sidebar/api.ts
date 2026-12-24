/**
 * Read-only same-origin clients for the additive sidebar panels.
 * Every request is a GET with the official session cookie; no write,
 * execution, RPC mutation, local storage, or credential access lives here.
 */
import {
  normalizeCapabilityCatalog,
  normalizeKnowledgeProjects,
  normalizeSystemOverview,
  SidebarDataError,
  type CapabilityCatalogView,
  type KnowledgeProjectsView,
  type SystemOverviewView,
} from './model.ts'

async function requestJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const response = await fetch(path, {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { accept: 'application/json' },
    signal,
  })
  const raw = await response.text()
  let body: unknown = null
  if (raw.length > 0) {
    try {
      body = JSON.parse(raw)
    } catch {
      body = null
    }
  }
  if (!response.ok) {
    const record = body !== null && typeof body === 'object' ? body as Record<string, unknown> : null
    const failure = record !== null && record.error !== null && typeof record.error === 'object'
      ? record.error as Record<string, unknown>
      : null
    const message = typeof failure?.message === 'string' && failure.message.length > 0
      ? failure.message
      : `请求失败（${response.status}）`
    const code = typeof failure?.code === 'string' && failure.code.length > 0
      ? failure.code
      : `HTTP_${response.status}`
    throw new SidebarDataError(message, code, response.status)
  }
  return body
}

/** `GET /local/v1/capabilities/catalog` from the workbench business service. */
export async function getCapabilityCatalog(signal?: AbortSignal): Promise<CapabilityCatalogView> {
  const body = await requestJson('/local/v1/capabilities/catalog', signal)
  return normalizeCapabilityCatalog(body)
}

/** `GET /local/v1/system/overview` — the business service's read-only self-description. */
export async function getSystemOverview(signal?: AbortSignal): Promise<SystemOverviewView> {
  const body = await requestJson('/local/v1/system/overview', signal)
  return normalizeSystemOverview(body)
}

/**
 * `GET /api/workbench-knowledge/projects` — the knowledge plugin owns project
 * master data. A 404 means the plugin is disabled or the route is not wired.
 */
export async function getKnowledgeProjects(signal?: AbortSignal): Promise<KnowledgeProjectsView> {
  const body = await requestJson('/api/workbench-knowledge/projects', signal)
  return normalizeKnowledgeProjects(body)
}
