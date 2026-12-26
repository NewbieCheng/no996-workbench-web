/**
 * P4-18｜人设优先级、版本锁定与权限隔离（纯逻辑核心）。
 *
 * 人设只管口吻，不改变岗位。本模块不读存储、不发网络请求、不调用模型、
 * 不写知识库或 MyBrain；调用方传入已核实的范围、人设目录与授权记录。
 *
 * 规则：
 * - 层级：任务指定 → 作品 → 页面 → 项目 → 空间 → 中性。逐级取第一个“明确设置”；
 *   某层未设置（undefined / null）才向下查；某层明确为中性即停止；
 *   某层已指定人设但失效 / 换库 / 换档案 / 换空间 / 撤权时提示重选，
 *   绝不静默改用下层人设。
 * - 只注入白名单内的口吻字段，且必须同时出现在有效授权的 toneFields 里；
 *   人设里的岗位、工具、写入规则、正文原文一律不进入注入结果。
 * - 解析成功后可锁定到「任务 + 作品 + 作品修订」；旧稿保留其版本标识，
 *   新选择才解析到新版本。发送前再次核验锁定与当前授权，失权不回显原文。
 * - 审核岗位等岗位权限信封原样返回，人设不新增工具、写入目标或原稿写权限。
 */

/* ------------------------------ 常量与类型 ------------------------------- */

export const PERSONA_PRIORITY_LAYERS = ['task', 'work', 'page', 'project', 'space'] as const
export type PersonaPriorityLayer = (typeof PERSONA_PRIORITY_LAYERS)[number]

export const PERSONA_LAYER_LABELS: Readonly<Record<PersonaPriorityLayer, string>> = Object.freeze({
  task: '任务指定',
  work: '作品',
  page: '页面',
  project: '项目',
  space: '空间',
})

/** 允许注入的唯一字段集合；其余字段（岗位、工具、写入规则、正文等）永远不读。 */
export const PERSONA_TONE_FIELDS = [
  'tone',
  'perspective',
  'addressStyle',
  'sentenceStyle',
  'vocabulary',
  'avoidPhrases',
  'examplePhrases',
] as const
export type PersonaToneField = (typeof PERSONA_TONE_FIELDS)[number]

const TONE_FIELD_LABELS: Readonly<Record<PersonaToneField, string>> = Object.freeze({
  tone: '语气',
  perspective: '视角',
  addressStyle: '称呼方式',
  sentenceStyle: '句式风格',
  vocabulary: '用词偏好',
  avoidPhrases: '避免用语',
  examplePhrases: '示例短语',
})

export const PERSONA_TONE_FIELD_MAX_LENGTH = 400
export const PERSONA_TONE_FIELD_MAX_ITEMS = 8

export type PersonaToneValue = string | readonly string[]
export type PersonaToneFields = Readonly<Partial<Record<PersonaToneField, PersonaToneValue>>>

export type PersonaBinding =
  | { readonly kind: 'neutral' }
  | {
      readonly kind: 'persona'
      readonly personaId: string
      readonly libraryId: string
      readonly archiveId: string
      readonly spaceId?: string | null
      /** 指定版本时固定解析该版本；缺省时解析当前最新已发布版本。 */
      readonly version?: string | null
    }

export type PersonaBindingSet = Readonly<Partial<Record<PersonaPriorityLayer, PersonaBinding | null | undefined>>>

export interface PersonaScope {
  readonly spaceId: string
  /** 档案（正式 / 演示等），与库、人设 ID 一起构成稳定身份。 */
  readonly archiveId: string
  readonly libraryId: string
}

export type PersonaVersionStatus = 'published' | 'draft' | 'retracted'
export type PersonaDocumentKind = 'persona' | 'persona-template' | 'other'

export interface PersonaVersionRecord {
  readonly personaId: string
  readonly version: string
  /** 同一个人设在同库内按 revision 最大且已发布的版本作为当前版本。 */
  readonly revision: number
  readonly spaceId: string
  readonly archiveId: string
  readonly libraryId: string
  readonly title: string
  readonly kind: PersonaDocumentKind
  readonly status: PersonaVersionStatus
  /** 口吻候选字段；仅 PERSONA_TONE_FIELDS 且被授权时才可能注入。 */
  readonly tone?: Readonly<Record<string, unknown>>
  /** 合成原文（测试用）；任何返回值都不复制它。 */
  readonly body?: string
  /** 岗位、工具、写入规则等非口吻内容；永远不注入。 */
  readonly metadata?: Readonly<Record<string, unknown>>
}

