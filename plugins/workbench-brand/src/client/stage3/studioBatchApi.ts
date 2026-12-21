import type { StudioBatchRowInput } from '../../../../../shared/studio-batch.ts'

const BATCH_API = '/local/v1/stage3/batch'

export interface BatchIssue {
  readonly rowId?: string
  readonly code: string
  readonly message: string
}

export interface BatchPreviewRow {
  readonly rowId: string
  readonly actionId: string
  readonly label?: string
  readonly valid: boolean
  readonly issues: readonly BatchIssue[]
  readonly skill?: { readonly name: string; readonly version: string; readonly contentHash: string }
  readonly capability?: string
  readonly resolvedPresetId?: string
  readonly requiredTools?: readonly string[]
}

export interface BatchLead {
  readonly mode: 'existing' | 'new'
  readonly sessionId: string | null
  readonly valid: boolean
  readonly presetId?: string | null
  readonly teamEnabled?: boolean
  readonly model?: { readonly provider: string; readonly model: string } | null
  readonly capacity?: {
    readonly running?: number
    readonly limit?: number | null
    readonly available?: number | null
    readonly required?: number
    readonly sufficient?: boolean
  }
  readonly maxDepth?: number | null
}

export interface BatchPreview {
  readonly valid: boolean
  readonly contractVersion: string
  readonly planDigest: string | null
  readonly rows: readonly BatchPreviewRow[]
  readonly issues: readonly BatchIssue[]
  readonly lead: BatchLead
  readonly capacity?: BatchLead['capacity']
  readonly limits?: { readonly maxRows: number }
}

export interface BatchReceiptRow {
  readonly rowId: string
  readonly actionId: string
  readonly pageId: string
  readonly label: string
  readonly skill: { readonly name: string; readonly version: string; readonly contentHash: string }
  readonly presetId: string
  readonly dependsOn: readonly string[]
  readonly projectId?: string | null
  readonly taskId: string | null
  readonly memberId: string | null
  readonly memberName: string | null
}

export interface BatchReceipt {
  readonly clientMutationId: string
  readonly planDigest: string
  readonly status: 'registering' | 'accepted' | 'ambiguous'
  readonly rootSessionId: string | null
  readonly leadCreated: boolean
  readonly createdAt: number
  readonly updatedAt: number
  readonly rows: readonly BatchReceiptRow[]
  readonly errorCode?: string
  readonly error?: string
}

export interface BatchEvidence {
  readonly actionId: string
  readonly actionContractVersion: string
  readonly rowId: string
  readonly skill: {
    readonly name: string
    readonly version: string
    readonly contentHash: string
    readonly provider: string
  }
  readonly invocation: {
    readonly mode: 'tool'
    readonly toolCallId: string | null
    readonly sourceKind: 'tool/result'
    readonly seq: number
    readonly callSeq: number
    readonly turn?: number
  }
  readonly presetId: string
  readonly model: { readonly provider: string; readonly model: string }
  readonly sessionId: string
  readonly taskId: string
  readonly memberId: string
  readonly seq: number
  readonly turn?: number
  readonly inputDigest: string
  readonly outputDigest: string
  readonly validation: 'passed'
  readonly adoption: 'candidate'
}

export interface BatchCandidate {
  readonly actionId: string
  readonly pageId: string
  readonly items: readonly { readonly text: string }[]
  readonly text: string
  readonly evidence: BatchEvidence
  readonly input: Readonly<Record<string, string>>
  readonly projectId?: string
}

export interface BatchStatusRow {
  readonly rowId: string
  readonly actionId: string
  readonly pageId: string
  readonly label: string
  readonly skill: { readonly name: string; readonly version: string; readonly contentHash: string }
  readonly presetId: string
  readonly dependsOn: readonly string[]
  readonly projectId?: string | null
  readonly taskId: string | null
  readonly memberId: string | null
  readonly memberName: string | null
  readonly task: {
    readonly id: string
    readonly status: string
    readonly ownerId: string | null
    readonly revision: number | null
    readonly blockedBy: readonly string[]
  } | null
  readonly status: 'pending' | 'in_progress' | 'candidate' | 'failed'
  readonly runtimeState?: 'task_pending' | 'task_active' | 'completed' | 'failed' | 'unknown'
  readonly validation: 'pending' | 'passed' | 'failed'
  readonly error?: { readonly code: string; readonly message: string }
  readonly evidence?: BatchEvidence
  readonly candidate?: BatchCandidate
}

