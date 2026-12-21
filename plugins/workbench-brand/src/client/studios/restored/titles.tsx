import { studioBinding, submitStudioAction } from '../studio-action.ts'
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import {
  Check,
  ChevronDown,
  Copy,
  Maximize2,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react'
import restoredCss from './shared/restored.css'
import titlesCss from './titles.css'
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
  type StudioHistoryEntry,
} from './shared/history.tsx'
import type { StudioContext, StudioExecutionInput, StudioPageProps, StudioReference } from '../types.ts'

const PLATFORMS = ['小红书', '抖音', '公众号', 'B站'] as const
type TitlePlatform = (typeof PLATFORMS)[number]

const PAGE_VIEW_OPTIONS = [
  { value: 'work', label: '创作' },
  { value: 'history', label: '历史' },
] as const

const PLATFORM_ALIASES: Readonly<Record<string, TitlePlatform>> = {
  xiaohongshu: '小红书',
  douyin: '抖音',
  wechat: '公众号',
  bilibili: 'B站',
  b站: 'B站',
  小红书: '小红书',
  抖音: '抖音',
  公众号: '公众号',
}

const EXAMPLES: ReadonlyArray<{ audience: string; topic: string; platform: TitlePlatform; tone: number }> = [
  { audience: '上班族', topic: '早八通勤穿搭', platform: '小红书', tone: 50 },
  { audience: '新手博主', topic: '短视频选题流程', platform: '抖音', tone: 65 },
  { audience: '职场新人', topic: '三个月减脂记录', platform: 'B站', tone: 40 },
]

interface RelayStage {
  readonly id: string
  readonly order: number
  readonly roleName: string
  readonly roleTag: string
  readonly principle: string
}

/** 与 main 分支 `TITLES_STAGES` 对齐的角色说明；这里只作待接入的流程展示。 */
const RELAY_STAGES: readonly RelayStage[] = [
  {
    id: 'understander',
    order: 1,
    roleName: '理解员',
    roleTag: 'AI',
    principle: '把用户的一句话拆成结构化要点，明确痛点与目标，统一后续角色输入边界。',
  },
  {
    id: 'formula',
    order: 2,
    roleName: '句式库',
    roleTag: '内置库',
    principle: '句式来自代码内置的可审计词表，不让模型凭空编造句式与历史表现。',
  },
  {
    id: 'retriever',
    order: 3,
    roleName: '取词员',
    roleTag: '检索',
    principle: '真实联网检索主题相关的公开资料，作为标题里数字与说法的唯一事实来源；检索不到就不编。',
  },
  {
    id: 'writer',
    order: 4,
    roleName: '写手',
    roleTag: 'AI',
    principle: '只用句式库里的句式与检索到的事实来写，严格执行平台字数上限。',
  },
  {
    id: 'hardcheck',
    order: 5,
    roleName: '硬校验',
    roleTag: '纯算法',
    principle: '字数、违禁词、绝对化用语、无依据数字由代码判定，不通过的直接进必改清单。',
  },
  {
    id: 'reviewer',
    order: 6,
    roleName: '评审',
    roleTag: '独立 AI',
    principle: '写评分离：评审是与写手独立的另一位专家，只看草稿与硬校验结果，不给自己打分。',
  },
  {
    id: 'editor',
    order: 7,
    roleName: '编辑',
    roleTag: 'AI 循环',
    principle: '只改被指出问题的标题，其余原样保留；改完回到评审重新打分，越改越好才继续，没起色就收手。',
  },
  {
    id: 'optimizer',
    order: 8,
    roleName: '选优',
    roleTag: '纯算法',
    principle: '由本机代码算 Pareto 前沿：结果确定、可复现，不花积分也不会被随机数影响。',
  },
]

const TONE_STOPS = { min: 0, max: 100, step: 5 } as const

interface ManualTitleItem {
  readonly id: string
  readonly text: string
  readonly origin?: 'manual' | 'ai'
}

interface TitlesDraft {
  readonly audience: string
  readonly topic: string
  readonly platform: TitlePlatform
  readonly toneIntensity: number
  readonly supplement: string
  readonly productRefId: string
  readonly personaRefId: string
  readonly goal: string
  readonly count: string
  readonly items: readonly ManualTitleItem[]
  readonly selectedId: string | null
}

function toneLabelOf(value: number): string {
  if (value < 34) return '克制'
  if (value < 67) return '抓人'
  return '犀利'
}

function resolvePlatform(raw: string | undefined): TitlePlatform {
  if (!raw) return '小红书'
  return PLATFORM_ALIASES[raw.trim()] ?? PLATFORM_ALIASES[raw.trim().toLowerCase()] ?? '小红书'
}

function validRefId(refs: readonly StudioReference[] | undefined, candidate: string | undefined): string {
  if (!candidate || !Array.isArray(refs)) return ''
  return refs.some((ref) => ref.id === candidate) ? candidate : ''
}

