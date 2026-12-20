// Pure visibility rules for the island: who may be drawn as a working member.
//
// No React / three / DOM imports here so the rule can be unit-tested and later
// reused by the home page. The default is fail-closed: without a ready work
// snapshot for the current root + adopted template, and an explicit verified
// binding for the current root + template, nobody is visible. Names, presets,
// list order and preview positions are never used as identity.
import { ISLAND_SEATS, ISLAND_SEAT_COUNT, isValidSeatIndex } from './seating.ts'

export const ISLAND_WORK_STATUSES = [
  'in_progress',
  'in-progress',
  'active',
  'working',
  'running',
  'pending',
  'awaiting_review',
  'awaiting_approval',
  'waiting_review',
  'waiting_approval',
  'review',
  'in_review',
  'rework',
  'rework_open',
  'returned',
  'needs_rework',
] as const

export const ISLAND_CLOSED_STATUSES = [
  'completed',
  'complete',
  'done',
  'deleted',
  'cancelled',
  'canceled',
  'failed',
  'closed',
  'archived',
] as const

export type SeatVisibilityState =
  | 'visible'
  | 'empty'
  | 'preview'
  | 'loading'
  | 'error'
  | 'unbound'
  | 'disabled'
  | 'stale'
  | 'unconfigured'

export type HiddenSeatReason =
  | 'not-adopted'
  | 'work-state-missing'
  | 'work-state-loading'
  | 'work-state-error'
  | 'work-state-unbound'
  | 'work-state-disabled'
  | 'work-state-stale'
  | 'invalid-role'
  | 'invalid-workstation'
  | 'duplicate-role'
  | 'template-mismatch'
  | 'space-mismatch'
  | 'root-mismatch'
  | 'unverified-binding'
  | 'no-binding'
  | 'member-not-in-root'
  | 'member-is-root'
  | 'lead-not-root'
  | 'duplicate-binding'
  | 'duplicate-member'
  | 'seat-conflict'
  | 'workstation-mismatch'
  | 'no-work'

export type IgnoredTaskReason =
  | 'invalid'
  | 'sample'
  | 'other-root'
  | 'other-template'
  | 'inactive'
  | 'unowned'

export interface IslandSeatRoleInput {
  id: string
  name?: string
  workstation?: number
  presetId?: string
  lead?: boolean
  reviewer?: boolean
  [key: string]: unknown
}

/**
 * Accepted binding shapes:
 * - A verified simple binding: `{ roleId, memberId, templateId, rootSessionId, verified: true }`
 * - A resolved role from shared/stage3-routing.ts (`status: 'bound'`, `memberId`, ...)
 * Unverified, disabled, ambiguous, revoked or scope-mismatched entries fail closed.
 */
export interface IslandBindingInput {
  roleId: string
  memberId?: string | null
  templateId?: string | null
  rootSessionId?: string | null
  spaceId?: string | null
  workstation?: number
  status?: string
  verified?: boolean
  lead?: boolean
  [key: string]: unknown
}

export interface IslandMemberIdentityInput {
  id: string
  name?: string
  label?: string
  agentPreset?: string
  rootSessionId?: string
  parentSessionId?: string
  inTree?: boolean
  visible?: boolean
  disabled?: boolean
  status?: string
  mode?: string
  [key: string]: unknown
}

export interface IslandTaskInput {
  id: string
  status?: string
  ownerId?: string | null
  ownerName?: string | null
  revision?: number
  subject?: string
  blockedBy?: string[]
  writeScopes?: string[]
  rootSessionId?: string | null
  rootId?: string | null
  templateId?: string | null
  sample?: boolean
  example?: boolean
  isSample?: boolean
  source?: string
  origin?: string
  openRework?: boolean
  rework?: boolean
  reworkOpen?: boolean
  awaitingRework?: boolean
  awaitingReview?: boolean
  awaitingApproval?: boolean
  [key: string]: unknown
}

export interface IslandReworkActivity {
  taskId?: string
  ownerId?: string | null
  memberId?: string | null
  rootSessionId?: string | null
  templateId?: string | null
  [key: string]: unknown
}