export type PersonaGrantStatus = 'active' | 'revoked' | 'expired'

export interface PersonaGrant {
  readonly grantId: string
  readonly personaId: string
  readonly spaceId: string
  readonly archiveId: string
  readonly libraryId: string
  readonly status: PersonaGrantStatus
  /** 获授权可注入的口吻字段。 */
  readonly toneFields: readonly PersonaToneField[]
  /** 可选：仅对这些版本生效；缺省或空数组表示该人设的全部版本。 */
  readonly versions?: readonly string[]
}

export interface PersonaCatalog {
  readonly entries: readonly PersonaVersionRecord[]
  readonly grants: readonly PersonaGrant[]
}

export type PersonaDenialReason =
  | 'invalid-selection'
  | 'catalog-unavailable'
  | 'library-changed'
  | 'archive-mismatch'
  | 'space-mismatch'
  | 'missing'
  | 'not-persona'
  | 'version-missing'
  | 'inactive'
  | 'revoked'
  | 'expired'
  | 'unauthorized'
  | 'no-authorized-tone'
  | 'version-conflict'

const DENIAL_TEXT: Readonly<Record<PersonaDenialReason, string>> = Object.freeze({
  'invalid-selection': '人设设置缺少稳定的空间 / 档案 / 库 / 人设 ID，无法核实',
  'catalog-unavailable': '当前无法读取人设目录，无法核实所选人设',
  'library-changed': '所选人设来自另一个知识库（已换库），不会自动沿用',
  'archive-mismatch': '所选人设属于另一个档案，不会带入当前档案',
  'space-mismatch': '所选人设属于另一个空间，不会带入当前空间',
  missing: '所选人设已不存在或已移动',
  'not-persona': '所选文档不是正式人设（可能是模板或其他资料）',
  'version-missing': '所选人设的指定版本已不存在',
  inactive: '所选人设版本尚未发布或已停用',
  revoked: '所选人设的访问授权已撤销',
  expired: '所选人设的访问授权已到期',
  unauthorized: '当前没有使用该人设的授权',
  'no-authorized-tone': '该人设没有可注入的授权口吻字段',
  'version-conflict': '已锁定的人设版本与当前库内内容不一致',
})

export interface PersonaSourceDisplay {
  readonly layer: PersonaPriorityLayer
  readonly layerLabel: string
  readonly spaceId: string
  readonly archiveId: string
  readonly libraryId: string
  readonly personaId: string
  readonly version: string
  readonly title: string
}

export interface PersonaToneInjection {
  readonly kind: 'tone-only'
  readonly source: PersonaSourceDisplay
  readonly fields: PersonaToneFields
  readonly injectedFields: readonly PersonaToneField[]
  readonly promptBlock: string
  readonly affectsRole: false
  readonly grantsTools: readonly string[]
  readonly grantsWrite: false
}

export interface PersonaResolution {
  readonly status: 'ok' | 'neutral' | 'needs-reselect'
  readonly canInject: boolean
  readonly sourceLayer: PersonaPriorityLayer | null
  readonly explicitNeutral: boolean
  readonly reason: PersonaDenialReason | null
  readonly message: string
  readonly display: PersonaSourceDisplay | null
  readonly injection: PersonaToneInjection | null
  readonly grantIds: readonly string[]
}

export interface PersonaTarget {
  readonly taskId: string
  readonly workId: string
  readonly workRevision: number
}

export interface PersonaLock {
  readonly lockId: string
  readonly kind: 'tone-only'
  readonly target: PersonaTarget
  readonly source: PersonaSourceDisplay
  readonly fields: PersonaToneFields
  readonly injectedFields: readonly PersonaToneField[]
  readonly grantIds: readonly string[]
  readonly lockedAt: string
  readonly promptBlock: string
}

export type PersonaLockDenialReason = 'target-changed' | PersonaDenialReason

export interface PersonaLockVerification {
  readonly ok: boolean
  readonly canInject: boolean
  readonly reason: 'ok' | PersonaLockDenialReason
  readonly message: string
  readonly injection: PersonaToneInjection | null
  /** 任何拒绝都不携带人设标题、口吻值或原文。 */
  readonly redacted: boolean
}

