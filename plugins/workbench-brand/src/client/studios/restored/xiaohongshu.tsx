/**
 * 小红书快捷创作 — 原创笔记 / 参考复刻两条真实路径。
 *
 * 文字经官方执行通道（xiaohongshu:generate / rewrite / angles / outline）
 * 返回后只进入候选审阅区，不直接改写草稿；采用/另存/放弃/撤销均显式。
 * 逐页图片经同一官方会话的 codex_image_generate 回执核验（visual-chat
 * receipts + official channel，与视觉页同一链路），每页完成后立即持久化
 * 图片状态；只有携带可核验附件的图片才算完成，单页失败只重试该页。
 * 参考内容仅保存在当前草稿的「本页参考草稿」里，不是独立参考库；导出
 * Markdown 只含当前草稿与图片元数据，复制/导出都不代表发布。
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { StudioDraftFileResult, StudioPageProps } from '../types.ts'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  acquireSharedStyle,
  Button,
  ConfirmDialog,
  Select,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  StudioHistoryView,
  StudioViewSwitch,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import { Glyph } from './xiaohongshu/glyphs.tsx'
import {
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  type HandoffState,
  type XhsRunTask,
} from './xiaohongshu/options.ts'
import {
  buildXhsDraftText,
  createInitialXhsState,
  xhsReferenceText,
} from './xiaohongshu/model.ts'
import {
  buildXhsPages,
  isVerifiedXhsPageImage,
  normalizeXhsExtendedState,
  updateXhsPageInState,
  xhsExtSummary,
  xhsImagePrompt,
  type XhsExtendedState,
  type XhsImagePage,
  type XhsRefItem,
} from './xiaohongshu/pages.ts'
import {
  buildXhsExecutionInput,
  xhsBinding,
  type XhsExecutionInputOptions,
} from './xiaohongshu/execution.ts'
import { useXhsPersistence } from './xiaohongshu/useXhsPersistence.ts'
import { useXhsImages } from './xiaohongshu/useXhsImages.ts'
import { useXhsTextRuns, type XhsRunState } from './xiaohongshu/useXhsTextRuns.ts'
import { useXhsCandidates } from './xiaohongshu/useXhsCandidates.ts'
import { XhsCandidateReview } from './xiaohongshu/components/XhsCandidateReview.tsx'
import { XhsFormPane } from './xiaohongshu/components/XhsFormPane.tsx'
import { XhsPreviewPane } from './xiaohongshu/components/XhsPreviewPane.tsx'
import {
  attachXhsPageCrop,
  handoffXhsPageRegion,
  type XhsRegionTargetOutcome,
} from './xiaohongshu/page-target.ts'
import { handoffXhsTextTarget } from './xiaohongshu/text-target-handoff.ts'
import type { XhsTextTarget, XhsTextTargetOutcome } from './xiaohongshu/text-target-draft.ts'
import type { NormalizedRegionRect } from './visual-chat/target-draft.ts'
import {
  buildXhsMarkdown,
  downloadXhsMarkdown,
  xhsDraftHasExportableContent,
  xhsMarkdownFileName,
} from './xiaohongshu/export.ts'
import { copyTextToClipboard } from '../clipboard.ts'
import sharedCss from './shared/restored.css'
import xhsCss from './xiaohongshu.css'
import xhsTargetCss from './xiaohongshu-target.css'
import xhsUiCss from './shared/shared-controls.css'

export type { XhsRunTask } from './xiaohongshu/options.ts'
export { XHS_STRUCTURE_OPTIONS } from './xiaohongshu/options.ts'
export { buildXhsPages, xhsImagePrompt, normalizeXhsExtendedState, xhsExtSummary } from './xiaohongshu/pages.ts'
export type { XhsPageStatus, XhsImagePage, XhsRefItem, XhsExtendedState } from './xiaohongshu/pages.ts'

const XHS_STYLE = `${sharedCss}\n${xhsCss}\n${xhsTargetCss}\n${xhsUiCss}`

export function RestoredXiaohongshuStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('xiaohongshu', injectStyle === false ? '' : XHS_STYLE)

  const uid = useId()
  const [state, setState] = useState<XhsExtendedState>(() => normalizeXhsExtendedState(createInitialXhsState(context), context))
  const stateRef = useRef(state)
  stateRef.current = state
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)
  const [activePageId, setActivePageId] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('xiaohongshu', () => setPageView('history'))
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<XhsRunState>('idle')
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  const [runMessage, setRunMessage] = useState('')
  const [activeTask, setActiveTask] = useState<XhsRunTask | null>(null)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
  const [pendingRestoreEntry, setPendingRestoreEntry] = useState<StudioHistoryEntry<XhsExtendedState> | null>(null)
  const aliveRef = useRef(true)
  const applyEpochRef = useRef(0)
  const loadPageUrlRef = useRef<(page: XhsImagePage) => void>(() => {})
  const snapshotJson = useMemo(() => JSON.stringify(state), [state])

  const commitState = (next: XhsExtendedState): void => {
    stateRef.current = next
    setState(next)
  }

  const update = (patch: Partial<XhsExtendedState>): void => {
    commitState({ ...stateRef.current, ...patch })
  }

  const commitPage = (pageId: string, patch: Partial<XhsImagePage>): XhsExtendedState => {
    const current = stateRef.current
    const next = updateXhsPageInState(current, pageId, patch)
    if (next !== current) commitState(next)
    return next
  }

  const applyNormalized = useCallback((next: XhsExtendedState): void => {
    stateRef.current = next
    setState(next)
    setTagInput('')
    setTagError(null)
    setActivePageId((previous) => {
      if (next.pages.some((page) => page.id === previous)) return previous
      return next.pages[0]?.id ?? ''
    })
    for (const page of next.pages) {
      if (isVerifiedXhsPageImage(page)) loadPageUrlRef.current(page)
    }
  }, [])

  const normalizeDraft = useCallback((raw: unknown): XhsExtendedState => normalizeXhsExtendedState(raw, context), [context])
  const onWork = useCallback((): void => setPageView('work'), [])

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const materials = context?.materials ?? []
  const selectedProduct = products.find((ref) => ref.id === state.productRefId) ?? null
  const selectedPersona = personas.find((ref) => ref.id === state.personaRefId) ?? null
  const selectedMaterials = state.materialRefIds
    .map((id) => materials.find((ref) => ref.id === id))
    .filter((ref): ref is NonNullable<typeof ref> => Boolean(ref))
  const availableMaterials = materials.filter((ref) => !state.materialRefIds.includes(ref.id))
  const hasReference = Boolean(state.referenceText.trim() || selectedMaterials.length > 0)

  const selectedMaterialsForInput = (): typeof selectedMaterials => {
    const current = stateRef.current
    return current.materialRefIds
      .map((id) => materials.find((ref) => ref.id === id))
      .filter((ref): ref is NonNullable<typeof ref> => Boolean(ref))
  }

  const buildInput = (
    task: XhsRunTask,
    targetText = '',
    imagePage?: XhsExecutionInputOptions['imagePage'],
  ) => {
    const current = stateRef.current
    return buildXhsExecutionInput({
      state: current,
      selectedProduct: products.find((ref) => ref.id === current.productRefId) ?? null,
      selectedPersona: personas.find((ref) => ref.id === current.personaRefId) ?? null,
      selectedMaterials: selectedMaterialsForInput(),
      context,
      task,
      targetText,
      ...(imagePage ? { imagePage } : {}),
    })
  }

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

  const images = useXhsImages({
    context,
    actions,
    getState: () => stateRef.current,
    aliveRef,
    commitPage,
    persistDraft: store.persistDraftNow,
    buildInput,
  })
  const {
    pageUrls,
    loadErrors,
    imageAbortRef,
    invalidateRuns,
    loadPageUrl,
    retryLoadPageUrl,
    runPageImage,
    runAllPageImages,
    downloadCurrentPage,
  } = images
  loadPageUrlRef.current = (page) => { void loadPageUrl(page) }

  const setRunOutcome = useCallback((status: 'done' | 'error' | 'cancelled', message: string): void => {
    setRunState(status)
    setRunMessage(message)
  }, [])
  const notifyPage = useCallback((message: string, tone: 'ok' | 'error' | 'info' | 'warning'): void => {
    notify(actions, message, tone)
  }, [actions])

  const candidates = useXhsCandidates({
    state,
    getState: () => stateRef.current,
    applyState: applyNormalized,
    persistVersion: store.persistCompletedVersion,
    persistDraft: store.persistDraftNow,
    saveNewVersion: store.saveNewVersion,
    isRunning: () => runStateRef.current === 'running',
    setRunOutcome,
    notify: notifyPage,
    onApplied: async (candidate, next) => {
      if (candidate.task !== 'generate') return
      const applyEpoch = applyEpochRef.current
      setActivePageId(next.pages[0]?.id ?? '')
      const result = await runAllPageImages()
      if (!aliveRef.current || applyEpoch !== applyEpochRef.current) return
      if (result.cancelled) {
        const cancelledNote = '已取消本次逐页配图；文字稿已采用并保留，可在预览区按页重试生成。'
        setRunOutcome('cancelled', cancelledNote)
        notifyPage(cancelledNote, 'warning')
        return
      }
      const baseNote = result.failed === 0
        ? `全部 ${result.done} 页图片已核验完成。`
        : `图片完成 ${result.done}/${next.pages.length} 页，${result.failed} 页失败；在预览区切到该页点「重试本页」即可，不影响文字导出与其他页。`
      const persistNote = result.persistFailed > 0
        ? ` 有 ${result.persistFailed} 页图片状态未保存到草稿；请勿刷新并重试保存。`
        : ''
      const note = `${baseNote}${persistNote}`
      setRunOutcome(result.persistFailed > 0 ? 'error' : 'done', `图文处理完成：${note}`)
      notifyPage(note, result.persistFailed > 0 ? 'error' : result.failed === 0 ? 'ok' : 'warning')
    },
  })

  const textRuns = useXhsTextRuns({
    context,
    actions,
    stateRef,
    aliveRef,
    hasReference,
    runState,
    setRunState,
    setRunMessage,
    setActiveTask,
    setHandoffState,
    offerCandidate: candidates.offer,
    buildInput,
  })
  const { abortRef, runTextGenerate, runRewrite, runBreakdown, runSuggestions } = textRuns

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      abortRef.current?.abort()
      imageAbortRef.current?.abort()
    }
  }, [abortRef, imageAbortRef])

  const addTag = (raw: string): void => {
    const current = stateRef.current
    const cleaned = raw.trim().replace(/^#+/, '').replace(/\s+/g, '').slice(0, XHS_TAG_LENGTH_MAX)
    if (!cleaned) {
      setTagError('请输入话题标签。')
      return
    }
    if (current.tags.length >= XHS_TAG_MAX) {
      setTagError(`最多添加 ${XHS_TAG_MAX} 个话题标签。`)
      return
    }
    if (current.tags.includes(cleaned)) {
      setTagError('该话题标签已存在。')
      return
    }
    update({ tags: [...current.tags, cleaned] })
    setTagInput('')
    setTagError(null)
  }

  const removeTag = (index: number): void => {
    update({ tags: stateRef.current.tags.filter((_, current) => current !== index) })
  }

  const addMaterial = (id: string): void => {
    const current = stateRef.current
    if (!id || current.materialRefIds.includes(id)) return
    update({ materialRefIds: [...current.materialRefIds, id] })
  }

  const removeMaterial = (id: string): void => {
    update({ materialRefIds: stateRef.current.materialRefIds.filter((current) => current !== id) })
  }

  const appendToTopic = (text: string): void => {
    const current = stateRef.current
    update({ topic: current.topic.trim() ? `${current.topic.trimEnd()}\n${text}` : text })
  }

  const appendMaterialSegment = (): void => {
    const base = stateRef.current.materialText.trimEnd()
    update({ materialText: base ? `${base}\n\n素材：\n` : '素材：\n' })
  }

  const readTextFile = async (file: File | undefined): Promise<void> => {
    if (!file) return
    try {
      const text = await file.text()
      if (!aliveRef.current) return
      const base = stateRef.current.materialText.trimEnd()
      update({ materialText: (base ? `${base}\n\n` : '') + text.slice(0, 6000) })
      notify(actions, `已把「${file.name}」的文字追加到写前素材。`, 'info')
    } catch {
      notify(actions, '文件读取失败，素材未改变。', 'error')
    }
  }

  const draftText = useMemo(() => buildXhsDraftText(state, context), [state, context])
  const handoffTitle = state.title.trim() || state.topic.trim() || '小红书快捷创作草稿'

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    setRunState('idle')
    setRunMessage('')
    setHandoffState('sending')
    const pageLines = state.pages.map((page, index) => {
      const label = page.role === 'cover' ? '封面' : `内页 ${index}`
      const stateLabel = isVerifiedXhsPageImage(page)
        ? '已核验图片'
        : page.status === 'failed'
          ? `失败：${page.error}`
          : page.status === 'running'
            ? '生成中（未核验）'
            : '未生成图片'
      return `${index + 1}. ${label}｜${page.caption}｜${stateLabel}`
    })
    const donePageCount = state.pages.filter(isVerifiedXhsPageImage).length
    const ok = await handoffDraft(actions, {
      pageId: 'xiaohongshu',
      methodId: 'xiaohongshu',
      title: handoffTitle,
      draftText: pageLines.length ? `${draftText}\n---\n逐页图片（${donePageCount}/${state.pages.length} 页已核验）：\n${pageLines.join('\n')}` : draftText,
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

  const resetDraft = (): void => {
    if (runState === 'running') {
      notify(actions, '正在执行中，请先取消本次执行再清空草稿。', 'warning')
      return
    }
    abortRef.current?.abort()
    applyEpochRef.current += 1
    invalidateRuns()
    candidates.reset()
    applyNormalized(normalizeXhsExtendedState(createInitialXhsState(context), context))
    setActivePageId('')
    setEditOpen(false)
    setHandoffState('idle')
    setRunState('idle')
    setRunMessage('')
    notify(actions, '已清空当前草稿。', 'info')
  }

  const saveLocalReference = (): void => {
    const current = stateRef.current
    const text = xhsReferenceText(current)
    if (!text) {
      notify(actions, '当前没有可存入本页参考草稿的笔记内容。', 'warning')
      return
    }
    const item: XhsRefItem = {
      id: `ref-${Date.now()}`,
      title: (current.title.trim() || current.topic.trim() || '参考笔记').slice(0, 120),
      text,
      savedAt: Date.now(),
    }
    update({ referenceLibrary: [item, ...current.referenceLibrary].slice(0, 20) })
    setLibraryOpen(true)
    notify(actions, '已存入本页参考草稿（仅随当前草稿保存，不是独立参考库）。', 'ok')
  }

  const useReference = (item: XhsRefItem): void => {
    update({ workMode: 'wizard', referenceText: item.text, breakdownBlocks: [], breakdownBlockIds: [] })
    notify(actions, `已选用本页参考草稿「${item.title}」；点「拆解参考并预览复刻」先看拆解。`, 'info')
  }

  const deleteReference = (id: string): void => {
    update({ referenceLibrary: stateRef.current.referenceLibrary.filter((item) => item.id !== id) })
    notify(actions, '已删除该本页参考草稿。', 'info')
  }

  const copyText = async (text: string, success: string): Promise<void> => {
    const result = await copyTextToClipboard(text.trim())
    if (!result.ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    notify(actions, success, 'ok')
  }

  const buildPagesFromCurrent = async (): Promise<void> => {
    const current = stateRef.current
    if (!current.title.trim() && !current.content.trim()) {
      notify(actions, '请先填写标题或正文，或点左侧「生成小红书图文」。', 'warning')
      return
    }
    const nextPages = buildXhsPages(current.title, current.content, current.imageCount, current.pages)
    const next = { ...current, pages: nextPages }
    commitState(next)
    setActivePageId(nextPages[0]?.id ?? '')
    const saved = await store.persistDraftNow(next)
    if (!aliveRef.current) return
    if (!saved) notify(actions, '逐页文案未能立即保存到草稿；请稍后重试保存。', 'warning')
    notify(actions, `已按当前文案拆为 ${nextPages.length} 页，正在逐页生成图片。`, 'info')
    const result = await runAllPageImages()
    if (!aliveRef.current) return
    const baseNote = result.failed === 0
      ? `全部 ${result.done} 页图片已核验完成。`
      : `图片完成 ${result.done}/${nextPages.length} 页，${result.failed} 页失败；在预览区切到该页点「重试本页」即可。`
    setRunMessage(`${baseNote}${result.persistFailed > 0 ? ` 有 ${result.persistFailed} 页图片状态未保存到草稿，请勿刷新并重试保存。` : ''}`)
  }

  const exportMarkdown = (): void => {
    const current = stateRef.current
    if (!xhsDraftHasExportableContent(current)) {
      notify(actions, '当前草稿还没有可导出的标题或正文，未生成空文件。', 'warning')
      return
    }
    const markdown = buildXhsMarkdown(current)
    if (!markdown.trim()) {
      notify(actions, '当前草稿没有可导出的 Markdown 内容。', 'warning')
      return
    }
    const ok = downloadXhsMarkdown(xhsMarkdownFileName(current), markdown)
    notify(
      actions,
      ok
        ? '已开始下载整篇 Markdown 草稿（含已核验图片元数据，不含编辑控件；未发布）。'
        : '当前浏览器未能下载 Markdown；草稿保持不变，可先复制文案。',
      ok ? 'ok' : 'error',
    )
  }

  const handleUndo = (): void => {
    if (runState === 'running') return
    applyEpochRef.current += 1
    invalidateRuns()
    candidates.undo()
  }

  const requestRestore = (entry: StudioHistoryEntry<XhsExtendedState>): void => {
    setPendingRestoreEntry(entry)
  }

  const confirmRestore = (): void => {
    const entry = pendingRestoreEntry
    setPendingRestoreEntry(null)
    if (!entry) return
    applyEpochRef.current += 1
    invalidateRuns()
    candidates.reset()
    store.restoreEntry(entry)
  }

  const adoptHistory = (entry: StudioHistoryEntry<XhsExtendedState>): void => {
    applyEpochRef.current += 1
    invalidateRuns()
    candidates.reset()
    void store.adoptEntry(entry)
  }

  const confirmClearHistory = (): void => {
    setClearConfirmOpen(false)
    void store.handleClearHistory()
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
  const anglesBinding = xhsBinding('angles'), outlineBinding = xhsBinding('outline')
  const imageBinding = xhsBinding('image')
  const executionStatus = context?.execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const statusText = activeTask ? runMessage : runMessage || handoffMessage
  const actionHint = statusText || (!executionReady
    ? (executionReason || 'AI 执行未就绪；可手动编辑，或仅把草稿带到 AI 对话。')
    : '')
  const isReferenceMode = state.workMode === 'wizard'
  const runningText = runState === 'running'
  const primaryLabel = activeTask === 'generate' && runningText
    ? '正在生成图文…'
    : activeTask === 'outline' && runningText
      ? '正在拆解参考…'
      : executionReady
        ? (isReferenceMode ? '拆解参考并预览复刻' : '生成小红书图文')
        : 'AI 执行未就绪'
  const primaryDisabled = !generate.ready || !executionReady || runningText
    || (isReferenceMode ? !hasReference || !state.topic.trim() : !state.topic.trim())
  const referenceGenerateDisabled = !generate.ready || !executionReady || runningText
    || !state.topic.trim() || state.breakdownBlocks.length === 0
  const rewriteDisabled = !rewrite.ready || !executionReady || runningText || !state.content.trim()
  const outlineDisabled = !outlineBinding.ready || !executionReady || runningText || !hasReference
  const anglesDisabled = !anglesBinding.ready || !executionReady || runningText || !state.topic.trim()
  const persistNote = history.saving
    ? '正在保存草稿…'
    : history.conflict
      ? '草稿冲突，当前修改未保存'
      : history.status === 'ready'
        ? '草稿自动保存到当前空间'
        : history.status === 'loading'
          ? '正在读取草稿…'
          : '当前预览未连接业务存储'
  const pages = state.pages
  const safeActivePage = pages.length ? Math.max(0, pages.findIndex((page) => page.id === activePageId)) : 0
  const currentPage = pages[safeActivePage] ?? null
  const currentPageId = currentPage?.id ?? ''
  const currentUrl = currentPage?.attachmentId ? pageUrls[currentPage.attachmentId] ?? '' : ''
  const currentLoadError = currentPage?.attachmentId ? loadErrors[currentPage.attachmentId] : undefined
  const donePageCount = pages.filter(isVerifiedXhsPageImage).length

  const updateTagInput = (value: string): void => {
    setTagInput(value)
    if (tagError) setTagError(null)
  }

  const copyPageText = (): void => {
    if (!currentPage) return
    void copyText(
      [`第 ${safeActivePage + 1} 页（${currentPage.role === 'cover' ? '封面' : '内页'}）`, currentPage.caption, currentPage.role === 'cover' ? state.title : ''].filter(Boolean).join('\n'),
      `已复制第 ${safeActivePage + 1} 页文案。`,
    )
  }

  const handleTargetRegion = (
    pageId: string,
    attachmentId: string,
    region: NormalizedRegionRect,
    versionLabel: string,
  ): Promise<XhsRegionTargetOutcome> => handoffXhsPageRegion(
    { getState: () => stateRef.current, actions, context },
    pageId,
    attachmentId,
    region,
    versionLabel,
  )

  const handleAttachCrop = (
    pageId: string,
    attachmentId: string,
    blob: Blob,
    fileName: string,
  ): Promise<StudioDraftFileResult> => attachXhsPageCrop(
    { getState: () => stateRef.current, actions, context },
    pageId,
    attachmentId,
    blob,
    fileName,
  )

  const handleTextTarget = (target: XhsTextTarget): Promise<XhsTextTargetOutcome> => handoffXhsTextTarget(
    {
      getState: () => stateRef.current,
      actions,
      context,
      running: runState === 'running',
    },
    target,
  )

  const updatePageCaption = (value: string): void => {
    const page = stateRef.current.pages.find((item) => item.id === currentPageId)
    if (!page) return
    commitPage(currentPageId, {
      caption: value,
      dirty: page.status === 'done' ? true : page.dirty,
    })
  }

  return (
    <RestoredRoot pageId="xiaohongshu" className="no996-restored--xhs wb-ui">
      <RestoredHeader
        title="小红书快捷创作"
        onBack={actions?.onBack}
        leading={
          <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="小红书快捷创作视图" />
        }
        compact={
          <Select
            variant="toolbar"
            size="sm"
            ariaLabel="页面视图"
            value={pageView}
            options={[
              { value: 'work', label: '创作' },
              { value: 'history', label: '历史' },
            ]}
            onChange={(value) => setPageView(value as StudioViewMode)}
          />
        }
        actions={
          <div className="no996-restored__headActions">
            <Select
              variant="toolbar"
              ariaLabel="人设"
              title={selectedPersona ? `已选人设：${selectedPersona.label}` : '不关联人设时不带入任何样例'}
              value={state.personaRefId}
              options={[
                { value: '', label: personas.length === 0 ? '人设 · 未提供' : '不关联人设' },
                ...personas.map((ref) => ({
                  value: ref.id,
                  label: ref.label,
                })),
              ]}
              onChange={(value) => update({ personaRefId: value })}
            />
            <Select
              variant="toolbar"
              ariaLabel="产品"
              title={selectedProduct ? `已选产品：${selectedProduct.label}` : '不关联产品时不带货、不带入样例'}
              value={state.productRefId}
              options={[
                { value: '', label: products.length === 0 ? '产品 · 未提供' : '不关联产品' },
                ...products.map((ref) => ({
                  value: ref.id,
                  label: ref.label,
                })),
              ]}
              onChange={(value) => update({ productRefId: value })}
            />
            <Button size="sm"
              aria-expanded={libraryOpen}
              title="查看本页参考草稿（仅随当前草稿保存，不是独立参考库）"
              onClick={() => setLibraryOpen((open) => !open)}
              icon={<Glyph name="book" size={12} />}
            >
              本页参考 · {state.referenceLibrary.length}
            </Button>
            <Button size="sm"
              disabled={!candidates.canUndo || runningText}
              title={candidates.canUndo ? `撤销：${candidates.undoLabel}` : '没有可撤销的操作'}
              onClick={handleUndo}
            >
              撤销上一步
            </Button>
            <Button onClick={() => void store.saveCurrentVersion()}>
              保存版本
            </Button>
          </div>
        }
      />

      <RestoredBody defaultWidth={1280} minWidth={720}>
        <div className="xhs-page" data-redesign-page="xiaohongshu">
          {pageView === 'history' ? (
            <StudioHistoryView
              pageId="xiaohongshu"
              pageLabel="小红书快捷创作"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onSaveCurrent={() => void store.saveCurrentVersion()}
              onRetry={() => void history.reload()}
              onRestore={requestRestore}
              onAdopt={adoptHistory}
              onContinue={store.handleContinue}
              onReference={(entry) => void store.handleReference(entry)}
              onDelete={(id) => void store.handleDeleteEntry(id)}
              onClear={() => setClearConfirmOpen(true)}
            />
          ) : (
            <>
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="xhs-alert">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                </p>
              ) : null}

              <XhsCandidateReview
                items={candidates.reviewItems}
                onApply={(id) => void candidates.apply(id)}
                onDiscard={candidates.discard}
                onApplyAll={() => void candidates.applyAll()}
                onDiscardAll={candidates.discardAll}
                onSaveAsNew={(id) => void candidates.saveAsNew(id)}
              />

              <div
                className="xhs-workspace"
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={() => setComposing(false)}
              >
                <XhsFormPane
                  uid={uid}
                  state={state}
                  persistNote={persistNote}
                  isReferenceMode={isReferenceMode}
                  libraryOpen={libraryOpen}
                  hasReference={hasReference}
                  executionReady={executionReady}
                  executionReason={executionReason}
                  runningText={runningText}
                  activeTask={activeTask}
                  primaryLabel={primaryLabel}
                  primaryDisabled={primaryDisabled}
                  referenceGenerateDisabled={referenceGenerateDisabled}
                  rewriteDisabled={rewriteDisabled}
                  outlineDisabled={outlineDisabled}
                  anglesDisabled={anglesDisabled}
                  handoffState={handoffState}
                  canHandoff={Boolean(actions?.bringToConversation)}
                  actionHint={actionHint}
                  runState={runState}
                  materials={materials}
                  availableMaterials={availableMaterials}
                  selectedMaterials={selectedMaterials}
                  onUpdate={update}
                  onToggleLibrary={() => setLibraryOpen((open) => !open)}
                  onUseReference={useReference}
                  onDeleteReference={deleteReference}
                  onAddMaterial={addMaterial}
                  onRemoveMaterial={removeMaterial}
                  onAppendTopic={appendToTopic}
                  onAppendMaterialSegment={appendMaterialSegment}
                  onReadTextFile={(file) => void readTextFile(file)}
                  onBreakdown={() => void runBreakdown()}
                  onGenerate={() => void runTextGenerate()}
                  onRewrite={() => void runRewrite()}
                  onAngles={() => void runSuggestions()}
                  onTargetText={typeof actions?.bringToConversation === 'function' ? handleTextTarget : undefined}
                  onHandoff={() => void handleHandoff()}
                  onResetDraft={resetDraft}
                  onCancelRun={() => {
                    abortRef.current?.abort()
                    imageAbortRef.current?.abort()
                  }}
                />

                <RestoredColumnDivider
                  className="xhs-divider"
                  label="调整创作输入栏宽度"
                  previewSelector=".xhs-pane--form"
                  widthVariable="--xhs-prep-width"
                  defaultWidth={352}
                  minWidth={292}
                  maxWidth={420}
                  minMainWidth={480}
                />

                <XhsPreviewPane
                  uid={uid}
                  state={state}
                  persistNote={persistNote}
                  isReferenceMode={isReferenceMode}
                  pages={pages}
                  safeActivePage={safeActivePage}
                  currentPage={currentPage}
                  currentUrl={currentUrl}
                  currentLoadError={currentLoadError}
                  donePageCount={donePageCount}
                  executionReady={executionReady}
                  runState={runState}
                  imageBindingReady={imageBinding.ready}
                  editOpen={editOpen}
                  tagInput={tagInput}
                  tagError={tagError}
                  onSaveReferenceToLibrary={saveLocalReference}
                  onRunPageImage={(pageId) => void runPageImage(pageId)}
                  onPrevPage={() => {
                    if (safeActivePage > 0) setActivePageId(pages[safeActivePage - 1]!.id)
                  }}
                  onNextPage={() => {
                    if (safeActivePage < pages.length - 1) setActivePageId(pages[safeActivePage + 1]!.id)
                  }}
                  onSelectPage={(index) => setActivePageId(pages[index]?.id ?? activePageId)}
                  onToggleEditOpen={() => setEditOpen((open) => !open)}
                  onCloseEdit={() => setEditOpen(false)}
                  onCopyPageText={copyPageText}
                  onDownloadCurrentPage={() => { if (currentPageId) void downloadCurrentPage(currentPageId) }}
                  onCopyNoteText={() => void copyText(xhsReferenceText(state), '已复制笔记文案（标题、正文与话题）；复制不代表发布。')}
                  onUpdatePageCaption={updatePageCaption}
                  onBuildPagesFromCurrent={() => void buildPagesFromCurrent()}
                  onUpdate={update}
                  onTagInputChange={updateTagInput}
                  onAddTag={() => addTag(tagInput)}
                  onRemoveTag={removeTag}
                  onExportMarkdown={exportMarkdown}
                  onRetryLoadPage={() => { if (currentPageId) void retryLoadPageUrl(currentPageId) }}
                  onTargetRegion={typeof actions?.bringToConversation === 'function' && typeof actions?.openSession === 'function'
                    ? handleTargetRegion
                    : undefined}
                  onAttachCrop={typeof actions?.attachDraftFile === 'function' && typeof actions?.openSession === 'function'
                    ? handleAttachCrop
                    : undefined}
                  onTargetText={typeof actions?.bringToConversation === 'function' ? handleTextTarget : undefined}
                />
              </div>
            </>
          )}
        </div>
      </RestoredBody>

      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={confirmClearHistory}
        title="清空本页历史版本？"
        message="将清空本页已保存的历史版本；当前草稿和原会话不会被删除。"
        confirmLabel="清空历史"
        cancelLabel="保留历史"
        tone="danger"
      />
      <ConfirmDialog
        open={pendingRestoreEntry !== null}
        onClose={() => setPendingRestoreEntry(null)}
        onConfirm={confirmRestore}
        title="恢复为当前页面副本？"
        message="恢复会替换当前页面的草稿内容，原历史版本不会改变；当前未保存的修改将被替换。"
        confirmLabel="恢复副本"
        cancelLabel="保留当前"
        tone="danger"
      />
    </RestoredRoot>
  )
}
