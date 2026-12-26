import { ProjectApiError } from './api.ts'

export const FILE_CATEGORIES = [
  { value: 'product', label: '产品' },
  { value: 'brand', label: '品牌' },
  { value: 'sales', label: '销售' },
  { value: 'operations', label: '运营' },
  { value: 'legal', label: '法务' },
  { value: 'finance', label: '财务' },
  { value: 'other', label: '其他' },
] as const

export interface ResolvedGrant {
  readonly grantId: string
  readonly kind: 'main' | 'additional' | 'readonly'
  readonly grantVersion: number
  readonly readable: boolean
  readonly writable: boolean
}

export interface GrantFileView {
  readonly sourceId: string
  readonly grantId: string
  readonly filename: string
  readonly version: string
  readonly firstLine: string
  readonly lastLine: string
  readonly category: string | null
  readonly categoryLabel: string | null
  readonly categorySource: string | null
  readonly status: 'pending' | 'indexed' | 'skipped' | 'stale'
  readonly skipReason: string | null
  readonly confirmedAt: string | null
  readonly indexedAt: string | null
}

export interface GrantProgress {
  readonly processed: number
  readonly total: number
  readonly pending: number
  readonly indexed: number
  readonly skipped: number
  readonly failed: number
}

export interface ProjectGrantsState {
  readonly ok: boolean
  readonly code?: string
  readonly message?: string
  readonly permissionVersion?: string
  readonly isolation?: { readonly isolated: boolean; readonly marker: string; readonly reason: string }
  readonly grants?: readonly ResolvedGrant[]
  readonly invalid?: readonly { readonly grantId: string; readonly code: string }[]
}

async function post<T>(path: string, body: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ProjectApiError('无法连接到当前空间，资料操作未提交', 'NETWORK_ERROR', 0)
  }
  let payload: any = null
  try { payload = await response.json() } catch { payload = null }
  if (!response.ok) {
    throw new ProjectApiError(payload?.error?.message ?? `资料操作失败（${response.status}）`, payload?.error?.code ?? `HTTP_${response.status}`, response.status)
  }
  return payload as T
}

export async function resolveGrants(projectId: string): Promise<ProjectGrantsState> {
  return post('/local/v1/v2/grants/resolve', { projectId })
}

export async function addGrant(projectId: string, kind: 'additional' | 'readonly', path: string): Promise<ProjectGrantsState> {
  return post('/local/v1/v2/grants/add', { projectId, kind, path })
}

export async function removeGrant(projectId: string, grantId: string): Promise<ProjectGrantsState> {
  return post('/local/v1/v2/grants/remove', { projectId, grantId })
}

export interface ListedGrantFiles extends ProjectGrantsState {
  readonly files?: readonly GrantFileView[]
  readonly progress?: GrantProgress
  readonly batch?: { readonly offset: number; readonly limit: number; readonly hasMore: boolean; readonly nextOffset: number | null }
}

export async function listGrantFiles(projectId: string, offset = 0): Promise<ListedGrantFiles> {
  return post('/local/v1/v2/grants/files', { projectId, offset, limit: 100 })
}

export interface ConfirmGrantsResult {
  readonly ok: boolean
  readonly code?: string
  readonly message?: string
  readonly indexed: number
  readonly rejected: number
  readonly results: readonly { readonly sourceId: string; readonly ok: boolean; readonly code?: string; readonly message?: string }[]
  readonly permissionVersion: string | null
}

export async function confirmGrantSelections(
  projectId: string,
  selections: readonly { readonly sourceId: string; readonly category: string }[],
): Promise<ConfirmGrantsResult> {
  return post('/local/v1/v2/grants/confirm', { projectId, selections, confirmed: true })
}

export async function queryGrantIndex(projectId: string, category?: string): Promise<{ ok: boolean; code?: string; message?: string; items?: readonly GrantFileView[] }> {
  return post('/local/v1/v2/grants/index', { projectId, ...(category ? { category } : {}) })
}
