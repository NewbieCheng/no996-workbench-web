/**
 * 朋友圈运营 · 快捷创作（直连官方 AI 文本执行 + 空间业务存储）。
 *
 * 布局收敛为「顶部发圈想法主输入 + 下方当天文案与本地发布安排」。
 * 主按钮调用现有 `moments:day` 生成当天文案；整周计划、重排、跨周与日历
 * 收进次级「周计划 / 排期」入口。排期仍使用统一数据表格，顶栏与底部继续
 * 复用共享页面壳和官方悬浮输入框安全区。
 * 业务逻辑不变：用户可手写排期与文案；主按钮通过 `context.execution.submit`
 * 直接执行官方文本任务，只有 completed 且有有效文本时才会回填页面；其余状态
 * 如实显示。`handoffDraft` 只作为显式的次级「仅带到 AI 对话」入口保留。
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import restoredCss from './shared/restored.css'
import momentsCss from './moments.css'
import { submitStudioAction } from '../studio-action.ts'
import { copyTextToClipboard } from '../clipboard.ts'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarBind,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import { getStudioMethodConfig } from '../presets.ts'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import {
  StudioActionBar,
  StudioCloseButton,
  StudioDataTable,
  StudioFormField,
  StudioSection,
} from './shared/studio-ui.tsx'
import type { StudioContext, StudioExecutionInput, StudioPageProps, StudioReference } from '../types.ts'

/* ---------- 本地日期与周范围工具（纯函数，SSR 安全） ---------- */

interface WeekRange {
  readonly weekStart: string
  readonly weekEnd: string
  readonly dates: readonly string[]
}

function toDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year ?? 1970, (month ?? 1) - 1, day ?? 1)
}

function startOfWeek(date: Date): Date {
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  result.setDate(result.getDate() + diff)
  return result
}

function weekRange(anchor: Date | string): WeekRange {
  const base = typeof anchor === 'string' ? parseDateKey(anchor) : anchor
  const monday = startOfWeek(base)
  const dates: string[] = []
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)
    dates.push(toDateKey(day))
  }
  return { weekStart: dates[0] ?? '', weekEnd: dates[6] ?? '', dates }
}

function shiftWeek(weekStart: string, deltaWeeks: number): WeekRange {
  const base = parseDateKey(weekStart)
  return weekRange(new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaWeeks * 7))
}

function formatWeekLabel(weekStart: string, weekEnd: string): string {
  const [sy, sm, sd] = weekStart.split('-').map(Number)
  const [ey, em, ed] = weekEnd.split('-').map(Number)
  if (sy === ey) return `${sm}月${sd}日 - ${em}月${ed}日`
  return `${sy}年${sm}月${sd}日 - ${ey}年${em}月${ed}日`
}

function formatDayLabel(dateKey: string): string {
  const [, month, day] = dateKey.split('-')
  return `${month}-${day}`
}

const WEEKDAY_FULL = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const
const WEEKDAY_ORDER = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'] as const

function weekdayName(dateKey: string): string {
  return WEEKDAY_FULL[parseDateKey(dateKey).getDay()] ?? ''
}

function weekdayShort(dateKey: string): string {
  return weekdayName(dateKey).replace(/^周/, '')
}

function monthMatrix(year: number, month: number): Array<{ date: Date; inMonth: boolean }> {
  const first = new Date(year, month, 1)
  const start = startOfWeek(first)
  const cells: Array<{ date: Date; inMonth: boolean }> = []
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    cells.push({ date: d, inMonth: d.getMonth() === month })
  }
  return cells
}

/* ---------- 本地草稿模型 ---------- */

const DAILY_DIRECTIONS = ['专业价值', '用户互动', '业务证明', '真人生活'] as const
const THEME_DIRECTIONS = [
  '场景 / 问题激活',
  '产品 / 价值认知',
  '证据与场景验证',
  '适配判断与行动准备',
] as const

function directionOptions(mode: 'daily' | 'theme'): string[] {
  return mode === 'theme' ? [...THEME_DIRECTIONS] : [...DAILY_DIRECTIONS]
}

/* 输入建议与示例只用于启发本次输入；点击「套用示例」才会写入输入框。 */
const MOMENTS_IDEA_TIPS = [
  '今天做了什么？有什么新感受？写一个具体的小细节。',
  '最近有人问了你什么问题？写下一个可以马上用的小方法。',
  '今天工作里有什么小发现？写一句自己的观察，再补一个例子。',
] as const

const MOMENTS_IDEA_EXAMPLES = [
  '今天把一件重复的小事整理成了固定步骤，省下几分钟，也少了一点手忙脚乱。',
  '朋友问我怎么坚持记录，我的办法是先只写三行：发生了什么、怎么想的、下次怎么做。',
  '今天试了一件新小事，结果比预想顺利。先记下来，回头看看哪一步起了作用。',
] as const

interface PlanItem {
  readonly id: string
  readonly date: string
  readonly publishOrder: number
  readonly contentDirection: string
  readonly topic: string
  readonly captureSuggestion: string
  readonly origin?: 'manual' | 'ai'
}

interface CopyItem {
  readonly id: string
  readonly date: string
  readonly publishOrder: number
  readonly topic: string
  readonly body: string
  readonly origin?: 'manual' | 'ai'
}

interface WeekConfigState {
  readonly mode: 'daily' | 'theme'
  readonly productRefId: string
  readonly activityName: string
  readonly personaRefId: string
  readonly goal: string
  readonly splitByDay: boolean
  readonly perWeek: number
  readonly perDay: readonly number[]
  readonly businessPurpose: string
  readonly coreTasks: string
}

type MomentsView = 'plan' | 'day'

interface MomentsDraft {
  readonly anchorWeekStart: string
  readonly activeDate: string
  readonly config: WeekConfigState
  readonly planItems: readonly PlanItem[]
  readonly copyItems: readonly CopyItem[]
  readonly confirmed: boolean
  readonly revision: string
}

type MomentsRunState = 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'
type MomentsRunMode = 'generate' | 'rewrite' | 'day'

function validRefId(refs: readonly StudioReference[] | undefined, candidate: string | undefined): string {
  if (!candidate || !Array.isArray(refs)) return ''
  return refs.some((ref) => ref.id === candidate) ? candidate : ''
}

function scopeKeyOf(context: StudioContext | undefined): string {
  return [context?.spaceId ?? '', context?.projectId ?? '', context?.projectName ?? ''].join('::')
}

/* ---------- 草稿规范化 ---------- */

function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = parseDateKey(value)
  return !Number.isNaN(parsed.getTime()) && toDateKey(parsed) === value
}

function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function normalizeMomentsConfig(
  raw: unknown,
  method: ReturnType<typeof getStudioMethodConfig>,
): WeekConfigState {
  const value = raw && typeof raw === 'object' ? (raw as Partial<WeekConfigState>) : {}
  const rawPerDay = Array.isArray(value.perDay) ? value.perDay : []
  const perDay = Array.from({ length: 7 }, (_, index) => {
    const number = Number(rawPerDay[index])
    return Number.isFinite(number) ? Math.max(0, Math.min(4, Math.round(number))) : 1
  })
  const rawPerWeek = Number(value.perWeek)
  const requestedGoal = typeof value.goal === 'string' ? value.goal : ''
  return {
    mode: value.mode === 'theme' ? 'theme' : 'daily',
    productRefId: cleanText(value.productRefId, 160),
    activityName: cleanText(value.activityName, 80),
    personaRefId: cleanText(value.personaRefId, 160),
    goal: method.goals.some((option) => option.value === requestedGoal) ? requestedGoal : method.defaultGoal,
    splitByDay: Boolean(value.splitByDay),
    perWeek: Number.isFinite(rawPerWeek) ? Math.max(1, Math.min(28, Math.round(rawPerWeek))) : 7,
    perDay,
    businessPurpose: cleanText(value.businessPurpose, 2000),
    coreTasks: cleanText(value.coreTasks, 2000),
  }
}

function normalizeMomentsDraft(
  raw: unknown,
  products: readonly StudioReference[],
  personas: readonly StudioReference[],
  method: ReturnType<typeof getStudioMethodConfig>,
): MomentsDraft {
  const value = raw && typeof raw === 'object' ? (raw as Partial<MomentsDraft>) : {}
  const fallbackWeek = weekRange(new Date())
  const anchorWeekStart = isValidDateKey(value.anchorWeekStart)
    ? weekRange(value.anchorWeekStart).weekStart
    : fallbackWeek.weekStart
  const range = weekRange(anchorWeekStart)
  const activeDate = isValidDateKey(value.activeDate) && weekRange(value.activeDate).weekStart === anchorWeekStart
    ? value.activeDate
    : range.dates[0] ?? ''
  const baseConfig = normalizeMomentsConfig(value.config, method)
  const config: WeekConfigState = {
    ...baseConfig,
    productRefId: validRefId(products, baseConfig.productRefId),
    personaRefId: validRefId(personas, baseConfig.personaRefId),
  }

  const seenPlan = new Set<string>()
  const planItems: PlanItem[] = []
  const rawPlans = Array.isArray(value.planItems) ? value.planItems : []
  for (const item of rawPlans.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Partial<PlanItem>
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 160) : ''
    const topic = typeof record.topic === 'string' ? record.topic.trim().slice(0, 200) : ''
    if (!id || !topic || seenPlan.has(id)) continue
    seenPlan.add(id)
    const rawOrder = Number(record.publishOrder)
    const direction =
      typeof record.contentDirection === 'string' && record.contentDirection.trim()
        ? record.contentDirection.trim().slice(0, 80)
        : (directionOptions(config.mode)[0] ?? '')
    planItems.push({
      id,
      date: isValidDateKey(record.date) ? record.date : activeDate,
      publishOrder: Number.isFinite(rawOrder) ? Math.max(1, Math.min(999, Math.round(rawOrder))) : planItems.length + 1,
      contentDirection: direction,
      topic,
      captureSuggestion: typeof record.captureSuggestion === 'string' ? record.captureSuggestion.trim().slice(0, 200) : '',
      origin: record.origin === 'ai' ? 'ai' : 'manual',
    })
  }

  const seenCopy = new Set<string>()
  const copyItems: CopyItem[] = []
  const rawCopies = Array.isArray(value.copyItems) ? value.copyItems : []
  for (const item of rawCopies.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Partial<CopyItem>
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 160) : ''
    const body = typeof record.body === 'string' ? record.body.trim().slice(0, 5000) : ''
    if (!id || !body || seenCopy.has(id)) continue
    seenCopy.add(id)
    const rawOrder = Number(record.publishOrder)
    copyItems.push({
      id,
      date: isValidDateKey(record.date) ? record.date : activeDate,
      publishOrder: Number.isFinite(rawOrder) ? Math.max(1, Math.min(999, Math.round(rawOrder))) : copyItems.length + 1,
      topic: typeof record.topic === 'string' && record.topic.trim() ? record.topic.trim().slice(0, 120) : '未命名选题',
      body,
      origin: record.origin === 'ai' ? 'ai' : 'manual',
    })
  }

  return {
    anchorWeekStart,
    activeDate,
    config,
    planItems,
    copyItems,
    confirmed: Boolean(value.confirmed),
    revision: cleanText(value.revision, 2000),
  }
}

