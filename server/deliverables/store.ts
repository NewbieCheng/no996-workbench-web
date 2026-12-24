import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import {
  DELIVERABLE_LIMITS,
  DELIVERABLE_STATE_VERSION,
  DeliverableSchema,
  type Deliverable,
} from '../../shared/deliverable-contract.ts'

export interface DeliverableStoredRequest {
  requestId: string
  action: 'create' | 'revise' | 'review'
  fingerprint: string
  deliverableId: string
}

export interface PersistedDeliverableState {
  version: typeof DELIVERABLE_STATE_VERSION
  deliverables: Deliverable[]
  requests: DeliverableStoredRequest[]
}

export function deliverableStatePath(rootDir: string): string {
  return join(rootDir, 'workbench', 'deliverables', 'state.json')
}

export function emptyDeliverableState(): PersistedDeliverableState {
  return {
    version: DELIVERABLE_STATE_VERSION,
    deliverables: [],
    requests: [],
  }
}

export async function loadDeliverableState(filePath: string): Promise<PersistedDeliverableState> {
  let raw: string
  try {
    raw = await readFile(filePath, 'utf8')
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | null)?.code
    if (code === 'ENOENT') return emptyDeliverableState()
    throw error
  }
  const parsed = JSON.parse(raw) as Partial<PersistedDeliverableState> | null
  if (!parsed || typeof parsed !== 'object' || parsed.version !== DELIVERABLE_STATE_VERSION) {
    throw new Error('作品存储状态版本不兼容')
  }
  const deliverables: Deliverable[] = []
  for (const item of Array.isArray(parsed.deliverables) ? parsed.deliverables : []) {
    deliverables.push(DeliverableSchema.parse(item))
  }
  const requests: DeliverableStoredRequest[] = Array.isArray(parsed.requests)
    ? parsed.requests
        .filter(
          (r): r is DeliverableStoredRequest =>
            Boolean(r) &&
            typeof r === 'object' &&
            typeof r.requestId === 'string' &&
            typeof r.action === 'string' &&
            typeof r.fingerprint === 'string' &&
            typeof r.deliverableId === 'string',
        )
        .slice(-DELIVERABLE_LIMITS.maxRequests)
    : []
  return {
    version: DELIVERABLE_STATE_VERSION,
    deliverables,
    requests,
  }
}

export async function saveDeliverableState(filePath: string, state: PersistedDeliverableState): Promise<void> {
  await mkdir(dirname(filePath), { recursive: true })
  const tmp = `${filePath}.${randomUUID()}.tmp`
  const trimmed: PersistedDeliverableState = {
    version: DELIVERABLE_STATE_VERSION,
    deliverables: state.deliverables.slice(-DELIVERABLE_LIMITS.maxDeliverables),
    requests: state.requests.slice(-DELIVERABLE_LIMITS.maxRequests),
  }
  await writeFile(tmp, JSON.stringify(trimmed, null, 2), 'utf8')
  await rename(tmp, filePath)
}
