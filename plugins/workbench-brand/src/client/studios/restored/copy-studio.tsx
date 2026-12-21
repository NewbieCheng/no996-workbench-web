/**
 * Streamlined 爆款文案 (copy) sharing the RestoredHeader single-row topbar.
 * Inputs stay in the current page draft, and the primary action executes
 * directly through the host-provided `context.execution` adapter. Only a
 * verified `completed` outcome may fill the editable output. Draft autosave and
 * explicit versions use the injected business storage; there is no browser
 * storage or chat UI here.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Copy, Sparkles } from 'lucide-react'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import type {
  StudioExecutionInput,
  StudioExecutionOutcome,
  StudioFormState,
  StudioPageProps,
  StudioReference,
} from '../types.ts'

const PLATFORM_OPTIONS = [
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音口播' },
  { value: 'wechat', label: '公众号' },
  { value: 'moments', label: '朋友圈' },
  { value: 'general', label: '通用营销' },
] as const

const STYLE_OPTIONS = [
  { value: 'conversion', label: '种草转化' },
  { value: 'tutorial', label: '干货教程' },
  { value: 'contrast', label: '痛点反差' },
  { value: 'story', label: '故事共鸣' },
] as const

const GOAL_OPTIONS = [
  { value: 'conversion', label: '促进转化' },
  { value: 'engagement', label: '提升互动' },
  { value: 'education', label: '干货科普' },
  { value: 'trust', label: '建立信任' },
] as const

const PLATFORM_ALIASES: Readonly<Record<string, string>> = {
  xiaohongshu: 'xiaohongshu',
  '小红书': 'xiaohongshu',
  douyin: 'douyin',
  '抖音': 'douyin',
  '抖音口播': 'douyin',
  wechat: 'wechat',
  '公众号': 'wechat',
  moments: 'moments',
  '朋友圈': 'moments',
  general: 'general',
  '通用': 'general',
  '通用营销': 'general',
}

interface CopyDraft {
  readonly topic: string
  readonly sellingPoints: string
  readonly audience: string
  readonly extra: string
  readonly platform: string
  readonly style: string
  readonly productRefId: string
  readonly personaRefId: string
  readonly goal: string
  readonly output: string
}

type CopyRunState = 'idle' | 'running' | 'pending' | 'done' | 'error' | 'cancelled'

function resolvePlatform(raw: string | undefined): string {
  if (!raw) return 'xiaohongshu'
  return PLATFORM_ALIASES[raw.trim()] ?? PLATFORM_ALIASES[raw.trim().toLowerCase()] ?? 'xiaohongshu'
}

function resolveStyle(raw: string | undefined): string {
  if (!raw) return 'conversion'
  const trimmed = raw.trim()
  return STYLE_OPTIONS.find((option) => option.value === trimmed || option.label === trimmed)?.value ?? 'conversion'
}

function resolveGoal(raw: string | undefined): string {
  if (!raw) return 'conversion'
  const trimmed = raw.trim()
  return GOAL_OPTIONS.find((option) => option.value === trimmed || option.label === trimmed)?.value ?? 'conversion'
}

function platformLabelOf(value: string): string {
  return PLATFORM_OPTIONS.find((option) => option.value === value)?.label ?? value
}

function styleLabelOf(value: string): string {
  return STYLE_OPTIONS.find((option) => option.value === value)?.label ?? value
}

function goalLabelOf(value: string): string {
  return GOAL_OPTIONS.find((option) => option.value === value)?.label ?? value
}

function validRefId(refs: readonly StudioReference[] | undefined, candidate: string | undefined): string {
  if (!candidate || !Array.isArray(refs)) return ''
  return refs.some((ref) => ref.id === candidate) ? candidate : ''
}

function normalizeCopyDraft(raw: unknown): CopyDraft {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const text = (key: keyof CopyDraft, max: number): string =>
    typeof value[key] === 'string' ? (value[key] as string).slice(0, max) : ''
  return {
    topic: text('topic', 200),
    sellingPoints: text('sellingPoints', 2000),
    audience: text('audience', 300),
    extra: text('extra', 2000),
    platform: resolvePlatform(typeof value.platform === 'string' ? value.platform : undefined),
    style: resolveStyle(typeof value.style === 'string' ? value.style : undefined),
    productRefId: text('productRefId', 160),
    personaRefId: text('personaRefId', 160),
    goal: resolveGoal(typeof value.goal === 'string' ? value.goal : undefined),
    output: text('output', 80000),
  }
}

function copyTitleOf(draft: CopyDraft): string {
  return draft.topic.trim() || `${platformLabelOf(draft.platform)} · ${styleLabelOf(draft.style)}`
}

function copySummaryOf(draft: CopyDraft): string {
  const output = draft.output.trim()
  return `${platformLabelOf(draft.platform)} · ${styleLabelOf(draft.style)} · ${output ? `含 ${output.length} 字文案` : '尚无文案'}`
}

function completedCopyOf(outcome: StudioExecutionOutcome): string {
  const fromItems = (outcome.items ?? [])
    .map((item) => (typeof item?.text === 'string' ? item.text.trim() : ''))
    .filter((text) => text.length > 0)
    .join('\n\n')
  const fromText = typeof outcome.text === 'string' ? outcome.text.trim() : ''
  return fromText || fromItems
}

function scopeKeyOf(context: StudioPageProps['context']): string {
  return [context?.spaceId ?? '', context?.projectId ?? '', context?.projectName ?? ''].join('::')
}

export function RestoredCopyStudio(props: StudioPageProps) {
  const scopeKey = scopeKeyOf(props.context)
  return <CopySession key={scopeKey} {...props} />
}

function CopySession({ context, actions, injectStyle = true }: StudioPageProps) {
  const titleId = useId()
  useRestoredStyle('copy-studio', injectStyle ? `${restoredCss}\n${visualCss}` : '')

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const prefillParams = prefill?.params ?? {}

  const [view, setView] = useState<StudioViewMode>('work')
  const [platform, setPlatform] = useState(() => resolvePlatform(prefill?.platform ?? prefillParams.platform))
  const [style, setStyle] = useState(() => resolveStyle(prefillParams.style))
  const [goal, setGoal] = useState(() => resolveGoal(prefill?.goal ?? prefillParams.goal))
  const [topic, setTopic] = useState(() =>
    typeof prefill?.topic === 'string'
      ? prefill.topic
      : typeof prefillParams.topic === 'string'
        ? prefillParams.topic
        : '',
  )
  const [sellingPoints, setSellingPoints] = useState(() =>
    typeof prefillParams.sellingPoints === 'string'
      ? prefillParams.sellingPoints
      : typeof prefill?.productText === 'string'
        ? prefill.productText
        : '',
  )
  const [audience, setAudience] = useState(() =>
    typeof prefillParams.audience === 'string'
      ? prefillParams.audience
      : typeof prefill?.personaText === 'string'
        ? prefill.personaText
        : '',
  )
  const [extra, setExtra] = useState(() =>
    typeof prefillParams.extra === 'string'
      ? prefillParams.extra
      : typeof prefillParams.constraints === 'string'
        ? prefillParams.constraints
        : '',
  )
  const [productRefId, setProductRefId] = useState(() =>
    validRefId(products, prefill?.productRefId ?? prefillParams.productRefId) ||
    validRefId(products, context?.defaultProductId ?? undefined),
  )
  const [personaRefId, setPersonaRefId] = useState(() =>
    validRefId(personas, prefill?.personaRefId ?? prefillParams.personaRefId) ||
    validRefId(personas, context?.defaultPersonaId ?? undefined),
  )
  const [output, setOutput] = useState('')
  const [notice, setNotice] = useState('')
  const [runState, setRunState] = useState<CopyRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [composing, setComposing] = useState(false)

  const history = useStudioHistory<CopyDraft>(context, 'copy')
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: CopyDraft; source?: StudioHistoryEntry<CopyDraft>['source'] } | null>(null)
  historyRef.current = history

  const adapterStatus = context?.execution?.status() ?? null
  const connected = adapterStatus?.state === 'ready'
  const adapterReason = !context?.execution
    ? '当前宿主未提供 AI 执行入口，可先手写文案或仅把草稿带到 AI 对话。'
    : adapterStatus?.reason || '当前空间尚未配置可用模型。'

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productRefId) ?? null,
    [products, productRefId],
  )
  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === personaRefId) ?? null,
    [personas, personaRefId],
  )
  const platformLabel = platformLabelOf(platform)
  const styleLabel = styleLabelOf(style)
  const goalLabel = goalLabelOf(goal)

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

  const promptPreview = useMemo(() => {
    return [
      `平台/场景：${platformLabel}`,
      `表达风格：${styleLabel}`,
      `写作目标：${goalLabel}`,
      selectedProduct ? `关联产品：${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}` : '',
      selectedPersona ? `关联人设：${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}` : '',
      topic.trim() ? `主题/产品：${topic.trim()}` : '',
      sellingPoints.trim() ? `核心卖点：${sellingPoints.trim()}` : '',
      audience.trim() ? `目标人群：${audience.trim()}` : '',
      extra.trim() ? `补充要求：${extra.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }, [platformLabel, styleLabel, goalLabel, selectedProduct, selectedPersona, topic, sellingPoints, audience, extra])

  const snapshot = useMemo<CopyDraft>(
    () => ({
      topic,
      sellingPoints,
      audience,
      extra,
      platform,
      style,
      productRefId,
      personaRefId,
      goal,
      output,
    }),
    [topic, sellingPoints, audience, extra, platform, style, productRefId, personaRefId, goal, output],
  )
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef(snapshot)
  snapshotRef.current = snapshot

  const sanitizeCopyDraft = useCallback(
    (raw: unknown): CopyDraft => {
      const next = normalizeCopyDraft(raw)
      return {
        ...next,
        productRefId: validRefId(products, next.productRefId),
        personaRefId: validRefId(personas, next.personaRefId),
      }
    },
    [products, personas],
  )

  const applyDraft = useCallback(
    (raw: unknown): CopyDraft => {
      const next = sanitizeCopyDraft(raw)
      setTopic(next.topic)
      setSellingPoints(next.sellingPoints)
      setAudience(next.audience)
      setExtra(next.extra)
      setPlatform(next.platform)
      setStyle(next.style)
      setGoal(next.goal)
      setProductRefId(next.productRefId)
      setPersonaRefId(next.personaRefId)
      setOutput(next.output)
      setRunState('idle')
      setRunMessage('')
      setHandoffState('idle')
      lastSavedJsonRef.current = JSON.stringify(next)
      return next
    },
    [sanitizeCopyDraft],
  )

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // The user edited before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(
    async (
      json: string,
      data: CopyDraft,
      source?: StudioHistoryEntry<CopyDraft>['source'],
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
            'copy:current',
            copyTitleOf(currentData),
            currentData,
            copySummaryOf(currentData),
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

  const saveCurrentVersion = useCallback(async (): Promise<boolean> => {
    const saved = await historyRef.current.save(
      copyTitleOf(snapshot),
      snapshot,
      copySummaryOf(snapshot),
      { kind: 'manual' },
    )
    const message = saved
      ? '已保存到当前空间历史'
      : '保存失败，当前内容仍保留，请稍后重试。'
    setNotice(message)
    notify(
      actions,
      saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。',
      saved ? 'ok' : 'error',
    )
    return Boolean(saved)
  }, [snapshot, actions])

  const restoreEntry = (entry: StudioHistoryEntry<CopyDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setView('work')
    setNotice(`已恢复「${entry.title}」为当前页面副本`)
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<CopyDraft>): Promise<void> => {
    const adopted = applyDraft(entry.data)
    const ok = await historyRef.current.save(
      copyTitleOf(adopted),
      adopted,
      `${copySummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setView('work')
    setNotice(ok ? `已采用「${entry.title}」为新版` : '采用版本保存失败，当前页面仍保留恢复内容。')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<CopyDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '爆款文案 · 历史原会话')
    notify(
      actions,
      opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。',
      opened ? 'info' : 'error',
    )
  }

  const handleReference = async (entry: StudioHistoryEntry<CopyDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeCopyDraft(entry.data)
    if (!old.output.trim()) {
      notify(actions, '这条历史记录没有可引用的文案结果。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, old.output.trim())
    notify(
      actions,
      result === 'referenced'
        ? '已将所选文案放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选文案，请在官方输入框粘贴后由你发送。'
          : '未能引用所选文案，可恢复版本后手动复制。',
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

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation) return
    setHandoffState('sending')
    const ok = await handoffDraft(actions, {
      pageId: 'copy',
      methodId: 'copy',
      title: `爆款文案 · ${topic.trim() || platformLabel}`,
      draftText: promptPreview,
      context,
      mode: 'generate',
    })
    setHandoffState(ok ? 'done' : 'error')
    notify(
      actions,
      ok
        ? '已将草稿带到官方 AI 对话，请在官方输入框中确认发送。'
        : '带入 AI 对话失败，本地草稿已保留，可稍后重试。',
      ok ? 'ok' : 'error',
    )
  }

  const handleGenerate = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      setNotice('当前宿主未提供 AI 执行入口，可先手写文案或仅把草稿带到 AI 对话。')
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写文案或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running') return
    if (!topic.trim()) {
      setNotice('请先填写文案主题或产品名称')
      notify(actions, '请先填写文案主题或产品名称。', 'warning')
      return
    }
    const currentStatus = adapter.status()
    if (currentStatus.state !== 'ready') {
      const reason = currentStatus.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(reason)
      notify(actions, reason, 'warning')
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在创建官方会话并生成文案…')
    setNotice('')

    const form: StudioFormState = {
      topic: topic.trim(),
      productRefId: selectedProduct?.id ?? '',
      productText: selectedProduct
        ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`
        : sellingPoints.trim(),
      personaRefId: selectedPersona?.id ?? '',
      personaText: selectedPersona
        ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`
        : audience.trim(),
      goal,
      platform: platformLabel,
      params: {
        style,
        styleLabel,
        goalLabel,
        sellingPoints: sellingPoints.trim(),
        audience: audience.trim(),
        extra: extra.trim(),
      },
    }
    const input: StudioExecutionInput = {
      pageId: 'copy',
      actionId: 'copy:generate',
      methodId: 'copy',
      mode: 'generate',
      form,
      product: selectedProduct ?? null,
      persona: selectedPersona ?? null,
      goal,
      goalLabel,
      platform: platformLabel,
      params: form.params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }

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
        const generated = completedCopyOf(outcome)
        if (!generated) {
          setRunState('error')
          setRunMessage('官方会话已完成，但没有可回填的有效文案；现有内容未改变。')
          notify(actions, '没有可回填的有效文案，现有内容未改变。', 'error')
          return
        }
        if (JSON.stringify(snapshotRef.current)!==snapshotJson || (output.trim() && !window.confirm(`采用候选文案替换当前内容？\n${generated}`))) {
          setRunState('done')
          setRunMessage('保留当前草稿，可在本次官方会话查看候选。')
          return
        }
        const nextData: CopyDraft = { ...snapshotRef.current, output: generated }
        setOutput(generated)
        const source: StudioHistoryEntry<CopyDraft>['source'] = {
          kind: 'ai',
          ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
          ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
          ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
          ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
        }
        const draftOk = await historyRef.current.saveDraft(
          'copy:current',
          copyTitleOf(nextData),
          nextData,
          copySummaryOf(nextData),
          source,
        )
        if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextData)
        const saved = await historyRef.current.save(
          copyTitleOf(nextData),
          nextData,
          `${copySummaryOf(nextData)} · 官方 AI 生成`,
          source,
        )
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`已回填官方生成文案。${savedNote}`)
        notify(actions, `已回填官方生成文案。${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      if (status === 'failed' || status === 'rejected') {
        const message = outcome.error || outcome.message || '官方执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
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
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const running = runState === 'running'
  const runTone =
    runState === 'error'
      ? { color: '#b42318' }
      : runState === 'done'
        ? { color: '#176b45' }
        : runState === 'cancelled'
          ? { color: '#92400e' }
          : { color: 'var(--dsw-alias-label-secondary, #52525b)' }

  return (
    <RestoredRoot pageId="copy" labelledBy={titleId}>
      <RestoredHeader
        title="爆款文案"
        titleId={titleId}
        leading={
          <>
            <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="爆款文案视图" />
            <RestoredSelect variant="topbar" value={platform} options={[...PLATFORM_OPTIONS]} onChange={setPlatform} ariaLabel="平台" />
            <RestoredSelect variant="topbar" value={style} options={[...STYLE_OPTIONS]} onChange={setStyle} ariaLabel="风格" />
          </>
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="爆款文案视图" />}
        actions={
          <>
            <RestoredTopbarStatus title={connected ? '已连接官方 AI 执行' : adapterReason}>
              <span className={`rv-statusDot ${connected ? 'is-live' : 'is-idle'}`} aria-hidden="true" />
              <span>{connected ? '已连接 AI 执行' : '未连接 AI 执行'}</span>
            </RestoredTopbarStatus>
            <RestoredTopbarButton disabled={history.saving} onClick={() => void saveCurrentVersion()}>
              {history.saving ? '正在保存…' : '保存版本'}
            </RestoredTopbarButton>
          </>
        }
        onBack={actions?.onBack}
      />
      <RestoredBody>
        <div className="rv-wrap">
          {view === 'history' ? (
            <StudioHistoryView
              pageLabel="爆款文案"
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
            <div className="rv-split">
              <div className="rv-pane rv-pane--left">
                <div
                  className="rv-card"
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                >
                  {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                    <p className="rv-notice" role="alert">
                      草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                    </p>
                  ) : null}
                  <div className="rv-field">
                    <label className="rv-label" htmlFor={`${titleId}-topic`}><span>主题 / 产品名称<span className="rv-labelReq">*</span></span></label>
                    <input
                      id={`${titleId}-topic`}
                      type="text"
                      className="rv-input"
                      value={topic}
                      onChange={(e) => {
                        setTopic(e.currentTarget.value)
                        setHandoffState('idle')
                      }}
                      placeholder="例如：秋冬哑光陶瓷保温杯，主打早八通勤"
                    />
                  </div>
                  <div className="rv-field">
                    <label className="rv-label" htmlFor={`${titleId}-selling`}><span>核心卖点</span></label>
                    <textarea
                      id={`${titleId}-selling`}
                      className="rv-textarea"
                      value={sellingPoints}
                      onChange={(e) => {
                        setSellingPoints(e.currentTarget.value)
                        setHandoffState('idle')
                      }}
                      placeholder="列出 2-4 个客观卖点，例如：陶瓷内胆不串味、12小时保温、仅重 230g"
                    />
                  </div>
                  <div className="rv-fieldRow">
                    <div className="rv-field">
                      <label className="rv-label" htmlFor={`${titleId}-audience`}><span>目标人群</span></label>
                      <input
                        id={`${titleId}-audience`}
                        type="text"
                        className="rv-input"
                        value={audience}
                        onChange={(e) => {
                          setAudience(e.currentTarget.value)
                          setHandoffState('idle')
                        }}
                        placeholder="例如：上班族 / 咖啡爱好者"
                      />
                    </div>
                    <div className="rv-field">
                      <label className="rv-label" htmlFor={`${titleId}-extra`}><span>补充要求</span></label>
                      <input
                        id={`${titleId}-extra`}
                        type="text"
                        className="rv-input"
                        value={extra}
                        onChange={(e) => {
                          setExtra(e.currentTarget.value)
                          setHandoffState('idle')
                        }}
                        placeholder="例如：300字内，带互动结尾"
                      />
                    </div>
                  </div>
                  <div className="rv-fieldRow">
                    <div className="rv-field">
                      <label className="rv-label" htmlFor={`${titleId}-product`}><span>关联产品</span></label>
                      <RestoredSelect
                        id={`${titleId}-product`}
                        variant="field"
                        ariaLabel="关联产品"
                        value={productRefId}
                        options={productOptions}
                        onChange={(value) => {
                          setProductRefId(value)
                          setHandoffState('idle')
                        }}
                      />
                    </div>
                    <div className="rv-field">
                      <label className="rv-label" htmlFor={`${titleId}-persona`}><span>关联人设</span></label>
                      <RestoredSelect
                        id={`${titleId}-persona`}
                        variant="field"
                        ariaLabel="关联人设"
                        value={personaRefId}
                        options={personaOptions}
                        onChange={(value) => {
                          setPersonaRefId(value)
                          setHandoffState('idle')
                        }}
                      />
                    </div>
                  </div>
                  <div className="rv-field">
                    <label className="rv-label" htmlFor={`${titleId}-goal`}><span>写作目标</span></label>
                    <RestoredSelect
                      id={`${titleId}-goal`}
                      variant="field"
                      ariaLabel="写作目标"
                      value={goal}
                      options={[...GOAL_OPTIONS]}
                      onChange={(value) => {
                        setGoal(value)
                        setHandoffState('idle')
                      }}
                    />
                  </div>
                  {!connected ? (
                    <p className="rv-notice" role="note" data-copy-adapter-reason="">
                      {adapterReason}
                    </p>
                  ) : null}
                  <small>{studioBinding('copy:generate')}</small>
                  {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}
                  {runState !== 'idle' && runMessage ? (
                    <p
                      className="rv-notice"
                      role={runState === 'error' ? 'alert' : 'status'}
                      aria-live="polite"
                      data-copy-run-state={runState}
                      style={runTone}
                    >
                      {runMessage}
                    </p>
                  ) : null}
                  {handoffState !== 'idle' ? (
                    <p className="rv-notice" role="status" aria-live="polite">
                      {handoffState === 'sending'
                        ? '正在打开官方 AI 对话并带入草稿…'
                        : handoffState === 'done'
                          ? '已把草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                          : '未能带入 AI 对话，本地草稿已保留，可稍后重试。'}
                    </p>
                  ) : null}
                  <div className="rv-actions">
                    <button
                      type="button"
                      className="rv-primaryBtn"
                      disabled={!connected || running}
                      aria-busy={running || undefined}
                      title={connected ? '通过当前空间的官方 AI 会话生成文案' : adapterReason}
                      onClick={() => void handleGenerate()}
                    >
                      <Sparkles size={14} aria-hidden="true" />
                      <span>{running ? '生成中…' : '立即生成'}</span>
                    </button>
                    {running ? (
                      <button type="button" className="rv-btn" onClick={() => abortRef.current?.abort()}>
                        取消执行
                      </button>
                    ) : null}
                    {actions?.bringToConversation ? (
                      <button
                        type="button"
                        className="rv-btn"
                        disabled={!promptPreview.trim() || handoffState === 'sending' || running}
                        title="仅把当前草稿带入官方 AI 对话，不会自动发送"
                        onClick={() => void handleHandoff()}
                      >
                        {handoffState === 'sending' ? '正在带入…' : '仅带到 AI 对话'}
                      </button>
                    ) : null}
                  </div>
                </div>
              </div>
              <RestoredColumnDivider
                label="拖动调整左右面板比例"
                previewSelector=".rv-pane--left"
                widthVariable="--rv-left-width"
                defaultRatio={0.5}
                minWidth={300}
                minMainWidth={280}
              />
              <div className="rv-pane rv-pane--right">
                <div className="rv-cardHead">
                  <h2 className="rv-cardTitle">
                    <Sparkles size={14} aria-hidden="true" />
                    <span>{output ? 'AI 生成文案' : '产出预览'}</span>
                  </h2>
                  {output ? (
                    <button
                      type="button"
                      className="rv-btn rv-btn--sm"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                          void navigator.clipboard.writeText(output).then(() => setNotice('已复制'))
                        }
                      }}
                    >
                      <Copy size={12} aria-hidden="true" />
                      <span>复制</span>
                    </button>
                  ) : null}
                </div>
                {running ? (
                  <div className="rv-idleCanvas">
                    <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
                    <p className="rv-idleTitle">正在生成文案…</p>
                    <p className="rv-idleDesc">正在通过当前空间官方会话处理中，请稍候。</p>
                  </div>
                ) : output ? (
                  <pre className="rv-outputPre">{output}</pre>
                ) : runState === 'pending' ? (
                  <div className="rv-idleCanvas">
                    <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
                    <p className="rv-idleTitle">等待官方会话处理</p>
                    <p className="rv-idleDesc">{runMessage || '当前尚未回填结果，可在右侧官方会话查看进度。'}</p>
                  </div>
                ) : (
                  <div className="rv-idleCanvas">
                    <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
                    <p className="rv-idleTitle">准备就绪</p>
                    <p className="rv-idleDesc">填写左侧主题与卖点后，点击「立即生成」产出文案。</p>
                    <div className="rv-idlePills">
                      <span className="rv-idlePill">{platformLabel}</span>
                      <span className="rv-idlePill">{styleLabel}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
