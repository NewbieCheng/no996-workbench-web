/**
 * Restored main-branch styled 人设账号卡 studio page (Phase 1, UI only).
 *
 * Visual structure is ported from the main branch persona feature (top tabs,
 * mode toggle, 3-step simple / 4-step advanced questionnaire, account-card
 * preview, select view and editable profile modules). Nothing here calls a
 * model, backend, browser storage or network: the page owns an
 * in-memory draft and may hand it to the host through `handoffDraft`.
 */
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import type { StudioPageProps, StudioReference } from '../types.ts'
import restoredCss from './shared/restored.css'
import personaCss from './persona.css'
import {
  RESTORED_SHARED_NOTE,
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
const IconGrid = (p: IconProps) => (
  <Svg {...p}>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" />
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

interface PersonaDraft {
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

function emptyDraft(): PersonaDraft {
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

const EXAMPLE_DRAFT: Partial<PersonaDraft> = {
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

function initDraftFromContext(context: StudioPageProps['context']): PersonaDraft {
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

function formatRef(ref: StudioReference): string {
  return `${ref.label}（ID ${ref.id}${ref.version ? ` · 版本 ${ref.version}` : ''}）`
}

function findRef(refs: readonly StudioReference[] | undefined, id: string): StudioReference | null {
  if (!id) return null
  return refs?.find((ref) => ref.id === id) ?? null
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

function ContextDetails({ draft }: { readonly draft: PersonaDraft }) {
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
  handoffButton,
}: {
  readonly draft: PersonaDraft
  readonly positioning: PositioningId | ''
  readonly packaging: PackagingId | ''
  readonly onPickPositioning: (id: PositioningId) => void
  readonly onPickPackaging: (id: PackagingId) => void
  readonly onBack: () => void
  readonly handoffButton: ReactNode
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
          <p>两组各选一项，组成你的主 Profile。Phase 1 尚未接入生成，下面只展示选择结构与本地草稿内容。</p>
        </div>
        <button type="button" className="persona-btn persona-btn--ghost persona-btn--sm" onClick={onBack}>
          改问卷
        </button>
      </header>

      <div className="persona-notice persona-notice--info" role="status">
        <span>
          未生成候选方案：本页不伪造三套定位或包装的 AI 结果。你可以先选好意向并带到 AI 对话，由官方会话生成后回填；下方字段只显示你已填写的内容。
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
                    {positioningFields[8]?.value.trim() || '一句话专业定位：待 AI 对话生成或手动补充'}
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
                    {packagingFields[1]?.value.trim() || '账号简介：待 AI 对话生成或手动补充'}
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
          {handoffButton}
          <button
            type="button"
            className="persona-btn persona-btn--primary persona-btn--action"
            disabled
            title="需先由 AI 对话生成候选方案后回填，Phase 1 不伪造保存结果"
            aria-disabled="true"
          >
            保存为主 Profile（待接入）
          </button>
        </div>
      </div>
      {canSave ? (
        <p className="persona-select__saveHint" role="status">
          已记录本地意向：方案 {positioning} · {POSITIONING_LABELS[positioning as PositioningId]} /{' '}
          {PACKAGING_LABELS[packaging as PackagingId]}。尚未保存正式档案。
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
}: {
  readonly draft: PersonaDraft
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
      onNotify('档案还没有手写内容，暂无可复制内容。', 'info')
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
    <article className="persona-main-profile" aria-label="人设档案结构预览">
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
              <span className="persona-badge persona-badge--demo">结构预览 · 未生成</span>
            </div>
          </div>
          <p className="persona-main-hero__subtitle">
            本页未调用模型：账号卡内容来自你在问卷或下方模块中手写的本地草稿；未填项显示「待补充」。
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
                    <button
                      type="button"
                      className="persona-btn-edit-module"
                      disabled={editingModule !== null && editingModule !== def.id}
                      onClick={() => onStartEditModule(def.id)}
                    >
                      <IconPencil size={14} />
                      <span>编辑本模块</span>
                    </button>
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
                                placeholder="请输入内容…（仅保存在本页内存）"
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
          <span className="persona-global-edit-bar__hint">全局编辑中：修改只更新本页内存草稿，不会写入正式档案。</span>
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
          className="persona-btn persona-btn--primary persona-btn--action"
          disabled={handoffDisabled}
          onClick={onHandoff}
          title={handoffDisabled ? '当前宿主未接入「带到 AI 对话」' : '把当前人设草稿交接到官方 AI 对话'}
        >
          <IconSparkles size={16} />
          <span>{handoffLabel}</span>
        </button>
        <span className="persona-profile-foot__hint">
          需要真实生成或回填档案时，带到 AI 对话由官方会话处理；本页不会自动发送。
        </span>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* History (records) view                                              */
/* ------------------------------------------------------------------ */

function PersonaHistoryView({
  context,
  draft,
  personaRefId,
  onSelectPersona,
  onClearPersona,
  layout,
  onLayoutChange,
  onOpenDraft,
  onOpenProfile,
  onCreate,
}: {
  readonly context: StudioPageProps['context']
  readonly draft: PersonaDraft
  readonly personaRefId: string
  readonly onSelectPersona: (id: string) => void
  readonly onClearPersona: () => void
  readonly layout: 'cards' | 'list'
  readonly onLayoutChange: (layout: 'cards' | 'list') => void
  readonly onOpenDraft: () => void
  readonly onOpenProfile: () => void
  readonly onCreate: () => void
}) {
  const personas = context?.personas ?? []
  const draftTitle = draft.publicName.trim() || draft.role.trim() || '未命名人设草稿'
  const draftSummary = draft.primaryBusiness.trim() || draft.occupation.trim() || '尚未填写简介'
  const hasDraft = useMemo(
    () =>
      Object.entries(draft).some(([key, value]) => {
        if (key === 'accountGoals') return Array.isArray(value) && value.length > 0
        if (typeof value === 'boolean') return value
        return typeof value === 'string' && value.trim().length > 0
      }),
    [draft],
  )
  const empty = personas.length === 0 && !hasDraft
  return (
    <section className="persona-records" aria-label="我的人设档案">
      <header className="persona-records__head">
        <div>
          <h2 className="persona-records__title">我的人设档案</h2>
          <p className="persona-records__desc">
            这里展示当前空间提供的人设引用和本页内存草稿；Phase 1
            不读取本地数据库，也不会新建或覆盖正式人设。
          </p>
        </div>
        <div className="persona-records__toolbar">
          {!empty ? (
            <div className="persona-records__layout-toggle" role="group" aria-label="人设档案布局">
              <button
                type="button"
                className={layout === 'cards' ? 'is-active' : ''}
                aria-pressed={layout === 'cards'}
                aria-label="卡片视图"
                onClick={() => onLayoutChange('cards')}
              >
                <IconGrid size={14} />
              </button>
              <button
                type="button"
                className={layout === 'list' ? 'is-active' : ''}
                aria-pressed={layout === 'list'}
                aria-label="列表视图"
                onClick={() => onLayoutChange('list')}
              >
                <IconList size={14} />
              </button>
            </div>
          ) : null}
          <button type="button" className="persona-btn persona-btn--primary persona-btn--sm" onClick={onCreate}>
            <IconPlus size={14} />
            <span>新建人设</span>
          </button>
        </div>
      </header>

      {empty ? (
        <div className="persona-records__empty">
          <div className="persona-records__empty-mark" aria-hidden="true">
            <IconPersona size={22} />
          </div>
          <h3>还没有人设档案</h3>
          <p>先创建一份属于自己的定位卡片；填写完成后可带到 AI 对话整理，或手写保存为本地草稿。</p>
          <button type="button" className="persona-btn persona-btn--primary persona-btn--sm" onClick={onCreate}>
            <IconPlus size={14} />
            <span>新建人设</span>
          </button>
        </div>
      ) : (
        <div className={layout === 'list' ? 'persona-records__list' : 'persona-records__grid'}>
          {hasDraft ? (
            <article className={`persona-record-card${layout === 'list' ? ' persona-record-card--list' : ''}`}>
              <header className="persona-record-card__header">
                <div className="persona-record-card__title-row">
                  <h3 className="persona-record-card__name">{draftTitle}</h3>
                  <span className="persona-badge persona-badge--draft">本页草稿</span>
                </div>
              </header>
              <div className="persona-record-card__content">
                <p>{draftSummary}</p>
                <div className="persona-record-card__meta">
                  <span>仅保存在本页内存</span>
                  <span>未写入正式资料</span>
                </div>
              </div>
              <footer className="persona-record-card__footer">
                <button
                  type="button"
                  className="persona-btn persona-btn--outline persona-btn--sm"
                  onClick={onOpenDraft}
                >
                  继续填写
                </button>
                <button
                  type="button"
                  className="persona-btn persona-btn--primary persona-btn--sm"
                  onClick={onOpenProfile}
                >
                  查看结构预览
                </button>
              </footer>
            </article>
          ) : null}

          {personas.map((ref) => {
            const active = personaRefId === ref.id
            const isDefault = context?.defaultPersonaId === ref.id
            return (
              <article
                key={ref.id}
                className={`persona-record-card${layout === 'list' ? ' persona-record-card--list' : ''}${
                  active ? ' is-active' : ''
                }`}
                data-restored-record={ref.id}
              >
                <header className="persona-record-card__header">
                  <div className="persona-record-card__title-row">
                    <h3 className="persona-record-card__name">{ref.label}</h3>
                    <div className="persona-record-card__badges">
                      {isDefault ? <span className="persona-badge persona-badge--default">默认人设</span> : null}
                      {active ? <span className="persona-badge persona-badge--ref">已引用</span> : null}
                    </div>
                  </div>
                </header>
                <div className="persona-record-card__content">
                  <p>{ref.hint?.trim() || '宿主提供的人设引用，未提供简介；不会在本页伪造档案内容。'}</p>
                  <div className="persona-record-card__meta">
                    <span>ID {ref.id}</span>
                    <span>{ref.version ? `版本 ${ref.version}` : '未提供版本'}</span>
                  </div>
                </div>
                <footer className="persona-record-card__footer">
                  <button
                    type="button"
                    className={`persona-btn persona-btn--sm ${active ? 'persona-btn--outline' : 'persona-btn--primary'}`}
                    onClick={() => (active ? onClearPersona() : onSelectPersona(ref.id))}
                  >
                    {active ? '取消引用' : '引用到创作'}
                  </button>
                </footer>
              </article>
            )
          })}
        </div>
      )}
    </section>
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
  const [injectOn, setInjectOn] = useState(true)
  const [previewCollapsed, setPreviewCollapsed] = useState(false)
  const [historyLayout, setHistoryLayout] = useState<'cards' | 'list'>('cards')

  const [draft, setDraft] = useState<PersonaDraft>(() => initDraftFromContext(context))
  const [personaRefId, setPersonaRefId] = useState<string>(() => initPersonaRef(context))
  const [productRefId, setProductRefId] = useState<string>(() => initProductRef(context))
  const [materialIds, setMaterialIds] = useState<string[]>(() =>
    (context?.materials ?? []).map((ref) => ref.id),
  )

  const [selectedPositioning, setSelectedPositioning] = useState<PositioningId | ''>('')
  const [selectedPackaging, setSelectedPackaging] = useState<PackagingId | ''>('')

  const [moduleValues, setModuleValues] = useState<ModuleValues>(() => emptyModuleValues())
  const [editingModule, setEditingModule] = useState<ModuleId | null>(null)
  const [globalEditing, setGlobalEditing] = useState(false)
  const [moduleDrafts, setModuleDrafts] = useState<ModuleDrafts>({})
  const [activeSection, setActiveSection] = useState<ModuleId>('advantages')

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [alert, setAlert] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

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

  function updateField<K extends keyof PersonaDraft>(key: K, value: PersonaDraft[K]) {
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
      '【人设账号卡 · Phase 1 本地草稿交接】',
      `填写模式：${modeLabel}`,
      `人设注入：${injectOn ? '已开启（本次创作引用此页草稿/所选人设）' : '不注入人设'}`,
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
    const pairs: Array<[string, string]> = [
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
    for (const [label, value] of pairs) {
      if (value.trim()) lines.push(`- ${label}：${value.trim()}`)
    }
    lines.push(
      '',
      '—— 期望输出 ——',
      '请基于以上资料整理「人设账号卡」：一、人物优势；二、目标人群与需求；三、3 套定位方案（A 专业权威型 / B 垂直细分型 / C 实战差异化型）；四、3 套账号包装建议（专业型 / 亲和型 / 差异化型）；五、禁止事项与表达红线。',
      '只使用上面提供的事实；缺失信息标注「待补充」，不要虚构经历、数据、客户案例或背书。',
    )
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
    notify(actions, '已更新本模块本地草稿（仅内存，未写入正式档案）。', 'ok')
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
    notify(actions, '已更新全部模块的本地草稿（仅内存，未写入正式档案）。', 'ok')
  }

  function createNewDraft() {
    setDraft(emptyDraft())
    setPersonaRefId('')
    setProductRefId('')
    setMaterialIds(materials.map((ref) => ref.id))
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
    notify(actions, '已新建本地人设草稿（仅保存在本页内存）。', 'info')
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
          <form className="persona-form-card__form" onSubmit={(event) => event.preventDefault()} noValidate>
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
                    <button
                      type="button"
                      className="persona-btn persona-btn--primary persona-btn--action"
                      disabled={!canHandoff || handoffState === 'sending'}
                      onClick={() => void handleHandoff()}
                      title={canHandoff ? '把当前草稿交接到官方 AI 对话（不会自动发送）' : '当前宿主未接入「带到 AI 对话」'}
                    >
                      <IconSparkles size={16} />
                      <span>{handoffLabel}</span>
                    </button>
                  </>
                )}
              </div>
            </footer>
          </form>
          <p className="persona-draft-hint">
            草稿只保存在本页内存，刷新或关闭后丢失；「带到 AI 对话」只把草稿放入官方会话，不会自动发送、不会写入正式人设或记忆。
          </p>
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
                {personas.length > 0 ? (
                  <span className="persona-tabs__badge" aria-hidden="true">
                    {personas.length}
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
              ariaLabel={injectOn ? '已注入人设，点击关闭' : '不注入人设，点击开启'}
              onClick={() => setInjectOn((value) => !value)}
            >
              <span className="persona-inject__label">
                {injectOn ? `已注入人设：${refLabel || '本地草稿'}` : '不注入人设'}
              </span>
              <span className="persona-inject__switch" aria-hidden="true">
                <span className="persona-inject__knob" />
              </span>
            </RestoredTopbarBind>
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
                  handoffButton={handoffButton('primary')}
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
                />
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {pageView === 'history' ? (
        <div
          id={historyPanelId}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-history`}
          data-persona-view="history"
        >
          <PersonaHistoryView
            context={context}
            draft={draft}
            personaRefId={personaRefId}
            onSelectPersona={(id) => {
              selectPersonaRef(id)
              setPageView('work')
            }}
            onClearPersona={() => setPersonaRefId('')}
            layout={historyLayout}
            onLayoutChange={setHistoryLayout}
            onOpenDraft={() => {
              setPhase('questionnaire')
              setPageView('work')
            }}
            onOpenProfile={() => {
              setPhase('profile')
              setPageView('work')
            }}
            onCreate={createNewDraft}
          />
        </div>
      ) : null}

      <footer className="persona-footnote">
        <p>{RESTORED_SHARED_NOTE}</p>
        <p className="persona-footnote__meta">
          本地草稿状态：{handoffState === 'done' ? '已交给 AI 对话（等待官方会话确认发送）' : '仅本页内存'} ·
          未连接任何后端、模型、本机数据库或网络。
        </p>
      </footer>
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPersonaStudio
