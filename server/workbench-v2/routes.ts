import type { BusinessRouteResult } from '../business/routes.ts'
import type { WorkbenchV2Service } from './service.ts'
import {
  addProjectGrant,
  assessGrantIsolation,
  confirmCategories,
  listGrantedFiles,
  queryConfirmedIndex,
  removeProjectGrant,
  resolveProjectGrants,
} from './grants.ts'
import {
  commitActiveBinding,
  registerSessionUse,
  resolveSessionLocation,
  resolveSessionUse,
  type RegisterSessionUseInput,
} from './sessions.ts'
import {
  ACTIVITY_SOURCES,
  listActivity,
  recordActivity,
  type ActivitySource,
} from './activity-ledger.ts'
import { queryYesterday } from './yesterday-query.ts'
import { disableArchivePolicy, previewArchive, readArchivePolicy } from './archive.ts'

export interface V2RouteRequest {
  readonly method: string
  readonly path: string
  readonly body: unknown
  readonly service: WorkbenchV2Service
}

function recordBody(raw: unknown): Record<string, unknown> {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw Object.assign(new Error('请求体必须是对象'), { code: 'INVALID_INPUT', status: 400 })
  }
  return raw as Record<string, unknown>
}

function requirePost(method: string): void {
  if (method !== 'POST') {
    throw Object.assign(new Error('该接口仅支持 POST'), { code: 'METHOD_NOT_ALLOWED', status: 405 })
  }
}

/** Only trusted launcher environment can attest isolation; browser fields are ignored. */
function hostIsolation() {
  const verified = process.env.NO996_WORKBENCH_ISOLATION_VERIFIED === 'true'
  const elevatedRaw = process.env.NO996_WORKBENCH_ELEVATED
  const elevated = elevatedRaw === 'true' ? true : elevatedRaw === 'false' ? false : null
  return assessGrantIsolation({ platform: process.platform, ...(verified ? { verified: true } : {}), elevated })
}

/** Only the Host knows which writers are actually wired; default is none, never "no records". */
function hostConnectedActivitySources(): ActivitySource[] {
  const raw = process.env.NO996_ACTIVITY_CONNECTED_SOURCES
  if (typeof raw !== 'string' || raw.trim() === '') return []
  return raw.split(',').map((item) => item.trim()).filter((item) => item !== '') as ActivitySource[]
}

