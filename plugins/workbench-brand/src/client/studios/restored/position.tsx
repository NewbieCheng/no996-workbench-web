/**
 * Restored main-branch styled 产品定位 studio page.
 *
 * Layout is ported from the main branch product-position feature: product
 * switcher, left-rail input form (basics / optional materials / optional
 * answers), record empty state, and the six-chapter report workspace. The
 * primary action executes directly through the host-provided
 * `context.execution` adapter; only a verified `completed` outcome may fill or
 * replace report chapters. Drafts and versions persist through the injected
 * business storage; handing the draft to the official conversation stays a
 * separate, explicit secondary action that never sends by itself.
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
import type {
  StudioExecutionInput,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../types.ts'
import restoredCss from './shared/restored.css'
import positionCss from './position.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import {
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
import {
  StudioHistoryView,
  StudioViewSwitch,
  useStudioHistory,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'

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
  readonly goal: string
  readonly platform: string
  readonly report: PositionReport | null
}

interface PositionChapterDraft {
  readonly id: string
  readonly title: string
  readonly content: string
  readonly origin: 'ai' | 'manual' | 'restored'
}

interface PositionResultMeta {
  readonly generatedAt: number
  readonly receiptId?: string
  readonly sessionId?: string
  readonly turn?: number
  readonly seq?: number
  readonly mode?: 'generate' | 'rewrite'
}

interface PositionReport {
  readonly chapters: readonly PositionChapterDraft[]
  readonly rawText: string
  readonly meta: PositionResultMeta
}

interface PositionSnapshot {
  readonly drafts: readonly ProductDraft[]
  readonly selectedKey: string | null
  readonly nextLocalId: number
  readonly resultMeta: PositionResultMeta | null
}

const PRODUCT_TYPE_PRESETS = [
  '实体商品',
  '课程 / 训练营',
  '咨询 / 服务',
  '软件 / 工具',
  '会员 / 订阅',
  '线下活动',
] as const

const POSITION_GOALS = [
  { value: 'analyze', label: '定位与优势分析' },
  { value: 'validate', label: '验证与改进方向' },
] as const

const POSITION_PLATFORMS = [
  { value: 'general', label: '通用' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音' },
  { value: 'wechat', label: '公众号' },
  { value: 'bilibili', label: 'B站' },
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

const POSITION_PLATFORM_ALIASES: Readonly<Record<string, string>> = {
  general: 'general',
  '通用': 'general',
  xiaohongshu: 'xiaohongshu',
  '小红书': 'xiaohongshu',
  douyin: 'douyin',
  '抖音': 'douyin',
  wechat: 'wechat',
  '公众号': 'wechat',
  bilibili: 'bilibili',
  'b站': 'bilibili',
  'B站': 'bilibili',
}

function resolvePositionGoal(raw: string | undefined): string {
  if (!raw) return 'analyze'
  return POSITION_GOALS.some((option) => option.value === raw) ? raw : 'analyze'
}

function resolvePositionPlatform(raw: string | undefined): string {
  if (!raw) return 'general'
  return POSITION_PLATFORM_ALIASES[raw.trim()] ??
    POSITION_PLATFORM_ALIASES[raw.trim().toLowerCase()] ??
    'general'
}

function positionGoalLabelOf(value: string): string {
  return POSITION_GOALS.find((option) => option.value === value)?.label ?? POSITION_GOALS[0].label
}

function positionPlatformLabelOf(value: string): string {
  return POSITION_PLATFORMS.find((option) => option.value === value)?.label ?? POSITION_PLATFORMS[0].label
}

function positionGoalOf(context: StudioPageProps['context']): string {
  return resolvePositionGoal(context?.prefill?.goal ?? context?.prefill?.params?.goal)
}

function positionPlatformOf(context: StudioPageProps['context']): string {
  return resolvePositionPlatform(context?.prefill?.platform ?? context?.prefill?.params?.platform)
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
    goal: positionGoalOf(context),
    platform: positionPlatformOf(context),
    report: null,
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
      goal: positionGoalOf(context),
      platform: positionPlatformOf(context),
      report: null,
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

/* ------------------------------------------------------------------ */
/* Report parsing + normalized persistence snapshots                   */
/* ------------------------------------------------------------------ */

function chapterIdOf(index: number): string {
  return `chapter-${index}`
}

