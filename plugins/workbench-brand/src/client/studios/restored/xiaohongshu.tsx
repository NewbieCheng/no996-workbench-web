/**
 * 小红书快捷创作 — 原创笔记 / 参考复刻两条真实路径。
 *
 * 文字经官方执行通道（xiaohongshu:generate / rewrite / angles / outline）
 * 回填；逐页图片经同一官方会话的 codex_image_generate 回执核验
 * （visual-chat receipts + official channel，与视觉页同一链路）。只有携带
 * 可核验附件的图片才算完成，单页失败只重试该页；文字大纲只在参考复刻时
 * 作结构拆解预览，不冒充图片。已删除长文章分支与独立大纲面板。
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
  StudioFormField,
  StudioSection,
} from './shared/studio-ui.tsx'
import { Glyph } from './xiaohongshu/glyphs.tsx'
import {
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  XHS_TITLE_MAX,
  type HandoffState,
  type WorkMode,
} from './xiaohongshu/options.ts'
import {
  buildXhsDraftText,
  createInitialXhsState,
  normalizeGeneratedList,
  normalizeXhsState,
  pendingOutcomeLabel,
  xhsAiSource,
  xhsDraftTitle,
  xhsReferenceText,
  type XhsState,
} from './xiaohongshu/model.ts'
import { copyTextToClipboard } from '../clipboard.ts'
import {
  createOfficialVisualImageChannel,
  type VisualImageChannel,
} from './visual-chat/official-channel.ts'
import {
  extractImageEvidence,
  extensionForMediaType,
  latestVerifiedImage,
} from './visual-chat/receipts.ts'
import sharedCss from './shared/restored.css'
import xhsCss from './xiaohongshu.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'

const XHS_STYLE = `${sharedCss}\n${xhsCss}`

export type XhsRunTask = 'generate' | 'rewrite' | 'angles' | 'outline' | 'image'

function xhsBinding(task: XhsRunTask | 'image') {
  try { return { ready: true, label: studioBinding(`xiaohongshu:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

/* ------------------------------------------------------------------ */
/* Extended page state: flip pages, structure, breakdown, ref library */
/* ------------------------------------------------------------------ */

export type XhsPageStatus = 'idle' | 'running' | 'done' | 'failed'

export interface XhsImagePage {
  readonly caption: string
  readonly role: 'cover' | 'inner'
  readonly status: XhsPageStatus
  readonly error: string
  /** 图片完成后又改了图上文字（图片与文字不一致，需更换图片）。 */
  readonly dirty: boolean
  readonly attachmentId: string
  readonly sessionId: string
  readonly mediaType: string
  readonly bytes: number
  readonly width: number
  readonly height: number
}

export interface XhsRefItem {
  readonly id: string
  readonly title: string
  readonly text: string
  readonly savedAt: number
}

export interface XhsExtendedState extends XhsState {
  readonly pages: readonly XhsImagePage[]
  readonly structure: string
  readonly breakdownBlocks: readonly string[]
  readonly suggestions: readonly string[]
  readonly referenceLibrary: readonly XhsRefItem[]
}

export const XHS_STRUCTURE_OPTIONS: readonly {
  readonly value: string
  readonly label: string
  readonly expressionStyle: XhsState['expressionStyle'] | null
}[] = [
  { value: '', label: '自动匹配', expressionStyle: null },
  { value: '问题痛点型', label: '问题痛点型', expressionStyle: 'seeding' },
  { value: '清单干货型', label: '清单干货型', expressionStyle: 'dry_goods' },
  { value: '经验复盘型', label: '经验复盘型', expressionStyle: 'story' },
  { value: '对比避坑型', label: '对比避坑型', expressionStyle: 'review' },
  { value: '案例拆解型', label: '案例拆解型', expressionStyle: 'review' },
]

const SUGGESTION_STARTERS: readonly string[] = [
  '从读者的一句提问开始，再补充你的回答',
  '可以从读者的一句提问开始，再补充你的回答、产品细节和想配的照片。',
  '先讲一个具体场景，再给可执行的做法',
  '把选择标准讲清，方便读者自查',
]

function emptyPage(caption: string, role: 'cover' | 'inner'): XhsImagePage {
  return {
    caption,
    role,
    status: 'idle',
    error: '',
    dirty: false,
    attachmentId: '',
    sessionId: '',
    mediaType: '',
    bytes: 0,
    width: 0,
    height: 0,
  }
}

