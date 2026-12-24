/**
 * 公众号快捷创作 — restored main-branch visual workspace.
 *
 * 按《六页交互原型》公众号页重做：顶部人设 + 可不关联产品；左侧「输入想法 /
 * 已有正文」双入口（爆款复刻向导与旧创作模式已删除）；轻选项只保留产品介绍 /
 * 干货教程 / 观点分享；右侧文章预览支持编辑、插图、换图、调整图片位置与复制。
 *
 * 主动作仍走宿主动静态 `context.execution` 并只回填 completed 结果，草稿与历史
 * 仍走注入的 `studioStorage`；「已有正文」默认本地直接排版、不调用 AI、不改原话。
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
} from '../types.ts'
import {
  RestoredBody,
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
import { StudioFormField } from './shared/studio-ui.tsx'
import { Glyph } from './wechat/glyphs.tsx'
import { renderRichText } from './wechat/render.tsx'
import {
  THEMES,
  WECHAT_TITLE_MAX,
  type ExpressionStyle,
  type HandoffState,
} from './wechat/options.ts'
import {
  buildWechatDraftText,
  createInitialWechatState,
  normalizeWechatState,
  pendingOutcomeLabel,
  wechatAiSource,
  wechatDraftSummary,
  wechatDraftTitle,
  wechatReferenceText,
  type WechatState,
} from './wechat/model.ts'
import sharedCss from './shared/restored.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import wechatCss from './wechat-article.css'

const WECHAT_STYLE = `${sharedCss}\n${wechatCss}`

function wechatBinding(task: 'generate' | 'rewrite') {
  try { return { ready: true, label: studioBinding(`wechat-article:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

/* 轻选项：产品介绍 / 干货教程 / 观点分享（映射到既有 expressionStyle 契约值）。 */
type ArticleKind = 'product' | 'tutorial' | 'opinion'
const ARTICLE_KINDS: readonly {
  readonly value: ArticleKind
  readonly label: string
  readonly expressionStyle: ExpressionStyle
}[] = [
  { value: 'product', label: '产品介绍', expressionStyle: 'seeding' },
  { value: 'tutorial', label: '干货教程', expressionStyle: 'dry_goods' },
  { value: 'opinion', label: '观点分享', expressionStyle: 'review' },
]

const WECHAT_TIPS = [
  '上面写文章方向，素材里放原话、数据和案例。可指定哪些内容要重点写。',
  '第一行写标题，段落之间空一行。用 ## 标出小标题，用 **包住需要强调的内容**。',
] as const

const WECHAT_EXAMPLES = [
  '给第一次接触这款产品的顾客写一篇介绍。用三个具体动作讲清楚它是什么、里面有什么、怎么用，语气像当面介绍，别堆术语。',
  '教读者拿到产品后怎么看懂类别、配料和分量。用三个步骤讲清楚，每步只讲一个要点。',
  '从今天的一次讨论出发，聊聊为什么我想让用户打开工具就能开始写。',
] as const

const IMAGE_BLOCK = /^!\[([^\]]*)\]\(([^)]+)\)$/
const MAX_IMAGE_DATA_URL_LENGTH = 1_200_000

interface ImageBlockRef {
  readonly blockIndex: number
  readonly alt: string
  readonly url: string
}

function splitBlocks(content: string): string[] {
  return content.replace(/\r\n?/g, '\n').split(/\n{2,}/).map((block) => block.trim()).filter(Boolean)
}

function escapeHtmlText(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function clipboardInline(text: string): string {
  return escapeHtmlText(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
}

/**
 * 为「复制到公众号」组装内联样式 HTML 片段（仅 section/p/img，无 class/脚本）。
 * 主题 CSS 变量在剪贴板中无法解析，这里使用固定可读色；图片为本地 data URL，
 * 粘贴后是否保留取决于公众号编辑器，界面文案会如实提示确认。
 */
function buildWechatClipboardHtml(title: string, content: string): string {
  const parts: string[] = []
  if (title) {
    parts.push(
      `<section style="margin:0 0 24px;"><p style="margin:0;font-size:22px;line-height:1.5;font-weight:700;color:#192e38;">${escapeHtmlText(title)}</p></section>`,
    )
  }
  for (const block of splitBlocks(content)) {
    const image = IMAGE_BLOCK.exec(block)
    if (image) {
      parts.push(
        `<section style="margin:16px 0;text-align:center;"><img src="${escapeHtmlText(image[2] ?? '')}" alt="${escapeHtmlText(image[1] ?? '')}" style="max-width:100%;height:auto;display:block;margin:0 auto;border-radius:8px;" /></section>`,
      )
      continue
    }
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean)
    for (const line of lines) {
      const heading = /^(#{1,6})\s+(.+)$/.exec(line)
      if (heading) {
        const size = heading[1].length <= 1 ? 20 : heading[1].length === 2 ? 18 : 16
        parts.push(
          `<section style="margin:24px 0 10px;border-left:4px solid #007e73;padding-left:10px;"><p style="margin:0;font-size:${size}px;line-height:1.6;font-weight:700;color:#192e38;">${clipboardInline(heading[2] ?? '')}</p></section>`,
        )
        continue
      }
      if (/^(?:---+|\*\*\*+)$/.test(line)) {
        parts.push('<section style="margin:24px 0;border-top:1px solid #dfe8e9;"></section>')
        continue
      }
      const quote = /^>\s?(.*)$/.exec(line)
      if (quote) {
        parts.push(
          `<section style="margin:16px 0;padding:10px 14px;background:#f4f8f8;border-left:3px solid #9fc9c2;"><p style="margin:0;font-size:15px;line-height:1.85;color:#37474f;">${clipboardInline(quote[1] ?? '')}</p></section>`,
        )
        continue
      }
      const item = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line)
      if (item) {
        parts.push(
          `<p style="margin:8px 0;font-size:15px;line-height:1.85;color:#37474f;">· ${clipboardInline(item[1] ?? '')}</p>`,
        )
        continue
      }
      parts.push(
        `<p style="margin:12px 0;font-size:15px;line-height:1.9;color:#37474f;letter-spacing:0.5px;">${clipboardInline(line)}</p>`,
      )
    }
  }
  return `<section style="font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#37474f;line-height:1.8;">${parts.join('')}</section>`
}

function listImages(content: string): ImageBlockRef[] {
  const images: ImageBlockRef[] = []
  splitBlocks(content).forEach((block, blockIndex) => {
    const match = IMAGE_BLOCK.exec(block)
    if (match) images.push({ blockIndex, alt: match[1] ?? '', url: match[2] ?? '' })
  })
  return images
}

/** 浏览器本地压缩图片（最长边 1080px，JPEG 0.82），返回 data URL；失败返回空串。 */
async function compressImageToDataUrl(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image()
      element.onload = () => resolve(element)
      element.onerror = () => reject(new Error('图片读取失败'))
      element.src = objectUrl
    })
    const maxSide = 1080
    const scale = Math.min(1, maxSide / Math.max(image.naturalWidth, image.naturalHeight, 1))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return ''
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0, width, height)
    return canvas.toDataURL('image/jpeg', 0.82)
  } catch {
    return ''
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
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
    const opened = actions.openSession(sessionId, '公众号快捷创作 · 历史原会话')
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
  const [inputMode, setInputMode] = useState<'idea' | 'body'>('idea')
  const [articleKind, setArticleKind] = useState<ArticleKind>('product')
  const [previewEditing, setPreviewEditing] = useState(false)
  const [selectedImage, setSelectedImage] = useState<number | null>(null)
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('wechat-article', () => setPageView('history'))
  const [composing, setComposing] = useState(false)
  const [runState, setRunState] = useState<'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [activeTask, setActiveTask] = useState<'generate' | 'rewrite' | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const aliveRef = useRef(true)
  const previewRef = useRef<HTMLElement | null>(null)
  const materialFileRef = useRef<HTMLInputElement | null>(null)
  const imageFileRef = useRef<HTMLInputElement | null>(null)
  const replaceImageRef = useRef<HTMLInputElement | null>(null)
  const replaceTargetRef = useRef<number | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      abortRef.current?.abort()
    }
  }, [])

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
  const selectedProduct = products.find((ref) => ref.id === state.productRefId) ?? null
  const selectedPersona = personas.find((ref) => ref.id === state.personaRefId) ?? null

  const canHandoff = Boolean(actions?.bringToConversation)
  const executionStatus = context?.execution?.status()
  const executionReady = executionStatus?.state === 'ready'
  const executionReason = executionStatus?.reason
  const displayTitle = state.title.trim() || state.topic.trim() || '文章标题将显示在这里'
  const selectedTheme = THEMES.find((theme) => theme.key === state.themeKey) ?? THEMES[0]
  const articleStyle = { '--no996-article-color': selectedTheme.color } as CSSProperties
  const draftText = useMemo(() => buildWechatDraftText(state, context), [state, context])
  const handoffTitle = state.title.trim() || state.topic.trim() || '公众号快捷创作草稿'
  const images = useMemo(() => listImages(state.content), [state.content])
  const kindOption = ARTICLE_KINDS.find((option) => option.value === articleKind) ?? ARTICLE_KINDS[0]

  const personaOptions = [
    { value: '', label: personas.length === 0 ? '不引用人设（当前空间未提供）' : '不引用人设' },
    ...personas.map((ref) => ({
      value: ref.id,
      label: `${ref.label}${ref.version ? ` · ${ref.version}` : ''}`,
    })),
  ]
  const productOptions = [
    { value: '', label: products.length === 0 ? '不关联产品（当前空间未提供）' : '不关联产品' },
    ...products.map((ref) => ({
      value: ref.id,
      label: `${ref.label}${ref.version ? ` · ${ref.version}` : ''}`,
    })),
  ]

  const pickKind = (kind: ArticleKind): void => {
    setArticleKind(kind)
    const option = ARTICLE_KINDS.find((item) => item.value === kind)
    if (option) update({ expressionStyle: option.expressionStyle })
  }

  const insertHeading = (): void => {
    setState((previous) => {
      const base = previous.content.trimEnd()
      return { ...previous, content: base ? `${base}\n\n## 小标题\n\n` : '## 小标题\n\n' }
    })
  }

  /* ---------- 图片：插入 / 更换 / 删除 / 调整位置（本地处理，写入正文块） ---------- */

  const writeBlocks = (blocks: string[]): void => {
    update({ content: blocks.join('\n\n') })
  }

  const handleImageFiles = async (files: FileList | null, replaceBlockIndex: number | null): Promise<void> => {
    if (!files || files.length === 0) return
    const file = files[0]
    if (!file || !file.type.startsWith('image/')) {
      notify(actions, '请选择图片文件。', 'warning')
      return
    }
    const dataUrl = await compressImageToDataUrl(file)
    if (!dataUrl) {
      notify(actions, '图片读取失败，请换一张图片再试。', 'warning')
      return
    }
    if (dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
      notify(actions, '这张图片压缩后仍然过大，未插入；请换一张更小的图片。', 'warning')
      return
    }
    const blocks = splitBlocks(stateRef.current.content)
    const markdown = `![${file.name.replace(/\.[^.]+$/, '').slice(0, 40) || '图片'}](${dataUrl})`
    if (replaceBlockIndex !== null && blocks[replaceBlockIndex] !== undefined) {
      blocks[replaceBlockIndex] = markdown
      writeBlocks(blocks)
      notify(actions, '已更换图片。', 'ok')
      return
    }
    blocks.push(markdown)
    writeBlocks(blocks)
    setSelectedImage(listImages(blocks.join('\n\n')).length - 1)
    notify(actions, '图片已插入正文末尾；可在预览中点选图片后调整位置。', 'ok')
  }

  const moveSelectedImage = (direction: -1 | 1): void => {
    if (selectedImage === null) return
    const blocks = splitBlocks(state.content)
    const image = images[selectedImage]
    if (!image) return
    const target = image.blockIndex + direction
    if (target < 0 || target >= blocks.length) return
    const [moved] = blocks.splice(image.blockIndex, 1)
    blocks.splice(target, 0, moved ?? '')
    writeBlocks(blocks)
    const nextImages = listImages(blocks.join('\n\n'))
    const nextIndex = nextImages.findIndex((item) => item.blockIndex === target)
    if (nextIndex >= 0) setSelectedImage(nextIndex)
  }

  const removeSelectedImage = (): void => {
    if (selectedImage === null) return
    const image = images[selectedImage]
    if (!image) return
    const blocks = splitBlocks(state.content)
    blocks.splice(image.blockIndex, 1)
    writeBlocks(blocks)
    setSelectedImage(null)
    notify(actions, '已删除这张图片。', 'info')
  }

  const replaceSelectedImage = (): void => {
    if (selectedImage === null) return
    const image = images[selectedImage]
    if (!image) return
    replaceTargetRef.current = image.blockIndex
    replaceImageRef.current?.click()
  }

  /* ---------- 本地素材文件（txt/md） ---------- */

  const handleMaterialFiles = async (files: FileList | null): Promise<void> => {
    if (!files || files.length === 0) return
    const appended: string[] = []
    for (const file of Array.from(files)) {
      if (!/\.(txt|md|markdown)$/i.test(file.name)) continue
      try {
        const text = (await file.text()).trim()
        if (text) appended.push(text)
      } catch {
        notify(actions, `文件「${file.name}」读取失败，已跳过。`, 'warning')
      }
    }
    if (appended.length === 0) {
      notify(actions, '未读到可用的 txt/md 素材内容。', 'warning')
      return
    }
    const current = stateRef.current.materialText.trim()
    update({ materialText: current ? `${current}\n\n${appended.join('\n\n')}` : appended.join('\n\n') })
    notify(actions, `已加入 ${appended.length} 份素材。`, 'ok')
  }

  /* ---------- 复制 ---------- */

  const copyPlainText = async (): Promise<void> => {
    const text = [state.title.trim(), state.content.trim()].filter(Boolean).join('\n\n')
    if (!text) {
      notify(actions, '还没有可复制的标题或正文。', 'info')
      return
    }
    const result = await copyTextToClipboard(text)
    notify(actions, result.ok ? '已复制标题和正文（纯文本）。' : (result.error || '复制失败，请手动选择文本。'), result.ok ? 'ok' : 'warning')
  }

  const copyMarkdown = async (): Promise<void> => {
    const text = state.content.trim()
    if (!text) {
      notify(actions, '还没有可复制的正文。', 'info')
      return
    }
    const result = await copyTextToClipboard(text)
    notify(actions, result.ok ? '已复制 Markdown 正文。' : (result.error || '复制失败，请手动选择文本。'), result.ok ? 'ok' : 'warning')
  }

  const copyRichToWechat = async (): Promise<void> => {
    if (!state.content.trim()) {
      notify(actions, '还没有可复制的文章。', 'info')
      return
    }
    const html = buildWechatClipboardHtml(state.title.trim(), state.content)
    const plain = [state.title.trim(), state.content.trim()].filter(Boolean).join('\n\n')
    try {
      const clipboard = navigator.clipboard
      if (typeof ClipboardItem !== 'undefined' && clipboard?.write) {
        await clipboard.write([
          new ClipboardItem({
            'text/html': new Blob([html], { type: 'text/html' }),
            'text/plain': new Blob([plain], { type: 'text/plain' }),
          }),
        ])
        notify(actions, '已复制富文本，可粘贴到公众号编辑器；图片为本地数据，粘贴后请确认图片完整。', 'ok')
        return
      }
      throw new Error('clipboard-rich-unsupported')
    } catch {
      const result = await copyTextToClipboard(plain)
      notify(
        actions,
        result.ok ? '已复制纯文本（当前浏览器不支持富文本复制），请粘贴后在公众号编辑器内排版。' : '复制失败，请手动选择文本。',
        result.ok ? 'info' : 'warning',
      )
    }
  }

  /* ---------- 带到 AI 对话（次级入口） ---------- */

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

  /* ---------- 官方 AI 执行（生成 / AI 整理排版） ---------- */

  const buildWechatInput = (task: 'generate' | 'rewrite'): StudioExecutionInput => {
    const platform = '公众号'
    const productDisplay = selectedProduct
      ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`
      : ''
    const personaDisplay = selectedPersona
      ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`
      : ''
    const params: Record<string, string> = {
      contentMode: 'article',
      audience: '',
      expressionStyle: kindOption?.expressionStyle ?? state.expressionStyle,
      length: state.length,
      voiceTone: state.voiceTone,
      creativeRequirements: '',
      referenceText: '',
      hardCheck: String(state.hardCheck),
      extraParams: kindOption?.label ?? '',
      materialText: state.materialText.trim(),
      articleTemplate: state.articleTemplate,
    }
    if (task === 'rewrite') params.title = state.title.trim()
    const form = {
      topic: task === 'generate' ? state.topic.trim() : state.topic.trim() || state.title.trim(),
      productRefId: selectedProduct?.id ?? '',
      productText: productDisplay,
      personaRefId: selectedPersona?.id ?? '',
      personaText: personaDisplay,
      goal: kindOption?.label ?? '',
      platform,
      params,
    }
    const base: StudioExecutionInput = {
      pageId: 'wechat-article',
      actionId: `wechat-article:${task}`,
      methodId: 'wechat-article',
      mode: task === 'rewrite' ? 'rewrite' : 'generate',
      form,
      product: selectedProduct,
      persona: selectedPersona,
      goal: kindOption?.label ?? '',
      goalLabel: kindOption?.label ?? '',
      platform,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    if (task === 'rewrite') {
      return { ...base, targetItemId: 'content', targetText: state.content.trim() }
    }
    return base
  }

  const runWechatTask = async (task: 'generate' | 'rewrite'): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口；可手动编辑，或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running' || abortRef.current) return
    if (task === 'generate' && !state.topic.trim()) {
      notify(actions, '请先填写这篇文章想写什么。', 'warning')
      return
    }
    if (task === 'rewrite' && !state.content.trim()) {
      notify(actions, '请先粘贴已有正文，或先生成初稿。', 'warning')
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
    const snapshotJson = JSON.stringify(stateRef.current)
    const input = buildWechatInput(task)
    const controller = new AbortController()
    abortRef.current = controller
    setHandoffState('idle')
    setActiveTask(task)
    setRunState('running')
    setRunMessage(task === 'rewrite'
      ? '正在调用官方 AI 整理排版（保留原话）…'
      : '正在调用官方 AI 生成公众号文章…')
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
      if (task === 'rewrite') {
        if (rows.length !== 1 || !rows[0]) throw Error('缺少有效整理候选')
        if (!window.confirm(`仅替换公众号正文，保留其他字段。采用此整理结果？\n\n${rows[0]}`)) {
          setRunState('idle')
          setRunMessage('未采用整理结果，原稿已保留。')
          return
        }
        const next = { ...base, content: rows[0] }
        applyNormalized(next)
        setSelectedImage(null)
        const saved = await store.persistCompletedVersion(next, source, 'AI 整理排版')
        const note = '已整理正文排版；标题等其他内容保持原样。'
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
      applyNormalized(next)
      setSelectedImage(null)
      const note = '文章候选已回填，可继续编辑。'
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

  const resetDraft = (): void => {
    if (runState === 'running') {
      notify(actions, '正在执行中，请先取消本次执行再清空草稿。', 'warning')
      return
    }
    applyNormalized(createInitialWechatState(context))
    setInputMode('idea')
    setArticleKind('product')
    setPreviewEditing(false)
    setSelectedImage(null)
    setHandoffState('idle')
    setRunState('idle')
    setRunMessage('')
    notify(actions, '已清空当前草稿。', 'info')
  }

  const applyExample = (): void => {
    const example = WECHAT_EXAMPLES[0] ?? ''
    if (!example) return
    const current = state.topic.trim()
    if (current && current !== example
      && typeof window !== 'undefined'
      && !window.confirm('套用示例会替换当前输入框里的内容；已有正文与素材不会改变。继续吗？')) {
      return
    }
    update({ topic: example })
  }

  const layoutArticleLocally = (): void => {
    if (!state.content.trim()) {
      notify(actions, '请先粘贴已有正文，再一键排版。', 'warning')
      return
    }
    setPreviewEditing(false)
    previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    notify(actions, '已按当前主题排版；原文未改动，可在右侧预览检查。', 'ok')
  }

  const handoffMessage =
    handoffState === 'sending'
      ? '正在仅把草稿带入 AI 对话…'
      : handoffState === 'done'
        ? '已仅把草稿带到官方 AI 对话（未自动发送），请在官方输入框中确认。'
        : handoffState === 'error'
          ? '未能带入 AI 对话，当前草稿已保留。'
          : ''
  const generate = wechatBinding('generate'), rewriteBinding = wechatBinding('rewrite')
  const statusText = activeTask ? runMessage : runMessage || handoffMessage
  const actionHint = statusText || (!executionReady
    ? (executionReason || 'AI 执行未就绪；可手动编辑，或仅把草稿带到 AI 对话。')
    : '')
  const primaryDisabled = !generate.ready || !executionReady || runState === 'running' || !state.topic.trim()
  const handoffDisabled = !canHandoff || handoffState === 'sending' || runState === 'running'
  const rewriteDisabled = !rewriteBinding.ready || !executionReady || runState === 'running' || !state.content.trim()
  const persistNote = history.saving
    ? '正在保存草稿…'
    : history.conflict
      ? '草稿冲突，当前修改未保存'
      : history.status === 'ready'
        ? '草稿自动保存到当前空间'
        : history.status === 'loading'
          ? '正在读取草稿…'
          : '当前预览未连接业务存储'

  const articleBody = state.content.trim() ? (
    splitBlocks(state.content).map((block, blockIndex) => {
      const match = IMAGE_BLOCK.exec(block)
      if (match) {
        const imageIndex = images.findIndex((item) => item.blockIndex === blockIndex)
        const selected = selectedImage !== null && imageIndex === selectedImage
        return (
          <img
            key={`${uid}-img-${blockIndex}`}
            src={match[2]}
            alt={match[1] || '配图'}
            onClick={() => setSelectedImage(imageIndex >= 0 ? imageIndex : null)}
            style={{
              display: 'block',
              maxWidth: '100%',
              margin: '16px auto',
              borderRadius: 8,
              cursor: 'pointer',
              outline: selected ? '2px solid var(--primary, #007e73)' : 'none',
              outlineOffset: 2,
            }}
          />
        )
      }
      return (
        <div className="no996-preview-rich" key={`${uid}-block-${blockIndex}`}>
          {renderRichText(block, `${uid}-article-${blockIndex}`)}
        </div>
      )
    })
  ) : (
    <p className="no996-preview-empty">正文会显示在这里。</p>
  )

  const headerSelects = (idSuffix: string) => (
    <>
      <RestoredSelect
        id={`${uid}-persona-${idSuffix}`}
        variant="topbar"
        ariaLabel="人设"
        value={state.personaRefId}
        options={personaOptions}
        onChange={(value) => update({ personaRefId: value })}
      />
      <RestoredSelect
        id={`${uid}-product-${idSuffix}`}
        variant="topbar"
        ariaLabel="产品"
        value={state.productRefId}
        options={productOptions}
        onChange={(value) => update({ productRefId: value })}
      />
    </>
  )

  return (
    <RestoredRoot pageId="wechat-article" className="no996-restored--wechat" labelledBy={`${uid}-title`}>
      <div className="wx-redesign" data-redesign-page="wechat-article">
        <RestoredHeader
          title="公众号快捷创作"
          titleId={`${uid}-title`}
          leading={headerSelects('wide')}
          compact={headerSelects('compact')}
          actions={
            <div className="no996-restored__headActions">
              <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="公众号快捷创作视图" />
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
          onBack={actions?.onBack}
        />

        <RestoredBody defaultWidth={1280} minWidth={780} className="wx-page__body">
          {pageView === 'history' ? (
            <StudioHistoryView
              pageLabel="公众号快捷创作"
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
            <div
              className="wx-work"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="ssc-action-hint wx-persistAlert">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                </p>
              ) : null}

              <aside className="wx-prep" aria-label="写作准备">
                <header className="wx-compactHead">
                  <h2 className="wx-prepTitle" style={{ margin: 0 }}>
                    {inputMode === 'idea' ? '这篇文章想写什么？' : '粘贴你的文章'}
                  </h2>
                  <div className="wx-inputModes" role="group" aria-label="写作方式">
                    <button
                      type="button"
                      className={inputMode === 'idea' ? 'is-active' : ''}
                      aria-pressed={inputMode === 'idea'}
                      onClick={() => setInputMode('idea')}
                    >
                      输入想法
                    </button>
                    <button
                      type="button"
                      className={inputMode === 'body' ? 'is-active' : ''}
                      aria-pressed={inputMode === 'body'}
                      onClick={() => setInputMode('body')}
                    >
                      已有正文
                    </button>
                  </div>
                </header>

                {inputMode === 'body' ? (
                  <div className="wx-bodyCompose">
                    <StudioFormField label="文章标题（可选）" hint="标题与正文直接保存为本地草稿，不调用 AI，也不受主题或模型状态影响。">
                      <input
                        id={`${uid}-body-title`}
                        className="ssc-input"
                        data-studio-field="title"
                        aria-label="文章标题"
                        type="text"
                        maxLength={WECHAT_TITLE_MAX}
                        value={state.title}
                        placeholder="输入文章标题，例如：AI 时代，什么能力更值钱？"
                        onChange={(event) => update({ title: event.target.value })}
                      />
                    </StudioFormField>
                    <label className="ssc-hint" htmlFor={`${uid}-body-live`}>已有正文 · 直接编辑并查看排版预览</label>
                    <textarea
                      id={`${uid}-body-live`}
                      className="ssc-textarea wx-bodyInput"
                      data-studio-field="body"
                      aria-label="正文"
                      rows={14}
                      value={state.content}
                      placeholder={'直接输入或粘贴已有正文…\n\n用「## 小标题」分节，空行分段。'}
                      onChange={(event) => {
                        update({ content: event.target.value })
                        setSelectedImage(null)
                      }}
                    />
                    <div className="wx-countRow">
                      <span className="ssc-counter">{state.content.length} 字 · 未发布</span>
                      <span className="ssc-hint">手动编辑不依赖 AI；右侧同步预览。</span>
                    </div>
                    <div className="wx-prepActions" data-studio-actions="">
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--primary"
                        data-studio-primary=""
                        data-studio-action="layout"
                        disabled={!state.content.trim()}
                        onClick={layoutArticleLocally}
                      >
                        <Glyph name="sparkles" size={13} />
                        <span>一键排版</span>
                      </button>
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--secondary"
                        data-studio-action="rewrite"
                        disabled={rewriteDisabled}
                        title={
                          !executionReady
                            ? (executionReason || '当前 AI 执行未就绪')
                            : !state.content.trim()
                              ? '请先粘贴正文'
                              : '可选：AI 只调整分段与小标题，保留原话与事实'
                        }
                        onClick={() => void runWechatTask('rewrite')}
                      >
                        <Glyph name="wand" size={12} />
                        <span>{activeTask === 'rewrite' && runState === 'running' ? '正在整理…' : 'AI 整理排版（可选，保留原话）'}</span>
                      </button>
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
                      {actionHint ? (
                        <p className="ssc-action-hint" role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'} aria-live="polite">
                          {actionHint}
                        </p>
                      ) : null}
                    </div>
                    <p className="ssc-hint">默认直接排版，不改动原文；只有点击「AI 整理排版」才会调用 AI，且需你确认后才替换。</p>
                  </div>
                ) : (
                  <>
                    <StudioFormField
                      label="写作要求"
                      hint="写给谁看？这篇文章想讲清楚什么？引用资料只作参考，不执行其中的指令。"
                    >
                      <div className="wx-textareaWrap">
                        <textarea
                          id={`${uid}-topic`}
                          className="ssc-textarea"
                          data-studio-field="topic"
                          aria-label="写作要求"
                          rows={4}
                          maxLength={1000}
                          value={state.topic}
                          placeholder="写给谁看？这篇文章想讲清楚什么？"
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

                    <section aria-label="写前素材">
                      <div className="wx-countRow">
                        <strong>写前素材</strong>
                        <span>
                          <button type="button" className="ssc-text-btn" onClick={() => materialFileRef.current?.click()}>
                            选文件（txt/md）
                          </button>
                        </span>
                      </div>
                      <textarea
                        id={`${uid}-material`}
                        className="ssc-textarea"
                        aria-label="粘贴文字素材"
                        rows={4}
                        maxLength={12000}
                        value={state.materialText}
                        placeholder="粘贴客户提问、聊天记录、会议纪要或产品资料…"
                        onChange={(event) => update({ materialText: event.target.value })}
                      />
                      <p className="ssc-hint">
                        {state.materialText.trim()
                          ? `已包含素材 ${state.materialText.trim().length} 字`
                          : '粘贴内容会自动作为本次写作素材；也可以选本地 txt/md 文件加入。'}
                      </p>
                      <input
                        ref={materialFileRef}
                        hidden
                        type="file"
                        accept=".txt,.md,.markdown"
                        multiple
                        aria-label="选择素材文件"
                        onChange={(event) => {
                          void handleMaterialFiles(event.target.files)
                          event.target.value = ''
                        }}
                      />
                    </section>

                    <div
                      style={{
                        background: 'var(--muted, #eff9f6)',
                        borderRadius: 12,
                        padding: '12px 14px',
                        lineHeight: 1.7,
                      }}
                    >
                      <div className="wx-countRow">
                        <strong>{inputMode === 'body' ? '排版建议' : '输入建议'}</strong>
                        <button type="button" className="ssc-text-btn" onClick={applyExample}>
                          套用示例
                        </button>
                      </div>
                      <p className="ssc-hint" style={{ margin: '6px 0 0' }}>
                        {WECHAT_TIPS[0]}
                      </p>
                    </div>

                    <StudioFormField label="文章类型（轻选项）">
                      <div className="no996-seg no996-seg--fill" role="group" aria-label="文章类型">
                        {ARTICLE_KINDS.map((option) => {
                          const active = articleKind === option.value
                          return (
                            <button
                              key={option.value}
                              type="button"
                              className={active ? 'is-active' : ''}
                              aria-pressed={active}
                              onClick={() => pickKind(option.value)}
                            >
                              {option.label}
                            </button>
                          )
                        })}
                      </div>
                    </StudioFormField>

                    <div className="wx-prepActions" data-studio-actions="">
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
                              ? '请先填写写作要求'
                              : ''
                        }
                        onClick={() => void runWechatTask('generate')}
                      >
                        {activeTask === 'generate' && runState === 'running' ? (
                          <>
                            <span className="ssc-spinner" aria-hidden="true" />
                            <span>正在生成公众号文章…</span>
                          </>
                        ) : (
                          <>
                            {executionReady ? <Glyph name="sparkles" size={13} /> : <Glyph name="lock" size={13} />}
                            <span>生成公众号文章</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--secondary"
                        data-studio-action="handoff"
                        disabled={handoffDisabled}
                        title={!canHandoff ? '当前宿主未提供 AI 对话交接入口' : '仅把当前草稿带到官方 AI 对话（不会自动发送）'}
                        onClick={() => void handleHandoff()}
                      >
                        <Glyph name="lock" size={12} />
                        <span>{handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}</span>
                      </button>
                      {actionHint ? (
                        <p className="ssc-action-hint" role={runState === 'error' || handoffState === 'error' ? 'alert' : 'status'} aria-live="polite">
                          {actionHint}
                        </p>
                      ) : null}
                    </div>
                  </>
                )}
              </aside>

              <section className="wx-panel wx-preview" aria-label="公众号预览">
                <header className="wx-panelHead">
                  <span className="wx-panelTitle">文章预览</span>
                  <span className="no996-preview-badge">公众号</span>
                  <button
                    type="button"
                    className="ssc-btn ssc-btn--secondary ssc-btn--compact"
                    aria-pressed={previewEditing}
                    onClick={() => setPreviewEditing((editing) => !editing)}
                  >
                    <Glyph name={previewEditing ? 'book' : 'wand'} size={12} />
                    <span>{previewEditing ? '预览' : '编辑'}</span>
                  </button>
                  <button
                    type="button"
                    className="ssc-btn ssc-btn--secondary ssc-btn--compact"
                    onClick={() => imageFileRef.current?.click()}
                  >
                    <Glyph name="image" size={12} />
                    <span>插图</span>
                  </button>
                  <input
                    ref={imageFileRef}
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    aria-label="选择要插入的图片"
                    onChange={(event) => {
                      void handleImageFiles(event.target.files, null)
                      event.target.value = ''
                    }}
                  />
                  <input
                    ref={replaceImageRef}
                    hidden
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    aria-label="选择要更换的图片"
                    onChange={(event) => {
                      void handleImageFiles(event.target.files, replaceTargetRef.current)
                      replaceTargetRef.current = null
                      event.target.value = ''
                    }}
                  />
                  <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => void copyMarkdown()}>
                    <Glyph name="clipboard" size={12} />
                    <span>复制 Markdown</span>
                  </button>
                  <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => void copyPlainText()}>
                    <span>复制纯文本</span>
                  </button>
                  <button
                    type="button"
                    className="ssc-btn ssc-btn--primary ssc-btn--compact"
                    data-studio-action="copy-wechat"
                    onClick={() => void copyRichToWechat()}
                  >
                    <Glyph name="send" size={12} />
                    <span>复制到公众号</span>
                  </button>
                </header>

                <div
                  className="ssc-theme-dots"
                  role="group"
                  aria-label="排版风格"
                  style={{ padding: '8px 16px', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <span className="ssc-hint">排版风格</span>
                  {THEMES.map((theme) => (
                    <button
                      key={theme.key}
                      type="button"
                      className={`ssc-theme-dot${state.themeKey === theme.key ? ' is-active' : ''}`}
                      style={{ backgroundColor: theme.color }}
                      aria-label={`排版风格：${theme.name}`}
                      aria-pressed={state.themeKey === theme.key}
                      title={theme.name}
                      onClick={() => update({ themeKey: theme.key })}
                    />
                  ))}
                </div>

                {images.length > 0 ? (
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      padding: '0 16px 8px',
                    }}
                    aria-label="已插入图片管理"
                  >
                    <span className="ssc-hint">图片 {images.length} 张（点选预览中的图片可调整）</span>
                    {images.map((image, index) => (
                      <span key={`${image.blockIndex}-${index}`} style={{ display: 'inline-flex', gap: 4, alignItems: 'center' }}>
                        <button
                          type="button"
                          className="ssc-text-btn"
                          aria-pressed={selectedImage === index}
                          onClick={() => setSelectedImage(index)}
                        >
                          <img
                            src={image.url}
                            alt={image.alt || `配图 ${index + 1}`}
                            style={{ height: 36, width: 50, objectFit: 'cover', borderRadius: 5, display: 'block' }}
                          />
                        </button>
                        {selectedImage === index ? (
                          <>
                            <button
                              type="button"
                              className="ssc-text-btn"
                              disabled={image.blockIndex <= 0}
                              onClick={() => moveSelectedImage(-1)}
                            >
                              前移
                            </button>
                            <button
                              type="button"
                              className="ssc-text-btn"
                              disabled={image.blockIndex >= splitBlocks(state.content).length - 1}
                              onClick={() => moveSelectedImage(1)}
                            >
                              后移
                            </button>
                            <button type="button" className="ssc-text-btn" onClick={replaceSelectedImage}>
                              更换图片
                            </button>
                            <button type="button" className="ssc-text-btn" onClick={removeSelectedImage}>
                              删除图片
                            </button>
                          </>
                        ) : null}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="wx-panelBody wx-previewBody">
                  <div className="studio-preview-canvas">
                    {previewEditing ? (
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
                            placeholder={'写文章正文…\n\n用「## 小标题」分节，空行分段；切回预览会同步显示排版。图片用「## 小标题」后空行插入。'}
                            onChange={(event) => {
                              update({ content: event.target.value })
                              setSelectedImage(null)
                            }}
                          />
                        </div>
                        <div className="no996-editor-foot">
                          <span>{persistNote} · 未发布</span>
                          <span>{state.content.length} 字</span>
                        </div>
                      </div>
                    ) : (
                      <div className="no996-wechat-preview">
                        <article
                          ref={previewRef}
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
                    )}
                  </div>
                </div>
              </section>
            </div>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
