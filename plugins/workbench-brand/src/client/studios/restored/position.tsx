/**
 * Restored main-branch styled 产品定位 studio page (Phase 1, UI only).
 *
 * Layout is ported from the main branch product-position feature: product
 * switcher, left-rail input form (basics / optional materials / optional
 * answers), record empty state, and the six-chapter report workspace. No
 * model, backend, file parser or browser storage is used; the report
 * tab only renders an honest structural empty state and the primary action
 * either hands the draft to the official AI conversation or stays disabled.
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
import positionCss from './position.css'
import {
  RESTORED_SHARED_NOTE,
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarBind,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import { StudioHistoryView, StudioViewSwitch, useStudioHistory, type StudioViewMode } from './shared/history.tsx'

const POSITION_PAGE_CSS = `${restoredCss}\n${positionCss}`

/* ------------------------------------------------------------------ */
/* Icons                                                               */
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

const IconPosition = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M15.5 8.5l-2 5-5 2 2-5z" />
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
const IconSearch = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.2 4.2" />
  </Svg>
)
const IconTrash = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 7h16M9 7V4.8h6V7M6.5 7l.9 12.2h9.2L17.5 7M10 11v5M14 11v5" />
  </Svg>
)
const IconCheck = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
)
const IconFile = (p: IconProps) => (
  <Svg {...p}>
    <path d="M7 3.5h7l4 4V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" />
    <path d="M14 3.5V8h4M9 12h6M9 15.5h6" />
  </Svg>
)
const IconShield = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 3.5l7 2.8v5.4c0 4.2-2.7 7.6-7 8.8-4.3-1.2-7-4.6-7-8.8V6.3z" />
    <path d="M9 12l2 2 4-4.2" />
  </Svg>
)
const IconAlert = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 4l9 15.5H3z" />
    <path d="M12 10v4M12 17h.01" />
  </Svg>
)
const IconX = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Svg>
)
const IconArrowLeft = (p: IconProps) => (
  <Svg {...p}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
)
const IconPersona = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
  </Svg>
)
const IconRefresh = (p: IconProps) => (
  <Svg {...p}>
    <path d="M20 11a8 8 0 0 0-14.5-4M4 5v4h4M4 13a8 8 0 0 0 14.5 4M20 19v-4h-4" />
  </Svg>
)

/* ------------------------------------------------------------------ */
/* Static main-branch structure (report template v1)                   */
/* ------------------------------------------------------------------ */

type ProductAnswerKey = 'usage' | 'current' | 'purchase' | 'delivery'

interface ProductSpec {
  readonly id: string
  readonly name: string
  readonly price: string
}

interface ProductDraft {
  /** `ref:<id>` for host references, `local:<n>` for in-memory new drafts. */
  readonly draftKey: string
  readonly refId: string
  readonly refVersion?: string
  readonly refHint?: string
  readonly name: string
  readonly type: string
  readonly specs: readonly ProductSpec[]
  readonly answers: Readonly<Record<ProductAnswerKey, string>>
  readonly personaRefId: string
  readonly materialIds: readonly string[]
}

const PRODUCT_TYPE_PRESETS = [
  '实体商品',
  '课程 / 训练营',
  '咨询 / 服务',
  '软件 / 工具',
  '会员 / 订阅',
  '线下活动',
] as const

const QUESTIONS: ReadonlyArray<{
  readonly key: ProductAnswerKey
  readonly title: string
  readonly hint: string
}> = [
  {
    key: 'usage',
    title: '怎么用？客户最终得到什么？',
    hint: '简述使用或服务过程；计划中的可注明。',
  },
  {
    key: 'current',
    title: '客户现在怎么解决？最不满什么？',
    hint: '其他产品、工具、人工、外包或自行解决均可。',
  },
  {
    key: 'purchase',
    title: '购买前常犹豫什么？有无退款/停用反馈？',
    hint: '尽量写真实问题或原话；暂无填「暂无」。',
  },
  {
    key: 'delivery',
    title: '交付到什么算完成？使用前需什么条件？',
    hint: '交付标准、客户需准备或配合的事项。',
  },
]

const META_LABELS = ['产品类别', '当前阶段', '产品价格', '交付形式'] as const

const CHAPTER_SPECS: ReadonlyArray<{
  readonly index: number
  readonly title: string
  readonly blocks: readonly string[]
}> = [
  {
    index: 1,
    title: '产品与定位',
    blocks: ['建议优先采用的产品定位', '核心客户价值', '可以优先服务哪些人'],
  },
  {
    index: 2,
    title: '客户与购买动机',
    blocks: [
      '最值得服务的客户',
      '当前不适合的客户',
      '客户在什么情况下会想买',
      '客户需求如何形成购买理由',
    ],
  },
  {
    index: 3,
    title: '价值与优势',
    blocks: ['最值得主打的产品优势', '用户说服逻辑链', '有什么独特经验与方法'],
  },
  {
    index: 4,
    title: '信任素材',
    blocks: [
      '真实客户故事',
      '用户反馈与原话',
      '可以展示的产品细节',
      '团队经历与实践',
      '已有效果与数据',
      '还可以补充哪些信任素材',
    ],
  },
  {
    index: 5,
    title: '购买与表达',
    blocks: [
      '客户具体会获得什么',
      '客户为什么值得买',
      '客户购买前会有哪些顾虑',
      '可以直接调用的核心表达',
      '产品介绍参考',
    ],
  },
  {
    index: 6,
    title: '定位分析详情',
    blocks: [
      '为什么推荐当前定位',
      '客户替代方案比较',
      '其他可选定位方向',
      '当前定位最薄弱的环节',
      '验证与改进计划',
    ],
  },
]

const TAB_SPECS = CHAPTER_SPECS.slice(0, 5).map((chapter) => ({
  ...chapter,
  key: `chapter-${chapter.index}` as const,
}))

type ReportTabKey = (typeof TAB_SPECS)[number]['key']

/* ------------------------------------------------------------------ */
/* Local draft helpers                                                 */
/* ------------------------------------------------------------------ */

function emptyAnswers(): Record<ProductAnswerKey, string> {
  return { usage: '', current: '', purchase: '', delivery: '' }
}

function emptySpecs(): readonly ProductSpec[] {
  return [{ id: 'spec-1', name: '', price: '' }]
}

function refKey(id: string): string {
  return `ref:${id}`
}

function findRef(refs: readonly StudioReference[] | undefined, id: string): StudioReference | null {
  if (!id) return null
  return refs?.find((ref) => ref.id === id) ?? null
}

function formatRef(ref: StudioReference): string {
  return `${ref.label}（ID ${ref.id}${ref.version ? ` · 版本 ${ref.version}` : ''}）`
}

function draftFromRef(
  ref: StudioReference,
  context: StudioPageProps['context'],
  personaRefId: string,
): ProductDraft {
  return {
    draftKey: refKey(ref.id),
    refId: ref.id,
    refVersion: ref.version,
    refHint: ref.hint,
    name: ref.label,
    type: '',
    specs: emptySpecs(),
    answers: emptyAnswers(),
    personaRefId,
    materialIds: (context?.materials ?? []).map((item) => item.id),
  }
}

interface PositionState {
  readonly drafts: readonly ProductDraft[]
  readonly selectedKey: string | null
  readonly nextLocalId: number
}

function initialPersonaRef(context: StudioPageProps['context']): string {
  const refs = context?.personas ?? []
  const wanted = context?.prefill?.personaRefId ?? context?.defaultPersonaId ?? ''
  return refs.some((ref) => ref.id === wanted) ? String(wanted) : ''
}

function initPositionState(context: StudioPageProps['context']): PositionState {
  const personaRefId = initialPersonaRef(context)
  const productRefs = context?.products ?? []
  const drafts: ProductDraft[] = productRefs.map((ref) => draftFromRef(ref, context, personaRefId))
  const prefillText = context?.prefill?.productText?.trim() ?? ''
  const hasContextRefs =
    (context?.personas?.length ?? 0) > 0 || (context?.materials?.length ?? 0) > 0
  if (drafts.length === 0 && (prefillText || hasContextRefs)) {
    drafts.push({
      draftKey: 'local:1',
      refId: '',
      name: prefillText ? prefillText.slice(0, 80) : '',
      type: '',
      specs: emptySpecs(),
      answers: emptyAnswers(),
      personaRefId,
      materialIds: (context?.materials ?? []).map((item) => item.id),
    })
  }
  const wantedKey =
    findRef(productRefs, context?.prefill?.productRefId ?? '')?.id ??
    findRef(productRefs, context?.defaultProductId ?? '')?.id ??
    productRefs[0]?.id ??
    ''
  const selectedKey = wantedKey
    ? refKey(wantedKey)
    : drafts.some((draft) => draft.draftKey === 'local:1')
      ? 'local:1'
      : null
  return { drafts, selectedKey, nextLocalId: drafts.some((d) => d.draftKey === 'local:1') ? 2 : 1 }
}

function buildHandoffText(
  draft: ProductDraft,
  context: StudioPageProps['context'],
): string {
  const personaRef = findRef(context?.personas, draft.personaRefId)
  const productRef = findRef(context?.products, draft.refId)
  const materials = (context?.materials ?? []).filter((ref) => draft.materialIds.includes(ref.id))
  const lines: string[] = ['【产品定位 · Phase 1 本地草稿交接】']
  if (productRef) lines.push(`引用产品：${formatRef(productRef)}`)
  lines.push(`人设注入：${personaRef ? `已引用 ${formatRef(personaRef)}` : '不注入人设'}`)
  lines.push(
    materials.length > 0
      ? `引用资料：${materials.map((ref) => formatRef(ref)).join('；')}`
      : '引用资料：无（仅使用下面手写内容）',
  )
  lines.push('', '—— 产品基本信息 ——')
  lines.push(`产品名称：${draft.name.trim()}`)
  lines.push(`产品类型：${draft.type.trim()}`)
  lines.push('规格 / 价格：')
  for (const spec of draft.specs) {
    if (!spec.name.trim() && !spec.price.trim()) continue
    lines.push(`- ${spec.name.trim() || '未命名规格'}：${spec.price.trim() || '未填写价格'}`)
  }
  const answered = QUESTIONS.filter((q) => draft.answers[q.key].trim())
  if (answered.length > 0) {
    lines.push('', '—— 补充说明 ——')
    for (const question of answered) {
      lines.push(`- ${question.title}：${draft.answers[question.key].trim()}`)
    }
  }
  lines.push(
    '',
    '—— 期望输出 ——',
    '请按「产品定位与优势分析」报告模板输出一份中文 Markdown 报告：',
    '- H1「产品定位与优势分析｜产品名称」、简介引用块、基础信息表（产品类别 / 当前阶段 / 产品价格 / 交付形式）',
    '- 一、产品与定位（建议优先采用的产品定位 / 核心客户价值 / 可以优先服务哪些人）',
    '- 二、客户与购买动机（最值得服务的客户 / 当前不适合的客户 / 客户在什么情况下会想买 / 客户需求如何形成购买理由）',
    '- 三、价值与优势（最值得主打的产品优势 / 用户说服逻辑链 / 有什么独特经验与方法）',
    '- 四、信任素材（真实客户故事 / 用户反馈与原话 / 可以展示的产品细节 / 团队经历与实践 / 已有效果与数据 / 还可以补充哪些信任素材）',
    '- 五、购买与表达（客户具体会获得什么 / 客户为什么值得买 / 客户购买前会有哪些顾虑 / 可以直接调用的核心表达 / 产品介绍参考）',
    '- 六、定位分析详情（为什么推荐当前定位 / 客户替代方案比较 / 其他可选定位方向 / 当前定位最薄弱的环节 / 验证与改进计划）',
    '只使用上面提供的事实与引用资料；缺失信息写「未提供」或「尚待确认」，不要虚构客户案例、数据、价格、效果或竞品表现，也不要输出伪造的分数或回执。',
  )
  return lines.join('\n')
}

function handleTabKeys<T extends string>(
  event: ReactKeyboardEvent<HTMLElement>,
  values: readonly T[],
  current: T,
  onSelect: (value: T) => void,
): void {
  if (
    event.key !== 'ArrowLeft' &&
    event.key !== 'ArrowRight' &&
    event.key !== 'Home' &&
    event.key !== 'End'
  ) {
    return
  }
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
  buttons?.[next]?.focus()
}

