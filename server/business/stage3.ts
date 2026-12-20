import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import {
  defaultTemplateId,
  getStage3Template,
  STAGE3_TEAM_TEMPLATES,
} from '../../shared/stage3-contract.ts'
import {
  STAGE3_ROUTING_LIMITS,
  bindStage3Role,
  disableStage3Binding,
  emptyStage3RoutingState,
  parseStage3RoutingStateJson,
  resolveStage3Bindings,
  serializeStage3RoutingState,
  setStage3Organization,
  switchStage3Root,
  type Stage3ResolveContext,
  type Stage3ResolveInput,
  type Stage3RoleBindingRecord,
  type Stage3RoleInstanceSpec,
  type Stage3RoutingResolution,
  type Stage3RoutingStateV1,
} from '../../shared/stage3-routing.ts'
import type { BusinessRouteRequest, BusinessRouteResult } from './routes.ts'

export const STAGE3_STATE_VERSION = 1 as const
export const STAGE3_API = '/local/v1/stage3'

export interface Stage3AdoptionState {
  readonly version: 1
  readonly adoptedTemplateId: string | null
  readonly updatedAt: string | null
}

export interface Stage3StateResponse extends Stage3AdoptionState {
  readonly template: unknown | null
  readonly presetIds: readonly string[]
}

export interface Stage3Service {
  readonly rootDir: string
  readonly statePath: string
  readonly bindingsPath: string
  listTemplates(): { templates: readonly unknown[]; defaultTemplateId: string }
  getState(): Promise<Stage3StateResponse>
  adopt(templateId: unknown): Promise<{
    changed: boolean
    state: Stage3StateResponse
  }>
  getBindingsState(): Promise<Stage3RoutingStateV1>
  setBindingsRoot(input: unknown): Promise<{ changed: boolean; state: Stage3RoutingStateV1 }>
  setBindingsOrganization(input: unknown): Promise<{ changed: boolean; state: Stage3RoutingStateV1 }>
  bindRole(input: unknown): Promise<{
    changed: boolean
    state: Stage3RoutingStateV1
    binding: Stage3RoleBindingRecord
  }>
  disableBinding(input: unknown): Promise<{
    changed: boolean
    state: Stage3RoutingStateV1
    bindings: readonly Stage3RoleBindingRecord[]
  }>
  resolveBindings(input: unknown): Promise<Stage3RoutingResolution>
}

class Stage3Error extends Error {
  readonly code: string
  readonly status: number
  readonly action: string
  constructor(code: string, message: string, status: number, action = 'review') {
    super(message)
    this.code = code
    this.status = status
    this.action = action
  }
}

function emptyState(): Stage3AdoptionState {
  return { version: STAGE3_STATE_VERSION, adoptedTemplateId: null, updatedAt: null }
}

function templateOf(id: string | null): { id?: string; roles?: Array<{ presetId?: string }> } | null {
  if (id === null) return null
  const found = getStage3Template(id)
  return found ? (found as unknown as { id?: string; roles?: Array<{ presetId?: string }> }) : null
}

function stateResponse(state: Stage3AdoptionState): Stage3StateResponse {
  const template = templateOf(state.adoptedTemplateId)
  const presetIds = Array.isArray(template?.roles)
    ? template.roles
        .map((role) => role?.presetId)
        .filter((value): value is string => typeof value === 'string' && value.length > 0)
    : []
  return {
    ...state,
    template: template ? (template as unknown) : null,
    presetIds,
  }
}

function parseState(raw: string): Stage3AdoptionState {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置状态损坏，未覆盖原文件', 503)
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置状态格式无效，未覆盖原文件', 503)
  }
  const record = parsed as Record<string, unknown>
  if (record.version !== STAGE3_STATE_VERSION) {
    throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置状态版本不受支持，未覆盖原文件', 503)
  }
  const adopted = record.adoptedTemplateId
  if (adopted !== null && (typeof adopted !== 'string' || !getStage3Template(adopted))) {
    throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置引用了未知模板，未覆盖原文件', 503)
  }
  const updatedAt = record.updatedAt
  if (updatedAt !== null && (typeof updatedAt !== 'string' || Number.isNaN(Date.parse(updatedAt)))) {
    throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置时间字段无效，未覆盖原文件', 503)
  }
  return {
    version: STAGE3_STATE_VERSION,
    adoptedTemplateId: adopted,
    updatedAt,
  }
}

