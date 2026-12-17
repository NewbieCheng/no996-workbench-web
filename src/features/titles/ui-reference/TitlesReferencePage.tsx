import { useEffect, useReducer, useState, type CSSProperties } from 'react'
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  History,
  LayoutTemplate,
  Loader2,
  Maximize2,
  Network,
  PanelTopClose,
  PanelTopOpen,
  RotateCcw,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  previewFooterNote,
  unavailableNotice,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'
import {
  PLATFORM_OPTIONS,
  SAMPLE_MATERIALS,
  TITLE_STAGES,
  TITLE_TEMPLATE_GROUPS,
  buildTitleMarkdown,
  createInitialTitlesState,
  findTitleExample,
  isPayloadStale,
  materialFilledCount,
  previewTitle,
  productContextFor,
  productContextOfState,
  recommendedCandidate,
  selectedTemplate,
  titleExamples,
  titlesReducer,
  toneLabel,
  visibleTemplates,
  type TitleGeneratePayload,
  type TitlesState,
} from './model.ts'
import './titles-reference.css'

export interface TitlesReferencePageProps {
  /** 可选的外部提示接收器：每次产生预览 / 未连接提示时回调。 */
  onNotice?: (notice: UiPreviewNotice) => void
  /** 仅供本地 SSR 验证注入起始纯状态；不传即使用确定初始样例。 */
  initialState?: TitlesState
}

const CHART = {
  width: 640,
  height: 380,
  left: 56,
  right: 28,
  top: 28,
  bottom: 48,
  xMin: 4,
  xMax: 12,
  yMin: 40,
  yMax: 100,
} as const

function scaleX(ctr: number): number {
  const clamped = Math.max(CHART.xMin, Math.min(CHART.xMax, ctr))
  return (
    CHART.left +
    ((clamped - CHART.xMin) / (CHART.xMax - CHART.xMin)) * (CHART.width - CHART.left - CHART.right)
  )
}

function scaleY(credibility: number): number {
  const clamped = Math.max(CHART.yMin, Math.min(CHART.yMax, credibility))
  return (
    CHART.top +
    (CHART.height - CHART.top - CHART.bottom) *
      (1 - (clamped - CHART.yMin) / (CHART.yMax - CHART.yMin))
  )
}