/* ------------------------------------------------------------------ */
/* Product switcher                                                    */
/* ------------------------------------------------------------------ */

function ProductSwitcher({
  drafts,
  selectedKey,
  onSelect,
  onCreate,
  onDelete,
}: {
  readonly drafts: readonly ProductDraft[]
  readonly selectedKey: string | null
  readonly onSelect: (key: string) => void
  readonly onCreate: () => void
  readonly onDelete: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return undefined
    function onPointerDown(event: Event) {
      const target = event.target as Node | null
      if (rootRef.current && target && !rootRef.current.contains(target)) setOpen(false)
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const current = drafts.find((draft) => draft.draftKey === selectedKey) ?? null
  const showSearch = drafts.length >= 8
  const keyword = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!keyword) return drafts
    return drafts.filter(
      (draft) =>
        draft.name.toLowerCase().includes(keyword) ||
        draft.type.toLowerCase().includes(keyword) ||
        draft.refId.toLowerCase().includes(keyword),
    )
  }, [drafts, keyword])

  return (
    <div className="pp-switcher" ref={rootRef}>
      <RestoredTopbarButton
        className="pp-switcher-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="切换产品"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="pp-switcher-trigger__label">
          {current ? current.name.trim() || '未命名产品' : '选择产品'}
        </span>
        <IconChevronDown size={14} className="pp-switcher-trigger__chev" />
      </RestoredTopbarButton>
      {open ? (
        <div className="pp-switcher-menu" role="listbox" aria-label="产品列表">
          {showSearch ? (
            <div className="pp-switcher-search" onKeyDown={(event) => event.stopPropagation()}>
              <IconSearch size={14} />
              <input
                className="pp-switcher-search__input"
                type="text"
                value={query}
                placeholder="搜索产品"
                aria-label="搜索产品"
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          ) : null}
          {filtered.length === 0 ? (
            <p className="pp-switcher-empty">{keyword ? '没有匹配的产品' : '还没有产品'}</p>
          ) : null}
          {filtered.map((draft) => {
            const active = draft.draftKey === selectedKey
            const label = draft.name.trim() || '未命名产品'
            return (
              <div key={draft.draftKey} className={`pp-switcher-row${active ? ' is-active' : ''}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={active}
                  className="pp-switcher-row__item"
                  onClick={() => {
                    onSelect(draft.draftKey)
                    setOpen(false)
                    setQuery('')
                  }}
                >
                  <span className="pp-switcher-row__name">{label}</span>
                  <span className={`pp-status pp-status--${draft.refId ? 'empty' : 'local'}`}>
                    {draft.refId ? '引用 · 待分析' : '本地 · 待分析'}
                  </span>
                </button>
                {draft.refId ? (
                  <span className="pp-switcher-row__ref" title="宿主提供的产品引用，不能在本地删除">
                    引用
                  </span>
                ) : (
                  <button
                    type="button"
                    className="pp-switcher-row__delete"
                    aria-label={`删除本地草稿 ${label}`}
                    title="删除本地草稿"
                    onClick={() => {
                      onDelete(draft.draftKey)
                    }}
                  >
                    <IconTrash size={14} />
                  </button>
                )}
              </div>
            )
          })}
          <div className="pp-switcher-sep" role="separator" />
          <button
            type="button"
            className="pp-switcher-new"
            onClick={() => {
              onCreate()
              setOpen(false)
              setQuery('')
            }}
          >
            <IconPlus size={14} />
            <span>新建产品（本地草稿）</span>
          </button>
        </div>
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Input form (left rail + right panel)                                */
/* ------------------------------------------------------------------ */

interface FormErrors {
  readonly name?: string
  readonly type?: string
  readonly specs?: string
}

function validateBasics(draft: ProductDraft): FormErrors {
  const errors: { name?: string; type?: string; specs?: string } = {}
  if (!draft.name.trim()) errors.name = '请填写产品名称。'
  if (!draft.type.trim()) errors.type = '请填写或选择产品类型。'
  if (!draft.specs.some((spec) => spec.name.trim() || spec.price.trim())) {
    errors.specs = '请至少填写一条规格名称或价格；暂无价格可写「按需报价」。'
  }
  return errors
}

function hasErrors(errors: FormErrors): boolean {
  return Boolean(errors.name || errors.type || errors.specs)
}

function ProductInputForm({
  draft,
  errors,
  materials,
  productRef,
  onUpdate,
  onAddSpec,
  onRemoveSpec,
  onUpdateSpec,
  onToggleMaterial,
  onCancelRef,
}: {
  readonly draft: ProductDraft
  readonly errors: FormErrors
  readonly materials: readonly StudioReference[]
  readonly productRef: StudioReference | null
  readonly onUpdate: (patch: Partial<ProductDraft>) => void
  readonly onAddSpec: () => void
  readonly onRemoveSpec: (id: string) => void
  readonly onUpdateSpec: (id: string, patch: { name?: string; price?: string }) => void
  readonly onToggleMaterial: (id: string) => void
  readonly onCancelRef: () => void
}) {
  const uid = useId()
  const attachRef = useRef<HTMLDetailsElement>(null)
  const answersRef = useRef<HTMLDetailsElement>(null)
  const filledAnswers = QUESTIONS.filter((question) => draft.answers[question.key].trim()).length
  const basicsOk = !hasErrors(validateBasics(draft))
  const materialsOk = draft.materialIds.length > 0
  const answersOk = filledAnswers > 0

  function scrollToSection(section: 'basic' | 'attachments' | 'answers') {
    if (section === 'attachments' && attachRef.current) attachRef.current.open = true
    if (section === 'answers' && answersRef.current) answersRef.current.open = true
    if (typeof document === 'undefined') return
    const element = document.getElementById(
      section === 'basic'
        ? `${uid}-pp-sec-basic`
        : section === 'attachments'
          ? `${uid}-pp-sec-attachments`
          : `${uid}-pp-sec-answers`,
    )
    element?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="pp-layout">
      <nav className="pp-rail" aria-label="资料填写步骤">
        <button
          type="button"
          className={`pp-rail__item${basicsOk ? ' is-ok' : ''}`}
          onClick={() => scrollToSection('basic')}
        >
          <span className="pp-rail__dot" aria-hidden="true">
            {basicsOk ? <IconCheck size={11} /> : null}
          </span>
          基本信息
        </button>
        <button
          type="button"
          className={`pp-rail__item${materialsOk ? ' is-ok' : ''}`}
          onClick={() => scrollToSection('attachments')}
        >
          <span className="pp-rail__dot" aria-hidden="true">
            {materialsOk ? <IconCheck size={11} /> : null}
          </span>
          产品资料
        </button>
        <button
          type="button"
          className={`pp-rail__item${answersOk ? ' is-ok' : ''}`}
          onClick={() => scrollToSection('answers')}
        >
          <span className="pp-rail__dot" aria-hidden="true">
            {answersOk ? <IconCheck size={11} /> : null}
          </span>
          补充说明
        </button>
        <p className="pp-rail__tip">
          {basicsOk ? '基本信息已齐，可带到 AI 对话整理。' : '填完基本信息后即可带到 AI 对话。'}
        </p>
      </nav>

      <div className="pp-form">
        <section className="pp-form__section" id={`${uid}-pp-sec-basic`} aria-labelledby={`${uid}-pp-basic-title`}>
          <header className="pp-form__section-head">
            <h3 className="pp-form__title" id={`${uid}-pp-basic-title`}>
              产品基本信息
            </h3>
            {draft.refId ? (
              <p className="pp-form__lead">
                当前引用宿主产品：<strong>{draft.name.trim() || '未命名产品'}</strong>（ID {draft.refId}
                {draft.refVersion ? ` · 版本 ${draft.refVersion}` : ''}）
                {draft.refHint ? ` · ${draft.refHint}` : ''}
              </p>
            ) : (
              <p className="pp-form__lead">当前为本地手写草稿：不会在产品库或知识库新建第二条产品。</p>
            )}
          </header>

          {productRef ? (
            <div className="pp-refchip">
              <span>已引用产品：{formatRef(productRef)}</span>
              <button type="button" onClick={onCancelRef}>
                取消引用（保留为手写草稿）
              </button>
            </div>
          ) : null}

          <label className="pp-field" htmlFor={`${uid}-pp-name`}>
            <span className="pp-field__label">
              产品名称 <em aria-hidden="true">*</em>
            </span>
            <input
              id={`${uid}-pp-name`}
              className="pp-input"
              type="text"
              value={draft.name}
              placeholder="请输入产品名称"
              maxLength={80}
              aria-required="true"
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? `${uid}-pp-name-error` : undefined}
              onChange={(event) => onUpdate({ name: event.target.value })}
            />
            {errors.name ? (
              <span id={`${uid}-pp-name-error`} className="pp-field__error" role="alert">
                {errors.name}
              </span>
            ) : null}
          </label>

          <div className="pp-field">
            <label className="pp-field__label" htmlFor={`${uid}-pp-type`}>
              产品类型 <em aria-hidden="true">*</em>
            </label>
            <input
              id={`${uid}-pp-type`}
              className="pp-input"
              type="text"
              value={draft.type}
              placeholder="请选择或填写产品类型"
              maxLength={60}
              aria-required="true"
              aria-invalid={errors.type ? 'true' : undefined}
              aria-describedby={errors.type ? `${uid}-pp-type-error` : undefined}
              onChange={(event) => onUpdate({ type: event.target.value })}
            />
            <div className="pp-chips" role="group" aria-label="常用产品类型">
              {PRODUCT_TYPE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`pp-chip${draft.type === preset ? ' is-active' : ''}`}
                  aria-pressed={draft.type === preset}
                  onClick={() => onUpdate({ type: preset })}
                >
                  {preset}
                </button>
              ))}
            </div>
            {errors.type ? (
              <span id={`${uid}-pp-type-error`} className="pp-field__error" role="alert">
                {errors.type}
              </span>
            ) : null}
          </div>

          <div className="pp-field">
            <span className="pp-field__label">
              规格 / 价格 <em aria-hidden="true">*</em>
            </span>
            <div className="pp-specs">
              {draft.specs.map((spec, index) => (
                <div className="pp-spec-card" key={spec.id}>
                  <span className="pp-spec-card__index" aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="pp-spec-card__fields">
                    <input
                      className="pp-input"
                      type="text"
                      value={spec.name}
                      placeholder="规格 / 版本 / 套餐，如：基础版 / 21 天"
                      aria-label={`规格 ${index + 1} 名称`}
                      onChange={(event) => onUpdateSpec(spec.id, { name: event.target.value })}
                    />
                    <input
                      className="pp-input"
                      type="text"
                      value={spec.price}
                      placeholder="价格与收费方式，如：2980 元 / 期，或「按需报价」"
                      aria-label={`规格 ${index + 1} 价格与收费方式`}
                      onChange={(event) => onUpdateSpec(spec.id, { price: event.target.value })}
                    />
                  </div>
                  <button
                    type="button"
                    className="pp-iconbtn pp-spec-card__remove"
                    aria-label={`移除规格 ${index + 1}`}
                    onClick={() => onRemoveSpec(spec.id)}
                  >
                    <IconTrash size={14} />
                  </button>
                </div>
              ))}
            </div>
            <div className="pp-specs__footer">
              <button type="button" className="pp-btn pp-btn--toolbar pp-btn--sm" onClick={onAddSpec}>
                <IconPlus size={14} />
                <span>添加规格／套餐</span>
              </button>
              <span className="pp-hint">空价格≠0 元；按需报价直接写「按需报价」。</span>
            </div>
            {errors.specs ? (
              <span className="pp-field__error" role="alert">
                {errors.specs}
              </span>
            ) : null}
          </div>
        </section>

        <details
          className="pp-disclose"
          id={`${uid}-pp-sec-attachments`}
          ref={attachRef}
        >
          <summary className="pp-disclose__summary">
            <span className="pp-disclose__label">
              <span>可选：产品资料</span>
              {draft.materialIds.length > 0 ? (
                <span className="pp-disclose__meta">{draft.materialIds.length} 项引用</span>
              ) : (
                <span className="pp-disclose__meta">资料引用 / 上传（待接入）</span>
              )}
            </span>
            <IconChevronDown size={16} className="pp-disclose__chevron" />
          </summary>
          <div className="pp-disclose__body">
            <div className="pp-upload-placeholder" role="note">
              <IconFile size={20} />
              <div>
                <strong>上传与解析待接入</strong>
                <p>
                  Phase 1 不读取本地文件、不解析 TXT / Markdown / Word；可在「带到 AI
                  对话」时附加资料，或直接引用下方宿主提供的素材。
                </p>
              </div>
            </div>
            <div className="pp-materials" role="group" aria-label="已有资料引用">
              <div className="pp-materials__title">
                <span>已有资料引用（可取消）</span>
                <small>来自当前空间 · 只作本次引用</small>
              </div>
              {materials.length === 0 ? (
                <p className="pp-hint">当前空间未提供可引用的素材或资料；本页不会伪造文档、图片或竞争资料。</p>
              ) : (
                <ul className="pp-materials__list">
                  {materials.map((material) => {
                    const selected = draft.materialIds.includes(material.id)
                    return (
                      <li
                        key={material.id}
                        className={`pp-material-item${selected ? ' is-active' : ''}`}
                      >
                        <span className="pp-material-item__body">
                          <span className="pp-material-item__label">
                            {material.label}
                            {material.version ? <em>{material.version}</em> : null}
                          </span>
                          <span className="pp-material-item__meta">
                            ID {material.id}
                            {material.hint ? ` · ${material.hint}` : ''}
                          </span>
                        </span>
                        <button
                          type="button"
                          className="pp-material-item__btn"
                          aria-pressed={selected}
                          onClick={() => onToggleMaterial(material.id)}
                        >
                          {selected ? '取消引用' : '引用'}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </div>
        </details>

        <details className="pp-disclose" id={`${uid}-pp-sec-answers`} ref={answersRef}>
          <summary className="pp-disclose__summary">
            <span className="pp-disclose__label">
              <span>可选：补充说明（可留空）</span>
              {filledAnswers > 0 ? (
                <span className="pp-disclose__meta">
                  已填 {filledAnswers}/{QUESTIONS.length}
                </span>
              ) : (
                <span className="pp-disclose__meta">人设或附件已说明的不必重复</span>
              )}
            </span>
            <IconChevronDown size={16} className="pp-disclose__chevron" />
          </summary>
          <div className="pp-disclose__body">
            {QUESTIONS.map((question) => {
              const inputId = `${uid}-pp-answer-${question.key}`
              return (
                <label className="pp-field" key={question.key} htmlFor={inputId}>
                  <span className="pp-field__label">{question.title}</span>
                  <span className="pp-field__hint">{question.hint}</span>
                  <textarea
                    id={inputId}
                    className="pp-textarea"
                    rows={3}
                    value={draft.answers[question.key]}
                    placeholder="可留空；只写真实情况，不会自动补全"
                    onChange={(event) =>
                      onUpdate({ answers: { ...draft.answers, [question.key]: event.target.value } })
                    }
                  />
                </label>
              )
            })}
          </div>
        </details>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Report workspace (structural empty state, no generated content)     */
/* ------------------------------------------------------------------ */

function BlockHeading({
  number,
  title,
  hint,
  tag,
}: {
  readonly number: string
  readonly title: string
  readonly hint?: string
  readonly tag?: string
}) {
  return (
    <div className="pp-block-head">
      <div className="pp-block-head__title">
        <span className="pp-num" aria-hidden="true">
          {number}
        </span>
        <h3>{title}</h3>
        {hint ? <span className="pp-block-head__hint">{hint}</span> : null}
      </div>
      {tag ? <span className="pp-pending-tag">{tag}</span> : null}
    </div>
  )
}

function ProductReportEmpty({
  draft,
  context,
  canHandoff,
  handoffLabel,
  handoffDisabled,
  onHandoff,
  onBackToInput,
}: {
  readonly draft: ProductDraft
  readonly context: StudioPageProps['context']
  readonly canHandoff: boolean
  readonly handoffLabel: string
  readonly handoffDisabled: boolean
  readonly onHandoff: () => void
  readonly onBackToInput: () => void
}) {
  const [tab, setTab] = useState<ReportTabKey>('chapter-1')
  const uid = useId()
  const personaRef = findRef(context?.personas, draft.personaRefId)
  const productRef = findRef(context?.products, draft.refId)
  const specText =
    draft.specs
      .filter((spec) => spec.name.trim() || spec.price.trim())
      .map((spec) => [spec.name.trim(), spec.price.trim()].filter(Boolean).join(' '))
      .join('；') || '未提供'
  const metaValues: Record<(typeof META_LABELS)[number], string> = {
    产品类别: draft.type.trim() || '未提供',
    当前阶段: '未提供',
    产品价格: specText,
    交付形式: '未提供',
  }
  const detailChapter = CHAPTER_SPECS.find((chapter) => chapter.index === 6)
  return (
    <div className="pp-report" data-restored-report="empty">
      <header className="pp-report__header">
        <div className="pp-report__title-row">
          <div className="pp-report__title-wrap">
            <h2 className="pp-report__title">定位与优势分析报告</h2>
            <span className="pp-badge pp-badge--pending">待生成</span>
          </div>
          <div className="pp-report__actions">
            <button
              type="button"
              className="pp-btn pp-btn--outline pp-btn--sm"
              onClick={onBackToInput}
            >
              <IconArrowLeft size={14} />
              <span>修改资料</span>
            </button>
            <button
              type="button"
              className="pp-btn pp-btn--toolbar pp-btn--sm"
              disabled
              title="需先由 AI 对话生成报告后回填；Phase 1 不伪造重新分析结果"
              aria-disabled="true"
            >
              <IconRefresh size={14} />
              <span>重新分析（待接入）</span>
            </button>
          </div>
        </div>
        <p className="pp-report__summary">
          尚未生成报告：完成资料后点击「带到 AI 对话」，由官方会话生成报告并回填。本页不伪造报告正文、分数、事实、合规结论或回执。
        </p>
        <dl className="pp-meta">
          {META_LABELS.map((label) => (
            <div className="pp-meta__item" key={label}>
              <dt>{label}</dt>
              <dd title={metaValues[label]}>{metaValues[label]}</dd>
            </div>
          ))}
        </dl>
        <p className="pp-report__stamp">
          来源：{productRef ? `引用产品 ${formatRef(productRef)}` : '本地手写产品草稿'}
          <span aria-hidden="true"> · </span>
          人设：{personaRef ? personaRef.label : '未引用'}
          <span aria-hidden="true"> · </span>
          本机内存草稿，未生成报告
        </p>
      </header>

      <div className="pp-check pp-check--pending" role="status">
        <span className="pp-check__icon" aria-hidden="true">
          <IconShield size={15} />
        </span>
        <span className="pp-check__text">
          营销表达合规检查将在报告生成后执行；当前没有可检查的生成内容，因此不显示「通过」结论。
        </span>
      </div>

      <div className="pp-tabs">
        <div className="pp-tabs__list" role="tablist" aria-label="报告页签">
          {TAB_SPECS.map((spec) => {
            const active = tab === spec.key
            return (
              <button
                key={spec.key}
                type="button"
                role="tab"
                id={`${uid}-tab-${spec.key}`}
                aria-selected={active}
                aria-controls={`${uid}-panel-${spec.key}`}
                tabIndex={active ? 0 : -1}
                className={`pp-tabs__trigger${active ? ' is-active' : ''}`}
                onClick={() => setTab(spec.key)}
                onKeyDown={(event) =>
                  handleTabKeys<ReportTabKey>(
                    event,
                    TAB_SPECS.map((item) => item.key),
                    tab,
                    setTab,
                  )
                }
              >
                <span className="pp-num" aria-hidden="true">
                  {String(spec.index).padStart(2, '0')}
                </span>
                <span>{spec.title}</span>
              </button>
            )
          })}
        </div>

        {TAB_SPECS.map((spec) => {
          const active = tab === spec.key
          const chapter = CHAPTER_SPECS.find((item) => item.index === spec.index)
          return (
            <div
              key={spec.key}
              id={`${uid}-panel-${spec.key}`}
              role="tabpanel"
              aria-labelledby={`${uid}-tab-${spec.key}`}
              hidden={!active}
              className="pp-tabs__panel"
            >
              {chapter ? (
                <div className="pp-chapter">
                  {chapter.blocks.map((block, blockIndex) => (
                    <section className="pp-section pp-section--placeholder" key={block}>
                      <BlockHeading
                        number={`${String(chapter.index).padStart(2, '0')}.${blockIndex + 1}`}
                        title={block}
                        tag="待生成"
                      />
                      <p className="pp-empty-block">
                        结构占位：本栏目将由 AI 对话生成后回填；当前没有内容，不会显示虚构段落。
                      </p>
                    </section>
                  ))}
                </div>
              ) : (
                <p className="pp-empty-note">这一章没有可识别的内容。</p>
              )}
            </div>
          )
        })}
      </div>

      {detailChapter ? (
        <section className="pp-detail">
          <BlockHeading
            number="06"
            title="定位分析详情"
            hint="竞争比较 / 其他方向 / 薄弱环节 / 验证计划"
            tag="待生成"
          />
          <div className="pp-detail__grid">
            {detailChapter.blocks.map((block) => (
              <div className="pp-detail__item" key={block}>
                <span className="pp-detail__dot" aria-hidden="true" />
                <div>
                  <h4>{block}</h4>
                  <p>待 AI 对话生成后展示。</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="pp-report__foot">
        <button
          type="button"
          className="pp-btn pp-btn--primary pp-btn--action"
          disabled={!canHandoff || handoffDisabled}
          onClick={onHandoff}
          title={canHandoff ? '把当前资料交接到官方 AI 对话（不会自动发送）' : '当前宿主未接入「带到 AI 对话」'}
        >
          <IconSparkles size={16} />
          <span>{handoffLabel}</span>
        </button>
        <span className="pp-report__footHint">
          报告原文 Markdown 仅在真实生成并回填后展示；当前没有可查看的原文。
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

export function RestoredPositionStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('position', injectStyle === false ? '' : POSITION_PAGE_CSS)
  const uid = useId()

  const [state, setState] = useState<PositionState>(() => initPositionState(context))
  const [view, setView] = useState<'input' | 'report'>('input')
  const [errors, setErrors] = useState<FormErrors>({})
  const [alert, setAlert] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')

  const drafts = state.drafts
  const active = drafts.find((draft) => draft.draftKey === state.selectedKey) ?? null
  const personas = context?.personas ?? []
  const materials = context?.materials ?? []
  const personaRef = active ? findRef(personas, active.personaRefId) : null
  const productRef = active ? findRef(context?.products, active.refId) : null
  const selectedMaterialCount = active
    ? active.materialIds.filter((id) => materials.some((ref) => ref.id === id)).length
    : 0
  const canHandoff = Boolean(actions?.bringToConversation)

  /* A host reference that disappears from context must not look silently valid. */
  const missingRefMessage = active
    ? active.personaRefId && !personaRef
      ? `引用的人设（ID ${active.personaRefId}）在当前空间已不可用。`
      : active.refId && !productRef
        ? `引用的产品（ID ${active.refId}）在当前空间已不可用。`
        : ''
    : ''
  useEffect(() => {
    if (missingRefMessage) setAlert(missingRefMessage)
  }, [missingRefMessage])

  function updateActive(patch: Partial<ProductDraft>) {
    if (!active) return
    setState((prev) => ({
      ...prev,
      drafts: prev.drafts.map((draft) =>
        draft.draftKey === prev.selectedKey ? { ...draft, ...patch } : draft,
      ),
    }))
    if (handoffState === 'done' || handoffState === 'error') setHandoffState('idle')
  }

  function clearFieldError(key: keyof FormErrors) {
    if (!errors[key]) return
    setErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function createProduct() {
    setState((prev) => {
      const id = prev.nextLocalId
      const draft: ProductDraft = {
        draftKey: `local:${id}`,
        refId: '',
        name: '',
        type: '',
        specs: emptySpecs(),
        answers: emptyAnswers(),
        personaRefId: initialPersonaRef(context),
        materialIds: materials.map((ref) => ref.id),
      }
      return {
        drafts: [...prev.drafts, draft],
        selectedKey: draft.draftKey,
        nextLocalId: id + 1,
      }
    })
    setView('input')
    setErrors({})
    setAlert('')
  }

  function selectProduct(key: string) {
    setState((prev) => ({ ...prev, selectedKey: key }))
    setView('input')
    setErrors({})
    setAlert('')
  }

  function removeProduct(key: string) {
    const target = drafts.find((draft) => draft.draftKey === key)
    if (!target || target.refId) return
    const label = target.name.trim() || '未命名产品'
    if (
      typeof window !== 'undefined' &&
      typeof window.confirm === 'function' &&
      !window.confirm(`删除本地产品草稿「${label}」？只删除本页内存内容，刷新或关闭后不会保留。`)
    ) {
      return
    }
    setState((prev) => {
      const remaining = prev.drafts.filter((draft) => draft.draftKey !== key)
      const nextSelected =
        prev.selectedKey === key ? remaining[0]?.draftKey ?? null : prev.selectedKey
      return { ...prev, drafts: remaining, selectedKey: nextSelected }
    })
    setView('input')
    setAlert('')
    notify(actions, `已删除本地草稿「${label}」。`, 'info')
  }

  function cancelProductRef() {
    if (!active || !active.refId) return
    updateActive({ refId: '', refVersion: undefined, refHint: undefined })
    notify(actions, '已取消产品引用，当前内容保留为本地手写草稿。', 'info')
  }

  function addSpec() {
    if (!active) return
    updateActive({
      specs: [
        ...active.specs,
        {
          id: `spec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          name: '',
          price: '',
        },
      ],
    })
  }

  function removeSpec(id: string) {
    if (!active) return
    const next = active.specs.filter((spec) => spec.id !== id)
    updateActive({ specs: next.length > 0 ? next : emptySpecs() })
  }

  function updateSpec(id: string, patch: { name?: string; price?: string }) {
    if (!active) return
    updateActive({
      specs: active.specs.map((spec) => (spec.id === id ? { ...spec, ...patch } : spec)),
    })
  }

  function toggleMaterial(id: string) {
    if (!active) return
    updateActive({
      materialIds: active.materialIds.includes(id)
        ? active.materialIds.filter((item) => item !== id)
        : [...active.materialIds, id],
    })
  }

  const handoffLabel = !canHandoff
    ? '待接入 AI 对话'
    : handoffState === 'sending'
      ? '正在带入…'
      : '带到 AI 对话'

  async function handleHandoff() {
    if (!active) return
    const nextErrors = validateBasics(active)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) {
      setAlert('还差必填信息：请补齐产品名称、类型与规格价格，再带到 AI 对话。')
      setView('input')
      notify(actions, '还差必填信息：请补齐产品名称、类型与规格价格。', 'error')
      return
    }
    if (!actions?.bringToConversation) {
      setAlert('当前宿主未接入「带到 AI 对话」。')
      return
    }
    setAlert('')
    setHandoffState('sending')
    const selectedItemIds: string[] = []
    if (productRef) selectedItemIds.push(productRef.id)
    if (personaRef) selectedItemIds.push(personaRef.id)
    for (const ref of materials) if (active.materialIds.includes(ref.id)) selectedItemIds.push(ref.id)
    const ok = await handoffDraft(actions, {
      pageId: 'position',
      methodId: 'product-positioning',
      title: '产品定位',
      draftText: buildHandoffText(active, context),
      context,
      selectedItemIds,
      mode: 'generate',
    })
    if (ok) {
      setHandoffState('done')
      notify(actions, '已将产品定位草稿带到 AI 对话，请在官方会话中确认发送。', 'ok')
    } else {
      setHandoffState('error')
      setAlert('带入 AI 对话失败，请稍后重试。')
      notify(actions, '带入 AI 对话失败，请稍后重试。', 'error')
    }
  }

  const workPanelId = `${uid}-position-panel`
  const generateButton =
    active && view === 'input' ? (
      <RestoredTopbarButton
        variant="primary"
        className="pp-btn pp-btn--primary pp-btn--sm"
        disabled={!canHandoff || handoffState === 'sending'}
        onClick={() => void handleHandoff()}
        aria-label="把产品定位草稿带到 AI 对话"
        title={canHandoff ? '把当前资料交接到官方 AI 对话（不会自动发送）' : '当前宿主未接入「带到 AI 对话」'}
      >
        <IconSparkles size={15} />
        <span>{handoffLabel}</span>
      </RestoredTopbarButton>
    ) : null

  const [pageView, setPageView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<typeof drafts>(context?.spaceId, 'position')
  return (
    <RestoredRoot pageId="position" className="position-restored" labelledBy={`${uid}-title`}>
      <RestoredHeader
        title="产品定位"
        titleId={`${uid}-title`}
        onBack={actions?.onBack}
        leading={
          <>
            <div className="pp-view-tabs no996-topbarSeg" role="tablist" aria-label="产品定位视图">
              <button
                type="button"
                role="tab"
                id={`${uid}-tab-input`}
                aria-selected={view === 'input'}
                aria-controls={workPanelId}
                className={`pp-view-tab${view === 'input' ? ' is-active' : ''}`}
                onClick={() => setView('input')}
                onKeyDown={(event) =>
                  handleTabKeys<'input' | 'report'>(event, ['input', 'report'], view, setView)
                }
              >
                资料
              </button>
              <button
                type="button"
                role="tab"
                id={`${uid}-tab-report`}
                aria-selected={view === 'report'}
                aria-controls={workPanelId}
                className={`pp-view-tab${view === 'report' ? ' is-active' : ''}`}
                disabled={!active}
                onClick={() => {
                  if (active) setView('report')
                }}
                onKeyDown={(event) =>
                  handleTabKeys<'input' | 'report'>(event, ['input', 'report'], view, setView)
                }
              >
                报告
                <span className="pp-view-tab__dot pp-view-tab__dot--pending" aria-hidden="true" />
              </button>
            </div>
            {active ? (
              <RestoredTopbarBind className="pp-persona-binding">
                <IconPersona size={14} />
                <span className="pp-persona-binding__label">人设</span>
                <RestoredSelect
                  variant="inline"
                  id={`${uid}-persona-select`}
                  ariaLabel="产品关联人设"
                  value={active.personaRefId}
                  options={[
                    { value: '', label: '不注入人设' },
                    ...personas.map((ref) => ({
                      value: ref.id,
                      label: `${ref.label}${ref.version ? `（${ref.version}）` : ''}`,
                    })),
                  ]}
                  onChange={(value) => updateActive({ personaRefId: value })}
                />
              </RestoredTopbarBind>
            ) : null}
            <RestoredTopbarStatus className="pp-save-status">
              草稿 · 仅本页内存
            </RestoredTopbarStatus>
          </>
        }
        compact={
          <>
            <RestoredSelect
              variant="topbar"
              ariaLabel="产品定位视图"
              value={view}
              options={[
                { value: 'input', label: '资料' },
                { value: 'report', label: '报告', disabled: !active },
              ]}
              onChange={(value) => {
                const next = value as 'input' | 'report'
                if (next === 'report' && !active) return
                setView(next)
              }}
            />
            {active ? (
              <RestoredSelect
                variant="topbar"
                ariaLabel="产品关联人设"
                value={active.personaRefId}
                options={[
                  { value: '', label: '不注入人设' },
                  ...personas.map((ref) => ({
                    value: ref.id,
                    label: `${ref.label}${ref.version ? `（${ref.version}）` : ''}`,
                  })),
                ]}
                onChange={(value) => updateActive({ personaRefId: value })}
              />
            ) : null}
          </>
        }
        actions={
          <>
            <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="产品定位历史视图" />
            {drafts.length > 0 ? (
              <ProductSwitcher
                drafts={drafts}
                selectedKey={state.selectedKey}
                onSelect={selectProduct}
                onCreate={createProduct}
                onDelete={removeProduct}
              />
            ) : null}
            <RestoredTopbarButton
              className="pp-btn pp-btn--toolbar pp-btn--sm"
              aria-label="新建产品"
              onClick={createProduct}
            >
              <IconPlus size={14} />
              <span>新建产品</span>
            </RestoredTopbarButton>
            {generateButton}
          </>
        }
      />

      <RestoredBody defaultWidth={1120} minWidth={720}>
        {pageView === 'history' ? (
          <StudioHistoryView
            pageLabel="产品定位"
            entries={history.entries}
            onSaveCurrent={() => {
              history.save(active?.name || '产品定位草稿', drafts.map((d) => ({ ...d })), `${drafts.length} 份产品草稿`)
              notify(actions, '已保存到本空间历史', 'success')
            }}
            onRestore={(entry) => {
              setDrafts(entry.data)
              setPageView('work')
              notify(actions, `已恢复「${entry.title}」`, 'success')
            }}
            onDelete={history.remove}
            onClear={history.clear}
          />
        ) : (
        <>
      {alert ? (
        <div className="pp-alert" role="alert">
          <IconAlert size={15} />
          <span>{alert}</span>
          <button
            type="button"
            className="pp-alert__close"
            aria-label="关闭提示"
            onClick={() => setAlert('')}
          >
            <IconX size={14} />
          </button>
        </div>
      ) : null}

      <div
        id={workPanelId}
        role="tabpanel"
        aria-labelledby={view === 'input' ? `${uid}-tab-input` : `${uid}-tab-report`}
        className="pp-page"
        data-position-view={view}
        data-restored-page="position"
      >
        <div className="pp-main">
          {!active ? (
            <div className="pp-empty">
              <div className="pp-empty__mark" aria-hidden="true">
                <IconFile size={22} />
              </div>
              <h2>从一个产品开始</h2>
              <p>
                填产品名称、类型与规格价格，关联人设后即可带到 AI 对话整理定位与优势分析报告。Phase 1
                只保存本页内存草稿，不调用模型，也不伪造报告或资料。
              </p>
              <button type="button" className="pp-btn pp-btn--primary pp-btn--sm" onClick={createProduct}>
                <IconPlus size={14} />
                <span>新建产品</span>
              </button>
              <button
                type="button"
                className="pp-btn pp-btn--outline pp-btn--sm"
                disabled
                title="新建并填写产品资料后即可交给 AI 对话"
              >
                {canHandoff ? '填写产品后可带到 AI 对话' : '待接入 AI 对话'}
              </button>
              {context?.materials && context.materials.length > 0 ? (
                <p className="pp-empty__hint">
                  当前空间提供 {context.materials.length} 项可引用资料，新建产品后可在「产品资料」中按需引用或取消。
                </p>
              ) : null}
            </div>
          ) : view === 'report' ? (
            <ProductReportEmpty
              draft={active}
              context={context}
              canHandoff={canHandoff}
              handoffLabel={handoffLabel}
              handoffDisabled={handoffState === 'sending'}
              onHandoff={() => void handleHandoff()}
              onBackToInput={() => setView('input')}
            />
          ) : (
            <ProductInputForm
              draft={active}
              errors={errors}
              materials={materials}
              productRef={productRef}
              onUpdate={(patch) => {
                if (patch.name !== undefined) clearFieldError('name')
                if (patch.type !== undefined) clearFieldError('type')
                updateActive(patch)
              }}
              onAddSpec={addSpec}
              onRemoveSpec={removeSpec}
              onUpdateSpec={(id, patch) => {
                clearFieldError('specs')
                updateSpec(id, patch)
              }}
              onToggleMaterial={toggleMaterial}
              onCancelRef={cancelProductRef}
            />
          )}
        </div>
      </div>

      <footer className="pp-footnote">
        <p>{RESTORED_SHARED_NOTE}</p>
        <p className="pp-footnote__meta">
          本地草稿状态：
          {handoffState === 'done' ? '已交给 AI 对话（等待官方会话确认发送）' : '仅本页内存'} ·
          未连接任何后端、模型、本机数据库或网络。
        </p>
      </footer>
        </>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPositionStudio
