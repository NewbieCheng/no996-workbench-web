import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  Edit3,
  Eye,
  History,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  SearchCheck,
  Send,
  Settings2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import './xiaohongshu-reference.css'
import {
  XHS_BENCHMARKS,
  XHS_COVER_TEMPLATES,
  XHS_DEFAULT_PRODUCT_ID,
  XHS_DEMO_PERSONA,
  XHS_DEMO_PRODUCTS,
  XHS_EXPRESSION_OPTIONS,
  XHS_FRAMEWORKS,
  XHS_HISTORY_ITEMS,
  XHS_LENGTH_OPTIONS,
  XHS_PAGE_COUNTS,
  XHS_QUICK_PLACEHOLDER,
  XHS_QUICK_SAMPLE_MATERIALS,
  XHS_QUICK_SKILL,
  XHS_REWRITE_LENGTHS,
  XHS_REWRITE_STYLES,
  XHS_SAMPLE_AUDIENCE,
  XHS_SAMPLE_TOPIC,
  XHS_TOPIC_STYLES,
  XHS_VOICE_OPTIONS,
  XHS_WIZARD_PRESET_REQUIREMENTS,
  XHS_WIZARD_STEPS,
  buildXhsAdvancedDraft,
  buildXhsAdvancedSample,
  buildXhsAngles,
  buildXhsQuickResult,
  buildXhsRewriteSample,
  buildXhsWizardOutline,
  buildXhsWizardResult,
  clampXhsImageCount,
  createDefaultXhsBrief,
  createDefaultXhsWizardConfig,
  pickXhsIdea,
  xhsArtworkById,
  xhsBenchmarkById,
  xhsCoverTemplateById,
  xhsFrameworkById,
  xhsFrameworkStructureText,
  xhsHistoryItemToDraft,
  xhsImageIds,
  xhsPreviewNotice,
  xhsQuickResultText,
  xhsWizardStepLabel,
  type XhsAngle,
  type XhsBrief,
  type XhsContentMode,
  type XhsCreationOrigin,
  type XhsExpressionStyle,
  type XhsHistoryItem,
  type XhsMaterialItem,
  type XhsNoticeLevel,
  type XhsOutlineImagePlan,
  type XhsPublishType,
  type XhsQuickPage,
  type XhsQuickResult,
  type XhsReferenceNotice,
  type XhsRewriteStyle,
  type XhsStageView,
  type XhsWizardCustomConfig,
  type XhsWizardOutline,
  type XhsWizardResult,
  type XhsWizardStep,
  type XhsWorkMode,
} from './model.ts'

type Notify = (
  action: string,
  target?: string,
  options?: { effect?: string; level?: XhsNoticeLevel },
) => void

interface StudioSeed {
  title: string
  content: string
  images: string[]
  tags: string[]
  mode: XhsContentMode
  originLabel: string
}

interface SaveHistoryPayload {
  title: string
  content: string
  mode: XhsContentMode
  images: string[]
  tags: string[]
}

const MODE_LABEL: Record<XhsWorkMode, string> = {
  quick: '快捷创作',
  wizard: '爆款复刻',
  advanced: '灵感创作',
}

const MODE_HINT: Record<XhsWorkMode, string> = {
  quick: '产品记忆 + 一个想法，得到封面文案、正文、标签与逐页图文示例',
  wizard: '六步向导：从爆款样本或主题灵感到示例成稿',
  advanced: '两栏工作台：左侧实时预览与编辑，右侧准备素材、人设与生成',
}

const MODE_ICON: Record<XhsWorkMode, typeof Sparkles> = {
  quick: Sparkles,
  wizard: Wand2,
  advanced: Edit3,
}

const STYLE_ICON: Record<XhsExpressionStyle, typeof Sparkles> = {
  dry_goods: ClipboardList,
  seeding: Sparkles,
  story: BookOpen,
  review: SearchCheck,
}

function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

function Artwork({ id, className = '' }: { id: string; className?: string }) {
  const art = xhsArtworkById(id)
  return (
    <div className={`xhs-ref-art xhs-ref-art--${art.tone} ${className}`.trim()} role="img" aria-label={art.label}>
      <span className="xhs-ref-art__orb" aria-hidden="true" />
      <span className="xhs-ref-art__label">{art.label}</span>
      <span className="xhs-ref-art__caption">{art.caption}</span>
    </div>
  )
}

