import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@no996/ui/button'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileText,
  History,
  Image as ImageIcon,
  ImagePlus,
  Info,
  LoaderCircle,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react'
import {
  POSTER_REMAKE_STEPS,
  demoProductList,
  posterCopies,
  posterCopyById,
  previewFooterNote,
} from '../../local/ui-reference/index.ts'
import type { UiPreviewNotice } from '../../local/ui-reference/index.ts'
import {
  REMAKE_COMPOSITION_OPTIONS,
  REMAKE_CONFIRM_OPTIONS,
  REMAKE_DETAIL_FIELDS,
  REMAKE_FIELD_LIMITS,
  REMAKE_HISTORY_PRESETS,
  REMAKE_REFERENCE_SAMPLES,
  REMAKE_SIZE_OPTIONS,
  REMAKE_SOURCE_OPTIONS,
  REMAKE_STRENGTH_OPTIONS,
  REMAKE_TITLE_POSITION_OPTIONS,
  allConfirmedRemake,
  buildExportSummary,
  buildRemakePrompt,
  canGenerateRemake,
  createInitialPosterRemakeState,
  fitRemakePreview,
  getDraftCompleteness,
  getGenerateBlockReason,
  getRemakeChecks,
  getRemakeSizeMeta,
  getSafeDemoImage,
  getSelectedProduct,
  getStepBlockReason,
  pointsToText,
  posterRemakeReducer,
  textToPoints,
} from './model.ts'
import type {
  PosterRemakeAction,
  PosterRemakeState,
  RemakeAnalysisState,
  RemakeDraftPoint,
  RemakeDraftState,
  RemakeExportFormat,
  RemakeGeneratedState,
  RemakeHistoryFilter,
  RemakeSavedWork,
} from './model.ts'
import './poster-remake.css'

export interface PosterRemakePageProps {
  /** 可选的统一预览提示回调（本地壳可传入 toast / 提示条）；不传时页面自身也会显示内联提示。 */
  onNotice?: (notice: UiPreviewNotice) => void
}

/* ------------------------------------------------------------------ */
/* 本地预览渲染辅助（纯 React，不使用任何 HTML 字符串 / innerHTML）         */
/* ------------------------------------------------------------------ */

const BREAKDOWN_DIMENSIONS: readonly {
  id: 'color' | 'layout' | 'text'
  label: string
  notesKey: 'colorNotes' | 'layoutNotes' | 'textNotes'
}[] = [
  { id: 'color', label: '色彩', notesKey: 'colorNotes' },
  { id: 'layout', label: '版式', notesKey: 'layoutNotes' },
  { id: 'text', label: '文本区域', notesKey: 'textNotes' },
]

function isDarkColor(hex: string): boolean {
  const clean = hex.replace('#', '')
  const full = clean.length === 3 ? clean.split('').map((char) => char + char).join('') : clean
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return true
  const value = Number.parseInt(full, 16)
  const red = (value >> 16) & 255
  const green = (value >> 8) & 255
  const blue = value & 255
  return red * 0.2126 + green * 0.7152 + blue * 0.0722 < 140
}

function hexWithAlpha(hex: string, alpha: string): string {
  const clean = hex.replace('#', '')
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return `#${clean.split('').map((char) => char + char).join('')}${alpha}`
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean}${alpha}`
  const fallback = Number.parseInt(alpha, 16) / 255
  return `rgba(245, 158, 11, ${fallback.toFixed(3)})`
}

function normalizeColorInput(hex: string): string {
  const clean = hex.replace('#', '')
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return `#${clean}`
  if (/^[0-9a-fA-F]{3}$/.test(clean)) return `#${clean.split('').map((char) => char + char).join('')}`
  return '#000000'
}

function useContainerWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T | null>(null)
  const [width, setWidth] = useState(fallback)
  useEffect(() => {
    const node = ref.current
    if (!node) return
    const update = () => {
      const next = node.clientWidth
      if (next > 0) setWidth(next)
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [fallback])
  return { ref, width }
}

interface PosterArtworkProps {
  draft: RemakeDraftState
  analysis: RemakeAnalysisState
  designW: number
  designH: number
}

/** 实时版式预览：把原页 renderRemakeFragment 的构图、标题位置与取色翻译成受控 React 渲染。 */
function PosterArtwork({ draft, analysis, designW, designH }: PosterArtworkProps) {
  const compact = designH <= 1100
  const tall = designH >= 1800
  const scale = compact ? 0.72 : tall ? 1.04 : 1
  const scaled = (value: number) => Math.round(value * scale)
  const pad = compact ? 64 : 82
  const dark = isDarkColor(analysis.bg)
  const soft = dark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)'
  const onAccent = dark ? '#1f1712' : '#ffffff'
  const muted = dark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(28, 25, 23, 0.7)'
  const accent = analysis.accent
  const lines = draft.headline.split('\n')
  const longest = Math.max(...lines.map((line) => line.length), 1)
  const titleSize = scaled(longest > 14 ? 72 : longest > 9 ? 82 : 92)
  const subSize = scaled(34)
  const pointTitleSize = scaled(34)
  const pointDescSize = scaled(26)
  const points = draft.points.slice(0, 5)
  const centered = analysis.composition === 'center' || analysis.composition === 'split'
  const split = analysis.composition === 'split'
  const titleAtTop = analysis.titlePosition === 'top'

  const titleBlock = (
    <div style={{ width: '100%', textAlign: centered ? 'center' : 'left' }}>
      <div style={{ display: 'inline-flex', alignItems: 'center', gap: scaled(12), marginBottom: scaled(26) }}>
        <span style={{ display: 'inline-block', width: scaled(44), height: Math.max(4, scaled(6)), borderRadius: 999, background: accent }} />
        <span style={{ fontSize: scaled(24), fontWeight: 800, letterSpacing: 3, color: accent }}>{draft.badge || '海报复刻'}</span>
      </div>
      <div style={{ fontSize: titleSize, fontWeight: 900, lineHeight: 1.25, letterSpacing: -1, color: analysis.fg, wordBreak: 'keep-all' }}>
        {lines.map((line, index) => (
          <div key={index}>{line || '\u00A0'}</div>
        ))}
      </div>
      {draft.subline.trim() ? (
        <div
          style={{
            marginTop: scaled(24),
            fontSize: subSize,
            lineHeight: 1.62,
            color: muted,
            maxWidth: centered ? '86%' : '88%',
            marginLeft: centered ? 'auto' : 0,
            marginRight: centered ? 'auto' : 0,
          }}
        >
          {draft.subline}
        </div>
      ) : null}
    </div>
  )

  const pointsBlock = points.length > 0 ? (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: scaled(16) }}>
      {points.map((point, index) => (
        <div
          key={index}
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: scaled(18),
            padding: `${scaled(18)}px ${scaled(22)}px`,
            borderRadius: scaled(16),
            background: soft,
            borderLeft: `${Math.max(3, scaled(6))}px solid ${accent}`,
            textAlign: 'left',
          }}
        >
          <div style={{ fontSize: scaled(26), fontWeight: 900, color: accent, lineHeight: 1.35, flex: 'none' }}>
            {String(index + 1).padStart(2, '0')}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: pointTitleSize, fontWeight: 800, color: analysis.fg, lineHeight: 1.35 }}>{point.title || '未填写标题'}</div>
            {point.desc ? (
              <div style={{ marginTop: scaled(6), fontSize: pointDescSize, lineHeight: 1.5, color: muted }}>{point.desc}</div>
            ) : null}
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        padding: `${scaled(22)}px ${scaled(24)}px`,
        borderRadius: scaled(16),
        border: `2px dashed ${hexWithAlpha(accent, '66')}`,
        color: muted,
        fontSize: scaled(26),
        lineHeight: 1.5,
        textAlign: 'center',
      }}
    >
      在左侧填写卖点条后，这里会显示 01 / 02 / 03 卖点卡
    </div>
  )

  let content: ReactNode
  if (split) {
    content = (
      <>
        <div
          style={{
            flex: 1,
            width: '100%',
            display: 'flex',
            alignItems: titleAtTop ? 'flex-start' : 'flex-end',
            justifyContent: centered ? 'center' : 'flex-start',
          }}
        >
          {titleAtTop ? titleBlock : pointsBlock}
        </div>
        <div style={{ width: '100%', height: 2, background: hexWithAlpha(accent, '55'), margin: `${scaled(20)}px 0` }} />
        <div
          style={{
            flex: 1,
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: centered ? 'center' : 'flex-start',
          }}
        >
          {titleAtTop ? pointsBlock : titleBlock}
        </div>
      </>
    )
  } else if (titleAtTop) {
    content = (
      <>
        {titleBlock}
        <div style={{ marginTop: scaled(54), width: '100%' }}>{pointsBlock}</div>
      </>
    )
  } else {
    content = (
      <>
        {pointsBlock}
        <div style={{ marginTop: scaled(54), width: '100%' }}>{titleBlock}</div>
      </>
    )
  }

  return (
    <div
      style={{
        position: 'relative',
        width: designW,
        height: designH,
        boxSizing: 'border-box',
        overflow: 'hidden',
        background: analysis.bg,
        color: analysis.fg,
        fontFamily: "'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif",
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 85% 8%, ${hexWithAlpha(accent, '26')} 0%, transparent 46%), radial-gradient(circle at 8% 96%, ${hexWithAlpha(accent, '1f')} 0%, transparent 42%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: scaled(46),
          left: centered ? '50%' : pad,
          transform: centered ? 'translateX(-50%)' : undefined,
          fontSize: scaled(24),
          fontWeight: 800,
          letterSpacing: 2,
          color: muted,
          whiteSpace: 'nowrap',
        }}
      >
        {draft.productName}
      </div>
      <div
        style={{
          position: 'relative',
          height: designH,
          width: designW,
          boxSizing: 'border-box',
          padding: `${pad + scaled(54)}px ${pad}px ${pad + scaled(84)}px`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: centered ? 'center' : 'flex-start',
        }}
      >
        {content}
      </div>
      <div style={{ position: 'absolute', left: pad, right: pad, bottom: Math.round(pad * 0.72) }}>
        <div style={{ height: 2, background: hexWithAlpha(accent, '55'), marginBottom: scaled(18) }} />
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: scaled(20), textAlign: 'left' }}>
          <div style={{ minWidth: 0 }}>
            {draft.footnote ? <div style={{ fontSize: scaled(22), lineHeight: 1.55, color: muted }}>{draft.footnote}</div> : null}
            <div style={{ marginTop: scaled(8), fontSize: scaled(26), fontWeight: 800, color: accent }}>{draft.signature}</div>
          </div>
          <div style={{ flex: 'none', maxWidth: '46%', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: scaled(8) }}>
            {draft.callToAction ? (
              <div
                style={{
                  padding: `${scaled(10)}px ${scaled(22)}px`,
                  borderRadius: 999,
                  background: accent,
                  color: onAccent,
                  fontSize: scaled(24),
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '100%',
                }}
              >
                {draft.callToAction}
              </div>
            ) : null}
            <div
              style={{
                padding: `${scaled(6)}px ${scaled(16)}px`,
                borderRadius: 999,
                border: `2px solid ${hexWithAlpha(accent, '99')}`,
                color: accent,
                fontSize: scaled(20),
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '100%',
              }}
            >
              {draft.brand || draft.productName}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

interface PosterLayoutPreviewProps {
  draft: RemakeDraftState
  analysis: RemakeAnalysisState
  maxWidth?: number
  maxHeight?: number
  overlay?: ReactNode
}

function PosterLayoutPreview({ draft, analysis, maxWidth = 300, maxHeight = 440, overlay }: PosterLayoutPreviewProps) {
  const { ref, width } = useContainerWidth<HTMLDivElement>(maxWidth)
  const availableWidth = Math.min(maxWidth, width || maxWidth)
  const metrics = fitRemakePreview(draft.size, availableWidth, maxHeight)
  return (
    <div ref={ref} className="pr-poster-fit">
      <div
        className="pr-preview-frame pr-layout-frame"
        role="img"
        aria-label={`实时版式预览：${draft.productName} · ${draft.size} · ${analysis.composition}`}
        style={{ width: metrics.previewW, height: metrics.previewH }}
      >
        <div
          className="pr-preview-inner"
          style={{ width: metrics.designW, height: metrics.designH, transform: `scale(${metrics.scale})` }}
        >
          <PosterArtwork draft={draft} analysis={analysis} designW={metrics.designW} designH={metrics.designH} />
        </div>
        {overlay}
      </div>
    </div>
  )
}

interface PointsFieldProps {
  id: string
  points: RemakeDraftPoint[]
  onChange: (points: RemakeDraftPoint[]) => void
}

/** 卖点条 textarea：本地保留原始输入（如末尾的“｜”）直到失焦，避免输入过程被反向格式化吃掉。 */
function PointsField({ id, points, onChange }: PointsFieldProps) {
  const [text, setText] = useState(() => pointsToText(points))
  const lastCommitted = useRef(pointsToText(points))

  useEffect(() => {
    const incoming = pointsToText(points)
    if (incoming !== lastCommitted.current) {
      lastCommitted.current = incoming
      setText(incoming)
    }
  }, [points])

  return (
    <textarea
      id={id}
      className="pr-textarea"
      rows={4}
      value={text}
      placeholder={'标题｜说明（每行一条，最多 5 条）\n例如：本地部署｜资料留在自己电脑上'}
      onChange={(event) => {
        const value = event.target.value
        setText(value)
        const parsed = textToPoints(value)
        lastCommitted.current = pointsToText(parsed)
        onChange(parsed)
      }}
      onBlur={() => {
        const normalized = pointsToText(textToPoints(text))
        setText(normalized)
        lastCommitted.current = normalized
      }}
    />
  )
}

/* ------------------------------------------------------------------ */
/* 页面组件                                                             */
/* ------------------------------------------------------------------ */

export default function PosterRemakePage({ onNotice }: PosterRemakePageProps = {}) {
  const [state, setState] = useState<PosterRemakeState>(() => createInitialPosterRemakeState())
  const [detailOpen, setDetailOpen] = useState(false)
  const [promptOpen, setPromptOpen] = useState(false)
  const suppressParentNotice = useRef(false)
  const onNoticeRef = useRef(onNotice)
  onNoticeRef.current = onNotice

  const dispatch = (action: PosterRemakeAction, options?: { quiet?: boolean }) => {
    if (options?.quiet) suppressParentNotice.current = true
    setState((previous) => posterRemakeReducer(previous, action))
  }
  const updateQuiet = (action: PosterRemakeAction) => dispatch(action, { quiet: true })

  // 示例“拆解加载”：纯本地定时器切换状态，不读取图片像素、不调用 OCR。
  useEffect(() => {
    if (state.analysis.status !== 'loading') return
    const timer = window.setTimeout(() => dispatch({ type: 'analysis-resolved' }), 800)
    return () => window.clearTimeout(timer)
  }, [state.analysis.status, state.analysis.simulatedFailure, state.reference?.sampleId])

  // 示例“生成”：只切换到与画幅对应的预置样张，不调用 Codex / AI。
  useEffect(() => {
    if (!state.generating) return
    const timer = window.setTimeout(() => dispatch({ type: 'generate-resolved' }), 900)
    return () => window.clearTimeout(timer)
  }, [state.generating])

  // 弹层 Escape 关闭（不拦截页面内其它键盘行为）。
  useEffect(() => {
    if (!state.dialog) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') dispatch({ type: 'close-dialog' })
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [state.dialog])

  // 把离散的业务动作提示转交给可选的 onNotice；连续输入保持安静，避免刷屏。
  useEffect(() => {
    if (!state.notice) return
    if (suppressParentNotice.current) {
      suppressParentNotice.current = false
      return
    }
    onNoticeRef.current?.(state.notice)
  }, [state.notice])

  const product = getSelectedProduct(state)
  const draft = state.draft
  const analysis = state.analysis
  const checks = getRemakeChecks(state)
  const hasFail = checks.some((item) => item.level === 'fail')
  const hasWarn = checks.some((item) => item.level === 'warn')
  const confirmed = allConfirmedRemake(state.confirmations)
  const canGenerate = canGenerateRemake(state)
  const blockReason = getGenerateBlockReason(state)
  const completeness = getDraftCompleteness(draft)
  const sizeMeta = getRemakeSizeMeta(draft?.size ?? '3:4')
  const activeStepIndex = POSTER_REMAKE_STEPS.findIndex((item) => item.id === state.step)
  const prompt = draft && analysis.status === 'ready' ? buildRemakePrompt(draft, analysis) : ''
  const generatedImage = state.generated ? getSafeDemoImage(state.generated.imageId) : null
  const referenceImage = state.reference ? getSafeDemoImage(state.reference.imageId) : null
  const liveMetrics = fitRemakePreview(draft?.size ?? '3:4', 300, 440)
  const detailPending = analysis.status === 'ready' && REMAKE_DETAIL_FIELDS.some(({ key }) => analysis[key].includes('待核对'))
  const selectedBreakdown = analysis.status === 'ready'
    ? analysis.items.find((item) => item.id === analysis.selectedItemId) ?? null
    : null

  const openReferencePicker = () => dispatch({ type: 'open-reference-picker' })
  const openHistory = (filter?: RemakeHistoryFilter) => dispatch({ type: 'open-history', filter })
  const selectSample = (sampleId: string, simulateFailure = false) =>
    dispatch({ type: 'choose-reference', sampleId, simulateFailure: simulateFailure || undefined })

  const generatingMask = state.generating ? (
    <div className="pr-generating-mask">
      <LoaderCircle size={22} className="pr-spin" aria-hidden="true" />
      <span>正在拼装预置示例样张…</span>
      <span className="pr-generating-sub">UI 预览 · 不调用 Codex / AI</span>
      <button type="button" className="pr-mask-btn" onClick={() => dispatch({ type: 'cancel-generate' })}>
        取消示例生成
      </button>
    </div>
  ) : null

  /* ------------------------------ 步骤 1 ------------------------------ */

  const referenceCard = (
    <section className="pr-card" aria-labelledby="pr-step-ref-title">
      <div className="pr-card-title" id="pr-step-ref-title">上传一张你觉得好的参考海报</div>
      <div className="pr-card-sub">只借鉴构图、配色、光影与版式逻辑，成图不会保留原品牌 Logo、原商品和原文案。</div>
      {state.reference ? (
        <div className="pr-ref-block">
          <div className="pr-ref-row">
            {referenceImage ? (
              <img className="pr-ref-thumb" src={referenceImage.src} alt={`${state.reference.name} 示例参考图`} width={state.reference.width} height={state.reference.height} />
            ) : (
              <div className="pr-ref-thumb pr-ref-missing">示例图不可用</div>
            )}
            <div className="pr-ref-meta">
              <div className="pr-ref-name-row">
                <span className="pr-ref-name">{state.reference.name}</span>
                <span className="pr-tag">本地示例 · 未上传</span>
              </div>
              <div className="pr-hint">
                尺寸 {state.reference.width} × {state.reference.height} px · 比例 {state.reference.size} · 风格 {state.reference.themeLabel}
              </div>
              {analysis.status === 'ready' ? (
                <>
                  <div className="pr-palette">
                    {analysis.palette.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`pr-swatch${analysis.accent.toLowerCase() === hex.toLowerCase() ? ' is-active' : ''}`}
                        style={{ background: hex }}
                        title={`点击设为强调色 ${hex}`}
                        aria-label={`设为强调色 ${hex}`}
                        onClick={() => dispatch({ type: 'select-swatch', value: hex })}
                      />
                    ))}
                    <span className="pr-hint">点色块可设为强调色</span>
                  </div>
                  <div className="pr-color-row">
                    <label className="pr-color-item">
                      背景
                      <input
                        type="color"
                        value={normalizeColorInput(analysis.bg)}
                        aria-label="背景色"
                        onChange={(event) => updateQuiet({ type: 'select-analysis-color', key: 'bg', value: event.target.value })}
                      />
                    </label>
                    <label className="pr-color-item">
                      文字
                      <input
                        type="color"
                        value={normalizeColorInput(analysis.fg)}
                        aria-label="文字色"
                        onChange={(event) => updateQuiet({ type: 'select-analysis-color', key: 'fg', value: event.target.value })}
                      />
                    </label>
                    <label className="pr-color-item">
                      强调
                      <input
                        type="color"
                        value={normalizeColorInput(analysis.accent)}
                        aria-label="强调色"
                        onChange={(event) => updateQuiet({ type: 'select-analysis-color', key: 'accent', value: event.target.value })}
                      />
                    </label>
                  </div>
                </>
              ) : null}
              {analysis.status === 'loading' ? (
                <div className="pr-inline-status">
                  <LoaderCircle size={14} className="pr-spin" aria-hidden="true" /> 正在识别比例与取色…（本地示例加载）
                </div>
              ) : null}
              {analysis.status === 'failed' ? (
                <div className="pr-inline-status pr-inline-status--warn">
                  <TriangleAlert size={14} aria-hidden="true" /> 拆解失败示例：可到「拆解要点」重试。
                </div>
              ) : null}
            </div>
          </div>
          <div className="pr-step-foot">
            <div className="pr-foot-left">
              <Button type="button" variant="outline" onClick={openReferencePicker}>
                <Upload size={14} aria-hidden="true" /> 换一张参考海报
              </Button>
              <button type="button" className="pr-link-btn" onClick={() => dispatch({ type: 'clear-reference' })}>
                <Trash2 size={13} aria-hidden="true" /> 清空参考海报
              </button>
            </div>
            <div className="pr-foot-right">
              <span className="pr-hint">比例 {analysis.status === 'ready' ? analysis.ratio : state.reference.size} 已识别，取色可微调</span>
              <Button
                type="button"
                onClick={() => dispatch({ type: 'go-step', step: 'breakdown' })}
                disabled={analysis.status === 'idle'}
              >
                下一步：核对拆解 <ChevronRight size={15} aria-hidden="true" />
              </Button>
            </div>
          </div>
          {analysis.status === 'ready' ? (
            <div className="pr-ref-foot-links">
              <button type="button" className="pr-link-btn" onClick={() => dispatch({ type: 'show-analysis-failure' })}>
                <TriangleAlert size={13} aria-hidden="true" /> 查看拆解失败示例
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <button type="button" className="pr-drop" onClick={openReferencePicker}>
            <ImageIcon size={26} aria-hidden="true" />
            <span>点这里上传一张你觉得好的参考海报（JPG / PNG）</span>
            <span className="pr-drop-sub">UI 预览：只会打开本地示例参考图选择器，不读取、不上传本机文件</span>
          </button>
          <div className="pr-step-foot">
            <span className="pr-hint">当前为未选择参考海报的空态；右侧预览保持空白，直到你选一张示例参考图。</span>
            <Button type="button" variant="outline" onClick={openReferencePicker}>
              <ImagePlus size={14} aria-hidden="true" /> 查看示例参考图
            </Button>
          </div>
        </>
      )}
    </section>
  )

  /* ------------------------------ 步骤 2 ------------------------------ */

  const breakdownLoadingCard = state.reference ? (
    <section className="pr-card" aria-labelledby="pr-step-breakdown-title">
      <div className="pr-card-title" id="pr-step-breakdown-title">正在拆解参考海报（示例）</div>
      <div className="pr-card-sub">本地示例加载：不会读取图片像素、调用 OCR 或发起任何请求。</div>
      <div className="pr-loading-block" role="status" aria-live="polite">
        <LoaderCircle size={24} className="pr-spin" aria-hidden="true" />
        <div>
          <div className="pr-loading-title">正在识别比例与取色…</div>
          <div className="pr-hint">
            参考：{state.reference.name}（{state.reference.width} × {state.reference.height} px · {state.reference.size}）
          </div>
        </div>
      </div>
      <div className="pr-step-foot">
        <Button type="button" variant="outline" onClick={openReferencePicker}>
          换一张参考海报
        </Button>
        <div className="pr-foot-right">
          <button type="button" className="pr-link-btn" onClick={() => dispatch({ type: 'analysis-failed' })}>
            <TriangleAlert size={13} aria-hidden="true" /> 查看加载失败示例
          </button>
          <Button type="button" variant="outline" onClick={() => dispatch({ type: 'clear-reference' })}>
            清空参考海报
          </Button>
        </div>
      </div>
    </section>
  ) : null

  const breakdownFailedCard = state.reference ? (
    <section className="pr-card" aria-labelledby="pr-step-breakdown-title">
      <div className="pr-card-title" id="pr-step-breakdown-title">参考海报拆解失败（示例）</div>
      <div className="pr-card-sub">这是一次 UI 预览的失败演示，没有真实请求或图片被读取。</div>
      <div className="pr-error-block" role="alert">
        <TriangleAlert size={20} aria-hidden="true" />
        <div>
          <div className="pr-loading-title">拆解未完成</div>
          <div className="pr-hint">{analysis.errorMessage}</div>
        </div>
      </div>
      <div className="pr-step-foot">
        <Button type="button" variant="outline" onClick={openReferencePicker}>
          换一张参考海报
        </Button>
        <div className="pr-foot-right">
          <button type="button" className="pr-link-btn" onClick={() => dispatch({ type: 'clear-reference' })}>
            清空参考海报
          </button>
          <Button type="button" onClick={() => dispatch({ type: 'retry-analysis' })}>
            <RefreshCw size={14} aria-hidden="true" /> 重试拆解示例
          </Button>
        </div>
      </div>
    </section>
  ) : null

  const breakdownReadyCard = state.reference && analysis.status === 'ready' ? (
    <section className="pr-card" aria-labelledby="pr-step-breakdown-title">
      <div className="pr-card-title" id="pr-step-breakdown-title">核对参考海报拆解</div>
      <div className="pr-card-sub">构图、比例与配色已按本地示例识别；改到和参考图一致即可，细节可先不管。</div>

      <div className="pr-analysis-summary">
        <div className="pr-summary-label">
          <Info size={14} aria-hidden="true" /> 拆解摘要
        </div>
        <p>{analysis.summary}</p>
        <div className="pr-hint">
          当前参考：{state.reference.name} · {state.reference.size} · {state.reference.themeLabel}。以下数据来自共享示例，可编辑部分只改当前页面状态。
        </div>
      </div>

      <div className="pr-palette pr-palette--block">
        {analysis.palette.map((hex) => (
          <button
            key={hex}
            type="button"
            className={`pr-swatch${analysis.accent.toLowerCase() === hex.toLowerCase() ? ' is-active' : ''}`}
            style={{ background: hex }}
            title={`点击设为强调色 ${hex}`}
            aria-label={`设为强调色 ${hex}`}
            onClick={() => dispatch({ type: 'select-swatch', value: hex })}
          />
        ))}
        <span className="pr-hint">点色块可设为强调色</span>
      </div>
      <div className="pr-color-row pr-color-row--block">
        <label className="pr-color-item">
          背景
          <input
            type="color"
            value={normalizeColorInput(analysis.bg)}
            aria-label="拆解背景色"
            onChange={(event) => updateQuiet({ type: 'select-analysis-color', key: 'bg', value: event.target.value })}
          />
        </label>
        <label className="pr-color-item">
          文字
          <input
            type="color"
            value={normalizeColorInput(analysis.fg)}
            aria-label="拆解文字色"
            onChange={(event) => updateQuiet({ type: 'select-analysis-color', key: 'fg', value: event.target.value })}
          />
        </label>
        <label className="pr-color-item">
          强调
          <input
            type="color"
            value={normalizeColorInput(analysis.accent)}
            aria-label="拆解强调色"
            onChange={(event) => updateQuiet({ type: 'select-analysis-color', key: 'accent', value: event.target.value })}
          />
        </label>
      </div>

      <div className="pr-breakdown-grid">
        {BREAKDOWN_DIMENSIONS.map((dimension) => (
          <div key={dimension.id} className="pr-bgroup">
            <div className="pr-bgroup-title">{dimension.label}</div>
            <ul className="pr-note-list">
              {analysis[dimension.notesKey].map((note, index) => (
                <li key={index}>{note}</li>
              ))}
            </ul>
            <div className="pr-bitems">
              {analysis.items
                .filter((item) => item.dimension === dimension.id)
                .map((item) => {
                  const selected = analysis.selectedItemId === item.id
                  return (
                    <div key={item.id} className={`pr-bitem${selected ? ' is-selected' : ''}`}>
                      <button
                        type="button"
                        className="pr-bitem-head"
                        aria-pressed={selected}
                        onClick={() => dispatch({ type: 'select-breakdown-item', itemId: item.id })}
                      >
                        <span className="pr-bitem-label">{item.label}</span>
                        <span
                          className={`pr-bitem-tag${analysis.lastEditedItemId === item.id ? ' is-edited' : ''}${item.editable ? '' : ' is-locked'}`}
                        >
                          {item.editable ? (analysis.lastEditedItemId === item.id ? '已手改' : '可编辑') : '自动识别'}
                        </span>
                      </button>
                      {selected && item.editable ? (
                        <textarea
                          className="pr-textarea pr-bitem-input"
                          rows={2}
                          aria-label={`编辑拆解点 ${item.label}`}
                          maxLength={REMAKE_FIELD_LIMITS.breakdownValue}
                          value={item.value}
                          onChange={(event) => updateQuiet({ type: 'update-breakdown-item', itemId: item.id, value: event.target.value })}
                        />
                      ) : (
                        <p className="pr-bitem-value">{item.value}</p>
                      )}
                      {selected ? (
                        <p className="pr-hint pr-bitem-note">
                          {item.note}
                          {item.editable ? '' : '（自动识别示例，不可编辑）'}
                        </p>
                      ) : null}
                    </div>
                  )
                })}
            </div>
          </div>
        ))}
      </div>
      {selectedBreakdown ? (
        <div className="pr-selected-note">
          已选拆解要点：<strong>{selectedBreakdown.label}</strong>
          {selectedBreakdown.editable ? '（可在上方直接修改）' : '（自动识别，只读）'}
        </div>
      ) : (
        <div className="pr-hint pr-hint--spaced">点任意拆解点查看说明；可编辑项会展开输入框，非可编辑项保持只读。</div>
      )}

      <div className="pr-form pr-form--section">
        <div className="pr-row">
          <span className="pr-field-label">复刻强度</span>
          <div className="pr-chips">
            {REMAKE_STRENGTH_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`pr-chip${analysis.strength === item.id ? ' is-active' : ''}`}
                title={item.hint}
                aria-pressed={analysis.strength === item.id}
                onClick={() => dispatch({ type: 'set-analysis-option', key: 'strength', value: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="pr-row">
          <span className="pr-field-label">构图</span>
          <div className="pr-chips">
            {REMAKE_COMPOSITION_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`pr-chip${analysis.composition === item.id ? ' is-active' : ''}`}
                title={item.hint}
                aria-pressed={analysis.composition === item.id}
                onClick={() => dispatch({ type: 'set-analysis-option', key: 'composition', value: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="pr-row">
          <span className="pr-field-label">标题位置</span>
          <div className="pr-chips">
            {REMAKE_TITLE_POSITION_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`pr-chip${analysis.titlePosition === item.id ? ' is-active' : ''}`}
                title={item.hint}
                aria-pressed={analysis.titlePosition === item.id}
                onClick={() => dispatch({ type: 'set-analysis-option', key: 'titlePosition', value: item.id })}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        className="pr-details-toggle"
        onClick={() => setDetailOpen((value) => !value)}
        aria-expanded={detailOpen}
        aria-controls="pr-detail-grid"
      >
        <ChevronDown size={14} className={detailOpen ? 'is-open' : ''} aria-hidden="true" />
        更多细节（陈列、光影、字体等，可对照参考图补充）
      </button>
      {detailOpen ? (
        <div className="pr-analysis-grid" id="pr-detail-grid">
          {REMAKE_DETAIL_FIELDS.map(({ key, label }) => (
            <div key={key} className="pr-field">
              <label className="pr-field-label" htmlFor={`pr-detail-${key}`}>
                {label}
                {analysis[key].includes('待核对') ? <span className="pr-pending-tag">待核对</span> : null}
              </label>
              <textarea
                id={`pr-detail-${key}`}
                className="pr-textarea"
                rows={2}
                maxLength={REMAKE_FIELD_LIMITS.analysisDetail}
                value={analysis[key]}
                onChange={(event) => updateQuiet({ type: 'set-analysis-detail', key, value: event.target.value })}
              />
            </div>
          ))}
          {detailPending ? (
            <div className="pr-detail-actions">
              <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: 'autofill-analysis' })}>
                <Sparkles size={14} aria-hidden="true" /> 补全待核对项（示例）
              </Button>
              <span className="pr-hint">用示例描述替换所有「待核对」，也可以自己逐项改写。</span>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="pr-step-foot">
        <Button type="button" variant="outline" onClick={() => dispatch({ type: 'go-step', step: 'reference' })}>
          <ChevronLeft size={15} aria-hidden="true" /> 上一步
        </Button>
        <div className="pr-foot-right">
          {!draft ? <span className="pr-hint pr-hint--warn">请先在顶部选择一个产品（示例）</span> : null}
          <Button type="button" onClick={() => dispatch({ type: 'go-step', step: 'copy' })} disabled={!draft}>
            下一步：换成我的文案 <ChevronRight size={15} aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  ) : null

  const breakdownCard = !state.reference ? (
    <section className="pr-card">
      <div className="pr-card-title">拆解要点</div>
      <div className="pr-empty-inline">
        <p>还没有选择参考海报（示例），拆解区保持空态。</p>
        <div className="pr-hint">先选一张虚构示例参考图，就能看到色彩、版式与文本区域的示例拆解、加载与失败示例。</div>
        <div className="pr-inline-actions">
          <Button type="button" onClick={openReferencePicker}>
            <ImagePlus size={14} aria-hidden="true" /> 选择示例参考图
          </Button>
          <Button type="button" variant="outline" onClick={() => dispatch({ type: 'go-step', step: 'reference' })}>
            回到参考海报
          </Button>
        </div>
      </div>
    </section>
  ) : analysis.status === 'loading' ? (
    breakdownLoadingCard
  ) : analysis.status === 'failed' ? (
    breakdownFailedCard
  ) : analysis.status === 'ready' ? (
    breakdownReadyCard
  ) : null

  /* ------------------------------ 步骤 3 ------------------------------ */

  const copyReadyCard = draft && analysis.status === 'ready' ? (
    <section className="pr-card" aria-labelledby="pr-step-copy-title">
      <div className="pr-card-title" id="pr-step-copy-title">换成我的文案</div>
      <div className="pr-card-sub">从共享样例里选一条文案作为起点，再改成你想要的标题、卖点与行动语；修改只发生在当前页面。</div>
      {product?.status === 'missing-materials' ? (
        <div className="pr-warn-banner">
          <TriangleAlert size={15} aria-hidden="true" />
          <span>当前产品是「缺资料示例」：没有资料、卖点与实拍，文案为手动填写的演示内容；选择下方示例草稿也不代表该产品的事实。</span>
        </div>
      ) : null}

      <div className="pr-block-label">资料来源（展示标记，不会读取真实档案）</div>
      <div className="pr-source-grid" role="group" aria-label="资料来源">
        {REMAKE_SOURCE_OPTIONS.map((source) => (
          <button
            key={source.id}
            type="button"
            className={`pr-source${draft.sourceId === source.id ? ' is-active' : ''}`}
            aria-pressed={draft.sourceId === source.id}
            onClick={() => dispatch({ type: 'select-source', sourceId: source.id })}
          >
            <span className="pr-source-label">{source.label}</span>
            <span className="pr-source-desc">{source.description}</span>
          </button>
        ))}
      </div>

      <div className="pr-block-label pr-block-label--row">
        <span>从产品档案选一条作为起点</span>
        <span className="pr-tag">
          {draft.copyId === 'custom' ? '自定义文案' : `示例草稿：${posterCopyById[draft.copyId]?.label ?? draft.copyId}`}
        </span>
      </div>
      <div className="pr-picks">
        {posterCopies.map((copy) => (
          <button
            key={copy.id}
            type="button"
            className={`pr-pick${draft.copyId === copy.id ? ' is-active' : ''}`}
            title={copy.title.replace(/\n/g, ' / ')}
            aria-pressed={draft.copyId === copy.id}
            onClick={() => dispatch({ type: 'pick-copy', copyId: copy.id })}
          >
            {copy.label}
          </button>
        ))}
      </div>

      <div className="pr-form">
        <div className="pr-field">
          <label className="pr-field-label" htmlFor="pr-headline">
            主标题
            <span className="pr-counter">{draft.headline.length}/{REMAKE_FIELD_LIMITS.headline}</span>
          </label>
          <textarea
            id="pr-headline"
            className="pr-textarea"
            rows={2}
            maxLength={REMAKE_FIELD_LIMITS.headline}
            value={draft.headline}
            onChange={(event) => updateQuiet({ type: 'update-draft', patch: { headline: event.target.value } })}
          />
        </div>
        <div className="pr-field">
          <label className="pr-field-label" htmlFor="pr-subline">
            副标题
            <span className="pr-counter">{draft.subline.length}/{REMAKE_FIELD_LIMITS.subline}</span>
          </label>
          <textarea
            id="pr-subline"
            className="pr-textarea"
            rows={2}
            maxLength={REMAKE_FIELD_LIMITS.subline}
            value={draft.subline}
            onChange={(event) => updateQuiet({ type: 'update-draft', patch: { subline: event.target.value } })}
          />
        </div>
        <div className="pr-field">
          <label className="pr-field-label" htmlFor="pr-points">
            卖点条（每行一条，格式：标题｜说明；最多 5 条）
          </label>
          <PointsField
            id="pr-points"
            points={draft.points}
            onChange={(points) => updateQuiet({ type: 'update-draft', patch: { points } })}
          />
        </div>
        <div className="pr-form-grid-2">
          <div className="pr-field">
            <label className="pr-field-label" htmlFor="pr-badge">
              徽标
              <span className="pr-counter">{draft.badge.length}/{REMAKE_FIELD_LIMITS.badge}</span>
            </label>
            <input
              id="pr-badge"
              className="pr-input"
              maxLength={REMAKE_FIELD_LIMITS.badge}
              value={draft.badge}
              onChange={(event) => updateQuiet({ type: 'update-draft', patch: { badge: event.target.value } })}
            />
          </div>
          <div className="pr-field">
            <label className="pr-field-label" htmlFor="pr-signature">
              落款
              <span className="pr-counter">{draft.signature.length}/{REMAKE_FIELD_LIMITS.signature}</span>
            </label>
            <input
              id="pr-signature"
              className="pr-input"
              maxLength={REMAKE_FIELD_LIMITS.signature}
              value={draft.signature}
              onChange={(event) => updateQuiet({ type: 'update-draft', patch: { signature: event.target.value } })}
            />
          </div>
        </div>
        <div className="pr-field">
          <label className="pr-field-label" htmlFor="pr-cta">
            行动语
            <span className="pr-counter">{draft.callToAction.length}/{REMAKE_FIELD_LIMITS.callToAction}</span>
          </label>
          <input
            id="pr-cta"
            className="pr-input"
            maxLength={REMAKE_FIELD_LIMITS.callToAction}
            value={draft.callToAction}
            placeholder="例如：先从一条朋友圈开始"
            onChange={(event) => updateQuiet({ type: 'update-draft', patch: { callToAction: event.target.value } })}
          />
        </div>
        <div className="pr-field">
          <label className="pr-field-label" htmlFor="pr-footnote">
            脚注
            <span className="pr-counter">{draft.footnote.length}/{REMAKE_FIELD_LIMITS.footnote}</span>
          </label>
          <textarea
            id="pr-footnote"
            className="pr-textarea"
            rows={2}
            maxLength={REMAKE_FIELD_LIMITS.footnote}
            value={draft.footnote}
            onChange={(event) => updateQuiet({ type: 'update-draft', patch: { footnote: event.target.value } })}
          />
        </div>
        <div className="pr-row">
          <span className="pr-field-label">画面比例</span>
          <div className="pr-chips">
            {REMAKE_SIZE_OPTIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`pr-chip${draft.size === item.id ? ' is-active' : ''}`}
                title={item.description}
                aria-pressed={draft.size === item.id}
                onClick={() => dispatch({ type: 'update-draft', patch: { size: item.id } })}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="pr-hint">
          当前画幅：{getRemakeSizeMeta(draft.size).label}（{getRemakeSizeMeta(draft.size).width} × {getRemakeSizeMeta(draft.size).height} px 示例）。共享底座开放 3:4 / 9:16 / 1:1 三档。
        </div>
      </div>

      {!completeness.complete ? (
        <div className="pr-incomplete" role="status">
          <TriangleAlert size={14} aria-hidden="true" />
          <span>文案未填完：还差 {completeness.missing.join('、')}。可以继续在右侧看版式预览，但质检会拦截生成。</span>
        </div>
      ) : (
        <div className="pr-complete" role="status">
          <Check size={14} aria-hidden="true" />
          <span>文案已填完，右侧版式预览随内容实时更新。</span>
        </div>
      )}

      <div className="pr-advanced">
        <div className="pr-advanced-head">
          <span className="pr-advanced-title">高级：复制复刻提示词到外部工具（手动模式）</span>
          <div className="pr-advanced-actions">
            {promptOpen ? (
              <button type="button" className="pr-link-btn" onClick={() => setPromptOpen(false)}>
                收起提示词
              </button>
            ) : null}
            <button
              type="button"
              className="pr-copy"
              onClick={() => {
                setPromptOpen(true)
                dispatch({ type: 'copy-prompt-notice' })
              }}
            >
              <Copy size={13} aria-hidden="true" /> 复制提示词
            </button>
          </div>
        </div>
        {promptOpen ? (
          <>
            <pre className="pr-prompt">{prompt}</pre>
            <div className="pr-hint">
              UI 预览：提示词已展开在上方，可直接选中文本手动复制；不会写入剪贴板，也不会调用 Codex 或其他外部工具。
            </div>
          </>
        ) : null}
      </div>

      <div className="pr-step-foot">
        <Button type="button" variant="outline" onClick={() => dispatch({ type: 'go-step', step: 'breakdown' })}>
          <ChevronLeft size={15} aria-hidden="true" /> 上一步
        </Button>
        <Button type="button" onClick={() => dispatch({ type: 'go-step', step: 'quality-check' })}>
          下一步：质检确认 <ChevronRight size={15} aria-hidden="true" />
        </Button>
      </div>
    </section>
  ) : null

  let copyCard: ReactNode = null
  if (state.step === 'copy') {
    if (!draft) {
      copyCard = (
        <section className="pr-card">
          <div className="pr-card-title">换成我的文案</div>
          <div className="pr-empty-inline">
            <p>还没有选中产品，无法生成要替换的文案。</p>
            <div className="pr-hint">这是无产品空态示例；顶部选择「AI超级助理」即可继续，切换只影响本地预览。</div>
            <div className="pr-inline-actions">
              <Button type="button" onClick={() => dispatch({ type: 'select-product', productId: demoProductList[0]!.id })}>
                使用示例产品：AI超级助理
              </Button>
              <Button type="button" variant="outline" onClick={() => dispatch({ type: 'go-step', step: 'breakdown' })}>
                查看拆解要点
              </Button>
            </div>
          </div>
        </section>
      )
    } else if (analysis.status !== 'ready') {
      copyCard = (
        <section className="pr-card">
          <div className="pr-card-title">换成我的文案</div>
          <div className="pr-empty-inline">
            <p>还没有完成参考海报拆解，暂时不能进入文案步骤。</p>
            <div className="pr-inline-actions">
              <Button type="button" onClick={() => dispatch({ type: 'go-step', step: 'breakdown' })}>
                回到拆解要点
              </Button>
            </div>
          </div>
        </section>
      )
    } else {
      copyCard = copyReadyCard
    }
  }

  /* ------------------------------ 步骤 4 ------------------------------ */

  let qualityCard: ReactNode = null
  if (state.step === 'quality-check') {
    if (!draft || analysis.status !== 'ready') {
      qualityCard = (
        <section className="pr-card">
          <div className="pr-card-title">质检与版权确认</div>
          <div className="pr-empty-inline">
            <p>质检尚未就绪：需要先完成参考海报拆解，并选择产品与文案。</p>
            <div className="pr-inline-actions">
              {!state.reference ? (
                <Button type="button" onClick={openReferencePicker}>
                  选择示例参考图
                </Button>
              ) : null}
              {draft ? (
                <Button type="button" variant="outline" onClick={() => dispatch({ type: 'go-step', step: 'breakdown' })}>
                  回到拆解要点
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => dispatch({ type: 'select-product', productId: demoProductList[0]!.id })}
                >
                  使用示例产品
                </Button>
              )}
            </div>
          </div>
        </section>
      )
    } else {
      qualityCard = (
        <section className="pr-card" aria-labelledby="pr-step-quality-title">
          <div className="pr-card-title" id="pr-step-quality-title">质检与版权确认</div>
          <div className="pr-card-sub">
            按当前文案、拆解与产品资料计算的本地示例质检；带 ⚠ 的提示项可核对后继续，未通过项需先修改。
          </div>
          <div className="pr-check-summary">
            <span className="pr-check-count pr-check-count--pass">通过 {checks.filter((item) => item.level === 'pass').length}</span>
            <span className="pr-check-count pr-check-count--warn">提示 {checks.filter((item) => item.level === 'warn').length}</span>
            <span className="pr-check-count pr-check-count--fail">未通过 {checks.filter((item) => item.level === 'fail').length}</span>
          </div>
          <ul className="pr-checks">
            {checks.map((item) => (
              <li key={item.id} className={`pr-check is-${item.level}`}>
                {item.level === 'pass' ? <Check size={14} aria-hidden="true" /> : <TriangleAlert size={14} aria-hidden="true" />}
                <span className="pr-check-label">{item.label}</span>
                <span className="pr-check-detail">{item.detail}</span>
              </li>
            ))}
          </ul>
          <div className="pr-block-label">生成前三项确认（全部勾选且质检无未通过项才可生成）</div>
          <div className="pr-confirms">
            {REMAKE_CONFIRM_OPTIONS.map((option) => (
              <label key={option.key} className="pr-confirm">
                <input
                  type="checkbox"
                  checked={state.confirmations[option.key]}
                  onChange={(event) => dispatch({ type: 'toggle-confirm', key: option.key, checked: event.target.checked })}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <div className="pr-step-foot">
            <Button type="button" variant="outline" onClick={() => dispatch({ type: 'go-step', step: 'copy' })}>
              <ChevronLeft size={15} aria-hidden="true" /> 上一步
            </Button>
            <div className="pr-foot-right">
              <span className={`pr-hint${hasFail ? ' pr-hint--warn' : ''}`}>
                {hasFail ? '质检有未通过项，请先回到文案修改' : confirmed ? '已确认，可以生成' : '勾选上面三项后即可生成'}
              </span>
              <Button
                type="button"
                onClick={() => dispatch({ type: 'begin-generate' })}
                disabled={!canGenerate}
                title={blockReason ?? '切换到与当前画幅对应的预置示例样张（不调用 AI）'}
              >
                {state.generating ? <LoaderCircle size={15} className="pr-spin" aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
                {state.generating ? '示例生成中…' : '直接生成海报'}
              </Button>
            </div>
          </div>
        </section>
      )
    }
  }

  /* ------------------------------ 作品库 ------------------------------ */

  const worksCard = (
    <section className="pr-card pr-works-card" aria-label="作品库">
      <div className="pr-works-head">
        <div>
          <div className="pr-works-summary">作品库（{state.savedWorks.length}）</div>
          <div className="pr-hint">仅当前会话的示例作品，刷新即清除，不写入任何存储。</div>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => openHistory()}>
          <History size={14} aria-hidden="true" /> 复刻历史
        </Button>
      </div>
      {state.savedWorks.length > 0 ? (
        <div className="pr-works">
          {state.savedWorks.map((work) => (
            <div key={work.id} className="pr-work">
              <button type="button" className="pr-work-main" onClick={() => dispatch({ type: 'open-work', workId: work.id })}>
                <span className="pr-work-title">{work.title || '海报复刻'}</span>
                <span className="pr-hint">{work.meta}</span>
              </button>
              <button
                type="button"
                className="pr-icon-btn"
                title="移除示例作品"
                aria-label={`移除示例作品 ${work.title}`}
                onClick={() => dispatch({ type: 'delete-work', workId: work.id })}
              >
                <Trash2 size={14} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="pr-works-empty">
          <span className="pr-hint">
            还没有保存的示例作品。完成质检后可在右侧点「存为作品」，或打开「复刻历史」查看预置样张与空结果示例。
          </span>
        </div>
      )}
    </section>
  )

  /* ------------------------------ 右侧预览 ------------------------------ */

  let previewBody: ReactNode
  if (draft && analysis.status === 'ready') {
    const showAi = state.view === 'ai' && Boolean(state.generated) && Boolean(generatedImage)
    previewBody = (
      <>
        {showAi && state.generated && generatedImage ? (
          <div
            className="pr-preview-frame pr-ai-frame"
            style={{ width: liveMetrics.previewW, height: liveMetrics.previewH }}
          >
            <img
              className="pr-generated-img"
              src={generatedImage.src}
              alt={`预置示例样张：${state.generated.title}`}
              width={generatedImage.width}
              height={generatedImage.height}
            />
            {generatingMask}
          </div>
        ) : (
          <PosterLayoutPreview draft={draft} analysis={analysis} maxWidth={300} maxHeight={440} overlay={generatingMask} />
        )}

        <Button
          type="button"
          className="pr-generate-btn"
          onClick={() => dispatch({ type: 'begin-generate' })}
          disabled={!canGenerate}
          title={blockReason ?? '切换到预置示例样张（不调用 AI）'}
        >
          {state.generating ? <LoaderCircle size={16} className="pr-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
          {state.generating ? '示例生成中…' : state.generated ? '重新直接生成' : '直接生成海报'}
        </Button>
        <div
          className={`pr-hint pr-center${hasFail || !confirmed ? '' : hasWarn ? ' pr-hint--warn' : ''}`}
        >
          {state.generating
            ? '正在拼装预置示例样张…（仅本地界面演示）'
            : hasFail
              ? '第 4 步质检有未通过项，修改后再生成'
              : !confirmed
                ? '完成第 4 步三项确认后即可直接生成'
                : hasWarn
                  ? '质检有提示项，核对带 ⚠ 的条目后可直接生成'
                  : state.generated
                    ? '已切换到预置示例样张，可切回「版式预览」查看实时版式'
                    : 'UI 预览：点一下只会切换到预置示例样张，不调用 Codex / AI'}
        </div>

        <div className="pr-export-row">
          <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: 'open-export', format: 'png' })}>
            <ImageIcon size={14} aria-hidden="true" /> 导出 PNG
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: 'open-export', format: 'html' })}>
            <FileText size={14} aria-hidden="true" /> HTML
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: 'save-work' })}>
            <Save size={14} aria-hidden="true" /> 存为作品
          </Button>
          {state.generated ? (
            <button
              type="button"
              className="pr-download-link"
              title="查看生成图导出预览（不会下载文件）"
              onClick={() => dispatch({ type: 'open-export', format: 'png' })}
            >
              <Download size={14} aria-hidden="true" /> 生成图
            </button>
          ) : null}
        </div>

        {state.generated ? (
          <div className="pr-generated-meta">
            <div className="pr-generated-title">{state.generated.title}</div>
            <div className="pr-hint">
              预置样张 · {state.generated.templateLabel} · {state.generated.size} · {state.generated.versionLabel}
            </div>
            <div className="pr-hint">{state.generated.note}</div>
          </div>
        ) : null}
      </>
    )
  } else {
    previewBody = (
      <div className="pr-empty">
        {!state.reference ? (
          <>
            <ImageIcon size={26} aria-hidden="true" />
            <p>先在左侧上传一张参考海报</p>
            <span className="pr-hint">UI 预览：将打开本地示例参考图选择器，不会读取或上传本机文件。</span>
            <Button type="button" variant="outline" size="sm" onClick={openReferencePicker}>
              选择示例参考图
            </Button>
          </>
        ) : analysis.status === 'loading' ? (
          <>
            <LoaderCircle size={22} className="pr-spin" aria-hidden="true" />
            <p>正在拆解参考海报（示例）…</p>
          </>
        ) : analysis.status === 'failed' ? (
          <>
            <TriangleAlert size={22} aria-hidden="true" />
            <p>参考海报拆解失败，请重试示例拆解</p>
            <Button type="button" variant="outline" size="sm" onClick={() => dispatch({ type: 'retry-analysis' })}>
              重试拆解示例
            </Button>
          </>
        ) : !draft ? (
          <>
            <p>请在顶部选择一个示例产品</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => dispatch({ type: 'select-product', productId: demoProductList[0]!.id })}
            >
              使用示例产品：AI超级助理
            </Button>
          </>
        ) : (
          <p>完成示例拆解后即可查看版式预览</p>
        )}
      </div>
    )
  }

  const previewPanel = (
    <aside className="pr-preview-col">
      <div className="pr-card pr-preview-card">
        <div className="pr-preview-head">
          <div className="pr-card-title">复刻预览 · {sizeMeta.label}</div>
          {state.generated ? (
            <div className="pr-view-tabs" role="tablist" aria-label="版式与 AI 对照">
              <button
                type="button"
                role="tab"
                aria-selected={state.view === 'ai'}
                className={`pr-view-tab${state.view === 'ai' ? ' is-active' : ''}`}
                onClick={() => dispatch({ type: 'switch-view', view: 'ai' })}
              >
                生成结果
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={state.view === 'layout'}
                className={`pr-view-tab${state.view === 'layout' ? ' is-active' : ''}`}
                onClick={() => dispatch({ type: 'switch-view', view: 'layout' })}
              >
                版式预览
              </button>
            </div>
          ) : null}
        </div>
        {previewBody}
      </div>
    </aside>
  )

  /* ------------------------------ 主渲染 ------------------------------ */

  return (
    <div className="pr-page" id="poster-remake-page">
      <header className="pr-head">
        <div className="pr-head-copy">
          <div className="pr-title-row">
            <h1 className="pr-title">海报复刻</h1>
            <span className="pr-badge-ui">UI 预览</span>
          </div>
          <p className="pr-desc">上传参考海报 → 拆解构图与配色 → 换成你的文案 → 直接生成自己的海报</p>
        </div>
        <div className="pr-actions">
          <label className="pr-label" htmlFor="pr-product-select">
            产品
          </label>
          <select
            id="pr-product-select"
            className="pr-select"
            value={state.productId ?? ''}
            aria-label="选择产品"
            onChange={(event) => dispatch({ type: 'select-product', productId: event.target.value || null })}
          >
            <option value="">未选择（空态示例）</option>
            {demoProductList.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.status === 'missing-materials' ? '（缺资料示例）' : ''}
              </option>
            ))}
          </select>
          {product?.status === 'missing-materials' ? <span className="pr-tag pr-tag--warn">缺资料示例</span> : null}
          <button
            type="button"
            className="pr-ghost-btn"
            title="恢复默认示例状态（清空当前会话的示例作品与确认）"
            onClick={() => dispatch({ type: 'reset-all' })}
          >
            <RefreshCw size={13} aria-hidden="true" /> 重置示例
          </button>
        </div>
      </header>

      <div className={`pr-notice-bar${state.notice ? '' : ' is-idle'}`} role="status" aria-live="polite">
        <Info size={15} aria-hidden="true" />
        <span>
          {state.notice
            ? state.notice.text
            : '本地 UI 预览：选择示例参考图、拆解、改文案、勾选三项后可切换到预置样张；不会发起网络请求、写入存储、上传或生成真实文件。'}
        </span>
      </div>

      <div className="pr-layout">
        <div className="pr-stack">
          <ol className="pr-steps" aria-label="制作步骤">
            {POSTER_REMAKE_STEPS.map((item, index) => {
              const lockedReason = getStepBlockReason(state, item.id)
              const locked = lockedReason !== null
              const active = state.step === item.id
              const done = !active && (index < activeStepIndex || (item.id === 'reference' && Boolean(state.reference)))
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`pr-step${active ? ' is-active' : ''}${done ? ' is-done' : ''}`}
                    disabled={locked}
                    title={locked ? lockedReason ?? undefined : item.description}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => dispatch({ type: 'go-step', step: item.id })}
                  >
                    <span className="pr-step-num">{done ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
                    <span className="pr-step-label">{item.label}</span>
                  </button>
                </li>
              )
            })}
          </ol>

          {state.step === 'reference' ? referenceCard : null}
          {state.step === 'breakdown' ? breakdownCard : null}
          {state.step === 'copy' ? copyCard : null}
          {state.step === 'quality-check' ? qualityCard : null}

          {worksCard}
        </div>

        {previewPanel}
      </div>

      <p className="pr-page-note">{previewFooterNote()}</p>

      {state.dialog?.type === 'reference-picker' ? (
        <ReferencePickerDialog
          referenceSampleId={state.reference?.sampleId ?? null}
          onPick={(sampleId) => selectSample(sampleId)}
          onFailure={() => selectSample(REMAKE_REFERENCE_SAMPLES[0]!.id, true)}
          onClose={() => dispatch({ type: 'close-dialog' })}
        />
      ) : null}
      {state.dialog?.type === 'history' ? (
        <HistoryDialog
          filter={state.dialog.filter}
          savedWorks={state.savedWorks}
          onFilter={(filter) => dispatch({ type: 'set-history-filter', filter })}
          onOpenWork={(workId) => dispatch({ type: 'open-work', workId })}
          onDeleteWork={(workId) => dispatch({ type: 'delete-work', workId })}
          onClose={() => dispatch({ type: 'close-dialog' })}
        />
      ) : null}
      {state.dialog?.type === 'export' && draft && analysis.status === 'ready' ? (
        <ExportDialog
          draft={draft}
          analysis={analysis}
          generated={state.generated}
          format={state.dialog.format}
          onClose={() => dispatch({ type: 'close-dialog' })}
        />
      ) : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 弹层                                                                 */
/* ------------------------------------------------------------------ */

interface ReferencePickerDialogProps {
  referenceSampleId: string | null
  onPick: (sampleId: string) => void
  onFailure: () => void
  onClose: () => void
}

function ReferencePickerDialog({ referenceSampleId, onPick, onFailure, onClose }: ReferencePickerDialogProps) {
  return (
    <div
      className="pr-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="pr-modal pr-modal--wide" role="dialog" aria-modal="true" aria-labelledby="pr-reference-picker-title">
        <div className="pr-modal-head">
          <div>
            <h2 id="pr-reference-picker-title" className="pr-modal-title">选择示例参考海报</h2>
            <p className="pr-hint">
              上传入口不会读取本机文件，也不会调用 OCR 或 AI；下面都是共享样例里的虚构本地示例图，选择后只在当前页面做示例拆解。
            </p>
          </div>
          <button type="button" className="pr-icon-btn" aria-label="关闭选择参考海报弹层" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="pr-ref-grid">
          {REMAKE_REFERENCE_SAMPLES.map((sample) => {
            const image = getSafeDemoImage(sample.imageId)
            const active = referenceSampleId === sample.id
            return (
              <div key={sample.id} className={`pr-ref-choice${active ? ' is-active' : ''}`}>
                {image ? (
                  <img
                    className="pr-ref-choice-img"
                    src={image.src}
                    alt={`${sample.name} 示例缩略图`}
                    width={image.width}
                    height={image.height}
                    loading="lazy"
                  />
                ) : (
                  <div className="pr-ref-choice-img pr-ref-missing">示例图不可用</div>
                )}
                <div className="pr-ref-choice-body">
                  <div className="pr-ref-choice-name">{sample.name}</div>
                  <div className="pr-hint">
                    {sample.width} × {sample.height} px · {sample.size} · {sample.themeLabel}
                  </div>
                  <p className="pr-ref-choice-note">{sample.note}</p>
                  <div className="pr-ref-choice-actions">
                    <Button type="button" size="sm" onClick={() => onPick(sample.id)}>
                      使用此参考图
                    </Button>
                    {active ? <span className="pr-tag">当前</span> : null}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
        <div className="pr-modal-foot">
          <button type="button" className="pr-link-btn" onClick={onFailure}>
            <TriangleAlert size={13} aria-hidden="true" /> 体验：拆解加载失败示例
          </button>
          <Button type="button" variant="outline" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </div>
  )
}

interface HistoryDialogProps {
  filter: RemakeHistoryFilter
  savedWorks: RemakeSavedWork[]
  onFilter: (filter: RemakeHistoryFilter) => void
  onOpenWork: (workId: string) => void
  onDeleteWork: (workId: string) => void
  onClose: () => void
}

function HistoryDialog({ filter, savedWorks, onFilter, onOpenWork, onDeleteWork, onClose }: HistoryDialogProps) {
  const showPresets = filter !== 'saved'
  const showSaved = filter !== 'presets'
  const filters: readonly { id: RemakeHistoryFilter; label: string }[] = [
    { id: 'all', label: '全部' },
    { id: 'presets', label: '预置样张' },
    { id: 'saved', label: `本次保存（${savedWorks.length}）` },
  ]
  return (
    <div
      className="pr-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="pr-modal pr-modal--wide" role="dialog" aria-modal="true" aria-labelledby="pr-history-dialog-title">
        <div className="pr-modal-head">
          <div>
            <h2 id="pr-history-dialog-title" className="pr-modal-title">复刻历史（UI 预览）</h2>
            <p className="pr-hint">
              预置历史样张与本次会话保存的作品都只在本页展示；打开后不会调用模型、上传或写入真实存储。
            </p>
          </div>
          <button type="button" className="pr-icon-btn" aria-label="关闭复刻历史弹层" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="pr-history-tabs" role="tablist" aria-label="复刻历史筛选">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              className={`pr-history-tab${filter === item.id ? ' is-active' : ''}`}
              onClick={() => onFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="pr-history-body">
          {showPresets ? (
            <>
              <div className="pr-history-section-title">预置历史样张（{REMAKE_HISTORY_PRESETS.length}）</div>
              <div className="pr-history-list">
                {REMAKE_HISTORY_PRESETS.map((preset) => {
                  const image = getSafeDemoImage(preset.imageId)
                  return (
                    <div key={preset.id} className="pr-history-item">
                      {image ? (
                        <img className="pr-history-thumb" src={image.src} alt={`${preset.title} 示例缩略图`} loading="lazy" />
                      ) : (
                        <div className="pr-history-thumb pr-ref-missing">无图</div>
                      )}
                      <div className="pr-history-meta">
                        <div className="pr-history-title">{preset.title}</div>
                        <div className="pr-hint">
                          {preset.templateLabel} · {preset.kindLabel} · {preset.size} · {preset.versionLabel}
                        </div>
                      </div>
                      <Button type="button" size="sm" variant="outline" onClick={() => onOpenWork(preset.id)}>
                        打开样张
                      </Button>
                    </div>
                  )
                })}
              </div>
            </>
          ) : null}

          {showSaved ? (
            <>
              <div className="pr-history-section-title">本次会话保存（{savedWorks.length}）</div>
              {savedWorks.length > 0 ? (
                <div className="pr-history-list">
                  {savedWorks.map((work) => {
                    const image = work.generated
                      ? getSafeDemoImage(work.generated.imageId)
                      : work.reference
                        ? getSafeDemoImage(work.reference.imageId)
                        : null
                    return (
                      <div key={work.id} className="pr-history-item">
                        {image ? (
                          <img className="pr-history-thumb" src={image.src} alt={`${work.title} 示例缩略图`} loading="lazy" />
                        ) : (
                          <div className="pr-history-thumb pr-ref-missing">无图</div>
                        )}
                        <div className="pr-history-meta">
                          <div className="pr-history-title">{work.title}</div>
                          <div className="pr-hint">
                            {work.meta} · {work.savedAtLabel}
                          </div>
                        </div>
                        <div className="pr-history-actions">
                          <Button type="button" size="sm" variant="outline" onClick={() => onOpenWork(work.id)}>
                            打开
                          </Button>
                          <button
                            type="button"
                            className="pr-icon-btn"
                            title="移除示例作品"
                            aria-label={`移除示例作品 ${work.title}`}
                            onClick={() => onDeleteWork(work.id)}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="pr-history-empty">
                  <TriangleAlert size={18} aria-hidden="true" />
                  <div>
                    <div className="pr-loading-title">没有可展示的历史作品（空结果示例）</div>
                    <div className="pr-hint">
                      本次会话还没有保存作品：在右侧点「存为作品」后会出现在这里；这些作品只保存在当前页面状态里，刷新即清除。
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>

        <div className="pr-modal-foot">
          <span className="pr-hint">UI 预览 · 历史不写入任何存储</span>
          <Button type="button" variant="outline" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </div>
  )
}

interface ExportDialogProps {
  draft: RemakeDraftState
  analysis: RemakeAnalysisState
  generated: RemakeGeneratedState | null
  format: RemakeExportFormat
  onClose: () => void
}

function ExportDialog({ draft, analysis, generated, format, onClose }: ExportDialogProps) {
  const meta = getRemakeSizeMeta(draft.size)
  const summary = buildExportSummary(draft, analysis, generated)
  return (
    <div
      className="pr-modal-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="pr-modal" role="dialog" aria-modal="true" aria-labelledby="pr-export-dialog-title">
        <div className="pr-modal-head">
          <div>
            <h2 id="pr-export-dialog-title" className="pr-modal-title">
              {format === 'png' ? '导出 PNG · 预览演示' : '导出 HTML · 预览演示'}
            </h2>
            <p className="pr-hint">这是 UI 预览弹层：不会创建、保存或下载任何真实文件，也不会上传到网络。</p>
          </div>
          <button type="button" className="pr-icon-btn" aria-label="关闭导出预览弹层" onClick={onClose}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        {format === 'png' ? (
          <>
            <div className="pr-export-preview">
              <PosterLayoutPreview draft={draft} analysis={analysis} maxWidth={220} maxHeight={300} />
            </div>
            <dl className="pr-export-meta">
              <div>
                <dt>文件名（示例）</dt>
                <dd>{draft.productName}-海报复刻.png</dd>
              </div>
              <div>
                <dt>画幅</dt>
                <dd>
                  {draft.size} · {meta.width} × {meta.height} px
                </dd>
              </div>
              <div>
                <dt>当前结果</dt>
                <dd>
                  {generated
                    ? `预置示例样张：${generated.title}`
                    : '尚未生成示例结果，将按实时版式演示导出'}
                </dd>
              </div>
            </dl>
          </>
        ) : (
          <>
            <dl className="pr-export-meta">
              <div>
                <dt>文件名（示例）</dt>
                <dd>{draft.productName}-海报复刻.html</dd>
              </div>
              <div>
                <dt>说明</dt>
                <dd>下面只展示纯文本导出摘要，不会渲染为 HTML，也不会下载文件。</dd>
              </div>
            </dl>
            <pre className="pr-prompt pr-export-text">{summary}</pre>
          </>
        )}
        <div className="pr-modal-foot">
          <span className="pr-hint">UI 预览 · 真实导出未连接</span>
          <Button type="button" onClick={onClose}>
            关闭
          </Button>
        </div>
      </div>
    </div>
  )
}
