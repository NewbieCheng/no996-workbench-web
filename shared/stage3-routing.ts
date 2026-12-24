/**
 * Stage 3 routing core: professional-preset reuse mapping plus explicit,
 * evidence-backed role-instance -> official member identity bindings.
 *
 * This module is pure TypeScript with no UI, Node or runtime dependencies. It
 * is imported by the business service, the preset generator and the client
 * (future integration), so every exported shape is part of a stable contract:
 *
 * - A role *definition* (template + role id) is not a person and not a member.
 *   A role *instance* is identified by `spaceId + organizationId + templateId +
 *   roleId` (see `stage3RoleInstanceId`); `workstation` is only a seat index.
 * - A binding links one role instance in one space/root/organization to one
 *   official member id (or the root session itself for the lead role). It is
 *   never inferred from display names, presets, list order, task titles,
 *   workstations or preview state.
 * - A binding without trusted evidence (official dispatch receipt or explicit
 *   owner authorization) is never written and resolves as unbound.
 * - Bindings are scoped by space, root, root generation and organization
 *   instance. Late packets from an old root generation, duplicate/ambiguous
 *   bindings, cross-root/cross-space records, disabled/revoked records and
 *   stale members all fail closed and never produce a memberId.
 *
 * The 29 legacy preset ids remain the active official presets for backward
 * compatibility. `STAGE3_ROLE_PROFESSIONAL_MAPPINGS` records how the same 29
 * role positions reuse three verified-by-contract professional capabilities
 * while keeping per-template delegation boundaries and leaving analysis roles
 * on hold until their tool/data permissions are checked.
 */
import {
  STAGE3_PRESET_ENTRIES,
  STAGE3_PRESET_ID_PATTERN,
  STAGE3_WORKSTATION_COUNT,
  getStage3Template,
  type Stage3PresetEntry,
  type Stage3Role,
  type Stage3TeamTemplate,
} from './stage3-contract.ts'

/* -------------------------------------------------------------------------- */
/* Constants and primitive types                                              */
/* -------------------------------------------------------------------------- */

export const STAGE3_ROUTING_STATE_VERSION = 1 as const

export const STAGE3_ROUTING_LIMITS = {
  identifier: 160,
  roleInstanceId: 320,
  evidenceId: 320,
  timestamp: 64,
  bindings: 2000,
  detail: 500,
} as const

export const STAGE3_BINDING_STATUSES = [
  'bound',
  'unbound',
  'ambiguous',
  'duplicate',
  'stale',
  'scope-mismatch',
  'disabled',
  'conflict',
  'missing-member',
  'invalid',
] as const
export type Stage3BindingStatus = (typeof STAGE3_BINDING_STATUSES)[number]

export const STAGE3_BINDING_REASONS = [
  'BOUND',
  'NO_BINDING',
  'NO_EVIDENCE',
  'UNTRUSTED_EVIDENCE',
  'EVIDENCE_MISMATCH',
  'PREVIEW_ONLY',
  'ORGANIZATION_NOT_ADOPTED',
  'ORGANIZATION_MISMATCH',
  'TEMPLATE_UNKNOWN',
  'TEMPLATE_MISMATCH',
  'ROLE_UNKNOWN',
  'INVALID_ROLE_INSTANCE',
  'SPACE_MISMATCH',
  'ROOT_CHANGED',
  'ROOT_MISMATCH',
  'GENERATION_STALE',
  'PACKET_STALE',
  'BINDING_DISABLED',
  'BINDING_REVOKED',
  'DUPLICATE_BINDING',
  'MULTIPLE_ROLE_MEMBERS',
  'DUPLICATE_OBSERVED_MEMBER',
  'MEMBER_ROLE_CONFLICT',
  'MEMBER_NOT_VISIBLE',
  'MEMBER_NOT_IN_TREE',
  'MEMBER_DISABLED',
  'SESSION_ENDED',
  'SESSION_NOT_CONTINUABLE',
  'PRESET_NOT_ALLOWED',
  'PRESET_MISMATCH',
  'PRESET_UNVERIFIED',
  'ROLE_CONFLICT',
  'WORKSTATION_MISMATCH',
  'WORKSTATION_CONFLICT',
  'LEAD_MUST_BIND_ROOT',
  'MEMBER_IS_ROOT',
  'TASK_OWNER_NOT_BOUND',
] as const
export type Stage3BindingReason = (typeof STAGE3_BINDING_REASONS)[number]

export const STAGE3_BINDING_RECORD_STATUSES = ['active', 'disabled', 'revoked', 'superseded'] as const
export type Stage3BindingRecordStatus = (typeof STAGE3_BINDING_RECORD_STATUSES)[number]

export const STAGE3_BINDING_EVIDENCE_KINDS = ['dispatch-receipt', 'authorization-binding'] as const
export type Stage3BindingEvidenceKind = (typeof STAGE3_BINDING_EVIDENCE_KINDS)[number]

export const STAGE3_BINDING_MUTATION_ERRORS = [
  'INVALID_INPUT',
  'INVALID_TIMESTAMP',
  'SPACE_MISMATCH',
  'NO_ACTIVE_ROOT',
  'NO_ADOPTED_ORGANIZATION',
  'ORGANIZATION_MISMATCH',
  'ROLE_NOT_FOUND',
  'PRESET_NOT_ALLOWED',
  'MISSING_EVIDENCE',
  'INVALID_EVIDENCE',
  'EVIDENCE_MISMATCH',
  'ALREADY_BOUND',
  'MEMBER_ROLE_CONFLICT',
  'WORKSTATION_CONFLICT',
  'LEAD_MUST_BIND_ROOT',
  'MEMBER_MUST_BE_CHILD',
  'BINDING_NOT_FOUND',
] as const
export type Stage3BindingMutationErrorCode = (typeof STAGE3_BINDING_MUTATION_ERRORS)[number]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length <= STAGE3_ROUTING_LIMITS.timestamp && !Number.isNaN(Date.parse(value))
}

function hasOnlyKeys(record: Record<string, unknown>, allowed: readonly string[]): string[] {
  const allowedSet = new Set(allowed)
  return Object.keys(record).filter((key) => !allowedSet.has(key))
}

function encodePart(value: string): string {
  return encodeURIComponent(value)
}

function fnv1aHex(value: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return hash.toString(16).padStart(8, '0')
}

/* -------------------------------------------------------------------------- */
/* 29 roles -> reusable professional presets (machine-checkable mapping)      */
/* -------------------------------------------------------------------------- */

export const STAGE3_CAPABILITY_FAMILY_IDS = [
  'commander',
  'product-planning',
  'content-creation',
  'visual-design',
  'independent-review',
  'analysis',
] as const
export type Stage3CapabilityFamilyId = (typeof STAGE3_CAPABILITY_FAMILY_IDS)[number]

export const STAGE3_REUSE_DECISIONS = ['reuse', 'dedicated', 'hold'] as const
export type Stage3ReuseDecision = (typeof STAGE3_REUSE_DECISIONS)[number]

export const STAGE3_PERMISSION_PROFILES = [
  'lead-template-delegation',
  'member-no-delegation',
  'independent-review-readonly',
] as const
export type Stage3PermissionProfile = (typeof STAGE3_PERMISSION_PROFILES)[number]

export interface Stage3ProfessionalPresetDefinition {
  readonly id: string
  readonly name: string
  readonly capabilityFamily: Stage3CapabilityFamilyId
  /**
   * `static-verified`: the current contract gives every role mapped to this
   * preset the same generated plugin configuration (no extra tools granted).
   * `candidate-unverified`: tool/data permissions have not been verified yet;
   * roles mapped here keep their legacy preset id until verification.
   */
  readonly status: 'static-verified' | 'candidate-unverified'
  readonly sharing: 'shared' | 'dedicated' | 'pending'
  readonly permissionProfile: Stage3PermissionProfile
  readonly requiredCapabilities: readonly string[]
  readonly rationale: string
}

export interface Stage3RoleProfessionalMapping {
  readonly templateId: string
  readonly roleId: string
  readonly roleName: string
  readonly workstation: number
  readonly lead: boolean
  readonly reviewer: boolean
  /** Legacy official preset id currently emitted for backward compatibility. */
  readonly legacyPresetId: string
  readonly legacyStatus: 'active-compat-alias'
  readonly capabilityFamily: Stage3CapabilityFamilyId
  /** Planned reusable/dedicated preset id (`no996-pro-*` or retained legacy id). */
  readonly professionalPresetId: string
  readonly reuseDecision: Stage3ReuseDecision
  /** Preset id used for delegation after migration (hold keeps legacy id). */
  readonly effectivePresetId: string
  readonly permissionProfile: Stage3PermissionProfile
  /** For lead roles: target preset ids its allowed legacy roles map to. */
  readonly allowedTargetPresetIds: readonly string[]
  readonly methodHints: readonly string[]
  readonly reason: string
}

export interface Stage3ProfessionalMappingValidationError {
  readonly path: string
  readonly message: string
}

export interface Stage3ProfessionalMappingValidationResult {
  readonly ok: boolean
  readonly valid: boolean
  readonly errors: readonly Stage3ProfessionalMappingValidationError[]
  readonly legacyRoleCount: number
  readonly legacyPresetCount: number
  readonly targetPresetIds: readonly string[]
  readonly activeTargetPresetIds: readonly string[]
  readonly sharedTargetPresetIds: readonly string[]
}

export const STAGE3_PROFESSIONAL_PRESET_CATALOG: readonly Stage3ProfessionalPresetDefinition[] = Object.freeze([
  Object.freeze({
    id: 'no996-ecommerce-commander',
    name: '总指挥（电商上新公司专用）',
    capabilityFamily: 'commander',
    status: 'static-verified',
    sharing: 'dedicated',
    permissionProfile: 'lead-template-delegation',
    requiredCapabilities: ['text', 'official-subagent-dispatch'],
    rationale: '总指挥只允许派发电商上新模板的岗位；保留专用预设以固定 allowedAgentPresets，不与其它模板合并。',
  }),
  Object.freeze({
    id: 'no996-selfmedia-chief-editor',
    name: '内容主编（自媒体运营组专用）',
    capabilityFamily: 'commander',
    status: 'static-verified',
    sharing: 'dedicated',
    permissionProfile: 'lead-template-delegation',
    requiredCapabilities: ['text', 'official-subagent-dispatch'],
    rationale: '自媒体运营组只有 3 个可委派岗位；保留专用预设，避免合并后扩大委派范围。',
  }),
  Object.freeze({
    id: 'no996-audience-strategy-lead',
    name: '策略负责人（人群洞察与投放策划组专用）',
    capabilityFamily: 'commander',
    status: 'static-verified',
    sharing: 'dedicated',
    permissionProfile: 'lead-template-delegation',
    requiredCapabilities: ['text', 'official-subagent-dispatch'],
    rationale: '策略负责人只委派本组 4 个岗位；保留专用预设，不把其它模板的委派边界并入。',
  }),
  Object.freeze({
    id: 'no996-brand-commander',
    name: '总指挥（品牌整案交付组专用）',
    capabilityFamily: 'commander',
    status: 'static-verified',
    sharing: 'dedicated',
    permissionProfile: 'lead-template-delegation',
    requiredCapabilities: ['text', 'official-subagent-dispatch'],
    rationale: '品牌整案交付组的委派含独立审核岗位；保留专用预设与原有 allowedAgentPresets。',
  }),
  Object.freeze({
    id: 'no996-review-ops-lead',
    name: '运营负责人（社媒内容复盘组专用）',
    capabilityFamily: 'commander',
    status: 'static-verified',
    sharing: 'dedicated',
    permissionProfile: 'lead-template-delegation',
    requiredCapabilities: ['text', 'official-subagent-dispatch'],
    rationale: '复盘组委派包含两个待核对工具权限的分析岗位；保留专用预设，不将分析能力并给其它负责人。',
  }),
  Object.freeze({
    id: 'no996-pro-product-planning',
    name: '产品策划（专业预设）',
    capabilityFamily: 'product-planning',
    status: 'static-verified',
    sharing: 'shared',
    permissionProfile: 'member-no-delegation',
    requiredCapabilities: ['text', 'authorized-product-material-read'],
    rationale: '电商与人群洞察的 5 个策划岗位都只做定位/研究/证据整理，无 subagent 权限；通过业务模式与 Skill 区分方法。',
  }),
  Object.freeze({
    id: 'no996-pro-content-creation',
    name: '内容创作（专业预设）',
    capabilityFamily: 'content-creation',
    status: 'static-verified',
    sharing: 'shared',
    permissionProfile: 'member-no-delegation',
    requiredCapabilities: ['text'],
    rationale: '文案、标题、脚本、图文与社交内容共享同一内容创作能力，权限配置一致，均无委派权；页面用不同 Skill 分流。',
  }),
  Object.freeze({
    id: 'no996-pro-visual-design',
    name: '视觉设计（专业预设）',
    capabilityFamily: 'visual-design',
    status: 'static-verified',
    sharing: 'shared',
    permissionProfile: 'member-no-delegation',
    requiredCapabilities: ['text', 'image-generation-requires-space-authorization'],
    rationale: '视觉统筹/摄影/海报/主视觉共享视觉能力，权限配置一致；图片工具仍须当前空间另行授权，无回执不得写成生图完成。',
  }),
  Object.freeze({
    id: 'no996-brand-independent-reviewer',
    name: '独立审核岗（品牌整案交付组专用）',
    capabilityFamily: 'independent-review',
    status: 'static-verified',
    sharing: 'dedicated',
    permissionProfile: 'independent-review-readonly',
    requiredCapabilities: ['text', 'read-only-review'],
    rationale: '独立审核必须与作者隔离且不得自审；只此一岗使用，保留专用预设与只读审核边界。',
  }),
  Object.freeze({
    id: 'no996-pro-analysis',
    name: '运营分析候选（待核对工具权限）',
    capabilityFamily: 'analysis',
    status: 'candidate-unverified',
    sharing: 'pending',
    permissionProfile: 'member-no-delegation',
    requiredCapabilities: ['text', 'analytics-data-tools-unverified'],
    rationale: '数据分析岗与用户反馈岗所需数据工具/范围尚未核对；未验证前不启用、不合并，继续保留各自旧预设 ID。',
  }),
])

interface Stage3RoleMappingSpec {
  readonly templateId: string
  readonly roleId: string
  readonly capabilityFamily: Stage3CapabilityFamilyId
  readonly professionalPresetId: string
  readonly reuseDecision: Stage3ReuseDecision
  readonly methodHints: readonly string[]
  readonly reason: string
}

