/**
 * Restored main-branch styled 人设账号卡 studio page.
 *
 * Visual structure is ported from the main branch persona feature (top tabs,
 * mode toggle, 3-step simple / 4-step advanced questionnaire, account-card
 * preview, select view and editable profile modules). The working draft is
 * autosaved to the host-injected StudioHistory storage, AI analysis/rewrite
 * goes through `context.execution.submit`, and AI candidates only reach the
 * editable modules after explicit user adoption. Nothing here writes the
 * knowledge base, MyBrain or a formal profile.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import {
  StudioHistoryView,
  useStudioHistory,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import {
  StudioMemoryError,
  StudioKnowledgeError,
  createStudioMemoryClient,
  createStudioKnowledgeClient,
  type StudioKnowledgeVerifiedDocument,
} from '../../studio-knowledge.ts'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../types.ts'
import restoredCss from './shared/restored.css'
import personaCss from './persona.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarBind,
  RestoredTopbarButton,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'

const PERSONA_PAGE_CSS = `${restoredCss}\n${personaCss}`

/* ------------------------------------------------------------------ */
/* Icons (inline, no new dependency)                                   */
/* ------------------------------------------------------------------ */

type IconProps = { readonly size?: number; readonly className?: string }

function Svg({ size = 16, className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

const IconPersona = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
  </Svg>
)
const IconSparkles = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6z" />
    <path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z" />
  </Svg>
)
const IconPlus = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 5v14M5 12h14" />
  </Svg>
)
const IconChevronDown = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 9l6 6 6-6" />
  </Svg>
)
const IconArrowLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
)
const IconArrowRight = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
)
const IconPanelLeftClose = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="M9 4v16M16 10l-2 2 2 2" />
  </Svg>
)
const IconPencil = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 20l4.2-1 10.6-10.6a2 2 0 0 0-2.8-2.8L5.4 16.2z" />
    <path d="M13.6 6.2l2.8 2.8" />
  </Svg>
)
const IconEye = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.6" />
  </Svg>
)
const IconCopy = (p: IconProps) => (
  <Svg {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Svg>
)
const IconDownload = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14" />
  </Svg>
)
const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
)
const IconList = (p: IconProps) => (
  <Svg {...p}>
    <path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" />
  </Svg>
)

/* ------------------------------------------------------------------ */
/* Static main-branch structure (labels from account-card / zh locale) */
/* ------------------------------------------------------------------ */

type PersonaMode = 'simple' | 'advanced'
type PersonaPhase = 'questionnaire' | 'select' | 'profile'
type PageView = 'work' | 'history'
type ModuleId = 'advantages' | 'audience' | 'positioning' | 'packaging' | 'redlines'
type PositioningId = 'A' | 'B' | 'C'
type PackagingId = 'professional' | 'warm' | 'differentiated'
type ModuleValues = Record<ModuleId, Record<string, string>>
type ModuleDrafts = Partial<Record<ModuleId, Record<string, string>>>

const POSITIONING_IDS: readonly PositioningId[] = ['A', 'B', 'C']
const POSITIONING_LABELS: Record<PositioningId, string> = {
  A: '专业权威型',
  B: '垂直细分型',
  C: '实战差异化型',
}
const PACKAGING_IDS: readonly PackagingId[] = ['professional', 'warm', 'differentiated']
const PACKAGING_LABELS: Record<PackagingId, string> = {
  professional: '专业型',
  warm: '亲和型',
  differentiated: '差异化型',
}

const POSITIONING_FIELDS = [
  '基础身份',
  '核心优势',
  '精准用户',
  '核心需求',
  '细分赛道',
  '差异化价值',
  '可信背书',
  '产品承接',
  '一句话专业定位',
  '三个人格标签',
  '一句记忆点表达',
] as const
const PACKAGING_FIELDS = ['账号昵称建议', '账号简介', '置顶内容主题'] as const
const AUDIENCE_FIELDS = [
  '核心客户',
  '典型场景',
  '三大痛点',
  '当前替代方案及其不足',
  '购买动机',
] as const
const ADVANTAGE_FIELDS = ['真实优势', '可放大的竞争力'] as const
const REDLINE_FIELDS = ['人设红线', '内容红线', '风格红线'] as const

const MODULE_DEFS: ReadonlyArray<{
  readonly id: ModuleId
  readonly num: string
  readonly title: string
  readonly fields: readonly string[]
}> = [
  { id: 'advantages', num: '01', title: '人物优势', fields: ADVANTAGE_FIELDS },
  { id: 'audience', num: '02', title: '目标人群与需求', fields: AUDIENCE_FIELDS },
  { id: 'positioning', num: '03', title: '人设定位方案', fields: POSITIONING_FIELDS },
  { id: 'packaging', num: '04', title: '账号包装建议', fields: PACKAGING_FIELDS },
  { id: 'redlines', num: '05', title: '禁止事项与表达红线', fields: REDLINE_FIELDS },
]

const SIMPLE_STEPS = [
  { id: 'identity', label: '亮相', title: '先亮个相', lead: '把下面这句话补完整，让别人一眼知道你是谁。' },
  { id: 'business', label: '本事', title: '说说你的本事', lead: '讲清楚你提供什么，以及主要服务谁。' },
  { id: 'edge', label: '锋芒', title: '亮出你的锋芒', lead: '补充优势和资料，让其他创作工具更了解你。' },
] as const

const ADVANCED_STEPS = [
  {
    id: 'identity',
    label: '身份经历',
    title: '第 1 页｜身份与经历',
    lead: '公开姓名、职业身份、经历、擅长与案例。',
  },
  {
    id: 'audience',
    label: '用户与产品',
    title: '第 2 页｜用户与产品',
    lead: '服务人群、付费情况、产品服务与账号目标。',
  },
  {
    id: 'method',
    label: '方法差异',
    title: '第 3 页｜方法与差异',
    lead: '工作方法、竞品与真实差异。',
  },
  {
    id: 'account',
    label: '账号表达',
    title: '第 4 页｜账号与表达',
    lead: '平台、关键词、内容主题与表达红线。',
  },
] as const

const INDUSTRY_OPTIONS = [
  '内容创作与营销',
  '教育培训',
  '零售与电商',
  '软件与信息技术服务',
  '金融与保险',
  '工业制造',
  '医疗健康',
  '专业服务与咨询',
  '农业',
  '物流与交通运输',
  '文旅、住宿与餐饮',
  '政务与公共服务',
] as const
const ROLE_OPTIONS = [
  '企业经营者 / 创业者',
  '内容创作者',
  '运营人员',
  '市场营销人员',
  '咨询顾问 / 教练',
  '教师 / 培训师',
  '销售人员',
  '设计师',
  '自由职业者',
  '团队管理者',
] as const

const ACCOUNT_GOALS: ReadonlyArray<{ readonly value: string; readonly label: string }> = [
  { value: 'consult', label: '获取咨询' },
  { value: 'service', label: '销售服务' },
  { value: 'product', label: '销售产品' },
  { value: 'influence', label: '建立影响力' },
  { value: 'other', label: '其他' },
]
const PAID_STATUS_OPTIONS: ReadonlyArray<{ readonly value: string; readonly label: string }> = [
  { value: 'yes', label: '有付费客户' },
  { value: 'none', label: '暂无付费客户' },
  { value: 'unsure', label: '暂不确定' },
]

/* ------------------------------------------------------------------ */
/* Local draft model                                                   */
/* ------------------------------------------------------------------ */

interface PersonaProfile {
  // Simple mode (main ProfileFormView) + shared profile fields.
  industry: string
  role: string
  primaryBusiness: string
  targetClients: string
  clientPainPoints: string
  desiredImage: string
  additionalInfo: string
  cases: string
  taboos: string
  sources: string
  // Advanced mode (main PersonaQuestionnaireView, trimmed to one screen per step).
  publicName: string
  occupation: string
  workExperience: string
  strengths: string
  education: string
  audiences: string
  clientSituations: string
  paidStatus: string
  products: string
  delivery: string
  accountGoals: string[]
  methods: string
  competitors: string
  differentiation: string
  platforms: string
  keyword1: string
  keyword2: string
  keyword3: string
  contentThemes: string
  personaRedlines: string
  contentRedlines: string
  styleRedlines: string
  // Current-branch memory boundary capability (local only, never written).
  memoryConfirm: boolean
  memorySuggestion: boolean
}

function emptyDraft(): PersonaProfile {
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
  }
}

const EXAMPLE_DRAFT: Partial<PersonaProfile> = {
  industry: '内容营销',
  role: '内容运营顾问',
  primaryBusiness: '为小团队提供选题梳理与内容流程咨询',
  targetClients: '刚开始做短视频的小微企业主',
  clientPainPoints: '选题乱、表达口径不统一',
  desiredImage: '专业、亲切，不夸大结果',
  additionalInfo: '曾协助团队整理选题流程，日常分享内容策划方法。',
  publicName: '示例名称（占位）',
  occupation: '内容营销领域的内容运营顾问，从业 5 年',
  audiences: '刚开始做短视频的小微企业主',
  products: '选题梳理与内容流程咨询',
  delivery: '按周期沟通并交付选题表与内容流程建议；不承诺播放量。',
}

function emptyModuleValues(): ModuleValues {
  const values = {} as ModuleValues
  for (const def of MODULE_DEFS) {
    values[def.id] = Object.fromEntries(def.fields.map((label) => [label, ''])) as Record<string, string>
  }
  return values
}

