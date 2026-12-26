import { submitStudioAction } from '../studio-action.ts'
import { copyTextToClipboard } from '../clipboard.ts'
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react'
import restoredCss from './shared/restored.css'
import titlesCss from './titles.css'
import titlesEditorialCss from './titles-editorial.css'
import titlesUiCss from './shared/shared-controls.css'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  acquireSharedStyle,
  Pressable,
  Select,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { getStudioMethodConfig } from '../presets.ts'
import {
  StudioHistoryView,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import type { StudioExecutionInput, StudioPageProps } from '../types.ts'
import {
  DEFAULT_COUNT_OPTIONS,
  EXAMPLES,
  PAGE_VIEW_OPTIONS,
  type ManualTitleItem,
  type TitlePlatform,
  type TitlesDraft,
} from './titles/options.ts'
import {
  appendTitleItem,
  buildTitlesDraftText,
  mergeGeneratedTitles,
  resolvePlatform,
  scopeKeyOf,
  toneLabelOf,
  updateTitleItem,
  validRefId,
  removeTitleItem,
} from './titles/model.ts'
import { useTitlesPersistence } from './titles/useTitlesPersistence.ts'
import { TitlesForm } from './titles/components/TitlesForm.tsx'
import { TitlesMetrics, TitlesRelay } from './titles/components/TitlesWorkspace.tsx'
import { TitlesResultPanel } from './titles/components/TitlesResultPanel.tsx'
import { TitlesHero } from './titles/components/TitlesHero.tsx'
import { handoffTitlesTarget } from './titles/target-handoff.ts'

export function RestoredTitlesStudio(props: StudioPageProps) {
  const scopeKey = scopeKeyOf(props.context)
  return <TitlesSession key={scopeKey} {...props} />
}

function TitlesSession({ context, actions, injectStyle = true }: StudioPageProps) {
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('titles', injectStyle ? `${restoredCss}\n${titlesCss}\n${titlesEditorialCss}\n${titlesUiCss}` : '')

  const method = getStudioMethodConfig('titles')
  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const prefillParams = prefill?.params ?? {}
  const uid = useId()

  const countField = method.secondaryFields.find((field) => field.key === 'count')
  const countOptions = countField?.options ?? DEFAULT_COUNT_OPTIONS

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

  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  useStudioDeliveryHistoryFocus('titles', () => setPageView('history'))
  const [items, setItems] = useState<ManualTitleItem[]>([])
  const [newTitle, setNewTitle] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)

  const itemSeq = useRef(0)
  const copyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const latestSnapshot = useRef('')
  /** One native-draft handoff at a time, shared by whole-draft and per-title paths. */
  const handoffBusyRef = useRef(false)
  const itemsRef = useRef(items)
  itemsRef.current = items
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (copyTimer.current) clearTimeout(copyTimer.current)
    }
  }, [])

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

  const draftText = useMemo(() => buildTitlesDraftText({
    audience,
    topic,
    platform,
    toneIntensity,
    supplement,
    product: selectedProduct,
    persona: selectedPersona,
    goalLabel,
    countLabel,
    items,
  }), [
    audience,
    countLabel,
    goalLabel,
    items,
    platform,
    selectedPersona,
    selectedProduct,
    supplement,
    toneIntensity,
    topic,
  ])

  const snapshot = useMemo<TitlesDraft>(() => ({
    audience, topic, platform, toneIntensity, supplement,
    productRefId, personaRefId, goal, count, items, selectedId,
  }), [audience, topic, platform, toneIntensity, supplement, productRefId, personaRefId, goal, count, items, selectedId])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  latestSnapshot.current = snapshotJson

  const persistence = useTitlesPersistence({
    context,
    actions,
    method,
    countOptions,
    products,
    personas,
    snapshot,
    snapshotJson,
    composing,
    setters: {
      setAudience, setTopic, setPlatform, setToneIntensity, setSupplement,
      setProductRefId, setPersonaRefId, setGoal, setCount, setItems, setSelectedId, setPageView,
    },
  })
  const {
    history,
    historyRef,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
  } = persistence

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
      const merged = mergeGeneratedTitles(items, generated, editTarget ? editTarget.id : null)
      const nextItems = merged.items
      const nextSelected = merged.selectedId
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
      if (draftOk) persistence.lastSavedJsonRef.current = JSON.stringify(nextData)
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

  const historyTitle = (): string => topic.trim() || audience.trim() || '爆款标题草稿'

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
    setRunState('idle')
    setRunMessage('')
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
    const nextSeq = itemSeq.current + 1
    const id = `manual-title-${nextSeq}`
    const outcome = appendTitleItem(items, newTitle, id, method.itemMaxLength)
    if (outcome.error === 'empty') {
      notify(actions, '请先输入一条标题草稿。', 'warning')
      return
    }
    if (outcome.error === 'duplicate') {
      notify(actions, '这条标题草稿已存在。', 'warning')
      return
    }
    itemSeq.current = nextSeq
    setItems(outcome.items)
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
    if (!editingText.trim()) {
      notify(actions, '标题内容不能为空。', 'warning')
      return
    }
    setItems((previous) => updateTitleItem(previous, id, editingText).items)
    setEditingId(null)
    setEditingText('')
    setHandoffState('idle')
    notify(actions, '已更新本地标题草稿。', 'ok')
  }

  const removeItem = (id: string): void => {
    setItems((previous) => removeTitleItem(previous, id))
    if (selectedId === id) setSelectedId(null)
    if (editingId === id) {
      setEditingId(null)
      setEditingText('')
    }
    setHandoffState('idle')
    notify(actions, '已删除本地标题草稿。', 'info')
  }

  const handleCopy = async (item: ManualTitleItem): Promise<void> => {
    const result = await copyTextToClipboard(item.text.trim())
    if (!result.ok) {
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
    const result = await copyTextToClipboard(items.map((item, index) => `${index + 1}. ${item.text}`).join('\n').trim())
    if (!result.ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    notify(actions, `已复制 ${items.length} 条本地标题草稿。`, 'ok')
  }

  const handleItemTarget = async (
    item: ManualTitleItem,
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = runStateRef.current === 'running'
    if (handoffBusyRef.current || runningNow || handoffState === 'sending') {
      return { ok: false, message: '已有一份标题草稿或修改说明正在带入，请稍候再试；本地草稿保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffTitlesTarget(
        {
          actions,
          context,
          title: `${topic.trim() || audience.trim() || '标题草稿'} · 爆款标题`,
          running: runningNow,
          getItems: () => itemsRef.current,
        },
        item.id,
        platform,
        excerpt,
        mode,
      )
    } catch {
      return { ok: false, message: '未能把这一条标题带到原生对话；本地草稿保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleHandoff = async (): Promise<void> => {
    if (
      !actions?.bringToConversation
      || !draftText.trim()
      || handoffState === 'sending'
      || handoffBusyRef.current
    ) return
    handoffBusyRef.current = true
    setHandoffState('sending')
    try {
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
      if (!mountedRef.current) return
      if (ok) {
        setHandoffState('done')
        notify(actions, '已将标题草稿带入 AI 对话，请在官方对话中确认发送。', 'ok')
      } else {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；本地草稿已保留。', 'error')
      }
    } finally {
      handoffBusyRef.current = false
    }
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
  const primaryTitle = !studioReady
    ? (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')
    : !audience.trim() || !topic.trim()
      ? '请先填写受众与主题'
      : undefined

  const detailsId = `${uid}-details`
  const pageWorkTabId = `${uid}-page-tab-work`
  const pageHistoryTabId = `${uid}-page-tab-history`
  const pageWorkPanelId = `${uid}-page-panel-work`
  const pageHistoryPanelId = `${uid}-page-panel-history`

  const headActions = (
    <>
      <span
        className={`tl-headPill${selectedPersona ? ' is-on' : ''}`}
        title={selectedPersona?.hint ?? undefined}
        data-on={selectedPersona ? '' : undefined}
      >
        {selectedPersona ? `已选用人设：${selectedPersona.label}` : '未选用人设'}
      </span>
      <span
        className="tl-headPill tl-headPill--draft"
        role="status"
      >
        {history.status === 'ready' ? '草稿自动保存' : history.status === 'error' ? '草稿存储异常' : '本地草稿'}
      </span>
    </>
  )

  const persistAlert = context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
    <p role="alert" className="tl-fieldHint" data-titles-persist-error="">
      草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
    </p>
  ) : null

  return (
    <RestoredRoot pageId="titles" className="tl-page wb-ui" labelledBy={`${uid}-title`}>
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
            <Pressable
              role="tab"
              id={pageWorkTabId}
              aria-selected={pageView === 'work'}
              aria-controls={pageWorkPanelId}
              tabIndex={pageView === 'work' ? 0 : -1}
              className={`tl-viewTab${pageView === 'work' ? ' is-active' : ''}`}
              onClick={() => setPageView('work')}
            >
              创作
            </Pressable>
            <Pressable
              role="tab"
              id={pageHistoryTabId}
              aria-selected={pageView === 'history'}
              aria-controls={pageHistoryPanelId}
              tabIndex={pageView === 'history' ? 0 : -1}
              className={`tl-viewTab${pageView === 'history' ? ' is-active' : ''}`}
              onClick={() => setPageView('history')}
            >
              历史
            </Pressable>
          </div>
        }
        compact={
          <Select
            variant="toolbar"
            size="sm"
            ariaLabel="爆款标题页面视图"
            value={pageView}
            options={PAGE_VIEW_OPTIONS}
            onChange={(value) => setPageView(value as 'work' | 'history')}
          />
        }
      />

      <RestoredBody defaultWidth={1360} minWidth={640} innerClassName="tl-page__body">
        {pageView === 'work' ? (
          <div
            id={pageWorkPanelId}
            role="tabpanel"
            aria-labelledby={pageWorkTabId}
            className="tl-work"
          >
            <TitlesHero
              runState={runState}
              items={items}
              selectedId={selectedId}
              platform={platform}
              goalLabel={goalLabel}
              countLabel={countLabel}
              selectedPersonaLabel={selectedPersona?.label ?? null}
              historyStatus={history.status}
              historySaving={history.saving}
            />

            <div className={`tl-lab${items.length > 0 ? ' tl-lab--filled' : ''}`}>
              <section className="tl-lab__brief" aria-labelledby={`${uid}-brief-title`}>
                <header className="tl-sectionHead">
                  <span className="tl-sectionNo" aria-hidden="true">01</span>
                  <div className="tl-sectionHead__text">
                    <span className="tl-kicker">创作简报 · BRIEF</span>
                    <h2 className="tl-sectionTitle" id={`${uid}-brief-title`}>先交代清楚，再开始起题</h2>
                    <p className="tl-sectionDesc">
                      写清受众与主题，选好平台与口吻；需要时再展开产品、人设与约束。
                    </p>
                  </div>
                </header>
                <TitlesForm
                  uid={uid}
                  method={method}
                  audience={audience}
                  topic={topic}
                  platform={platform}
                  toneIntensity={toneIntensity}
                  supplement={supplement}
                  productRefId={productRefId}
                  personaRefId={personaRefId}
                  goal={goal}
                  count={count}
                  productOptions={productOptions}
                  personaOptions={personaOptions}
                  countOptions={countOptions}
                  detailsOpen={detailsOpen}
                  detailsId={detailsId}
                  filledDetailCount={filledDetailCount}
                  productsCount={products.length}
                  personasCount={personas.length}
                  persistAlert={persistAlert}
                  runState={runState}
                  runMessage={runMessage}
                  handoffState={handoffState}
                  handoffBusy={targetHandoffBusy}
                  handoffAvailable={handoffAvailable}
                  canHandoff={canHandoff}
                  studioReady={studioReady}
                  primaryLabel={primaryLabel}
                  primaryDisabled={primaryDisabled}
                  primaryTitle={primaryTitle}
                  selectedId={selectedId}
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                  onToggleDetails={() => setDetailsOpen((open) => !open)}
                  onAudienceChange={(value) => {
                    setAudience(value)
                    setHandoffState('idle')
                  }}
                  onTopicChange={(value) => {
                    setTopic(value)
                    setHandoffState('idle')
                  }}
                  onPlatformChange={(option) => {
                    setPlatform(option)
                    setHandoffState('idle')
                  }}
                  onToneChange={(value) => {
                    setToneIntensity(value)
                    setHandoffState('idle')
                  }}
                  onSupplementChange={(value) => {
                    setSupplement(value)
                    setHandoffState('idle')
                  }}
                  onProductChange={(value) => {
                    setProductRefId(value)
                    setHandoffState('idle')
                  }}
                  onPersonaChange={(value) => {
                    setPersonaRefId(value)
                    setHandoffState('idle')
                  }}
                  onGoalChange={(value) => {
                    setGoal(value)
                    setHandoffState('idle')
                  }}
                  onCountChange={(value) => {
                    setCount(value)
                    setHandoffState('idle')
                  }}
                  onApplyExample={applyExample}
                  onResetForm={resetForm}
                  onSubmit={(event) => {
                    event.preventDefault()
                    if (!primaryDisabled) void handleGenerate(false)
                  }}
                  onGenerateRewrite={() => void handleGenerate(true)}
                  onCancelRun={() => abortRef.current?.abort()}
                  onHandoff={() => void handleHandoff()}
                />
              </section>

              <section className="tl-lab__candidates" aria-label="标题候选工作区">
                <TitlesResultPanel
                  uid={uid}
                  method={method}
                  platform={platform}
                  items={items}
                  selectedId={selectedId}
                  editingId={editingId}
                  editingText={editingText}
                  copiedId={copiedId}
                  newTitle={newTitle}
                  onCopyAll={() => void handleCopyAll()}
                  onResetAll={resetAll}
                  onToggleSelect={(id) => setSelectedId((previous) => (previous === id ? null : id))}
                  onStartEdit={startEdit}
                  onEditingTextChange={setEditingText}
                  onCancelEdit={() => {
                    setEditingId(null)
                    setEditingText('')
                  }}
                  onSaveEdit={(event, id) => saveEdit(event, id)}
                  onRemoveItem={removeItem}
                  onCopyItem={(item) => void handleCopy(item)}
                  onNewTitleChange={setNewTitle}
                  onAddItem={addItem}
                  targetDisabled={runState === 'running' || targetHandoffBusy || handoffState === 'sending'}
                  onTargetItem={typeof actions?.bringToConversation === 'function' ? handleItemTarget : undefined}
                />
              </section>
            </div>

            <footer className="tl-dock" aria-label="版本与创作状态">
              <TitlesMetrics items={items} selectedId={selectedId} />
              <TitlesRelay
                items={items}
                selectedId={selectedId}
                runState={runState}
                runMessage={runMessage}
                handoffState={handoffState}
                handoffAvailable={handoffAvailable}
                studioReady={studioReady}
                savingHistory={history.saving}
                historyReady={history.status === 'ready'}
                onSaveVersion={() => void saveCurrentVersion()}
                onOpenHistory={() => setPageView('history')}
                onClearTarget={() => setSelectedId(null)}
              />
            </footer>
          </div>
        ) : (
          <div
            id={pageHistoryPanelId}
            role="tabpanel"
            aria-labelledby={pageHistoryTabId}
          >
            <StudioHistoryView
              pageId="titles"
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

      </RestoredBody>
    </RestoredRoot>
  )
}