export function createStage3Service(options: {
  rootDir: string
  now?: () => number
  spaceId?: string
}): Stage3Service {
  const rootDir = options.rootDir
  const now = options.now ?? Date.now
  const spaceId =
    typeof options.spaceId === 'string' && options.spaceId.trim().length > 0
      ? options.spaceId.trim()
      : 'local-space'
  const stateDir = join(rootDir, 'stage3')
  const statePath = join(stateDir, 'state.json')
  const bindingsPath = join(stateDir, 'bindings.json')
  let chain: Promise<unknown> = Promise.resolve()

  function serialize<T>(work: () => Promise<T>): Promise<T> {
    const run = chain.then(work, work)
    chain = run.then(
      () => undefined,
      () => undefined,
    )
    return run
  }

  async function readState(): Promise<Stage3AdoptionState> {
    try {
      const raw = await readFile(statePath, 'utf8')
      return parseState(raw)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyState()
      if (error instanceof Stage3Error) throw error
      throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置状态暂时无法读取', 503)
    }
  }

  async function writeState(state: Stage3AdoptionState): Promise<void> {
    await mkdir(stateDir, { recursive: true })
    const temp = join(stateDir, `.state-${process.pid}-${randomUUID()}.tmp`)
    try {
      await writeFile(temp, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
      await rename(temp, statePath)
    } catch {
      try {
        await unlink(temp)
      } catch {
        // best effort cleanup only
      }
      throw new Stage3Error('STORAGE_UNAVAILABLE', '团队配置状态暂时无法保存', 503)
    }
  }

  async function readBindingsState(): Promise<Stage3RoutingStateV1> {
    try {
      const raw = await readFile(bindingsPath, 'utf8')
      const parsed = parseStage3RoutingStateJson(raw)
      if (!parsed.ok) {
        throw new Stage3Error('STORAGE_UNAVAILABLE', `${parsed.message}（绑定状态）`, 503)
      }
      if (parsed.state.spaceId !== spaceId) {
        throw new Stage3Error('STORAGE_UNAVAILABLE', '绑定状态属于其它空间，未覆盖原文件', 503)
      }
      return parsed.state
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyStage3RoutingState({ spaceId })
      if (error instanceof Stage3Error) throw error
      throw new Stage3Error('STORAGE_UNAVAILABLE', '绑定状态暂时无法读取', 503)
    }
  }

  async function writeBindingsState(state: Stage3RoutingStateV1): Promise<void> {
    await mkdir(stateDir, { recursive: true })
    const temp = join(stateDir, `.bindings-${process.pid}-${randomUUID()}.tmp`)
    let content: string
    try {
      content = serializeStage3RoutingState(state)
    } catch {
      throw new Stage3Error('STORAGE_UNAVAILABLE', '绑定状态格式无效，未写入', 503)
    }
    try {
      await writeFile(temp, content, 'utf8')
      await rename(temp, bindingsPath)
    } catch {
      try {
        await unlink(temp)
      } catch {
        // best effort cleanup only
      }
      throw new Stage3Error('STORAGE_UNAVAILABLE', '绑定状态暂时无法保存', 503)
    }
  }

  function expectRecord(body: unknown, allowedKeys: readonly string[]): Record<string, unknown> {
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      throw new Stage3Error('INVALID_INPUT', '请求体必须是 JSON 对象', 400)
    }
    const record = body as Record<string, unknown>
    const known = new Set(allowedKeys)
    if (Object.keys(record).some((key) => !known.has(key))) {
      throw new Stage3Error('INVALID_INPUT', '请求包含未知字段', 400)
    }
    return record
  }

  function bindFailure(error: {
    readonly code: string
    readonly message: string
  }): Stage3Error {
    const statusByCode: Record<string, number> = {
      ROLE_NOT_FOUND: 404,
      BINDING_NOT_FOUND: 404,
      ALREADY_BOUND: 409,
      MEMBER_ROLE_CONFLICT: 409,
      WORKSTATION_CONFLICT: 409,
      NO_ACTIVE_ROOT: 409,
      NO_ADOPTED_ORGANIZATION: 409,
      ORGANIZATION_MISMATCH: 409,
      SPACE_MISMATCH: 409,
    }
    return new Stage3Error(error.code, error.message, statusByCode[error.code] ?? 400)
  }

  function validationTimestamp(): string {
    return new Date(now()).toISOString()
  }

  return {
    rootDir,
    statePath,
    bindingsPath,
    listTemplates() {
      return {
        templates: STAGE3_TEAM_TEMPLATES as unknown as readonly unknown[],
        defaultTemplateId,
      }
    },
    async getState() {
      return stateResponse(await readState())
    },
    adopt(templateId: unknown) {
      return serialize(async () => {
        if (typeof templateId !== 'string' || templateId.trim().length === 0 || templateId.length > 80) {
          throw new Stage3Error('INVALID_INPUT', '请提供有效的组织模板 ID', 400)
        }
        const id = templateId.trim()
        if (!getStage3Template(id)) {
          throw new Stage3Error('TEMPLATE_NOT_FOUND', '没有找到对应的组织模板', 404)
        }
        const current = await readState()
        if (current.adoptedTemplateId === id) {
          return { changed: false, state: stateResponse(current) }
        }
        const next: Stage3AdoptionState = {
          version: STAGE3_STATE_VERSION,
          adoptedTemplateId: id,
          updatedAt: new Date(now()).toISOString(),
        }
        await writeState(next)
        return { changed: true, state: stateResponse(next) }
      })
    },
    async getBindingsState() {
      return readBindingsState()
    },
    setBindingsRoot(input: unknown) {
      return serialize(async () => {
        const record = expectRecord(input, ['rootSessionId'])
        const root = record.rootSessionId
        if (root !== null && (typeof root !== 'string' || root.trim().length === 0 || root.trim().length > STAGE3_ROUTING_LIMITS.identifier)) {
          throw new Stage3Error('INVALID_INPUT', 'rootSessionId 必须是 null 或不超长的非空字符串', 400)
        }
        const current = await readBindingsState()
        const nextRoot = typeof root === 'string' ? root.trim() : null
        if (current.currentRootSessionId === nextRoot) {
          return { changed: false, state: current }
        }
        const next = switchStage3Root(current, { rootSessionId: nextRoot, now: validationTimestamp() })
        await writeBindingsState(next)
        return { changed: true, state: next }
      })
    },
    setBindingsOrganization(input: unknown) {
      return serialize(async () => {
        const record = expectRecord(input, ['organization'])
        if (!('organization' in record)) {
          throw new Stage3Error('INVALID_INPUT', '缺少 organization 字段', 400)
        }
        const rawOrganization = record.organization
        let organization: { organizationId: string; templateId: string; adopted: boolean } | null
        if (rawOrganization === null) {
          organization = null
        } else {
          const orgRecord = expectRecord(rawOrganization, ['organizationId', 'templateId', 'adopted'])
          if (
            typeof orgRecord.organizationId !== 'string' ||
            orgRecord.organizationId.trim().length === 0 ||
            orgRecord.organizationId.trim().length > STAGE3_ROUTING_LIMITS.identifier ||
            typeof orgRecord.templateId !== 'string' ||
            !getStage3Template(orgRecord.templateId.trim()) ||
            typeof orgRecord.adopted !== 'boolean'
          ) {
            throw new Stage3Error('INVALID_INPUT', 'organization 字段无效', 400)
          }
          organization = {
            organizationId: orgRecord.organizationId.trim(),
            templateId: orgRecord.templateId.trim(),
            adopted: orgRecord.adopted,
          }
        }
        const current = await readBindingsState()
        const same =
          (organization === null && current.organization === null) ||
          (organization !== null &&
            current.organization !== null &&
            current.organization.organizationId === organization.organizationId &&
            current.organization.templateId === organization.templateId &&
            current.organization.adopted === organization.adopted)
        if (same) return { changed: false, state: current }
        const next = setStage3Organization(current, {
          organization,
          now: validationTimestamp(),
        })
        await writeBindingsState(next)
        return { changed: true, state: next }
      })
    },
    bindRole(input: unknown) {
      return serialize(async () => {
        const record = expectRecord(input, [
          'roleId',
          'memberId',
          'presetId',
          'evidence',
          'roleInstanceId',
          'workstation',
          'templateId',
          'organizationId',
          'mode',
        ])
        if (
          typeof record.roleId !== 'string' ||
          typeof record.memberId !== 'string' ||
          typeof record.presetId !== 'string' ||
          (record.roleInstanceId !== undefined && typeof record.roleInstanceId !== 'string') ||
          (record.workstation !== undefined && typeof record.workstation !== 'number') ||
          (record.templateId !== undefined && typeof record.templateId !== 'string') ||
          (record.organizationId !== undefined && typeof record.organizationId !== 'string') ||
          (record.mode !== undefined && record.mode !== 'bind' && record.mode !== 'reassign')
        ) {
          throw new Stage3Error('INVALID_INPUT', '绑定请求字段类型无效', 400)
        }
        const state = await readBindingsState()
        const result = bindStage3Role({
          state,
          now: validationTimestamp(),
          roleId: record.roleId,
          memberId: record.memberId,
          presetId: record.presetId,
          evidence: record.evidence,
          roleInstanceId: record.roleInstanceId as string | undefined,
          workstation: record.workstation as number | undefined,
          templateId: record.templateId as string | undefined,
          organizationId: record.organizationId as string | undefined,
          mode: record.mode as 'bind' | 'reassign' | undefined,
        })
        if (!result.ok) throw bindFailure(result)
        if (result.changed) await writeBindingsState(result.state)
        return { changed: result.changed, state: result.state, binding: result.binding }
      })
    },
    disableBinding(input: unknown) {
      return serialize(async () => {
        const record = expectRecord(input, ['bindingId', 'roleInstanceId', 'action'])
        if (
          (record.bindingId !== undefined && typeof record.bindingId !== 'string') ||
          (record.roleInstanceId !== undefined && typeof record.roleInstanceId !== 'string') ||
          (record.action !== undefined && record.action !== 'disable' && record.action !== 'revoke')
        ) {
          throw new Stage3Error('INVALID_INPUT', '停用绑定请求字段类型无效', 400)
        }
        const state = await readBindingsState()
        const result = disableStage3Binding({
          state,
          now: validationTimestamp(),
          bindingId: record.bindingId as string | undefined,
          roleInstanceId: record.roleInstanceId as string | undefined,
          action: record.action as 'disable' | 'revoke' | undefined,
        })
        if (!result.ok) throw bindFailure(result)
        if (result.changed) await writeBindingsState(result.state)
        return { changed: result.changed, state: result.state, bindings: result.bindings }
      })
    },
    async resolveBindings(input: unknown) {
      const record = expectRecord(input, ['context', 'instances'])
      if (
        record.context === null ||
        typeof record.context !== 'object' ||
        Array.isArray(record.context)
      ) {
        throw new Stage3Error('INVALID_INPUT', 'context 必须是对象', 400)
      }
      const contextRecord = record.context as Record<string, unknown>
      const contextKeys = [
        'spaceId',
        'rootSessionId',
        'rootGeneration',
        'organizationId',
        'templateId',
        'adopted',
        'members',
        'packet',
      ]
      if (Object.keys(contextRecord).some((key) => !contextKeys.includes(key))) {
        throw new Stage3Error('INVALID_INPUT', 'context 包含未知字段', 400)
      }
      if (
        typeof contextRecord.spaceId !== 'string' ||
        typeof contextRecord.rootSessionId !== 'string' ||
        typeof contextRecord.rootGeneration !== 'number' ||
        !Number.isInteger(contextRecord.rootGeneration) ||
        contextRecord.rootGeneration < 0 ||
        typeof contextRecord.organizationId !== 'string' ||
        typeof contextRecord.templateId !== 'string' ||
        typeof contextRecord.adopted !== 'boolean' ||
        !Array.isArray(contextRecord.members)
      ) {
        throw new Stage3Error('INVALID_INPUT', 'context 字段无效', 400)
      }
      if (record.instances !== undefined && !Array.isArray(record.instances)) {
        throw new Stage3Error('INVALID_INPUT', 'instances 必须是数组', 400)
      }
      const state = await readBindingsState()
      const resolveInput: Stage3ResolveInput = {
        state,
        context: contextRecord as unknown as Stage3ResolveContext,
        ...(record.instances === undefined
          ? {}
          : { instances: record.instances as readonly Stage3RoleInstanceSpec[] }),
      }
      return resolveStage3Bindings(resolveInput)
    },
  }
}

