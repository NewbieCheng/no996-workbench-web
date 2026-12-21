/**
 * 朋友圈运营 · 主分支视觉复原（直连官方 AI 文本执行 + 空间业务存储）。
 *
 * 保留 main 分支的「周目标壳 + 七日轨 + 月历 + 当天目标卡 + 周排期计划
 * 工作台 + 排期设置 + 当天文案卡片」结构。用户可手写排期与文案；主按钮
 * 通过 `context.execution.submit` 直接执行官方文本任务，只有 completed 且
 * 有有效文本时才会回填页面；其余状态如实显示。`handoffDraft` 只作为显式的
 * 次级「仅带到 AI 对话」入口保留。草稿与历史走宿主注入的空间业务存储。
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
  ArrowLeft,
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
  X,
} from 'lucide-react'
import restoredCss from './shared/restored.css'
import momentsCss from './moments.css'
import { submitStudioAction } from '../studio-action.ts'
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

type MomentsView = 'overview' | 'plan' | 'config' | 'day'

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

async function copyText(text: string): Promise<boolean> {
  const value = text.trim()
  if (!value) return false
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value)
      return true
    }
  } catch {
    // Fall through to the selection-based fallback.
  }
  if (typeof document === 'undefined') return false
  try {
    const area = document.createElement('textarea')
    area.value = value
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-9999px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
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
        <button type="button" className="mm-iconBtn mm-calPanel__close" aria-label="关闭日历" onClick={onClose}>
          <X size={15} aria-hidden="true" />
        </button>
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
        <div className="mm-field">
          <label htmlFor={`${uid}-direction`}>内容方向</label>
          <RestoredSelect
            id={`${uid}-direction`}
            variant="field"
            value={direction}
            options={directionSelectOptions}
            onChange={(value) => setDirection(value)}
          />
        </div>
        <div className="mm-field">
          <label htmlFor={`${uid}-topic`}>选题</label>
          <input
            id={`${uid}-topic`}
            className="mm-input"
            type="text"
            value={topic}
            maxLength={120}
            placeholder="例如：下午三点的一杯新茶"
            onChange={(event) => setTopic(event.target.value)}
          />
        </div>
      </div>
      <div className="mm-field">
        <label htmlFor={`${uid}-capture`}>拍摄建议（可选）</label>
        <input
          id={`${uid}-capture`}
          className="mm-input"
          type="text"
          value={capture}
          maxLength={120}
          placeholder="例如：窗边自然光，拍茶杯与手写便签"
          onChange={(event) => setCapture(event.target.value)}
        />
      </div>
      <div className="mm-form__actions">
        {onCancel ? (
          <button type="button" className="mm-btn mm-btn--ghost" onClick={onCancel}>
            取消
          </button>
        ) : null}
        <button type="submit" className="mm-btn mm-btn--soft" disabled={!topic.trim()}>
          {initial ? <Check size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
          {submitLabel}
        </button>
      </div>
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
          <div className="mm-field">
            <label htmlFor={`${uid}-edit-topic`}>选题 / 主题</label>
            <input
              id={`${uid}-edit-topic`}
              className="mm-input"
              type="text"
              value={topic}
              maxLength={120}
              onChange={(event) => setTopic(event.target.value)}
            />
          </div>
          <div className="mm-field">
            <label htmlFor={`${uid}-edit-body`}>朋友圈正文</label>
            <textarea
              id={`${uid}-edit-body`}
              className="mm-textarea"
              rows={5}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </div>
          <div className="mm-form__actions">
            <button type="button" className="mm-btn mm-btn--ghost" onClick={() => setEditing(false)}>
              取消
            </button>
            <button type="button" className="mm-btn mm-btn--soft" disabled={!body.trim()} onClick={save}>
              <Check size={13} aria-hidden="true" />
              保存修改
            </button>
          </div>
        </div>
      ) : (
        <p className="mm-contentCard__body">{item.body}</p>
      )}
      {!editing ? (
        <footer className="mm-contentCard__foot">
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
        </footer>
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

  const [view, setView] = useState<MomentsView>('overview')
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
        ? '已排期 · 待写文案'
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
    const ok = await copyText(item.body)
    if (!ok) {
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

  const primaryButton = (
    idleLabel: string,
    disabled: boolean,
    runMode: MomentsRunMode,
    handoffDisabled: boolean,
    hint?: string,
  ) => {
    const busy = runState === 'running'
    const directTitle = !studioReady
      ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
      : disabled
        ? hint
        : '直接执行官方 AI 文本任务并回填本页'
    return (
      <div className="mm-runGroup" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          className="mm-btn mm-btn--primary"
          data-moments-primary=""
          data-moments-run-state={runState}
          disabled={!studioReady || busy || disabled}
          aria-busy={busy || undefined}
          title={directTitle}
          onClick={() => void handleRun(runMode)}
        >
          <Sparkles size={14} aria-hidden="true" />
          <span>{busy ? '正在生成文本…' : idleLabel}</span>
        </button>
        {busy ? (
          <button type="button" className="mm-btn mm-btn--ghost" onClick={() => abortRef.current?.abort()}>
            取消执行
          </button>
        ) : null}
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
      </div>
    )
  }

  const renderOverview = () => {
    const focusEmpty = focusPlanItems.length === 0 && focusCopyItems.length === 0
    return (
      <div className="mm-overview">
        <div className="mm-shell">
          <header className="mm-chrome">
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
                <CalendarDays size={16} aria-hidden="true" />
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
              <button type="button" className="mm-btn mm-btn--sm" onClick={() => setView('plan')}>
                查看计划
              </button>
              <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" onClick={() => setView('config')}>
                排期设置
              </button>
            </div>
          </header>

          {calOpen ? (
            <div id={`${uid}-calendar`}>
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

          <div className="mm-rail" role="tablist" aria-label="本周七天" onKeyDown={handleDayKeys}>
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
                  className={`mm-rail__node${selected ? ' is-active' : ''}${dayHasCopy ? ' is-ready' : ''}`}
                  onClick={() => selectDate(date)}
                >
                  <span className="mm-rail__weekday">{weekdayShort(date)}</span>
                  <span className="mm-rail__date">{formatDayLabel(date)}</span>
                  <span className="mm-rail__mark" aria-hidden="true">
                    {dayHasCopy ? (
                      <Check size={11} />
                    ) : dayHasPlan ? (
                      <span className="mm-rail__dot" />
                    ) : null}
                  </span>
                </button>
              )
            })}
          </div>

          <section className="mm-focus" aria-label={`${weekdayName(activeDate)} ${formatDayLabel(activeDate)} 的发圈目标`}>
            <header className="mm-focus__head">
              <div>
                <h2 className="mm-focus__title">
                  {weekdayName(activeDate)} {formatDayLabel(activeDate)}
                </h2>
                <p className="mm-focus__subtitle">今天的发圈目标</p>
              </div>
              <span className={`mm-status${focusEmpty ? ' is-empty' : ''}`}>{focusStatus}</span>
            </header>

            {focusEmpty ? (
              <p className="mm-focus__empty">
                当天还没有排期。可以添加一条本地排期，或到「排期设置」用 AI 生成周计划（仅文本）。
              </p>
            ) : (
              <ul className="mm-items">
                {focusPlanItems.map((item) => (
                  <li key={item.id} className="mm-item">
                    <div className="mm-item__head">
                      <div className="mm-item__meta">
                        <span className="mm-item__order">发布顺序 {String(item.publishOrder).padStart(2, '0')}</span>
                        <span className="mm-item__direction">{item.contentDirection}</span>
                      </div>
                      <div className="mm-item__actions">
                        <button
                          type="button"
                          className="mm-btn mm-btn--sm mm-btn--ghost"
                          onClick={() => {
                            setEditingPlanId(item.id)
                            setView('plan')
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
                    </div>
                    <p className="mm-item__topic">{item.topic}</p>
                    {item.captureSuggestion ? (
                      <p className="mm-item__capture">拍摄建议：{item.captureSuggestion}</p>
                    ) : null}
                  </li>
                ))}
                {focusCopyItems.map((item) => (
                  <li key={item.id} className="mm-item">
                    <div className="mm-item__meta">
                      <span className="mm-item__order">文案 {String(item.publishOrder).padStart(2, '0')}</span>
                      <span className="mm-item__direction">已写文案</span>
                    </div>
                    <p className="mm-item__topic">{item.topic}</p>
                    <p className="mm-item__capture">{item.body}</p>
                  </li>
                ))}
              </ul>
            )}

            {addPlanOpen ? (
              <PlanItemForm
                mode={config.mode}
                submitLabel="添加排期"
                onSubmit={(data) => addPlanItem(activeDate, data)}
                onCancel={() => setAddPlanOpen(false)}
              />
            ) : null}

            <div className="mm-focus__actions">
              <button
                type="button"
                className="mm-btn mm-btn--sm"
                aria-expanded={addPlanOpen}
                onClick={() => setAddPlanOpen((open) => !open)}
              >
                <Plus size={13} aria-hidden="true" />
                添加当天排期
              </button>
              {focusEmpty ? (
                <button type="button" className="mm-btn mm-btn--sm" onClick={() => setView('config')}>
                  <Sparkles size={13} aria-hidden="true" />
                  设置本周计划
                </button>
              ) : (
                <button type="button" className="mm-btn mm-btn--sm" onClick={() => setView('day')}>
                  写当天文案（{focusCopyItems.length}）
                </button>
              )}
              {primaryButton(
                '生成周计划',
                !canRunGenerate,
                'generate',
                !canHandoffBase,
                '请先填写经营目标/核心任务，或添加一条本地排期或文案草稿',
              )}
            </div>
            {runStatus()}
            {handoffStatus()}
          </section>
        </div>
      </div>
    )
  }

  const renderPlan = () => (
    <div className="mm-plan">
      <div className="mm-subhead">
        <div>
          <h2>本周排期计划</h2>
          <p>按天编辑选题、内容方向与拍摄建议。确认排期不会自动发布。</p>
        </div>
        <button type="button" className="mm-btn mm-btn--sm" onClick={() => setView('overview')}>
          <ArrowLeft size={13} aria-hidden="true" />
          返回总览
        </button>
      </div>

      <section className="mm-planShell">
        <header className="mm-summary">
          <div className="mm-summary__row">
            <span className="mm-badge mm-badge--accent">{modeLabel}</span>
            {confirmed ? (
              <span className="mm-badge">
                <CheckCircle2 size={11} aria-hidden="true" />
                已确认本地排期
              </span>
            ) : (
              <span className="mm-badge">本地草稿</span>
            )}
          </div>
          <p className={`mm-summary__purpose${config.businessPurpose.trim() ? '' : ' is-empty'}`}>
            {config.businessPurpose.trim() ||
              '尚未填写经营目标，可在「排期设置」中补充，或直接把修改意见交给 AI 重排（仅文本）。'}
          </p>
          <div className="mm-summary__chips">
            {config.coreTasks.trim() ? <span className="mm-summary__chip">{config.coreTasks.trim()}</span> : null}
            {selectedProduct ? <span className="mm-summary__chip">{selectedProduct.label}</span> : null}
            {selectedPersona ? <span className="mm-summary__chip">人设：{selectedPersona.label}</span> : null}
            {config.activityName.trim() ? (
              <span className="mm-summary__chip">活动：{config.activityName.trim()}</span>
            ) : null}
            <span className="mm-summary__chip">{goalLabel}</span>
            <span className="mm-summary__chip">{publishLabel}</span>
          </div>
        </header>

        <div className="mm-divider" />

        <section className="mm-section">
          <header className="mm-section__head">
            <div>
              <h3 className="mm-section__title">本周排期</h3>
              <p className="mm-section__desc">
                按天安排发布顺序、内容方向与选题；本地手写内容不会自动提交或发布。
              </p>
            </div>
          </header>

          <div className="mm-deck">
            <div className="mm-deck__rail" role="tablist" aria-label="选择日期" onKeyDown={handleDayKeys}>
              {range.dates.map((date) => {
                const selected = date === activeDate
                const hasItems = planItems.some((item) => item.date === date)
                return (
                  <button
                    key={date}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    data-mm-day={date}
                    className={`mm-deck__chip${selected ? ' is-active' : ''}`}
                    onClick={() => selectDate(date)}
                  >
                    <span>{weekdayShort(date)}</span>
                    {hasItems ? <span className="mm-deck__dot" aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>

            <div className="mm-deck__panel" role="tabpanel">
              <header className="mm-deck__head">
                <div>
                  <span className="mm-deck__weekday">{weekdayName(activeDate)}</span>
                  <span className="mm-deck__date">{formatDayLabel(activeDate)}</span>
                </div>
              </header>

              {focusPlanItems.length === 0 ? (
                <p className="mm-deck__empty">
                  当天暂无排期。添加一条本地排期，或在下方输入修改意见让 AI 重排（仅文本）。
                </p>
              ) : (
                <ul className="mm-items">
                  {focusPlanItems.map((item) => (
                    <li key={item.id} className={`mm-item${editingPlanId === item.id ? ' is-editing' : ''}`}>
                      {editingPlanId === item.id ? (
                        <PlanItemForm
                          key={item.id}
                          mode={config.mode}
                          initial={item}
                          submitLabel="保存"
                          onSubmit={(data) => updatePlanItem(item.id, data)}
                          onCancel={() => setEditingPlanId(null)}
                        />
                      ) : (
                        <>
                          <div className="mm-item__head">
                            <div className="mm-item__meta">
                              <span className="mm-item__order">
                                发布顺序 {String(item.publishOrder).padStart(2, '0')}
                              </span>
                              <span className="mm-item__direction">{item.contentDirection}</span>
                            </div>
                            <div className="mm-item__actions">
                              <button
                                type="button"
                                className="mm-btn mm-btn--sm mm-btn--ghost"
                                onClick={() => setEditingPlanId(item.id)}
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
                          </div>
                          <p className="mm-item__topic">{item.topic}</p>
                          {item.captureSuggestion ? (
                            <p className="mm-item__capture">拍摄建议：{item.captureSuggestion}</p>
                          ) : null}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mm-deck__add">
                {addPlanOpen ? (
                  <PlanItemForm
                    mode={config.mode}
                    submitLabel="添加排期"
                    onSubmit={(data) => addPlanItem(activeDate, data)}
                    onCancel={() => setAddPlanOpen(false)}
                  />
                ) : (
                  <button type="button" className="mm-btn mm-btn--sm" onClick={() => setAddPlanOpen(true)}>
                    <Plus size={13} aria-hidden="true" />
                    添加当天排期
                  </button>
                )}
              </div>
            </div>

            <div className="mm-deck__nav">
              <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" onClick={() => stepActiveDate(-1)}>
                <ChevronLeft size={14} aria-hidden="true" />
                上一天
              </button>
              <span className="mm-deck__counter" aria-live="polite">
                第 {activeIndex + 1} / 7 天
              </span>
              <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" onClick={() => stepActiveDate(1)}>
                下一天
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <div className="mm-divider" />

        <section className="mm-section mm-revise">
          <h3 className="mm-section__title">调整本周计划</h3>
          <p className="mm-section__desc">把修改意见交给 AI 重排（仅文本），或先在上方手动编辑本地排期。</p>
          <label className="mm-srOnly" htmlFor={`${uid}-revision`}>
            调整意见
          </label>
          <textarea
            id={`${uid}-revision`}
            className="mm-textarea"
            rows={3}
            value={revision}
            placeholder="例如：周三想突出新品到店，周末减少发布频次。"
            onChange={(event) => {
              setRevision(event.target.value)
              setHandoffState('idle')
            }}
          />
          <div className="mm-actions">
            {primaryButton(
              '按意见重排周计划',
              !revision.trim() || (!weekPlanItems.length && !weekCopyItems.length),
              'rewrite',
              !revision.trim() || !canHandoffBase,
              !revision.trim() ? '请先填写调整意见' : '请先添加一条本周排期或文案草稿',
            )}
            <button
              type="button"
              className="mm-btn"
              disabled={confirmed}
              onClick={() => {
                setConfirmed(true)
                notify(actions, '已确认本地排期（仅当前页面计划，不会自动发布或创建定时任务）。', 'ok')
              }}
            >
              {confirmed ? <Check size={13} aria-hidden="true" /> : <CheckCircle2 size={13} aria-hidden="true" />}
              {confirmed ? '已确认本地排期' : '确认本地排期'}
            </button>
          </div>
          {runStatus()}
          {handoffStatus()}
        </section>
      </section>
    </div>
  )

  const renderConfig = () => (
    <div className="mm-config">
      <div className="mm-subhead">
        <div>
          <h2>排期设置 · {formatWeekLabel(range.weekStart, range.weekEnd)}</h2>
          <p>先确定本周的规划模式、发布节奏与经营目标。</p>
        </div>
        <button type="button" className="mm-btn mm-btn--sm" onClick={() => setView('overview')}>
          <ArrowLeft size={13} aria-hidden="true" />
          返回总览
        </button>
      </div>

      <form
        className="mm-configCard"
        onSubmit={(event) => {
          event.preventDefault()
          if (studioReady && canRunGenerate && runState !== 'running') void handleRun('generate')
        }}
      >
        <section className="mm-section">
          <h3 className="mm-section__title">规划模式</h3>
          <div className="mm-seg" role="radiogroup" aria-label="规划模式">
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
          <p className="mm-section__desc">
            {config.mode === 'theme'
              ? '围绕一个产品、活动或主题，按认知—验证—行动的节奏安排一周内容。'
              : '围绕日常经营目标，在专业价值、用户互动、业务证明与真人生活之间安排一周内容。'}
          </p>

          <div className="mm-form__row">
            <div className="mm-field">
              <label htmlFor={`${uid}-product`}>关联产品</label>
              <RestoredSelect
                id={`${uid}-product`}
                variant="field"
                value={config.productRefId}
                options={productOptions}
                onChange={(value) => {
                  setConfig((current) => ({ ...current, productRefId: value }))
                  setHandoffState('idle')
                }}
              />
            </div>
            <div className="mm-field">
              <label htmlFor={`${uid}-persona`}>关联人设</label>
              <RestoredSelect
                id={`${uid}-persona`}
                variant="field"
                value={config.personaRefId}
                options={personaOptions}
                onChange={(value) => {
                  setConfig((current) => ({ ...current, personaRefId: value }))
                  setHandoffState('idle')
                }}
              />
            </div>
            <div className="mm-field">
              <label htmlFor={`${uid}-goal`}>发圈目标</label>
              <RestoredSelect
                id={`${uid}-goal`}
                variant="field"
                value={config.goal}
                options={method.goals}
                onChange={(value) => {
                  setConfig((current) => ({ ...current, goal: value }))
                  setHandoffState('idle')
                }}
              />
            </div>
          </div>

          <div className="mm-field">
            <label htmlFor={`${uid}-activity`}>活动 / 主题名称</label>
            <input
              id={`${uid}-activity`}
              className="mm-input"
              type="text"
              value={config.activityName}
              maxLength={80}
              placeholder="例如：新品到店体验周"
              onChange={(event) => {
                setConfig((current) => ({ ...current, activityName: event.target.value }))
                setHandoffState('idle')
              }}
            />
          </div>
          <p className="mm-fieldHint">
            {products.length === 0 && personas.length === 0
              ? '当前空间暂未提供可选的产品或人设引用；引用只作为草稿上下文，不会自动读取资料。'
              : '产品、人设引用只作为草稿上下文，随草稿保存并在你主动执行时提交给 AI；本页不会自动读取资料。'}
          </p>
        </section>

        <div className="mm-divider" />

        <section className="mm-section">
          <h3 className="mm-section__title">发布节奏</h3>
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
          {!config.splitByDay ? (
            <div className="mm-weeklyRow">
              <label htmlFor={`${uid}-perweek`}>每周发布</label>
              <input
                id={`${uid}-perweek`}
                type="number"
                min={1}
                max={28}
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
        </section>

        <div className="mm-divider" />

        <section className="mm-section">
          <h3 className="mm-section__title">本周经营目标</h3>
          <div className="mm-field">
            <label htmlFor={`${uid}-purpose`}>经营目标</label>
            <textarea
              id={`${uid}-purpose`}
              className="mm-textarea"
              rows={3}
              value={config.businessPurpose}
              placeholder="例如：让老客知道新品到店，并愿意周末来体验。"
              onChange={(event) => {
                setConfig((current) => ({ ...current, businessPurpose: event.target.value }))
                setHandoffState('idle')
              }}
            />
          </div>
          <div className="mm-field">
            <label htmlFor={`${uid}-tasks`}>核心任务</label>
            <textarea
              id={`${uid}-tasks`}
              className="mm-textarea"
              rows={3}
              value={config.coreTasks}
              placeholder="例如：突出新品卖点、收集真实反馈、引导私信预约。"
              onChange={(event) => {
                setConfig((current) => ({ ...current, coreTasks: event.target.value }))
                setHandoffState('idle')
              }}
            />
          </div>
        </section>

        <div className="mm-actions">
          <button type="button" className="mm-btn" onClick={() => setView('overview')}>
            返回总览
          </button>
          {primaryButton(
            '生成周计划',
            !canRunGenerate,
            'generate',
            !canHandoffBase,
            '请先填写经营目标或核心任务，或添加本地排期/文案草稿',
          )}
        </div>
        {runStatus()}
        {handoffStatus()}
      </form>
    </div>
  )

  const renderDay = () => (
    <div className="mm-day">
      <div className="mm-subhead">
        <div>
          <h2>当天文案</h2>
          <p>可手动编辑、复制，或用 AI 生成/改写文案文本；AI 只返回文本，不会自动发布或创建定时任务。</p>
        </div>
        <div className="mm-subhead__actions">
          <span className="mm-count">当天 {focusCopyItems.length} 条</span>
          <button type="button" className="mm-btn mm-btn--sm" onClick={() => setView('overview')}>
            <ArrowLeft size={13} aria-hidden="true" />
            返回总览
          </button>
        </div>
      </div>

      <div className="mm-banner">
        <span className="mm-banner__weekday">{weekdayName(activeDate)}</span>
        <span className="mm-banner__date">{formatDayLabel(activeDate)}</span>
      </div>

      {focusCopyItems.length === 0 ? (
        <div className="mm-empty">
          <strong>当天还没有文案草稿</strong>
          <span>可以在下方写下一条朋友圈正文，或返回总览用 AI 生成当天文案文本。</span>
        </div>
      ) : (
        <div className="mm-contentList">
          {focusCopyItems.map((item) => (
            <ContentCard
              key={item.id}
              item={item}
              onSave={saveCopyItem}
              onRemove={removeCopyItem}
              onCopy={(content) => void copyContent(content)}
            />
          ))}
        </div>
      )}

      <form className="mm-compose" onSubmit={addCopyItem}>
        <h3 className="mm-compose__title">写一条朋友圈文案草稿</h3>
        <div className="mm-field">
          <label htmlFor={`${uid}-copy-topic`}>选题 / 主题</label>
          <input
            id={`${uid}-copy-topic`}
            className="mm-input"
            type="text"
            value={copyTopic}
            maxLength={120}
            placeholder={focusPlanItems[0]?.topic ?? '例如：下午三点的一杯新茶'}
            onChange={(event) => setCopyTopic(event.target.value)}
          />
        </div>
        <div className="mm-field">
          <label htmlFor={`${uid}-copy-body`}>朋友圈正文</label>
          <textarea
            id={`${uid}-copy-body`}
            className="mm-textarea"
            rows={5}
            value={copyBody}
            placeholder="写下这条朋友圈的正文草稿…"
            onChange={(event) => setCopyBody(event.target.value)}
          />
        </div>
        <div className="mm-actions">
          <button type="submit" className="mm-btn mm-btn--soft" disabled={!copyBody.trim()}>
            <Plus size={13} aria-hidden="true" />
            添加文案草稿
          </button>
          {primaryButton(
            '生成当天文案',
            !canRunDay,
            'day',
            !canHandoffBase,
            '请先填写经营目标/核心任务，或添加当天排期',
          )}
        </div>
        {runStatus()}
        {handoffStatus()}
      </form>
    </div>
  )

  return (
    <RestoredRoot pageId="moments" className="mm-page" labelledBy={`${uid}-title`}>
      <RestoredHeader
        title="朋友圈运营"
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

      <RestoredBody defaultWidth={1000} minWidth={720} innerClassName="mm-page__body">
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
            style={{ display: 'contents' }}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
          >
            {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
              <p role="alert" className="mm-fieldHint" data-moments-persist-error="">
                草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
              </p>
            ) : null}
            {view === 'overview' ? renderOverview() : null}
            {view === 'plan' ? renderPlan() : null}
            {view === 'config' ? renderConfig() : null}
            {view === 'day' ? renderDay() : null}
          </div>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}
