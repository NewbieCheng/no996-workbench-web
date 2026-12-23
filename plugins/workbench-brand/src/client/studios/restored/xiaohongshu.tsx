/**
 * 小红书工坊 — restored main-branch visual workspace.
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
  type KeyboardEvent,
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
  StudioDataTable,
  StudioFormField,
  StudioSection,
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
  outlinePageText as readOutlinePageText,
  removeOutlineBlockAt,
} from './shared/editorial/outline.ts'
import { Glyph } from './xiaohongshu/glyphs.tsx'
import { renderRichText } from './xiaohongshu/render.tsx'
import {
  EXPRESSION_OPTIONS,
  LENGTH_OPTIONS,
  VOICE_OPTIONS,
  XHS_ARTICLE_TITLE_MAX,
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  XHS_TITLE_MAX,
  type HandoffState,
  type WorkMode,
  type XhsContentMode,
  type XhsTask,
} from './xiaohongshu/options.ts'
import {
  buildXhsDraftText,
  createInitialXhsState,
  normalizeXhsState,
  pendingOutcomeLabel,
  withSubtitle,
  xhsAiSource,
  xhsAngleFingerprint,
  xhsDraftSummary,
  xhsDraftTitle,
  xhsOutlineFingerprint,
  xhsReferenceText,
  type XhsState,
} from './xiaohongshu/model.ts'
import sharedCss from './shared/restored.css'
import xhsCss from './xiaohongshu.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'

const XHS_STYLE = `${sharedCss}\n${xhsCss}`

function xhsBinding(task: XhsTask) {
  try { return { ready: true, label: studioBinding(`xiaohongshu:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

interface XhsPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly snapshot: XhsState
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => XhsState
  readonly applyNormalized: (next: XhsState) => void
  readonly onWork: () => void
}

function useXhsPersistence(options: XhsPersistenceOptions) {
  const { context, actions, snapshot, snapshotJson, composing, normalize, applyNormalized, onWork } = options
  const history = useStudioHistory<XhsState>(context, 'xiaohongshu')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: XhsState } | null>(null)
  const draftId = 'xiaohongshu:current'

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

  const persistSnapshot = useCallback(async (json: string, data: XhsState): Promise<boolean> => {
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
          draftId, xhsDraftTitle(currentData), currentData, xhsDraftSummary(currentData), { kind: 'manual' },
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
      xhsDraftTitle(snapshot), snapshot, xhsDraftSummary(snapshot), { kind: 'manual' },
    )
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<XhsState>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    applyNormalized(normalize(entry.data))
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<XhsState>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      xhsDraftTitle(adopted),
      adopted,
      `${xhsDraftSummary(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork])

  const handleContinue = useCallback((entry: StudioHistoryEntry<XhsState>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '小红书工坊 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<XhsState>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalize(entry.data)
    const text = xhsReferenceText(old)
    if (!text) {
      notify(actions, '这条历史记录没有可引用的笔记内容。', 'warning')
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
    data: XhsState,
    source: StudioHistoryEntry<XhsState>['source'],
    summarySuffix: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = xhsDraftTitle(data)
    const summary = `${xhsDraftSummary(data)} · ${summarySuffix}`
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

export function RestoredXiaohongshuStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('xiaohongshu', injectStyle === false ? '' : XHS_STYLE)

  const uid = useId()
  const [state, setState] = useState<XhsState>(() => createInitialXhsState(context))
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [prepCollapsed, setPrepCollapsed] = useState(false)
  const [previewTab, setPreviewTab] = useState<'text' | 'pages'>('pages')
  const [pageIndex, setPageIndex] = useState(0)
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('xiaohongshu', () => setPageView('history'))
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [activeTask, setActiveTask] = useState<XhsTask | null>(null)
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

  const applyNormalized = useCallback((next: XhsState): void => {
    setState(next)
    setTagInput('')
    setTagError(null)
  }, [])
  const normalizeDraft = useCallback((raw: unknown): XhsState => normalizeXhsState(raw, context), [context])
  const onWork = useCallback(() => setPageView('work'), [])
  const snapshotJson = useMemo(() => JSON.stringify(state), [state])
  const store = useXhsPersistence({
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

  const update = (patch: Partial<XhsState>): void => {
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
  const displayTitle = state.title.trim() || state.topic.trim() || (isArticle ? '长文章标题将显示在这里' : '笔记标题将显示在这里')
  const draftText = useMemo(() => buildXhsDraftText(state, context), [state, context])
  const handoffTitle = state.title.trim() || state.topic.trim() || '小红书工坊草稿'

  const addTag = (raw: string): void => {
    const cleaned = raw.trim().replace(/^#+/, '').replace(/\s+/g, '').slice(0, XHS_TAG_LENGTH_MAX)
    if (!cleaned) {
      setTagError('请输入话题标签。')
      return
    }
    if (state.tags.length >= XHS_TAG_MAX) {
      setTagError(`最多添加 ${XHS_TAG_MAX} 个话题标签。`)
      return
    }
    if (state.tags.includes(cleaned)) {
      setTagError('该话题标签已存在。')
      return
    }
    update({ tags: [...state.tags, cleaned] })
    setTagInput('')
    setTagError(null)
  }

  const removeTag = (index: number): void => {
    update({ tags: state.tags.filter((_, current) => current !== index) })
  }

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

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    setRunState('idle')
    setRunMessage('')
    setHandoffState('sending')
    const ok = await handoffDraft(actions, {
      pageId: 'xiaohongshu',
      methodId: 'xiaohongshu',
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

  const buildXhsInput = (task: XhsTask, targetText: string): StudioExecutionInput => {
    const taskMode = task === 'rewrite' ? 'rewrite' : 'generate'
    const platform = '小红书'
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
      autoTags: String(state.autoTags),
      hardCheck: String(state.hardCheck),
      extraParams: state.extraParams.trim(),
      materialText: state.materialText.trim(),
      summary: state.summary.trim(),
      tags: state.tags.join(','),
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
      pageId: 'xiaohongshu',
      actionId: `xiaohongshu:${task}`,
      methodId: 'xiaohongshu',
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

  const runXhsTask = async (taskMode: 'generate' | 'rewrite'): Promise<void> => {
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
      : (state.mode === 'article' ? '正在调用官方 AI 生成长文成稿…' : '正在调用官方 AI 生成笔记成稿…'))
    const input = buildXhsInput(taskMode, state.content.trim())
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
      const source = xhsAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('生成期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (!rows.length || rows.some(row => !row)) throw Error('缺少经校验的候选内容')
      if (taskMode === 'rewrite') {
        if (rows.length !== 1 || !rows[0]) throw Error('缺少有效改写候选')
        if (!window.confirm(`仅替换笔记正文，保留其他字段。采用此改写？\n\n${rows[0]}`)) {
          setRunState('idle')
          setRunMessage('未采用改写，原稿已保留。')
          return
        }
        const next = { ...base, content: rows[0] }
        applyNormalized(next)
        const saved = await store.persistCompletedVersion(next, source, '智能改写')
        const note = '已改写正文；标题、标签等其他内容保持原样。'
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`${note}${savedNote}`)
        notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      const [title, content, summary, ...tags] = rows
      if (!title || !content || !summary) throw Error('缺少有效笔记候选')
      if ((base.title || base.content || base.summary || (base.autoTags && base.tags.length)) &&
          !window.confirm(`采用新笔记并替换当前标题、摘要、正文${base.autoTags ? '及标签' : ''}？\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('未采用新笔记，原稿已保留。')
        return
      }
      const next = { ...base, title, content, summary, tags: base.autoTags ? tags : base.tags }
      const note = '笔记候选已回填，可继续编辑。'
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

  const runXhsAux = async (task: 'angles' | 'outline'): Promise<void> => {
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
    const input = buildXhsInput(task, '')
    const savedAngleFingerprint = xhsAngleFingerprint(atClick)
    const savedOutlineFingerprint = xhsOutlineFingerprint(atClick)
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
      const source = xhsAiSource(outcome)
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
        const note = `已回填 ${count} 个切入点候选；当前笔记尚未修改，请按需编辑或采用。`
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
    const maxTitle = isArticle ? XHS_ARTICLE_TITLE_MAX : XHS_TITLE_MAX
    const patch: Partial<XhsState> = { topic: angleCandidateTopic(candidate) }
    if (!state.title.trim()) patch.title = candidate.slice(0, maxTitle)
    update(patch)
    notify(actions, '已把所选切入点填入笔记主题；正文及其他已填内容保持原样。', 'info')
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
    applyNormalized(createInitialXhsState(context))
    setAdvancedOpen(false)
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
  const generate = xhsBinding('generate'), rewrite = xhsBinding('rewrite')
  const angles = xhsBinding('angles'), outline = xhsBinding('outline')
  const statusText = activeTask ? runMessage : runMessage || handoffMessage
  const actionHint = statusText || (!executionReady
    ? (executionReason || 'AI 执行未就绪；可手动编辑，或仅把草稿带到 AI 对话。')
    : '')
  const primaryLabel = activeTask === 'generate' && runState === 'running'
    ? (isArticle ? '正在生成长文成稿…' : '正在生成笔记成稿…')
    : executionReady
      ? (isArticle ? '生成长文成稿' : '生成笔记')
      : 'AI 执行未就绪'
  const rewriteLabel = activeTask === 'rewrite' && runState === 'running' ? '正在改写正文…' : '智能改写'
  const primaryDisabled = !generate.ready || !executionReady || runState === 'running' || !state.topic.trim()
  const handoffDisabled = !canHandoff || handoffState === 'sending' || runState === 'running'
  const rewriteDisabled = !rewrite.ready || !executionReady || runState === 'running' || !state.content.trim()
  const currentAngleFingerprint = xhsAngleFingerprint(state)
  const currentOutlineFingerprint = xhsOutlineFingerprint(state)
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
  const pageCount = isArticle ? 1 : Math.max(1, state.imageCount)
  const safePageIndex = Math.min(pageIndex, pageCount - 1)
  const outlinePageText = readOutlinePageText(state.outlineBlocks, safePageIndex)

  return (
    <RestoredRoot pageId="xiaohongshu" className="no996-restored--xhs">
      <RestoredHeader
        title="小红书快捷创作"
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
                <span>参考复刻</span>
              </button>
              <button
                type="button"
                className={state.workMode === 'advanced' ? 'is-active' : ''}
                aria-pressed={state.workMode === 'advanced'}
                onClick={() => update({ workMode: 'advanced' })}
              >
                <Glyph name="sparkles" size={12} />
                <span>原创笔记</span>
              </button>
            </div>
            <div className="social-studio-mode-switch no996-topbarSeg" role="group" aria-label="内容模式">
              <button
                type="button"
                className={state.mode === 'image_text' ? 'is-active' : ''}
                aria-pressed={state.mode === 'image_text'}
                onClick={() => update({ mode: 'image_text' })}
              >
                图文笔记
              </button>
              <button
                type="button"
                className={state.mode === 'article' ? 'is-active' : ''}
                aria-pressed={state.mode === 'article'}
                onClick={() => update({ mode: 'article' })}
              >
                长文章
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
                { value: 'wizard', label: '参考复刻' },
                { value: 'advanced', label: '原创笔记' },
              ]}
              onChange={(value) => update({ workMode: value as WorkMode })}
            />
            <RestoredSelect
              variant="topbar"
              ariaLabel="内容模式"
              value={state.mode}
              options={[
                { value: 'image_text', label: '图文笔记' },
                { value: 'article', label: '长文章' },
              ]}
              onChange={(value) => update({ mode: value as XhsContentMode })}
            />
          </>
        }
        actions={
          <div className="no996-restored__headActions">
            <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="小红书工坊视图" />
            {state.workMode !== 'wizard' && prepCollapsed ? (
              <RestoredTopbarButton className="xhs-btn xhs-btn--secondary xhs-btn--compact" onClick={() => setPrepCollapsed(false)}>
                <Glyph name="sparkles" size={12} />
                <span>展开创作准备</span>
              </RestoredTopbarButton>
            ) : null}
            <RestoredTopbarButton onClick={() => void store.saveCurrentVersion()}>
              <span>保存版本</span>
            </RestoredTopbarButton>
            <RestoredTopbarButton
              disabled={runState === 'running'}
              onClick={resetDraft}
            >
              <Glyph name="reset" size={12} />
              <span>清空草稿</span>
            </RestoredTopbarButton>
          </div>
        }
      />

      <RestoredBody defaultWidth={1180} minWidth={720}>
        <div className="xhs-page" data-redesign-page="xiaohongshu">
          {pageView === 'history' ? (
            <StudioHistoryView
              pageLabel="小红书工坊"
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
                <p role="alert" className="xhs-alert">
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
                    <button type="button" className="xhs-btn xhs-btn--secondary xhs-btn--compact" onClick={() => update({ workMode: 'advanced' })}>
                      回到原创笔记
                    </button>
                  </div>
                  <ol className="no996-benchmark__steps">
                    <li>
                      <span className="no996-benchmark__stepNo">01</span>
                      <div>
                        <strong>对标爆款</strong>
                        <p>粘贴对标笔记标题或链接，提取结构参考。</p>
                        <span className="xhs-badge">随成稿生成</span>
                      </div>
                    </li>
                    <li>
                      <span className="no996-benchmark__stepNo">02</span>
                      <div>
                        <strong>拆解大纲</strong>
                        <p>整理黄金钩子、分段小标题与配图计划。</p>
                        <span className="xhs-badge">随成稿生成</span>
                      </div>
                    </li>
                    <li>
                      <span className="no996-benchmark__stepNo">03</span>
                      <div>
                        <strong>生成成稿</strong>
                        <p>按大纲产出标题、正文与话题标签。</p>
                        <span className="xhs-badge">生成后回填</span>
                      </div>
                    </li>
                  </ol>
                  <div className="no996-benchmark__foot">
                    <p>
                      当前主题：{state.topic.trim() || '尚未填写'}；引用人设：{selectedPersona?.label ?? '未绑定'}；引用产品：
                      {selectedProduct?.label ?? '未绑定'}。
                    </p>
                    <div className="no996-benchmark__actions">
                      <button type="button" className="xhs-btn xhs-btn--secondary xhs-btn--compact" onClick={() => update({ workMode: 'advanced' })}>
                        返回原创笔记
                      </button>
                      {runState === 'running' ? (
                        <button type="button" className="xhs-btn xhs-btn--secondary xhs-btn--compact" onClick={() => abortRef.current?.abort()}>
                          取消执行
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="xhs-btn xhs-btn--secondary xhs-btn--compact"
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
                        className="xhs-btn xhs-btn--primary xhs-btn--compact"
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
                        onClick={() => void runXhsTask('generate')}
                      >
                        {executionReady ? <Glyph name="sparkles" size={12} /> : <Glyph name="lock" size={12} />}
                        <span>{primaryLabel}</span>
                      </button>
                    </div>
                    {actionHint ? (
                      <p className="xhs-hint" role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'} aria-live="polite">
                        {actionHint}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div
                  className={`xhs-workspace${prepCollapsed ? ' is-prep-collapsed' : ''}`}
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                >
                  {!prepCollapsed ? (
                    <aside className="xhs-pane xhs-pane--form" aria-label="创作准备">
                      <div className="xhs-pane__head">
                        <span className="xhs-pane__title">创作准备</span>
                        <span className="xhs-badge">本地</span>
                        <button
                          type="button"
                          className="xhs-collapse"
                          aria-label="收起创作准备"
                          title="收起创作准备"
                          onClick={() => setPrepCollapsed(true)}
                        >
                          <Glyph name="chevron" />
                        </button>
                      </div>
                      <div className="xhs-pane__body">
                        <details className="xhs-moreFold">
                          <summary>
                            <span>参考与素材引用（可选）</span>
                            <small>{selectedProduct?.label || selectedPersona?.label || `${selectedMaterials.length} 份素材`}</small>
                          </summary>
                        <StudioSection title="参考笔记" {...withSubtitle('引用当前空间的产品、人设与素材（可选）')} badge="可选">
                          <StudioFormField
                            label="产品引用"
                            hint={selectedProduct
                              ? `已引用：${selectedProduct.label}${selectedProduct.hint ? ` · ${selectedProduct.hint}` : ''}`
                              : products.length === 0
                                ? '未提供可引用产品，可在「更多创作定制」里手写产品信息。'
                                : undefined}
                          >
                            <div className="xhs-ref-row">
                              <RestoredSelect
                                id={`${uid}-product`}
                                variant="field"
                                ariaLabel="产品引用"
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
                                  label={`取消产品引用：${selectedProduct.label}`}
                                  onClick={() => update({ productRefId: '' })}
                                />
                              ) : null}
                            </div>
                          </StudioFormField>

                          <StudioFormField
                            label="账号人设引用"
                            hint={selectedPersona
                              ? `已引用：${selectedPersona.label}${selectedPersona.hint ? ` · ${selectedPersona.hint}` : ''}`
                              : personas.length === 0
                                ? '未提供可引用人设，可在「更多创作定制」里手写账号口吻。'
                                : undefined}
                          >
                            <div className="xhs-ref-row">
                              <RestoredSelect
                                id={`${uid}-persona`}
                                variant="field"
                                ariaLabel="账号人设引用"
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
                                  label={`取消人设引用：${selectedPersona.label}`}
                                  onClick={() => update({ personaRefId: '' })}
                                />
                              ) : null}
                            </div>
                          </StudioFormField>

                          <div className="xhs-field-block">
                            <div className="xhs-label-row">
                              <span className="xhs-label">参考素材</span>
                              <span className="xhs-counter">{selectedMaterials.length}/{materials.length}</span>
                            </div>
                            <StudioDataTable<StudioReference>
                              columns={[
                                {
                                  key: 'label',
                                  label: '已引用素材',
                                  render: (ref) => (ref.version ? `${ref.label} · ${ref.version}` : ref.label),
                                },
                              ]}
                              rows={selectedMaterials}
                              rowKey={(ref) => ref.id}
                              actions={(ref) => (
                                <StudioCloseButton
                                  label={`取消素材引用：${ref.label}`}
                                  onClick={() => removeMaterial(ref.id)}
                                />
                              )}
                              emptyText="尚未引用素材；可从下方添加，或在「素材」里手写参考材料。"
                              className="xhs-material-table"
                            />
                            {materials.length > 0 ? (
                              <RestoredSelect
                                id={`${uid}-material-add`}
                                variant="field"
                                ariaLabel="添加参考素材"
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
                          </div>
                        </StudioSection>
                        </details>

                        <StudioSection title="写一条原创笔记" {...withSubtitle('先写下主题；目标读者、结构与风格可选')}>
                          <StudioFormField
                            label="我想写的主题或灵感"
                            required
                            hint="写清主题或素材；引用资料可选，可随时取消。"
                          >
                            <div className="xhs-field-meta">
                              <span className="xhs-counter">{state.topic.length}/1000</span>
                              {state.topic ? (
                                <button type="button" className="xhs-text-btn" onClick={() => update({ topic: '' })}>
                                  清空
                                </button>
                              ) : null}
                            </div>
                            <textarea
                              id={`${uid}-topic`}
                              className="xhs-textarea"
                              data-studio-field="topic"
                              aria-label="我想写的主题或灵感"
                              rows={3}
                              maxLength={1000}
                              value={state.topic}
                              placeholder="输入小红书灵感主题，例如：租房百元逆袭、自媒体新手避坑指南…"
                              onChange={(event) => update({ topic: event.target.value })}
                            />
                          </StudioFormField>
                          </StudioSection>
                          <details className="xhs-moreFold">
                            <summary>
                              <span>更多创作定制（可选）</span>
                              <small>目标读者、风格、结构、角度与配图数量</small>
                            </summary>
                            <StudioSection title="风格与结构" className="xhs-flatSection">

                          <div className="xhs-two-col">
                            <StudioFormField label="创作目标">
                              <input
                                id={`${uid}-goal`}
                                className="xhs-input"
                                data-studio-field="goal"
                                aria-label="创作目标"
                                type="text"
                                maxLength={120}
                                value={state.goal}
                                placeholder="例如：涨粉、种草、干货收藏"
                                onChange={(event) => update({ goal: event.target.value })}
                              />
                            </StudioFormField>
                            <StudioFormField label="目标读者">
                              <input
                                id={`${uid}-audience`}
                                className="xhs-input"
                                data-studio-field="audience"
                                aria-label="目标读者"
                                type="text"
                                maxLength={200}
                                value={state.audience}
                                placeholder="例如：独居租房女生"
                                onChange={(event) => update({ audience: event.target.value })}
                              />
                            </StudioFormField>
                          </div>

                          <button
                            type="button"
                            className="xhs-ai-btn"
                            data-studio-action="angles"
                            disabled={anglesDisabled}
                            title={
                              !executionReady
                                ? (executionReason || '当前 AI 执行未就绪')
                                : !state.topic.trim()
                                  ? '请先填写主题或灵感'
                                  : undefined
                            }
                            onClick={() => void runXhsAux('angles')}
                          >
                            <Glyph name={executionReady ? 'wand' : 'lock'} size={12} />
                            <span>{anglesRunning ? '正在调用官方 AI 策划切入点…' : 'AI 现场策划 3 个高赞切入点'}</span>
                            {anglesRunning ? <span className="xhs-spinner" aria-hidden="true" /> : null}
                          </button>
                          <AngleCandidates
                            variant="xiaohongshu"
                            candidates={state.angleCandidates}
                            stale={anglesStale}
                            onEdit={editAngleCandidate}
                            onAdd={addAngleCandidate}
                            onRemove={removeAngleCandidate}
                            onAdopt={adoptAngleCandidate}
                          />

                          <div className="xhs-field-block">
                            <span className="xhs-label" id={`${uid}-style-label`}>核心表达风格</span>
                            <div className="xhs-style-grid" role="group" aria-labelledby={`${uid}-style-label`}>
                              {EXPRESSION_OPTIONS.map((option) => {
                                const active = state.expressionStyle === option.value
                                return (
                                  <button
                                    key={option.value}
                                    type="button"
                                    className={`xhs-style-card${active ? ' is-active' : ''}`}
                                    aria-pressed={active}
                                    onClick={() => update({ expressionStyle: option.value })}
                                  >
                                    <span className="xhs-style-card__head">
                                      <Glyph name={option.glyph} size={13} />
                                      <span>{option.label}</span>
                                    </span>
                                    <span className="xhs-style-card__sub">{option.sub}</span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>

                          <div className="xhs-two-col">
                            <div className="xhs-field-block">
                              <span className="xhs-label" id={`${uid}-length-label`}>篇幅规格</span>
                              <div className="xhs-segment" role="group" aria-labelledby={`${uid}-length-label`}>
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
                            </div>
                            {state.mode === 'image_text' ? (
                              <StudioFormField label="配图数量（张）" hint="仅用于排版占位，不会生成图片">
                                <div className="xhs-number">
                                  <input
                                    id={`${uid}-image-count`}
                                    className="xhs-input"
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
                          </details>

                        <details className="xhs-moreFold">
                          <summary>
                            <span>背景资料与补充要求（可选）</span>
                            <small>{state.referenceText.trim() || state.creativeRequirements.trim() ? '已填写' : '参考素材、语气与合规'}</small>
                          </summary>
                        <StudioSection title="素材" {...withSubtitle('背景资料、补充要求与手写上下文')}>
                          <StudioFormField label="长文本参考素材 / 背景资料">
                            <textarea
                              id={`${uid}-reference`}
                              className="xhs-textarea"
                              data-studio-field="reference"
                              aria-label="长文本参考素材 / 背景资料"
                              rows={3}
                              maxLength={12000}
                              value={state.referenceText}
                              placeholder="粘贴参考素材正文…"
                              onChange={(event) => update({ referenceText: event.target.value })}
                            />
                          </StudioFormField>
                          <StudioFormField label="补充具体创作要求">
                            <textarea
                              id={`${uid}-requirements`}
                              className="xhs-textarea"
                              data-studio-field="requirements"
                              aria-label="补充具体创作要求"
                              rows={2}
                              maxLength={3000}
                              value={state.creativeRequirements}
                              placeholder="告诉 AI 怎么改、强调什么、避免什么…"
                              onChange={(event) => update({ creativeRequirements: event.target.value })}
                            />
                          </StudioFormField>

                          <div className="xhs-field-block">
                            <span className="xhs-label" id={`${uid}-voice-label`}>语气风格</span>
                            <div className="xhs-segment xhs-segment--soft" role="group" aria-labelledby={`${uid}-voice-label`}>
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
                          </div>

                          <div className="xhs-switches">
                            <div className="xhs-switch-row">
                              <span className="xhs-switch-label">
                                <Glyph name="shield" size={13} />
                                <span>硬性合规与广告法自检</span>
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={state.hardCheck}
                                aria-label="硬性合规与广告法自检"
                                className={`xhs-switch${state.hardCheck ? ' is-on' : ''}`}
                                onClick={() => update({ hardCheck: !state.hardCheck })}
                              >
                                <span className="xhs-switch__knob" />
                              </button>
                            </div>
                            <div className="xhs-switch-row">
                              <span className="xhs-switch-label">
                                <Glyph name="tag" size={13} />
                                <span>自动推导高流量话题标签</span>
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={state.autoTags}
                                aria-label="自动推导高流量话题标签"
                                className={`xhs-switch${state.autoTags ? ' is-on' : ''}`}
                                onClick={() => update({ autoTags: !state.autoTags })}
                              >
                                <span className="xhs-switch__knob" />
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            className="xhs-advanced-toggle"
                            aria-expanded={advancedOpen}
                            aria-controls={`${uid}-advanced`}
                            onClick={() => setAdvancedOpen((open) => !open)}
                          >
                            <span>更多创作定制与受众偏好（可选）</span>
                            <Glyph name="chevron" className={advancedOpen ? 'is-open' : ''} />
                          </button>
                          {advancedOpen ? (
                            <div id={`${uid}-advanced`} className="xhs-advanced-body">
                              <div className="xhs-subhead">手写补充上下文</div>
                              <StudioFormField label="手写产品信息">
                                <input
                                  id={`${uid}-product-text`}
                                  className="xhs-input"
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
                                  className="xhs-input"
                                  data-studio-field="personaText"
                                  aria-label="手写账号口吻 / 人设"
                                  type="text"
                                  maxLength={200}
                                  value={state.personaText}
                                  placeholder="例如：像同事分享好物，先说结论再讲体感"
                                  onChange={(event) => update({ personaText: event.target.value })}
                                />
                              </StudioFormField>
                              <StudioFormField label="手写参考材料">
                                <textarea
                                  id={`${uid}-material-text`}
                                  className="xhs-textarea"
                                  data-studio-field="materialText"
                                  aria-label="手写参考材料"
                                  rows={2}
                                  maxLength={1000}
                                  value={state.materialText}
                                  placeholder="例如：冷泡 4 小时后的口感记录（仅本地上下文）"
                                  onChange={(event) => update({ materialText: event.target.value })}
                                />
                              </StudioFormField>
                              <StudioFormField label="补充参数">
                                <input
                                  id={`${uid}-extra`}
                                  className="xhs-input"
                                  data-studio-param="extra"
                                  aria-label="补充参数"
                                  type="text"
                                  maxLength={300}
                                  value={state.extraParams}
                                  placeholder="例如：口语化、不要夸张功效"
                                  onChange={(event) => update({ extraParams: event.target.value })}
                                />
                              </StudioFormField>
                            </div>
                          ) : null}
                        </StudioSection>
                        </details>
                      </div>
                    </aside>
                  ) : null}

                  {!prepCollapsed ? (
                    <RestoredColumnDivider
                      className="xhs-divider"
                      label="调整创作准备栏宽度"
                      previewSelector=".xhs-pane--form"
                      widthVariable="--xhs-prep-width"
                      defaultWidth={372}
                      minWidth={300}
                      maxWidth={460}
                      minMainWidth={480}
                    />
                  ) : null}

                  <section className="xhs-pane xhs-pane--preview" aria-label="内容与预览">
                    <div className="xhs-pane__head">
                      <span className="xhs-pane__title">内容与预览</span>
                      <div className="xhs-tabs" role="tablist" aria-label="内容视图">
                        <button
                          type="button"
                          role="tab"
                          className={previewTab === 'text' ? 'is-active' : ''}
                          aria-selected={previewTab === 'text'}
                          onClick={() => setPreviewTab('text')}
                        >
                          标题正文
                        </button>
                        <button
                          type="button"
                          role="tab"
                          className={previewTab === 'pages' ? 'is-active' : ''}
                          aria-selected={previewTab === 'pages'}
                          onClick={() => setPreviewTab('pages')}
                        >
                          分页图文
                        </button>
                      </div>
                      <span className="xhs-preview-badge">{isArticle ? '长文章模式' : '图文笔记模式'}</span>
                    </div>

                    <div className="xhs-pane__body">
                      {previewTab === 'text' ? (
                        <div className="xhs-editor">
                          <StudioFormField
                            label={isArticle ? '长文章标题' : '笔记标题'}
                            hint={`${state.title.length}/${isArticle ? XHS_ARTICLE_TITLE_MAX : XHS_TITLE_MAX} 字`}
                          >
                            <input
                              id={`${uid}-title`}
                              type="text"
                              className="xhs-title-input"
                              data-studio-field="title"
                              aria-label="笔记标题"
                              value={state.title}
                              maxLength={isArticle ? XHS_ARTICLE_TITLE_MAX : XHS_TITLE_MAX}
                              placeholder={isArticle ? '输入长文章标题…' : '输入笔记标题，例如：租房百元逆袭'}
                              onChange={(event) => update({ title: event.target.value })}
                            />
                          </StudioFormField>

                          {isArticle ? (
                            <StudioFormField label="摘要（可选）" hint="显示在长文章标题下方">
                              <input
                                id={`${uid}-summary`}
                                type="text"
                                className="xhs-input"
                                data-studio-field="summary"
                                aria-label="摘要（可选）"
                                maxLength={200}
                                value={state.summary}
                                placeholder="摘要（可选），显示在长文章标题下方"
                                onChange={(event) => update({ summary: event.target.value })}
                              />
                            </StudioFormField>
                          ) : null}

                          <StudioFormField label="正文" hint={`${persistNote} · 未发布`}>
                            <div className="xhs-body-wrap">
                              <textarea
                                id={`${uid}-body`}
                                className="xhs-body-input"
                                data-studio-field="body"
                                aria-label="正文"
                                rows={14}
                                value={state.content}
                                placeholder={
                                  isArticle
                                    ? '写长文正文…\n\n用「## 小标题」分节，空行分段。'
                                    : '写笔记正文…\n\n用「## 小标题」分段，空行分段。'
                                }
                                onChange={(event) => update({ content: event.target.value })}
                              />
                            </div>
                            <div className="xhs-body-foot">
                              <span>用「## 小标题」分节，空行分段</span>
                              <span className="xhs-body-foot__actions">
                                <button type="button" className="xhs-text-btn" onClick={insertHeading}>
                                  插入小标题
                                </button>
                                <span>{state.content.length} 字</span>
                              </span>
                            </div>
                          </StudioFormField>

                          {!isArticle ? (
                            <StudioFormField
                              label="话题标签"
                              hint={`${state.tags.length}/${XHS_TAG_MAX} · 可手动添加，最多 ${XHS_TAG_MAX} 个`}
                              error={tagError ?? undefined}
                            >
                              <div className="xhs-tag-row">
                                <input
                                  type="text"
                                  className="xhs-input"
                                  data-studio-field="tag"
                                  aria-label="添加话题标签"
                                  maxLength={XHS_TAG_LENGTH_MAX}
                                  value={tagInput}
                                  placeholder="输入话题，回车添加（不需要输入 #）"
                                  aria-invalid={tagError ? 'true' : undefined}
                                  onChange={(event) => {
                                    setTagInput(event.target.value)
                                    if (tagError) setTagError(null)
                                  }}
                                  onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                                    if (event.key === 'Enter') {
                                      event.preventDefault()
                                      addTag(tagInput)
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                                  onClick={() => addTag(tagInput)}
                                >
                                  添加
                                </button>
                              </div>
                              {state.tags.length > 0 ? (
                                <div className="xhs-chip-row">
                                  {state.tags.map((tag, index) => (
                                    <span key={tag} className="xhs-tag-chip">
                                      <span>#{tag}</span>
                                      <StudioCloseButton
                                        label={`移除话题：${tag}`}
                                        onClick={() => removeTag(index)}
                                        className="xhs-chip-close"
                                      />
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="xhs-hint">还没有话题标签。可手动添加，最多 {XHS_TAG_MAX} 个。</p>
                              )}
                            </StudioFormField>
                          ) : null}

                          <OutlineBlocks
                            variant="xiaohongshu"
                            blocks={state.outlineBlocks}
                            stale={outlineStale}
                            onEdit={editOutlineBlock}
                            onAdd={addOutlineBlock}
                            onRemove={removeOutlineBlock}
                          />
                        </div>
                      ) : (
                        <div className="xhs-pages">
                          <div className="xhs-pages__bar">
                            <span className="xhs-badge">本地排版 · 未发布</span>
                            <span className="xhs-counter" aria-live="polite">
                              第 {safePageIndex + 1} / {pageCount} 页 · 3:4
                            </span>
                            <span className="xhs-pages__nav">
                              <button
                                type="button"
                                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                                aria-label="上一页"
                                disabled={safePageIndex === 0}
                                onClick={() => setPageIndex(Math.max(0, safePageIndex - 1))}
                              >
                                上一页
                              </button>
                              <button
                                type="button"
                                className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                                aria-label="下一页"
                                disabled={safePageIndex >= pageCount - 1}
                                onClick={() => setPageIndex(Math.min(pageCount - 1, safePageIndex + 1))}
                              >
                                下一页
                              </button>
                            </span>
                          </div>

                          <div className="xhs-page-stage">
                            {safePageIndex === 0 ? (
                              <article className="xhs-page-card xhs-page-card--cover">
                                <div className="xhs-cover" role="img" aria-label="封面占位图，未生成真实图片">
                                  <span className="xhs-cover__badge">{isArticle ? '长文封面占位' : '图文封面占位'}</span>
                                  <span className="xhs-cover__title">{displayTitle}</span>
                                  <span className="xhs-cover__hint">CSS 占位 · 未生成图片</span>
                                </div>
                                <h2 className="xhs-page-card__title">{displayTitle}</h2>
                                {isArticle && state.summary.trim() ? (
                                  <p className="xhs-page-card__summary">{state.summary.trim()}</p>
                                ) : null}
                                {state.content.trim() ? (
                                  <div className="xhs-page-card__rich xhs-preview-rich">
                                    {renderRichText(state.content, `${uid}-page-preview`)}
                                  </div>
                                ) : (
                                  <p className="xhs-preview-empty">正文会显示在这里。</p>
                                )}
                                {state.tags.length > 0 ? (
                                  <div className="xhs-tagline" aria-label="话题标签">
                                    {state.tags.map((tag) => (
                                      <span key={tag}>#{tag}</span>
                                    ))}
                                  </div>
                                ) : null}
                                <div className="xhs-author">
                                  <span className="xhs-author__avatar" aria-hidden="true" />
                                  <div className="xhs-author__text">
                                    <strong>{selectedPersona?.label ?? '未绑定人设'}</strong>
                                    <small>作者 · 预览</small>
                                  </div>
                                </div>
                              </article>
                            ) : (
                              <article className="xhs-page-card xhs-page-card--outline">
                                <span className="xhs-badge">配图大纲 {safePageIndex + 1} · 仅文字</span>
                                <p className="xhs-page-card__outline">
                                  {outlinePageText
                                    || '这一页还没有配图文字大纲；可先在「标题正文」里生成或手写文字大纲（仅文字，不生成图片）。'}
                                </p>
                                <span className="xhs-page-card__hint">仅文字大纲 · 不生成、不上传图片</span>
                              </article>
                            )}
                          </div>

                          <div className="xhs-thumbs" role="group" aria-label="分页缩略图">
                            {Array.from({ length: pageCount }, (_, index) => (
                              <button
                                key={index}
                                type="button"
                                className={`xhs-thumb${index === safePageIndex ? ' is-active' : ''}`}
                                aria-pressed={index === safePageIndex}
                                title={`第 ${index + 1} 页`}
                                onClick={() => setPageIndex(index)}
                              >
                                <span className="xhs-thumb__no">{String(index + 1).padStart(2, '0')}</span>
                                <span className="xhs-thumb__label">{index === 0 ? '封面' : `大纲 ${index + 1}`}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="xhs-actions-wrap" data-studio-actions="">
                      <StudioActionBar className="xhs-actions">
                        {runState === 'running' ? (
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                            onClick={() => abortRef.current?.abort()}
                          >
                            <Glyph name="close" size={12} />
                            <span>取消执行</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--primary"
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
                          onClick={() => void runXhsTask('generate')}
                        >
                          {activeTask === 'generate' && runState === 'running' ? (
                            <>
                              <span className="xhs-spinner" aria-hidden="true" />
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
                          className="xhs-btn xhs-btn--secondary"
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
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary"
                          data-studio-action="rewrite"
                          disabled={rewriteDisabled}
                          title={
                            !executionReady
                              ? (executionReason || '当前 AI 执行未就绪')
                              : !state.content.trim()
                                ? '请先填写正文或先生成初稿'
                                : undefined
                          }
                          onClick={() => void runXhsTask('rewrite')}
                        >
                          <Glyph name="sparkles" size={12} />
                          <span>{rewriteLabel}</span>
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary"
                          data-studio-action="outline"
                          disabled={outlineDisabled}
                          title={
                            !executionReady
                              ? (executionReason || '当前 AI 执行未就绪')
                              : !(state.topic.trim() || state.title.trim() || state.content.trim())
                                ? '请先填写主题、标题或正文'
                                : undefined
                          }
                          onClick={() => void runXhsAux('outline')}
                        >
                          <Glyph name="image" size={12} />
                          <span>{outlineRunning ? '正在生成配图文字大纲（仅文字）…' : '配图文字大纲（仅文字，不生成图片）'}</span>
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary"
                          disabled
                          title="发布能力待接入，本页不会登录或发布"
                        >
                          <Glyph name="send" size={12} />
                          <span>{isArticle ? '同步长文到小红书' : '同步草稿到小红书'} · 待接入</span>
                        </button>
                        {actionHint ? (
                          <p
                            className="xhs-hint xhs-action-hint"
                            role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'}
                            aria-live="polite"
                          >
                            {actionHint}
                          </p>
                        ) : null}
                      </StudioActionBar>
                    </div>
                  </section>
                </div>
              )}
            </>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
