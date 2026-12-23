/**
 * 公众号工坊 — restored main-branch visual workspace.
 *
 * The primary action executes through the host-owned `context.execution`
 * adapter and only backfills verified completed results. Drafts and history
 * are stored through the injected `studioStorage` controller; handing a draft
 * to the official conversation remains an explicit secondary action. 配图 only
 * offers an honest text-only outline label and never claims images were made.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react'
import type {
  StudioContext,
  StudioExecutionInput,
  StudioPageProps,
  StudioReference,
} from '../types.ts'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarButton,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import { copyTextToClipboard } from '../clipboard.ts'
import {
  StudioHistoryView,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import {
  StudioActionBar,
  StudioCloseButton,
  StudioFormField,
  StudioSection,
  StudioSteps,
} from './shared/studio-ui.tsx'
import { AngleCandidates } from './shared/editorial/angle-candidates.tsx'
import {
  ANGLE_CANDIDATE_LIMIT,
  ANGLE_CANDIDATE_MAX_LENGTH,
  adoptableAngleCandidate,
  angleCandidateTopic,
  appendAngleCandidate,
  editAngleCandidateAt,
  isAngleCandidatesStale,
  removeAngleCandidateAt,
} from './shared/editorial/angle-candidates.ts'
import { OutlineBlocks } from './shared/editorial/outline.tsx'
import {
  appendOutlineBlock,
  editOutlineBlockAt,
  isOutlineStale,
  removeOutlineBlockAt,
} from './shared/editorial/outline.ts'
import { Glyph } from './wechat/glyphs.tsx'
import { renderRichText } from './wechat/render.tsx'
import {
  EXPRESSION_OPTIONS,
  LENGTH_OPTIONS,
  TEMPLATES,
  THEMES,
  VOICE_OPTIONS,
  WECHAT_TITLE_MAX,
  type ArticleTemplate,
  type HandoffState,
  type WechatContentMode,
  type WechatTask,
  type WorkMode,
} from './wechat/options.ts'
import {
  buildWechatDraftText,
  createInitialWechatState,
  normalizeWechatState,
  pendingOutcomeLabel,
  wechatAiSource,
  wechatAngleFingerprint,
  wechatDraftSummary,
  wechatDraftTitle,
  wechatOutlineFingerprint,
  wechatReferenceText,
  type WechatState,
} from './wechat/model.ts'
import sharedCss from './shared/restored.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import wechatCss from './wechat-article.css'

const WECHAT_STYLE = `${sharedCss}\n${wechatCss}`

function wechatBinding(task: WechatTask) {
  try { return { ready: true, label: studioBinding(`wechat-article:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

interface WechatPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly snapshot: WechatState
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => WechatState
  readonly applyNormalized: (next: WechatState) => void
  readonly onWork: () => void
}

function useWechatPersistence(options: WechatPersistenceOptions) {
  const { context, actions, snapshot, snapshotJson, composing, normalize, applyNormalized, onWork } = options
  const history = useStudioHistory<WechatState>(context, 'wechat-article')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: WechatState } | null>(null)
  const draftId = 'wechat-article:current'

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote !== undefined && remote !== null && snapshotJson === initialSnapshotJsonRef.current) {
      const next = normalize(remote)
      applyNormalized(next)
      lastSavedJsonRef.current = JSON.stringify(next)
    } else if (remote !== undefined && remote !== null) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, normalize, applyNormalized])

  const persistSnapshot = useCallback(async (json: string, data: WechatState): Promise<boolean> => {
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
          draftId, wechatDraftTitle(currentData), currentData, wechatDraftSummary(currentData), { kind: 'manual' },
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
    const saved = await historyRef.current.save(
      wechatDraftTitle(snapshot), snapshot, wechatDraftSummary(snapshot), { kind: 'manual' },
    )
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<WechatState>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    applyNormalized(normalize(entry.data))
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<WechatState>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      wechatDraftTitle(adopted),
      adopted,
      `${wechatDraftSummary(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork])

  const handleContinue = useCallback((entry: StudioHistoryEntry<WechatState>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '公众号工坊 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<WechatState>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = wechatReferenceText(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文章内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将结果放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制结果，请在官方输入框粘贴后由你发送。'
          : '未能引用该结果，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }, [actions, normalize])

  const handleDeleteEntry = useCallback(async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const handleClearHistory = useCallback(async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }, [actions])

  const persistCompletedVersion = useCallback(async (
    data: WechatState,
    source: StudioHistoryEntry<WechatState>['source'],
    summarySuffix: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = wechatDraftTitle(data)
    const summary = `${wechatDraftSummary(data)} · ${summarySuffix}`
    const draftOk = await controller.saveDraft(draftId, title, data, summary, source)
    if (draftOk) lastSavedJsonRef.current = JSON.stringify(data)
    const saved = await controller.save(title, data, summary, source)
    return saved !== null
  }, [])

  return {
    history,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
    persistCompletedVersion,
  }
}

export function RestoredWechatStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('wechat-article', injectStyle === false ? '' : WECHAT_STYLE)

  const uid = useId()
  const [state, setState] = useState<WechatState>(() => createInitialWechatState(context))
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [inputMode, setInputMode] = useState<'idea' | 'body'>('idea')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('wechat-article', () => setPageView('history'))
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [activeTask, setActiveTask] = useState<WechatTask | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      abortRef.current?.abort()
    }
  }, [])

  useEffect(() => {
    if (!settingsOpen) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSettingsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [settingsOpen])

  const applyNormalized = useCallback((next: WechatState): void => {
    setState(next)
  }, [])
  const normalizeDraft = useCallback((raw: unknown): WechatState => normalizeWechatState(raw, context), [context])
  const onWork = useCallback(() => setPageView('work'), [])
  const snapshotJson = useMemo(() => JSON.stringify(state), [state])
  const store = useWechatPersistence({
    context,
    actions,
    snapshot: state,
    snapshotJson,
    composing,
    normalize: normalizeDraft,
    applyNormalized,
    onWork,
  })
  const { history } = store

  const update = (patch: Partial<WechatState>): void => {
    setState((previous) => ({ ...previous, ...patch }))
  }

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const materials = context?.materials ?? []
  const selectedProduct = products.find((ref) => ref.id === state.productRefId) ?? null
  const selectedPersona = personas.find((ref) => ref.id === state.personaRefId) ?? null
  const selectedMaterials = state.materialRefIds
    .map((id) => materials.find((ref) => ref.id === id))
    .filter((ref): ref is StudioReference => Boolean(ref))
  const availableMaterials = materials.filter((ref) => !state.materialRefIds.includes(ref.id))

  const isArticle = state.mode === 'article'
  const canHandoff = Boolean(actions?.bringToConversation)
  const executionStatus = context?.execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const displayTitle = state.title.trim() || state.topic.trim() || (isArticle ? '文章标题将显示在这里' : '贴图标题将显示在这里')
  const selectedTheme = THEMES.find((theme) => theme.key === state.themeKey) ?? THEMES[0]
  const articleStyle = { '--no996-article-color': selectedTheme.color } as CSSProperties
  const draftText = useMemo(() => buildWechatDraftText(state, context), [state, context])
  const handoffTitle = state.title.trim() || state.topic.trim() || '公众号工坊草稿'

  const addMaterial = (id: string): void => {
    if (!id || state.materialRefIds.includes(id)) return
    update({ materialRefIds: [...state.materialRefIds, id] })
  }

  const removeMaterial = (id: string): void => {
    update({ materialRefIds: state.materialRefIds.filter((current) => current !== id) })
  }

  const insertHeading = (): void => {
    setState((previous) => {
      const base = previous.content.trimEnd()
      return { ...previous, content: base ? `${base}\n\n## 小标题\n\n` : '## 小标题\n\n' }
    })
  }

  const copyPlainText = async (): Promise<void> => {
    const text = [state.title.trim(), state.content.trim()].filter(Boolean).join('\n\n')
    if (!text) {
      notify(actions, '还没有可复制的标题或正文。', 'info')
      return
    }
    const result = await copyTextToClipboard(text)
    notify(actions, result.ok ? '已复制标题和正文（纯文本）。' : (result.error || '复制失败，请手动选择文本。'), result.ok ? 'ok' : 'warning')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    setRunState('idle')
    setRunMessage('')
    setHandoffState('sending')
    const ok = await handoffDraft(actions, {
      pageId: 'wechat-article',
      methodId: 'wechat-article',
      title: handoffTitle,
      draftText,
      context,
    })
    if (!aliveRef.current) return
    setHandoffState(ok ? 'done' : 'error')
    notify(
      actions,
      ok ? '已仅把草稿带到官方 AI 对话（未自动发送，请在对话中确认）。' : '未能带入 AI 对话，当前草稿已保留。',
      ok ? 'info' : 'error',
    )
  }

  const buildWechatInput = (task: WechatTask, targetText: string): StudioExecutionInput => {
    const taskMode = task === 'rewrite' ? 'rewrite' : 'generate'
    const platform = '公众号'
    const goal = state.goal.trim()
    const productDisplay = selectedProduct
      ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`
      : ''
    const personaDisplay = selectedPersona
      ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`
      : ''
    const productText = [productDisplay, state.productText.trim()].filter(Boolean).join('；')
    const personaText = [personaDisplay, state.personaText.trim()].filter(Boolean).join('；')
    const params: Record<string, string> = {
      contentMode: state.mode,
      audience: state.audience.trim(),
      expressionStyle: state.expressionStyle,
      length: state.length,
      voiceTone: state.voiceTone,
      creativeRequirements: state.creativeRequirements.trim(),
      referenceText: state.referenceText.trim(),
      hardCheck: String(state.hardCheck),
      extraParams: state.extraParams.trim(),
      materialText: state.materialText.trim(),
      articleTemplate: state.articleTemplate,
    }
    if (task === 'outline' || task === 'rewrite') params.title = state.title.trim()
    if (task === 'outline') {
      params.imageCount = String(state.imageCount)
      params.content = state.content.trim()
    }
    const form = {
      topic: state.topic.trim() || (task === 'outline' ? state.title.trim() || state.content.trim().slice(0, 200) : ''),
      productRefId: selectedProduct?.id ?? '',
      productText,
      personaRefId: selectedPersona?.id ?? '',
      personaText,
      goal,
      platform,
      params,
    }
    const base: StudioExecutionInput = {
      pageId: 'wechat-article',
      actionId: `wechat-article:${task}`,
      methodId: 'wechat-article',
      mode: taskMode,
      form,
      product: selectedProduct,
      persona: selectedPersona,
      ...(selectedMaterials.length > 0 ? { materials: selectedMaterials } : {}),
      goal,
      goalLabel: goal,
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    if (task === 'rewrite') return { ...base, targetItemId: 'content', targetText }
    return base
  }

  const runWechatTask = async (taskMode: 'generate' | 'rewrite'): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (taskMode === 'generate' && !state.topic.trim()) {
      notify(actions, '请先填写主题或灵感。', 'warning')
      return
    }
    if (taskMode === 'rewrite' && !state.content.trim()) {
      notify(actions, '请先填写正文，或先生成初稿后再改写。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      notify(actions, reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask(taskMode)
    setRunState('running')
    setRunMessage(taskMode === 'rewrite'
      ? '正在调用官方 AI 改写当前正文…'
      : (state.mode === 'article' ? '正在调用官方 AI 生成公众号文章…' : '正在调用官方 AI 生成贴图文案…'))
    const input = buildWechatInput(taskMode, state.content.trim())
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有草稿未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有草稿保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingOutcomeLabel(status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, 'info')
        return
      }
      const base = stateRef.current
      const source = wechatAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('生成期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (!rows.length || rows.some(row => !row)) throw Error('缺少经校验的候选内容')
      if (taskMode === 'rewrite') {
        if (rows.length !== 1 || !rows[0]) throw Error('缺少有效改写候选')
        if (!window.confirm(`仅替换公众号正文，保留其他字段。采用此改写？\n\n${rows[0]}`)) {
          setRunState('idle')
          setRunMessage('未采用改写，原稿已保留。')
          return
        }
        const next = { ...base, content: rows[0] }
        applyNormalized(next)
        const saved = await store.persistCompletedVersion(next, source, '智能改写')
        const note = '已改写正文；标题等其他内容保持原样。'
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const [title, content] = rows
      if (!title || !content || rows.length !== 2) throw Error('缺少有效文章候选')
      if ((base.title || base.content) && !window.confirm(`采用新稿并替换当前标题、正文？\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('未采用新稿，原稿已保留。')
        return
      }
      const next = { ...base, title, content }
      const note = '文章候选已回填，可继续编辑。'
      applyNormalized(next)
      const saved = await store.persistCompletedVersion(next, source, '官方 AI 生成')
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  const runWechatAux = async (task: 'angles' | 'outline'): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    const atClick = stateRef.current
    if (task === 'angles' && !atClick.topic.trim()) {
      notify(actions, '请先填写主题或灵感，再策划切入点。', 'warning')
      return
    }
    if (task === 'outline' && !(atClick.topic.trim() || atClick.title.trim() || atClick.content.trim())) {
      notify(actions, '请先填写主题、标题或正文，再生成配图文字大纲。', 'warning')
      return
    }
    const fresh = adapter.status()
    if (fresh.state !== 'ready') {
      const reason = fresh.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(`AI 执行未就绪：${reason}`)
      notify(actions, reason, 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask(task)
    setRunState('running')
    setRunMessage(task === 'angles'
      ? '正在调用官方 AI 策划切入点候选…'
      : '正在调用官方 AI 生成配图文字大纲（仅文字，不生成图片）…')
    const input = buildWechatInput(task, '')
    const savedAngleFingerprint = wechatAngleFingerprint(atClick)
    const savedOutlineFingerprint = wechatOutlineFingerprint(atClick)
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
        return
      }
      const status = outcome.status
      if (status === 'failed' || status === 'rejected') {
        const reason = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${reason}。现有草稿未改变。`)
        notify(actions, `执行失败：${reason}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || '已取消本次执行，输入与现有草稿保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState('pending')
        setRunMessage(`任务尚未完成（${pendingOutcomeLabel(status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, 'info')
        return
      }
      const base = stateRef.current
      const source = wechatAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('策划期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (!rows.length || rows.some(row => !row)) throw Error('缺少经校验的候选内容')
      const previous = task === 'angles' ? base.angleCandidates : base.outlineBlocks
      if (previous.length && !window.confirm(`替换已有${task === 'angles' ? '切入点' : '文字大纲'}？\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('已保留原有候选。')
        return
      }
      if (task === 'angles') {
        const next = { ...base, angleCandidates: rows, angleFingerprint: savedAngleFingerprint }
        setState(next)
        const saved = await store.persistCompletedVersion(next, source, '切入点策划')
        const count = next.angleCandidates.length
        const note = `已回填 ${count} 个切入点候选；当前文章尚未修改，请按需编辑或采用。`
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const next = { ...base, outlineBlocks: rows, outlineFingerprint: savedOutlineFingerprint }
      setState(next)
      const saved = await store.persistCompletedVersion(next, source, '配图文字大纲（仅文字）')
      const count = next.outlineBlocks.length
      const note = `已回填 ${count} 个配图文字大纲块（仅文字，未生成图片）。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  const editAngleCandidate = (index: number, value: string): void => {
    update({
      angleCandidates: editAngleCandidateAt(state.angleCandidates, index, value),
    })
  }

  const addAngleCandidate = (): void => {
    const next = appendAngleCandidate(state.angleCandidates)
    if (!next) return
    update({ angleCandidates: next })
  }

  const removeAngleCandidate = (index: number): void => {
    update({ angleCandidates: removeAngleCandidateAt(state.angleCandidates, index) })
  }

  const adoptAngleCandidate = (index: number): void => {
    const candidate = adoptableAngleCandidate(state.angleCandidates, index)
    if (!candidate) return
    const patch: Partial<WechatState> = { topic: angleCandidateTopic(candidate) }
    if (!state.title.trim()) patch.title = candidate.slice(0, WECHAT_TITLE_MAX)
    update(patch)
    notify(actions, '已把所选切入点填入文章主题；正文及其他已填内容保持原样。', 'info')
  }

  const editOutlineBlock = (index: number, value: string): void => {
    update({ outlineBlocks: editOutlineBlockAt(state.outlineBlocks, index, value) })
  }

  const addOutlineBlock = (): void => {
    const next = appendOutlineBlock(state.outlineBlocks)
    if (!next) return
    update({ outlineBlocks: next })
  }

  const removeOutlineBlock = (index: number): void => {
    update({ outlineBlocks: removeOutlineBlockAt(state.outlineBlocks, index) })
  }

  const resetDraft = (): void => {
    if (runState === 'running') {
      notify(actions, '正在执行中，请先取消本次执行再清空草稿。', 'warning')
      return
    }
    applyNormalized(createInitialWechatState(context))
    setAdvancedOpen(false)
    setInputMode('idea')
    setSettingsOpen(false)
    setHandoffState('idle')
    setRunState('idle')
    setRunMessage('')
    notify(actions, '已清空当前草稿。', 'info')
  }

  const handoffMessage =
    handoffState === 'sending'
      ? '正在仅把草稿带入 AI 对话…'
      : handoffState === 'done'
        ? '已仅把草稿带到官方 AI 对话（未自动发送），请在官方输入框中确认。'
        : handoffState === 'error'
          ? '未能带入 AI 对话，当前草稿已保留。'
          : ''
  const generate = wechatBinding('generate'), rewrite = wechatBinding('rewrite')
  const angles = wechatBinding('angles'), outline = wechatBinding('outline')
  const statusText = activeTask ? runMessage : runMessage || handoffMessage
  const actionHint = statusText || (!executionReady
    ? (executionReason || 'AI 执行未就绪；可手动编辑，或仅把草稿带到 AI 对话。')
    : '')
  const primaryLabel = activeTask === 'generate' && runState === 'running'
    ? (isArticle ? '正在生成公众号文章…' : '正在生成贴图文案…')
    : executionReady
      ? (isArticle ? '生成公众号文章' : '生成贴图文案')
      : 'AI 执行未就绪'
  const rewriteLabel = activeTask === 'rewrite' && runState === 'running' ? '正在改写正文…' : '智能改写'
  const primaryDisabled = !generate.ready || !executionReady || runState === 'running' || !state.topic.trim()
  const handoffDisabled = !canHandoff || handoffState === 'sending' || runState === 'running'
  const rewriteDisabled = !rewrite.ready || !executionReady || runState === 'running' || !state.content.trim()
  const currentAngleFingerprint = wechatAngleFingerprint(state)
  const currentOutlineFingerprint = wechatOutlineFingerprint(state)
  const anglesStale = isAngleCandidatesStale(state.angleCandidates, state.angleFingerprint, currentAngleFingerprint)
  const outlineStale = isOutlineStale(state.outlineBlocks, state.outlineFingerprint, currentOutlineFingerprint)
  const anglesRunning = activeTask === 'angles' && runState === 'running'
  const outlineRunning = activeTask === 'outline' && runState === 'running'
  const anglesDisabled = !angles.ready || !executionReady || runState === 'running' || !state.topic.trim()
  const outlineDisabled = !outline.ready || !executionReady || runState === 'running' || !(state.topic.trim() || state.title.trim() || state.content.trim())
  const persistNote = history.saving
    ? '正在保存草稿…'
    : history.conflict
      ? '草稿冲突，当前修改未保存'
      : history.status === 'ready'
        ? '草稿自动保存到当前空间'
        : history.status === 'loading'
          ? '正在读取草稿…'
          : '当前预览未连接业务存储'

  const articleBody =
    state.content.trim() ? (
      <div className="no996-preview-rich">{renderRichText(state.content, `${uid}-article`)}</div>
    ) : (
      <p className="no996-preview-empty">正文会显示在这里。</p>
    )
  return (
    <RestoredRoot pageId="wechat-article" className="no996-restored--wechat" labelledBy={`${uid}-title`}>
      <div className="wx-redesign" data-redesign-page="wechat-article">
        <RestoredHeader
          title="公众号快捷创作"
          titleId={`${uid}-title`}
          onBack={actions?.onBack}
          leading={
            <>
              <div className="no996-workmode-switch no996-topbarSeg" role="group" aria-label="创作模式">
                <button
                  type="button"
                  className={state.workMode === 'wizard' ? 'is-active' : ''}
                  aria-pressed={state.workMode === 'wizard'}
                  onClick={() => update({ workMode: 'wizard' })}
                >
                  <Glyph name="wand" size={12} />
                  <span>爆款复刻</span>
                </button>
                <button
                  type="button"
                  className={state.workMode === 'advanced' ? 'is-active' : ''}
                  aria-pressed={state.workMode === 'advanced'}
                  onClick={() => update({ workMode: 'advanced' })}
                >
                  <Glyph name="sparkles" size={12} />
                  <span>灵感创作</span>
                </button>
              </div>
              <div className="social-studio-mode-switch no996-topbarSeg" role="group" aria-label="内容模式">
                <button
                  type="button"
                  className={state.mode === 'article' ? 'is-active' : ''}
                  aria-pressed={state.mode === 'article'}
                  onClick={() => update({ mode: 'article' })}
                >
                  长文章
                </button>
                <button
                  type="button"
                  className={state.mode === 'image_text' ? 'is-active' : ''}
                  aria-pressed={state.mode === 'image_text'}
                  onClick={() => update({ mode: 'image_text' })}
                >
                  贴图模式
                </button>
              </div>
            </>
          }
          compact={
            <>
              <RestoredSelect
                variant="topbar"
                ariaLabel="创作模式"
                value={state.workMode}
                options={[
                  { value: 'wizard', label: '爆款复刻' },
                  { value: 'advanced', label: '灵感创作' },
                ]}
                onChange={(value) => update({ workMode: value as WorkMode })}
              />
              <RestoredSelect
                variant="topbar"
                ariaLabel="内容模式"
                value={state.mode}
                options={[
                  { value: 'article', label: '长文章' },
                  { value: 'image_text', label: '贴图模式' },
                ]}
                onChange={(value) => update({ mode: value as WechatContentMode })}
              />
            </>
          }
          actions={
            <div className="no996-restored__headActions">
              <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="公众号工坊视图" />
              <RestoredTopbarButton onClick={() => void store.saveCurrentVersion()}>
                <span>保存版本</span>
              </RestoredTopbarButton>
              <RestoredTopbarButton
                className="no996-restored__headReset"
                disabled={runState === 'running'}
                onClick={resetDraft}
              >
                <Glyph name="reset" size={12} />
                <span>清空草稿</span>
              </RestoredTopbarButton>
            </div>
          }
        />

        <RestoredBody defaultWidth={1280} minWidth={780} className="wx-page__body">
          {pageView === 'history' ? (
            <StudioHistoryView
              pageLabel="公众号工坊"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onSaveCurrent={() => void store.saveCurrentVersion()}
              onRetry={() => void history.reload()}
              onRestore={store.restoreEntry}
              onAdopt={(entry) => void store.adoptEntry(entry)}
              onContinue={store.handleContinue}
              onReference={(entry) => void store.handleReference(entry)}
              onDelete={(id) => void store.handleDeleteEntry(id)}
              onClear={() => void store.handleClearHistory()}
            />
          ) : (
            <>
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="ssc-action-hint wx-persistAlert">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                </p>
              ) : null}
              {state.workMode === 'wizard' ? (
                <div
                  className="no996-benchmark"
                  data-studio-benchmark=""
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                >
                  <div className="no996-benchmark__head">
                    <div>
                      <h2>爆款复刻向导</h2>
                      <p>对标爆款 → 拆解大纲 → 生成成稿</p>
                    </div>
                    <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => update({ workMode: 'advanced' })}>
                      回到灵感创作
                    </button>
                  </div>
                  <StudioSteps
                    steps={['对标爆款', '拆解大纲', '生成成稿']}
                    active={runState === 'running' || runState === 'done' ? 2 : runState === 'error' || runState === 'cancelled' ? 1 : 0}
                  />
                  <ol className="no996-benchmark__steps">
                    <li>
                      <span className="no996-benchmark__stepNo">01</span>
                      <div>
                        <strong>对标爆款</strong>
                        <p>粘贴对标文章标题或链接，提取结构参考。</p>
                        <span className="ssc-badge ssc-badge--common">随成稿生成</span>
                      </div>
                    </li>
                    <li>
                      <span className="no996-benchmark__stepNo">02</span>
                      <div>
                        <strong>拆解大纲</strong>
                        <p>整理开头钩子、章节小标题与素材计划。</p>
                        <span className="ssc-badge ssc-badge--common">随成稿生成</span>
                      </div>
                    </li>
                    <li>
                      <span className="no996-benchmark__stepNo">03</span>
                      <div>
                        <strong>生成成稿</strong>
                        <p>按大纲产出标题、正文与排版建议。</p>
                        <span className="ssc-badge ssc-badge--common">生成后回填</span>
                      </div>
                    </li>
                  </ol>
                  <div className="no996-benchmark__foot">
                    <p>
                      当前主题：{state.topic.trim() || '尚未填写'}；引用人设：{selectedPersona?.label ?? '未绑定'}；引用产品：
                      {selectedProduct?.label ?? '未绑定'}。
                    </p>
                    <div className="no996-benchmark__actions">
                      <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => update({ workMode: 'advanced' })}>
                        返回灵感创作
                      </button>
                      {runState === 'running' ? (
                        <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => abortRef.current?.abort()}>
                          取消执行
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--secondary ssc-btn--compact"
                        data-studio-action="handoff"
                        disabled={handoffDisabled}
                        title={!canHandoff ? '当前宿主未提供 AI 对话交接入口' : '仅把当前草稿带到官方 AI 对话（不会自动发送）'}
                        onClick={() => void handleHandoff()}
                      >
                        <Glyph name="lock" size={12} />
                        <span>{handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}</span>
                      </button>
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--primary ssc-btn--compact"
                        data-studio-primary=""
                        data-studio-action="generate"
                        disabled={primaryDisabled}
                        title={
                          !executionReady
                            ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
                            : !state.topic.trim()
                              ? '请先填写主题或灵感'
                              : ''
                        }
                        onClick={() => void runWechatTask('generate')}
                      >
                        {executionReady ? <Glyph name="sparkles" size={12} /> : <Glyph name="lock" size={12} />}
                        <span>{primaryLabel}</span>
                      </button>
                    </div>
                    {actionHint ? (
                      <p className="ssc-action-hint" role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'} aria-live="polite">
                        {actionHint}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div
                  className="wx-work"
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                >
                  <aside className="wx-prep" aria-label="写作准备">
                    <header className="wx-compactHead">
                      <h2 className="wx-prepTitle">写作输入</h2>
                      <div className="wx-inputModes" role="group" aria-label="写作方式">
                        <button type="button" className={inputMode === 'idea' ? 'is-active' : ''} aria-pressed={inputMode === 'idea'} onClick={() => setInputMode('idea')}>
                          输入想法
                        </button>
                        <button type="button" className={inputMode === 'body' ? 'is-active' : ''} aria-pressed={inputMode === 'body'} onClick={() => setInputMode('body')}>
                          已有正文
                        </button>
                      </div>
                    </header>
                    {inputMode === 'body' ? (
                      <div className="wx-bodyCompose">
                        <label className="ssc-hint" htmlFor={`${uid}-body-live`}>已有正文 · 直接编辑并查看排版预览</label>
                        <textarea
                          id={`${uid}-body-live`}
                          className="ssc-textarea wx-bodyInput"
                          data-studio-field="body"
                          aria-label="正文"
                          rows={14}
                          value={state.content}
                          placeholder={'直接输入或粘贴已有正文…\n\n用「## 小标题」分节，空行分段。'}
                          onChange={(event) => update({ content: event.target.value })}
                        />
                        <div className="wx-countRow">
                          <span className="ssc-counter">{state.content.length} 字 · 未发布</span>
                          <span className="ssc-hint">手动编辑不依赖 AI；右侧同步预览。</span>
                        </div>
                        <p className="ssc-action-hint" role="status">当前为已有正文编辑，不会调用 AI 改写或覆盖内容。</p>
                      </div>
                    ) : (
                    <>

                    <StudioSection title="写作要求" className="wx-flatSection">
                      <StudioFormField
                        label="我想写的主题或灵感"
                        required
                        hint="写清主题或素材；引用资料可选，可随时取消。"
                      >
                        <div className="wx-textareaWrap">
                          <textarea
                            id={`${uid}-topic`}
                            className="ssc-textarea"
                            data-studio-field="topic"
                            aria-label="我想写的主题或灵感"
                            rows={4}
                            maxLength={1000}
                            value={state.topic}
                            placeholder="输入公众号文章主题或粘贴长文脚本，例如：AI 时代技能重塑、职场跃迁思考…"
                            onChange={(event) => update({ topic: event.target.value })}
                          />
                          <div className="wx-countRow">
                            <span className="ssc-counter">{state.topic.length}/1000</span>
                            {state.topic ? (
                              <button type="button" className="ssc-text-btn" onClick={() => update({ topic: '' })}>
                                清空
                              </button>
                            ) : null}
                          </div>
                        </div>
                      </StudioFormField>
                      </StudioSection>
                      <details className="wx-moreFold">
                        <summary>
                          <span>更多创作定制（可选）</span>
                          <span className="wx-foldMeta">{selectedProduct ? `产品：${selectedProduct.label}` : '人设、产品、风格与参考'}</span>
                        </summary>
                        <StudioSection title="参考与风格" className="wx-flatSection">
                      <div className="ssc-two-col">
                        <StudioFormField label="创作目标">
                          <input
                            id={`${uid}-goal`}
                            className="ssc-input"
                            data-studio-field="goal"
                            aria-label="创作目标"
                            type="text"
                            maxLength={120}
                            value={state.goal}
                            placeholder="例如：建立信任、深度转化"
                            onChange={(event) => update({ goal: event.target.value })}
                          />
                        </StudioFormField>
                        <StudioFormField label="目标读者">
                          <input
                            id={`${uid}-audience`}
                            className="ssc-input"
                            data-studio-field="audience"
                            aria-label="目标读者"
                            type="text"
                            maxLength={200}
                            value={state.audience}
                            placeholder="例如：职场新人、管理者"
                            onChange={(event) => update({ audience: event.target.value })}
                          />
                        </StudioFormField>
                      </div>
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--ai"
                        data-studio-action="angles"
                        disabled={anglesDisabled}
                        title={
                          !executionReady
                            ? (executionReason || '当前 AI 执行未就绪')
                            : !state.topic.trim()
                              ? '请先填写主题或灵感'
                              : undefined
                        }
                        onClick={() => void runWechatAux('angles')}
                      >
                        <Glyph name={executionReady ? 'wand' : 'lock'} size={12} />
                        <span>{anglesRunning ? '正在调用官方 AI 策划切入点…' : 'AI 现场策划 3 个高赞切入点'}</span>
                        {anglesRunning ? <span className="ssc-spinner" aria-hidden="true" /> : null}
                      </button>
                      <AngleCandidates
                        variant="wechat"
                        candidates={state.angleCandidates}
                        stale={anglesStale}
                        onEdit={editAngleCandidate}
                        onAdd={addAngleCandidate}
                        onRemove={removeAngleCandidate}
                        onAdopt={adoptAngleCandidate}
                      />
                    </StudioSection>

                    <StudioSection title="人设与产品引用" badge="可选" className="wx-flatSection">
                      <StudioFormField label="产品引用">
                        <div className="ssc-ref-row">
                          <RestoredSelect
                            id={`${uid}-product`}
                            ariaLabel="产品引用"
                            variant="field"
                            value={state.productRefId}
                            options={[
                              {
                                value: '',
                                label: products.length === 0 ? '当前空间未提供产品资料' : '不引用已有产品',
                              },
                              ...products.map((ref) => ({
                                value: ref.id,
                                label: `${ref.label}${ref.version ? ` · ${ref.version}` : ''}`,
                              })),
                            ]}
                            onChange={(value) => update({ productRefId: value })}
                          />
                          {selectedProduct ? (
                            <StudioCloseButton
                              className="wx-refClear"
                              label={`取消产品引用：${selectedProduct.label}`}
                              onClick={() => update({ productRefId: '' })}
                            />
                          ) : null}
                        </div>
                        {selectedProduct ? (
                          <div className="ssc-ref-selected">
                            <span className="ssc-ref-dot" aria-hidden="true" />
                            <span>
                              已引用：{selectedProduct.label}
                              {selectedProduct.hint ? ` · ${selectedProduct.hint}` : ''}
                            </span>
                          </div>
                        ) : products.length === 0 ? (
                          <p className="ssc-hint">未提供可引用产品，可在「更多创作定制」里手写产品信息。</p>
                        ) : null}
                      </StudioFormField>

                      <StudioFormField label="账号人设引用">
                        <div className="ssc-ref-row">
                          <RestoredSelect
                            id={`${uid}-persona`}
                            ariaLabel="账号人设引用"
                            variant="field"
                            value={state.personaRefId}
                            options={[
                              {
                                value: '',
                                label: personas.length === 0 ? '当前空间未提供人设资料' : '不引用已有人设',
                              },
                              ...personas.map((ref) => ({
                                value: ref.id,
                                label: `${ref.label}${ref.version ? ` · ${ref.version}` : ''}`,
                              })),
                            ]}
                            onChange={(value) => update({ personaRefId: value })}
                          />
                          {selectedPersona ? (
                            <StudioCloseButton
                              className="wx-refClear"
                              label={`取消人设引用：${selectedPersona.label}`}
                              onClick={() => update({ personaRefId: '' })}
                            />
                          ) : null}
                        </div>
                        {selectedPersona ? (
                          <div className="ssc-ref-selected">
                            <span className="ssc-ref-dot" aria-hidden="true" />
                            <span>
                              已引用：{selectedPersona.label}
                              {selectedPersona.hint ? ` · ${selectedPersona.hint}` : ''}
                            </span>
                          </div>
                        ) : personas.length === 0 ? (
                          <p className="ssc-hint">未提供可引用人设，可在「更多创作定制」里手写账号口吻。</p>
                        ) : null}
                      </StudioFormField>

                      <StudioFormField
                        label="参考素材"
                        hint={materials.length === 0 ? '当前空间未提供可引用素材，可在「更多创作定制」里手写参考材料。' : undefined}
                      >
                        {selectedMaterials.length > 0 ? (
                          <div className="ssc-chip-row">
                            {selectedMaterials.map((ref) => (
                              <span key={ref.id} className="ssc-ref-chip">
                                <span>{ref.label}</span>
                                <StudioCloseButton
                                  className="wx-chipX"
                                  label={`取消素材引用：${ref.label}`}
                                  onClick={() => removeMaterial(ref.id)}
                                />
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {materials.length > 0 ? (
                          <RestoredSelect
                            id={`${uid}-material-add`}
                            ariaLabel="添加参考素材"
                            variant="field"
                            value=""
                            options={[
                              {
                                value: '',
                                label: availableMaterials.length > 0 ? '添加参考素材…' : '已选择全部素材',
                              },
                              ...availableMaterials.map((ref) => ({
                                value: ref.id,
                                label: `${ref.label}${ref.version ? ` · ${ref.version}` : ''}`,
                              })),
                            ]}
                            onChange={(value) => {
                              if (value) addMaterial(value)
                            }}
                          />
                        ) : null}
                      </StudioFormField>
                    </StudioSection>

                    <StudioSection title="风格与规格" className="wx-flatSection">
                      <StudioFormField label="核心表达风格">
                        <div className="ssc-style-grid" role="group" aria-label="核心表达风格">
                          {EXPRESSION_OPTIONS.map((option) => {
                            const active = state.expressionStyle === option.value
                            return (
                              <button
                                key={option.value}
                                type="button"
                                className={`ssc-style-card${active ? ' is-active' : ''}`}
                                aria-pressed={active}
                                onClick={() => update({ expressionStyle: option.value })}
                              >
                                <span className="ssc-style-card__head">
                                  <Glyph name={option.glyph} size={13} />
                                  <span>{option.label}</span>
                                </span>
                                <span className="ssc-style-card__sub">{option.sub}</span>
                              </button>
                            )
                          })}
                        </div>
                      </StudioFormField>

                      <div className="ssc-two-col">
                        <StudioFormField label="篇幅规格">
                          <div className="no996-seg no996-seg--fill" role="group" aria-label="篇幅规格">
                            {LENGTH_OPTIONS.map((option) => {
                              const active = state.length === option.value
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  className={active ? 'is-active' : ''}
                                  aria-pressed={active}
                                  onClick={() => update({ length: option.value })}
                                >
                                  {option.label}
                                </button>
                              )
                            })}
                          </div>
                        </StudioFormField>
                        {state.mode === 'image_text' ? (
                          <StudioFormField label="配图数量（张）">
                            <div className="ssc-number">
                              <input
                                id={`${uid}-image-count`}
                                className="ssc-input"
                                data-studio-param="imageCount"
                                aria-label="配图数量（张）"
                                type="number"
                                min={1}
                                max={9}
                                step={1}
                                value={state.imageCount}
                                onChange={(event) => {
                                  const value = Number.parseInt(event.target.value, 10)
                                  if (Number.isFinite(value)) update({ imageCount: Math.min(9, Math.max(1, value)) })
                                }}
                              />
                              <span aria-hidden="true">张</span>
                            </div>
                          </StudioFormField>
                        ) : null}
                      </div>
                    </StudioSection>

                    <StudioSection
                      title="更多创作定制"
                      badge="可选"
                      className="wx-flatSection"
                      actions={
                        <button
                          type="button"
                          className="ssc-text-btn"
                          aria-expanded={advancedOpen}
                          aria-controls={`${uid}-advanced`}
                          onClick={() => setAdvancedOpen((open) => !open)}
                        >
                          {advancedOpen ? '收起' : '展开'}
                        </button>
                      }
                    >
                      {advancedOpen ? (
                        <div id={`${uid}-advanced`} className="ssc-advanced-body">
                          <StudioFormField label="语气风格">
                            <div className="no996-seg no996-seg--fill" role="group" aria-label="语气风格">
                              {VOICE_OPTIONS.map((option) => {
                                const active = state.voiceTone === option.value
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    className={active ? 'is-active' : ''}
                                    aria-pressed={active}
                                    onClick={() => update({ voiceTone: option.value })}
                                  >
                                    {option.label}
                                  </button>
                                )
                              })}
                            </div>
                          </StudioFormField>
                          <StudioFormField label="补充具体创作要求">
                            <textarea
                              id={`${uid}-requirements`}
                              className="ssc-textarea"
                              data-studio-field="requirements"
                              aria-label="补充具体创作要求"
                              rows={2}
                              maxLength={3000}
                              value={state.creativeRequirements}
                              placeholder="告诉 AI 怎么改、强调什么、避免什么…"
                              onChange={(event) => update({ creativeRequirements: event.target.value })}
                            />
                          </StudioFormField>
                          <StudioFormField label="长文本参考素材 / 背景资料">
                            <textarea
                              id={`${uid}-reference`}
                              className="ssc-textarea"
                              data-studio-field="reference"
                              aria-label="长文本参考素材 / 背景资料"
                              rows={3}
                              maxLength={12000}
                              value={state.referenceText}
                              placeholder="粘贴参考素材正文…"
                              onChange={(event) => update({ referenceText: event.target.value })}
                            />
                          </StudioFormField>
                          <div className="ssc-subhead">手写补充上下文</div>
                          <StudioFormField label="手写产品信息">
                            <input
                              id={`${uid}-product-text`}
                              className="ssc-input"
                              data-studio-field="productText"
                              aria-label="手写产品信息"
                              type="text"
                              maxLength={200}
                              value={state.productText}
                              placeholder="例如：青柑乌龙冷泡茶包"
                              onChange={(event) => update({ productText: event.target.value })}
                            />
                          </StudioFormField>
                          <StudioFormField label="手写账号口吻 / 人设">
                            <input
                              id={`${uid}-persona-text`}
                              className="ssc-input"
                              data-studio-field="personaText"
                              aria-label="手写账号口吻 / 人设"
                              type="text"
                              maxLength={200}
                              value={state.personaText}
                              placeholder="例如：冷静克制的行业观察者"
                              onChange={(event) => update({ personaText: event.target.value })}
                            />
                          </StudioFormField>
                          <StudioFormField label="手写参考材料">
                            <textarea
                              id={`${uid}-material-text`}
                              className="ssc-textarea"
                              data-studio-field="materialText"
                              aria-label="手写参考材料"
                              rows={2}
                              maxLength={1000}
                              value={state.materialText}
                              placeholder="例如：访谈记录要点（仅本地上下文）"
                              onChange={(event) => update({ materialText: event.target.value })}
                            />
                          </StudioFormField>
                          <StudioFormField label="补充参数">
                            <input
                              id={`${uid}-extra`}
                              className="ssc-input"
                              data-studio-param="extra"
                              aria-label="补充参数"
                              type="text"
                              maxLength={300}
                              value={state.extraParams}
                              placeholder="例如：多用案例、避免夸张标题"
                              onChange={(event) => update({ extraParams: event.target.value })}
                            />
                          </StudioFormField>
                          <div className="ssc-switches">
                            <div className="ssc-switch-row">
                              <span className="ssc-switch-label">
                                <Glyph name="shield" size={13} />
                                <span>硬性合规与广告法自检</span>
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={state.hardCheck}
                                aria-label="硬性合规与广告法自检"
                                className={`ssc-switch${state.hardCheck ? ' is-on' : ''}`}
                                onClick={() => update({ hardCheck: !state.hardCheck })}
                              >
                                <span className="ssc-switch__knob" />
                              </button>
                            </div>
                            <div className="ssc-switch-row">
                              <span className="ssc-switch-label">
                                <Glyph name="tag" size={13} />
                                <span>自动推导高流量话题标签</span>
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={state.autoTags}
                                aria-label="自动推导高流量话题标签"
                                className={`ssc-switch${state.autoTags ? ' is-on' : ''}`}
                                onClick={() => update({ autoTags: !state.autoTags })}
                              >
                                <span className="ssc-switch__knob" />
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="ssc-hint">语气风格、补充要求、长文本参考与手写上下文等可选设置。</p>
                      )}
                    </StudioSection>
                      </details>

                    <div className="wx-prepActions" data-studio-actions="">
                      <StudioActionBar>
                        {runState === 'running' ? (
                          <button
                            type="button"
                            className="ssc-btn ssc-btn--secondary ssc-btn--compact"
                            onClick={() => abortRef.current?.abort()}
                          >
                            <Glyph name="close" size={12} />
                            <span>取消执行</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="ssc-btn ssc-btn--primary"
                          data-studio-primary=""
                          data-studio-action="generate"
                          disabled={primaryDisabled}
                          title={
                            !executionReady
                              ? (executionReason || '当前宿主未提供可用的 AI 执行入口')
                              : !state.topic.trim()
                                ? '请先填写主题或灵感'
                                : ''
                          }
                          onClick={() => void runWechatTask('generate')}
                        >
                          {activeTask === 'generate' && runState === 'running' ? (
                            <>
                              <span className="ssc-spinner" aria-hidden="true" />
                              <span>{primaryLabel}</span>
                            </>
                          ) : (
                            <>
                              {executionReady ? <Glyph name="sparkles" size={13} /> : <Glyph name="lock" size={13} />}
                              <span>{primaryLabel}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          className="ssc-btn ssc-btn--secondary"
                          data-studio-action="handoff"
                          disabled={handoffDisabled}
                          title={
                            !canHandoff
                              ? '当前宿主未提供 AI 对话交接入口'
                              : '仅把当前草稿带到官方 AI 对话（不会自动发送）'
                          }
                          onClick={() => void handleHandoff()}
                        >
                          <Glyph name="lock" size={12} />
                          <span>{handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}</span>
                        </button>
                        <div className="ssc-actions-row">
                          <button
                            type="button"
                            className="ssc-btn ssc-btn--secondary"
                            data-studio-action="rewrite"
                            disabled={rewriteDisabled}
                            title={
                              !executionReady
                                ? (executionReason || '当前 AI 执行未就绪')
                                : !state.content.trim()
                                  ? '请先填写正文或先生成初稿'
                                  : undefined
                            }
                            onClick={() => void runWechatTask('rewrite')}
                          >
                            <Glyph name="sparkles" size={12} />
                            <span>{rewriteLabel}</span>
                          </button>
                          <button type="button" className="ssc-btn ssc-btn--secondary" disabled title="发布能力待接入，本页不会登录或发布">
                            <Glyph name="send" size={12} />
                            <span>同步草稿到公众号 · 待接入</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          className="ssc-btn ssc-btn--secondary"
                          data-studio-action="outline"
                          disabled={outlineDisabled}
                          title={
                            !executionReady
                              ? (executionReason || '当前 AI 执行未就绪')
                              : !(state.topic.trim() || state.title.trim() || state.content.trim())
                                ? '请先填写主题、标题或正文'
                                : undefined
                          }
                          onClick={() => void runWechatAux('outline')}
                        >
                          <Glyph name="image" size={12} />
                          <span>{outlineRunning ? '正在生成配图文字大纲（仅文字）…' : '配图文字大纲（仅文字，不生成图片）'}</span>
                        </button>
                        {actionHint ? (
                          <p className="ssc-action-hint" role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'} aria-live="polite">
                            {actionHint}
                          </p>
                        ) : null}
                      </StudioActionBar>
                    </div>
                    </>
                    )}
                  </aside>

                  <div className={`wx-stage${inputMode === 'body' ? ' is-previewOnly' : ''}`}>
                    {inputMode !== 'body' ? (
                    <>
                    <section className="wx-panel wx-editor" aria-label="文章编辑">
                      <header className="wx-panelHead">
                        <span className="wx-panelTitle">文章编辑</span>
                        <span className="no996-preview-badge">{isArticle ? '长文章模式' : '贴图模式'}</span>
                      </header>
                      <div className="wx-panelBody wx-editorBody">
                        <div className="no996-wechat-editor">
                          <label className="no996-sr-only" htmlFor={`${uid}-title`}>
                            文章标题
                          </label>
                          <input
                            id={`${uid}-title`}
                            type="text"
                            className="editor-title"
                            data-studio-field="title"
                            aria-label="文章标题"
                            value={state.title}
                            maxLength={WECHAT_TITLE_MAX}
                            placeholder="输入文章标题，例如：AI 时代，什么能力更值钱？"
                            onChange={(event) => update({ title: event.target.value })}
                          />
                          <div className="no996-editor-meta">
                            <span>
                              {state.title.length}/{WECHAT_TITLE_MAX}
                            </span>
                            <button type="button" className="ssc-text-btn" onClick={insertHeading}>
                              插入小标题
                            </button>
                          </div>
                          <div className="no996-editor-body-wrap">
                            <label className="no996-sr-only" htmlFor={`${uid}-body`}>
                              正文
                            </label>
                            <textarea
                              id={`${uid}-body`}
                              className="editor-body-input"
                              data-studio-field="body"
                              aria-label="正文"
                              rows={16}
                              value={state.content}
                              placeholder={'写文章正文…\n\n用「## 小标题」分节，空行分段；右侧会同步显示标题与段落。'}
                              onChange={(event) => update({ content: event.target.value })}
                            />
                          </div>
                          <div className="no996-editor-foot">
                            <span>{persistNote} · 未发布</span>
                            <span>{state.content.length} 字</span>
                          </div>
                          <OutlineBlocks
                            variant="wechat"
                            blocks={state.outlineBlocks}
                            stale={outlineStale}
                            onEdit={editOutlineBlock}
                            onAdd={addOutlineBlock}
                            onRemove={removeOutlineBlock}
                          />
                        </div>
                      </div>
                    </section>

                    <RestoredColumnDivider
                      className="wx-divider"
                      label="调整文章编辑区宽度"
                      previewSelector=".wx-editor"
                      widthVariable="--wx-editor-width"
                      defaultWidth={480}
                      minWidth={300}
                      maxWidth={760}
                      minMainWidth={300}
                    />
                    </>
                    ) : null}

                    <section className="wx-panel wx-preview" aria-label="公众号预览">
                      <header className="wx-panelHead">
                        <span className="wx-panelTitle">排版预览</span>
                        <span className="no996-preview-badge">
                          {isArticle ? (state.layoutView === 'web' ? 'Web 排版' : state.device === 'mobile' ? '公众号 · 手机' : '公众号 · PC') : '贴图模式'}
                        </span>
                        <button
                          type="button"
                          className="ssc-btn ssc-btn--secondary ssc-btn--compact wx-copyBtn"
                          title="只复制标题与正文的纯文本，不包含排版样式"
                          onClick={() => void copyPlainText()}
                        >
                          <span>复制纯文本</span>
                        </button>
                        <button
                          type="button"
                          className="ssc-btn ssc-btn--secondary ssc-btn--compact wx-settingsBtn"
                          aria-expanded={settingsOpen}
                          aria-controls={`${uid}-layout-drawer`}
                          onClick={() => setSettingsOpen(true)}
                        >
                          <Glyph name="palette" size={12} />
                          <span>排版设置</span>
                        </button>
                      </header>
                      <div className="wx-panelBody wx-previewBody">
                        <div className="studio-preview-canvas">
                          {isArticle ? (
                            state.layoutView === 'web' ? (
                              <div className="no996-wechat-preview">
                                <article
                                  className={`no996-wechat-paper no996-article-preview is-${state.articleTemplate}`}
                                  style={articleStyle}
                                  data-theme={state.themeKey}
                                  data-template={state.articleTemplate}
                                >
                                  <div className="no996-paper-kicker">公众号文章 · 本地排版预览</div>
                                  <h1 className="no996-article-title">{displayTitle}</h1>
                                  {articleBody}
                                </article>
                              </div>
                            ) : state.device === 'mobile' ? (
                              <div className="no996-wechat-preview">
                                <div className="social-studio-wechat-mobile no996-wechat-phone">
                                  <div className="social-studio-wechat-mobile__screen">
                                    <div className="social-studio-wechat-mobile__bar">
                                      公众号
                                      <span className="social-phone-subtitle">本地预览</span>
                                    </div>
                                    <div
                                      className={`social-studio-wechat-mobile__scroll no996-article-preview is-${state.articleTemplate}`}
                                      style={articleStyle}
                                      data-theme={state.themeKey}
                                      data-template={state.articleTemplate}
                                    >
                                      <h1 className="no996-article-title">{displayTitle}</h1>
                                      {articleBody}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="no996-wechat-preview">
                                <div className="social-studio-wechat-pc no996-wechat-pc">
                                  <div className="social-studio-wechat-pc__titlebar">公众号 · PC 排版预览</div>
                                  <div
                                    className={`social-studio-wechat-pc__scroll no996-article-preview is-${state.articleTemplate}`}
                                    style={articleStyle}
                                    data-theme={state.themeKey}
                                    data-template={state.articleTemplate}
                                  >
                                    <h1 className="no996-article-title">{displayTitle}</h1>
                                    {articleBody}
                                  </div>
                                </div>
                              </div>
                            )
                          ) : (
                            <div className="no996-wechat-preview">
                              <div className="social-phone-shell no996-wechat-phone">
                                <div className="social-phone-screen">
                                  <div className="social-phone-topbar">
                                    公众号
                                    <span className="social-phone-subtitle">贴图模式 · 本地预览</span>
                                  </div>
                                  <div className="social-phone-body no996-image-draft-body">
                                    <h2 className="social-xhs-note-title">{displayTitle}</h2>
                                    {state.content.trim() ? (
                                      <div className="social-image-draft-text no996-preview-rich">
                                        {renderRichText(state.content, `${uid}-draft`)}
                                      </div>
                                    ) : (
                                      <p className="no996-preview-empty">正文会显示在这里。</p>
                                    )}
                                    <div className="no996-image-draft-gallery" aria-label={`配图占位 ${state.imageCount} 张`}>
                                      {Array.from({ length: state.imageCount }, (_, index) => (
                                        <span key={index} className="no996-image-draft-tile">
                                          配图占位 {index + 1}
                                        </span>
                                      ))}
                                    </div>
                                    <div className="no996-xhs-author">
                                      <span className="no996-xhs-author__avatar" aria-hidden="true" />
                                      <div className="no996-xhs-author__text">
                                        <strong>{selectedPersona?.label ?? '未绑定人设'}</strong>
                                        <small>公众号 · 预览</small>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </section>
                  </div>

                  {settingsOpen ? (
                    <div
                      className="wx-drawerLayer"
                      role="presentation"
                      onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSettingsOpen(false)
                      }}
                    >
                      <aside
                        className="wx-drawer"
                        id={`${uid}-layout-drawer`}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby={`${uid}-layout-title`}
                      >
                        <header className="wx-drawerHead">
                          <h2 id={`${uid}-layout-title`} className="wx-drawerTitle">
                            排版设置
                          </h2>
                          <StudioCloseButton label="关闭排版设置" onClick={() => setSettingsOpen(false)} />
                        </header>
                        <div className="wx-drawerBody">
                          <StudioFormField label="预览排版">
                            <div className="no996-seg no996-seg--fill" role="group" aria-label="预览排版">
                              <button
                                type="button"
                                className={state.layoutView === 'web' ? 'is-active' : ''}
                                aria-pressed={state.layoutView === 'web'}
                                onClick={() => update({ layoutView: 'web' })}
                              >
                                Web 排版
                              </button>
                              <button
                                type="button"
                                className={state.layoutView === 'wechat' ? 'is-active' : ''}
                                aria-pressed={state.layoutView === 'wechat'}
                                onClick={() => update({ layoutView: 'wechat' })}
                              >
                                公众号排版
                              </button>
                            </div>
                          </StudioFormField>
                          {state.layoutView === 'wechat' ? (
                            <StudioFormField label="预览设备">
                              <div className="no996-seg no996-seg--fill" role="group" aria-label="预览设备">
                                <button
                                  type="button"
                                  className={state.device === 'mobile' ? 'is-active' : ''}
                                  aria-pressed={state.device === 'mobile'}
                                  onClick={() => update({ device: 'mobile' })}
                                >
                                  手机
                                </button>
                                <button
                                  type="button"
                                  className={state.device === 'pc' ? 'is-active' : ''}
                                  aria-pressed={state.device === 'pc'}
                                  onClick={() => update({ device: 'pc' })}
                                >
                                  PC
                                </button>
                              </div>
                            </StudioFormField>
                          ) : null}
                          <StudioFormField label="排版主题色" hint="主题色只作用于本页的本地排版预览。">
                            <div className="ssc-theme-dots" role="group" aria-label="微信排版主题色调">
                              {THEMES.map((theme) => (
                                <button
                                  key={theme.key}
                                  type="button"
                                  className={`ssc-theme-dot${state.themeKey === theme.key ? ' is-active' : ''}`}
                                  style={{ backgroundColor: theme.color }}
                                  aria-label={`主题色：${theme.name}`}
                                  aria-pressed={state.themeKey === theme.key}
                                  title={theme.name}
                                  onClick={() => update({ themeKey: theme.key })}
                                />
                              ))}
                            </div>
                          </StudioFormField>
                          <StudioFormField label="排版样式模板">
                            <RestoredSelect
                              id={`${uid}-template`}
                              ariaLabel="排版样式模板"
                              variant="field"
                              value={state.articleTemplate}
                              options={TEMPLATES.map((template) => ({
                                value: template.value,
                                label: template.label,
                              }))}
                              onChange={(value) => update({ articleTemplate: value as ArticleTemplate })}
                            />
                          </StudioFormField>
                        </div>
                        <StudioActionBar className="wx-drawerActions">
                          <button type="button" className="ssc-btn ssc-btn--primary" onClick={() => setSettingsOpen(false)}>
                            完成
                          </button>
                        </StudioActionBar>
                      </aside>
                    </div>
                  ) : null}
                </div>
              )}
            </>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
