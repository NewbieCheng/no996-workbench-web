/**
 * Thin typed wrapper around the shared LocalWorkbenchClient.postDomain helper.
 * Every route is POST under /local/v1/panels and every response is validated
 * by the strict shared contract schemas before it reaches the page state.
 */
import { z, type ZodType } from 'zod'
import {
  PANEL_API_PREFIX,
  PanelDeleteResultSchema,
  PanelProposalSchema,
  PanelSnapshotSchema,
  PanelSpecSchema,
  PanelWorkSchema,
  WorkReceiveResultSchema,
  type PanelDeleteResult,
  type PanelProposal,
  type PanelSnapshot,
  type PanelSpec,
  type PanelWork,
  type PanelWorkReceiveResult,
  type ProposalFromTextInput,
  type SavePanelInput,
  type WorkCreateInput,
  type WorkHandoffInput,
  type WorkListInput,
  type WorkReceiveInput,
  type WorkUpdateInput,
} from '../../../shared/panel-contract.ts'
import { LocalApiError } from '../../services/local-workbench/errors.ts'
import {
  BrainProposalCreateResultSchema,
  type BrainProposalCreateRequest,
  type BrainProposalCreateResult,
} from '../../../shared/brain-contract.ts'

const CLIENT_API_BASE = '/local/v1'
const PANELS_BASE = PANEL_API_PREFIX.startsWith(CLIENT_API_BASE)
  ? PANEL_API_PREFIX.slice(CLIENT_API_BASE.length)
  : '/panels'

/** Paths passed to client.postDomain (the client prefixes /local/v1 itself). */
export const PANEL_PATHS = {
  snapshot: `${PANELS_BASE}/snapshot`,
  save: `${PANELS_BASE}/save`,
  pin: `${PANELS_BASE}/pin`,
  archive: `${PANELS_BASE}/archive`,
  duplicate: `${PANELS_BASE}/duplicate`,
  delete: `${PANELS_BASE}/delete`,
  proposalFromText: `${PANELS_BASE}/proposal-from-text`,
  workCreate: `${PANELS_BASE}/work/create`,
  workUpdate: `${PANELS_BASE}/work/update`,
  workHandoff: `${PANELS_BASE}/work/handoff`,
  workReceive: `${PANELS_BASE}/work/receive`,
  workList: `${PANELS_BASE}/work/list`,
  workGet: `${PANELS_BASE}/work/get`,
  workArchive: `${PANELS_BASE}/work/archive`,
} as const

const PanelWorkListSchema = z.array(PanelWorkSchema)

export interface PanelPinRequest {
  requestId: string
  id: string
  expectedRevision: number
  pinned: boolean
}

export interface PanelArchiveRequest {
  requestId: string
  id: string
  expectedRevision: number
  archived: boolean
}

export interface PanelDuplicateRequest {
  requestId: string
  id: string
  name?: string
}

export interface PanelDeleteRequest {
  requestId: string
  id: string
  expectedRevision: number
}

export interface WorkGetRequest {
  requestId: string
  workId: string
}

export interface WorkArchiveRequest {
  requestId: string
  workId: string
  expectedRevision: number
}

/** Minimal structural slice of LocalWorkbenchClient used by the panel page. */
export interface PanelApiClient {
  postDomain<T>(path: string, body: unknown, schema: ZodType<T>, signal?: AbortSignal, timeoutMs?: number): Promise<T>
}

