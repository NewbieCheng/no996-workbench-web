/**
 * 小红书工坊 — restored main-branch visual workspace (Phase 1).
 *
 * Local-only: no model, network, storage or publish call. The left brief form,
 * centre editor and right phone preview all update from local state; the
 * primary action hands the current draft to the host conversation when that
 * bridge exists, otherwise it is disabled with「待接入 AI 对话」.
 */
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import type { StudioContext, StudioPageProps, StudioReference } from '../types.ts'
import {
  RESTORED_SHARED_NOTE,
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
import { StudioHistoryView, StudioViewSwitch, useStudioHistory, type StudioViewMode } from './shared/history.tsx'
import sharedCss from './shared/restored.css'
import xhsCss from './xiaohongshu.css'

const XHS_STYLE = `${sharedCss}\n${xhsCss}`

type ExpressionStyle = 'dry_goods' | 'seeding' | 'story' | 'review'
type BriefLength = 'short' | 'standard' | 'long'
type VoiceTone = 'bestie' | 'professional' | 'humorous'
type XhsContentMode = 'image_text' | 'article'
type WorkMode = 'advanced' | 'wizard'
type HandoffState = 'idle' | 'sending' | 'done' | 'error'

interface XhsState {
  workMode: WorkMode
  mode: XhsContentMode
  topic: string
  audience: string
  goal: string
  expressionStyle: ExpressionStyle
  length: BriefLength
  imageCount: number
  voiceTone: VoiceTone
  creativeRequirements: string
  referenceText: string
  summary: string
  autoTags: boolean
  hardCheck: boolean
  authorized: boolean
  extraParams: string
  productRefId: string
  productText: string
  personaRefId: string
  personaText: string
  materialRefIds: string[]
  materialText: string
  title: string
  content: string
  tags: string[]
}

type GlyphName =
  | 'sparkles'
  | 'wand'
  | 'close'
  | 'chevron'
  | 'image'
  | 'send'
  | 'reset'
  | 'shield'
  | 'tag'
  | 'clipboard'
  | 'book'
  | 'search'
  | 'lock'

const GLYPHS: Record<GlyphName, ReactNode> = {
  sparkles: (
    <>
      <path d="M10 2.5l1.4 3.8 3.8 1.4-3.8 1.4L10 12.9 8.6 9.1 4.8 7.7l3.8-1.4z" />
      <path d="M15.5 12.5l.7 1.9 1.9.7-1.9.7-.7 1.9-.7-1.9-1.9-.7 1.9-.7z" />
    </>
  ),
  wand: (
    <>
      <path d="M4 16l8.5-8.5" />
      <path d="M11.5 5.5l3 3" />
      <path d="M5 4v2M4 5h2M15 11v2M14 12h2" />
    </>
  ),
  close: <path d="M5 5l10 10M15 5L5 15" />,
  chevron: <path d="M5.5 7.5L10 12l4.5-4.5" />,
  image: (
    <>
      <rect x="3.5" y="4.5" width="13" height="11" rx="2.4" />
      <circle cx="7.6" cy="8.4" r="1.2" />
      <path d="M4.5 14l3.6-3.4 2.6 2.4 2-1.8 3 2.8" />
    </>
  ),
  send: (
    <>
      <path d="M3.5 10l13-6-4.2 12-2.6-4.6z" />
      <path d="M9.7 11.4l2.8-2.8" />
    </>
  ),
  reset: (
    <>
      <path d="M4.5 10a5.5 5.5 0 1 0 1.8-4.1" />
      <path d="M4.2 4.5v3h3" />
    </>
  ),
  shield: (
    <>
      <path d="M10 3l5.2 2v4.3c0 3.2-2 5.6-5.2 7.2-3.2-1.6-5.2-4-5.2-7.2V5z" />
      <path d="M7.4 9.8l1.8 1.8 3.4-3.6" />
    </>
  ),
  tag: (
    <>
      <path d="M4 5.2V4h1.2l8.4 8.4-1.2 1.2z" />
      <path d="M11.4 12.6l3.4-3.4" />
    </>
  ),
  clipboard: (
    <>
      <rect x="5" y="4" width="10" height="12" rx="2" />
      <path d="M8 4.2V3h4v1.2M7.8 8h4.4M7.8 11h4.4" />
    </>
  ),
  book: (
    <>
      <path d="M4 4.5h5c1 0 1.8.8 1.8 1.8v9.2c0-.8-.8-1.4-1.8-1.4H4z" />
      <path d="M16 4.5h-5c-1 0-1.8.8-1.8 1.8v9.2c0-.8.8-1.4 1.8-1.4H16z" />
    </>
  ),
  search: (
    <>
      <circle cx="9" cy="9" r="4.5" />
      <path d="M12.4 12.4L16.5 16.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="9" width="10" height="7" rx="1.8" />
      <path d="M7.2 9V7.2a2.8 2.8 0 0 1 5.6 0V9" />
    </>
  ),
}

function Glyph({ name, size = 13, className = '' }: { readonly name: GlyphName; readonly size?: number; readonly className?: string }) {
  return (
    <svg
      className={`no996-glyph ${className}`.trim()}
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {GLYPHS[name]}
    </svg>
  )
}

const EXPRESSION_OPTIONS: readonly { readonly value: ExpressionStyle; readonly label: string; readonly sub: string; readonly glyph: GlyphName }[] = [
  { value: 'dry_goods', label: '干货清单', sub: '步骤清晰·高收藏', glyph: 'clipboard' },
  { value: 'seeding', label: '真诚种草', sub: '痛点直击·高转化', glyph: 'sparkles' },
  { value: 'story', label: '故事心路', sub: '反差起伏·高共鸣', glyph: 'book' },
  { value: 'review', label: '深度测评', sub: '多维对比·避坑指南', glyph: 'search' },
]

const LENGTH_OPTIONS: readonly { readonly value: BriefLength; readonly label: string }[] = [
  { value: 'short', label: '简短' },
  { value: 'standard', label: '标准' },
  { value: 'long', label: '长文' },
]

const VOICE_OPTIONS: readonly { readonly value: VoiceTone; readonly label: string }[] = [
  { value: 'bestie', label: '闺蜜亲切' },
  { value: 'professional', label: '专业严谨' },
  { value: 'humorous', label: '幽默风趣' },
]

const XHS_TAG_MAX = 10
const XHS_TAG_LENGTH_MAX = 16
const XHS_TITLE_MAX = 40
const XHS_ARTICLE_TITLE_MAX = 64

function pickRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && refs?.some((ref) => ref.id === candidate) ? candidate : ''
}

