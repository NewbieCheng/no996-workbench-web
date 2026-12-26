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
} from 'react'
import type {
  StudioExecutionInput,
  StudioPageProps,
} from '../types.ts'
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
  Button,
  Segmented,
  Select,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { copyTextToClipboard } from '../clipboard.ts'
import {
  StudioHistoryView,
  StudioViewSwitch,
  useStudioDeliveryHistoryFocus,
  type StudioViewMode,
} from './shared/history.tsx'
import { Glyph } from './wechat/glyphs.tsx'
import {
  ARTICLE_KINDS,
  TEMPLATES,
  THEMES,
  WECHAT_EXAMPLES,
  type ArticleKind,
  type HandoffState,
} from './wechat/options.ts'
import {
  buildWechatDraftText,
  createInitialWechatState,
  normalizeWechatState,
  pendingOutcomeLabel,
  wechatAiSource,
  type WechatState,
  type WechatTargetSelection,
} from './wechat/model.ts'
import {
  MAX_IMAGE_DATA_URL_LENGTH,
  buildWechatClipboardHtml,
  listImages,
  splitBlocks,
} from './wechat/article.ts'
import { compressImageToDataUrl } from './wechat/image.ts'
import { useWechatPersistence } from './wechat/useWechatPersistence.ts'
import { WechatBodyCompose } from './wechat/components/WechatBodyCompose.tsx'
import { WechatIdeaPrep } from './wechat/components/WechatIdeaPrep.tsx'
import { WechatMasthead, type WechatRunTone } from './wechat/components/WechatMasthead.tsx'
import { WechatPreviewPanel } from './wechat/components/WechatPreviewPanel.tsx'
import { handoffWechatTarget } from './wechat/target-handoff.ts'
import sharedCss from './shared/restored.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import wechatCss from './wechat-article.css'
import wechatWorkspaceCss from './wechat/wechat-article-workspace.css'
import wechatDeskCss from './wechat/wechat-article-desk.css'
import wechatProofCss from './wechat/wechat-article-proof.css'
import wechatUiCss from './shared/shared-controls.css'

/* Split into <=1000-line page-scoped modules; concatenated in this exact order,
   the four stylesheets are byte-identical to the former single file. */
const WECHAT_STYLE = `${sharedCss}\n${wechatCss}${wechatWorkspaceCss}${wechatDeskCss}${wechatProofCss}\n${wechatUiCss}`

function wechatBinding(task: 'generate' | 'rewrite') {
  try { return { ready: true, label: studioBinding(`wechat-article:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

export function RestoredWechatStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useEffect(() => acquireSharedStyle(), [])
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
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  /** One native-draft handoff at a time, shared by the whole-draft and located paths. */
  const handoffBusyRef = useRef(false)
  const aliveRef = useRef(true)
  const previewRef = useRef<HTMLElement>(null)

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
  const draftText = useMemo(() => buildWechatDraftText(state, context), [state, context])
  const handoffTitle = state.title.trim() || state.topic.trim() || '公众号快捷创作草稿'
  const images = useMemo(() => listImages(state.content), [state.content])
  const kindOption = ARTICLE_KINDS.find((option) => option.value === articleKind) ?? ARTICLE_KINDS[0]
  const selectedTheme = THEMES.find((theme) => theme.key === state.themeKey) ?? THEMES[0]
  const selectedTemplate = TEMPLATES.find((template) => template.value === state.articleTemplate) ?? TEMPLATES[0]
  const paragraphCount = state.content.trim() ? splitBlocks(state.content).length : 0

  /**
   * 「指哪改」: carry only a readable location and a bounded excerpt into the
   * native conversation draft. This does not upload a screenshot, overwrite an
   * existing draft, modify the article or send anything on the user's behalf.
   */
  const handleTargetPick = async (target: WechatTargetSelection): Promise<void> => {
    const running = runStateRef.current === 'running'
    const sharedSending = handoffState === 'sending'
    if (handoffBusyRef.current || running || sharedSending) return
    handoffBusyRef.current = true
    setHandoffState('sending')
    try {
      const outcome = await handoffWechatTarget({
        actions,
        context,
        running,
        busy: sharedSending,
        getState: () => stateRef.current,
      }, target)
      if (!aliveRef.current) return
      setHandoffState(outcome.ok ? 'done' : 'error')
    } catch {
      if (aliveRef.current) {
        setHandoffState('error')
        notify(actions, '未能把选区带入原生对话，原稿保持不变。', 'warning')
      }
    } finally {
      handoffBusyRef.current = false
    }
  }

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
    if (
      !actions?.bringToConversation
      || handoffState === 'sending'
      || runState === 'running'
      || handoffBusyRef.current
    ) return
    handoffBusyRef.current = true
    setRunState('idle')
    setRunMessage('')
    setHandoffState('sending')
    try {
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
    } finally {
      handoffBusyRef.current = false
    }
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
  const actionIsError = runState === 'error' || handoffState === 'error'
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

  /** 报头运行状态只由现有 runState / activeTask / 执行入口是否就绪推导。 */
  const runLabel =
    runState === 'running'
      ? (activeTask === 'rewrite' ? '正在整理排版' : '正在生成文章')
      : runState === 'pending'
        ? '等待官方会话返回'
        : runState === 'error'
          ? '执行失败，原稿已保留'
          : runState === 'cancelled'
            ? '已取消，原稿保留'
            : runState === 'done'
              ? '本次执行已完成'
              : executionReady
                ? 'AI 已就绪'
                : '未连接 AI · 可本地写作'
  const runTone: WechatRunTone =
    runState === 'running' || runState === 'pending'
      ? 'running'
      : runState === 'error'
        ? 'error'
        : runState === 'done'
          ? 'done'
          : executionReady
            ? 'ready'
            : 'idle'

  const headerSelects = (idSuffix: string) => (
    <>
      <Select
        id={`${uid}-persona-${idSuffix}`}
        variant="toolbar"
        ariaLabel="人设"
        value={state.personaRefId}
        options={personaOptions}
        onChange={(value) => update({ personaRefId: value })}
      />
      <Select
        id={`${uid}-product-${idSuffix}`}
        variant="toolbar"
        ariaLabel="产品"
        value={state.productRefId}
        options={productOptions}
        onChange={(value) => update({ productRefId: value })}
      />
    </>
  )

  return (
    <RestoredRoot pageId="wechat-article" className="no996-restored--wechat wb-ui" labelledBy={`${uid}-title`}>
      <div className="wx-redesign" data-redesign-page="wechat-article">
        <RestoredHeader
          title="公众号快捷创作"
          titleId={`${uid}-title`}
          leading={headerSelects('wide')}
          compact={headerSelects('compact')}
          actions={
            <div className="no996-restored__headActions">
              <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="公众号快捷创作视图" />
              <Button onClick={() => void store.saveCurrentVersion()}>
                保存版本
              </Button>
              <Button
                disabled={runState === 'running'}
                onClick={resetDraft}
                icon={<Glyph name="reset" size={12} />}
              >
                清空草稿
              </Button>
            </div>
          }
          onBack={actions?.onBack}
        />

        <RestoredBody defaultWidth={1280} minWidth={780} className="wx-page__body">
          {pageView === 'history' ? (
            <StudioHistoryView
              pageId="wechat-article"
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
              className={`wx-work${previewEditing ? ' is-editing' : ''}`}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              <WechatMasthead
                themeName={selectedTheme.name}
                templateLabel={selectedTemplate.label}
                contentLength={state.content.length}
                titleLength={state.title.length}
                paragraphCount={paragraphCount}
                imageCount={images.length}
                historyCount={history.entries.length}
                persistNote={persistNote}
                runLabel={runLabel}
                runTone={runTone}
                topic={state.topic}
              />

              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="ssc-action-hint wx-persistAlert">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                </p>
              ) : null}

              <aside className="wx-prep" aria-label="写作准备">
                <header className="wx-compactHead wx-deskHead">
                  <div className="wx-deskHead__lead">
                    <p className="wx-eyebrow wx-deskHead__kicker">
                      {inputMode === 'idea' ? '写作台 · 选题与简报' : '写作台 · 原稿与章节'}
                    </p>
                    <h2 className="wx-prepTitle wx-deskTitle">
                      {inputMode === 'idea' ? '这一篇，想写什么？' : '把初稿，放进版心。'}
                    </h2>
                    <p className="wx-deskDeck">
                      {inputMode === 'idea'
                        ? '先写下读者与想讲清的一件事。选题、成稿、校样，都在同一张稿纸上完成。'
                        : '标题与正文在这里落笔，用「## 小标题」分节；右侧同一篇文字实时校样，随时切换主题与版式。'}
                    </p>
                  </div>
                  <div className="wx-modeSwitch">
                    <Segmented<'idea' | 'body'>
                      mode="toggle"
                      appearance="toolbar"
                      size="sm"
                      ariaLabel="写作方式"
                      value={inputMode}
                      options={[
                        { value: 'idea', label: '输入想法' },
                        { value: 'body', label: '已有正文' },
                      ]}
                      onChange={setInputMode}
                    />
                  </div>
                </header>

                {inputMode === 'body' ? (
                  <WechatBodyCompose
                    uid={uid}
                    title={state.title}
                    content={state.content}
                    rewriteDisabled={rewriteDisabled}
                    executionReady={executionReady}
                    executionReason={executionReason}
                    activeTask={activeTask}
                    runState={runState}
                    actionHint={actionHint}
                    actionIsError={actionIsError}
                    onTitleChange={(value) => update({ title: value })}
                    onContentChange={(value) => {
                      update({ content: value })
                      setSelectedImage(null)
                    }}
                    onLayout={layoutArticleLocally}
                    onInsertHeading={insertHeading}
                    onRewrite={() => void runWechatTask('rewrite')}
                    onCancelRun={() => abortRef.current?.abort()}
                  />
                ) : (
                  <WechatIdeaPrep
                    uid={uid}
                    topic={state.topic}
                    materialText={state.materialText}
                    articleKind={articleKind}
                    executionReady={executionReady}
                    executionReason={executionReason}
                    primaryDisabled={primaryDisabled}
                    handoffDisabled={handoffDisabled}
                    canHandoff={canHandoff}
                    runState={runState}
                    activeTask={activeTask}
                    handoffState={handoffState}
                    actionHint={actionHint}
                    actionIsError={actionIsError}
                    onTopicChange={(value) => update({ topic: value })}
                    onMaterialTextChange={(value) => update({ materialText: value })}
                    onMaterialFiles={(files) => void handleMaterialFiles(files)}
                    onApplyExample={applyExample}
                    onPickKind={pickKind}
                    onCancelRun={() => abortRef.current?.abort()}
                    onGenerate={() => void runWechatTask('generate')}
                    onHandoff={() => void handleHandoff()}
                  />
                )}
              </aside>

              <WechatPreviewPanel
                uid={uid}
                title={state.title}
                content={state.content}
                articleTemplate={state.articleTemplate}
                themeKey={state.themeKey}
                displayTitle={displayTitle}
                previewEditing={previewEditing}
                selectedImage={selectedImage}
                persistNote={persistNote}
                images={images}
                previewRef={previewRef}
                onToggleEditing={() => setPreviewEditing((editing) => !editing)}
                onTitleChange={(value) => update({ title: value })}
                onContentChange={(value) => {
                  update({ content: value })
                  setSelectedImage(null)
                }}
                onInsertHeading={insertHeading}
                onSelectTheme={(key) => update({ themeKey: key })}
                onSelectTemplate={(template) => update({ articleTemplate: template })}
                onSelectImage={setSelectedImage}
                onImageFiles={(files, replaceBlockIndex) => void handleImageFiles(files, replaceBlockIndex)}
                onMoveSelectedImage={moveSelectedImage}
                onRemoveSelectedImage={removeSelectedImage}
                onCopyMarkdown={() => void copyMarkdown()}
                onCopyPlain={() => void copyPlainText()}
                onCopyWechat={() => void copyRichToWechat()}
                onTargetPick={(target) => void handleTargetPick(target)}
                targetDisabled={runState === 'running' || handoffState === 'sending'}
              />
            </div>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