/** Host-only V2 business routes. All are already behind owner authentication. */
export async function handleV2Route(request: V2RouteRequest): Promise<BusinessRouteResult | null> {
  const { method, path, service } = request
  if (path === '/local/v1/v2/catalog/status') {
    if (method !== 'GET') return { status: 405, body: { error: { code: 'METHOD_NOT_ALLOWED', message: '该接口仅支持 GET', action: 'none' } } }
    return { status: 200, body: { ok: true, ...service.status() } }
  }
  if (path === '/local/v1/v2/projects/list') {
    if (method !== 'GET') {
      return { status: 405, body: { error: { code: 'METHOD_NOT_ALLOWED', message: '该接口仅支持 GET', action: 'none' } } }
    }
    return { status: 200, body: { ok: true, projects: service.projects.listProjects() } }
  }
  if (path === '/local/v1/v2/projects/read') {
    requirePost(method)
    const body = recordBody(request.body)
    return { status: 200, body: { ok: true, project: service.projects.readProject({ projectId: String(body.projectId ?? '') }) } }
  }
  if (path === '/local/v1/v2/projects/preview') {
    requirePost(method)
    const body = recordBody(request.body)
    return { status: 200, body: { ok: true, preview: service.projects.previewProject(body as never) } }
  }
  if (path === '/local/v1/v2/projects/confirm') {
    requirePost(method)
    const body = recordBody(request.body)
    const result = service.projects.confirmProject({
      previewId: String(body.previewId ?? ''),
      requestId: String(body.requestId ?? ''),
      previewVersion: Number(body.previewVersion),
    })
    return { status: 200, body: { ok: true, ...result } }
  }
  if (path === '/local/v1/v2/projects/rename') {
    requirePost(method)
    const body = recordBody(request.body)
    const project = service.projects.renameProject({
      projectId: String(body.projectId ?? ''),
      displayName: body.displayName ?? body.name,
      expectedBindingVersion: body.expectedBindingVersion === undefined ? undefined : Number(body.expectedBindingVersion),
    } as never)
    return { status: 200, body: { ok: true, project } }
  }
  if (path === '/local/v1/v2/projects/relocate') {
    requirePost(method)
    const body = recordBody(request.body)
    const project = service.projects.relocateProject({
      projectId: String(body.projectId ?? ''),
      directoryPath: String(body.directoryPath ?? body.directory ?? ''),
      expectedBindingVersion: body.expectedBindingVersion === undefined ? undefined : Number(body.expectedBindingVersion),
      inboxPath: body.inboxPath === undefined ? undefined : String(body.inboxPath),
    })
    return { status: 200, body: { ok: true, project } }
  }
  if (path === '/local/v1/v2/grants/isolation') {
    if (method !== 'GET') return { status: 405, body: { error: { code: 'METHOD_NOT_ALLOWED', message: '该接口仅支持 GET', action: 'none' } } }
    return { status: 200, body: { ok: true, isolation: hostIsolation() } }
  }
  if (path === '/local/v1/v2/grants/resolve') {
    requirePost(method)
    const body = recordBody(request.body)
    return { status: 200, body: resolveProjectGrants({ catalog: service.catalog, projectId: String(body.projectId ?? ''), isolation: hostIsolation() }) }
  }
  if (path === '/local/v1/v2/grants/add') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: addProjectGrant({
        catalog: service.catalog,
        projectId: String(body.projectId ?? ''),
        kind: body.kind as never,
        path: typeof body.path === 'string' ? body.path : undefined,
        inboxPath: typeof body.inboxPath === 'string' ? body.inboxPath : undefined,
        isolation: hostIsolation(),
      }),
    }
  }
  if (path === '/local/v1/v2/grants/remove') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: removeProjectGrant({
        catalog: service.catalog,
        projectId: String(body.projectId ?? ''),
        grantId: String(body.grantId ?? ''),
        isolation: hostIsolation(),
      }),
    }
  }
  if (path === '/local/v1/v2/grants/files') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: listGrantedFiles({
        catalog: service.catalog,
        projectId: String(body.projectId ?? ''),
        limit: body.limit === undefined ? undefined : Number(body.limit),
        offset: body.offset === undefined ? undefined : Number(body.offset),
        isolation: hostIsolation(),
      }),
    }
  }
  if (path === '/local/v1/v2/grants/confirm') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: confirmCategories({
        catalog: service.catalog,
        projectId: String(body.projectId ?? ''),
        selections: Array.isArray(body.selections) ? body.selections as never : [],
        confirmed: body.confirmed === true,
        isolation: hostIsolation(),
      }),
    }
  }
  if (path === '/local/v1/v2/grants/index') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: queryConfirmedIndex({
        catalog: service.catalog,
        projectId: String(body.projectId ?? ''),
        category: typeof body.category === 'string' ? body.category : undefined,
        isolation: hostIsolation(),
      }),
    }
  }
  if (path === '/local/v1/v2/sessions/register') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: registerSessionUse(service.catalog, {
        ...body,
        spaceId: service.spaceId,
      } as RegisterSessionUseInput),
    }
  }
  if (path === '/local/v1/v2/sessions/resolve') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: await resolveSessionUse(service.catalog, {
        spaceId: service.spaceId,
        sessionId: String(body.sessionId ?? ''),
        expectedUse: body.expectedUse as never,
        expectedBindingVersion: body.expectedBindingVersion === undefined ? undefined : Number(body.expectedBindingVersion),
      }),
    }
  }
  if (path === '/local/v1/v2/sessions/bind') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: commitActiveBinding(service.catalog, {
        spaceId: service.spaceId,
        sessionId: String(body.sessionId ?? ''),
        use: body.use as never,
        projectId: body.projectId as never,
        pageId: body.pageId as never,
        documentId: body.documentId as never,
        bindingVersion: Number(body.bindingVersion),
      }),
    }
  }
  if (path === '/local/v1/v2/sessions/location') {
    requirePost(method)
    const body = recordBody(request.body)
    const result = await resolveSessionLocation(service.catalog, {
      spaceId: service.spaceId,
      use: body.use as never,
      projectId: body.projectId as never,
      pageId: body.pageId as never,
      documentId: body.documentId as never,
      bindingVersion: body.bindingVersion === undefined ? undefined : body.bindingVersion as never,
    }, {
      defaultLocationApproved: process.env.NO996_DEFAULT_LOCATION_APPROVED === 'true',
    })
    // cwdReal is backend-only; never expose an absolute path to the browser.
    if (result.ok && result.kind === 'cwd') {
      const { cwdReal: _omit, ...safe } = result
      return { status: 200, body: safe }
    }
    return { status: 200, body: result }
  }
  if (path === '/local/v1/v2/activity/record') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: recordActivity({
        catalog: service.catalog,
        spaceId: service.spaceId,
        idFactory: service.idFactory,
        event: body as never,
      }),
    }
  }
  if (path === '/local/v1/v2/activity/list') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: listActivity({
        catalog: service.catalog,
        spaceId: service.spaceId,
        filters: body.filters as never,
        page: body.page as never,
      }),
    }
  }
  if (path === '/local/v1/v2/activity/yesterday') {
    requirePost(method)
    const body = recordBody(request.body)
    const declared = hostConnectedActivitySources()
    for (const source of declared) {
      if (!(ACTIVITY_SOURCES as readonly string[]).includes(source)) {
        throw Object.assign(new Error('Host 声明的流水来源无效'), { code: 'QUERY_OPTIONS_INVALID', status: 400 })
      }
    }
    return {
      status: 200,
      body: queryYesterday({
        catalog: service.catalog,
        now: service.now(),
        timeZone: String(body.timeZone ?? ''),
        connectedSources: declared,
        page: body.page as never,
      }),
    }
  }
  if (path === '/local/v1/v2/archive/policy') {
    if (method !== 'GET') return { status: 405, body: { error: { code: 'METHOD_NOT_ALLOWED', message: '该接口仅支持 GET', action: 'none' } } }
    return { status: 200, body: { ok: true, policy: readArchivePolicy(service.catalog, service.spaceId) } }
  }
  if (path === '/local/v1/v2/archive/policy/disable') {
    requirePost(method)
    return { status: 200, body: disableArchivePolicy(service.catalog, { spaceId: service.spaceId }) }
  }
  if (path === '/local/v1/v2/archive/preview') {
    requirePost(method)
    const body = recordBody(request.body)
    return {
      status: 200,
      body: await previewArchive(service.catalog, {
        spaceId: service.spaceId,
        timeZone: typeof body.timeZone === 'string' ? body.timeZone : undefined,
        retentionDays: body.retentionDays === undefined ? undefined : Number(body.retentionDays),
        // No production evidence provider is wired yet. Omitting readEvidence
        // makes every session conservatively excluded, never auto-archived.
      }),
    }
  }
  return null
}
