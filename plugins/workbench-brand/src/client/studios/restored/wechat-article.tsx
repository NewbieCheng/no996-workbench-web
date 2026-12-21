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
  type ReactNode,
} from 'react'
import type {
  StudioContext,
  StudioExecutionInput,
  StudioExecutionOutcome,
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
import sharedCss from './shared/restored.css'
import { studioBinding, submitStudioAction } from '../studio-action.ts'
import wechatCss from './wechat-article.css'

const WECHAT_STYLE = `${sharedCss}\n${wechatCss}`

type ExpressionStyle = 'dry_goods' | 'seeding' | 'story' | 'review'
type BriefLength = 'short' | 'standard' | 'long'
type VoiceTone = 'bestie' | 'professional' | 'humorous'
type WechatContentMode = 'article' | 'image_text'
type WechatLayoutView = 'web' | 'wechat'
type PreviewDevice = 'mobile' | 'pc'
type WechatThemeKey = 'green' | 'default' | 'red' | 'purple' | 'dark'
type ArticleTemplate = 'clean' | 'editorial' | 'warm'
type WorkMode = 'advanced' | 'wizard'
type HandoffState = 'idle' | 'sending' | 'done' | 'error'
type WechatTask = 'generate' | 'rewrite' | 'angles' | 'outline'

function wechatBinding(task: WechatTask) {
  try { return { ready: true, label: studioBinding(`wechat-article:${task}`) } }
  catch (error) { return { ready: false, label: error instanceof Error ? error.message : 'Skill 不可用' } }
}

interface WechatState {
  workMode: WorkMode
  mode: WechatContentMode
  layoutView: WechatLayoutView
  device: PreviewDevice
  themeKey: WechatThemeKey
  articleTemplate: ArticleTemplate
  topic: string
  audience: string
  goal: string
  expressionStyle: ExpressionStyle
  length: BriefLength
  imageCount: number
  voiceTone: VoiceTone
  creativeRequirements: string
  referenceText: string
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
  angleCandidates: string[]
  angleFingerprint: string
  outlineBlocks: string[]
  outlineFingerprint: string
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
  | 'palette'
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
  palette: (
    <>
      <path d="M10 3.2a6.8 6.8 0 1 0 0 13.6c1 0 1.5-.7 1.5-1.5 0-.9.6-1.5 1.5-1.5h1.3a2.5 2.5 0 0 0 2.5-2.5c0-4.4-3-8.1-6.8-8.1z" />
      <circle cx="7" cy="8" r=".8" fill="currentColor" stroke="none" />
      <circle cx="10" cy="6.2" r=".8" fill="currentColor" stroke="none" />
      <circle cx="13" cy="8" r=".8" fill="currentColor" stroke="none" />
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

const THEMES: readonly { readonly key: WechatThemeKey; readonly name: string; readonly color: string }[] = [
  { key: 'green', name: '清新绿', color: '#2e7d32' },
  { key: 'default', name: '商务蓝', color: '#1a73e8' },
  { key: 'red', name: '热情红', color: '#d32f2f' },
  { key: 'purple', name: '优雅紫', color: '#7b1fa2' },
  { key: 'dark', name: '极客黑', color: '#1e293b' },
]

const TEMPLATES: readonly { readonly value: ArticleTemplate; readonly label: string }[] = [
  { value: 'clean', label: '简约商务' },
  { value: 'editorial', label: '人文排版' },
  { value: 'warm', label: '亲切明快' },
]

const WECHAT_TITLE_MAX = 64

function pickRefId(refs: readonly StudioReference[] | undefined, candidate: unknown): string {
  return typeof candidate === 'string' && refs?.some((ref) => ref.id === candidate) ? candidate : ''
}

function pickTheme(candidate: unknown): WechatThemeKey {
  return typeof candidate === 'string' && THEMES.some((theme) => theme.key === candidate)
    ? (candidate as WechatThemeKey)
    : 'green'
}

function pickTemplate(candidate: unknown): ArticleTemplate {
  return typeof candidate === 'string' && TEMPLATES.some((template) => template.value === candidate)
    ? (candidate as ArticleTemplate)
    : 'clean'
}

function createInitialWechatState(context?: StudioContext): WechatState {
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
    mode: 'article',
    layoutView: 'wechat',
    device: 'pc',
    themeKey: pickTheme(params.themeKey),
    articleTemplate: pickTemplate(params.articleTemplate),
    topic: typeof prefill?.topic === 'string' ? prefill.topic : '',
    audience: '',
    goal: typeof prefill?.goal === 'string' ? prefill.goal : '',
    expressionStyle: 'seeding',
    length: 'standard',
    imageCount: 3,
    voiceTone: 'bestie',
    creativeRequirements: '',
    referenceText: '',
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
    angleCandidates: [],
    angleFingerprint: '',
    outlineBlocks: [],
    outlineFingerprint: '',
  }
}

function refLabel(refs: readonly StudioReference[] | undefined, id: string): string {
  if (!id) return ''
  return refs?.find((ref) => ref.id === id)?.label ?? id
}

function buildWechatDraftText(state: WechatState, context?: StudioContext): string {
  const expression = EXPRESSION_OPTIONS.find((option) => option.value === state.expressionStyle)?.label ?? state.expressionStyle
  const length = LENGTH_OPTIONS.find((option) => option.value === state.length)?.label ?? state.length
  const voice = VOICE_OPTIONS.find((option) => option.value === state.voiceTone)?.label ?? state.voiceTone
  const theme = THEMES.find((item) => item.key === state.themeKey)?.name ?? state.themeKey
  const template = TEMPLATES.find((item) => item.value === state.articleTemplate)?.label ?? state.articleTemplate
  const product = refLabel(context?.products, state.productRefId) || state.productText.trim()
  const persona = refLabel(context?.personas, state.personaRefId) || state.personaText.trim()
  const materials = state.materialRefIds.map((id) => refLabel(context?.materials, id)).filter(Boolean)
  const lines = [
    '【公众号工坊 · 草稿】',
    `内容模式：${state.mode === 'article' ? '长文章' : '贴图模式'}`,
    `创作模式：${state.workMode === 'wizard' ? '爆款复刻' : '灵感创作'}`,
    `主题：${state.topic.trim() || '（未填写）'}`,
    `目标读者：${state.audience.trim() || '（未填写）'}`,
    `创作目标：${state.goal.trim() || '（未填写）'}`,
    `表达风格：${expression}`,
    `篇幅：${length}`,
    `语气风格：${voice}`,
    state.mode === 'image_text' ? `配图数量：${state.imageCount} 张（仅占位，未生成图片）` : '',
    `排版：${state.layoutView === 'web' ? 'Web 排版' : '公众号排版'}；设备：${state.device === 'mobile' ? '手机' : 'PC'}；主题色：${theme}；模板：${template}`,
    `引用产品：${product || '未引用'}`,
    `引用人设：${persona || '未引用'}`,
    `参考素材：${materials.length > 0 ? materials.join('、') : state.materialText.trim() || '未引用'}`,
    `合规自检：${state.hardCheck ? '开启' : '关闭'}；自动话题标签：${state.autoTags ? '开启' : '关闭'}`,
    state.creativeRequirements.trim() ? `补充要求：${state.creativeRequirements.trim()}` : '',
    state.referenceText.trim() ? `参考素材正文：\n${state.referenceText.trim()}` : '',
    state.extraParams.trim() ? `补充参数：${state.extraParams.trim()}` : '',
    '---',
    `标题：${state.title.trim() || '（未填写）'}`,
    `正文：\n${state.content.trim() || '（未填写）'}`,
  ].filter((line): line is string => Boolean(line))
  return lines.join('\n')
}

/* ------------------------------------------------------------------ */
/* Draft normalization, result parsing and history persistence          */
/* ------------------------------------------------------------------ */

function normalizeGeneratedList(raw: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLength))
    .filter(Boolean)
    .slice(0, maxItems)
}

