/**
 * 人设草稿的创建、上下文初值与归一化纯逻辑。
 * 不依赖 React、DOM 或宿主；未知/非法/超长字段按原有边界回退或截断。
 */
import type { ModuleValues, PackagingId, PersonaDocumentDraft, PersonaDraft, PersonaMemoryProposalReceipt, PersonaMode, PersonaPhase, PersonaProfile, PositioningId, VerifiedKnowledgeDoc } from './types.ts'
import type { StudioPageProps, StudioReference } from '../../types.ts'
import { ACCOUNT_GOALS, INTRO_GROUPS, INTRO_SOURCE_FROM_USER, INTRO_SOURCE_SUGGESTED, MODULE_DEFS, MODULE_VALUE_MAX, PACKAGING_IDS, PAID_STATUS_OPTIONS, POSITIONING_IDS, PROFILE_TEXT_MAX } from './options.ts'

export function emptyDraft(): PersonaProfile {
  return {
    industry: '',
    role: '',
    primaryBusiness: '',
    targetClients: '',
    clientPainPoints: '',
    desiredImage: '',
    additionalInfo: '',
    cases: '',
    taboos: '',
    sources: '',
    publicName: '',
    occupation: '',
    workExperience: '',
    strengths: '',
    education: '',
    audiences: '',
    clientSituations: '',
    paidStatus: '',
    products: '',
    delivery: '',
    accountGoals: [],
    methods: '',
    competitors: '',
    differentiation: '',
    platforms: '',
    keyword1: '',
    keyword2: '',
    keyword3: '',
    contentThemes: '',
    personaRedlines: '',
    contentRedlines: '',
    styleRedlines: '',
    memoryConfirm: false,
    memorySuggestion: false,
    ageRange: '',
    priceRange: '',
    regions: '',
    clientObstacles: '',
  }
}

export function emptyModuleValues(): ModuleValues {
  const values = {} as ModuleValues
  for (const def of MODULE_DEFS) {
    values[def.id] = Object.fromEntries(def.fields.map((label) => [label, ''])) as Record<string, string>
  }
  return values
}

export function initDraftFromContext(context: StudioPageProps['context']): PersonaProfile {
  const draft = emptyDraft()
  const prefill = context?.prefill
  if (prefill) {
    if (typeof prefill.topic === 'string') draft.primaryBusiness = prefill.topic
    if (typeof prefill.productText === 'string') draft.products = prefill.productText
    if (typeof prefill.personaText === 'string') draft.occupation = prefill.personaText
    if (typeof prefill.goal === 'string') draft.desiredImage = prefill.goal
    if (typeof prefill.platform === 'string') draft.platforms = prefill.platform
    if (prefill.params) {
      draft.industry = prefill.params.industry ?? draft.industry
      draft.role = prefill.params.role ?? draft.role
      draft.audiences = prefill.params.audiences ?? draft.audiences
    }
  }
  return draft
}

export function initPersonaRef(context: StudioPageProps['context']): string {
  const refs = context?.personas ?? []
  const wanted = context?.prefill?.personaRefId ?? context?.defaultPersonaId ?? ''
  return refs.some((ref) => ref.id === wanted) ? String(wanted) : ''
}

export function initProductRef(context: StudioPageProps['context']): string {
  const refs = context?.products ?? []
  const wanted = context?.prefill?.productRefId ?? context?.defaultProductId ?? ''
  return refs.some((ref) => ref.id === wanted) ? String(wanted) : ''
}

/** Materials are opt-in: only an explicit prefill may select any by default. */
export function initMaterialIds(context: StudioPageProps['context']): string[] {
  const raw = context?.prefill?.params?.materialIds ?? context?.prefill?.params?.materialRefIds ?? ''
  if (typeof raw !== 'string' || !raw.trim()) return []
  const tokens = Array.from(new Set(raw.split(/[,\s，]+/).map((item) => item.trim()).filter(Boolean)))
  const available = new Set((context?.materials ?? []).map((ref) => ref.id))
  return Array.isArray(context?.materials) ? tokens.filter((id) => available.has(id)) : tokens
}

export function formatRef(ref: StudioReference): string {
  return `${ref.label}（ID ${ref.id}${ref.version ? ` · 版本 ${ref.version}` : ''}）`
}

export function findRef(refs: readonly StudioReference[] | undefined, id: string): StudioReference | null {
  if (!id) return null
  return refs?.find((ref) => ref.id === id) ?? null
}

export function nextIntroGroup(confirmed: readonly boolean[], current: number): number {
  for (let group = 0; group < INTRO_GROUPS.length; group += 1) {
    if (confirmed.slice(group * 4, group * 4 + 4).every(Boolean)) continue
    if (group > current) return group
  }
  return -1
}

export function extractVerifiedKnowledgeDoc(raw: unknown): VerifiedKnowledgeDoc | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const rel = typeof record.rel === 'string' ? record.rel.trim().slice(0, 1024) : ''
  const hash = typeof record.hash === 'string' ? record.hash.trim().slice(0, 512) : ''
  const libraryId = typeof record.libraryId === 'string' ? record.libraryId.trim().slice(0, 256) : ''
  const revision = typeof record.revision === 'number' && Number.isFinite(record.revision) && record.revision >= 0
    ? record.revision
    : NaN
  if (!rel || !hash || !libraryId || !Number.isFinite(revision)) return null
  return { rel, hash, revision, libraryId }
}

export function extractMemoryProposalReceipt(raw: unknown): PersonaMemoryProposalReceipt | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const proposalId = typeof record.proposalId === 'string' ? record.proposalId.trim().slice(0, 160) : ''
  const status = typeof record.status === 'string' ? record.status.trim().slice(0, 32) : ''
  if (!proposalId || !status) return null
  return {
    proposalId,
    status,
    title: typeof record.title === 'string' ? record.title.slice(0, 200) : '',
    entityId: typeof record.entityId === 'string' ? record.entityId.trim().slice(0, 64) : '',
    entityName: typeof record.entityName === 'string' ? record.entityName.trim().slice(0, 80) : '',
    createdAt: typeof record.createdAt === 'string' ? record.createdAt.trim().slice(0, 64) : '',
  }
}

export function extractDocumentDraft(raw: unknown): PersonaDocumentDraft | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  if (typeof record.content !== 'string' || !record.content.trim()) return null
  return {
    content: record.content.slice(0, 200_000),
    sourceRel: typeof record.sourceRel === 'string' ? record.sourceRel.slice(0, 1024) : '',
    sourceHash: typeof record.sourceHash === 'string' ? record.sourceHash.slice(0, 512) : '',
    sourceLibraryId: typeof record.sourceLibraryId === 'string' ? record.sourceLibraryId.slice(0, 256) : '',
    sourceTitle: typeof record.sourceTitle === 'string' ? record.sourceTitle.slice(0, 200) : '',
  }
}

export function profilePairs(draft: PersonaProfile): Array<[string, string]> {
  return [
    ['公开姓名/昵称', draft.publicName],
    ['行业', draft.industry],
    ['职业身份', draft.role],
    ['职业身份/行业/细分/年限', draft.occupation],
    ['主要业务', draft.primaryBusiness],
    ['目标客户', draft.targetClients],
    ['目标人群', draft.audiences],
    ['年龄段', draft.ageRange],
    ['客户单次消费水平', draft.priceRange],
    ['地域', draft.regions],
    ['客户困扰', draft.clientPainPoints],
    ['客户触发场景', draft.clientSituations],
    ['障碍', draft.clientObstacles],
    ['希望建立的形象', draft.desiredImage],
    ['付费情况', PAID_STATUS_OPTIONS.find((item) => item.value === draft.paidStatus)?.label ?? draft.paidStatus],
    ['产品/服务', draft.products],
    ['交付方式与边界', draft.delivery],
    [
      '账号目标',
      draft.accountGoals.map((id) => ACCOUNT_GOALS.find((item) => item.value === id)?.label ?? id).join('、'),
    ],
    ['工作经历', draft.workExperience],
    ['教育/培训/认证', draft.education],
    ['擅长的事', draft.strengths],
    ['代表案例', draft.cases],
    ['工作方法', draft.methods],
    ['竞品/替代方案', draft.competitors],
    ['真实差异', draft.differentiation],
    ['计划经营平台', draft.platforms],
    ['关键词', [draft.keyword1, draft.keyword2, draft.keyword3].filter(Boolean).join(' / ')],
    ['长期经营主题', draft.contentThemes],
    ['人设红线', draft.personaRedlines],
    ['内容红线', draft.contentRedlines],
    ['风格红线', draft.styleRedlines],
    ['表达禁忌', draft.taboos],
    ['补充资料', draft.additionalInfo],
    ['来源说明', draft.sources],
  ]
}

export function normalizePersonaProfile(raw: unknown): PersonaProfile {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const str = (key: string): string => (typeof value[key] === 'string' ? (value[key] as string).slice(0, PROFILE_TEXT_MAX) : '')
  const goals = Array.isArray(value.accountGoals)
    ? Array.from(new Set(
        value.accountGoals.filter(
          (item): item is string => typeof item === 'string' && ACCOUNT_GOALS.some((goal) => goal.value === item),
        ),
      ))
    : []
  const paid = typeof value.paidStatus === 'string' && PAID_STATUS_OPTIONS.some((item) => item.value === value.paidStatus)
    ? value.paidStatus
    : ''
  return {
    industry: str('industry'),
    role: str('role'),
    primaryBusiness: str('primaryBusiness'),
    targetClients: str('targetClients'),
    clientPainPoints: str('clientPainPoints'),
    desiredImage: str('desiredImage'),
    additionalInfo: str('additionalInfo'),
    cases: str('cases'),
    taboos: str('taboos'),
    sources: str('sources'),
    publicName: str('publicName'),
    occupation: str('occupation'),
    workExperience: str('workExperience'),
    strengths: str('strengths'),
    education: str('education'),
    audiences: str('audiences'),
    clientSituations: str('clientSituations'),
    paidStatus: paid,
    products: str('products'),
    delivery: str('delivery'),
    accountGoals: goals,
    methods: str('methods'),
    competitors: str('competitors'),
    differentiation: str('differentiation'),
    platforms: str('platforms'),
    keyword1: str('keyword1'),
    keyword2: str('keyword2'),
    keyword3: str('keyword3'),
    contentThemes: str('contentThemes'),
    personaRedlines: str('personaRedlines'),
    contentRedlines: str('contentRedlines'),
    styleRedlines: str('styleRedlines'),
    memoryConfirm: value.memoryConfirm === true,
    memorySuggestion: value.memorySuggestion === true,
    ageRange: str('ageRange'),
    priceRange: str('priceRange'),
    regions: str('regions'),
    clientObstacles: str('clientObstacles'),
  }
}

export function normalizeModuleValues(raw: unknown): ModuleValues {
  const source = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const values = {} as ModuleValues
  for (const def of MODULE_DEFS) {
    const rawModule = source[def.id]
    const record = rawModule && typeof rawModule === 'object' ? (rawModule as Record<string, unknown>) : {}
    const fields: Record<string, string> = {}
    for (const label of def.fields) {
      fields[label] = typeof record[label] === 'string' ? (record[label] as string).slice(0, MODULE_VALUE_MAX) : ''
    }
    values[def.id] = fields
  }
  return values
}

export function normalizePersonaDraft(raw: unknown, context?: StudioPageProps['context']): PersonaDraft {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const profileSource = value.profile !== undefined
    ? value.profile
    : value.modules === undefined ? value : {}
  const rawMaterials = Array.isArray(value.materialIds) ? value.materialIds : []
  const availableMaterials = context && Array.isArray(context.materials)
    ? new Set(context.materials.map((ref) => ref.id))
    : null
  const materialIds: string[] = []
  for (const item of rawMaterials) {
    if (typeof item !== 'string') continue
    const id = item.trim().slice(0, 160)
    if (!id || materialIds.includes(id)) continue
    if (availableMaterials && !availableMaterials.has(id)) continue
    materialIds.push(id)
    if (materialIds.length >= 50) break
  }
  const mode: PersonaMode = value.mode === 'advanced' ? 'advanced' : 'simple'
  const phase: PersonaPhase = value.phase === 'select' || value.phase === 'profile' ? value.phase : 'questionnaire'
  const selectedPositioning = typeof value.selectedPositioning === 'string' && POSITIONING_IDS.includes(value.selectedPositioning as PositioningId)
    ? (value.selectedPositioning as PositioningId)
    : ''
  const selectedPackaging = typeof value.selectedPackaging === 'string' && PACKAGING_IDS.includes(value.selectedPackaging as PackagingId)
    ? (value.selectedPackaging as PackagingId)
    : ''
  const knowledgeDoc = extractVerifiedKnowledgeDoc(value.knowledgeDoc)
  const documentDraft = extractDocumentDraft(value.documentDraft)
  const memoryProposal = extractMemoryProposalReceipt(value.memoryProposal)
  const rawIntroConfirmed = value.introConfirmed
  const rawIntroSource = value.introSource
  return {
    profile: normalizePersonaProfile(profileSource),
    modules: normalizeModuleValues(value.modules ?? value.moduleValues),
    mode,
    phase,
    ...(typeof value.cardId === 'string' && value.cardId.trim()
      ? { cardId: value.cardId.trim().slice(0, 64) }
      : {}),
    ...(value.temporary === true ? { temporary: true } : {}),
    ...(typeof value.assistantOpening === 'string' && value.assistantOpening.trim()
      ? { assistantOpening: value.assistantOpening.trim().slice(0, 500) }
      : {}),
    ...(typeof value.assistantOpeningSource === 'string' && value.assistantOpeningSource.trim()
      ? { assistantOpeningSource: value.assistantOpeningSource.trim().slice(0, 200) }
      : {}),
    personaRefId: typeof value.personaRefId === 'string' ? value.personaRefId.slice(0, 160) : '',
    productRefId: typeof value.productRefId === 'string' ? value.productRefId.slice(0, 160) : '',
    materialIds,
    injectOn: value.injectOn === true,
    selectedPositioning,
    selectedPackaging,
    // 旧候选分支已删除：历史草稿中的 candidates 读取时丢弃，不再恢复为可采用候选。
    candidates: [],
    ...(knowledgeDoc ? { knowledgeDoc } : {}),
    ...(documentDraft ? { documentDraft } : {}),
    ...(memoryProposal ? { memoryProposal } : {}),
    ...(typeof value.intro === 'string' && value.intro.trim()
      ? { intro: value.intro.slice(0, PROFILE_TEXT_MAX) }
      : {}),
    ...(Array.isArray(rawIntroConfirmed)
      ? { introConfirmed: Array.from({ length: 12 }, (_, i) => rawIntroConfirmed[i] === true) }
      : {}),
    ...(Array.isArray(rawIntroSource)
      ? { introSource: Array.from({ length: 12 }, (_, i) => {
          const item = rawIntroSource[i]
          return item === INTRO_SOURCE_FROM_USER || item === INTRO_SOURCE_SUGGESTED ? item : ''
        }) }
      : {}),
  }
}
