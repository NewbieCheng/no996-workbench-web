/** P2-07 turn scope: verified session, project, role/action, Skill and grant intersection. */
import type { WorkbenchCatalog } from './catalog.ts'
import { resolveIsolation } from './grants-model.ts'
import { resolveProjectGrants, type GrantKind, type IsolationAssessment, type IsolationInput } from './grants.ts'
import { SESSION_USES, type SessionUse } from './sessions.ts'
import { resolveStudioAction, studioPage } from '../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../shared/studio-skill-manifest.ts'
import { MEDIA_TOOL_PATTERN, SOURCE_LIMITS, TURN_BASE_RULE_CATEGORIES, TURN_MODES, ZERO_SIDE_EFFECTS, nonEmptyText, type TurnMode } from './turn-scope-model.ts'

const ROLE_ACTIONS_FOR_SKILL = ['project-lead', 'member', 'page-run'] as const

function failScope(code: string, message: string, reasons?: readonly string[]): TurnScopeFailure {
  return { ok: false, allowed: false, code, message, reasons: reasons ?? [code] }
}
export interface TurnRoleClaim {
  readonly id: string
  readonly verified: boolean
  /** Exact action IDs this verified role may execute. Missing means none. */
  readonly allowedActions?: readonly string[]
  /** Personas this role may use. Missing means no persona can be selected. */
  readonly allowedPersonaIds?: readonly string[]
}

export interface TurnLocationClaim {
  readonly verified: boolean
  readonly kind: 'workspace' | 'cwd' | 'default'
  /** workspaceId or cwdRef for workspace/cwd; omitted for an approved default. */
  readonly ref?: string | null
}

export interface TurnModelClaim {
  readonly provider: string
  readonly modelId: string
  readonly verified: boolean
}

export interface TurnMemoryClaim {
  readonly scope: 'isolated' | 'project' | 'shared' | 'unverified'
  readonly recall: boolean
}

export interface TurnToolsClaim {
  readonly isolated: boolean
  readonly available?: readonly string[]
}

export interface TurnForkClaim {
  readonly parentSessionId: string
  readonly parentRootSessionId?: string | null
  /** Completed turns copied by the native fork snapshot. Must be at least 1. */
  readonly completedTurns: number
  readonly snapshotRef?: string | null
  /** True when the source history mixes unrelated tasks or private context. */
  readonly mixedHistory?: boolean
}

export interface TurnScopeRequest {
  readonly spaceId: string
  readonly sessionId: string
  readonly projectId?: string | null
  readonly documentId?: string | null
  readonly use: SessionUse
  readonly role: TurnRoleClaim
  /** A Studio skill action ID, or null/omitted for a chat-only scope. */
  readonly actionId?: string | null
  readonly mode?: TurnMode
  readonly expectedSessionBindingVersion?: number
  readonly expectedProjectBindingVersion?: number
  readonly expectedSkill?: { readonly name?: string; readonly version?: string } | null
  readonly model?: TurnModelClaim | null
  readonly location?: TurnLocationClaim | null
  readonly isolation?: IsolationInput | IsolationAssessment
  readonly sensitivity?: 'normal' | 'sensitive'
  readonly memory?: TurnMemoryClaim
  readonly tools?: TurnToolsClaim
  readonly fork?: TurnForkClaim | null
  /** Personas explicitly selected for this turn only; never inherited implicitly. */
  readonly selectedPersonaIds?: readonly string[]
  /** True when the action needs a writable main grant and write project access. */
  readonly requiresWrite?: boolean
}

export interface ResolvedTurnAction {
  readonly actionId: string
  readonly pageId: string
  readonly registryPageId: string | null
  readonly capability: string
  readonly skillName: string
  readonly skillVersion: string
  readonly skillContentHash: string
  readonly manifestProvider: string
  readonly outputContract: string
  readonly requiredTools: readonly string[]
}

export interface TurnGrantSummary {
  readonly grantId: string
  readonly kind: GrantKind
  readonly grantVersion: number
  readonly pathRef: string
  readonly writable: boolean
}

export interface ResolvedTurnScope {
  readonly ok: true
  readonly allowed: true
  readonly spaceId: string
  readonly sessionId: string
  readonly use: SessionUse
  readonly projectId: string | null
  readonly projectBindingVersion: number | null
  readonly documentId: string | null
  readonly mode: TurnMode
  readonly role: { readonly id: string; readonly verified: true }
  readonly action: ResolvedTurnAction | null
  readonly rules: {
    readonly baseCategories: readonly string[]
    readonly projectGuidance: {
      readonly kind: 'project'
      readonly projectId: string
      readonly projectBindingVersion: number
    } | null
  }
  readonly history: {
    readonly mode: TurnMode
    readonly empty: boolean
    readonly hasSnapshot: boolean
    readonly snapshotRef: string | null
    readonly mixedHistory: boolean
  }
  readonly model: { readonly provider: string; readonly modelId: string; readonly verified: boolean } | null
  readonly location: { readonly kind: string; readonly ref: string | null } | null
  readonly personas: readonly string[]
  readonly permissions: {
    readonly permissionVersion: string | null
    readonly grants: readonly TurnGrantSummary[]
    readonly canReadSources: boolean
    readonly canWrite: boolean
    readonly isolation: IsolationAssessment
  }
  readonly limits: readonly string[]
  readonly media: { readonly autoImage: false; readonly autoVideo: false }
  readonly sideEffects: typeof ZERO_SIDE_EFFECTS
}

export interface TurnScopeFailure {
  readonly ok: false
  readonly allowed: false
  readonly code: string
  readonly message: string
  readonly reasons: readonly string[]
}

export type TurnScopeResult = ResolvedTurnScope | TurnScopeFailure

interface SessionRow {
  space_id: string
  session_id: string
  use_kind: SessionUse
  project_id: string | null
  page_id: string | null
  document_id: string | null
  parent_session_id: string | null
  root_session_id: string | null
  binding_version: number
  verification: string
  status: string
}

interface ProjectRow {
  project_id: string
  space_id: string
  directory_ref: string | null
  external_refs_json: string | null
  binding_version: number
  status: string
}

function projectAccessOf(raw: string | null | undefined): 'read' | 'write' {
  try {
    const parsed: unknown = JSON.parse(raw ?? '[]')
    if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
      const record = parsed as Record<string, unknown>
      return record.access === 'read' ? 'read' : 'write'
    }
  } catch { /* malformed legacy metadata behaves as write, matching sessions.ts */ }
  return 'write'
}

function actionFailureCode(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  const code = message.split(/[：:]/)[0]?.trim() ?? ''
  return /^[A-Z][A-Z0-9_]+$/.test(code) ? code : 'ACTION_INVALID'
}

/**
 * Intersects verified session use, project binding, role/action capability and
 * active grants. It performs no model call and returns no hidden instructions.
 */
export function resolveTurnScope(catalog: WorkbenchCatalog, input: TurnScopeRequest): TurnScopeResult {
  try {
    if (!input || typeof input !== 'object') return failScope('TURN_INPUT_INVALID', '轮次范围请求必须是对象')
    if (input.spaceId !== catalog.spaceId) return failScope('SPACE_MISMATCH', '请求空间与当前业务库空间不一致')
    if (!nonEmptyText(input.sessionId)) return failScope('SESSION_ID_INVALID', '会话 ID 无效')
    if (!(SESSION_USES as readonly string[]).includes(input.use)) return failScope('SESSION_USE_INVALID', '会话用途无效')
    const mode = input.mode ?? 'new'
    if (!(TURN_MODES as readonly string[]).includes(mode)) return failScope('TURN_MODE_INVALID', '轮次模式无效')

    const role = input.role
    if (!role || typeof role !== 'object' || !nonEmptyText(role.id) || role.verified !== true) {
      return failScope('ROLE_UNVERIFIED', '岗位尚未核验，不能进入本轮')
    }

    const selectedPersonas = input.selectedPersonaIds ?? []
    if (!Array.isArray(selectedPersonas)) return failScope('PERSONA_INVALID', '人设选择格式无效')
    const personas: string[] = []
    for (const personaId of selectedPersonas) {
      if (!nonEmptyText(personaId)) return failScope('PERSONA_INVALID', '人设 ID 无效')
      if (!Array.isArray(role.allowedPersonaIds) || !role.allowedPersonaIds.includes(personaId)) {
        return failScope('PERSONA_NOT_ALLOWED', '所选人设不属于当前岗位，旧人设不会带入本轮')
      }
      if (!personas.includes(personaId)) personas.push(personaId)
    }

    const projectId = input.projectId ?? null
    const documentId = input.documentId ?? null
    if (projectId !== null && !nonEmptyText(projectId)) return failScope('PROJECT_ID_INVALID', '项目 ID 无效')
    if (documentId !== null && !nonEmptyText(documentId)) return failScope('DOCUMENT_ID_INVALID', '作品 ID 无效')
    if (input.expectedSessionBindingVersion !== undefined
      && (!Number.isInteger(input.expectedSessionBindingVersion) || input.expectedSessionBindingVersion < 1)) {
      return failScope('BINDING_VERSION_INVALID', '会话绑定版本无效')
    }
    if (input.expectedProjectBindingVersion !== undefined
      && (!Number.isInteger(input.expectedProjectBindingVersion) || input.expectedProjectBindingVersion < 1)) {
      return failScope('BINDING_VERSION_INVALID', '项目绑定版本无效')
    }

    const sensitivity = input.sensitivity ?? 'normal'
    if (sensitivity !== 'normal' && sensitivity !== 'sensitive') return failScope('SENSITIVITY_INVALID', '任务敏感级别无效')

    // Action and Skill are resolved from the generated manifest, never from a caller string.
    let action: ResolvedTurnAction | null = null
    if (input.actionId !== undefined && input.actionId !== null) {
      if (!nonEmptyText(input.actionId)) return failScope('ACTION_INVALID', '动作 ID 无效')
      let resolved: ReturnType<typeof resolveStudioAction>
      try {
        resolved = resolveStudioAction(input.actionId, STUDIO_SKILLS)
      } catch (error) {
        return failScope(actionFailureCode(error), error instanceof Error ? error.message : '动作未通过核验')
      }
      const { action: manifestAction, skill } = resolved
      if (manifestAction.kind !== 'skill-ai') return failScope('ACTION_NOT_AI', '该动作不是可执行技能动作')
      if (manifestAction.capability === 'image'
        || skill.requiredTools.some((tool) => MEDIA_TOOL_PATTERN.test(tool))) {
        return failScope('MEDIA_ACTION_BLOCKED', '本轮只允许文字方案，不自动生图或调用媒体工具')
      }
      if (!Array.isArray(role.allowedActions) || !role.allowedActions.includes(input.actionId)) {
        return failScope('ROLE_NOT_ALLOWED', '当前岗位无权执行该动作')
      }
      if (!(ROLE_ACTIONS_FOR_SKILL as readonly string[]).includes(input.use)) {
        return failScope('SESSION_USE_NOT_ALLOWED_FOR_ACTION', '该会话用途不能直接执行页面技能动作')
      }
      if (input.expectedSkill?.name !== undefined && input.expectedSkill.name !== skill.name) {
        return failScope('SKILL_MISMATCH', '技能名称与本轮动作不符')
      }
      if (input.expectedSkill?.version !== undefined && input.expectedSkill.version !== skill.version) {
        return failScope('SKILL_MISMATCH', '技能版本与本轮动作不符')
      }
      let registryPageId: string | null = null
      try {
        const page = studioPage(manifestAction.pageId)
        registryPageId = 'id' in page && typeof page.id === 'string' ? page.id : null
      } catch { registryPageId = null }
      action = {
        actionId: manifestAction.actionId,
        pageId: manifestAction.pageId,
        registryPageId,
        capability: manifestAction.capability,
        skillName: skill.name,
        skillVersion: skill.version,
        skillContentHash: skill.contentHash,
        manifestProvider: skill.provider,
        outputContract: skill.outputContract,
        requiredTools: [...skill.requiredTools],
      }
    }

    const session = catalog.get<SessionRow>(
      'SELECT * FROM sessions WHERE space_id = ? AND session_id = ?', catalog.spaceId, input.sessionId,
    )
    if (!session) return failScope('SESSION_NOT_FOUND', '会话未在当前空间登记')
    if (session.status !== 'active') return failScope('SESSION_INACTIVE', '会话当前不是可用状态')
    if (session.verification !== 'verified') {
      return failScope('SESSION_NOT_VERIFIED', `会话尚未通过原生核验（${session.verification}）`)
    }
    if (session.use_kind !== input.use) {
      return failScope('SESSION_USE_MISMATCH', '会话登记用途与请求用途不一致')
    }
    if (input.expectedSessionBindingVersion !== undefined && session.binding_version !== input.expectedSessionBindingVersion) {
      return failScope('SESSION_BINDING_STALE', '会话绑定版本已变化，请重新核验')
    }

    if (input.use === 'space-lead') {
      if (projectId !== null || documentId !== null) return failScope('SPACE_LEAD_TARGET_INVALID', '空间主管会话不绑定单一项目或作品')
    } else if (input.use !== 'ordinary' && projectId === null) {
      return failScope('PROJECT_REQUIRED', '该会话用途必须指定当前空间的项目')
    }
    if (session.project_id !== projectId) return failScope('SESSION_PROJECT_MISMATCH', '会话登记的项目与请求项目不一致')
    if (session.document_id !== documentId) return failScope('SESSION_DOCUMENT_MISMATCH', '会话登记的作品与请求作品不一致')

    if (action !== null) {
      if (documentId === null) return failScope('DOCUMENT_REQUIRED', '页面技能动作必须绑定一个作品')
      const pageAliases = [action.pageId, action.registryPageId].filter((value): value is string => value !== null)
      if (session.page_id !== null && session.page_id !== '' && !pageAliases.includes(session.page_id)) {
        return failScope('SESSION_PAGE_MISMATCH', '会话登记的页面与本轮动作不一致')
      }
      if (input.use === 'page-run' && (session.page_id === null || session.page_id === '')) {
        return failScope('SESSION_PAGE_MISSING', '页面执行会话缺少页面登记')
      }
    }

    // Model/location must be verified when supplied; spawn has no inherited context.
    const model = input.model ?? null
    if (model !== null) {
      if (model.verified !== true || !nonEmptyText(model.provider) || !nonEmptyText(model.modelId)) {
        return failScope('MODEL_UNVERIFIED', '模型或接入方式尚未核验')
      }
    }
    const location = input.location ?? null
    if (location !== null) {
      if (!['workspace', 'cwd', 'default'].includes(location.kind) || location.verified !== true) {
        return failScope('LOCATION_UNVERIFIED', '执行位置尚未核验')
      }
    }

    let mixedHistory = false
    if (mode === 'spawn') {
      if (model === null) return failScope('MODEL_UNVERIFIED', '空对话派生必须核对模型')
      if (location === null) return failScope('SPAWN_LOCATION_UNVERIFIED', '空对话派生必须核对工作目录')
      if (location.kind !== 'default' && !nonEmptyText(location.ref)) {
        return failScope('SPAWN_LOCATION_UNVERIFIED', '工作区或执行目录缺少可核验的引用')
      }
    } else if (mode === 'fork') {
      const fork = input.fork
      if (!fork || typeof fork !== 'object') return failScope('FORK_SNAPSHOT_MISSING', '分叉必须带已完成轮次快照')
      if (!nonEmptyText(fork.parentSessionId) || session.parent_session_id !== fork.parentSessionId) {
        return failScope('FORK_PARENT_MISMATCH', '分叉父会话与登记不一致')
      }
      if (fork.parentRootSessionId !== undefined && fork.parentRootSessionId !== null
        && session.root_session_id !== fork.parentRootSessionId) {
        return failScope('FORK_ROOT_MISMATCH', '分叉根会话与登记不一致')
      }
      if (!Number.isInteger(fork.completedTurns) || fork.completedTurns < 1 || !nonEmptyText(fork.snapshotRef)) {
        return failScope('FORK_SNAPSHOT_MISSING', '分叉缺少已完成轮次快照')
      }
      mixedHistory = fork.mixedHistory === true
      if (mixedHistory && sensitivity === 'sensitive') {
        return failScope('MIXED_HISTORY_FORK_BLOCKED', '混杂历史不能分叉到隔离任务，不能只靠更换提示词隔离')
      }
    }

    // Isolation gates for sensitive tasks: directory, memory recall and tools all count.
    const isolation = resolveIsolation(input.isolation)
    if (sensitivity === 'sensitive') {
      if (!isolation.isolated) return failScope('ISOLATION_UNVERIFIED', '无法确认目录隔离，已停止敏感任务')
      if (input.memory?.recall === true && input.memory.scope !== 'isolated') {
        return failScope('MEMORY_NOT_ISOLATED', '记忆召回无法隔离，已停止敏感任务')
      }
      if (input.tools?.isolated !== true) return failScope('TOOLS_NOT_ISOLATED', '可用工具无法隔离，已停止敏感任务')
    }

    let projectBindingVersion: number | null = null
    let permissionVersion: string | null = null
    let grants: TurnGrantSummary[] = []
    let canReadSources = false
    let canWrite = false
    let projectGuidance: ResolvedTurnScope['rules']['projectGuidance'] = null
    let effectiveIsolation = isolation

    if (projectId !== null) {
      const project = catalog.get<ProjectRow>(
        'SELECT * FROM projects WHERE project_id = ? AND space_id = ?', projectId, catalog.spaceId,
      )
      if (!project) return failScope('PROJECT_NOT_FOUND', '当前空间没有该项目')
      if (project.status !== 'active') return failScope('PROJECT_INACTIVE', '项目当前不可用')
      if (input.expectedProjectBindingVersion !== undefined && project.binding_version !== input.expectedProjectBindingVersion) {
        return failScope('PROJECT_BINDING_STALE', '项目绑定版本已变化，请重新读取')
      }
      const resolved = resolveProjectGrants({ catalog, projectId, isolation: input.isolation })
      if (!resolved.ok) return failScope(resolved.code, resolved.message)
      effectiveIsolation = resolved.isolation
      projectBindingVersion = project.binding_version
      permissionVersion = resolved.permissionVersion
      grants = resolved.grants.map((grant) => ({
        grantId: grant.grantId, kind: grant.kind, grantVersion: grant.grantVersion,
        pathRef: grant.pathRef, writable: grant.writable,
      }))
      const access = projectAccessOf(project.external_refs_json)
      if (action !== null) {
        if (!resolved.isolation.isolated) return failScope('ISOLATION_UNVERIFIED', '无法确认高权限隔离，不能读取项目资料')
        if (resolved.grants.length === 0) return failScope('NO_ACTIVE_GRANTS', '项目没有有效的资料授权')
        if (resolved.main.length === 0) return failScope('MAIN_GRANT_MISSING', '项目缺少有效的主目录授权')
        if (resolved.main.length > 1) return failScope('MAIN_GRANT_AMBIGUOUS', '项目存在多个有效主目录授权')
        const main = resolved.main[0]
        if (project.directory_ref !== null && project.directory_ref !== '' && project.directory_ref !== main.pathRef) {
          return failScope('DIRECTORY_REF_MISMATCH', '项目主目录引用与主授权不一致')
        }
        canReadSources = resolved.grants.length > 0 && resolved.isolation.isolated
        canWrite = access === 'write' && resolved.main.length === 1 && resolved.isolation.isolated
        if (input.requiresWrite === true) {
          if (access === 'read') return failScope('PROJECT_READONLY', '项目只有读取授权，不能写入或保存本轮结果')
          if (!canWrite) return failScope('WRITE_NOT_AVAILABLE', '当前授权或隔离条件不足以写入项目')
        }
        projectGuidance = { kind: 'project', projectId, projectBindingVersion: project.binding_version }
      } else {
        canReadSources = resolved.grants.length > 0 && resolved.isolation.isolated
        canWrite = access === 'write' && resolved.main.length === 1 && resolved.isolation.isolated
        if (input.requiresWrite === true && !canWrite) {
          return failScope(access === 'read' ? 'PROJECT_READONLY' : 'WRITE_NOT_AVAILABLE', '当前项目没有可写的已核验执行目录')
        }
        projectGuidance = { kind: 'project', projectId, projectBindingVersion: project.binding_version }
      }
    } else if (action !== null) {
      return failScope('PROJECT_REQUIRED', '技能动作必须指定当前空间的项目')
    }

    return {
      ok: true,
      allowed: true,
      spaceId: catalog.spaceId,
      sessionId: session.session_id,
      use: session.use_kind,
      projectId,
      projectBindingVersion,
      documentId,
      mode,
      role: { id: role.id, verified: true },
      action,
      rules: { baseCategories: TURN_BASE_RULE_CATEGORIES, projectGuidance },
      history: {
        mode,
        empty: mode !== 'fork',
        hasSnapshot: mode === 'fork',
        snapshotRef: mode === 'fork' ? input.fork?.snapshotRef ?? null : null,
        mixedHistory,
      },
      model: model === null ? null : { provider: model.provider, modelId: model.modelId, verified: model.verified },
      location: location === null ? null : { kind: location.kind, ref: location.ref ?? null },
      personas,
      permissions: {
        permissionVersion,
        grants,
        canReadSources,
        canWrite,
        isolation: effectiveIsolation,
      },
      limits: SOURCE_LIMITS,
      media: { autoImage: false, autoVideo: false },
      sideEffects: ZERO_SIDE_EFFECTS,
    }
  } catch (error) {
    return failScope('TURN_SCOPE_FAILED', error instanceof Error ? error.message : '轮次范围解析失败')
  }
}