function normalizeWechatState(raw: unknown, context?: StudioContext): WechatState {
  const base = createInitialWechatState(undefined)
  const value = raw && typeof raw === 'object' ? raw as Partial<WechatState> : {}
  const text = (candidate: unknown, max: number): string => (typeof candidate === 'string' ? candidate.slice(0, max) : '')
  const workMode: WorkMode = value.workMode === 'wizard' || value.workMode === 'advanced' ? value.workMode : base.workMode
  const mode: WechatContentMode = value.mode === 'article' || value.mode === 'image_text' ? value.mode : base.mode
  const layoutView: WechatLayoutView = value.layoutView === 'web' || value.layoutView === 'wechat' ? value.layoutView : base.layoutView
  const device: PreviewDevice = value.device === 'mobile' || value.device === 'pc' ? value.device : base.device
  const themeKey = pickTheme(value.themeKey)
  const articleTemplate = pickTemplate(value.articleTemplate)
  const expressionStyle: ExpressionStyle = value.expressionStyle === 'dry_goods'
    || value.expressionStyle === 'seeding'
    || value.expressionStyle === 'story'
    || value.expressionStyle === 'review'
    ? value.expressionStyle
    : base.expressionStyle
  const length: BriefLength = value.length === 'short' || value.length === 'standard' || value.length === 'long'
    ? value.length
    : base.length
  const voiceTone: VoiceTone = value.voiceTone === 'bestie' || value.voiceTone === 'professional' || value.voiceTone === 'humorous'
    ? value.voiceTone
    : base.voiceTone
  const rawImageCount = Number(value.imageCount)
  const imageCount = Number.isFinite(rawImageCount) ? Math.min(9, Math.max(1, Math.round(rawImageCount))) : base.imageCount
  const productRefId = pickRefId(context?.products, value.productRefId)
  const personaRefId = pickRefId(context?.personas, value.personaRefId)
  const rawMaterialIds = Array.isArray(value.materialRefIds) ? value.materialRefIds : []
  const materialRefIds = Array.from(new Set(
    rawMaterialIds.filter((id): id is string => typeof id === 'string' && Boolean(pickRefId(context?.materials, id))),
  )).slice(0, 50)
  return {
    workMode,
    mode,
    layoutView,
    device,
    themeKey,
    articleTemplate,
    topic: text(value.topic, 1000),
    audience: text(value.audience, 200),
    goal: text(value.goal, 120),
    expressionStyle,
    length,
    imageCount,
    voiceTone,
    creativeRequirements: text(value.creativeRequirements, 3000),
    referenceText: text(value.referenceText, 12000),
    autoTags: typeof value.autoTags === 'boolean' ? value.autoTags : base.autoTags,
    hardCheck: typeof value.hardCheck === 'boolean' ? value.hardCheck : base.hardCheck,
    authorized: typeof value.authorized === 'boolean' ? value.authorized : base.authorized,
    extraParams: text(value.extraParams, 300),
    productRefId,
    productText: text(value.productText, 200),
    personaRefId,
    personaText: text(value.personaText, 200),
    materialRefIds,
    materialText: text(value.materialText, 1000),
    title: text(value.title, WECHAT_TITLE_MAX),
    content: text(value.content, 50000),
    angleCandidates: normalizeGeneratedList(value.angleCandidates, 3, 800),
    angleFingerprint: text(value.angleFingerprint, 32),
    outlineBlocks: normalizeGeneratedList(value.outlineBlocks, 5, 1000),
    outlineFingerprint: text(value.outlineFingerprint, 32),
  }
}