function normalizeTitlesDraft(raw: unknown, maxLen: number): TitlesDraft {
  const value = raw && typeof raw === 'object' ? raw as Partial<TitlesDraft> : {}
  const rawItems = Array.isArray(value.items) ? value.items : []
  const seen = new Set<string>()
  const items: ManualTitleItem[] = []
  for (const item of rawItems.slice(0, 100)) {
    if (!item || typeof item !== 'object') continue
    const record = item as { id?: unknown; text?: unknown; origin?: unknown }
    const text = typeof record.text === 'string' ? record.text.trim().slice(0, maxLen) : ''
    const id = typeof record.id === 'string' && record.id.trim() ? record.id.trim().slice(0, 160) : ''
    if (!text || !id || seen.has(id)) continue
    seen.add(id)
    items.push({ id, text, origin: record.origin === 'ai' ? 'ai' : 'manual' })
  }
  const rawTone = Number(value.toneIntensity)
  const selected = typeof value.selectedId === 'string' && items.some((item) => item.id === value.selectedId)
    ? value.selectedId
    : null
  return {
    audience: typeof value.audience === 'string' ? value.audience.slice(0, 200) : '',
    topic: typeof value.topic === 'string' ? value.topic.slice(0, 500) : '',
    platform: resolvePlatform(typeof value.platform === 'string' ? value.platform : undefined),
    toneIntensity: Number.isFinite(rawTone) ? Math.max(0, Math.min(100, rawTone)) : 50,
    supplement: typeof value.supplement === 'string' ? value.supplement.slice(0, 2000) : '',
    productRefId: typeof value.productRefId === 'string' ? value.productRefId.slice(0, 160) : '',
    personaRefId: typeof value.personaRefId === 'string' ? value.personaRefId.slice(0, 160) : '',
    goal: typeof value.goal === 'string' ? value.goal.slice(0, 80) : 'general',
    count: typeof value.count === 'string' && ['3', '5', '8'].includes(value.count) ? value.count : '5',
    items,
    selectedId: selected,
  }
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

export function RestoredTitlesStudio(props: StudioPageProps) {
  const scopeKey = scopeKeyOf(props.context)
  return <TitlesSession key={scopeKey} {...props} />
}

function TitlesSession({ context, actions, injectStyle = true }: StudioPageProps) {
  useRestoredStyle('titles', injectStyle ? `${restoredCss}\n${titlesCss}` : '')

  const method = getStudioMethodConfig('titles')
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const prefillParams = prefill?.params ?? {}
  const uid = useId()

  const countField = method.secondaryFields.find((field) => field.key === 'count')
  const countOptions = countField?.options ?? [
    { value: '3', label: '3 条' },
    { value: '5', label: '5 条' },
    { value: '8', label: '8 条' },
  ]

  const [audience, setAudience] = useState(() => (typeof prefillParams.audience === 'string' ? prefillParams.audience : ''))
  const [topic, setTopic] = useState(() => (typeof prefill?.topic === 'string' ? prefill.topic : ''))
  const [platform, setPlatform] = useState<TitlePlatform>(() => resolvePlatform(prefill?.platform))
  const [toneIntensity, setToneIntensity] = useState(50)
  const [supplement, setSupplement] = useState(() =>
    typeof prefillParams.constraints === 'string' ? prefillParams.constraints : '',
  )
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [productRefId, setProductRefId] = useState(() =>
    validRefId(products, prefill?.productRefId) || validRefId(products, context?.defaultProductId ?? undefined),
  )
  const [personaRefId, setPersonaRefId] = useState(() =>
    validRefId(personas, prefill?.personaRefId) || validRefId(personas, context?.defaultPersonaId ?? undefined),
  )
  const [goal, setGoal] = useState(() =>
    method.goals.some((option) => option.value === prefill?.goal) ? (prefill?.goal as string) : method.defaultGoal,
  )
  const [count, setCount] = useState(() => {
    const requested = prefillParams.count
    return countOptions.some((option) => option.value === requested)
      ? (requested as string)
      : (method.defaultParams.count ?? countOptions[0]?.value ?? '5')
  })

  const [resultView, setResultView] = useState<'list' | 'chart'>('list')
  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  const [items, setItems] = useState<ManualTitleItem[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [zoomed, setZoomed] = useState(false)
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const history = useStudioHistory<TitlesDraft>(context, 'titles')
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)

  const itemSeq = useRef(0)
  const tabRefs = useRef<Record<'list' | 'chart', HTMLButtonElement | null>>({ list: null, chart: null })
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: TitlesDraft } | null>(null)
  historyRef.current = history

  useEffect(() => {
    return () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!zoomed) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setZoomed(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [zoomed])

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productRefId) ?? null,
    [products, productRefId],
  )
  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === personaRefId) ?? null,
    [personas, personaRefId],
  )
  const goalLabel = method.goals.find((option) => option.value === goal)?.label ?? method.goals[0]?.label ?? ''
  const countLabel = countOptions.find((option) => option.value === count)?.label ?? `${count} 条`
  const toneLabel = toneLabelOf(toneIntensity)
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

  const filledDetailCount =
    (supplement.trim() ? 1 : 0) + (selectedProduct ? 1 : 0) + (selectedPersona ? 1 : 0)

  const draftText = useMemo(() => {
    const trimmedAudience = audience.trim()
    const trimmedTopic = topic.trim()
    const trimmedSupplement = supplement.trim()
    if (
      !trimmedAudience &&
      !trimmedTopic &&
      !trimmedSupplement &&
      !selectedProduct &&
      !selectedPersona &&
      items.length === 0
    ) {
      return ''
    }
    const lines: string[] = []
    lines.push(
      trimmedAudience || trimmedTopic
        ? `我想给「${trimmedAudience || '未填写受众'}」写一组「${trimmedTopic || '未填写主题'}」的标题，发在${platform}。`
        : '请帮我写一组爆款标题。',
    )
    lines.push(`标题强度：${toneLabel}（${toneIntensity}/100）`)
    if (trimmedSupplement) lines.push(`补充素材与约束：${trimmedSupplement}`)
    if (selectedProduct) lines.push(`关联产品：${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`)
    if (selectedPersona) lines.push(`关联人设：${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`)
    lines.push(`写作目标：${goalLabel}；候选数量：${countLabel}`)
    if (items.length > 0) {
      lines.push('我的本地标题草稿：')
      items.forEach((item, index) => {
        lines.push(`${index + 1}. ${item.text}`)
      })
    }
    return lines.join('\n')
  }, [
    audience,
    countLabel,
    goalLabel,
    items,
    platform,
    selectedPersona,
    selectedProduct,
    supplement,
    toneIntensity,
    toneLabel,
    topic,
  ])

  const snapshot = useMemo<TitlesDraft>(() => ({
    audience, topic, platform, toneIntensity, supplement,
    productRefId, personaRefId, goal, count, items, selectedId,
  }), [audience, topic, platform, toneIntensity, supplement, productRefId, personaRefId, goal, count, items, selectedId])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestSnapshot = useRef(snapshotJson)
  latestSnapshot.current = snapshotJson
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback((raw: unknown): TitlesDraft => {
    const next = normalizeTitlesDraft(raw, method.itemMaxLength)
    setAudience(next.audience)
    setTopic(next.topic)
    setPlatform(next.platform)
    setToneIntensity(next.toneIntensity)
    setSupplement(next.supplement)
    setProductRefId(validRefId(products, next.productRefId))
    setPersonaRefId(validRefId(personas, next.personaRefId))
    setGoal(method.goals.some((option) => option.value === next.goal) ? next.goal : method.defaultGoal)
    setCount(countOptions.some((option) => option.value === next.count) ? next.count : (method.defaultParams.count ?? countOptions[0]?.value ?? '5'))
    setItems(next.items.map((item) => ({ ...item })))
    setSelectedId(next.selectedId)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [countOptions, method, personas, products])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // The user typed before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      // Empty server scope plus early local typing still needs the first
      // autosave; the only known persisted baseline is the initial snapshot.
      lastSavedJsonRef.current = snapshotJson === initialSnapshotJsonRef.current ? snapshotJson : ''
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: TitlesDraft,
    source?: StudioHistoryEntry<TitlesDraft>['source'],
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
          'titles:current',
          currentData.topic.trim() || currentData.audience.trim() || '爆款标题草稿',
          currentData,
          `${currentData.items.length} 条标题`,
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

  const historyTitle = (): string => topic.trim() || audience.trim() || '爆款标题草稿'

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      historyTitle(),
      snapshot,
      `${items.length} 条标题 · ${platform}`,
      { kind: 'manual' },
    )
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [snapshot, items.length, platform, topic, audience, actions])

  const restoreEntry = (entry: StudioHistoryEntry<TitlesDraft>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<TitlesDraft>): Promise<void> => {
    const adopted = normalizeTitlesDraft(entry.data, method.itemMaxLength)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      adopted.topic || adopted.audience || '采用的标题版本',
      adopted,
      `${adopted.items.length} 条标题 · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }

  const handleContinue = (entry: StudioHistoryEntry<TitlesDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '爆款标题 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<TitlesDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeTitlesDraft(entry.data, method.itemMaxLength)
    const selected = old.items.find((item) => item.id === old.selectedId) ?? old.items[0]
    if (!selected) {
      notify(actions, '这条历史记录没有可选中的标题。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, selected.text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选标题放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选标题，请在官方输入框粘贴后由你发送。'
          : '未能引用所选标题，可恢复版本后手动复制。',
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

  const handleGenerate = async (rewrite: boolean): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写或仅带到对话。', 'warning')
      return
    }
    if (runState === 'running') return
    const target = rewrite ? items.find((item) => item.id === selectedId) ?? null : null
    if (rewrite && !target) {
      notify(actions, '请先选择一条要改写的标题。', 'warning')
      return
    }
    if (!rewrite && (!audience.trim() || !topic.trim())) {
      notify(actions, '请先填写受众与主题。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage(rewrite ? '正在改写所选标题…' : '正在创建官方会话并生成标题…')
    const form = {
      topic: topic.trim() || audience.trim() || '爆款标题草稿',
      productRefId: selectedProduct?.id ?? '',
      productText: selectedProduct ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}` : '',
      personaRefId: selectedPersona?.id ?? '',
      personaText: selectedPersona ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}` : '',
      goal: goalLabel,
      platform,
      params: {
        count, tone: String(toneIntensity), audience: audience.trim(), constraints: supplement.trim(),
      },
    }
    const input: StudioExecutionInput & {actionId:string} = {
      pageId: 'titles', actionId: rewrite ? 'titles:rewrite' : 'titles:generate', methodId: 'titles',
      mode: rewrite ? 'rewrite' : 'generate', form,
      product: selectedProduct ?? null, persona: selectedPersona ?? null,
      goal, goalLabel, platform, params: form.params,
      projectId: context?.projectId ?? null, spaceId: context?.spaceId ?? null,
      ...(target ? { targetItemId: target.id, targetText: target.text } : {}),
    }
    try {
      const outcome = await submitStudioAction(adapter,input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('idle')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        return
      }
      if (outcome.status !== 'completed') {
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        const pending = outcome.status === 'accepted' || outcome.status === 'processing'
        setRunState(failed ? 'error' : pending ? 'pending' : 'idle')
        setRunMessage(outcome.message || outcome.error || '官方执行尚未完成回填，请查看右侧会话。')
        notify(actions, outcome.message || outcome.error || '官方执行尚未完成回填。', failed ? 'error' : 'info')
        return
      }
      if (latestSnapshot.current !== snapshotJson) {
        setRunState('pending')
        setRunMessage('执行期间草稿已改变，未覆盖编辑。请在原会话查看结果。')
        return
      }
      const requestedCount = rewrite ? 1 : Number(count)
      const generated: ManualTitleItem[] = (outcome.items ?? [])
        .map((item, index) => ({
          id: `ai-title-${Date.now()}-${index}`,
          text: typeof item.text === 'string' ? item.text.trim().slice(0, method.itemMaxLength) : '',
          origin: 'ai' as const,
        }))
        .filter((item) => item.text.length > 0)
      if (generated.length !== requestedCount) {
        setRunState('error')
        setRunMessage('官方会话已完成，但没有可回填的有效标题；原稿未改变。')
        notify(actions, '没有可回填的有效标题，原稿未改变。', 'error')
        return
      }
      const editTarget = rewrite ? target : null
      if (editTarget && !window.confirm(`采用改写并仅替换所选标题？\n\n原题：${editTarget.text}\n候选：${generated[0].text}`)) {
        setRunState('done')
        setRunMessage('未采用改写，原题已保留。可在原会话查看候选。')
        return
      }
      const nextItems = editTarget
        ? items.map((item) => item.id === editTarget.id ? { ...item, text: generated[0]!.text, origin: 'ai' as const } : item)
        : [...items.filter((item) => item.origin !== 'ai'), ...generated]
      const nextSelected = editTarget ? editTarget.id : generated[0]!.id
      const nextData: TitlesDraft = { ...snapshot, items: nextItems, selectedId: nextSelected }
      setItems(nextItems)
      setSelectedId(nextSelected)
      const source: StudioHistoryEntry<TitlesDraft>['source'] = {
        kind: 'ai',
        ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      }
      const draftOk = await historyRef.current.saveDraft(
        'titles:current', historyTitle(), nextData,
        `${nextItems.length} 条标题 · ${editTarget ? '局部改写' : '生成结果'}`, source,
      )
      if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextData)
      const saved = await historyRef.current.save(
        historyTitle(), nextData,
        `${nextItems.length} 条标题 · ${editTarget ? '局部改写' : '官方 AI 生成'}`,
        source,
      )
      const countNote = editTarget ? '已改写所选标题，其余标题保持原样。' : `已回填 ${generated.length} 条标题。`
      const savedNote = (saved ? '结果已保存到业务历史。' : '历史保存失败，请勿刷新并重试保存。') + (draftOk ? '' : '草稿未保存，请先核对最新版本。')
      setRunState(saved && draftOk ? 'done' : 'error')
      setRunMessage(`${countNote}${savedNote}`)
      notify(actions, `${countNote}${savedNote}`, saved && draftOk ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('idle')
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

  const canHandoff = Boolean(actions?.bringToConversation) && Boolean(draftText.trim())
  const handoffAvailable = Boolean(actions?.bringToConversation)

  const resetForm = (): void => {
    setAudience('')
    setTopic('')
    setPlatform('小红书')
    setToneIntensity(50)
    setSupplement('')
    setProductRefId('')
    setPersonaRefId('')
    setGoal(method.defaultGoal)
    setCount(method.defaultParams.count ?? countOptions[0]?.value ?? '5')
    setHandoffState('idle')
  }

  const resetAll = (): void => {
    resetForm()
    setItems([])
    setNewTitle('')
    setSelectedId(null)
    setEditingId(null)
    setEditingText('')
    notify(actions, '已重置本页本地草稿。', 'info')
  }

  const applyExample = (example: (typeof EXAMPLES)[number]): void => {
    setAudience(example.audience)
    setTopic(example.topic)
    setPlatform(example.platform)
    setToneIntensity(example.tone)
    setHandoffState('idle')
  }

  const addItem = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const text = newTitle.trim()
    if (!text) {
      notify(actions, '请先输入一条标题草稿。', 'warning')
      return
    }
    if (items.some((item) => item.text === text)) {
      notify(actions, '这条标题草稿已存在。', 'warning')
      return
    }
    itemSeq.current += 1
    const id = `manual-title-${itemSeq.current}`
    setItems((previous) => [...previous, { id, text: text.slice(0, method.itemMaxLength) }])
    setNewTitle('')
    setSelectedId(id)
    setHandoffState('idle')
    notify(actions, '已添加本地标题草稿。', 'ok')
  }

  const startEdit = (item: ManualTitleItem): void => {
    setEditingId(item.id)
    setEditingText(item.text)
  }

  const saveEdit = (event: FormEvent<HTMLFormElement>, id: string): void => {
    event.preventDefault()
    const text = editingText.trim()
    if (!text) {
      notify(actions, '标题内容不能为空。', 'warning')
      return
    }
    setItems((previous) => previous.map((item) => (item.id === id ? { id, text } : item)))
    setEditingId(null)
    setEditingText('')
    setHandoffState('idle')
    notify(actions, '已更新本地标题草稿。', 'ok')
  }

  const removeItem = (id: string): void => {
    setItems((previous) => previous.filter((item) => item.id !== id))
    if (selectedId === id) setSelectedId(null)
    if (editingId === id) {
      setEditingId(null)
      setEditingText('')
    }
    setHandoffState('idle')
    notify(actions, '已删除本地标题草稿。', 'info')
  }

  const handleCopy = async (item: ManualTitleItem): Promise<void> => {
    const ok = await copyText(item.text)
    if (!ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    setCopiedId(item.id)
    if (copyTimer.current) clearTimeout(copyTimer.current)
    copyTimer.current = setTimeout(() => setCopiedId(null), 1800)
    notify(actions, `已复制：${item.text}`, 'ok')
  }

  const handleCopyAll = async (): Promise<void> => {
    if (items.length === 0) return
    const ok = await copyText(items.map((item, index) => `${index + 1}. ${item.text}`).join('\n'))
    if (!ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    notify(actions, `已复制 ${items.length} 条本地标题草稿。`, 'ok')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || !draftText.trim() || handoffState === 'sending') return
    setHandoffState('sending')
    const ok = await handoffDraft(actions, {
      pageId: 'titles',
      methodId: 'titles',
      title: `${topic.trim() || audience.trim() || '标题草稿'} · 爆款标题`,
      draftText,
      context,
      items: items.map((item) => ({ id: item.id, text: item.text })),
      selectedItemIds: selectedId ? [selectedId] : [],
      targetItemId: selectedId,
      mode: 'generate',
    })
    if (ok) {
      setHandoffState('done')
      notify(actions, '已将标题草稿带入 AI 对话，请在官方对话中确认发送。', 'ok')
    } else {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；本地草稿已保留。', 'error')
    }
  }

  const onTabsKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    let next: 'list' | 'chart' = resultView
    if (event.key === 'ArrowLeft') next = resultView === 'list' ? 'chart' : 'list'
    else if (event.key === 'ArrowRight') next = resultView === 'list' ? 'chart' : 'list'
    else if (event.key === 'Home') next = 'list'
    else next = 'chart'
    setResultView(next)
    tabRefs.current[next]?.focus()
  }

  const onPageViewKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') {
      return
    }
    event.preventDefault()
    let next: 'work' | 'history'
    if (event.key === 'Home') next = 'work'
    else if (event.key === 'End') next = 'history'
    else next = pageView === 'work' ? 'history' : 'work'
    setPageView(next)
  }

  const studioReady = context?.execution?.status().state === 'ready'
  const primaryLabel = runState === 'running'
    ? '正在生成标题…'
    : !studioReady
      ? 'AI 执行未就绪'
      : '生成爆款标题'
  const primaryDisabled = !studioReady || runState === 'running' || !audience.trim() || !topic.trim()

  const detailsId = `${uid}-details`
  const listPanelId = `${uid}-panel-list`
  const chartPanelId = `${uid}-panel-chart`
  const listTabId = `${uid}-tab-list`
  const chartTabId = `${uid}-tab-chart`
  const zoomTitleId = `${uid}-zoom-title`
  const pageWorkTabId = `${uid}-page-tab-work`
  const pageHistoryTabId = `${uid}-page-tab-history`
  const pageWorkPanelId = `${uid}-page-panel-work`
  const pageHistoryPanelId = `${uid}-page-panel-history`

  const chartSvg = (viewWidth: number, viewHeight: number) => {
    const padding = { top: 35, right: 40, bottom: 50, left: 55 }
    const innerWidth = viewWidth - padding.left - padding.right
    const innerHeight = viewHeight - padding.top - padding.bottom
    const scaleX = (value: number) => padding.left + ((value - 4) / (12 - 4)) * innerWidth
    const scaleY = (value: number) => padding.top + innerHeight - ((value - 40) / (100 - 40)) * innerHeight
    return (
      <svg viewBox={`0 0 ${viewWidth} ${viewHeight}`} role="img" aria-label="标题进化图坐标轴，当前尚无候选数据">
        <rect
          x={scaleX(8)}
          y={scaleY(100)}
          width={innerWidth - (scaleX(8) - padding.left)}
          height={scaleY(60) - scaleY(100)}
          rx={8}
          className="tl-chart__zone"
        />
        <text x={viewWidth - padding.right - 10} y={padding.top + 22} textAnchor="end" className="tl-chart__better">
          更好 ↗
        </text>
        {[40, 60, 80, 100].map((value) => {
          const y = scaleY(value)
          return (
            <g key={`y-${value}`}>
              <line
                x1={padding.left}
                y1={y}
                x2={viewWidth - padding.right}
                y2={y}
                className="tl-chart__grid"
                strokeDasharray={value === 40 ? undefined : '3 3'}
              />
              <text x={padding.left - 8} y={y + 4} textAnchor="end" className="tl-chart__axis">
                {value}
              </text>
            </g>
          )
        })}
        {[4, 6, 8, 10, 12].map((value) => {
          const x = scaleX(value)
          return (
            <g key={`x-${value}`}>
              <line
                x1={x}
                y1={padding.top}
                x2={x}
                y2={viewHeight - padding.bottom}
                className="tl-chart__grid"
                strokeDasharray={value === 4 ? undefined : '3 3'}
              />
              <text x={x} y={viewHeight - padding.bottom + 18} textAnchor="middle" className="tl-chart__axis">
                {value}%
              </text>
            </g>
          )
        })}
        <text x={padding.left} y={padding.top - 12} className="tl-chart__axis">
          可信度，越往上越好
        </text>
        <text x={viewWidth / 2} y={viewHeight - 12} textAnchor="middle" className="tl-chart__axis">
          预估点击率，越往右越好
        </text>
      </svg>
    )
  }

  const headActions = (
    <>
      <RestoredTopbarBind
        className="tl-headPill"
        active={Boolean(selectedPersona)}
        title={selectedPersona?.hint ?? undefined}
      >
        {selectedPersona ? `已选用人设：${selectedPersona.label}` : '未选用人设'}
      </RestoredTopbarBind>
      <RestoredTopbarStatus className="tl-headPill tl-headPill--draft">
        {history.status === 'ready' ? '草稿自动保存' : history.status === 'error' ? '草稿存储异常' : '本地草稿'}
      </RestoredTopbarStatus>
    </>
  )

  return (
    <RestoredRoot pageId="titles" className="tl-page" labelledBy={`${uid}-title`}>
      <RestoredHeader
        title="爆款标题"
        titleId={`${uid}-title`}
        actions={headActions}
        onBack={actions?.onBack}
        leading={
          <div
            className="tl-viewTabs no996-topbarSeg"
            role="tablist"
            aria-label="爆款标题页面视图"
            onKeyDown={onPageViewKeyDown}
          >
            <button
              type="button"
              role="tab"
              id={pageWorkTabId}
              aria-selected={pageView === 'work'}
              aria-controls={pageWorkPanelId}
              tabIndex={pageView === 'work' ? 0 : -1}
              className={`tl-viewTab${pageView === 'work' ? ' is-active' : ''}`}
              onClick={() => setPageView('work')}
            >
              创作
            </button>
            <button
              type="button"
              role="tab"
              id={pageHistoryTabId}
              aria-selected={pageView === 'history'}
              aria-controls={pageHistoryPanelId}
              tabIndex={pageView === 'history' ? 0 : -1}
              className={`tl-viewTab${pageView === 'history' ? ' is-active' : ''}`}
              onClick={() => setPageView('history')}
            >
              历史
            </button>
          </div>
        }
        compact={
          <RestoredSelect
            variant="topbar"
            ariaLabel="爆款标题页面视图"
            value={pageView}
            options={PAGE_VIEW_OPTIONS}
            onChange={(value) => setPageView(value as 'work' | 'history')}
          />
        }
      />

      <RestoredBody defaultWidth={1120} minWidth={640} innerClassName="tl-page__body">
        {pageView === 'work' ? (
          <div
            id={pageWorkPanelId}
            role="tabpanel"
            aria-labelledby={pageWorkTabId}
            className="tl-work"
          >
        {/* 一句式创作表单 */}
        <form
          className="tl-form"
          aria-label="爆款标题创作表单"
          onCompositionStart={() => setComposing(true)}
          onCompositionEnd={() => setComposing(false)}
          onSubmit={(event) => {
            event.preventDefault()
            if (!primaryDisabled) void handleGenerate(false)
          }}
        >
          {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
            <p role="alert" className="tl-fieldHint" data-titles-persist-error="">
              草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
            </p>
          ) : null}
          <p className="tl-sentence" role="group" aria-label="标题创作意图">
            <span className="tl-sentence__word">我想给</span>
            <span className="tl-inlineWrap">
              <span className="tl-inlineGhost" aria-hidden="true">
                {audience || '上班族'}
              </span>
              <textarea
                className="tl-inlineInput"
                rows={1}
                value={audience}
                maxLength={60}
                placeholder="上班族"
                aria-label="目标受众"
                onChange={(event) => {
                  setAudience(event.target.value.replace(/[\r\n]+/g, ' '))
                  setHandoffState('idle')
                }}
              />
            </span>
            <span className="tl-sentence__word">写一组</span>
            <span className="tl-inlineWrap tl-inlineWrap--wide">
              <span className="tl-inlineGhost" aria-hidden="true">
                {topic || '早八通勤穿搭'}
              </span>
              <textarea
                className="tl-inlineInput"
                rows={1}
                value={topic}
                maxLength={120}
                placeholder="早八通勤穿搭"
                aria-label="标题主题"
                onChange={(event) => {
                  setTopic(event.target.value.replace(/[\r\n]+/g, ' '))
                  setHandoffState('idle')
                }}
              />
            </span>
            <span className="tl-sentence__word">的标题，发在</span>
          </p>

          <div className="tl-metaRow">
            <div className="tl-platformGroup" role="radiogroup" aria-label="发布平台">
              <span className="tl-metaLabel">平台</span>
              {PLATFORMS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={platform === option}
                  className={`tl-pill${platform === option ? ' is-active' : ''}`}
                  onClick={() => {
                    setPlatform(option)
                    setHandoffState('idle')
                  }}
                >
                  {option}
                </button>
              ))}
            </div>
            <div className="tl-toneGroup">
              <span className="tl-metaLabel">强度</span>
              <span className="tl-toneLabel" aria-hidden="true">
                {toneLabel}
              </span>
              <input
                className="tl-toneRange"
                type="range"
                min={TONE_STOPS.min}
                max={TONE_STOPS.max}
                step={TONE_STOPS.step}
                value={toneIntensity}
                style={{ '--tl-tone-fill': `${toneIntensity}%` } as CSSProperties}
                aria-label="标题强度"
                aria-valuetext={`${toneLabel} ${toneIntensity}`}
                onChange={(event) => {
                  setToneIntensity(Number(event.target.value))
                  setHandoffState('idle')
                }}
              />
              <span className="tl-toneValue" aria-hidden="true">
                {toneIntensity}
              </span>
            </div>
          </div>

          <div className="tl-details">
            <button
              type="button"
              className="tl-detailsToggle"
              aria-expanded={detailsOpen}
              aria-controls={detailsId}
              onClick={() => setDetailsOpen((open) => !open)}
            >
              <ChevronDown
                size={15}
                aria-hidden="true"
                className={`tl-detailsChevron${detailsOpen ? ' is-open' : ''}`}
              />
              <span>补充创作素材与约束要求</span>
              {filledDetailCount > 0 ? <span className="tl-detailsBadge">{filledDetailCount}</span> : null}
            </button>
            {detailsOpen ? (
              <div id={detailsId} className="tl-detailsBody">
                <div className="tl-refGrid">
                  <div className="tl-field">
                    <label htmlFor={`${uid}-product`}>产品引用</label>
                    <RestoredSelect
                      id={`${uid}-product`}
                      variant="field"
                      value={productRefId}
                      options={productOptions}
                      onChange={(value) => {
                        setProductRefId(value)
                        setHandoffState('idle')
                      }}
                    />
                  </div>
                  <div className="tl-field">
                    <label htmlFor={`${uid}-persona`}>人设引用</label>
                    <RestoredSelect
                      id={`${uid}-persona`}
                      variant="field"
                      value={personaRefId}
                      options={personaOptions}
                      onChange={(value) => {
                        setPersonaRefId(value)
                        setHandoffState('idle')
                      }}
                    />
                  </div>
                  <div className="tl-field">
                    <label htmlFor={`${uid}-goal`}>写作目标</label>
                    <RestoredSelect
                      id={`${uid}-goal`}
                      variant="field"
                      value={goal}
                      options={method.goals}
                      onChange={(value) => {
                        setGoal(value)
                        setHandoffState('idle')
                      }}
                    />
                  </div>
                  <div className="tl-field">
                    <label htmlFor={`${uid}-count`}>候选数量</label>
                    <RestoredSelect
                      id={`${uid}-count`}
                      variant="field"
                      value={count}
                      options={countOptions}
                      onChange={(value) => {
                        setCount(value)
                        setHandoffState('idle')
                      }}
                    />
                  </div>
                </div>
                <div className="tl-field">
                  <label htmlFor={`${uid}-supplement`}>补充素材与约束</label>
                  <textarea
                    id={`${uid}-supplement`}
                    className="tl-textarea tl-supplement"
                    rows={3}
                    maxLength={600}
                    value={supplement}
                    placeholder="例如：新品上市，突出回甘与办公室冲泡场景；避免绝对化用语。"
                    onChange={(event) => {
                      setSupplement(event.target.value)
                      setHandoffState('idle')
                    }}
                  />
                </div>
                <p className="tl-fieldHint">
                  {products.length === 0 && personas.length === 0
                    ? '当前空间暂未提供可选的产品或人设引用；引用只作为草稿上下文，不会自动读取或注入资料。'
                    : '产品、人设引用只作为草稿上下文，随草稿一并带入 AI 对话；本页不会自动读取资料或注入模型。'}
                </p>
              </div>
            ) : null}
          </div>

          <div className="tl-examplesRow">
            <span className="tl-examplesLabel">试试：</span>
            {EXAMPLES.map((example) => (
              <button
                key={example.topic}
                type="button"
                className="tl-exampleChip"
                onClick={() => applyExample(example)}
              >
                {example.audience} · {example.topic}
              </button>
            ))}
            <button type="button" className="tl-resetLink" onClick={resetForm}>
              <RotateCcw size={13} aria-hidden="true" />
              重置
            </button>
          </div>

          <div className="tl-submitSection">
            <div className="tl-submitNote" data-studio-skill="titles">
              生成：{studioBinding('titles:generate')}
              {selectedId && <div>改写：{studioBinding('titles:rewrite')}</div>}
            </div>
            <div className="tl-submitBar">
              <button
                type="submit"
                className="tl-primary"
                data-titles-primary=""
                data-handoff-state={handoffAvailable ? handoffState : 'unavailable'}
                disabled={primaryDisabled}
                aria-busy={runState === 'running' || undefined}
                title={
                  !studioReady
                    ? (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')
                    : !audience.trim() || !topic.trim()
                      ? '请先填写受众与主题'
                      : undefined
                }
              >
                <Sparkles size={17} aria-hidden="true" />
                <span>{primaryLabel}</span>
              </button>
              {selectedId && studioReady ? (
                <button
                  type="button"
                  className="tl-btn"
                  disabled={runState === 'running'}
                  onClick={() => void handleGenerate(true)}
                >
                  改写所选标题
                </button>
              ) : null}
              <button
                type="button"
                className="tl-btn tl-btn--ghost"
                disabled={!handoffAvailable || !canHandoff || handoffState === 'sending' || runState === 'running'}
                onClick={() => void handleHandoff()}
              >
                {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
              </button>
              {runState === 'running' ? (
                <button type="button" className="tl-btn tl-btn--ghost" onClick={() => abortRef.current?.abort()}>
                  取消执行
                </button>
              ) : null}
              {(!handoffAvailable || !canHandoff) && (
                <p className="tl-submitNote">
                  {!handoffAvailable ? 'AI 对话暂不可用。' : '请填写受众与主题后生成；也可仅把现有草稿带到 AI 对话。'}
                </p>
              )}
            </div>
            {runState !== 'idle' && (
              <p
                className={`tl-handoffMsg${runState === 'error' ? ' is-error' : runState === 'done' ? ' is-ok' : ''}`}
                role={runState === 'error' ? 'alert' : 'status'}
                aria-live="polite"
              >
                {runMessage}
              </p>
            )}
            {handoffState !== 'idle' && (
              <p
                className={`tl-handoffMsg${handoffState === 'error' ? ' is-error' : handoffState === 'done' ? ' is-ok' : ''}`}
                role="status"
                aria-live="polite"
              >
                {handoffState === 'sending'
                  ? '正在打开官方 AI 对话并带入草稿…'
                  : handoffState === 'done'
                    ? '已把草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                    : '未能带入 AI 对话，本地草稿已保留，可稍后重试。'}
              </p>
            )}
          </div>
        </form>

        {/* 指标条：没有真实结果时只显示占位，不编造数字 */}
        <dl className="tl-metrics" aria-label="标题方案指标">
          <div className="tl-metric">
            <dt>首选综合分</dt>
            <dd className="tl-metric__value">—</dd>
            <span className="tl-metric__hint">阈值 85 · 尚无结果</span>
          </div>
          <div className="tl-metric">
            <dt>预估点击率</dt>
            <dd className="tl-metric__value">—</dd>
            <span className="tl-metric__hint">模型评审预估，非真实数据</span>
          </div>
          <div className="tl-metric">
            <dt>可信度</dt>
            <dd className="tl-metric__value">—</dd>
            <span className="tl-metric__hint">0–100</span>
          </div>
          <div className="tl-metric">
            <dt>最优曲线</dt>
            <dd className="tl-metric__value">—</dd>
            <span className="tl-metric__hint">尚无候选</span>
          </div>
          <div className="tl-metric">
            <dt>迭代轮次</dt>
            <dd className="tl-metric__value">—</dd>
            <span className="tl-metric__hint">上限 3 轮</span>
          </div>
        </dl>

        {/* 结果工作区：左接力过程，右候选列表 / 进化图 */}
        <div className="tl-workspace">
          <aside className="tl-relay" aria-label="接力过程">
            <div className="tl-relay__head">
              <h2 className="tl-relay__title">接力过程</h2>
              <p className="tl-hint">点任意一步看它的原理与产出摘要；提示词属内部实现，不展示。</p>
            </div>
            <div className="tl-relay__round">
              <span className="tl-roundChip">第 0 轮 · 待接入</span>
              <span className="tl-relay__roundHint">尚未运行，接入 AI 对话后由官方对话执行</span>
            </div>
            <ol className="tl-stages">
              {RELAY_STAGES.map((stage) => (
                <li key={stage.id} className="tl-stage">
                  <span className="tl-stage__num" aria-hidden="true">
                    {stage.order}
                  </span>
                  <div className="tl-stage__head">
                    <span className="tl-stage__role">{stage.roleName}</span>
                    <span className="tl-stage__tag">{stage.roleTag}</span>
                    <span className="tl-stage__status">待接入</span>
                  </div>
                  <p className="tl-stage__principle">{stage.principle}</p>
                </li>
              ))}
            </ol>
          </aside>

          <div className="tl-result">
            <div className="tl-result__head">
              <div className="tl-tabs no996-seg" role="tablist" aria-label="标题结果视图" onKeyDown={onTabsKeyDown}>
                <button
                  ref={(node) => {
                    tabRefs.current.list = node
                  }}
                  type="button"
                  role="tab"
                  id={listTabId}
                  aria-selected={resultView === 'list'}
                  aria-controls={listPanelId}
                  tabIndex={resultView === 'list' ? 0 : -1}
                  className="tl-tab"
                  onClick={() => setResultView('list')}
                >
                  候选列表
                </button>
                <button
                  ref={(node) => {
                    tabRefs.current.chart = node
                  }}
                  type="button"
                  role="tab"
                  id={chartTabId}
                  aria-selected={resultView === 'chart'}
                  aria-controls={chartPanelId}
                  tabIndex={resultView === 'chart' ? 0 : -1}
                  className="tl-tab"
                  onClick={() => setResultView('chart')}
                >
                  进化图
                </button>
              </div>
              <div className="tl-result__actions">
                <button type="button" className="tl-btn" disabled={items.length === 0} onClick={() => void handleCopyAll()}>
                  <Copy size={13} aria-hidden="true" />
                  复制全部
                </button>
                <button type="button" className="tl-btn tl-btn--ghost" onClick={resetAll}>
                  重置全部
                </button>
              </div>
            </div>

            {resultView === 'list' ? (
              <div
                id={listPanelId}
                role="tabpanel"
                aria-labelledby={listTabId}
                className="tl-panel"
              >
                <p className="tl-hint">
                  可直接生成并回填标题，也可编辑、复制，或选中一条改写后继续对话。
                </p>

                {items.length === 0 ? (
                  <div className="tl-empty">
                    <span className="tl-empty__icon" aria-hidden="true">
                      <TrendingUp size={20} />
                    </span>
                    <strong className="tl-empty__title">还没有标题草稿</strong>
                    <p className="tl-empty__text">
                      在上方填写受众与主题后点击「生成爆款标题」，或在下方手写一条候选标题。
                    </p>
                  </div>
                ) : (
                  <ol className="tl-list" aria-label="本地标题草稿">
                    {items.map((item, index) => {
                      const isSelected = selectedId === item.id
                      const isEditing = editingId === item.id
                      const isCopied = copiedId === item.id
                      return (
                        <li key={item.id}>
                          <article className={`tl-card${isSelected ? ' is-selected' : ''}`} data-title-item={item.id}>
                            <div className="tl-card__top">
                              <span className="tl-card__rank" aria-hidden="true">
                                {index + 1}
                              </span>
                              <div className="tl-card__body">
                                {isEditing ? (
                                  <form className="tl-editForm" onSubmit={(event) => saveEdit(event, item.id)}>
                                    <label className="tl-srOnly" htmlFor={`${uid}-edit-${item.id}`}>
                                      编辑标题草稿
                                    </label>
                                    <textarea
                                      id={`${uid}-edit-${item.id}`}
                                      className="tl-textarea"
                                      rows={2}
                                      maxLength={method.itemMaxLength}
                                      value={editingText}
                                      onChange={(event) => setEditingText(event.target.value)}
                                    />
                                    <div className="tl-editForm__actions">
                                      <button
                                        type="button"
                                        className="tl-btn tl-btn--ghost"
                                        onClick={() => {
                                          setEditingId(null)
                                          setEditingText('')
                                        }}
                                      >
                                        取消
                                      </button>
                                      <button type="submit" className="tl-btn">
                                        <Check size={13} aria-hidden="true" />
                                        保存
                                      </button>
                                    </div>
                                  </form>
                                ) : (
                                  <>
                                    <h3 className="tl-card__title">{item.text}</h3>
                                    <div className="tl-card__meta">
                                      <span className="tl-tag tl-tag--local">{item.origin === 'ai' ? 'AI 回填' : '手动草稿'}</span>
                                      <span className="tl-tag">发在{platform}</span>
                                      <span className="tl-card__count">{item.text.length} 字</span>
                                      <button
                                        type="button"
                                        className="tl-card__select"
                                        aria-pressed={isSelected}
                                        onClick={() => setSelectedId(isSelected ? null : item.id)}
                                      >
                                        {isSelected ? '已选为改写目标' : '设为改写目标'}
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                              {!isEditing ? (
                                <div className="tl-card__side">
                                  <button
                                    type="button"
                                    className="tl-iconBtn"
                                    onClick={() => void handleCopy(item)}
                                  >
                                    {isCopied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
                                    {isCopied ? '已复制' : '复制'}
                                  </button>
                                  <button type="button" className="tl-iconBtn" onClick={() => startEdit(item)}>
                                    <Pencil size={13} aria-hidden="true" />
                                    编辑
                                  </button>
                                  <button
                                    type="button"
                                    className="tl-iconBtn tl-iconBtn--danger"
                                    onClick={() => removeItem(item.id)}
                                  >
                                    <Trash2 size={13} aria-hidden="true" />
                                    删除
                                  </button>
                                </div>
                              ) : null}
                            </div>
                          </article>
                        </li>
                      )
                    })}
                  </ol>
                )}

                <form className="tl-composer" onSubmit={addItem}>
                  <label className="tl-composer__label" htmlFor={`${uid}-new-title`}>
                    写一条自己的标题草稿
                  </label>
                  <div className="tl-composer__row">
                    <textarea
                      id={`${uid}-new-title`}
                      className="tl-textarea"
                      rows={2}
                      maxLength={method.itemMaxLength}
                      value={newTitle}
                      placeholder={method.itemPlaceholder}
                      onChange={(event) => setNewTitle(event.target.value)}
                    />
                    <button type="submit" className="tl-btn tl-btn--add">
                      <Plus size={14} aria-hidden="true" />
                      {method.addLabel}
                    </button>
                  </div>
                  {items.length > 0 && <p className="tl-fieldHint">手写标题未保存，刷新或切换项目前请先复制。</p>}
                </form>
              </div>
            ) : (
              <div
                id={chartPanelId}
                role="tabpanel"
                aria-labelledby={chartTabId}
                className="tl-panel"
              >
                <section className="tl-chartCard" aria-labelledby={`${uid}-chart-title`}>
                  <header className="tl-chartCard__head">
                    <div className="tl-chartCard__copy">
                      <h2 className="tl-chartCard__title" id={`${uid}-chart-title`}>
                        标题进化图
                      </h2>
                      <p className="tl-chartCard__sub">
                        每个圆点是一条标题。AI 评审修改三轮后，点会往右上角靠，越靠近越好。
                      </p>
                    </div>
                    <button
                      type="button"
                      className="tl-iconBtn tl-iconBtn--square"
                      aria-label="放大查看标题进化图"
                      title="放大查看"
                      onClick={() => setZoomed(true)}
                    >
                      <Maximize2 size={15} aria-hidden="true" />
                    </button>
                  </header>
                  <div className="tl-legend" aria-label="图例">
                    <span className="tl-legend__item">
                      <span className="tl-legend__dot tl-legend__dot--candidate" aria-hidden="true" />
                      候选标题
                    </span>
                    <span className="tl-legend__item">
                      <span className="tl-legend__dot tl-legend__dot--pareto" aria-hidden="true" />
                      最优曲线上
                    </span>
                    <span className="tl-legend__item">
                      <span className="tl-legend__dot tl-legend__dot--issue" aria-hidden="true" />
                      评审发现问题
                    </span>
                  </div>
                  <div className="tl-chart">
                    {chartSvg(640, 400)}
                    <div className="tl-chart__empty">
                      <span className="tl-chart__emptyBadge">
                        <Sparkles size={13} aria-hidden="true" />
                        尚无生成结果
                      </span>
                      <span>暂无可展示的标题评分。</span>
                    </div>
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
          </div>
        ) : (
          <div
            id={pageHistoryPanelId}
            role="tabpanel"
            aria-labelledby={pageHistoryTabId}
          >
            <StudioHistoryView
              pageLabel="爆款标题"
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
        )}

        {zoomed && pageView === 'work' ? (
        <div
          className="tl-zoom"
          onClick={(event) => {
            if (event.target === event.currentTarget) setZoomed(false)
          }}
        >
          <div className="tl-zoom__dialog" role="dialog" aria-modal="true" aria-labelledby={zoomTitleId}>
            <header className="tl-zoom__head">
              <div>
                <h2 className="tl-zoom__title" id={zoomTitleId}>
                  标题进化图
                </h2>
                <p className="tl-zoom__sub">每个圆点是一条标题。AI 评审修改三轮后，点会往右上角靠，越靠近越好。</p>
              </div>
              <button
                type="button"
                className="tl-iconBtn tl-iconBtn--square"
                aria-label="关闭放大视图"
                autoFocus
                onClick={() => setZoomed(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="tl-chart tl-chart--zoomed">
              {chartSvg(800, 480)}
              <div className="tl-chart__empty">
                <span className="tl-chart__emptyBadge">
                  <Sparkles size={13} aria-hidden="true" />
                  尚无生成结果
                </span>
                <span>暂无可展示的标题变化。</span>
              </div>
            </div>
          </div>
        </div>
      ) : null}
      </RestoredBody>
    </RestoredRoot>
  )
}
