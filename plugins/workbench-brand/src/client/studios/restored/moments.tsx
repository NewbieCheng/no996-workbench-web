/**
 * 朋友圈快捷创作（直连官方 AI 文本执行 + 空间业务存储）。
 *
 * 按《六页交互原型》朋友圈页重做：上方左边一个素材输入框、右边输入建议；
 * 下方并排「日常分享 / 观点表达」两版候选，支持换一批、逐版编辑、复制、采纳；
 * 底部发布安排只收纳被采纳的版本并标注建议时间，手动发布、绝不自动发送。
 *
 * 执行契约说明：现有官方动作 `moments:day` 仍只校验「单条 {date,topic,body}」，
 * 因此一次点击依次执行两次该动作（copyTopic 标注版本），拼成一对候选；
 * 任一版失败都保留上一批成功结果。旧周计划/重排/排期表单分支已删除；
 * 旧草稿（config/copyItems/planItems）在 normalize 时只读映射为新结构。
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  CalendarDays,
  Check,
  Copy,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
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
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import { StudioFormField } from './shared/studio-ui.tsx'
import type { StudioContext, StudioExecutionInput, StudioPageProps, StudioReference } from '../types.ts'

/* ---------- 本地日期工具（纯函数，SSR 安全） ---------- */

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

interface WeekRange {
  readonly weekStart: string
  readonly weekEnd: string
  readonly dates: readonly string[]
}

function weekRange(anchor: Date): WeekRange {
  const monday = startOfWeek(anchor)
  const dates: string[] = []
  for (let index = 0; index < 7; index += 1) {
    const day = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index)
    dates.push(toDateKey(day))
  }
  return { weekStart: dates[0] ?? '', weekEnd: dates[6] ?? '', dates }
}

function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = parseDateKey(value)
  return !Number.isNaN(parsed.getTime()) && toDateKey(parsed) === value
}