function RefSwitch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      className={`xhs-ref-switch${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="xhs-ref-switch__thumb" aria-hidden="true" />
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* 快捷创作（小红书图文快捷 XhsQuickScreen 的独立 UI 参考实现）          */
/* ------------------------------------------------------------------ */

function XhsQuickPanel({ notify, onOpenAdvanced }: { notify: Notify; onOpenAdvanced: () => void }) {
  const [productId, setProductId] = useState(XHS_DEFAULT_PRODUCT_ID)
  const [input, setInput] = useState('')
  const [materials, setMaterials] = useState<XhsMaterialItem[]>([])
  const [frameworkId, setFrameworkId] = useState('')
  const [pageCount, setPageCount] = useState(6)
  const [generating, setGenerating] = useState(false)
  const [result, setResult] = useState<XhsQuickResult | null>(null)
  const ideaRoundRef = useRef(0)
  const materialRoundRef = useRef(0)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const product = XHS_DEMO_PRODUCTS.find((item) => item.id === productId) ?? XHS_DEMO_PRODUCTS[0]
  const selectedFramework = xhsFrameworkById(frameworkId)

  const handlePickIdea = () => {
    const idea = pickXhsIdea(ideaRoundRef.current)
    ideaRoundRef.current += 1
    setInput(idea)
    notify('从示例选题取题', idea, { effect: '已把一条示例选题填入输入框，可以改一改再生成' })
  }

  const handleAddMaterial = () => {
    if (materials.length >= XHS_QUICK_SAMPLE_MATERIALS.length) {
      notify('上传资料', product.name, { effect: '示例资料已全部添加，可先移除某条再试', level: 'info' })
      return
    }
    const sample = XHS_QUICK_SAMPLE_MATERIALS[materialRoundRef.current % XHS_QUICK_SAMPLE_MATERIALS.length]
    materialRoundRef.current += 1
    setMaterials((prev) => [...prev, { ...sample, id: `${sample.id}-${materialRoundRef.current}` }])
    notify('上传资料', sample.label, {
      effect: '已登记一条本地虚构资料作为写作素材；不会打开或读取本机文件，也不会真实上传',
    })
  }

  const handleGenerate = () => {
    if (generating) return
    let requestText = input.trim()
    let autoPicked = false
    if (!requestText && materials.length === 0) {
      requestText = pickXhsIdea(ideaRoundRef.current)
      ideaRoundRef.current += 1
      autoPicked = true
      setInput(requestText)
    }
    setGenerating(true)
    notify('生成图文方案', product.name, { effect: '正在用本地示例拼装图文方案…' })
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      const next = buildXhsQuickResult({
        pageCount,
        frameworkId,
        topic: requestText,
        productName: product.name,
      })
      setResult(next)
      setGenerating(false)
      notify(autoPicked ? '自动取题并生成示例' : '生成图文方案', next.title, {
        effect: `已载入 ${next.pages.length} 页本地示例图文方案（${autoPicked ? '自动取题，' : ''}${
          selectedFramework ? selectedFramework.name : '未指定结构'
        }）；可切换页数或内容结构后再次生成`,
        level: 'success',
      })
    }, 520)
  }

  const handleCopy = (text: string, target: string) => {
    if (!text) return
    notify('复制预览', target, { effect: '已展示待复制文本的预览反馈；UI 预览不会写入系统剪贴板' })
  }

  const handleExportPage = (page: XhsQuickPage, total: number) => {
    notify('导出 PNG', `第 ${page.index} / ${total} 页`, {
      effect: '仅展示「导出 PNG」的预览反馈；不会渲染、保存或下载图片文件',
    })
  }

  return (
    <section className="xhs-ref-quick" aria-label="小红书图文快捷创作">
      <div className="xhs-ref-quick-top">
        <div className="xhs-ref-field-row">
          <span className="xhs-ref-label">产品记忆</span>
          <select
            className="xhs-ref-select"
            aria-label="选择产品"
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value)
              const next = XHS_DEMO_PRODUCTS.find((item) => item.id === event.target.value)
              if (next) {
                notify('选择产品记忆', next.name, {
                  effect: next.memoryReady
                    ? '已选用该产品的本地虚构记忆'
                    : '该产品为缺资料示例，会以通用文案口径生成示例',
                })
              }
            }}
          >
            {XHS_DEMO_PRODUCTS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <span className="xhs-ref-chip xhs-ref-chip--accent">自动匹配</span>
          {!product.memoryReady && <span className="xhs-ref-hint xhs-ref-hint--warn">缺资料示例</span>}
        </div>
        <div className="xhs-ref-field-row">
          <span className="xhs-ref-label">人设</span>
          <span className="xhs-ref-skill-name">
            {XHS_DEMO_PERSONA.name}
            <em className="xhs-ref-skill-tag">{XHS_DEMO_PERSONA.account}</em>
          </span>
          <span className="xhs-ref-muted">{XHS_DEMO_PERSONA.tone}</span>
        </div>
        <div className="xhs-ref-field-row">
          <span className="xhs-ref-label">内容 Skill</span>
          <span className="xhs-ref-skill-name">
            {XHS_QUICK_SKILL.name}
            <em className="xhs-ref-skill-tag">{XHS_QUICK_SKILL.tag}</em>
          </span>
          <span className="xhs-ref-muted">{XHS_QUICK_SKILL.description}</span>
        </div>
      </div>

      <div className="xhs-ref-compose">
        <div className="xhs-ref-compose-toolbar">
          <button type="button" className="xhs-ref-tool" onClick={handleAddMaterial}>
            <Upload size={14} aria-hidden="true" /> 上传资料
          </button>
          <button type="button" className="xhs-ref-tool xhs-ref-tool--accent" onClick={handlePickIdea}>
            <Wand2 size={14} aria-hidden="true" /> 没有想法？让 AI 帮我选
          </button>
        </div>

        <textarea
          className="xhs-ref-textarea"
          aria-label="小红书图文想写什么"
          value={input}
          rows={4}
          maxLength={1000}
          placeholder={XHS_QUICK_PLACEHOLDER}
          onChange={(event) => setInput(event.target.value)}
        />

        {materials.length > 0 && (
          <ul className="xhs-ref-materials" aria-label="已添加素材">
            {materials.map((item) => (
              <li key={item.id} className="xhs-ref-material">
                <span className="xhs-ref-material__kind">资料</span>
                <span className="xhs-ref-material__label" title={item.content ?? item.label}>
                  {item.label}
                </span>
                <button
                  type="button"
                  className="xhs-ref-iconbtn"
                  aria-label={`移除${item.label}`}
                  onClick={() => {
                    setMaterials((prev) => prev.filter((row) => row.id !== item.id))
                    notify('移除示例资料', item.label, { effect: '已从本次示例素材列表移除' })
                  }}
                >
                  <Trash2 size={12} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="xhs-ref-compose-grid">
          <div className="xhs-ref-compose-block">
            <div className="xhs-ref-label-row">
              <span className="xhs-ref-label">内容结构</span>
              <span className="xhs-ref-muted">可选，用于组织逐页图文</span>
            </div>
            <div className="xhs-ref-chips" role="radiogroup" aria-label="小红书内容结构">
              <button
                type="button"
                role="radio"
                aria-checked={frameworkId === ''}
                className={`xhs-ref-chipbtn${frameworkId === '' ? ' is-active' : ''}`}
                onClick={() => setFrameworkId('')}
              >
                不指定
              </button>
              {XHS_FRAMEWORKS.map((framework) => (
                <button
                  key={framework.id}
                  type="button"
                  role="radio"
                  aria-checked={frameworkId === framework.id}
                  className={`xhs-ref-chipbtn${frameworkId === framework.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setFrameworkId(framework.id)
                    notify('选择内容结构', framework.name, { effect: `示例结构：${xhsFrameworkStructureText(framework)}` })
                  }}
                >
                  {framework.name}
                </button>
              ))}
            </div>
            {selectedFramework && (
              <div className="xhs-ref-framework-desc">
                <span>{selectedFramework.suitableFor}</span>
                <strong>{xhsFrameworkStructureText(selectedFramework)}</strong>
              </div>
            )}
          </div>

          <div className="xhs-ref-compose-block">
            <div className="xhs-ref-label-row">
              <span className="xhs-ref-label">配图页数</span>
              <span className="xhs-ref-muted">含封面，每页 3:4</span>
            </div>
            <div className="xhs-ref-chips" role="radiogroup" aria-label="配图页数">
              {XHS_PAGE_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  role="radio"
                  aria-checked={pageCount === count}
                  className={`xhs-ref-chipbtn${pageCount === count ? ' is-active' : ''}`}
                  onClick={() => setPageCount(count)}
                >
                  {count} 页
                </button>
              ))}
            </div>
            <div className="xhs-ref-framework-desc">
              <span>6 / 7 / 8 页示例会改变页面卡数量，封面始终保留。</span>
            </div>
          </div>
        </div>
      </div>

      <div className="xhs-ref-submit-row">
        <button
          type="button"
          className="xhs-ref-btn xhs-ref-btn--primary xhs-ref-btn--lg"
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? (
            <>
              <Loader2 size={15} className="xhs-ref-spin" aria-hidden="true" /> 正在生成图文方案…
            </>
          ) : (
            <>
              <Sparkles size={15} aria-hidden="true" /> 生成图文方案
            </>
          )}
        </button>
        <button type="button" className="xhs-ref-linkbtn" onClick={onOpenAdvanced}>
          <Settings2 size={14} aria-hidden="true" /> 高级设置（原小红书工作台）
        </button>
      </div>
      <p className="xhs-ref-hint">
        内容由 xhs-graphic-workflow 快速模式生成；结果为待确认初稿，页面卡可导出单页 PNG，发布前请作者核对事实、口吻与价格边界。此处全程为本地示例演示。
      </p>

      {result ? (
        <div className="xhs-ref-result" aria-live="polite">
          <div className="xhs-ref-result-head">
            <div>
              <div className="xhs-ref-result-title">{result.title}</div>
              <div className="xhs-ref-muted">
                小红书 · xhs-graphic-workflow 快速模式成稿 · {result.pages.length} 页 · 待确认初稿（本地示例）
              </div>
            </div>
            <div className="xhs-ref-result-actions">
              <button
                type="button"
                className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--sm"
                onClick={() => handleCopy(xhsQuickResultText(result), '整套图文文案')}
              >
                <Copy size={13} aria-hidden="true" /> 复制整套文案
              </button>
            </div>
          </div>

          <div className="xhs-ref-quick-summary">
            <div className="xhs-ref-quick-summary__block">
              <span className="xhs-ref-summary-label">笔记标题</span>
              <div className="xhs-ref-summary-title">{result.title}</div>
            </div>
            <div className="xhs-ref-quick-summary__block">
              <span className="xhs-ref-summary-label">封面文案</span>
              <div className="xhs-ref-cover-line">
                <span className="xhs-ref-cover-badge">{result.cover.badge}</span>
                <strong className="xhs-ref-cover-main">{result.cover.main}</strong>
              </div>
              <div className="xhs-ref-summary-sub">{result.cover.sub}</div>
            </div>
            <div className="xhs-ref-quick-summary__block">
              <span className="xhs-ref-summary-label">正文</span>
              <pre className="xhs-ref-body-pre">{result.body}</pre>
              <div className="xhs-ref-tags">
                {result.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
              <div>
                <button
                  type="button"
                  className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--sm"
                  onClick={() => handleCopy(`${result.body}\n\n${result.tags.join(' ')}`, '正文和标签')}
                >
                  <Copy size={13} aria-hidden="true" /> 复制正文和标签
                </button>
              </div>
            </div>
          </div>

          <div className="xhs-ref-pages-head">
            <div>
              <h3>逐页图文（3:4 页面卡）</h3>
              <p>每页可单独预览复制内容或导出 PNG；画面提示词只描述无字画面。</p>
            </div>
            <span className="xhs-ref-chip">
              {result.frameworkName} · {result.pages.length} 页
            </span>
          </div>

          <div className="xhs-ref-pages-grid">
            {result.pages.map((page) => (
              <article key={page.index} className="xhs-ref-page-wrap">
                <div className={`xhs-ref-page-card${page.index === 1 ? ' is-cover' : ''}`}>
                  <div className="xhs-ref-page-top">
                    <span>
                      {pad2(page.index)} / {pad2(result.pages.length)}
                    </span>
                    <span className="xhs-ref-page-badge">{page.index === 1 ? result.cover.badge : page.badge}</span>
                  </div>
                  <div className="xhs-ref-page-main">
                    <h4>{page.headline}</h4>
                    <p className="xhs-ref-page-supporting">{page.supporting}</p>
                    <p className="xhs-ref-page-copy">{page.copy}</p>
                  </div>
                  <div className="xhs-ref-page-foot">xhs-graphic-workflow · UI 示例</div>
                </div>
                <div className="xhs-ref-page-actions">
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--sm"
                    onClick={() => handleCopy(`第${page.index}页｜${page.headline}\n${page.supporting}\n${page.copy}`, `第 ${page.index} 页文案`)}
                  >
                    <Copy size={12} aria-hidden="true" /> 复制本页文案
                  </button>
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--sm"
                    onClick={() => handleExportPage(page, result.pages.length)}
                  >
                    <Download size={12} aria-hidden="true" /> 导出 PNG
                  </button>
                </div>
                <details className="xhs-ref-visual">
                  <summary>画面提示词（无字）</summary>
                  <p>{page.visual}</p>
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--sm"
                    onClick={() => handleCopy(page.visual, `第 ${page.index} 页画面提示词`)}
                  >
                    <Copy size={12} aria-hidden="true" /> 复制画面提示词
                  </button>
                </details>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="xhs-ref-emptystate xhs-ref-emptystate--inline">
          <div className="xhs-ref-emptystate__icon">
            <ImageIcon size={22} aria-hidden="true" />
          </div>
          <div>
            <h3>还没有示例图文结果</h3>
            <p>
              写一句主题，或点上方「没有想法？让 AI 帮我选」，再点击「生成图文方案」。这里会展示 6–8 页 3:4
              页面卡；也可以先到「灵感创作」查看完整工作台。
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 爆款复刻向导                                                        */
/* ------------------------------------------------------------------ */

function XhsWizardPanel({
  notify,
  onComplete,
  onExitToStudio,
  onOpenHistory,
}: {
  notify: Notify
  onComplete: (result: XhsWizardResult) => void
  onExitToStudio: () => void
  onOpenHistory: () => void
}) {
  const [step, setStep] = useState<XhsWizardStep>('search')
  const [origin, setOrigin] = useState<XhsCreationOrigin>('benchmark_clone')
  const [keyword, setKeyword] = useState('')
  const [collected, setCollected] = useState(false)
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState('')
  const [topic, setTopic] = useState('')
  const [topicStyle, setTopicStyle] = useState('dry_goods')
  const [angles, setAngles] = useState<XhsAngle[]>([])
  const [selectedAngleId, setSelectedAngleId] = useState('')
  const [templateId, setTemplateId] = useState('big-text-warning')
  const [config, setConfig] = useState<XhsWizardCustomConfig>(() => createDefaultXhsWizardConfig())
  const [outline, setOutline] = useState<XhsWizardOutline | null>(null)
  const [selectedTitle, setSelectedTitle] = useState('')
  const [generating, setGenerating] = useState(false)
  const [done, setDone] = useState(false)
  const [pendingResult, setPendingResult] = useState<XhsWizardResult | null>(null)
  const [finalResult, setFinalResult] = useState<XhsWizardResult | null>(null)

  const benchmark = xhsBenchmarkById(selectedBenchmarkId)
  const template = xhsCoverTemplateById(templateId)
  const activeAngle = angles.find((item) => item.id === selectedAngleId) ?? null

  const stepIndex = XHS_WIZARD_STEPS.findIndex((item) => item.key === step)

  const canNavigateTo = useCallback(
    (target: XhsWizardStep): boolean => {
      if (target === 'search') return true
      if (generating) return false
      if (target === 'benchmark') return origin === 'benchmark_clone' ? collected : Boolean(topic.trim())
      if (target === 'template' || target === 'custom') {
        return origin === 'benchmark_clone' ? Boolean(selectedBenchmarkId) : Boolean(topic.trim())
      }
      if (target === 'outline') return outline !== null
      if (target === 'generating') return done && finalResult !== null
      return false
    },
    [collected, done, finalResult, generating, origin, outline, selectedBenchmarkId, topic],
  )

  useEffect(() => {
    if (!generating || !pendingResult) return
    const timer = window.setTimeout(() => {
      setFinalResult(pendingResult)
      setDone(true)
      setGenerating(false)
      notify('示例生成完成', pendingResult.title, {
        effect: '已拼装 4 张本地示例配图与成稿，可点击「立即进入创作画布」',
        level: 'success',
      })
    }, 680)
    return () => window.clearTimeout(timer)
  }, [generating, pendingResult, notify])

  const goStep = (target: XhsWizardStep) => {
    if (target === step) return
    if (!canNavigateTo(target)) {
      notify('步骤提示', xhsWizardStepLabel(target, origin), {
        effect:
          target === 'generating'
            ? '请先完成内容规划并生成示例成稿'
            : target === 'outline'
              ? '请先完成前面的选择，再进入内容规划'
              : '请先完成当前步骤所需的选择',
        level: 'warn',
      })
      return
    }
    setStep(target)
  }

  const resetForOrigin = (next: XhsCreationOrigin) => {
    if (next === origin) return
    setOrigin(next)
    setCollected(false)
    setSelectedBenchmarkId('')
    setSelectedAngleId('')
    setAngles([])
    setOutline(null)
    setFinalResult(null)
    setDone(false)
    setGenerating(false)
    setPendingResult(null)
    notify('切换创作起点', next === 'benchmark_clone' ? '爆款复刻' : 'AI 主题灵感', {
      effect: '已切换示例起点，后续选择已重置',
    })
  }

  const handleCollect = () => {
    setCollected(true)
    setOutline(null)
    notify('采集示例爆款', keyword.trim() || '通用示例关键词', {
      effect: '已抓到 3 篇本地虚构示例笔记；不会连接平台或真实采集',
    })
  }

  const pickBenchmark = (id: string) => {
    setSelectedBenchmarkId(id)
    setCollected(true)
    setOutline(null)
    const item = xhsBenchmarkById(id)
    if (item) notify('选择爆款样本', item.title, { effect: '已选定对标示例，AI 将以此为基准演示拆解与重绘' })
  }

  const goIdeationAngles = () => {
    const nextTopic = topic.trim()
    if (!nextTopic) {
      notify('AI 主题策划', undefined, { effect: '请先写下这篇图文想写的主题', level: 'warn' })
      return
    }
    const nextAngles = buildXhsAngles(nextTopic)
    setAngles(nextAngles)
    setSelectedAngleId(nextAngles[0]?.id ?? '')
    setOutline(null)
    setStep('benchmark')
    notify('策划示例切入点', nextTopic, { effect: '已按主题策划 3 个本地示例切入点，默认选中第一个' })
  }

  const goTemplateNext = () => {
    setStep('custom')
  }

  const goCustomNext = () => {
    const nextOutline = buildXhsWizardOutline({
      topic: origin === 'topic_ideation' ? topic : undefined,
      benchmarkTitle: origin === 'benchmark_clone' ? benchmark?.title : undefined,
      angleTitle: origin === 'topic_ideation' ? activeAngle?.title : undefined,
      templateId,
    })
    setOutline(nextOutline)
    setSelectedTitle(nextOutline.suggestedTitles[0] ?? '')
    setFinalResult(null)
    setDone(false)
    setPendingResult(null)
    setStep('outline')
    notify('生成示例内容规划', nextOutline.suggestedTitles[0], {
      effect: `已按「${template.name}」与当前${origin === 'topic_ideation' ? '主题切入点' : '对标样本'}整理 3 段示例大纲`,
    })
  }

  const replanOutline = () => {
    if (!outline) return
    const next = buildXhsWizardOutline({
      topic: origin === 'topic_ideation' ? topic : undefined,
      benchmarkTitle: origin === 'benchmark_clone' ? benchmark?.title : undefined,
      angleTitle: origin === 'topic_ideation' ? activeAngle?.title : undefined,
      templateId,
    })
    setOutline(next)
    setSelectedTitle(next.suggestedTitles[0] ?? '')
    notify('重新规划示例大纲', next.suggestedTitles[0], { effect: '已重新生成一版本地示例内容规划' })
  }

  const startGenerating = () => {
    if (!outline || outline.sections.length === 0) {
      notify('生成图文', undefined, { effect: '请先生成或补全内容规划', level: 'warn' })
      return
    }
    const next = buildXhsWizardResult({
      outline,
      selectedTitle,
      templateId,
      origin,
      benchmarkTitle: origin === 'benchmark_clone' ? benchmark?.title : undefined,
      angleTitle: origin === 'topic_ideation' ? activeAngle?.title : undefined,
    })
    setPendingResult(next)
    setFinalResult(null)
    setDone(false)
    setGenerating(true)
    setStep('generating')
    notify('开始示例生成', next.title, { effect: '正在本地拼装示例成稿与 4 张配图，不调用真实模型' })
  }

  const cancelGenerating = () => {
    setGenerating(false)
    setPendingResult(null)
    setDone(false)
    setStep('outline')
    notify('取消示例生成', selectedTitle, { effect: '已取消本次本地示例生成，保留大纲可继续修改', level: 'warn' })
  }

  const replayGenerating = () => {
    if (!outline) return
    const next = buildXhsWizardResult({
      outline,
      selectedTitle,
      templateId,
      origin,
      benchmarkTitle: origin === 'benchmark_clone' ? benchmark?.title : undefined,
      angleTitle: origin === 'topic_ideation' ? activeAngle?.title : undefined,
    })
    setPendingResult(next)
    setFinalResult(null)
    setDone(false)
    setGenerating(true)
    notify('重新演示生成', next.title, { effect: '正在重新拼装本地示例成稿与配图' })
  }

  const updateSection = (index: number, patch: Partial<{ headline: string; bodyDraft: string }>) => {
    if (!outline) return
    setOutline({
      ...outline,
      sections: outline.sections.map((section, i) => (i === index ? { ...section, ...patch } : section)),
    })
  }

  const renderImagePlan = (plan: XhsOutlineImagePlan) => (
    <div key={plan.index} className="xhs-ref-imageplan">
      <Artwork id={xhsImageIds(1, plan.index - 1)[0]} className="xhs-ref-imageplan__art" />
      <div>
        <div className="xhs-ref-label-row">
          <strong>{plan.badgeText || `第 ${plan.index} 页`}</strong>
          <span className="xhs-ref-chip">{plan.role === 'cover' ? '封面' : `section ${plan.sectionIndex ?? ''}`}</span>
        </div>
        <p className="xhs-ref-imageplan__title">{plan.titleText || '留白收尾页'}</p>
        <p className="xhs-ref-muted">{plan.supportingText}</p>
        <p className="xhs-ref-muted">画面：{plan.visualDescription}</p>
      </div>
    </div>
  )

  return (
    <section className="xhs-ref-wizard" aria-label="小红书爆款复刻向导">
      <div className="xhs-ref-wizard-top">
        <div>
          <span className="xhs-ref-kicker">爆款复刻 · 六步向导</span>
          <h2>从一篇对标样本，走到可继续编辑的示例成稿</h2>
        </div>
        <div className="xhs-ref-wizard-links">
          <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--sm" onClick={onOpenHistory}>
            <History size={13} aria-hidden="true" /> 查看历史样张
          </button>
          <button type="button" className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--sm" onClick={onExitToStudio}>
            <Edit3 size={13} aria-hidden="true" /> 跳过向导，直接进入灵感创作
          </button>
        </div>
      </div>

      <nav className="xhs-ref-stepdock" aria-label="爆款复刻步骤">
        {XHS_WIZARD_STEPS.map((item, index) => {
          const active = step === item.key
          const completed = stepIndex > index
          const reachable = canNavigateTo(item.key)
          return (
            <button
              key={item.key}
              type="button"
              className={`xhs-ref-step${active ? ' is-active' : ''}${completed ? ' is-done' : ''}`}
              aria-current={active ? 'step' : undefined}
              disabled={!reachable && !active}
              title={item.hint}
              onClick={() => goStep(item.key)}
            >
              <span className="xhs-ref-step__num">{completed ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
              <span>{xhsWizardStepLabel(item.key, origin)}</span>
            </button>
          )
        })}
      </nav>

      {step === 'search' && (
        <div className="xhs-ref-wizard-panel">
          <div className="xhs-ref-origin-grid" role="radiogroup" aria-label="创作起点">
            <button
              type="button"
              role="radio"
              aria-checked={origin === 'benchmark_clone'}
              className={`xhs-ref-origin${origin === 'benchmark_clone' ? ' is-active' : ''}`}
              onClick={() => resetForOrigin('benchmark_clone')}
            >
              <span className="xhs-ref-origin__icon">
                <Wand2 size={18} aria-hidden="true" />
              </span>
              <strong>爆款复刻</strong>
              <p>选一篇已经验证过的对标笔记，拆结构、换主题、重新配图。</p>
              <span className="xhs-ref-linktext">已有对标样本 →</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={origin === 'topic_ideation'}
              className={`xhs-ref-origin${origin === 'topic_ideation' ? ' is-active' : ''}`}
              onClick={() => resetForOrigin('topic_ideation')}
            >
              <span className="xhs-ref-origin__icon">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <strong>AI 主题灵感</strong>
              <p>只给一个想写的主题，先策划 3 个切入点，再搭内容结构。</p>
              <span className="xhs-ref-linktext">我有想写的主题 →</span>
            </button>
          </div>

          {origin === 'benchmark_clone' ? (
            <div className="xhs-ref-wizard-card">
              <div className="xhs-ref-card-head">
                <div>
                  <h3>先确定对标内容</h3>
                  <p>输入关键词模拟搜索，或直接从示例爆款里挑一篇。所有样本均为本地虚构。</p>
                </div>
                <span className="xhs-ref-chip">步骤 1 / 6</span>
              </div>
              <div className="xhs-ref-inline-form">
                <input
                  className="xhs-ref-input"
                  aria-label="搜索关键词或粘贴笔记链接"
                  placeholder="例如：出租屋书桌改造 / 通勤包清单 / 粘贴笔记链接"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
                <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={handleCollect}>
                  <RefreshCw size={14} aria-hidden="true" /> 采集 3 篇示例爆款
                </button>
              </div>
              {collected && (
                <p className="xhs-ref-callout">
                  <Check size={14} aria-hidden="true" /> 已收集 {XHS_BENCHMARKS.length} 篇示例笔记。下一步可以挑选一篇作为对标样本。
                </p>
              )}
              <div className="xhs-ref-quickpicks" aria-label="直接选择示例爆款">
                {XHS_BENCHMARKS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`xhs-ref-quickpick${selectedBenchmarkId === item.id ? ' is-active' : ''}`}
                    onClick={() => pickBenchmark(item.id)}
                  >
                    <Artwork id={xhsImageIds(1, XHS_BENCHMARKS.indexOf(item))[0]} className="xhs-ref-quickpick__art" />
                    <span>
                      <strong>{item.title}</strong>
                      <em>
                        {item.author} · {item.tag}
                      </em>
                    </span>
                  </button>
                ))}
              </div>
              <div className="xhs-ref-wizard-footer">
                <span className="xhs-ref-muted">
                  {selectedBenchmarkId ? `已选：${benchmark?.title}` : '先点上方「采集 3 篇示例爆款」，或直接选一篇示例。'}
                </span>
                <button
                  type="button"
                  className="xhs-ref-btn xhs-ref-btn--primary"
                  disabled={!collected}
                  onClick={() => goStep('benchmark')}
                >
                  下一步：挑选爆款 <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="xhs-ref-wizard-card">
              <div className="xhs-ref-card-head">
                <div>
                  <h3>写下主题灵感</h3>
                  <p>不需要先找对标笔记，AI 会围绕主题策划 3 个不同切入点。</p>
                </div>
                <span className="xhs-ref-chip">步骤 1 / 6</span>
              </div>
              <label className="xhs-ref-form-row">
                <span className="xhs-ref-label">想写的主题或灵感</span>
                <textarea
                  className="xhs-ref-textarea"
                  rows={3}
                  maxLength={120}
                  placeholder="例如：AI 写出来不像我，先看资料准备了三件事"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                />
              </label>
              <div className="xhs-ref-form-row">
                <span className="xhs-ref-label">表达风格</span>
                <div className="xhs-ref-chips" role="radiogroup" aria-label="表达风格">
                  {XHS_TOPIC_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      role="radio"
                      aria-checked={topicStyle === style.id}
                      className={`xhs-ref-chipbtn${topicStyle === style.id ? ' is-active' : ''}`}
                      onClick={() => setTopicStyle(style.id)}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="xhs-ref-wizard-footer">
                <span className="xhs-ref-muted">已填写 {topic.length} / 120 字</span>
                <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={goIdeationAngles}>
                  下一步：AI 策划切入点 <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'benchmark' && origin === 'benchmark_clone' && (
        <div className="xhs-ref-wizard-panel">
          <div className="xhs-ref-card-head">
            <div>
              <span className="xhs-ref-kicker">步骤 2 / 6 · 选择爆款</span>
              <h3>「{keyword.trim() || '示例关键词'}」· 抓到 {XHS_BENCHMARKS.length} 篇潜力爆款</h3>
              <p>点击卡片选定对标笔记，后续会以此为基准做示例拆解与重绘。</p>
            </div>
            <span className="xhs-ref-chip">{selectedBenchmarkId ? '已选中 1 篇' : '尚未选择'}</span>
          </div>
          <div className="xhs-ref-benchmark-grid">
            {XHS_BENCHMARKS.map((item, index) => {
              const active = selectedBenchmarkId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  className={`xhs-ref-benchmark${active ? ' is-active' : ''}`}
                  onClick={() => pickBenchmark(item.id)}
                >
                  <div className="xhs-ref-benchmark__cover">
                    <Artwork id={xhsImageIds(1, index)[0]} className="xhs-ref-benchmark__art" />
                    <span className="xhs-ref-benchmark__tag">{item.tag}</span>
                    {active && (
                      <span className="xhs-ref-benchmark__check">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    )}
                    <div className="xhs-ref-benchmark__metrics">
                      <span>♥ {item.likes}</span>
                      <span>★ {item.collects}</span>
                    </div>
                  </div>
                  <div className="xhs-ref-benchmark__body">
                    <h3>{item.title}</h3>
                    <p>{item.excerpt}</p>
                    <div className="xhs-ref-muted">{item.author} · 示例数据</div>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="xhs-ref-wizard-footer">
            <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={() => setStep('search')}>
              <ArrowLeft size={14} aria-hidden="true" /> 重新搜索
            </button>
            <span className="xhs-ref-muted">
              {benchmark ? `已选中：${benchmark.title}` : '请点击上方卡片选择一篇笔记'}
            </span>
            <button
              type="button"
              className="xhs-ref-btn xhs-ref-btn--primary"
              disabled={!selectedBenchmarkId}
              onClick={() => goStep('template')}
            >
              下一步：选择版式模板 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'benchmark' && origin === 'topic_ideation' && (
        <div className="xhs-ref-wizard-panel">
          <div className="xhs-ref-card-head">
            <div>
              <span className="xhs-ref-kicker">步骤 2 / 6 · 策划切入点</span>
              <h3>针对主题「{topic.trim()}」，AI 策划了 3 个示例角度</h3>
              <p>点击挑选切入点，后续大纲会引用该角度。</p>
            </div>
            <span className="xhs-ref-chip">{angles.length} 个示例角度</span>
          </div>
          <div className="xhs-ref-angle-grid">
            {angles.map((angle, index) => {
              const active = selectedAngleId === angle.id
              return (
                <button
                  key={angle.id}
                  type="button"
                  aria-pressed={active}
                  className={`xhs-ref-angle${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedAngleId(angle.id)
                    notify('选择切入点', angle.title, { effect: '已选用该示例切入点，下一步可继续选择版式模板' })
                  }}
                >
                  <div className="xhs-ref-angle__top">
                    <span className="xhs-ref-angle__num">{index + 1}</span>
                    {active && (
                      <span className="xhs-ref-angle__check">
                        <Check size={13} aria-hidden="true" /> 已选
                      </span>
                    )}
                  </div>
                  <h3>{angle.title}</h3>
                  <p>{angle.desc}</p>
                  <div className="xhs-ref-angle__hook">
                    <span>推荐导语预览</span>
                    {angle.hook}
                  </div>
                </button>
              )
            })}
          </div>
          <div className="xhs-ref-wizard-footer">
            <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={() => setStep('search')}>
              <ArrowLeft size={14} aria-hidden="true" /> 修改主题
            </button>
            <span className="xhs-ref-muted">已选切入点：{activeAngle?.title ?? '尚未选择'}</span>
            <button
              type="button"
              className="xhs-ref-btn xhs-ref-btn--primary"
              disabled={!selectedAngleId}
              onClick={() => goStep('template')}
            >
              下一步：选择版式模板 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'template' && (
        <div className="xhs-ref-wizard-panel">
          <div className="xhs-ref-card-head">
            <div>
              <span className="xhs-ref-kicker">步骤 3 / 6 · 选择模板</span>
              <h3>挑一套你喜欢的版式</h3>
              <p>不同模板会改变封面是否生成与示例内页的构图提示。</p>
            </div>
            <span className="xhs-ref-chip">3:4 小红书图文</span>
          </div>
          <div className="xhs-ref-template-grid">
            {XHS_COVER_TEMPLATES.map((item) => {
              const active = templateId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  className={`xhs-ref-template${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setTemplateId(item.id)
                    notify('选择模板', item.name, { effect: `已选择「${item.name}」作为示例版式` })
                  }}
                >
                  <div className="xhs-ref-template__preview">
                    <Artwork id={xhsImageIds(1, XHS_COVER_TEMPLATES.indexOf(item) + 2)[0]} className="xhs-ref-template__art" />
                    {item.badge && <span className="xhs-ref-template__badge">{item.badge}</span>}
                    {active && (
                      <span className="xhs-ref-template__check">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    )}
                    <span className="xhs-ref-template__ratio">{item.ratio}</span>
                  </div>
                  <div className="xhs-ref-template__body">
                    <div className="xhs-ref-label-row">
                      <strong>{item.name}</strong>
                      <span className="xhs-ref-chip">{item.tagLabel}</span>
                    </div>
                    <p>{item.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="xhs-ref-wizard-footer">
            <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={() => setStep('benchmark')}>
              <ArrowLeft size={14} aria-hidden="true" /> 上一步
            </button>
            <span className="xhs-ref-muted">已选模板：{template.name}</span>
            <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={goTemplateNext}>
              下一步：补充调整 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'custom' && (
        <div className="xhs-ref-wizard-panel">
          <div className="xhs-ref-card-head">
            <div>
              <span className="xhs-ref-kicker">步骤 4 / 6 · 其他调整（可选）</span>
              <h3>补充个性化创作要求</h3>
              <p>可按需定制字数、清晰度与专属口吻，不调整也能直接进入内容规划。</p>
            </div>
            <span className="xhs-ref-chip">示例配置</span>
          </div>

          <div className="xhs-ref-adjust-card">
            <div className="xhs-ref-card-head">
              <div>
                <h4>发布正文设置</h4>
                <p>影响文案正文字数与排版符号，不影响图片内文字。</p>
              </div>
              <label className="xhs-ref-switch-row">
                <span>使用 Emoji</span>
                <RefSwitch
                  checked={config.useEmoji}
                  label="使用 Emoji"
                  onChange={(checked) => setConfig((prev) => ({ ...prev, useEmoji: checked }))}
                />
              </label>
            </div>
            <div className="xhs-ref-chips" role="radiogroup" aria-label="正文字数">
              {(
                [
                  ['100', '100字'],
                  ['300', '300字'],
                  ['500', '500字'],
                  ['same_as_original', '和原帖字数一样'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={config.wordCount === value}
                  className={`xhs-ref-chipbtn${config.wordCount === value ? ' is-active' : ''}`}
                  onClick={() => setConfig((prev) => ({ ...prev, wordCount: value }))}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="xhs-ref-adjust-card">
            <div className="xhs-ref-card-head">
              <div>
                <h4>视觉配图策略与清晰度</h4>
                <p>采用示例构图重绘，所有图片都只是本地矢量占位。</p>
              </div>
              <label className="xhs-ref-switch-row">
                <span>允许继承原图素材</span>
                <RefSwitch
                  checked={config.keepOriginalImages}
                  label="允许继承原图素材"
                  onChange={(checked) => setConfig((prev) => ({ ...prev, keepOriginalImages: checked }))}
                />
              </label>
            </div>
            <div className="xhs-ref-option-grid">
              <button
                type="button"
                className={`xhs-ref-option${config.imageResolution === 'standard' ? ' is-active' : ''}`}
                aria-pressed={config.imageResolution === 'standard'}
                onClick={() => setConfig((prev) => ({ ...prev, imageResolution: 'standard' }))}
              >
                <strong>标准清晰度 (1K)</strong>
                <span>出图速度快，适合日常高频稳定输出</span>
              </button>
              <button
                type="button"
                className={`xhs-ref-option${config.imageResolution === 'high' ? ' is-active' : ''}`}
                aria-pressed={config.imageResolution === 'high'}
                onClick={() => setConfig((prev) => ({ ...prev, imageResolution: 'high' }))}
              >
                <strong>高清画质 (2K 超清)</strong>
                <span>细腻质感与清晰大字，适合封面与重点页</span>
              </button>
            </div>
          </div>

          <div className="xhs-ref-adjust-card">
            <div className="xhs-ref-card-head">
              <div>
                <h4>全局内容定制与风格注入</h4>
                <p>输入独特观点、禁用词或个性化语气；仅作文本预览，不发送给模型。</p>
              </div>
            </div>
            <div className="xhs-ref-preset-row">
              <span className="xhs-ref-muted">快捷灵感：</span>
              {XHS_WIZARD_PRESET_REQUIREMENTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="xhs-ref-preset"
                  onClick={() =>
                    setConfig((prev) => {
                      const current = prev.customRequirement.trim()
                      if (!current) return { ...prev, customRequirement: preset }
                      if (current.includes(preset)) return prev
                      return { ...prev, customRequirement: `${current}\n${preset}` }
                    })
                  }
                >
                  <Plus size={11} aria-hidden="true" /> {preset}
                </button>
              ))}
            </div>
            <textarea
              className="xhs-ref-textarea"
              rows={4}
              maxLength={600}
              aria-label="全局内容要求"
              placeholder="例如：语气更像真实用户分享，不要硬广；不要出现绝对化承诺。"
              value={config.customRequirement}
              onChange={(event) => setConfig((prev) => ({ ...prev, customRequirement: event.target.value }))}
            />
          </div>

          <div className="xhs-ref-wizard-footer">
            <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={() => setStep('template')}>
              <ArrowLeft size={14} aria-hidden="true" /> 上一步
            </button>
            <span className="xhs-ref-muted">配置只保存在当前页面状态</span>
            <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={goCustomNext}>
              下一步：确认大纲 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'outline' && outline && (
        <div className="xhs-ref-wizard-panel">
          <div className="xhs-ref-card-head">
            <div>
              <span className="xhs-ref-kicker">步骤 5 / 6 · 内容规划</span>
              <h3>核对或修改示例大纲</h3>
              <p>下方标题、钩子、段落和结论都可以直接编辑；配图计划由模板与大纲自动派生。</p>
            </div>
            <button type="button" className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--sm" onClick={replanOutline}>
              <RotateCcw size={13} aria-hidden="true" /> 重新规划示例大纲
            </button>
          </div>

          <div className="xhs-ref-outline-grid">
            <div className="xhs-ref-outline-main">
              <div className="xhs-ref-outline-block">
                <span className="xhs-ref-label">备选标题（点选一个作为成稿标题）</span>
                <div className="xhs-ref-title-options" role="radiogroup" aria-label="备选标题">
                  {outline.suggestedTitles.map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="radio"
                      aria-checked={selectedTitle === item}
                      className={`xhs-ref-title-option${selectedTitle === item ? ' is-active' : ''}`}
                      onClick={() => setSelectedTitle(item)}
                    >
                      <span className="xhs-ref-radio-dot" aria-hidden="true" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="xhs-ref-outline-block">
                <label className="xhs-ref-label" htmlFor="xhs-wizard-hook">
                  开篇钩子
                </label>
                <textarea
                  id="xhs-wizard-hook"
                  className="xhs-ref-textarea"
                  rows={2}
                  value={outline.hook}
                  onChange={(event) => setOutline({ ...outline, hook: event.target.value })}
                />
              </div>

              {outline.sections.map((section, index) => (
                <div key={index} className="xhs-ref-outline-section">
                  <div className="xhs-ref-label-row">
                    <span className="xhs-ref-step__num">{index + 1}</span>
                    <span className="xhs-ref-label">章节 {index + 1}</span>
                    <span className="xhs-ref-muted">画面：{section.visualDescription}</span>
                  </div>
                  <input
                    className="xhs-ref-input"
                    aria-label={`章节 ${index + 1} 标题`}
                    value={section.headline}
                    maxLength={40}
                    onChange={(event) => updateSection(index, { headline: event.target.value })}
                  />
                  <textarea
                    className="xhs-ref-textarea"
                    rows={2}
                    aria-label={`章节 ${index + 1} 正文草稿`}
                    value={section.bodyDraft}
                    maxLength={400}
                    onChange={(event) => updateSection(index, { bodyDraft: event.target.value })}
                  />
                </div>
              ))}

              <div className="xhs-ref-outline-block">
                <label className="xhs-ref-label" htmlFor="xhs-wizard-conclusion">
                  结尾收束
                </label>
                <textarea
                  id="xhs-wizard-conclusion"
                  className="xhs-ref-textarea"
                  rows={2}
                  value={outline.conclusion}
                  onChange={(event) => setOutline({ ...outline, conclusion: event.target.value })}
                />
                <p className="xhs-ref-muted">视觉风格：{outline.visualStyle}</p>
              </div>
            </div>

            <aside className="xhs-ref-outline-side" aria-label="配图计划">
              <div className="xhs-ref-label-row">
                <strong>配图计划</strong>
                <span className="xhs-ref-chip">{outline.imagePlans.length} 张</span>
              </div>
              {outline.imagePlans.map(renderImagePlan)}
            </aside>
          </div>

          <div className="xhs-ref-wizard-footer">
            <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={() => setStep('custom')}>
              <ArrowLeft size={14} aria-hidden="true" /> 上一步
            </button>
            <span className="xhs-ref-muted">已选标题：{selectedTitle || '未选择'}</span>
            <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={startGenerating}>
              <Sparkles size={14} aria-hidden="true" /> 生成图文
            </button>
          </div>
        </div>
      )}

      {step === 'generating' && (
        <div className="xhs-ref-wizard-panel">
          {generating ? (
            <div className="xhs-ref-runpanel" role="status" aria-live="polite">
              <div className="xhs-ref-runpanel__head">
                <span className="xhs-ref-runpanel__icon">
                  <Loader2 size={20} className="xhs-ref-spin" aria-hidden="true" />
                </span>
                <div>
                  <span className="xhs-ref-kicker">步骤 6 / 6 · AI 生成（UI 演示）</span>
                  <h3>正在生成示例图文…</h3>
                  <p>小红书图文 · {template.name} · {outline?.imagePlans.length ?? 0} 张配图</p>
                </div>
              </div>
              <div className="xhs-ref-progress" aria-hidden="true">
                <span />
              </div>
              <div className="xhs-ref-runpanel__chips">
                <span className="xhs-ref-chip">{template.name}</span>
                <span className="xhs-ref-chip">{outline?.imagePlans.length ?? 0} 张配图</span>
                <span className="xhs-ref-chip">{selectedTitle || '示例标题'}</span>
              </div>
              <div className="xhs-ref-runpanel__stage">正在组织示例正文、封面与逐页配图（本地模拟，不会调用真实模型）…</div>
              <div className="xhs-ref-runpanel__actions">
                <button type="button" className="xhs-ref-btn xhs-ref-btn--outline" onClick={cancelGenerating}>
                  取消演示生成
                </button>
              </div>
            </div>
          ) : done && finalResult ? (
            <div className="xhs-ref-wizard-result" aria-live="polite">
              <div className="xhs-ref-card-head">
                <div>
                  <span className="xhs-ref-kicker">步骤 6 / 6 · 示例成稿完成</span>
                  <h3>{finalResult.title}</h3>
                  <p>
                    小红书图文 · {finalResult.templateName} · {finalResult.images.length} 张配图 · 本地虚构样例
                  </p>
                </div>
                <span className="xhs-ref-chip xhs-ref-chip--success">
                  <Check size={12} aria-hidden="true" /> 示例结果
                </span>
              </div>
              <div className="xhs-ref-wizard-result__body">
                <div className="xhs-ref-wizard-result__art">
                  {finalResult.images.map((id) => (
                    <Artwork key={id} id={id} />
                  ))}
                </div>
                <div className="xhs-ref-wizard-result__copy">
                  <p>{finalResult.summary}</p>
                  <pre className="xhs-ref-body-pre">{finalResult.content}</pre>
                  <div className="xhs-ref-tags">
                    {finalResult.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="xhs-ref-wizard-footer">
                <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={replayGenerating}>
                  <RotateCcw size={14} aria-hidden="true" /> 重新演示生成
                </button>
                <span className="xhs-ref-muted">进入后会自动填入标题、正文和示例配图</span>
                <button
                  type="button"
                  className="xhs-ref-btn xhs-ref-btn--primary"
                  onClick={() => onComplete(finalResult)}
                >
                  <Sparkles size={14} aria-hidden="true" /> 立即进入创作画布
                </button>
              </div>
            </div>
          ) : (
            <div className="xhs-ref-emptystate">
              <div className="xhs-ref-emptystate__icon">
                <Sparkles size={24} aria-hidden="true" />
              </div>
              <div>
                <h3>尚未生成示例结果</h3>
                <p>请先回到内容规划，确认大纲后点击「生成图文」。</p>
                <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={() => setStep('outline')}>
                  返回内容规划
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 灵感创作：改写对比                                                  */
/* ------------------------------------------------------------------ */

function XhsRewriteCompare({
  title,
  content,
  styleId,
  lengthLabel,
  onStyleChange,
  onApply,
  onDismiss,
}: {
  title: string
  content: string
  styleId: XhsRewriteStyle['id']
  lengthLabel: string
  onStyleChange: (id: XhsRewriteStyle['id']) => void
  onApply: (title: string, body: string) => void
  onDismiss: () => void
}) {
  const sample = useMemo(() => buildXhsRewriteSample(title, content, styleId), [title, content, styleId])
  const [titleIndex, setTitleIndex] = useState(0)
  const chosenTitle = sample.titles[titleIndex] ?? sample.rewritten.title
  return (
    <div className="xhs-ref-rewrite" aria-label="智能改写示例对比">
      <div className="xhs-ref-rewrite__head">
        <div>
          <span className="xhs-ref-kicker">智能改写 · 本地示例对比</span>
          <h3>保留原意，换一个更抓人的开篇</h3>
          <p>
            风格：{sample.styleLabel} · 长度：{lengthLabel} · 不会将正文发送到任何服务
          </p>
        </div>
        <button type="button" className="xhs-ref-iconbtn" aria-label="关闭改写对比" onClick={onDismiss}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="xhs-ref-rewrite__styles" role="group" aria-label="改写风格">
        {XHS_REWRITE_STYLES.map((style) => (
          <button
            key={style.id}
            type="button"
            aria-pressed={styleId === style.id}
            className={`xhs-ref-chipbtn${styleId === style.id ? ' is-active' : ''}`}
            onClick={() => onStyleChange(style.id)}
          >
            {style.label}
          </button>
        ))}
      </div>
      <div className="xhs-ref-rewrite__titles" role="radiogroup" aria-label="备选标题">
        <span className="xhs-ref-label">5 个不同切入点的备选标题</span>
        {sample.titles.map((item, index) => (
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={titleIndex === index}
            className={`xhs-ref-title-option${titleIndex === index ? ' is-active' : ''}`}
            onClick={() => setTitleIndex(index)}
          >
            <span className="xhs-ref-radio-dot" aria-hidden="true" />
            <span>{item}</span>
          </button>
        ))}
      </div>
      <div className="xhs-ref-rewrite__panes">
        <div className="xhs-ref-rewrite__pane">
          <span className="xhs-ref-summary-label">原文</span>
          <h4>{sample.original.title}</h4>
          <pre className="xhs-ref-body-pre">{sample.original.body}</pre>
        </div>
        <div className="xhs-ref-rewrite__pane is-after">
          <span className="xhs-ref-summary-label">改写后（示例）</span>
          <h4>{chosenTitle}</h4>
          <pre className="xhs-ref-body-pre">{sample.rewritten.body}</pre>
        </div>
      </div>
      <div className="xhs-ref-wizard-footer">
        <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost" onClick={onDismiss}>
          先不采用
        </button>
        <span className="xhs-ref-muted">应用后会写回左侧编辑器的标题与正文</span>
        <button
          type="button"
          className="xhs-ref-btn xhs-ref-btn--primary"
          onClick={() => onApply(chosenTitle, sample.rewritten.body)}
        >
          <Check size={14} aria-hidden="true" /> 应用到编辑器
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 灵感创作：双栏工作台                                                */
/* ------------------------------------------------------------------ */

function XhsAdvancedPanel({
  seed,
  notify,
  onSaveHistory,
  onGoWizard,
}: {
  seed: StudioSeed | null
  notify: Notify
  onSaveHistory: (payload: SaveHistoryPayload) => void
  onGoWizard: () => void
}) {
  const [contentMode, setContentMode] = useState<XhsContentMode>(seed?.mode ?? 'image_text')
  const [stageView, setStageView] = useState<XhsStageView>('preview')
  const [title, setTitle] = useState(seed?.title ?? '')
  const [content, setContent] = useState(seed?.content ?? '')
  const [images, setImages] = useState<string[]>(seed ? [...seed.images] : [])
  const [tags, setTags] = useState<string[]>(seed ? [...seed.tags] : [])
  const [brief, setBrief] = useState<XhsBrief>(() => ({
    ...createDefaultXhsBrief(),
    topic: seed?.title ?? '',
  }))
  const [prepCollapsed, setPrepCollapsed] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [angles, setAngles] = useState<XhsAngle[]>([])
  const [selectedAngleId, setSelectedAngleId] = useState('')
  const [generating, setGenerating] = useState(false)
  const [stageLabel, setStageLabel] = useState('')
  const [generationReady, setGenerationReady] = useState(Boolean(seed))
  const [variant, setVariant] = useState(0)
  const [rewriteOpen, setRewriteOpen] = useState(false)
  const [rewriteStyle, setRewriteStyle] = useState<XhsRewriteStyle['id']>('pain_leads')
  const [rewriteLength, setRewriteLength] = useState<'refined' | 'balanced' | 'original' | 'expanded'>('balanced')
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const hasDraft = Boolean(title.trim() || content.trim())
  const imageCountMax = clampXhsImageCount(brief.imageCount)

  const patchBrief = (patch: Partial<XhsBrief>) => setBrief((prev) => ({ ...prev, ...patch }))

  const handleFillSample = () => {
    const sample = buildXhsAdvancedSample(contentMode)
    setTitle(sample.title)
    setContent(sample.content)
    setImages([...sample.images])
    setTags([...sample.tags])
    setRewriteOpen(false)
    setStageView('preview')
    setGenerationReady(true)
    notify('填入示例成稿', sample.title, {
      effect: `已填入一份「${contentMode === 'article' ? '长文章' : '图文'}」本地示例成稿与示例配图，可继续编辑或预览`,
      level: 'success',
    })
  }

  const handleFillSampleBrief = () => {
    patchBrief({ topic: XHS_SAMPLE_TOPIC, audience: XHS_SAMPLE_AUDIENCE })
    notify('填入样例', XHS_SAMPLE_TOPIC, { effect: '已填入示例主题与目标读者，尚未生成正文' })
  }

  const handlePlanAngles = () => {
    if (!brief.topic.trim()) {
      notify('AI 策划切入点', undefined, { effect: '请先填写灵感主题或素材，再让 AI 策划示例切入点', level: 'warn' })
      return
    }
    const next = buildXhsAngles(brief.topic)
    setAngles(next)
    setSelectedAngleId('')
    notify('AI 策划切入点', brief.topic.trim(), { effect: '已策划 3 个本地示例切入点，点击其一即可采纳到创作要求' })
  }

  const handleSelectAngle = (angle: XhsAngle) => {
    setSelectedAngleId(angle.id)
    const existing = brief.creativeRequirements.trim()
    patchBrief({
      creativeRequirements: `${existing ? `${existing}\n` : ''}【重点视角】：${angle.title}，${angle.hook}`,
    })
    notify('采纳示例切入点', angle.title, { effect: '已把示例切入点写入「补充具体创作要求」' })
  }

  const cancelGeneration = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setGenerating(false)
    setStageLabel('')
    notify('取消生成', undefined, { effect: '已取消本次示例生成，保留当前草稿与预览', level: 'warn' })
  }

  const startGenerate = (mode: 'all' | 'images') => {
    if (generating) return
    if (mode === 'all' && !brief.topic.trim()) {
      notify('生成', undefined, { effect: '请先填写灵感主题（或点「填入样例」），生成按钮才会生效', level: 'warn' })
      return
    }
    setGenerating(true)
    setRewriteOpen(false)
    setStageLabel(mode === 'images' ? '正在补齐示例配图…' : `正在组织示例${contentMode === 'article' ? '长文章' : '图文'}…`)
    notify(mode === 'images' ? '生成图片' : '生成', brief.topic.trim() || title || undefined, {
      effect: mode === 'images' ? '正在用本地矢量占位补齐示例配图…' : '正在本地拼装示例文案与配图，不调用真实模型…',
    })
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      setGenerating(false)
      setStageLabel('')
      if (mode === 'images') {
        setImages(xhsImageIds(brief.imageCount, variant + 3))
        setVariant((value) => value + 1)
        setStageView('preview')
        notify('生成图片', title || brief.topic.trim(), {
          effect: `已载入 ${imageCountMax} 张本地示例配图`,
          level: 'success',
        })
        return
      }
      const next = buildXhsAdvancedDraft({ brief, contentMode, variant })
      setTitle(next.title)
      setContent(next.content)
      setImages([...next.images])
      setTags([...next.tags])
      setGenerationReady(true)
      setStageView('preview')
      setVariant((value) => value + 1)
      notify('生成', next.title, {
        effect: `已载入一份「${contentMode === 'article' ? '长文章' : '图文'}」本地示例成稿，未连接真实模型`,
        level: 'success',
      })
    }, 620)
  }

  const handleContentModeChange = (next: XhsContentMode) => {
    if (next === contentMode) return
    setContentMode(next)
    setAngles([])
    setSelectedAngleId('')
    setRewriteOpen(false)
    notify('切换内容模式', next === 'article' ? '长文章' : '图文', { effect: '已切换示例视图，当前标题与正文会保留' })
  }

  const handleOpenRewrite = () => {
    if (!content.trim()) {
      notify('智能改写', undefined, { effect: '请先生成或填写正文，再查看改写示例对比', level: 'warn' })
      return
    }
    setRewriteOpen(true)
    notify('查看改写示例对比', title.trim() || brief.topic.trim() || '当前草稿', {
      effect: '已打开本地示例改写对比，可切换 5 个备选标题与改写风格',
    })
  }

  const handleApplyRewrite = (nextTitle: string, nextBody: string) => {
    setTitle(nextTitle)
    setContent(nextBody)
    setRewriteOpen(false)
    setGenerationReady(true)
    setStageView('preview')
    notify('应用改写示例', nextTitle, { effect: '已把本地示例改写结果写回标题与正文', level: 'success' })
  }

  const handleAddSampleImage = () => {
    if (images.length >= 9) {
      notify('添加示例配图', undefined, { effect: '示例配图最多 9 张，可先移除一张再添加', level: 'warn' })
      return
    }
    const nextId = xhsImageIds(1, images.length + 1 + variant)[0]
    setImages((prev) => [...prev, nextId])
    notify('添加示例配图', xhsArtworkById(nextId).label, {
      effect: '已用一张本地虚构矢量画面占位；不会读取本机文件或真实上传',
    })
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= images.length) return
    setImages((prev) => {
      const next = [...prev]
      const [item] = next.splice(index, 1)
      next.splice(target, 0, item)
      return next
    })
  }

  const handleRemoveImage = (index: number) => {
    const id = images[index]
    setImages((prev) => prev.filter((_, i) => i !== index))
    if (id) notify('移除示例配图', xhsArtworkById(id).label, { effect: '已从当前示例配图中移除' })
  }

  const handleSaveHistory = () => {
    if (!hasDraft) {
      notify('存为示例历史', undefined, { effect: '还没有可保存的标题或正文，请先填写或生成示例', level: 'warn' })
      return
    }
    onSaveHistory({
      title: title.trim() || brief.topic.trim() || '未命名小红书示例',
      content,
      mode: contentMode,
      images: [...images],
      tags: [...tags],
    })
  }

  const publishTypeLabel =
    brief.publishType === 'image_text' ? '图文笔记' : brief.publishType === 'article' ? '长文文章' : '自动'
  const rewriteLengthLabel = XHS_REWRITE_LENGTHS.find((item) => item.value === rewriteLength)?.label ?? '平衡'

  return (
    <section className={`xhs-ref-studio${prepCollapsed ? ' is-collapsed' : ''}`} aria-label="小红书灵感创作工作台">
      <div className={`xhs-ref-studio__stage${prepCollapsed ? ' is-wide' : ''}`}>
        <div className="xhs-ref-stage-head">
          <div className="xhs-ref-seg" role="group" aria-label="内容模式">
            <button
              type="button"
              aria-pressed={contentMode === 'image_text'}
              className={contentMode === 'image_text' ? 'is-active' : ''}
              onClick={() => handleContentModeChange('image_text')}
            >
              图文
            </button>
            <button
              type="button"
              aria-pressed={contentMode === 'article'}
              className={contentMode === 'article' ? 'is-active' : ''}
              onClick={() => handleContentModeChange('article')}
            >
              长文章
            </button>
          </div>
          {hasDraft && (
            <select
              className="xhs-ref-select xhs-ref-select--sm"
              aria-label="发布类型"
              value={brief.publishType}
              onChange={(event) => {
                const value = event.target.value as XhsPublishType
                patchBrief({ publishType: value })
                notify('切换发布类型', value === 'image_text' ? '图文笔记' : value === 'article' ? '长文文章' : '自动', {
                  effect: '仅切换本地示例预览的发布类型标签',
                })
              }}
            >
              <option value="auto">自动</option>
              <option value="image_text">图文笔记</option>
              <option value="article">长文文章</option>
            </select>
          )}
          <span className="xhs-ref-inline-badge">{seed ? seed.originLabel : '灵感创作 · 示例'}</span>
          <span className="xhs-ref-spacer" />
          {prepCollapsed && (
            <button
              type="button"
              className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--sm"
              onClick={() => setPrepCollapsed(false)}
            >
              <ChevronLeft size={13} aria-hidden="true" /> 展开输入区
            </button>
          )}
          <div className="xhs-ref-seg" role="group" aria-label="预览与编辑">
            <button
              type="button"
              aria-pressed={stageView === 'preview'}
              className={stageView === 'preview' ? 'is-active' : ''}
              onClick={() => setStageView('preview')}
            >
              <Eye size={13} aria-hidden="true" /> 预览
            </button>
            <button
              type="button"
              aria-pressed={stageView === 'edit'}
              className={stageView === 'edit' ? 'is-active' : ''}
              disabled={generating}
              onClick={() => setStageView('edit')}
            >
              <Edit3 size={13} aria-hidden="true" /> 编辑
            </button>
          </div>
        </div>

        <div className="xhs-ref-stage-body">
          {rewriteOpen ? (
            <XhsRewriteCompare
              title={title}
              content={content}
              styleId={rewriteStyle}
              lengthLabel={rewriteLengthLabel}
              onStyleChange={(id) => {
                setRewriteStyle(id)
                const style = XHS_REWRITE_STYLES.find((item) => item.id === id)
                notify('切换改写风格', style?.label ?? id, { effect: '已刷新本地改写示例正文' })
              }}
              onApply={handleApplyRewrite}
              onDismiss={() => {
                setRewriteOpen(false)
                notify('放弃改写示例', undefined, { effect: '已返回原预览，原草稿未被修改' })
              }}
            />
          ) : generating ? (
            <div className="xhs-ref-runpanel" role="status" aria-live="polite">
              <div className="xhs-ref-runpanel__head">
                <span className="xhs-ref-runpanel__icon">
                  <Loader2 size={20} className="xhs-ref-spin" aria-hidden="true" />
                </span>
                <div>
                  <span className="xhs-ref-kicker">AI 生成 · UI 演示</span>
                  <h3>正在生成示例成稿</h3>
                  <p>{stageLabel || '正在组织示例文案与配图…'}</p>
                </div>
              </div>
              <div className="xhs-ref-progress" aria-hidden="true">
                <span />
              </div>
              <div className="xhs-ref-runpanel__chips">
                <span className="xhs-ref-chip">{contentMode === 'article' ? '长文章' : '图文'}</span>
                <span className="xhs-ref-chip">{brief.length === 'short' ? '简短' : brief.length === 'long' ? '长文' : '标准'}</span>
                <span className="xhs-ref-chip">{imageCountMax} 张配图</span>
              </div>
              <div className="xhs-ref-runpanel__stage">示例生成不会调用真实模型，也不会产生任何费用或上传内容。</div>
              <div className="xhs-ref-runpanel__actions">
                <button type="button" className="xhs-ref-btn xhs-ref-btn--outline" onClick={cancelGeneration}>
                  取消生成
                </button>
              </div>
            </div>
          ) : stageView === 'edit' ? (
            <div className="xhs-ref-editor">
              <div className="xhs-ref-editor__head">
                <span className="xhs-ref-kicker">编辑模式 · 仅本地状态</span>
                <span className="xhs-ref-muted">标题与正文会保留在本次页面会话中，刷新即回到初始样例</span>
              </div>
              <label className="xhs-ref-form-row">
                <span className="xhs-ref-label">笔记标题</span>
                <input
                  className="xhs-ref-input xhs-ref-input--lg"
                  value={title}
                  maxLength={80}
                  placeholder="输入标题，或回到预览填入示例"
                  onChange={(event) => setTitle(event.target.value)}
                />
                <span className="xhs-ref-muted">{title.length} / 80 字</span>
              </label>
              <label className="xhs-ref-form-row">
                <span className="xhs-ref-label">正文</span>
                <textarea
                  className="xhs-ref-textarea xhs-ref-textarea--tall"
                  rows={12}
                  value={content}
                  maxLength={4000}
                  placeholder="输入正文，或回到预览填入示例"
                  onChange={(event) => setContent(event.target.value)}
                />
                <span className="xhs-ref-muted">{content.length} / 4000 字</span>
              </label>
              <div className="xhs-ref-form-row">
                <div className="xhs-ref-label-row">
                  <span className="xhs-ref-label">配图（{images.length} / 9）</span>
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--sm"
                    disabled={images.length >= 9}
                    onClick={handleAddSampleImage}
                  >
                    <Plus size={13} aria-hidden="true" /> 添加示例配图
                  </button>
                </div>
                {images.length > 0 ? (
                  <div className="xhs-ref-edit-images">
                    {images.map((id, index) => (
                      <div key={`${id}-${index}`} className="xhs-ref-edit-image">
                        <Artwork id={id} />
                        <div className="xhs-ref-edit-image__actions">
                          <button
                            type="button"
                            className="xhs-ref-iconbtn"
                            aria-label={`上移第 ${index + 1} 张配图`}
                            disabled={index === 0}
                            onClick={() => moveImage(index, -1)}
                          >
                            <ArrowUp size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="xhs-ref-iconbtn"
                            aria-label={`下移第 ${index + 1} 张配图`}
                            disabled={index === images.length - 1}
                            onClick={() => moveImage(index, 1)}
                          >
                            <ArrowDown size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="xhs-ref-iconbtn xhs-ref-iconbtn--danger"
                            aria-label={`移除第 ${index + 1} 张配图`}
                            onClick={() => handleRemoveImage(index)}
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="xhs-ref-muted">还没有配图，点「添加示例配图」使用本地矢量占位；不会读取本机图片。</p>
                )}
              </div>
            </div>
          ) : !hasDraft && images.length === 0 && tags.length === 0 ? (
            <div className="xhs-ref-emptystate">
              <div className="xhs-ref-emptystate__icon">
                <BookOpen size={24} aria-hidden="true" />
              </div>
              <div>
                <h3>还没有成稿</h3>
                <p>
                  在右侧填写灵感主题并点击「生成」，或直接查看一份本地示例成稿。也可以回到「爆款复刻」体验六步向导。
                </p>
                <div className="xhs-ref-emptystate__actions">
                  <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={handleFillSample}>
                    <Sparkles size={14} aria-hidden="true" /> 填入示例成稿
                  </button>
                  <button type="button" className="xhs-ref-btn xhs-ref-btn--outline" onClick={onGoWizard}>
                    <Wand2 size={14} aria-hidden="true" /> 去爆款复刻
                  </button>
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--ghost"
                    onClick={() => setStageView('edit')}
                  >
                    <Edit3 size={14} aria-hidden="true" /> 直接开始写
                  </button>
                </div>
              </div>
            </div>
          ) : contentMode === 'article' ? (
            <article className="xhs-ref-article-preview">
              <div className="xhs-ref-preview-eyebrow">
                <span className="xhs-ref-chip">长文章 · 示例预览</span>
                <span className="xhs-ref-chip">发布类型：{publishTypeLabel}</span>
              </div>
              {images.length > 0 && <Artwork id={images[0]} className="xhs-ref-article-cover" />}
              <h1>{title.trim() || '未命名示例长文'}</h1>
              <div className="xhs-ref-preview-author">
                <span className="xhs-ref-avatar">林</span>
                <div>
                  <strong>{XHS_DEMO_PERSONA.name}</strong>
                  <span>
                    {XHS_DEMO_PERSONA.account} · 示例内容，请核对事实
                  </span>
                </div>
              </div>
              <div className="xhs-ref-article-content">{content.trim() || '这里会展示示例长文的正文。'}</div>
              {tags.length > 0 && (
                <div className="xhs-ref-tags">
                  {tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
              {images.length > 1 && (
                <div className="xhs-ref-article-gallery">
                  {images.slice(1).map((id) => (
                    <Artwork key={id} id={id} />
                  ))}
                </div>
              )}
            </article>
          ) : (
            <article className="xhs-ref-note-preview">
              <div className="xhs-ref-note-top">
                <span className="xhs-ref-avatar">林</span>
                <div className="xhs-ref-note-author">
                  <strong>{XHS_DEMO_PERSONA.name}</strong>
                  <span>{XHS_DEMO_PERSONA.account}</span>
                </div>
                <span className="xhs-ref-follow">示例关注</span>
              </div>
              <h1>{title.trim() || '未命名示例图文'}</h1>
              <div className="xhs-ref-note-content">{content.trim() || '这里会展示示例图文的正文。'}</div>
              {images.length > 0 ? (
                <div className={`xhs-ref-note-images${images.length === 1 ? ' is-single' : ''}`}>
                  {images.map((id, index) => (
                    <div key={`${id}-${index}`} className="xhs-ref-note-image">
                      <Artwork id={id} />
                      <span className="xhs-ref-note-image__index">
                        {index + 1} / {images.length}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="xhs-ref-noimage">
                  <ImageIcon size={18} aria-hidden="true" /> 尚无示例配图，可在编辑模式添加
                </div>
              )}
              {tags.length > 0 && (
                <div className="xhs-ref-tags">
                  {tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
              <div className="xhs-ref-note-foot">
                <span>编辑于 示例时间 · 小红书 {publishTypeLabel === '自动' ? '图文笔记' : publishTypeLabel}</span>
                <span>仅本地预览</span>
              </div>
            </article>
          )}
        </div>
      </div>

      {!prepCollapsed && (
        <aside className="xhs-ref-prep" aria-label="输入区">
          <div className="xhs-ref-prep-head">
            <div>
              <span className="xhs-ref-kicker">准备区</span>
              <h2>输入区</h2>
            </div>
            <button
              type="button"
              className="xhs-ref-iconbtn"
              aria-label="收起输入区"
              title="收起输入区"
              onClick={() => setPrepCollapsed(true)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="xhs-ref-prep-scroll">
            <section className="xhs-ref-prep-section">
              <div className="xhs-ref-label-row">
                <span className="xhs-ref-label">
                  我想写的主题或灵感 <em className="xhs-ref-required">必填</em>
                </span>
                {brief.topic ? (
                  <button
                    type="button"
                    className="xhs-ref-minibtn"
                    onClick={() => {
                      patchBrief({ topic: '' })
                      notify('清空主题', undefined, { effect: '已清空灵感主题，请重新填写或点「填入样例」' })
                    }}
                  >
                    <X size={11} aria-hidden="true" /> 清空
                  </button>
                ) : (
                  <button type="button" className="xhs-ref-minibtn is-accent" onClick={handleFillSampleBrief}>
                    填入样例
                  </button>
                )}
              </div>
              <textarea
                className="xhs-ref-textarea"
                rows={3}
                maxLength={1000}
                aria-label="我想写的主题或灵感"
                placeholder="输入小红书灵感主题，例如：租房百元逆袭、自媒体新手避坑指南…"
                value={brief.topic}
                disabled={generating}
                onChange={(event) => patchBrief({ topic: event.target.value })}
              />
              <div className="xhs-ref-count">{brief.topic.length} / 1000</div>
              <button
                type="button"
                className="xhs-ref-btn xhs-ref-btn--soft xhs-ref-btn--block"
                disabled={generating || !brief.topic.trim()}
                onClick={handlePlanAngles}
              >
                <Wand2 size={13} aria-hidden="true" /> {angles.length > 0 ? '重新策划 3 个切入点' : 'AI 现场策划 3 个高赞切入点'}
              </button>
              {angles.length > 0 && (
                <div className="xhs-ref-angle-list">
                  <p className="xhs-ref-muted">点击选中心仪切入点即可应用：</p>
                  {angles.map((angle) => {
                    const active = selectedAngleId === angle.id
                    return (
                      <button
                        key={angle.id}
                        type="button"
                        className={`xhs-ref-angle-mini${active ? ' is-active' : ''}`}
                        onClick={() => handleSelectAngle(angle)}
                      >
                        <div className="xhs-ref-label-row">
                          <strong>{angle.title}</strong>
                          {active && (
                            <span className="xhs-ref-mini-check">
                              <Check size={11} aria-hidden="true" /> 已采纳
                            </span>
                          )}
                        </div>
                        <p>{angle.desc}</p>
                      </button>
                    )
                  })}
                </div>
              )}
            </section>

            {contentMode === 'article' ? (
              <section className="xhs-ref-prep-section xhs-ref-rewrite-box">
                <div className="xhs-ref-label-row">
                  <span className="xhs-ref-label">
                    <Wand2 size={12} aria-hidden="true" /> 智能改写（长文章）
                  </span>
                  <span className="xhs-ref-chip">示例</span>
                </div>
                <p className="xhs-ref-muted">
                  已有正文时可查看 5 个备选标题与一版改写对照；不会把文字发送到任何服务。
                </p>
                <span className="xhs-ref-sublabel">改写风格</span>
                <div className="xhs-ref-chips" role="radiogroup" aria-label="改写风格">
                  {XHS_REWRITE_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      role="radio"
                      aria-checked={rewriteStyle === style.id}
                      className={`xhs-ref-chipbtn${rewriteStyle === style.id ? ' is-active' : ''}`}
                      onClick={() => setRewriteStyle(style.id)}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
                <span className="xhs-ref-sublabel">改写长度</span>
                <div className="xhs-ref-chips" role="radiogroup" aria-label="改写长度">
                  {XHS_REWRITE_LENGTHS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={rewriteLength === item.value}
                      className={`xhs-ref-chipbtn${rewriteLength === item.value ? ' is-active' : ''}`}
                      onClick={() => setRewriteLength(item.value)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--block"
                  disabled={generating || !content.trim()}
                  onClick={handleOpenRewrite}
                >
                  <Wand2 size={13} aria-hidden="true" /> 查看改写示例对比
                </button>
                {!content.trim() && <p className="xhs-ref-muted">生成或填写正文后即可查看对比。</p>}
              </section>
            ) : (
              <section className="xhs-ref-prep-section">
                <span className="xhs-ref-label">核心表达风格</span>
                <div className="xhs-ref-style-grid">
                  {XHS_EXPRESSION_OPTIONS.map((option) => {
                    const Icon = STYLE_ICON[option.value]
                    const active = brief.expressionStyle === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        disabled={generating}
                        className={`xhs-ref-style${active ? ' is-active' : ''}`}
                        onClick={() => patchBrief({ expressionStyle: option.value })}
                      >
                        <span className="xhs-ref-style__title">
                          <Icon size={13} aria-hidden="true" /> {option.label}
                        </span>
                        <span className="xhs-ref-style__desc">{option.description}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="xhs-ref-prep-two">
                  <div>
                    <span className="xhs-ref-sublabel">篇幅规格</span>
                    <div className="xhs-ref-chips">
                      {XHS_LENGTH_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={brief.length === option.value}
                          disabled={generating}
                          className={`xhs-ref-chipbtn${brief.length === option.value ? ' is-active' : ''}`}
                          onClick={() => patchBrief({ length: option.value })}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="xhs-ref-label-row">
                      <span className="xhs-ref-sublabel">配图数量（张）</span>
                      <span className="xhs-ref-muted">1~9</span>
                    </div>
                    <input
                      type="number"
                      className="xhs-ref-number"
                      aria-label="配图数量"
                      min={1}
                      max={9}
                      value={brief.imageCount}
                      disabled={generating}
                      onChange={(event) => {
                        const parsed = Number.parseInt(event.target.value, 10)
                        patchBrief({ imageCount: Number.isNaN(parsed) ? 4 : clampXhsImageCount(parsed) })
                      }}
                    />
                  </div>
                </div>
              </section>
            )}

            <section className="xhs-ref-prep-section">
              <button
                type="button"
                className="xhs-ref-collapsebtn"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((value) => !value)}
              >
                <span>更多创作定制与受众偏好（可选）</span>
                {advancedOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
              </button>
              {advancedOpen && (
                <div className="xhs-ref-advanced">
                  <label className="xhs-ref-form-row">
                    <span className="xhs-ref-sublabel">目标读者画像</span>
                    <input
                      className="xhs-ref-input"
                      maxLength={200}
                      placeholder="例如：刚入职场的新人、考研党、合租独居女生"
                      value={brief.audience}
                      disabled={generating}
                      onChange={(event) => patchBrief({ audience: event.target.value })}
                    />
                  </label>
                  <div className="xhs-ref-form-row">
                    <span className="xhs-ref-sublabel">语气风格</span>
                    <div className="xhs-ref-chips">
                      {XHS_VOICE_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={brief.voiceTone === option.value}
                          disabled={generating}
                          className={`xhs-ref-chipbtn${brief.voiceTone === option.value ? ' is-active' : ''}`}
                          onClick={() => patchBrief({ voiceTone: option.value })}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="xhs-ref-form-row">
                    <span className="xhs-ref-sublabel">补充具体创作要求</span>
                    <textarea
                      className="xhs-ref-textarea"
                      rows={2}
                      maxLength={3000}
                      placeholder="告诉 AI 怎么改、强调什么、避免什么…"
                      value={brief.creativeRequirements}
                      disabled={generating}
                      onChange={(event) => patchBrief({ creativeRequirements: event.target.value })}
                    />
                  </label>
                  <label className="xhs-ref-form-row">
                    <span className="xhs-ref-sublabel">长文本参考素材 / 背景资料</span>
                    <textarea
                      className="xhs-ref-textarea"
                      rows={3}
                      maxLength={12000}
                      placeholder="粘贴参考素材正文…"
                      value={brief.referenceText}
                      disabled={generating}
                      onChange={(event) => patchBrief({ referenceText: event.target.value })}
                    />
                  </label>
                  <button
                    type="button"
                    className="xhs-ref-uploadcard"
                    disabled={generating}
                    onClick={handleAddSampleImage}
                  >
                    <Upload size={14} aria-hidden="true" />
                    <span>
                      <strong>添加示例配图</strong>
                      <em>UI 预览使用本地虚构画面代替上传，仅支持 JPG / PNG / WebP 的入口说明</em>
                    </span>
                  </button>
                  <div className="xhs-ref-switch-list">
                    <label className="xhs-ref-switch-row">
                      <span>硬性合规与广告法自检</span>
                      <RefSwitch
                        checked={brief.hardCheck}
                        label="硬性合规与广告法自检"
                        disabled={generating}
                        onChange={(checked) => patchBrief({ hardCheck: checked })}
                      />
                    </label>
                    <label className="xhs-ref-switch-row">
                      <span>自动推导高流量话题标签</span>
                      <RefSwitch
                        checked={brief.autoTags}
                        label="自动推导高流量话题标签"
                        disabled={generating}
                        onChange={(checked) => patchBrief({ autoTags: checked })}
                      />
                    </label>
                  </div>
                </div>
              )}
            </section>

            <section className="xhs-ref-prep-actions">
              {generating && (
                <div className="xhs-ref-progressbox" role="status">
                  <Loader2 size={15} className="xhs-ref-spin" aria-hidden="true" />
                  <div>
                    <strong>正在生成示例内容…</strong>
                    <span>{stageLabel}</span>
                  </div>
                  <button type="button" className="xhs-ref-minibtn" onClick={cancelGeneration}>
                    取消
                  </button>
                </div>
              )}
              {hasDraft ? (
                <>
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--soft xhs-ref-btn--block"
                    disabled={generating || !brief.topic.trim()}
                    onClick={() => startGenerate('images')}
                  >
                    <ImageIcon size={13} aria-hidden="true" /> 生成图片
                  </button>
                  <button
                    type="button"
                    className="xhs-ref-btn xhs-ref-btn--primary xhs-ref-btn--block"
                    disabled={generating || !brief.topic.trim()}
                    onClick={() => startGenerate('all')}
                  >
                    <RefreshCw size={13} aria-hidden="true" /> 全部重新生成
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="xhs-ref-btn xhs-ref-btn--primary xhs-ref-btn--block"
                  disabled={generating || !brief.topic.trim()}
                  onClick={() => startGenerate('all')}
                >
                  <Sparkles size={13} aria-hidden="true" /> 生成
                </button>
              )}
              {!brief.topic.trim() && <p className="xhs-ref-muted">填写灵感主题后才能生成；也可以直接填入示例成稿。</p>}
              {generationReady && (
                <button
                  type="button"
                  className="xhs-ref-btn xhs-ref-btn--soft xhs-ref-btn--block"
                  disabled={generating || !title.trim() || !content.trim()}
                  onClick={() =>
                    notify('同步草稿', title.trim() || brief.topic.trim(), {
                      effect: '仅展示「同步草稿」的预览反馈；不会真实发布、写入平台或保存到账号',
                    })
                  }
                >
                  <Send size={13} aria-hidden="true" /> 同步草稿
                </button>
              )}
              <button
                type="button"
                className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--block"
                disabled={!hasDraft}
                onClick={handleSaveHistory}
              >
                <Bookmark size={13} aria-hidden="true" /> 存为示例历史
              </button>
            </section>
          </div>
        </aside>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 历史记录                                                            */
/* ------------------------------------------------------------------ */

function XhsHistoryPanel({
  items,
  layout,
  onLayoutChange,
  onOpen,
  onClear,
  onRestore,
}: {
  items: XhsHistoryItem[]
  layout: 'cards' | 'list'
  onLayoutChange: (layout: 'cards' | 'list') => void
  onOpen: (item: XhsHistoryItem) => void
  onClear: () => void
  onRestore: () => void
}) {
  return (
    <section className="xhs-ref-history" aria-label="历史作品">
      <div className="xhs-ref-history-head">
        <div>
          <span className="xhs-ref-kicker">历史记录</span>
          <h2>爆款复刻与灵感创作的历史样张</h2>
          <p>共 {items.length} 条本地示例；只保留在当前页面状态中，刷新后恢复预置样张。</p>
        </div>
        <div className="xhs-ref-history-tools">
          <div className="xhs-ref-seg" role="group" aria-label="历史布局">
            <button
              type="button"
              aria-pressed={layout === 'cards'}
              className={layout === 'cards' ? 'is-active' : ''}
              onClick={() => onLayoutChange('cards')}
            >
              <LayoutGrid size={13} aria-hidden="true" /> 卡片
            </button>
            <button
              type="button"
              aria-pressed={layout === 'list'}
              className={layout === 'list' ? 'is-active' : ''}
              onClick={() => onLayoutChange('list')}
            >
              <List size={13} aria-hidden="true" /> 列表
            </button>
          </div>
          {items.length > 0 ? (
            <button type="button" className="xhs-ref-btn xhs-ref-btn--ghost xhs-ref-btn--sm" onClick={onClear}>
              <Trash2 size={13} aria-hidden="true" /> 清空示例历史
            </button>
          ) : (
            <button type="button" className="xhs-ref-btn xhs-ref-btn--primary xhs-ref-btn--sm" onClick={onRestore}>
              <RotateCcw size={13} aria-hidden="true" /> 恢复示例历史
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="xhs-ref-history-empty">
          <div className="xhs-ref-emptystate__icon">
            <History size={26} aria-hidden="true" />
          </div>
          <h3>暂无可展示的历史作品（空结果示例）</h3>
          <p>这份历史列表是 UI 预览，只保存在当前页面状态里；点「恢复示例历史」可以重新载入 3 条虚构样张。</p>
          <button type="button" className="xhs-ref-btn xhs-ref-btn--primary" onClick={onRestore}>
            <RotateCcw size={13} aria-hidden="true" /> 恢复示例历史
          </button>
        </div>
      ) : layout === 'cards' ? (
        <div className="xhs-ref-history-grid">
          {items.map((item) => (
            <article key={item.id} className="xhs-ref-history-card">
              <div className="xhs-ref-history-card__cover">
                <Artwork id={item.images[0] ?? xhsImageIds(1, 0)[0]} />
                <span className="xhs-ref-history-card__mode">{item.mode === 'article' ? '长文章' : '图文'}</span>
                <div className="xhs-ref-history-card__thumbs">
                  {item.images.slice(1, 4).map((id, index) => (
                    <span key={`${id}-${index}`} className="xhs-ref-history-card__thumb">
                      <Artwork id={id} />
                    </span>
                  ))}
                </div>
              </div>
              <div className="xhs-ref-history-card__body">
                <span className="xhs-ref-muted">{item.meta}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className="xhs-ref-tags">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <button type="button" className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--block" onClick={() => onOpen(item)}>
                  打开示例 <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="xhs-ref-history-list">
          {items.map((item) => (
            <article key={item.id} className="xhs-ref-history-row">
              <Artwork id={item.images[0] ?? xhsImageIds(1, 0)[0]} className="xhs-ref-history-row__art" />
              <div className="xhs-ref-history-row__main">
                <div className="xhs-ref-label-row">
                  <span className="xhs-ref-chip">{item.mode === 'article' ? '长文章' : '图文'}</span>
                  <span className="xhs-ref-muted">{item.meta}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
              </div>
              <button type="button" className="xhs-ref-btn xhs-ref-btn--outline xhs-ref-btn--sm" onClick={() => onOpen(item)}>
                打开示例 <ArrowRight size={13} aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 页面根组件（默认导出，无必填 props）                                 */
/* ------------------------------------------------------------------ */

export default function XiaohongshuReferencePage({
  onNotice,
}: {
  onNotice?: (notice: XhsReferenceNotice) => void
} = {}) {
  const [mode, setMode] = useState<XhsWorkMode>('quick')
  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  const [historyItems, setHistoryItems] = useState<XhsHistoryItem[]>(() => [...XHS_HISTORY_ITEMS])
  const [historyLayout, setHistoryLayout] = useState<'cards' | 'list'>('cards')
  const [studioSeed, setStudioSeed] = useState<StudioSeed | null>(null)
  const [studioKey, setStudioKey] = useState(0)
  const [notice, setNotice] = useState<XhsReferenceNotice | null>(null)
  const savedCounterRef = useRef(0)

  const notify = useCallback<Notify>(
    (action, target, options) => {
      const next = xhsPreviewNotice(action, target, options)
      setNotice(next)
      onNotice?.(next)
    },
    [onNotice],
  )

  const handleModeChange = (next: XhsWorkMode) => {
    if (next === mode) return
    setMode(next)
    notify('切换工作模式', MODE_LABEL[next], { effect: `已切换到「${MODE_LABEL[next]}」示例视图` })
  }

  const handleViewChange = (next: 'work' | 'history') => {
    if (next === pageView) return
    setPageView(next)
    notify('切换页面视图', next === 'history' ? '历史' : '创作', {
      effect: next === 'history' ? '已打开本地示例历史列表' : '已返回当前工作模式示例',
    })
  }

  const handleWizardComplete = (result: XhsWizardResult) => {
    const seed: StudioSeed = {
      title: result.title,
      content: result.content,
      images: [...result.images],
      tags: [...result.tags],
      mode: 'image_text',
      originLabel: `爆款复刻 · ${result.templateName}`,
    }
    setStudioSeed(seed)
    setStudioKey((value) => value + 1)
    setMode('advanced')
    setPageView('work')
    notify('载入向导示例成稿', result.title, {
      effect: '已将爆款复刻示例成稿载入灵感创作画布，可继续预览或编辑',
      level: 'success',
    })
  }

  const handleOpenHistory = (item: XhsHistoryItem) => {
    const draft = xhsHistoryItemToDraft(item)
    setStudioSeed({
      title: draft.title,
      content: draft.content,
      images: draft.images,
      tags: draft.tags,
      mode: draft.mode,
      originLabel: `历史样张 · ${item.meta}`,
    })
    setStudioKey((value) => value + 1)
    setMode('advanced')
    setPageView('work')
    notify('打开示例历史', item.title, {
      effect: `已载入${item.meta}的本地示例草稿，可继续预览或编辑`,
      level: 'success',
    })
  }

  const handleSaveHistory = (payload: SaveHistoryPayload) => {
    savedCounterRef.current += 1
    const item: XhsHistoryItem = {
      id: `xhs-history-saved-${savedCounterRef.current}`,
      title: payload.title,
      summary: `灵感创作 · ${payload.mode === 'article' ? '长文章' : '图文'} · 当前会话示例`,
      mode: payload.mode,
      content: payload.content,
      images: payload.images.length > 0 ? [...payload.images] : xhsImageIds(2, 0),
      tags: [...payload.tags],
      meta: `本次会话示例 · ${payload.mode === 'article' ? '长文' : '图文'}`,
      source: 'saved',
    }
    setHistoryItems((prev) => [item, ...prev])
    notify('存为示例历史', payload.title, {
      effect: '已在当前页面的历史列表添加一条本地示例；不会写入持久存储',
      level: 'success',
    })
  }

  const handleClearHistory = () => {
    setHistoryItems([])
    notify('清空示例历史', undefined, {
      effect: '已清空当前页面中的示例历史（仅本地状态，刷新后会恢复预置样张）',
      level: 'warn',
    })
  }

  const handleRestoreHistory = () => {
    setHistoryItems([...XHS_HISTORY_ITEMS])
    notify('恢复示例历史', undefined, { effect: `已重新载入 ${XHS_HISTORY_ITEMS.length} 条本地虚构历史样张` })
  }

  return (
    <div className="xhs-ref">
      <header className="xhs-ref-header">
        <div className="xhs-ref-heading">
          <span className="xhs-ref-kicker">
            <span className="xhs-ref-kicker__dot" aria-hidden="true" /> 小红书 · 内容创作
          </span>
          <h1>小红书工坊</h1>
          <p>左侧预览内直接编辑，右侧准备素材与人设；发布草稿与知发扩展一致。当前为独立 UI 预览。</p>
        </div>
        <div className="xhs-ref-header-side">
          <span className="xhs-ref-refbadge">
            <Sparkles size={12} aria-hidden="true" /> UI 预览 · 本地虚构样例
          </span>
          <div className="xhs-ref-viewtabs" role="tablist" aria-label="页面视图">
            <button
              type="button"
              role="tab"
              aria-selected={pageView === 'work'}
              className={pageView === 'work' ? 'is-active' : ''}
              onClick={() => handleViewChange('work')}
            >
              <Sparkles size={13} aria-hidden="true" /> 创作
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={pageView === 'history'}
              className={pageView === 'history' ? 'is-active' : ''}
              onClick={() => handleViewChange('history')}
            >
              <History size={13} aria-hidden="true" /> 历史
              <span className="xhs-ref-count-badge">{historyItems.length}</span>
            </button>
          </div>
        </div>
      </header>

      {notice && (
        <div className={`xhs-ref-notice xhs-ref-notice--${notice.level}`} role="status" aria-live="polite">
          <span className="xhs-ref-notice__label">{notice.label}</span>
          <p>{notice.text}</p>
          <button
            type="button"
            className="xhs-ref-iconbtn"
            aria-label="关闭提示"
            onClick={() => setNotice(null)}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {pageView === 'history' ? (
        <XhsHistoryPanel
          items={historyItems}
          layout={historyLayout}
          onLayoutChange={(next) => {
            setHistoryLayout(next)
            notify('切换历史布局', next === 'cards' ? '卡片' : '列表', { effect: '已切换本地示例历史的展示方式' })
          }}
          onOpen={handleOpenHistory}
          onClear={handleClearHistory}
          onRestore={handleRestoreHistory}
        />
      ) : (
        <>
          <div className="xhs-ref-modebar">
            <div className="xhs-ref-modeswitch" role="group" aria-label="工作模式">
              {(['quick', 'wizard', 'advanced'] as const).map((item) => {
                const Icon = MODE_ICON[item]
                return (
                  <button
                    key={item}
                    type="button"
                    aria-pressed={mode === item}
                    className={mode === item ? 'is-active' : ''}
                    onClick={() => handleModeChange(item)}
                  >
                    <Icon size={13} aria-hidden="true" /> {MODE_LABEL[item]}
                  </button>
                )
              })}
            </div>
            <p className="xhs-ref-modehint">{MODE_HINT[mode]}</p>
          </div>

          {mode === 'quick' && (
            <XhsQuickPanel
              notify={notify}
              onOpenAdvanced={() => {
                handleModeChange('advanced')
              }}
            />
          )}
          {mode === 'wizard' && (
            <XhsWizardPanel
              notify={notify}
              onComplete={handleWizardComplete}
              onExitToStudio={() => handleModeChange('advanced')}
              onOpenHistory={() => handleViewChange('history')}
            />
          )}
          {mode === 'advanced' && (
            <XhsAdvancedPanel
              key={studioKey}
              seed={studioSeed}
              notify={notify}
              onSaveHistory={handleSaveHistory}
              onGoWizard={() => handleModeChange('wizard')}
            />
          )}
        </>
      )}

      <footer className="xhs-ref-footer">
        <span>
          UI 预览 · 全部产品、人设、笔记与历史均为本地虚构样例；不会调用旧 Agent、接口或模型，不读写浏览器存储，不发起网络请求，不生成或下载真实文件。
        </span>
        <span>样式作用域：.xhs-ref</span>
      </footer>
    </div>
  )
}