/** 按封面 + 内页顺序从标题与正文切出逐页图上文字（纯函数，无图片即不算完成）。 */
export function buildXhsPages(title: string, content: string, imageCount: number): XhsImagePage[] {
  const count = Math.min(9, Math.max(1, Math.round(Number.isFinite(imageCount) ? imageCount : 4)))
  const paragraphs = content
    .split(/\n{2,}/)
    .map((part) => part.replace(/^#{1,6}\s*/, '').trim())
    .filter(Boolean)
  const sentences = content
    .replace(/^#{1,6}\s*/gm, '')
    .split(/(?<=[。！？.!?])\s*/)
    .map((part) => part.trim())
    .filter((part) => part.length > 4)
  const coverCaption = (title.trim() || paragraphs[0] || sentences[0] || '小红书笔记').slice(0, 120)
  const pages: XhsImagePage[] = [emptyPage(coverCaption, 'cover')]
  const innerCount = count - 1
  for (let index = 0; index < innerCount; index += 1) {
    const fromParagraph = paragraphs[index + 1] ?? paragraphs[index] ?? ''
    const fromSentences = sentences.slice(index * 2, index * 2 + 2).join('')
    const caption = (fromSentences || fromParagraph || coverCaption).slice(0, 160)
    pages.push(emptyPage(caption, 'inner'))
  }
  return pages
}

export function xhsImagePrompt(
  page: XhsImagePage,
  index: number,
  total: number,
  topic: string,
  title: string,
  productText: string,
): string {
  const subject = topic.trim() || title.trim() || '小红书笔记'
  const product = productText.trim() ? `产品信息（仅作画面参考，不得虚构产品外观细节）：${productText.trim().slice(0, 200)}。` : ''
  return [
    `小红书笔记第 ${index + 1}/${total} 页，${page.role === 'cover' ? '封面图' : '内页图'}，竖版 3:4 构图。`,
    `主题：${subject.slice(0, 200)}。`,
    `本页要表达：${page.caption.trim().slice(0, 200)}。`,
    product,
    '画面简洁清晰、主体突出，为图上文字留出干净区域；不要添加无关文字、水印、价格、销量或品牌标识，不要虚构实拍证据。',
  ].filter(Boolean).join('')
}

function normalizePages(raw: unknown): XhsImagePage[] {
  if (!Array.isArray(raw)) return []
  const pages: XhsImagePage[] = []
  for (const item of raw.slice(0, 9)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.slice(0, max) : '')
    const statusRaw = record.status
    pages.push({
      caption: text(record.caption, 500),
      role: record.role === 'cover' ? 'cover' : 'inner',
      status: statusRaw === 'done' || statusRaw === 'failed' ? statusRaw : 'idle',
      error: text(record.error, 300),
      dirty: Boolean(record.dirty),
      attachmentId: text(record.attachmentId, 80),
      sessionId: text(record.sessionId, 160),
      mediaType: text(record.mediaType, 40),
      bytes: Number.isFinite(Number(record.bytes)) ? Number(record.bytes) : 0,
      width: Number.isFinite(Number(record.width)) ? Number(record.width) : 0,
      height: Number.isFinite(Number(record.height)) ? Number(record.height) : 0,
    })
  }
  return pages
}

function normalizeLibrary(raw: unknown): XhsRefItem[] {
  if (!Array.isArray(raw)) return []
  const items: XhsRefItem[] = []
  for (const item of raw.slice(0, 20)) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const text = typeof record.text === 'string' ? record.text.slice(0, 12000) : ''
    if (!text) continue
    items.push({
      id: typeof record.id === 'string' && record.id ? record.id.slice(0, 80) : `ref-${items.length + 1}`,
      title: typeof record.title === 'string' ? record.title.slice(0, 120) : text.split('\n')[0]?.slice(0, 120) ?? '参考笔记',
      text,
      savedAt: Number.isFinite(Number(record.savedAt)) ? Number(record.savedAt) : 0,
    })
  }
  return items
}

/**
 * Old drafts (long-article mode / outline-only) load as plain图文 drafts:
 * mode is forced to image_text, title re-capped to 40, and stored outline /
 * angle fields are dropped from the page (shared model fields stay readable
 * for history compatibility but are no longer rendered).
 */
export function normalizeXhsExtendedState(raw: unknown, context?: StudioContext): XhsExtendedState {
  const base = normalizeXhsState(raw, context)
  const value = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const structure = typeof value.structure === 'string'
    && XHS_STRUCTURE_OPTIONS.some((option) => option.value === value.structure)
    ? value.structure
    : ''
  return {
    ...base,
    mode: 'image_text',
    title: base.title.slice(0, XHS_TITLE_MAX),
    pages: normalizePages(value.pages),
    structure,
    breakdownBlocks: normalizeGeneratedList(value.breakdownBlocks, 5, 1000),
    suggestions: normalizeGeneratedList(value.suggestions, 3, 800),
    referenceLibrary: normalizeLibrary(value.referenceLibrary),
  }
}

export function xhsExtSummary(data: XhsExtendedState): string {
  const done = data.pages.filter((page) => page.status === 'done' && page.attachmentId).length
  return `图文笔记 · ${data.pages.length} 页图片（${done}/${data.pages.length} 页已核验） · ${data.content.trim().length} 字`
}

/* ------------------------------------------------------------------ */
/* Persistence (draft + history through the injected studioStorage)    */
/* ------------------------------------------------------------------ */

interface XhsPersistenceOptions {
  readonly context?: StudioContext
  readonly actions: StudioPageProps['actions']
  readonly snapshot: XhsExtendedState
  readonly snapshotJson: string
  readonly composing: boolean
  readonly normalize: (raw: unknown) => XhsExtendedState
  readonly applyNormalized: (next: XhsExtendedState) => void
  readonly onWork: () => void
}

function useXhsPersistence(options: XhsPersistenceOptions) {
  const { context, actions, snapshot, snapshotJson, composing, normalize, applyNormalized, onWork } = options
  const history = useStudioHistory<XhsExtendedState>(context, 'xiaohongshu')
  const historyRef = useRef(history)
  historyRef.current = history
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ readonly json: string; readonly data: XhsExtendedState } | null>(null)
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

  const persistSnapshot = useCallback(async (json: string, data: XhsExtendedState): Promise<boolean> => {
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
          draftId, xhsDraftTitle(currentData), currentData, xhsExtSummary(currentData), { kind: 'manual' },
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
      xhsDraftTitle(snapshot), snapshot, xhsExtSummary(snapshot), { kind: 'manual' },
    )
    notify(actions, saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。', saved ? 'ok' : 'error')
  }, [actions, snapshot])

  const restoreEntry = useCallback((entry: StudioHistoryEntry<XhsExtendedState>): void => {
    if (typeof window !== 'undefined' && snapshotJson !== lastSavedJsonRef.current
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')) {
      return
    }
    applyNormalized(normalize(entry.data))
    onWork()
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }, [actions, applyNormalized, normalize, onWork, snapshotJson])

  const adoptEntry = useCallback(async (entry: StudioHistoryEntry<XhsExtendedState>): Promise<void> => {
    const adopted = normalize(entry.data)
    applyNormalized(adopted)
    const ok = await historyRef.current.save(
      xhsDraftTitle(adopted),
      adopted,
      `${xhsExtSummary(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    onWork()
    notify(actions, ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。', ok ? 'ok' : 'error')
  }, [actions, applyNormalized, normalize, onWork])

  const handleContinue = useCallback((entry: StudioHistoryEntry<XhsExtendedState>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '小红书快捷创作 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }, [actions])

  const handleReference = useCallback(async (entry: StudioHistoryEntry<XhsExtendedState>): Promise<void> => {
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
    data: XhsExtendedState,
    source: StudioHistoryEntry<XhsExtendedState>['source'],
    summarySuffix: string,
  ): Promise<boolean> => {
    const controller = historyRef.current
    const title = xhsDraftTitle(data)
    const summary = `${xhsExtSummary(data)} · ${summarySuffix}`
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function RestoredXiaohongshuStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('xiaohongshu', injectStyle === false ? '' : XHS_STYLE)

  const uid = useId()
  const [state, setState] = useState<XhsExtendedState>(() => normalizeXhsExtendedState(createInitialXhsState(context), context))
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)
  const [activePage, setActivePage] = useState(0)
  const [editOpen, setEditOpen] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [pageUrls, setPageUrls] = useState<Readonly<Record<string, string>>>({})
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('xiaohongshu', () => setPageView('history'))
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [activeTask, setActiveTask] = useState<XhsRunTask | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const imageAbortRef = useRef<AbortController | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const aliveRef = useRef(true)
  const urlsRef = useRef<Record<string, string>>({})
  const channel: VisualImageChannel = useMemo(() => createOfficialVisualImageChannel(), [])

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      abortRef.current?.abort()
      imageAbortRef.current?.abort()
      for (const url of Object.values(urlsRef.current)) {
        try { URL.revokeObjectURL(url) } catch { /* already released */ }
      }
      urlsRef.current = {}
    }
  }, [])

  const loadPageUrl = useCallback(async (page: XhsImagePage): Promise<void> => {
    if (!page.attachmentId || !page.sessionId || urlsRef.current[page.attachmentId]) return
    const loaded = await channel.loadAttachment(page.sessionId, {
      attachmentId: page.attachmentId,
      mediaType: page.mediaType || 'image/png',
      bytes: page.bytes,
      width: page.width,
      height: page.height,
    })
    if (!loaded.ok || !aliveRef.current) return
    try {
      const url = URL.createObjectURL(new Blob([loaded.bytes], { type: page.mediaType || 'image/png' }))
      urlsRef.current = { ...urlsRef.current, [page.attachmentId]: url }
      setPageUrls({ ...urlsRef.current })
    } catch { /* preview unavailable; record stays downloadable after reload */ }
  }, [channel])

  const applyNormalized = useCallback((next: XhsExtendedState): void => {
    setState(next)
    setTagInput('')
    setTagError(null)
    setActivePage((prev) => Math.min(prev, Math.max(0, next.pages.length - 1)))
    for (const page of next.pages) {
      if (page.status === 'done' && page.attachmentId && page.sessionId) void loadPageUrl(page)
    }
  }, [loadPageUrl])
  const normalizeDraft = useCallback((raw: unknown): XhsExtendedState => normalizeXhsExtendedState(raw, context), [context])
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

  const update = (patch: Partial<XhsExtendedState>): void => {
    setState((previous) => ({ ...previous, ...patch }))
  }

  const updatePage = (index: number, patch: Partial<XhsImagePage>): void => {
    setState((previous) => ({
      ...previous,
      pages: previous.pages.map((page, current) => (current === index ? { ...page, ...patch } : page)),
    }))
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
  const hasReference = Boolean(state.referenceText.trim() || selectedMaterials.length > 0)

  const canHandoff = Boolean(actions?.bringToConversation)
  const executionStatus = context?.execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const draftText = useMemo(() => buildXhsDraftText(state, context), [state, context])
  const handoffTitle = state.title.trim() || state.topic.trim() || '小红书快捷创作草稿'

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

  const appendToTopic = (text: string): void => {
    update({ topic: state.topic.trim() ? `${state.topic.trimEnd()}\n${text}` : text })
  }

  const appendMaterialSegment = (): void => {
    const base = state.materialText.trimEnd()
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

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending' || runState === 'running') return
    setRunState('idle')
    setRunMessage('')
    setHandoffState('sending')
    const pageLines = state.pages.map((page, index) => {
      const label = page.role === 'cover' ? '封面' : `内页 ${index}`
      const stateLabel = page.status === 'done' && page.attachmentId ? '已核验图片' : page.status === 'failed' ? `失败：${page.error}` : '未生成图片'
      return `${index + 1}. ${label}｜${page.caption}｜${stateLabel}`
    })
    const ok = await handoffDraft(actions, {
      pageId: 'xiaohongshu',
      methodId: 'xiaohongshu',
      title: handoffTitle,
      draftText: pageLines.length ? `${draftText}\n---\n逐页图片（${state.pages.filter((page) => page.status === 'done' && page.attachmentId).length}/${state.pages.length} 页已核验）：\n${pageLines.join('\n')}` : draftText,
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

  const structureExpression = XHS_STRUCTURE_OPTIONS.find((option) => option.value === state.structure)?.expressionStyle ?? null

  const buildXhsInput = (
    task: XhsRunTask,
    targetText = '',
    imagePage?: { readonly index: number; readonly page: XhsImagePage },
  ): StudioExecutionInput => {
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
    const structureRequirement = state.structure
      ? `笔记结构：${state.structure}（请按此结构组织封面与内页）`
      : '笔记结构：自动匹配（请按主题自动选择问题痛点、清单干货、经验复盘、对比避坑或案例拆解结构）'
    const params: Record<string, string> = {
      contentMode: 'image_text',
      audience: state.audience.trim(),
      expressionStyle: structureExpression ?? state.expressionStyle,
      length: state.length,
      voiceTone: state.voiceTone,
      creativeRequirements: [structureRequirement, state.creativeRequirements.trim()].filter(Boolean).join('\n'),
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
      params.content = state.referenceText.trim()
    }
    if (task === 'image' && imagePage) {
      params.pageIndex = String(imagePage.index)
      params.pageRole = imagePage.page.role
      params.caption = imagePage.page.caption.trim()
      params.imagePrompt = xhsImagePrompt(
        imagePage.page,
        imagePage.index,
        stateRef.current.pages.length || state.pages.length,
        state.topic,
        state.title,
        productText,
      )
      params.structure = state.structure || '自动匹配'
    }
    const topicForTask = task === 'outline'
      ? state.topic.trim() || state.referenceText.trim().slice(0, 200)
      : task === 'image'
        ? state.topic.trim() || state.title.trim()
        : state.topic.trim()
    const form = {
      topic: topicForTask,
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

  const failPageImage = (index: number, message: string): boolean => {
    updatePage(index, { status: 'failed', error: message.slice(0, 300) })
    return false
  }

  /** Generate (or regenerate) exactly one page image; other pages are untouched. */
  const runPageImage = async (index: number): Promise<boolean> => {
    const adapter = context?.execution
    const page = stateRef.current.pages[index]
    if (!page) return false
    if (!adapter) return failPageImage(index, '当前宿主未提供 AI 执行入口，图片未生成。')
    const fresh = adapter.status()
    if (fresh.state !== 'ready') return failPageImage(index, fresh.reason || '当前空间尚未配置可用模型。')
    const binding = xhsBinding('image')
    if (!binding.ready) {
      return failPageImage(index, '生图动作尚未注册到共享注册表（xiaohongshu:image），图片未生成；文字稿已保留，待注册接入后可重试本页。')
    }
    const controller = new AbortController()
    imageAbortRef.current = controller
    updatePage(index, { status: 'running', error: '' })
    try {
      const outcome = await submitStudioAction(adapter, buildXhsInput('image', '', { index, page }), {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 240_000,
      })
      if (!aliveRef.current) return false
      if (controller.signal.aborted) return failPageImage(index, '已取消本页生成。')
      if (outcome.status !== 'completed') {
        return failPageImage(index, outcome.error || outcome.message || '生图任务未完成。')
      }
      const sessionId = outcome.sessionId
      if (!sessionId) return failPageImage(index, '生图会话未返回，无法核验图片附件。')
      const events = await channel.readEvents(sessionId)
      if (!aliveRef.current || controller.signal.aborted) return failPageImage(index, '已取消本页生成。')
      const evidence = extractImageEvidence(events.records)
      const image = latestVerifiedImage(evidence.images)
      if (!image) {
        const failures = [...evidence.failures].sort((a, b) => (b.seq ?? -1) - (a.seq ?? -1))
        return failPageImage(index, failures[0]?.message || 'codex_image_generate 未返回可核验的图片附件。')
      }
      const loaded = await channel.loadAttachment(sessionId, image.attachment)
      if (!aliveRef.current) return false
      if (!loaded.ok) return failPageImage(index, loaded.message)
      const previousId = stateRef.current.pages[index]?.attachmentId
      let objectUrl = ''
      try {
        objectUrl = URL.createObjectURL(new Blob([loaded.bytes], { type: image.attachment.mediaType }))
      } catch {
        return failPageImage(index, '浏览器无法预览已核验的图片，未标记完成。')
      }
      urlsRef.current = { ...urlsRef.current, [image.attachment.attachmentId]: objectUrl }
      setPageUrls({ ...urlsRef.current })
      if (previousId && previousId !== image.attachment.attachmentId) {
        const oldUrl = urlsRef.current[previousId]
        if (oldUrl) {
          try { URL.revokeObjectURL(oldUrl) } catch { /* ignore */ }
          const rest = { ...urlsRef.current }
          delete rest[previousId]
          urlsRef.current = rest
          setPageUrls(rest)
        }
      }
      updatePage(index, {
        status: 'done',
        error: '',
        dirty: false,
        attachmentId: image.attachment.attachmentId,
        sessionId,
        mediaType: image.attachment.mediaType,
        bytes: image.attachment.bytes,
        width: image.attachment.width,
        height: image.attachment.height,
      })
      return true
    } catch (error) {
      if (!aliveRef.current) return false
      if (controller.signal.aborted) return failPageImage(index, '已取消本页生成。')
      const raw = error instanceof Error ? error.message : '生图调用失败'
      const message = /ACTION_UNKNOWN|未知创作动作|未注册/.test(raw)
        ? '生图动作尚未注册到共享注册表（xiaohongshu:image），图片未生成；文字稿已保留，待注册接入后可重试本页。'
        : raw
      return failPageImage(index, message)
    } finally {
      if (imageAbortRef.current === controller) imageAbortRef.current = null
    }
  }

  const runAllPageImages = async (total: number): Promise<{ readonly done: number; readonly failed: number }> => {
    let done = 0
    let failed = 0
    for (let index = 0; index < total; index += 1) {
      if (!aliveRef.current || imageAbortRef.current?.signal.aborted) break
      const ok = await runPageImage(index)
      if (ok) done += 1
      else failed += 1
    }
    return { done, failed }
  }

  const runTextGenerate = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!state.topic.trim()) {
      notify(actions, '请先在左侧写下这篇笔记想分享什么。', 'warning')
      return
    }
    if (state.workMode === 'wizard' && !hasReference) {
      notify(actions, '参考复刻请先粘贴参考笔记全文，或从参考库选择一篇。', 'warning')
      return
    }
    if (state.workMode === 'wizard' && state.breakdownBlocks.length === 0) {
      notify(actions, '请先点「拆解参考并预览复刻」，看清拆解后再用自己的素材生成。', 'warning')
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
    setActiveTask('generate')
    setRunState('running')
    setRunMessage('正在调用官方 AI 生成笔记图文（标题、正文与话题）…')
    const input = buildXhsInput('generate')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次生成，输入与现有草稿保留。')
        notify(actions, '已取消本次生成，输入与现有草稿保留。', 'info')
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
      const [title, content, summary, ...tags] = rows
      if (!title || !content || !summary) throw Error('缺少有效笔记候选')
      if ((base.title || base.content || base.summary || (base.autoTags && base.tags.length)) &&
          !window.confirm(`采用新笔记并替换当前标题、摘要、正文${base.autoTags ? '及标签' : ''}？逐页图片将按新文案重新生成。\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('未采用新笔记，原稿已保留。')
        return
      }
      const pages = buildXhsPages(title, content, base.imageCount)
      const next: XhsExtendedState = {
        ...base, title, content, summary, tags: base.autoTags ? tags : base.tags, pages,
      }
      applyNormalized(next)
      setActivePage(0)
      const saved = await store.persistCompletedVersion(next, source, '官方 AI 生成图文')
      const savedNote = saved ? '文字稿已保存到业务历史。' : '文字稿已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`标题与正文已回填，共 ${pages.length} 页；正在按封面与内页顺序逐页生成图片，单页失败可单独重试。${savedNote}`)
      notify(actions, `笔记文字已回填（${pages.length} 页），正在逐页生成图片。`, saved ? 'ok' : 'error')
      const imageResult = await runAllPageImages(pages.length)
      if (!aliveRef.current) return
      const imageNote = imageResult.failed === 0
        ? `全部 ${imageResult.done} 页图片已核验完成。`
        : `图片完成 ${imageResult.done}/${pages.length} 页，${imageResult.failed} 页失败；在预览区切到该页点「重试本页」即可，不影响其他页。`
      setRunMessage(`图文处理完成：${imageNote}${savedNote}`)
      notify(actions, imageNote, imageResult.failed === 0 ? 'ok' : 'warning')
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

  const runRewrite = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!state.content.trim()) {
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
    setActiveTask('rewrite')
    setRunState('running')
    setRunMessage('正在调用官方 AI 改写当前正文…')
    const input = buildXhsInput('rewrite', state.content.trim())
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次改写，输入与现有草稿保留。')
        notify(actions, '已取消本次改写，输入与现有草稿保留。', 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        setRunState(failed ? 'error' : 'pending')
        setRunMessage(failed ? `执行失败：${message}。现有草稿未改变。` : `任务尚未完成（${pendingOutcomeLabel(outcome.status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      const base = stateRef.current
      const source = xhsAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('改写期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (rows.length !== 1 || !rows[0]) throw Error('缺少有效改写候选')
      if (!window.confirm(`仅替换笔记正文，保留其他字段与已有图片。采用此改写？\n\n${rows[0]}`)) {
        setRunState('idle')
        setRunMessage('未采用改写，原稿已保留。')
        return
      }
      const next = { ...base, content: rows[0] }
      applyNormalized(next)
      const saved = await store.persistCompletedVersion(next, source, '智能改写')
      const note = '已改写正文；标题、标签与已有图片保持原样，图上文字如需同步请更换图片。'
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

  /** 参考复刻第一步：用 outline 合同拆解参考笔记结构（仅文字预览，不是图片）。 */
  const runBreakdown = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!hasReference) {
      notify(actions, '请先粘贴参考笔记全文，或从参考库选择一篇。', 'warning')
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
    setActiveTask('outline')
    setRunState('running')
    setRunMessage('正在拆解参考笔记的结构…')
    const input = buildXhsInput('outline')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次拆解，参考笔记与现有草稿保留。')
        notify(actions, '已取消本次拆解，参考笔记与现有草稿保留。', 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        const failed = outcome.status === 'failed' || outcome.status === 'rejected'
        setRunState(failed ? 'error' : 'pending')
        setRunMessage(failed ? `拆解失败：${message}。现有草稿未改变。` : `拆解尚未完成（${pendingOutcomeLabel(outcome.status)}）：${message} 现有草稿未改变。`)
        notify(actions, message, failed ? 'error' : 'info')
        return
      }
      const base = stateRef.current
      const source = xhsAiSource(outcome)
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(base) !== snapshotJson) throw Error('拆解期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '') ?? []
      if (!rows.length || rows.some(row => !row)) throw Error('缺少经校验的拆解内容')
      if (base.breakdownBlocks.length && !window.confirm(`替换已有拆解（${base.breakdownBlocks.length} 条）？\n\n${rows.join('\n\n')}`)) {
        setRunState('idle')
        setRunMessage('已保留原有拆解。')
        return
      }
      const next = { ...base, breakdownBlocks: rows }
      applyNormalized(next)
      const saved = await store.persistCompletedVersion(next, source, '参考笔记拆解')
      const savedNote = saved ? '拆解已保存到业务历史。' : '拆解已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`已拆解参考笔记 ${rows.length} 个结构块（仅文字预览，不是图片）。对照右侧拆解与素材，再点「用我的素材生成图文」。${savedNote}`)
      notify(actions, `已拆解 ${rows.length} 个结构块，请对照后用自己的素材生成。`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行，输入与现有草稿保留。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`拆解失败：${message}。现有草稿未改变。`)
        notify(actions, `拆解失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  /** 输入建议：用 angles 合同生成 3 条可点选建议，点选只填入主题框。 */
  const runSuggestions = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可直接使用下方静态建议。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (!state.topic.trim()) {
      notify(actions, '请先写下这篇笔记想分享什么，再生成建议。', 'warning')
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
    setActiveTask('angles')
    setRunState('running')
    setRunMessage('正在生成输入建议…')
    const input = buildXhsInput('angles')
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次建议生成，现有输入保留。')
        return
      }
      if (outcome.status !== 'completed') {
        const message = outcome.message || outcome.error || '任务尚未完成，等待官方会话返回。'
        setRunState(outcome.status === 'failed' || outcome.status === 'rejected' ? 'error' : 'pending')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      if (!aliveRef.current || controller.signal.aborted) return
      if (JSON.stringify(stateRef.current) !== snapshotJson) throw Error('生成建议期间草稿已修改，请在官方会话查看候选')
      const rows = outcome.items?.map(item => item.text?.trim() ?? '').filter(Boolean) ?? []
      if (!rows.length) throw Error('缺少有效建议候选')
      update({ suggestions: rows.slice(0, 3) })
      setRunState('done')
      setRunMessage('已生成 3 条输入建议；点选任意一条只会填进左侧主题框，不会改动正文。')
      notify(actions, '已生成输入建议，点选即可填入主题框。', 'info')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次建议生成，现有输入保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`建议生成失败：${message}。现有输入未改变。`)
        notify(actions, `建议生成失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      setActiveTask(null)
    }
  }

  const resetDraft = (): void => {
    if (runState === 'running') {
      notify(actions, '正在执行中，请先取消本次执行再清空草稿。', 'warning')
      return
    }
    imageAbortRef.current?.abort()
    applyNormalized(normalizeXhsExtendedState(createInitialXhsState(context), context))
    setActivePage(0)
    setEditOpen(false)
    setHandoffState('idle')
    setRunState('idle')
    setRunMessage('')
    notify(actions, '已清空当前草稿。', 'info')
  }

  const saveReferenceToLibrary = (): void => {
    const text = xhsReferenceText(state)
    if (!text) {
      notify(actions, '当前没有可存入参考库的笔记内容。', 'warning')
      return
    }
    const item: XhsRefItem = {
      id: `ref-${Date.now()}`,
      title: (state.title.trim() || state.topic.trim() || '参考笔记').slice(0, 120),
      text,
      savedAt: Date.now(),
    }
    update({ referenceLibrary: [item, ...state.referenceLibrary].slice(0, 20) })
    setLibraryOpen(true)
    notify(actions, '已确认并存入参考库；之后可在参考复刻中直接选取。', 'ok')
  }

  const useReference = (item: XhsRefItem): void => {
    update({ workMode: 'wizard', referenceText: item.text, breakdownBlocks: [] })
    notify(actions, `已选参考笔记「${item.title}」；点「拆解参考并预览复刻」先看拆解。`, 'info')
  }

  const deleteReference = (id: string): void => {
    update({ referenceLibrary: state.referenceLibrary.filter((item) => item.id !== id) })
    notify(actions, '已删除该参考笔记。', 'info')
  }

  const copyText = async (text: string, success: string): Promise<void> => {
    const result = await copyTextToClipboard(text.trim())
    if (!result.ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    notify(actions, success, 'ok')
  }

  const downloadCurrentPage = (): void => {
    const page = state.pages[activePage]
    const url = page?.attachmentId ? pageUrls[page.attachmentId] : ''
    if (!page || page.status !== 'done' || !url) {
      notify(actions, '本页没有可核验的图片可下载；请先生成本页图片。', 'warning')
      return
    }
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `xiaohongshu-page-${activePage + 1}.${extensionForMediaType(page.mediaType)}`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    notify(actions, `已开始下载第 ${activePage + 1} 页图片。`, 'ok')
  }

  const buildPagesFromCurrent = async (): Promise<void> => {
    if (!state.title.trim() && !state.content.trim()) {
      notify(actions, '请先填写标题或正文，或点左侧「生成小红书图文」。', 'warning')
      return
    }
    const pages = buildXhsPages(state.title, state.content, state.imageCount)
    update({ pages })
    setActivePage(0)
    notify(actions, `已按当前文案拆为 ${pages.length} 页，正在逐页生成图片。`, 'info')
    const result = await runAllPageImages(pages.length)
    if (!aliveRef.current) return
    setRunMessage(result.failed === 0
      ? `全部 ${result.done} 页图片已核验完成。`
      : `图片完成 ${result.done}/${pages.length} 页，${result.failed} 页失败；在预览区切到该页点「重试本页」即可。`)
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
  const safeActivePage = pages.length ? Math.min(activePage, pages.length - 1) : 0
  const currentPage = pages[safeActivePage] ?? null
  const currentUrl = currentPage?.attachmentId ? pageUrls[currentPage.attachmentId] : ''
  const donePageCount = pages.filter((page) => page.status === 'done').length

  return (
    <RestoredRoot pageId="xiaohongshu" className="no996-restored--xhs">
      <RestoredHeader
        title="小红书快捷创作"
        onBack={actions?.onBack}
        leading={
          <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="小红书快捷创作视图" />
        }
        compact={
          <RestoredSelect
            variant="topbar"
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
            <RestoredSelect
              variant="topbar"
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
            <RestoredSelect
              variant="topbar"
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
            <RestoredTopbarButton
              className="xhs-btn xhs-btn--secondary xhs-btn--compact"
              aria-expanded={libraryOpen}
              onClick={() => setLibraryOpen((open) => !open)}
            >
              <Glyph name="book" size={12} />
              <span>笔记参考库 · {state.referenceLibrary.length}</span>
            </RestoredTopbarButton>
            <RestoredTopbarButton onClick={() => void store.saveCurrentVersion()}>
              <span>保存版本</span>
            </RestoredTopbarButton>
          </div>
        }
      />

      <RestoredBody defaultWidth={1180} minWidth={720}>
        <div className="xhs-page" data-redesign-page="xiaohongshu">
          {pageView === 'history' ? (
            <StudioHistoryView
              pageLabel="小红书快捷创作"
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

              <div
                className="xhs-workspace"
                onCompositionStart={() => setComposing(true)}
                onCompositionEnd={() => setComposing(false)}
              >
                <aside className="xhs-pane xhs-pane--form" aria-label="创作输入">
                  <div className="xhs-pane__head">
                    <span className="xhs-pane__title">这篇笔记想分享什么？</span>
                    <span className="xhs-badge">{persistNote}</span>
                  </div>
                  <div className="xhs-pane__body">
                    <div className="no996-workmode-switch no996-topbarSeg" role="group" aria-label="创作模式">
                      <button
                        type="button"
                        className={!isReferenceMode ? 'is-active' : ''}
                        aria-pressed={!isReferenceMode}
                        onClick={() => update({ workMode: 'advanced' })}
                      >
                        <Glyph name="sparkles" size={12} />
                        <span>原创笔记</span>
                      </button>
                      <button
                        type="button"
                        className={isReferenceMode ? 'is-active' : ''}
                        aria-pressed={isReferenceMode}
                        onClick={() => update({ workMode: 'wizard' })}
                      >
                        <Glyph name="wand" size={12} />
                        <span>参考复刻</span>
                      </button>
                    </div>

                    {isReferenceMode ? (
                      <StudioSection title="参考笔记" badge="只借鉴结构">
                        <StudioFormField
                          label="参考笔记"
                          hint="粘贴整篇笔记（标题、正文、话题与每页图片文字），或从参考库选择；人设与产品在页头切换，换产品后新稿只用当前选择。"
                        >
                          <textarea
                            id={`${uid}-reference`}
                            className="xhs-textarea"
                            data-studio-field="reference"
                            aria-label="参考笔记全文"
                            rows={5}
                            maxLength={12000}
                            value={state.referenceText}
                            placeholder="粘贴整篇参考笔记：标题、正文、话题和每页图片文字…"
                            onChange={(event) => update({ referenceText: event.target.value, breakdownBlocks: [] })}
                          />
                        </StudioFormField>
                        <div className="xhs-formRow">
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                            aria-expanded={libraryOpen}
                            onClick={() => setLibraryOpen((open) => !open)}
                          >
                            从参考库选择 ›
                          </button>
                          <span className="xhs-hint">先拆解结构，再用你自己的想法与素材复刻，不照搬身份与经历。</span>
                        </div>
                        {materials.length > 0 ? (
                          <StudioFormField label="已有参考素材（可选）">
                            <RestoredSelect
                              id={`${uid}-ref-material-add`}
                              variant="field"
                              ariaLabel="添加参考素材"
                              value=""
                              options={[
                                {
                                  value: '',
                                  label: availableMaterials.length > 0 ? '选择一份已有参考素材…' : '已选择全部素材',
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
                          </StudioFormField>
                        ) : null}
                        {selectedMaterials.length > 0 ? (
                          <div className="xhs-chip-row">
                            {selectedMaterials.map((ref) => (
                              <span key={ref.id} className="xhs-tag-chip">
                                <span>{ref.label}</span>
                                <StudioCloseButton
                                  label={`取消素材引用：${ref.label}`}
                                  onClick={() => removeMaterial(ref.id)}
                                  className="xhs-chip-close"
                                />
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </StudioSection>
                    ) : null}

                    {libraryOpen ? (
                      <StudioSection title="笔记参考库" badge={`${state.referenceLibrary.length} 篇`}>
                        {state.referenceLibrary.length === 0 ? (
                          <p className="xhs-hint">
                            参考库还是空的。在右侧预览点「确认并存入参考库」，定稿会进入这里；上传整篇笔记请在上方粘贴框完成。
                          </p>
                        ) : (
                          <ul className="xhs-libList">
                            {state.referenceLibrary.map((item) => (
                              <li key={item.id} className="xhs-libItem">
                                <span className="xhs-libItem__title">{item.title}</span>
                                <span className="xhs-libItem__actions">
                                  <button type="button" className="xhs-text-btn" onClick={() => useReference(item)}>使用这篇笔记</button>
                                  <button type="button" className="xhs-text-btn" aria-label={`删除参考：${item.title}`} onClick={() => deleteReference(item.id)}>删除参考</button>
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </StudioSection>
                    ) : null}

                    <StudioSection title="想法与素材">
                      <StudioFormField label="这篇笔记想分享什么？" required>
                        <div className="xhs-field-meta">
                          <span className="xhs-counter">{state.topic.length}/1000</span>
                          {state.topic ? (
                            <button type="button" className="xhs-text-btn" onClick={() => update({ topic: '' })}>清空</button>
                          ) : null}
                        </div>
                        <textarea
                          id={`${uid}-topic`}
                          className="xhs-textarea"
                          data-studio-field="topic"
                          aria-label="这篇笔记想分享什么"
                          rows={3}
                          maxLength={1000}
                          value={state.topic}
                          placeholder="写下你想分享的内容…"
                          onChange={(event) => update({ topic: event.target.value })}
                        />
                      </StudioFormField>

                      <StudioFormField label="写前素材" hint="粘贴客户提问、聊天记录、会议纪要或产品资料；只填真实材料。">
                        <textarea
                          id={`${uid}-material`}
                          className="xhs-textarea"
                          data-studio-field="materialText"
                          aria-label="写前素材"
                          rows={3}
                          maxLength={6000}
                          value={state.materialText}
                          placeholder="粘贴客户提问、聊天记录、会议纪要或产品资料…"
                          onChange={(event) => update({ materialText: event.target.value })}
                        />
                        <div className="xhs-formRow">
                          <button type="button" className="xhs-btn xhs-btn--secondary xhs-btn--compact" onClick={appendMaterialSegment}>
                            添加一段
                          </button>
                          <label className="xhs-btn xhs-btn--secondary xhs-btn--compact" htmlFor={`${uid}-material-file`}>
                            选文件
                          </label>
                          <input
                            id={`${uid}-material-file`}
                            type="file"
                            accept=".txt,.md,text/plain"
                            aria-label="从文本文件追加素材"
                            hidden
                            onChange={(event) => {
                              const file = event.target.files?.[0]
                              event.target.value = ''
                              void readTextFile(file)
                            }}
                          />
                          <span className="xhs-hint">文本文件（.txt/.md）会追加为素材文字。</span>
                        </div>
                      </StudioFormField>

                      <div className="xhs-field-block">
                        <span className="xhs-label">输入建议</span>
                        <div className="xhs-formRow">
                          {SUGGESTION_STARTERS.slice(0, 1).map((starter) => (
                            <button key={starter} type="button" className="xhs-chip-btn" onClick={() => appendToTopic(starter)}>
                              {starter}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                            data-studio-action="angles"
                            disabled={anglesDisabled}
                            title={!executionReady ? (executionReason || '当前 AI 执行未就绪') : !state.topic.trim() ? '请先写下想法' : '根据当前想法生成 3 条输入建议'}
                            onClick={() => void runSuggestions()}
                          >
                            {activeTask === 'angles' && runningText ? '正在生成建议…' : 'AI 生成建议'}
                          </button>
                        </div>
                        {state.suggestions.length > 0 ? (
                          <div className="xhs-suggestList" role="group" aria-label="AI 输入建议">
                            {state.suggestions.map((suggestion, index) => (
                              <button
                                key={`${index}-${suggestion.slice(0, 12)}`}
                                type="button"
                                className="xhs-suggestChip"
                                title="点选只填进上方想法框"
                                onClick={() => appendToTopic(suggestion)}
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <div className="xhs-field-block">
                        <span className="xhs-label" id={`${uid}-structure-label`}>笔记结构</span>
                        <div className="xhs-segment" role="group" aria-labelledby={`${uid}-structure-label`}>
                          {XHS_STRUCTURE_OPTIONS.map((option) => {
                            const active = state.structure === option.value
                            return (
                              <button
                                key={option.label}
                                type="button"
                                className={active ? 'is-active' : ''}
                                aria-pressed={active}
                                onClick={() => update({ structure: option.value })}
                              >
                                {option.label}
                              </button>
                            )
                          })}
                        </div>
                        <p className="xhs-hint">默认自动匹配：由技能按主题在问题痛点、清单干货、经验复盘、对比避坑与案例拆解中选择。</p>
                      </div>

                      <StudioFormField label="配图数量（页）" hint="含封面；逐页生成真实图片，单页可单独重试。">
                        <div className="xhs-number">
                          <input
                            id={`${uid}-image-count`}
                            className="xhs-input"
                            data-studio-param="imageCount"
                            aria-label="配图数量（页）"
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
                          <span aria-hidden="true">页</span>
                        </div>
                      </StudioFormField>
                    </StudioSection>

                    <div className="xhs-actions-wrap" data-studio-actions="">
                      <StudioActionBar className="xhs-actions">
                        {runningText ? (
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                            onClick={() => {
                              abortRef.current?.abort()
                              imageAbortRef.current?.abort()
                            }}
                          >
                            <Glyph name="close" size={12} />
                            <span>取消执行</span>
                          </button>
                        ) : null}
                        {isReferenceMode ? (
                          <>
                            <button
                              type="button"
                              className="xhs-btn xhs-btn--primary"
                              data-studio-primary=""
                              data-studio-action="outline"
                              disabled={outlineDisabled}
                              title={!executionReady ? (executionReason || '当前宿主未提供可用的 AI 执行入口') : !hasReference ? '请先粘贴参考笔记全文或从参考库选择' : '先拆解参考笔记结构并预览'}
                              onClick={() => void runBreakdown()}
                            >
                              <Glyph name={executionReady ? 'wand' : 'lock'} size={13} />
                              <span>{activeTask === 'outline' && runningText ? '正在拆解参考…' : primaryLabel}</span>
                            </button>
                            <button
                              type="button"
                              className="xhs-btn xhs-btn--secondary"
                              data-studio-action="generate"
                              disabled={referenceGenerateDisabled}
                              title={state.breakdownBlocks.length === 0 ? '请先完成拆解预览' : '用你自己的想法与素材生成图文'}
                              onClick={() => void runTextGenerate()}
                            >
                              <Glyph name="sparkles" size={13} />
                              <span>{activeTask === 'generate' && runningText ? '正在生成图文…' : '用我的素材生成图文'}</span>
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--primary"
                            data-studio-primary=""
                            data-studio-action="generate"
                            disabled={primaryDisabled}
                            title={!executionReady ? (executionReason || '当前宿主未提供可用的 AI 执行入口') : !state.topic.trim() ? '请先写下这篇笔记想分享什么' : ''}
                            onClick={() => void runTextGenerate()}
                          >
                            {activeTask === 'generate' && runningText ? (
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
                        )}
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary"
                          data-studio-action="rewrite"
                          disabled={rewriteDisabled}
                          title={!executionReady ? (executionReason || '当前 AI 执行未就绪') : !state.content.trim() ? '请先填写正文或先生成初稿' : '只改写正文，保留标题、标签与已有图片'}
                          onClick={() => void runRewrite()}
                        >
                          <Glyph name="sparkles" size={12} />
                          <span>{activeTask === 'rewrite' && runningText ? '正在改写正文…' : '智能改写正文'}</span>
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary"
                          data-studio-action="handoff"
                          disabled={!canHandoff || handoffState === 'sending' || runningText}
                          title={!canHandoff ? '当前宿主未提供 AI 对话交接入口' : '仅把当前草稿带到官方 AI 对话（不会自动发送）'}
                          onClick={() => void handleHandoff()}
                        >
                          <Glyph name="lock" size={12} />
                          <span>{handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}</span>
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary"
                          disabled={runningText}
                          onClick={resetDraft}
                        >
                          <Glyph name="reset" size={12} />
                          <span>清空草稿</span>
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
                  </div>
                </aside>

                <RestoredColumnDivider
                  className="xhs-divider"
                  label="调整创作输入栏宽度"
                  previewSelector=".xhs-pane--form"
                  widthVariable="--xhs-prep-width"
                  defaultWidth={372}
                  minWidth={300}
                  maxWidth={460}
                  minMainWidth={480}
                />

                <section className="xhs-pane xhs-pane--preview" aria-label="笔记预览">
                  <div className="xhs-pane__head">
                    <span className="xhs-pane__title">笔记预览</span>
                    <span className="xhs-preview-badge">
                      {pages.length ? `${donePageCount}/${pages.length} 页图片已核验` : '图文草稿'}
                    </span>
                    <button
                      type="button"
                      className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                      disabled={!state.title.trim() && !state.content.trim()}
                      title={!state.title.trim() && !state.content.trim() ? '先有标题或正文再存入参考库' : '把当前笔记确认存入参考库，供参考复刻选取'}
                      onClick={saveReferenceToLibrary}
                    >
                      确认并存入参考库
                    </button>
                  </div>

                  <div className="xhs-pane__body">
                    {isReferenceMode && state.breakdownBlocks.length > 0 ? (
                      <section className="xhs-breakdownCard" aria-label="参考拆解预览">
                        <h3>参考拆解（仅文字预览，不是图片）</h3>
                        <ol className="xhs-outlineList">
                          {state.breakdownBlocks.map((block, index) => (
                            <li key={`${index}-${block.slice(0, 16)}`} className="xhs-outlineItem">
                              <span className="xhs-outlineItem__no">{String(index + 1).padStart(2, '0')}</span>
                              <p>{block}</p>
                            </li>
                          ))}
                        </ol>
                        <p className="xhs-hint">
                          素材对照：参考笔记只借鉴结构；你的主题是「{state.topic.trim() || '未填写'}」，
                          写前素材{state.materialText.trim() ? `已填写（${state.materialText.trim().length} 字）` : '未填写（生成时只用本次填写的素材）'}。
                          确认后点左下「用我的素材生成图文」。
                        </p>
                      </section>
                    ) : null}

                    <div className="xhs-viewerWrap">
                      <div className="xhs-viewer" data-xhs-viewer="">
                        {currentPage ? (
                          currentPage.status === 'done' && currentUrl ? (
                            <>
                              <img
                                className="xhs-viewer__img"
                                src={currentUrl}
                                alt={currentPage.caption || `第 ${safeActivePage + 1} 页图片`}
                              />
                              {currentPage.caption ? (
                                <p className="xhs-viewer__caption">{currentPage.caption}</p>
                              ) : null}
                            </>
                          ) : (
                            <div className="xhs-viewer__ph">
                              <span className="xhs-viewer__role">
                                {currentPage.role === 'cover' ? '封面' : `内页 ${safeActivePage}`} · 竖版 3:4
                              </span>
                              <p className="xhs-viewer__phCaption">
                                {currentPage.caption || '这一页还没有图上文字。'}
                              </p>
                              {currentPage.status === 'running' ? (
                                <p className="xhs-hint" role="status">正在生成本页图片…</p>
                              ) : currentPage.status === 'failed' ? (
                                <>
                                  <p className="xhs-hint xhs-hint--warn" role="alert">{currentPage.error || '本页图片生成失败。'}</p>
                                  <button
                                    type="button"
                                    className="xhs-btn xhs-btn--primary xhs-btn--compact"
                                    disabled={!executionReady || runState === 'running'}
                                    onClick={() => void runPageImage(safeActivePage)}
                                  >
                                    重试本页
                                  </button>
                                </>
                              ) : currentPage.attachmentId ? (
                                <p className="xhs-hint" role="status">图片附件已核验，正在恢复本地预览…</p>
                              ) : (
                                <>
                                  <p className="xhs-hint">本页图片尚未生成（文字大纲不算图片）。</p>
                                  <button
                                    type="button"
                                    className="xhs-btn xhs-btn--primary xhs-btn--compact"
                                    disabled={!executionReady || runState === 'running'}
                                    title={!imageBinding.ready ? '生图动作尚未注册（xiaohongshu:image），点击将如实标记失败原因' : '只生成当前这一页图片'}
                                    onClick={() => void runPageImage(safeActivePage)}
                                  >
                                    生成本页图片
                                  </button>
                                </>
                              )}
                              {currentPage.dirty ? (
                                <p className="xhs-hint xhs-hint--warn">图上文字已修改，图片未同步；点「更换图片」重新生成本页。</p>
                              ) : null}
                            </div>
                          )
                        ) : (
                          <div className="xhs-viewer__ph">
                            <span className="xhs-viewer__role">封面 · 竖版 3:4</span>
                            <p className="xhs-viewer__phCaption">
                              {state.title.trim() || '生成后这里按封面、内页顺序翻页预览真实图片。'}
                            </p>
                            <p className="xhs-hint">点击左侧「生成小红书图文」一次发起；也可以在填写标题与正文后按当前文案生成。</p>
                            <button
                              type="button"
                              className="xhs-btn xhs-btn--primary xhs-btn--compact"
                              disabled={!state.title.trim() && !state.content.trim()}
                              onClick={() => void buildPagesFromCurrent()}
                            >
                              按当前文案生成配图
                            </button>
                          </div>
                        )}
                      </div>

                      {pages.length > 0 ? (
                        <div className="xhs-pager">
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                            aria-label="上一页"
                            disabled={safeActivePage <= 0}
                            onClick={() => setActivePage((prev) => Math.max(0, prev - 1))}
                          >
                            上一页
                          </button>
                          <span className="xhs-counter" aria-live="polite">
                            第 {safeActivePage + 1}/{pages.length} 页 · {currentPage?.role === 'cover' ? '封面' : '内页'}
                          </span>
                          <span className="xhs-dots" aria-hidden="true">
                            {pages.map((page, index) => (
                              <button
                                key={`${page.caption.slice(0, 8)}-${index}`}
                                type="button"
                                tabIndex={-1}
                                className={`xhs-dot${index === safeActivePage ? ' is-active' : ''}${page.status === 'failed' ? ' is-failed' : ''}`}
                                onClick={() => setActivePage(index)}
                              />
                            ))}
                          </span>
                          <button
                            type="button"
                            className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                            aria-label="下一页"
                            disabled={safeActivePage >= pages.length - 1}
                            onClick={() => setActivePage((prev) => Math.min(pages.length - 1, prev + 1))}
                          >
                            下一页
                          </button>
                        </div>
                      ) : null}

                      <div className="xhs-formRow xhs-viewerActions">
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                          disabled={!currentPage || currentPage.status === 'running' || runState === 'running'}
                          title={currentPage?.status === 'done' ? '只重新生成当前这一页图片' : '生成当前这一页图片'}
                          onClick={() => void runPageImage(safeActivePage)}
                        >
                          <Glyph name="image" size={12} />
                          <span>{currentPage?.status === 'done' ? '更换图片' : '生成本页图片'}</span>
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                          aria-expanded={editOpen}
                          disabled={!currentPage}
                          onClick={() => setEditOpen((open) => !open)}
                        >
                          编辑图文
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                          disabled={!currentPage}
                          onClick={() => {
                            if (!currentPage) return
                            void copyText(
                              [`第 ${safeActivePage + 1} 页（${currentPage.role === 'cover' ? '封面' : '内页'}）`, currentPage.caption, currentPage.role === 'cover' ? state.title : ''].filter(Boolean).join('\n'),
                              `已复制第 ${safeActivePage + 1} 页文案。`,
                            )
                          }}
                        >
                          复制本页文案
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                          disabled={!currentPage || currentPage.status !== 'done' || !currentUrl}
                          title={currentPage?.status === 'done' && currentUrl ? '下载本页已核验的真实图片' : '本页图片核验完成后可下载'}
                          onClick={downloadCurrentPage}
                        >
                          导出本页 PNG
                        </button>
                        <button
                          type="button"
                          className="xhs-btn xhs-btn--secondary xhs-btn--compact"
                          disabled={!state.title.trim() && !state.content.trim()}
                          onClick={() => void copyText(
                            xhsReferenceText(state),
                            '已复制笔记文案（标题、正文与话题）。',
                          )}
                        >
                          复制笔记文案
                        </button>
                      </div>

                      {editOpen && currentPage ? (
                        <section className="xhs-editPanel" aria-label="编辑图文">
                          <StudioFormField
                            label="图片副标题（当前页）"
                            hint="修改当前页图片文字，笔记标题、正文和话题由整篇共用；改文字不会自动重绘图片，需要时点「更换图片」。"
                          >
                            <textarea
                              id={`${uid}-page-caption`}
                              className="xhs-textarea"
                              data-studio-field="pageCaption"
                              aria-label="当前页图片副标题"
                              rows={2}
                              maxLength={500}
                              value={currentPage.caption}
                              placeholder="这一页图片上的短句…"
                              onChange={(event) => updatePage(safeActivePage, {
                                caption: event.target.value,
                                dirty: currentPage.status === 'done' ? true : currentPage.dirty,
                              })}
                            />
                          </StudioFormField>
                          <button type="button" className="xhs-text-btn" onClick={() => setEditOpen(false)}>关闭编辑</button>
                        </section>
                      ) : null}
                    </div>

                    <div className="xhs-editor">
                      <StudioFormField
                        label="笔记标题"
                        hint={`${state.title.length}/${XHS_TITLE_MAX} 字 · ${persistNote} · 未发布`}
                      >
                        <input
                          id={`${uid}-title`}
                          type="text"
                          className="xhs-title-input"
                          data-studio-field="title"
                          aria-label="笔记标题"
                          value={state.title}
                          maxLength={XHS_TITLE_MAX}
                          placeholder="输入笔记标题，例如：租房百元逆袭"
                          onChange={(event) => update({ title: event.target.value })}
                        />
                      </StudioFormField>

                      <StudioFormField label="正文" hint="用「## 小标题」分段，空行分段；逐页图片按段落顺序对应。">
                        <div className="xhs-body-wrap">
                          <textarea
                            id={`${uid}-body`}
                            className="xhs-body-input"
                            data-studio-field="body"
                            aria-label="正文"
                            rows={10}
                            value={state.content}
                            placeholder={'写笔记正文…\n\n用「## 小标题」分段，空行分段。'}
                            onChange={(event) => update({ content: event.target.value })}
                          />
                        </div>
                        <div className="xhs-body-foot">
                          <span>逐页图片按正文段落顺序对应</span>
                          <span>{state.content.length} 字</span>
                        </div>
                      </StudioFormField>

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
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