/** 下一个建议发布时间：今天 20:00（已过则明天），与已有安排冲突时顺延到次日 20:00。 */
function nextSlotTime(existing: readonly string[]): string {
  const taken = new Set(existing)
  const candidate = new Date()
  candidate.setHours(20, 0, 0, 0)
  if (candidate.getTime() <= Date.now()) candidate.setDate(candidate.getDate() + 1)
  const format = (date: Date): string =>
    `${toDateKey(date)}T${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const value = format(candidate)
    if (!taken.has(value)) return value
    candidate.setDate(candidate.getDate() + 1)
    candidate.setHours(20, 0, 0, 0)
  }
  return format(candidate)
}

function formatSlotLabel(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value)
  if (!match) return value
  return `${match[2]}月${match[3]}日 ${match[4]}:${match[5]}`
}

/* ---------- 草稿模型（新结构 + 旧结构只读映射） ---------- */

type MomentKind = 'daily' | 'opinion' | 'manual'

const KIND_LABEL: Readonly<Record<MomentKind, string>> = {
  daily: '日常分享',
  opinion: '观点表达',
  manual: '已采纳文案',
}

interface MomentCandidate {
  readonly batchId: string
  readonly kind: Exclude<MomentKind, 'manual'>
  readonly body: string
}

interface MomentSchedule {
  readonly id: string
  readonly sourceKey: string
  readonly kind: MomentKind
  readonly body: string
  /** datetime-local 值（yyyy-mm-ddThh:mm），只是建议时间，页面不会自动发送。 */
  readonly scheduledAt: string
}

interface MomentsDraft {
  readonly idea: string
  readonly personaRefId: string
  readonly productRefId: string
  readonly candidates: readonly MomentCandidate[]
  readonly schedules: readonly MomentSchedule[]
}

type MomentsRunState = 'idle' | 'running' | 'cancelled' | 'error' | 'done'

function validRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && Array.isArray(refs) && refs.some((ref) => ref.id === candidate)
    ? candidate
    : ''
}

function cleanText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.slice(0, max) : ''
}

function normalizeMomentsDraft(
  raw: unknown,
  products: readonly StudioReference[],
  personas: readonly StudioReference[],
): MomentsDraft {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const isNewShape =
    typeof value.idea === 'string' || Array.isArray(value.schedules) || Array.isArray(value.candidates)
  const productRefId = validRefId(products, value.productRefId)
  const personaRefId = validRefId(personas, value.personaRefId)

  if (isNewShape) {
    const candidates: MomentCandidate[] = []
    const rawCandidates = Array.isArray(value.candidates) ? value.candidates : []
    for (const item of rawCandidates.slice(0, 2)) {
      if (!item || typeof item !== 'object') continue
      const record = item as Partial<MomentCandidate>
      const body = cleanText(record.body, 5000).trim()
      if (!body || (record.kind !== 'daily' && record.kind !== 'opinion')) continue
      candidates.push({
        batchId: cleanText(record.batchId, 80) || 'legacy-batch',
        kind: record.kind,
        body,
      })
    }
    const schedules: MomentSchedule[] = []
    const seen = new Set<string>()
    const rawSchedules = Array.isArray(value.schedules) ? value.schedules : []
    for (const item of rawSchedules.slice(0, 500)) {
      if (!item || typeof item !== 'object') continue
      const record = item as Partial<MomentSchedule>
      const id = cleanText(record.id, 120).trim()
      const body = cleanText(record.body, 5000).trim()
      const scheduledAt = cleanText(record.scheduledAt, 20)
      if (!id || !body || seen.has(id) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduledAt)) continue
      seen.add(id)
      schedules.push({
        id,
        sourceKey: cleanText(record.sourceKey, 160),
        kind: record.kind === 'daily' || record.kind === 'opinion' ? record.kind : 'manual',
        body,
        scheduledAt,
      })
    }
    return {
      idea: cleanText(value.idea, 1200),
      personaRefId,
      productRefId,
      candidates,
      schedules,
    }
  }

  /* 旧草稿只读映射：businessPurpose → 素材输入；copyItems → 发布安排；planItems 选题兜底。 */
  const legacy = value as {
    config?: {
      businessPurpose?: unknown
      coreTasks?: unknown
      productRefId?: unknown
      personaRefId?: unknown
    }
    copyItems?: unknown
    planItems?: unknown
  }
  const schedules: MomentSchedule[] = []
  const seenCopy = new Set<string>()
  const rawCopies = Array.isArray(legacy.copyItems) ? legacy.copyItems : []
  rawCopies.slice(0, 500).forEach((item, index) => {
    if (!item || typeof item !== 'object') return
    const record = item as { id?: unknown; date?: unknown; body?: unknown }
    const id = cleanText(record.id, 120).trim()
    const body = cleanText(record.body, 5000).trim()
    if (!id || !body || seenCopy.has(id)) return
    seenCopy.add(id)
    const date = isValidDateKey(record.date) ? record.date : toDateKey(new Date())
    schedules.push({
      id: `legacy-${id}`,
      sourceKey: '',
      kind: 'manual',
      body,
      scheduledAt: `${date}T20:00`,
    })
    void index
  })
  const plannedTexts = new Set(schedules.map((item) => item.body))
  const rawPlans = Array.isArray(legacy.planItems) ? legacy.planItems : []
  for (const item of rawPlans.slice(0, 500)) {
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; date?: unknown; topic?: unknown }
    const topic = cleanText(record.topic, 500).trim()
    const id = cleanText(record.id, 120).trim()
    if (!topic || !id || plannedTexts.has(topic)) continue
    plannedTexts.add(topic)
    const date = isValidDateKey(record.date) ? record.date : toDateKey(new Date())
    schedules.push({
      id: `legacy-plan-${id}`,
      sourceKey: '',
      kind: 'manual',
      body: topic,
      scheduledAt: `${date}T20:00`,
    })
  }
  const idea = cleanText(legacy.config?.businessPurpose, 1200) || cleanText(legacy.config?.coreTasks, 1200)
  return {
    idea,
    personaRefId: validRefId(personas, legacy.config?.personaRefId) || personaRefId,
    productRefId: validRefId(products, legacy.config?.productRefId) || productRefId,
    candidates: [],
    schedules,
  }
}

function momentsTitleOf(data: MomentsDraft): string {
  const idea = data.idea.trim()
  return idea ? `朋友圈 · ${idea.slice(0, 40)}` : '朋友圈快捷创作草稿'
}

function momentsSummaryOf(data: MomentsDraft): string {
  return `${data.schedules.length} 条待发布安排`
}

function scopeKeyOf(context: StudioContext | undefined): string {
  return [context?.spaceId ?? '', context?.projectId ?? '', context?.projectName ?? ''].join('::')
}

/* 输入建议与示例只用于启发本次输入；点击「套用示例」才会写入输入框。 */
const MOMENTS_TIPS = [
  '今天做了什么？有什么新感受？比如，聊聊你完成的一件小事和当时的心情。',
  '最近有人问了你什么问题？写下你的回答，分享一个马上能用的小方法。',
  '今天工作里有什么意外收获？说说一个让你改变想法的瞬间。',
] as const

const MOMENTS_EXAMPLES = [
  '今天把一件重复的小事整理成了固定步骤，省下几分钟，也少了一点手忙脚乱。先记下来，回头看看哪一步起了作用。',
  '朋友问我怎么坚持记录，我的办法是先只写三行：发生了什么、怎么想的、下次怎么做。',
  '今天开会时随口说的一段话被记了下来，回头看比坐在电脑前硬写自然多了。想聊聊为什么我越来越喜欢只有一个输入框的工具。',
] as const

const IDEA_MAX_LENGTH = 1200

/* ---------- 候选卡片 ---------- */

interface CandidateCardProps {
  readonly kindLabel: string
  readonly versionLabel: string
  readonly body: string
  readonly adopted: boolean
  readonly disabled: boolean
  readonly onSave: (body: string) => void
  readonly onToggleAdopt: (adopted: boolean) => void
  readonly onCopy: () => void
}

function CandidateCard({
  kindLabel,
  versionLabel,
  body,
  adopted,
  disabled,
  onSave,
  onToggleAdopt,
  onCopy,
}: CandidateCardProps) {
  const uid = useId()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(body)

  useEffect(() => {
    if (!editing) setDraft(body)
  }, [body, editing])

  const finishEdit = (): void => {
    const trimmed = draft.trim()
    if (!trimmed) return
    onSave(trimmed)
    setEditing(false)
  }

  return (
    <article className="mm-contentCard">
      <header className="mm-contentCard__head">
        <span className="mm-contentCard__order">
          {kindLabel} · {versionLabel}
        </span>
        <span className="mm-demoChip">{adopted ? '已采纳' : '候选'}</span>
      </header>
      {editing ? (
        <div className="mm-form">
          <label className="mm-srOnly" htmlFor={`${uid}-body`}>
            {kindLabel}正文（编辑中）
          </label>
          <textarea
            id={`${uid}-body`}
            className="mm-textarea"
            aria-label={`${kindLabel}正文（编辑中）`}
            rows={6}
            maxLength={5000}
            value={draft}
            disabled={disabled}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="mm-form__actions">
            <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" disabled={disabled} onClick={() => setEditing(false)}>
              取消
            </button>
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--soft"
              disabled={disabled || !draft.trim()}
              onClick={finishEdit}
            >
              <Check size={12} aria-hidden="true" />
              完成编辑
            </button>
          </div>
        </div>
      ) : (
        <p className="mm-contentCard__body">{body}</p>
      )}
      {!editing ? (
        <footer className="mm-contentCard__foot">
          <label className="mm-contentCard__current">
            <input
              type="checkbox"
              checked={adopted}
              disabled={disabled}
              aria-label={`采纳${kindLabel}`}
              onChange={(event) => onToggleAdopt(event.target.checked)}
            />
            <span>{adopted ? '已采纳' : '采纳'}</span>
          </label>
          <div className="mm-contentCard__actions">
            <button
              type="button"
              className="mm-btn mm-btn--sm mm-btn--ghost"
              disabled={disabled}
              onClick={() => {
                setDraft(body)
                setEditing(true)
              }}
            >
              <Pencil size={12} aria-hidden="true" />
              编辑
            </button>
            <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" disabled={disabled} onClick={onCopy}>
              <Copy size={12} aria-hidden="true" />
              复制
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

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const uid = useId()

  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  useStudioDeliveryHistoryFocus('moments', () => setPageView('history'))
  const history = useStudioHistory<MomentsDraft>(context, 'moments')

  const [idea, setIdea] = useState(() => (typeof prefill?.topic === 'string' ? prefill.topic.slice(0, IDEA_MAX_LENGTH) : ''))
  const [personaRefId, setPersonaRefId] = useState(
    () =>
      validRefId(personas, prefill?.personaRefId) ||
      validRefId(personas, context?.defaultPersonaId ?? undefined),
  )
  const [productRefId, setProductRefId] = useState(
    () =>
      validRefId(products, prefill?.productRefId) ||
      validRefId(products, context?.defaultProductId ?? undefined),
  )
  const [candidates, setCandidates] = useState<readonly MomentCandidate[]>([])
  const [schedules, setSchedules] = useState<readonly MomentSchedule[]>([])
  const [tipIndex, setTipIndex] = useState(0)
  const [runState, setRunState] = useState<MomentsRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [composing, setComposing] = useState(false)

  const scheduleSeq = useRef(0)
  const ideaInputRef = useRef<HTMLTextAreaElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: MomentsDraft } | null>(null)
  historyRef.current = history

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productRefId) ?? null,
    [productRefId, products],
  )
  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === personaRefId) ?? null,
    [personaRefId, personas],
  )
  const productOptions = [
    { value: '', label: '不关联产品' },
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

  const sortedSchedules = useMemo(
    () => [...schedules].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
    [schedules],
  )

  const studioReady = context?.execution?.status().state === 'ready'
  const executionReason = context?.execution?.status().reason ?? ''
  const running = runState === 'running'
  const canGenerate = Boolean(idea.trim()) && studioReady && !running

  /* ---------- 草稿持久化（空间业务存储，1 秒防抖自动保存） ---------- */

  const snapshot = useMemo<MomentsDraft>(
    () => ({ idea, personaRefId, productRefId, candidates, schedules }),
    [idea, personaRefId, productRefId, candidates, schedules],
  )
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback(
    (raw: unknown): MomentsDraft => {
      const next = normalizeMomentsDraft(raw, products, personas)
      setIdea(next.idea)
      setPersonaRefId(next.personaRefId)
      setProductRefId(next.productRefId)
      setCandidates(next.candidates)
      setSchedules(next.schedules)
      lastSavedJsonRef.current = JSON.stringify(next)
      return next
    },
    [personas, products],
  )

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

  const persistSnapshot = useCallback(async (json: string, data: MomentsDraft): Promise<boolean> => {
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
          { kind: 'manual' },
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
      void persistSnapshot(snapshotJson, snapshot)
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(momentsTitleOf(snapshot), snapshot, momentsSummaryOf(snapshot), {
      kind: 'manual',
    })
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
    const adopted = normalizeMomentsDraft(entry.data, products, personas)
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
    const opened = actions.openSession(sessionId, '朋友圈快捷创作 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<MomentsDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeMomentsDraft(entry.data, products, personas)
    const text = old.schedules[0]?.body || old.candidates[0]?.body || old.idea
    if (!text.trim()) {
      notify(actions, '这条历史记录没有可引用的文本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text.trim())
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

  /* ---------- 官方 AI 执行：一次点击，两次 moments:day（日常分享 / 观点表达） ---------- */

  const runVariant = async (
    kind: Exclude<MomentKind, 'manual'>,
    base: { idea: string; persona: StudioReference | null; product: StudioReference | null },
    controller: AbortController,
  ): Promise<string> => {
    const adapter = context?.execution
    if (!adapter) throw Error('当前宿主未提供 AI 执行入口')
    const today = toDateKey(new Date())
    const range = weekRange(new Date())
    const kindInstruction = kind === 'daily' ? '【日常分享版】' : '【观点表达版】'
    const params: Record<string, string> = {
      weekStart: range.weekStart,
      weekEnd: range.weekEnd,
      date: today,
      copyTopic: `${kindInstruction}${base.idea}`,
      dayPlan: '[]',
      mode: 'daily',
      activityName: '',
      businessPurpose: base.idea,
      coreTasks: '',
      splitByDay: 'false',
      perWeek: '1',
      perDay: '1/1/1/1/1/1/1',
    }
    const form = {
      topic: base.idea,
      productRefId: base.product?.id ?? '',
      productText: base.product ? `${base.product.label}${base.product.version ? `（${base.product.version}）` : ''}` : '',
      personaRefId: base.persona?.id ?? '',
      personaText: base.persona ? `${base.persona.label}${base.persona.version ? `（${base.persona.version}）` : ''}` : '',
      goal: '',
      platform: '朋友圈',
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'moments',
      actionId: 'moments:day',
      methodId: 'moments',
      mode: 'generate',
      form,
      product: base.product,
      persona: base.persona,
      goal: '',
      goalLabel: '',
      platform: '朋友圈',
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    const outcome = await submitStudioAction(adapter, input, {
      signal: controller.signal,
      timeoutMs: context?.executionTimeoutMs ?? 120_000,
    })
    if (controller.signal.aborted || outcome.status === 'cancelled') throw Error('__cancelled__')
    if (outcome.status === 'accepted' || outcome.status === 'processing') {
      throw Error(outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。')
    }
    if (outcome.status !== 'completed') throw Error(outcome.error || outcome.message || '执行失败')
    if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整的朋友圈候选')
    const parsed = JSON.parse(outcome.items[0]?.text ?? '') as { date?: unknown; body?: unknown }
    const body = typeof parsed.body === 'string' ? parsed.body.trim().slice(0, 5000) : ''
    if (!body || parsed.date !== today) throw Error('候选内容不完整')
    return body
  }

  const handleGenerate = async (): Promise<void> => {
    if (running || abortRef.current) return
    const ideaText = idea.trim()
    if (!ideaText) {
      notify(actions, '先写下一点想法吧', 'warning')
      ideaInputRef.current?.focus()
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写或仅带到对话。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const base = { idea: ideaText, persona: selectedPersona, product: selectedProduct }
    const startedWith = JSON.stringify({ idea: base.idea, personaRefId, productRefId })
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在生成两版朋友圈文案（仅文本）…')
    setHandoffState('idle')

    const kinds: readonly Exclude<MomentKind, 'manual'>[] = ['daily', 'opinion']
    const results = new Map<Exclude<MomentKind, 'manual'>, string>()
    const failures: string[] = []
    try {
      for (const kind of kinds) {
        try {
          const body = await runVariant(kind, base, controller)
          results.set(kind, body)
        } catch (error) {
          if (error instanceof Error && error.message === '__cancelled__') throw error
          failures.push(KIND_LABEL[kind])
        }
        if (controller.signal.aborted) throw Error('__cancelled__')
        if (JSON.stringify({ idea: ideaText, personaRefId, productRefId }) !== startedWith) {
          throw Error('生成期间输入已变化，请重新生成')
        }
      }
    } catch (error) {
      if (error instanceof Error && error.message === '__cancelled__') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
      abortRef.current = null
      return
    }

    try {
      if (results.size === 0) throw Error(`${failures.join('、')} 生成失败，上一批候选已保留`)
      const batchId = `batch-${Date.now()}`
      const nextCandidates: MomentCandidate[] = kinds
        .filter((kind) => results.has(kind))
        .map((kind) => ({ batchId, kind, body: results.get(kind) ?? '' }))
      const nextSnapshot: MomentsDraft = { ...snapshot, candidates: nextCandidates }
      setCandidates(nextCandidates)
      const note =
        failures.length > 0
          ? `已生成 ${nextCandidates.length} 版（${failures.join('、')}未成功，可再点换一批重试）。`
          : '已生成日常分享与观点表达两版。可逐版编辑、复制或采纳；采纳后会进入下方发布安排。'
      setRunState('done')
      setRunMessage(note)
      notify(actions, note, 'ok')
      if (context?.studioStorage) {
        void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '执行失败'
      setRunState('error')
      setRunMessage(`执行失败：${message}。现有草稿未改变。`)
      notify(actions, `执行失败：${message}`, 'error')
    } finally {
      abortRef.current = null
    }
  }

  /* ---------- 候选编辑 / 采纳 / 发布安排 ---------- */

  const candidateKey = (candidate: MomentCandidate): string => `${candidate.batchId}:${candidate.kind}`

  const saveCandidateBody = (candidate: MomentCandidate, body: string): void => {
    setCandidates((previous) =>
      previous.map((item) => (candidateKey(item) === candidateKey(candidate) ? { ...item, body } : item)),
    )
    const key = candidateKey(candidate)
    setSchedules((previous) =>
      previous.map((item) => (item.sourceKey === key ? { ...item, body } : item)),
    )
    setHandoffState('idle')
    notify(actions, '已保存修改。', 'ok')
  }

  const toggleAdopt = (candidate: MomentCandidate, adopt: boolean): void => {
    const key = candidateKey(candidate)
    if (adopt) {
      if (!candidate.body.trim()) {
        notify(actions, '请先补充文案再采纳。', 'warning')
        return
      }
      scheduleSeq.current += 1
      const item: MomentSchedule = {
        id: `sched-${scheduleSeq.current}-${Date.now()}`,
        sourceKey: key,
        kind: candidate.kind,
        body: candidate.body,
        scheduledAt: nextSlotTime(schedules.map((schedule) => schedule.scheduledAt)),
      }
      setSchedules((previous) => [...previous, item])
      notify(actions, `已采纳${KIND_LABEL[candidate.kind]}，已加入发布安排。`, 'ok')
    } else {
      setSchedules((previous) => previous.filter((item) => item.sourceKey !== key))
      notify(actions, `已取消采纳${KIND_LABEL[candidate.kind]}，发布安排中已移除。`, 'info')
    }
    setHandoffState('idle')
  }

  const updateScheduleTime = (id: string, scheduledAt: string): void => {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduledAt)) return
    setSchedules((previous) => previous.map((item) => (item.id === id ? { ...item, scheduledAt } : item)))
  }

  const removeSchedule = (id: string): void => {
    setSchedules((previous) => previous.filter((item) => item.id !== id))
    notify(actions, '已移除该条发布安排。', 'info')
  }

  const copyCandidate = async (candidate: MomentCandidate): Promise<void> => {
    const result = await copyTextToClipboard(candidate.body.trim())
    notify(actions, result.ok ? '文案已复制' : result.error || '复制失败，请手动选取文字复制。', result.ok ? 'ok' : 'warning')
  }

  const clearIdea = (): void => {
    if (running) {
      notify(actions, '正在生成中，请先取消本次执行再清空输入。', 'warning')
      return
    }
    setIdea('')
    setHandoffState('idle')
    ideaInputRef.current?.focus()
  }

  const applyExample = (): void => {
    if (running) {
      notify(actions, '正在生成中，请先取消本次执行再替换输入。', 'warning')
      return
    }
    const example = MOMENTS_EXAMPLES[tipIndex] ?? MOMENTS_EXAMPLES[0] ?? ''
    if (!example) return
    const current = idea.trim()
    if (
      current &&
      current !== example &&
      typeof window !== 'undefined' &&
      !window.confirm('套用示例会替换当前输入框里的内容；候选文案与发布安排不会改变。继续吗？')
    ) {
      return
    }
    setIdea(example)
    setHandoffState('idle')
    ideaInputRef.current?.focus()
  }

  /* ---------- 带入 AI 对话（次级入口） ---------- */

  const handoffAvailable = Boolean(actions?.bringToConversation)
  const draftText = useMemo(() => {
    const lines: string[] = ['朋友圈快捷创作 · 本地草稿']
    if (idea.trim()) lines.push(`素材输入：${idea.trim()}`)
    if (selectedPersona) lines.push(`人设：${selectedPersona.label}`)
    if (selectedProduct) lines.push(`产品：${selectedProduct.label}`)
    for (const candidate of candidates) {
      lines.push('', `${KIND_LABEL[candidate.kind]}（候选）：\n${candidate.body}`)
    }
    if (schedules.length > 0) {
      lines.push('', '发布安排（手动发布）：')
      for (const item of sortedSchedules) {
        lines.push(`- ${formatSlotLabel(item.scheduledAt)} · ${KIND_LABEL[item.kind]}：${item.body}`)
      }
    }
    return lines.join('\n')
  }, [idea, selectedPersona, selectedProduct, candidates, schedules, sortedSchedules])

  const canHandoff = handoffAvailable && Boolean(idea.trim() || candidates.length > 0 || schedules.length > 0)

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending' || running) return
    setHandoffState('sending')
    const ok = await handoffDraft(actions, {
      pageId: 'moments',
      methodId: 'moments',
      title: momentsTitleOf(snapshot),
      draftText,
      context,
      items: [
        ...candidates.map((item) => ({ id: candidateKey(item), text: item.body })),
        ...schedules.map((item) => ({ id: item.id, text: item.body })),
      ],
      selectedItemIds: [],
      targetItemId: null,
      mode: 'generate',
    })
    if (ok) {
      setHandoffState('done')
      notify(actions, '仅已将朋友圈草稿带到 AI 对话，请在官方对话中确认是否发送。', 'ok')
    } else {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；本地草稿已保留。', 'error')
    }
  }

  const heroHint = !studioReady
    ? `AI 执行未就绪：${executionReason || '当前宿主未提供 AI 执行入口'}。可先编辑已有候选，或仅把草稿带到 AI 对话。`
    : !idea.trim()
      ? '先写下一点想法，再点击生成朋友圈文案。'
      : ''

  const candidateFor = (kind: Exclude<MomentKind, 'manual'>): MomentCandidate | undefined =>
    candidates.find((candidate) => candidate.kind === kind)

  const isAdopted = (candidate: MomentCandidate): boolean =>
    schedules.some((item) => item.sourceKey === candidateKey(candidate))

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
              ariaLabel="朋友圈快捷创作视图"
            />
          }
          compact={
            <StudioViewCompactSelect
              view={pageView}
              onChange={setPageView}
              historyCount={history.entries.length}
              ariaLabel="朋友圈快捷创作视图"
            />
          }
          actions={
            <span className="mm-badge">
              {selectedPersona ? `人设：${selectedPersona.label}` : '本地草稿 · 手动发布'}
            </span>
          }
          onBack={actions?.onBack}
        />

        <RestoredBody defaultWidth={1200} minWidth={720} className="mm-page__body">
          {pageView === 'history' ? (
            <div role="tabpanel" aria-label="朋友圈快捷创作历史">
              <StudioHistoryView
                pageLabel="朋友圈快捷创作"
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
                <section className="mm-hero" aria-labelledby={`${uid}-composerTitle`}>
                  <header className="mm-hero__head">
                    <div className="mm-hero__heading">
                      <h2 id={`${uid}-composerTitle`} className="mm-hero__title">
                        今天想发点什么？
                      </h2>
                    </div>
                    <span className="mm-badge">手动发布，不会自动发送</span>
                  </header>

                  <div className="mm-grid2">
                    <StudioFormField label="人设（可选）">
                      <RestoredSelect
                        id={`${uid}-persona`}
                        ariaLabel="关联人设"
                        variant="field"
                        value={personaRefId}
                        options={personaOptions}
                        onChange={(value) => {
                          setPersonaRefId(value)
                          setHandoffState('idle')
                        }}
                      />
                    </StudioFormField>
                    <StudioFormField label="产品（可不关联）">
                      <RestoredSelect
                        id={`${uid}-product`}
                        ariaLabel="关联产品"
                        variant="field"
                        value={productRefId}
                        options={productOptions}
                        onChange={(value) => {
                          setProductRefId(value)
                          setHandoffState('idle')
                        }}
                      />
                    </StudioFormField>
                  </div>

                  <div className="mm-hero__grid">
                    <div className="mm-hero__input">
                      <StudioFormField label="素材输入" hint="写下今天的经历、一个观点，或直接粘贴一段素材；一次生成日常分享与观点表达两版。">
                        <textarea
                          ref={ideaInputRef}
                          id={`${uid}-idea`}
                          className="mm-textarea mm-hero__textarea"
                          aria-label="朋友圈素材"
                          data-moments-idea-input=""
                          rows={5}
                          maxLength={IDEA_MAX_LENGTH}
                          value={idea}
                          placeholder="写下今天的经历、一个观点，或者直接粘贴一段素材…"
                          onChange={(event) => {
                            setIdea(event.target.value)
                            setHandoffState('idle')
                          }}
                        />
                      </StudioFormField>
                      <div className="mm-hero__meta">
                        <button
                          type="button"
                          className="mm-btn mm-btn--sm mm-btn--ghost"
                          data-moments-idea-clear=""
                          disabled={!idea || running}
                          onClick={clearIdea}
                        >
                          <Trash2 size={12} aria-hidden="true" />
                          清空
                        </button>
                        <span className="mm-fieldHint">
                          {idea.length} / {IDEA_MAX_LENGTH}
                        </span>
                      </div>
                    </div>

                    <aside className="mm-ideaSide" aria-label="输入建议">
                      <div className="mm-ideaSide__head">
                        <Sparkles size={14} aria-hidden="true" />
                        <span>输入建议</span>
                      </div>
                      <p className="mm-ideaSide__tip">{MOMENTS_TIPS[tipIndex]}</p>
                      <div className="mm-ideaSide__actions">
                        <button type="button" className="mm-btn mm-btn--sm mm-btn--ghost" disabled={running} onClick={applyExample}>
                          套用示例
                        </button>
                        <button
                          type="button"
                          className="mm-btn mm-btn--sm mm-btn--ghost"
                          disabled={running}
                          onClick={() => setTipIndex((index) => (index + 1) % MOMENTS_TIPS.length)}
                        >
                          <RefreshCw size={12} aria-hidden="true" />
                          换一个
                        </button>
                      </div>
                    </aside>
                  </div>

                  <div className="mm-hero__actions">
                    <div className="mm-runGroup">
                      <button
                        type="button"
                        className="mm-btn mm-btn--primary"
                        data-moments-primary=""
                        data-moments-run-state={runState}
                        disabled={!canGenerate}
                        aria-busy={running || undefined}
                        title={!studioReady ? executionReason || '当前宿主未提供 AI 执行入口' : !idea.trim() ? '先写下一点想法吧' : '生成日常分享与观点表达两版'}
                        onClick={() => void handleGenerate()}
                      >
                        <Sparkles size={14} aria-hidden="true" />
                        <span>{running ? '正在生成两版文案…' : '生成朋友圈文案'}</span>
                      </button>
                      {running ? (
                        <button type="button" className="mm-btn mm-btn--ghost" onClick={() => abortRef.current?.abort()}>
                          取消执行
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="mm-btn mm-btn--ghost"
                        data-moments-handoff=""
                        data-handoff-state={handoffAvailable ? handoffState : 'unavailable'}
                        disabled={!canHandoff || handoffState === 'sending' || running}
                        title={!handoffAvailable ? '宿主未提供 AI 对话交接能力' : '仅把当前草稿带到官方 AI 对话，不自动发送'}
                        onClick={() => void handleHandoff()}
                      >
                        {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                      </button>
                    </div>
                  </div>

                  <div className="mm-statusRegion">
                    {heroHint ? (
                      <p className="mm-fieldHint mm-condHint" role="status" aria-live="polite">
                        {heroHint}
                      </p>
                    ) : null}
                    {runState !== 'idle' && runMessage ? (
                      <p
                        className={`mm-handoffMsg${runState === 'error' ? ' is-error' : runState === 'done' ? ' is-ok' : ''}`}
                        role={runState === 'error' ? 'alert' : 'status'}
                        aria-live="polite"
                        data-moments-run-state={runState}
                      >
                        {runMessage}
                      </p>
                    ) : null}
                    {handoffState === 'done' ? (
                      <p className="mm-handoffMsg is-ok" role="status" aria-live="polite">
                        已带入 AI 对话；请在官方对话中确认发送。
                      </p>
                    ) : null}
                    {handoffState === 'error' ? (
                      <p className="mm-handoffMsg is-error" role="status" aria-live="polite">
                        未能带入 AI 对话，本地草稿已保留，可稍后重试。
                      </p>
                    ) : null}
                  </div>
                </section>

                <section aria-labelledby={`${uid}-resultsTitle`}>
                  <header className="mm-resultsHead">
                    <div className="mm-resultsBar">
                      <h2 id={`${uid}-resultsTitle`} style={{ margin: 0 }}>
                        生成结果
                      </h2>
                      <span className="mm-fieldHint">
                        {candidates.length > 0 ? `${candidates.length} 版文案` : '填写素材后生成两版'}
                      </span>
                      <span style={{ marginLeft: 'auto' }}>
                        <button
                          type="button"
                          className="mm-btn mm-btn--sm mm-btn--ghost"
                          disabled={!idea.trim() || running}
                          title={!idea.trim() ? '先写下一点想法吧' : '重新生成两版，保留已采纳安排'}
                          onClick={() => void handleGenerate()}
                        >
                          <RefreshCw size={12} aria-hidden="true" />
                          换一批
                        </button>
                      </span>
                    </div>
                  </header>

                  <div className="mm-copyList" data-moments-copy-list="">
                    {(['daily', 'opinion'] as const).map((kind) => {
                      const candidate = candidateFor(kind)
                      const versionLabel = kind === 'daily' ? '版本 A' : '版本 B'
                      if (!candidate) {
                        return (
                          <article className="mm-contentCard" key={kind}>
                            <header className="mm-contentCard__head">
                              <span className="mm-contentCard__order">
                                {KIND_LABEL[kind]} · {versionLabel}
                              </span>
                              <span className="mm-demoChip">未生成</span>
                            </header>
                            <p className="mm-contentCard__body mm-fieldHint">
                              {idea.trim()
                                ? '点击「生成朋友圈文案」后，这里会出现这一版。'
                                : '先在上方写一点今天的经历或观点，这里会出现这一版。'}
                            </p>
                          </article>
                        )
                      }
                      return (
                        <CandidateCard
                          key={candidateKey(candidate)}
                          kindLabel={KIND_LABEL[kind]}
                          versionLabel={versionLabel}
                          body={candidate.body}
                          adopted={isAdopted(candidate)}
                          disabled={running}
                          onSave={(body) => saveCandidateBody(candidate, body)}
                          onToggleAdopt={(adopt) => toggleAdopt(candidate, adopt)}
                          onCopy={() => void copyCandidate(candidate)}
                        />
                      )
                    })}
                  </div>
                </section>

                {sortedSchedules.length > 0 ? (
                  <section aria-labelledby={`${uid}-scheduleTitle`}>
                    <header className="mm-resultsHead">
                      <div className="mm-resultsBar">
                        <h2 id={`${uid}-scheduleTitle`} style={{ margin: 0 }}>
                          发布安排
                        </h2>
                        <span className="mm-fieldHint">{sortedSchedules.length} 条待发布</span>
                        <span className="mm-fieldHint" style={{ marginLeft: 'auto' }}>
                          手动发布，不会自动发送
                        </span>
                      </div>
                    </header>
                    <ul className="mm-planList">
                      {sortedSchedules.map((item) => (
                        <li key={item.id} className="mm-planItem">
                          <div className="mm-planItem__main">
                            <CalendarDays size={14} aria-hidden="true" />
                            <label>
                              <span className="mm-dirTag">{formatSlotLabel(item.scheduledAt)}</span>
                              <input
                                type="datetime-local"
                                className="mm-input"
                                aria-label={`${KIND_LABEL[item.kind]}建议发布时间`}
                                value={item.scheduledAt}
                                disabled={running}
                                onChange={(event) => updateScheduleTime(item.id, event.target.value)}
                              />
                            </label>
                            <span
                              className="mm-topicText"
                              title={item.body}
                              style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                            >
                              {item.body}
                            </span>
                          </div>
                          <button
                            type="button"
                            className="mm-btn mm-btn--sm mm-btn--ghost mm-btn--danger"
                            aria-label="移除安排"
                            title="移除安排"
                            disabled={running}
                            onClick={() => removeSchedule(item.id)}
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>
            </div>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