export interface RolePermissionEnvelope {
  readonly roleId: string
  readonly canWriteOriginal: boolean
  readonly canProposeComments: boolean
  readonly tools: readonly string[]
  readonly writeTargets: readonly string[]
  readonly originalWriteRules: string
}

export interface PersonaSendComposition {
  readonly personaApplied: boolean
  readonly injection: PersonaToneInjection | null
  /** 与传入的岗位权限信封逐字段相同；人设既不授予也不收回岗位权限。 */
  readonly permissions: RolePermissionEnvelope
  readonly permissionDelta: {
    readonly toolsAdded: readonly string[]
    readonly writeTargetsAdded: readonly string[]
    readonly canWriteOriginalChanged: false
  }
  readonly overwriteOriginalAllowed: boolean
  readonly notes: readonly string[]
}

export type PersonaRouteOutcome = 'apply' | 'ignore-late' | 'reject-other-target'

export interface PersonaTargetRoute {
  readonly outcome: PersonaRouteOutcome
  readonly apply: boolean
  readonly message: string
}

/* -------------------------------- 小工具 -------------------------------- */

const EMPTY_STRINGS: readonly string[] = Object.freeze([])
const EMPTY_GRANTS: readonly string[] = Object.freeze([])

function cleanId(value: unknown, max = 160): string | null {
  if (typeof value !== 'string') return null
  const text = value.trim()
  if (!text || text.length > max || /[\u0000-\u001f\u007f]/.test(text)) return null
  return text
}

/** 单行化并限长，避免字段值伪造多行指令块。 */
function oneLine(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null
  const text = value
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!text) return null
  return text.length > max ? text.slice(0, max) : text
}

function isToneField(value: unknown): value is PersonaToneField {
  return typeof value === 'string' && (PERSONA_TONE_FIELDS as readonly string[]).includes(value)
}

function cleanToneValue(value: unknown): PersonaToneValue | null {
  if (typeof value === 'string') return oneLine(value, PERSONA_TONE_FIELD_MAX_LENGTH)
  if (!Array.isArray(value)) return null
  const items: string[] = []
  for (const raw of value) {
    const clean = oneLine(raw, PERSONA_TONE_FIELD_MAX_LENGTH)
    if (clean && !items.includes(clean)) items.push(clean)
    if (items.length >= PERSONA_TONE_FIELD_MAX_ITEMS) break
  }
  return items.length ? Object.freeze(items) : null
}

function extractTone(
  tone: unknown,
  granted: ReadonlySet<PersonaToneField>,
): { fields: PersonaToneFields; injectedFields: readonly PersonaToneField[] } {
  const fields: Partial<Record<PersonaToneField, PersonaToneValue>> = {}
  const injectedFields: PersonaToneField[] = []
  if (tone && typeof tone === 'object' && !Array.isArray(tone)) {
    const record = tone as Record<string, unknown>
    for (const field of PERSONA_TONE_FIELDS) {
      if (!granted.has(field)) continue
      const clean = cleanToneValue(record[field])
      if (clean === null) continue
      fields[field] = clean
      injectedFields.push(field)
    }
  }
  return { fields: Object.freeze(fields), injectedFields: Object.freeze(injectedFields) }
}

function cloneToneFields(fields: PersonaToneFields | null | undefined): PersonaToneFields {
  const copy: Partial<Record<PersonaToneField, PersonaToneValue>> = {}
  for (const field of PERSONA_TONE_FIELDS) {
    const value = fields?.[field]
    if (value === undefined) continue
    copy[field] = typeof value === 'string' ? value : Object.freeze([...value])
  }
  return Object.freeze(copy)
}

function sameToneFields(left: PersonaToneFields, right: PersonaToneFields): boolean {
  for (const field of PERSONA_TONE_FIELDS) {
    const a = left[field]
    const b = right[field]
    if (a === undefined || b === undefined) {
      if (a !== b) return false
      continue
    }
    if (typeof a === 'string' || typeof b === 'string') {
      if (a !== b) return false
      continue
    }
    if (a.length !== b.length) return false
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] !== b[i]) return false
    }
  }
  return true
}

function buildPromptBlock(source: PersonaSourceDisplay, fields: PersonaToneFields, injectedFields: readonly PersonaToneField[]): string {
  const inline = (value: unknown): string => String(value).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '')
  const lines = [
    '【人设口吻 · 仅限语气】',
    `来源：${inline(source.layerLabel)}｜档案：${inline(source.archiveId)}｜库：${inline(source.libraryId)}｜人设：${inline(source.title)}（${inline(source.personaId)}）｜版本：${inline(source.version)}`,
    '边界：以下字段只约束口吻、措辞与表达风格；不改变岗位、工具权限、原稿写入规则，不替代用户当前指令或已确认事实。',
  ]
  for (const field of injectedFields) {
    const value = fields[field]
    if (value === undefined) continue
    const text = typeof value === 'string' ? value : value.join('；')
    lines.push(`- ${TONE_FIELD_LABELS[field]}：${inline(text)}`)
  }
  return lines.join('\n')
}

function freezeDisplay(input: PersonaSourceDisplay): PersonaSourceDisplay {
  return Object.freeze({ ...input })
}

/** 发送前展示用的一行来源：层级、档案、库、人设 ID、版本。 */
export function personaSourceLine(display: PersonaSourceDisplay): string {
  return `来源：${display.layerLabel}｜档案：${display.archiveId}｜库：${display.libraryId}｜人设：${display.title}（${display.personaId}）｜版本：${display.version}`
}

/* ------------------------------ 目录与授权 ------------------------------ */

interface Identity {
  readonly spaceId: string
  readonly archiveId: string
  readonly libraryId: string
  readonly personaId: string
}

function matchingGrants(catalog: PersonaCatalog, identity: Identity): PersonaGrant[] {
  const grants = Array.isArray(catalog.grants) ? catalog.grants : []
  return grants.filter(
    (grant) =>
      !!grant &&
      grant.personaId === identity.personaId &&
      grant.spaceId === identity.spaceId &&
      grant.archiveId === identity.archiveId &&
      grant.libraryId === identity.libraryId,
  )
}

function grantCoversVersion(grant: PersonaGrant, version: string): boolean {
  if (grant.versions === undefined) return true
  if (!Array.isArray(grant.versions)) return false
  if (grant.versions.length === 0) return true
  return grant.versions.includes(version)
}

type GrantCheck =
  | { readonly ok: true; readonly grantIds: readonly string[]; readonly grantedFields: ReadonlySet<PersonaToneField> }
  | { readonly ok: false; readonly reason: PersonaDenialReason }

/** 任一撤权记录即整体拒绝；有效授权字段取并集，按版本范围过滤。 */
function checkGrants(grants: readonly PersonaGrant[], version: string): GrantCheck {
  if (grants.some((grant) => grant.status === 'revoked')) return { ok: false, reason: 'revoked' }
  const active = grants.filter((grant) => grant.status === 'active' && grantCoversVersion(grant, version))
  if (active.length === 0) {
    return { ok: false, reason: grants.some((grant) => grant.status === 'expired') ? 'expired' : 'unauthorized' }
  }
  const grantedFields = new Set<PersonaToneField>()
  for (const grant of active) {
    if (!Array.isArray(grant.toneFields)) continue
    for (const field of grant.toneFields) if (isToneField(field)) grantedFields.add(field)
  }
  return { ok: true, grantIds: Object.freeze(active.map((grant) => grant.grantId)), grantedFields }
}

/* ------------------------------- 层级解析 ------------------------------- */

function neutral(sourceLayer: PersonaPriorityLayer | null, explicitNeutral: boolean): PersonaResolution {
  return Object.freeze({
    status: 'neutral',
    canInject: false,
    sourceLayer,
    explicitNeutral,
    reason: null,
    message: explicitNeutral
      ? `已在「${PERSONA_LAYER_LABELS[sourceLayer as PersonaPriorityLayer]}」层明确选择不使用人设；不再向下查找，也不会自动挑选人设。`
      : '各层均未设置人设，按中性处理；不会自动挑选或推荐人设。',
    display: null,
    injection: null,
    grantIds: EMPTY_GRANTS,
  })
}

function denied(layer: PersonaPriorityLayer, reason: PersonaDenialReason): PersonaResolution {
  return Object.freeze({
    status: 'needs-reselect',
    canInject: false,
    sourceLayer: layer,
    explicitNeutral: false,
    reason,
    message: `「${PERSONA_LAYER_LABELS[layer]}」层指定的人设不可用：${DENIAL_TEXT[reason]}；请重新选择。不会自动改用下层人设。`,
    display: null,
    injection: null,
    grantIds: EMPTY_GRANTS,
  })
}

function resolveExplicit(
  layer: PersonaPriorityLayer,
  binding: Extract<PersonaBinding, { kind: 'persona' }>,
  scope: PersonaScope | null | undefined,
  catalog: PersonaCatalog | null | undefined,
): PersonaResolution {
  const scopeSpace = cleanId(scope?.spaceId)
  const scopeArchive = cleanId(scope?.archiveId)
  const scopeLibrary = cleanId(scope?.libraryId)
  if (!scopeSpace || !scopeArchive || !scopeLibrary) return denied(layer, 'invalid-selection')

  const personaId = cleanId(binding.personaId)
  const libraryId = cleanId(binding.libraryId)
  const archiveId = cleanId(binding.archiveId)
  if (!personaId || !libraryId || !archiveId) return denied(layer, 'invalid-selection')

  if (binding.spaceId !== undefined && binding.spaceId !== null) {
    const selectedSpace = cleanId(binding.spaceId)
    if (!selectedSpace) return denied(layer, 'invalid-selection')
    if (selectedSpace !== scopeSpace) return denied(layer, 'space-mismatch')
  }

  if (!catalog || !Array.isArray(catalog.entries)) return denied(layer, 'catalog-unavailable')
  // 先核对库与档案：绝不按标题在别的库里“找同名的人”。
  if (libraryId !== scopeLibrary) return denied(layer, 'library-changed')
  if (archiveId !== scopeArchive) return denied(layer, 'archive-mismatch')

  const entries = catalog.entries.filter(
    (entry) =>
      !!entry &&
      entry.personaId === personaId &&
      entry.spaceId === scopeSpace &&
      entry.archiveId === scopeArchive &&
      entry.libraryId === scopeLibrary,
  )
  if (entries.length === 0) return denied(layer, 'missing')

  let pinnedVersion: string | null = null
  if (binding.version !== undefined && binding.version !== null && String(binding.version).trim() !== '') {
    pinnedVersion = cleanId(binding.version)
    if (!pinnedVersion) return denied(layer, 'invalid-selection')
  }

  let chosen: PersonaVersionRecord | undefined
  if (pinnedVersion) {
    chosen = entries.find((entry) => entry.version === pinnedVersion)
    if (!chosen) return denied(layer, 'version-missing')
  } else {
    const published = entries
      .filter((entry) => entry.status === 'published')
      .slice()
      .sort((a, b) => revisionOf(b) - revisionOf(a))
    chosen = published[0]
    if (!chosen) return denied(layer, 'inactive')
  }
  if (chosen.kind !== 'persona') return denied(layer, 'not-persona')
  if (chosen.status !== 'published') return denied(layer, 'inactive')

  const identity: Identity = { spaceId: scopeSpace, archiveId: scopeArchive, libraryId: scopeLibrary, personaId }
  const grantCheck = checkGrants(matchingGrants(catalog, identity), chosen.version)
  if (!grantCheck.ok) return denied(layer, grantCheck.reason)

  const { fields, injectedFields } = extractTone(chosen.tone, grantCheck.grantedFields)
  if (injectedFields.length === 0) return denied(layer, 'no-authorized-tone')

  const display = freezeDisplay({
    layer,
    layerLabel: PERSONA_LAYER_LABELS[layer],
    spaceId: scopeSpace,
    archiveId: scopeArchive,
    libraryId: scopeLibrary,
    personaId,
    version: chosen.version,
    title: oneLine(chosen.title, 120) ?? personaId,
  })
  const promptBlock = buildPromptBlock(display, fields, injectedFields)
  const injection: PersonaToneInjection = Object.freeze({
    kind: 'tone-only',
    source: display,
    fields,
    injectedFields,
    promptBlock,
    affectsRole: false,
    grantsTools: EMPTY_STRINGS,
    grantsWrite: false,
  })
  return Object.freeze({
    status: 'ok',
    canInject: true,
    sourceLayer: layer,
    explicitNeutral: false,
    reason: null,
    message: '',
    display,
    injection,
    grantIds: grantCheck.grantIds,
  })
}

function revisionOf(entry: PersonaVersionRecord): number {
  return typeof entry.revision === 'number' && Number.isFinite(entry.revision) ? entry.revision : 0
}

export interface ResolvePersonaInput {
  readonly bindings: PersonaBindingSet | null | undefined
  readonly scope: PersonaScope | null | undefined
  readonly catalog: PersonaCatalog | null | undefined
}