export interface BatchStatus {
  readonly receipt: BatchReceipt
  readonly root: {
    readonly sessionId: string
    readonly agentPreset: string
    readonly agentTeam: {
      readonly enabled: boolean
      readonly tasks: readonly {
        readonly id: string
        readonly subject: string
        readonly status: string
        readonly ownerId: string | null
        readonly blockedBy: readonly string[]
        readonly revision: number | null
      }[]
    }
    readonly subagentCatalog: readonly {
      readonly id: string
      readonly name?: string
      readonly mode?: string
    }[]
  }
  readonly rows: readonly BatchStatusRow[]
}

export interface BatchAdoptResult {
  readonly pageId: string
  readonly projectId: string | null
  readonly versionId: string | null
  readonly revision: number
  readonly title: string
  readonly kind: 'draft-and-version' | 'version-only'
}

export class BatchRequestError extends Error {
  readonly status: number
  readonly code: string
  readonly issues: readonly BatchIssue[]
  readonly receipt?: BatchReceipt
  readonly rootSessionId?: string

  constructor(message: string, options: {
    status: number
    code: string
    issues?: readonly BatchIssue[]
    receipt?: BatchReceipt
    rootSessionId?: string
  }) {
    super(message)
    this.name = 'BatchRequestError'
    this.status = options.status
    this.code = options.code
    this.issues = options.issues ?? []
    this.receipt = options.receipt
    this.rootSessionId = options.rootSessionId
  }
}

async function requestBatch<T>(
  path: string,
  body: Readonly<Record<string, unknown>>,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BATCH_API}/${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (signal?.aborted) throw new BatchRequestError('请求已取消。', { status: 0, code: 'ABORTED' })
    throw new BatchRequestError(
      error instanceof Error ? error.message : '工作台连接中断，未收到批处理回执。',
      { status: 0, code: 'NETWORK_ERROR' },
    )
  }
  let parsed: any = null
  try { parsed = await response.json() } catch { parsed = null }
  if (!response.ok || !parsed?.ok) {
    const error = parsed?.error
    throw new BatchRequestError(
      typeof error?.message === 'string' ? error.message : `批量请求失败（HTTP ${response.status}）`,
      {
        status: response.status,
        code: typeof error?.code === 'string' ? error.code : `HTTP_${response.status}`,
        issues: Array.isArray(error?.issues) ? error.issues : [],
        ...(error?.receipt ? { receipt: error.receipt as BatchReceipt } : {}),
        ...(typeof error?.rootSessionId === 'string' ? { rootSessionId: error.rootSessionId } : {}),
      },
    )
  }
  return parsed.data as T
}

export function previewStudioBatch(
  rows: readonly StudioBatchRowInput[],
  leadSessionId?: string,
  signal?: AbortSignal,
): Promise<BatchPreview> {
  return requestBatch<BatchPreview>('preview', {
    rows,
    ...(leadSessionId ? { leadSessionId } : {}),
  }, signal)
}

export function confirmStudioBatch(
  input: {
    readonly rows: readonly StudioBatchRowInput[]
    readonly leadSessionId?: string
    readonly clientMutationId: string
    readonly planDigest: string
  },
  signal?: AbortSignal,
): Promise<BatchReceipt> {
  return requestBatch<BatchReceipt>('confirm', {
    rows: input.rows,
    ...(input.leadSessionId ? { leadSessionId: input.leadSessionId } : {}),
    clientMutationId: input.clientMutationId,
    planDigest: input.planDigest,
  }, signal)
}

export function getStudioBatchStatus(clientMutationId: string, signal?: AbortSignal): Promise<BatchStatus> {
  return requestBatch<BatchStatus>('status', { clientMutationId }, signal)
}

export function adoptStudioBatchCandidate(
  clientMutationId: string,
  rowId: string,
  signal?: AbortSignal,
): Promise<BatchAdoptResult> {
  return requestBatch<BatchAdoptResult>('adopt', { clientMutationId, rowId }, signal)
}
