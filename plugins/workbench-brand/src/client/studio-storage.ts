/**
 * Same-origin client for the workbench business Host's studio subresource.
 *
 * Pages never import this module directly: `StudioPanel` injects an instance
 * through `StudioContext.studioStorage`, keeping page UI free of network and
 * browser-storage code while preserving the single writer and owner checks.
 */
import type {
  StudioDraftRecord,
  StudioRecordScope,
  StudioStorage,
  StudioStorageSnapshot,
  StudioVersionRecord,
} from './studios/types.ts'

const STUDIO_API = '/local/v1/panels/studio'

/** Owner-scoped preflight is read-only and returns a skill pin rather than a draft snapshot. */
export async function checkStudioSession(sessionId:string,actionId:string,signal:AbortSignal) {
  const response=await fetch(`${STUDIO_API}/skill`,{
    method:'POST',credentials:'same-origin',signal,headers:{'content-type':'application/json',accept:'application/json'},
    body:JSON.stringify({sessionId,actionId}),
  })
  const result=await response.json()
  if (!response.ok || !result?.ok) throw Error(result?.error?.message || '无法核验会话 Skill，请检查业务插件')
  return result.data
}

export class StudioStorageError extends Error {
  readonly code: string
  readonly status: number
  constructor(message: string, code = 'STUDIO_STORAGE_FAILED', status = 0) {
    super(message)
    this.name = 'StudioStorageError'
    this.code = code
    this.status = status
  }
}

export function studioMutationId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `studio-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function retryable(error: unknown): boolean {
  if (!(error instanceof StudioStorageError)) return false
  return error.status === 0 || error.status >= 500
}

async function requestStudio(
  path: string,
  body: Readonly<Record<string, unknown>>,
  signal?: AbortSignal,
): Promise<StudioStorageSnapshot> {
  let response: Response
  try {
    response = await fetch(`${STUDIO_API}/${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw new StudioStorageError('保存已取消', 'ABORTED', 0)
    throw new StudioStorageError('创作数据暂时无法连接，当前编辑仍保留在页面', 'NETWORK_UNAVAILABLE', 0)
  }
  const text = await response.text().catch(() => '')
  let parsed: any = null
  try { parsed = text ? JSON.parse(text) : null } catch { parsed = null }
  if (!response.ok || !parsed || parsed.available !== true) {
    const code = typeof parsed?.error?.code === 'string' ? parsed.error.code : `HTTP_${response.status}`
    const message = typeof parsed?.error?.message === 'string'
      ? parsed.error.message
      : response.status === 413
        ? '保存内容超过上限，请复制备份后缩短内容'
        : `创作数据请求失败（${response.status || '网络'}）`
    throw new StudioStorageError(message, code, response.status)
  }
  return parsed as StudioStorageSnapshot
}

function normalizeScope(scope: StudioRecordScope): { pageId: string; projectId: string | null } {
  return { pageId: scope.pageId, projectId: scope.projectId ?? null }
}

export function createStudioStorage(): StudioStorage {
  const id = 'no996-professional-studio-storage-v1'
  return {
    id,
    async snapshot<T = unknown>(scope: StudioRecordScope): Promise<StudioStorageSnapshot<T>> {
      return await requestStudio('snapshot', normalizeScope(scope)) as StudioStorageSnapshot<T>
    },
    async saveDraft<T = unknown>(input: StudioRecordScope & {
      readonly draftId: string
      readonly expectedRevision?: number
      readonly mutationId: string
      readonly title: string
      readonly summary?: string
      readonly data: T
      readonly source?: StudioVersionRecord<T>['source']
    }): Promise<StudioStorageSnapshot<T>> {
      const body = {
        ...normalizeScope(input),
        draftId: input.draftId,
        ...(input.expectedRevision === undefined ? {} : { expectedRevision: input.expectedRevision }),
        mutationId: input.mutationId,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        data: input.data,
        ...(input.source ? { source: input.source } : {}),
      }
      return await requestStudio('draft/save', body) as StudioStorageSnapshot<T>
    },
    async saveVersion<T = unknown>(input: StudioRecordScope & {
      readonly id?: string
      readonly mutationId: string
      readonly title: string
      readonly summary?: string
      readonly data: T
      readonly source?: StudioVersionRecord<T>['source']
    }): Promise<StudioStorageSnapshot<T>> {
      const body = {
        ...normalizeScope(input),
        mutationId: input.mutationId,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        data: input.data,
        ...(input.source ? { source: input.source } : {}),
      }
      return await requestStudio('history/save', body) as StudioStorageSnapshot<T>
    },
    async deleteVersion(input) {
      return await requestStudio('history/delete', {
        ...normalizeScope(input),
        id: input.id,
        mutationId: input.mutationId,
      })
    },
    async clearHistory(input) {
      return await requestStudio('history/clear', {
        ...normalizeScope(input),
        mutationId: input.mutationId,
      })
    },
    async saveRun(input) {
      return await requestStudio('run/save', {
        ...normalizeScope(input),
        mutationId: input.mutationId,
        run: input.run,
      })
    },
  }
}

export type { StudioDraftRecord, StudioVersionRecord }
