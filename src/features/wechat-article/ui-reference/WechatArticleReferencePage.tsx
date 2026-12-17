import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Copy,
  Edit3,
  Eye,
  FileText,
  History,
  Image as ImageIcon,
  LayoutGrid,
  List,
  Loader2,
  Monitor,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  SearchCheck,
  Send,
  Settings2,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
  XCircle,
} from 'lucide-react'
import './wechat-article-reference.css'
import {
  WECHAT_ARTICLE_TEMPLATES,
  WECHAT_BENCHMARKS,
  WECHAT_COVER_TEMPLATES,
  WECHAT_DEFAULT_PRODUCT_ID,
  WECHAT_DEMO_PERSONA,
  WECHAT_DEMO_PRODUCTS,
  WECHAT_DESIGN_THEMES,
  WECHAT_EXPRESSION_OPTIONS,
  WECHAT_FRAMEWORKS,
  WECHAT_HISTORY_ITEMS,
  WECHAT_LENGTH_OPTIONS,
  WECHAT_QUICK_PLACEHOLDER,
  WECHAT_QUICK_SAMPLE_MATERIALS,
  WECHAT_QUICK_SKILL,
  WECHAT_REWRITE_LENGTHS,
  WECHAT_REWRITE_STYLES,
  WECHAT_SAMPLE_AUDIENCE,
  WECHAT_SAMPLE_MATERIAL,
  WECHAT_SAMPLE_TOPIC,
  WECHAT_SKILL_BUILTIN,
  WECHAT_SKILL_CUSTOM_SAMPLE,
  WECHAT_TOPIC_STYLES,
  WECHAT_VOICE_OPTIONS,
  WECHAT_WIZARD_PRESET_REQUIREMENTS,
  WECHAT_WIZARD_STEPS,
  buildWechatAdvancedDraft,
  buildWechatAdvancedSample,
  buildWechatAngles,
  buildWechatLocalDraft,
  buildWechatRewriteSample,
  buildWechatSkillDraft,
  buildWechatWizardOutline,
  buildWechatWizardResult,
  clampWechatImageCount,
  createDefaultWechatBrief,
  createDefaultWechatWizardConfig,
  layoutWechatArticle,
  pickWechatIdea,
  splitWechatInline,
  validateWechatLayout,
  wechatArtworkById,
  wechatBenchmarkById,
  wechatCoverTemplateById,
  wechatFrameworkById,
  wechatFrameworkStructureText,
  wechatHistoryItemToDraft,
  wechatImageIds,
  wechatLayoutSummary,
  wechatPlainText,
  wechatPreviewNotice,
  wechatProductById,
  wechatThemeById,
  wechatWizardStepLabel,
  type WechatAngle,
  type WechatBrief,
  type WechatContentMode,
  type WechatCreationOrigin,
  type WechatDevice,
  type WechatDraftGenerator,
  type WechatExpressionStyle,
  type WechatHistoryItem,
  type WechatLayoutBlock,
  type WechatLayoutPreview,
  type WechatLayoutSkill,
  type WechatLayoutView,
  type WechatMaterialItem,
  type WechatNoticeLevel,
  type WechatOutlineImagePlan,
  type WechatQuickDraft,
  type WechatReferenceNotice,
  type WechatRewriteStyle,
  type WechatStageView,
  type WechatThemeId,
  type WechatWizardCustomConfig,
  type WechatWizardOutline,
  type WechatWizardResult,
  type WechatWizardStep,
  type WechatWorkMode,
} from './model.ts'

type Notify = (
  action: string,
  target?: string,
  options?: { effect?: string; level?: WechatNoticeLevel },
) => void

interface StudioSeed {
  title: string
  content: string
  images: string[]
  tags: string[]
  mode: WechatContentMode
  themeId?: WechatThemeId
  originLabel: string
}

interface SaveHistoryPayload {
  title: string
  content: string
  mode: WechatContentMode
  themeId: WechatThemeId
  images: string[]
  tags: string[]
  frameworkName: string
}

const MODE_LABEL: Record<WechatWorkMode, string> = {
  quick: '快捷创作',
  wizard: '爆款复刻',
  advanced: '灵感创作',
}

const MODE_HINT: Record<WechatWorkMode, string> = {
  quick: '产品记忆 + 一个想法，得到长文草稿、内容框架与三套公众号排版主题示例',
  wizard: '六步向导：从对标长文或主题灵感到示例成稿',
  advanced: '两栏工作台：左侧按微信/网页与主题预览，右侧准备素材、人设与生成',
}

const MODE_ICON: Record<WechatWorkMode, typeof Sparkles> = {
  quick: Sparkles,
  wizard: Wand2,
  advanced: Edit3,
}

const STYLE_ICON: Record<WechatExpressionStyle, typeof Sparkles> = {
  dry_goods: ClipboardList,
  seeding: Sparkles,
  story: BookOpen,
  review: SearchCheck,
}