function createInitialXhsState(context?: StudioContext): XhsState {
  const prefill = context?.prefill
  const params = prefill?.params ?? {}
  const productRefId =
    pickRefId(context?.products, prefill?.productRefId) ||
    pickRefId(context?.products, context?.defaultProductId)
  const personaRefId =
    pickRefId(context?.personas, prefill?.personaRefId) ||
    pickRefId(context?.personas, context?.defaultPersonaId)
  return {
    workMode: 'advanced',
    mode: 'image_text',
    topic: typeof prefill?.topic === 'string' ? prefill.topic : '',
    audience: '',
    goal: typeof prefill?.goal === 'string' ? prefill.goal : '',
    expressionStyle: 'seeding',
    length: 'standard',
    imageCount: 4,
    voiceTone: 'bestie',
    creativeRequirements: '',
    referenceText: '',
    summary: '',
    autoTags: true,
    hardCheck: true,
    authorized: false,
    extraParams: typeof params.extra === 'string' ? params.extra : '',
    productRefId,
    productText: typeof prefill?.productText === 'string' ? prefill.productText : '',
    personaRefId,
    personaText: typeof prefill?.personaText === 'string' ? prefill.personaText : '',
    materialRefIds: [],
    materialText: '',
    title: '',
    content: '',
    tags: [],
  }
}

function refLabel(refs: readonly StudioReference[] | undefined, id: string): string {
  if (!id) return ''
  return refs?.find((ref) => ref.id === id)?.label ?? id
}

function buildXhsDraftText(state: XhsState, context?: StudioContext): string {
  const expression = EXPRESSION_OPTIONS.find((option) => option.value === state.expressionStyle)?.label ?? state.expressionStyle
  const length = LENGTH_OPTIONS.find((option) => option.value === state.length)?.label ?? state.length
  const voice = VOICE_OPTIONS.find((option) => option.value === state.voiceTone)?.label ?? state.voiceTone
  const product = refLabel(context?.products, state.productRefId) || state.productText.trim()
  const persona = refLabel(context?.personas, state.personaRefId) || state.personaText.trim()
  const materials = state.materialRefIds.map((id) => refLabel(context?.materials, id)).filter(Boolean)
  const lines = [
    '【小红书工坊 · 本地草稿】',
    `内容模式：${state.mode === 'article' ? '长文章' : '图文笔记'}`,
    `创作模式：${state.workMode === 'wizard' ? '爆款复刻' : '灵感创作'}`,
    `主题：${state.topic.trim() || '（未填写）'}`,
    `目标读者：${state.audience.trim() || '（未填写）'}`,
    `创作目标：${state.goal.trim() || '（未填写）'}`,
    `表达风格：${expression}`,
    `篇幅：${length}`,
    `语气风格：${voice}`,
    state.mode === 'image_text' ? `配图数量：${state.imageCount} 张（仅占位，未生成图片）` : '',
    `引用产品：${product || '未引用'}`,
    `引用人设：${persona || '未引用'}`,
    `参考素材：${materials.length > 0 ? materials.join('、') : state.materialText.trim() || '未引用'}`,
    `合规自检：${state.hardCheck ? '开启' : '关闭'}；自动话题标签：${state.autoTags ? '开启' : '关闭'}`,
    state.creativeRequirements.trim() ? `补充要求：${state.creativeRequirements.trim()}` : '',
    state.referenceText.trim() ? `参考素材正文：\n${state.referenceText.trim()}` : '',
    state.extraParams.trim() ? `补充参数：${state.extraParams.trim()}` : '',
    '---',
    `标题：${state.title.trim() || '（未填写）'}`,
    state.summary.trim() ? `摘要：${state.summary.trim()}` : '',
    `正文：\n${state.content.trim() || '（未填写）'}`,
    state.tags.length > 0 ? `话题标签：${state.tags.map((tag) => `#${tag}`).join(' ')}` : '',
  ].filter((line): line is string => Boolean(line))
  return lines.join('\n')
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text
    .split(/(\*\*[^*]+\*\*|#[^\s#]+)/g)
    .filter(Boolean)
    .map((part, index) => {
      if (/^\*\*[^*]+\*\*$/.test(part)) {
        return <strong key={`${keyPrefix}-b-${index}`}>{part.slice(2, -2)}</strong>
      }
      if (/^#[^\s#]+$/.test(part)) {
        return <span key={`${keyPrefix}-t-${index}`} className="no996-inline-tag">{part}</span>
      }
      return <span key={`${keyPrefix}-s-${index}`}>{part}</span>
    })
}

/** Safe markdown-lite renderer (headings, paragraphs, lists, quotes, bold). */
function renderRichText(text: string, keyPrefix: string): ReactNode {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let paragraph: string[] = []
  let list: string[] = []

  const flushParagraph = () => {
    if (paragraph.length === 0) return
    const key = `${keyPrefix}-p-${blocks.length}`
    blocks.push(
      <p key={key}>
        {paragraph.map((line, index) => (
          <span key={`${key}-${index}`}>
            {index > 0 ? <br /> : null}
            {renderInline(line, `${key}-${index}`)}
          </span>
        ))}
      </p>,
    )
    paragraph = []
  }
  const flushList = () => {
    if (list.length === 0) return
    const key = `${keyPrefix}-ul-${blocks.length}`
    blocks.push(
      <ul key={key}>
        {list.map((item, index) => (
          <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>
        ))}
      </ul>,
    )
    list = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trimEnd()
    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line)
    if (heading) {
      flushParagraph()
      flushList()
      const Heading = (heading[1].length <= 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4') as 'h2' | 'h3' | 'h4'
      blocks.push(<Heading key={`${keyPrefix}-h-${blocks.length}`}>{renderInline(heading[2], `${keyPrefix}-h-${blocks.length}`)}</Heading>)
      continue
    }
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(line)) {
      flushParagraph()
      flushList()
      blocks.push(<hr key={`${keyPrefix}-hr-${blocks.length}`} />)
      continue
    }
    const quote = /^>\s?(.*)$/.exec(line)
    if (quote) {
      flushParagraph()
      flushList()
      blocks.push(
        <blockquote key={`${keyPrefix}-q-${blocks.length}`}>
          <p>{renderInline(quote[1], `${keyPrefix}-q-${blocks.length}`)}</p>
        </blockquote>,
      )
      continue
    }
    const item = /^\s*(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line)
    if (item) {
      flushParagraph()
      list.push(item[1])
      continue
    }
    flushList()
    paragraph.push(line)
  }
  flushParagraph()
  flushList()
  return <>{blocks}</>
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
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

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
    if (!actions?.bringToConversation) return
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
      ok ? '已将本地草稿交给宿主，请在官方对话中确认发送。' : '交接失败：宿主未能接收草稿，请稍后重试。',
      ok ? 'info' : 'error',
    )
  }

  const resetDraft = (): void => {
    setState(createInitialXhsState(context))
    setTagInput('')
    setTagError(null)
    setAdvancedOpen(false)
    setHandoffState('idle')
    notify(actions, '已清空本地草稿。', 'info')
  }

  const statusText =
    handoffState === 'sending'
      ? '正在把草稿交给宿主…'
      : handoffState === 'done'
        ? '已交给宿主，请在官方对话中确认发送；本页不会自动发送或发布。'
        : handoffState === 'error'
          ? '交接失败：宿主未能接收草稿，请稍后重试。'
          : canHandoff
            ? '本页仅保存本地草稿；主操作会把当前草稿交给官方对话，由你确认后再生成。'
            : '当前宿主未提供「带到 AI 对话」入口，主操作显示为待接入 AI 对话。'

  const primaryLabel = handoffState === 'sending' ? '正在交给宿主…' : canHandoff ? '带到 AI 对话' : '待接入 AI 对话'
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<typeof state>(context?.spaceId, 'xiaohongshu')

  return (
    <RestoredRoot pageId="xiaohongshu" className="no996-restored--xhs">
      <RestoredHeader
        title="小红书工坊"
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
                className={state.mode === 'image_text' ? 'is-active' : ''}
                aria-pressed={state.mode === 'image_text'}
                onClick={() => update({ mode: 'image_text' })}
              >
                图文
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
                { value: 'image_text', label: '图文' },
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
              <RestoredTopbarButton className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => setPrepCollapsed(false)}>
                <Glyph name="sparkles" size={12} />
                <span>展开创作准备</span>
              </RestoredTopbarButton>
            ) : null}
            <RestoredTopbarButton className="no996-restored__headReset" onClick={resetDraft}>
              <Glyph name="reset" size={12} />
              <span>清空草稿</span>
            </RestoredTopbarButton>
          </div>
        }
      />

      <RestoredBody defaultWidth={1120} minWidth={720}>
        {pageView === 'history' ? (
          <StudioHistoryView
            pageLabel="小红书工坊"
            entries={history.entries}
            onSaveCurrent={() => {
              history.save(state.title || state.topic || '小红书笔记草稿', { ...state }, state.content || undefined)
              notify(actions, '已保存到本空间历史', 'success')
            }}
            onRestore={(entry) => {
              update(entry.data)
              setPageView('work')
              notify(actions, `已恢复「${entry.title}」`, 'success')
            }}
            onDelete={history.remove}
            onClear={history.clear}
          />
        ) : (
        <>
      {state.workMode === 'wizard' ? (
        <div className="no996-benchmark" data-studio-benchmark="">
          <div className="no996-benchmark__head">
            <div>
              <h2>爆款复刻向导</h2>
              <p>对标爆款 → 拆解大纲 → 生成成稿。第一阶段只恢复向导外观与本地草稿，不接后台任务或模型。</p>
            </div>
            <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => update({ workMode: 'advanced' })}>
              回到灵感创作
            </button>
          </div>
          <ol className="no996-benchmark__steps">
            <li>
              <span className="no996-benchmark__stepNo">01</span>
              <div>
                <strong>对标爆款</strong>
                <p>粘贴对标笔记标题或链接，提取结构参考。</p>
                <span className="ssc-badge ssc-badge--common">待接入 AI 对话</span>
              </div>
            </li>
            <li>
              <span className="no996-benchmark__stepNo">02</span>
              <div>
                <strong>拆解大纲</strong>
                <p>整理黄金钩子、分段小标题与配图计划。</p>
                <span className="ssc-badge ssc-badge--common">待接入 AI 对话</span>
              </div>
            </li>
            <li>
              <span className="no996-benchmark__stepNo">03</span>
              <div>
                <strong>生成成稿</strong>
                <p>按大纲产出标题、正文与话题标签。</p>
                <span className="ssc-badge ssc-badge--common">待接入 AI 对话</span>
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
              <button
                type="button"
                className="ssc-btn ssc-btn--primary ssc-btn--compact"
                disabled={!canHandoff || handoffState === 'sending'}
                onClick={() => void handleHandoff()}
              >
                {canHandoff ? <Glyph name="sparkles" size={12} /> : <Glyph name="lock" size={12} />}
                <span>{primaryLabel}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className={`social-studio social-studio--restored${prepCollapsed ? ' is-prep-collapsed' : ''}`}>
            {!prepCollapsed ? (
              <aside className="social-studio__rail social-studio__rail--prep" aria-label="创作准备">
                <div className="social-studio__rail-head social-studio__rail-head--prep">
                  <div className="social-studio__rail-head-title">
                    <span>创作准备</span>
                    <span className="ssc-badge ssc-badge--common">本地</span>
                  </div>
                  <button
                    type="button"
                    className="social-studio__prep-collapse"
                    aria-label="收起创作准备"
                    title="收起创作准备"
                    onClick={() => setPrepCollapsed(true)}
                  >
                    <Glyph name="chevron" />
                  </button>
                </div>
                <div className="social-studio__rail-body social-studio__rail-body--prep">
                  <div className="social-studio-prep-panel ssc-panel">
                    <section className="ssc-section" aria-labelledby={`${uid}-topic-label`}>
                      <div className="ssc-section-head">
                        <label id={`${uid}-topic-label`} htmlFor={`${uid}-topic`} className="ssc-label">
                          我想写的主题或灵感
                          <span className="ssc-badge ssc-badge--required">必填</span>
                        </label>
                        {state.topic ? (
                          <button type="button" className="ssc-text-btn" onClick={() => update({ topic: '' })}>
                            清空
                          </button>
                        ) : null}
                      </div>
                      <textarea
                        id={`${uid}-topic`}
                        className="ssc-textarea"
                        data-studio-field="topic"
                        rows={3}
                        maxLength={1000}
                        value={state.topic}
                        placeholder="输入小红书灵感主题，例如：租房百元逆袭、自媒体新手避坑指南…"
                        onChange={(event) => update({ topic: event.target.value })}
                      />
                      <div className="ssc-field-foot">
                        <span className="ssc-hint">写清主题或素材；引用资料可选，可随时取消。</span>
                        <span className="ssc-counter">{state.topic.length}/1000</span>
                      </div>
                      <div className="ssc-two-col">
                        <div className="ssc-field">
                          <label className="ssc-label" htmlFor={`${uid}-goal`}>
                            创作目标
                          </label>
                          <input
                            id={`${uid}-goal`}
                            className="ssc-input"
                            data-studio-field="goal"
                            type="text"
                            maxLength={120}
                            value={state.goal}
                            placeholder="例如：涨粉、种草、干货收藏"
                            onChange={(event) => update({ goal: event.target.value })}
                          />
                        </div>
                        <div className="ssc-field">
                          <label className="ssc-label" htmlFor={`${uid}-audience`}>
                            目标读者
                          </label>
                          <input
                            id={`${uid}-audience`}
                            className="ssc-input"
                            data-studio-field="audience"
                            type="text"
                            maxLength={200}
                            value={state.audience}
                            placeholder="例如：独居租房女生"
                            onChange={(event) => update({ audience: event.target.value })}
                          />
                        </div>
                      </div>
                      <button type="button" className="ssc-btn ssc-btn--ai" disabled title="待接入 AI 对话">
                        <Glyph name="wand" size={12} />
                        <span>AI 现场策划 3 个高赞切入点</span>
                        <span className="ssc-btn__pending">待接入 AI 对话</span>
                      </button>
                    </section>

                    <section className="ssc-section ssc-section-divider" aria-label="引用资料">
                      <div className="ssc-section-head">
                        <span className="ssc-section-title">引用当前空间资料</span>
                        <span className="ssc-badge ssc-badge--common">可选</span>
                      </div>

                      <div className="ssc-field">
                        <label className="ssc-label" htmlFor={`${uid}-product`}>
                          产品引用
                        </label>
                        <div className="ssc-ref-row">
                          <RestoredSelect
                            id={`${uid}-product`}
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
                            <button
                              type="button"
                              className="ssc-ref-clear"
                              aria-label={`取消产品引用：${selectedProduct.label}`}
                              title="取消产品引用"
                              onClick={() => update({ productRefId: '' })}
                            >
                              <Glyph name="close" size={11} />
                            </button>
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
                      </div>

                      <div className="ssc-field">
                        <label className="ssc-label" htmlFor={`${uid}-persona`}>
                          账号人设引用
                        </label>
                        <div className="ssc-ref-row">
                          <RestoredSelect
                            id={`${uid}-persona`}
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
                            <button
                              type="button"
                              className="ssc-ref-clear"
                              aria-label={`取消人设引用：${selectedPersona.label}`}
                              title="取消人设引用"
                              onClick={() => update({ personaRefId: '' })}
                            >
                              <Glyph name="close" size={11} />
                            </button>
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
                      </div>

                      <div className="ssc-field">
                        <div className="ssc-label-row">
                          <label className="ssc-label" htmlFor={`${uid}-material-add`}>
                            参考素材
                          </label>
                          <span className="ssc-counter">
                            {selectedMaterials.length}/{materials.length}
                          </span>
                        </div>
                        {selectedMaterials.length > 0 ? (
                          <div className="ssc-chip-row">
                            {selectedMaterials.map((ref) => (
                              <span key={ref.id} className="ssc-ref-chip">
                                <span>{ref.label}</span>
                                <button
                                  type="button"
                                  className="ssc-chip__x"
                                  aria-label={`取消素材引用：${ref.label}`}
                                  onClick={() => removeMaterial(ref.id)}
                                >
                                  <Glyph name="close" size={10} />
                                </button>
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {materials.length > 0 ? (
                          <RestoredSelect
                            id={`${uid}-material-add`}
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
                        ) : (
                          <p className="ssc-hint">当前空间未提供可引用素材，可在下方手写参考材料。</p>
                        )}
                      </div>
                    </section>

                    <section className="ssc-section ssc-section-divider" aria-label="核心风格与规格">
                      <div className="ssc-field">
                        <span className="ssc-label" id={`${uid}-style-label`}>
                          核心表达风格
                        </span>
                        <div className="ssc-style-grid" role="group" aria-labelledby={`${uid}-style-label`}>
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
                      </div>

                      <div className="ssc-two-col">
                        <div className="ssc-field">
                          <span className="ssc-label" id={`${uid}-length-label`}>
                            篇幅规格
                          </span>
                          <div className="ssc-segment" role="group" aria-labelledby={`${uid}-length-label`}>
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
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-image-count`}>
                              配图数量（张）
                            </label>
                            <div className="ssc-number">
                              <input
                                id={`${uid}-image-count`}
                                className="ssc-input"
                                data-studio-param="imageCount"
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
                          </div>
                        ) : null}
                      </div>
                    </section>

                    <section className="ssc-section ssc-section-divider">
                      <button
                        type="button"
                        className="ssc-advanced-toggle"
                        aria-expanded={advancedOpen}
                        aria-controls={`${uid}-advanced`}
                        onClick={() => setAdvancedOpen((open) => !open)}
                      >
                        <span>更多创作定制与受众偏好（可选）</span>
                        <Glyph name="chevron" className={advancedOpen ? 'is-open' : ''} />
                      </button>
                      {advancedOpen ? (
                        <div id={`${uid}-advanced`} className="ssc-advanced-body">
                          <div className="ssc-field">
                            <span className="ssc-label" id={`${uid}-voice-label`}>
                              语气风格
                            </span>
                            <div className="ssc-segment ssc-segment--soft" role="group" aria-labelledby={`${uid}-voice-label`}>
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
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-requirements`}>
                              补充具体创作要求
                            </label>
                            <textarea
                              id={`${uid}-requirements`}
                              className="ssc-textarea"
                              data-studio-field="requirements"
                              rows={2}
                              maxLength={3000}
                              value={state.creativeRequirements}
                              placeholder="告诉 AI 怎么改、强调什么、避免什么…"
                              onChange={(event) => update({ creativeRequirements: event.target.value })}
                            />
                          </div>
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-reference`}>
                              长文本参考素材 / 背景资料
                            </label>
                            <textarea
                              id={`${uid}-reference`}
                              className="ssc-textarea"
                              data-studio-field="reference"
                              rows={3}
                              maxLength={12000}
                              value={state.referenceText}
                              placeholder="粘贴参考素材正文…"
                              onChange={(event) => update({ referenceText: event.target.value })}
                            />
                          </div>
                          <div className="ssc-subhead">手写补充上下文</div>
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-product-text`}>
                              手写产品信息
                            </label>
                            <input
                              id={`${uid}-product-text`}
                              className="ssc-input"
                              data-studio-field="productText"
                              type="text"
                              maxLength={200}
                              value={state.productText}
                              placeholder="例如：青柑乌龙冷泡茶包"
                              onChange={(event) => update({ productText: event.target.value })}
                            />
                          </div>
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-persona-text`}>
                              手写账号口吻 / 人设
                            </label>
                            <input
                              id={`${uid}-persona-text`}
                              className="ssc-input"
                              data-studio-field="personaText"
                              type="text"
                              maxLength={200}
                              value={state.personaText}
                              placeholder="例如：像同事分享好物，先说结论再讲体感"
                              onChange={(event) => update({ personaText: event.target.value })}
                            />
                          </div>
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-material-text`}>
                              手写参考材料
                            </label>
                            <textarea
                              id={`${uid}-material-text`}
                              className="ssc-textarea"
                              data-studio-field="materialText"
                              rows={2}
                              maxLength={1000}
                              value={state.materialText}
                              placeholder="例如：冷泡 4 小时后的口感记录（仅本地上下文）"
                              onChange={(event) => update({ materialText: event.target.value })}
                            />
                          </div>
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-extra`}>
                              补充参数
                            </label>
                            <input
                              id={`${uid}-extra`}
                              className="ssc-input"
                              data-studio-param="extra"
                              type="text"
                              maxLength={300}
                              value={state.extraParams}
                              placeholder="例如：口语化、不要夸张功效"
                              onChange={(event) => update({ extraParams: event.target.value })}
                            />
                          </div>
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
                      ) : null}
                    </section>

                    <div className="ssc-actions" data-studio-actions="">
                      <button
                        type="button"
                        className="ssc-btn ssc-btn--primary"
                        data-studio-primary=""
                        data-studio-action="handoff"
                        disabled={!canHandoff || handoffState === 'sending'}
                        title={canHandoff ? undefined : '当前宿主未提供「带到 AI 对话」入口'}
                        onClick={() => void handleHandoff()}
                      >
                        {handoffState === 'sending' ? (
                          <>
                            <span className="ssc-spinner" aria-hidden="true" />
                            <span>正在交给宿主…</span>
                          </>
                        ) : (
                          <>
                            {canHandoff ? <Glyph name="sparkles" size={13} /> : <Glyph name="lock" size={13} />}
                            <span>{primaryLabel}</span>
                          </>
                        )}
                      </button>
                      <div className="ssc-actions-row">
                        <button type="button" className="ssc-btn ssc-btn--secondary" disabled title="待接入 AI 对话">
                          <Glyph name={isArticle ? 'sparkles' : 'image'} size={12} />
                          <span>{isArticle ? '智能改写' : '仅生成配图'} · 待接入 AI 对话</span>
                        </button>
                        <button type="button" className="ssc-btn ssc-btn--secondary" disabled title="发布能力待接入，本页不会登录或发布">
                          <Glyph name="send" size={12} />
                          <span>{isArticle ? '同步长文到小红书' : '同步草稿到小红书'} · 待接入</span>
                        </button>
                      </div>
                      <p className="ssc-action-hint" role="status" aria-live="polite">
                        {statusText}
                      </p>
                    </div>
                  </div>
                </div>
              </aside>
            ) : null}
            {!prepCollapsed ? (
              <RestoredColumnDivider
                className="ssc-prep-divider"
                label="调整创作准备栏宽度"
                previewSelector=".social-studio__rail--prep"
                widthVariable="--ssc-prep-width"
                defaultWidth={300}
                minWidth={240}
                maxWidth={380}
                minMainWidth={420}
              />
            ) : null}

            <section className="social-studio__rail social-studio__rail--editor" aria-label="内容编辑">
              <div className="social-studio__rail-head">
                <span className="social-studio__rail-head-title">内容编辑</span>
                <span className="social-studio__rail-head-spacer" />
                <span className="no996-preview-badge">{isArticle ? '长文章模式' : '图文笔记模式'}</span>
              </div>
              <div className="social-studio__rail-body">
                <div className="social-studio-editor-canvas social-studio-editor-canvas--restored">
                  <div className="editor-preview-wrap editor-preview-wrap-fixed">
                    <div className="social-studio-layout-preview">
                      <div className="social-studio-layout-preview__web no996-xhs-editor">
                        <label className="no996-sr-only" htmlFor={`${uid}-title`}>
                          笔记标题
                        </label>
                        <input
                          id={`${uid}-title`}
                          type="text"
                          className="editor-title"
                          data-studio-field="title"
                          value={state.title}
                          maxLength={isArticle ? XHS_ARTICLE_TITLE_MAX : XHS_TITLE_MAX}
                          placeholder={isArticle ? '输入长文章标题…' : '输入笔记标题，例如：租房百元逆袭'}
                          onChange={(event) => update({ title: event.target.value })}
                        />
                        <div className="no996-editor-meta">
                          <span>
                            {state.title.length}/{isArticle ? XHS_ARTICLE_TITLE_MAX : XHS_TITLE_MAX}
                          </span>
                          <button type="button" className="ssc-text-btn" onClick={insertHeading}>
                            插入小标题
                          </button>
                        </div>
                        {isArticle ? (
                          <div className="no996-summary-row">
                            <label className="no996-sr-only" htmlFor={`${uid}-summary`}>
                              摘要（可选）
                            </label>
                            <input
                              id={`${uid}-summary`}
                              type="text"
                              className="ssc-input"
                              data-studio-field="summary"
                              maxLength={200}
                              value={state.summary}
                              placeholder="摘要（可选），显示在长文章标题下方"
                              onChange={(event) => update({ summary: event.target.value })}
                            />
                          </div>
                        ) : null}
                        <div className="no996-editor-body-wrap">
                          <label className="no996-sr-only" htmlFor={`${uid}-body`}>
                            正文
                          </label>
                          <textarea
                            id={`${uid}-body`}
                            className="editor-body-input"
                            data-studio-field="body"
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
                        <div className="no996-editor-foot">
                          <span>本地草稿 · 未保存到正式数据</span>
                          <span>{state.content.length} 字</span>
                        </div>

                        {!isArticle ? (
                          <section className="no996-xhs-tags" aria-labelledby={`${uid}-tags-label`}>
                            <div className="no996-xhs-tags__head">
                              <span id={`${uid}-tags-label`} className="ssc-label">
                                话题标签
                              </span>
                              <span className="ssc-counter">
                                {state.tags.length}/{XHS_TAG_MAX}
                              </span>
                            </div>
                            <div className="no996-xhs-tags__inputRow">
                              <input
                                type="text"
                                className="ssc-input"
                                data-studio-field="tag"
                                maxLength={XHS_TAG_LENGTH_MAX}
                                value={tagInput}
                                placeholder="输入话题，回车添加（不需要输入 #）"
                                aria-label="添加话题标签"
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
                              <button type="button" className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => addTag(tagInput)}>
                                添加
                              </button>
                            </div>
                            {tagError ? (
                              <p className="ssc-field-error" role="alert">
                                {tagError}
                              </p>
                            ) : null}
                            {state.tags.length > 0 ? (
                              <div className="ssc-chip-row no996-tag-list">
                                {state.tags.map((tag, index) => (
                                  <span key={tag} className="ssc-tag-chip">
                                    <span>#{tag}</span>
                                    <button
                                      type="button"
                                      className="ssc-chip__x"
                                      aria-label={`移除话题：${tag}`}
                                      onClick={() => removeTag(index)}
                                    >
                                      <Glyph name="close" size={10} />
                                    </button>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="ssc-hint">还没有话题标签。可手动添加，最多 {XHS_TAG_MAX} 个。</p>
                            )}
                          </section>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="social-studio__rail social-studio__rail--preview" aria-label="小红书预览">
              <div className="social-studio__rail-head">
                <span className="social-studio__rail-head-title">手机预览</span>
                <span className="social-studio__rail-head-spacer" />
                <span className="no996-preview-badge">本地排版 · 未发布</span>
              </div>
              <div className="social-studio__rail-body">
                <div className="studio-preview-canvas">
                  <div className="social-phone-shell no996-xhs-phone">
                    <div className="social-phone-screen">
                      <div className="social-phone-topbar">
                        小红书
                        <span className="social-phone-subtitle">{isArticle ? '长文章 · 本地预览' : '图文笔记 · 本地预览'}</span>
                      </div>
                      <div className="social-phone-body no996-xhs-phone-body">
                        <div className="no996-xhs-cover" role="img" aria-label="封面占位图，未生成真实图片">
                          <span className="no996-xhs-cover__badge">{isArticle ? '长文封面占位' : '图文封面占位'}</span>
                          <span className="no996-xhs-cover__title">{displayTitle}</span>
                          <span className="no996-xhs-cover__hint">CSS 占位 · 未生成图片</span>
                        </div>
                        <h2 className="social-xhs-note-title">{displayTitle}</h2>
                        {isArticle && state.summary.trim() ? (
                          <p className="social-xhs-article-summary">{state.summary.trim()}</p>
                        ) : null}
                        {state.content.trim() ? (
                          <div className="social-xhs-desc no996-preview-rich">
                            {renderRichText(state.content, `${uid}-preview`)}
                          </div>
                        ) : (
                          <p className="no996-preview-empty">
                            正文会显示在这里。当前为本地草稿预览，不会调用模型生成内容。
                          </p>
                        )}
                        {state.tags.length > 0 ? (
                          <div className="no996-xhs-tagline" aria-label="话题标签">
                            {state.tags.map((tag) => (
                              <span key={tag}>#{tag}</span>
                            ))}
                          </div>
                        ) : null}
                        {!isArticle && state.imageCount > 1 ? (
                          <div className="no996-xhs-gallery" aria-label={`配图占位 ${state.imageCount} 张`}>
                            {Array.from({ length: state.imageCount - 1 }, (_, index) => (
                              <span key={index} className="no996-xhs-gallery__tile">
                                配图占位 {index + 2}
                              </span>
                            ))}
                          </div>
                        ) : null}
                        <div className="no996-xhs-author">
                          <span className="no996-xhs-author__avatar" aria-hidden="true" />
                          <div className="no996-xhs-author__text">
                            <strong>{selectedPersona?.label ?? '未绑定人设'}</strong>
                            <small>作者 · 本地草稿预览</small>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
      )}

        <p className="no996-restored__footnote">{RESTORED_SHARED_NOTE}</p>
        </>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}