const ROLE_MAPPING_SPECS: readonly Stage3RoleMappingSpec[] = [
  // ecommerce-launch (7)
  {
    templateId: 'ecommerce-launch',
    roleId: 'commander',
    capabilityFamily: 'commander',
    professionalPresetId: 'no996-ecommerce-commander',
    reuseDecision: 'dedicated',
    methodHints: ['上新拆解和汇总'],
    reason: '仅本组委派，保留 dedicated 总指挥预设。',
  },
  {
    templateId: 'ecommerce-launch',
    roleId: 'product-planning',
    capabilityFamily: 'product-planning',
    professionalPresetId: 'no996-pro-product-planning',
    reuseDecision: 'reuse',
    methodHints: ['产品中心', '定位'],
    reason: '复用产品策划专业预设，方法经业务模式/Skill 选择。',
  },
  {
    templateId: 'ecommerce-launch',
    roleId: 'visual-direction',
    capabilityFamily: 'visual-design',
    professionalPresetId: 'no996-pro-visual-design',
    reuseDecision: 'reuse',
    methodHints: ['统一视觉方案'],
    reason: '复用视觉设计专业预设；不自动获得委派权。',
  },
  {
    templateId: 'ecommerce-launch',
    roleId: 'copywriting',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['卖点提炼', '营销文案'],
    reason: '复用内容创作专业预设。',
  },
  {
    templateId: 'ecommerce-launch',
    roleId: 'detail-layout',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['详情分屏结构', '图片另走视觉'],
    reason: '复用内容创作专业预设，图片任务另走视觉能力。',
  },
  {
    templateId: 'ecommerce-launch',
    roleId: 'product-photography',
    capabilityFamily: 'visual-design',
    professionalPresetId: 'no996-pro-visual-design',
    reuseDecision: 'reuse',
    methodHints: ['产品细节图'],
    reason: '复用视觉设计专业预设；图像工具须空间授权。',
  },
  {
    templateId: 'ecommerce-launch',
    roleId: 'poster-design',
    capabilityFamily: 'visual-design',
    professionalPresetId: 'no996-pro-visual-design',
    reuseDecision: 'reuse',
    methodHints: ['模板海报', '复刻'],
    reason: '复用视觉设计专业预设；无图不得虚构复刻。',
  },
  // selfmedia-ops (4)
  {
    templateId: 'selfmedia-ops',
    roleId: 'chief-editor',
    capabilityFamily: 'commander',
    professionalPresetId: 'no996-selfmedia-chief-editor',
    reuseDecision: 'dedicated',
    methodHints: ['内容选题与审稿分配'],
    reason: '仅本组委派，保留 dedicated 负责人预设。',
  },
  {
    templateId: 'selfmedia-ops',
    roleId: 'topic-title',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['标题候选'],
    reason: '复用内容创作专业预设，标题走独立 Skill。',
  },
  {
    templateId: 'selfmedia-ops',
    roleId: 'article-editor',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['小红书、公众号图文'],
    reason: '复用内容创作专业预设。',
  },
  {
    templateId: 'selfmedia-ops',
    roleId: 'shortvideo-script',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['脚本、分镜'],
    reason: '复用内容创作专业预设，仅出文字脚本。',
  },
  // audience-insight (5)
  {
    templateId: 'audience-insight',
    roleId: 'strategy-lead',
    capabilityFamily: 'commander',
    professionalPresetId: 'no996-audience-strategy-lead',
    reuseDecision: 'dedicated',
    methodHints: ['策略拆解和验收'],
    reason: '仅本组委派，保留 dedicated 负责人预设。',
  },
  {
    templateId: 'audience-insight',
    roleId: 'audience-research',
    capabilityFamily: 'product-planning',
    professionalPresetId: 'no996-pro-product-planning',
    reuseDecision: 'reuse',
    methodHints: ['受众研究'],
    reason: '复用产品策划专业预设，受众研究走业务模式。',
  },
  {
    templateId: 'audience-insight',
    roleId: 'product-research',
    capabilityFamily: 'product-planning',
    professionalPresetId: 'no996-pro-product-planning',
    reuseDecision: 'reuse',
    methodHints: ['产品证据与定位'],
    reason: '复用产品策划专业预设。',
  },
  {
    templateId: 'audience-insight',
    roleId: 'channel-planning',
    capabilityFamily: 'product-planning',
    professionalPresetId: 'no996-pro-product-planning',
    reuseDecision: 'reuse',
    methodHints: ['渠道方案，不执行投放'],
    reason: '复用产品策划专业预设；不执行投放。',
  },
  {
    templateId: 'audience-insight',
    roleId: 'creative-validation',
    capabilityFamily: 'product-planning',
    professionalPresetId: 'no996-pro-product-planning',
    reuseDecision: 'reuse',
    methodHints: ['创意假设验证，非独立审批'],
    reason: '复用产品策划专业预设；不替代独立审核。',
  },
  // brand-delivery (7)
  {
    templateId: 'brand-delivery',
    roleId: 'commander',
    capabilityFamily: 'commander',
    professionalPresetId: 'no996-brand-commander',
    reuseDecision: 'dedicated',
    methodHints: ['交付编排和汇总'],
    reason: '仅本组委派且包含独立审核岗，保留 dedicated 总指挥预设。',
  },
  {
    templateId: 'brand-delivery',
    roleId: 'content-supervisor',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['内容策略和审稿，无额外委派权'],
    reason: '复用内容创作专业预设，无额外委派权。',
  },
  {
    templateId: 'brand-delivery',
    roleId: 'design-supervisor',
    capabilityFamily: 'visual-design',
    professionalPresetId: 'no996-pro-visual-design',
    reuseDecision: 'reuse',
    methodHints: ['设计规范与复核'],
    reason: '复用视觉设计专业预设，无额外委派权。',
  },
  {
    templateId: 'brand-delivery',
    roleId: 'copywriter',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['文案改写'],
    reason: '复用内容创作专业预设；双成员实验使用旧 ID，旧 ID 仍可读。',
  },
  {
    templateId: 'brand-delivery',
    roleId: 'detail-page',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['详情结构与整合'],
    reason: '复用内容创作专业预设。',
  },
  {
    templateId: 'brand-delivery',
    roleId: 'key-visual',
    capabilityFamily: 'visual-design',
    professionalPresetId: 'no996-pro-visual-design',
    reuseDecision: 'reuse',
    methodHints: ['主视觉和海报'],
    reason: '复用视觉设计专业预设；图像工具须空间授权。',
  },
  {
    templateId: 'brand-delivery',
    roleId: 'independent-reviewer',
    capabilityFamily: 'independent-review',
    professionalPresetId: 'no996-brand-independent-reviewer',
    reuseDecision: 'dedicated',
    methodHints: ['审核退回，不得自审'],
    reason: '独立审核必须与作者隔离，保留专用预设与只读边界。',
  },
  // content-review (6)
  {
    templateId: 'content-review',
    roleId: 'ops-lead',
    capabilityFamily: 'commander',
    professionalPresetId: 'no996-review-ops-lead',
    reuseDecision: 'dedicated',
    methodHints: ['复盘编排与汇总'],
    reason: '仅本组委派，保留 dedicated 负责人预设。',
  },
  {
    templateId: 'content-review',
    roleId: 'data-analyst',
    capabilityFamily: 'analysis',
    professionalPresetId: 'no996-pro-analysis',
    reuseDecision: 'hold',
    methodHints: ['核对数据工具权限'],
    reason: '数据工具与权限边界未核对；暂保留旧 ID no996-review-data-analyst，不合并、不启用候选预设。',
  },
  {
    templateId: 'content-review',
    roleId: 'user-feedback',
    capabilityFamily: 'analysis',
    professionalPresetId: 'no996-pro-analysis',
    reuseDecision: 'hold',
    methodHints: ['反馈归类与依据'],
    reason: '数据范围与权限边界未核对；暂保留旧 ID no996-review-user-feedback，不合并、不启用候选预设。',
  },
  {
    templateId: 'content-review',
    roleId: 'topic-editor',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['复盘转选题'],
    reason: '复用内容创作专业预设。',
  },
  {
    templateId: 'content-review',
    roleId: 'wechat-editor',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['公众号长文'],
    reason: '复用内容创作专业预设，公众号长文走独立 Skill。',
  },
  {
    templateId: 'content-review',
    roleId: 'moments-editor',
    capabilityFamily: 'content-creation',
    professionalPresetId: 'no996-pro-content-creation',
    reuseDecision: 'reuse',
    methodHints: ['朋友圈运营'],
    reason: '复用内容创作专业预设，朋友圈走独立 Skill。',
  },
]

function permissionProfileOf(role: Stage3Role): Stage3PermissionProfile {
  if (role.lead) return 'lead-template-delegation'
  if (role.reviewer) return 'independent-review-readonly'
  return 'member-no-delegation'
}

function mappingSpecByKey(): ReadonlyMap<string, Stage3RoleMappingSpec> {
  return new Map(ROLE_MAPPING_SPECS.map((spec) => [`${spec.templateId}:${spec.roleId}`, spec]))
}

function legacyEntryByPresetId(): ReadonlyMap<string, Stage3PresetEntry> {
  return new Map(STAGE3_PRESET_ENTRIES.map((entry) => [entry.presetId, entry]))
}

function buildRoleProfessionalMappings(): readonly Stage3RoleProfessionalMapping[] {
  const specs = mappingSpecByKey()
  const entries = legacyEntryByPresetId()
  const targetBySpecKey = new Map<string, string>()
  for (const spec of ROLE_MAPPING_SPECS) {
    const entry = STAGE3_PRESET_ENTRIES.find(
      (candidate) => candidate.templateId === spec.templateId && candidate.roleId === spec.roleId,
    )
    if (!entry) {
      throw new Error(`Stage 3 routing mapping references unknown role ${spec.templateId}/${spec.roleId}`)
    }
    const effective = spec.reuseDecision === 'hold' ? entry.presetId : spec.professionalPresetId
    targetBySpecKey.set(`${spec.templateId}:${spec.roleId}`, effective)
  }
  const rows: Stage3RoleProfessionalMapping[] = []
  for (const entry of STAGE3_PRESET_ENTRIES) {
    const template = getStage3Template(entry.templateId)
    if (!template) throw new Error(`Stage 3 routing mapping references unknown template ${entry.templateId}`)
    const role = template.roles.find((candidate) => candidate.id === entry.roleId)
    if (!role) throw new Error(`Stage 3 routing mapping references unknown role ${entry.templateId}/${entry.roleId}`)
    const spec = specs.get(`${entry.templateId}:${entry.roleId}`)
    if (!spec) throw new Error(`Stage 3 routing mapping is missing ${entry.templateId}/${entry.roleId}`)
    let allowedTargetPresetIds: readonly string[] = []
    if (role.lead) {
      const unique: string[] = []
      for (const legacy of entry.allowedAgentPresets) {
        const allowedEntry = entries.get(legacy)
        if (!allowedEntry) {
          throw new Error(`Stage 3 routing mapping: lead ${entry.presetId} allows unknown preset ${legacy}`)
        }
        const target = targetBySpecKey.get(`${allowedEntry.templateId}:${allowedEntry.roleId}`)
        if (!target) throw new Error(`Stage 3 routing mapping: no target for ${legacy}`)
        if (!unique.includes(target)) unique.push(target)
      }
      allowedTargetPresetIds = Object.freeze([...unique])
    }
    rows.push(
      Object.freeze({
        templateId: entry.templateId,
        roleId: entry.roleId,
        roleName: entry.roleName,
        workstation: entry.workstation,
        lead: role.lead,
        reviewer: role.reviewer,
        legacyPresetId: entry.presetId,
        legacyStatus: 'active-compat-alias',
        capabilityFamily: spec.capabilityFamily,
        professionalPresetId: spec.professionalPresetId,
        reuseDecision: spec.reuseDecision,
        effectivePresetId: spec.reuseDecision === 'hold' ? entry.presetId : spec.professionalPresetId,
        permissionProfile: permissionProfileOf(role),
        allowedTargetPresetIds,
        methodHints: Object.freeze([...spec.methodHints]),
        reason: spec.reason,
      }),
    )
  }
  return Object.freeze(rows)
}

export const STAGE3_ROLE_PROFESSIONAL_MAPPINGS: readonly Stage3RoleProfessionalMapping[] = buildRoleProfessionalMappings()

export function getStage3RoleProfessionalMapping(
  templateId: string,
  roleId: string,
): Stage3RoleProfessionalMapping | undefined {
  return STAGE3_ROLE_PROFESSIONAL_MAPPINGS.find(
    (row) => row.templateId === templateId && row.roleId === roleId,
  )
}

export function getStage3RoleProfessionalMappingByLegacyPresetId(
  legacyPresetId: string,
): Stage3RoleProfessionalMapping | undefined {
  return STAGE3_ROLE_PROFESSIONAL_MAPPINGS.find((row) => row.legacyPresetId === legacyPresetId)
}

export function getStage3ProfessionalPresetDefinition(
  presetId: string,
): Stage3ProfessionalPresetDefinition | undefined {
  return STAGE3_PROFESSIONAL_PRESET_CATALOG.find((definition) => definition.id === presetId)
}

/**
 * Preset ids accepted for a role instance during the transition: always the
 * legacy official preset id, plus the planned professional id only when the
 * target preset is active (reuse) and statically verified. Hold rows only ever
 * accept their legacy id.
 */
export function getStage3AcceptedPresetIds(templateId: string, roleId: string): readonly string[] {
  const row = getStage3RoleProfessionalMapping(templateId, roleId)
  if (!row) return []
  const accepted: string[] = [row.legacyPresetId]
  if (row.reuseDecision === 'reuse') {
    const definition = getStage3ProfessionalPresetDefinition(row.professionalPresetId)
    if (definition && definition.status === 'static-verified' && definition.id !== row.legacyPresetId) {
      accepted.push(definition.id)
    }
  }
  return accepted
}

