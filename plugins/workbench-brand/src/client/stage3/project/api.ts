/** Same-origin client for V2 project registration. Host validates every path and identity. */

export type ProjectDirectoryStatus = 'available' | 'missing' | 'replaced' | 'denied' | 'unbound' | 'unverified'

export interface ProjectView {
  readonly projectId: string
  readonly spaceId: string
  readonly name: string
  readonly displayName: string
  readonly bindingVersion: number
  readonly status: string
  readonly directoryRef: string | null
  readonly directoryName: string | null
  readonly directoryStatus: ProjectDirectoryStatus
  readonly directoryAccess?: 'read' | 'write'
  readonly directoryWritable?: boolean
  readonly inboxRef?: string | null
  readonly inboxName?: string | null
  readonly inboxStatus?: ProjectDirectoryStatus | 'none'
  readonly hasInbox?: boolean
  readonly createdAt: string
  readonly updatedAt: string
}

export interface ProjectPreviewView {
  readonly previewId: string
  readonly requestId: string
  readonly previewVersion: number
  readonly kind: 'create-new' | 'adopt-existing'
  readonly name: string
  readonly displayName: string
  readonly directoryName: string
  readonly parentName?: string | null
  readonly inboxName?: string | null
  readonly willCreateDirectory: boolean
  readonly willCreateInbox: boolean
  readonly warnings: readonly string[]
}

export class ProjectApiError extends Error {
  readonly code: string
  readonly status: number
  constructor(message: string, code: string, status: number) {
    super(message)
    this.name = 'ProjectApiError'
    this.code = code
    this.status = status
  }
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}), ...(init?.headers ?? {}) },
      ...init,
    })
  } catch {
    throw new ProjectApiError('无法连接到当前空间，项目操作未提交', 'NETWORK_ERROR', 0)
  }
  let body: any = null
  try { body = await response.json() } catch { body = null }
  if (!response.ok || body?.ok === false) {
    const code = typeof body?.error?.code === 'string' ? body.error.code : `HTTP_${response.status}`
    const message = typeof body?.error?.message === 'string' ? body.error.message : `项目操作失败（${response.status}）`
    throw new ProjectApiError(message, code, response.status)
  }
  return body as T
}

function normalizeProject(raw: any): ProjectView {
  return {
    projectId: String(raw.projectId),
    spaceId: String(raw.spaceId),
    name: String(raw.name ?? raw.displayName),
    displayName: String(raw.displayName ?? raw.name),
    bindingVersion: Number(raw.bindingVersion),
    status: String(raw.status ?? 'active'),
    directoryRef: typeof raw.directoryRef === 'string' ? raw.directoryRef : null,
    directoryName: typeof raw.directoryName === 'string' ? raw.directoryName : null,
    directoryStatus: ['available', 'missing', 'replaced', 'denied', 'unbound', 'unverified'].includes(raw.directoryStatus) ? raw.directoryStatus : 'unverified',
    directoryAccess: raw.directoryAccess === 'read' ? 'read' : raw.directoryAccess === 'write' ? 'write' : undefined,
    directoryWritable: raw.directoryWritable === true,
    inboxRef: typeof raw.inboxRef === 'string' ? raw.inboxRef : null,
    inboxName: typeof raw.inboxName === 'string' ? raw.inboxName : null,
    inboxStatus: raw.inboxStatus === 'none' || ['available', 'missing', 'replaced', 'denied', 'unbound', 'unverified'].includes(raw.inboxStatus) ? raw.inboxStatus : undefined,
    hasInbox: raw.hasInbox === true,
    createdAt: String(raw.createdAt ?? ''),
    updatedAt: String(raw.updatedAt ?? ''),
  }
}

export async function listProjects(): Promise<ProjectView[]> {
  const body = await call<{ projects?: unknown[] }>('/local/v1/v2/projects/list', { method: 'GET' })
  return Array.isArray(body.projects) ? body.projects.map(normalizeProject) : []
}

export async function readProject(projectId: string): Promise<ProjectView> {
  const body = await call<{ project: unknown }>('/local/v1/v2/projects/read', { method: 'POST', body: JSON.stringify({ projectId }) })
  return normalizeProject(body.project)
}

export interface ProjectPreviewInput {
  readonly kind: 'create-new' | 'adopt-existing'
  readonly requestId: string
  readonly name: string
  readonly directory?: string
  readonly parentDirectory?: string
  readonly inbox?: boolean
  readonly inboxDirectory?: string
}

export async function previewProject(input: ProjectPreviewInput): Promise<ProjectPreviewView> {
  const body = await call<{ preview: any }>('/local/v1/v2/projects/preview', {
    method: 'POST',
    body: JSON.stringify({
      requestId: input.requestId,
      kind: input.kind,
      name: input.name,
      ...(input.directory ? { directoryPath: input.directory } : {}),
      ...(input.parentDirectory ? { parentPath: input.parentDirectory } : {}),
      ...(input.inbox !== undefined ? { inbox: input.inbox } : {}),
      ...(input.inboxDirectory ? { inboxPath: input.inboxDirectory } : {}),
    }),
  })
  const raw = body.preview
  return {
    previewId: String(raw.previewId),
    requestId: String(raw.requestId),
    previewVersion: Number(raw.previewVersion),
    kind: raw.kind === 'create-new' ? 'create-new' : 'adopt-existing',
    name: String(raw.name),
    displayName: String(raw.name),
    directoryName: String(raw.directory?.displayName ?? raw.name),
    parentName: null,
    inboxName: raw.inbox?.displayName ?? null,
    willCreateDirectory: raw.directory?.willCreate === true,
    willCreateInbox: raw.inbox?.willCreate === true,
    warnings: Array.isArray(raw.warnings) ? raw.warnings.map(String) : [],
  }
}

export async function confirmProject(input: {
  readonly previewId: string
  readonly requestId: string
  readonly previewVersion: number
}): Promise<ProjectView> {
  const body = await call<{ project: unknown }>('/local/v1/v2/projects/confirm', { method: 'POST', body: JSON.stringify(input) })
  return normalizeProject(body.project)
}

export async function renameProject(projectId: string, name: string, expectedBindingVersion: number): Promise<ProjectView> {
  const body = await call<{ project: unknown }>('/local/v1/v2/projects/rename', {
    method: 'POST', body: JSON.stringify({ projectId, displayName: name, expectedBindingVersion }),
  })
  return normalizeProject(body.project)
}

export async function relocateProject(projectId: string, directory: string, expectedBindingVersion: number): Promise<ProjectView> {
  const body = await call<{ project: unknown }>('/local/v1/v2/projects/relocate', {
    method: 'POST', body: JSON.stringify({ projectId, directoryPath: directory, expectedBindingVersion }),
  })
  return normalizeProject(body.project)
}

export function projectPointerKey(spaceId: string): string {
  return `no996:project-scope:v1:${spaceId}`
}