function chapterIndexFromHeading(raw: string): number | null {
  const text = raw
    .replace(/^[\s#>*_`~-]+/, '')
    .replace(/[*_`~\s]+$/, '')
    .trim()
  if (!text) return null
  for (const spec of CHAPTER_SPECS) {
    if (text.includes(spec.title)) return spec.index
  }
  const cnMap: Readonly<Record<string, number>> = { '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6 }
  const match = text.match(
    /^(?:第\s*([一二三四五六\d]+)\s*章|([一二三四五六\d]+)\s*[、.．:：)）]|(\d{1,2})\s*[、.．:：)）])/,
  )
  const token = match?.[1] ?? match?.[2] ?? match?.[3]
  if (!token) {
    const bare = text.match(/^(\d{1,2})\s+/)
    if (bare) {
      const number = Number(bare[1])
      return Number.isInteger(number) && number >= 1 && number <= 6 ? number : null
    }
    return null
  }
  if (cnMap[token]) return cnMap[token]
  const number = Number(token)
  return Number.isInteger(number) && number >= 1 && number <= 6 ? number : null
}

function looksLikeChapterHeading(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed || trimmed.length > 100) return false
  if (/^#{1,6}\s+/.test(trimmed)) return true
  if (/^(?:\*\*|__)?\s*(?:第\s*[一二三四五六\d]+\s*章|[一二三四五六\d]+\s*[、.．:：)）]|\d{1,2}\s*[、.．:：)）])/.test(trimmed)) {
    return true
  }
  const bare = trimmed.replace(/^[*#_\s]+|[*#_\s：:]+$/g, '')
  return CHAPTER_SPECS.some((spec) => bare === spec.title)
}

function parsePositionChapters(rawText: string): PositionChapterDraft[] {
  const text = typeof rawText === 'string' ? rawText : ''
  const buckets = new Map<number, string[]>()
  for (const spec of CHAPTER_SPECS) buckets.set(spec.index, [])
  const preamble: string[] = []
  let current: number | null = null
  for (const line of text.split(/\r?\n/)) {
    const index = looksLikeChapterHeading(line) ? chapterIndexFromHeading(line) : null
    if (index !== null) {
      current = index
      continue
    }
    if (current === null) preamble.push(line)
    else buckets.get(current)!.push(line)
  }
  let chapters: PositionChapterDraft[] = CHAPTER_SPECS.map((spec) => ({
    id: chapterIdOf(spec.index),
    title: spec.title,
    content: buckets.get(spec.index)!.join('\n').trim(),
    origin: 'ai' as const,
  }))
  if (!chapters.some((chapter) => chapter.content.trim().length > 0)) {
    const full = text.trim()
    return CHAPTER_SPECS.map((spec) => ({
      id: chapterIdOf(spec.index),
      title: spec.title,
      content: spec.index === 1 ? full : '',
      origin: 'ai' as const,
    }))
  }
  const preambleText = preamble.join('\n').trim()
  if (preambleText) {
    const first = chapters[0]!
    chapters[0] = {
      ...first,
      content: first.content ? `${preambleText}\n\n${first.content}` : preambleText,
    }
  }
  return chapters
}

function composePositionReportText(chapters: readonly PositionChapterDraft[]): string {
  return chapters
    .filter((chapter) => chapter.content.trim())
    .map((chapter) => `## ${chapter.title}\n\n${chapter.content.trim()}`)
    .join('\n\n')
}

function normalizePositionReport(raw: unknown): PositionReport | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const rawText = typeof value.rawText === 'string' ? value.rawText.slice(0, 90000) : ''
  let chapters: PositionChapterDraft[]
  const rawChapters = Array.isArray(value.chapters) ? value.chapters.slice(0, 12) : []
  if (rawChapters.length > 0) {
    const byId = new Map<string, { content: string; origin: PositionChapterDraft['origin'] }>()
    for (const item of rawChapters) {
      if (!item || typeof item !== 'object') continue
      const record = item as Record<string, unknown>
      const id = typeof record.id === 'string'
        ? record.id
        : typeof record.key === 'string'
          ? record.key
          : ''
      if (!/^chapter-[1-6]$/.test(id)) continue
      const content = typeof record.content === 'string'
        ? record.content.slice(0, 30000)
        : typeof record.text === 'string'
          ? record.text.slice(0, 30000)
          : ''
      const origin = record.origin === 'manual' || record.origin === 'restored' ? record.origin : 'ai'
      byId.set(id, { content, origin })
    }
    chapters = CHAPTER_SPECS.map((spec) => {
      const id = chapterIdOf(spec.index)
      const found = byId.get(id)
      return {
        id,
        title: spec.title,
        content: found?.content ?? '',
        origin: found?.origin ?? 'ai',
      }
    })
  } else if (rawText.trim()) {
    chapters = parsePositionChapters(rawText)
  } else {
    return null
  }
  if (!chapters.some((chapter) => chapter.content.trim().length > 0)) return null
  const metaRaw = value.meta && typeof value.meta === 'object'
    ? (value.meta as Record<string, unknown>)
    : {}
  const generatedAt = typeof metaRaw.generatedAt === 'number' && Number.isFinite(metaRaw.generatedAt)
    ? metaRaw.generatedAt
    : Date.now()
  const meta: PositionResultMeta = {
    generatedAt,
    ...(typeof metaRaw.receiptId === 'string' && metaRaw.receiptId
      ? { receiptId: metaRaw.receiptId.slice(0, 200) }
      : {}),
    ...(typeof metaRaw.sessionId === 'string' && metaRaw.sessionId
      ? { sessionId: metaRaw.sessionId.slice(0, 200) }
      : {}),
    ...(typeof metaRaw.turn === 'number' && Number.isFinite(metaRaw.turn) ? { turn: metaRaw.turn } : {}),
    ...(typeof metaRaw.seq === 'number' && Number.isFinite(metaRaw.seq) ? { seq: metaRaw.seq } : {}),
    ...(metaRaw.mode === 'rewrite'
      ? { mode: 'rewrite' as const }
      : metaRaw.mode === 'generate'
        ? { mode: 'generate' as const }
        : {}),
  }
  return {
    chapters,
    rawText: rawText.trim() ? rawText : composePositionReportText(chapters),
    meta,
  }
}

function normalizeProductDraft(raw: unknown): ProductDraft | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const value = raw as Record<string, unknown>
  const text = (key: string, max: number): string =>
    typeof value[key] === 'string' ? (value[key] as string).slice(0, max) : ''
  const draftKey = text('draftKey', 160).trim()
  if (!draftKey) return null
  const rawSpecs = Array.isArray(value.specs) ? value.specs.slice(0, 30) : []
  const specs: ProductSpec[] = []
  for (const rawSpec of rawSpecs) {
    if (!rawSpec || typeof rawSpec !== 'object') continue
    const spec = rawSpec as Record<string, unknown>
    specs.push({
      id: typeof spec.id === 'string' && spec.id.trim()
        ? spec.id.trim().slice(0, 160)
        : `spec-${specs.length + 1}`,
      name: typeof spec.name === 'string' ? spec.name.slice(0, 200) : '',
      price: typeof spec.price === 'string' ? spec.price.slice(0, 200) : '',
    })
  }
  const answersRaw = value.answers && typeof value.answers === 'object'
    ? (value.answers as Record<string, unknown>)
    : {}
  const answerText = (key: ProductAnswerKey): string =>
    typeof answersRaw[key] === 'string' ? (answersRaw[key] as string).slice(0, 2000) : ''
  const materialIds: string[] = []
  if (Array.isArray(value.materialIds)) {
    for (const item of value.materialIds.slice(0, 100)) {
      if (typeof item !== 'string') continue
      const id = item.trim().slice(0, 160)
      if (id && !materialIds.includes(id)) materialIds.push(id)
    }
  }
  const refVersion = typeof value.refVersion === 'string' && value.refVersion
    ? value.refVersion.slice(0, 120)
    : undefined
  const refHint = typeof value.refHint === 'string' && value.refHint
    ? value.refHint.slice(0, 200)
    : undefined
  const report = normalizePositionReport(value.report)
  return {
    draftKey,
    refId: text('refId', 160),
    ...(refVersion !== undefined ? { refVersion } : {}),
    ...(refHint !== undefined ? { refHint } : {}),
    name: text('name', 80),
    type: text('type', 60),
    specs: specs.length > 0 ? specs : emptySpecs(),
    answers: {
      usage: answerText('usage'),
      current: answerText('current'),
      purchase: answerText('purchase'),
      delivery: answerText('delivery'),
    },
    personaRefId: text('personaRefId', 160),
    materialIds,
    goal: resolvePositionGoal(typeof value.goal === 'string' ? value.goal : undefined),
    platform: resolvePositionPlatform(typeof value.platform === 'string' ? value.platform : undefined),
    report,
  }
}

function normalizePositionSnapshot(raw: unknown): PositionSnapshot {
  const value = Array.isArray(raw)
    ? ({ drafts: raw } as Record<string, unknown>)
    : raw && typeof raw === 'object'
      ? (raw as Record<string, unknown>)
      : {}
  const rawDrafts = Array.isArray(value.drafts) ? value.drafts.slice(0, 100) : []
  const drafts: ProductDraft[] = []
  const seen = new Set<string>()
  for (const item of rawDrafts) {
    const draft = normalizeProductDraft(item)
    if (!draft || seen.has(draft.draftKey)) continue
    seen.add(draft.draftKey)
    drafts.push(draft)
  }
  const rawSelected = typeof value.selectedKey === 'string' ? value.selectedKey : null
  const selectedKey = rawSelected && drafts.some((draft) => draft.draftKey === rawSelected)
    ? rawSelected
    : (drafts[0]?.draftKey ?? null)
  let maxLocal = 0
  for (const draft of drafts) {
    const match = /^local:(\d+)$/.exec(draft.draftKey)
    if (match) maxLocal = Math.max(maxLocal, Number(match[1]))
  }
  const rawNext = Number(value.nextLocalId)
  const nextLocalId = Number.isFinite(rawNext) && rawNext > maxLocal
    ? Math.floor(rawNext)
    : Math.max(1, maxLocal + 1)
  const active = drafts.find((draft) => draft.draftKey === selectedKey) ?? null
  return {
    drafts,
    selectedKey,
    nextLocalId,
    resultMeta: active?.report?.meta ?? null,
  }
}

function positionTitleOf(snapshot: PositionSnapshot): string {
  const active = snapshot.drafts.find((draft) => draft.draftKey === snapshot.selectedKey) ?? snapshot.drafts[0]
  return active?.name.trim() || '产品定位草稿'
}

function positionSummaryOf(snapshot: PositionSnapshot): string {
  const active = snapshot.drafts.find((draft) => draft.draftKey === snapshot.selectedKey) ?? snapshot.drafts[0]
  const filled = active?.report
    ? active.report.chapters.filter((chapter) => chapter.content.trim()).length
    : 0
  return `${snapshot.drafts.length} 份产品草稿 · ${filled > 0 ? `含 ${filled}/6 章分析结果` : '尚无分析报告'}`
}

function buildPositionExecutionInput(
  draft: ProductDraft,
  context: StudioPageProps['context'],
  options: {
    readonly mode: 'generate' | 'rewrite'
    readonly goal: string
    readonly goalLabel: string
    readonly platformLabel: string
    readonly target?: { readonly id: string; readonly title: string; readonly content: string }
  },
): StudioExecutionInput {
  const personaRef = findRef(context?.personas, draft.personaRefId)
  const productRef = findRef(context?.products, draft.refId)
  const materials = (context?.materials ?? []).filter((ref) => draft.materialIds.includes(ref.id))
  const specText = draft.specs
    .filter((spec) => spec.name.trim() || spec.price.trim())
    .map((spec) => `${spec.name.trim() || '未命名规格'}：${spec.price.trim() || '未填写价格'}`)
    .join('；')
  const answersText = QUESTIONS
    .filter((question) => draft.answers[question.key].trim())
    .map((question) => `${question.title}：${draft.answers[question.key].trim()}`)
    .join('\n')
  const productText = [
    draft.name.trim(),
    draft.type.trim() ? `产品类型：${draft.type.trim()}` : '',
    specText ? `规格 / 价格：${specText}` : '',
    productRef ? `引用产品：${formatRef(productRef)}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  const personaText = personaRef ? formatRef(personaRef) : ''
  const params: Record<string, string> = {
    productName: draft.name.trim(),
    productType: draft.type.trim(),
    specs: specText,
    answers: answersText,
  }
  const form: StudioFormState = {
    topic: draft.name.trim() || '产品定位',
    productRefId: productRef?.id ?? '',
    productText,
    personaRefId: personaRef?.id ?? '',
    personaText,
    goal: options.goal,
    platform: options.platformLabel,
    params,
  }
  return {
    pageId: 'position',
    actionId: options.mode === 'rewrite' ? 'position:rewrite' : 'position:generate',
    methodId: 'product-positioning',
    mode: options.mode,
    form,
    product: productRef,
    persona: personaRef,
    ...(materials.length > 0 ? { materials } : {}),
    goal: options.goal,
    goalLabel: options.goalLabel,
    platform: options.platformLabel,
    params,
    projectId: context?.projectId ?? null,
    spaceId: context?.spaceId ?? null,
    ...(options.mode === 'rewrite' && options.target
      ? { targetItemId: options.target.id, targetText: options.target.content }
      : {}),
  }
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
                    {draft.refId
                      ? draft.report ? '引用 · 已有结果' : '引用 · 待分析'
                      : draft.report ? '本地 · 已有结果' : '本地 · 待分析'}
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
          {basicsOk ? '基本信息已齐，可开始分析或仅带到 AI 对话。' : '填完基本信息后即可开始分析或仅带到 AI 对话。'}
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

          <div
            className="pp-fieldRow"
            style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}
          >
            <div className="pp-field">
              <label className="pp-field__label" htmlFor={`${uid}-pp-goal`}>
                分析目标
              </label>
              <RestoredSelect
                id={`${uid}-pp-goal`}
                variant="field"
                ariaLabel="分析目标"
                value={draft.goal}
                options={[...POSITION_GOALS]}
                onChange={(value) => onUpdate({ goal: value })}
              />
            </div>
            <div className="pp-field">
              <label className="pp-field__label" htmlFor={`${uid}-pp-platform`}>
                目标平台
              </label>
              <RestoredSelect
                id={`${uid}-pp-platform`}
                variant="field"
                ariaLabel="目标平台"
                value={draft.platform}
                options={[...POSITION_PLATFORMS]}
                onChange={(value) => onUpdate({ platform: value })}
              />
            </div>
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
                  本页不读取本地文件、不解析 TXT / Markdown / Word；可在仅「带到 AI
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

function ProductReport({
  draft,
  context,
  report,
  canGenerate,
  generateLabel,
  generateTitle,
  generating,
  onGenerate,
  onRewriteChapter,
  onUpdateChapter,
  canHandoff,
  handoffLabel,
  handoffDisabled,
  onHandoff,
  onBackToInput,
}: {
  readonly draft: ProductDraft
  readonly context: StudioPageProps['context']
  readonly report: PositionReport | null
  readonly canGenerate: boolean
  readonly generateLabel: string
  readonly generateTitle: string
  readonly generating: boolean
  readonly onGenerate: () => void
  readonly onRewriteChapter: (chapterId: string) => void
  readonly onUpdateChapter: (chapterId: string, content: string) => void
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
  const chapterOf = (id: string): PositionChapterDraft | null =>
    report?.chapters.find((chapter) => chapter.id === id) ?? null
  const originTag = (origin: PositionChapterDraft['origin'] | undefined): string => {
    if (origin === 'manual') return '本人修改'
    if (origin === 'restored') return '历史恢复'
    return origin === 'ai' ? 'AI 结果' : '待生成'
  }
  const chapterTag = (chapter: PositionChapterDraft | null): string =>
    chapter && chapter.content.trim() ? originTag(chapter.origin) : '待生成'
  const detailData = chapterOf('chapter-6')
  const rewriteHint = canGenerate ? '只改写本章内容，其余章节保持不变' : generateTitle

  return (
    <div className="pp-report" data-restored-report={report ? 'filled' : 'empty'}>
      <header className="pp-report__header">
        <div className="pp-report__title-row">
          <div className="pp-report__title-wrap">
            <h2 className="pp-report__title">定位与优势分析报告</h2>
            <span className="pp-badge pp-badge--pending">{report ? '已有分析结果' : '待生成'}</span>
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
              className="pp-btn pp-btn--primary pp-btn--sm"
              disabled={!canGenerate || generating}
              onClick={onGenerate}
              title={generateTitle}
            >
              <IconSparkles size={14} />
              <span>{generateLabel}</span>
            </button>
          </div>
        </div>
        <p className="pp-report__summary">
          {report
            ? '报告内容来自当前页面官方会话的真实回填；每一章都可以直接编辑，改写只替换指定章节。'
            : '尚未生成报告：补齐资料后点击「分析并生成报告」，由当前空间官方会话生成并回填；也可仅把草稿带到 AI 对话。本页不伪造报告正文、分数、事实、合规结论或回执。'}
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
          {report
            ? `官方会话 ${report.meta.sessionId ? report.meta.sessionId : '未提供会话号'}${report.meta.mode === 'rewrite' ? ' · 局部改写结果' : ''}`
            : '当前空间草稿，尚未生成报告'}
        </p>
      </header>

      <div className={`pp-check ${report ? '' : 'pp-check--pending'}`.trim()} role="status">
        <span className="pp-check__icon" aria-hidden="true">
          <IconShield size={15} />
        </span>
        <span className="pp-check__text">
          {report
            ? '报告由当前页面官方会话回填；合规与事实核对未自动完成，请人工确认表达与数据。'
            : '营销表达合规检查将在报告生成后执行；当前没有可检查的生成内容，因此不显示「通过」结论。'}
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
          const chapterData = chapterOf(spec.key)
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
                report ? (
                  <div className="pp-chapter">
                    <BlockHeading
                      number={String(chapter.index).padStart(2, '0')}
                      title={chapter.title}
                      tag={chapterTag(chapterData)}
                    />
                    <label className="pp-field" htmlFor={`${uid}-editor-${chapter.index}`}>
                      <span className="pp-field__label">
                        第 {chapter.index} 章内容（可编辑）
                      </span>
                      <textarea
                        id={`${uid}-editor-${chapter.index}`}
                        className="pp-textarea"
                        rows={12}
                        value={chapterData?.content ?? ''}
                        placeholder="这一章尚未生成内容；可直接手写，或点击「改写本章」由 AI 补全。"
                        onChange={(event) => onUpdateChapter(spec.key, event.target.value)}
                      />
                    </label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                      <button
                        type="button"
                        className="pp-btn pp-btn--toolbar pp-btn--sm"
                        disabled={!canGenerate || generating || !(chapterData?.content ?? '').trim()}
                        title={rewriteHint}
                        onClick={() => onRewriteChapter(spec.key)}
                      >
                        <IconSparkles size={13} />
                        <span>改写本章</span>
                      </button>
                      <span className="pp-hint">
                        改写只替换本章内容，其余章节保持不变；保存结果以业务历史回执为准。
                      </span>
                    </div>
                    <details className="pp-disclose" style={{ marginTop: 10 }}>
                      <summary className="pp-disclose__summary">
                        <span className="pp-disclose__label">
                          <span>本章参考结构</span>
                        </span>
                        <IconChevronDown size={16} className="pp-disclose__chevron" />
                      </summary>
                      <div className="pp-disclose__body">
                        {chapter.blocks.map((block) => (
                          <p className="pp-hint" key={block}>· {block}</p>
                        ))}
                      </div>
                    </details>
                  </div>
                ) : (
                  <div className="pp-chapter">
                    {chapter.blocks.map((block, blockIndex) => (
                      <section className="pp-section pp-section--placeholder" key={block}>
                        <BlockHeading
                          number={`${String(chapter.index).padStart(2, '0')}.${blockIndex + 1}`}
                          title={block}
                          tag="待生成"
                        />
                        <p className="pp-empty-block">
                          结构占位：本栏目将由当前页面 AI 分析生成后回填；当前没有内容，不会显示虚构段落。
                        </p>
                      </section>
                    ))}
                  </div>
                )
              ) : (
                <p className="pp-empty-note">这一章没有可识别的内容。</p>
              )}
            </div>
          )
        })}
      </div>

      {detailChapter ? (
        <section className="pp-detail">
          {report ? (
            <>
              <BlockHeading
                number="06"
                title="定位分析详情"
                hint="竞争比较 / 其他方向 / 薄弱环节 / 验证计划"
                tag={chapterTag(detailData)}
              />
              <label className="pp-field" htmlFor={`${uid}-editor-6`}>
                <span className="pp-field__label">第六章内容（可编辑）</span>
                <textarea
                  id={`${uid}-editor-6`}
                  className="pp-textarea"
                  rows={10}
                  value={detailData?.content ?? ''}
                  placeholder="这一章尚未生成内容；可直接手写，或点击「改写本章」由 AI 补全。"
                  onChange={(event) => onUpdateChapter('chapter-6', event.target.value)}
                />
              </label>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
                <button
                  type="button"
                  className="pp-btn pp-btn--toolbar pp-btn--sm"
                  disabled={!canGenerate || generating || !(detailData?.content ?? '').trim()}
                  title={rewriteHint}
                  onClick={() => onRewriteChapter('chapter-6')}
                >
                  <IconSparkles size={13} />
                  <span>改写第六章</span>
                </button>
                <span className="pp-hint">只替换第六章，前五章保持不变。</span>
              </div>
            </>
          ) : (
            <>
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
                      <p>待在当前页面生成报告后展示。</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      ) : null}

      <div className="pp-report__foot">
        {canHandoff ? (
          <button
            type="button"
            className="pp-btn pp-btn--outline pp-btn--sm"
            disabled={handoffDisabled || generating}
            onClick={onHandoff}
            title="仅把当前产品资料草稿带入官方 AI 对话（不会自动发送）"
          >
            <span>{handoffLabel}</span>
          </button>
        ) : null}
        <span className="pp-report__footHint">
          {report
            ? 'AI 结果只有在业务历史保存成功后才算已保存；手改内容会随草稿暂存。'
            : '报告原文 Markdown 仅在真实生成并回填后展示；当前没有可查看的原文。'}
        </span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

export function RestoredPositionStudio(props: StudioPageProps) {
  const scopeKey = [
    props.context?.spaceId ?? '',
    props.context?.projectId ?? '',
    props.context?.projectName ?? '',
  ].join('::')
  return <PositionSession key={scopeKey} {...props} />
}

function PositionSession({ context, actions, injectStyle = true }: StudioPageProps) {
  useRestoredStyle('position', injectStyle === false ? '' : POSITION_PAGE_CSS)
  const uid = useId()

  const [state, setState] = useState<PositionState>(() => initPositionState(context))
  const [view, setView] = useState<'input' | 'report'>('input')
  const [errors, setErrors] = useState<FormErrors>({})
  const [alert, setAlert] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'done' | 'error' | 'cancelled'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)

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
  const adapterStatus = context?.execution?.status() ?? null
  const aiReady = adapterStatus?.state === 'ready'
  const aiReason = !context?.execution
    ? '当前宿主未提供 AI 执行入口，可先手写或仅把产品草稿带到 AI 对话。'
    : adapterStatus?.reason || '当前空间尚未配置可用模型。'
  const running = runState === 'running'

  const snapshot = useMemo<PositionSnapshot>(
    () => ({
      drafts: state.drafts,
      selectedKey: state.selectedKey,
      nextLocalId: state.nextLocalId,
      resultMeta: active?.report?.meta ?? null,
    }),
    [state, active],
  )
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef(snapshot)
  snapshotRef.current = snapshot

  const history = useStudioHistory<PositionSnapshot>(context, 'position')
  const historyRef = useRef(history)
  historyRef.current = history
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{
    json: string
    data: PositionSnapshot
    source?: StudioHistoryEntry<PositionSnapshot>['source']
  } | null>(null)

  const applySnapshot = useCallback((raw: unknown): PositionSnapshot => {
    const next = normalizePositionSnapshot(raw)
    setState({ drafts: next.drafts, selectedKey: next.selectedKey, nextLocalId: next.nextLocalId })
    setErrors({})
    setAlert('')
    setRunState('idle')
    setRunMessage('')
    setHandoffState('idle')
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applySnapshot(remote)
    } else if (remote) {
      // The user typed before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applySnapshot])

  const persistSnapshot = useCallback(
    async (
      json: string,
      data: PositionSnapshot,
      source?: StudioHistoryEntry<PositionSnapshot>['source'],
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
            'position:current',
            positionTitleOf(currentData),
            currentData,
            positionSummaryOf(currentData),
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
    },
    [],
  )

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      if (snapshotJson === lastSavedJsonRef.current) return
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      positionTitleOf(snapshot),
      snapshot,
      positionSummaryOf(snapshot),
      { kind: 'manual' },
    )
    notify(
      actions,
      saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。',
      saved ? 'ok' : 'error',
    )
  }, [snapshot, actions])

  const restoreEntry = (entry: StudioHistoryEntry<PositionSnapshot>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    const restored = applySnapshot(entry.data)
    setPageView('work')
    const restoredActive = restored.drafts.find((draft) => draft.draftKey === restored.selectedKey) ?? null
    setView(restoredActive?.report ? 'report' : 'input')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<PositionSnapshot>): Promise<void> => {
    const adopted = applySnapshot(entry.data)
    const ok = await historyRef.current.save(
      positionTitleOf(adopted),
      adopted,
      `${positionSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    const adoptedActive = adopted.drafts.find((draft) => draft.draftKey === adopted.selectedKey) ?? null
    setView(adoptedActive?.report ? 'report' : 'input')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<PositionSnapshot>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '产品定位 · 历史原会话')
    notify(
      actions,
      opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。',
      opened ? 'info' : 'error',
    )
  }

  const handleReference = async (entry: StudioHistoryEntry<PositionSnapshot>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizePositionSnapshot(entry.data)
    const oldActive = old.drafts.find((draft) => draft.draftKey === old.selectedKey) ?? old.drafts[0]
    const text = oldActive?.report
      ? oldActive.report.chapters
          .filter((chapter) => chapter.content.trim())
          .map((chapter) => `## ${chapter.title}\n\n${chapter.content.trim()}`)
          .join('\n\n')
          .trim()
      : ''
    if (!text) {
      notify(actions, '这条历史记录没有可引用的分析结果。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将分析结果放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制分析结果，请在官方输入框粘贴后由你发送。'
          : '未能引用分析结果，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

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
        goal: positionGoalOf(context),
        platform: positionPlatformOf(context),
        report: null,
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
    setHandoffState('idle')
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
      !window.confirm(`删除本地产品草稿「${label}」？只删除当前页面中的这份草稿，不会删除宿主产品或历史版本。`)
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

  function updateChapter(chapterId: string, content: string) {
    if (!active) return
    setState((prev) => ({
      ...prev,
      drafts: prev.drafts.map((draft) => {
        if (draft.draftKey !== prev.selectedKey || !draft.report) return draft
        const chapters = draft.report.chapters.map((chapter) =>
          chapter.id === chapterId ? { ...chapter, content, origin: 'manual' as const } : chapter,
        )
        return {
          ...draft,
          report: {
            ...draft.report,
            chapters,
            rawText: composePositionReportText(chapters),
          },
        }
      }),
    }))
    if (handoffState === 'done' || handoffState === 'error') setHandoffState('idle')
  }

  const handoffLabel = handoffState === 'sending' ? '正在带入…' : '仅带到 AI 对话'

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

  async function handleGenerate(mode: 'generate' | 'rewrite', chapterId?: string): Promise<void> {
    if (!active) return
    const adapter = context?.execution
    if (!adapter) {
      setAlert(aiReason)
      notify(actions, aiReason, 'warning')
      return
    }
    if (running) return
    const nextErrors = validateBasics(active)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) {
      setAlert(
        mode === 'rewrite'
          ? '还差必填信息：请先补齐产品基本信息，再改写章节。'
          : '还差必填信息：请补齐产品名称、类型与规格价格，再开始分析。',
      )
      setView('input')
      notify(actions, '还差必填信息：请补齐产品名称、类型与规格价格。', 'error')
      return
    }
    const targetChapter = mode === 'rewrite'
      ? active.report?.chapters.find((chapter) => chapter.id === chapterId) ?? null
      : null
    if (mode === 'rewrite' && (!targetChapter || !targetChapter.content.trim())) {
      setAlert('这一章还没有可改写的生成内容。')
      notify(actions, '这一章还没有可改写的生成内容。', 'warning')
      return
    }
    const currentStatus = adapter.status()
    if (currentStatus.state !== 'ready') {
      const reason = currentStatus.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(reason)
      setAlert(reason)
      notify(actions, reason, 'warning')
      return
    }
    setAlert('')
    const targetDraftKey = active.draftKey
    const goal = resolvePositionGoal(active.goal)
    const goalLabel = positionGoalLabelOf(goal)
    const platform = resolvePositionPlatform(active.platform)
    const platformLabel = positionPlatformLabelOf(platform)
    const input = buildPositionExecutionInput(active, context, {
      mode,
      goal,
      goalLabel,
      platformLabel,
      ...(targetChapter
        ? { target: { id: targetChapter.id, title: targetChapter.title, content: targetChapter.content } }
        : {}),
    })
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage(
      mode === 'rewrite'
        ? `正在改写「${targetChapter?.title ?? '本章'}」…`
        : '正在创建官方会话并分析产品定位…',
    )
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        return
      }
      const status = typeof outcome?.status === 'string' ? outcome.status : ''
      if (status === 'completed') {
        const sections = (outcome.items ?? []).map(item => item.text?.trim() ?? '')
        if (sections.length !== (targetChapter ? 1 : CHAPTER_SPECS.length) || sections.some(text => !text)) {
          setRunState('error')
          setRunMessage('官方会话已完成，但没有可回填的有效报告内容；现有结果未改变。')
          notify(actions, '没有可回填的有效报告内容，现有结果未改变。', 'error')
          return
        }
        const latest = snapshotRef.current
        if (snapshotJson !== JSON.stringify(latest)) throw Error('产品或报告已变化，未覆盖当前内容')
        const targetDraft = latest.drafts.find((draft) => draft.draftKey === targetDraftKey) ?? null
        if (!targetDraft) {
          setRunState('error')
          setRunMessage('目标产品草稿已不存在，结果未回填。')
          notify(actions, '目标产品草稿已不存在，结果未回填。', 'error')
          return
        }
        let nextChapters: PositionChapterDraft[]
        if (mode === 'rewrite' && targetChapter) {
          const existingChapters = targetDraft.report?.chapters ?? []
          if (existingChapters.length === 0) {
            setRunState('error')
            setRunMessage('目标产品的分析结果已不存在，未能改写章节。')
            notify(actions, '目标产品的分析结果已不存在，未能改写章节。', 'error')
            return
          }
          const replacement = sections[0]!
          nextChapters = existingChapters.map((chapter) =>
            chapter.id === targetChapter.id
              ? { ...chapter, content: replacement, origin: 'ai' as const }
              : chapter,
          )
        } else {
          nextChapters = CHAPTER_SPECS.map((spec, index) => ({
            id: chapterIdOf(spec.index), title: spec.title, content: sections[index]!, origin: 'ai',
          }))
        }
        const preview = targetChapter ? sections[0] : composePositionReportText(nextChapters)
        const target = targetChapter ? `「${targetChapter.title}」章节` : '六章定位报告'
        if (!window.confirm(`是否采用${target}？采用后将写入当前草稿。\n\n${preview}`)) {
          setRunState('cancelled')
          setRunMessage('未采用本次建议；原稿未改变，可在官方会话查看候选。')
          return
        }
        const meta: PositionResultMeta = {
          generatedAt: Date.now(),
          ...(outcome.receiptId ? { receiptId: outcome.receiptId } : {}),
          ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
          ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
          ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
          mode,
        }
        const nextReport: PositionReport = {
          chapters: nextChapters,
          rawText: composePositionReportText(nextChapters),
          meta,
        }
        const nextDrafts = latest.drafts.map((draft) =>
          draft.draftKey === targetDraftKey ? { ...draft, report: nextReport } : draft,
        )
        const nextSnapshot: PositionSnapshot = {
          drafts: nextDrafts,
          selectedKey: latest.selectedKey,
          nextLocalId: latest.nextLocalId,
          resultMeta: nextDrafts.find((draft) => draft.draftKey === latest.selectedKey)?.report?.meta ?? null,
        }
        setState({
          drafts: nextDrafts,
          selectedKey: latest.selectedKey,
          nextLocalId: latest.nextLocalId,
        })
        if (latest.selectedKey === targetDraftKey) setView('report')
        const source: StudioHistoryEntry<PositionSnapshot>['source'] = {
          kind: 'ai',
          ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
          ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
          ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
          ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
        }
        const title = positionTitleOf(nextSnapshot)
        const summary = positionSummaryOf(nextSnapshot)
        const draftOk = await historyRef.current.saveDraft(
          'position:current',
          title,
          nextSnapshot,
          summary,
          source,
        )
        if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextSnapshot)
        const saved = await historyRef.current.save(
          title,
          nextSnapshot,
          `${summary}${mode === 'rewrite' ? ` · 局部改写「${targetChapter?.title ?? ''}」` : ' · 官方 AI 分析'}`,
          source,
        )
        const actionNote = mode === 'rewrite'
          ? `已改写「${targetChapter?.title ?? '所选章节'}」，其余章节保持不变。`
          : '已解析并回填定位分析报告。'
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${actionNote}${savedNote}`)
        notify(actions, `${actionNote}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      if (status === 'failed' || status === 'rejected') {
        const message = outcome.error || outcome.message || '官方执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿与报告未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || outcome.message || '已取消本次执行，输入与现有草稿保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      const pendingMessage =
        outcome.message ||
        outcome.error ||
        (status === 'accepted'
          ? '任务已受理，等待官方会话处理；当前尚未回填结果。'
          : status === 'input-required'
            ? '官方会话需要你的确认或补充，请展开右侧栏处理；当前尚未回填结果。'
            : '官方执行尚未完成回填，请查看右侧会话；当前尚未回填结果。')
      setRunState('pending')
      setRunMessage(pendingMessage)
      notify(actions, pendingMessage, 'info')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿与报告未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const workPanelId = `${uid}-position-panel`
  const generateLabel = running
    ? '执行中…'
    : view === 'report'
      ? '重新分析报告'
      : '分析并生成报告'
  const generateTitle = aiReady
    ? '通过当前空间官方 AI 会话分析产品定位并回填报告'
    : aiReason
  const generateButton = active && view === 'input' ? (
    <RestoredTopbarButton
      variant="primary"
      className="pp-btn pp-btn--primary pp-btn--sm"
      disabled={!aiReady || running}
      onClick={() => void handleGenerate('generate')}
      aria-label="分析并生成定位报告"
      title={generateTitle}
    >
      <IconSparkles size={15} />
      <span>{generateLabel}</span>
    </RestoredTopbarButton>
  ) : null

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
                <span
                  className={`pp-view-tab__dot pp-view-tab__dot--${active?.report ? 'live' : 'pending'}`}
                  aria-hidden="true"
                />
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
            <RestoredTopbarStatus className="pp-save-status" title={aiReady ? '已连接官方 AI 执行' : aiReason}>
              {aiReady ? '已连接 AI 执行' : '未连接 AI 执行'}
            </RestoredTopbarStatus>
            <RestoredTopbarStatus className="pp-save-status">
              草稿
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
            <RestoredTopbarButton
              className="pp-btn pp-btn--toolbar pp-btn--sm"
              disabled={history.saving}
              onClick={() => void saveCurrentVersion()}
            >
              <span>{history.saving ? '正在保存…' : '保存版本'}</span>
            </RestoredTopbarButton>
            {generateButton}
            {canHandoff && active && view === 'input' ? (
              <RestoredTopbarButton
                className="pp-btn pp-btn--sm"
                disabled={handoffState === 'sending' || running}
                onClick={() => void handleHandoff()}
                title="仅把当前产品资料草稿带入官方 AI 对话（不会自动发送）"
              >
                <span>{handoffLabel}</span>
              </RestoredTopbarButton>
            ) : null}
            {running ? (
              <RestoredTopbarButton onClick={() => abortRef.current?.abort()}>
                取消执行
              </RestoredTopbarButton>
            ) : null}
          </>
        }
      />

      <RestoredBody defaultWidth={1120} minWidth={720}>
        {pageView === 'history' ? (
          <StudioHistoryView
            pageLabel="产品定位"
            entries={history.entries}
            status={history.status}
            error={history.error}
            saving={history.saving}
            conflict={history.conflict}
            onSaveCurrent={() => void saveCurrentVersion()}
            onRetry={() => void history.reload()}
            onRestore={restoreEntry}
            onAdopt={(entry) => void adoptEntry(entry)}
            onContinue={handleContinue}
            onReference={(entry) => void handleReference(entry)}
            onDelete={(id) => void handleDeleteEntry(id)}
            onClear={() => void handleClearHistory()}
          />
        ) : (
          <>
            {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
              <div className="pp-alert" role="alert">
                <IconAlert size={15} />
                <span>
                  草稿保存状态：{history.conflict
                    ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。'
                    : history.error}
                </span>
              </div>
            ) : null}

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

            <small data-studio-binding="position">定位：{studioBinding('position:generate')} · 章节改写：{studioBinding('position:rewrite')}</small>
            {!aiReady ? (
              <div className="pp-alert" role="note" data-position-adapter-reason="">
                <IconShield size={15} />
                <span>{aiReason}</span>
              </div>
            ) : null}

            {runState !== 'idle' && runMessage ? (
              <div
                className="pp-alert"
                role={runState === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                data-position-run-state={runState}
              >
                <IconSparkles size={15} />
                <span>{runMessage}</span>
                {!running ? (
                  <button
                    type="button"
                    className="pp-btn pp-btn--outline pp-btn--sm"
                    onClick={() => {
                      setRunState('idle')
                      setRunMessage('')
                    }}
                  >
                    知道了
                  </button>
                ) : null}
              </div>
            ) : null}

            <div
              id={workPanelId}
              role="tabpanel"
              aria-labelledby={view === 'input' ? `${uid}-tab-input` : `${uid}-tab-report`}
              className="pp-page"
              data-position-view={view}
              data-restored-page="position"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              <div className="pp-main">
                {!active ? (
                  <div className="pp-empty">
                    <div className="pp-empty__mark" aria-hidden="true">
                      <IconFile size={22} />
                    </div>
                    <h2>从一个产品开始</h2>
                    <p>
                      填写产品名称、类型、规格和价格，关联人设后可由当前空间 AI 分析定位与优势；也可仅把草稿带到 AI 对话。
                    </p>
                    <button type="button" className="pp-btn pp-btn--primary pp-btn--sm" onClick={createProduct}>
                      <IconPlus size={14} />
                      <span>新建产品</span>
                    </button>
                    <button
                      type="button"
                      className="pp-btn pp-btn--outline pp-btn--sm"
                      disabled
                      title="新建并填写产品资料后即可开始分析或仅带到 AI 对话"
                    >
                      {aiReady ? '填写产品后可由 AI 分析定位' : '填写产品后可带到 AI 对话'}
                    </button>
                    {context?.materials && context.materials.length > 0 ? (
                      <p className="pp-empty__hint">
                        当前空间提供 {context.materials.length} 项可引用资料，新建产品后可在「产品资料」中按需引用或取消。
                      </p>
                    ) : null}
                  </div>
                ) : view === 'report' ? (
                  <ProductReport
                    draft={active}
                    context={context}
                    report={active.report}
                    canGenerate={aiReady && !running}
                    generateLabel={generateLabel}
                    generateTitle={generateTitle}
                    generating={running}
                    onGenerate={() => void handleGenerate('generate')}
                    onRewriteChapter={(chapterId) => void handleGenerate('rewrite', chapterId)}
                    onUpdateChapter={updateChapter}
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
          </>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}

export default RestoredPositionStudio