export function validateStage3ProfessionalMapping(
  rows: readonly Stage3RoleProfessionalMapping[] = STAGE3_ROLE_PROFESSIONAL_MAPPINGS,
  catalog: readonly Stage3ProfessionalPresetDefinition[] = STAGE3_PROFESSIONAL_PRESET_CATALOG,
): Stage3ProfessionalMappingValidationResult {
  const errors: Stage3ProfessionalMappingValidationError[] = []
  const fail = (path: string, message: string): void => {
    errors.push({ path, message })
  }
  const catalogById = new Map(catalog.map((definition) => [definition.id, definition]))
  if (rows.length !== STAGE3_PRESET_ENTRIES.length) {
    fail('rows', `映射必须覆盖 29 个旧岗位（当前 ${rows.length}）`)
  }
  const seenLegacy = new Set<string>()
  const seenRoleKeys = new Set<string>()
  const rowsByTarget = new Map<string, Stage3RoleProfessionalMapping[]>()
  const rowsByTemplate = new Map<string, Stage3RoleProfessionalMapping[]>()
  const rowByLegacy = new Map<string, Stage3RoleProfessionalMapping>()

  rows.forEach((row, index) => {
    const path = `rows[${index}]`
    const roleKey = `${row.templateId}:${row.roleId}`
    if (seenRoleKeys.has(roleKey)) fail(`${path}.roleId`, `岗位映射重复：${roleKey}`)
    seenRoleKeys.add(roleKey)
    if (seenLegacy.has(row.legacyPresetId)) fail(`${path}.legacyPresetId`, `旧预设 ID 重复：${row.legacyPresetId}`)
    seenLegacy.add(row.legacyPresetId)
    rowByLegacy.set(row.legacyPresetId, row)

    const template = getStage3Template(row.templateId)
    if (!template) {
      fail(`${path}.templateId`, `未知模板：${row.templateId}`)
      return
    }
    const role = template.roles.find((candidate) => candidate.id === row.roleId)
    if (!role) {
      fail(`${path}.roleId`, `岗位 ${row.roleId} 不属于模板 ${row.templateId}`)
      return
    }
    if (row.roleName !== role.name) fail(`${path}.roleName`, `岗位名称与合同不一致：${row.roleName}`)
    if (row.workstation !== role.workstation) fail(`${path}.workstation`, `工位与合同不一致：${row.workstation}`)
    if (row.lead !== role.lead) fail(`${path}.lead`, `lead 与合同不一致`)
    if (row.reviewer !== role.reviewer) fail(`${path}.reviewer`, `reviewer 与合同不一致`)
    if (row.legacyPresetId !== role.presetId) {
      fail(`${path}.legacyPresetId`, `旧预设 ID 必须是合同中的 ${role.presetId}`)
    }
    if (row.legacyStatus !== 'active-compat-alias') {
      fail(`${path}.legacyStatus`, '旧预设必须保留为 active-compat-alias')
    }
    if (!STAGE3_CAPABILITY_FAMILY_IDS.includes(row.capabilityFamily)) {
      fail(`${path}.capabilityFamily`, `未知能力族：${row.capabilityFamily}`)
    }
    if (!STAGE3_PERMISSION_PROFILES.includes(row.permissionProfile)) {
      fail(`${path}.permissionProfile`, `未知权限边界：${row.permissionProfile}`)
    }
    if (row.permissionProfile !== permissionProfileOf(role)) {
      fail(`${path}.permissionProfile`, `权限边界必须与岗位角色一致：${permissionProfileOf(role)}`)
    }
    if (!STAGE3_PRESET_ID_PATTERN.test(row.professionalPresetId)) {
      fail(`${path}.professionalPresetId`, `专业预设 ID 格式无效：${row.professionalPresetId}`)
    }
    if (!STAGE3_REUSE_DECISIONS.includes(row.reuseDecision)) {
      fail(`${path}.reuseDecision`, `未知复用决定：${row.reuseDecision}`)
    }
    const definition = catalogById.get(row.professionalPresetId)
    if (!definition) {
      fail(`${path}.professionalPresetId`, `专业预设未在目录声明：${row.professionalPresetId}`)
      return
    }
    if (definition.capabilityFamily !== row.capabilityFamily) {
      fail(`${path}.capabilityFamily`, `能力族 ${row.capabilityFamily} 与目录 ${definition.capabilityFamily} 不一致`)
    }
    if (definition.permissionProfile !== row.permissionProfile) {
      fail(`${path}.permissionProfile`, `权限边界与目录不一致：${definition.permissionProfile}`)
    }
    if (row.reuseDecision === 'reuse') {
      if (definition.status !== 'static-verified' || definition.sharing !== 'shared') {
        fail(`${path}.reuseDecision`, `复用目标 ${definition.id} 必须是 static-verified/shared`)
      }
      if (row.lead || row.reviewer) {
        fail(`${path}.roleId`, '总指挥与独立审核岗位不得合并到共享专业预设')
      }
    } else if (row.reuseDecision === 'dedicated') {
      if (definition.status !== 'static-verified' || definition.sharing !== 'dedicated') {
        fail(`${path}.reuseDecision`, `专用目标 ${definition.id} 必须是 static-verified/dedicated`)
      }
      if (row.professionalPresetId !== row.legacyPresetId) {
        fail(`${path}.professionalPresetId`, '专用角色应保留旧预设 ID 作为专用目标')
      }
    } else if (row.reuseDecision === 'hold') {
      if (definition.status !== 'candidate-unverified' || definition.sharing !== 'pending') {
        fail(`${path}.reuseDecision`, `待核对目标 ${definition.id} 必须是 candidate-unverified/pending`)
      }
      if (row.effectivePresetId !== row.legacyPresetId) {
        fail(`${path}.effectivePresetId`, '待核对岗位必须保留旧预设 ID')
      }
    }
    if (row.reuseDecision === 'hold') {
      if (row.effectivePresetId !== row.legacyPresetId) {
        fail(`${path}.effectivePresetId`, 'hold 行 effectivePresetId 必须是旧 ID')
      }
    } else if (row.effectivePresetId !== row.professionalPresetId) {
      fail(`${path}.effectivePresetId`, 'effectivePresetId 必须等于 professionalPresetId')
    }

    const targetRows = rowsByTarget.get(row.effectivePresetId) ?? []
    targetRows.push(row)
    rowsByTarget.set(row.effectivePresetId, targetRows)
    const templateRows = rowsByTemplate.get(row.templateId) ?? []
    templateRows.push(row)
    rowsByTemplate.set(row.templateId, templateRows)
  })

  // Every contract legacy entry must be covered exactly once.
  for (const entry of STAGE3_PRESET_ENTRIES) {
    if (!seenLegacy.has(entry.presetId)) fail('rows', `缺少旧预设映射：${entry.presetId}`)
    if (!seenRoleKeys.has(`${entry.templateId}:${entry.roleId}`)) {
      fail('rows', `缺少岗位映射：${entry.templateId}/${entry.roleId}`)
    }
  }

  // Shared targets must actually be shared (>= 2 role positions) and all rows
  // sharing a target must have identical permission boundaries.
  for (const [targetId, targetRows] of rowsByTarget) {
    const definition = catalogById.get(targetId)
    if (!definition) continue
    if (definition.sharing === 'shared' && targetRows.length < 2) {
      fail(`catalog.${targetId}`, `共享专业预设 ${targetId} 只映射到 ${targetRows.length} 个岗位`)
    }
    const profiles = new Set(targetRows.map((row) => row.permissionProfile))
    if (profiles.size !== 1) fail(`target.${targetId}`, `同一预设 ${targetId} 混用了不同权限边界`)
    if (targetRows.some((row) => row.lead) && targetRows.length > 1) {
      fail(`target.${targetId}`, `总指挥目标 ${targetId} 不得与其它岗位共享`)
    }
    if (targetRows.some((row) => row.reviewer)) {
      const nonReviewers = targetRows.filter((row) => !row.reviewer)
      if (nonReviewers.length > 0) fail(`target.${targetId}`, `独立审核预设 ${targetId} 不得与作者岗位共享`)
    }
  }

  // Delegation boundary: each lead's allowed target set must be derived
  // strictly from its legacy allowedAgentPresets, never a union.
  for (const row of rows) {
    if (!row.lead) {
      if (row.allowedTargetPresetIds.length !== 0) {
        fail(`lead.${row.legacyPresetId}`, '非负责人岗位不得声明委派目标')
      }
      continue
    }
    const entry = STAGE3_PRESET_ENTRIES.find((candidate) => candidate.presetId === row.legacyPresetId)
    if (!entry) continue
    const expected: string[] = []
    for (const legacy of entry.allowedAgentPresets) {
      const targetRow = rowByLegacy.get(legacy)
      if (!targetRow) {
        fail(`lead.${row.legacyPresetId}`, `委派目标缺少映射：${legacy}`)
        continue
      }
      if (!expected.includes(targetRow.effectivePresetId)) expected.push(targetRow.effectivePresetId)
    }
    if (row.allowedTargetPresetIds.join('|') !== expected.join('|')) {
      fail(
        `lead.${row.legacyPresetId}.allowedTargetPresetIds`,
        `委派边界必须来自本模板旧 allowedAgentPresets：期望 ${expected.join(', ')}，实际 ${row.allowedTargetPresetIds.join(', ')}`,
      )
    }
    for (const target of row.allowedTargetPresetIds) {
      const targetRows = rowsByTarget.get(target) ?? []
      if (targetRows.length > 0 && !targetRows.some((candidate) => candidate.templateId === row.templateId)) {
        fail(`lead.${row.legacyPresetId}`, `委派目标 ${target} 不属于本模板的映射集合`)
      }
      if (target === row.effectivePresetId) {
        fail(`lead.${row.legacyPresetId}`, '总指挥不能委派自己')
      }
    }
  }

  // Catalog sanity: no duplicate ids and every catalog entry is referenced.
  const catalogIds = new Set<string>()
  for (const definition of catalog) {
    if (catalogIds.has(definition.id)) fail(`catalog.${definition.id}`, `目录 ID 重复：${definition.id}`)
    catalogIds.add(definition.id)
    if (!rows.some((row) => row.professionalPresetId === definition.id)) {
      fail(`catalog.${definition.id}`, `目录条目未被任何岗位映射引用：${definition.id}`)
    }
  }

  const targetPresetIds = [...new Set(rows.map((row) => row.professionalPresetId))].sort()
  const activeTargetPresetIds = [...new Set(rows.map((row) => row.effectivePresetId))].sort()
  const sharedTargetPresetIds = catalog
    .filter((definition) => definition.sharing === 'shared')
    .map((definition) => definition.id)
    .sort()
  const ok = errors.length === 0
  return {
    ok,
    valid: ok,
    errors,
    legacyRoleCount: rowsByRoleKeyCount(rows),
    legacyPresetCount: seenLegacy.size,
    targetPresetIds,
    activeTargetPresetIds,
    sharedTargetPresetIds,
  }
}

function rowsByRoleKeyCount(rows: readonly Stage3RoleProfessionalMapping[]): number {
  return new Set(rows.map((row) => `${row.templateId}:${row.roleId}`)).size
}

/* -------------------------------------------------------------------------- */
/* Skill routing candidates (first pair: titles / moments)                    */
/* -------------------------------------------------------------------------- */

export interface Stage3SkillRoutingCandidate {
  readonly pageId: string
  readonly businessMode: string
  readonly professionalPresetId: string
  /** Legacy alias accepted during transition; never used as a person identity. */
  readonly legacyPresetAlias: string
  readonly candidateSkillLabel: string
  /** Real registered Skill ids were not verified in this isolated task. */
  readonly verifiedSkillId: null
  readonly status: 'missing-unverified'
  readonly inputContract: readonly string[]
  readonly expectedOutput: string
  readonly note: string
}

export const STAGE3_SKILL_ROUTING_CANDIDATES: readonly Stage3SkillRoutingCandidate[] = Object.freeze([
  Object.freeze({
    pageId: 'titles',
    businessMode: 'title-candidates',
    professionalPresetId: 'no996-pro-content-creation',
    legacyPresetAlias: 'no996-brand-copywriter',
    candidateSkillLabel: '爆款标题候选',
    verifiedSkillId: null,
    status: 'missing-unverified',
    inputContract: ['主题或产品引用', '目标平台', '可选人设/受众引用', '数量、语气与限制'],
    expectedOutput: '多条标题候选，逐条可编辑；不承诺流量',
    note: '未在当前空间核对真实注册 Skill ID 与输入契约；缺失时保存草稿并明确提示，不拼接提示词冒充执行。',
  }),
  Object.freeze({
    pageId: 'moments',
    businessMode: 'moments-draft',
    professionalPresetId: 'no996-pro-content-creation',
    legacyPresetAlias: 'no996-brand-copywriter',
    candidateSkillLabel: '朋友圈草稿',
    verifiedSkillId: null,
    status: 'missing-unverified',
    inputContract: ['今日主题', '人设或资料引用', '可选风格、长度与排期'],
    expectedOutput: '可编辑朋友圈正文与人工修改对照；排期仅作计划',
    note: '与标题共用内容创作预设但必须调用不同方法；真实 Skill 未接入前不显示已生成。',
  }),
])

/* -------------------------------------------------------------------------- */
/* Identity, evidence and binding data structures                             */
/* -------------------------------------------------------------------------- */

export interface Stage3OrganizationState {
  readonly organizationId: string
  readonly templateId: string
  readonly adopted: boolean
  readonly adoptedAt: string | null
}

export interface Stage3BindingEvidence {
  readonly kind: Stage3BindingEvidenceKind
  readonly evidenceId: string
  readonly issuedAt: string
  readonly spaceId: string
  readonly rootSessionId: string
  readonly organizationId: string
  readonly templateId: string
  readonly roleId: string
  readonly roleInstanceId: string
  readonly memberId: string
  readonly presetId: string
  readonly dispatchId?: string
  readonly taskId?: string
  readonly approvedBy?: string
  readonly note?: string
}

export interface Stage3RoleBindingRecord {
  readonly bindingId: string
  readonly spaceId: string
  readonly rootSessionId: string
  readonly rootGeneration: number
  readonly organizationId: string
  readonly templateId: string
  readonly roleId: string
  readonly roleInstanceId: string
  readonly workstation: number
  readonly presetId: string
  readonly memberId: string
  readonly evidence: Stage3BindingEvidence
  readonly status: Stage3BindingRecordStatus
  readonly boundAt: string
  readonly updatedAt: string
  readonly supersedesBindingId?: string
}

export interface Stage3RoutingStateV1 {
  readonly version: typeof STAGE3_ROUTING_STATE_VERSION
  readonly spaceId: string
  readonly currentRootSessionId: string | null
  readonly rootGeneration: number
  readonly organization: Stage3OrganizationState | null
  readonly bindings: readonly Stage3RoleBindingRecord[]
  readonly updatedAt: string | null
}

export interface Stage3ObservedMember {
  readonly id: string
  readonly rootSessionId?: string
  readonly parentSessionId?: string
  readonly origin?: string
  readonly mode?: string
  readonly agentPreset?: string
  readonly visible?: boolean
  readonly inTree?: boolean
  readonly canContinue?: boolean
  readonly sessionEnded?: boolean
  readonly disabled?: boolean
  /** Trusted observation only; display name/label are never used for binding. */
  readonly roleId?: string
  readonly status?: string
  name?: string
  label?: string
}

export interface Stage3PacketStamp {
  readonly rootSessionId: string
  readonly rootGeneration: number
}

export interface Stage3ResolveContext {
  readonly spaceId: string
  readonly rootSessionId: string
  readonly rootGeneration: number
  readonly organizationId: string
  readonly templateId: string
  readonly adopted: boolean
  readonly members: readonly Stage3ObservedMember[]
  readonly packet?: Stage3PacketStamp
}

export interface Stage3RoleInstanceSpec {
  readonly roleId: string
  /** Optional explicit instance id for a non-default/duplicate role instance. */
  readonly roleInstanceId?: string
  readonly workstation?: number
}

export interface Stage3ResolveInput {
  readonly state: Stage3RoutingStateV1
  readonly context: Stage3ResolveContext
  readonly instances?: readonly Stage3RoleInstanceSpec[]
}

export interface Stage3ResolvedRole {
  readonly roleInstanceId: string
  readonly spaceId: string
  readonly rootSessionId: string
  readonly rootGeneration: number
  readonly organizationId: string
  readonly templateId: string
  readonly roleId: string
  readonly roleName: string
  readonly workstation: number
  readonly lead: boolean
  readonly reviewer: boolean
  readonly presetId: string
  readonly professionalPresetId: string
  readonly memberId: string | null
  readonly evidenceId: string | null
  readonly evidenceKind: Stage3BindingEvidenceKind | null
  readonly bindingId: string | null
  readonly status: Stage3BindingStatus
  readonly reason: Stage3BindingReason
  readonly detail: string
}

export interface Stage3RoutingResolutionSummary {
  readonly boundCount: number
  readonly unboundCount: number
  readonly failedCount: number
}

export interface Stage3RoutingResolution {
  readonly version: typeof STAGE3_ROUTING_STATE_VERSION
  readonly spaceId: string
  readonly rootSessionId: string
  readonly rootGeneration: number
  readonly organizationId: string
  readonly templateId: string
  readonly adopted: boolean
  readonly allBound: boolean
  readonly roles: readonly Stage3ResolvedRole[]
  readonly boundMemberIds: readonly string[]
  readonly seatedWorkstations: readonly number[]
  readonly unboundObservedMemberIds: readonly string[]
  readonly summary: Stage3RoutingResolutionSummary
}

export interface Stage3ResolvedRoleIdentity {
  readonly memberId: string
  readonly roleInstanceId: string
  readonly roleId: string
  readonly workstation: number
  readonly presetId: string
}

/* -------------------------------------------------------------------------- */
/* Role instance identity                                                     */
/* -------------------------------------------------------------------------- */

export function stage3RoleInstanceId(input: {
  readonly spaceId: string
  readonly organizationId: string
  readonly templateId: string
  readonly roleId: string
}): string {
  if (
    !isNonEmptyString(input.spaceId) ||
    !isNonEmptyString(input.organizationId) ||
    !isNonEmptyString(input.templateId) ||
    !isNonEmptyString(input.roleId)
  ) {
    throw new Error('stage3RoleInstanceId requires non-empty spaceId, organizationId, templateId and roleId')
  }
  return `ri:${encodePart(input.spaceId.trim())}:${encodePart(input.organizationId.trim())}:${encodePart(
    input.templateId.trim(),
  )}:${encodePart(input.roleId.trim())}`
}

export function makeStage3BindingId(input: {
  readonly roleInstanceId: string
  readonly memberId: string
  readonly evidenceId: string
  readonly boundAt: string
}): string {
  const digest = fnv1aHex(
    `${input.roleInstanceId}|${input.memberId}|${input.evidenceId}|${input.boundAt}`,
  )
  return `s3b_${digest}`
}

/* -------------------------------------------------------------------------- */
/* State creation, validation and serialization                               */
/* -------------------------------------------------------------------------- */

export interface Stage3RoutingValidationError {
  readonly path: string
  readonly message: string
}

export interface Stage3RoutingValidationResult {
  readonly ok: boolean
  readonly valid: boolean
  readonly errors: readonly Stage3RoutingValidationError[]
}

export interface Stage3RoutingStateParseSuccess {
  readonly ok: true
  readonly state: Stage3RoutingStateV1
}

export interface Stage3RoutingStateParseFailure {
  readonly ok: false
  readonly code: 'INVALID_JSON' | 'INVALID_STATE'
  readonly message: string
  readonly errors: readonly Stage3RoutingValidationError[]
}

export type Stage3RoutingStateParseResult = Stage3RoutingStateParseSuccess | Stage3RoutingStateParseFailure

export function emptyStage3RoutingState(input: { readonly spaceId: string }): Stage3RoutingStateV1 {
  if (!isNonEmptyString(input.spaceId)) throw new Error('spaceId must be a non-empty string')
  return {
    version: STAGE3_ROUTING_STATE_VERSION,
    spaceId: input.spaceId.trim(),
    currentRootSessionId: null,
    rootGeneration: 0,
    organization: null,
    bindings: [],
    updatedAt: null,
  }
}

const EVIDENCE_BASE_KEYS = [
  'kind',
  'evidenceId',
  'issuedAt',
  'spaceId',
  'rootSessionId',
  'organizationId',
  'templateId',
  'roleId',
  'roleInstanceId',
  'memberId',
  'presetId',
  'dispatchId',
  'taskId',
  'approvedBy',
  'note',
] as const

const EVIDENCE_REQUIRED_KEYS = [
  'kind',
  'evidenceId',
  'issuedAt',
  'spaceId',
  'rootSessionId',
  'organizationId',
  'templateId',
  'roleId',
  'roleInstanceId',
  'memberId',
  'presetId',
] as const

const BINDING_RECORD_KEYS = [
  'bindingId',
  'spaceId',
  'rootSessionId',
  'rootGeneration',
  'organizationId',
  'templateId',
  'roleId',
  'roleInstanceId',
  'workstation',
  'presetId',
  'memberId',
  'evidence',
  'status',
  'boundAt',
  'updatedAt',
  'supersedesBindingId',
] as const

export interface Stage3EvidenceValidationFailure {
  readonly ok: false
  readonly code: 'MISSING_EVIDENCE' | 'UNTRUSTED_EVIDENCE' | 'EVIDENCE_MISMATCH'
  readonly message: string
}

export interface Stage3EvidenceValidationSuccess {
  readonly ok: true
  readonly evidence: Stage3BindingEvidence
}

export type Stage3EvidenceValidationResult =
  | Stage3EvidenceValidationSuccess
  | Stage3EvidenceValidationFailure

interface Stage3EvidenceExpectation {
  readonly spaceId: string
  readonly rootSessionId: string
  readonly organizationId: string
  readonly templateId: string
  readonly roleId: string
  readonly roleInstanceId: string
  readonly memberId: string
  readonly presetId: string
}

function normalizeEvidence(
  raw: unknown,
  expected: Stage3EvidenceExpectation,
): Stage3EvidenceValidationResult {
  if (raw === null || raw === undefined) {
    return { ok: false, code: 'MISSING_EVIDENCE', message: '缺少可信派单回执或授权绑定证据' }
  }
  if (!isRecord(raw)) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: '绑定证据必须是对象' }
  }
  const unknownKeys = hasOnlyKeys(raw, EVIDENCE_BASE_KEYS)
  if (unknownKeys.length > 0) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: `绑定证据包含未知字段：${unknownKeys.join(', ')}` }
  }
  for (const key of EVIDENCE_REQUIRED_KEYS) {
    if (!isNonEmptyString(raw[key])) {
      if (key === 'kind' || key === 'evidenceId') {
        return { ok: false, code: 'MISSING_EVIDENCE', message: `绑定证据缺少必要字段 ${key}` }
      }
      return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: `绑定证据字段 ${key} 必须是非空字符串` }
    }
  }
  if (!(STAGE3_BINDING_EVIDENCE_KINDS as readonly string[]).includes(raw.kind as string)) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: `未知证据类型：${String(raw.kind)}` }
  }
  const kind = raw.kind as Stage3BindingEvidenceKind
  if (!isTimestamp(raw.issuedAt)) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: '证据时间 issuedAt 无效' }
  }
  for (const key of ['evidenceId', 'spaceId', 'rootSessionId', 'organizationId', 'templateId', 'roleId', 'roleInstanceId', 'memberId', 'presetId'] as const) {
    if ((raw[key] as string).trim().length > STAGE3_ROUTING_LIMITS.identifier * 2) {
      return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: `证据字段 ${key} 超出长度限制` }
    }
  }
  if (!STAGE3_PRESET_ID_PATTERN.test(raw.presetId as string)) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: '证据 presetId 格式无效' }
  }
  let dispatchId: string | undefined
  let taskId: string | undefined
  let approvedBy: string | undefined
  let note: string | undefined
  for (const key of ['dispatchId', 'taskId', 'approvedBy', 'note'] as const) {
    if (raw[key] !== undefined) {
      if (!isNonEmptyString(raw[key])) {
        return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: `证据字段 ${key} 提供时必须是非空字符串` }
      }
      const value = raw[key] as string
      if (value.length > 300) return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: `证据字段 ${key} 过长` }
      if (key === 'dispatchId') dispatchId = value.trim()
      else if (key === 'taskId') taskId = value.trim()
      else if (key === 'approvedBy') approvedBy = value.trim()
      else note = value.trim()
    }
  }
  if (kind === 'dispatch-receipt' && !dispatchId) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: '派单回执证据必须包含 dispatchId' }
  }
  if (kind === 'authorization-binding' && !approvedBy) {
    return { ok: false, code: 'UNTRUSTED_EVIDENCE', message: '授权绑定证据必须包含 approvedBy' }
  }
  const checks: ReadonlyArray<readonly [keyof Stage3EvidenceExpectation, unknown]> = [
    ['spaceId', raw.spaceId],
    ['rootSessionId', raw.rootSessionId],
    ['organizationId', raw.organizationId],
    ['templateId', raw.templateId],
    ['roleId', raw.roleId],
    ['roleInstanceId', raw.roleInstanceId],
    ['memberId', raw.memberId],
    ['presetId', raw.presetId],
  ]
  for (const [field, value] of checks) {
    if ((value as string).trim() !== expected[field]) {
      return {
        ok: false,
        code: 'EVIDENCE_MISMATCH',
        message: `证据字段 ${field} 与绑定不一致：期望 ${expected[field]}，实际 ${String(value)}`,
      }
    }
  }
  const evidence: Stage3BindingEvidence = {
    kind,
    evidenceId: (raw.evidenceId as string).trim(),
    issuedAt: (raw.issuedAt as string).trim(),
    spaceId: (raw.spaceId as string).trim(),
    rootSessionId: (raw.rootSessionId as string).trim(),
    organizationId: (raw.organizationId as string).trim(),
    templateId: (raw.templateId as string).trim(),
    roleId: (raw.roleId as string).trim(),
    roleInstanceId: (raw.roleInstanceId as string).trim(),
    memberId: (raw.memberId as string).trim(),
    presetId: (raw.presetId as string).trim(),
    ...(dispatchId === undefined ? {} : { dispatchId }),
    ...(taskId === undefined ? {} : { taskId }),
    ...(approvedBy === undefined ? {} : { approvedBy }),
    ...(note === undefined ? {} : { note }),
  }
  return { ok: true, evidence }
}

function validateEvidenceStructure(
  raw: unknown,
  path: string,
  fail: (path: string, message: string) => void,
): Stage3BindingEvidence | null {
  if (!isRecord(raw)) {
    fail(path, '绑定证据必须是对象')
    return null
  }
  for (const key of hasOnlyKeys(raw, EVIDENCE_BASE_KEYS)) fail(`${path}.${key}`, `未知字段 ${key}`)
  for (const key of EVIDENCE_REQUIRED_KEYS) {
    if (!isNonEmptyString(raw[key])) fail(`${path}.${key}`, '必须是非空字符串')
  }
  if (!(STAGE3_BINDING_EVIDENCE_KINDS as readonly string[]).includes(raw.kind as string)) {
    fail(`${path}.kind`, `证据类型必须是 ${STAGE3_BINDING_EVIDENCE_KINDS.join('/')} 之一`)
  }
  if (!isTimestamp(raw.issuedAt)) fail(`${path}.issuedAt`, '必须是有效时间字符串')
  if (isNonEmptyString(raw.presetId) && !STAGE3_PRESET_ID_PATTERN.test(raw.presetId)) {
    fail(`${path}.presetId`, '必须是合法的预设 ID')
  }
  for (const key of ['dispatchId', 'taskId', 'approvedBy', 'note'] as const) {
    if (raw[key] !== undefined && !isNonEmptyString(raw[key])) {
      fail(`${path}.${key}`, '提供时必须是非空字符串')
    }
  }
  if (raw.kind === 'dispatch-receipt' && !isNonEmptyString(raw.dispatchId)) {
    fail(`${path}.dispatchId`, '派单回执证据必须包含 dispatchId')
  }
  if (raw.kind === 'authorization-binding' && !isNonEmptyString(raw.approvedBy)) {
    fail(`${path}.approvedBy`, '授权绑定证据必须包含 approvedBy')
  }
  return raw as unknown as Stage3BindingEvidence
}

function validateBindingRecordStructure(
  raw: unknown,
  index: number,
  errors: Stage3RoutingValidationError[],
): void {
  const path = `bindings[${index}]`
  const fail = (at: string, message: string): void => {
    errors.push({ path: at, message })
  }
  if (!isRecord(raw)) {
    fail(path, '绑定记录必须是对象')
    return
  }
  for (const key of hasOnlyKeys(raw, BINDING_RECORD_KEYS)) fail(`${path}.${key}`, `未知字段 ${key}`)
  for (const key of ['bindingId', 'spaceId', 'rootSessionId', 'organizationId', 'templateId', 'roleId', 'roleInstanceId', 'presetId', 'memberId'] as const) {
    if (!isNonEmptyString(raw[key])) fail(`${path}.${key}`, '必须是非空字符串')
  }
  if (isNonEmptyString(raw.roleInstanceId) && !raw.roleInstanceId.trim().startsWith('ri:')) {
    fail(`${path}.roleInstanceId`, 'roleInstanceId 必须以 ri: 开头')
  }
  if (raw.rootGeneration === undefined || typeof raw.rootGeneration !== 'number' || !Number.isInteger(raw.rootGeneration) || raw.rootGeneration < 0) {
    fail(`${path}.rootGeneration`, '必须是 >= 0 的整数')
  }
  if (typeof raw.workstation !== 'number' || !Number.isInteger(raw.workstation) || raw.workstation < 0 || raw.workstation >= STAGE3_WORKSTATION_COUNT) {
    fail(`${path}.workstation`, `必须是 0..${STAGE3_WORKSTATION_COUNT - 1} 的整数`)
  }
  if (!(STAGE3_BINDING_RECORD_STATUSES as readonly string[]).includes(raw.status as string)) {
    fail(`${path}.status`, `状态必须是 ${STAGE3_BINDING_RECORD_STATUSES.join('/')} 之一`)
  }
  if (!isTimestamp(raw.boundAt)) fail(`${path}.boundAt`, '必须是有效时间字符串')
  if (!isTimestamp(raw.updatedAt)) fail(`${path}.updatedAt`, '必须是有效时间字符串')
  if (raw.supersedesBindingId !== undefined && !isNonEmptyString(raw.supersedesBindingId)) {
    fail(`${path}.supersedesBindingId`, '提供时必须是非空字符串')
  }
  if (isNonEmptyString(raw.presetId) && !STAGE3_PRESET_ID_PATTERN.test(raw.presetId)) {
    fail(`${path}.presetId`, 'presetId 格式无效')
  }
  if (isNonEmptyString(raw.templateId)) {
    const template = getStage3Template(raw.templateId)
    if (!template) fail(`${path}.templateId`, `未知模板 ${raw.templateId}`)
    else if (isNonEmptyString(raw.roleId) && !template.roles.some((role) => role.id === raw.roleId)) {
      fail(`${path}.roleId`, `岗位 ${raw.roleId} 不属于模板 ${raw.templateId}`)
    }
  }
  const evidence = validateEvidenceStructure(raw.evidence, `${path}.evidence`, fail)
  if (evidence && errors.every((error) => !error.path.startsWith(`${path}.`))) {
    const matches =
      evidence.spaceId === (raw.spaceId as string) &&
      evidence.rootSessionId === (raw.rootSessionId as string) &&
      evidence.organizationId === (raw.organizationId as string) &&
      evidence.templateId === (raw.templateId as string) &&
      evidence.roleId === (raw.roleId as string) &&
      evidence.roleInstanceId === (raw.roleInstanceId as string) &&
      evidence.memberId === (raw.memberId as string) &&
      evidence.presetId === (raw.presetId as string)
    if (!matches) fail(`${path}.evidence`, '证据字段必须与绑定记录(scoped fields)一致')
  }
}

export function validateStage3RoutingState(input: unknown): Stage3RoutingValidationResult {
  const errors: Stage3RoutingValidationError[] = []
  const fail = (path: string, message: string): void => {
    errors.push({ path, message })
  }
  const done = (): Stage3RoutingValidationResult => {
    const ok = errors.length === 0
    return { ok, valid: ok, errors }
  }
  if (!isRecord(input)) {
    fail('', '绑定状态必须是对象')
    return done()
  }
  for (const key of hasOnlyKeys(input, ['version', 'spaceId', 'currentRootSessionId', 'rootGeneration', 'organization', 'bindings', 'updatedAt'])) {
    fail(key, `未知字段 ${key}`)
  }
  if (input.version !== STAGE3_ROUTING_STATE_VERSION) {
    fail('version', `version 必须是 ${STAGE3_ROUTING_STATE_VERSION}`)
  }
  if (!isNonEmptyString(input.spaceId)) fail('spaceId', '必须是非空字符串')
  if (input.currentRootSessionId !== null && !isNonEmptyString(input.currentRootSessionId)) {
    fail('currentRootSessionId', '必须是 null 或非空字符串')
  }
  if (typeof input.rootGeneration !== 'number' || !Number.isInteger(input.rootGeneration) || input.rootGeneration < 0) {
    fail('rootGeneration', '必须是 >= 0 的整数')
  }
  if (input.updatedAt !== null && !isTimestamp(input.updatedAt)) {
    fail('updatedAt', '必须是 null 或有效时间字符串')
  }
  if (input.organization !== null) {
    if (!isRecord(input.organization)) {
      fail('organization', '必须是 null 或对象')
    } else {
      for (const key of hasOnlyKeys(input.organization, ['organizationId', 'templateId', 'adopted', 'adoptedAt'])) {
        fail(`organization.${key}`, `未知字段 ${key}`)
      }
      if (!isNonEmptyString(input.organization.organizationId)) fail('organization.organizationId', '必须是非空字符串')
      if (!isNonEmptyString(input.organization.templateId) || !getStage3Template(input.organization.templateId)) {
        fail('organization.templateId', '必须是已知模板 ID')
      }
      if (typeof input.organization.adopted !== 'boolean') fail('organization.adopted', '必须是布尔值')
      if (input.organization.adoptedAt !== null && !isTimestamp(input.organization.adoptedAt)) {
        fail('organization.adoptedAt', '必须是 null 或有效时间字符串')
      }
    }
  }
  if (!Array.isArray(input.bindings)) {
    fail('bindings', '必须是数组')
  } else {
    if (input.bindings.length > STAGE3_ROUTING_LIMITS.bindings) {
      fail('bindings', `绑定数量超过上限 ${STAGE3_ROUTING_LIMITS.bindings}`)
    }
    input.bindings.forEach((binding, index) => validateBindingRecordStructure(binding, index, errors))
    const ids = new Set<string>()
    input.bindings.forEach((binding, index) => {
      if (isRecord(binding) && isNonEmptyString(binding.bindingId)) {
        if (ids.has(binding.bindingId)) fail(`bindings[${index}].bindingId`, `bindingId 重复：${binding.bindingId}`)
        ids.add(binding.bindingId)
      }
    })
  }
  return done()
}

export function parseStage3RoutingStateJson(raw: string): Stage3RoutingStateParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return {
      ok: false,
      code: 'INVALID_JSON',
      message: '绑定状态不是有效的 JSON，未覆盖原文件',
      errors: [{ path: '', message: 'JSON 解析失败' }],
    }
  }
  const validation = validateStage3RoutingState(parsed)
  if (!validation.ok) {
    return {
      ok: false,
      code: 'INVALID_STATE',
      message: '绑定状态结构无效，未覆盖原文件',
      errors: validation.errors,
    }
  }
  return { ok: true, state: normalizeStateObject(parsed as Record<string, unknown>) }
}

function normalizeStateObject(record: Record<string, unknown>): Stage3RoutingStateV1 {
  const organizationRaw = record.organization
  const organization: Stage3OrganizationState | null =
    organizationRaw === null
      ? null
      : {
          organizationId: (organizationRaw as Record<string, unknown>).organizationId as string,
          templateId: (organizationRaw as Record<string, unknown>).templateId as string,
          adopted: (organizationRaw as Record<string, unknown>).adopted as boolean,
          adoptedAt: (organizationRaw as Record<string, unknown>).adoptedAt as string | null,
        }
  const bindings = (record.bindings as readonly Record<string, unknown>[]).map((binding) => {
    const evidence = normalizeEvidence(
      binding.evidence,
      {
        spaceId: binding.spaceId as string,
        rootSessionId: binding.rootSessionId as string,
        organizationId: binding.organizationId as string,
        templateId: binding.templateId as string,
        roleId: binding.roleId as string,
        roleInstanceId: binding.roleInstanceId as string,
        memberId: binding.memberId as string,
        presetId: binding.presetId as string,
      },
    )
    const normalizedEvidence = evidence.ok ? evidence.evidence : (binding.evidence as Stage3BindingEvidence)
    const normalized: Stage3RoleBindingRecord = {
      bindingId: binding.bindingId as string,
      spaceId: binding.spaceId as string,
      rootSessionId: binding.rootSessionId as string,
      rootGeneration: binding.rootGeneration as number,
      organizationId: binding.organizationId as string,
      templateId: binding.templateId as string,
      roleId: binding.roleId as string,
      roleInstanceId: binding.roleInstanceId as string,
      workstation: binding.workstation as number,
      presetId: binding.presetId as string,
      memberId: binding.memberId as string,
      evidence: normalizedEvidence,
      status: binding.status as Stage3BindingRecordStatus,
      boundAt: binding.boundAt as string,
      updatedAt: binding.updatedAt as string,
      ...(binding.supersedesBindingId === undefined
        ? {}
        : { supersedesBindingId: binding.supersedesBindingId as string }),
    }
    return normalized
  })
  return {
    version: STAGE3_ROUTING_STATE_VERSION,
    spaceId: record.spaceId as string,
    currentRootSessionId: record.currentRootSessionId as string | null,
    rootGeneration: record.rootGeneration as number,
    organization,
    bindings,
    updatedAt: record.updatedAt as string | null,
  }
}

export function serializeStage3RoutingState(state: Stage3RoutingStateV1): string {
  const validation = validateStage3RoutingState(state)
  if (!validation.ok) {
    throw new Error(
      `Invalid Stage 3 routing state: ${validation.errors.map((error) => `${error.path || '(root)'}: ${error.message}`).join('; ')}`,
    )
  }
  return `${JSON.stringify(normalizeStateObject(state as unknown as Record<string, unknown>), null, 2)}\n`
}

/* -------------------------------------------------------------------------- */
/* Pure state transitions                                                     */
/* -------------------------------------------------------------------------- */

export function switchStage3Root(
  state: Stage3RoutingStateV1,
  input: { readonly rootSessionId: string | null; readonly now: string; readonly spaceId?: string },
): Stage3RoutingStateV1 {
  if (input.spaceId !== undefined && input.spaceId !== state.spaceId) {
    throw new Error(`switchStage3Root space mismatch: ${input.spaceId}`)
  }
  if (input.rootSessionId !== null && !isNonEmptyString(input.rootSessionId)) {
    throw new Error('rootSessionId must be null or a non-empty string')
  }
  if (!isTimestamp(input.now)) throw new Error('now must be a valid timestamp')
  const normalizedRoot = input.rootSessionId === null ? null : input.rootSessionId.trim()
  const changed = state.currentRootSessionId !== normalizedRoot
  const rootGeneration = changed ? state.rootGeneration + 1 : state.rootGeneration
  return {
    ...state,
    currentRootSessionId: normalizedRoot,
    rootGeneration,
    bindings: state.bindings,
    updatedAt: input.now.trim(),
  }
}

export function setStage3Organization(
  state: Stage3RoutingStateV1,
  input: {
    readonly organization: {
      readonly organizationId: string
      readonly templateId: string
      readonly adopted: boolean
    } | null
    readonly now: string
    readonly spaceId?: string
  },
): Stage3RoutingStateV1 {
  if (input.spaceId !== undefined && input.spaceId !== state.spaceId) {
    throw new Error(`setStage3Organization space mismatch: ${input.spaceId}`)
  }
  if (!isTimestamp(input.now)) throw new Error('now must be a valid timestamp')
  if (input.organization === null) {
    return { ...state, organization: null, bindings: state.bindings, updatedAt: input.now.trim() }
  }
  if (
    !isNonEmptyString(input.organization.organizationId) ||
    !isNonEmptyString(input.organization.templateId) ||
    !getStage3Template(input.organization.templateId)
  ) {
    throw new Error('organization requires a non-empty organizationId and known templateId')
  }
  const same =
    state.organization !== null &&
    state.organization.organizationId === input.organization.organizationId.trim() &&
    state.organization.templateId === input.organization.templateId &&
    state.organization.adopted === input.organization.adopted
  const organization: Stage3OrganizationState = {
    organizationId: input.organization.organizationId.trim(),
    templateId: input.organization.templateId,
    adopted: input.organization.adopted,
    adoptedAt: input.organization.adopted
      ? same && state.organization?.adoptedAt
        ? state.organization.adoptedAt
        : input.now.trim()
      : null,
  }
  return { ...state, organization, bindings: state.bindings, updatedAt: input.now.trim() }
}

export interface Stage3BindRoleInput {
  readonly state: Stage3RoutingStateV1
  readonly now: string
  readonly roleId: string
  readonly memberId: string
  readonly presetId: string
  readonly evidence: unknown
  readonly roleInstanceId?: string
  readonly workstation?: number
  readonly templateId?: string
  readonly organizationId?: string
  readonly spaceId?: string
  /** `reassign` explicitly supersedes an existing active binding for the role. */
  readonly mode?: 'bind' | 'reassign'
}

export interface Stage3BindRoleSuccess {
  readonly ok: true
  readonly changed: boolean
  readonly state: Stage3RoutingStateV1
  readonly binding: Stage3RoleBindingRecord
}

export interface Stage3BindRoleFailure {
  readonly ok: false
  readonly code: Stage3BindingMutationErrorCode
  readonly message: string
  readonly state: Stage3RoutingStateV1
}

export type Stage3BindRoleResult = Stage3BindRoleSuccess | Stage3BindRoleFailure

/**
 * Explicitly bind one role instance to one official member id. Refuses to
 * write anything without trusted evidence; never guesses from names/presets.
 */
export function bindStage3Role(input: Stage3BindRoleInput): Stage3BindRoleResult {
  const state = input.state
  const fail = (
    code: Stage3BindingMutationErrorCode,
    message: string,
  ): Stage3BindRoleFailure => ({ ok: false, code, message, state })
  if (!isTimestamp(input.now)) return fail('INVALID_TIMESTAMP', 'now 必须是有效时间字符串')
  const now = input.now.trim()
  if (input.spaceId !== undefined && input.spaceId !== state.spaceId) {
    return fail('SPACE_MISMATCH', `空间不匹配：期望 ${state.spaceId}，实际 ${input.spaceId}`)
  }
  if (!isNonEmptyString(input.roleId) || !isNonEmptyString(input.memberId) || !isNonEmptyString(input.presetId)) {
    return fail('INVALID_INPUT', 'roleId、memberId 与 presetId 必须是非空字符串')
  }
  if (state.currentRootSessionId === null) return fail('NO_ACTIVE_ROOT', '当前空间尚未绑定根会话')
  if (state.organization === null || !state.organization.adopted) {
    return fail('NO_ADOPTED_ORGANIZATION', '组织实例尚未采用，不能写入绑定')
  }
  const templateId = input.templateId === undefined ? state.organization.templateId : input.templateId.trim()
  if (templateId !== state.organization.templateId) {
    return fail('ORGANIZATION_MISMATCH', 'templateId 与当前采用的组织实例不一致')
  }
  const organizationId =
    input.organizationId === undefined ? state.organization.organizationId : input.organizationId.trim()
  if (organizationId !== state.organization.organizationId) {
    return fail('ORGANIZATION_MISMATCH', 'organizationId 与当前采用的组织实例不一致')
  }
  const template = getStage3Template(templateId)
  if (!template) return fail('ORGANIZATION_MISMATCH', `未知模板 ${templateId}`)
  const roleId = input.roleId.trim()
  const role = template.roles.find((candidate) => candidate.id === roleId)
  if (!role) return fail('ROLE_NOT_FOUND', `岗位 ${roleId} 不属于模板 ${templateId}`)
  const roleInstanceId =
    input.roleInstanceId === undefined
      ? stage3RoleInstanceId({
          spaceId: state.spaceId,
          organizationId,
          templateId,
          roleId,
        })
      : input.roleInstanceId.trim()
  if (!roleInstanceId.startsWith('ri:') || roleInstanceId.length > STAGE3_ROUTING_LIMITS.roleInstanceId) {
    return fail('INVALID_INPUT', 'roleInstanceId 格式无效')
  }
  const workstation = input.workstation === undefined ? role.workstation : input.workstation
  if (
    typeof workstation !== 'number' ||
    !Number.isInteger(workstation) ||
    workstation < 0 ||
    workstation >= STAGE3_WORKSTATION_COUNT
  ) {
    return fail('INVALID_INPUT', `workstation 必须是 0..${STAGE3_WORKSTATION_COUNT - 1} 的整数`)
  }
  const memberId = input.memberId.trim()
  const presetId = input.presetId.trim()
  const acceptedPresets = getStage3AcceptedPresetIds(templateId, roleId)
  if (!acceptedPresets.includes(presetId)) {
    return fail(
      'PRESET_NOT_ALLOWED',
      `预设 ${presetId} 不允许用于岗位 ${templateId}/${roleId}（允许：${acceptedPresets.join(', ')}）`,
    )
  }
  if (role.lead && memberId !== state.currentRootSessionId) {
    return fail('LEAD_MUST_BIND_ROOT', '总指挥岗位必须绑定当前根会话本身，不能绑定子成员')
  }
  if (!role.lead && memberId === state.currentRootSessionId) {
    return fail('MEMBER_MUST_BE_CHILD', '非总指挥岗位不能绑定根会话作为子成员')
  }
  const evidenceResult = normalizeEvidence(input.evidence, {
    spaceId: state.spaceId,
    rootSessionId: state.currentRootSessionId,
    organizationId,
    templateId,
    roleId,
    roleInstanceId,
    memberId,
    presetId,
  })
  if (!evidenceResult.ok) {
    const code: Stage3BindingMutationErrorCode =
      evidenceResult.code === 'MISSING_EVIDENCE'
        ? 'MISSING_EVIDENCE'
        : evidenceResult.code === 'EVIDENCE_MISMATCH'
          ? 'EVIDENCE_MISMATCH'
          : 'INVALID_EVIDENCE'
    return fail(code, evidenceResult.message)
  }
  const evidence = evidenceResult.evidence
  const mode = input.mode ?? 'bind'
  if (mode !== 'bind' && mode !== 'reassign') return fail('INVALID_INPUT', 'mode 只能是 bind 或 reassign')
  const inScope = state.bindings.filter(
    (binding) =>
      binding.spaceId === state.spaceId &&
      binding.rootSessionId === state.currentRootSessionId &&
      binding.organizationId === organizationId &&
      binding.templateId === templateId &&
      binding.status === 'active',
  )
  const existingForRole = inScope.filter((binding) => binding.roleInstanceId === roleInstanceId)
  let supersedesBindingId: string | undefined
  let bindings = [...state.bindings]
  if (existingForRole.length > 0) {
    const exact =
      existingForRole.length === 1 &&
      existingForRole[0].memberId === memberId &&
      existingForRole[0].presetId === presetId &&
      existingForRole[0].evidence.evidenceId === evidence.evidenceId &&
      existingForRole[0].workstation === workstation
    if (mode !== 'reassign') {
      if (exact) {
        return { ok: true, changed: false, state, binding: existingForRole[0] }
      }
      return fail('ALREADY_BOUND', '该岗位实例已有有效绑定；重新关联必须显式使用 reassign')
    }
    supersedesBindingId = existingForRole[existingForRole.length - 1].bindingId
    const supersededIds = new Set(existingForRole.map((binding) => binding.bindingId))
    bindings = bindings.map((binding) =>
      supersededIds.has(binding.bindingId)
        ? { ...binding, status: 'superseded' as const, updatedAt: now }
        : binding,
    )
  }
  const otherRoleForMember = inScope.find(
    (binding) => binding.memberId === memberId && binding.roleInstanceId !== roleInstanceId,
  )
  if (otherRoleForMember) {
    return fail('MEMBER_ROLE_CONFLICT', `成员 ${memberId} 已绑定到另一个岗位实例 ${otherRoleForMember.roleInstanceId}`)
  }
  const otherWorkstation = inScope.find(
    (binding) => binding.workstation === workstation && binding.roleInstanceId !== roleInstanceId,
  )
  if (otherWorkstation) {
    return fail('WORKSTATION_CONFLICT', `工位 ${workstation} 已被岗位实例 ${otherWorkstation.roleInstanceId} 绑定`)
  }
  const bindingId = makeStage3BindingId({ roleInstanceId, memberId, evidenceId: evidence.evidenceId, boundAt: now })
  if (bindings.some((binding) => binding.bindingId === bindingId)) {
    return fail('INVALID_INPUT', 'bindingId 冲突，请稍后重试')
  }
  const binding: Stage3RoleBindingRecord = {
    bindingId,
    spaceId: state.spaceId,
    rootSessionId: state.currentRootSessionId,
    rootGeneration: state.rootGeneration,
    organizationId,
    templateId,
    roleId,
    roleInstanceId,
    workstation,
    presetId,
    memberId,
    evidence,
    status: 'active',
    boundAt: now,
    updatedAt: now,
    ...(supersedesBindingId === undefined ? {} : { supersedesBindingId }),
  }
  return {
    ok: true,
    changed: true,
    binding,
    state: {
      ...state,
      bindings: [...bindings, binding],
      updatedAt: now,
    },
  }
}

export interface Stage3DisableBindingInput {
  readonly state: Stage3RoutingStateV1
  readonly now: string
  readonly action?: 'disable' | 'revoke'
  readonly bindingId?: string
  readonly roleInstanceId?: string
  readonly spaceId?: string
}

export interface Stage3DisableBindingSuccess {
  readonly ok: true
  readonly changed: boolean
  readonly state: Stage3RoutingStateV1
  readonly bindings: readonly Stage3RoleBindingRecord[]
}

export interface Stage3DisableBindingFailure {
  readonly ok: false
  readonly code: Stage3BindingMutationErrorCode
  readonly message: string
  readonly state: Stage3RoutingStateV1
}

export type Stage3DisableBindingResult = Stage3DisableBindingSuccess | Stage3DisableBindingFailure

/**
 * Disable/revoke a binding record only. It never deletes official sessions and
 * keeps the record as audit history; a later active binding is required to bind again.
 */
export function disableStage3Binding(input: Stage3DisableBindingInput): Stage3DisableBindingResult {
  const state = input.state
  const fail = (
    code: Stage3BindingMutationErrorCode,
    message: string,
  ): Stage3DisableBindingFailure => ({ ok: false, code, message, state })
  if (!isTimestamp(input.now)) return fail('INVALID_TIMESTAMP', 'now 必须是有效时间字符串')
  if (input.spaceId !== undefined && input.spaceId !== state.spaceId) {
    return fail('SPACE_MISMATCH', `空间不匹配：期望 ${state.spaceId}，实际 ${input.spaceId}`)
  }
  if (!isNonEmptyString(input.bindingId) && !isNonEmptyString(input.roleInstanceId)) {
    return fail('INVALID_INPUT', '需要 bindingId 或 roleInstanceId')
  }
  const action = input.action ?? 'disable'
  if (action !== 'disable' && action !== 'revoke') return fail('INVALID_INPUT', 'action 只能是 disable 或 revoke')
  const now = input.now.trim()
  const matches = state.bindings.filter(
    (binding) =>
      binding.status === 'active' &&
      (input.bindingId !== undefined
        ? binding.bindingId === input.bindingId.trim()
        : binding.roleInstanceId === input.roleInstanceId?.trim()),
  )
  if (matches.length === 0) return fail('BINDING_NOT_FOUND', '没有找到可停用的有效绑定')
  const ids = new Set(matches.map((binding) => binding.bindingId))
  const nextStatus: Stage3BindingRecordStatus = action === 'revoke' ? 'revoked' : 'disabled'
  const updated = state.bindings.map((binding) =>
    ids.has(binding.bindingId) ? { ...binding, status: nextStatus, updatedAt: now } : binding,
  )
  const updatedBindings = updated.filter((binding) => ids.has(binding.bindingId))
  return {
    ok: true,
    changed: true,
    bindings: updatedBindings,
    state: { ...state, bindings: updated, updatedAt: now },
  }
}

/* -------------------------------------------------------------------------- */
/* Resolution (pure, fail-closed)                                             */
/* -------------------------------------------------------------------------- */

export interface Stage3PacketFreshnessResult {
  readonly ok: boolean
  readonly status: 'fresh' | 'stale'
  readonly reason: Stage3BindingReason | null
  readonly detail: string
}

export function checkStage3PacketFreshness(
  context: Pick<Stage3ResolveContext, 'rootSessionId' | 'rootGeneration'>,
  packet?: Stage3PacketStamp | null,
): Stage3PacketFreshnessResult {
  if (packet === undefined || packet === null) {
    return { ok: true, status: 'fresh', reason: null, detail: '未提供数据包时序标记' }
  }
  if (packet.rootSessionId !== context.rootSessionId) {
    return {
      ok: false,
      status: 'stale',
      reason: 'ROOT_CHANGED',
      detail: `晚到数据包属于旧根 ${packet.rootSessionId}，当前根为 ${context.rootSessionId}`,
    }
  }
  if (packet.rootGeneration !== context.rootGeneration) {
    return {
      ok: false,
      status: 'stale',
      reason: packet.rootGeneration < context.rootGeneration ? 'GENERATION_STALE' : 'PACKET_STALE',
      detail: `数据包代际 ${packet.rootGeneration} 与当前根代际 ${context.rootGeneration} 不一致`,
    }
  }
  return { ok: true, status: 'fresh', reason: null, detail: '数据包时序与当前根一致' }
}

interface RoleInstanceDraft {
  readonly role: Stage3Role
  readonly roleInstanceId: string
  readonly workstation: number
  readonly presetId: string
  readonly professionalPresetId: string
  readonly acceptedPresets: readonly string[]
}

interface ProvisionalCandidate {
  readonly role: Stage3Role
  readonly draft: RoleInstanceDraft
  readonly binding: Stage3RoleBindingRecord
  readonly evidence: Stage3BindingEvidence
}

function resolveRoleDrafts(
  template: Stage3TeamTemplate,
  context: Stage3ResolveContext,
  instanceSpecs: readonly Stage3RoleInstanceSpec[] | undefined,
): { readonly drafts: readonly RoleInstanceDraft[]; readonly invalid: readonly Stage3ResolvedRole[] } {
  const specs: readonly Stage3RoleInstanceSpec[] =
    instanceSpecs ??
    template.roles.map((role) => ({
      roleId: role.id,
    }))
  const drafts: RoleInstanceDraft[] = []
  const invalid: Stage3ResolvedRole[] = []
  const seenIds = new Set<string>()
  for (const spec of specs) {
    const role = template.roles.find((candidate) => candidate.id === spec.roleId)
    if (!role) {
      const roleInstanceId =
        spec.roleInstanceId ??
        (isNonEmptyString(spec.roleId)
          ? stage3RoleInstanceId({
              spaceId: context.spaceId,
              organizationId: context.organizationId,
              templateId: template.id,
              roleId: spec.roleId,
            })
          : 'ri:invalid')
      invalid.push({
        roleInstanceId,
        spaceId: context.spaceId,
        rootSessionId: context.rootSessionId,
        rootGeneration: context.rootGeneration,
        organizationId: context.organizationId,
        templateId: template.id,
        roleId: spec.roleId,
        roleName: spec.roleId,
        workstation: typeof spec.workstation === 'number' ? spec.workstation : -1,
        lead: false,
        reviewer: false,
        presetId: '',
        professionalPresetId: '',
        memberId: null,
        evidenceId: null,
        evidenceKind: null,
        bindingId: null,
        status: 'invalid',
        reason: 'ROLE_UNKNOWN',
        detail: `岗位 ${spec.roleId} 不属于模板 ${template.id}`,
      })
      continue
    }
    const roleInstanceId =
      spec.roleInstanceId ??
      stage3RoleInstanceId({
        spaceId: context.spaceId,
        organizationId: context.organizationId,
        templateId: template.id,
        roleId: role.id,
      })
    const workstation = spec.workstation === undefined ? role.workstation : spec.workstation
    if (
      !isNonEmptyString(roleInstanceId) ||
      !roleInstanceId.startsWith('ri:') ||
      workstation < 0 ||
      workstation >= STAGE3_WORKSTATION_COUNT ||
      !Number.isInteger(workstation)
    ) {
      invalid.push({
        roleInstanceId,
        spaceId: context.spaceId,
        rootSessionId: context.rootSessionId,
        rootGeneration: context.rootGeneration,
        organizationId: context.organizationId,
        templateId: template.id,
        roleId: role.id,
        roleName: role.name,
        workstation,
        lead: role.lead,
        reviewer: role.reviewer,
        presetId: role.presetId,
        professionalPresetId: getStage3RoleProfessionalMapping(template.id, role.id)?.professionalPresetId ?? role.presetId,
        memberId: null,
        evidenceId: null,
        evidenceKind: null,
        bindingId: null,
        status: 'invalid',
        reason: 'INVALID_ROLE_INSTANCE',
        detail: `岗位实例 ${roleInstanceId} 的工位 ${workstation} 无效`,
      })
      continue
    }
    if (seenIds.has(roleInstanceId)) {
      invalid.push({
        roleInstanceId,
        spaceId: context.spaceId,
        rootSessionId: context.rootSessionId,
        rootGeneration: context.rootGeneration,
        organizationId: context.organizationId,
        templateId: template.id,
        roleId: role.id,
        roleName: role.name,
        workstation,
        lead: role.lead,
        reviewer: role.reviewer,
        presetId: role.presetId,
        professionalPresetId: getStage3RoleProfessionalMapping(template.id, role.id)?.professionalPresetId ?? role.presetId,
        memberId: null,
        evidenceId: null,
        evidenceKind: null,
        bindingId: null,
        status: 'duplicate',
        reason: 'DUPLICATE_BINDING',
        detail: `岗位实例 ${roleInstanceId} 重复声明`,
      })
      continue
    }
    seenIds.add(roleInstanceId)
    drafts.push({
      role,
      roleInstanceId,
      workstation,
      presetId: role.presetId,
      professionalPresetId:
        getStage3RoleProfessionalMapping(template.id, role.id)?.professionalPresetId ?? role.presetId,
      acceptedPresets: getStage3AcceptedPresetIds(template.id, role.id),
    })
  }
  return { drafts, invalid }
}

function baseResolvedRole(
  draft: RoleInstanceDraft,
  context: Stage3ResolveContext,
  template: Stage3TeamTemplate,
  status: Stage3BindingStatus,
  reason: Stage3BindingReason,
  detail: string,
  extras: {
    readonly memberId?: string | null
    readonly evidenceId?: string | null
    readonly evidenceKind?: Stage3BindingEvidenceKind | null
    readonly bindingId?: string | null
  } = {},
): Stage3ResolvedRole {
  return {
    roleInstanceId: draft.roleInstanceId,
    spaceId: context.spaceId,
    rootSessionId: context.rootSessionId,
    rootGeneration: context.rootGeneration,
    organizationId: context.organizationId,
    templateId: template.id,
    roleId: draft.role.id,
    roleName: draft.role.name,
    workstation: draft.workstation,
    lead: draft.role.lead,
    reviewer: draft.role.reviewer,
    presetId: draft.presetId,
    professionalPresetId: draft.professionalPresetId,
    memberId: status === 'bound' ? (extras.memberId ?? null) : null,
    evidenceId: extras.evidenceId ?? null,
    evidenceKind: extras.evidenceKind ?? null,
    bindingId: extras.bindingId ?? null,
    status,
    reason,
    detail,
  }
}

function failAllDrafts(
  drafts: readonly RoleInstanceDraft[],
  invalid: readonly Stage3ResolvedRole[],
  context: Stage3ResolveContext,
  template: Stage3TeamTemplate,
  status: Stage3BindingStatus,
  reason: Stage3BindingReason,
  detail: string,
  members: readonly Stage3ObservedMember[],
): Stage3RoutingResolution {
  const roles = [
    ...invalid,
    ...drafts.map((draft) => baseResolvedRole(draft, context, template, status, reason, detail)),
  ]
  return finalizeResolution(roles, context, template, members)
}

function validateProvisionalCandidate(
  candidate: ProvisionalCandidate,
  context: Stage3ResolveContext,
  observedById: ReadonlyMap<string, Stage3ObservedMember[]>,
): { readonly ok: true } | { readonly ok: false; readonly status: Stage3BindingStatus; readonly reason: Stage3BindingReason; readonly detail: string } {
  const { role, draft, binding, evidence } = candidate
  if (role.lead && binding.memberId !== context.rootSessionId) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'LEAD_MUST_BIND_ROOT',
      detail: '总指挥岗位只能绑定当前根会话，不能绑定子成员',
    }
  }
  if (!role.lead && binding.memberId === context.rootSessionId) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'MEMBER_IS_ROOT',
      detail: '根会话属于总指挥绑定，不能作为子成员岗位绑定',
    }
  }
  const observedMatches = observedById.get(binding.memberId) ?? []
  if (observedMatches.length === 0) {
    return {
      ok: false,
      status: 'missing-member',
      reason: 'MEMBER_NOT_VISIBLE',
      detail: `官方投影中不存在成员 ${binding.memberId}`,
    }
  }
  if (observedMatches.length > 1) {
    return {
      ok: false,
      status: 'ambiguous',
      reason: 'DUPLICATE_OBSERVED_MEMBER',
      detail: `官方投影中成员 ID ${binding.memberId} 出现多次`,
    }
  }
  const member = observedMatches[0]
  if (member.rootSessionId !== undefined && member.rootSessionId !== context.rootSessionId) {
    return {
      ok: false,
      status: 'scope-mismatch',
      reason: 'MEMBER_NOT_IN_TREE',
      detail: `成员 ${member.id} 属于其它根 ${member.rootSessionId}`,
    }
  }
  if (member.parentSessionId !== undefined && member.parentSessionId !== context.rootSessionId) {
    return {
      ok: false,
      status: 'scope-mismatch',
      reason: 'MEMBER_NOT_IN_TREE',
      detail: `成员 ${member.id} 的父会话 ${member.parentSessionId} 不是当前根`,
    }
  }
  if (member.inTree === false) {
    return {
      ok: false,
      status: 'scope-mismatch',
      reason: 'MEMBER_NOT_IN_TREE',
      detail: `成员 ${member.id} 不属于当前根树`,
    }
  }
  if (member.visible === false) {
    return {
      ok: false,
      status: 'missing-member',
      reason: 'MEMBER_NOT_VISIBLE',
      detail: `成员 ${member.id} 在当前投影不可见`,
    }
  }
  if (member.disabled === true) {
    return { ok: false, status: 'disabled', reason: 'MEMBER_DISABLED', detail: `成员 ${member.id} 已禁用` }
  }
  if (member.sessionEnded === true) {
    return { ok: false, status: 'disabled', reason: 'SESSION_ENDED', detail: `成员 ${member.id} 会话已结束` }
  }
  if (member.canContinue === false) {
    return {
      ok: false,
      status: 'disabled',
      reason: 'SESSION_NOT_CONTINUABLE',
      detail: `成员 ${member.id} 会话不可继续`,
    }
  }
  if (
    typeof member.mode === 'string' &&
    member.mode.length > 0 &&
    member.mode !== 'continuable' &&
    member.mode !== 'root' &&
    member.mode !== 'main'
  ) {
    return {
      ok: false,
      status: 'disabled',
      reason: 'SESSION_NOT_CONTINUABLE',
      detail: `成员 ${member.id} 会话模式 ${member.mode} 不可继续`,
    }
  }
  if (
    typeof member.status === 'string' &&
    ['disabled', 'ended', 'closed', 'terminated'].includes(member.status)
  ) {
    return {
      ok: false,
      status: 'disabled',
      reason: 'SESSION_ENDED',
      detail: `成员 ${member.id} 状态为 ${member.status}`,
    }
  }
  if (!isNonEmptyString(member.agentPreset)) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'PRESET_UNVERIFIED',
      detail: `成员 ${member.id} 缺少可核验的官方 agentPreset`,
    }
  }
  if (!draft.acceptedPresets.includes(member.agentPreset)) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'PRESET_NOT_ALLOWED',
      detail: `成员 ${member.id} 的预设 ${member.agentPreset} 不允许用于岗位 ${draft.role.id}`,
    }
  }
  if (member.agentPreset !== binding.presetId || member.agentPreset !== evidence.presetId) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'PRESET_MISMATCH',
      detail: `成员 ${member.id} 的预设 ${member.agentPreset} 与绑定预设 ${binding.presetId} 不一致`,
    }
  }
  if (isNonEmptyString(member.roleId) && member.roleId !== role.id) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'ROLE_CONFLICT',
      detail: `成员 ${member.id} 的岗位 ${member.roleId} 与目标岗位 ${role.id} 冲突`,
    }
  }
  if (binding.workstation !== draft.workstation) {
    return {
      ok: false,
      status: 'conflict',
      reason: 'WORKSTATION_MISMATCH',
      detail: `绑定工位 ${binding.workstation} 与岗位实例工位 ${draft.workstation} 不一致`,
    }
  }
  return { ok: true }
}

function finalizeResolution(
  roles: readonly Stage3ResolvedRole[],
  context: Stage3ResolveContext,
  template: Stage3TeamTemplate,
  members: readonly Stage3ObservedMember[],
): Stage3RoutingResolution {
  const boundRoles = roles.filter((role) => role.status === 'bound' && role.memberId !== null)
  const boundMemberIds = boundRoles.map((role) => role.memberId as string)
  const seatedWorkstations = [...new Set(boundRoles.map((role) => role.workstation))].sort((a, b) => a - b)
  const boundSet = new Set(boundMemberIds)
  const observedIds: string[] = []
  for (const member of members) {
    if (!observedIds.includes(member.id)) observedIds.push(member.id)
  }
  const unboundObservedMemberIds = observedIds.filter((id) => !boundSet.has(id))
  const boundCount = boundRoles.length
  const failedCount = roles.filter((role) => role.status !== 'bound' && role.status !== 'unbound').length
  const unboundCount = roles.length - boundCount - failedCount
  return {
    version: STAGE3_ROUTING_STATE_VERSION,
    spaceId: context.spaceId,
    rootSessionId: context.rootSessionId,
    rootGeneration: context.rootGeneration,
    organizationId: context.organizationId,
    templateId: template.id,
    adopted: context.adopted,
    allBound: roles.length > 0 && boundCount === roles.length,
    roles,
    boundMemberIds,
    seatedWorkstations,
    unboundObservedMemberIds,
    summary: { boundCount, unboundCount, failedCount },
  }
}

export function resolveStage3Bindings(input: Stage3ResolveInput): Stage3RoutingResolution {
  const { state, context } = input
  const template = getStage3Template(context.templateId)
  const observedById = new Map<string, Stage3ObservedMember[]>()
  for (const member of Array.isArray(context.members) ? context.members : []) {
    if (!member || !isNonEmptyString(member.id)) continue
    const list = observedById.get(member.id) ?? []
    list.push(member)
    observedById.set(member.id, list)
  }
  if (!template) {
    return {
      version: STAGE3_ROUTING_STATE_VERSION,
      spaceId: context.spaceId,
      rootSessionId: context.rootSessionId,
      rootGeneration: context.rootGeneration,
      organizationId: context.organizationId,
      templateId: context.templateId,
      adopted: context.adopted,
      allBound: false,
      roles: [],
      boundMemberIds: [],
      seatedWorkstations: [],
      unboundObservedMemberIds: [...observedById.keys()],
      summary: { boundCount: 0, unboundCount: 0, failedCount: 0 },
    }
  }
  const { drafts, invalid } = resolveRoleDrafts(template, context, input.instances)

  const packet = checkStage3PacketFreshness(context, context.packet)
  if (!packet.ok) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'stale',
      packet.reason ?? 'PACKET_STALE',
      packet.detail,
      context.members,
    )
  }
  if (state.spaceId !== context.spaceId) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'scope-mismatch',
      'SPACE_MISMATCH',
      `绑定状态属于空间 ${state.spaceId}，当前空间为 ${context.spaceId}`,
      context.members,
    )
  }
  if (state.currentRootSessionId === null || state.currentRootSessionId !== context.rootSessionId) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'stale',
      'ROOT_CHANGED',
      `当前根为 ${state.currentRootSessionId ?? '(无)'}，上下文根为 ${context.rootSessionId}`,
      context.members,
    )
  }
  if (state.rootGeneration !== context.rootGeneration) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'stale',
      'GENERATION_STALE',
      `根代际 ${context.rootGeneration} 与状态代际 ${state.rootGeneration} 不一致`,
      context.members,
    )
  }
  if (!context.adopted) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'unbound',
      'PREVIEW_ONLY',
      '仅预览：组织尚未采用，不把预览成员或任务当作绑定证据',
      context.members,
    )
  }
  if (state.organization === null || !state.organization.adopted) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'unbound',
      'ORGANIZATION_NOT_ADOPTED',
      '当前空间没有已采用的组织实例',
      context.members,
    )
  }
  if (
    state.organization.organizationId !== context.organizationId ||
    state.organization.templateId !== context.templateId
  ) {
    return failAllDrafts(
      drafts,
      invalid,
      context,
      template,
      'scope-mismatch',
      'ORGANIZATION_MISMATCH',
      `当前组织实例 ${state.organization.organizationId}/${state.organization.templateId} 与上下文 ${context.organizationId}/${context.templateId} 不一致`,
      context.members,
    )
  }

  interface RoleOutcome {
    readonly draft: RoleInstanceDraft
    readonly status: Stage3BindingStatus
    readonly reason: Stage3BindingReason
    readonly detail: string
    readonly candidate?: ProvisionalCandidate
    readonly evidenceId?: string | null
    readonly evidenceKind?: Stage3BindingEvidenceKind | null
    readonly bindingId?: string | null
  }
  const outcomes: RoleOutcome[] = []
  const candidates: ProvisionalCandidate[] = []

  for (const draft of drafts) {
    const { role, roleInstanceId } = draft
    const sameInstance = state.bindings.filter((binding) => binding.roleInstanceId === roleInstanceId)
    const currentScope = sameInstance.filter(
      (binding) =>
        binding.spaceId === context.spaceId &&
        binding.rootSessionId === context.rootSessionId &&
        binding.organizationId === context.organizationId &&
        binding.templateId === template.id,
    )
    if (sameInstance.length > 0 && currentScope.length === 0) {
      const sample = sameInstance[sameInstance.length - 1]
      if (sample.spaceId !== context.spaceId) {
        outcomes.push({
          draft,
          status: 'scope-mismatch',
          reason: 'SPACE_MISMATCH',
          detail: `绑定 ${sample.bindingId} 属于其它空间 ${sample.spaceId}`,
        })
      } else if (sample.organizationId !== context.organizationId || sample.templateId !== template.id) {
        outcomes.push({
          draft,
          status: 'scope-mismatch',
          reason: 'ORGANIZATION_MISMATCH',
          detail: `绑定 ${sample.bindingId} 属于其它组织实例`,
        })
      } else if (sample.rootSessionId !== context.rootSessionId) {
        outcomes.push({
          draft,
          status: 'scope-mismatch',
          reason: 'ROOT_MISMATCH',
          detail: `绑定 ${sample.bindingId} 属于其它根 ${sample.rootSessionId}`,
        })
      } else {
        outcomes.push({
          draft,
          status: 'stale',
          reason: 'GENERATION_STALE',
          detail: `绑定 ${sample.bindingId} 代际 ${sample.rootGeneration} 已过期`,
        })
      }
      continue
    }
    if (sameInstance.length === 0) {
      const foreignBySpace = state.bindings.find(
        (binding) =>
          binding.templateId === template.id &&
          binding.roleId === role.id &&
          binding.spaceId !== context.spaceId,
      )
      if (foreignBySpace) {
        outcomes.push({
          draft,
          status: 'scope-mismatch',
          reason: 'SPACE_MISMATCH',
          detail: `存在属于其它空间 ${foreignBySpace.spaceId} 的同岗位绑定 ${foreignBySpace.bindingId}`,
        })
        continue
      }
      const foreignByOrg = state.bindings.find(
        (binding) =>
          binding.templateId === template.id &&
          binding.roleId === role.id &&
          binding.spaceId === context.spaceId &&
          binding.rootSessionId === context.rootSessionId &&
          binding.organizationId !== context.organizationId,
      )
      if (foreignByOrg) {
        outcomes.push({
          draft,
          status: 'scope-mismatch',
          reason: 'ORGANIZATION_MISMATCH',
          detail: `存在属于其它组织实例 ${foreignByOrg.organizationId} 的同岗位绑定 ${foreignByOrg.bindingId}`,
        })
        continue
      }
    }
    const nonSuperseded = currentScope.filter((binding) => binding.status !== 'superseded')
    const activeRecords = nonSuperseded.filter((binding) => binding.status === 'active')
    if (activeRecords.length === 0) {
      const disabledRecords = nonSuperseded.filter(
        (binding) => binding.status === 'disabled' || binding.status === 'revoked',
      )
      if (disabledRecords.length > 0) {
        const latest = disabledRecords[disabledRecords.length - 1]
        outcomes.push({
          draft,
          status: 'disabled',
          reason: latest.status === 'revoked' ? 'BINDING_REVOKED' : 'BINDING_DISABLED',
          detail: `岗位绑定 ${latest.bindingId} 已${latest.status === 'revoked' ? '撤销' : '停用'}`,
        })
      } else {
        outcomes.push({
          draft,
          status: 'unbound',
          reason: 'NO_BINDING',
          detail: '没有可信证据绑定；不从显示名、预设、任务或工位推断成员',
        })
      }
      continue
    }
    if (activeRecords.length > 1) {
      const evidenceResults = activeRecords.map((binding) => {
        if (binding.rootGeneration !== context.rootGeneration) {
          return { binding, result: null as Stage3EvidenceValidationResult | null, reason: 'GENERATION_STALE' as const }
        }
        return {
          binding,
          result: normalizeEvidence(binding.evidence, {
            spaceId: binding.spaceId,
            rootSessionId: binding.rootSessionId,
            organizationId: binding.organizationId,
            templateId: binding.templateId,
            roleId: binding.roleId,
            roleInstanceId: binding.roleInstanceId,
            memberId: binding.memberId,
            presetId: binding.presetId,
          }),
          reason: null,
        }
      })
      const stale = evidenceResults.filter((item) => item.reason === 'GENERATION_STALE')
      const valid = evidenceResults.filter((item) => item.result?.ok === true)
      const anyMissing = evidenceResults.some(
        (item) => item.result !== null && !item.result.ok && item.result.code === 'MISSING_EVIDENCE',
      )
      const anyMismatch = evidenceResults.some(
        (item) => item.result !== null && !item.result.ok && item.result.code !== 'MISSING_EVIDENCE',
      )
      if (valid.length === 0) {
        if (stale.length > 0) {
          outcomes.push({
            draft,
            status: 'stale',
            reason: 'GENERATION_STALE',
            detail: '有效绑定记录属于旧根代际',
          })
        } else if (anyMissing && !anyMismatch) {
          outcomes.push({
            draft,
            status: 'unbound',
            reason: 'NO_EVIDENCE',
            detail: '绑定记录缺少可信证据，按未绑定处理',
          })
        } else {
          outcomes.push({
            draft,
            status: 'invalid',
            reason: 'UNTRUSTED_EVIDENCE',
            detail: '绑定记录证据不可信或字段不一致',
          })
        }
        continue
      }
      if (valid.length > 1 || anyMissing || anyMismatch || stale.length > 0) {
        const memberIds = new Set(valid.map((item) => item.binding.memberId))
        if (memberIds.size > 1) {
          outcomes.push({
            draft,
            status: 'ambiguous',
            reason: 'MULTIPLE_ROLE_MEMBERS',
            detail: `同一岗位存在多个有效绑定成员：${[...memberIds].join(', ')}`,
          })
        } else {
          outcomes.push({
            draft,
            status: 'duplicate',
            reason: 'DUPLICATE_BINDING',
            detail: '同一岗位存在重复绑定记录或夹杂无效记录',
          })
        }
      }
      continue
    }
    const binding = activeRecords[0]
    if (binding.rootGeneration !== context.rootGeneration) {
      outcomes.push({
        draft,
        status: 'stale',
        reason: 'GENERATION_STALE',
        detail: `绑定 ${binding.bindingId} 代际 ${binding.rootGeneration} 已过期`,
      })
      continue
    }
    const evidenceResult = normalizeEvidence(binding.evidence, {
      spaceId: binding.spaceId,
      rootSessionId: binding.rootSessionId,
      organizationId: binding.organizationId,
      templateId: binding.templateId,
      roleId: binding.roleId,
      roleInstanceId: binding.roleInstanceId,
      memberId: binding.memberId,
      presetId: binding.presetId,
    })
    if (!evidenceResult.ok) {
      if (evidenceResult.code === 'MISSING_EVIDENCE') {
        outcomes.push({
          draft,
          status: 'unbound',
          reason: 'NO_EVIDENCE',
          detail: evidenceResult.message,
          bindingId: binding.bindingId,
        })
      } else {
        outcomes.push({
          draft,
          status: 'invalid',
          reason: evidenceResult.code === 'EVIDENCE_MISMATCH' ? 'EVIDENCE_MISMATCH' : 'UNTRUSTED_EVIDENCE',
          detail: evidenceResult.message,
          bindingId: binding.bindingId,
        })
      }
      continue
    }
    const evidence = evidenceResult.evidence
    if (!draft.acceptedPresets.includes(binding.presetId)) {
      outcomes.push({
        draft,
        status: 'conflict',
        reason: 'PRESET_NOT_ALLOWED',
        detail: `绑定预设 ${binding.presetId} 不允许用于岗位 ${role.id}`,
        evidenceId: evidence.evidenceId,
        evidenceKind: evidence.kind,
        bindingId: binding.bindingId,
      })
      continue
    }
    if (binding.workstation !== draft.workstation) {
      outcomes.push({
        draft,
        status: 'conflict',
        reason: 'WORKSTATION_MISMATCH',
        detail: `绑定工位 ${binding.workstation} 与岗位实例工位 ${draft.workstation} 不一致`,
        evidenceId: evidence.evidenceId,
        evidenceKind: evidence.kind,
        bindingId: binding.bindingId,
      })
      continue
    }
    const candidate: ProvisionalCandidate = { role, draft, binding, evidence }
    candidates.push(candidate)
  }

  // Duplicate member across role instances (even before member verification)
  // conflicts all involved roles and never routes to either.
  const claimsByMember = new Map<string, ProvisionalCandidate[]>()
  for (const candidate of candidates) {
    const list = claimsByMember.get(candidate.binding.memberId) ?? []
    list.push(candidate)
    claimsByMember.set(candidate.binding.memberId, list)
  }
  const conflictedCandidates = new Set<ProvisionalCandidate>()
  for (const [, claims] of claimsByMember) {
    if (new Set(claims.map((claim) => claim.draft.roleInstanceId)).size > 1) {
      for (const claim of claims) conflictedCandidates.add(claim)
    }
    for (const claim of claims) {
      // Same role instance cannot appear twice here because outcomes has one per draft.
      void claim
    }
  }

  interface FinalCandidate {
    readonly candidate: ProvisionalCandidate
    readonly status: Stage3BindingStatus
    readonly reason: Stage3BindingReason
    readonly detail: string
    readonly bound: boolean
  }
  const finalCandidates = new Map<ProvisionalCandidate, FinalCandidate>()
  for (const candidate of candidates) {
    if (conflictedCandidates.has(candidate)) {
      finalCandidates.set(candidate, {
        candidate,
        status: 'conflict',
        reason: 'MEMBER_ROLE_CONFLICT',
        detail: `成员 ${candidate.binding.memberId} 同时被多个岗位实例绑定`,
        bound: false,
      })
      continue
    }
    const check = validateProvisionalCandidate(candidate, context, observedById)
    if (!check.ok) {
      finalCandidates.set(candidate, { candidate, ...check, bound: false })
    } else {
      finalCandidates.set(candidate, {
        candidate,
        status: 'bound',
        reason: 'BOUND',
        detail: `成员 ${candidate.binding.memberId} 经可信证据绑定到岗位 ${candidate.role.id}`,
        bound: true,
      })
    }
  }

  // Workstation conflicts among otherwise valid bound candidates.
  const byWorkstation = new Map<number, FinalCandidate[]>()
  for (const finalCandidate of finalCandidates.values()) {
    if (!finalCandidate.bound) continue
    const list = byWorkstation.get(finalCandidate.candidate.draft.workstation) ?? []
    list.push(finalCandidate)
    byWorkstation.set(finalCandidate.candidate.draft.workstation, list)
  }
  for (const [, list] of byWorkstation) {
    if (list.length <= 1) continue
    for (const finalCandidate of list) {
      finalCandidates.set(finalCandidate.candidate, {
        candidate: finalCandidate.candidate,
        status: 'conflict',
        reason: 'WORKSTATION_CONFLICT',
        detail: `工位 ${finalCandidate.candidate.draft.workstation} 同时被多个绑定占用`,
        bound: false,
      })
    }
  }

  const resolvedByInstance = new Map<string, Stage3ResolvedRole>()
  for (const outcome of outcomes) {
    const extras = {
      evidenceId: outcome.evidenceId ?? null,
      evidenceKind: outcome.evidenceKind ?? null,
      bindingId: outcome.bindingId ?? null,
    }
    resolvedByInstance.set(
      outcome.draft.roleInstanceId,
      baseResolvedRole(outcome.draft, context, template, outcome.status, outcome.reason, outcome.detail, extras),
    )
  }
  for (const finalCandidate of finalCandidates.values()) {
    const { candidate, status, reason, detail, bound } = finalCandidate
    const extras = {
      memberId: bound ? candidate.binding.memberId : null,
      evidenceId: candidate.evidence.evidenceId,
      evidenceKind: candidate.evidence.kind,
      bindingId: candidate.binding.bindingId,
    }
    resolvedByInstance.set(
      candidate.draft.roleInstanceId,
      baseResolvedRole(candidate.draft, context, template, status, reason, detail, extras),
    )
  }
  const roles: Stage3ResolvedRole[] = []
  for (const draft of drafts) {
    const resolved = resolvedByInstance.get(draft.roleInstanceId)
    if (resolved) roles.push(resolved)
    else {
      roles.push(
        baseResolvedRole(draft, context, template, 'unbound', 'NO_BINDING', '没有可信证据绑定；不从预设或显示名推断'),
      )
    }
  }
  return finalizeResolution([...invalid, ...roles], context, template, context.members)
}