function ok(body: unknown, status = 200): BusinessRouteResult {
  return { status, body }
}

function fail(status: number, code: string, message: string, action = 'review'): BusinessRouteResult {
  return { status, body: { error: { code, message, action } } }
}

export async function handleStage3Route(input: {
  method: string
  path: string
  body: unknown
  service: Stage3Service
}): Promise<BusinessRouteResult | null> {
  const { method, path, body, service } = input
  if (!path.startsWith(STAGE3_API)) return null
  if (path === `${STAGE3_API}/templates`) {
    if (method !== 'GET') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(service.listTemplates())
  }
  if (path === `${STAGE3_API}/state`) {
    if (method !== 'GET') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.getState())
  }
  if (path === `${STAGE3_API}/adopt`) {
    if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    const record = body !== null && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
    if (!record) return fail(400, 'INVALID_INPUT', '请求体必须是 JSON 对象', 'none')
    const known = new Set(['templateId'])
    if (Object.keys(record).some((key) => !known.has(key))) {
      return fail(400, 'INVALID_INPUT', '请求包含未知字段', 'none')
    }
    return ok(await service.adopt(record.templateId))
  }
  if (path === `${STAGE3_API}/bindings`) {
    if (method !== 'GET') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.getBindingsState())
  }
  if (path === `${STAGE3_API}/bindings/root`) {
    if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.setBindingsRoot(body))
  }
  if (path === `${STAGE3_API}/bindings/organization`) {
    if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.setBindingsOrganization(body))
  }
  if (path === `${STAGE3_API}/bindings/bind`) {
    if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.bindRole(body))
  }
  if (path === `${STAGE3_API}/bindings/disable`) {
    if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.disableBinding(body))
  }
  if (path === `${STAGE3_API}/bindings/resolve`) {
    if (method !== 'POST') return fail(405, 'INVALID_INPUT', '不支持的请求方法', 'none')
    return ok(await service.resolveBindings(body))
  }
  return null
}

export type { BusinessRouteRequest }