function stableFingerprint(value: unknown): string {
  const text = JSON.stringify(value) ?? ''
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0).toString(16)
}

function wechatAngleFingerprint(data: WechatState): string {
  return stableFingerprint({
    topic: data.topic.trim(),
    title: data.title.trim(),
    content: data.content.trim(),
    audience: data.audience.trim(),
    goal: data.goal.trim(),
    workMode: data.workMode,
    contentMode: data.mode,
    articleTemplate: data.articleTemplate,
    expressionStyle: data.expressionStyle,
    length: data.length,
    voiceTone: data.voiceTone,
    creativeRequirements: data.creativeRequirements.trim(),
    referenceText: data.referenceText.trim(),
    extraParams: data.extraParams.trim(),
    productRefId: data.productRefId,
    productText: data.productText.trim(),
    personaRefId: data.personaRefId,
    personaText: data.personaText.trim(),
    materialRefIds: data.materialRefIds,
    materialText: data.materialText.trim(),
  })
}

function wechatOutlineFingerprint(data: WechatState): string {
  return stableFingerprint({
    topic: data.topic.trim(),
    title: data.title.trim(),
    content: data.content.trim(),
    workMode: data.workMode,
    contentMode: data.mode,
    articleTemplate: data.articleTemplate,
    audience: data.audience.trim(),
    goal: data.goal.trim(),
    expressionStyle: data.expressionStyle,
    length: data.length,
    imageCount: data.imageCount,
    voiceTone: data.voiceTone,
    creativeRequirements: data.creativeRequirements.trim(),
    referenceText: data.referenceText.trim(),
    productRefId: data.productRefId,
    productText: data.productText.trim(),
    personaRefId: data.personaRefId,
    personaText: data.personaText.trim(),
    materialRefIds: data.materialRefIds,
    materialText: data.materialText.trim(),
  })
}

function wechatDraftTitle(data: WechatState): string {
  return data.title.trim() || data.topic.trim() || '公众号文章草稿'
}

function wechatDraftSummary(data: WechatState): string {
  return `${data.mode === 'article' ? '长文章' : '贴图模式'} · ${data.content.trim().length} 字`
}

function wechatReferenceText(data: WechatState): string {
  const parts: string[] = []
  if (data.title.trim()) parts.push(data.title.trim())
  if (data.content.trim()) parts.push(data.content.trim())
  return parts.join('\n\n').trim()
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

function pendingOutcomeLabel(status: string | undefined): string {
  if (status === 'accepted') return '已受理'
  if (status === 'processing') return '处理中'
  if (status === 'input-required') return '需要你补充确认'
  return '等待官方返回'
}

function wechatAiSource(outcome: StudioExecutionOutcome): NonNullable<StudioHistoryEntry<WechatState>['source']> {
  return {
    kind: 'ai',
    ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
    ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
    ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
    ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
  }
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

interface WechatAnglePanelProps {
  candidates: string[]
  stale: boolean
  onEdit: (index: number, value: string) => void
  onAdd: () => void
  onRemove: (index: number) => void
  onAdopt: (index: number) => void
}

function WechatAnglePanel({ candidates, stale, onEdit, onAdd, onRemove, onAdopt }: WechatAnglePanelProps) {
  if (candidates.length === 0) return null
  return (
    <section
      className="ssc-field"
      aria-label="切入点候选"
      data-studio-field="angleCandidates"
      style={{ marginTop: 10, padding: 10, borderRadius: 10, border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12))', background: 'var(--dsw-alias-bg-l2, rgba(148, 163, 184, 0.06))' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="ssc-label" data-studio-count="angles">切入点候选（{candidates.length}/3）</span>
        {candidates.length < 3 ? (
          <button type="button" className="ssc-text-btn" onClick={onAdd}>
            添加候选
          </button>
        ) : null}
      </div>
      {stale ? (
        <p className="ssc-action-hint" role="status" data-stale="true">
          上游内容已变化，当前切入点候选可能已过期，可重新策划。
        </p>
      ) : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {candidates.map((candidate, index) => (
          <div key={index} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <textarea
              className="ssc-textarea"
              data-studio-field={`angle-candidate-${index + 1}`}
              rows={2}
              maxLength={800}
              value={candidate}
              aria-label={`切入点候选 ${index + 1}`}
              placeholder={`切入点候选 ${index + 1}`}
              onChange={(event) => onEdit(index, event.target.value)}
            />
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="ssc-btn ssc-btn--secondary ssc-btn--compact"
                data-studio-action="adopt-angle"
                disabled={!candidate.trim()}
                onClick={() => onAdopt(index)}
              >
                采用为文章主题
              </button>
              <button
                type="button"
                className="ssc-btn ssc-btn--secondary ssc-btn--compact"
                aria-label={`删除切入点候选 ${index + 1}`}
                onClick={() => onRemove(index)}
              >
                删除
              </button>
            </div>
          </div>
        ))}
      </div>
      <p className="ssc-hint">采用只填入文章主题（标题为空时一并填入标题），不会清空或改写正文。</p>
    </section>
  )
}

interface WechatOutlinePanelProps {
  blocks: string[]
  stale: boolean
  onEdit: (index: number, value: string) => void
  onAdd: () => void
  onRemove: (index: number) => void
}

function WechatOutlinePanel({ blocks, stale, onEdit, onAdd, onRemove }: WechatOutlinePanelProps) {
  if (blocks.length === 0) return null
  return (
    <section
      className="ssc-field"
      aria-label="配图文字大纲"
      data-studio-field="outlineBlocks"
      style={{ marginTop: 12, padding: 10, borderRadius: 10, border: '1px solid var(--dsw-alias-border-l1, rgba(15, 23, 42, 0.12))', background: 'var(--dsw-alias-bg-l2, rgba(148, 163, 184, 0.06))' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="ssc-label">配图文字大纲（仅文字，不生成图片）</span>
        <span className="ssc-counter" data-studio-count="outline">{blocks.length}/5</span>
      </div>
      <p className="ssc-hint">仅文字大纲，不生成图片：这里只保存可编辑的文字大纲，不生成、不上传图片；可直接修改，也可重新生成替换。</p>
      {stale ? (
        <p className="ssc-action-hint" role="status" data-stale="true">
          标题或正文已变化，当前配图文字大纲可能已过期，可重新生成替换。
        </p>
      ) : null}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
        {blocks.map((block, index) => (
          <div key={index} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <textarea
              className="ssc-textarea"
              data-studio-field={`outline-block-${index + 1}`}
              rows={2}
              maxLength={1000}
              value={block}
              aria-label={`配图文字大纲第 ${index + 1} 块`}
              placeholder={`画面/配图块 ${index + 1}（仅文字大纲）`}
              onChange={(event) => onEdit(index, event.target.value)}
            />
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <span className="ssc-hint">第 {index + 1} 块</span>
              <button
                type="button"
                className="ssc-text-btn"
                aria-label={`删除配图文字大纲第 ${index + 1} 块`}
                onClick={() => onRemove(index)}
              >
                删除该块
              </button>
            </div>
          </div>
        ))}
      </div>
      {blocks.length < 5 ? (
        <button type="button" className="ssc-text-btn" onClick={onAdd}>
          添加文字大纲块
        </button>
      ) : null}
    </section>
  )
}

export function RestoredWechatStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('wechat-article', injectStyle === false ? '' : WECHAT_STYLE)

  const uid = useId()
  const [state, setState] = useState<WechatState>(() => createInitialWechatState(context))
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [prepCollapsed, setPrepCollapsed] = useState(false)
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
      angleCandidates: state.angleCandidates.map((item, current) => current === index ? value.slice(0, 800) : item),
    })
  }

  const addAngleCandidate = (): void => {
    if (state.angleCandidates.length >= 3) return
    update({ angleCandidates: [...state.angleCandidates, ''] })
  }

  const removeAngleCandidate = (index: number): void => {
    update({ angleCandidates: state.angleCandidates.filter((_, current) => current !== index) })
  }

  const adoptAngleCandidate = (index: number): void => {
    const candidate = (state.angleCandidates[index] ?? '').trim()
    if (!candidate) return
    const patch: Partial<WechatState> = { topic: candidate.slice(0, 1000) }
    if (!state.title.trim()) patch.title = candidate.slice(0, WECHAT_TITLE_MAX)
    update(patch)
    notify(actions, '已把所选切入点填入文章主题；正文及其他已填内容保持原样。', 'info')
  }

  const editOutlineBlock = (index: number, value: string): void => {
    update({
      outlineBlocks: state.outlineBlocks.map((item, current) => current === index ? value.slice(0, 1000) : item),
    })
  }

  const addOutlineBlock = (): void => {
    if (state.outlineBlocks.length >= 5) return
    update({ outlineBlocks: [...state.outlineBlocks, ''] })
  }

  const removeOutlineBlock = (index: number): void => {
    update({ outlineBlocks: state.outlineBlocks.filter((_, current) => current !== index) })
  }

  const resetDraft = (): void => {
    if (runState === 'running') {
      notify(actions, '正在执行中，请先取消本次执行再清空草稿。', 'warning')
      return
    }
    applyNormalized(createInitialWechatState(context))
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
  const anglesStale = state.angleCandidates.length > 0 && state.angleFingerprint !== currentAngleFingerprint
  const outlineStale = state.outlineBlocks.length > 0 && state.outlineFingerprint !== currentOutlineFingerprint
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
    <RestoredRoot pageId="wechat-article" className="no996-restored--wechat">
      <RestoredHeader
        title="公众号工坊"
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
            {state.workMode !== 'wizard' && prepCollapsed ? (
              <RestoredTopbarButton className="ssc-btn ssc-btn--secondary ssc-btn--compact" onClick={() => setPrepCollapsed(false)}>
                <Glyph name="sparkles" size={12} />
                <span>展开创作准备</span>
              </RestoredTopbarButton>
            ) : null}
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

      <RestoredBody defaultWidth={1120} minWidth={720}>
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
        <p role="alert" className="ssc-action-hint" style={{ padding: '10px 20px' }}>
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
        <>
          {isArticle ? (
            <div className="no996-restored__toolbar">
                <div className="no996-restored__toolbarGroup">
                  <span className="no996-restored__toolbarLabel">排版</span>
                  <div className="social-studio-stage-view-switch" role="group" aria-label="预览排版">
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
                </div>
                {state.layoutView === 'wechat' ? (
                  <div className="no996-restored__toolbarGroup">
                    <span className="no996-restored__toolbarLabel">设备</span>
                    <div className="social-studio-stage-view-switch" role="group" aria-label="预览设备">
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
                  </div>
                ) : null}
                <div className="no996-restored__toolbarGroup">
                  <span className="no996-restored__toolbarLabel">
                    <Glyph name="palette" size={12} />
                    <span>主题色</span>
                  </span>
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
                </div>
            </div>
          ) : null}

          <div
            className={`social-studio social-studio--restored${prepCollapsed ? ' is-prep-collapsed' : ''}`}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
          >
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
                        placeholder="输入公众号文章主题或粘贴长文脚本，例如：AI 时代技能重塑、职场跃迁思考…"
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
                            placeholder="例如：建立信任、深度转化"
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
                            placeholder="例如：职场新人、管理者"
                            onChange={(event) => update({ audience: event.target.value })}
                          />
                        </div>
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
                      <WechatAnglePanel
                        candidates={state.angleCandidates}
                        stale={anglesStale}
                        onEdit={editAngleCandidate}
                        onAdd={addAngleCandidate}
                        onRemove={removeAngleCandidate}
                        onAdopt={adoptAngleCandidate}
                      />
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
                          <div className="ssc-subhead">微信排版与主题</div>
                          <div className="ssc-field">
                            <span className="ssc-label">
                              <Glyph name="palette" size={12} />
                              <span>微信排版主题色调</span>
                            </span>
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
                          </div>
                          <div className="ssc-field">
                            <label className="ssc-label" htmlFor={`${uid}-template`}>
                              排版样式模板
                            </label>
                            <RestoredSelect
                              id={`${uid}-template`}
                              variant="field"
                              value={state.articleTemplate}
                              options={TEMPLATES.map((template) => ({
                                value: template.value,
                                label: template.label,
                              }))}
                              onChange={(value) => update({ articleTemplate: value as ArticleTemplate })}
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
                              placeholder="例如：冷静克制的行业观察者"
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
                              placeholder="例如：访谈记录要点（仅本地上下文）"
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
                              placeholder="例如：多用案例、避免夸张标题"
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
                <span className="no996-preview-badge">{isArticle ? '长文章模式' : '贴图模式'}</span>
              </div>
              <div className="social-studio__rail-body">
                <div className="social-studio-editor-canvas social-studio-editor-canvas--restored">
                  <div className="editor-preview-wrap editor-preview-wrap-fixed">
                    <div className="social-studio-layout-preview">
                      <div className="social-studio-layout-preview__web no996-wechat-editor">
                        <label className="no996-sr-only" htmlFor={`${uid}-title`}>
                          文章标题
                        </label>
                        <input
                          id={`${uid}-title`}
                          type="text"
                          className="editor-title"
                          data-studio-field="title"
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
                        <WechatOutlinePanel
                          blocks={state.outlineBlocks}
                          stale={outlineStale}
                          onEdit={editOutlineBlock}
                          onAdd={addOutlineBlock}
                          onRemove={removeOutlineBlock}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section className="social-studio__rail social-studio__rail--preview" aria-label="公众号预览">
              <div className="social-studio__rail-head">
                <span className="social-studio__rail-head-title">文章预览</span>
                <span className="social-studio__rail-head-spacer" />
                <span className="no996-preview-badge">
                  {isArticle ? (state.layoutView === 'web' ? 'Web 排版' : state.device === 'mobile' ? '公众号 · 手机' : '公众号 · PC') : '贴图模式'}
                </span>
              </div>
              <div className="social-studio__rail-body">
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
                              <p className="no996-preview-empty">
                                正文会显示在这里。
                              </p>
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
        </>
      )}

        </>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}