/**
 * 逐级解析人设。第一个明确设置决定结果：
 * - 明确中性：status=neutral，sourceLayer 指向该层；
 * - 明确人设：status=ok 或 needs-reselect（失效/换库/撤权等），绝不落到下层；
 * - 全部未设置：status=neutral，sourceLayer=null，explicitNeutral=false。
 */
export function resolvePersona(input: ResolvePersonaInput): PersonaResolution {
  const bindings = input?.bindings ?? {}
  for (const layer of PERSONA_PRIORITY_LAYERS) {
    const binding = bindings[layer]
    if (binding === undefined || binding === null) continue
    if (binding.kind === 'neutral') return neutral(layer, true)
    if (binding.kind === 'persona') return resolveExplicit(layer, binding, input?.scope, input?.catalog)
    return denied(layer, 'invalid-selection')
  }
  return neutral(null, false)
}

/* ------------------------------ 锁定与复核 ------------------------------ */

function normalizeTarget(target: PersonaTarget | null | undefined): PersonaTarget | null {
  const taskId = cleanId(target?.taskId)
  const workId = cleanId(target?.workId)
  const workRevision = target?.workRevision
  if (!taskId || !workId) return null
  if (typeof workRevision !== 'number' || !Number.isInteger(workRevision) || workRevision < 0) return null
  return Object.freeze({ taskId, workId, workRevision })
}

export interface LockPersonaInput {
  readonly resolution: PersonaResolution | null | undefined
  readonly target: PersonaTarget | null | undefined
  readonly lockedAt?: string
}

/**
 * 把一次成功解析冻结为不可变锁：绑定任务、作品、作品修订、来源版本与口吻字段。
 * 非 ok 结果、无效目标或缺少授权记录时不产生锁（返回 null）。
 */
export function lockPersona(input: LockPersonaInput): PersonaLock | null {
  const resolution = input?.resolution
  const target = normalizeTarget(input?.target)
  if (!resolution || resolution.status !== 'ok' || !resolution.canInject || !resolution.injection || !target) return null
  if (!Array.isArray(resolution.grantIds) || resolution.grantIds.length === 0) return null
  const injection = resolution.injection
  const source = freezeDisplay(injection.source)
  const fields = cloneToneFields(injection.fields)
  const injectedFields = Object.freeze([...injection.injectedFields])
  const grantIds = Object.freeze([...resolution.grantIds])
  const lockedAt = oneLine(input?.lockedAt, 40) ?? ''
  const lockId = [
    target.taskId,
    target.workId,
    String(target.workRevision),
    source.spaceId,
    source.archiveId,
    source.libraryId,
    source.personaId,
    source.version,
    grantIds.join('+'),
  ].join(':')
  return Object.freeze({
    lockId,
    kind: 'tone-only',
    target,
    source,
    fields,
    injectedFields,
    grantIds,
    lockedAt,
    promptBlock: buildPromptBlock(source, fields, injectedFields),
  })
}

/** 旧稿展示的版本标识（例如「创始人 · v1」）；不重新解析、不随新版变化。 */
export function personaLockVersionTag(lock: PersonaLock): string {
  return `${lock.source.title} · ${lock.source.version}`
}

function verifyDenied(reason: PersonaLockDenialReason, message: string): PersonaLockVerification {
  return Object.freeze({
    ok: false,
    canInject: false,
    reason,
    message,
    injection: null,
    redacted: true,
  })
}

function lockDenialMessage(reason: PersonaLockDenialReason): string {
  if (reason === 'target-changed') {
    return '人设锁定对应的任务或作品修订已变化，旧结果不会应用到当前修订；请重新选择。'
  }
  return `已锁定的人设不可用：${DENIAL_TEXT[reason]}；已停止注入并隐藏原内容，请重新选择。`
}

export interface VerifyPersonaLockInput {
  readonly lock: PersonaLock | null | undefined
  readonly target: PersonaTarget | null | undefined
  readonly scope: PersonaScope | null | undefined
  readonly catalog: PersonaCatalog | null | undefined
}

/**
 * 发送前复核旧稿/任务锁：目标（任务、作品、修订）必须一致；库、档案、空间必须一致；
 * 锁定版本仍在、仍是正式已发布人设；授权未撤销/到期，锁定字段仍被授权且内容未变。
 * 任何拒绝都不返回人设标题、口吻值或原文（redacted=true, injection=null）。
 */