export interface IslandActivityInput {
  /** Official session ids currently running under the current root. */
  runningSessionIds?: readonly string[]
  /** Explicit working member ids from trusted current-root activity. */
  workingMemberIds?: readonly string[]
  /** True only when the bound root main session itself is running. */
  mainSessionRunning?: boolean
  /** Open rework records that still require work from the listed owner. */
  openRework?: readonly IslandReworkActivity[]
}

export interface IslandWorkSnapshot {
  status: SeatVisibilityState | string
  rootSessionId?: string | null
  templateId?: string | null
  spaceId?: string | null
  requestSeq?: number
  latestRequestSeq?: number
  stale?: boolean
  error?: string | null
}

export interface VisibleSeatsInput {
  /** Current selected template (project organisation). */
  templateId?: string | null
  roles?: readonly IslandSeatRoleInput[] | null
  /** Must be explicitly true: preview / unadopted origins never draw workers. */
  adopted?: boolean
  isPreview?: boolean
  spaceId?: string | null
  rootSessionId?: string | null
  /** Official projection snapshot identity and freshness for the current root. */
  snapshot?: IslandWorkSnapshot | null
  /** Explicit verified bindings from the routing core (or resolved roles). */
  bindings?: readonly IslandBindingInput[] | null
  tasks?: readonly IslandTaskInput[] | null
  activity?: IslandActivityInput | null
  /** Current-root member catalog (root session itself is also a valid lead id). */
  members?: readonly IslandMemberIdentityInput[] | null
}

export interface VisibleSeat {
  seatIndex: number
  seatId: string
  seatLabel: string
  roleId: string
  roleName: string
  memberId: string
  memberLabel?: string
  lead: boolean
  taskIds: string[]
  workReasons: string[]
}

export interface HiddenSeat {
  roleId: string | null
  memberId: string | null
  seatIndex: number | null
  reason: HiddenSeatReason
  detail: string
}

export interface IgnoredTask {
  taskId: string
  reason: IgnoredTaskReason
}

export interface VisibleSeatsResult {
  state: SeatVisibilityState
  seats: VisibleSeat[]
  seatIndexes: number[]
  seatIndexByMemberId: Record<string, number>
  hidden: HiddenSeat[]
  ignoredTasks: IgnoredTask[]
  rootSessionId: string | null
  templateId: string | null
  /** Human-readable current state for the bar/list fallback. */
  message: string
}

const ACTIVE_STATUS_SET = new Set<string>(ISLAND_WORK_STATUSES)
const CLOSED_STATUS_SET = new Set<string>(ISLAND_CLOSED_STATUSES)
const SAMPLE_SOURCES = new Set(['sample', 'example', 'demo', 'fixture'])

function nonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function cleanString(value: unknown): string | null {
  return nonEmptyString(value) ? value.trim() : null
}

function sameOptional(a: unknown, b: unknown): boolean {
  if (a === undefined || a === null || b === undefined || b === null) return true
  return a === b
}

function seatForWorkstation(workstation: unknown): { index: number; id: string; label: string } | null {
  if (!isValidSeatIndex(workstation) || workstation >= ISLAND_SEAT_COUNT) return null
  const seat = ISLAND_SEATS[workstation]
  if (!seat) return null
  return { index: seat.index, id: seat.id, label: seat.label }
}

function hiddenRole(
  role: IslandSeatRoleInput | null | undefined,
  reason: HiddenSeatReason,
  detail: string,
  override?: { roleId?: string | null; memberId?: string | null; seatIndex?: number | null },
): HiddenSeat {
  const rawRoleId = override?.roleId !== undefined ? override.roleId : (cleanString(role?.id) ?? null)
  const seatIndex = override?.seatIndex !== undefined
    ? override.seatIndex
    : (isValidSeatIndex(role?.workstation) ? role!.workstation as number : null)
  return {
    roleId: rawRoleId,
    memberId: override?.memberId ?? null,
    seatIndex,
    reason,
    detail,
  }
}

function isVerifiedBinding(binding: IslandBindingInput): boolean {
  if (binding.status === 'bound') return true
  if (binding.status !== undefined && binding.status !== 'active') return false
  return binding.verified === true
}

function taskStatusOf(task: IslandTaskInput): string {
  return typeof task.status === 'string' ? task.status.trim().toLowerCase() : ''
}