function momentsTitleOf(data: MomentsDraft): string {
  const purpose = data.config.businessPurpose.trim()
  if (purpose) return `朋友圈运营 · ${purpose.slice(0, 40)}`
  const activity = data.config.activityName.trim()
  if (activity) return `朋友圈运营 · ${activity.slice(0, 40)}`
  const range = weekRange(data.anchorWeekStart)
  return `${formatWeekLabel(range.weekStart, range.weekEnd)} · 朋友圈运营`
}

function momentsSummaryOf(data: MomentsDraft): string {
  const range = weekRange(data.anchorWeekStart)
  const plans = data.planItems.filter((item) => range.dates.includes(item.date)).length
  const copies = data.copyItems.filter((item) => range.dates.includes(item.date)).length
  return `${plans} 条排期 · ${copies} 条文案`
}

interface ParsedPlanDraft {
  readonly date: string
  readonly contentDirection: string
  readonly topic: string
  readonly captureSuggestion: string
}

interface ParsedCopyDraft {
  readonly date: string
  readonly topic: string
  readonly body: string
}

/* ---------- 小组件 ---------- */

function ProgressRing({ value, max, label }: { readonly value: number; readonly max: number; readonly label: string }) {
  const radius = 10
  const circumference = 2 * Math.PI * radius
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0
  return (
    <svg className="mm-ring" viewBox="0 0 28 28" role="img" aria-label={label}>
      <circle className="mm-ring__track" cx="14" cy="14" r={radius} />
      <circle
        className="mm-ring__fill"
        cx="14"
        cy="14"
        r={radius}
        strokeDasharray={`${(circumference * ratio).toFixed(2)} ${circumference.toFixed(2)}`}
      />
    </svg>
  )
}

interface WeekCalendarPanelProps {
  readonly activeDate: string
  readonly anchorWeekStart: string
  readonly datesWithItems: ReadonlySet<string>
  readonly todayKey: string
  readonly onPickDate: (dateKey: string) => void
  readonly onClose: () => void
}

function WeekCalendarPanel({
  activeDate,
  anchorWeekStart,
  datesWithItems,
  todayKey,
  onPickDate,
  onClose,
}: WeekCalendarPanelProps) {
  const initial = parseDateKey(activeDate || anchorWeekStart)
  const [viewYear, setViewYear] = useState(() => initial.getFullYear())
  const [viewMonth, setViewMonth] = useState(() => initial.getMonth())
  const cells = useMemo(() => monthMatrix(viewYear, viewMonth), [viewYear, viewMonth])

  const shiftMonth = (delta: number): void => {
    const next = new Date(viewYear, viewMonth + delta, 1)
    setViewYear(next.getFullYear())
    setViewMonth(next.getMonth())
  }

  return (
    <div className="mm-calPanel" role="group" aria-label="选择日期">
      <div className="mm-calPanel__head">
        <button type="button" className="mm-iconBtn" aria-label="上个月" onClick={() => shiftMonth(-1)}>
          <ChevronLeft size={15} aria-hidden="true" />
        </button>
        <span className="mm-calPanel__title">
          {viewYear}年{viewMonth + 1}月
        </span>
        <button type="button" className="mm-iconBtn" aria-label="下个月" onClick={() => shiftMonth(1)}>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
        <StudioCloseButton className="mm-calPanel__close" label="关闭日历" onClick={onClose} />
      </div>
      <div className="mm-calPanel__weekdays" aria-hidden="true">
        {['一', '二', '三', '四', '五', '六', '日'].map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
      <div className="mm-calPanel__grid">
        {cells.map(({ date, inMonth }) => {
          const key = toDateKey(date)
          const inAnchorWeek = weekRange(key).weekStart === anchorWeekStart
          const selected = key === activeDate
          const hasItems = datesWithItems.has(key)
          const isToday = key === todayKey
          const className = [
            'mm-calPanel__cell',
            !inMonth ? 'is-muted' : '',
            inAnchorWeek ? 'is-week' : '',
            selected ? 'is-selected' : '',
            isToday ? 'is-today' : '',
            hasItems ? 'is-has' : '',
          ]
            .filter(Boolean)
            .join(' ')
          return (
            <button
              key={key}
              type="button"
              className={className}
              aria-label={`${date.getMonth() + 1}月${date.getDate()}日${hasItems ? '，有本地排期' : ''}`}
              aria-pressed={selected}
              onClick={() => onPickDate(key)}
            >
              <span className="mm-calPanel__day">{date.getDate()}</span>
              <span className="mm-calPanel__mark" aria-hidden="true">
                {hasItems ? <span className="mm-calPanel__dot" /> : null}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

interface PlanItemFormProps {
  readonly mode: 'daily' | 'theme'
  readonly initial?: PlanItem
  readonly submitLabel: string
  readonly onSubmit: (data: { contentDirection: string; topic: string; captureSuggestion: string }) => void
  readonly onCancel?: () => void
}

function PlanItemForm({ mode, initial, submitLabel, onSubmit, onCancel }: PlanItemFormProps) {
  const uid = useId()
  const baseOptions = directionOptions(mode)
  const options =
    initial?.contentDirection && !baseOptions.includes(initial.contentDirection)
      ? [...baseOptions, initial.contentDirection]
      : baseOptions
  const directionSelectOptions = options.map((option) => ({ value: option, label: option }))
  const [direction, setDirection] = useState(() => initial?.contentDirection ?? baseOptions[0] ?? '')
  const [topic, setTopic] = useState(() => initial?.topic ?? '')
  const [capture, setCapture] = useState(() => initial?.captureSuggestion ?? '')

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const trimmedTopic = topic.trim()
    if (!trimmedTopic) return
    onSubmit({
      contentDirection: direction.trim() || options[0] || '',
      topic: trimmedTopic,
      captureSuggestion: capture.trim(),
    })
  }

  return (
    <form className="mm-form" onSubmit={handleSubmit}>
      <div className="mm-form__row">
        <StudioFormField label="内容方向">
          <RestoredSelect
            id={`${uid}-direction`}
            ariaLabel="内容方向"
            variant="field"
            value={direction}
            options={directionSelectOptions}
            onChange={(value) => setDirection(value)}
          />
        </StudioFormField>
        <StudioFormField label="选题">
          <input
            id={`${uid}-topic`}
            className="mm-input"
            type="text"
            aria-label="选题"
            value={topic}
            maxLength={120}
            placeholder="例如：下午三点的一杯新茶"
            onChange={(event) => setTopic(event.target.value)}
          />
        </StudioFormField>
      </div>
      <StudioFormField label="拍摄建议（可选）">
        <input
          id={`${uid}-capture`}
          className="mm-input"
          type="text"
          aria-label="拍摄建议（可选）"
          value={capture}
          maxLength={120}
          placeholder="例如：窗边自然光，拍茶杯与手写便签"
          onChange={(event) => setCapture(event.target.value)}
        />
      </StudioFormField>
      <StudioActionBar className="mm-form__actions">
        {onCancel ? (
          <button type="button" className="mm-btn mm-btn--ghost" onClick={onCancel}>
            取消
          </button>
        ) : null}
        <button type="submit" className="mm-btn mm-btn--soft" disabled={!topic.trim()}>
          {initial ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
          {submitLabel}
        </button>
      </StudioActionBar>
    </form>
  )
}

interface ContentCardProps {
  readonly item: CopyItem
  readonly onSave: (id: string, patch: { topic: string; body: string }) => void
  readonly onRemove: (id: string) => void
  readonly onCopy: (item: CopyItem) => void
}

function ContentCard({ item, onSave, onRemove, onCopy }: ContentCardProps) {
  const uid = useId()
  const [editing, setEditing] = useState(false)
  const [topic, setTopic] = useState(item.topic)
  const [body, setBody] = useState(item.body)

  const startEdit = (): void => {
    setTopic(item.topic)
    setBody(item.body)
    setEditing(true)
  }

  const save = (): void => {
    const trimmedBody = body.trim()
    if (!trimmedBody) return
    onSave(item.id, { topic: topic.trim() || item.topic, body: trimmedBody })
    setEditing(false)
  }

  return (
    <article className="mm-contentCard" data-copy-item={item.id}>
      <header className="mm-contentCard__head">
        <span className="mm-contentCard__order">
          {String(item.publishOrder).padStart(2, '0')} · {editing ? topic || item.topic : item.topic}
        </span>
        <span className="mm-demoChip">{item.origin === 'ai' ? 'AI 回填' : '本地手写'}</span>
      </header>
      {editing ? (
        <div className="mm-form">
          <StudioFormField label="选题 / 主题">
            <input
              id={`${uid}-edit-topic`}
              className="mm-input"
              type="text"
              aria-label="选题 / 主题"
              value={topic}
              maxLength={120}
              onChange={(event) => setTopic(event.target.value)}
            />
          </StudioFormField>
          <StudioFormField label="朋友圈正文">
            <textarea
              id={`${uid}-edit-body`}
              className="mm-textarea"
              aria-label="朋友圈正文"
              rows={5}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </StudioFormField>
          <StudioActionBar className="mm-form__actions">
            <button type="button" className="mm-btn mm-btn--ghost" onClick={() => setEditing(false)}>
              取消
            </button>
            <button type="button" className="mm-btn mm-btn--soft" disabled={!body.trim()} onClick={save}>
              <Check size={13} aria-hidden="true" />
              保存修改
            </button>
          </StudioActionBar>
        </div>
      ) : (
        <p className="mm-contentCard__body">{item.body}</p>
      )}
      {!editing ? (
        <StudioActionBar className="mm-contentCard__foot">
          <span className="mm-contentCard__current">
            {item.origin === 'ai' ? 'AI 回填文本' : '手写草稿'} · 顺序 {String(item.publishOrder).padStart(2, '0')}
          </span>
          <div className="mm-contentCard__actions">
            <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" onClick={() => onCopy(item)}>
              <Copy size={12} aria-hidden="true" />
              复制
            </button>
            <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" onClick={startEdit}>
              <Pencil size={12} aria-hidden="true" />
              编辑
            </button>
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--ghost mm-btn--danger"
              onClick={() => onRemove(item.id)}
            >
              <Trash2 size={12} aria-hidden="true" />
              删除
            </button>
          </div>
        </StudioActionBar>
      ) : null}
    </article>
  )
}

/* ---------- 页面入口 ---------- */

export function RestoredMomentsStudio(props: StudioPageProps) {
  const scopeKey = scopeKeyOf(props.context)
  return <MomentsSession key={scopeKey} {...props} />
}

function MomentsSession({ context, actions, injectStyle = true }: StudioPageProps) {
  useRestoredStyle('moments', injectStyle ? `${restoredCss}\n${momentsCss}` : '')

  const method = getStudioMethodConfig('moments')
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const prefillParams = prefill?.params ?? {}
  const uid = useId()

  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  useStudioDeliveryHistoryFocus('moments', () => setPageView('history'))
  const history = useStudioHistory<MomentsDraft>(context, 'moments')
  const [anchorWeekStart, setAnchorWeekStart] = useState(() => weekRange(new Date()).weekStart)
  const [activeDate, setActiveDate] = useState(() => weekRange(new Date()).dates[0] ?? '')
  const range = useMemo(() => weekRange(anchorWeekStart), [anchorWeekStart])
  const weekDatesSet = useMemo(() => new Set(range.dates), [range.dates])

  const [view, setView] = useState<MomentsView>('day')
  const [profileOpen, setProfileOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showAllCopies, setShowAllCopies] = useState(false)
  const [ideaTipIndex, setIdeaTipIndex] = useState(0)
  const [calOpen, setCalOpen] = useState(false)
  const [todayKey, setTodayKey] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [runState, setRunState] = useState<MomentsRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)

  const [config, setConfig] = useState<WeekConfigState>(() => {
    const requestedGoal = prefill?.goal
    const goal = method.goals.some((option) => option.value === requestedGoal)
      ? (requestedGoal as string)
      : method.defaultGoal
    return {
      mode: prefillParams.mode === 'theme' ? 'theme' : 'daily',
      productRefId:
        validRefId(products, prefill?.productRefId) || validRefId(products, context?.defaultProductId ?? undefined),
      activityName: '',
      personaRefId:
        validRefId(personas, prefill?.personaRefId) || validRefId(personas, context?.defaultPersonaId ?? undefined),
      goal,
      splitByDay: false,
      perWeek: 7,
      perDay: [1, 1, 1, 1, 1, 1, 1],
      businessPurpose: typeof prefill?.topic === 'string' ? prefill.topic : '',
      coreTasks: typeof prefillParams.constraints === 'string' ? prefillParams.constraints : '',
    }
  })

  const [planItems, setPlanItems] = useState<PlanItem[]>([])
  const [copyItems, setCopyItems] = useState<CopyItem[]>([])
  const [confirmed, setConfirmed] = useState(false)
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null)
  const [addPlanOpen, setAddPlanOpen] = useState(false)
  const [revision, setRevision] = useState('')
  const [copyTopic, setCopyTopic] = useState('')
  const [copyBody, setCopyBody] = useState('')

  const planSeq = useRef(0)
  const copySeq = useRef(0)
  const ideaInputRef = useRef<HTMLTextAreaElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: MomentsDraft } | null>(null)
  historyRef.current = history

  useEffect(() => {
    setTodayKey(toDateKey(new Date()))
  }, [])

  useEffect(() => {
    setShowAllCopies(false)
  }, [activeDate])

  useEffect(() => {
    if (!calOpen) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [calOpen])

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === config.productRefId) ?? null,
    [config.productRefId, products],
  )
  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === config.personaRefId) ?? null,
    [config.personaRefId, personas],
  )
  const goalLabel = method.goals.find((option) => option.value === config.goal)?.label ?? method.goals[0]?.label ?? ''
  const productOptions = [
    { value: '', label: '不引用产品' },
    ...products.map((product) => ({
      value: product.id,
      label: `${product.label}${product.version ? `（${product.version}）` : ''}`,
    })),
  ]
  const personaOptions = [
    { value: '', label: '不引用人设' },
    ...personas.map((persona) => ({
      value: persona.id,
      label: `${persona.label}${persona.version ? `（${persona.version}）` : ''}`,
    })),
  ]
  const modeLabel = config.mode === 'theme' ? '主题推广周' : '日常经营周'
  const publishLabel = config.splitByDay
    ? `按天发布（周一至周日每天条数：${config.perDay.join(' / ')}）`
    : `每周 ${config.perWeek} 条`

  const weekPlanItems = useMemo(
    () =>
      planItems
        .filter((item) => weekDatesSet.has(item.date))
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date) || a.publishOrder - b.publishOrder),
    [planItems, weekDatesSet],
  )
  const weekCopyItems = useMemo(
    () =>
      copyItems
        .filter((item) => weekDatesSet.has(item.date))
        .slice()
        .sort((a, b) => a.date.localeCompare(b.date) || a.publishOrder - b.publishOrder),
    [copyItems, weekDatesSet],
  )

  const focusPlanItems = useMemo(
    () =>
      planItems
        .filter((item) => item.date === activeDate)
        .slice()
        .sort((a, b) => a.publishOrder - b.publishOrder),
    [activeDate, planItems],
  )
  const focusCopyItems = useMemo(
    () =>
      copyItems
        .filter((item) => item.date === activeDate)
        .slice()
        .sort((a, b) => a.publishOrder - b.publishOrder),
    [activeDate, copyItems],
  )

  const scheduledDays = useMemo(
    () => range.dates.filter((date) => planItems.some((item) => item.date === date)).length,
    [planItems, range.dates],
  )
  const datesWithItems = useMemo(
    () => new Set(planItems.map((item) => item.date)),
    [planItems],
  )

  const activeIndex = Math.max(0, range.dates.indexOf(activeDate))
  const focusStatus =
    focusPlanItems.length === 0 && focusCopyItems.length === 0
      ? '未安排'
      : focusCopyItems.length === 0
        ? '本地排期 · 待写文案'
        : '已写文案'

  const hasDraftContent = Boolean(
    config.businessPurpose.trim() ||
      config.coreTasks.trim() ||
      config.activityName.trim() ||
      selectedProduct ||
      selectedPersona ||
      weekPlanItems.length > 0 ||
      weekCopyItems.length > 0,
  )

  const baseDraftText = useMemo(() => {
    if (!hasDraftContent) return ''
    const lines: string[] = ['朋友圈运营 · 本地草稿', `规划周期：${formatWeekLabel(range.weekStart, range.weekEnd)}`]
    lines.push(`规划模式：${modeLabel}`)
    if (selectedProduct) {
      lines.push(
        `关联产品：${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`,
      )
    }
    if (selectedPersona) {
      lines.push(
        `关联人设：${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`,
      )
    }
    if (config.activityName.trim()) lines.push(`活动 / 主题：${config.activityName.trim()}`)
    lines.push(`发圈目标：${goalLabel}`)
    lines.push(`发布节奏：${publishLabel}`)
    if (config.businessPurpose.trim()) lines.push(`经营目标：${config.businessPurpose.trim()}`)
    if (config.coreTasks.trim()) lines.push(`核心任务：${config.coreTasks.trim()}`)
    if (weekPlanItems.length > 0) {
      lines.push('', '本周排期：')
      for (const item of weekPlanItems) {
        lines.push(
          `- ${weekdayName(item.date)} ${formatDayLabel(item.date)} · 发布顺序 ${String(item.publishOrder).padStart(2, '0')} · ${item.contentDirection}：${item.topic}${item.captureSuggestion ? `（拍摄建议：${item.captureSuggestion}）` : ''}`,
        )
      }
    }
    if (weekCopyItems.length > 0) {
      lines.push('', '当天文案草稿：')
      for (const item of weekCopyItems) {
        lines.push(`- ${weekdayName(item.date)} ${formatDayLabel(item.date)} · ${item.topic}：${item.body}`)
      }
    }
    return lines.join('\n')
  }, [
    config.activityName,
    config.businessPurpose,
    config.coreTasks,
    goalLabel,
    hasDraftContent,
    modeLabel,
    publishLabel,
    range.weekEnd,
    range.weekStart,
    selectedPersona,
    selectedProduct,
    weekCopyItems,
    weekPlanItems,
  ])

  const handoffAvailable = Boolean(actions?.bringToConversation)
  const canHandoffBase = handoffAvailable && Boolean(baseDraftText.trim())

  const handoffMessage = !handoffAvailable
    ? 'AI 对话暂不可用。'
    : handoffState === 'sending'
      ? '正在打开官方 AI 对话并带入草稿…'
      : handoffState === 'done'
        ? '已带入 AI 对话；请在官方对话中确认发送。'
        : handoffState === 'error'
          ? '未能带入 AI 对话，本地草稿已保留，可稍后重试。'
          : null

  /* ---------- 草稿持久化（空间业务存储，1 秒防抖自动保存） ---------- */

  const snapshot = useMemo<MomentsDraft>(() => ({
    anchorWeekStart,
    activeDate,
    config,
    planItems,
    copyItems,
    confirmed,
    revision,
  }), [anchorWeekStart, activeDate, config, planItems, copyItems, confirmed, revision])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const runSnapshot = JSON.stringify([snapshotJson, copyTopic, copyBody, editingPlanId, addPlanOpen, view])
  const latestRunSnapshot = useRef(runSnapshot)
  latestRunSnapshot.current = runSnapshot
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback((raw: unknown): MomentsDraft => {
    const next = normalizeMomentsDraft(raw, products, personas, method)
    setAnchorWeekStart(next.anchorWeekStart)
    setActiveDate(next.activeDate)
    setConfig(next.config)
    setPlanItems(next.planItems.map((item) => ({ ...item })))
    setCopyItems(next.copyItems.map((item) => ({ ...item })))
    setConfirmed(next.confirmed)
    setRevision(next.revision)
    setEditingPlanId(null)
    setAddPlanOpen(false)
    let maxPlan = 0
    for (const item of next.planItems) {
      const match = /^local-plan-(\d+)$/.exec(item.id)
      if (match) maxPlan = Math.max(maxPlan, Number(match[1]))
    }
    planSeq.current = Math.max(planSeq.current, maxPlan)
    let maxCopy = 0
    for (const item of next.copyItems) {
      const match = /^local-copy-(\d+)$/.exec(item.id)
      if (match) maxCopy = Math.max(maxCopy, Number(match[1]))
    }
    copySeq.current = Math.max(copySeq.current, maxCopy)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [method, personas, products])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // 用户在存储读取完成前已开始编辑：保留当前输入，交由冲突规则处理后续写入。
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: MomentsDraft,
    source?: StudioHistoryEntry<MomentsDraft>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'moments:current',
          momentsTitleOf(currentData),
          currentData,
          momentsSummaryOf(currentData),
          source,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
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

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      momentsTitleOf(snapshot),
      snapshot,
      momentsSummaryOf(snapshot),
      { kind: 'manual' },
    )
    if (saved) {
      notify(
        actions,
        context?.studioStorage ? '已保存到当前空间的业务存储。' : '当前预览未连接业务存储，记录仅保留在本次会话内存中。',
        context?.studioStorage ? 'ok' : 'warning',
      )
    } else {
      notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    }
  }, [actions, context?.studioStorage, snapshot])

  const restoreEntry = (entry: StudioHistoryEntry<MomentsDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<MomentsDraft>): Promise<void> => {
    const adopted = normalizeMomentsDraft(entry.data, products, personas, method)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      momentsTitleOf(adopted),
      adopted,
      `${momentsSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<MomentsDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '朋友圈运营 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<MomentsDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeMomentsDraft(entry.data, products, personas, method)
    const oldRange = weekRange(old.anchorWeekStart)
    const selectedCopy = old.copyItems.find((item) => oldRange.dates.includes(item.date) && item.body.trim())
    const selectedPlan = old.planItems.find((item) => oldRange.dates.includes(item.date))
    const text =
      selectedCopy?.body.trim() ||
      (selectedPlan
        ? `${weekdayName(selectedPlan.date)} ${formatDayLabel(selectedPlan.date)} · ${selectedPlan.contentDirection}：${selectedPlan.topic}`
        : old.config.businessPurpose.trim() || old.config.activityName.trim())
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选内容，请在官方输入框粘贴后由你发送。'
          : '未能引用所选内容，可恢复版本后手动复制。',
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

  /* ---------- 官方 AI 直接执行（仅文本，回填排期/文案） ---------- */

  const handleRun = async (runMode: MomentsRunMode): Promise<void> => {
    if (runState === 'running' || abortRef.current) return
    if (runMode !== 'day' && config.splitByDay && config.perDay.every(n => n === 0)) {
      notify(actions, '请至少安排一天的发布数量。', 'warning')
      return
    }
    if (editingPlanId || addPlanOpen) {
      notify(actions, '请先保存或取消正在编辑的排期。', 'warning')
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写或仅带到对话。', 'warning')
      return
    }
    if (runMode === 'rewrite') {
      if (!revision.trim()) {
        notify(actions, '请先填写调整意见。', 'warning')
        return
      }
      if (!weekPlanItems.length && !weekCopyItems.length) {
        notify(actions, '请先添加本周排期或文案，再按意见重排。', 'warning')
        return
      }
    } else if (runMode === 'day') {
      if (
        !config.businessPurpose.trim() &&
        !config.coreTasks.trim() &&
        !config.activityName.trim() &&
        focusPlanItems.length === 0 &&
        !copyTopic.trim()
      ) {
        notify(actions, '请先填写经营目标/核心任务，或添加当天排期。', 'warning')
        return
      }
    } else if (
      !config.businessPurpose.trim() &&
      !config.coreTasks.trim() &&
      !config.activityName.trim() &&
      !selectedProduct &&
      !selectedPersona &&
      weekPlanItems.length === 0 &&
      weekCopyItems.length === 0
    ) {
      notify(actions, '请先填写经营目标、核心任务或活动主题。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage(
      runMode === 'rewrite'
        ? '正在按意见重排本周计划（仅文本）…'
        : runMode === 'day'
          ? '正在生成当天文案（仅文本）…'
          : '正在生成周计划与文案（仅文本）…',
    )
    const topic =
      runMode === 'day'
        ? copyTopic.trim() ||
          focusPlanItems[0]?.topic ||
          config.businessPurpose.trim() ||
          config.activityName.trim() ||
          config.coreTasks.trim()
        : config.businessPurpose.trim() || config.activityName.trim() || config.coreTasks.trim() ||
          weekPlanItems[0]?.topic || weekCopyItems[0]?.topic || selectedProduct?.label || selectedPersona?.label || ''
    const params: Record<string, string> = {
      mode: config.mode,
      activityName: config.activityName.trim(),
      businessPurpose: config.businessPurpose.trim(),
      coreTasks: config.coreTasks.trim(),
      splitByDay: config.splitByDay ? 'true' : 'false',
      perWeek: String(config.perWeek),
      perDay: config.perDay.join('/'),
      weekStart: range.weekStart,
      weekEnd: range.weekEnd,
      ...(runMode === 'day'
        ? {
            date: activeDate,
            dayPlan: JSON.stringify(focusPlanItems.map(({ topic, contentDirection, captureSuggestion }) => ({ topic, contentDirection, captureSuggestion }))),
            copyTopic: copyTopic.trim(),
          }
        : {}),
      ...(runMode === 'rewrite' ? { revision: revision.trim() } : {}),
    }
    const form = {
      topic,
      productRefId: selectedProduct?.id ?? '',
      productText: selectedProduct
        ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`
        : '',
      personaRefId: selectedPersona?.id ?? '',
      personaText: selectedPersona
        ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`
        : '',
      goal: goalLabel,
      platform: '朋友圈',
      params,
    }
    const input: StudioExecutionInput & {actionId: string} = {
      pageId: 'moments',
      actionId: `moments:${runMode}`,
      methodId: method.methodId,
      mode: runMode === 'rewrite' ? 'rewrite' : 'generate',
      form,
      product: selectedProduct ?? null,
      persona: selectedPersona ?? null,
      goal: config.goal,
      goalLabel,
      platform: '朋友圈',
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      ...(runMode === 'rewrite'
        ? { targetItemId: `moments:week:${range.weekStart}`, targetText: JSON.stringify({ plans: weekPlanItems, copies: weekCopyItems }) }
        : {}),
    }
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted || outcome.status === 'cancelled') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行。', 'info')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        setRunState('pending')
        const pendingMessage = outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。'
        setRunMessage(pendingMessage)
        notify(actions, pendingMessage, 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const failure = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${failure}。现有草稿未改变。`)
        notify(actions, `执行失败：${failure}`, 'error')
        return
      }
      if (latestRunSnapshot.current !== runSnapshot) throw Error('生成期间页面已变化，请在官方会话查看候选')
      if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整朋友圈候选')
      const posts = outcome.items.map(item => JSON.parse(item.text ?? ''))
      const parsed: { plans: ParsedPlanDraft[]; copies: ParsedCopyDraft[] } = {
        plans: runMode === 'day' ? [] : posts, copies: posts,
      }
      const now = Date.now()
      // A day action appends one copy and never modifies the calendar. A week action
      // only supersedes AI candidates for this week, never manually edited material.
      const keep = (item: PlanItem | CopyItem) => runMode === 'day' || item.origin !== 'ai' || !weekDatesSet.has(item.date)
      const keptPlans = planItems.filter(keep)
      const keptCopies = copyItems.filter(keep)
      if (keptPlans.length + parsed.plans.length > 500 || keptCopies.length + parsed.copies.length > 500) {
        throw Error('本地排期或文案将超过 500 条，请先整理草稿')
      }
      if ((runMode === 'rewrite' || keptPlans.length < planItems.length || keptCopies.length < copyItems.length) &&
          !window.confirm(`采用本周 ${posts.length} 条候选？仅替换本周 AI 排期和文案，保留手写与已编辑内容。\n${parsed.plans.map(p => `${p.date} ${p.topic}`).join('\n')}`)) {
        setRunState('done')
        setRunMessage('未采用新排期，原稿已保留。可在官方会话查看候选。')
        return
      }
      const planOrderMap = new Map<string, number>()
      for (const item of keptPlans) {
        planOrderMap.set(item.date, Math.max(planOrderMap.get(item.date) ?? 0, item.publishOrder))
      }
      const nextPlans: PlanItem[] = [...keptPlans]
      parsed.plans.forEach((draft, index) => {
        const order = (planOrderMap.get(draft.date) ?? 0) + 1
        planOrderMap.set(draft.date, order)
        nextPlans.push({
          id: `ai-plan-${now}-${index}`,
          date: draft.date,
          publishOrder: order,
          contentDirection: draft.contentDirection,
          topic: draft.topic,
          captureSuggestion: draft.captureSuggestion,
          origin: 'ai',
        })
      })
      const copyOrderMap = new Map<string, number>()
      for (const item of keptCopies) {
        copyOrderMap.set(item.date, Math.max(copyOrderMap.get(item.date) ?? 0, item.publishOrder))
      }
      const nextCopies: CopyItem[] = [...keptCopies]
      parsed.copies.forEach((draft, index) => {
        const order = (copyOrderMap.get(draft.date) ?? 0) + 1
        copyOrderMap.set(draft.date, order)
        nextCopies.push({
          id: `ai-copy-${now}-${index}`,
          date: draft.date,
          publishOrder: order,
          topic: draft.topic,
          body: draft.body,
          origin: 'ai',
        })
      })
      const nextSnapshot: MomentsDraft = { ...snapshot, planItems: nextPlans, copyItems: nextCopies, confirmed: false }
      setPlanItems(nextPlans)
      setCopyItems(nextCopies)
      setConfirmed(false)
      const source: StudioHistoryEntry<MomentsDraft>['source'] = {
        kind: 'ai',
        ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      }
      const modeNote = runMode === 'rewrite' ? '按意见重排' : runMode === 'day' ? '当天文案' : '周计划文本'
      const draftOk = await historyRef.current.saveDraft(
        'moments:current',
        momentsTitleOf(nextSnapshot),
        nextSnapshot,
        `${momentsSummaryOf(nextSnapshot)} · ${modeNote}`,
        source,
      )
      if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextSnapshot)
      const saved = await historyRef.current.save(
        momentsTitleOf(nextSnapshot),
        nextSnapshot,
        `${momentsSummaryOf(nextSnapshot)} · ${modeNote}`,
        source,
      )
      const parts: string[] = []
      if (parsed.plans.length > 0) parts.push(`${parsed.plans.length} 条排期`)
      if (parsed.copies.length > 0) parts.push(`${parsed.copies.length} 条文案`)
      const countNote = `已回填 ${parts.join('、')}。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${countNote}${savedNote}`)
      notify(actions, `${countNote}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  /* ---------- 周切换与日期选择 ---------- */

  const shiftAnchorWeek = (delta: number): void => {
    const next = shiftWeek(range.weekStart, delta)
    setAnchorWeekStart(next.weekStart)
    setActiveDate(next.dates[0] ?? activeDate)
    setCalOpen(false)
    setEditingPlanId(null)
    setAddPlanOpen(false)
  }

  const pickCalendarDate = (dateKey: string): void => {
    const next = weekRange(dateKey)
    setAnchorWeekStart(next.weekStart)
    setActiveDate(dateKey)
    setCalOpen(false)
    setEditingPlanId(null)
    setAddPlanOpen(false)
  }

  const selectDate = (dateKey: string): void => {
    if (!weekDatesSet.has(dateKey)) return
    setActiveDate(dateKey)
    setEditingPlanId(null)
    setAddPlanOpen(false)
  }

  const stepActiveDate = (delta: number): void => {
    const next = range.dates[(activeIndex + delta + range.dates.length) % range.dates.length]
    if (next) selectDate(next)
  }

  const handleDayKeys = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    let nextIndex = activeIndex
    if (event.key === 'ArrowLeft') nextIndex = (activeIndex - 1 + range.dates.length) % range.dates.length
    else if (event.key === 'ArrowRight') nextIndex = (activeIndex + 1) % range.dates.length
    else if (event.key === 'Home') nextIndex = 0
    else nextIndex = range.dates.length - 1
    const nextDate = range.dates[nextIndex]
    if (!nextDate) return
    setActiveDate(nextDate)
    setEditingPlanId(null)
    setAddPlanOpen(false)
    const button = event.currentTarget.querySelector<HTMLButtonElement>(`[data-mm-day="${nextDate}"]`)
    button?.focus()
  }

  /* ---------- 本地排期与文案操作 ---------- */

  const nextPlanOrder = (date: string): number =>
    planItems.filter((item) => item.date === date).reduce((max, item) => Math.max(max, item.publishOrder), 0) + 1

  const nextCopyOrder = (date: string): number =>
    copyItems.filter((item) => item.date === date).reduce((max, item) => Math.max(max, item.publishOrder), 0) + 1

  const addPlanItem = (
    date: string,
    data: { contentDirection: string; topic: string; captureSuggestion: string },
  ): void => {
    planSeq.current += 1
    const item: PlanItem = {
      id: `local-plan-${planSeq.current}`,
      date,
      publishOrder: nextPlanOrder(date),
      contentDirection: data.contentDirection,
      topic: data.topic,
      captureSuggestion: data.captureSuggestion,
      origin: 'manual',
    }
    setPlanItems((previous) => [...previous, item])
    setConfirmed(false)
    setAddPlanOpen(false)
    setHandoffState('idle')
    notify(actions, '已添加本地排期。', 'ok')
  }

  const updatePlanItem = (
    id: string,
    data: { contentDirection: string; topic: string; captureSuggestion: string },
  ): void => {
    setPlanItems((previous) => previous.map((item) => (item.id === id ? { ...item, ...data, origin: 'manual' } : item)))
    setEditingPlanId(null)
    setConfirmed(false)
    setHandoffState('idle')
    notify(actions, '已更新本地排期。', 'ok')
  }

  const removePlanItem = (id: string): void => {
    setPlanItems((previous) => previous.filter((item) => item.id !== id))
    if (editingPlanId === id) setEditingPlanId(null)
    setConfirmed(false)
    setHandoffState('idle')
    notify(actions, '已删除本地排期。', 'info')
  }

  const confirmLocalPlan = (): void => {
    if (confirmed) return
    setConfirmed(true)
    notify(actions, '已确认本地排期（仅当前页面计划，不会自动发布或创建定时任务）。', 'ok')
  }

  const clearIdeaInput = (): void => {
    if (runState === 'running') {
      notify(actions, '正在生成中，请先取消本次执行再清空输入。', 'warning')
      return
    }
    setConfig((current) => ({ ...current, businessPurpose: '' }))
    setHandoffState('idle')
    notify(actions, '已清空本次输入；本地草稿、排期和设置保留。', 'info')
    ideaInputRef.current?.focus()
  }

  const applyIdeaExample = (): void => {
    if (runState === 'running') {
      notify(actions, '正在生成中，请先取消本次执行再替换输入。', 'warning')
      return
    }
    const example = MOMENTS_IDEA_EXAMPLES[ideaTipIndex] ?? MOMENTS_IDEA_EXAMPLES[0]
    if (!example) return
    const current = config.businessPurpose.trim()
    if (
      current &&
      current !== example &&
      typeof window !== 'undefined' &&
      !window.confirm('套用示例会替换当前输入框里的内容；本地草稿、排期和设置不会改变。继续吗？')
    ) {
      return
    }
    setConfig((currentConfig) => ({ ...currentConfig, businessPurpose: example }))
    setHandoffState('idle')
    ideaInputRef.current?.focus()
  }

  const addCopyItem = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const body = copyBody.trim()
    if (!body) {
      notify(actions, '请先写下一条朋友圈正文草稿。', 'warning')
      return
    }
    copySeq.current += 1
    const item: CopyItem = {
      id: `local-copy-${copySeq.current}`,
      date: activeDate,
      publishOrder: nextCopyOrder(activeDate),
      topic: copyTopic.trim() || focusPlanItems[0]?.topic || '未命名选题',
      body,
      origin: 'manual',
    }
    setCopyItems((previous) => [...previous, item])
    setCopyTopic('')
    setCopyBody('')
    setHandoffState('idle')
    notify(actions, '已添加本地文案草稿。', 'ok')
  }

  const saveCopyItem = (id: string, patch: { topic: string; body: string }): void => {
    setCopyItems((previous) => previous.map((item) => (item.id === id ? { ...item, ...patch, origin: 'manual' } : item)))
    setHandoffState('idle')
    notify(actions, '已更新本地文案草稿。', 'ok')
  }

  const removeCopyItem = (id: string): void => {
    setCopyItems((previous) => previous.filter((item) => item.id !== id))
    setHandoffState('idle')
    notify(actions, '已删除本地文案草稿。', 'info')
  }

  const copyContent = async (item: CopyItem): Promise<void> => {
    const result = await copyTextToClipboard(item.body.trim())
    if (!result.ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    notify(actions, `已复制：${item.topic}`, 'ok')
  }

  /* ---------- 带入 AI 对话 ---------- */

  const handleHandoff = async (mode: 'generate' | 'rewrite', revisionText?: string): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending') return
    const trimmedRevision = revisionText?.trim() ?? ''
    let draftText = baseDraftText.trim()
    if (mode === 'rewrite') {
      if (!trimmedRevision) return
      draftText = draftText
        ? `${draftText}\n\n调整意见：${trimmedRevision}`
        : `请按以下意见调整本周朋友圈计划：${trimmedRevision}`
    }
    if (!draftText) return
    setHandoffState('sending')
    const ok = await handoffDraft(actions, {
      pageId: 'moments',
      methodId: 'moments',
      title: `${formatWeekLabel(range.weekStart, range.weekEnd)} · 朋友圈运营`,
      draftText,
      context,
      items: [
        ...weekPlanItems.map((item) => ({
          id: item.id,
          text: `${weekdayName(item.date)} ${formatDayLabel(item.date)} · ${item.contentDirection}：${item.topic}`,
        })),
        ...weekCopyItems.map((item) => ({ id: item.id, text: item.body })),
      ],
      selectedItemIds: [],
      targetItemId: null,
      mode,
    })
    if (ok) {
      setHandoffState('done')
      notify(actions, '仅已将朋友圈草稿带到 AI 对话，请在官方对话中确认是否发送。', 'ok')
    } else {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；本地草稿已保留。', 'error')
    }
  }

  const headActions = (
    <>
      <RestoredTopbarBind
        className="mm-headPill"
        active={Boolean(selectedPersona)}
        title={selectedPersona?.hint ?? undefined}
      >
        {selectedPersona ? `已选用人设：${selectedPersona.label}` : '未选用人设'}
      </RestoredTopbarBind>
      <RestoredTopbarStatus className="mm-headPill mm-headPill--draft">
        {history.status === 'ready' ? '草稿自动保存' : history.status === 'error' ? '草稿存储异常' : '本地草稿'}
      </RestoredTopbarStatus>
    </>
  )

  const studioReady = context?.execution?.status().state === 'ready'
  const canRunGenerate = Boolean(
    config.businessPurpose.trim() ||
      config.coreTasks.trim() ||
      config.activityName.trim() ||
      selectedProduct ||
      selectedPersona ||
      weekPlanItems.length > 0 ||
      weekCopyItems.length > 0,
  )
  const canRunDay = Boolean(
    config.businessPurpose.trim() ||
      config.coreTasks.trim() ||
      config.activityName.trim() ||
      focusPlanItems.length > 0 ||
      copyTopic.trim(),
  )
  const executionReason = context?.execution?.status().reason ?? ''
  const heroHint = !studioReady
    ? `AI 执行未就绪：${executionReason || '当前宿主未提供 AI 执行入口'}。可先手写本地草稿，或仅把草稿带到 AI 对话。`
    : !canRunDay
      ? '还差一点输入：在上方填写发圈想法/经营目标，或到「周计划 / 排期」添加当天排期，或在下方填写选题。'
      : ''

  const handoffStatus = () => handoffMessage && (
    <p
      className={`mm-handoffMsg${handoffState === 'error' ? ' is-error' : handoffState === 'done' ? ' is-ok' : ''}`}
      role="status"
      aria-live="polite"
    >
      {handoffMessage}
    </p>
  )

  const runStatus = () => runState !== 'idle' && runMessage ? (
    <p
      className={`mm-handoffMsg${runState === 'error' ? ' is-error' : runState === 'done' ? ' is-ok' : ''}`}
      role={runState === 'error' ? 'alert' : 'status'}
      aria-live="polite"
      data-moments-run-state={runState}
    >
      {runMessage}
    </p>
  ) : null

  const runActions = (
    idleLabel: string,
    disabled: boolean,
    runMode: MomentsRunMode,
    handoffDisabled: boolean,
    hint?: string,
    options?: { readonly primary?: boolean; readonly handoff?: boolean; readonly cancel?: boolean },
  ) => {
    const busy = runState === 'running'
    const directTitle = !studioReady
      ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
      : disabled
        ? hint
        : '直接执行官方 AI 文本任务并回填本页'
    const isPrimary = options?.primary !== false
    const showHandoff = options?.handoff !== false
    const showCancel = options?.cancel !== false
    return (
      <div className="mm-runGroup">
        <button
          type="button"
          className={`mm-btn ${isPrimary ? 'mm-btn--primary' : 'mm-btn--soft'}`}
          {...(isPrimary ? { 'data-moments-primary': '' } : {})}
          data-moments-run-state={runState}
          disabled={!studioReady || busy || disabled}
          aria-busy={busy || undefined}
          title={directTitle}
          onClick={() => void handleRun(runMode)}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>{busy ? '正在生成文本…' : idleLabel}</span>
        </button>
        {busy && showCancel ? (
          <button type="button" className="mm-btn mm-btn--ghost" onClick={() => abortRef.current?.abort()}>
            取消执行
          </button>
        ) : null}
        {showHandoff ? (
          <button
            type="button"
            className="mm-btn mm-btn--ghost"
            data-moments-handoff=""
            data-handoff-state={handoffAvailable ? handoffState : 'unavailable'}
            disabled={!handoffAvailable || handoffDisabled || handoffState === 'sending' || busy}
            title={!handoffAvailable ? '宿主未提供 AI 对话交接能力' : '仅把当前草稿带到官方 AI 对话，不自动发送'}
            onClick={() => void handleHandoff(runMode === 'rewrite' ? 'rewrite' : 'generate', runMode === 'rewrite' ? revision : undefined)}
          >
            {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
          </button>
        ) : null}
      </div>
    )
  }
  const planColumns = [
    {
      key: 'date',
      label: '日期',
      width: '104px',
      render: (item: PlanItem) => (
        <span className="mm-tableDate">
          <strong>{weekdayName(item.date)}</strong>
          <span>{formatDayLabel(item.date)}</span>
        </span>
      ),
    },
    {
      key: 'order',
      label: '顺序',
      width: '64px',
      align: 'center' as const,
      render: (item: PlanItem) => <span className="mm-orderTag">{String(item.publishOrder).padStart(2, '0')}</span>,
    },
    {
      key: 'direction',
      label: '内容方向',
      width: '112px',
      render: (item: PlanItem) => <span className="mm-dirTag">{item.contentDirection}</span>,
    },
    {
      key: 'topic',
      label: '选题',
      render: (item: PlanItem) => <span className="mm-topicText">{item.topic}</span>,
    },
    {
      key: 'capture',
      label: '拍摄建议',
      render: (item: PlanItem) => <span className="mm-captureText">{item.captureSuggestion || '—'}</span>,
    },
  ]

  const renderComposer = () => (
    <section className="mm-hero" aria-labelledby={`${uid}-composerTitle`}>
      <header className="mm-hero__head">
        <div className="mm-hero__heading">
          <h2 id={`${uid}-composerTitle`} className="mm-hero__title">
            今天想发点什么？
          </h2>
          <p className="mm-leftDesc">
            写下今天的经历、一个观点，或直接粘贴一段素材；AI 只生成文案草稿，不会自动发布。
          </p>
        </div>
        <span className="mm-badge">本地草稿 · 手动发布</span>
      </header>

      <div className="mm-hero__grid">
        <div className="mm-hero__input">
          <StudioFormField
            label="发圈想法 / 经营目标"
            hint="这段话会写入当天的经营目标，随「生成朋友圈文案」提交给 AI；也可以只作为带到 AI 对话的草稿。"
          >
            <textarea
              ref={ideaInputRef}
              id={`${uid}-purpose`}
              className="mm-textarea mm-hero__textarea"
              aria-label="今天想发点什么？（经营目标 / 发圈想法）"
              data-moments-idea-input=""
              rows={5}
              maxLength={2000}
              value={config.businessPurpose}
              placeholder="写下今天的经历、一个观点，或直接粘贴一段素材；例如：让老客知道新品到店，并愿意周末来体验。"
              onChange={(event) => {
                setConfig((current) => ({ ...current, businessPurpose: event.target.value }))
                setHandoffState('idle')
              }}
            />
          </StudioFormField>
          <div className="mm-hero__meta">
            <span className="mm-fieldHint">{config.businessPurpose.length} / 2000</span>
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--ghost"
              data-moments-idea-clear=""
              disabled={!config.businessPurpose || runState === 'running'}
              title="只清空上方本次输入，不清除本地草稿、排期和设置"
              onClick={clearIdeaInput}
            >
              <Trash2 size={12} aria-hidden="true" />
              清空本次输入
            </button>
          </div>
        </div>

        <aside className="mm-ideaSide" aria-label="输入建议">
          <div className="mm-ideaSide__head">
            <Sparkles size={14} aria-hidden="true" />
            <span>输入建议</span>
          </div>
          <p className="mm-ideaSide__tip">{MOMENTS_IDEA_TIPS[ideaTipIndex]}</p>
          <p className="mm-ideaSide__example">
            <span>示例：</span>
            {MOMENTS_IDEA_EXAMPLES[ideaTipIndex]}
          </p>
          <div className="mm-ideaSide__actions">
            <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" onClick={applyIdeaExample}>
              套用示例
            </button>
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--ghost"
              onClick={() => setIdeaTipIndex((index) => (index + 1) % MOMENTS_IDEA_TIPS.length)}
            >
              换一个
            </button>
          </div>
        </aside>
      </div>

      <div className="mm-hero__actions">
        {runActions(
          '生成朋友圈文案',
          !canRunDay,
          'day',
          !canHandoffBase,
          '请先填写发圈想法/经营目标，或添加当天排期/选题',
        )}
      </div>

      <div className="mm-statusRegion">
        {heroHint ? (
          <p className="mm-fieldHint mm-condHint" role="status" aria-live="polite">
            {heroHint}
          </p>
        ) : null}
        {runStatus()}
        {handoffStatus()}
      </div>
    </section>
  )

  const renderContextBar = () => (
    <>
      <div className="mm-contextBar">
        <div className="mm-contextSummary">
          <span className="mm-contextSummary__label">人设与产品 · 当前创作上下文</span>
          <p className="mm-contextSummary__text">
            人设：{selectedPersona?.label ?? '未选用'} · 产品：{selectedProduct?.label ?? '未选用'} · 发圈目标：
            {goalLabel} · 核心任务 / 可用素材：{config.coreTasks.trim() ? '已填写' : '未填写'}
          </p>
        </div>
        <button
          type="button"
          className="mm-btn mm-btn--sm"
          aria-expanded={profileOpen}
          aria-controls={`${uid}-profile`}
          onClick={() => setProfileOpen((open) => !open)}
        >
          {profileOpen ? '收起人设与产品' : '调整人设与产品'}
        </button>
      </div>

      {profileOpen ? (
        <div id={`${uid}-profile`} className="mm-profilePanel">
        <div className="mm-grid2">
          <StudioFormField label="人设">
            <RestoredSelect
              id={`${uid}-persona`}
              ariaLabel="关联人设"
              variant="field"
              value={config.personaRefId}
              options={personaOptions}
              onChange={(value) => {
                setConfig((current) => ({ ...current, personaRefId: value }))
                setHandoffState('idle')
              }}
            />
          </StudioFormField>
          <StudioFormField label="产品">
            <RestoredSelect
              id={`${uid}-product`}
              ariaLabel="关联产品"
              variant="field"
              value={config.productRefId}
              options={productOptions}
              onChange={(value) => {
                setConfig((current) => ({ ...current, productRefId: value }))
                setHandoffState('idle')
              }}
            />
          </StudioFormField>
        </div>
        <div className="mm-grid2">
          <StudioFormField label="发圈目标">
            <RestoredSelect
              id={`${uid}-goal`}
              ariaLabel="发圈目标"
              variant="field"
              value={config.goal}
              options={method.goals}
              onChange={(value) => {
                setConfig((current) => ({ ...current, goal: value }))
                setHandoffState('idle')
              }}
            />
          </StudioFormField>
          <StudioFormField label="活动 / 主题名称">
            <input
              id={`${uid}-activity`}
              className="mm-input"
              type="text"
              aria-label="活动 / 主题名称"
              value={config.activityName}
              maxLength={80}
              placeholder="例如：新品到店体验周"
              onChange={(event) => {
                setConfig((current) => ({ ...current, activityName: event.target.value }))
                setHandoffState('idle')
              }}
            />
          </StudioFormField>
        </div>
        <p className="mm-fieldHint">
          {products.length === 0 && personas.length === 0
            ? '当前空间暂未提供可选的产品或人设引用；引用只作为草稿上下文，不会自动读取资料。'
            : '产品、人设引用只作为草稿上下文，随草稿保存并在你主动执行时提交给 AI；本页不会自动读取资料。'}
        </p>
        <StudioFormField label="核心任务 / 可用素材">
          <textarea
            id={`${uid}-tasks`}
            className="mm-textarea"
            aria-label="核心任务 / 可用素材"
            rows={3}
            value={config.coreTasks}
            placeholder="例如：突出新品卖点、收集真实反馈、引导私信预约。"
            onChange={(event) => {
              setConfig((current) => ({ ...current, coreTasks: event.target.value }))
              setHandoffState('idle')
            }}
          />
        </StudioFormField>
        </div>
      ) : null}
    </>
  )

  const renderPlanParams = () => (
      <StudioSection
        title="排期设置"
        badge="可选"
        className="mm-flatSection"
        actions={
          <button
            type="button"
            className="mm-textBtn"
            aria-expanded={settingsOpen}
            aria-controls={`${uid}-settings`}
            onClick={() => setSettingsOpen((open) => !open)}
          >
            {settingsOpen ? '收起设置' : '展开设置'}
          </button>
        }
      >
        {settingsOpen ? (
          <div id={`${uid}-settings`} className="mm-settings">
            <StudioFormField label="规划模式">
              <div className="no996-seg no996-seg--fill" role="radiogroup" aria-label="规划模式">
                <button
                  type="button"
                  role="radio"
                  aria-checked={config.mode === 'daily'}
                  className={config.mode === 'daily' ? 'is-active' : ''}
                  onClick={() => {
                    setConfig((current) => ({ ...current, mode: 'daily' }))
                    setHandoffState('idle')
                  }}
                >
                  日常经营周
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={config.mode === 'theme'}
                  className={config.mode === 'theme' ? 'is-active' : ''}
                  onClick={() => {
                    setConfig((current) => ({ ...current, mode: 'theme' }))
                    setHandoffState('idle')
                  }}
                >
                  主题推广周
                </button>
              </div>
            </StudioFormField>
            <p className="mm-fieldHint">
              {config.mode === 'theme'
                ? '围绕一个产品、活动或主题，按认知—验证—行动的节奏安排一周内容。'
                : '围绕日常经营目标，在专业价值、用户互动、业务证明与真人生活之间安排一周内容。'}
            </p>

            <StudioFormField label="发布节奏">
              <div className="mm-publishModes" role="radiogroup" aria-label="发布节奏">
                <label className={`mm-publishOption${!config.splitByDay ? ' is-active' : ''}`}>
                  <input
                    type="radio"
                    name={`${uid}-publish`}
                    checked={!config.splitByDay}
                    onChange={() => {
                      setConfig((current) => ({ ...current, splitByDay: false }))
                      setHandoffState('idle')
                    }}
                  />
                  <span>
                    <strong>按周平均安排</strong>
                    <small>先定一周发几条，由排期内容自行分配日期。</small>
                  </span>
                </label>
                <label className={`mm-publishOption${config.splitByDay ? ' is-active' : ''}`}>
                  <input
                    type="radio"
                    name={`${uid}-publish`}
                    checked={config.splitByDay}
                    onChange={() => {
                      setConfig((current) => ({ ...current, splitByDay: true }))
                      setHandoffState('idle')
                    }}
                  />
                  <span>
                    <strong>按天指定条数</strong>
                    <small>为周一到周日分别填写每天的发布条数。</small>
                  </span>
                </label>
              </div>
            </StudioFormField>

            {!config.splitByDay ? (
              <div className="mm-weeklyRow">
                <label htmlFor={`${uid}-perweek`}>每周发布</label>
                <input
                  id={`${uid}-perweek`}
                  type="number"
                  min={1}
                  max={28}
                  aria-label="每周发布条数"
                  className="mm-input mm-number"
                  value={config.perWeek}
                  onChange={(event) => {
                    const value = Math.max(1, Math.min(28, Number(event.target.value) || 1))
                    setConfig((current) => ({ ...current, perWeek: value }))
                    setHandoffState('idle')
                  }}
                />
                <span>条</span>
              </div>
            ) : (
              <div className="mm-publishDays">
                {WEEKDAY_ORDER.map((label, index) => (
                  <label key={label} className="mm-publishDay">
                    <span>{label}</span>
                    <input
                      type="number"
                      min={0}
                      max={4}
                      className="mm-input mm-number"
                      aria-label={`${label}发布条数`}
                      value={config.perDay[index] ?? 1}
                      onChange={(event) => {
                        const value = Math.max(0, Math.min(4, Number(event.target.value) || 0))
                        setConfig((current) => {
                          const next = [...current.perDay]
                          next[index] = value
                          return { ...current, perDay: next }
                        })
                        setHandoffState('idle')
                      }}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        ) : (
          <p className="mm-fieldHint">
            {modeLabel} · {publishLabel}。展开可调整规划模式与发布节奏。
          </p>
        )}
      </StudioSection>
  )

  const renderPlan = () => {
    const editingItem = editingPlanId ? planItems.find((item) => item.id === editingPlanId) ?? null : null
    const activeRowKey = focusPlanItems[0]?.id ?? ''
    return (
      <div className="mm-planBody">
        {editingItem ? (
          <StudioSection
            title={`编辑排期 · ${weekdayName(editingItem.date)} ${formatDayLabel(editingItem.date)}`}
            className="mm-editSection"
            actions={<StudioCloseButton label="关闭排期编辑" onClick={() => setEditingPlanId(null)} />}
          >
            <PlanItemForm
              key={editingItem.id}
              mode={config.mode}
              initial={editingItem}
              submitLabel="保存修改"
              onSubmit={(data) => updatePlanItem(editingItem.id, data)}
              onCancel={() => setEditingPlanId(null)}
            />
          </StudioSection>
        ) : null}

        <StudioSection title="整周生成（仅文本）" badge="周计划" className="mm-weekGenSection">
          <p className="mm-fieldHint">
            按当前经营目标、核心任务、人设/产品引用与发布节奏，生成整周排期和文案文本；不会自动发布或创建定时任务。
          </p>
          <StudioActionBar className="mm-leftActions">
            {runActions(
              '生成周计划',
              !canRunGenerate,
              'generate',
              !canHandoffBase,
              '请先填写经营目标/核心任务，或添加一条本地排期或文案草稿',
              { primary: false },
            )}
          </StudioActionBar>
        </StudioSection>

        {renderPlanParams()}

        <StudioSection
          title="本周排期"
          badge={`${weekPlanItems.length} 条`}
          className="mm-tableSection"
          actions={
            <button
              type="button"
              className="mm-btn mm-btn--sm"
              aria-expanded={addPlanOpen}
              onClick={() => {
                setAddPlanOpen((open) => !open)
                setEditingPlanId(null)
              }}
            >
              <Plus size={13} aria-hidden="true" />
              {addPlanOpen ? '收起添加' : '添加当天排期'}
            </button>
          }
        >
          {addPlanOpen ? (
            <div className="mm-inlineForm">
              <p className="mm-fieldHint">
                添加到 {weekdayName(activeDate)} {formatDayLabel(activeDate)}
              </p>
              <PlanItemForm
                mode={config.mode}
                submitLabel="添加排期"
                onSubmit={(data) => addPlanItem(activeDate, data)}
                onCancel={() => setAddPlanOpen(false)}
              />
            </div>
          ) : null}
          <StudioDataTable<PlanItem>
            columns={planColumns}
            rows={weekPlanItems}
            rowKey={(item) => item.id}
            emptyText="本周还没有排期。可以添加当天排期，或生成周计划（仅文本）。"
            selectedKey={activeRowKey}
            onRowClick={(item) => selectDate(item.date)}
            actions={(item) => (
              <div className="mm-rowActions">
                <button
                  type="button"
                  className="mm-btn mm-btn--sm mm-btn--ghost"
                  onClick={() => {
                    setActiveDate(item.date)
                    setEditingPlanId(item.id)
                    setAddPlanOpen(false)
                  }}
                >
                  <Pencil size={12} aria-hidden="true" />
                  编辑
                </button>
                <button
                  type="button"
                  className="mm-btn mm-btn--sm mm-btn--ghost mm-btn--danger"
                  onClick={() => removePlanItem(item.id)}
                >
                  <Trash2 size={12} aria-hidden="true" />
                  删除
                </button>
              </div>
            )}
          />
          <p className="mm-fieldHint">按天确认发布顺序、内容方向与选题；确认排期仅保存在本地页面，不会自动发布或创建定时任务。</p>
        </StudioSection>

        <StudioSection title="调整本周计划" className="mm-reviseSection">
          <StudioFormField
            label="调整意见"
            hint="把修改意见交给 AI 重排（仅文本），或先在上方表格里手动编辑本地排期。"
          >
            <textarea
              id={`${uid}-revision`}
              className="mm-textarea"
              aria-label="调整意见"
              rows={3}
              value={revision}
              placeholder="例如：周三想突出新品到店，周末减少发布频次。"
              onChange={(event) => {
                setRevision(event.target.value)
                setHandoffState('idle')
              }}
            />
          </StudioFormField>
          <StudioActionBar className="mm-reviseActions">
            {runActions(
              '按意见重排周计划',
              !revision.trim() || (!weekPlanItems.length && !weekCopyItems.length),
              'rewrite',
              true,
              !revision.trim() ? '请先填写调整意见' : '请先添加一条本周排期或文案草稿',
              { handoff: false, primary: false, cancel: false },
            )}
            <button
              type="button"
              className="mm-btn mm-btn--ghost"
              data-moments-rewrite-handoff=""
              disabled={!handoffAvailable || !revision.trim() || !canHandoffBase || handoffState === 'sending' || runState === 'running'}
              onClick={() => void handleHandoff('rewrite', revision)}
            >
              {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
            </button>
            <button
              type="button"
              className="mm-btn"
              disabled={confirmed}
              onClick={confirmLocalPlan}
            >
              {confirmed ? <Check size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
              {confirmed ? '已确认本地排期' : '确认本地排期'}
            </button>
          </StudioActionBar>
        </StudioSection>
      </div>
    )
  }

  const renderDay = () => {
    const visibleCopyItems = showAllCopies ? focusCopyItems : focusCopyItems.slice(0, 2)
    const copyOverflow = focusCopyItems.length > 2
    return (
      <div className="mm-dayBody">
        <StudioSection
          title="当天文案"
          badge={`${focusCopyItems.length} 条`}
          className="mm-copySection"
          actions={runActions(
            '换一批',
            !canRunDay,
            'day',
            !canHandoffBase,
            '请先填写发圈想法/经营目标，或添加当天排期/选题',
            { handoff: false, primary: false, cancel: false },
          )}
        >
          <p className="mm-fieldHint">
            AI 回填的候选会直接保存为当天本地草稿，可编辑、复制或删除；不会自动发布或创建定时任务。
          </p>
          {focusCopyItems.length === 0 ? (
            <div className="mm-empty">
              <strong>当天还没有文案草稿</strong>
              <span>
                {canRunDay
                  ? '在上方写下发圈想法后点击「生成朋友圈文案」，或直接在下方手写一条草稿。'
                  : '在上方填写发圈想法/经营目标，或到「周计划 / 排期」添加当天排期、填写选题，再生成或手写草稿。'}
              </span>
              {!canRunDay && focusPlanItems.length === 0 ? (
                <button
                  type="button"
                  className="mm-btn mm-btn--sm mm-btn--soft"
                  onClick={() => {
                    setView('plan')
                    setAddPlanOpen(true)
                  }}
                >
                  <Plus size={12} aria-hidden="true" />
                  去添加当天排期
                </button>
              ) : null}
            </div>
          ) : (
            <>
              <div
                className={`mm-copyList${visibleCopyItems.length === 1 ? ' is-single' : ''}`}
                data-moments-copy-list=""
              >
                {visibleCopyItems.map((item) => (
                  <ContentCard
                    key={item.id}
                    item={item}
                    onSave={saveCopyItem}
                    onRemove={removeCopyItem}
                    onCopy={(content) => void copyContent(content)}
                  />
                ))}
              </div>
              {copyOverflow ? (
                <div className="mm-copyListToggle">
                  <button
                    type="button"
                    className="mm-textBtn"
                    aria-expanded={showAllCopies}
                    onClick={() => setShowAllCopies((open) => !open)}
                  >
                    {showAllCopies ? '收起文案' : `展开全部 ${focusCopyItems.length} 条文案`}
                  </button>
                </div>
              ) : null}
            </>
          )}
        </StudioSection>

        <StudioSection title="发布安排" badge="本地 · 手动发布" className="mm-scheduleSection">
          <p className="mm-fieldHint">
            下方只是保存在本地的当天排期与草稿顺序；发布需你手动完成，页面不会自动发送或创建定时任务。
          </p>
          {focusPlanItems.length === 0 ? (
            <div className="mm-empty mm-empty--compact">
              <strong>当天还没有本地排期</strong>
              <span>可添加当天排期，或直接使用上方与下方的文案草稿。</span>
            </div>
          ) : (
            <ul className="mm-planList">
              {focusPlanItems.map((item) => (
                <li key={item.id} className="mm-planItem">
                  <div className="mm-planItem__main">
                    <span className="mm-orderTag">{String(item.publishOrder).padStart(2, '0')}</span>
                    <span className="mm-dirTag">{item.contentDirection}</span>
                    <span className="mm-topicText">{item.topic}</span>
                  </div>
                  {item.captureSuggestion ? (
                    <p className="mm-captureText">拍摄建议：{item.captureSuggestion}</p>
                  ) : null}
                  <div className="mm-planItem__actions">
                    <button
                      type="button"
                      className="mm-btn mm-btn--sm mm-btn--ghost"
                      onClick={() => {
                        setView('plan')
                        setEditingPlanId(item.id)
                        setAddPlanOpen(false)
                      }}
                    >
                      <Pencil size={11} aria-hidden="true" />
                      编辑排期
                    </button>
                    <button
                      type="button"
                      className="mm-btn mm-btn--sm mm-btn--ghost mm-btn--danger"
                      onClick={() => removePlanItem(item.id)}
                    >
                      <Trash2 size={11} aria-hidden="true" />
                      移除
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <StudioActionBar className="mm-scheduleActions">
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--ghost"
              onClick={() => setView('plan')}
            >
              <CalendarDays size={12} aria-hidden="true" />
              打开周计划 / 排期
            </button>
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--ghost"
              onClick={() => {
                setView('plan')
                setAddPlanOpen(true)
                setEditingPlanId(null)
              }}
            >
              <Plus size={12} aria-hidden="true" />
              添加当天排期
            </button>
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--soft"
              disabled={confirmed}
              onClick={confirmLocalPlan}
            >
              {confirmed ? <Check size={12} aria-hidden="true" /> : <CheckCircle2 size={12} aria-hidden="true" />}
              {confirmed ? '已确认本地排期' : '确认本地排期'}
            </button>
          </StudioActionBar>
        </StudioSection>

        <StudioSection title="写一条朋友圈文案草稿" className="mm-composeSection">
          <form className="mm-form" onSubmit={addCopyItem}>
            <StudioFormField label="选题 / 主题">
              <input
                id={`${uid}-copy-topic`}
                className="mm-input"
                type="text"
                aria-label="选题 / 主题"
                value={copyTopic}
                maxLength={120}
                placeholder={focusPlanItems[0]?.topic ?? '例如：下午三点的一杯新茶'}
                onChange={(event) => setCopyTopic(event.target.value)}
              />
            </StudioFormField>
            <StudioFormField label="朋友圈正文">
              <textarea
                id={`${uid}-copy-body`}
                className="mm-textarea"
                aria-label="朋友圈正文"
                rows={5}
                value={copyBody}
                placeholder="写下这条朋友圈的正文草稿…"
                onChange={(event) => setCopyBody(event.target.value)}
              />
            </StudioFormField>
            <StudioActionBar className="mm-composeActions">
              <button type="submit" className="mm-btn mm-btn--soft" disabled={!copyBody.trim()}>
                <Plus size={13} aria-hidden="true" />
                添加文案草稿
              </button>
              {runActions(
                '生成当天文案',
                !canRunDay,
                'day',
                !canHandoffBase,
                '请先填写经营目标/核心任务，或添加当天排期',
                { handoff: false, primary: false, cancel: false },
              )}
            </StudioActionBar>
          </form>
        </StudioSection>
      </div>
    )
  }

  return (
    <RestoredRoot pageId="moments" className="mm-page" labelledBy={`${uid}-title`}>
      <div className="mm-redesign" data-redesign-page="moments">
        <RestoredHeader
          title="朋友圈快捷创作"
          titleId={`${uid}-title`}
          leading={
            <StudioViewSwitch
              view={pageView}
              onChange={setPageView}
              historyCount={history.entries.length}
              ariaLabel="朋友圈运营视图"
            />
          }
          compact={
            <StudioViewCompactSelect
              view={pageView}
              onChange={setPageView}
              historyCount={history.entries.length}
              ariaLabel="朋友圈运营视图"
            />
          }
          actions={headActions}
          onBack={actions?.onBack}
        />

        <RestoredBody defaultWidth={1200} minWidth={720} className="mm-page__body">
          {pageView === 'history' ? (
            <div role="tabpanel" aria-label="朋友圈运营历史">
              <StudioHistoryView
                pageLabel="朋友圈运营"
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
            </div>
          ) : (
            <div
              className="mm-workWrap"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="mm-fieldHint" data-moments-persist-error="">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                </p>
              ) : null}
              <div className="mm-workspace">
                {renderComposer()}
                {renderContextBar()}
                <section className="mm-right" aria-label="当天文案结果与周计划排期">
                  <header className="mm-resultsHead">
                    <div className="mm-resultsBar">
                      <div className="no996-seg" role="tablist" aria-label="结果视图">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={view === 'day'}
                          className={view === 'day' ? 'is-active' : ''}
                          onClick={() => {
                            setView('day')
                            setCalOpen(false)
                          }}
                        >
                          当天文案
                          <span className="mm-tabCount">{focusCopyItems.length}</span>
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={view === 'plan'}
                          className={view === 'plan' ? 'is-active' : ''}
                          onClick={() => setView('plan')}
                        >
                          周计划 / 排期
                          <span className="mm-tabCount">{weekPlanItems.length}</span>
                        </button>
                      </div>
                      <span className={`mm-status${view === 'day' && focusStatus === '未安排' ? ' is-empty' : ''}`}>
                        {view === 'plan'
                          ? `${modeLabel} · ${publishLabel}`
                          : `${weekdayName(activeDate)} ${formatDayLabel(activeDate)} · ${focusStatus}`}
                      </span>
                    </div>
                  </header>

                  {view === 'plan' ? (
                    <div className="mm-weekChrome">
                      <div className="mm-weekChrome__row">
                        <div className="mm-chrome__left">
                          <button type="button" className="mm-iconBtn" aria-label="上一周" onClick={() => shiftAnchorWeek(-1)}>
                            <ChevronLeft size={16} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="mm-weekTrigger"
                            aria-expanded={calOpen}
                            aria-controls={`${uid}-calendar`}
                            onClick={() => setCalOpen((open) => !open)}
                          >
                            <CalendarDays size={15} aria-hidden="true" />
                            <span>{formatWeekLabel(range.weekStart, range.weekEnd)}</span>
                          </button>
                          <button type="button" className="mm-iconBtn" aria-label="下一周" onClick={() => shiftAnchorWeek(1)}>
                            <ChevronRight size={16} aria-hidden="true" />
                          </button>
                        </div>
                        <div className="mm-chrome__right">
                          <ProgressRing value={scheduledDays} max={7} label={`本地排期 ${scheduledDays}/7 天`} />
                          <span className="mm-progressText">
                            本地排期 {scheduledDays}/7 天 · 文案 {weekCopyItems.length} 条
                          </span>
                          <span className={`mm-badge${confirmed ? ' mm-badge--accent' : ''}`}>
                            {confirmed ? (
                              <>
                                <CheckCircle2 size={11} aria-hidden="true" />
                                已确认本地排期
                              </>
                            ) : (
                              '本地草稿'
                            )}
                          </span>
                        </div>
                      </div>
                      {calOpen ? (
                        <div id={`${uid}-calendar`} className="mm-calWrap">
                          <WeekCalendarPanel
                            activeDate={activeDate}
                            anchorWeekStart={range.weekStart}
                            datesWithItems={datesWithItems}
                            todayKey={todayKey}
                            onPickDate={pickCalendarDate}
                            onClose={() => setCalOpen(false)}
                          />
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="mm-dayRail" role="tablist" aria-label="本周七天" onKeyDown={handleDayKeys}>
                    {range.dates.map((date) => {
                      const selected = date === activeDate
                      const dayHasPlan = planItems.some((item) => item.date === date)
                      const dayHasCopy = copyItems.some((item) => item.date === date)
                      return (
                        <button
                          key={date}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          tabIndex={selected ? 0 : -1}
                          data-mm-day={date}
                          className={`mm-dayRail__node${selected ? ' is-active' : ''}${dayHasCopy ? ' is-ready' : ''}`}
                          onClick={() => selectDate(date)}
                        >
                          <span className="mm-dayRail__weekday">{weekdayShort(date)}</span>
                          <span className="mm-dayRail__date">{formatDayLabel(date)}</span>
                          <span className="mm-dayRail__mark" aria-hidden="true">
                            {dayHasCopy ? (
                              <Check size={11} />
                            ) : dayHasPlan ? (
                              <span className="mm-dayRail__dot" />
                            ) : null}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  {view === 'plan' ? renderPlan() : renderDay()}
                </section>
              </div>
            </div>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