export function verifyPersonaLock(input: VerifyPersonaLockInput): PersonaLockVerification {
  const lock = input?.lock
  if (!lock || !lock.source || !Array.isArray(lock.injectedFields)
    || !Array.isArray(lock.grantIds) || lock.grantIds.some((id) => typeof id !== 'string')) {
    return verifyDenied('invalid-selection', lockDenialMessage('invalid-selection'))
  }
  const target = normalizeTarget(input?.target)
  if (
    !target ||
    !lock.target ||
    lock.target.taskId !== target.taskId ||
    lock.target.workId !== target.workId ||
    lock.target.workRevision !== target.workRevision
  ) {
    return verifyDenied('target-changed', lockDenialMessage('target-changed'))
  }
  const scopeSpace = cleanId(input?.scope?.spaceId)
  const scopeArchive = cleanId(input?.scope?.archiveId)
  const scopeLibrary = cleanId(input?.scope?.libraryId)
  if (!scopeSpace || !scopeArchive || !scopeLibrary) {
    return verifyDenied('invalid-selection', lockDenialMessage('invalid-selection'))
  }
  if (scopeSpace !== lock.source.spaceId) return verifyDenied('space-mismatch', lockDenialMessage('space-mismatch'))
  if (scopeLibrary !== lock.source.libraryId) return verifyDenied('library-changed', lockDenialMessage('library-changed'))
  if (scopeArchive !== lock.source.archiveId) return verifyDenied('archive-mismatch', lockDenialMessage('archive-mismatch'))

  const catalog = input?.catalog
  if (!catalog || !Array.isArray(catalog.entries)) {
    return verifyDenied('catalog-unavailable', lockDenialMessage('catalog-unavailable'))
  }
  const identity: Identity = {
    spaceId: scopeSpace,
    archiveId: scopeArchive,
    libraryId: scopeLibrary,
    personaId: lock.source.personaId,
  }
  const entries = catalog.entries.filter(
    (entry) =>
      !!entry &&
      entry.personaId === identity.personaId &&
      entry.spaceId === identity.spaceId &&
      entry.archiveId === identity.archiveId &&
      entry.libraryId === identity.libraryId &&
      entry.version === lock.source.version,
  )
  const entry = entries.find((candidate) => candidate.kind === 'persona') ?? entries[0]
  if (!entry) return verifyDenied('version-missing', lockDenialMessage('version-missing'))
  if (entry.kind !== 'persona') return verifyDenied('not-persona', lockDenialMessage('not-persona'))
  if (entry.status !== 'published') return verifyDenied('inactive', lockDenialMessage('inactive'))

  const grants = matchingGrants(catalog, identity)
  if (grants.some((grant) => grant.status === 'revoked')) return verifyDenied('revoked', lockDenialMessage('revoked'))
  const lockGrants = lock.grantIds
    .map((grantId) => grants.find((grant) => grant.grantId === grantId && grant.status === 'active' && grantCoversVersion(grant, entry.version)))
  if (lockGrants.some((grant) => !grant)) {
    const reason: PersonaDenialReason = grants.some((grant) => grant.status === 'expired') ? 'expired' : 'unauthorized'
    return verifyDenied(reason, lockDenialMessage(reason))
  }
  const stillGranted = new Set<PersonaToneField>()
  for (const grant of lockGrants) {
    if (!grant || !Array.isArray(grant.toneFields)) continue
    for (const field of grant.toneFields) if (isToneField(field)) stillGranted.add(field)
  }
  const lockedGranted = new Set<PersonaToneField>()
  for (const field of lock.injectedFields) {
    if (isToneField(field) && stillGranted.has(field)) lockedGranted.add(field)
  }
  if (lockedGranted.size !== lock.injectedFields.length || lockedGranted.size === 0) {
    return verifyDenied('unauthorized', lockDenialMessage('unauthorized'))
  }

  const fresh = extractTone(entry.tone, lockedGranted)
  const liveTitle = oneLine(entry.title, 120) ?? entry.personaId
  if (fresh.injectedFields.length !== lock.injectedFields.length || !sameToneFields(fresh.fields, lock.fields) || liveTitle !== lock.source.title) {
    return verifyDenied('version-conflict', lockDenialMessage('version-conflict'))
  }

  const source = freezeDisplay(lock.source)
  const injection: PersonaToneInjection = Object.freeze({
    kind: 'tone-only',
    source,
    fields: cloneToneFields(fresh.fields),
    injectedFields: Object.freeze([...fresh.injectedFields]),
    promptBlock: buildPromptBlock(source, fresh.fields, fresh.injectedFields),
    affectsRole: false,
    grantsTools: EMPTY_STRINGS,
    grantsWrite: false,
  })
  return Object.freeze({ ok: true, canInject: true, reason: 'ok', message: '', injection, redacted: false })
}

/* --------------------------- 岗位权限与结果路由 -------------------------- */

export interface ComposePersonaSendInput {
  readonly role: RolePermissionEnvelope
  /** 仅传入经 resolvePersona / verifyPersonaLock 核实的注入；null 表示不注入人设。 */
  readonly injection?: PersonaToneInjection | null
  /** 例如审核员要求“用创始人口吻直接覆盖原稿”：只记录请求，不扩大权限。 */
  readonly overwriteOriginalRequested?: boolean
}

/**
 * 合成“岗位权限信封 + 人设口吻”。岗位字段逐项原样返回；人设只可能附带口吻注入，
 * 不新增工具、写入目标，也不改变原稿写入规则。审核岗位即使选择创始人/主编口吻，
 * 仍只能按岗位规则提意见，不能写原稿。
 */
export function composePersonaSend(input: ComposePersonaSendInput): PersonaSendComposition {
  const role = input?.role
  const permissions: RolePermissionEnvelope = Object.freeze({
    roleId: typeof role?.roleId === 'string' ? role.roleId : '',
    canWriteOriginal: role?.canWriteOriginal === true,
    canProposeComments: role?.canProposeComments === true,
    tools: Object.freeze(Array.isArray(role?.tools) ? [...role.tools] : []),
    writeTargets: Object.freeze(Array.isArray(role?.writeTargets) ? [...role.writeTargets] : []),
    originalWriteRules: typeof role?.originalWriteRules === 'string' ? role.originalWriteRules : '',
  })
  const injection =
    input?.injection && input.injection.kind === 'tone-only' && input.injection.affectsRole === false ? input.injection : null
  const notes: string[] = []
  if (injection) notes.push('人设只注入已授权口吻字段；岗位、工具权限和原稿写入规则保持原样。')
  if (input?.overwriteOriginalRequested === true) {
    if (permissions.canWriteOriginal) {
      notes.push('当前岗位本身允许写入原稿；该权限来自岗位，不来自人设。')
    } else {
      notes.push('已请求以人设口吻直接覆盖原稿，但当前岗位没有原稿写入权限，该请求不生效；仅可按岗位规则提出意见。')
    }
  }
  return Object.freeze({
    personaApplied: injection !== null,
    injection,
    permissions,
    permissionDelta: Object.freeze({
      toolsAdded: EMPTY_STRINGS,
      writeTargetsAdded: EMPTY_STRINGS,
      canWriteOriginalChanged: false as const,
    }),
    overwriteOriginalAllowed: permissions.canWriteOriginal,
    notes: Object.freeze(notes),
  })
}

/**
 * 判断一份人设结果是否可应用到当前目标。
 * - 任务、作品、修订完全一致：apply；
 * - 同一任务同一作品但修订更旧：ignore-late（不覆盖当前修订，旧稿保留原版本标识）；
 * - 其他任务 / 其他作品 / 未来修订 / 无效目标：reject-other-target。
 */
export function routePersonaResult(current: PersonaTarget | null | undefined, incoming: PersonaTarget | null | undefined): PersonaTargetRoute {
  const now = normalizeTarget(current)
  const result = normalizeTarget(incoming)
  if (!now || !result) {
    return Object.freeze({ outcome: 'reject-other-target', apply: false, message: '人设结果或当前目标无效，已拒绝应用。' })
  }
  if (now.taskId === result.taskId && now.workId === result.workId && now.workRevision === result.workRevision) {
    return Object.freeze({ outcome: 'apply', apply: true, message: '' })
  }
  if (now.taskId === result.taskId && now.workId === result.workId && result.workRevision < now.workRevision) {
    return Object.freeze({
      outcome: 'ignore-late',
      apply: false,
      message: '收到旧修订的人设结果，已忽略；当前修订保持不变，旧稿仍保留其版本标识。',
    })
  }
  return Object.freeze({
    outcome: 'reject-other-target',
    apply: false,
    message: '人设结果属于其他任务、其他作品或未来修订，已拒绝应用到当前目标。',
  })
}
