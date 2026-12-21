import {
  ActivityRequestSchema,
  ArchivePanelRequestSchema,
  DeletePanelRequestSchema,
  DuplicatePanelRequestSchema,
  PANEL_API_PREFIX,
  PinPanelRequestSchema,
  ProposalFromTextRequestSchema,
  SnapshotRequestSchema,
  WorkArchiveRequestSchema,
  WorkGetRequestSchema,
  WorkListRequestSchema,
  SavePanelRequestSchema,
  WorkCreateRequestSchema,
  WorkHandoffRequestSchema,
  WorkReceiveRequestSchema,
  WorkUpdateRequestSchema,
} from '../../shared/panel-contract.ts'
import type { ErrorBody } from '../../shared/workbench-contract.ts'
import { PanelError, formatZodMessage, panelErrorBody, panelErrorResponse } from './errors.ts'
import type { PanelService } from './service.ts'
import { STUDIO_ROUTE_PATHS } from './studio.ts'
import type { StudioService } from './studio.ts'

export interface PanelRouteContext {
  method: string
  /** Exact request pathname, e.g. `/local/v1/panels/work/create`. Query strings are not accepted. */
  path: string
  /** Parsed JSON body (undefined/null treated as `{}` for body-less reads). */
  body: unknown
  service: PanelService
  /** Durable studio drafts/versions/runs, mounted under the same owned route prefix. */
  studioService?: StudioService
}

export interface PanelRouteResult {
  status: number
  body: unknown
}

export type PanelRouteName =
  | 'snapshot'
  | 'save'
  | 'pin'
  | 'archive'
  | 'duplicate'
  | 'delete'
  | 'proposal-from-text'
  | 'work/create'
  | 'work/update'
  | 'work/handoff'
  | 'work/receive'
  | 'work/list'
  | 'work/get'
  | 'work/archive'
  | 'activity'

/** Every POST route under `/local/v1/panels/`; nothing else is matched. */
export const PANEL_ROUTE_PATHS: Readonly<Record<PanelRouteName, string>> = Object.freeze({
  snapshot: `${PANEL_API_PREFIX}/snapshot`,
  save: `${PANEL_API_PREFIX}/save`,
  pin: `${PANEL_API_PREFIX}/pin`,
  archive: `${PANEL_API_PREFIX}/archive`,
  duplicate: `${PANEL_API_PREFIX}/duplicate`,
  delete: `${PANEL_API_PREFIX}/delete`,
  'proposal-from-text': `${PANEL_API_PREFIX}/proposal-from-text`,
  'work/create': `${PANEL_API_PREFIX}/work/create`,
  'work/update': `${PANEL_API_PREFIX}/work/update`,
  'work/handoff': `${PANEL_API_PREFIX}/work/handoff`,
  'work/receive': `${PANEL_API_PREFIX}/work/receive`,
  'work/list': `${PANEL_API_PREFIX}/work/list`,
  'work/get': `${PANEL_API_PREFIX}/work/get`,
  'work/archive': `${PANEL_API_PREFIX}/work/archive`,
  activity: `${PANEL_API_PREFIX}/activity`,
})

const ROUTE_BY_PATH: ReadonlyMap<string, PanelRouteName> = new Map(
  (Object.entries(PANEL_ROUTE_PATHS) as [PanelRouteName, string][]).map(([name, path]) => [path, name]),
)

function parseBody<T>(schema: { safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: { path: readonly PropertyKey[]; message: string }[] } } }, value: unknown): T {
  const parsed = schema.safeParse(value)
  if (!parsed.success) throw new PanelError('INVALID_INPUT', formatZodMessage(parsed.error))
  return parsed.data
}

/** Accept `{ id }` as an alias for `{ workId }` on work routes; other unknown fields still fail strict validation. */
function withWorkIdAlias(body: unknown): unknown {
  if (body !== null && typeof body === 'object' && !Array.isArray(body)) {
    const record = body as Record<string, unknown>
    if (!('workId' in record) && 'id' in record) {
      const { id, ...rest } = record
      return { ...rest, workId: id }
    }
  }
  return body
}

function ok(body: unknown): PanelRouteResult {
  return { status: 200, body }
}

/**
 * Route one `/local/v1/panels/...` POST request to the panel service.
 * Returns null when the path/method is not a panel route so the HTTP layer
 * can fall through to its regular handling. All failures become
 * `{ error: { code, message, action } }` bodies compatible with ErrorBodySchema.
 */
export async function handlePanelRoute(ctx: PanelRouteContext): Promise<PanelRouteResult | null> {
  if (!ctx || typeof ctx.method !== 'string' || typeof ctx.path !== 'string') return null
  if (ctx.method.toUpperCase() !== 'POST') return null
  const studioPrefix = `${PANEL_API_PREFIX}/`
  if (ctx.path.startsWith(`${studioPrefix}studio/`)) {
    if (!ctx.studioService) {
      return { status: 503, body: panelErrorBody('STORAGE_UNAVAILABLE', '创作草稿存储未就绪') as ErrorBody }
    }
    const rawBody: unknown = ctx.body === undefined || ctx.body === null ? {} : ctx.body
    if (rawBody === null || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
      return { status: 400, body: panelErrorBody('INVALID_INPUT', '请求体必须是 JSON 对象') as ErrorBody }
    }
    try {
      const suffix = ctx.path.slice(studioPrefix.length)
      let value: unknown
      switch (suffix) {
        case STUDIO_ROUTE_PATHS.snapshot:
          value = await ctx.studioService.snapshot(rawBody)
          break
        case STUDIO_ROUTE_PATHS.saveDraft:
          value = await ctx.studioService.saveDraft(rawBody)
          break
        case STUDIO_ROUTE_PATHS.saveVersion:
          value = await ctx.studioService.saveVersion(rawBody)
          break
        case STUDIO_ROUTE_PATHS.deleteVersion:
          value = await ctx.studioService.deleteVersion(rawBody)
          break
        case STUDIO_ROUTE_PATHS.clearHistory:
          value = await ctx.studioService.clearHistory(rawBody)
          break
        case STUDIO_ROUTE_PATHS.saveRun:
          value = await ctx.studioService.saveRun(rawBody)
          break
        default:
          return null
      }
      return ok(value)
    } catch (error) {
      return panelErrorResponse(error)
    }
  }
  const name = ROUTE_BY_PATH.get(ctx.path)
  if (!name) return null
  if (!ctx.service) return panelErrorResponse(null)
  const rawBody: unknown = ctx.body === undefined || ctx.body === null ? {} : ctx.body
  if (rawBody === null || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
    return { status: 400, body: panelErrorBody('INVALID_INPUT', '请求体必须是 JSON 对象') as ErrorBody }
  }
  try {
    switch (name) {
      case 'snapshot': {
        parseBody(SnapshotRequestSchema, rawBody)
        return ok(await ctx.service.snapshot())
      }
      case 'save': {
        parseBody(SavePanelRequestSchema, rawBody)
        return ok(await ctx.service.savePanel(rawBody as never))
      }
      case 'pin': {
        const body = parseBody(PinPanelRequestSchema, rawBody)
        return ok(await ctx.service.pinPanel(body.id, body.expectedRevision, body.pinned, body.requestId))
      }
      case 'archive': {
        const body = parseBody(ArchivePanelRequestSchema, rawBody)
        return ok(await ctx.service.archivePanel(body.id, body.expectedRevision, body.archived, body.requestId))
      }
      case 'duplicate': {
        const body = parseBody(DuplicatePanelRequestSchema, rawBody)
        return ok(await ctx.service.duplicatePanel(body.id, body.name, body.requestId))
      }
      case 'delete': {
        const body = parseBody(DeletePanelRequestSchema, rawBody)
        return ok(await ctx.service.deletePanel(body.id, body.expectedRevision, body.requestId))
      }
      case 'proposal-from-text': {
        parseBody(ProposalFromTextRequestSchema, rawBody)
        return ok(await ctx.service.proposalFromText(rawBody as never))
      }
      case 'work/create': {
        parseBody(WorkCreateRequestSchema, rawBody)
        return ok(await ctx.service.workCreate(rawBody as never))
      }
      case 'work/update': {
        parseBody(WorkUpdateRequestSchema, rawBody)
        return ok(await ctx.service.workUpdate(rawBody as never))
      }
      case 'work/handoff': {
        parseBody(WorkHandoffRequestSchema, rawBody)
        return ok(await ctx.service.workHandoff(rawBody as never))
      }
      case 'work/receive': {
        parseBody(WorkReceiveRequestSchema, rawBody)
        return ok(await ctx.service.workReceive(rawBody as never))
      }
      case 'work/list': {
        const body = parseBody(WorkListRequestSchema, rawBody)
        return ok(await ctx.service.workList(body))
      }
      case 'work/get': {
        const body = parseBody(WorkGetRequestSchema, withWorkIdAlias(rawBody))
        return ok(await ctx.service.workGet(body.workId))
      }
      case 'work/archive': {
        const body = parseBody(WorkArchiveRequestSchema, withWorkIdAlias(rawBody))
        return ok(await ctx.service.workArchive(body.workId, body.expectedRevision, body.requestId))
      }
      case 'activity': {
        const body = parseBody(ActivityRequestSchema, rawBody)
        return ok(await ctx.service.activity(body.limit))
      }
      default:
        return null
    }
  } catch (error) {
    return panelErrorResponse(error)
  }
}