export interface PanelApi {
  snapshot(signal?: AbortSignal, requestId?: string): Promise<PanelSnapshot>
  savePanel(input: SavePanelInput, signal?: AbortSignal): Promise<PanelSpec>
  pinPanel(input: PanelPinRequest, signal?: AbortSignal): Promise<PanelSpec>
  archivePanel(input: PanelArchiveRequest, signal?: AbortSignal): Promise<PanelSpec>
  duplicatePanel(input: PanelDuplicateRequest, signal?: AbortSignal): Promise<PanelSpec>
  deletePanel(input: PanelDeleteRequest, signal?: AbortSignal): Promise<PanelDeleteResult>
  proposalFromText(input: ProposalFromTextInput, signal?: AbortSignal): Promise<PanelProposal>
  workCreate(input: WorkCreateInput, signal?: AbortSignal): Promise<PanelWork>
  workUpdate(input: WorkUpdateInput, signal?: AbortSignal): Promise<PanelWork>
  workHandoff(input: WorkHandoffInput, signal?: AbortSignal): Promise<PanelWork>
  workReceive(input: WorkReceiveInput, signal?: AbortSignal): Promise<PanelWorkReceiveResult>
  workList(input: WorkListInput, signal?: AbortSignal): Promise<PanelWork[]>
  workGet(input: WorkGetRequest, signal?: AbortSignal): Promise<PanelWork>
  workArchive(input: WorkArchiveRequest, signal?: AbortSignal): Promise<PanelWork>
  /** 把面板输出手动保存为待确认记忆候选；不直接写正式记忆、不调用模型。 */
  createMemoryProposal(input: BrainProposalCreateRequest, signal?: AbortSignal): Promise<BrainProposalCreateResult>
}

/** UUIDs satisfy RequestIdSchema's 8-128 safe character rule. */
export function newRequestId(): string {
  return globalThis.crypto.randomUUID()
}

/** Map a failed client call to a safe, user-facing message. */
export function describePanelError(error: unknown): string {
  if (error instanceof LocalApiError) return error.failure.message
  return '操作未完成，请稍后重试；如果问题持续，请刷新后核对当前修订。'
}

export function isAbortError(error: unknown): boolean {
  if (error === null || typeof error !== 'object') return false
  return (error as { name?: unknown }).name === 'AbortError'
}

export function createPanelApi(client: PanelApiClient): PanelApi {
  return {
    snapshot(signal, requestId = newRequestId()) {
      return client.postDomain(PANEL_PATHS.snapshot, { requestId }, PanelSnapshotSchema, signal)
    },
    savePanel(input, signal) {
      return client.postDomain(PANEL_PATHS.save, input, PanelSpecSchema, signal)
    },
    pinPanel(input, signal) {
      return client.postDomain(PANEL_PATHS.pin, input, PanelSpecSchema, signal)
    },
    archivePanel(input, signal) {
      return client.postDomain(PANEL_PATHS.archive, input, PanelSpecSchema, signal)
    },
    duplicatePanel(input, signal) {
      return client.postDomain(PANEL_PATHS.duplicate, input, PanelSpecSchema, signal)
    },
    deletePanel(input, signal) {
      return client.postDomain(PANEL_PATHS.delete, input, PanelDeleteResultSchema, signal)
    },
    proposalFromText(input, signal) {
      return client.postDomain(PANEL_PATHS.proposalFromText, input, PanelProposalSchema, signal)
    },
    workCreate(input, signal) {
      return client.postDomain(PANEL_PATHS.workCreate, input, PanelWorkSchema, signal)
    },
    workUpdate(input, signal) {
      return client.postDomain(PANEL_PATHS.workUpdate, input, PanelWorkSchema, signal)
    },
    workHandoff(input, signal) {
      return client.postDomain(PANEL_PATHS.workHandoff, input, PanelWorkSchema, signal)
    },
    workReceive(input, signal) {
      return client.postDomain(PANEL_PATHS.workReceive, input, WorkReceiveResultSchema, signal)
    },
    workList(input, signal) {
      return client.postDomain(PANEL_PATHS.workList, input, PanelWorkListSchema, signal)
    },
    workGet(input, signal) {
      return client.postDomain(PANEL_PATHS.workGet, input, PanelWorkSchema, signal)
    },
    workArchive(input, signal) {
      return client.postDomain(PANEL_PATHS.workArchive, input, PanelWorkSchema, signal)
    },
    createMemoryProposal(input, signal) {
      return client.postDomain('/brain/proposal/create', input, BrainProposalCreateResultSchema, signal)
    },
  }
}