function isSampleTask(task: IslandTaskInput): boolean {
  if (task.sample === true || task.example === true || task.isSample === true) return true
  const source = typeof task.source === 'string' ? task.source.trim().toLowerCase() : ''
  const origin = typeof task.origin === 'string' ? task.origin.trim().toLowerCase() : ''
  return SAMPLE_SOURCES.has(source) || SAMPLE_SOURCES.has(origin)
}

function taskRootOf(task: IslandTaskInput): string | null {
  return cleanString(task.rootSessionId) ?? cleanString(task.rootId)
}

function taskHasReworkFlag(task: IslandTaskInput): boolean {
  return task.openRework === true || task.rework === true || task.reworkOpen === true || task.awaitingRework === true
}

function taskHasReviewFlag(task: IslandTaskInput): boolean {
  return task.awaitingReview === true || task.awaitingApproval === true
}

interface MemberWork {
  taskIds: Set<string>
  reasons: Set<string>
  working: boolean
}

function addWork(work: MemberWork, reason: string) {
  work.working = true
  work.reasons.add(reason)
}

function sortHidden(hidden: HiddenSeat[]): HiddenSeat[] {
  return hidden.sort((a, b) => {
    const sa = a.seatIndex ?? Number.MAX_SAFE_INTEGER
    const sb = b.seatIndex ?? Number.MAX_SAFE_INTEGER
    if (sa !== sb) return sa - sb
    const ra = a.roleId ?? ''
    const rb = b.roleId ?? ''
    if (ra !== rb) return ra < rb ? -1 : 1
    const ma = a.memberId ?? ''
    const mb = b.memberId ?? ''
    return ma < mb ? -1 : ma > mb ? 1 : 0
  })
}

function result(
  state: SeatVisibilityState,
  message: string,
  extras: Partial<Omit<VisibleSeatsResult, 'state' | 'message' | 'seats' | 'seatIndexes' | 'seatIndexByMemberId'>> = {},
): VisibleSeatsResult {
  return {
    state,
    message,
    seats: [],
    seatIndexes: [],
    seatIndexByMemberId: {},
    hidden: [],
    ignoredTasks: [],
    rootSessionId: extras.rootSessionId ?? null,
    templateId: extras.templateId ?? null,
  }
}

function gateRoles(
  roles: readonly IslandSeatRoleInput[],
  reason: HiddenSeatReason,
  detail: string,
): HiddenSeat[] {
  return roles.map((role) => hiddenRole(role, reason, detail))
}

/**
 * Compute the stable set of visible seats for the current adopted template,
 * verified current-root bindings, and real work evidence.
 */
export function visibleSeats(input: VisibleSeatsInput | null | undefined): VisibleSeatsResult {
  const raw = input && typeof input === 'object' ? input : {}
  const templateId = cleanString(raw.templateId)
  const rootSessionId = cleanString(raw.rootSessionId)
  const roles = Array.isArray(raw.roles) ? raw.roles.filter((role): role is IslandSeatRoleInput => Boolean(role && typeof role === 'object')) : []

  if (raw.isPreview === true || raw.adopted !== true) {
    return {
      ...result('preview', '当前为架构预览或尚未采用，不显示在岗人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'not-adopted', '架构未采用，不把预设岗位画成人物'),
    }
  }
  if (roles.length === 0) {
    return result('empty', '当前架构没有岗位定义，不显示人物', { rootSessionId, templateId })
  }
  if (!rootSessionId) {
    return {
      ...result('unbound', '未绑定主会话，不显示人物', { rootSessionId: null, templateId }),
      hidden: gateRoles(roles, 'work-state-unbound', '未绑定当前根会话'),
    }
  }
  if (!templateId) {
    return {
      ...result('unconfigured', '尚未接入当前架构与真实工作状态，不显示人物', { rootSessionId, templateId: null }),
      hidden: gateRoles(roles, 'work-state-missing', '缺少当前架构标识'),
    }
  }
  const snapshot = raw.snapshot
  if (!snapshot || typeof snapshot !== 'object') {
    return {
      ...result('unconfigured', '尚未接入真实工作状态，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-missing', '缺少真实工作状态快照'),
    }
  }
  if (typeof snapshot.status !== 'string' || snapshot.status === '') {
    return {
      ...result('unconfigured', '工作状态快照缺少状态，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-missing', '工作状态快照无效'),
    }
  }
  if (snapshot.status !== 'ready') {
    const map: Record<string, { state: SeatVisibilityState; reason: HiddenSeatReason; message: string; detail: string }> = {
      loading: { state: 'loading', reason: 'work-state-loading', message: '正在读取真实工作状态…', detail: '状态加载中，不推断在线' },
      error: { state: 'error', reason: 'work-state-error', message: '真实工作状态读取失败，不显示人物', detail: '工作状态读取失败' },
      unbound: { state: 'unbound', reason: 'work-state-unbound', message: '未绑定主会话，不显示人物', detail: '未绑定当前根会话' },
      disabled: { state: 'disabled', reason: 'work-state-disabled', message: '当前主会话未启用 Agent Teams，不显示人物', detail: '当前根未启用官方团队任务投影' },
      stale: { state: 'stale', reason: 'work-state-stale', message: '工作状态已过期，不显示人物', detail: '晚到的旧根/旧代际工作状态已被忽略' },
      preview: { state: 'preview', reason: 'not-adopted', message: '当前为架构预览或尚未采用，不显示人物', detail: '架构未采用' },
      unconfigured: { state: 'unconfigured', reason: 'work-state-missing', message: '尚未接入真实工作状态，不显示人物', detail: '缺少工作状态' },
      visible: { state: 'error', reason: 'work-state-error', message: '工作状态快照无效，不显示人物', detail: '快照声明 visible 但没有有效数据' },
      empty: { state: 'empty', reason: 'work-state-missing', message: '尚未接入真实工作状态，不显示人物', detail: '快照没有工作数据' },
    }
    const mapped = map[snapshot.status] ?? {
      state: 'error' as SeatVisibilityState,
      reason: 'work-state-error' as HiddenSeatReason,
      message: '工作状态无效，不显示人物',
      detail: `未知工作状态 ${snapshot.status}`,
    }
    return {
      ...result(mapped.state, mapped.message, { rootSessionId, templateId }),
      hidden: gateRoles(roles, mapped.reason, mapped.detail),
    }
  }
  if (snapshot.stale === true) {
    return {
      ...result('stale', '工作状态已过期，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-stale', '工作状态已标记过期'),
    }
  }
  if (
    (typeof snapshot.requestSeq === 'number' && typeof snapshot.latestRequestSeq === 'number'
      && snapshot.requestSeq !== snapshot.latestRequestSeq)
    || (snapshot.requestSeq !== undefined && snapshot.latestRequestSeq !== undefined
      && Number.isFinite(snapshot.requestSeq) && Number.isFinite(snapshot.latestRequestSeq)
      && snapshot.requestSeq < snapshot.latestRequestSeq)
  ) {
    return {
      ...result('stale', '晚到的旧工作状态已忽略，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-stale', '工作状态请求序号落后于当前请求'),
    }
  }
  if (snapshot.rootSessionId !== rootSessionId) {
    return {
      ...result('stale', '工作状态不属于当前根会话，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-stale', '工作状态根标识缺失或与当前根不一致'),
    }
  }
  if (snapshot.templateId !== templateId) {
    return {
      ...result('stale', '工作状态不属于当前架构，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-stale', '工作状态模板标识缺失或与当前架构不一致'),
    }
  }
  if (raw.spaceId !== undefined && raw.spaceId !== null && snapshot.spaceId !== undefined && snapshot.spaceId !== null && snapshot.spaceId !== raw.spaceId) {
    return {
      ...result('stale', '工作状态不属于当前空间，不显示人物', { rootSessionId, templateId }),
      hidden: gateRoles(roles, 'work-state-stale', '工作状态空间标识与当前空间不一致'),
    }
  }

  const hidden: HiddenSeat[] = []
  const ignoredTasks: IgnoredTask[] = []
  const ignoredTaskIds = new Set<string>()
  const recordIgnored = (taskId: string, reason: IgnoredTaskReason) => {
    if (ignoredTaskIds.has(taskId)) return
    ignoredTaskIds.add(taskId)
    ignoredTasks.push({ taskId, reason })
  }

  // --- Role definitions and stable seat mapping ---------------------------
  const roleIdCounts = new Map<string, number>()
  for (const role of roles) {
    if (nonEmptyString(role?.id)) roleIdCounts.set(role.id, (roleIdCounts.get(role.id) ?? 0) + 1)
  }
  interface RoleInfo {
    role: IslandSeatRoleInput
    roleId: string
    seat: { index: number; id: string; label: string }
    valid: boolean
  }
  const roleInfos: RoleInfo[] = []
  const roleById = new Map<string, RoleInfo>()
  for (const role of roles) {
    const roleId = cleanString(role?.id)
    if (!roleId) {
      hidden.push(hiddenRole(role, 'invalid-role', '岗位缺少有效 id'))
      continue
    }
    if ((roleIdCounts.get(roleId) ?? 0) > 1) {
      const seat = seatForWorkstation(role.workstation)
      hidden.push(hiddenRole(role, 'duplicate-role', `岗位 id ${roleId} 重复声明`, { roleId, seatIndex: seat?.index ?? null }))
      continue
    }
    const seat = seatForWorkstation(role.workstation)
    if (!seat) {
      hidden.push(hiddenRole(role, 'invalid-workstation', `岗位 ${roleId} 的工位 ${String(role.workstation)} 无效`, { roleId, seatIndex: null }))
      continue
    }
    const info: RoleInfo = { role, roleId, seat, valid: true }
    roleInfos.push(info)
    roleById.set(roleId, info)
  }

  // --- Member catalog validation -----------------------------------------
  const members = Array.isArray(raw.members) ? raw.members.filter((m): m is IslandMemberIdentityInput => Boolean(m && typeof m === 'object' && nonEmptyString(m.id))) : []
  const memberById = new Map<string, IslandMemberIdentityInput[]>()
  for (const member of members) {
    const list = memberById.get(member.id) ?? []
    list.push(member)
    memberById.set(member.id, list)
  }

  // --- Binding classification --------------------------------------------
  interface BindingCandidate {
    roleId: string
    memberId: string
    seat: RoleInfo['seat']
    role: IslandSeatRoleInput
    memberLabel?: string
  }
  const candidatesByRole = new Map<string, BindingCandidate[]>()
  const rolesWithBindingIssue = new Map<string, HiddenSeatReason[]>()

  const rawBindings = Array.isArray(raw.bindings) ? raw.bindings : []
  for (const binding of rawBindings) {
    if (!binding || typeof binding !== 'object') continue
    const roleId = cleanString(binding.roleId)
    const memberId = cleanString(binding.memberId)
    if (!roleId) {
      hidden.push({
        roleId: null,
        memberId,
        seatIndex: null,
        reason: 'invalid-role',
        detail: '绑定缺少岗位 id',
      })
      continue
    }
    const roleInfo = roleById.get(roleId)
    if (!roleInfo) {
      hidden.push({
        roleId,
        memberId,
        seatIndex: isValidSeatIndex(binding.workstation) ? binding.workstation : null,
        reason: 'invalid-role',
        detail: `绑定引用了不属于当前架构的岗位 ${roleId}`,
      })
      continue
    }
    const issue = (reason: HiddenSeatReason) => {
      const list = rolesWithBindingIssue.get(roleId) ?? []
      list.push(reason)
      rolesWithBindingIssue.set(roleId, list)
    }
    if (!isVerifiedBinding(binding)) {
      issue('unverified-binding')
      continue
    }
    if (!memberId) {
      issue('unverified-binding')
      continue
    }
    if (binding.templateId !== templateId) {
      issue('template-mismatch')
      continue
    }
    if (binding.rootSessionId !== rootSessionId) {
      issue('root-mismatch')
      continue
    }
    if (raw.spaceId !== undefined && raw.spaceId !== null && binding.spaceId !== undefined && binding.spaceId !== null && binding.spaceId !== raw.spaceId) {
      issue('space-mismatch')
      continue
    }
    if (binding.workstation !== undefined && binding.workstation !== null && binding.workstation !== roleInfo.seat.index) {
      issue('workstation-mismatch')
      continue
    }
    if (roleInfo.role.lead === true && memberId !== rootSessionId) {
      issue('lead-not-root')
      continue
    }
    if (roleInfo.role.lead !== true && memberId === rootSessionId) {
      issue('member-is-root')
      continue
    }
    let memberLabel: string | undefined
    if (memberId !== rootSessionId) {
      const found: IslandMemberIdentityInput[] = memberById.get(memberId) ?? []
      if (found.length === 0) {
        issue('member-not-in-root')
        continue
      }
      if (found.length > 1) {
        issue('duplicate-member')
        continue
      }
      const member: IslandMemberIdentityInput = found[0]
      if (member.rootSessionId !== undefined && member.rootSessionId !== rootSessionId) {
        issue('root-mismatch')
        continue
      }
      if (member.parentSessionId !== undefined && member.parentSessionId !== rootSessionId) {
        issue('root-mismatch')
        continue
      }
      if (member.inTree === false || member.visible === false) {
        issue('member-not-in-root')
        continue
      }
      if (member.disabled === true || member.status === 'disabled' || member.status === 'ended' || member.status === 'closed' || member.status === 'terminated') {
        issue('member-not-in-root')
        continue
      }
      memberLabel = cleanString(member.label) ?? cleanString(member.name) ?? undefined
    } else {
      memberLabel = cleanString(roleInfo.role.name) ?? undefined
    }
    const list = candidatesByRole.get(roleId) ?? []
    const duplicate = list.find((item) => item.memberId === memberId)
    if (duplicate) continue
    list.push({ roleId, memberId, seat: roleInfo.seat, role: roleInfo.role, memberLabel })
    candidatesByRole.set(roleId, list)
  }

  // Roles with explicit binding failures but no valid candidate stay hidden.
  for (const roleInfo of roleInfos) {
    if (candidatesByRole.has(roleInfo.roleId)) continue
    const issues = rolesWithBindingIssue.get(roleInfo.roleId)
    if (issues && issues.length > 0) {
      const reason = issues[0]
      hidden.push(hiddenRole(roleInfo.role, reason, `岗位 ${roleInfo.roleId} 的绑定未通过校验：${reason}`, {
        roleId: roleInfo.roleId,
        seatIndex: roleInfo.seat.index,
      }))
    } else if (!roleInfos.some((info) => info.roleId === roleInfo.roleId && candidatesByRole.has(info.roleId))) {
      hidden.push(hiddenRole(roleInfo.role, 'no-binding', `岗位 ${roleInfo.roleId} 没有已验证的成员绑定`, {
        roleId: roleInfo.roleId,
        seatIndex: roleInfo.seat.index,
      }))
    }
  }

  // --- Ambiguity: one role multiple members, one member multiple roles, seat conflicts
  const ambiguousRoleReasons = new Map<string, HiddenSeatReason>()
  const roleWithMultipleMembers = new Set<string>()
  for (const [roleId, list] of candidatesByRole.entries()) {
    if (list.length > 1) {
      roleWithMultipleMembers.add(roleId)
      ambiguousRoleReasons.set(roleId, 'duplicate-binding')
    }
  }
  const memberRoleCount = new Map<string, number>()
  for (const [roleId, list] of candidatesByRole.entries()) {
    if (roleWithMultipleMembers.has(roleId)) continue
    for (const candidate of list) {
      memberRoleCount.set(candidate.memberId, (memberRoleCount.get(candidate.memberId) ?? 0) + 1)
    }
  }
  for (const [roleId, list] of candidatesByRole.entries()) {
    if (roleWithMultipleMembers.has(roleId)) {
      for (const candidate of list) {
        const count = memberRoleCount.get(candidate.memberId) ?? 0
        if (count > 1) {
          // also counts as duplicate member conflict; role already conflicting
        }
      }
      continue
    }
    for (const candidate of list) {
      if ((memberRoleCount.get(candidate.memberId) ?? 0) > 1) {
        ambiguousRoleReasons.set(roleId, 'duplicate-member')
      }
    }
  }
  const seatOwners = new Map<number, string[]>()
  for (const [roleId, list] of candidatesByRole.entries()) {
    if (ambiguousRoleReasons.has(roleId) || list.length !== 1) continue
    const index = list[0].seat.index
    const owners = seatOwners.get(index) ?? []
    owners.push(roleId)
    seatOwners.set(index, owners)
  }
  for (const owners of seatOwners.values()) {
    if (owners.length > 1) {
      for (const roleId of owners) {
        if (!ambiguousRoleReasons.has(roleId)) ambiguousRoleReasons.set(roleId, 'seat-conflict')
      }
    }
  }
  for (const roleInfo of roleInfos) {
    if (ambiguousRoleReasons.has(roleInfo.roleId)) {
      const reason = ambiguousRoleReasons.get(roleInfo.roleId)!
      hidden.push(hiddenRole(roleInfo.role, reason, `岗位 ${roleInfo.roleId} 的绑定存在冲突：${reason}`, {
        roleId: roleInfo.roleId,
        seatIndex: roleInfo.seat.index,
      }))
    }
  }

  // Single valid bound member per non-ambiguous role.
  const boundByMember = new Map<string, { roleInfo: RoleInfo; candidate: BindingCandidate }>()
  for (const roleInfo of roleInfos) {
    if (ambiguousRoleReasons.has(roleInfo.roleId)) continue
    const list = candidatesByRole.get(roleInfo.roleId)
    if (!list || list.length === 0) continue
    if (list.length !== 1) continue
    const candidate = list[0]
    boundByMember.set(candidate.memberId, { roleInfo, candidate })
  }

  // --- Work evidence: tasks, activity, open rework ----------------------
  const workByMember = new Map<string, MemberWork>()
  const workFor = (memberId: string): MemberWork => {
    let work = workByMember.get(memberId)
    if (!work) {
      work = { taskIds: new Set(), reasons: new Set(), working: false }
      workByMember.set(memberId, work)
    }
    return work
  }

  const rawTasks = Array.isArray(raw.tasks) ? raw.tasks : []
  for (const task of rawTasks) {
    if (!task || typeof task !== 'object') continue
    const taskId = cleanString(task.id)
    if (!taskId) {
      recordIgnored('<invalid>', 'invalid')
      continue
    }
    if (isSampleTask(task)) {
      recordIgnored(taskId, 'sample')
      continue
    }
    const taskRoot = taskRootOf(task)
    if (taskRoot !== null && taskRoot !== rootSessionId) {
      recordIgnored(taskId, 'other-root')
      continue
    }
    if (nonEmptyString(task.templateId) && task.templateId !== templateId) {
      recordIgnored(taskId, 'other-template')
      continue
    }
    const status = taskStatusOf(task)
    if (status === 'deleted') {
      recordIgnored(taskId, 'inactive')
      continue
    }
    const ownerId = cleanString(task.ownerId)
    if (!ownerId) {
      recordIgnored(taskId, 'unowned')
      continue
    }
    const rework = taskHasReworkFlag(task)
    const review = taskHasReviewFlag(task)
    const activeStatus = ACTIVE_STATUS_SET.has(status)
    const closedStatus = CLOSED_STATUS_SET.has(status)
    if (!rework && !review && !activeStatus) {
      recordIgnored(taskId, 'inactive')
      continue
    }
    if (closedStatus && !rework && !review) {
      recordIgnored(taskId, 'inactive')
      continue
    }
    // Owner matching is by official session/member id only; ownerName is display text.
    if (!boundByMember.has(ownerId)) {
      // Task may belong to an unbound or other member; it never makes someone visible.
      continue
    }
    const work = workFor(ownerId)
    work.taskIds.add(taskId)
    addWork(work, `task:${taskId}:${status || 'active'}`)
    if (rework) addWork(work, `rework:${taskId}`)
    if (review) addWork(work, `review:${taskId}`)
  }

  const activity = raw.activity && typeof raw.activity === 'object' ? raw.activity : null
  if (activity) {
    const running = new Set<string>()
    if (Array.isArray(activity.runningSessionIds)) {
      for (const id of activity.runningSessionIds) {
        const value = cleanString(id)
        if (value) running.add(value)
      }
    }
    if (activity.mainSessionRunning === true) running.add(rootSessionId)
    for (const memberId of running) {
      if (!boundByMember.has(memberId)) continue
      const work = workFor(memberId)
      addWork(work, memberId === rootSessionId ? 'session-running:root' : 'session-running')
    }
    if (Array.isArray(activity.workingMemberIds)) {
      for (const id of activity.workingMemberIds) {
        const memberId = cleanString(id)
        if (!memberId || !boundByMember.has(memberId)) continue
        const work = workFor(memberId)
        addWork(work, 'activity-working')
      }
    }
    if (Array.isArray(activity.openRework)) {
      for (const entry of activity.openRework) {
        if (!entry || typeof entry !== 'object') continue
        const ownerId = cleanString(entry.ownerId) ?? cleanString(entry.memberId)
        if (!ownerId) continue
        if (nonEmptyString(entry.rootSessionId) && entry.rootSessionId !== rootSessionId) continue
        if (nonEmptyString(entry.templateId) && entry.templateId !== templateId) continue
        if (!boundByMember.has(ownerId)) continue
        const taskId = cleanString(entry.taskId) ?? 'open'
        const work = workFor(ownerId)
        work.taskIds.add(taskId)
        addWork(work, `rework:${taskId}`)
      }
    }
  }

  // --- Assemble visible seats in stable physical seat order -------------
  const allEntries: Array<{ seatIndex: number; roleId: string; memberId: string; role: IslandSeatRoleInput; candidate: BindingCandidate; work: MemberWork }> = []
  for (const roleInfo of roleInfos) {
    if (ambiguousRoleReasons.has(roleInfo.roleId)) continue
    const list = candidatesByRole.get(roleInfo.roleId)
    if (!list || list.length !== 1) continue
    const candidate = list[0]
    const work = workByMember.get(candidate.memberId) ?? { taskIds: new Set<string>(), reasons: new Set<string>(), working: false }
    if (!work.working) {
      hidden.push(hiddenRole(roleInfo.role, 'no-work', `岗位 ${roleInfo.roleId} 已绑定成员，但当前没有进行中/待审核/未结返工工作`, {
        roleId: roleInfo.roleId,
        memberId: candidate.memberId,
        seatIndex: roleInfo.seat.index,
      }))
      continue
    }
    allEntries.push({
      seatIndex: roleInfo.seat.index,
      roleId: roleInfo.roleId,
      memberId: candidate.memberId,
      role: roleInfo.role,
      candidate,
      work,
    })
  }
  allEntries.sort((a, b) => a.seatIndex - b.seatIndex || (a.roleId < b.roleId ? -1 : a.roleId > b.roleId ? 1 : 0))

  const seats: VisibleSeat[] = []
  const seenSeatIndexes = new Set<number>()
  const seenMembers = new Set<string>()
  for (const entry of allEntries) {
    if (seenSeatIndexes.has(entry.seatIndex) || seenMembers.has(entry.memberId)) {
      hidden.push(hiddenRole(entry.role, 'seat-conflict', `岗位 ${entry.roleId} 在最终座号/成员去重时冲突`, {
        roleId: entry.roleId,
        memberId: entry.memberId,
        seatIndex: entry.seatIndex,
      }))
      continue
    }
    seenSeatIndexes.add(entry.seatIndex)
    seenMembers.add(entry.memberId)
    seats.push({
      seatIndex: entry.seatIndex,
      seatId: entry.candidate.seat.id,
      seatLabel: entry.candidate.seat.label,
      roleId: entry.roleId,
      roleName: cleanString(entry.role.name) ?? entry.roleId,
      memberId: entry.memberId,
      ...(entry.candidate.memberLabel ? { memberLabel: entry.candidate.memberLabel } : {}),
      lead: entry.role.lead === true,
      taskIds: [...entry.work.taskIds].sort(),
      workReasons: [...entry.work.reasons].sort(),
    })
  }

  const seatIndexByMemberId: Record<string, number> = {}
  for (const seat of seats) seatIndexByMemberId[seat.memberId] = seat.seatIndex

  const state: SeatVisibilityState = seats.length > 0 ? 'visible' : 'empty'
  const message = seats.length > 0
    ? `在岗工作 ${seats.length} 人`
    : '当前没有明确进行中工作的在岗成员'

  return {
    state,
    message,
    seats,
    seatIndexes: seats.map((seat) => seat.seatIndex),
    seatIndexByMemberId,
    hidden: sortHidden(hidden),
    ignoredTasks: ignoredTasks.sort((a, b) => (a.taskId < b.taskId ? -1 : a.taskId > b.taskId ? 1 : 0)),
    rootSessionId,
    templateId,
  }
}

/** Convenience: derive a Set of stable visible seat indexes for the render loop. */
export function visibleSeatIndexSet(result: Pick<VisibleSeatsResult, 'seatIndexes'> | null | undefined): Set<number> {
  return new Set(Array.isArray(result?.seatIndexes) ? result.seatIndexes : [])
}