export function resolveStage3RoleBinding(
  input: Stage3ResolveInput & { readonly roleId: string; readonly roleInstanceId?: string },
): Stage3ResolvedRole | null {
  const resolution = resolveStage3Bindings(input)
  const target = resolution.roles.find(
    (role) =>
      role.roleId === input.roleId &&
      (input.roleInstanceId === undefined || role.roleInstanceId === input.roleInstanceId),
  )
  return target ?? null
}

export function stage3BoundRoleEntries(
  resolution: Pick<Stage3RoutingResolution, 'roles'>,
): readonly Stage3ResolvedRoleIdentity[] {
  return resolution.roles
    .filter((role): role is Stage3ResolvedRole & { readonly memberId: string } => role.status === 'bound' && role.memberId !== null)
    .map((role) => ({
      memberId: role.memberId,
      roleInstanceId: role.roleInstanceId,
      roleId: role.roleId,
      workstation: role.workstation,
      presetId: role.presetId,
    }))
}

export function findStage3BoundRoleByMemberId(
  resolution: Pick<Stage3RoutingResolution, 'roles'>,
  memberId: string,
): Stage3ResolvedRole | null {
  if (!isNonEmptyString(memberId)) return null
  return (
    resolution.roles.find(
      (role) => role.status === 'bound' && role.memberId === memberId.trim(),
    ) ?? null
  )
}

/**
 * Task ownership only follows an already resolved bound member id. Task title,
 * status (including completed), order, ownerName and presets are never used to
 * infer a role or a member.
 */
export function resolveStage3TaskOwner(
  resolution: Pick<Stage3RoutingResolution, 'roles'>,
  task: { readonly ownerId?: string | null; readonly status?: string; readonly subject?: string } | null | undefined,
): {
  readonly status: Stage3BindingStatus
  readonly reason: Stage3BindingReason
  readonly memberId: string | null
  readonly roleInstanceId: string | null
  readonly roleId: string | null
} {
  const ownerId = task && isNonEmptyString(task.ownerId) ? task.ownerId.trim() : null
  if (ownerId === null) {
    return {
      status: 'unbound',
      reason: 'TASK_OWNER_NOT_BOUND',
      memberId: null,
      roleInstanceId: null,
      roleId: null,
    }
  }
  const role = findStage3BoundRoleByMemberId(resolution, ownerId)
  if (!role) {
    return {
      status: 'unbound',
      reason: 'TASK_OWNER_NOT_BOUND',
      memberId: null,
      roleInstanceId: null,
      roleId: null,
    }
  }
  return {
    status: 'bound',
    reason: 'BOUND',
    memberId: role.memberId,
    roleInstanceId: role.roleInstanceId,
    roleId: role.roleId,
  }
}

/* -------------------------------------------------------------------------- */
/* Legacy v1 adoption state read-only inspection                              */
/* -------------------------------------------------------------------------- */

export interface Stage3LegacyAdoptionV1 {
  readonly version: 1
  /** Retained old field name; read-only. */
  readonly adoptedTemplateId: string | null
  readonly updatedAt: string | null
}

export interface Stage3LegacyAdoptionInspection {
  readonly version: 1 | null
  readonly status: 'resolved' | 'undecidable' | 'invalid'
  readonly reason: string
  readonly readOnly: true
  readonly state: Stage3LegacyAdoptionV1 | null
  readonly templateId: string | null
  readonly presetIds: readonly string[]
  readonly mappings: readonly Stage3RoleProfessionalMapping[]
  readonly unmappedLegacyPresetIds: readonly string[]
  readonly unmappedRoleIds: readonly string[]
  readonly errors: readonly string[]
}

/**
 * Read-only view of a legacy v1 `stage3/state.json` adoption state. Never
 * mutates or writes; unknown legacy ids or unknown templates are reported as
 * undecidable rather than guessed or rewritten.
 */
export function inspectStage3LegacyAdoptionV1(input: string | unknown): Stage3LegacyAdoptionInspection {
  const base = {
    readOnly: true as const,
  }
  let parsed: unknown = input
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input)
    } catch {
      return {
        ...base,
        version: null,
        status: 'invalid',
        reason: 'INVALID_JSON',
        state: null,
        templateId: null,
        presetIds: [],
        mappings: [],
        unmappedLegacyPresetIds: [],
        unmappedRoleIds: [],
        errors: ['JSON 解析失败'],
      }
    }
  }
  if (!isRecord(parsed)) {
    return {
      ...base,
      version: null,
      status: 'invalid',
      reason: 'INVALID_STATE',
      state: null,
      templateId: null,
      presetIds: [],
      mappings: [],
      unmappedLegacyPresetIds: [],
      unmappedRoleIds: [],
      errors: ['状态必须是对象'],
    }
  }
  const errors: string[] = []
  if (parsed.version !== 1) errors.push('version 必须是 1')
  const adopted = parsed.adoptedTemplateId
  if (adopted !== null && !isNonEmptyString(adopted)) errors.push('adoptedTemplateId 必须是 null 或非空字符串')
  const updatedAt = parsed.updatedAt
  if (updatedAt !== null && updatedAt !== undefined && !isTimestamp(updatedAt)) {
    errors.push('updatedAt 必须是 null 或有效时间字符串')
  }
  if (errors.length > 0) {
    return {
      ...base,
      version: parsed.version === 1 ? 1 : null,
      status: 'invalid',
      reason: 'INVALID_STATE',
      state: null,
      templateId: typeof adopted === 'string' ? adopted : null,
      presetIds: [],
      mappings: [],
      unmappedLegacyPresetIds: [],
      unmappedRoleIds: [],
      errors,
    }
  }
  const adoptedValue = typeof adopted === 'string' && adopted.trim().length > 0 ? adopted.trim() : null
  const state: Stage3LegacyAdoptionV1 = {
    version: 1,
    adoptedTemplateId: adoptedValue,
    updatedAt: typeof updatedAt === 'string' ? updatedAt : null,
  }
  if (state.adoptedTemplateId === null) {
    return {
      ...base,
      version: 1,
      status: 'resolved',
      reason: 'NO_ADOPTED_TEMPLATE',
      state,
      templateId: null,
      presetIds: [],
      mappings: [],
      unmappedLegacyPresetIds: [],
      unmappedRoleIds: [],
      errors: [],
    }
  }
  const template = getStage3Template(state.adoptedTemplateId)
  if (!template) {
    return {
      ...base,
      version: 1,
      status: 'undecidable',
      reason: 'UNKNOWN_TEMPLATE',
      state,
      templateId: state.adoptedTemplateId,
      presetIds: [],
      mappings: [],
      unmappedLegacyPresetIds: [],
      unmappedRoleIds: [],
      errors: [],
    }
  }
  const mappings: Stage3RoleProfessionalMapping[] = []
  const unmappedRoleIds: string[] = []
  const presetIds: string[] = []
  for (const role of template.roles) {
    presetIds.push(role.presetId)
    const mapping = getStage3RoleProfessionalMapping(template.id, role.id)
    if (mapping) mappings.push(mapping)
    else {
      unmappedRoleIds.push(role.id)
      const existing = getStage3RoleProfessionalMappingByLegacyPresetId(role.presetId)
      if (!existing) unmappedRoleIds.push(role.presetId)
    }
  }
  const unmappedLegacyPresetIds = presetIds.filter((presetId) => !getStage3RoleProfessionalMappingByLegacyPresetId(presetId))
  const complete = unmappedRoleIds.length === 0 && unmappedLegacyPresetIds.length === 0
  return {
    ...base,
    version: 1,
    status: complete ? 'resolved' : 'undecidable',
    reason: complete ? 'MAPPED' : 'MAPPING_INCOMPLETE',
    state,
    templateId: template.id,
    presetIds,
    mappings,
    unmappedLegacyPresetIds,
    unmappedRoleIds: [...new Set(unmappedRoleIds)],
    errors: [],
  }
}

export interface Stage3LegacyPresetLookupResult {
  readonly status: 'resolved' | 'undecidable'
  readonly reason: string
  readonly legacyPresetId: string
  readonly mapping: Stage3RoleProfessionalMapping | null
  readonly acceptedPresetIds: readonly string[]
}

export function inspectStage3LegacyPresetId(legacyPresetId: string): Stage3LegacyPresetLookupResult {
  const mapping =
    typeof legacyPresetId === 'string' && legacyPresetId.trim().length > 0
      ? getStage3RoleProfessionalMappingByLegacyPresetId(legacyPresetId.trim())
      : undefined
  if (!mapping) {
    return {
      status: 'undecidable',
      reason: 'UNKNOWN_LEGACY_PRESET_ID',
      legacyPresetId: typeof legacyPresetId === 'string' ? legacyPresetId : '',
      mapping: null,
      acceptedPresetIds: [],
    }
  }
  return {
    status: 'resolved',
    reason: 'MAPPED',
    legacyPresetId: mapping.legacyPresetId,
    mapping,
    acceptedPresetIds: getStage3AcceptedPresetIds(mapping.templateId, mapping.roleId),
  }
}

/* -------------------------------------------------------------------------- */
/* Self-check of the static mapping configuration                             */
/* -------------------------------------------------------------------------- */

// Fail loudly at module load only if the checked-in config is structurally
// inconsistent; tests and generator --check also validate drift explicitly.
const STATIC_MAPPING_CHECK = validateStage3ProfessionalMapping()
if (!STATIC_MAPPING_CHECK.ok) {
  throw new Error(
    `Stage 3 professional mapping config invalid: ${STATIC_MAPPING_CHECK.errors
      .map((error) => `${error.path}: ${error.message}`)
      .join('; ')}`,
  )
}
