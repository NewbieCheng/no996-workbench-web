import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import {
  defaultTemplateId,
  getStage3Template,
  STAGE3_TEAM_TEMPLATES,
} from '../../shared/stage3-contract.ts'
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
  listTemplates(): { templates: readonly unknown[]; defaultTemplateId: string }
  getState(): Promise<Stage3StateResponse>
  adopt(templateId: unknown): Promise<{
    changed: boolean
    state: Stage3StateResponse
  }>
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

export function createStage3Service(options: { rootDir: string; now?: () => number }): Stage3Service {
  const rootDir = options.rootDir
  const now = options.now ?? Date.now
  const stateDir = join(rootDir, 'stage3')
  const statePath = join(stateDir, 'state.json')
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

  return {
    rootDir,
    statePath,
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
  return null
}

export type { BusinessRouteRequest }