function trailPath(candidate: TitleGeneratePayload['candidates'][number]): string {
  if (candidate.rounds.length < 2) return ''
  const first = candidate.rounds[0]!
  const second = candidate.rounds[1]!
  const third = candidate.rounds[2] ?? second
  const p1 = { x: scaleX(first.ctr), y: scaleY(first.credibility) }
  const p2 = { x: scaleX(second.ctr), y: scaleY(second.credibility) }
  const p3 = { x: scaleX(third.ctr), y: scaleY(third.credibility) }
  return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q ${((p1.x + p2.x) / 2).toFixed(1)} ${p2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} T ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`
}

function EvolutionChart({
  candidates,
  selectedId,
  onSelect,
  large = false,
}: {
  candidates: TitleGeneratePayload['candidates']
  selectedId: number | null
  onSelect: (id: number) => void
  large?: boolean
}) {
  const paretoItems = candidates
    .filter((candidate) => candidate.isParetoOptimal)
    .slice()
    .sort((a, b) => a.ctr - b.ctr)
  const paretoPath =
    paretoItems.length >= 2
      ? paretoItems
          .map(
            (candidate, index) =>
              `${index === 0 ? 'M' : 'L'} ${scaleX(candidate.ctr).toFixed(1)} ${scaleY(candidate.credibility).toFixed(1)}`,
          )
          .join(' ')
      : ''
  const active =
    candidates.find((candidate) => candidate.id === selectedId) ??
    candidates.find((candidate) => candidate.isRecommended) ??
    candidates[0]

  return (
    <div className={`tref-chart${large ? ' tref-chart--large' : ''}`}>
      <div className="tref-chart-legend" aria-hidden="true">
        <span className="tref-legend"><i className="tref-legend-dot" />候选标题</span>
        <span className="tref-legend"><i className="tref-legend-dot is-pareto" />在最优曲线上</span>
        <span className="tref-legend"><i className="tref-legend-dot is-selected" />当前选中</span>
      </div>
      <div className="tref-chart-canvas">
        <svg
          viewBox={`0 0 ${CHART.width} ${CHART.height}`}
          role="img"
          aria-label="标题进化图：横轴预估点击率，纵轴可信度"
        >
          <rect
            className="tref-chart-better-zone"
            x={scaleX(8)}
            y={scaleY(CHART.yMax)}
            width={scaleX(CHART.xMax) - scaleX(8)}
            height={scaleY(CHART.yMin + 20) - scaleY(CHART.yMax)}
            rx="8"
          />
          <text className="tref-chart-zone-label" x={CHART.width - CHART.right - 8} y={CHART.top + 18} textAnchor="end">
            更好 ↗
          </text>
          {[40, 60, 80, 100].map((value) => (
            <g key={`y-${value}`}>
              <line
                className="tref-chart-grid"
                x1={CHART.left}
                x2={CHART.width - CHART.right}
                y1={scaleY(value)}
                y2={scaleY(value)}
              />
              <text
                className="tref-chart-tick"
                x={CHART.left - 8}
                y={scaleY(value) + 4}
                textAnchor="end"
              >
                {value}
              </text>
            </g>
          ))}
          {[4, 6, 8, 10, 12].map((value) => (
            <g key={`x-${value}`}>
              <line
                className="tref-chart-grid"
                x1={scaleX(value)}
                x2={scaleX(value)}
                y1={CHART.top}
                y2={CHART.height - CHART.bottom}
              />
              <text
                className="tref-chart-tick"
                x={scaleX(value)}
                y={CHART.height - CHART.bottom + 18}
                textAnchor="middle"
              >
                {value}%
              </text>
            </g>
          ))}
          <text className="tref-chart-axis" x={CHART.left} y={CHART.top - 12}>
            可信度，越往上越好
          </text>
          <text
            className="tref-chart-axis"
            x={CHART.width / 2}
            y={CHART.height - 12}
            textAnchor="middle"
          >
            预估点击率，越往右越好
          </text>
          {candidates.map((candidate) => {
            const path = trailPath(candidate)
            return path ? (
              <path
                className={`tref-chart-trail${selectedId === candidate.id ? ' is-focus' : ''}`}
                d={path}
                key={`trail-${candidate.id}`}
              />
            ) : null
          })}
          {paretoPath ? <path className="tref-chart-pareto" d={paretoPath} /> : null}
          {candidates.map((candidate) => {
            const cx = scaleX(candidate.ctr)
            const cy = scaleY(candidate.credibility)
            const focused = candidate.id === selectedId
            return (
              <g
                key={`point-${candidate.id}`}
                className={`tref-chart-point${candidate.isParetoOptimal ? ' is-pareto' : ''}${candidate.isRecommended ? ' is-recommended' : ''}${focused ? ' is-selected' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`候选 ${candidate.id}：${candidate.title}`}
                onClick={() => onSelect(candidate.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    onSelect(candidate.id)
                  }
                }}
              >
                {focused ? (
                  <circle
                    className="tref-chart-halo"
                    cx={cx}
                    cy={cy}
                    r={candidate.isRecommended ? 18 : 15}
                  />
                ) : null}
                <circle
                  className="tref-chart-dot"
                  cx={cx}
                  cy={cy}
                  r={candidate.isRecommended ? 10.5 : 8.5}
                />
                <text
                  className="tref-chart-point-label"
                  x={cx}
                  y={cy + 3.5}
                  textAnchor="middle"
                >
                  {candidate.id}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      {active ? (
        <div className="tref-chart-active">
          <span className="tref-chart-rank">{active.id}</span>
          <span className="tref-chart-active-title">{active.title}</span>
          <span className="tref-chart-active-meta">点击率 {active.ctr}%</span>
          <span className="tref-chart-active-meta">可信度 {active.credibility}</span>
          <span className="tref-chart-active-score">综合分 {active.score}</span>
          {active.isRecommended ? (
            <span className="tref-badge tref-badge--rec">推荐</span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/**
 * 多平台标题（U8）· 独立 UI 参考。
 *
 * 包含补丁 06 的 12 个标题模板、3 组示例、AI 超级助理背景与平台调整；
 * 生成、复制、下载、历史、流程画布全部是当前页面内的示例状态。
 *
 * 已覆盖的原页与补丁 06 状态清单（均为本地虚构示例）：
 * - 表单：平台 小红书 / 抖音 / 公众号 / 视频号；示例 企业老板 · AI超级助理、
 *   个人IP · AI写朋友圈、大健康创业者 · 短视频选题；语气：克制 / 抓人 / 犀利；
 *   创作素材（选填）、AI 助手背景（示例）、补充创作素材与约束要求；
 * - 标题模板：分组 全部 / 提问 / 避坑 / 实用 / 反差（T01–T12，如「从哪开始」「新手误区」
 *   「人群清单」「容易忽略」）；点击套用，保留上方素材 / 取消套用；
 * - 结果：精选候选标题 / 查看图表（标题进化图）、推荐、在最优曲线上、综合分、复制、
 *   已复制（预览）、查看进化轨迹（第 1 轮 · 初稿 / 二稿 / 终稿）、查看 Markdown、
 *   流程画布、重置全部、收起输入配置 / 展开输入配置；
 * - 历史：历史记录、卡片视图 / 列表视图、暂无标题创作历史、立即开始创作、
 *   清空示例历史、恢复示例历史、载入此方案；
 * - 失败：生成失败（示例）、重试示例生成、查看失败示例、硬校验未通过项、
 *   按新设置重新生成、停止示例生成；多阶段执行中（示例）。
 */
export default function TitlesReferencePage({ onNotice, initialState }: TitlesReferencePageProps = {}) {
  const [state, dispatch] = useReducer(
    titlesReducer,
    initialState,
    (seed: TitlesState | undefined) => seed ?? createInitialTitlesState(),
  )
  const [inputCollapsed, setInputCollapsed] = useState(false)
  const [platformMenuOpen, setPlatformMenuOpen] = useState(false)
  const [supplementOpen, setSupplementOpen] = useState(true)
  const [exportOpen, setExportOpen] = useState(false)

  const templates = visibleTemplates(state.topic, state.audience, state.templateGroup)
  const currentTemplate = selectedTemplate(state)
  const rawContext = productContextFor(state.topic, state.audience, true)
  const visibleContext = productContextOfState(state)
  const matchedExample = findTitleExample(state.topic, state.audience)
  const materialCount = materialFilledCount(state)
  const payload = state.payload
  const candidates = payload?.candidates ?? []
  const recommended = recommendedCandidate(payload)
  const stale = isPayloadStale(state)
  const toneText = toneLabel(state.toneIntensity)
  const hasBottomContent = Boolean(payload) || state.busy || Boolean(state.fatalError)
  const payloadMarkdown = payload ? buildTitleMarkdown(payload) : ''

  useEffect(() => {
    if (state.notice) onNotice?.(state.notice)
  }, [state.notice, onNotice])

  useEffect(() => {
    if (state.busy) return
    if (!hasBottomContent && inputCollapsed) setInputCollapsed(false)
  }, [hasBottomContent, inputCollapsed, state.busy])

  useEffect(() => {
    if (!state.busy) return
    const timer = setTimeout(() => {
      if (state.stageIndex < TITLE_STAGES.length - 1) {
        dispatch({ type: 'advance-stage' })
      } else {
        dispatch({ type: 'generate-complete' })
      }
    }, 420)
    return () => clearTimeout(timer)
  }, [state.busy, state.stageIndex])

  function handleGenerate() {
    setPlatformMenuOpen(false)
    setInputCollapsed(false)
    dispatch({ type: 'generate-start' })
  }

  function handleReset() {
    setPlatformMenuOpen(false)
    setExportOpen(false)
    setInputCollapsed(false)
    dispatch({ type: 'reset-form' })
  }

  function handleSelectTemplate(id?: string) {
    dispatch({ type: 'select-template', id })
  }

  function handleDemoFailure() {
    dispatch({ type: 'generate-fail' })
  }

  function handleCopyMarkdown() {
    dispatch({
      type: 'notify',
      notice: createPreviewNotice('复制 Markdown 预览', {
        target: '标题方案',
        effect: '未写入系统剪贴板，仅展示本地预览提示。',
      }),
    })
  }

  function handleDownloadMarkdown() {
    dispatch({
      type: 'notify',
      notice: unavailableNotice('下载 Markdown 文件', {
        target: '标题方案',
        actionId: 'export',
      }),
    })
  }

  function handleUnavailableAttachment() {
    dispatch({
      type: 'notify',
      notice: unavailableNotice('读取本地附件', {
        target: '创作素材',
        actionId: 'upload-material',
      }),
    })
  }

  const metricItems = [
    {
      label: '首选综合分',
      value: recommended ? String(recommended.score) : '—',
      hint: recommended ? '阈值 85' : '评审未返回分数',
    },
    {
      label: '预估点击率',
      value: recommended ? `${recommended.ctr}%` : '—',
      hint: '模型评审预估，非真实数据',
    },
    {
      label: '可信度',
      value: recommended ? String(recommended.credibility) : '—',
      hint: '0–100',
    },
    {
      label: '最优曲线',
      value: `${candidates.filter((candidate) => candidate.isParetoOptimal).length} 条`,
      hint: `共 ${candidates.length} 条候选`,
    },
    {
      label: '打磨轮次',
      value: payload ? `${payload.review.rounds.length}` : '—',
      hint: '评审与编辑来回打磨，够好就停',
    },
  ]

  return (
    <div className="tref-root">
      <header className="tref-header">
        <div className="tref-header-main">
          <div className="tref-title-row">
            <h1 className="tref-title">爆款标题</h1>
            <span className="tref-badge">{UI_REFERENCE_LABEL}</span>
            <span className="tref-badge tref-badge--soft">演示</span>
          </div>
          <p className="tref-desc">
            围绕主题与受众，探索不同标题角度。8 位 AI 专家经 8 个处理阶段依序执行；本页只展示虚构示例，不调用模型。
          </p>
          <details className="tref-flow">
            <summary>工作流说明 · {TITLE_STAGES.length} 个处理阶段</summary>
            <ol className="tref-flow-list">
              {TITLE_STAGES.map((stage) => (
                <li key={stage.id}>
                  <strong>{stage.roleName}</strong>
                  <span className="tref-flow-role">{stage.roleTag}</span>
                  <span className="tref-flow-principle">{stage.principle}</span>
                </li>
              ))}
            </ol>
          </details>
        </div>
        <div className="tref-toolbar">
          <div className="tref-page-tabs" role="tablist" aria-label="爆款标题页面视图">
            <button
              type="button"
              role="tab"
              aria-selected={state.pageView === 'work'}
              className={`tref-page-tab${state.pageView === 'work' ? ' is-active' : ''}`}
              onClick={() => dispatch({ type: 'set-page-view', view: 'work' })}
            >
              创作
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={state.pageView === 'history'}
              className={`tref-page-tab${state.pageView === 'history' ? ' is-active' : ''}`}
              onClick={() => dispatch({ type: 'set-page-view', view: 'history' })}
            >
              历史
              <span className="tref-count">{state.history.length}</span>
            </button>
          </div>
          {state.pageView === 'work' && hasBottomContent ? (
            <button
              type="button"
              className="tref-btn"
              onClick={() => setInputCollapsed((collapsed) => !collapsed)}
            >
              {inputCollapsed ? (
                <PanelTopOpen size={15} aria-hidden="true" />
              ) : (
                <PanelTopClose size={15} aria-hidden="true" />
              )}
              {inputCollapsed ? '展开输入配置' : '收起输入配置'}
            </button>
          ) : null}
          {state.pageView === 'history' ? (
            <div className="tref-layout-toggle" role="group" aria-label="历史视图切换">
              <button
                type="button"
                className={`tref-chip${state.historyLayout === 'cards' ? ' is-active' : ''}`}
                aria-pressed={state.historyLayout === 'cards'}
                onClick={() => dispatch({ type: 'set-history-layout', layout: 'cards' })}
              >
                卡片视图
              </button>
              <button
                type="button"
                className={`tref-chip${state.historyLayout === 'list' ? ' is-active' : ''}`}
                aria-pressed={state.historyLayout === 'list'}
                onClick={() => dispatch({ type: 'set-history-layout', layout: 'list' })}
              >
                列表视图
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {state.notice ? (
        <div className="tref-notice" data-preview-notice role="status" aria-live="polite">
          <Sparkles size={15} aria-hidden="true" />
          <span className="tref-notice-text">{state.notice.text}</span>
          <button
            type="button"
            className="tref-notice-close"
            aria-label="关闭预览提示"
            onClick={() => dispatch({ type: 'dismiss-notice' })}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {state.pageView === 'work' ? (
        <>
          {!inputCollapsed ? (
            <section className="tref-form" aria-label="标题创作表单">
              <div className="tref-sentence-block">
                <p className="tref-sentence" role="group" aria-label="创作意图">
                  <span className="tref-sentence-word">我想在</span>
                  <span className="tref-select">
                    <button
                      type="button"
                      className="tref-select-trigger"
                      aria-expanded={platformMenuOpen}
                      aria-haspopup="menu"
                      onClick={() => setPlatformMenuOpen((open) => !open)}
                    >
                      <span>{state.platform}</span>
                      <ChevronDown size={14} aria-hidden="true" />
                    </button>
                    {platformMenuOpen ? (
                      <span className="tref-dropdown" role="menu" aria-label="选择发布平台">
                        {PLATFORM_OPTIONS.map((platform) => (
                          <button
                            type="button"
                            role="menuitem"
                            key={platform}
                            className={`tref-dropdown-item${state.platform === platform ? ' is-active' : ''}`}
                            aria-pressed={state.platform === platform}
                            onClick={() => {
                              dispatch({ type: 'set-platform', value: platform })
                              setPlatformMenuOpen(false)
                            }}
                          >
                            {platform}
                          </button>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  <span className="tref-sentence-word">给</span>
                  <span className="tref-inline-wrap">
                    <span className="tref-inline-ghost" aria-hidden="true">
                      {state.audience || '受众群体'}
                    </span>
                    <textarea
                      id="tref-audience"
                      className="tref-inline-input"
                      rows={1}
                      value={state.audience}
                      placeholder="受众群体"
                      aria-label="受众群体"
                      disabled={state.busy}
                      onChange={(event) =>
                        dispatch({ type: 'set-audience', value: event.target.value })
                      }
                    />
                  </span>
                  <span className="tref-sentence-word">写一组</span>
                  <span className="tref-inline-wrap">
                    <span className="tref-inline-ghost" aria-hidden="true">
                      {state.topic || '核心主题'}
                    </span>
                    <textarea
                      id="tref-topic"
                      className="tref-inline-input"
                      rows={1}
                      value={state.topic}
                      placeholder="核心主题"
                      aria-label="核心主题"
                      disabled={state.busy}
                      onChange={(event) =>
                        dispatch({ type: 'set-topic', value: event.target.value })
                      }
                    />
                  </span>
                  <span className="tref-sentence-word">的标题。</span>
                </p>
                <button
                  type="button"
                  className="tref-reset-btn"
                  onClick={handleReset}
                  aria-label="重置"
                >
                  <RotateCcw size={15} aria-hidden="true" />
                </button>
              </div>

              <div className="tref-meta-row">
                <span className="tref-examples-label">试试：</span>
                {titleExamples.map((example) => (
                  <button
                    type="button"
                    key={example.topic}
                    className="tref-example-chip"
                    onClick={() => dispatch({ type: 'apply-example', topic: example.topic })}
                  >
                    {example.audience} · {example.topic}
                  </button>
                ))}
                <span className="tref-meta-sep" aria-hidden="true" />
                <span className="tref-tone-label">语气：</span>
                <input
                  className="tref-tone-range"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={state.toneIntensity}
                  style={{ '--tref-tone-fill': `${state.toneIntensity}%` } as CSSProperties}
                  aria-label="语气强度"
                  onChange={(event) =>
                    dispatch({ type: 'set-tone', value: Number(event.target.value) })
                  }
                />
                <span className="tref-tone-badge">{toneText}</span>
              </div>

              {state.error ? (
                <p className="tref-form-error" role="alert">
                  {state.error}
                </p>
              ) : null}

              <div className="tref-materials">
                <button
                  type="button"
                  className="tref-materials-toggle"
                  aria-expanded={supplementOpen}
                  onClick={() => setSupplementOpen((open) => !open)}
                >
                  <span>创作素材（选填）</span>
                  {materialCount > 0 ? <span className="tref-count">{materialCount}</span> : null}
                  <ChevronDown
                    size={15}
                    className={`tref-chevron${supplementOpen ? ' is-open' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {supplementOpen ? (
                  <div className="tref-materials-body">
                    {rawContext ? (
                      <div className="tref-context">
                        <div className="tref-context-head">
                          <strong>AI 助手背景（示例）</strong>
                          <span className="tref-hint">
                            来自产品定位的虚构样例 · AI超级助理
                            {matchedExample
                              ? ` · 匹配示例：${matchedExample.audience} · ${matchedExample.topic}`
                              : ''}
                          </span>
                        </div>
                        {state.productContextEnabled ? (
                          <p className="tref-context-text">{visibleContext}</p>
                        ) : (
                          <p className="tref-context-text tref-context-text--muted">
                            已移除 AI 助手背景（示例）。点击下方按钮可带回。
                          </p>
                        )}
                        <button
                          type="button"
                          className={`tref-chip${state.productContextEnabled ? ' is-active' : ''}`}
                          aria-pressed={state.productContextEnabled}
                          onClick={() => dispatch({ type: 'toggle-product-context' })}
                        >
                          {state.productContextEnabled ? '移除 AI 助手背景' : '带回 AI 助手背景'}
                        </button>
                      </div>
                    ) : (
                      <p className="tref-hint">
                        选择上方示例主题时，可带入「AI超级助理 · 内容创作」的示例背景。
                      </p>
                    )}
                    <div className="tref-sample-materials" role="group" aria-label="示例素材">
                      {SAMPLE_MATERIALS.map((sample) => {
                        const active = state.materialIds.includes(sample.id)
                        return (
                          <button
                            type="button"
                            key={sample.id}
                            className={`tref-material-chip${active ? ' is-active' : ''}`}
                            aria-pressed={active}
                            onClick={() => dispatch({ type: 'toggle-material', id: sample.id })}
                          >
                            <span>{sample.label}</span>
                            <small>{sample.note}</small>
                          </button>
                        )
                      })}
                    </div>
                    <textarea
                      id="tref-supplement"
                      className="tref-textarea"
                      rows={4}
                      value={state.supplement}
                      placeholder="粘贴大纲、卖点、参考文案或额外约束…"
                      aria-label="补充创作素材与约束要求"
                      disabled={state.busy}
                      onChange={(event) =>
                        dispatch({ type: 'set-supplement', value: event.target.value })
                      }
                    />
                    <div className="tref-material-actions">
                      <button type="button" className="tref-btn" onClick={handleUnavailableAttachment}>
                        添加本地附件（未连接）
                      </button>
                      <span className="tref-hint">
                        支持直接粘贴大段文章大纲、产品卖点或参考资料；本页不读取真实文件。
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="tref-submit">
                <p className="tref-submit-note">
                  UI 预览：提交只切换本地示例，不创建真实后台任务；{TITLE_STAGES.length} 位 AI 专家 ·{' '}
                  {TITLE_STAGES.length} 个处理阶段依序执行（示例）。
                </p>
                <div className="tref-submit-actions">
                  <button
                    type="button"
                    className="tref-btn tref-btn--ghost"
                    onClick={handleDemoFailure}
                    disabled={state.busy}
                  >
                    查看失败示例
                  </button>
                  <button
                    type="button"
                    className="tref-btn tref-btn--primary tref-btn--generate"
                    aria-busy={state.busy || undefined}
                    disabled={state.busy}
                    onClick={handleGenerate}
                  >
                    {state.busy ? (
                      <Loader2 size={16} className="tref-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles size={16} aria-hidden="true" />
                    )}
                    <span>{state.busy ? '多阶段执行中…' : '开始生成'}</span>
                  </button>
                </div>
              </div>
            </section>
          ) : null}

          {!inputCollapsed && !state.busy ? (
            <section className="tref-templates" aria-label="标题模板">
              <button
                type="button"
                className="tref-templates-head"
                aria-expanded={state.templatesOpen}
                onClick={() => dispatch({ type: 'toggle-templates' })}
              >
                <LayoutTemplate size={17} aria-hidden="true" />
                <strong>标题模板</strong>
                <span className="tref-templates-status">
                  {currentTemplate ? `已选 · ${currentTemplate.name}` : '点击套用，保留上方素材'}
                </span>
                <ChevronDown size={16} aria-hidden="true" />
              </button>
              {state.templatesOpen ? (
                <div className="tref-templates-body">
                  <div className="tref-template-filters" role="group" aria-label="模板分组">
                    {TITLE_TEMPLATE_GROUPS.map((group) => (
                      <button
                        type="button"
                        key={group}
                        className={`tref-chip${state.templateGroup === group ? ' is-active' : ''}`}
                        aria-pressed={state.templateGroup === group}
                        onClick={() => dispatch({ type: 'set-template-group', group })}
                      >
                        {group}
                      </button>
                    ))}
                    {currentTemplate ? (
                      <button
                        type="button"
                        className="tref-chip tref-chip--clear"
                        onClick={() => handleSelectTemplate()}
                      >
                        取消套用
                      </button>
                    ) : null}
                  </div>
                  <div className="tref-template-grid">
                    {templates.map((item) => {
                      const selected = state.templateId === item.id
                      return (
                        <button
                          type="button"
                          key={item.id}
                          className={`tref-template-card${selected ? ' is-active' : ''}`}
                          aria-pressed={selected}
                          onClick={() => handleSelectTemplate(selected ? undefined : item.id)}
                        >
                          <small className="tref-template-name">
                            {item.name}
                            {selected ? <Check size={15} aria-hidden="true" /> : null}
                          </small>
                          <span className="tref-template-preview">
                            {previewTitle(item.pattern, state.topic, state.audience)}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                  <p className="tref-hint">
                    句式改编自四海大脑 · 短视频 SOP（示例）。选中后，生成的一组标题中会有一条参考该句式。
                  </p>
                </div>
              ) : null}
            </section>
          ) : null}

          {state.busy ? (
            <section className="tref-run" role="status" aria-live="polite" aria-busy="true">
              <header className="tref-run-head">
                <div>
                  <h2 className="tref-run-title">
                    <Loader2 size={16} className="tref-spin" aria-hidden="true" />
                    爆款标题 · 多阶段执行中（示例）
                  </h2>
                  <p className="tref-run-chips">
                    {[
                      state.audience.trim() && state.topic.trim()
                        ? `${state.audience.trim()} · ${state.topic.trim()}`
                        : state.topic.trim() || state.audience.trim(),
                      `发在${state.platform}`,
                      `强度 ${toneText} ${state.toneIntensity}`,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
                <span className="tref-run-step">
                  第 {state.stageIndex + 1} / {TITLE_STAGES.length} 步 ·{' '}
                  {state.submittedLabel ?? '刚刚（示例）'}
                </span>
              </header>
              <div className="tref-progress-bar" aria-hidden="true">
                <span
                  className="tref-progress-fill"
                  style={{
                    width: `${Math.round(((state.stageIndex + 1) / TITLE_STAGES.length) * 100)}%`,
                  }}
                />
              </div>
              <ol className="tref-stage-list">
                {TITLE_STAGES.map((stage, index) => (
                  <li
                    key={stage.id}
                    className={`tref-stage${index < state.stageIndex ? ' is-done' : ''}${index === state.stageIndex ? ' is-current' : ''}`}
                  >
                    <span className="tref-stage-dot" aria-hidden="true">
                      {index < state.stageIndex ? <Check size={11} /> : index + 1}
                    </span>
                    <span className="tref-stage-body">
                      <span className="tref-stage-name">{stage.roleName}</span>
                      <span className="tref-stage-role">{stage.roleTag}</span>
                      <span className="tref-stage-detail">{stage.principle}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <div className="tref-run-actions">
                <button
                  type="button"
                  className="tref-btn"
                  onClick={() => dispatch({ type: 'cancel-generate' })}
                >
                  停止示例生成
                </button>
                <span className="tref-hint">展示步骤与示例进度，不显示提示词、不调用模型。</span>
              </div>
            </section>
          ) : null}

          {state.fatalError && !state.busy && !state.payload ? (
            <section className="tref-fail" role="alert">
              <div className="tref-fail-head">
                <AlertTriangle size={16} aria-hidden="true" />
                <h2>爆款标题 · 生成失败（示例）</h2>
              </div>
              <p className="tref-fail-text">{state.fatalError}</p>
              <p className="tref-hint">
                已保留输入：{state.audience.trim() || '（未填受众）'} ·{' '}
                {state.topic.trim() || '（未填主题）'} · 发在{state.platform}。可重试或查看历史中的失败记录。
              </p>
              <div className="tref-fail-actions">
                <button type="button" className="tref-btn tref-btn--primary" onClick={handleGenerate}>
                  <Sparkles size={14} aria-hidden="true" />
                  重试示例生成
                </button>
                <button
                  type="button"
                  className="tref-btn"
                  onClick={() => dispatch({ type: 'set-page-view', view: 'history' })}
                >
                  查看历史记录
                </button>
              </div>
            </section>
          ) : null}

          {payload && !state.busy ? (
            <section className="tref-result" aria-label="标题结果（示例）">
              {stale ? (
                <div className="tref-stale" role="status">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>
                    设置已更改，点「按新设置重新生成」按新设置更新示例，当前结果是旧设置的产物。
                  </span>
                  <button type="button" className="tref-btn" onClick={handleGenerate}>
                    按新设置重新生成
                  </button>
                </div>
              ) : null}

              {payload.hardCheck && !payload.hardCheck.pass ? (
                <div className="tref-flags">
                  <h3>硬校验未通过项</h3>
                  <ul>
                    {payload.hardCheck.hits.map((hit, index) => (
                      <li key={`${hit.label}-${index}`}>
                        {hit.segmentId ? `第 ${hit.segmentId} 条 · ` : ''}
                        <strong>{hit.label}</strong>：{hit.detail}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="tref-result-head">
                <div className="tref-result-tabs" role="tablist" aria-label="标题结果展示">
                  <button
                    type="button"
                    role="tab"
                    id="tref-result-tab-list"
                    aria-selected={state.resultView === 'list'}
                    aria-controls="tref-result-panel-list"
                    className={`tref-result-tab${state.resultView === 'list' ? ' is-active' : ''}`}
                    onClick={() => dispatch({ type: 'set-result-view', view: 'list' })}
                  >
                    精选候选标题
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tref-result-tab-chart"
                    aria-selected={state.resultView === 'chart'}
                    aria-controls="tref-result-panel-chart"
                    className={`tref-result-tab${state.resultView === 'chart' ? ' is-active' : ''}`}
                    onClick={() => dispatch({ type: 'set-result-view', view: 'chart' })}
                  >
                    查看图表
                  </button>
                </div>
                <div className="tref-result-actions">
                  <button type="button" className="tref-btn" onClick={() => setExportOpen(true)}>
                    <FileText size={14} aria-hidden="true" />
                    查看 Markdown
                  </button>
                  <button
                    type="button"
                    className="tref-btn"
                    onClick={() => dispatch({ type: 'set-canvas-open', open: true })}
                  >
                    <Network size={14} aria-hidden="true" />
                    流程画布
                  </button>
                  <button type="button" className="tref-btn" onClick={handleReset}>
                    重置全部
                  </button>
                </div>
              </div>

              {state.resultView === 'list' ? (
                <div
                  id="tref-result-panel-list"
                  role="tabpanel"
                  aria-labelledby="tref-result-tab-list"
                  className="tref-result-panel"
                >
                  <p className="tref-hint">
                    按综合分排序，最优曲线上的标题享有优先推荐（示例数据）。
                  </p>
                  <div className="tref-candidates">
                    {candidates.map((candidate) => {
                      const selected = state.selectedCandidateId === candidate.id
                      const expanded = state.expandedCandidateId === candidate.id
                      const copied = state.copiedCandidateId === candidate.id
                      const overLimit = candidate.charCount > candidate.maxCharCount
                      return (
                        <article
                          key={candidate.id}
                          className={`tref-candidate${selected ? ' is-selected' : ''}${candidate.isRecommended ? ' is-recommended' : ''}`}
                          aria-current={selected ? 'true' : undefined}
                          onClick={() => dispatch({ type: 'select-candidate', id: candidate.id })}
                        >
                          <div className="tref-candidate-main">
                            <span
                              className={`tref-rank${candidate.isRecommended ? ' is-recommended' : ''}`}
                            >
                              {candidate.rank}
                            </span>
                            <div className="tref-candidate-body">
                              <h3 className="tref-candidate-title">{candidate.title}</h3>
                              <div className="tref-candidate-tags">
                                {candidate.isRecommended ? (
                                  <span className="tref-badge tref-badge--rec">
                                    <Sparkles size={12} aria-hidden="true" />
                                    推荐
                                  </span>
                                ) : null}
                                {candidate.isParetoOptimal ? (
                                  <span className="tref-badge tref-badge--pareto">在最优曲线上</span>
                                ) : null}
                                <span className="tref-badge tref-badge--soft">
                                  {candidate.formulaName}
                                </span>
                                <span className="tref-badge tref-badge--soft">
                                  {candidate.sourceTag}
                                </span>
                              </div>
                              <div className="tref-candidate-metrics">
                                <span>
                                  点击率 <strong>{candidate.ctr}%</strong>
                                </span>
                                <span>
                                  可信度 <strong>{candidate.credibility}</strong>
                                </span>
                                <span className={overLimit ? 'is-over' : undefined}>
                                  {candidate.charCount}/{candidate.maxCharCount} 字
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="tref-candidate-side">
                            <div className="tref-score">
                              <strong>{candidate.score}</strong>
                              <small>综合分</small>
                            </div>
                            <div className="tref-candidate-actions">
                              <button
                                type="button"
                                className="tref-mini-btn"
                                aria-pressed={selected}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  dispatch({ type: 'select-candidate', id: candidate.id })
                                }}
                              >
                                {selected ? '已选中' : '选择'}
                              </button>
                              <button
                                type="button"
                                className="tref-mini-btn"
                                aria-label={`复制标题：${candidate.title}`}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  dispatch({ type: 'copy-candidate', id: candidate.id })
                                }}
                              >
                                {copied ? (
                                  <Check size={13} aria-hidden="true" />
                                ) : (
                                  <Copy size={13} aria-hidden="true" />
                                )}
                                {copied ? '已复制（预览）' : '复制'}
                              </button>
                              <button
                                type="button"
                                className="tref-mini-btn"
                                aria-expanded={expanded}
                                aria-label={expanded ? '收起进化轨迹' : '查看进化轨迹'}
                                onClick={(event) => {
                                  event.stopPropagation()
                                  dispatch({ type: 'toggle-expanded', id: candidate.id })
                                }}
                              >
                                {expanded ? (
                                  <ChevronUp size={13} aria-hidden="true" />
                                ) : (
                                  <ChevronDown size={13} aria-hidden="true" />
                                )}
                                查看进化轨迹
                              </button>
                            </div>
                          </div>
                          {expanded ? (
                            <div className="tref-rounds">
                              {candidate.rounds.map((round) => (
                                <div className="tref-round" key={round.round}>
                                  <div className="tref-round-head">
                                    <span className="tref-round-name">
                                      <TrendingUp size={13} aria-hidden="true" />第 {round.round} 轮 ·{' '}
                                      {round.round === 1
                                        ? '初稿'
                                        : round.round === 2
                                          ? '二稿'
                                          : '终稿'}
                                    </span>
                                    <span className="tref-round-metrics">
                                      点击率 {round.ctr}% · 可信度 {round.credibility} · 得分{' '}
                                      {round.score}
                                    </span>
                                  </div>
                                  <p className="tref-round-title">{round.title}</p>
                                  {round.issue ? (
                                    <p className="tref-round-issue">发现问题：{round.issue}</p>
                                  ) : null}
                                  {round.improvement ? (
                                    <p className="tref-round-improve">
                                      优化方向：{round.improvement}
                                    </p>
                                  ) : null}
                                </div>
                              ))}
                            </div>
                          ) : null}
                        </article>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div
                  id="tref-result-panel-chart"
                  role="tabpanel"
                  aria-labelledby="tref-result-tab-chart"
                  className="tref-result-panel"
                >
                  <div className="tref-chart-card">
                    <div className="tref-chart-head">
                      <div>
                        <h3 className="tref-chart-title">标题进化图</h3>
                        <p className="tref-hint">
                          每个圆点是一条标题。示例评审打磨几轮后，点会往右上角靠，越靠近越好。
                        </p>
                      </div>
                      <button
                        type="button"
                        className="tref-icon-btn"
                        aria-label="放大图表"
                        onClick={() => dispatch({ type: 'zoom-chart', open: true })}
                      >
                        <Maximize2 size={15} aria-hidden="true" />
                      </button>
                    </div>
                    <div className="tref-metrics">
                      {metricItems.map((metric) => (
                        <div className="tref-metric" key={metric.label}>
                          <span className="tref-metric-label">{metric.label}</span>
                          <strong className="tref-metric-value">{metric.value}</strong>
                          <span className="tref-metric-hint">{metric.hint}</span>
                        </div>
                      ))}
                    </div>
                    <EvolutionChart
                      candidates={candidates}
                      selectedId={state.selectedCandidateId}
                      onSelect={(id) => dispatch({ type: 'select-candidate', id })}
                    />
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {!payload && !state.busy && !state.fatalError ? (
            <div className="tref-lead">
              <Sparkles size={18} aria-hidden="true" />
              <div>
                <strong>填写上方表单并生成（示例）</strong>
                <p>
                  受众、主题、平台与补充素材可在同一表单内完成；提交后按 8
                  个处理阶段展示示例流程，并按 Pareto 准则筛选示例方案。
                </p>
              </div>
            </div>
          ) : null}
        </>
      ) : (
        <section className="tref-history" aria-label="标题创作历史">
          <header className="tref-history-head">
            <div>
              <h2 className="tref-history-title">历史记录</h2>
              <p className="tref-hint">当前页面的虚构示例记录；刷新后恢复到初始样例。</p>
            </div>
            <div className="tref-history-actions">
              {state.history.length > 0 ? (
                <button
                  type="button"
                  className="tref-btn tref-btn--ghost"
                  onClick={() => dispatch({ type: 'clear-history' })}
                >
                  清空示例历史
                </button>
              ) : (
                <button
                  type="button"
                  className="tref-btn"
                  onClick={() => dispatch({ type: 'restore-sample-history' })}
                >
                  恢复示例历史
                </button>
              )}
            </div>
          </header>

          {state.history.length === 0 ? (
            <div className="tref-history-empty">
              <History size={24} aria-hidden="true" />
              <h3>暂无标题创作历史</h3>
              <p>
                在创作区完成生成后，各阶段的方案与演进记录将留存于此，供复盘对比或重新载入。（这里仅展示当前页面的示例记录。）
              </p>
              <div className="tref-history-empty-actions">
                <button
                  type="button"
                  className="tref-btn tref-btn--primary"
                  onClick={() => dispatch({ type: 'set-page-view', view: 'work' })}
                >
                  立即开始创作
                </button>
                <button
                  type="button"
                  className="tref-btn"
                  onClick={() => dispatch({ type: 'restore-sample-history' })}
                >
                  恢复示例历史
                </button>
              </div>
            </div>
          ) : (
            <div className={`tref-history-list tref-history-list--${state.historyLayout}`}>
              {state.history.map((item) => (
                <article className="tref-history-item" key={item.id}>
                  <div className="tref-history-item-main">
                    <div className="tref-history-item-top">
                      <span
                        className={`tref-badge ${item.kind === 'success' ? 'tref-badge--rec' : 'tref-badge--fail'}`}
                      >
                        {item.kind === 'success' ? '成功示例' : '失败示例'}
                      </span>
                      <span className="tref-history-time">{item.createdAtLabel}</span>
                    </div>
                    <h3 className="tref-history-item-title">{item.title}</h3>
                    <p className="tref-history-summary">
                      {item.kind === 'success' ? item.summary : item.error}
                    </p>
                    <p className="tref-hint">
                      {item.input.audience} · {item.input.topic} · 发在{item.input.platform} · 语气{' '}
                      {toneLabel(item.input.toneIntensity)} {item.input.toneIntensity}
                    </p>
                  </div>
                  <div className="tref-history-item-actions">
                    <button
                      type="button"
                      className="tref-btn"
                      onClick={() => dispatch({ type: 'open-history-item', id: item.id })}
                    >
                      {item.kind === 'success' ? '载入此方案' : '查看失败示例'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <p className="tref-footer">{previewFooterNote()}</p>

      {exportOpen && payload ? (
        <div
          className="tref-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Markdown 预览"
          onClick={() => setExportOpen(false)}
        >
          <div className="tref-modal-card" onClick={(event) => event.stopPropagation()}>
            <header className="tref-modal-head">
              <h2 className="tref-modal-title">Markdown 预览（示例）</h2>
              <button
                type="button"
                className="tref-icon-btn"
                aria-label="关闭 Markdown 预览"
                onClick={() => setExportOpen(false)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="tref-modal-body">
              <pre className="tref-pre">{payloadMarkdown}</pre>
              <p className="tref-hint">
                以上为虚构示例 Markdown。复制与下载只展示预览提示，不写入剪贴板、不生成真实文件。
              </p>
            </div>
            <div className="tref-modal-actions">
              <button
                type="button"
                className="tref-btn"
                onClick={handleDownloadMarkdown}
              >
                <Download size={14} aria-hidden="true" />
                下载 Markdown 文件（未连接）
              </button>
              <button type="button" className="tref-btn" onClick={handleCopyMarkdown}>
                <Copy size={14} aria-hidden="true" />
                复制 Markdown（预览）
              </button>
              <button
                type="button"
                className="tref-btn tref-btn--primary"
                onClick={() => setExportOpen(false)}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {state.chartZoomed && payload ? (
        <div
          className="tref-modal"
          role="dialog"
          aria-modal="true"
          aria-label="标题进化图高清视图"
          onClick={() => dispatch({ type: 'zoom-chart', open: false })}
        >
          <div className="tref-modal-card tref-modal-card--wide" onClick={(event) => event.stopPropagation()}>
            <header className="tref-modal-head">
              <h2 className="tref-modal-title">标题进化图 · 高清视图（示例）</h2>
              <button
                type="button"
                className="tref-icon-btn"
                aria-label="关闭高清图表"
                onClick={() => dispatch({ type: 'zoom-chart', open: false })}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="tref-modal-body">
              <p className="tref-hint">
                双目标 Pareto 前沿筛选：横轴点击率（越往右越好），纵轴可信度（越往上越好）；示例数据。
              </p>
              <EvolutionChart
                candidates={candidates}
                selectedId={state.selectedCandidateId}
                onSelect={(id) => dispatch({ type: 'select-candidate', id })}
                large
              />
            </div>
            <div className="tref-modal-actions">
              <button
                type="button"
                className="tref-btn tref-btn--primary"
                onClick={() => dispatch({ type: 'zoom-chart', open: false })}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {state.canvasOpen && payload ? (
        <div
          className="tref-modal"
          role="dialog"
          aria-modal="true"
          aria-label="生产流程画布"
          onClick={() => dispatch({ type: 'set-canvas-open', open: false })}
        >
          <div className="tref-modal-card" onClick={(event) => event.stopPropagation()}>
            <header className="tref-modal-head">
              <h2 className="tref-modal-title">爆款标题 · 生产流程画布（示例）</h2>
              <button
                type="button"
                className="tref-icon-btn"
                aria-label="关闭流程画布"
                onClick={() => dispatch({ type: 'set-canvas-open', open: false })}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="tref-modal-body">
              <p className="tref-hint">
                流程画布仅用于可视化示例步骤与产出，不调用 Agent、不显示内部提示词。
              </p>
              <ol className="tref-canvas-list">
                {TITLE_STAGES.map((stage) => (
                  <li key={stage.id}>
                    <span className="tref-canvas-index">
                      {String(TITLE_STAGES.findIndex((item) => item.id === stage.id) + 1).padStart(2, '0')}
                    </span>
                    <span className="tref-canvas-main">
                      <strong>{stage.roleName}</strong>
                      <span className="tref-canvas-role">{stage.roleTag}</span>
                      <span className="tref-canvas-principle">{stage.principle}</span>
                    </span>
                    <span className="tref-badge tref-badge--soft">示例完成</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="tref-modal-actions">
              <button
                type="button"
                className="tref-btn tref-btn--primary"
                onClick={() => dispatch({ type: 'set-canvas-open', open: false })}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