function Artwork({ id, className = '' }: { id: string; className?: string }) {
  const art = wechatArtworkById(id)
  return (
    <div className={`wx-ref-art wx-ref-art--${art.tone} ${className}`.trim()} role="img" aria-label={art.label}>
      <span className="wx-ref-art__orb" aria-hidden="true" />
      <span className="wx-ref-art__label">{art.label}</span>
      <span className="wx-ref-art__caption">{art.caption}</span>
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
      className={`wx-ref-switch${checked ? ' is-on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="wx-ref-switch__thumb" aria-hidden="true" />
    </button>
  )
}

/** 把 **加粗** 与普通文字安全渲染为 React 节点；尖括号等字符原样显示为文本。 */
function RichText({ text }: { text: string }) {
  const segments = splitWechatInline(text)
  return (
    <div className="wx-ref-richtext">
      {segments.map((segment, index) =>
        segment.bold ? <strong key={index}>{segment.text}</strong> : <span key={index}>{segment.text}</span>,
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 公众号排版预览：由结构化数据直接渲染，不拼接 HTML 字符串              */
/* ------------------------------------------------------------------ */

function ThemeDots() {
  return (
    <span className="wx-ref-theme-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  )
}

function WechatLayoutPreviewView({ layout, compact }: { layout: WechatLayoutPreview; compact?: boolean }) {
  let headingSeen = 0
  const eyebrow =
    layout.themeId === 'graphite-minimal' ? 'SHARE' : layout.themeId === 'olive-journal' ? '内刊手记 · NOTE' : '推荐文章'

  const renderBlock = (block: WechatLayoutBlock, index: number) => {
    if (block.type === 'heading') {
      if (block.level === 1) return null
      if (block.level === 2) {
        headingSeen += 1
        const num = headingSeen === layout.sectionCount && layout.sectionCount > 1 ? '∞' : String(headingSeen).padStart(2, '0')
        return (
          <section key={index} className="wx-ref-layout-heading">
            <span className="wx-ref-layout-heading__num">{num}</span>
            <h3>{block.text}</h3>
          </section>
        )
      }
      return (
        <h4 key={index} className="wx-ref-layout-subhead">
          {block.text}
        </h4>
      )
    }
    if (block.type === 'paragraph') {
      return (
        <p key={index} className="wx-ref-layout-paragraph">
          <RichText text={block.text} />
        </p>
      )
    }
    if (block.type === 'quote') {
      return (
        <blockquote key={index} className="wx-ref-layout-quote">
          <RichText text={block.text} />
        </blockquote>
      )
    }
    if (block.type === 'list') {
      return (
        <div key={index} className="wx-ref-layout-list">
          {block.items.map((item, itemIndex) => (
            <p key={itemIndex} className="wx-ref-layout-listitem">
              <span className="wx-ref-layout-marker">{block.ordered ? `${itemIndex + 1}.` : '·'}</span>
              <RichText text={item} />
            </p>
          ))}
        </div>
      )
    }
    return <hr key={index} className="wx-ref-layout-hr" />
  }

  return (
    <article className={`wx-ref-layout wx-ref-layout--${layout.themeId}${compact ? ' is-compact' : ''}`}>
      <header className="wx-ref-layout-header">
        <span className="wx-ref-layout-eyebrow">{eyebrow}</span>
        <h2>{layout.title}</h2>
        {layout.subtitle && <p>{layout.subtitle}</p>}
      </header>
      <div className="wx-ref-layout-body">{layout.blocks.map(renderBlock)}</div>
      {layout.authorName && (
        <footer className="wx-ref-layout-footer">作者：{layout.authorName}</footer>
      )}
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* 快捷创作（公众号快捷 WechatQuickScreen 的独立 UI 参考实现）          */
/* ------------------------------------------------------------------ */

function WechatQuickPanel({ notify, onOpenAdvanced }: { notify: Notify; onOpenAdvanced: () => void }) {
  const [productId, setProductId] = useState(WECHAT_DEFAULT_PRODUCT_ID)
  const [input, setInput] = useState('')
  const [materials, setMaterials] = useState<WechatMaterialItem[]>([])
  const [frameworkId, setFrameworkId] = useState('')
  const [themeId, setThemeId] = useState<WechatThemeId>('red-white')
  const [skill, setSkill] = useState<WechatLayoutSkill>(() => ({
    ...WECHAT_SKILL_BUILTIN,
  }))
  const [generating, setGenerating] = useState<WechatDraftGenerator | null>(null)
  const [draft, setDraft] = useState<WechatQuickDraft | null>(null)
  const ideaRoundRef = useRef(0)
  const materialRoundRef = useRef(0)
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const product = wechatProductById(productId)
  const framework = wechatFrameworkById(frameworkId)
  const theme = wechatThemeById(themeId)

  const layout = useMemo(
    () => (draft ? layoutWechatArticle(draft.markdown, themeId, WECHAT_DEMO_PERSONA.name) : null),
    [draft, themeId],
  )
  const summary = layout ? wechatLayoutSummary(layout) : ''
  const check = layout ? validateWechatLayout(layout) : null

  const handlePickIdea = () => {
    const idea = pickWechatIdea(ideaRoundRef.current)
    ideaRoundRef.current += 1
    setInput(idea)
    notify('从示例选题取题', idea, { effect: '已把一条示例选题填入输入框，可以改一改再生成' })
  }

  const handleAddMaterial = () => {
    if (materials.length >= WECHAT_QUICK_SAMPLE_MATERIALS.length) {
      notify('上传资料', product.name, { effect: '示例资料已全部添加，可先移除某条再试', level: 'info' })
      return
    }
    const sample = WECHAT_QUICK_SAMPLE_MATERIALS[materialRoundRef.current % WECHAT_QUICK_SAMPLE_MATERIALS.length]
    materialRoundRef.current += 1
    setMaterials((prev) => [...prev, { ...sample, id: `${sample.id}-${materialRoundRef.current}` }])
    notify('上传资料', sample.label, {
      effect: '已登记一条本地虚构资料作为写作素材；不会打开或读取本机文件，也不会真实上传',
    })
  }

  const handleToggleSkill = () => {
    const next = skill.builtin ? { ...WECHAT_SKILL_CUSTOM_SAMPLE } : { ...WECHAT_SKILL_BUILTIN }
    setSkill(next)
    notify(next.builtin ? '恢复内置排版 Skill' : '上传 Skill 文件', next.name, {
      effect: next.builtin
        ? '已恢复内置 gzh-design 示例主题'
        : '已登记一份本地虚构 Skill（不读取本机文件）；排版仍按内置三套主题示例展示',
    })
  }

  const handleCopy = (target: string) => {
    notify('复制预览', target, { effect: '已展示待复制内容的预览反馈；UI 预览不会写入系统剪贴板' })
  }

  const handleGenerate = (generator: WechatDraftGenerator) => {
    if (generating) return
    let requestText = input.trim()
    let autoPicked = false
    if (!requestText && materials.length === 0) {
      requestText = pickWechatIdea(ideaRoundRef.current)
      ideaRoundRef.current += 1
      autoPicked = true
      setInput(requestText)
    }
    setGenerating(generator)
    notify(generator === 'skill' ? '生成并排版' : '本地草稿预览', product.name, {
      effect:
        generator === 'skill'
          ? '正在用本地示例组织长文并套用排版主题…'
          : '正在用本地草稿规则生成 Markdown 并套用排版主题…',
    })
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      const next =
        generator === 'skill'
          ? buildWechatSkillDraft({ productId, frameworkId, topic: requestText })
          : buildWechatLocalDraft({ productId, frameworkId, topic: requestText })
      setDraft(next)
      setGenerating(null)
      notify(generator === 'skill' ? '生成并排版' : '本地草稿预览', next.title, {
        effect:
          generator === 'skill'
            ? `已载入本地示例成稿（${next.frameworkName || '默认结构'}）并按「${theme.name}」主题排版${autoPicked ? '，已自动取题' : ''}`
            : `已载入本地草稿（${next.frameworkName || '默认结构'}）并按「${theme.name}」主题排版预览`,
        level: 'success',
      })
    }, 520)
  }

  return (
    <section className="wx-ref-quick" aria-label="公众号快捷创作">
      <div className="wx-ref-quick-top">
        <div className="wx-ref-field-row">
          <span className="wx-ref-label">产品记忆</span>
          <select
            className="wx-ref-select"
            aria-label="选择产品"
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value)
              const next = wechatProductById(event.target.value)
              notify('选择产品记忆', next.name, {
                effect: next.memoryReady
                  ? '已选用该产品的本地虚构记忆'
                  : '该产品为缺资料示例，会以通用文案口径生成示例',
              })
            }}
          >
            {WECHAT_DEMO_PRODUCTS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <span className="wx-ref-chip wx-ref-chip--accent">自动匹配</span>
          {!product.memoryReady && <span className="wx-ref-hint wx-ref-hint--warn">缺资料示例</span>}
        </div>
        <div className="wx-ref-field-row">
          <span className="wx-ref-label">人设</span>
          <span className="wx-ref-skill-name">
            {WECHAT_DEMO_PERSONA.name}
            <em className="wx-ref-skill-tag">{WECHAT_DEMO_PERSONA.account}</em>
          </span>
          <span className="wx-ref-muted">{WECHAT_DEMO_PERSONA.tone}</span>
        </div>
        <div className="wx-ref-field-row">
          <span className="wx-ref-label">内容 Skill</span>
          <span className="wx-ref-skill-name">
            {WECHAT_QUICK_SKILL.name}
            <em className="wx-ref-skill-tag">{WECHAT_QUICK_SKILL.tag}</em>
          </span>
          <span className="wx-ref-muted">{WECHAT_QUICK_SKILL.description}</span>
        </div>
        <div className="wx-ref-field-row">
          <span className="wx-ref-label">排版 Skill</span>
          <span className="wx-ref-skill-name">
            {skill.name}
            {skill.builtin ? (
              <em className="wx-ref-skill-tag">内置 · gzh-design</em>
            ) : (
              <em className="wx-ref-skill-tag wx-ref-skill-tag--custom">已上传 · 示例</em>
            )}
          </span>
          <button type="button" className="wx-ref-tool" onClick={handleToggleSkill}>
            {skill.builtin ? <Upload size={13} aria-hidden="true" /> : <RotateCcw size={13} aria-hidden="true" />}
            {skill.builtin ? '上传 Skill 文件' : '恢复内置'}
          </button>
          <span className="wx-ref-muted">
            {skill.builtin
              ? '按 gzh-design 主题规范排版（编号章节、下划线标记、作者署名）'
              : `已登记「${skill.name}」，当前仍按内置 gzh-design 三套主题排版`}
          </span>
        </div>
      </div>

      <div className="wx-ref-compose">
        <div className="wx-ref-compose-toolbar">
          <button type="button" className="wx-ref-tool" onClick={handleAddMaterial}>
            <Upload size={14} aria-hidden="true" /> 上传资料
          </button>
          <button type="button" className="wx-ref-tool wx-ref-tool--accent" onClick={handlePickIdea}>
            <Wand2 size={14} aria-hidden="true" /> 没有想法？让 AI 帮我选
          </button>
        </div>

        <textarea
          className="wx-ref-textarea"
          aria-label="公众号文章想写什么"
          rows={4}
          maxLength={1000}
          placeholder={WECHAT_QUICK_PLACEHOLDER}
          value={input}
          onChange={(event) => setInput(event.target.value)}
        />

        {materials.length > 0 && (
          <ul className="wx-ref-materials" aria-label="已添加素材">
            {materials.map((item) => (
              <li key={item.id} className="wx-ref-material">
                <span className="wx-ref-material__kind">资料</span>
                <span className="wx-ref-material__label" title={item.content ?? item.label}>
                  {item.label}
                </span>
                <button
                  type="button"
                  className="wx-ref-iconbtn"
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

        <div className="wx-ref-compose-grid">
          <div className="wx-ref-compose-block">
            <div className="wx-ref-label-row">
              <span className="wx-ref-label">内容框架</span>
              <span className="wx-ref-muted">可选，决定章节骨架</span>
            </div>
            <div className="wx-ref-chips" role="radiogroup" aria-label="公众号内容框架">
              <button
                type="button"
                role="radio"
                aria-checked={frameworkId === ''}
                className={`wx-ref-chipbtn${frameworkId === '' ? ' is-active' : ''}`}
                onClick={() => setFrameworkId('')}
              >
                不指定
              </button>
              {WECHAT_FRAMEWORKS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={frameworkId === item.id}
                  className={`wx-ref-chipbtn${frameworkId === item.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setFrameworkId(item.id)
                    notify('选择内容框架', item.name, { effect: `示例章节：${wechatFrameworkStructureText(item)}` })
                  }}
                >
                  {item.name}
                </button>
              ))}
            </div>
            {framework && (
              <div className="wx-ref-framework-desc">
                <span>{framework.suitableFor}</span>
                <strong>{wechatFrameworkStructureText(framework)}</strong>
              </div>
            )}
          </div>

          <div className="wx-ref-compose-block">
            <div className="wx-ref-label-row">
              <span className="wx-ref-label">排版主题</span>
              <span className="wx-ref-muted">{theme.name} · 切换后实时重排</span>
            </div>
            <div className="wx-ref-chips" role="radiogroup" aria-label="公众号排版主题">
              {WECHAT_DESIGN_THEMES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={themeId === item.id}
                  className={`wx-ref-chipbtn wx-ref-theme-chip${themeId === item.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setThemeId(item.id)
                    if (draft) notify('切换排版主题', item.name, { effect: '已用该主题重新渲染当前示例排版' })
                  }}
                >
                  <span className="wx-ref-theme-dot" style={{ background: item.swatch }} aria-hidden="true" />
                  {item.name}
                </button>
              ))}
            </div>
            <div className="wx-ref-framework-desc">
              <span>{theme.desc}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="wx-ref-submit-row">
        <button
          type="button"
          className="wx-ref-btn wx-ref-btn--primary wx-ref-btn--lg"
          onClick={() => handleGenerate('skill')}
          disabled={generating !== null}
        >
          {generating === 'skill' ? (
            <>
              <Loader2 size={15} className="wx-ref-spin" aria-hidden="true" /> 正在生成并排版…
            </>
          ) : (
            <>
              <Sparkles size={15} aria-hidden="true" /> 生成并排版
            </>
          )}
        </button>
        <button
          type="button"
          className="wx-ref-btn wx-ref-btn--outline"
          onClick={() => handleGenerate('local-draft')}
          disabled={generating !== null}
        >
          {generating === 'local-draft' ? (
            <>
              <Loader2 size={15} className="wx-ref-spin" aria-hidden="true" /> 正在生成本地草稿…
            </>
          ) : (
            <>
              <FileText size={14} aria-hidden="true" /> 本地草稿预览
            </>
          )}
        </button>
        <button type="button" className="wx-ref-linkbtn" onClick={onOpenAdvanced}>
          <Settings2 size={14} aria-hidden="true" /> 高级设置（原公众号工作台）
        </button>
      </div>
      <p className="wx-ref-hint">
        内容由 wechat-article-workflow 快速模式生成，排版按 gzh-design 三套主题演示；「本地草稿预览」走规则骨架并明示为 local-draft。结果为待确认初稿，发布前请作者核对事实和口吻。此处全程为本地示例。
      </p>

      {draft && layout && check ? (
        <div className="wx-ref-result" aria-live="polite">
          <div className="wx-ref-result-head">
            <div>
              <div className="wx-ref-result-title">
                {draft.title}
                {draft.frameworkName ? ` · ${draft.frameworkName}` : ''} · {layout.themeName}
              </div>
              <div className="wx-ref-muted">
                {draft.generator === 'skill'
                  ? '公众号 · wechat-article-workflow 快速模式成稿 · gzh-design 排版 · 待确认初稿（本地示例）'
                  : '公众号 · 本地草稿（仅供排版预览；正式生成请使用 Skill）'}
              </div>
            </div>
            <div className="wx-ref-result-actions">
              <button
                type="button"
                className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm"
                onClick={() => handleCopy(draft.title)}
              >
                <Copy size={13} aria-hidden="true" /> 一键复制到公众号
              </button>
            </div>
          </div>

          <div className={`wx-ref-check${check.valid ? ' is-ok' : ' is-bad'}`} role="status">
            {check.valid ? (
              <CheckCircle2 size={15} aria-hidden="true" />
            ) : (
              <XCircle size={15} aria-hidden="true" />
            )}
            <span>{summary}</span>
            {check.warnings.length > 0 && <em>提示：{check.warnings.join('；')}</em>}
          </div>

          <div className="wx-ref-preview-label">排版预览（复制后在公众号编辑器里粘贴，效果一致 · 示例）</div>
          <div className="wx-ref-preview-shell">
            <WechatLayoutPreviewView layout={layout} compact />
          </div>

          <details className="wx-ref-md">
            <summary>查看 Markdown 原文</summary>
            <div className="wx-ref-md-actions">
              <button
                type="button"
                className="wx-ref-btn wx-ref-btn--ghost wx-ref-btn--sm"
                onClick={() => handleCopy(`${draft.title} 的 Markdown`)}
              >
                <Copy size={13} aria-hidden="true" /> 复制 Markdown
              </button>
            </div>
            <pre>{draft.markdown}</pre>
          </details>
        </div>
      ) : (
        <div className="wx-ref-emptystate wx-ref-emptystate--inline">
          <div className="wx-ref-emptystate__icon">
            <FileText size={22} aria-hidden="true" />
          </div>
          <div>
            <h3>还没有公众号示例结果</h3>
            <p>
              写一句观点、客户故事或资料要点，点「生成并排版」查看 wechat-article-workflow 示例成稿；也可以点「本地草稿预览」查看规则骨架草稿。两者都会套用上方所选的排版主题。
            </p>
            <div className="wx-ref-emptystate__actions">
              <button
                type="button"
                className="wx-ref-btn wx-ref-btn--soft wx-ref-btn--sm"
                disabled={generating !== null}
                onClick={() => handleGenerate('local-draft')}
              >
                <FileText size={13} aria-hidden="true" /> 先预览一版本地草稿
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* 爆款复刻向导                                                        */
/* ------------------------------------------------------------------ */

function WechatWizardPanel({
  notify,
  onComplete,
  onExitToStudio,
  onOpenHistory,
}: {
  notify: Notify
  onComplete: (result: WechatWizardResult) => void
  onExitToStudio: () => void
  onOpenHistory: () => void
}) {
  const [step, setStep] = useState<WechatWizardStep>('search')
  const [origin, setOrigin] = useState<WechatCreationOrigin>('benchmark_clone')
  const [keyword, setKeyword] = useState('')
  const [collected, setCollected] = useState(false)
  const [selectedBenchmarkId, setSelectedBenchmarkId] = useState('')
  const [topic, setTopic] = useState('')
  const [topicStyle, setTopicStyle] = useState('dry_goods')
  const [angles, setAngles] = useState<WechatAngle[]>([])
  const [selectedAngleId, setSelectedAngleId] = useState('')
  const [templateId, setTemplateId] = useState('editorial-cover')
  const [config, setConfig] = useState<WechatWizardCustomConfig>(() => createDefaultWechatWizardConfig())
  const [outline, setOutline] = useState<WechatWizardOutline | null>(null)
  const [selectedTitle, setSelectedTitle] = useState('')
  const [generating, setGenerating] = useState(false)
  const [done, setDone] = useState(false)
  const [pendingResult, setPendingResult] = useState<WechatWizardResult | null>(null)
  const [finalResult, setFinalResult] = useState<WechatWizardResult | null>(null)

  const benchmark = wechatBenchmarkById(selectedBenchmarkId)
  const template = wechatCoverTemplateById(templateId)
  const activeAngle = angles.find((item) => item.id === selectedAngleId) ?? null
  const stepIndex = WECHAT_WIZARD_STEPS.findIndex((item) => item.key === step)

  const canNavigateTo = useCallback(
    (target: WechatWizardStep): boolean => {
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
        effect: '已拼装 4 张本地示例配图与长文示例成稿，可点击「立即进入创作画布」',
        level: 'success',
      })
    }, 680)
    return () => window.clearTimeout(timer)
  }, [generating, pendingResult, notify])

  const goStep = (target: WechatWizardStep) => {
    if (target === step) return
    if (!canNavigateTo(target)) {
      notify('步骤提示', wechatWizardStepLabel(target, origin), {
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

  const resetForOrigin = (next: WechatCreationOrigin) => {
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
      effect: '已抓到 3 篇本地虚构示例文章；不会连接平台或真实采集',
    })
  }

  const pickBenchmark = (id: string) => {
    setSelectedBenchmarkId(id)
    setCollected(true)
    setOutline(null)
    const item = wechatBenchmarkById(id)
    if (item) notify('选择爆款样本', item.title, { effect: '已选定对标示例，AI 将以此为基准演示拆解与重绘' })
  }

  const goIdeationAngles = () => {
    const nextTopic = topic.trim()
    if (!nextTopic) {
      notify('AI 主题策划', undefined, { effect: '请先写下这篇文章想写的主题', level: 'warn' })
      return
    }
    const nextAngles = buildWechatAngles(nextTopic)
    setAngles(nextAngles)
    setSelectedAngleId(nextAngles[0]?.id ?? '')
    setOutline(null)
    setStep('benchmark')
    notify('策划示例切入点', nextTopic, { effect: '已按主题策划 3 个本地示例切入点，默认选中第一个' })
  }

  const goCustomNext = () => {
    const nextOutline = buildWechatWizardOutline({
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
    const next = buildWechatWizardOutline({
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
      notify('生成长文', undefined, { effect: '请先生成或补全内容规划', level: 'warn' })
      return
    }
    const next = buildWechatWizardResult({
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
    notify('开始示例生成', next.title, { effect: '正在本地拼装示例长文成稿与 4 张配图，不调用真实模型' })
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
    const next = buildWechatWizardResult({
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

  const renderImagePlan = (plan: WechatOutlineImagePlan) => (
    <div key={plan.index} className="wx-ref-imageplan">
      <Artwork id={wechatImageIds(1, plan.index - 1)[0]} className="wx-ref-imageplan__art" />
      <div>
        <div className="wx-ref-label-row">
          <strong>{plan.badgeText || `第 ${plan.index} 页`}</strong>
          <span className="wx-ref-chip">{plan.role === 'cover' ? '封面' : `section ${plan.sectionIndex ?? ''}`}</span>
        </div>
        <p className="wx-ref-imageplan__title">{plan.titleText || '留白收尾页'}</p>
        <p className="wx-ref-muted">{plan.supportingText}</p>
        <p className="wx-ref-muted">画面：{plan.visualDescription}</p>
      </div>
    </div>
  )

  return (
    <section className="wx-ref-wizard" aria-label="公众号爆款复刻向导">
      <div className="wx-ref-wizard-top">
        <div>
          <span className="wx-ref-kicker">爆款复刻 · 六步向导</span>
          <h2>从一篇对标长文，走到可继续编辑的公众号示例成稿</h2>
        </div>
        <div className="wx-ref-wizard-links">
          <button type="button" className="wx-ref-btn wx-ref-btn--ghost wx-ref-btn--sm" onClick={onOpenHistory}>
            <History size={13} aria-hidden="true" /> 查看历史样张
          </button>
          <button type="button" className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm" onClick={onExitToStudio}>
            <Edit3 size={13} aria-hidden="true" /> 跳过向导，直接进入灵感创作
          </button>
        </div>
      </div>

      <nav className="wx-ref-stepdock" aria-label="爆款复刻步骤">
        {WECHAT_WIZARD_STEPS.map((item, index) => {
          const active = step === item.key
          const completed = stepIndex > index
          const reachable = canNavigateTo(item.key)
          return (
            <button
              key={item.key}
              type="button"
              className={`wx-ref-step${active ? ' is-active' : ''}${completed ? ' is-done' : ''}`}
              aria-current={active ? 'step' : undefined}
              disabled={!reachable && !active}
              title={item.hint}
              onClick={() => goStep(item.key)}
            >
              <span className="wx-ref-step__num">{completed ? <Check size={12} aria-hidden="true" /> : index + 1}</span>
              <span>{wechatWizardStepLabel(item.key, origin)}</span>
            </button>
          )
        })}
      </nav>

      {step === 'search' && (
        <div className="wx-ref-wizard-panel">
          <div className="wx-ref-origin-grid" role="radiogroup" aria-label="创作起点">
            <button
              type="button"
              role="radio"
              aria-checked={origin === 'benchmark_clone'}
              className={`wx-ref-origin${origin === 'benchmark_clone' ? ' is-active' : ''}`}
              onClick={() => resetForOrigin('benchmark_clone')}
            >
              <span className="wx-ref-origin__icon">
                <Wand2 size={18} aria-hidden="true" />
              </span>
              <strong>爆款复刻</strong>
              <p>选一篇已经验证过的对标长文，拆结构、换主题、重新配图。</p>
              <span className="wx-ref-linktext">已有对标文章 →</span>
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={origin === 'topic_ideation'}
              className={`wx-ref-origin${origin === 'topic_ideation' ? ' is-active' : ''}`}
              onClick={() => resetForOrigin('topic_ideation')}
            >
              <span className="wx-ref-origin__icon">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <strong>AI 主题灵感</strong>
              <p>只给一个想写的主题，先策划 3 个切入点，再搭内容结构。</p>
              <span className="wx-ref-linktext">我有想写的主题 →</span>
            </button>
          </div>

          {origin === 'benchmark_clone' ? (
            <div className="wx-ref-wizard-card">
              <div className="wx-ref-card-head">
                <div>
                  <h3>先确定对标内容</h3>
                  <p>输入关键词模拟搜索，或直接从示例爆款里挑一篇。所有样本均为本地虚构。</p>
                </div>
                <span className="wx-ref-chip">步骤 1 / 6</span>
              </div>
              <div className="wx-ref-inline-form">
                <input
                  className="wx-ref-input"
                  aria-label="搜索关键词或粘贴文章链接"
                  placeholder="例如：小团队周会 / 选题库整理 / 粘贴文章链接"
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                />
                <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={handleCollect}>
                  <RefreshCw size={14} aria-hidden="true" /> 采集 3 篇示例爆款
                </button>
              </div>
              {collected && (
                <p className="wx-ref-callout">
                  <Check size={14} aria-hidden="true" /> 已收集 {WECHAT_BENCHMARKS.length} 篇示例文章。下一步可以挑选一篇作为对标样本。
                </p>
              )}
              <div className="wx-ref-quickpicks" aria-label="直接选择示例爆款">
                {WECHAT_BENCHMARKS.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`wx-ref-quickpick${selectedBenchmarkId === item.id ? ' is-active' : ''}`}
                    onClick={() => pickBenchmark(item.id)}
                  >
                    <Artwork id={wechatImageIds(1, index)[0]} className="wx-ref-quickpick__art" />
                    <span>
                      <strong>{item.title}</strong>
                      <em>
                        {item.author} · {item.tag}
                      </em>
                    </span>
                  </button>
                ))}
              </div>
              <div className="wx-ref-wizard-footer">
                <span className="wx-ref-muted">
                  {selectedBenchmarkId ? `已选：${benchmark?.title}` : '先点上方「采集 3 篇示例爆款」，或直接选一篇示例。'}
                </span>
                <button
                  type="button"
                  className="wx-ref-btn wx-ref-btn--primary"
                  disabled={!collected}
                  onClick={() => goStep('benchmark')}
                >
                  下一步：挑选爆款 <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="wx-ref-wizard-card">
              <div className="wx-ref-card-head">
                <div>
                  <h3>写下主题灵感</h3>
                  <p>不需要先找对标文章，AI 会围绕主题策划 3 个不同切入点。</p>
                </div>
                <span className="wx-ref-chip">步骤 1 / 6</span>
              </div>
              <label className="wx-ref-form-row">
                <span className="wx-ref-label">想写的主题或灵感</span>
                <textarea
                  className="wx-ref-textarea"
                  rows={3}
                  maxLength={120}
                  placeholder="例如：为什么小团队的选题会，总是开成进度汇报？"
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                />
              </label>
              <div className="wx-ref-form-row">
                <span className="wx-ref-label">表达风格</span>
                <div className="wx-ref-chips" role="radiogroup" aria-label="表达风格">
                  {WECHAT_TOPIC_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      role="radio"
                      aria-checked={topicStyle === style.id}
                      className={`wx-ref-chipbtn${topicStyle === style.id ? ' is-active' : ''}`}
                      onClick={() => setTopicStyle(style.id)}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="wx-ref-wizard-footer">
                <span className="wx-ref-muted">已填写 {topic.length} / 120 字</span>
                <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={goIdeationAngles}>
                  下一步：AI 策划切入点 <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 'benchmark' && origin === 'benchmark_clone' && (
        <div className="wx-ref-wizard-panel">
          <div className="wx-ref-card-head">
            <div>
              <span className="wx-ref-kicker">步骤 2 / 6 · 选择爆款</span>
              <h3>「{keyword.trim() || '示例关键词'}」· 抓到 {WECHAT_BENCHMARKS.length} 篇潜力爆款</h3>
              <p>点击卡片选定对标文章，后续会以此为基准做示例拆解与重绘。</p>
            </div>
            <span className="wx-ref-chip">{selectedBenchmarkId ? '已选中 1 篇' : '尚未选择'}</span>
          </div>
          <div className="wx-ref-benchmark-grid">
            {WECHAT_BENCHMARKS.map((item, index) => {
              const active = selectedBenchmarkId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  className={`wx-ref-benchmark${active ? ' is-active' : ''}`}
                  onClick={() => pickBenchmark(item.id)}
                >
                  <div className="wx-ref-benchmark__cover">
                    <Artwork id={wechatImageIds(1, index)[0]} className="wx-ref-benchmark__art" />
                    <span className="wx-ref-benchmark__tag">{item.tag}</span>
                    {active && (
                      <span className="wx-ref-benchmark__check">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    )}
                    <div className="wx-ref-benchmark__metrics">
                      <span>阅读 {item.reads}</span>
                      <span>♥ {item.likes}</span>
                    </div>
                  </div>
                  <div className="wx-ref-benchmark__body">
                    <h3>{item.title}</h3>
                    <p>{item.excerpt}</p>
                    <div className="wx-ref-muted">{item.author} · 示例数据</div>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="wx-ref-wizard-footer">
            <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={() => setStep('search')}>
              <ArrowLeft size={14} aria-hidden="true" /> 重新搜索
            </button>
            <span className="wx-ref-muted">
              {benchmark ? `已选中：${benchmark.title}` : '请点击上方卡片选择一篇文章'}
            </span>
            <button
              type="button"
              className="wx-ref-btn wx-ref-btn--primary"
              disabled={!selectedBenchmarkId}
              onClick={() => goStep('template')}
            >
              下一步：选择版式模板 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'benchmark' && origin === 'topic_ideation' && (
        <div className="wx-ref-wizard-panel">
          <div className="wx-ref-card-head">
            <div>
              <span className="wx-ref-kicker">步骤 2 / 6 · 策划切入点</span>
              <h3>针对主题「{topic.trim()}」，AI 策划了 3 个示例角度</h3>
              <p>点击挑选切入点，后续大纲会引用该角度。</p>
            </div>
            <span className="wx-ref-chip">{angles.length} 个示例角度</span>
          </div>
          <div className="wx-ref-angle-grid">
            {angles.map((angle, index) => {
              const active = selectedAngleId === angle.id
              return (
                <button
                  key={angle.id}
                  type="button"
                  aria-pressed={active}
                  className={`wx-ref-angle${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedAngleId(angle.id)
                    notify('选择切入点', angle.title, { effect: '已选用该示例切入点，下一步可继续选择版式模板' })
                  }}
                >
                  <div className="wx-ref-angle__top">
                    <span className="wx-ref-angle__num">{index + 1}</span>
                    {active && (
                      <span className="wx-ref-angle__check">
                        <Check size={13} aria-hidden="true" /> 已选
                      </span>
                    )}
                  </div>
                  <h3>{angle.title}</h3>
                  <p>{angle.desc}</p>
                  <div className="wx-ref-angle__hook">
                    <span>推荐导语预览</span>
                    {angle.hook}
                  </div>
                </button>
              )
            })}
          </div>
          <div className="wx-ref-wizard-footer">
            <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={() => setStep('search')}>
              <ArrowLeft size={14} aria-hidden="true" /> 修改主题
            </button>
            <span className="wx-ref-muted">已选切入点：{activeAngle?.title ?? '尚未选择'}</span>
            <button
              type="button"
              className="wx-ref-btn wx-ref-btn--primary"
              disabled={!selectedAngleId}
              onClick={() => goStep('template')}
            >
              下一步：选择版式模板 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'template' && (
        <div className="wx-ref-wizard-panel">
          <div className="wx-ref-card-head">
            <div>
              <span className="wx-ref-kicker">步骤 3 / 6 · 选择模板</span>
              <h3>挑一套你喜欢的版式</h3>
              <p>不同模板会改变封面是否生成与示例内页的构图提示。</p>
            </div>
            <span className="wx-ref-chip">公众号长文</span>
          </div>
          <div className="wx-ref-template-grid">
            {WECHAT_COVER_TEMPLATES.map((item, index) => {
              const active = templateId === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  className={`wx-ref-template${active ? ' is-active' : ''}`}
                  onClick={() => {
                    setTemplateId(item.id)
                    notify('选择模板', item.name, { effect: `已选择「${item.name}」作为示例版式` })
                  }}
                >
                  <div className="wx-ref-template__preview">
                    <Artwork id={wechatImageIds(1, index + 1)[0]} className="wx-ref-template__art" />
                    {item.badge && <span className="wx-ref-template__badge">{item.badge}</span>}
                    {active && (
                      <span className="wx-ref-template__check">
                        <Check size={14} aria-hidden="true" />
                      </span>
                    )}
                    <span className="wx-ref-template__ratio">{item.ratio}</span>
                  </div>
                  <div className="wx-ref-template__body">
                    <div className="wx-ref-label-row">
                      <strong>{item.name}</strong>
                      <span className="wx-ref-chip">{item.tagLabel}</span>
                    </div>
                    <p>{item.description}</p>
                  </div>
                </button>
              )
            })}
          </div>
          <div className="wx-ref-wizard-footer">
            <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={() => setStep('benchmark')}>
              <ArrowLeft size={14} aria-hidden="true" /> 上一步
            </button>
            <span className="wx-ref-muted">已选模板：{template.name}</span>
            <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={() => setStep('custom')}>
              下一步：补充调整 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'custom' && (
        <div className="wx-ref-wizard-panel">
          <div className="wx-ref-card-head">
            <div>
              <span className="wx-ref-kicker">步骤 4 / 6 · 其他调整（可选）</span>
              <h3>补充个性化创作要求</h3>
              <p>可按需定制字数、清晰度与专属口吻，不调整也能直接进入内容规划。</p>
            </div>
            <span className="wx-ref-chip">示例配置</span>
          </div>

          <div className="wx-ref-adjust-card">
            <div className="wx-ref-card-head">
              <div>
                <h4>发布正文设置</h4>
                <p>影响文案正文字数与排版符号，不影响图片内文字。</p>
              </div>
              <label className="wx-ref-switch-row">
                <span>使用 Emoji</span>
                <RefSwitch
                  checked={config.useEmoji}
                  label="使用 Emoji"
                  onChange={(checked) => setConfig((prev) => ({ ...prev, useEmoji: checked }))}
                />
              </label>
            </div>
            <div className="wx-ref-chips" role="radiogroup" aria-label="正文字数">
              {(
                [
                  ['300', '短讯干货(500字)'],
                  ['500', '深度分析(1500字)'],
                  ['same_as_original', '和原贴篇幅一致'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={config.wordCount === value}
                  className={`wx-ref-chipbtn${config.wordCount === value ? ' is-active' : ''}`}
                  onClick={() => setConfig((prev) => ({ ...prev, wordCount: value }))}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="wx-ref-adjust-card">
            <div className="wx-ref-card-head">
              <div>
                <h4>视觉配图策略与清晰度</h4>
                <p>采用示例构图重绘，所有图片都只是本地矢量占位。</p>
              </div>
              <label className="wx-ref-switch-row">
                <span>允许继承原图素材</span>
                <RefSwitch
                  checked={config.keepOriginalImages}
                  label="允许继承原图素材"
                  onChange={(checked) => setConfig((prev) => ({ ...prev, keepOriginalImages: checked }))}
                />
              </label>
            </div>
            <div className="wx-ref-option-grid">
              <button
                type="button"
                className={`wx-ref-option${config.imageResolution === 'standard' ? ' is-active' : ''}`}
                aria-pressed={config.imageResolution === 'standard'}
                onClick={() => setConfig((prev) => ({ ...prev, imageResolution: 'standard' }))}
              >
                <strong>标准清晰度 (1K)</strong>
                <span>出图速度快，适合日常高频稳定输出</span>
              </button>
              <button
                type="button"
                className={`wx-ref-option${config.imageResolution === 'high' ? ' is-active' : ''}`}
                aria-pressed={config.imageResolution === 'high'}
                onClick={() => setConfig((prev) => ({ ...prev, imageResolution: 'high' }))}
              >
                <strong>高清画质 (2K 超清)</strong>
                <span>细腻质感与清晰大字，适合头图与重点页</span>
              </button>
            </div>
          </div>

          <div className="wx-ref-adjust-card">
            <div className="wx-ref-card-head">
              <div>
                <h4>全局内容定制与风格注入</h4>
                <p>输入独特观点、禁用词或个性化语气；仅作文本预览，不发送给模型。</p>
              </div>
            </div>
            <div className="wx-ref-preset-row">
              <span className="wx-ref-muted">快捷灵感：</span>
              {WECHAT_WIZARD_PRESET_REQUIREMENTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className="wx-ref-preset"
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
              className="wx-ref-textarea"
              rows={4}
              maxLength={600}
              aria-label="全局内容要求"
              placeholder="例如：语气克制具体，先给判断再讲做法；不要出现绝对化承诺。"
              value={config.customRequirement}
              onChange={(event) => setConfig((prev) => ({ ...prev, customRequirement: event.target.value }))}
            />
          </div>

          <div className="wx-ref-wizard-footer">
            <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={() => setStep('template')}>
              <ArrowLeft size={14} aria-hidden="true" /> 上一步
            </button>
            <span className="wx-ref-muted">配置只保存在当前页面状态</span>
            <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={goCustomNext}>
              下一步：确认大纲 <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {step === 'outline' && outline && (
        <div className="wx-ref-wizard-panel">
          <div className="wx-ref-card-head">
            <div>
              <span className="wx-ref-kicker">步骤 5 / 6 · 内容规划</span>
              <h3>核对或修改示例大纲</h3>
              <p>下方标题、钩子、段落和结论都可以直接编辑；配图计划由模板与大纲自动派生。</p>
            </div>
            <button type="button" className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm" onClick={replanOutline}>
              <RotateCcw size={13} aria-hidden="true" /> 重新规划示例大纲
            </button>
          </div>

          <div className="wx-ref-outline-grid">
            <div className="wx-ref-outline-main">
              <div className="wx-ref-outline-block">
                <span className="wx-ref-label">备选标题（点选一个作为成稿标题）</span>
                <div className="wx-ref-title-options" role="radiogroup" aria-label="备选标题">
                  {outline.suggestedTitles.map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="radio"
                      aria-checked={selectedTitle === item}
                      className={`wx-ref-title-option${selectedTitle === item ? ' is-active' : ''}`}
                      onClick={() => setSelectedTitle(item)}
                    >
                      <span className="wx-ref-radio-dot" aria-hidden="true" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="wx-ref-outline-block">
                <label className="wx-ref-label" htmlFor="wx-wizard-hook">
                  开篇钩子
                </label>
                <textarea
                  id="wx-wizard-hook"
                  className="wx-ref-textarea"
                  rows={2}
                  value={outline.hook}
                  onChange={(event) => setOutline({ ...outline, hook: event.target.value })}
                />
              </div>

              {outline.sections.map((section, index) => (
                <div key={index} className="wx-ref-outline-section">
                  <div className="wx-ref-label-row">
                    <span className="wx-ref-step__num">{index + 1}</span>
                    <span className="wx-ref-label">章节 {index + 1}</span>
                    <span className="wx-ref-muted">画面：{section.visualDescription}</span>
                  </div>
                  <input
                    className="wx-ref-input"
                    aria-label={`章节 ${index + 1} 标题`}
                    value={section.headline}
                    maxLength={40}
                    onChange={(event) => updateSection(index, { headline: event.target.value })}
                  />
                  <textarea
                    className="wx-ref-textarea"
                    rows={2}
                    aria-label={`章节 ${index + 1} 正文草稿`}
                    value={section.bodyDraft}
                    maxLength={400}
                    onChange={(event) => updateSection(index, { bodyDraft: event.target.value })}
                  />
                </div>
              ))}

              <div className="wx-ref-outline-block">
                <label className="wx-ref-label" htmlFor="wx-wizard-conclusion">
                  结尾收束
                </label>
                <textarea
                  id="wx-wizard-conclusion"
                  className="wx-ref-textarea"
                  rows={2}
                  value={outline.conclusion}
                  onChange={(event) => setOutline({ ...outline, conclusion: event.target.value })}
                />
                <p className="wx-ref-muted">视觉风格：{outline.visualStyle}</p>
              </div>
            </div>

            <aside className="wx-ref-outline-side" aria-label="配图计划">
              <div className="wx-ref-label-row">
                <strong>配图计划</strong>
                <span className="wx-ref-chip">{outline.imagePlans.length} 张</span>
              </div>
              {outline.imagePlans.map(renderImagePlan)}
            </aside>
          </div>

          <div className="wx-ref-wizard-footer">
            <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={() => setStep('custom')}>
              <ArrowLeft size={14} aria-hidden="true" /> 上一步
            </button>
            <span className="wx-ref-muted">已选标题：{selectedTitle || '未选择'}</span>
            <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={startGenerating}>
              <Sparkles size={14} aria-hidden="true" /> 生成长文
            </button>
          </div>
        </div>
      )}

      {step === 'generating' && (
        <div className="wx-ref-wizard-panel">
          {generating ? (
            <div className="wx-ref-runpanel" role="status" aria-live="polite">
              <div className="wx-ref-runpanel__head">
                <span className="wx-ref-runpanel__icon">
                  <Loader2 size={20} className="wx-ref-spin" aria-hidden="true" />
                </span>
                <div>
                  <span className="wx-ref-kicker">步骤 6 / 6 · AI 生成（UI 演示）</span>
                  <h3>正在生成示例长文…</h3>
                  <p>
                    公众号长文 · {template.name} · {outline?.imagePlans.length ?? 0} 张配图
                  </p>
                </div>
              </div>
              <div className="wx-ref-progress" aria-hidden="true">
                <span />
              </div>
              <div className="wx-ref-runpanel__chips">
                <span className="wx-ref-chip">{template.name}</span>
                <span className="wx-ref-chip">{outline?.imagePlans.length ?? 0} 张配图</span>
                <span className="wx-ref-chip">{selectedTitle || '示例标题'}</span>
              </div>
              <div className="wx-ref-runpanel__stage">正在组织示例正文、头图与内页配图（本地模拟，不会调用真实模型）…</div>
              <div className="wx-ref-runpanel__actions">
                <button type="button" className="wx-ref-btn wx-ref-btn--outline" onClick={cancelGenerating}>
                  取消演示生成
                </button>
              </div>
            </div>
          ) : done && finalResult ? (
            <div className="wx-ref-wizard-result" aria-live="polite">
              <div className="wx-ref-card-head">
                <div>
                  <span className="wx-ref-kicker">步骤 6 / 6 · 示例成稿完成</span>
                  <h3>{finalResult.title}</h3>
                  <p>
                    公众号长文 · {finalResult.templateName} · {finalResult.images.length} 张配图 · 本地虚构样例
                  </p>
                </div>
                <span className="wx-ref-chip wx-ref-chip--success">
                  <Check size={12} aria-hidden="true" /> 示例结果
                </span>
              </div>
              <div className="wx-ref-wizard-result__body">
                <div className="wx-ref-wizard-result__art">
                  {finalResult.images.map((id) => (
                    <Artwork key={id} id={id} />
                  ))}
                </div>
                <div className="wx-ref-wizard-result__copy">
                  <RichText text={finalResult.content} />
                  <div className="wx-ref-tags">
                    {finalResult.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="wx-ref-wizard-footer">
                <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={replayGenerating}>
                  <RotateCcw size={14} aria-hidden="true" /> 重新演示生成
                </button>
                <span className="wx-ref-muted">进入后会自动填入标题、正文和示例配图</span>
                <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={() => onComplete(finalResult)}>
                  <Sparkles size={14} aria-hidden="true" /> 立即进入创作画布
                </button>
              </div>
            </div>
          ) : (
            <div className="wx-ref-emptystate">
              <div className="wx-ref-emptystate__icon">
                <Sparkles size={24} aria-hidden="true" />
              </div>
              <div>
                <h3>尚未生成示例结果</h3>
                <p>请先回到内容规划，确认大纲后点击「生成长文」。</p>
                <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={() => setStep('outline')}>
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

function WechatRewriteCompare({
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
  styleId: WechatRewriteStyle['id']
  lengthLabel: string
  onStyleChange: (id: WechatRewriteStyle['id']) => void
  onApply: (title: string, body: string) => void
  onDismiss: () => void
}) {
  const sample = useMemo(() => buildWechatRewriteSample(title, content, styleId), [title, content, styleId])
  const [titleIndex, setTitleIndex] = useState(0)
  const chosenTitle = sample.titles[titleIndex] ?? sample.rewritten.title
  return (
    <div className="wx-ref-rewrite" aria-label="智能改写示例对比">
      <div className="wx-ref-rewrite__head">
        <div>
          <span className="wx-ref-kicker">智能改写 · 本地示例对比</span>
          <h3>保留原意，换一个更抓人的开篇与结构</h3>
          <p>
            风格：{sample.styleLabel} · 长度：{lengthLabel} · 不会将正文发送到任何服务
          </p>
        </div>
        <button type="button" className="wx-ref-iconbtn" aria-label="关闭改写对比" onClick={onDismiss}>
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="wx-ref-rewrite__styles" role="group" aria-label="改写风格">
        {WECHAT_REWRITE_STYLES.map((style) => (
          <button
            key={style.id}
            type="button"
            aria-pressed={styleId === style.id}
            className={`wx-ref-chipbtn${styleId === style.id ? ' is-active' : ''}`}
            onClick={() => onStyleChange(style.id)}
          >
            {style.label}
          </button>
        ))}
      </div>
      <div className="wx-ref-rewrite__titles" role="radiogroup" aria-label="备选标题">
        <span className="wx-ref-label">5 个不同切入点的备选标题</span>
        {sample.titles.map((item, index) => (
          <button
            key={item}
            type="button"
            role="radio"
            aria-checked={titleIndex === index}
            className={`wx-ref-title-option${titleIndex === index ? ' is-active' : ''}`}
            onClick={() => setTitleIndex(index)}
          >
            <span className="wx-ref-radio-dot" aria-hidden="true" />
            <span>{item}</span>
          </button>
        ))}
      </div>
      <div className="wx-ref-rewrite__panes">
        <div className="wx-ref-rewrite__pane">
          <span className="wx-ref-summary-label">原文</span>
          <h4>{sample.original.title}</h4>
          <RichText text={sample.original.body} />
        </div>
        <div className="wx-ref-rewrite__pane is-after">
          <span className="wx-ref-summary-label">改写后（示例）</span>
          <h4>{chosenTitle}</h4>
          <RichText text={sample.rewritten.body} />
        </div>
      </div>
      <div className="wx-ref-wizard-footer">
        <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={onDismiss}>
          先不采用
        </button>
        <span className="wx-ref-muted">应用后会写回左侧编辑器的标题与正文</span>
        <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={() => onApply(chosenTitle, sample.rewritten.body)}>
          <Check size={14} aria-hidden="true" /> 应用到编辑器
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 灵感创作：双栏工作台                                                */
/* ------------------------------------------------------------------ */

const WECHAT_ATTACHMENT_SAMPLES = [
  { id: 'wx-attach-1', label: '客户访谈纪要.md（示例附件）' },
  { id: 'wx-attach-2', label: '产品口径核对清单.pdf（未解析示例）' },
  { id: 'wx-attach-3', label: '流程说明摘录.txt（示例附件）' },
] as const

function WechatAdvancedPanel({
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
  const [contentMode, setContentMode] = useState<WechatContentMode>(seed?.mode ?? 'article')
  const [stageView, setStageView] = useState<WechatStageView>('preview')
  const [title, setTitle] = useState(seed?.title ?? '')
  const [content, setContent] = useState(seed?.content ?? '')
  const [images, setImages] = useState<string[]>(seed ? [...seed.images] : [])
  const [tags, setTags] = useState<string[]>(seed ? [...seed.tags] : [])
  const [brief, setBrief] = useState<WechatBrief>(() => ({
    ...createDefaultWechatBrief(),
    topic: seed?.title ?? '',
    themeId: seed?.themeId ?? 'red-white',
  }))
  const [layoutView, setLayoutView] = useState<WechatLayoutView>('wechat')
  const [device, setDevice] = useState<WechatDevice>('desktop')
  const [prepCollapsed, setPrepCollapsed] = useState(false)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [angles, setAngles] = useState<WechatAngle[]>([])
  const [selectedAngleId, setSelectedAngleId] = useState('')
  const [attachments, setAttachments] = useState<{ id: string; label: string }[]>([])
  const [generating, setGenerating] = useState(false)
  const [stageLabel, setStageLabel] = useState('')
  const [generationReady, setGenerationReady] = useState(Boolean(seed))
  const [variant, setVariant] = useState(0)
  const [rewriteOpen, setRewriteOpen] = useState(false)
  const [rewriteStyle, setRewriteStyle] = useState<WechatRewriteStyle['id']>('pain_leads')
  const [rewriteLength, setRewriteLength] = useState<'refined' | 'balanced' | 'original' | 'expanded'>('balanced')
  const timerRef = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    },
    [],
  )

  const hasDraft = Boolean(title.trim() || content.trim())
  const imageCountMax = clampWechatImageCount(brief.imageCount)
  const articleLayout = useMemo(
    () =>
      layoutWechatArticle(
        `# ${title.trim() || '未命名示例文章'}\n\n${content.trim()}`,
        brief.themeId,
        WECHAT_DEMO_PERSONA.name,
      ),
    [title, content, brief.themeId],
  )
  const currentTheme = wechatThemeById(brief.themeId)

  const patchBrief = (patch: Partial<WechatBrief>) => setBrief((prev) => ({ ...prev, ...patch }))

  const handleFillSample = () => {
    const sample = buildWechatAdvancedSample(contentMode)
    setTitle(sample.title)
    setContent(sample.content)
    setImages([...sample.images])
    setTags([...sample.tags])
    setRewriteOpen(false)
    setStageView('preview')
    setGenerationReady(true)
    notify('填入示例成稿', sample.title, {
      effect: `已填入一份「${contentMode === 'article' ? '长文章' : '贴图小报'}」本地示例成稿与示例配图，可继续编辑或预览`,
      level: 'success',
    })
  }

  const handleFillSampleBrief = () => {
    patchBrief({
      topic: WECHAT_SAMPLE_TOPIC,
      audience: WECHAT_SAMPLE_AUDIENCE,
      referenceText: WECHAT_SAMPLE_MATERIAL,
    })
    notify('填入样例', WECHAT_SAMPLE_TOPIC, { effect: '已填入示例主题、目标读者与参考素材，尚未生成正文' })
  }

  const handlePlanAngles = () => {
    if (!brief.topic.trim()) {
      notify('AI 策划切入点', undefined, { effect: '请先填写灵感主题或素材，再让 AI 策划示例切入点', level: 'warn' })
      return
    }
    const next = buildWechatAngles(brief.topic)
    setAngles(next)
    setSelectedAngleId('')
    notify('AI 策划切入点', brief.topic.trim(), { effect: '已策划 3 个本地示例切入点，点击其一即可采纳到创作要求' })
  }

  const handleSelectAngle = (angle: WechatAngle) => {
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
    setStageLabel(mode === 'images' ? '正在补齐示例配图…' : `正在组织示例${contentMode === 'article' ? '长文章' : '贴图小报'}…`)
    notify(mode === 'images' ? '生成图片' : '生成', brief.topic.trim() || title || undefined, {
      effect: mode === 'images' ? '正在用本地矢量占位补齐示例配图…' : '正在本地拼装示例文案与配图，不调用真实模型…',
    })
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      setGenerating(false)
      setStageLabel('')
      if (mode === 'images') {
        setImages(wechatImageIds(brief.imageCount, variant + 3))
        setVariant((value) => value + 1)
        setStageView('preview')
        notify('生成图片', title || brief.topic.trim(), {
          effect: `已载入 ${imageCountMax} 张本地示例配图`,
          level: 'success',
        })
        return
      }
      const next = buildWechatAdvancedDraft({ brief, contentMode, variant })
      setTitle(next.title)
      setContent(next.content)
      setImages([...next.images])
      setTags([...next.tags])
      setGenerationReady(true)
      setStageView('preview')
      setLayoutView('wechat')
      setVariant((value) => value + 1)
      notify('生成', next.title, {
        effect: `已载入一份「${contentMode === 'article' ? '长文章' : '贴图小报'}」本地示例成稿，未连接真实模型`,
        level: 'success',
      })
    }, 620)
  }

  const handleContentModeChange = (next: WechatContentMode) => {
    if (next === contentMode) return
    setContentMode(next)
    setAngles([])
    setSelectedAngleId('')
    setRewriteOpen(false)
    notify('切换内容模式', next === 'article' ? '长文章' : '贴图模式', { effect: '已切换示例视图，当前标题与正文会保留' })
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
    const nextId = wechatImageIds(1, images.length + 1 + variant)[0]
    setImages((prev) => [...prev, nextId])
    notify('添加示例配图', wechatArtworkById(nextId).label, {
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
    if (id) notify('移除示例配图', wechatArtworkById(id).label, { effect: '已从当前示例配图中移除' })
  }

  const handleAddAttachment = () => {
    if (attachments.length >= WECHAT_ATTACHMENT_SAMPLES.length) {
      notify('添加示例附件', undefined, { effect: '示例附件已全部添加，可先移除再试', level: 'info' })
      return
    }
    const sample = WECHAT_ATTACHMENT_SAMPLES[attachments.length]
    setAttachments((prev) => [...prev, { ...sample }])
    notify('添加示例附件', sample.label, {
      effect: '已登记一份本地虚构附件占位；不会打开或读取本机文件，也不会真实上传或解析',
    })
  }

  const handleSaveHistory = () => {
    if (!hasDraft) {
      notify('存为示例历史', undefined, { effect: '还没有可保存的标题或正文，请先填写或生成示例', level: 'warn' })
      return
    }
    const heading = /^##\s+(.+)$/m.exec(content)?.[1]?.trim()
    onSaveHistory({
      title: title.trim() || brief.topic.trim() || '未命名公众号示例',
      content,
      mode: contentMode,
      themeId: brief.themeId,
      images: [...images],
      tags: [...tags],
      frameworkName: heading ? heading.slice(0, 20) : contentMode === 'article' ? '长文章示例' : '贴图小报',
    })
  }

  const publishLabel = contentMode === 'article' ? '长文章' : '贴图模式'
  const rewriteLengthLabel = WECHAT_REWRITE_LENGTHS.find((item) => item.value === rewriteLength)?.label ?? '平衡'

  return (
    <section className={`wx-ref-studio${prepCollapsed ? ' is-collapsed' : ''}`} aria-label="公众号灵感创作工作台">
      <div className="wx-ref-studio__stage">
        <div className="wx-ref-stage-head">
          <div className="wx-ref-seg" role="group" aria-label="内容模式">
            <button
              type="button"
              aria-pressed={contentMode === 'article'}
              className={contentMode === 'article' ? 'is-active' : ''}
              onClick={() => handleContentModeChange('article')}
            >
              长文章
            </button>
            <button
              type="button"
              aria-pressed={contentMode === 'image_text'}
              className={contentMode === 'image_text' ? 'is-active' : ''}
              onClick={() => handleContentModeChange('image_text')}
            >
              贴图模式
            </button>
          </div>

          {contentMode === 'article' && hasDraft && (
            <>
              <div className="wx-ref-seg" role="group" aria-label="排版预览视图">
                <button
                  type="button"
                  aria-pressed={layoutView === 'wechat'}
                  className={layoutView === 'wechat' ? 'is-active' : ''}
                  onClick={() => {
                    setLayoutView('wechat')
                    notify('切换预览视图', '微信版式', { effect: '已按公众号主题排版视图展示示例成稿' })
                  }}
                >
                  微信
                </button>
                <button
                  type="button"
                  aria-pressed={layoutView === 'web'}
                  className={layoutView === 'web' ? 'is-active' : ''}
                  onClick={() => {
                    setLayoutView('web')
                    notify('切换预览视图', '网页原稿', { effect: '已用更宽的网页预览框架展示示例成稿' })
                  }}
                >
                  网页
                </button>
              </div>
              <div className="wx-ref-seg" role="group" aria-label="预览设备">
                <button
                  type="button"
                  aria-pressed={device === 'desktop'}
                  className={device === 'desktop' ? 'is-active' : ''}
                  aria-label="电脑预览"
                  onClick={() => setDevice('desktop')}
                >
                  <Monitor size={13} aria-hidden="true" /> 电脑
                </button>
                <button
                  type="button"
                  aria-pressed={device === 'mobile'}
                  className={device === 'mobile' ? 'is-active' : ''}
                  aria-label="手机预览"
                  onClick={() => setDevice('mobile')}
                >
                  <Smartphone size={13} aria-hidden="true" /> 手机
                </button>
              </div>
              <div className="wx-ref-theme-switch" role="group" aria-label="排版主题色">
                {WECHAT_DESIGN_THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`排版主题：${item.name}`}
                    aria-pressed={brief.themeId === item.id}
                    title={`${item.name} · ${item.desc}`}
                    className={`wx-ref-theme-swatch${brief.themeId === item.id ? ' is-active' : ''}`}
                    onClick={() => {
                      patchBrief({ themeId: item.id })
                      notify('切换排版主题', item.name, { effect: '已按该主题重新渲染长文章示例预览' })
                    }}
                  >
                    <span style={{ background: item.swatch }} />
                  </button>
                ))}
              </div>
            </>
          )}

          <span className="wx-ref-inline-badge">{seed ? seed.originLabel : '灵感创作 · 示例'}</span>
          <span className="wx-ref-spacer" />
          {prepCollapsed && (
            <button
              type="button"
              className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm"
              onClick={() => setPrepCollapsed(false)}
            >
              <ChevronLeft size={13} aria-hidden="true" /> 展开输入区
            </button>
          )}
          <div className="wx-ref-seg" role="group" aria-label="预览与编辑">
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

        <div className="wx-ref-stage-body">
          {rewriteOpen ? (
            <WechatRewriteCompare
              title={title}
              content={content}
              styleId={rewriteStyle}
              lengthLabel={rewriteLengthLabel}
              onStyleChange={(id) => {
                setRewriteStyle(id)
                const style = WECHAT_REWRITE_STYLES.find((item) => item.id === id)
                notify('切换改写风格', style?.label ?? id, { effect: '已刷新本地改写示例正文' })
              }}
              onApply={handleApplyRewrite}
              onDismiss={() => {
                setRewriteOpen(false)
                notify('放弃改写示例', undefined, { effect: '已返回原预览，原草稿未被修改' })
              }}
            />
          ) : generating ? (
            <div className="wx-ref-runpanel" role="status" aria-live="polite">
              <div className="wx-ref-runpanel__head">
                <span className="wx-ref-runpanel__icon">
                  <Loader2 size={20} className="wx-ref-spin" aria-hidden="true" />
                </span>
                <div>
                  <span className="wx-ref-kicker">AI 生成 · UI 演示</span>
                  <h3>正在生成示例成稿</h3>
                  <p>{stageLabel || '正在组织示例文案与配图…'}</p>
                </div>
              </div>
              <div className="wx-ref-progress" aria-hidden="true">
                <span />
              </div>
              <div className="wx-ref-runpanel__chips">
                <span className="wx-ref-chip">{publishLabel}</span>
                <span className="wx-ref-chip">{brief.length === 'short' ? '简短' : brief.length === 'long' ? '长文' : '标准'}</span>
                <span className="wx-ref-chip">{imageCountMax} 张配图</span>
              </div>
              <div className="wx-ref-runpanel__stage">示例生成不会调用真实模型，也不会产生任何费用或上传内容。</div>
              <div className="wx-ref-runpanel__actions">
                <button type="button" className="wx-ref-btn wx-ref-btn--outline" onClick={cancelGeneration}>
                  取消生成
                </button>
              </div>
            </div>
          ) : stageView === 'edit' ? (
            <div className="wx-ref-editor">
              <div className="wx-ref-editor__head">
                <span className="wx-ref-kicker">编辑模式 · 仅本地状态</span>
                <span className="wx-ref-muted">标题与正文会保留在本次页面会话中，刷新即回到初始样例</span>
              </div>
              <label className="wx-ref-form-row">
                <span className="wx-ref-label">文章标题</span>
                <input
                  className="wx-ref-input wx-ref-input--lg"
                  value={title}
                  maxLength={80}
                  placeholder="输入标题，或回到预览填入示例"
                  onChange={(event) => setTitle(event.target.value)}
                />
                <span className="wx-ref-muted">{title.length} / 80 字</span>
              </label>
              <label className="wx-ref-form-row">
                <span className="wx-ref-label">正文（支持 ## 章节、&gt; 引用、- 列表与 **加粗** 示例语法）</span>
                <textarea
                  className="wx-ref-textarea wx-ref-textarea--tall"
                  rows={12}
                  value={content}
                  maxLength={6000}
                  placeholder="输入正文，或回到预览填入示例"
                  onChange={(event) => setContent(event.target.value)}
                />
                <span className="wx-ref-muted">{content.length} / 6000 字</span>
              </label>
              <div className="wx-ref-form-row">
                <div className="wx-ref-label-row">
                  <span className="wx-ref-label">配图（{images.length} / 9）</span>
                  <button
                    type="button"
                    className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm"
                    disabled={images.length >= 9}
                    onClick={handleAddSampleImage}
                  >
                    <Plus size={13} aria-hidden="true" /> 添加示例配图
                  </button>
                </div>
                {images.length > 0 ? (
                  <div className="wx-ref-edit-images">
                    {images.map((id, index) => (
                      <div key={`${id}-${index}`} className="wx-ref-edit-image">
                        <Artwork id={id} />
                        <div className="wx-ref-edit-image__actions">
                          <button
                            type="button"
                            className="wx-ref-iconbtn"
                            aria-label={`上移第 ${index + 1} 张配图`}
                            disabled={index === 0}
                            onClick={() => moveImage(index, -1)}
                          >
                            <ArrowUp size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="wx-ref-iconbtn"
                            aria-label={`下移第 ${index + 1} 张配图`}
                            disabled={index === images.length - 1}
                            onClick={() => moveImage(index, 1)}
                          >
                            <ArrowDown size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="wx-ref-iconbtn wx-ref-iconbtn--danger"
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
                  <p className="wx-ref-muted">还没有配图，点「添加示例配图」使用本地矢量占位；不会读取本机图片。</p>
                )}
              </div>
            </div>
          ) : !hasDraft && images.length === 0 && tags.length === 0 ? (
            <div className="wx-ref-emptystate">
              <div className="wx-ref-emptystate__icon">
                <BookOpen size={24} aria-hidden="true" />
              </div>
              <div>
                <h3>还没有成稿</h3>
                <p>
                  在右侧填写灵感主题并点击「生成」，或直接查看一份本地示例成稿。也可以回到「爆款复刻」体验六步向导，或到「快捷创作」查看本地草稿预览。
                </p>
                <div className="wx-ref-emptystate__actions">
                  <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={handleFillSample}>
                    <Sparkles size={14} aria-hidden="true" /> 填入示例成稿
                  </button>
                  <button type="button" className="wx-ref-btn wx-ref-btn--outline" onClick={onGoWizard}>
                    <Wand2 size={14} aria-hidden="true" /> 去爆款复刻
                  </button>
                  <button type="button" className="wx-ref-btn wx-ref-btn--ghost" onClick={() => setStageView('edit')}>
                    <Edit3 size={14} aria-hidden="true" /> 直接开始写
                  </button>
                </div>
              </div>
            </div>
          ) : contentMode === 'image_text' ? (
            <article className="wx-ref-sticker-preview">
              <div className="wx-ref-sticker-preview__top">
                <span className="wx-ref-kicker">
                  <ThemeDots /> 周五小报 · 贴图模式示例
                </span>
                <span className="wx-ref-chip">
                  主题：{currentTheme.name}
                </span>
              </div>
              {images.length > 0 && (
                <div className="wx-ref-sticker-cover">
                  <Artwork id={images[0]} />
                </div>
              )}
              <h1>{title.trim() || '未命名示例小报'}</h1>
              <div className="wx-ref-sticker-preview__meta">
                <span className="wx-ref-avatar">陈</span>
                <div>
                  <strong>{WECHAT_DEMO_PERSONA.name}</strong>
                  <span>{WECHAT_DEMO_PERSONA.account} · 本地示例内容</span>
                </div>
              </div>
              <RichText text={wechatPlainText(content.trim()) || '这里会展示贴图小报的示例正文。'} />
              {images.length > 1 && (
                <div className="wx-ref-sticker-gallery">
                  {images.slice(1).map((id) => (
                    <Artwork key={id} id={id} />
                  ))}
                </div>
              )}
              {tags.length > 0 && (
                <div className="wx-ref-tags">
                  {tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
              <div className="wx-ref-sticker-preview__foot">
                <span>贴图模式 · 适用于图片为主的小报示例</span>
                <span>仅本地预览</span>
              </div>
            </article>
          ) : (
            <div className="wx-ref-article-preview">
              <div className="wx-ref-preview-eyebrow">
                <span className="wx-ref-chip">长文章 · 示例预览</span>
                <span className="wx-ref-chip">排版主题：{currentTheme.name}</span>
                <span className="wx-ref-chip">{layoutView === 'wechat' ? '微信版式' : '网页原稿'} · {device === 'desktop' ? '电脑' : '手机'}</span>
              </div>
              <div
                className={`wx-ref-article-frame wx-ref-article-frame--${layoutView} wx-ref-article-frame--${device}`}
              >
                {layoutView === 'wechat' ? (
                  <WechatLayoutPreviewView layout={articleLayout} compact />
                ) : (
                  <article className="wx-ref-webarticle">
                    <h1>{title.trim() || '未命名示例文章'}</h1>
                    <div className="wx-ref-preview-author">
                      <span className="wx-ref-avatar">陈</span>
                      <div>
                        <strong>{WECHAT_DEMO_PERSONA.name}</strong>
                        <span>
                          {WECHAT_DEMO_PERSONA.account} · 示例内容，请核对事实与口径
                        </span>
                      </div>
                    </div>
                    <RichText text={content.trim() || '这里会展示示例长文的正文。'} />
                  </article>
                )}
              </div>
              {images.length > 0 && (
                <div className="wx-ref-article-gallery">
                  {images.map((id) => (
                    <Artwork key={id} id={id} />
                  ))}
                </div>
              )}
              {tags.length > 0 && (
                <div className="wx-ref-tags">
                  {tags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {!prepCollapsed && (
        <aside className="wx-ref-prep" aria-label="输入区">
          <div className="wx-ref-prep-head">
            <div>
              <span className="wx-ref-kicker">准备区</span>
              <h2>输入区</h2>
            </div>
            <button
              type="button"
              className="wx-ref-iconbtn"
              aria-label="收起输入区"
              title="收起输入区"
              onClick={() => setPrepCollapsed(true)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="wx-ref-prep-scroll">
            <section className="wx-ref-prep-section">
              <div className="wx-ref-label-row">
                <span className="wx-ref-label">
                  我想写的主题或灵感 <em className="wx-ref-required">必填</em>
                </span>
                {brief.topic ? (
                  <button
                    type="button"
                    className="wx-ref-minibtn"
                    onClick={() => {
                      patchBrief({ topic: '' })
                      notify('清空主题', undefined, { effect: '已清空灵感主题，请重新填写或点「填入样例」' })
                    }}
                  >
                    <X size={11} aria-hidden="true" /> 清空
                  </button>
                ) : (
                  <button type="button" className="wx-ref-minibtn is-accent" onClick={handleFillSampleBrief}>
                    填入样例
                  </button>
                )}
              </div>
              <textarea
                className="wx-ref-textarea"
                rows={3}
                maxLength={1000}
                aria-label="我想写的主题或灵感"
                placeholder="输入公众号文章主题或粘贴长文脚本，例如：AI时代技能重塑、职场跃迁思考…"
                value={brief.topic}
                disabled={generating}
                onChange={(event) => patchBrief({ topic: event.target.value })}
              />
              <div className="wx-ref-count">{brief.topic.length} / 1000</div>
              <button
                type="button"
                className="wx-ref-btn wx-ref-btn--soft wx-ref-btn--block"
                disabled={generating || !brief.topic.trim()}
                onClick={handlePlanAngles}
              >
                <Wand2 size={13} aria-hidden="true" /> {angles.length > 0 ? '重新策划 3 个切入点' : 'AI 现场策划 3 个高赞切入点'}
              </button>
              {angles.length > 0 && (
                <div className="wx-ref-angle-list">
                  <p className="wx-ref-muted">点击选中心仪切入点即可应用：</p>
                  {angles.map((angle) => {
                    const active = selectedAngleId === angle.id
                    return (
                      <button
                        key={angle.id}
                        type="button"
                        className={`wx-ref-angle-mini${active ? ' is-active' : ''}`}
                        onClick={() => handleSelectAngle(angle)}
                      >
                        <div className="wx-ref-label-row">
                          <strong>{angle.title}</strong>
                          {active && (
                            <span className="wx-ref-mini-check">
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
              <section className="wx-ref-prep-section wx-ref-rewrite-box">
                <div className="wx-ref-label-row">
                  <span className="wx-ref-label">
                    <Wand2 size={12} aria-hidden="true" /> 智能改写（长文章）
                  </span>
                  <span className="wx-ref-chip">示例</span>
                </div>
                <p className="wx-ref-muted">
                  已有正文时可查看 5 个备选标题与一版改写对照；不会把文字发送到任何服务。
                </p>
                <span className="wx-ref-sublabel">改写风格</span>
                <div className="wx-ref-chips" role="radiogroup" aria-label="改写风格">
                  {WECHAT_REWRITE_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      role="radio"
                      aria-checked={rewriteStyle === style.id}
                      className={`wx-ref-chipbtn${rewriteStyle === style.id ? ' is-active' : ''}`}
                      onClick={() => setRewriteStyle(style.id)}
                    >
                      {style.label}
                    </button>
                  ))}
                </div>
                <span className="wx-ref-sublabel">改写长度</span>
                <div className="wx-ref-chips" role="radiogroup" aria-label="改写长度">
                  {WECHAT_REWRITE_LENGTHS.map((item) => (
                    <button
                      key={item.value}
                      type="button"
                      role="radio"
                      aria-checked={rewriteLength === item.value}
                      className={`wx-ref-chipbtn${rewriteLength === item.value ? ' is-active' : ''}`}
                      onClick={() => setRewriteLength(item.value)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--block"
                  disabled={generating || !content.trim()}
                  onClick={handleOpenRewrite}
                >
                  <Wand2 size={13} aria-hidden="true" /> 查看改写示例对比
                </button>
                {!content.trim() && <p className="wx-ref-muted">生成或填写正文后即可查看对比。</p>}
              </section>
            ) : (
              <section className="wx-ref-prep-section">
                <span className="wx-ref-label">核心表达风格</span>
                <div className="wx-ref-style-grid">
                  {WECHAT_EXPRESSION_OPTIONS.map((option) => {
                    const Icon = STYLE_ICON[option.value]
                    const active = brief.expressionStyle === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        disabled={generating}
                        className={`wx-ref-style${active ? ' is-active' : ''}`}
                        onClick={() => patchBrief({ expressionStyle: option.value })}
                      >
                        <span className="wx-ref-style__title">
                          <Icon size={13} aria-hidden="true" /> {option.label}
                        </span>
                        <span className="wx-ref-style__desc">{option.description}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="wx-ref-prep-two">
                  <div>
                    <span className="wx-ref-sublabel">篇幅规格</span>
                    <div className="wx-ref-chips">
                      {WECHAT_LENGTH_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={brief.length === option.value}
                          disabled={generating}
                          className={`wx-ref-chipbtn${brief.length === option.value ? ' is-active' : ''}`}
                          onClick={() => patchBrief({ length: option.value })}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="wx-ref-label-row">
                      <span className="wx-ref-sublabel">配图数量（张）</span>
                      <span className="wx-ref-muted">1~9</span>
                    </div>
                    <input
                      type="number"
                      className="wx-ref-number"
                      aria-label="配图数量"
                      min={1}
                      max={9}
                      value={brief.imageCount}
                      disabled={generating}
                      onChange={(event) => {
                        const parsed = Number.parseInt(event.target.value, 10)
                        patchBrief({ imageCount: Number.isNaN(parsed) ? 3 : clampWechatImageCount(parsed) })
                      }}
                    />
                  </div>
                </div>
              </section>
            )}

            <section className="wx-ref-prep-section">
              <button
                type="button"
                className="wx-ref-collapsebtn"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((value) => !value)}
              >
                <span>更多创作定制与受众偏好（可选）</span>
                {advancedOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
              </button>
              {advancedOpen && (
                <div className="wx-ref-advanced">
                  <label className="wx-ref-form-row">
                    <span className="wx-ref-sublabel">目标读者画像</span>
                    <input
                      className="wx-ref-input"
                      maxLength={200}
                      placeholder="例如：刚入职场的新人、小团队负责人、自由职业者"
                      value={brief.audience}
                      disabled={generating}
                      onChange={(event) => patchBrief({ audience: event.target.value })}
                    />
                  </label>
                  <div className="wx-ref-form-row">
                    <span className="wx-ref-sublabel">语气风格</span>
                    <div className="wx-ref-chips">
                      {WECHAT_VOICE_OPTIONS.map((option) => (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={brief.voiceTone === option.value}
                          disabled={generating}
                          className={`wx-ref-chipbtn${brief.voiceTone === option.value ? ' is-active' : ''}`}
                          onClick={() => patchBrief({ voiceTone: option.value })}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="wx-ref-form-row">
                    <span className="wx-ref-sublabel">补充具体创作要求</span>
                    <textarea
                      className="wx-ref-textarea"
                      rows={2}
                      maxLength={3000}
                      placeholder="告诉 AI 怎么改、强调什么、避免什么…"
                      value={brief.creativeRequirements}
                      disabled={generating}
                      onChange={(event) => patchBrief({ creativeRequirements: event.target.value })}
                    />
                  </label>
                  <label className="wx-ref-form-row">
                    <span className="wx-ref-sublabel">长文本参考素材 / 背景资料</span>
                    <textarea
                      className="wx-ref-textarea"
                      rows={3}
                      maxLength={12000}
                      placeholder="粘贴参考素材正文…"
                      value={brief.referenceText}
                      disabled={generating}
                      onChange={(event) => patchBrief({ referenceText: event.target.value })}
                    />
                  </label>

                  <div className="wx-ref-theme-picker">
                    <span className="wx-ref-sublabel">
                      <Palette size={11} aria-hidden="true" /> 微信排版主题色调
                    </span>
                    <div className="wx-ref-theme-bigdots" role="group" aria-label="微信排版主题色调">
                      {WECHAT_DESIGN_THEMES.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          title={`${item.name} · ${item.desc}`}
                          aria-label={`微信排版主题：${item.name}`}
                          aria-pressed={brief.themeId === item.id}
                          className={`wx-ref-theme-bigdot${brief.themeId === item.id ? ' is-active' : ''}`}
                          style={{ background: item.swatch }}
                          disabled={generating}
                          onClick={() => patchBrief({ themeId: item.id })}
                        />
                      ))}
                      <span className="wx-ref-muted">当前：{currentTheme.name}</span>
                    </div>
                    <span className="wx-ref-sublabel">排版样式模板</span>
                    <select
                      className="wx-ref-select wx-ref-select--block"
                      aria-label="排版样式模板"
                      value={brief.articleTemplate}
                      disabled={generating}
                      onChange={(event) => {
                        const value = event.target.value as WechatBrief['articleTemplate']
                        patchBrief({ articleTemplate: value })
                        const label = WECHAT_ARTICLE_TEMPLATES.find((item) => item.value === value)?.label ?? value
                        notify('切换排版样式模板', label, { effect: '已记录到当前示例配置，排版仍以所选主题示例展示' })
                      }}
                    >
                      {WECHAT_ARTICLE_TEMPLATES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="wx-ref-attachments">
                    <div className="wx-ref-label-row">
                      <span className="wx-ref-sublabel">附件（示例占位）</span>
                      <button
                        type="button"
                        className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm"
                        disabled={generating}
                        onClick={handleAddAttachment}
                      >
                        <Plus size={12} aria-hidden="true" /> 添加示例附件
                      </button>
                    </div>
                    {attachments.length > 0 && (
                      <ul className="wx-ref-attachment-list" aria-label="已添加示例附件">
                        {attachments.map((item) => (
                          <li key={item.id} className="wx-ref-attachment">
                            <FileText size={12} aria-hidden="true" />
                            <span>{item.label}</span>
                            <button
                              type="button"
                              className="wx-ref-iconbtn"
                              aria-label={`移除${item.label}`}
                              onClick={() => {
                                setAttachments((prev) => prev.filter((row) => row.id !== item.id))
                                notify('移除示例附件', item.label, { effect: '已从本次示例附件列表移除' })
                              }}
                            >
                              <Trash2 size={11} aria-hidden="true" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <button
                    type="button"
                    className="wx-ref-uploadcard"
                    disabled={generating}
                    onClick={handleAddSampleImage}
                  >
                    <Upload size={14} aria-hidden="true" />
                    <span>
                      <strong>添加示例配图</strong>
                      <em>UI 预览使用本地虚构画面代替上传，仅展示 JPG / PNG / WebP 上传入口说明</em>
                    </span>
                  </button>
                  <div className="wx-ref-switch-list">
                    <label className="wx-ref-switch-row">
                      <span>硬性合规与广告法自检</span>
                      <RefSwitch
                        checked={brief.hardCheck}
                        label="硬性合规与广告法自检"
                        disabled={generating}
                        onChange={(checked) => patchBrief({ hardCheck: checked })}
                      />
                    </label>
                    <label className="wx-ref-switch-row">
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

            <section className="wx-ref-prep-actions">
              {generating && (
                <div className="wx-ref-progressbox" role="status">
                  <Loader2 size={15} className="wx-ref-spin" aria-hidden="true" />
                  <div>
                    <strong>正在生成示例内容…</strong>
                    <span>{stageLabel}</span>
                  </div>
                  <button type="button" className="wx-ref-minibtn" onClick={cancelGeneration}>
                    取消
                  </button>
                </div>
              )}
              {hasDraft ? (
                <>
                  <button
                    type="button"
                    className="wx-ref-btn wx-ref-btn--soft wx-ref-btn--block"
                    disabled={generating || !brief.topic.trim()}
                    onClick={() => startGenerate('images')}
                  >
                    <ImageIcon size={13} aria-hidden="true" /> 生成图片
                  </button>
                  <button
                    type="button"
                    className="wx-ref-btn wx-ref-btn--primary wx-ref-btn--block"
                    disabled={generating || !brief.topic.trim()}
                    onClick={() => startGenerate('all')}
                  >
                    <RefreshCw size={13} aria-hidden="true" /> 全部重新生成
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="wx-ref-btn wx-ref-btn--primary wx-ref-btn--block"
                  disabled={generating || !brief.topic.trim()}
                  onClick={() => startGenerate('all')}
                >
                  <Sparkles size={13} aria-hidden="true" /> 生成
                </button>
              )}
              {!brief.topic.trim() && <p className="wx-ref-muted">填写灵感主题后才能生成；也可以直接填入示例成稿。</p>}
              {generationReady && (
                <button
                  type="button"
                  className="wx-ref-btn wx-ref-btn--soft wx-ref-btn--block"
                  disabled={generating || !title.trim() || !content.trim()}
                  onClick={() =>
                    notify('同步草稿', title.trim() || brief.topic.trim(), {
                      effect: '仅展示「同步草稿」的预览反馈；不会真实发布、写入平台或保存到公众号账号',
                    })
                  }
                >
                  <Send size={13} aria-hidden="true" /> 同步草稿
                </button>
              )}
              <button
                type="button"
                className="wx-ref-btn wx-ref-btn--ghost wx-ref-btn--block"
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

function WechatHistoryPanel({
  items,
  layout,
  onLayoutChange,
  onOpen,
  onClear,
  onRestore,
}: {
  items: WechatHistoryItem[]
  layout: 'cards' | 'list'
  onLayoutChange: (layout: 'cards' | 'list') => void
  onOpen: (item: WechatHistoryItem) => void
  onClear: () => void
  onRestore: () => void
}) {
  return (
    <section className="wx-ref-history" aria-label="历史作品">
      <div className="wx-ref-history-head">
        <div>
          <span className="wx-ref-kicker">历史记录</span>
          <h2>公众号爆款复刻与灵感创作的历史样张</h2>
          <p>共 {items.length} 条本地示例；只保留在当前页面状态中，刷新后恢复预置样张。</p>
        </div>
        <div className="wx-ref-history-tools">
          <div className="wx-ref-seg" role="group" aria-label="历史布局">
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
            <button type="button" className="wx-ref-btn wx-ref-btn--ghost wx-ref-btn--sm" onClick={onClear}>
              <Trash2 size={13} aria-hidden="true" /> 清空示例历史
            </button>
          ) : (
            <button type="button" className="wx-ref-btn wx-ref-btn--primary wx-ref-btn--sm" onClick={onRestore}>
              <RotateCcw size={13} aria-hidden="true" /> 恢复示例历史
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="wx-ref-history-empty">
          <div className="wx-ref-emptystate__icon">
            <History size={26} aria-hidden="true" />
          </div>
          <h3>暂无可展示的历史作品（空结果示例）</h3>
          <p>这份历史列表是 UI 预览，只保存在当前页面状态里；点「恢复示例历史」可以重新载入 3 条虚构样张。</p>
          <button type="button" className="wx-ref-btn wx-ref-btn--primary" onClick={onRestore}>
            <RotateCcw size={13} aria-hidden="true" /> 恢复示例历史
          </button>
        </div>
      ) : layout === 'cards' ? (
        <div className="wx-ref-history-grid">
          {items.map((item) => (
            <article key={item.id} className="wx-ref-history-card">
              <div className="wx-ref-history-card__cover">
                <Artwork id={item.images[0] ?? wechatImageIds(1, 0)[0]} />
                <span className="wx-ref-history-card__mode">{item.mode === 'article' ? '长文章' : '贴图'}</span>
                <div className="wx-ref-history-card__thumbs">
                  {item.images.slice(1, 4).map((id, index) => (
                    <span key={`${id}-${index}`} className="wx-ref-history-card__thumb">
                      <Artwork id={id} />
                    </span>
                  ))}
                </div>
              </div>
              <div className="wx-ref-history-card__body">
                <span className="wx-ref-muted">{item.meta}</span>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
                <div className="wx-ref-tags">
                  {item.tags.slice(0, 3).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </div>
                <button type="button" className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--block" onClick={() => onOpen(item)}>
                  打开示例 <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="wx-ref-history-list">
          {items.map((item) => (
            <article key={item.id} className="wx-ref-history-row">
              <Artwork id={item.images[0] ?? wechatImageIds(1, 0)[0]} className="wx-ref-history-row__art" />
              <div className="wx-ref-history-row__main">
                <div className="wx-ref-label-row">
                  <span className="wx-ref-chip">{item.mode === 'article' ? '长文章' : '贴图模式'}</span>
                  <span className="wx-ref-muted">{item.meta}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.summary}</p>
              </div>
              <button type="button" className="wx-ref-btn wx-ref-btn--outline wx-ref-btn--sm" onClick={() => onOpen(item)}>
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

export default function WechatArticleReferencePage({
  onNotice,
}: {
  onNotice?: (notice: WechatReferenceNotice) => void
} = {}) {
  const [mode, setMode] = useState<WechatWorkMode>('quick')
  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  const [historyItems, setHistoryItems] = useState<WechatHistoryItem[]>(() => [...WECHAT_HISTORY_ITEMS])
  const [historyLayout, setHistoryLayout] = useState<'cards' | 'list'>('cards')
  const [studioSeed, setStudioSeed] = useState<StudioSeed | null>(null)
  const [studioKey, setStudioKey] = useState(0)
  const [notice, setNotice] = useState<WechatReferenceNotice | null>(null)
  const savedCounterRef = useRef(0)

  const notify = useCallback<Notify>(
    (action, target, options) => {
      const next = wechatPreviewNotice(action, target, options)
      setNotice(next)
      onNotice?.(next)
    },
    [onNotice],
  )

  const handleModeChange = (next: WechatWorkMode) => {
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

  const handleWizardComplete = (result: WechatWizardResult) => {
    const seed: StudioSeed = {
      title: result.title,
      content: result.content,
      images: [...result.images],
      tags: [...result.tags],
      mode: 'article',
      themeId: 'red-white',
      originLabel: `爆款复刻 · ${result.templateName}`,
    }
    setStudioSeed(seed)
    setStudioKey((value) => value + 1)
    setMode('advanced')
    setPageView('work')
    notify('载入向导示例成稿', result.title, {
      effect: '已将爆款复刻示例长文载入灵感创作画布，可继续预览或编辑',
      level: 'success',
    })
  }

  const handleOpenHistory = (item: WechatHistoryItem) => {
    const draft = wechatHistoryItemToDraft(item)
    setStudioSeed({
      title: draft.title,
      content: draft.content,
      images: draft.images,
      tags: draft.tags,
      mode: draft.mode,
      themeId: draft.themeId,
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
    const item: WechatHistoryItem = {
      id: `wx-history-saved-${savedCounterRef.current}`,
      title: payload.title,
      summary: `灵感创作 · ${payload.frameworkName} · ${wechatThemeById(payload.themeId).name}`,
      mode: payload.mode,
      content: payload.content,
      frameworkName: payload.frameworkName,
      themeId: payload.themeId,
      images: payload.images.length > 0 ? [...payload.images] : wechatImageIds(2, 0),
      tags: [...payload.tags],
      meta: `本次会话示例 · ${payload.mode === 'article' ? '长文' : '贴图'}`,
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
    setHistoryItems([...WECHAT_HISTORY_ITEMS])
    notify('恢复示例历史', undefined, { effect: `已重新载入 ${WECHAT_HISTORY_ITEMS.length} 条本地虚构历史样张` })
  }

  return (
    <div className="wx-ref">
      <header className="wx-ref-header">
        <div className="wx-ref-heading">
          <span className="wx-ref-kicker">
            <span className="wx-ref-kicker__dot" aria-hidden="true" /> 公众号 · 内容创作
          </span>
          <h1>公众号工坊</h1>
          <p>左侧预览内直接编辑，右侧填写素材与人设；网页与微信排版与知发扩展发布草稿一致。当前为独立 UI 预览。</p>
        </div>
        <div className="wx-ref-header-side">
          <span className="wx-ref-refbadge">
            <Sparkles size={12} aria-hidden="true" /> UI 预览 · 本地虚构样例
          </span>
          <div className="wx-ref-viewtabs" role="tablist" aria-label="页面视图">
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
              <span className="wx-ref-count-badge">{historyItems.length}</span>
            </button>
          </div>
        </div>
      </header>

      {notice && (
        <div className={`wx-ref-notice wx-ref-notice--${notice.level}`} role="status" aria-live="polite">
          <span className="wx-ref-notice__label">{notice.label}</span>
          <p>{notice.text}</p>
          <button type="button" className="wx-ref-iconbtn" aria-label="关闭提示" onClick={() => setNotice(null)}>
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {pageView === 'history' ? (
        <WechatHistoryPanel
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
          <div className="wx-ref-modebar">
            <div className="wx-ref-modeswitch" role="group" aria-label="工作模式">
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
            <p className="wx-ref-modehint">{MODE_HINT[mode]}</p>
          </div>

          {mode === 'quick' && (
            <WechatQuickPanel
              notify={notify}
              onOpenAdvanced={() => {
                handleModeChange('advanced')
              }}
            />
          )}
          {mode === 'wizard' && (
            <WechatWizardPanel
              notify={notify}
              onComplete={handleWizardComplete}
              onExitToStudio={() => handleModeChange('advanced')}
              onOpenHistory={() => handleViewChange('history')}
            />
          )}
          {mode === 'advanced' && (
            <WechatAdvancedPanel
              key={studioKey}
              seed={studioSeed}
              notify={notify}
              onSaveHistory={handleSaveHistory}
              onGoWizard={() => handleModeChange('wizard')}
            />
          )}
        </>
      )}

      <footer className="wx-ref-footer">
        <span>
          UI 预览 · 全部产品、人设、文章与历史均为本地虚构样例；不会调用旧 Agent、接口或模型，不读写浏览器存储，不发起网络请求，不写入剪贴板，不生成或下载真实文件。
        </span>
        <span>样式作用域：.wx-ref</span>
      </footer>
    </div>
  )
}