function initDraftFromContext(context: StudioPageProps['context']): PersonaProfile {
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

function initPersonaRef(context: StudioPageProps['context']): string {
  const refs = context?.personas ?? []
  const wanted = context?.prefill?.personaRefId ?? context?.defaultPersonaId ?? ''
  return refs.some((ref) => ref.id === wanted) ? String(wanted) : ''
}

function initProductRef(context: StudioPageProps['context']): string {
  const refs = context?.products ?? []
  const wanted = context?.prefill?.productRefId ?? context?.defaultProductId ?? ''
  return refs.some((ref) => ref.id === wanted) ? String(wanted) : ''
}

/** Materials are opt-in: only an explicit prefill may select any by default. */
function initMaterialIds(context: StudioPageProps['context']): string[] {
  const raw = context?.prefill?.params?.materialIds ?? context?.prefill?.params?.materialRefIds ?? ''
  if (typeof raw !== 'string' || !raw.trim()) return []
  const tokens = Array.from(new Set(raw.split(/[,\s，]+/).map((item) => item.trim()).filter(Boolean)))
  const available = new Set((context?.materials ?? []).map((ref) => ref.id))
  return Array.isArray(context?.materials) ? tokens.filter((id) => available.has(id)) : tokens
}

function formatRef(ref: StudioReference): string {
  return `${ref.label}（ID ${ref.id}${ref.version ? ` · 版本 ${ref.version}` : ''}）`
}

function findRef(refs: readonly StudioReference[] | undefined, id: string): StudioReference | null {
  if (!id) return null
  return refs?.find((ref) => ref.id === id) ?? null
}

/* ------------------------------------------------------------------ */
/* Durable draft snapshot / AI candidate helpers                       */
/* ------------------------------------------------------------------ */

type PersonaAiState = 'idle' | 'running' | 'pending' | 'completed' | 'cancelled' | 'error'

const PROFILE_TEXT_MAX = 4000
const MODULE_VALUE_MAX = 4000
const MAX_PERSONA_CANDIDATES = 60

interface PersonaAiCandidate {
  readonly id: string
  readonly moduleId: ModuleId | ''
  readonly field: string
  readonly text: string
  readonly selected: boolean
  readonly note?: string
}

interface VerifiedKnowledgeDoc {
  readonly rel: string
  readonly hash: string
  readonly revision: number
  readonly libraryId: string
}

interface PersonaMemoryProposalReceipt {
  readonly proposalId: string
  readonly status: string
  readonly title: string
  readonly entityId: string
  readonly entityName: string
  readonly createdAt: string
}

interface MemoryEntityCandidate {
  readonly id: string
  readonly name: string
  readonly status: string
  readonly description: string
}

interface MemoryProposalSummary {
  readonly id: string
  readonly status: string
  readonly title: string
}

interface MemoryAttemptKeys {
  readonly signature: string
  readonly requestId: string
  readonly idempotencyKey: string
}

/**
 * Persisted working draft for the persona page: questionnaire profile, the
 * five editable modules (including adopted AI suggestions), refs/IDs and the
 * current un-adopted AI candidates. No AI candidate is written into modules
 * until the user explicitly adopts it.
 */
interface PersonaDraft {
  readonly profile: PersonaProfile
  readonly modules: ModuleValues
  readonly mode: PersonaMode
  readonly phase: PersonaPhase
  readonly personaRefId: string
  readonly productRefId: string
  readonly materialIds: string[]
  readonly injectOn: boolean
  readonly selectedPositioning: PositioningId | ''
  readonly selectedPackaging: PackagingId | ''
  readonly candidates: PersonaAiCandidate[]
  readonly knowledgeDoc?: VerifiedKnowledgeDoc
  readonly memoryProposal?: PersonaMemoryProposalReceipt
}

function extractVerifiedKnowledgeDoc(raw: unknown): VerifiedKnowledgeDoc | null {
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

function extractMemoryProposalReceipt(raw: unknown): PersonaMemoryProposalReceipt | null {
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

function profilePairs(draft: PersonaProfile): Array<[string, string]> {
  return [
    ['公开姓名/昵称', draft.publicName],
    ['行业', draft.industry],
    ['职业身份', draft.role],
    ['职业身份/行业/细分/年限', draft.occupation],
    ['主要业务', draft.primaryBusiness],
    ['目标客户', draft.targetClients],
    ['目标人群', draft.audiences],
    ['客户困扰', draft.clientPainPoints],
    ['客户触发场景', draft.clientSituations],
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

function normalizePersonaProfile(raw: unknown): PersonaProfile {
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
  }
}

function normalizeModuleValues(raw: unknown): ModuleValues {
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

function normalizePersonaCandidates(raw: unknown): PersonaAiCandidate[] {
  if (!Array.isArray(raw)) return []
  const out: PersonaAiCandidate[] = []
  const seen = new Set<string>()
  for (let index = 0; index < raw.length && out.length < MAX_PERSONA_CANDIDATES; index += 1) {
    const item = raw[index]
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const moduleId = typeof record.moduleId === 'string' && MODULE_DEFS.some((def) => def.id === record.moduleId)
      ? (record.moduleId as ModuleId)
      : ''
    const def = moduleId ? MODULE_DEFS.find((entry) => entry.id === moduleId) : undefined
    const field = def && typeof record.field === 'string' && def.fields.includes(record.field) ? record.field : (def ? def.fields[0] ?? '' : '')
    const text = typeof record.text === 'string' ? record.text.slice(0, MODULE_VALUE_MAX) : ''
    if (!text.trim()) continue
    let id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 160) : `ai-cand-${index + 1}`
    while (seen.has(id)) id = `${id}-${index + 1}`
    seen.add(id)
    const note = typeof record.note === 'string' && record.note.trim() ? record.note.trim().slice(0, 200) : ''
    out.push({
      id,
      moduleId,
      field,
      text,
      selected: record.selected !== false,
      ...(note ? { note } : {}),
    })
  }
  return out
}

function normalizePersonaDraft(raw: unknown, context?: StudioPageProps['context']): PersonaDraft {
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
  const memoryProposal = extractMemoryProposalReceipt(value.memoryProposal)
  return {
    profile: normalizePersonaProfile(profileSource),
    modules: normalizeModuleValues(value.modules ?? value.moduleValues),
    mode,
    phase,
    personaRefId: typeof value.personaRefId === 'string' ? value.personaRefId.slice(0, 160) : '',
    productRefId: typeof value.productRefId === 'string' ? value.productRefId.slice(0, 160) : '',
    materialIds,
    injectOn: value.injectOn === true,
    selectedPositioning,
    selectedPackaging,
    candidates: normalizePersonaCandidates(value.candidates),
    ...(knowledgeDoc ? { knowledgeDoc } : {}),
    ...(memoryProposal ? { memoryProposal } : {}),
  }
}

function personaTitleOf(data: PersonaDraft): string {
  return data.profile.publicName.trim() || data.profile.role.trim() || data.profile.industry.trim() || '人设账号卡草稿'
}

function personaSummaryOf(data: PersonaDraft): string {
  let filled = 0
  for (const def of MODULE_DEFS) {
    for (const label of def.fields) {
      if ((data.modules[def.id]?.[label] ?? '').trim()) filled += 1
    }
  }
  const parts = [`${filled} 项模块内容`]
  if (data.selectedPositioning) parts.push(`定位 ${data.selectedPositioning}`)
  if (data.selectedPackaging) parts.push(`包装 ${PACKAGING_LABELS[data.selectedPackaging]}`)
  if (data.candidates.length > 0) parts.push(`${data.candidates.length} 条候选`)
  if (data.knowledgeDoc) parts.push('含已验证知识库原件')
  return parts.join(' · ')
}

function moduleValuesText(moduleValues: ModuleValues): string {
  const lines: string[] = []
  for (const def of MODULE_DEFS) {
    const rows = def.fields
      .map((label) => ({ label, value: (moduleValues[def.id]?.[label] ?? '').trim() }))
      .filter((row) => row.value)
    if (rows.length === 0) continue
    lines.push(`${def.title}：`)
    for (const row of rows) lines.push(`- ${row.label}：${row.value}`)
  }
  return lines.join('\n')
}

function personaReferenceText(data: PersonaDraft): string {
  const hasModules = MODULE_DEFS.some((def) =>
    def.fields.some((label) => Boolean((data.modules[def.id]?.[label] ?? '').trim())),
  )
  if (hasModules) return composeModuleMarkdown(data.modules, data.selectedPositioning, data.selectedPackaging)
  const pairs = profilePairs(data.profile).filter(([, value]) => value.trim())
  if (pairs.length === 0) return ''
  return [personaTitleOf(data), ...pairs.map(([label, value]) => `${label}：${value.trim()}`)].join('\n')
}

function personaAiSourceOf(outcome: StudioExecutionOutcome): StudioHistoryEntry<PersonaDraft>['source'] {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
}

function personaArchiveDefaultName(rawName: string, fallback: string): string {
  const base = (rawName.trim() || fallback)
    .replace(/[\\/:*?"<>|\r\n]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
  return base || fallback
}

function verifiedPersonaDocFromReceipt(receipt: StudioKnowledgeVerifiedDocument): VerifiedKnowledgeDoc {
  const doc = extractVerifiedKnowledgeDoc(receipt)
  if (!doc) {
    throw new StudioKnowledgeError('保存回执缺少位置、哈希、修订或知识库标识，无法确认写入结果。', 502, 'VERIFY_FAILED', 'retry')
  }
  return doc
}

function describePersonaKnowledgeError(error: unknown, mode: 'create' | 'update'): string {
  const code = error && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : ''
  const status = error && typeof error === 'object' && typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null
  const action = mode === 'update' ? '更新知识库原件' : '保存到知识库'
  switch (code) {
    case 'HASH_CONFLICT':
      return '知识库原件已被外部修改（HASH_CONFLICT），未覆盖原件；当前表单已保留，请先核对知识库原件再决定是否另存或更新。'
    case 'LIBRARY_CHANGED':
      return '保存期间知识库已切换（LIBRARY_CHANGED），未确认写入；当前表单已保留，请重新读取知识库后再保存。'
    case 'VERIFY_FAILED':
      return '保存后回读校验失败（VERIFY_FAILED），无法确认原件内容、哈希或修订一致；当前表单已保留，请核对知识库原件。'
    case 'ALREADY_EXISTS':
      return '目标目录下已存在同名知识库文档（ALREADY_EXISTS）；请修改目录或文件名，或打开原件后使用更新。当前表单已保留。'
    case 'DOCUMENT_MISSING':
    case 'DOCUMENT_NOT_FOUND':
      return '知识库原件已不存在或当前知识库已变化，未更新；当前表单已保留。可另存为新的知识库文档。'
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return '连接不到当前空间的知识库服务（离线或服务不可用），未保存；当前表单已保留，请稍后重试。'
    case 'ABORTED':
      return '知识库请求已取消，未确认写入；当前表单已保留。'
    default: {
      const detail = error instanceof Error && error.message.trim()
        ? error.message.trim()
        : (status === 0 ? '连接不到当前空间的知识库服务（离线或服务不可用）' : '请稍后重试')
      return `${action}失败${code ? `（${code}）` : ''}：${detail}；当前表单已保留。`
    }
  }
}

/** Deterministic Markdown archive built only from the current persona draft facts. */
function buildPersonaArchiveMarkdown(data: PersonaDraft): string {
  const lines: string[] = [
    `# ${personaTitleOf(data)}`,
    '',
    '> 由人设账号卡页面显式保存到当前空间知识库；未填写字段保留为“待补充”，不自动补全，不写入 MyBrain 或长期记忆。',
    '',
    '## 问卷与基础信息',
    ...profilePairs(data.profile).map(([label, value]) => `- ${label}：${value.trim() || '（待补充）'}`),
    '',
    composeModuleMarkdown(data.modules, data.selectedPositioning, data.selectedPackaging).replace(/^# .*\n+/, ''),
  ]
  if (data.knowledgeDoc) {
    lines.push('', `- 已验证知识库原件（更新前）：${data.knowledgeDoc.rel}`)
  }
  return `${lines.join('\n').trimEnd()}\n`
}

/* ------------------------------------------------------------------ */
/* MyBrain pending-proposal helpers                                    */
/* ------------------------------------------------------------------ */

const PERSONA_PROPOSAL_TITLE_MAX = 200
const PERSONA_PROPOSAL_BODY_MAX = 60000
const PERSONA_PROPOSAL_SOURCE_MAX = 20000
const PERSONA_MEMORY_ENTITY_NAME_MAX = 80

function limitProposalText(text: string, maxLength: number, note: string): string {
  if (text.length <= maxLength) return text
  if (note.length >= maxLength) return text.slice(0, maxLength)
  return `${text.slice(0, maxLength - note.length).trimEnd()}${note}`
}

function proposalModuleHeading(
  def: (typeof MODULE_DEFS)[number],
  positioning: PositioningId | '',
  packaging: PackagingId | '',
): string {
  let heading = def.title
  if (def.id === 'advantages') heading = '一、人物优势'
  if (def.id === 'audience') heading = '二、目标人群与需求'
  if (def.id === 'positioning') {
    heading = positioning
      ? `三、人设定位方案｜方案 ${positioning}：${POSITIONING_LABELS[positioning]}`
      : '三、人设定位方案'
  }
  if (def.id === 'packaging') {
    heading = packaging ? `四、账号包装建议｜${PACKAGING_LABELS[packaging]}` : '四、账号包装建议'
  }
  if (def.id === 'redlines') heading = '五、禁止事项与表达红线'
  return heading
}

function buildPersonaProposalTitle(data: PersonaDraft): string {
  const title = `人设记忆提案｜${personaTitleOf(data)}`
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return limitProposalText(title || '人设记忆提案', PERSONA_PROPOSAL_TITLE_MAX, '…')
}

/** Deterministic proposal body: only current page facts/selected text plus source notes. */
function buildPersonaProposalBody(data: PersonaDraft): string {
  const lines: string[] = [
    '以下内容整理自当前人设账号卡创作草稿，仅作为待本人确认的记忆提案素材，不代表正式记忆或已生效人设。',
    '',
    '## 基础信息',
  ]
  const filledProfile = profilePairs(data.profile).filter(([, value]) => value.trim())
  if (filledProfile.length === 0) {
    lines.push('- （基础信息尚未填写）')
  } else {
    for (const [label, value] of filledProfile) {
      lines.push(`- ${label}：${value.trim().replace(/\r?\n+/g, '\n  ')}`)
    }
  }
  const directions: string[] = []
  if (data.selectedPositioning) {
    directions.push(`- 已选定位方案：方案 ${data.selectedPositioning}：${POSITIONING_LABELS[data.selectedPositioning]}`)
  }
  if (data.selectedPackaging) {
    directions.push(`- 已选账号包装：${PACKAGING_LABELS[data.selectedPackaging]}`)
  }
  if (directions.length > 0) {
    lines.push('', '## 已选方向', ...directions)
  }
  lines.push('', '## 人设模块')
  let hasModuleContent = false
  for (const def of MODULE_DEFS) {
    const rows = def.fields
      .map((label) => ({ label, value: (data.modules[def.id]?.[label] ?? '').trim() }))
      .filter((row) => row.value)
    if (rows.length === 0) continue
    hasModuleContent = true
    lines.push('', `### ${proposalModuleHeading(def, data.selectedPositioning, data.selectedPackaging)}`)
    for (const row of rows) {
      lines.push(`- ${row.label}：${row.value.replace(/\r?\n+/g, '\n  ')}`)
    }
  }
  if (!hasModuleContent) lines.push('- （人设模块尚未填写）')
  lines.push(
    '',
    '---',
    '来源：当前人设账号卡创作草稿（由用户手动整理/编辑后提交）。提交后只创建待本人确认提案；需本人在记忆页审核，本页不执行审核，也不会自动写入正式记忆、不会自动采用或注入。',
  )
  return limitProposalText(
    `${lines.join('\n').trimEnd()}\n`,
    PERSONA_PROPOSAL_BODY_MAX,
    '\n\n（正文超过长度上限，已截断；请精简后重新提交。）\n',
  )
}

/** Raw source text sent alongside the proposal for later human review. */
function buildPersonaProposalSourceText(data: PersonaDraft): string {
  const lines: string[] = [`来源：当前人设账号卡创作草稿｜${personaTitleOf(data)}`]
  for (const [label, value] of profilePairs(data.profile)) {
    if (value.trim()) lines.push(`${label}：${value.trim()}`)
  }
  for (const def of MODULE_DEFS) {
    for (const label of def.fields) {
      const value = (data.modules[def.id]?.[label] ?? '').trim()
      if (value) lines.push(`${def.title} / ${label}：${value}`)
    }
  }
  if (data.selectedPositioning) {
    lines.push(`已选定位方案：${data.selectedPositioning}：${POSITIONING_LABELS[data.selectedPositioning]}`)
  }
  if (data.selectedPackaging) {
    lines.push(`已选账号包装：${PACKAGING_LABELS[data.selectedPackaging]}`)
  }
  lines.push('备注：以上只来自当前页面人设草稿，未包含未采用的 AI 候选建议。')
  return limitProposalText(
    lines.join('\n'),
    PERSONA_PROPOSAL_SOURCE_MAX,
    '\n（来源文本超过长度上限，已截断。）',
  )
}

function buildPersonaMemoryEntityName(data: PersonaDraft): string {
  return limitProposalText(
    personaTitleOf(data).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim() || '人设账号卡草稿',
    PERSONA_MEMORY_ENTITY_NAME_MAX,
    '…',
  )
}

function parseMemorySnapshot(raw: unknown): {
  entities: MemoryEntityCandidate[]
  proposals: MemoryProposalSummary[]
} | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const record = raw as Record<string, unknown>
  const rawEntities = Array.isArray(record.entities) ? record.entities : []
  const seen = new Set<string>()
  const entities: MemoryEntityCandidate[] = []
  for (const item of rawEntities) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const entity = item as Record<string, unknown>
    if (entity.type !== 'persona') continue
    const id = typeof entity.id === 'string' ? entity.id.trim() : ''
    if (!id || seen.has(id)) continue
    const status = typeof entity.status === 'string' && entity.status.trim() ? entity.status.trim() : 'active'
    if (status === 'archived') continue
    const name = typeof entity.name === 'string' && entity.name.trim() ? entity.name.trim() : id
    seen.add(id)
    entities.push({
      id: id.slice(0, 64),
      name: name.slice(0, PERSONA_MEMORY_ENTITY_NAME_MAX),
      status,
      description: typeof entity.description === 'string' ? entity.description.trim().slice(0, 240) : '',
    })
  }
  const rawProposals = Array.isArray(record.proposals) ? record.proposals : []
  const proposals: MemoryProposalSummary[] = []
  for (const item of rawProposals) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue
    const proposal = item as Record<string, unknown>
    const id = typeof proposal.id === 'string' ? proposal.id.trim() : ''
    const status = typeof proposal.status === 'string' ? proposal.status.trim() : ''
    if (!id || !status) continue
    const proposed = proposal.proposed && typeof proposal.proposed === 'object' && !Array.isArray(proposal.proposed)
      ? proposal.proposed as Record<string, unknown>
      : null
    const title = proposed && typeof proposed.title === 'string' ? proposed.title.slice(0, 200) : ''
    proposals.push({ id: id.slice(0, 160), status: status.slice(0, 32), title })
  }
  return { entities, proposals }
}

function extractCreatedPersonaEntity(raw: unknown): MemoryEntityCandidate | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const entityValue = (raw as Record<string, unknown>).entity
  if (!entityValue || typeof entityValue !== 'object' || Array.isArray(entityValue)) return null
  const entity = entityValue as Record<string, unknown>
  const id = typeof entity.id === 'string' ? entity.id.trim() : ''
  if (!id || !/^per_[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(id)) return null
  if (entity.type !== undefined && entity.type !== 'persona') return null
  const name = typeof entity.name === 'string' && entity.name.trim() ? entity.name.trim() : id
  return {
    id,
    name: name.slice(0, PERSONA_MEMORY_ENTITY_NAME_MAX),
    status: typeof entity.status === 'string' && entity.status.trim() ? entity.status.trim() : 'active',
    description: typeof entity.description === 'string' ? entity.description.trim().slice(0, 240) : '',
  }
}

function parseProposalCreateResult(
  raw: unknown,
  fallbackTitle: string,
  entity: MemoryEntityCandidate,
): { receipt: PersonaMemoryProposalReceipt; created: boolean } | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const result = raw as Record<string, unknown>
  const proposalValue = result.proposal
  if (!proposalValue || typeof proposalValue !== 'object' || Array.isArray(proposalValue)) return null
  const proposal = proposalValue as Record<string, unknown>
  const proposalId = typeof proposal.id === 'string' ? proposal.id.trim() : ''
  const status = typeof proposal.status === 'string' ? proposal.status.trim() : ''
  if (!proposalId || !status) return null
  const proposed = proposal.proposed && typeof proposal.proposed === 'object' && !Array.isArray(proposal.proposed)
    ? proposal.proposed as Record<string, unknown>
    : null
  const proposedTitle = proposed && typeof proposed.title === 'string'
    ? proposed.title
    : ''
  const receipt: PersonaMemoryProposalReceipt = {
    proposalId: proposalId.slice(0, 160),
    status: status.slice(0, 32),
    title: (proposedTitle || fallbackTitle).slice(0, 200),
    entityId: entity.id,
    entityName: entity.name,
    createdAt: typeof proposal.createdAt === 'string' ? proposal.createdAt.trim().slice(0, 64) : '',
  }
  return { receipt, created: result.created === true }
}

function describeMemoryError(error: unknown, action: string): string {
  const code = error && typeof error === 'object' && typeof (error as { code?: unknown }).code === 'string'
    ? (error as { code: string }).code
    : ''
  const detail = error instanceof Error && error.message.trim() ? error.message.trim() : ''
  switch (code) {
    case 'NETWORK_ERROR':
    case 'TIMEOUT':
      return `无法连接当前空间的记忆服务（离线或服务不可用），${action}未完成；当前人设草稿已保留，请检查连接后重试。`
    case 'INVALID_INPUT':
      return `记忆服务拒绝了${action}请求（INVALID_INPUT）${detail ? `：${detail}` : ''}；当前人设草稿已保留，请核对必填字段后重试。`
    case 'REQUEST_CONFLICT':
      return `记忆服务报告请求冲突（REQUEST_CONFLICT）${detail ? `：${detail}` : ''}；当前人设草稿已保留，未确认写入。`
    case 'NOT_FOUND':
      return `记忆服务未找到要操作的对象（NOT_FOUND）${detail ? `：${detail}` : ''}；当前人设草稿已保留，请重新读取记忆库后再试。`
    case 'STORAGE_UNAVAILABLE':
    case 'INTERNAL_ERROR':
      return `记忆服务暂时不可用（${code}）${detail ? `：${detail}` : ''}；${action}未完成，当前人设草稿已保留，请稍后重试。`
    default:
      return `${action}失败${code ? `（${code}）` : ''}${detail ? `：${detail}` : ''}；未确认写入，当前人设草稿已保留。`
  }
}

function newMemoryRequestId(): string {
  const cryptoValue = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
  if (cryptoValue && typeof cryptoValue.randomUUID === 'function') return cryptoValue.randomUUID()
  const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
  return template.replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16)
    const digit = char === 'x' ? value : (value & 0x3) | 0x8
    return digit.toString(16)
  })
}

function newMemoryIdempotencyKey(): string {
  return `persona-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

function isTabKey(event: ReactKeyboardEvent<HTMLElement>): boolean {
  return event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'Home' || event.key === 'End'
}

function handleTabKeys<T extends string>(
  event: ReactKeyboardEvent<HTMLElement>,
  values: readonly T[],
  current: T,
  onSelect: (value: T) => void,
): void {
  if (!isTabKey(event)) return
  event.preventDefault()
  const index = Math.max(0, values.indexOf(current))
  let next = index
  if (event.key === 'ArrowLeft') next = (index - 1 + values.length) % values.length
  else if (event.key === 'ArrowRight') next = (index + 1) % values.length
  else if (event.key === 'Home') next = 0
  else next = values.length - 1
  onSelect(values[next])
  const list = event.currentTarget.closest('[role="tablist"]')
  const buttons = list?.querySelectorAll<HTMLElement>('[role="tab"]:not([disabled])')
  const target = buttons?.[next]
  if (target && typeof target.focus === 'function') target.focus()
}

/* ------------------------------------------------------------------ */
/* Shared small pieces                                                 */
/* ------------------------------------------------------------------ */

function FieldShell({
  id,
  label,
  hint,
  required,
  error,
  children,
}: {
  readonly id: string
  readonly label: string
  readonly hint?: string
  readonly required?: boolean
  readonly error?: string
  readonly children: ReactNode
}) {
  return (
    <div className={`persona-field-row${error ? ' is-invalid' : ''}`}>
      <div className="persona-field-head">
        <label className="persona-field-label" htmlFor={id}>
          {label}
          {required ? (
            <em className="persona-field-req" aria-hidden="true">
              *
            </em>
          ) : null}
        </label>
      </div>
      {hint ? <p className="persona-field-hint">{hint}</p> : null}
      {children}
      {error ? (
        <p className="persona-field-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

function RefSingle({
  label,
  refs,
  selectedId,
  onSelect,
  onClear,
  emptyText,
}: {
  readonly label: string
  readonly refs: readonly StudioReference[]
  readonly selectedId: string
  readonly onSelect: (id: string) => void
  readonly onClear: () => void
  readonly emptyText: string
}) {
  const missing = Boolean(selectedId) && !refs.some((ref) => ref.id === selectedId)
  return (
    <div className="persona-ref-section" role="group" aria-label={label}>
      <div className="persona-ref-section__title">
        <span>{label}</span>
        <small>宿主提供 · 可取消引用</small>
      </div>
      {refs.length === 0 ? (
        <p className="persona-ref-empty">{emptyText}</p>
      ) : (
        <ul className="persona-ref-list">
          {refs.map((ref) => {
            const active = selectedId === ref.id
            return (
              <li key={ref.id} className={`persona-ref-item${active ? ' is-active' : ''}`}>
                <span className="persona-ref-item__body">
                  <span className="persona-ref-item__label">
                    {ref.label}
                    {ref.version ? <em className="persona-ref-item__ver">{ref.version}</em> : null}
                  </span>
                  <span className="persona-ref-item__meta">
                    ID {ref.id}
                    {ref.hint ? ` · ${ref.hint}` : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="persona-ref-item__btn"
                  aria-pressed={active}
                  onClick={() => (active ? onClear() : onSelect(ref.id))}
                >
                  {active ? '取消引用' : '引用'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {missing ? (
        <div className="persona-ref-invalid" role="alert">
          <span>原引用已不可用（ID：{selectedId}），可能已被移除或无权访问。</span>
          <button type="button" onClick={onClear}>
            取消引用
          </button>
        </div>
      ) : null}
    </div>
  )
}

function RefMulti({
  label,
  refs,
  selectedIds,
  onToggle,
  emptyText,
}: {
  readonly label: string
  readonly refs: readonly StudioReference[]
  readonly selectedIds: readonly string[]
  readonly onToggle: (id: string) => void
  readonly emptyText: string
}) {
  return (
    <div className="persona-ref-section" role="group" aria-label={label}>
      <div className="persona-ref-section__title">
        <span>{label}</span>
        <small>可多选 · 取消后本次不再引用</small>
      </div>
      {refs.length === 0 ? (
        <p className="persona-ref-empty">{emptyText}</p>
      ) : (
        <ul className="persona-ref-list">
          {refs.map((ref) => {
            const active = selectedIds.includes(ref.id)
            return (
              <li key={ref.id} className={`persona-ref-item${active ? ' is-active' : ''}`}>
                <span className="persona-ref-item__body">
                  <span className="persona-ref-item__label">
                    {ref.label}
                    {ref.version ? <em className="persona-ref-item__ver">{ref.version}</em> : null}
                  </span>
                  <span className="persona-ref-item__meta">
                    ID {ref.id}
                    {ref.hint ? ` · ${ref.hint}` : ''}
                  </span>
                </span>
                <button
                  type="button"
                  className="persona-ref-item__btn"
                  aria-pressed={active}
                  onClick={() => onToggle(ref.id)}
                >
                  {active ? '取消引用' : '引用'}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

function ReferenceBlock({
  context,
  personaRefId,
  productRefId,
  materialIds,
  onSelectPersona,
  onClearPersona,
  onSelectProduct,
  onClearProduct,
  onToggleMaterial,
}: {
  readonly context: StudioPageProps['context']
  readonly personaRefId: string
  readonly productRefId: string
  readonly materialIds: readonly string[]
  readonly onSelectPersona: (id: string) => void
  readonly onClearPersona: () => void
  readonly onSelectProduct: (id: string) => void
  readonly onClearProduct: () => void
  readonly onToggleMaterial: (id: string) => void
}) {
  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []
  return (
    <div className="persona-ref-block" data-restored-refs="persona">
      <div className="persona-ref-head">
        <strong>引用资料</strong>
        <span>来自当前空间；只做本次交接引用，可随时取消，不会写入正式资料。</span>
      </div>
      <RefSingle
        label="人设引用"
        refs={personas}
        selectedId={personaRefId}
        onSelect={onSelectPersona}
        onClear={onClearPersona}
        emptyText="当前空间未提供可引用的人设；可直接手写本地草稿，本页不会伪造已有人设。"
      />
      <RefSingle
        label="关联产品"
        refs={products}
        selectedId={productRefId}
        onSelect={onSelectProduct}
        onClear={onClearProduct}
        emptyText="当前空间未提供产品引用；可选择在「产品定位」页新建本地草稿。"
      />
      <RefMulti
        label="参考资料"
        refs={materials}
        selectedIds={materialIds}
        onToggle={onToggleMaterial}
        emptyText="当前空间未提供可引用的素材或资料。"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Preview card / TOC                                                  */
/* ------------------------------------------------------------------ */

interface PreviewField {
  readonly id: string
  readonly label: string
  readonly value: string
}

function PersonaPreviewCard({
  fields,
  filled,
  total,
  summaryTitle,
  summaryTag,
  stepHint,
  modeLabel,
  refLabel,
  isDefaultRef,
  onCollapse,
}: {
  readonly fields: readonly PreviewField[]
  readonly filled: number
  readonly total: number
  readonly summaryTitle: string
  readonly summaryTag: string
  readonly stepHint: string
  readonly modeLabel: string
  readonly refLabel: string | null
  readonly isDefaultRef: boolean
  readonly onCollapse?: () => void
}) {
  const progressLabel = `已填写 ${filled} / ${total} 项`
  return (
    <section className="persona-profile-card" aria-label="创作者定位预览">
      <header className="persona-profile-card__header">
        <div className="persona-profile-card__eyebrow">
          {onCollapse ? (
            <button
              type="button"
              className="persona-profile-card__collapse"
              aria-label="收起人设卡"
              onClick={onCollapse}
            >
              <IconPanelLeftClose size={15} />
            </button>
          ) : (
            <span className="persona-profile-card__collapseSpacer" aria-hidden="true" />
          )}
          <span className="persona-profile-card__heading">创作者定位</span>
          <div className="persona-profile-card__header-actions">
            {isDefaultRef ? <span className="persona-badge persona-badge--default">默认</span> : null}
            <span className="persona-badge persona-badge--mode">{modeLabel}</span>
          </div>
        </div>
      </header>
      <div className="persona-profile-card__content">
        <div className="persona-profile-card__summary persona-profile-card__summary--static">
          <div className="persona-profile-card__summary-leading">
            <p className="persona-profile-card__summary-title">
              <strong>{summaryTitle}</strong>
            </p>
            <div className="persona-profile-card__summary-meta">
              <span className="persona-profile-card__summary-tag">{summaryTag}</span>
              <span className="persona-profile-card__summary-divider" aria-hidden="true" />
              <span
                className="persona-profile-card__summary-progress"
                role="progressbar"
                aria-label={progressLabel}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={filled}
              >
                {progressLabel}
              </span>
            </div>
          </div>
        </div>
        {refLabel ? (
          <p className="persona-profile-card__refLine">
            引用人设：<strong>{refLabel}</strong>
          </p>
        ) : null}
        {isDefaultRef ? (
          <p className="persona-profile-card__default-hint">
            这是当前空间标注的默认人设；其他创作页会优先引用它。
          </p>
        ) : null}
        <p className="persona-profile-card__step-hint">当前步骤：{stepHint}</p>
        <dl className="persona-profile-card__fields">
          {fields.map((field) => (
            <div key={field.id} className="persona-profile-card__field">
              <dt>{field.label}</dt>
              <dd>{field.value.trim() || <span>待填写</span>}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

function PersonaTocNav({
  selectedPositioning,
  selectedPackaging,
  activeSection,
  onActivate,
  onCollapse,
}: {
  readonly selectedPositioning: PositioningId | ''
  readonly selectedPackaging: PackagingId | ''
  readonly activeSection: ModuleId
  readonly onActivate: (id: ModuleId) => void
  readonly onCollapse?: () => void
}) {
  function jump(id: ModuleId) {
    onActivate(id)
    if (typeof document === 'undefined') return
    document.getElementById(`persona-module-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <section className="persona-toc-nav-card" aria-label="人设文档目录">
      <header className="persona-toc-nav-card__head">
        <div className="persona-toc-nav-card__title-row">
          <div className="persona-toc-nav-card__title">
            <IconList size={16} />
            <span>档案目录导航</span>
          </div>
          {onCollapse ? (
            <button
              type="button"
              className="persona-toc-nav-card__collapse"
              aria-label="收起侧边栏"
              onClick={onCollapse}
            >
              <IconPanelLeftClose size={15} />
            </button>
          ) : null}
        </div>
        <p className="persona-toc-nav-card__lead">点击章节快速跳转定位并查阅或编辑详情</p>
      </header>
      <div className="persona-toc-nav-card__body">
        {selectedPositioning || selectedPackaging ? (
          <div className="persona-toc-overview">
            {selectedPositioning ? (
              <div className="persona-toc-overview__item">
                <span className="persona-toc-overview__label">主方案</span>
                <span className="persona-toc-overview__val">
                  方案 {selectedPositioning} · {POSITIONING_LABELS[selectedPositioning]}
                </span>
              </div>
            ) : null}
            {selectedPackaging ? (
              <div className="persona-toc-overview__item">
                <span className="persona-toc-overview__label">主包装</span>
                <span className="persona-toc-overview__val">{PACKAGING_LABELS[selectedPackaging]}</span>
              </div>
            ) : null}
          </div>
        ) : null}
        <nav className="persona-toc-list" aria-label="人设文档目录">
          {MODULE_DEFS.map((def) => {
            const active = activeSection === def.id
            return (
              <button
                key={def.id}
                type="button"
                className={`persona-toc-item${active ? ' is-active' : ''}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => jump(def.id)}
              >
                <span className="persona-toc-item__num">{def.num}</span>
                <span className="persona-toc-item__label">{def.title}</span>
              </button>
            )
          })}
        </nav>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Select view (local structure preview, no generated candidates)      */
/* ------------------------------------------------------------------ */

function FieldList({ fields }: { readonly fields: ReadonlyArray<{ label: string; value: string }> }) {
  return (
    <dl className="persona-select-fields">
      {fields.map((field) => (
        <div key={field.label}>
          <dt>{field.label}</dt>
          <dd>{field.value.trim() || '待生成 / 待补充'}</dd>
        </div>
      ))}
    </dl>
  )
}

function ContextDetails({ draft }: { readonly draft: PersonaProfile }) {
  const advantages = ADVANTAGE_FIELDS.map((label) => ({
    label,
    value: label === '真实优势' ? draft.strengths || draft.cases : draft.differentiation,
  }))
  const audience = AUDIENCE_FIELDS.map((label) => ({
    label,
    value:
      label === '核心客户'
        ? draft.audiences || draft.targetClients
        : label === '三大痛点'
          ? draft.clientPainPoints
          : label === '典型场景'
            ? draft.clientSituations
            : label === '购买动机'
              ? draft.desiredImage
              : draft.delivery,
  }))
  const redlines = REDLINE_FIELDS.map((label) => ({
    label,
    value:
      label === '人设红线'
        ? draft.personaRedlines
        : label === '内容红线'
          ? draft.contentRedlines
          : draft.styleRedlines || draft.taboos,
  }))
  return (
    <details className="persona-select-context">
      <summary>查看人物优势、人群与表达红线</summary>
      <div className="persona-select-context__body">
        <section>
          <h3>人物优势</h3>
          <FieldList fields={advantages} />
        </section>
        <section>
          <h3>目标人群与需求</h3>
          <FieldList fields={audience} />
        </section>
        <section>
          <h3>表达红线</h3>
          <FieldList fields={redlines} />
        </section>
      </div>
    </details>
  )
}

function PersonaSelectView({
  draft,
  positioning,
  packaging,
  onPickPositioning,
  onPickPackaging,
  onBack,
  analyzeButton,
  handoffButton,
  onSaveDraft,
  saveDisabled,
  saveButtonLabel,
}: {
  readonly draft: PersonaProfile
  readonly positioning: PositioningId | ''
  readonly packaging: PackagingId | ''
  readonly onPickPositioning: (id: PositioningId) => void
  readonly onPickPackaging: (id: PackagingId) => void
  readonly onBack: () => void
  readonly analyzeButton?: ReactNode
  readonly handoffButton: ReactNode
  readonly onSaveDraft: () => void
  readonly saveDisabled: boolean
  readonly saveButtonLabel: string
}) {
  const canSave = Boolean(positioning && packaging)
  const pickedPositioning = positioning ? POSITIONING_LABELS[positioning] : null
  const pickedPackaging = packaging ? PACKAGING_LABELS[packaging] : null
  const positioningFields = POSITIONING_FIELDS.map((label) => {
    const value =
      label === '基础身份'
        ? draft.occupation || draft.role
        : label === '核心优势'
          ? draft.strengths
          : label === '精准用户'
            ? draft.audiences || draft.targetClients
            : label === '核心需求'
              ? draft.clientPainPoints
              : label === '细分赛道'
                ? draft.industry
                : label === '差异化价值'
                  ? draft.differentiation
                  : label === '产品承接'
                    ? draft.products || draft.primaryBusiness
                    : label === '一句话专业定位'
                      ? draft.primaryBusiness
                      : label === '三个人格标签'
                        ? draft.desiredImage
                        : ''
    return { label, value }
  })
  const packagingFields = PACKAGING_FIELDS.map((label) => ({
    label,
    value: label === '账号昵称建议' ? draft.publicName : label === '账号简介' ? draft.primaryBusiness : '',
  }))
  return (
    <section className="persona-select" aria-label="选定主定位与账号包装">
      <header className="persona-select__head">
        <div className="persona-select__head-copy">
          <h2>选定主定位与账号包装</h2>
          <p>两组各选一项，组成你的账号卡。</p>
        </div>
        <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" onClick={onBack}>
          改问卷
        </button>
      </header>

      <div className="persona-notice persona-notice--info" role="status">
        <span>
          本页不会伪造 AI 候选结果。点击「AI 分析定位」后由当前空间的官方会话生成建议，结果先进入候选区，只有本人采用后才会写入下方内容。
        </span>
      </div>

      <ContextDetails draft={draft} />

      <fieldset className="persona-select-group">
        <legend>
          <span className="persona-select-group__step">1</span>
          定位方案
        </legend>
        <div className="persona-select-list" role="radiogroup" aria-label="定位方案">
          {POSITIONING_IDS.map((id) => {
            const selected = positioning === id
            return (
              <label key={id} className={`persona-select-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="restored-positioning"
                  checked={selected}
                  onChange={() => onPickPositioning(id)}
                />
                <span className="persona-select-option__mark" aria-hidden="true" />
                <span className="persona-select-option__body">
                  <span className="persona-select-option__title">
                    方案 {id} · {POSITIONING_LABELS[id]}
                  </span>
                  <span className="persona-select-option__lead">
                    {positioningFields[8]?.value.trim() || '一句话专业定位：待补充或采用 AI 候选'}
                  </span>
                  {selected ? (
                    <span className="persona-select-option__detail">
                      <FieldList fields={positioningFields} />
                    </span>
                  ) : null}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <fieldset className="persona-select-group">
        <legend>
          <span className="persona-select-group__step">2</span>
          账号包装
        </legend>
        <div className="persona-select-list" role="radiogroup" aria-label="账号包装">
          {PACKAGING_IDS.map((id) => {
            const selected = packaging === id
            return (
              <label key={id} className={`persona-select-option${selected ? ' is-selected' : ''}`}>
                <input
                  type="radio"
                  name="restored-packaging"
                  checked={selected}
                  onChange={() => onPickPackaging(id)}
                />
                <span className="persona-select-option__mark" aria-hidden="true" />
                <span className="persona-select-option__body">
                  <span className="persona-select-option__title">{PACKAGING_LABELS[id]}</span>
                  <span className="persona-select-option__lead">
                    {packagingFields[1]?.value.trim() || '账号简介：待补充或采用 AI 候选'}
                  </span>
                  {selected ? (
                    <span className="persona-select-option__detail">
                      <FieldList fields={packagingFields} />
                    </span>
                  ) : null}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="persona-select__foot">
        <div className="persona-select__picks" aria-live="polite">
          {pickedPositioning || pickedPackaging ? (
            <>
              {pickedPositioning ? (
                <span className="persona-select__chip">定位 · {pickedPositioning}</span>
              ) : null}
              {pickedPackaging ? (
                <span className="persona-select__chip">包装 · {pickedPackaging}</span>
              ) : null}
            </>
          ) : (
            <span className="persona-select__picks-hint">先选定位，再选包装</span>
          )}
        </div>
        <div className="persona-select__actions">
          {analyzeButton}
          {handoffButton}
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            disabled={saveDisabled}
            title={saveDisabled ? '当前未连接业务存储或正在保存' : '保存为当前空间的创作草稿历史，不写入知识库或正式档案'}
            onClick={onSaveDraft}
          >
            {saveButtonLabel}
          </button>
        </div>
      </div>
      {canSave ? (
        <p className="persona-select__saveHint" role="status">
          已记录本地意向：方案 {positioning} · {POSITIONING_LABELS[positioning as PositioningId]} /{' '}
          {PACKAGING_LABELS[packaging as PackagingId]}。只保存在本页创作草稿中，不写入知识库或正式档案。
        </p>
      ) : null}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Main profile view (editable local structure)                        */
/* ------------------------------------------------------------------ */

function moduleTitle(def: (typeof MODULE_DEFS)[number], positioning: PositioningId | '', packaging: PackagingId | ''): string {
  if (def.id === 'positioning' && positioning) return `方案 ${positioning}：${POSITIONING_LABELS[positioning]}`
  if (def.id === 'packaging' && packaging) return PACKAGING_LABELS[packaging]
  return def.title
}

function composeModuleMarkdown(
  moduleValues: ModuleValues,
  positioning: PositioningId | '',
  packaging: PackagingId | '',
): string {
  const lines: string[] = ['# 人设定位 Profile', '']
  for (const def of MODULE_DEFS) {
    let heading = def.title
    if (def.id === 'advantages') heading = '一、人物优势'
    if (def.id === 'audience') heading = '二、目标人群与需求'
    if (def.id === 'positioning') {
      heading = positioning
        ? `三、人设定位方案｜方案 ${positioning}：${POSITIONING_LABELS[positioning]}`
        : '三、人设定位方案'
    }
    if (def.id === 'packaging') {
      heading = packaging ? `四、账号包装建议｜${PACKAGING_LABELS[packaging]}` : '四、账号包装建议'
    }
    if (def.id === 'redlines') heading = '五、禁止事项与表达红线'
    lines.push(`## ${heading}`)
    for (const label of def.fields) {
      const value = (moduleValues[def.id]?.[label] ?? '').trim().replace(/\r?\n+/g, '\n  ')
      lines.push(`- ${label}：${value || '待补充'}`)
    }
    lines.push('')
  }
  return lines.join('\n').trimEnd()
}

function PersonaMainProfileView({
  draft,
  positioning,
  packaging,
  personaRef,
  isDefaultRef,
  moduleValues,
  editingModule,
  globalEditing,
  moduleDrafts,
  onNotify,
  onStartEditModule,
  onCancelEdit,
  onSaveModule,
  onToggleGlobalEdit,
  onSaveGlobalEdit,
  onUpdateDraftField,
  onBackQuestionnaire,
  onReselect,
  onHandoff,
  handoffDisabled,
  handoffLabel,
  onRewriteModule,
  rewriteDisabled,
  onComposingChange,
}: {
  readonly draft: PersonaProfile
  readonly positioning: PositioningId | ''
  readonly packaging: PackagingId | ''
  readonly personaRef: StudioReference | null
  readonly isDefaultRef: boolean
  readonly moduleValues: ModuleValues
  readonly editingModule: ModuleId | null
  readonly globalEditing: boolean
  readonly moduleDrafts: ModuleDrafts
  readonly onNotify: (message: string, tone?: 'info' | 'ok' | 'warning' | 'error') => void
  readonly onStartEditModule: (id: ModuleId) => void
  readonly onCancelEdit: () => void
  readonly onSaveModule: (id: ModuleId) => void
  readonly onToggleGlobalEdit: () => void
  readonly onSaveGlobalEdit: () => void
  readonly onUpdateDraftField: (id: ModuleId, label: string, value: string) => void
  readonly onBackQuestionnaire: () => void
  readonly onReselect: () => void
  readonly onHandoff: () => void
  readonly handoffDisabled: boolean
  readonly handoffLabel: string
  readonly onRewriteModule: (id: ModuleId) => void
  readonly rewriteDisabled: boolean
  readonly onComposingChange: (active: boolean) => void
}) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current != null && typeof window !== 'undefined') window.clearTimeout(timerRef.current)
    },
    [],
  )

  const displayTitle = draft.publicName.trim() || draft.role.trim() || '人设定位 Profile'
  const positioningLabel = positioning
    ? `方案 ${positioning}｜${POSITIONING_LABELS[positioning]}`
    : '待选'
  const packagingLabel = packaging ? PACKAGING_LABELS[packaging] : '待选'
  const markdown = useMemo(
    () => composeModuleMarkdown(moduleValues, positioning, packaging),
    [moduleValues, positioning, packaging],
  )
  const hasContent = useMemo(
    () =>
      MODULE_DEFS.some((def) =>
        def.fields.some((label) => Boolean((moduleValues[def.id]?.[label] ?? '').trim())),
      ),
    [moduleValues],
  )

  async function copyProfile() {
    if (!hasContent) {
      onNotify('草稿还没有手写内容，暂无可复制内容。', 'info')
      return
    }
    try {
      if (typeof navigator === 'undefined' || !navigator.clipboard) throw new Error('clipboard unavailable')
      await navigator.clipboard.writeText(markdown)
      setCopied(true)
      if (timerRef.current != null) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  function exportMarkdown() {
    if (!hasContent) return
    if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof Blob === 'undefined') return
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${displayTitle || 'persona-profile'}.md`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <article
      className="persona-main-profile"
      aria-label="人设档案结构预览"
      onCompositionStart={() => onComposingChange(true)}
      onCompositionEnd={() => onComposingChange(false)}
    >
      <header className="persona-main-hero">
        <div className="persona-main-hero__meta">
          <div className="persona-main-hero__title-row">
            <h2 className="persona-main-hero__title">{displayTitle}</h2>
            <div className="persona-main-hero__status">
              <span className="persona-badge persona-badge--draft">本地草稿</span>
              {isDefaultRef ? (
                <span className="persona-badge persona-badge--default">默认人设</span>
              ) : null}
              {personaRef ? (
                <span className="persona-badge persona-badge--ref">引用 · {personaRef.label}</span>
              ) : null}
              <span className="persona-badge persona-badge--demo">草稿 · 未入库</span>
            </div>
          </div>
          <p className="persona-main-hero__subtitle">
            可在问卷或下方模块中补充账号卡，未填项显示「待补充」。
          </p>
          <div className="persona-main-hero__tags">
            <span className="persona-pill-tag persona-pill-tag--positioning">
              <span className="persona-pill-tag__label">主定位</span>
              <strong className="persona-pill-tag__value">{positioningLabel}</strong>
            </span>
            <span className="persona-pill-tag persona-pill-tag--packaging">
              <span className="persona-pill-tag__label">包装风格</span>
              <strong className="persona-pill-tag__value">{packagingLabel}</strong>
            </span>
          </div>
        </div>
        <div className="persona-profile-actions" role="toolbar" aria-label="档案操作">
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            onClick={() => void copyProfile()}
          >
            {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
            <span>{copied ? '已复制' : '复制'}</span>
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            onClick={exportMarkdown}
            disabled={!hasContent}
          >
            <IconDownload size={14} />
            <span>导出</span>
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            onClick={onToggleGlobalEdit}
          >
            {globalEditing ? <IconEye size={14} /> : <IconPencil size={14} />}
            <span>{globalEditing ? '退出全局编辑' : '编辑档案'}</span>
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--ghost persona-btn--sm"
            onClick={onReselect}
          >
            重选定位方案
          </button>
          <button
            type="button"
            className="persona-btn persona-btn--ghost persona-btn--sm"
            onClick={onBackQuestionnaire}
          >
            <IconArrowLeft size={14} />
            <span>改问卷</span>
          </button>
        </div>
      </header>

      <div className="persona-modules-stack">
        {MODULE_DEFS.map((def) => {
          const isSectionEditing = globalEditing || editingModule === def.id
          const titleText = moduleTitle(def, positioning, packaging)
          const currentValues = moduleValues[def.id] ?? {}
          const draftValues = moduleDrafts[def.id] ?? {}
          return (
            <section
              key={def.id}
              id={`persona-module-${def.id}`}
              className={`persona-main-module${isSectionEditing ? ' is-editing' : ''}`}
              aria-labelledby={`persona-module-title-${def.id}`}
            >
              <header className="persona-main-module__head">
                <div className="persona-main-module__title-wrap">
                  <span className="persona-main-module__badge">{def.num}</span>
                  <h3 className="persona-main-module__title" id={`persona-module-title-${def.id}`}>
                    {titleText}
                  </h3>
                </div>
                <div className="persona-main-module__controls">
                  {isSectionEditing ? (
                    <span className="persona-editing-indicator">
                      <span className="persona-editing-indicator__dot" aria-hidden="true" />
                      编辑中
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="persona-btn persona-btn--outline persona-btn--sm"
                        disabled={rewriteDisabled}
                        data-persona-rewrite-module={def.id}
                        aria-label={`AI 改写${titleText}模块`}
                        title={rewriteDisabled ? '当前未连接可用 AI 执行，或已有任务正在执行' : '只改写本模块并进入候选区，采用后才写入模块'}
                        onClick={() => onRewriteModule(def.id)}
                      >
                        <IconSparkles size={14} />
                        <span>AI 改写</span>
                      </button>
                      <button
                        type="button"
                        className="persona-btn-edit-module"
                        disabled={editingModule !== null && editingModule !== def.id}
                        onClick={() => onStartEditModule(def.id)}
                      >
                        <IconPencil size={14} />
                        <span>编辑本模块</span>
                      </button>
                    </>
                  )}
                </div>
              </header>
              <div className="persona-main-module__content">
                {isSectionEditing ? (
                  <div className="persona-module-editor">
                    <div className="persona-module-editor__fields">
                      {def.fields.map((label) => {
                        const fieldId = `persona-edit-${def.id}-${def.fields.indexOf(label)}`
                        const value = draftValues[label] ?? currentValues[label] ?? ''
                        return (
                          <div key={label} className="persona-editor-field">
                            <label className="persona-editor-field__label" htmlFor={fieldId}>
                              {label}
                            </label>
                            <div className="persona-editor-field__control">
                              <textarea
                                id={fieldId}
                                className="persona-textarea"
                                rows={Math.min(6, Math.max(2, Math.ceil((value || '').length / 45)))}
                                value={value}
                                placeholder="请输入内容…"
                                onChange={(event) => onUpdateDraftField(def.id, label, event.target.value)}
                              />
                            </div>
                          </div>
                        )
                      })}
                    </div>
                    {!globalEditing ? (
                      <div className="persona-module-editor__footer">
                        <button
                          type="button"
                          className="persona-btn persona-btn--outline persona-btn--sm"
                          onClick={onCancelEdit}
                        >
                          取消
                        </button>
                        <button
                          type="button"
                          className="persona-btn persona-btn--outline persona-btn--sm"
                          disabled={rewriteDisabled}
                          data-persona-rewrite-module={def.id}
                          aria-label={`AI 改写${titleText}模块`}
                          title={rewriteDisabled ? '当前未连接可用 AI 执行，或已有任务正在执行' : '只改写本模块并进入候选区，采用后才写入模块'}
                          onClick={() => onRewriteModule(def.id)}
                        >
                          <IconSparkles size={14} />
                          <span>AI 改写本模块</span>
                        </button>
                        <button
                          type="button"
                          className="persona-btn persona-btn--primary persona-btn--sm"
                          onClick={() => onSaveModule(def.id)}
                        >
                          保存本模块
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <dl className="persona-fields-list">
                    {def.fields.map((label) => {
                      const value = currentValues[label] ?? ''
                      return (
                        <div key={label} className="persona-field-item">
                          <dt className="persona-field-item__label">{label}</dt>
                          <dd className="persona-field-item__body">
                            <div className="persona-field-item__value-wrap">
                              <div className="persona-field-item__value">
                                {value.trim() ? (
                                  value
                                ) : (
                                  <span className="persona-field-item__waiting">待补充</span>
                                )}
                              </div>
                            </div>
                          </dd>
                        </div>
                      )
                    })}
                  </dl>
                )}
              </div>
            </section>
          )
        })}
      </div>

      {globalEditing ? (
        <div className="persona-global-edit-bar" role="group" aria-label="全局编辑操作">
          <span className="persona-global-edit-bar__hint">全局编辑中：修改只更新本页创作草稿（自动暂存），不会写入知识库或正式档案。</span>
          <div className="persona-global-edit-bar__actions">
            <button
              type="button"
              className="persona-btn persona-btn--outline persona-btn--sm"
              onClick={onCancelEdit}
            >
              取消
            </button>
            <button
              type="button"
              className="persona-btn persona-btn--primary persona-btn--sm"
              onClick={onSaveGlobalEdit}
            >
              保存全部修改
            </button>
          </div>
        </div>
      ) : null}

      <div className="persona-profile-foot" aria-live="polite">
        <button
          type="button"
          className="persona-btn persona-btn--outline persona-btn--sm persona-btn--action"
          disabled={handoffDisabled}
          onClick={onHandoff}
          title={handoffDisabled ? '当前宿主未接入「带到 AI 对话」' : '把当前人设草稿交接到官方 AI 对话'}
        >
          <IconSparkles size={16} />
          <span>{handoffLabel}</span>
        </button>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

export function RestoredPersonaStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('persona', injectStyle === false ? '' : PERSONA_PAGE_CSS)
  const uid = useId()

  const [pageView, setPageView] = useState<PageView>('work')
  const [mode, setMode] = useState<PersonaMode>('simple')
  const [phase, setPhase] = useState<PersonaPhase>('questionnaire')
  const [simpleStep, setSimpleStep] = useState(0)
  const [advancedStep, setAdvancedStep] = useState(0)
  const [injectOn, setInjectOn] = useState(false)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)

  const [draft, setDraft] = useState<PersonaProfile>(() => initDraftFromContext(context))
  const [personaRefId, setPersonaRefId] = useState<string>(() => initPersonaRef(context))
  const [productRefId, setProductRefId] = useState<string>(() => initProductRef(context))
  const [materialIds, setMaterialIds] = useState<string[]>(() => initMaterialIds(context))

  const [selectedPositioning, setSelectedPositioning] = useState<PositioningId | ''>('')
  const [selectedPackaging, setSelectedPackaging] = useState<PackagingId | ''>('')

  const [moduleValues, setModuleValues] = useState<ModuleValues>(() => emptyModuleValues())
  const [editingModule, setEditingModule] = useState<ModuleId | null>(null)
  const [globalEditing, setGlobalEditing] = useState(false)
  const [moduleDrafts, setModuleDrafts] = useState<ModuleDrafts>({})
  const moduleDraftsRef = useRef(moduleDrafts)
  moduleDraftsRef.current = moduleDrafts
  const [activeSection, setActiveSection] = useState<ModuleId>('advantages')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [alert, setAlert] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [aiState, setAiState] = useState<PersonaAiState>('idle')
  const [aiMessage, setAiMessage] = useState('')
  const [aiCandidates, setAiCandidates] = useState<PersonaAiCandidate[]>([])
  const [composing, setComposing] = useState(false)
  const [savingVersion, setSavingVersion] = useState(false)
  const [saveState, setSaveState] = useState<'idle' | 'saved' | 'error'>('idle')
  const [saveMessage, setSaveMessage] = useState('')
  const [knowledgeDoc, setKnowledgeDoc] = useState<VerifiedKnowledgeDoc | null>(null)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [archiveMode, setArchiveMode] = useState<'create' | 'update'>('create')
  const [archiveDir, setArchiveDir] = useState('01-关于我/01-个人档案')
  const [archiveName, setArchiveName] = useState('')
  const [archiveBusy, setArchiveBusy] = useState(false)
  const [knowledgeError, setKnowledgeError] = useState('')
  const [knowledgeMessage, setKnowledgeMessage] = useState('')
  const [memoryReceipt, setMemoryReceipt] = useState<PersonaMemoryProposalReceipt | null>(null)
  const [memoryMessage, setMemoryMessage] = useState('')
  const [memoryPanelOpen, setMemoryPanelOpen] = useState(false)
  const [memoryLoadState, setMemoryLoadState] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle')
  const [memoryEntities, setMemoryEntities] = useState<MemoryEntityCandidate[]>([])
  const [memoryProposals, setMemoryProposals] = useState<MemoryProposalSummary[]>([])
  const [memorySelectedEntityId, setMemorySelectedEntityId] = useState('')
  const [memoryNewEntityName, setMemoryNewEntityName] = useState('')
  const [memoryCreating, setMemoryCreating] = useState(false)
  const [memorySubmitting, setMemorySubmitting] = useState(false)
  const [memoryLoadError, setMemoryLoadError] = useState('')
  const [memoryCreateError, setMemoryCreateError] = useState('')
  const [memorySubmitError, setMemorySubmitError] = useState('')
  const [memoryProposalTitle, setMemoryProposalTitle] = useState('')
  const [memoryProposalBody, setMemoryProposalBody] = useState('')

  const history = useStudioHistory<PersonaDraft>(context, 'persona')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: PersonaDraft; source?: StudioHistoryEntry<PersonaDraft>['source'] } | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const memoryAttemptRef = useRef<MemoryAttemptKeys | null>(null)

  const rawSnapshot = useMemo<PersonaDraft>(() => ({
    profile: draft,
    modules: moduleValues,
    mode,
    phase,
    personaRefId,
    productRefId,
    materialIds,
    injectOn,
    selectedPositioning,
    selectedPackaging,
    candidates: aiCandidates,
    ...(knowledgeDoc ? { knowledgeDoc } : {}),
    ...(memoryReceipt ? { memoryProposal: memoryReceipt } : {}),
  }), [
    draft,
    moduleValues,
    mode,
    phase,
    personaRefId,
    productRefId,
    materialIds,
    injectOn,
    selectedPositioning,
    selectedPackaging,
    aiCandidates,
    knowledgeDoc,
    memoryReceipt,
  ])
  const snapshot = useMemo<PersonaDraft>(() => normalizePersonaDraft(rawSnapshot), [rawSnapshot])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef<PersonaDraft>(snapshot)
  snapshotRef.current = snapshot
  const archiveContent = useMemo(() => buildPersonaArchiveMarkdown(snapshot), [snapshot])

  const applyDraft = useCallback((raw: unknown): PersonaDraft => {
    const next = normalizePersonaDraft(raw, context)
    setDraft(next.profile)
    setModuleValues(next.modules)
    setMode(next.mode)
    setPhase(next.phase)
    setPersonaRefId(next.personaRefId)
    setProductRefId(next.productRefId)
    setMaterialIds(next.materialIds)
    setInjectOn(next.injectOn)
    setSelectedPositioning(next.selectedPositioning)
    setSelectedPackaging(next.selectedPackaging)
    setAiCandidates(next.candidates)
    setKnowledgeDoc(next.knowledgeDoc ?? null)
    setMemoryReceipt(next.memoryProposal ?? null)
    setModuleDrafts({})
    setEditingModule(null)
    setGlobalEditing(false)
    setAiState(next.candidates.length > 0 ? 'completed' : 'idle')
    setAiMessage(next.candidates.length > 0 ? `已恢复 ${next.candidates.length} 条候选建议；尚未写入模块，请确认后采用。` : '')
    setSaveState('idle')
    setSaveMessage('')
    setArchiveOpen(false)
    setKnowledgeError('')
    setKnowledgeMessage('')
    setMemoryMessage('')
    setMemoryPanelOpen(false)
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryNewEntityName('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryProposalTitle('')
    setMemoryProposalBody('')
    memoryAttemptRef.current = null
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [context])

  // Hydrate once from durable storage; edits made while loading must stay visible.
  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: PersonaDraft,
    source?: StudioHistoryEntry<PersonaDraft>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data, source }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let currentSource = source
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'persona:current',
          personaTitleOf(currentData),
          currentData,
          personaSummaryOf(currentData),
          currentSource,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
        currentSource = queued.source
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const simplePanelId = `${uid}-work-panel`
  const historyPanelId = `${uid}-history-panel`
  const personas = context?.personas ?? []
  const products = context?.products ?? []
  const materials = context?.materials ?? []
  const personaRef = findRef(personas, personaRefId)
  const productRef = findRef(products, productRefId)
  const selectedMaterialCount = materialIds.filter((id) => materials.some((ref) => ref.id === id)).length
  const isDefaultRef = Boolean(personaRef && context?.defaultPersonaId === personaRef.id)
  const canHandoff = Boolean(actions?.bringToConversation)

  // A ref that disappears from the host context must not stay silently "selected".
  const missingRefId =
    (personaRefId && !personaRef ? `人设：${personaRefId}` : '') ||
    (productRefId && !productRef ? `产品：${productRefId}` : '')
  useEffect(() => {
    if (!missingRefId) return
    setAlert(`引用的${missingRefId} 在当前空间已不可用，已保留本地草稿内容。`)
  }, [missingRefId])

  function updateField<K extends keyof PersonaProfile>(key: K, value: PersonaProfile[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }))
    if (errors[key as string]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key as string]
        return next
      })
    }
    if (handoffState === 'done' || handoffState === 'error') setHandoffState('idle')
  }

  function selectPersonaRef(id: string) {
    setPersonaRefId(id)
    const ref = findRef(personas, id)
    if (ref && !draft.publicName.trim()) updateField('publicName', ref.label)
  }

  function toggleMaterial(id: string) {
    setMaterialIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  function goToStep(step: number) {
    if (mode === 'simple') {
      if (step > simpleStep) {
        const nextErrors: Record<string, string> = {}
        if (simpleStep === 0) {
          if (!draft.industry.trim()) nextErrors.industry = '请填写所属行业'
          if (!draft.role.trim()) nextErrors.role = '请填写职业身份'
        }
        if (simpleStep === 1) {
          if (!draft.primaryBusiness.trim()) nextErrors.primaryBusiness = '请填写主要业务'
          if (!draft.targetClients.trim()) nextErrors.targetClients = '请填写目标客户'
        }
        if (Object.keys(nextErrors).length > 0) {
          setErrors((prev) => ({ ...prev, ...nextErrors }))
          return
        }
      }
      setSimpleStep(Math.min(Math.max(step, 0), SIMPLE_STEPS.length - 1))
      return
    }
    setAdvancedStep(Math.min(Math.max(step, 0), ADVANCED_STEPS.length - 1))
  }

  function applyExample() {
    setDraft((prev) => ({ ...prev, ...EXAMPLE_DRAFT }))
    setErrors({})
    setAlert('')
    notify(actions, '已填入示例资料（占位示例，非生成结果），可直接修改。', 'info')
  }

  function hasDraftContent(): boolean {
    return Object.entries(draft).some(([key, value]) => {
      if (key === 'accountGoals') return Array.isArray(value) && value.length > 0
      if (typeof value === 'boolean') return value
      return typeof value === 'string' && value.trim().length > 0
    })
  }

  function buildHandoffText(): string {
    const modeLabel = mode === 'simple' ? '简易版' : '高级版'
    const selectedItems: string[] = []
    if (personaRef) selectedItems.push(`人设：${formatRef(personaRef)}`)
    if (productRef) selectedItems.push(`产品：${formatRef(productRef)}`)
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    if (selectedMaterials.length > 0) {
      selectedItems.push(`资料：${selectedMaterials.map((ref) => formatRef(ref)).join('；')}`)
    }
    const lines: string[] = [
      '【人设账号卡 · 创作草稿交接】',
      `填写模式：${modeLabel}`,
      `人设草稿引用：${injectOn ? '本次请求附带本页草稿/所选人设作为上下文（不是长期记忆注入）' : '未附带本页草稿引用'}`,
      `当前阶段：${phase === 'questionnaire' ? '问卷' : phase === 'select' ? '选方案' : '档案结构预览'}`,
    ]
    if (selectedItems.length > 0) {
      lines.push('引用资料：', ...selectedItems.map((item) => `- ${item}`))
    } else {
      lines.push('引用资料：无（仅使用本页手写内容）')
    }
    if (selectedPositioning || selectedPackaging) {
      lines.push(
        `意向组合：${selectedPositioning ? `方案 ${selectedPositioning} · ${POSITIONING_LABELS[selectedPositioning]}` : '未选定位'} / ${
          selectedPackaging ? PACKAGING_LABELS[selectedPackaging] : '未选包装'
        }`,
      )
    }
    lines.push('', '—— 已填写内容 ——')
    for (const [label, value] of profilePairs(draft)) {
      if (value.trim()) lines.push(`- ${label}：${value.trim()}`)
    }
    return lines.join('\n')
  }

  async function handleHandoff() {
    if (!hasDraftContent()) {
      const message = '请至少填写一项资料后再带到 AI 对话。'
      setAlert(message)
      notify(actions, message, 'error')
      return
    }
    if (!actions?.bringToConversation) {
      setAlert('当前宿主未接入「带到 AI 对话」。')
      return
    }
    setAlert('')
    setHandoffState('sending')
    const selectedItemIds: string[] = []
    if (personaRef) selectedItemIds.push(personaRef.id)
    if (productRef) selectedItemIds.push(productRef.id)
    for (const ref of materials) if (materialIds.includes(ref.id)) selectedItemIds.push(ref.id)
    const ok = await handoffDraft(actions, {
      pageId: 'persona',
      methodId: mode === 'simple' ? 'persona-simple' : 'persona-questionnaire',
      title: '人设账号卡',
      draftText: buildHandoffText(),
      context,
      selectedItemIds,
      mode: 'generate',
    })
    if (ok) {
      setHandoffState('done')
      notify(actions, '已将草稿带到 AI 对话，请在官方会话中确认发送。', 'ok')
    } else {
      setHandoffState('error')
      setAlert('带入 AI 对话失败，请稍后重试。')
      notify(actions, '带入 AI 对话失败，请稍后重试。', 'error')
    }
  }

  async function runPersonaAi(kind: 'analyze' | 'rewrite', targetModule?: ModuleId) {
    if (aiState === 'running') return
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      const message = adapter?.status().reason || '当前宿主未提供可用的 AI 执行入口；可先手写模块或仅带到 AI 对话。'
      setAlert(message)
      notify(actions, message, 'warning')
      return
    }
    if (kind === 'analyze' && !hasDraftContent() && !moduleValuesText(moduleValues)) {
      const message = '请先填写至少一项人设资料后再让 AI 分析。'
      setAlert(message)
      notify(actions, message, 'warning')
      return
    }
    if (kind === 'rewrite' && !targetModule) return
    const targetDef = targetModule ? MODULE_DEFS.find((def) => def.id === targetModule) : undefined
    const sourceFields = targetDef ? (moduleDrafts[targetDef.id] ?? moduleValues[targetDef.id]) : {}
    const targets = targetDef
      ? targetDef.fields.filter(field => sourceFields[field]?.trim()).map(field => ({ moduleId: targetDef.id, field }))
      : MODULE_DEFS.map((def, index) => ({
          moduleId: def.id, field: ['可放大的竞争力', '核心客户', '一句话专业定位', '账号简介', '内容红线'][index]!,
        }))
    if (targets.length === 0 || globalEditing || (editingModule && editingModule !== targetModule)) {
      setAlert('请先填写并保存模块内容，再提交分析或改写。')
      return
    }
    const title = draft.publicName.trim() || draft.role.trim() || draft.industry.trim() || '人设账号卡草稿'
    const goal = kind === 'rewrite' ? 'rewrite-module' : 'analyze'
    const goalLabel = kind === 'rewrite' && targetDef
      ? `局部改写「${targetDef.title}」模块`
      : (mode === 'simple' ? '整理人设账号卡（简易版问卷）' : '整理人设账号卡（高级版问卷）')
    const platform = draft.platforms.trim() || context?.prefill?.platform || '通用'
    const filledProfile = Object.fromEntries(
      profilePairs(draft)
        .filter(([, value]) => value.trim())
        .map(([label, value]) => [label, value.trim()]),
    )
    const modulesText = moduleValuesText(moduleValues)
    const selectedMaterials = materials.filter((ref) => materialIds.includes(ref.id))
    const params: Record<string, string> = {
      mode,
      profile: JSON.stringify(filledProfile),
      modules: modulesText,
      ...(selectedPositioning ? { selectedPositioning } : {}),
      ...(selectedPackaging ? { selectedPackaging } : {}),
    }
    const personaText = personaRef ? formatRef(personaRef) : ''
    const executionForm: StudioFormState = {
      topic: title,
      productRefId: productRef?.id ?? '',
      productText: productRef ? formatRef(productRef) : '',
      personaRefId: personaRef?.id ?? '',
      personaText,
      goal: goalLabel,
      platform,
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'persona',
      actionId: kind === 'rewrite' ? 'persona:rewrite' : 'persona:generate',
      methodId: mode === 'simple' ? 'persona-simple' : 'persona-questionnaire',
      mode: kind === 'rewrite' ? 'rewrite' : 'generate',
      form: executionForm,
      product: productRef ?? null,
      persona: personaRef ?? null,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal,
      goalLabel,
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      ...(kind === 'rewrite' && targetModule
        ? {
            targetItemId: targetModule,
            targetText: JSON.stringify(Object.fromEntries(targets.map(({field}) => [field, sourceFields[field]]))),
          }
        : {}),
    }
    const controller = new AbortController()
    abortRef.current = controller
    setAiState('running')
    setAiMessage(
      kind === 'rewrite' && targetDef
        ? `正在改写「${targetDef.title}」模块，结果只进入候选区…`
        : '正在创建官方会话并分析人设资料，结果只进入候选区…',
    )
    setAlert('')
    setHandoffState('idle')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        const message = outcome.message || outcome.error || '官方会话仍在处理中，尚未回填；请查看右侧会话。'
        setAiState('pending')
        setAiMessage(message)
        notify(actions, '官方执行尚未完成回填，请查看右侧会话；当前模块未被修改。', 'info')
        return
      }
      if (outcome.status === 'cancelled') {
        setAiState('cancelled')
        setAiMessage(outcome.message || outcome.error || '本次执行已取消；现有草稿未改变。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const message = failed
          ? `执行失败：${outcome.error || outcome.message || '请查看右侧会话。'}`
          : (outcome.message || outcome.error || '官方执行尚未完成回填，请查看右侧会话。')
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      if (snapshotJson !== JSON.stringify(snapshotRef.current) || moduleDraftsRef.current !== moduleDrafts) {
        throw Error('分析期间人设内容已变化，未替换候选')
      }
      const parsed = (outcome.items ?? []).map((item, index) => ({ ...targets[index]!, text: item.text ?? '' }))
      if (parsed.length !== targets.length || parsed.some(item => !item.text?.trim())) {
        const message = '官方会话已完成，但没有可解析的模块建议；现有模块与候选未改变。'
        setAiState('error')
        setAiMessage(message)
        notify(actions, message, 'error')
        return
      }
      const stamp = Date.now()
      const nextCandidates: PersonaAiCandidate[] = parsed.map((candidate, index) => ({
        id: `persona-ai-${stamp}-${index}`,
        moduleId: candidate.moduleId,
        field: candidate.field,
        text: candidate.text,
        selected: true,
        note: kind === 'rewrite' ? '模块改写建议' : '人设定位建议',
      }))
      setAiCandidates(nextCandidates)
      if (kind === 'rewrite') setPhase('profile')
      const baseMessage = `AI 已返回 ${nextCandidates.length} 条候选建议；尚未写入模块，请在下方逐项确认后点击「采用所选」。`
      setAiState('completed')
      setAiMessage(baseMessage)
      const aiSnapshot = normalizePersonaDraft({ ...snapshot, candidates: nextCandidates }, context)
      const saved = await historyRef.current.save(
        `${personaTitleOf(aiSnapshot)} · AI 候选建议`,
        aiSnapshot,
        `${nextCandidates.length} 条 AI 候选建议（未写入模块）`,
        personaAiSourceOf(outcome),
      )
      const savedNote = saved
        ? (context?.studioStorage ? '候选版本已记入历史。' : '候选已暂记在当前页面历史（未连接业务存储）。')
        : '候选版本记入历史失败，当前候选仍保留在页面。'
      setAiMessage(`${baseMessage}${savedNote}`)
      notify(actions, `${baseMessage}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setAiState('cancelled')
        setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setAiState('error')
        setAiMessage(`执行失败：${message}。现有模块未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  function cancelPersonaAi() {
    if (!abortRef.current) return
    abortRef.current.abort()
    setAiState('cancelled')
    setAiMessage('已取消本次执行；现有草稿与候选保持不变。')
  }

  function updateAiCandidate(
    id: string,
    patch: Partial<Pick<PersonaAiCandidate, 'text' | 'field' | 'selected'>>,
  ) {
    setAiCandidates((prev) => prev.map((candidate) => (candidate.id === id ? { ...candidate, ...patch } : candidate)))
  }

  function changeAiCandidateModule(id: string, value: string) {
    const moduleId = MODULE_DEFS.some((def) => def.id === value) ? (value as ModuleId) : ''
    const def = MODULE_DEFS.find((entry) => entry.id === moduleId)
    setAiCandidates((prev) => prev.map((candidate) =>
      candidate.id === id
        ? { ...candidate, moduleId, field: def ? def.fields[0] ?? '' : '' }
        : candidate,
    ))
  }

  async function adoptPersonaCandidates() {
    if (historyRef.current.saving || savePendingRef.current || historyRef.current.conflict) {
      notify(actions, '请等待当前保存完成或解决草稿冲突后再采用。', 'warning')
      return
    }
    if (globalEditing || editingModule) {
      notify(actions, '请先保存或取消正在进行的模块编辑，再采用候选。', 'warning')
      return
    }
    const picked = aiCandidates.filter((candidate) =>
      candidate.selected && candidate.text.trim() && candidate.moduleId && candidate.field,
    )
    if (picked.length === 0) {
      const message = '请先勾选至少一条已指定归属模块与字段的候选建议。'
      notify(actions, message, 'warning')
      return
    }
    const nextModules = {} as ModuleValues
    for (const def of MODULE_DEFS) nextModules[def.id] = { ...(moduleValues[def.id] ?? {}) }
    const appliedFields: Array<{ moduleId: ModuleId; field: string; text: string }> = []
    for (const candidate of picked) {
      const def = MODULE_DEFS.find((entry) => entry.id === candidate.moduleId)
      if (!def || !def.fields.includes(candidate.field)) continue
      const text = candidate.text.trim().slice(0, MODULE_VALUE_MAX)
      if (!text) continue
      nextModules[def.id] = { ...nextModules[def.id], [candidate.field]: text }
      appliedFields.push({ moduleId: def.id, field: candidate.field, text })
    }
    if (appliedFields.length === 0) {
      notify(actions, '候选缺少有效的模块/字段归属，未写入任何模块。', 'warning')
      return
    }
    const replacements = appliedFields.filter(({moduleId, field}) => moduleValues[moduleId][field]?.trim())
    if (replacements.length && !window.confirm(`采用后将替换已填字段：${replacements.map(item => item.field).join('、')}。确认继续？`)) return
    setModuleValues(nextModules)
    const pickedIds = new Set(picked.map((candidate) => candidate.id))
    const remaining = aiCandidates.filter((candidate) => !pickedIds.has(candidate.id))
    const original = historyRef.current.entries.find(entry=>entry.source?.kind==='ai' &&
      picked.every(item=>entry.data.candidates?.some(candidate=>candidate.id===item.id)))
    const edited = picked.some(item=>!original?.data.candidates.some(candidate=>candidate.id===item.id &&
      candidate.moduleId===item.moduleId && candidate.field===item.field && candidate.text===item.text))
    const source: StudioHistoryEntry<PersonaDraft>['source'] = {...original?.source,kind:edited?'manual':'ai'}
    setAiCandidates(remaining)
    const message = `已采用 ${appliedFields.length} 条建议到模块；未选中的建议未写入。${remaining.length > 0 ? `其余 ${remaining.length} 条候选仍保留。` : ''}`
    setAiState('completed')
    setAiMessage(message)
    notify(actions, message, 'ok')
    if (context?.studioStorage) {
      const next = normalizePersonaDraft({...snapshot, modules:nextModules, candidates:remaining},context)
      const ok = await persistSnapshot(JSON.stringify(next), next, source)
      const version = await historyRef.current.save(personaTitleOf(next), next, `采用 ${appliedFields.length} 条人设建议`, source)
      if (!ok || !version) notify(actions, '建议已回填，但草稿或版本未保存完整，请保留当前内容。', 'error')
    }
  }

  async function saveCurrentVersion(): Promise<boolean> {
    if (!context?.studioStorage) {
      const message = '当前未连接业务存储，未保存为创作草稿；内容仍保留在页面。'
      setSaveState('error')
      setSaveMessage(message)
      notify(actions, message, 'warning')
      return false
    }
    const controller = historyRef.current
    if (controller.status === 'loading') {
      setSaveState('error')
      setSaveMessage('正在读取当前空间的草稿与历史，请稍候再保存。')
      return false
    }
    if (controller.status !== 'ready') {
      const message = '当前业务存储不可用，未保存为创作草稿；内容仍保留在页面。'
      setSaveState('error')
      setSaveMessage(message)
      notify(actions, message, 'error')
      return false
    }
    setSavingVersion(true)
    setSaveState('idle')
    setSaveMessage('正在保存为创作草稿…')
    try {
      const data = normalizePersonaDraft(snapshot, context)
      const saved = await controller.save(
        personaTitleOf(data),
        data,
        `${personaSummaryOf(data)} · 手动保存`,
        { kind: 'manual' },
      )
      if (!saved) {
        const message = '保存失败，当前内容仍保留在页面，请稍后重试。'
        setSaveState('error')
        setSaveMessage(message)
        notify(actions, message, 'error')
        return false
      }
      const message = '已保存为创作草稿（Studio 草稿历史），可在「历史」中恢复；未写入知识库或正式档案。需要归档请单独使用「保存到知识库…」。'
      setSaveState('saved')
      setSaveMessage(message)
      notify(actions, message, 'ok')
      return true
    } finally {
      setSavingVersion(false)
    }
  }

  function restoreEntry(entry: StudioHistoryEntry<PersonaDraft>): void {
    if (
      typeof window !== 'undefined'
      && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  async function adoptEntry(entry: StudioHistoryEntry<PersonaDraft>): Promise<void> {
    const adopted = normalizePersonaDraft(entry.data, context)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      `${personaTitleOf(adopted)} · 采用版本`,
      adopted,
      `${personaSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    notify(
      actions,
      ok ? '已采用为新的历史版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  function handleContinue(entry: StudioHistoryEntry<PersonaDraft>): void {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '人设账号卡 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  async function handleReference(entry: StudioHistoryEntry<PersonaDraft>): Promise<void> {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const content = personaReferenceText(normalizePersonaDraft(entry.data, context))
    if (!content.trim()) {
      notify(actions, '这条历史记录没有可引用的内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, content)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选人设内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制人设内容，请在官方输入框粘贴后由你发送。'
          : '未能引用人设内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  async function handleDeleteEntry(id: string): Promise<void> {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史版本；当前草稿和原会话不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  async function handleClearHistory(): Promise<void> {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  function openArchiveDialog(mode: 'create' | 'update'): void {
    const doc = snapshotRef.current.knowledgeDoc ?? null
    if (mode === 'update' && !doc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请先保存到知识库。')
      return
    }
    setArchiveMode(mode)
    setArchiveDir('01-关于我/01-个人档案')
    setArchiveName(personaArchiveDefaultName(personaTitleOf(snapshotRef.current), '人设账号卡草稿'))
    setKnowledgeError('')
    setKnowledgeMessage('')
    setArchiveOpen(true)
  }

  function cancelArchiveDialog(): void {
    if (archiveBusy) return
    setArchiveOpen(false)
    setKnowledgeError('')
  }

  async function confirmPersonaArchive(): Promise<void> {
    if (archiveBusy) return
    const current = snapshotRef.current
    const currentDoc = current.knowledgeDoc ?? null
    if (archiveMode === 'update' && !currentDoc) {
      setKnowledgeError('当前还没有已验证的知识库原件；请取消后重新点击「保存到知识库…」。')
      return
    }
    const mode: 'create' | 'update' = archiveMode === 'update' && currentDoc ? 'update' : 'create'
    const content = buildPersonaArchiveMarkdown(current)
    if (!content.trim()) {
      setKnowledgeError('当前人设草稿为空，无法生成知识库文档。')
      return
    }
    let input
    if (mode === 'update') {
      input = {
        mode: 'update' as const,
        rel: currentDoc!.rel,
        expectedHash: currentDoc!.hash,
        content,
      }
    } else {
      if (!archiveName.trim()) {
        setKnowledgeError('请填写知识库文件名。')
        return
      }
      const dir = archiveDir.trim()
      input = {
        mode: 'create' as const,
        name: archiveName.trim(),
        ...(dir ? { dir } : {}),
        content,
      }
    }
    setArchiveBusy(true)
    setKnowledgeError('')
    try {
      const receipt = await createStudioKnowledgeClient().saveArchiveDocument(input)
      const verified = verifiedPersonaDocFromReceipt(receipt)
      const nextSnapshot = normalizePersonaDraft({ ...current, knowledgeDoc: verified }, context)
      setKnowledgeDoc(verified)
      setArchiveOpen(false)
      setArchiveBusy(false)
      const message = `已${mode === 'update' ? '更新' : '保存'}到知识库并回读验证：${verified.rel}（修订 ${verified.revision} · 知识库 ${verified.libraryId} · 哈希 ${verified.hash.slice(0, 12)}…）。这是知识库归档，不会自动写入 MyBrain 或长期记忆。`
      setKnowledgeMessage(message)
      notify(actions, message, 'ok')
      void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot, { kind: 'manual' })
    } catch (error) {
      const message = describePersonaKnowledgeError(error, mode)
      setArchiveBusy(false)
      setKnowledgeError(message)
      notify(actions, message, 'error')
    }
  }

  const memoryLoading = memoryLoadState === 'loading'
  const memoryBusy = memoryLoading || memoryCreating || memorySubmitting
  const selectedMemoryEntity = memoryEntities.find((item) => item.id === memorySelectedEntityId) ?? null

  function openMemoryPanel(): void {
    const current = snapshotRef.current
    setMemoryProposalTitle(buildPersonaProposalTitle(current))
    setMemoryProposalBody(buildPersonaProposalBody(current))
    setMemoryNewEntityName(buildPersonaMemoryEntityName(current))
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryMessage('')
    memoryAttemptRef.current = null
    setMemoryPanelOpen(true)
  }

  function closeMemoryPanel(): void {
    if (memoryLoadState === 'loading' || memoryCreating || memorySubmitting) return
    setMemoryPanelOpen(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
  }

  async function loadMemorySnapshot(): Promise<void> {
    if (memoryBusy) return
    setMemoryLoadState('loading')
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    try {
      const snapshotRaw = await createStudioMemoryClient().brainSnapshot()
      const parsed = parseMemorySnapshot(snapshotRaw)
      if (!parsed) {
        setMemoryLoadState('error')
        setMemoryLoadError('读取到的记忆库快照格式异常（缺少可识别的快照对象）；未展示或选择任何人设实体，当前人设草稿已保留。')
        return
      }
      setMemoryEntities(parsed.entities)
      setMemoryProposals(parsed.proposals)
      setMemorySelectedEntityId((prev) => (parsed.entities.some((item) => item.id === prev) ? prev : ''))
      setMemoryLoadState('loaded')
    } catch (error) {
      setMemoryLoadState('error')
      setMemoryLoadError(describeMemoryError(error, '读取记忆库快照'))
    }
  }

  async function createMemoryEntity(): Promise<void> {
    if (memoryBusy) return
    const name = memoryNewEntityName.trim()
    if (!name) {
      setMemoryCreateError('请先填写要登记的人设实体名称；未调用创建。')
      return
    }
    if (name.length > PERSONA_MEMORY_ENTITY_NAME_MAX) {
      setMemoryCreateError(`人设实体名称不能超过 ${PERSONA_MEMORY_ENTITY_NAME_MAX} 个字符；未调用创建。`)
      return
    }
    if (/[\u0000-\u001f\u007f]/.test(name)) {
      setMemoryCreateError('人设实体名称不能包含控制字符；未调用创建。')
      return
    }
    setMemoryCreating(true)
    setMemoryCreateError('')
    try {
      const result = await createStudioMemoryClient().createEntity({ action: 'create', type: 'persona', name })
      const entity = extractCreatedPersonaEntity(result)
      if (!entity) {
        setMemoryCreateError('登记人设实体失败：服务响应缺少有效的人设实体 ID（应为 per_ 开头），未创建提案；当前人设草稿已保留。')
        return
      }
      setMemoryEntities((prev) => (
        prev.some((item) => item.id === entity.id)
          ? prev.map((item) => (item.id === entity.id ? entity : item))
          : [...prev, entity]
      ))
      setMemorySelectedEntityId(entity.id)
      setMemoryNewEntityName(entity.name)
      setMemoryMessage(`已登记人设实体「${entity.name}」（${entity.id}）；尚未提交任何提案。`)
    } catch (error) {
      setMemoryCreateError(describeMemoryError(error, '创建人设实体'))
    } finally {
      setMemoryCreating(false)
    }
  }

  async function submitMemoryProposal(): Promise<void> {
    if (memoryBusy) return
    const entity = memoryEntities.find((item) => item.id === memorySelectedEntityId)
    if (!entity) {
      setMemorySubmitError('请先读取记忆库并明确选择一个人设实体（或显式创建后再选择）；未选择前不会提交提案。')
      return
    }
    const title = memoryProposalTitle.replace(/\r\n/g, '\n').trim()
    const body = memoryProposalBody.trim()
    if (!title) {
      setMemorySubmitError('请填写提案标题；未提交任何内容。')
      return
    }
    if (title.length > PERSONA_PROPOSAL_TITLE_MAX) {
      setMemorySubmitError(`提案标题不能超过 ${PERSONA_PROPOSAL_TITLE_MAX} 个字符；未提交任何内容。`)
      return
    }
    if (!body) {
      setMemorySubmitError('请填写提案正文；未提交任何内容。')
      return
    }
    if (body.length > PERSONA_PROPOSAL_BODY_MAX) {
      setMemorySubmitError(`提案正文不能超过 ${PERSONA_PROPOSAL_BODY_MAX} 个字符；未提交任何内容。`)
      return
    }
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(entity.id)) {
      setMemorySubmitError('所选人设实体 ID 不符合记忆服务的安全标识格式；未提交提案。')
      return
    }
    const current = snapshotRef.current
    const sourceText = buildPersonaProposalSourceText(current)
    const signature = JSON.stringify({ entityId: entity.id, title, body, sourceText })
    let attempt = memoryAttemptRef.current
    if (!attempt || attempt.signature !== signature) {
      attempt = {
        signature,
        requestId: newMemoryRequestId(),
        idempotencyKey: newMemoryIdempotencyKey(),
      }
      memoryAttemptRef.current = attempt
    }
    setMemorySubmitting(true)
    setMemorySubmitError('')
    try {
      const client = createStudioMemoryClient()
      const input = client.buildPersonaProposalInput({
        title,
        body,
        bindings: { personaId: entity.id },
        sourceKind: 'manual',
        sourceText,
        requestId: attempt.requestId,
        idempotencyKey: attempt.idempotencyKey,
      })
      const result = await client.createProposal(input)
      const parsed = parseProposalCreateResult(result, title, entity)
      if (!parsed) {
        setMemorySubmitError('提交响应缺少有效的提案 ID 或状态，无法确认是否形成待确认提案；未记录成功回执，当前人设草稿已保留，请先到记忆页核对。')
        return
      }
      const receipt = parsed.receipt
      const message = receipt.status === 'pending'
        ? parsed.created
          ? `已提交为待确认提案：${receipt.proposalId}（待本人确认，尚未写入正式记忆；本页未调用审核，不会自动采用或注入）。`
          : `服务端识别到相同来源的待确认提案（未重复创建）：${receipt.proposalId}（待本人确认，尚未写入正式记忆）。`
        : `提案已记录：${receipt.proposalId}，服务端返回状态 ${receipt.status}；本页未调用审核，请到记忆页核对。`
      const nextSnapshot = normalizePersonaDraft({ ...current, memoryProposal: receipt }, context)
      setMemoryReceipt(receipt)
      memoryAttemptRef.current = null
      setMemoryPanelOpen(false)
      setMemoryLoadError('')
      setMemoryCreateError('')
      setMemorySubmitError('')
      setMemoryMessage(message)
      notify(actions, message, 'info')
      void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot, { kind: 'manual' })
    } catch (error) {
      setMemorySubmitError(describeMemoryError(error, '提交待确认提案'))
    } finally {
      setMemorySubmitting(false)
    }
  }

  function startEditModule(id: ModuleId) {
    const current = moduleValues[id] ?? {}
    const draftCopy: Record<string, string> = {}
    for (const field of MODULE_DEFS.find((def) => def.id === id)?.fields ?? []) {
      draftCopy[field] = current[field] ?? ''
    }
    setModuleDrafts((prev) => ({ ...prev, [id]: draftCopy }))
    setEditingModule(id)
    setGlobalEditing(false)
  }

  function updateModuleDraft(id: ModuleId, label: string, value: string) {
    setModuleDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] ?? {}), [label]: value },
    }))
  }

  function saveModule(id: ModuleId) {
    const values = moduleDrafts[id] ?? {}
    setModuleValues((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), ...values } }))
    setEditingModule(null)
    setModuleDrafts((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })
    notify(actions, '已更新本模块创作草稿（会自动暂存；不写入知识库或正式档案）。', 'ok')
  }

  function cancelEdit() {
    setEditingModule(null)
    setGlobalEditing(false)
    setModuleDrafts({})
  }

  function toggleGlobalEdit() {
    if (globalEditing) {
      cancelEdit()
      return
    }
    const allDrafts: ModuleDrafts = {}
    for (const def of MODULE_DEFS) {
      const copy: Record<string, string> = {}
      for (const label of def.fields) copy[label] = moduleValues[def.id]?.[label] ?? ''
      allDrafts[def.id] = copy
    }
    setModuleDrafts(allDrafts)
    setEditingModule(null)
    setGlobalEditing(true)
  }

  function saveGlobalEdit() {
    setModuleValues((prev) => {
      const next: ModuleValues = { ...prev }
      for (const def of MODULE_DEFS) {
        next[def.id] = { ...(prev[def.id] ?? {}), ...(moduleDrafts[def.id] ?? {}) }
      }
      return next
    })
    setModuleDrafts({})
    setGlobalEditing(false)
    notify(actions, '已更新全部模块的创作草稿（会自动暂存；不写入知识库或正式档案）。', 'ok')
  }

  function createNewDraft() {
    setDraft(emptyDraft())
    setPersonaRefId('')
    setProductRefId('')
    setMaterialIds([])
    setInjectOn(false)
    setSelectedPositioning('')
    setSelectedPackaging('')
    setModuleValues(emptyModuleValues())
    setModuleDrafts({})
    setEditingModule(null)
    setGlobalEditing(false)
    setSimpleStep(0)
    setAdvancedStep(0)
    setPhase('questionnaire')
    setPageView('work')
    setErrors({})
    setAlert('')
    setHandoffState('idle')
    setAiCandidates([])
    setAiState('idle')
    setAiMessage('')
    setSaveState('idle')
    setSaveMessage('')
    setKnowledgeDoc(null)
    setArchiveOpen(false)
    setArchiveBusy(false)
    setKnowledgeError('')
    setKnowledgeMessage('')
    setMemoryReceipt(null)
    setMemoryMessage('')
    setMemoryPanelOpen(false)
    setMemoryLoadState('idle')
    setMemoryEntities([])
    setMemoryProposals([])
    setMemorySelectedEntityId('')
    setMemoryNewEntityName('')
    setMemoryCreating(false)
    setMemorySubmitting(false)
    setMemoryLoadError('')
    setMemoryCreateError('')
    setMemorySubmitError('')
    setMemoryProposalTitle('')
    setMemoryProposalBody('')
    memoryAttemptRef.current = null
    notify(actions, '已新建人设创作草稿；不会写入知识库或正式档案。', 'info')
  }

  /* Preview fields / progress depend on mode. */
  const previewFields: PreviewField[] = useMemo(() => {
    if (mode === 'simple') {
      return [
        { id: 'industry', label: '行业', value: draft.industry },
        { id: 'role', label: '身份', value: draft.role },
        { id: 'primaryBusiness', label: '主要业务', value: draft.primaryBusiness },
        { id: 'targetClients', label: '目标客户', value: draft.targetClients },
        { id: 'clientPainPoints', label: '客户困扰', value: draft.clientPainPoints },
        { id: 'desiredImage', label: '希望建立的形象', value: draft.desiredImage },
        { id: 'additionalInfo', label: '补充资料', value: draft.additionalInfo },
      ]
    }
    return [
      { id: 'publicName', label: '姓名/昵称', value: draft.publicName },
      { id: 'occupation', label: '职业身份', value: draft.occupation },
      { id: 'audiences', label: '目标人群', value: draft.audiences || draft.targetClients },
      { id: 'products', label: '产品/服务', value: draft.products || draft.primaryBusiness },
      { id: 'differentiation', label: '真实差异', value: draft.differentiation },
      { id: 'platforms', label: '经营平台', value: draft.platforms },
      { id: 'contentThemes', label: '内容主题', value: draft.contentThemes },
    ]
  }, [mode, draft])
  const filledPreview = previewFields.filter((field) => field.value.trim()).length
  const stepHint =
    mode === 'simple'
      ? SIMPLE_STEPS[simpleStep]?.label ?? ''
      : ADVANCED_STEPS[advancedStep]?.label ?? ''
  const summaryTitle =
    draft.publicName.trim() || draft.role.trim() || draft.industry.trim() || '你的职业身份'
  const summaryTag =
    draft.industry.trim() || (mode === 'simple' ? '所在行业' : '职业身份')
  const refLabel = personaRef ? personaRef.label : null

  const handoffLabel = !canHandoff
    ? '待接入 AI 对话'
    : handoffState === 'sending'
      ? '正在带入…'
      : '带到 AI 对话'

  const handoffButton = (variant: 'primary' | 'ghost') => (
    <button
      type="button"
      className={`persona-btn ${variant === 'primary' ? 'persona-btn--primary' : 'persona-btn--outline'} persona-btn--sm`}
      disabled={!canHandoff || handoffState === 'sending'}
      onClick={() => void handleHandoff()}
      title={canHandoff ? '把当前草稿交接到官方 AI 对话（不会自动发送）' : '当前宿主未接入「带到 AI 对话」'}
    >
      <IconSparkles size={15} />
      <span>{handoffLabel}</span>
    </button>
  )

  const studioReady = context?.execution?.status().state === 'ready'
  const analyzeLabel = !studioReady
    ? 'AI 分析定位（未接入）'
    : aiState === 'running'
      ? 'AI 分析中…'
      : 'AI 分析定位'
  const analyzeButton = (
    <button
      type="button"
      className="persona-btn persona-btn--primary persona-btn--sm"
      disabled={!studioReady || aiState === 'running'}
      onClick={() => void runPersonaAi('analyze')}
      title={studioReady ? '分析问卷并生成候选建议；只有采用后才会写入模块' : (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')}
    >
      <IconSparkles size={15} />
      <span>{analyzeLabel}</span>
    </button>
  )

  function renderAiPanel() {
    if (aiState === 'idle' && aiCandidates.length === 0 && !aiMessage) return null
    const selectedCount = aiCandidates.filter((candidate) => candidate.selected).length
    const stateLabel = aiState === 'running'
      ? '执行中'
      : aiState === 'pending'
        ? '等待处理'
        : aiState === 'cancelled'
          ? '已取消'
          : aiState === 'error'
            ? '未完成'
            : aiState === 'completed'
              ? '待采用'
              : '空闲'
    return (
      <section
        className="persona-ai-panel"
        aria-label="AI 建议候选"
        data-persona-ai-state={aiState}
        data-persona-ai-candidates={aiCandidates.length}
        style={{
          marginTop: 16,
          padding: '14px 16px',
          borderRadius: 14,
          border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1))',
          background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <IconSparkles size={15} />
            <strong style={{ fontSize: 14 }}>AI 建议候选</strong>
            <span className="persona-badge persona-badge--draft">{stateLabel}</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            {aiState === 'running' ? (
              <button type="button" className="persona-btn persona-btn--outline persona-btn--sm" onClick={cancelPersonaAi}>
                取消执行
              </button>
            ) : null}
            {aiCandidates.length > 0 && aiState !== 'running' ? (
              <button
                type="button"
                className="persona-btn persona-btn--ghost persona-btn--sm"
                onClick={() => {
                  setAiCandidates([])
                  setAiState('idle')
                  setAiMessage('已清空候选建议；现有模块未改变。')
                }}
              >
                清空候选
              </button>
            ) : null}
            {aiCandidates.length === 0 && aiState !== 'running' ? (
              <button
                type="button"
                className="persona-btn persona-btn--ghost persona-btn--sm"
                onClick={() => {
                  setAiState('idle')
                  setAiMessage('')
                }}
              >
                关闭
              </button>
            ) : null}
          </div>
        </header>
        {aiMessage ? (
          <p
            role={aiState === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            style={{
              margin: 0,
              fontSize: 12.5,
              lineHeight: 1.6,
              color: aiState === 'error'
                ? 'var(--dsw-alias-label-danger, #b42318)'
                : 'var(--dsw-alias-label-secondary, #52525b)',
            }}
          >
            {aiMessage}
          </p>
        ) : null}
        {aiCandidates.length > 0 ? (
          <>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary, #52525b)' }}>
              以下仅为候选建议，尚未写入下方模块。可修改内容、指定归属模块与字段；只有勾选并点击「采用所选」才会更新模块。
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {aiCandidates.map((candidate, index) => {
                const def = candidate.moduleId
                  ? MODULE_DEFS.find((entry) => entry.id === candidate.moduleId)
                  : undefined
                return (
                  <article
                    key={candidate.id}
                    data-persona-candidate={candidate.id}
                    style={{
                      border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
                      borderRadius: 10,
                      padding: '10px 12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                        <input
                          type="checkbox"
                          checked={candidate.selected}
                          aria-label={`选择 AI 建议 ${index + 1}`}
                          onChange={() => updateAiCandidate(candidate.id, { selected: !candidate.selected })}
                        />
                        <span>采用第 {index + 1} 条</span>
                      </label>
                      {candidate.note ? (
                        <span className="persona-badge persona-badge--mode">{candidate.note}</span>
                      ) : null}
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
                        <div style={{ width: 180 }}>
                          <RestoredSelect
                            variant="field"
                            ariaLabel={`AI 建议 ${index + 1} 归属模块`}
                            value={candidate.moduleId}
                            options={[
                              { value: '', label: '选择归属模块' },
                              ...MODULE_DEFS.map((entry) => ({ value: entry.id, label: `${entry.num} ${entry.title}` })),
                            ]}
                            onChange={(value) => changeAiCandidateModule(candidate.id, value)}
                          />
                        </div>
                        {def ? (
                          <div style={{ width: 180 }}>
                            <RestoredSelect
                              variant="field"
                              ariaLabel={`AI 建议 ${index + 1} 目标字段`}
                              value={candidate.field}
                              options={def.fields.map((label) => ({ value: label, label }))}
                              onChange={(value) => updateAiCandidate(candidate.id, { field: value })}
                            />
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <textarea
                      className="persona-textarea"
                      rows={Math.min(6, Math.max(2, Math.ceil(candidate.text.length / 60)))}
                      value={candidate.text}
                      aria-label={`AI 建议 ${index + 1} 内容`}
                      placeholder="在此编辑候选内容"
                      onCompositionStart={() => setComposing(true)}
                      onCompositionEnd={() => setComposing(false)}
                      onChange={(event) => updateAiCandidate(candidate.id, { text: event.target.value })}
                    />
                  </article>
                )
              })}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="persona-btn persona-btn--primary persona-btn--sm"
                disabled={selectedCount === 0}
                onClick={adoptPersonaCandidates}
              >
                采用所选（{selectedCount}）
              </button>
            </div>
          </>
        ) : null}
      </section>
    )
  }

  /* ---- Questionnaire ---- */
  function renderSimpleStep() {
    if (simpleStep === 0) {
      const industryId = `${uid}-industry`
      const roleId = `${uid}-role`
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{SIMPLE_STEPS[0].title}</h3>
            <p>{SIMPLE_STEPS[0].lead}</p>
          </div>
          <div className="persona-form-core">
            <p className="persona-identity-sentence">
              <span>我是一名</span>
              <span className="persona-identity-field">
                <label className="persona-sr-only" htmlFor={industryId}>
                  所属行业
                </label>
                <input
                  id={industryId}
                  className="persona-identity-field__input"
                  type="text"
                  value={draft.industry}
                  placeholder="所在行业"
                  aria-invalid={errors.industry ? 'true' : undefined}
                  aria-describedby={errors.industry ? `${uid}-industry-error` : undefined}
                  onChange={(event) => updateField('industry', event.target.value)}
                />
              </span>
              <span>领域的</span>
              <span className="persona-identity-field">
                <label className="persona-sr-only" htmlFor={roleId}>
                  职业身份
                </label>
                <input
                  id={roleId}
                  className="persona-identity-field__input"
                  type="text"
                  value={draft.role}
                  placeholder="你的职业身份"
                  aria-invalid={errors.role ? 'true' : undefined}
                  aria-describedby={errors.role ? `${uid}-role-error` : undefined}
                  onChange={(event) => updateField('role', event.target.value)}
                />
              </span>
              <span>。</span>
            </p>
            {errors.industry ? (
              <p id={`${uid}-industry-error`} className="persona-field-error" role="alert">
                {errors.industry}
              </p>
            ) : null}
            {errors.role ? (
              <p id={`${uid}-role-error`} className="persona-field-error" role="alert">
                {errors.role}
              </p>
            ) : null}
            <div className="persona-identity-examples" aria-label="常用行业与身份示例">
              <div className="persona-identity-examples__row">
                <span>行业示例</span>
                {INDUSTRY_OPTIONS.slice(0, 5).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => updateField('industry', option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <div className="persona-identity-examples__row">
                <span>身份示例</span>
                {ROLE_OPTIONS.slice(0, 4).map((option) => (
                  <button key={option} type="button" onClick={() => updateField('role', option)}>
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <p className="persona-form-core__hint">
              行业和身份为必填项，填写后即可继续；示例仅作占位，不代表官方数据或生成结果。
            </p>
          </div>
        </div>
      )
    }
    if (simpleStep === 1) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{SIMPLE_STEPS[1].title}</h3>
            <p>{SIMPLE_STEPS[1].lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell
              id={`${uid}-primary-business`}
              label="你主要做什么？"
              hint="用平常话写一句就行，写清具体提供什么产品或服务。"
              required
              error={errors.primaryBusiness}
            >
              <textarea
                id={`${uid}-primary-business`}
                className="persona-textarea persona-textarea--hero"
                rows={3}
                value={draft.primaryBusiness}
                placeholder="例如：帮小店做抖音团购短视频，从选题到发布一条龙"
                aria-required="true"
                aria-invalid={errors.primaryBusiness ? 'true' : undefined}
                onChange={(event) => updateField('primaryBusiness', event.target.value)}
              />
            </FieldShell>
            <FieldShell
              id={`${uid}-target-clients`}
              label="目标客户"
              hint="为谁解决什么问题；越具体，后续整理越准。"
              required
              error={errors.targetClients}
            >
              <input
                id={`${uid}-target-clients`}
                className="persona-input"
                type="text"
                value={draft.targetClients}
                placeholder="为谁解决什么问题"
                aria-required="true"
                aria-invalid={errors.targetClients ? 'true' : undefined}
                onChange={(event) => updateField('targetClients', event.target.value)}
              />
            </FieldShell>
          </div>
        </div>
      )
    }
    return (
      <div className="persona-form-step">
        <div className="persona-form-step__heading">
          <h3>{SIMPLE_STEPS[2].title}</h3>
          <p>{SIMPLE_STEPS[2].lead}</p>
        </div>
        <div className="persona-form-core">
          <details className="persona-form-extra" open>
            <summary className="persona-form-extra__summary">
              <span>补充信息（选填）</span>
              <span className="persona-form-extra__badge">
                {[
                  draft.clientPainPoints,
                  draft.desiredImage,
                  draft.additionalInfo,
                  draft.cases,
                  draft.taboos,
                  draft.sources,
                ].filter((value) => value.trim()).length}
              </span>
              <IconChevronDown size={16} className="persona-form-extra__chevron" />
            </summary>
            <div className="persona-form-extra__body">
              <div className="persona-form-pair">
                <FieldShell
                  id={`${uid}-pain-points`}
                  label="客户困扰"
                  hint="他们最常卡在哪、最头疼什么。"
                >
                  <textarea
                    id={`${uid}-pain-points`}
                    className="persona-textarea"
                    rows={2}
                    value={draft.clientPainPoints}
                    placeholder="他们最常卡在哪、最头疼什么"
                    onChange={(event) => updateField('clientPainPoints', event.target.value)}
                  />
                </FieldShell>
                <FieldShell
                  id={`${uid}-desired-image`}
                  label="希望建立的形象"
                  hint="例如：靠谱、好沟通、不喊口号。"
                >
                  <input
                    id={`${uid}-desired-image`}
                    className="persona-input"
                    type="text"
                    value={draft.desiredImage}
                    placeholder="例如：靠谱、好沟通、不喊口号"
                    onChange={(event) => updateField('desiredImage', event.target.value)}
                  />
                </FieldShell>
              </div>
              <FieldShell
                id={`${uid}-additional`}
                label="补充资料"
                hint="已有简介、产品资料等纯文本；可选。"
              >
                <textarea
                  id={`${uid}-additional`}
                  className="persona-textarea"
                  rows={2}
                  value={draft.additionalInfo}
                  placeholder="已有简介、产品资料等纯文本"
                  onChange={(event) => updateField('additionalInfo', event.target.value)}
                />
              </FieldShell>
              <div className="persona-form-pair">
                <FieldShell id={`${uid}-cases`} label="参考案例" hint="可选：可参考的案例或代表表达。">
                  <textarea
                    id={`${uid}-cases`}
                    className="persona-textarea"
                    rows={2}
                    value={draft.cases}
                    placeholder="可选：写下可参考的案例或代表表达"
                    onChange={(event) => updateField('cases', event.target.value)}
                  />
                </FieldShell>
                <FieldShell id={`${uid}-taboos`} label="表达禁忌" hint="例如：不夸大功效、不使用绝对化承诺。">
                  <textarea
                    id={`${uid}-taboos`}
                    className="persona-textarea"
                    rows={2}
                    value={draft.taboos}
                    placeholder="例如：不夸大功效、不使用绝对化承诺"
                    onChange={(event) => updateField('taboos', event.target.value)}
                  />
                </FieldShell>
              </div>
              <FieldShell id={`${uid}-sources`} label="来源说明" hint="可选：这些资料的来源说明，便于核对。">
                <input
                  id={`${uid}-sources`}
                  className="persona-input"
                  type="text"
                  value={draft.sources}
                  placeholder="可选：这些资料的来源说明，便于核对"
                  onChange={(event) => updateField('sources', event.target.value)}
                />
              </FieldShell>
              <div className="persona-memory" role="group" aria-label="个人记忆建议确认">
                <label className="persona-memory__row" htmlFor={`${uid}-memory-confirm`}>
                  <input
                    id={`${uid}-memory-confirm`}
                    type="checkbox"
                    checked={draft.memoryConfirm}
                    onChange={(event) => {
                      const checked = event.target.checked
                      setDraft((prev) => ({
                        ...prev,
                        memoryConfirm: checked,
                        memorySuggestion: checked ? prev.memorySuggestion : false,
                      }))
                    }}
                  />
                  <span>
                    我明确确认：后续若接入记忆服务，可把这份人设作为待确认记忆建议；仍需再次确认，不会自动覆盖个人记忆。
                  </span>
                </label>
                <div className="persona-memory__actions">
                  <button
                    type="button"
                    className="persona-btn persona-btn--outline persona-btn--sm"
                    disabled={!draft.memoryConfirm}
                    onClick={() => {
                      updateField('memorySuggestion', true)
                      notify(actions, '已标记为待确认记忆建议（仅本地，未写入记忆）。', 'info')
                    }}
                  >
                    标记为待确认记忆建议（仅本地）
                  </button>
                  {draft.memorySuggestion ? (
                    <span className="persona-memory__chip">待确认 · 未写入记忆</span>
                  ) : null}
                </div>
              </div>
            </div>
          </details>
        </div>
      </div>
    )
  }

  function renderAdvancedStep() {
    const step = ADVANCED_STEPS[advancedStep]
    if (advancedStep === 0) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{step.title}</h3>
            <p>{step.lead}</p>
          </div>
          <div className="persona-form-core">
            <div className="persona-form-pair">
              <FieldShell id={`${uid}-adv-name`} label="公开使用的姓名或昵称" hint="填写姓名、常用昵称或账号名。">
                <input
                  id={`${uid}-adv-name`}
                  className="persona-input"
                  type="text"
                  value={draft.publicName}
                  placeholder="姓名、常用昵称或账号名"
                  onChange={(event) => updateField('publicName', event.target.value)}
                />
              </FieldShell>
              <FieldShell
                id={`${uid}-adv-education`}
                label="专业、教育、培训或认证经历（选填）"
                hint="可逐条填写专业、课程、培训或认证。"
              >
                <input
                  id={`${uid}-adv-education`}
                  className="persona-input"
                  type="text"
                  value={draft.education}
                  placeholder="例如：某认证 / 某课程"
                  onChange={(event) => updateField('education', event.target.value)}
                />
              </FieldShell>
            </div>
            <FieldShell
              id={`${uid}-adv-occupation`}
              label="职业身份、行业、细分领域与从业年限"
              hint="分别填写身份、行业、细分领域和年限。"
            >
              <textarea
                id={`${uid}-adv-occupation`}
                className="persona-textarea"
                rows={3}
                value={draft.occupation}
                placeholder="例如：内容营销行业的内容运营顾问，从业 5 年"
                onChange={(event) => updateField('occupation', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-work`} label="与当前业务相关的工作经历" hint="可填写多段经历，每段说明时间、岗位、职责、服务对象。">
              <textarea
                id={`${uid}-adv-work`}
                className="persona-textarea"
                rows={3}
                value={draft.workExperience}
                placeholder="按时间列出相关经历"
                onChange={(event) => updateField('workExperience', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-strengths`} label="最擅长的 1—3 件事" hint="说明擅长的事情、应用场景和具体例子。">
              <textarea
                id={`${uid}-adv-strengths`}
                className="persona-textarea"
                rows={3}
                value={draft.strengths}
                placeholder="擅长什么，举一个例子"
                onChange={(event) => updateField('strengths', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-cases`} label="代表性项目、服务案例或作品" hint="每个案例说明背景、职责、做法、结果；没有可写「暂无」。">
              <textarea
                id={`${uid}-adv-cases`}
                className="persona-textarea"
                rows={3}
                value={draft.cases}
                placeholder="案例背景、做法与结果"
                onChange={(event) => updateField('cases', event.target.value)}
              />
            </FieldShell>
          </div>
        </div>
      )
    }
    if (advancedStep === 1) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{step.title}</h3>
            <p>{step.lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell id={`${uid}-adv-audiences`} label="想服务或已经服务过哪些人群？最想优先服务谁？" hint="描述人群身份、行业、发展阶段或服务地区。">
              <textarea
                id={`${uid}-adv-audiences`}
                className="persona-textarea"
                rows={3}
                value={draft.audiences}
                placeholder="人群身份、阶段与最想优先服务的人"
                onChange={(event) => updateField('audiences', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-situations`} label="客户通常在什么情况下遇到问题？他们怎么说？" hint="填写具体场景、问题或客户原话。">
              <textarea
                id={`${uid}-adv-situations`}
                className="persona-textarea"
                rows={3}
                value={draft.clientSituations}
                placeholder="触发场景与客户原话"
                onChange={(event) => updateField('clientSituations', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-paid`} label="是否有人为你的产品或服务付过费？" hint="先选择付费情况，再在下方补充产品或服务。">
              <div className="persona-q-choice-group" role="radiogroup" aria-label="付费情况">
                {PAID_STATUS_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={draft.paidStatus === option.value}
                    className="persona-q-choice"
                    data-selected={draft.paidStatus === option.value ? 'true' : 'false'}
                    onClick={() => updateField('paidStatus', option.value)}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </FieldShell>
            <FieldShell id={`${uid}-adv-products`} label="目前有哪些产品或服务？分别处于什么阶段？" hint="可填写多项；每项说明名称、服务对象和阶段。">
              <textarea
                id={`${uid}-adv-products`}
                className="persona-textarea"
                rows={3}
                value={draft.products}
                placeholder="产品/服务名称、服务对象、阶段"
                onChange={(event) => updateField('products', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-delivery`} label="这些产品或服务如何交付？能解决什么、有哪些边界？" hint="可按产品或服务逐项说明交付方式、效果和不能承诺的事项。">
              <textarea
                id={`${uid}-adv-delivery`}
                className="persona-textarea"
                rows={3}
                value={draft.delivery}
                placeholder="交付方式、效果与不能承诺的边界"
                onChange={(event) => updateField('delivery', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-goals`} label="希望账号优先实现什么目标？" hint="可多选目标；收入方式等计划可在补充资料中说明。">
              <div className="persona-q-choice-group" role="group" aria-label="账号目标">
                {ACCOUNT_GOALS.map((option) => {
                  const checked = draft.accountGoals.includes(option.value)
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className="persona-q-choice"
                      aria-pressed={checked}
                      data-selected={checked ? 'true' : 'false'}
                      onClick={() =>
                        updateField(
                          'accountGoals',
                          checked
                            ? draft.accountGoals.filter((id) => id !== option.value)
                            : [...draft.accountGoals, option.value],
                        )
                      }
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
            </FieldShell>
          </div>
        </div>
      )
    }
    if (advancedStep === 2) {
      return (
        <div className="persona-form-step">
          <div className="persona-form-step__heading">
            <h3>{step.title}</h3>
            <p>{step.lead}</p>
          </div>
          <div className="persona-form-core">
            <FieldShell id={`${uid}-adv-methods`} label="有反复使用的工作方法、流程、工具或判断原则吗？" hint="说明方法是什么、在什么场景下使用。">
              <textarea
                id={`${uid}-adv-methods`}
                className="persona-textarea"
                rows={3}
                value={draft.methods}
                placeholder="方法、流程或判断原则"
                onChange={(event) => updateField('methods', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-competitors`} label="针对客户的问题，你知道有哪些竞品或替代服务？" hint="可填写多个名称或服务类型，并说明其解决方式。">
              <textarea
                id={`${uid}-adv-competitors`}
                className="persona-textarea"
                rows={3}
                value={draft.competitors}
                placeholder="竞品或替代方式"
                onChange={(event) => updateField('competitors', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-diff`} label="你认为自己能提供哪些真实不同？这些不同对客户有什么帮助？" hint="结合实际做法或客户反馈说明。">
              <textarea
                id={`${uid}-adv-diff`}
                className="persona-textarea"
                rows={3}
                value={draft.differentiation}
                placeholder="真实不同与客户帮助"
                onChange={(event) => updateField('differentiation', event.target.value)}
              />
            </FieldShell>
          </div>
        </div>
      )
    }
    return (
      <div className="persona-form-step">
        <div className="persona-form-step__heading">
          <h3>{step.title}</h3>
          <p>{step.lead}</p>
        </div>
        <div className="persona-form-core">
          <FieldShell id={`${uid}-adv-platforms`} label="计划经营哪些平台？如已有账号，可写账号名称和简介。" hint="可一并填写希望保留或避免使用的词。">
            <textarea
              id={`${uid}-adv-platforms`}
              className="persona-textarea"
              rows={3}
              value={draft.platforms}
              placeholder="平台、账号名称、当前简介"
              onChange={(event) => updateField('platforms', event.target.value)}
            />
          </FieldShell>
          <FieldShell id={`${uid}-adv-keywords`} label="希望别人如何记住你？请用 3 个词描述自己。" hint="填写三个关键词，可简要说明原因。">
            <div className="persona-q-keywords">
              <input
                className="persona-input"
                type="text"
                value={draft.keyword1}
                placeholder="关键词一"
                aria-label="关键词一"
                onChange={(event) => updateField('keyword1', event.target.value)}
              />
              <input
                className="persona-input"
                type="text"
                value={draft.keyword2}
                placeholder="关键词二"
                aria-label="关键词二"
                onChange={(event) => updateField('keyword2', event.target.value)}
              />
              <input
                className="persona-input"
                type="text"
                value={draft.keyword3}
                placeholder="关键词三"
                aria-label="关键词三"
                onChange={(event) => updateField('keyword3', event.target.value)}
              />
            </div>
          </FieldShell>
          <FieldShell id={`${uid}-adv-themes`} label="哪些主题和内容形式愿意长期经营？哪些不适合？" hint="填写主题、适合的形式、不适合的形式。">
            <textarea
              id={`${uid}-adv-themes`}
              className="persona-textarea"
              rows={3}
              value={draft.contentThemes}
              placeholder="长期主题与适合/不适合的形式"
              onChange={(event) => updateField('contentThemes', event.target.value)}
            />
          </FieldShell>
          <div className="persona-form-pair">
            <FieldShell id={`${uid}-adv-persona-redlines`} label="人设红线" hint="哪些身份、资历或经历不能被包装或暗示？">
              <textarea
                id={`${uid}-adv-persona-redlines`}
                className="persona-textarea"
                rows={2}
                value={draft.personaRedlines}
                placeholder="例如：不能假装专家、不能虚构经历"
                onChange={(event) => updateField('personaRedlines', event.target.value)}
              />
            </FieldShell>
            <FieldShell id={`${uid}-adv-content-redlines`} label="内容红线" hint="哪些话题、信息或宣传承诺不能出现？">
              <textarea
                id={`${uid}-adv-content-redlines`}
                className="persona-textarea"
                rows={2}
                value={draft.contentRedlines}
                placeholder="例如：不能公开的信息、不能作出的效果承诺"
                onChange={(event) => updateField('contentRedlines', event.target.value)}
              />
            </FieldShell>
          </div>
          <FieldShell id={`${uid}-adv-style-redlines`} label="风格红线" hint="不希望内容使用哪些语气或风格表现方式？">
            <textarea
              id={`${uid}-adv-style-redlines`}
              className="persona-textarea"
              rows={2}
              value={draft.styleRedlines}
              placeholder="例如：说教、攻击性、夸张、贩卖焦虑"
              onChange={(event) => updateField('styleRedlines', event.target.value)}
            />
          </FieldShell>
          <details className="persona-form-extra" open>
            <summary className="persona-form-extra__summary">
              <span>补充资料与引用</span>
              <span className="persona-form-extra__badge">
                {materialIds.length + (personaRefId ? 1 : 0) + (productRefId ? 1 : 0)}
              </span>
              <IconChevronDown size={16} className="persona-form-extra__chevron" />
            </summary>
            <div className="persona-form-extra__body">
              <FieldShell id={`${uid}-adv-summary`} label="补充资料" hint="已有简介、产品资料等纯文本；可选。">
                <textarea
                  id={`${uid}-adv-summary`}
                  className="persona-textarea"
                  rows={2}
                  value={draft.additionalInfo}
                  placeholder="已有简介、产品资料等纯文本"
                  onChange={(event) => updateField('additionalInfo', event.target.value)}
                />
              </FieldShell>
            </div>
          </details>
        </div>
      </div>
    )
  }

  const currentStepIndex = mode === 'simple' ? simpleStep : advancedStep
  const steps = mode === 'simple' ? SIMPLE_STEPS : ADVANCED_STEPS
  const isLastStep = currentStepIndex === steps.length - 1

  function renderQuestionnaire() {
    return (
      <div className="persona-form-container">
        <section className="persona-form-card" aria-label="人设问卷" data-restored-persona-form="">
          <header className="persona-form-card__header">
            <div className="persona-form-card__header-row">
              <div className="persona-form-card__stepper-group">
                <nav className="persona-form-stepper" aria-label="人设填写步骤">
                  {steps.map((stepItem, index) => (
                    <span key={stepItem.id} className="persona-form-stepper__item">
                      <button
                        type="button"
                        className={
                          index === currentStepIndex
                            ? 'is-current'
                            : index < currentStepIndex
                              ? 'is-complete'
                              : ''
                        }
                        aria-current={index === currentStepIndex ? 'step' : undefined}
                        onClick={() => goToStep(index)}
                      >
                        <span className="persona-form-stepper__number">{index + 1}</span>
                        <span className="persona-form-stepper__label">{stepItem.label}</span>
                      </button>
                      {index < steps.length - 1 ? (
                        <span
                          className={`persona-form-stepper__connector${index < currentStepIndex ? ' is-complete' : ''}`}
                          aria-hidden="true"
                        />
                      ) : null}
                    </span>
                  ))}
                </nav>
              </div>
            </div>
          </header>
          <form
            className="persona-form-card__form"
            onSubmit={(event) => event.preventDefault()}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            noValidate
          >
            <div className="persona-form-card__scroll">
              <div className="persona-form-card__body">
                {mode === 'simple' ? renderSimpleStep() : renderAdvancedStep()}
              </div>
              <div className="persona-form-card__refs">
                <ReferenceBlock
                  context={context}
                  personaRefId={personaRefId}
                  productRefId={productRefId}
                  materialIds={materialIds}
                  onSelectPersona={selectPersonaRef}
                  onClearPersona={() => setPersonaRefId('')}
                  onSelectProduct={setProductRefId}
                  onClearProduct={() => setProductRefId('')}
                  onToggleMaterial={toggleMaterial}
                />
              </div>
            </div>
            <footer className="persona-form-card__footer">
              <button
                type="button"
                className="persona-btn persona-btn--ghost persona-btn--sm"
                onClick={applyExample}
              >
                填入示例
              </button>
              <div className="persona-form-card__actions-end">
                {currentStepIndex > 0 ? (
                  <button
                    type="button"
                    className="persona-btn persona-btn--ghost persona-btn--sm"
                    onClick={() => goToStep(currentStepIndex - 1)}
                  >
                    上一步
                  </button>
                ) : null}
                {!isLastStep ? (
                  <>
                    {handoffButton('ghost')}
                    <button
                      type="button"
                      className="persona-btn persona-btn--primary persona-btn--sm persona-form-next"
                      onClick={() => goToStep(currentStepIndex + 1)}
                    >
                      <span>下一步</span>
                      <IconArrowRight size={15} />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="persona-btn persona-btn--outline persona-btn--sm"
                      onClick={() => {
                        setPhase('select')
                        setAlert('')
                      }}
                    >
                      预览选方案
                    </button>
                    {handoffButton('ghost')}
                    {aiState === 'running' ? (
                      <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" onClick={cancelPersonaAi}>
                        取消执行
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="persona-btn persona-btn--primary persona-btn--action"
                      disabled={!studioReady || aiState === 'running'}
                      onClick={() => void runPersonaAi('analyze')}
                      title={studioReady ? '分析问卷并生成候选建议；只有采用后才会写入模块' : (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')}
                    >
                      <IconSparkles size={16} />
                      <span>{analyzeLabel}</span>
                    </button>
                  </>
                )}
              </div>
            </footer>
          </form>
        </section>
      </div>
    )
  }

  const showPreview = pageView === 'work' && phase !== 'select' && !previewCollapsed
  const workspaceClass =
    phase === 'select'
      ? 'persona-workspace persona-workspace--select-focus'
      : `persona-workspace ${showPreview ? 'persona-workspace--split' : 'persona-workspace--single'}`

  return (
    <RestoredRoot
      pageId="persona"
      className="persona-restored"
      labelledBy={`${uid}-title`}
    >
      <RestoredHeader
        title="人设账号卡"
        titleId={`${uid}-title`}
        onBack={actions?.onBack}
        leading={
          <>
            <div className="persona-mode-toggle no996-topbarSeg" role="tablist" aria-label="人设模式选择">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'simple'}
                className={`persona-mode-toggle__item${mode === 'simple' ? ' persona-mode-toggle__item--active' : ''}`}
                onClick={() => setMode('simple')}
                onKeyDown={(event) =>
                  handleTabKeys<PersonaMode>(event, ['simple', 'advanced'], mode, setMode)
                }
              >
                简易版
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'advanced'}
                className={`persona-mode-toggle__item persona-mode-toggle__item--advanced${
                  mode === 'advanced' ? ' persona-mode-toggle__item--active' : ''
                }`}
                onClick={() => setMode('advanced')}
                onKeyDown={(event) =>
                  handleTabKeys<PersonaMode>(event, ['simple', 'advanced'], mode, setMode)
                }
              >
                <IconPlus size={12} />
                <span>高级版</span>
              </button>
            </div>
            <div className="persona-tabs no996-topbarSeg" role="tablist" aria-label="人设账号卡页面视图">
              <button
                type="button"
                role="tab"
                id={`${uid}-tab-work`}
                aria-selected={pageView === 'work'}
                aria-controls={simplePanelId}
                className={`persona-tabs__item${pageView === 'work' ? ' is-active' : ''}`}
                onClick={() => setPageView('work')}
                onKeyDown={(event) =>
                  handleTabKeys<PageView>(event, ['work', 'history'], pageView, setPageView)
                }
              >
                创作
              </button>
              <button
                type="button"
                role="tab"
                id={`${uid}-tab-history`}
                aria-selected={pageView === 'history'}
                aria-controls={historyPanelId}
                className={`persona-tabs__item${pageView === 'history' ? ' is-active' : ''}`}
                onClick={() => setPageView('history')}
                onKeyDown={(event) =>
                  handleTabKeys<PageView>(event, ['work', 'history'], pageView, setPageView)
                }
              >
                历史
                {history.entries.length > 0 ? (
                  <span className="persona-tabs__badge" aria-hidden="true">
                    {history.entries.length}
                  </span>
                ) : null}
              </button>
            </div>
            {pageView === 'work' ? (
              <div className="persona-phase-tabs no996-topbarSeg" role="tablist" aria-label="人设流程阶段（本地结构预览）">
                {(
                  [
                    ['questionnaire', '问卷'],
                    ['select', '选方案'],
                    ['profile', '档案'],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    role="tab"
                    aria-selected={phase === value}
                    className={`persona-phase-tabs__item${phase === value ? ' is-active' : ''}`}
                    onClick={() => {
                      setPhase(value)
                      setAlert('')
                    }}
                    onKeyDown={(event) =>
                      handleTabKeys<PersonaPhase>(
                        event,
                        ['questionnaire', 'select', 'profile'],
                        phase,
                        (next) => {
                          setPhase(next)
                          setAlert('')
                        },
                      )
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        }
        compact={
          <>
            <RestoredSelect
              variant="topbar"
              ariaLabel="人设账号卡页面视图"
              value={pageView}
              options={[
                { value: 'work', label: '创作' },
                { value: 'history', label: '历史' },
              ]}
              onChange={(value) => setPageView(value as PageView)}
            />
            {pageView === 'work' ? (
              <>
                <RestoredSelect
                  variant="topbar"
                  ariaLabel="人设模式"
                  value={mode}
                  options={[
                    { value: 'simple', label: '简易版' },
                    { value: 'advanced', label: '高级版' },
                  ]}
                  onChange={(value) => setMode(value as PersonaMode)}
                />
                <RestoredSelect
                  variant="topbar"
                  ariaLabel="人设流程阶段"
                  value={phase}
                  options={[
                    { value: 'questionnaire', label: '问卷' },
                    { value: 'select', label: '选方案' },
                    { value: 'profile', label: '档案' },
                  ]}
                  onChange={(value) => {
                    setPhase(value as PersonaPhase)
                    setAlert('')
                  }}
                />
              </>
            ) : null}
          </>
        }
        actions={
          <>
            <RestoredTopbarBind
              className="persona-inject"
              active={injectOn}
              ariaPressed={injectOn}
              ariaLabel={injectOn ? '本次请求附带本页人设草稿，点击关闭' : '未附带本页人设草稿，点击开启'}
              title="只决定是否把本页草稿作为本次请求的上下文；不是长期记忆或知识库注入"
              onClick={() => setInjectOn((value) => !value)}
            >
              <span className="persona-inject__label">
                {injectOn ? `附带本页人设草稿${refLabel ? `：${refLabel}` : ''}` : '不附带人设草稿'}
              </span>
              <span className="persona-inject__switch" aria-hidden="true">
                <span className="persona-inject__knob" />
              </span>
            </RestoredTopbarBind>
            <RestoredTopbarButton
              className="persona-btn persona-btn--outline persona-btn--sm"
              disabled={savingVersion || history.status !== 'ready'}
              title={
                history.status !== 'ready'
                  ? '当前未连接可用的业务存储，无法保存为历史版本'
                  : '保存为当前空间的创作草稿历史；不写入知识库或正式档案'
              }
              onClick={() => void saveCurrentVersion()}
            >
              {savingVersion ? '正在保存…' : '保存为创作草稿'}
            </RestoredTopbarButton>
            <RestoredTopbarButton
              className="persona-btn persona-btn--outline persona-btn--sm"
              onClick={() => setPreviewCollapsed((value) => !value)}
              disabled={phase === 'select'}
              aria-pressed={previewCollapsed}
            >
              {previewCollapsed ? '展开人设卡' : '收起人设卡'}
            </RestoredTopbarButton>
            <RestoredTopbarButton
              className="persona-btn persona-btn--outline persona-btn--sm"
              onClick={createNewDraft}
            >
              <IconPlus size={14} />
              <span>新建人设</span>
            </RestoredTopbarButton>
          </>
        }
      />

      <RestoredBody defaultWidth={1040} minWidth={640}>
      {alert ? (
        <div className="persona-notice persona-notice--error" role="alert">
          <span>{alert}</span>
          <button type="button" className="persona-notice__close" aria-label="关闭提示" onClick={() => setAlert('')}>
            ×
          </button>
        </div>
      ) : null}
      {saveMessage ? (
        <div
          className={`persona-notice ${saveState === 'error' ? 'persona-notice--error' : 'persona-notice--info'}`}
          role={saveState === 'error' ? 'alert' : 'status'}
          data-persona-save-state={saveState === 'idle' ? 'saving' : saveState}
        >
          <span>{saveMessage}</span>
          <button
            type="button"
            className="persona-notice__close"
            aria-label="关闭保存提示"
            onClick={() => {
              setSaveMessage('')
              setSaveState('idle')
            }}
          >
            ×
          </button>
        </div>
      ) : null}
      {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
        <div className="persona-notice persona-notice--error" role="alert" data-persona-persist-error="">
          <span>
            草稿保存状态：{history.conflict
              ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请把当前修改保存为历史版本或重试读取。'
              : history.error}
          </span>
          {history.status === 'error' ? (
            <button
              type="button"
              className="persona-btn persona-btn--outline persona-btn--sm"
              onClick={() => void history.reload()}
            >
              重试读取
            </button>
          ) : null}
        </div>
      ) : null}
      <section
        aria-label="知识库归档"
        data-knowledge-actions
        style={{
          marginBottom: 14,
          padding: '12px 14px',
          borderRadius: 14,
          border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.1))',
          background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 13 }}>知识库归档</strong>
          {knowledgeDoc ? (
            <>
              <button
                type="button"
                className="persona-btn persona-btn--primary persona-btn--sm"
                data-knowledge-action="update"
                onClick={() => openArchiveDialog('update')}
              >
                更新知识库原件
              </button>
              <button
                type="button"
                className="persona-btn persona-btn--outline persona-btn--sm"
                data-knowledge-action="create-new"
                onClick={() => openArchiveDialog('create')}
              >
                另存为新的知识库文档…
              </button>
            </>
          ) : (
            <button
              type="button"
              className="persona-btn persona-btn--outline persona-btn--sm"
              data-knowledge-action="create"
              onClick={() => openArchiveDialog('create')}
            >
              保存到知识库…
            </button>
          )}
          <span style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
            仅在你确认后写入当前空间知识库；与「保存为创作草稿」不同，不调用模型。
          </span>
        </div>
        {knowledgeDoc ? (
          <section
            aria-label="知识库回执"
            data-knowledge-receipt="verified"
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
              fontSize: 12,
              lineHeight: 1.6,
            }}
          >
            <strong>已验证知识库原件</strong>
            <dl style={{ margin: '4px 0 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 10px' }}>
              <dt>位置</dt>
              <dd style={{ margin: 0 }} data-knowledge-rel>{knowledgeDoc.rel}</dd>
              <dt>哈希</dt>
              <dd style={{ margin: 0 }} data-knowledge-hash title={knowledgeDoc.hash}>{knowledgeDoc.hash.slice(0, 12)}…</dd>
              <dt>修订</dt>
              <dd style={{ margin: 0 }} data-knowledge-revision>修订 {knowledgeDoc.revision}</dd>
              <dt>知识库</dt>
              <dd style={{ margin: 0 }} data-knowledge-library>{knowledgeDoc.libraryId}</dd>
            </dl>
          </section>
        ) : (
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
            尚未保存到知识库；当前只在本页创作草稿与历史中。知识库归档不会自动发生，也不会写入 MyBrain 或长期记忆。
          </p>
        )}
        {knowledgeMessage ? (
          <p
            role="status"
            aria-live="polite"
            data-knowledge-message="ok"
            style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary, #52525b)' }}
          >
            {knowledgeMessage}
          </p>
        ) : null}
        {archiveOpen ? (
          <section
            role="dialog"
            aria-label={archiveMode === 'update' ? '更新知识库原件确认' : '保存到知识库确认'}
            data-knowledge-dialog={archiveMode}
            style={{
              padding: '12px',
              borderRadius: 12,
              border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12))',
              background: 'var(--dsw-alias-bg-layer-2, rgba(248, 250, 252, 0.6))',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14 }}>
              {archiveMode === 'update' ? '更新知识库原件' : '保存到知识库'}
            </h3>
            {archiveMode === 'update' && knowledgeDoc ? (
              <div style={{ fontSize: 12.5, lineHeight: 1.6 }}>
                <p style={{ margin: 0 }}>将使用已保存的已验证回执更新同一原件，不会静默覆盖：</p>
                <p style={{ margin: '4px 0 0' }}>位置：<code>{knowledgeDoc.rel}</code></p>
                <p style={{ margin: '2px 0 0' }}>
                  expectedHash：<code title={knowledgeDoc.hash}>{knowledgeDoc.hash.slice(0, 16)}…</code>
                  {' '}· 修订 {knowledgeDoc.revision} · 知识库 {knowledgeDoc.libraryId}
                </p>
                <p style={{ margin: '4px 0 0' }}>
                  若原件已被外部修改，服务会返回 HASH_CONFLICT 并保留当前表单。
                </p>
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor={`${uid}-knowledge-dir`} style={{ display: 'block', fontSize: 12.5, marginBottom: 4 }}>
                    目标目录（相对当前空间知识库）
                  </label>
                  <input
                    id={`${uid}-knowledge-dir`}
                    type="text"
                    className="persona-input"
                    data-knowledge-dir
                    aria-label="知识库目标目录"
                    value={archiveDir}
                    placeholder="01-关于我/01-个人档案"
                    onChange={(event) => setArchiveDir(event.currentTarget.value)}
                  />
                  <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                    推荐：01-关于我/01-个人档案；可改成你确认的目标目录。
                  </p>
                </div>
                <div>
                  <label htmlFor={`${uid}-knowledge-name`} style={{ display: 'block', fontSize: 12.5, marginBottom: 4 }}>
                    文件名
                  </label>
                  <input
                    id={`${uid}-knowledge-name`}
                    type="text"
                    className="persona-input"
                    data-knowledge-name
                    aria-label="知识库文件名"
                    value={archiveName}
                    placeholder="人设账号卡草稿.md"
                    onChange={(event) => setArchiveName(event.currentTarget.value)}
                  />
                </div>
              </>
            )}
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>内容预览</div>
              <pre
                data-knowledge-preview
                style={{
                  margin: 0,
                  maxHeight: 180,
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                  fontSize: 12,
                  lineHeight: 1.55,
                  padding: 10,
                  borderRadius: 8,
                  background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
                  border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
                }}
              >
                {archiveContent}
              </pre>
            </div>
            <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
              确认后才会调用当前空间知识库写入并回读验证；不调用模型，不自动写入 MyBrain 或长期记忆。
            </p>
            {knowledgeError ? (
              <p role="alert" data-knowledge-error style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#b42318' }}>
                {knowledgeError}
              </p>
            ) : null}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="persona-btn persona-btn--outline persona-btn--sm"
                data-knowledge-cancel
                disabled={archiveBusy}
                onClick={cancelArchiveDialog}
              >
                取消
              </button>
              <button
                type="button"
                className="persona-btn persona-btn--primary persona-btn--sm"
                data-knowledge-confirm
                disabled={archiveBusy}
                onClick={() => void confirmPersonaArchive()}
              >
                {archiveBusy
                  ? '正在保存到知识库…'
                  : archiveMode === 'update'
                    ? '确认更新知识库原件'
                    : '确认保存到知识库'}
              </button>
            </div>
          </section>
        ) : null}
      </section>
      <section
        aria-label="MyBrain 记忆提案"
        data-memory-proposal-section
        style={{
          marginBottom: 14,
          padding: '12px 14px',
          borderRadius: 14,
          border: '1px dashed var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.16))',
          background: 'var(--dsw-alias-bg-layer-1, #ffffff)',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 13 }}>MyBrain 记忆提案</strong>
          <button
            type="button"
            className="persona-btn persona-btn--outline persona-btn--sm"
            data-memory-open
            onClick={openMemoryPanel}
          >
            生成记忆提案（待本人确认）…
          </button>
          <span style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
            只创建待本人确认的提案；不会自动审核、写入正式记忆或注入，独立于知识库归档与创作草稿保存。
          </span>
        </div>
        {memoryReceipt ? (
          <section
            aria-label="最近一次记忆提案回执"
            data-memory-proposal-receipt={memoryReceipt.status}
            style={{
              padding: '8px 10px',
              borderRadius: 10,
              border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))',
              fontSize: 12,
              lineHeight: 1.6,
            }}
          >
            <strong>
              {memoryReceipt.status === 'pending'
                ? '待本人确认，尚未写入正式记忆'
                : `服务端返回提案状态：${memoryReceipt.status}`}
            </strong>
            <dl style={{ margin: '4px 0 0', display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 10px' }}>
              <dt>提案 ID</dt>
              <dd style={{ margin: 0 }} data-memory-proposal-id>{memoryReceipt.proposalId}</dd>
              <dt>状态</dt>
              <dd style={{ margin: 0 }}>
                <span data-memory-proposal-status>{memoryReceipt.status}</span>
                {memoryReceipt.status === 'pending'
                  ? '（待本人确认，尚未写入正式记忆）'
                  : '（本页未调用审核；请到记忆页核对）'}
              </dd>
              <dt>标题</dt>
              <dd style={{ margin: 0 }} data-memory-proposal-title>{memoryReceipt.title}</dd>
              <dt>绑定人设实体</dt>
              <dd style={{ margin: 0 }}>
                {memoryReceipt.entityName || '（未知名称）'}
                {memoryReceipt.entityId ? `（${memoryReceipt.entityId}）` : ''}
              </dd>
              {memoryReceipt.createdAt ? (
                <>
                  <dt>提交时间</dt>
                  <dd style={{ margin: 0 }}>{memoryReceipt.createdAt}</dd>
                </>
              ) : null}
            </dl>
            <p style={{ margin: '6px 0 0', color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
              这是最近一次提交回执，不代表已批准、已生效或已注入；实际审核结果以记忆页为准，本页不会自动审核或注入。
            </p>
          </section>
        ) : (
          <p style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
            尚未提交记忆提案。需要逐步确认：读取记忆库 → 选择或显式创建人设实体 → 确认提交；不会自动写入正式记忆。
          </p>
        )}
        {memoryMessage ? (
          <p
            role="status"
            aria-live="polite"
            data-memory-message
            style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary, #52525b)' }}
          >
            {memoryMessage}
          </p>
        ) : null}
        {memoryPanelOpen ? (
          <section
            role="dialog"
            aria-label="生成记忆提案（待本人确认）"
            data-memory-panel
            style={{
              padding: '12px',
              borderRadius: 12,
              border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12))',
              background: 'var(--dsw-alias-bg-layer-2, rgba(248, 250, 252, 0.6))',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <h3 style={{ margin: 0, fontSize: 14 }}>生成记忆提案（待本人确认）</h3>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6 }}>
              本面板只创建待确认提案。读取记忆库、登记新人设实体、提交提案都需要你逐步点击确认；不会自动审核、写入正式记忆或自动注入。
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="persona-btn persona-btn--outline persona-btn--sm"
                data-memory-load
                disabled={memoryBusy}
                onClick={() => void loadMemorySnapshot()}
              >
                {memoryLoadState === 'loading'
                  ? '正在读取记忆库…'
                  : memoryLoadState === 'loaded'
                    ? '重新读取记忆库人设实体'
                    : '读取记忆库人设实体'}
              </button>
              {memoryLoadState === 'loaded' ? (
                <span data-memory-load-summary style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                  已读取快照：{memoryEntities.length} 个可用人设实体；{memoryProposals.length} 条已有提案（其中{' '}
                  {memoryProposals.filter((item) => item.status === 'pending').length} 条待确认）。
                </span>
              ) : (
                <span data-memory-load-summary style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                  {memoryLoadState === 'idle' ? '点击读取后才会访问记忆服务；打开面板不会读取或写入。' : ''}
                </span>
              )}
            </div>
            {memoryLoadError ? (
              <p role="alert" data-memory-error="load" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#b42318' }}>
                {memoryLoadError}
              </p>
            ) : null}
            {memoryLoadState === 'loaded' ? (
              <>
                <div data-memory-selected-entity={memorySelectedEntityId}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
                    选择已有的人设实体（必须明确选择，不会自动选中）
                  </div>
                  {memoryEntities.length === 0 ? (
                    <p data-memory-no-entities style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>
                      当前记忆库没有可用的人设实体（或快照未包含可识别的人设实体）。如确认要登记，请使用下方的显式创建按钮。
                    </p>
                  ) : (
                    <div role="group" aria-label="可用的人设实体" style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {memoryEntities.map((entity) => {
                        const selected = entity.id === memorySelectedEntityId
                        return (
                          <button
                            key={entity.id}
                            type="button"
                            className={`persona-btn persona-btn--sm ${selected ? 'persona-btn--primary' : 'persona-btn--outline'}`}
                            data-memory-entity-option={entity.id}
                            aria-pressed={selected}
                            disabled={memoryBusy}
                            onClick={() => {
                              setMemorySelectedEntityId(entity.id)
                              setMemoryCreateError('')
                              setMemorySubmitError('')
                            }}
                            style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                          >
                            <span>{selected ? '已选择：' : '选择：'}{entity.name}（{entity.id}）</span>
                            {entity.description ? (
                              <span style={{ fontSize: 11.5, opacity: 0.72 }}> · {entity.description}</span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
                <div style={{ paddingTop: 8, borderTop: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <label htmlFor={`${uid}-memory-entity-name`} style={{ fontSize: 12.5, fontWeight: 600 }}>
                    或登记新的人设实体（仅点击创建按钮时调用，不会自动创建）
                  </label>
                  <input
                    id={`${uid}-memory-entity-name`}
                    type="text"
                    className="persona-input"
                    data-memory-new-entity-name
                    aria-label="新建人设实体名称"
                    value={memoryNewEntityName}
                    maxLength={PERSONA_MEMORY_ENTITY_NAME_MAX}
                    placeholder="人设实体名称"
                    onChange={(event) => setMemoryNewEntityName(event.currentTarget.value)}
                  />
                  <div>
                    <button
                      type="button"
                      className="persona-btn persona-btn--outline persona-btn--sm"
                      data-memory-create-entity
                      disabled={memoryBusy}
                      onClick={() => void createMemoryEntity()}
                    >
                      {memoryCreating
                        ? '正在登记人设实体…'
                        : `创建人设实体「${memoryNewEntityName.trim() || '未命名'}」`}
                    </button>
                  </div>
                  {memoryCreateError ? (
                    <p role="alert" data-memory-error="entity" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#b42318' }}>
                      {memoryCreateError}
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}
            <div style={{ paddingTop: 8, borderTop: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.08))', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <label htmlFor={`${uid}-memory-proposal-title`} style={{ fontSize: 12.5, fontWeight: 600 }}>
                提案标题（可编辑，最多 {PERSONA_PROPOSAL_TITLE_MAX} 字符）
              </label>
              <input
                id={`${uid}-memory-proposal-title`}
                type="text"
                className="persona-input"
                data-memory-proposal-title-input
                aria-label="记忆提案标题"
                value={memoryProposalTitle}
                maxLength={PERSONA_PROPOSAL_TITLE_MAX}
                onChange={(event) => setMemoryProposalTitle(event.currentTarget.value)}
              />
              <label htmlFor={`${uid}-memory-proposal-body`} style={{ fontSize: 12.5, fontWeight: 600 }}>
                提案正文（预填自当前人设草稿，可编辑；只包含你填写/已选择的内容与来源说明）
              </label>
              <textarea
                id={`${uid}-memory-proposal-body`}
                className="persona-input"
                data-memory-proposal-body-input
                aria-label="记忆提案正文"
                value={memoryProposalBody}
                maxLength={PERSONA_PROPOSAL_BODY_MAX}
                rows={12}
                style={{ minHeight: 220, resize: 'vertical', whiteSpace: 'pre-wrap', lineHeight: 1.55 }}
                onChange={(event) => setMemoryProposalBody(event.currentTarget.value)}
              />
              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                来源类型：manual（手动整理自当前人设草稿）。绑定人设实体：{' '}
                {selectedMemoryEntity
                  ? `${selectedMemoryEntity.name}（${selectedMemoryEntity.id}）`
                  : '尚未选择（需先读取并选择或显式创建）'}。
                {' '}隐私、范围与项目字段未由本页提供时，由记忆服务按接口默认值处理；本页不虚构这些值。
              </p>
              <p style={{ margin: 0, fontSize: 12, lineHeight: 1.55, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                点击「提交为待确认提案」后才会写入一条待确认提案；不会调用审核，不会写入正式记忆，也不会自动采用或注入。
              </p>
              {memorySubmitError ? (
                <p role="alert" data-memory-error="submit" style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5, color: '#b42318' }}>
                  {memorySubmitError}
                </p>
              ) : null}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="persona-btn persona-btn--outline persona-btn--sm"
                  data-memory-cancel
                  disabled={memoryBusy}
                  onClick={closeMemoryPanel}
                >
                  取消
                </button>
                <button
                  type="button"
                  className="persona-btn persona-btn--primary persona-btn--sm"
                  data-memory-submit
                  disabled={memoryBusy || !selectedMemoryEntity}
                  onClick={() => void submitMemoryProposal()}
                >
                  {memorySubmitting ? '正在提交待确认提案…' : '提交为待确认提案'}
                </button>
                {!selectedMemoryEntity ? (
                  <span style={{ fontSize: 12, color: 'var(--dsw-alias-label-tertiary, #81858c)' }}>
                    需先读取记忆库并明确选择或创建人设实体。
                  </span>
                ) : null}
              </div>
            </div>
          </section>
        ) : null}
      </section>

      {pageView === 'work' ? (
        <>
          {phase === 'questionnaire' ? (
            <div
              id={simplePanelId}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-work`}
              className={workspaceClass}
              data-persona-phase="questionnaire"
              data-persona-mode={mode}
            >
              {showPreview ? (
                <aside className="persona-workspace__preview" aria-label="人设卡预览">
                  <PersonaPreviewCard
                    fields={previewFields}
                    filled={filledPreview}
                    total={previewFields.length}
                    summaryTitle={summaryTitle}
                    summaryTag={summaryTag}
                    stepHint={stepHint}
                    modeLabel={mode === 'simple' ? '简易版' : '高级版'}
                    refLabel={refLabel}
                    isDefaultRef={isDefaultRef}
                    onCollapse={() => setPreviewCollapsed(true)}
                  />
                </aside>
              ) : null}
              {showPreview ? (
                <RestoredColumnDivider
                  className="persona-workspace__divider"
                  label="调整人设卡预览与主栏宽度"
                  previewSelector=".persona-workspace__preview"
                  widthVariable="--persona-preview-width"
                  defaultWidth={316}
                  minWidth={200}
                  minMainWidth={320}
                  maxPreviewRatio={0.38}
                />
              ) : null}
              <div className="persona-workspace__main">{renderQuestionnaire()}</div>
            </div>
          ) : null}

          {phase === 'select' ? (
            <div
              id={simplePanelId}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-work`}
              className={workspaceClass}
              data-persona-phase="select"
            >
              <div className="persona-workspace__main">
                <PersonaSelectView
                  draft={draft}
                  positioning={selectedPositioning}
                  packaging={selectedPackaging}
                  onPickPositioning={setSelectedPositioning}
                  onPickPackaging={setSelectedPackaging}
                  onBack={() => setPhase('questionnaire')}
                  analyzeButton={analyzeButton}
                  handoffButton={handoffButton('ghost')}
                  onSaveDraft={() => void saveCurrentVersion()}
                  saveDisabled={savingVersion || history.status !== 'ready'}
                  saveButtonLabel={savingVersion ? '正在保存…' : '保存为创作草稿'}
                />
              </div>
            </div>
          ) : null}

          {phase === 'profile' ? (
            <div
              id={simplePanelId}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-work`}
              className={workspaceClass}
              data-persona-phase="profile"
            >
              {showPreview ? (
                <aside className="persona-workspace__preview" aria-label="人设档案目录">
                  <PersonaTocNav
                    selectedPositioning={selectedPositioning}
                    selectedPackaging={selectedPackaging}
                    activeSection={activeSection}
                    onActivate={setActiveSection}
                    onCollapse={() => setPreviewCollapsed(true)}
                  />
                </aside>
              ) : null}
              {showPreview ? (
                <RestoredColumnDivider
                  className="persona-workspace__divider"
                  label="调整人设档案目录与主栏宽度"
                  previewSelector=".persona-workspace__preview"
                  widthVariable="--persona-preview-width"
                  defaultWidth={316}
                  minWidth={200}
                  minMainWidth={320}
                  maxPreviewRatio={0.38}
                />
              ) : null}
              <div className="persona-workspace__main">
                <PersonaMainProfileView
                  draft={draft}
                  positioning={selectedPositioning}
                  packaging={selectedPackaging}
                  personaRef={personaRef}
                  isDefaultRef={isDefaultRef}
                  moduleValues={moduleValues}
                  editingModule={editingModule}
                  globalEditing={globalEditing}
                  moduleDrafts={moduleDrafts}
                  onNotify={(message, tone) => notify(actions, message, tone)}
                  onStartEditModule={startEditModule}
                  onCancelEdit={cancelEdit}
                  onSaveModule={saveModule}
                  onToggleGlobalEdit={toggleGlobalEdit}
                  onSaveGlobalEdit={saveGlobalEdit}
                  onUpdateDraftField={updateModuleDraft}
                  onBackQuestionnaire={() => {
                    setPhase('questionnaire')
                    setAlert('')
                  }}
                  onReselect={() => {
                    setPhase('select')
                    setAlert('')
                  }}
                  onHandoff={() => void handleHandoff()}
                  handoffDisabled={!canHandoff || handoffState === 'sending'}
                  handoffLabel={handoffLabel}
                  onRewriteModule={(id) => void runPersonaAi('rewrite', id)}
                  rewriteDisabled={!studioReady || aiState === 'running'}
                  onComposingChange={setComposing}
                />
              </div>
            </div>
          ) : null}
          <small data-studio-binding="persona">分析：{studioBinding('persona:generate')} · 模块改写：{studioBinding('persona:rewrite')}</small>
          {renderAiPanel()}
        </>
      ) : null}

      {pageView === 'history' ? (
        <div
          id={historyPanelId}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-history`}
          data-persona-view="history"
        >
          <StudioHistoryView
            pageLabel="人设账号卡"
            entries={history.entries}
            status={history.status}
            error={history.error}
            saving={history.saving}
            conflict={history.conflict}
            onRetry={() => void history.reload()}
            onSaveCurrent={() => void saveCurrentVersion()}
            onRestore={restoreEntry}
            onAdopt={(entry) => void adoptEntry(entry)}
            onContinue={handleContinue}
            onReference={(entry) => void handleReference(entry)}
            onDelete={(id) => void handleDeleteEntry(id)}
            onClear={() => void handleClearHistory()}
          />
        </div>
      ) : null}

      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPersonaStudio
