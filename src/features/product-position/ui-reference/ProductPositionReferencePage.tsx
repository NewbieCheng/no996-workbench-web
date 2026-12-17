import { useEffect, useReducer, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  ChevronDown,
  FileText,
  History,
  Info,
  ListChecks,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import {
  UI_REFERENCE_LABEL,
  createPreviewNotice,
  previewFooterNote,
  previewNotice,
  unavailableNotice,
  type UiPreviewNotice,
} from '../../../local/ui-reference/index.ts'
import {
  ANSWER_QUESTIONS,
  PRODUCT_POSITION_STAGES,
  SAMPLE_ATTACHMENTS,
  TYPE_PRESETS,
  activeReportFor,
  checkProductAdequacy,
  createInitialProductPositionState,
  hasFieldErrors,
  historyFor,
  latestReportFor,
  productPositionReducer,
  selectedProduct,
  statusOfProduct,
  suggestFieldText,
  validateProductFields,
  viewingHistoryVersion,
  type AssistTarget,
  type ProductPositionMode,
  type ProductPositionState,
  type ReportChapter,
  type ReportGroup,
} from './model.ts'
import './product-position-reference.css'

export interface ProductPositionReferencePageProps {
  /** 可选的外部提示接收器：每次产生预览 / 未连接提示时回调。 */
  onNotice?: (notice: UiPreviewNotice) => void
  /** 仅供本地 SSR 验证注入起始纯状态；不传即使用确定初始样例。 */
  initialState?: ProductPositionState
}

type SectionId = 'basic' | 'attachments' | 'answers'

const REPORT_TABS = [
  { key: 'positioning', index: 1, label: '产品与定位' },
  { key: 'customer', index: 2, label: '客户与购买动机' },
  { key: 'value', index: 3, label: '价值与优势' },
  { key: 'trust', index: 4, label: '信任素材' },
  { key: 'purchase', index: 5, label: '购买与表达' },
] as const

type ReportTabKey = (typeof REPORT_TABS)[number]['key']

const MODE_LABELS: Record<ProductPositionMode, string> = {
  input: '资料',
  diagnosis: '诊断',
  report: '报告',
  history: '历史',
}

const MODES: ProductPositionMode[] = ['input', 'diagnosis', 'report', 'history']

interface AssistState {
  target: AssistTarget
  labels: string
  value: string
  instruction: string
  specId?: string
  error?: string
}

function attachmentStatusLabel(status: 'uploading' | 'parsed' | 'unsupported' | 'failed'): string {
  if (status === 'parsed') return '可读取（示例）'
  if (status === 'unsupported') return '不支持解析（示例）'
  if (status === 'failed') return '解析失败（示例）'
  return '示例解析中'
}

function sizeLabel(size: number): string {
  return `${Math.max(1, Math.round(size / 1024))} KB`
}

function AssistTextInput({
  label,
  value,
  placeholder,
  multiline = false,
  rows = 3,
  disabled,
  invalid,
  onChange,
  onAssist,
}: {
  label: string
  value: string
  placeholder?: string
  multiline?: boolean
  rows?: number
  disabled?: boolean
  invalid?: boolean
  onChange: (value: string) => void
  onAssist: () => void
}) {
  return (
    <div className="ppref-field-row">
      {multiline ? (
        <textarea
          className="ppref-input ppref-textarea"
          aria-label={label}
          value={value}
          rows={rows}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          className="ppref-input"
          aria-label={label}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      <button type="button" className="ppref-assist-btn" onClick={onAssist} disabled={disabled}>
        <Sparkles size={13} aria-hidden="true" />
        AI 优化
      </button>
    </div>
  )
}

function ReportGroupView({ current }: { current: ReportGroup }) {
  return (
    <div className="ppref-group">
      {current.title ? <h4 className="ppref-group-title">{current.title}</h4> : null}
      {current.paragraphs.map((paragraph, index) => (
        <p className="ppref-paragraph" key={index}>
          {paragraph}
        </p>
      ))}
      {current.fields.length > 0 ? (
        <dl className="ppref-fields">
          {current.fields.map((field, index) => (
            <div className="ppref-field-item" key={`${field.label}-${index}`}>
              <dt className="ppref-field-item-label">{field.label}</dt>
              <dd className="ppref-field-item-value">{field.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {current.bullets.length > 0 ? (
        <ul className="ppref-bullets">
          {current.bullets.map((bullet, index) => (
            <li className="ppref-bullet" key={index}>
              {bullet}
            </li>
          ))}
        </ul>
      ) : null}
      {current.quotes.map((quote, index) => (
        <blockquote className="ppref-quote" key={index}>
          {quote}
        </blockquote>
      ))}
      {current.tables.map((table, index) => (
        <div className="ppref-table-wrap" key={index}>
          <table className="ppref-table">
            <thead>
              <tr>
                {table.headers.map((header, headerIndex) => (
                  <th key={headerIndex}>{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={cellIndex}>{cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

function ReportChapterBody({
  chapter,
  onCopy,
}: {
  chapter: ReportChapter
  onCopy: (label: string) => void
}) {
  return (
    <div className="ppref-chapter">
      {chapter.blocks.map((current, blockIndex) => (
        <section className="ppref-section-block" key={current.id}>
          <header className="ppref-block-head">
            <span className="ppref-block-number">
              {String(chapter.index).padStart(2, '0')}.{blockIndex + 1}
            </span>
            <h4 className="ppref-block-title">{current.heading || '未命名栏目'}</h4>
          </header>
          {current.groups.map((currentGroup, groupIndex) => (
            <ReportGroupView current={currentGroup} key={`${current.id}-g${groupIndex}`} />
          ))}
          {current.items.map((currentItem, itemIndex) => (
            <article className="ppref-report-item" key={currentItem.id}>
              <header className="ppref-report-item-head">
                <h5 className="ppref-report-item-title">
                  {currentItem.title || `条目 ${itemIndex + 1}`}
                </h5>
                {currentItem.tag ? (
                  <span className="ppref-report-item-tag">{currentItem.tag}</span>
                ) : null}
                <button
                  type="button"
                  className="ppref-copy-inline"
                  onClick={() => onCopy(currentItem.title || `条目 ${itemIndex + 1}`)}
                >
                  复制这条
                </button>
              </header>
              {currentItem.groups.map((currentGroup, groupIndex) => (
                <ReportGroupView current={currentGroup} key={`${currentItem.id}-g${groupIndex}`} />
              ))}
            </article>
          ))}
        </section>
      ))}
    </div>
  )
}

/**
 * 产品定位（U8）· 独立 UI 参考。
 *
 * 所有状态都只保存在本组件的内存里：生成、AI 优化、报告、历史、删除均为示例，
 * 不调用旧服务 / 旧 Agent，不访问网络、浏览器存储或真实文件。
 *
 * 已覆盖的原页状态清单（均为本地虚构示例）：
 * - 资料：产品名称 / 产品类型 / 规格 / 价格 / 添加规格／套餐；「可选：上传产品资料」
 *   （查看示例资料 / 添加所选示例 / 选择本地文件（未连接））；「可选：补充说明（可留空）」的
 *   四道补充题：怎么用？客户最终得到什么？ / 客户现在怎么解决？最不满什么？ /
 *   购买前常犹豫什么？有无退款/停用反馈？ / 交付到什么算完成？使用前需什么条件？；
 *   AI 优化（字段润色示例）、AI 助手入口 · AI超级助理、已保存（示例）状态；
 * - 诊断：生成前诊断、生成进度、查看失败示例；
 * - 报告：定位与优势分析报告、产品与定位 / 客户与购买动机 / 价值与优势 / 信任素材 /
 *   购买与表达 / 定位分析详情、查看报告原文 Markdown、模板 v1；
 * - 历史：历史记录、打开报告、查看失败信息、清空示例历史、恢复示例历史；
 * - 其他：切换产品、新建产品、删除产品、确认删除（仅预览）、恢复示例产品、从一个产品开始。
 */
export default function ProductPositionReferencePage({
  onNotice,
  initialState,
}: ProductPositionReferencePageProps = {}) {
  const [state, dispatch] = useReducer(
    productPositionReducer,
    initialState,
    (seed: ProductPositionState | undefined) => seed ?? createInitialProductPositionState(),
  )
  const [switcherOpen, setSwitcherOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<SectionId>('basic')
  const [closedSections, setClosedSections] = useState<Record<SectionId, boolean>>({
    basic: false,
    attachments: false,
    answers: false,
  })
  const [reportTab, setReportTab] = useState<ReportTabKey>('positioning')
  const [assist, setAssist] = useState<AssistState | null>(null)

  const product = selectedProduct(state)
  const latestReport = product ? latestReportFor(state, product.id) : null
  const report = activeReportFor(state)
  const history = product ? historyFor(state, product.id) : []
  const adequacy = product ? checkProductAdequacy(product) : null
  const errors = state.formErrors
  const deleteTarget = state.deleteConfirmId
    ? state.items.find((item) => item.id === state.deleteConfirmId) ?? null
    : null
  const assistSuggestion = assist ? suggestFieldText(assist.target, assist.value, assist.instruction) : ''
  const filledAnswers = product
    ? ANSWER_QUESTIONS.filter((question) => product.answers[question.key].trim()).length
    : 0
  const basicsOk = product ? !hasFieldErrors(validateProductFields(product)) : false

  useEffect(() => {
    if (state.notice) onNotice?.(state.notice)
  }, [state.notice, onNotice])

  useEffect(() => {
    if (state.saveState !== 'saving') return
    const timer = setTimeout(() => dispatch({ type: 'save-finish' }), 450)
    return () => clearTimeout(timer)
  }, [state.saveState])

  useEffect(() => {
    if (!state.generating) return
    const timer = setTimeout(() => {
      if (state.stageIndex < PRODUCT_POSITION_STAGES.length - 1) {
        dispatch({ type: 'advance-stage' })
      } else {
        dispatch({ type: 'complete-analysis' })
      }
    }, 520)
    return () => clearTimeout(timer)
  }, [state.generating, state.stageIndex])

  function handleAnalyze() {
    dispatch({ type: 'start-analyze' })
  }

  function handleCreate() {
    setSwitcherOpen(false)
    dispatch({ type: 'create-product' })
  }

  function handleSelectProduct(id: string) {
    const target = state.items.find((item) => item.id === id)
    setSwitcherOpen(false)
    dispatch({
      type: 'select-product',
      id,
      ...(target
        ? {
            notice: previewNotice('select-product', {
              target: target.name.trim() || '未命名产品',
              effect: `已切换到「${target.name.trim() || '未命名产品'}」的本地示例。`,
            }),
          }
        : {}),
    })
  }

  function handleSelectAiEntry() {
    if (state.items.some((item) => item.id === 'ai-assistant-product')) {
      handleSelectProduct('ai-assistant-product')
      return
    }
    dispatch({
      type: 'notify',
      notice: createPreviewNotice('AI 助手入口', {
        target: 'AI超级助理',
        effect: '示例产品不在当前列表，可点「新建产品」旁的恢复入口或刷新页面找回。',
      }),
    })
  }

  function handleAssist(target: AssistTarget, label: string, value: string, specId?: string) {
    setAssist({ target, labels: label, value, instruction: '', specId })
  }

  function handleCopy(label: string) {
    dispatch({
      type: 'notify',
      notice: createPreviewNotice('复制文本', {
        target: label,
        effect: '未写入系统剪贴板，仅展示本地预览提示。',
      }),
    })
  }

  function handleUnavailableUpload() {
    dispatch({
      type: 'notify',
      notice: unavailableNotice('选择本地文件上传', { target: '产品资料', actionId: 'upload-material' }),
    })
  }

  function handleToggleSection(id: SectionId) {
    setClosedSections((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  function handleRail(section: SectionId) {
    setActiveSection(section)
    setClosedSections((prev) => ({ ...prev, [section]: false }))
  }

  return (
    <div className="ppref-root">
      <header className="ppref-header">
        <div className="ppref-header-main">
          <div className="ppref-title-row">
            <h1 className="ppref-title">产品定位</h1>
            <span className="ppref-demo-badge">{UI_REFERENCE_LABEL}</span>
            <span className="ppref-demo-badge ppref-demo-badge--soft">演示</span>
          </div>
          <p className="ppref-desc">
            建产品档案，生成定位、优势与营销表达底稿。页面中的产品与报告均为虚构示例，仅用于 UI 预览。
          </p>
        </div>
        <div className="ppref-toolbar">
          {product ? (
            <button type="button" className="ppref-ai-entry" onClick={handleSelectAiEntry}>
              <Bot size={14} aria-hidden="true" />
              AI 助手入口 · AI超级助理
            </button>
          ) : null}
          {product && (state.saveState === 'saving' || state.saveState === 'saved') ? (
            <span className="ppref-save-status" role="status" aria-live="polite">
              {state.saveState === 'saving' ? '保存中…' : '已保存（示例）'}
            </span>
          ) : null}
          {product ? (
            <div className="ppref-switcher">
              <button
                type="button"
                className="ppref-btn ppref-switcher-trigger"
                aria-label="切换产品"
                aria-expanded={switcherOpen}
                onClick={() => setSwitcherOpen((open) => !open)}
              >
                <span className="ppref-switcher-name">{product.name.trim() || '未命名产品'}</span>
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {switcherOpen ? (
                <div className="ppref-switcher-menu" role="menu" aria-label="产品列表">
                  {state.items.map((item) => {
                    const status = statusOfProduct(state, item.id)
                    return (
                      <div
                        className={`ppref-switcher-row${item.id === state.selectedId ? ' is-active' : ''}`}
                        key={item.id}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          className="ppref-switcher-item"
                          onClick={() => handleSelectProduct(item.id)}
                        >
                          <span className="ppref-switcher-name">
                            {item.name.trim() || '未命名产品'}
                          </span>
                          <span className={`ppref-status ppref-status--${status.tone}`}>
                            {status.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="ppref-switcher-delete"
                          aria-label={`删除 ${item.name.trim() || '未命名产品'}`}
                          onClick={() => {
                            setSwitcherOpen(false)
                            dispatch({ type: 'request-delete', id: item.id })
                          }}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                        </button>
                      </div>
                    )
                  })}
                  {state.items.length === 0 ? (
                    <p className="ppref-switcher-empty">还没有产品</p>
                  ) : null}
                  <button type="button" role="menuitem" className="ppref-switcher-new" onClick={handleCreate}>
                    <Plus size={14} aria-hidden="true" />
                    新建产品
                  </button>
                </div>
              ) : null}
            </div>
          ) : null}
          <button type="button" className="ppref-btn" aria-label="新建产品" onClick={handleCreate}>
            <Plus size={14} aria-hidden="true" />
            新建产品
          </button>
          {product ? (
            <button
              type="button"
              className="ppref-btn ppref-btn--primary"
              onClick={handleAnalyze}
              disabled={state.generating}
              aria-busy={state.generating || undefined}
            >
              {state.generating ? (
                <Loader2 size={14} className="ppref-spin" aria-hidden="true" />
              ) : (
                <Sparkles size={14} aria-hidden="true" />
              )}
              {state.generating ? '正在生成…' : '生成定位分析'}
            </button>
          ) : null}
        </div>
      </header>

      {state.notice ? (
        <div className="ppref-notice" data-preview-notice role="status" aria-live="polite">
          <Info size={15} aria-hidden="true" />
          <span className="ppref-notice-text">{state.notice.text}</span>
          <button
            type="button"
            className="ppref-notice-close"
            aria-label="关闭预览提示"
            onClick={() => dispatch({ type: 'dismiss-notice' })}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {state.analysisError ? (
        <div className="ppref-alert" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span className="ppref-alert-text">{state.analysisError}</span>
          <button
            type="button"
            className="ppref-alert-close"
            aria-label="关闭提示"
            onClick={() => dispatch({ type: 'dismiss-error' })}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {product ? (
        <div className="ppref-tabs" role="tablist" aria-label="产品定位视图">
          {MODES.map((mode) => (
            <button
              type="button"
              role="tab"
              key={mode}
              aria-selected={state.mode === mode}
              className={`ppref-tab${state.mode === mode ? ' is-active' : ''}`}
              disabled={mode === 'report' && !latestReport}
              onClick={() => dispatch({ type: 'set-mode', mode })}
            >
              <span>{MODE_LABELS[mode]}</span>
              {mode === 'report' && latestReport ? (
                <span className="ppref-tab-dot" aria-hidden="true" />
              ) : null}
              {mode === 'history' ? <span className="ppref-tab-count">{history.length}</span> : null}
            </button>
          ))}
        </div>
      ) : null}

      <main className="ppref-main">
        {!product ? (
          <section className="ppref-empty">
            <div className="ppref-empty-mark" aria-hidden="true">
              <FileText size={26} />
            </div>
            <h2 className="ppref-empty-title">从一个产品开始</h2>
            <p className="ppref-desc">
              填产品名称、类型与规格价格，补充资料后即可查看定位与优势分析的示例报告。
            </p>
            <div className="ppref-empty-actions">
              <button type="button" className="ppref-btn ppref-btn--primary" onClick={handleCreate}>
                <Plus size={14} aria-hidden="true" />
                新建产品
              </button>
              <button
                type="button"
                className="ppref-btn"
                onClick={() => dispatch({ type: 'restore-samples' })}
              >
                恢复示例产品
              </button>
            </div>
          </section>
        ) : null}

        {product && state.mode === 'input' ? (
          <div className="ppref-layout">
            <nav className="ppref-rail" aria-label="资料填写步骤">
              <h2 className="ppref-rail-title">资料填写</h2>
              <button
                type="button"
                className={`ppref-rail-item${basicsOk ? ' is-ok' : ''}${activeSection === 'basic' ? ' is-current' : ''}`}
                aria-current={activeSection === 'basic' ? 'step' : undefined}
                onClick={() => handleRail('basic')}
              >
                <span className="ppref-rail-dot" aria-hidden="true">
                  {basicsOk ? <Check size={11} /> : null}
                </span>
                <span>基本信息</span>
              </button>
              <button
                type="button"
                className={`ppref-rail-item${product.attachments.length > 0 ? ' is-ok' : ''}${activeSection === 'attachments' ? ' is-current' : ''}`}
                aria-current={activeSection === 'attachments' ? 'step' : undefined}
                onClick={() => handleRail('attachments')}
              >
                <span className="ppref-rail-dot" aria-hidden="true">
                  {product.attachments.length > 0 ? <Check size={11} /> : null}
                </span>
                <span>产品资料</span>
                <span className="ppref-rail-meta">{product.attachments.length} 份</span>
              </button>
              <button
                type="button"
                className={`ppref-rail-item${filledAnswers > 0 ? ' is-ok' : ''}${activeSection === 'answers' ? ' is-current' : ''}`}
                aria-current={activeSection === 'answers' ? 'step' : undefined}
                onClick={() => handleRail('answers')}
              >
                <span className="ppref-rail-dot" aria-hidden="true">
                  {filledAnswers > 0 ? <Check size={11} /> : null}
                </span>
                <span>补充说明</span>
                <span className="ppref-rail-meta">已填 {filledAnswers}/4</span>
              </button>
              <p className="ppref-rail-tip">
                {basicsOk
                  ? '基本信息已齐，可以到「诊断」查看生成前检查。'
                  : '填完基本信息后即可生成。'}
              </p>
              <button
                type="button"
                className="ppref-btn"
                onClick={() => dispatch({ type: 'set-mode', mode: 'diagnosis' })}
              >
                <ListChecks size={14} aria-hidden="true" />
                查看诊断
              </button>
            </nav>

            <div className="ppref-form">
              <section
                className={`ppref-section${closedSections.basic ? ' is-closed' : ''}${activeSection === 'basic' ? ' is-current' : ''}`}
              >
                <header className="ppref-section-head">
                  <button
                    type="button"
                    className="ppref-section-toggle"
                    aria-expanded={!closedSections.basic}
                    onClick={() => handleToggleSection('basic')}
                  >
                    <span className="ppref-section-title">产品基本信息</span>
                    <span className="ppref-section-meta">名称 / 类型 / 规格价格</span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </header>
                {!closedSections.basic ? (
                  <div className="ppref-section-body">
                    <div className="ppref-field">
                      <span className="ppref-field-label">
                        产品名称 <em aria-hidden="true">*</em>
                      </span>
                      <AssistTextInput
                        label="产品名称"
                        value={product.name}
                        placeholder="请输入产品名称"
                        disabled={state.generating}
                        invalid={Boolean(errors.name)}
                        onChange={(name) => dispatch({ type: 'update-product', patch: { name } })}
                        onAssist={() => handleAssist('name', '产品名称', product.name)}
                      />
                      {errors.name ? <span className="ppref-field-error">{errors.name}</span> : null}
                    </div>

                    <div className="ppref-field">
                      <span className="ppref-field-label">
                        产品类型 <em aria-hidden="true">*</em>
                      </span>
                      <AssistTextInput
                        label="产品类型"
                        value={product.type}
                        placeholder="请选择或填写产品类型"
                        disabled={state.generating}
                        invalid={Boolean(errors.type)}
                        onChange={(type) => dispatch({ type: 'update-product', patch: { type } })}
                        onAssist={() => handleAssist('type', '产品类型', product.type)}
                      />
                      <div className="ppref-chips" role="group" aria-label="常用产品类型">
                        {TYPE_PRESETS.map((preset) => (
                          <button
                            type="button"
                            key={preset}
                            className={`ppref-chip${product.type === preset ? ' is-active' : ''}`}
                            aria-pressed={product.type === preset}
                            disabled={state.generating}
                            onClick={() => dispatch({ type: 'update-product', patch: { type: preset } })}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      {errors.type ? <span className="ppref-field-error">{errors.type}</span> : null}
                    </div>

                    <div className="ppref-field">
                      <span className="ppref-field-label">
                        规格 / 价格 <em aria-hidden="true">*</em>
                      </span>
                      <div className="ppref-specs">
                        {product.specs.map((spec, index) => (
                          <div className="ppref-spec-card" key={spec.id}>
                            <span className="ppref-spec-index" aria-hidden="true">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <div className="ppref-spec-fields">
                              <AssistTextInput
                                label="规格 / 版本 / 套餐"
                                value={spec.name}
                                placeholder="如：基础版 / 21 天"
                                disabled={state.generating}
                                onChange={(name) =>
                                  dispatch({ type: 'update-spec', specId: spec.id, patch: { name } })
                                }
                                onAssist={() =>
                                  handleAssist('specName', '规格 / 版本 / 套餐', spec.name, spec.id)
                                }
                              />
                              <AssistTextInput
                                label="价格与收费方式"
                                value={spec.price}
                                placeholder="如：2980 元 / 期，或「按需报价」"
                                disabled={state.generating}
                                onChange={(price) =>
                                  dispatch({ type: 'update-spec', specId: spec.id, patch: { price } })
                                }
                                onAssist={() =>
                                  handleAssist('specPrice', '价格与收费方式', spec.price, spec.id)
                                }
                              />
                            </div>
                            <button
                              type="button"
                              className="ppref-spec-remove"
                              aria-label={`移除规格 ${index + 1}`}
                              disabled={state.generating}
                              onClick={() => dispatch({ type: 'remove-spec', specId: spec.id })}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                      <div className="ppref-specs-footer">
                        <button
                          type="button"
                          className="ppref-btn"
                          disabled={state.generating}
                          onClick={() => dispatch({ type: 'add-spec' })}
                        >
                          <Plus size={14} aria-hidden="true" />
                          添加规格／套餐
                        </button>
                        <span className="ppref-hint">空价格≠0 元；按需报价直接写「按需报价」。</span>
                      </div>
                      {errors.specs ? <span className="ppref-field-error">{errors.specs}</span> : null}
                    </div>
                  </div>
                ) : null}
              </section>

              <section
                className={`ppref-section${closedSections.attachments ? ' is-closed' : ''}${activeSection === 'attachments' ? ' is-current' : ''}`}
              >
                <header className="ppref-section-head">
                  <button
                    type="button"
                    className="ppref-section-toggle"
                    aria-expanded={!closedSections.attachments}
                    onClick={() => handleToggleSection('attachments')}
                  >
                    <span className="ppref-section-title">可选：上传产品资料</span>
                    <span className="ppref-section-meta">
                      {product.attachments.length > 0
                        ? `${product.attachments.length} 份示例资料`
                        : '介绍册 / 说明 / 反馈'}
                    </span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </header>
                {!closedSections.attachments ? (
                  <div className="ppref-section-body">
                    <p className="ppref-hint">
                      已在附件中说明的内容，下面补充题可以留空。支持 TXT / Markdown /
                      Word(.docx)，单个不超过 4MB。以下均为本地虚构示例资料，不读取真实文件。
                    </p>
                    <div className="ppref-attachments">
                      <div className="ppref-attachment-actions">
                        <button
                          type="button"
                          className="ppref-btn"
                          onClick={() => dispatch({ type: 'open-sample-picker' })}
                        >
                          <FileText size={14} aria-hidden="true" />
                          查看示例资料
                        </button>
                        <button type="button" className="ppref-btn" onClick={handleUnavailableUpload}>
                          选择本地文件（未连接）
                        </button>
                      </div>

                      {product.attachments.length > 0 ? (
                        <ul className="ppref-attachment-list">
                          {product.attachments.map((file) => (
                            <li className="ppref-attachment" key={file.id}>
                              <span className="ppref-attachment-icon" aria-hidden="true">
                                <FileText size={15} />
                              </span>
                              <span className="ppref-attachment-body">
                                <span className="ppref-attachment-name">{file.fileName}</span>
                                <span className="ppref-attachment-meta">
                                  {sizeLabel(file.size)} ·{' '}
                                  <span
                                    className={`ppref-attachment-status ppref-attachment-status--${file.status}`}
                                  >
                                    {attachmentStatusLabel(file.status)}
                                  </span>
                                  {file.error ? ` · ${file.error}` : ''}
                                </span>
                              </span>
                              <button
                                type="button"
                                className="ppref-attachment-remove"
                                aria-label={`移除资料 ${file.fileName}`}
                                disabled={state.generating}
                                onClick={() => dispatch({ type: 'remove-attachment', id: file.id })}
                              >
                                <Trash2 size={14} aria-hidden="true" />
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="ppref-empty-note">还没有产品资料，添加示例资料即可补齐。</p>
                      )}

                      {state.samplePickerOpen ? (
                        <div className="ppref-picker" role="group" aria-label="选择示例资料">
                          <div className="ppref-picker-head">
                            <strong>选择示例资料</strong>
                            <span className="ppref-hint">
                              以下均为虚构示例文档，不会读取或上传真实文件。
                            </span>
                          </div>
                          <div className="ppref-picker-list">
                            {SAMPLE_ATTACHMENTS.map((sample) => {
                              const picked = state.samplePickIds.includes(sample.id)
                              return (
                                <button
                                  type="button"
                                  key={sample.id}
                                  className={`ppref-picker-item${picked ? ' is-active' : ''}${sample.unsupported ? ' is-unsupported' : ''}`}
                                  aria-pressed={picked}
                                  onClick={() => dispatch({ type: 'toggle-sample-pick', id: sample.id })}
                                >
                                  <span className="ppref-picker-check" aria-hidden="true">
                                    {picked ? <Check size={13} /> : null}
                                  </span>
                                  <span className="ppref-picker-name">{sample.fileName}</span>
                                  <span className="ppref-picker-meta">
                                    {sample.sizeLabel}
                                    {sample.unsupported ? ' · 不支持解析（示例）' : ''}
                                  </span>
                                </button>
                              )
                            })}
                          </div>
                          <div className="ppref-picker-actions">
                            <button
                              type="button"
                              className="ppref-btn"
                              onClick={() => dispatch({ type: 'close-sample-picker' })}
                            >
                              关闭
                            </button>
                            <button
                              type="button"
                              className="ppref-btn ppref-btn--primary"
                              onClick={() => dispatch({ type: 'confirm-sample-picker' })}
                            >
                              添加所选示例
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </section>

              <section
                className={`ppref-section${closedSections.answers ? ' is-closed' : ''}${activeSection === 'answers' ? ' is-current' : ''}`}
              >
                <header className="ppref-section-head">
                  <button
                    type="button"
                    className="ppref-section-toggle"
                    aria-expanded={!closedSections.answers}
                    onClick={() => handleToggleSection('answers')}
                  >
                    <span className="ppref-section-title">可选：补充说明（可留空）</span>
                    <span className="ppref-section-meta">
                      {filledAnswers > 0
                        ? `已填 ${filledAnswers}/4`
                        : '人设或附件已说明的不必重复'}
                    </span>
                    <ChevronDown size={16} aria-hidden="true" />
                  </button>
                </header>
                {!closedSections.answers ? (
                  <div className="ppref-section-body">
                    {ANSWER_QUESTIONS.map((question) => (
                      <div className="ppref-field" key={question.key}>
                        <span className="ppref-field-label">{question.title}</span>
                        <span className="ppref-field-hint">{question.hint}</span>
                        <AssistTextInput
                          label={question.title}
                          value={product.answers[question.key]}
                          multiline
                          rows={3}
                          placeholder="可留空"
                          disabled={state.generating}
                          onChange={(value) =>
                            dispatch({ type: 'update-answer', key: question.key, value })
                          }
                          onAssist={() =>
                            handleAssist(
                              question.key,
                              question.title,
                              product.answers[question.key],
                            )
                          }
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </section>
            </div>
          </div>
        ) : null}

        {product && state.mode === 'diagnosis' ? (
          <div className="ppref-diagnosis">
            <header className="ppref-diagnosis-head">
              <div>
                <h2 className="ppref-section-title">生成前诊断</h2>
                <p className="ppref-desc">
                  按可解释的规则检查：必填三项齐全，且至少说明了「产品提供什么」。
                </p>
              </div>
              <span
                className={`ppref-status ppref-status--${adequacy?.status === 'ok' ? 'ready' : 'failed'}`}
              >
                {adequacy?.status === 'ok' ? '资料可用（示例）' : '资料不足'}
              </span>
            </header>
            <ul className="ppref-check-list">
              {(adequacy?.checks ?? []).map((check) => (
                <li className={`ppref-check${check.ok ? ' is-ok' : ' is-bad'}`} key={check.id}>
                  <span className="ppref-check-icon" aria-hidden="true">
                    {check.ok ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
                  </span>
                  <span className="ppref-check-body">
                    <strong>{check.label}</strong>
                    <span className="ppref-check-detail">{check.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="ppref-hint">
              补充说明已填 {adequacy?.filledAnswers ?? 0}/4 · 可读示例资料{' '}
              {adequacy?.parsedAttachments ?? 0} 份
              {adequacy?.status === 'insufficient' ? ` · ${adequacy.reason}` : ''}
            </p>

            {state.generating ? (
              <section className="ppref-progress" aria-live="polite" aria-busy="true">
                <header className="ppref-progress-head">
                  <h3 className="ppref-progress-title">
                    <Loader2 size={15} className="ppref-spin" aria-hidden="true" />
                    正在生成定位分析（示例）
                  </h3>
                  <span className="ppref-progress-meta">
                    第 {state.stageIndex + 1} / {PRODUCT_POSITION_STAGES.length} 步
                  </span>
                </header>
                <div className="ppref-progress-bar" aria-hidden="true">
                  <span
                    className="ppref-progress-fill"
                    style={{
                      width: `${Math.round(((state.stageIndex + 1) / PRODUCT_POSITION_STAGES.length) * 100)}%`,
                    }}
                  />
                </div>
                <ol className="ppref-stage-list">
                  {PRODUCT_POSITION_STAGES.map((stage, index) => (
                    <li
                      className={`ppref-stage${index < state.stageIndex ? ' is-done' : ''}${index === state.stageIndex ? ' is-current' : ''}`}
                      key={stage.id}
                    >
                      <span className="ppref-stage-dot" aria-hidden="true">
                        {index < state.stageIndex ? <Check size={11} /> : index + 1}
                      </span>
                      <span className="ppref-stage-body">
                        <span className="ppref-stage-name">{stage.roleName}</span>
                        <span className="ppref-stage-role">{stage.roleTag}</span>
                        <span className="ppref-stage-detail">{stage.principle}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            <div className="ppref-diagnosis-actions">
              <button
                type="button"
                className="ppref-btn ppref-btn--primary"
                onClick={handleAnalyze}
                disabled={state.generating}
                aria-busy={state.generating || undefined}
              >
                <Sparkles size={14} aria-hidden="true" />
                {state.generating ? '正在生成…' : latestReport ? '重新分析' : '生成定位分析'}
              </button>
              {latestReport ? (
                <button
                  type="button"
                  className="ppref-btn"
                  onClick={() => dispatch({ type: 'set-mode', mode: 'report' })}
                >
                  查看报告
                </button>
              ) : null}
              <button
                type="button"
                className="ppref-btn"
                onClick={() => dispatch({ type: 'set-mode', mode: 'history' })}
              >
                <History size={14} aria-hidden="true" />
                查看历史（{history.length}）
              </button>
              <button
                type="button"
                className="ppref-btn ppref-btn--ghost"
                onClick={() => dispatch({ type: 'fail-analysis' })}
                disabled={state.generating}
              >
                查看失败示例
              </button>
              <button
                type="button"
                className="ppref-btn ppref-btn--ghost"
                onClick={() => dispatch({ type: 'set-mode', mode: 'input' })}
              >
                修改资料
              </button>
            </div>
          </div>
        ) : null}

        {product && state.mode === 'report' ? (
          report ? (
            <div className="ppref-report">
              {viewingHistoryVersion(state) ? (
                <div className="ppref-history-banner" role="status">
                  <History size={15} aria-hidden="true" />
                  <span>正在查看历史版本：{report.versionLabel}（示例）</span>
                  <button
                    type="button"
                    className="ppref-link"
                    onClick={() => dispatch({ type: 'activate-latest-report' })}
                  >
                    回到最新版本
                  </button>
                </div>
              ) : null}

              <header className="ppref-report-head">
                <div className="ppref-report-title-row">
                  <h2 className="ppref-report-title">
                    {report.view.title.trim() === product.name.trim()
                      ? '定位与优势分析报告'
                      : report.view.title}
                  </h2>
                  <span className="ppref-demo-badge">演示</span>
                </div>
                <div className="ppref-report-actions">
                  <button
                    type="button"
                    className="ppref-btn"
                    onClick={() => dispatch({ type: 'set-mode', mode: 'input' })}
                  >
                    修改资料
                  </button>
                  <button
                    type="button"
                    className="ppref-btn"
                    onClick={handleAnalyze}
                    disabled={state.generating}
                    aria-busy={state.generating || undefined}
                  >
                    <RefreshCw
                      size={14}
                      className={state.generating ? 'ppref-spin' : undefined}
                      aria-hidden="true"
                    />
                    {state.generating ? '分析中…' : '重新分析'}
                  </button>
                  <button
                    type="button"
                    className="ppref-btn"
                    onClick={() => dispatch({ type: 'set-mode', mode: 'history' })}
                  >
                    <History size={14} aria-hidden="true" />
                    历史记录
                  </button>
                </div>
              </header>

              <p className="ppref-report-summary">{report.view.summary}</p>

              {report.view.meta.length > 0 ? (
                <dl className="ppref-meta">
                  {report.view.meta.map((field) => (
                    <div className="ppref-meta-item" key={field.label}>
                      <dt>{field.label}</dt>
                      <dd>{field.value || '未提供'}</dd>
                    </div>
                  ))}
                </dl>
              ) : null}

              <p className="ppref-report-stamp">
                {report.versionLabel} · 模板 {report.templateVersion} · 生成于{' '}
                {report.createdAtLabel} · 仅当前页内预览，未上传服务端
              </p>

              <div className="ppref-compliance" role="status">
                <span className="ppref-compliance-icon" aria-hidden="true">
                  <CheckCircle2 size={16} />
                </span>
                <span>营销表达已通过示例合规检查（违禁词、绝对化用语、无依据数字）。</span>
              </div>

              <div className="ppref-report-tabs" role="tablist" aria-label="报告页签">
                {REPORT_TABS.map((tab) => (
                  <button
                    type="button"
                    role="tab"
                    key={tab.key}
                    id={`ppref-report-tab-${tab.key}`}
                    aria-selected={reportTab === tab.key}
                    aria-controls={`ppref-report-panel-${tab.key}`}
                    className={`ppref-report-tab${reportTab === tab.key ? ' is-active' : ''}`}
                    onClick={() => setReportTab(tab.key)}
                  >
                    <span className="ppref-block-number">
                      {String(tab.index).padStart(2, '0')}
                    </span>
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {REPORT_TABS.map((tab) => {
                if (reportTab !== tab.key) return null
                const chapter = report.view.chapters.find((item) => item.index === tab.index)
                return (
                  <section
                    className="ppref-report-panel"
                    key={tab.key}
                    id={`ppref-report-panel-${tab.key}`}
                    role="tabpanel"
                    aria-labelledby={`ppref-report-tab-${tab.key}`}
                  >
                    {chapter ? (
                      <ReportChapterBody chapter={chapter} onCopy={handleCopy} />
                    ) : (
                      <p className="ppref-empty-note">这一章没有可识别的内容。</p>
                    )}
                  </section>
                )
              })}

              {report.view.chapters.find((item) => item.index === 6) ? (
                <section className="ppref-detail">
                  <header className="ppref-detail-head">
                    <span className="ppref-block-number">06</span>
                    <h3 className="ppref-block-title">定位分析详情</h3>
                    <span className="ppref-block-hint">
                      竞争比较 / 其他方向 / 薄弱环节 / 验证计划
                    </span>
                  </header>
                  <ReportChapterBody
                    chapter={report.view.chapters.find((item) => item.index === 6) as ReportChapter}
                    onCopy={handleCopy}
                  />
                </section>
              ) : null}

              {report.view.unrecognized.length > 0 ? (
                <details className="ppref-raw">
                  <summary>原文未识别的内容（{report.view.unrecognized.length} 段）</summary>
                  {report.view.unrecognized.map((current) => (
                    <div className="ppref-raw-block" key={current.id}>
                      {current.heading ? <h4>{current.heading}</h4> : null}
                    </div>
                  ))}
                </details>
              ) : null}

              <div className="ppref-footnote">
                <button
                  type="button"
                  className="ppref-link"
                  onClick={() => dispatch({ type: 'set-show-original', open: true })}
                >
                  查看报告原文 Markdown
                </button>
              </div>
            </div>
          ) : (
            <div className="ppref-report ppref-report--empty">
              <p className="ppref-empty-note">这份报告没有可解析的内容。</p>
              <div className="ppref-empty-actions">
                <button
                  type="button"
                  className="ppref-btn"
                  onClick={() => dispatch({ type: 'set-mode', mode: 'input' })}
                >
                  回到资料
                </button>
                <button type="button" className="ppref-btn" onClick={handleAnalyze}>
                  重新分析
                </button>
              </div>
            </div>
          )
        ) : null}

        {product && state.mode === 'history' ? (
          <div className="ppref-history">
            <header className="ppref-history-head">
              <div>
                <h2 className="ppref-history-title">历史记录</h2>
                <p className="ppref-desc">
                  「{product.name.trim() || '未命名产品'}」的示例报告与失败尝试；只保留在当前页面内。
                </p>
              </div>
              <div className="ppref-history-meta">
                <span className="ppref-section-meta">{history.length} 条记录</span>
                {history.length > 0 ? (
                  <button
                    type="button"
                    className="ppref-btn ppref-btn--ghost"
                    onClick={() => dispatch({ type: 'clear-history', productId: product.id })}
                  >
                    清空示例历史
                  </button>
                ) : (
                  <button
                    type="button"
                    className="ppref-btn"
                    onClick={() => dispatch({ type: 'restore-sample-history', productId: product.id })}
                  >
                    恢复示例历史
                  </button>
                )}
              </div>
            </header>

            {history.length === 0 ? (
              <div className="ppref-history-empty">
                <History size={22} aria-hidden="true" />
                <p>暂无分析历史。回到资料补充信息后，可生成示例报告。</p>
                <div className="ppref-empty-actions">
                  <button
                    type="button"
                    className="ppref-btn"
                    onClick={() => dispatch({ type: 'set-mode', mode: 'input' })}
                  >
                    回到资料
                  </button>
                  <button type="button" className="ppref-btn" onClick={handleAnalyze}>
                    生成定位分析
                  </button>
                  <button
                    type="button"
                    className="ppref-btn ppref-btn--ghost"
                    onClick={() => dispatch({ type: 'restore-sample-history', productId: product.id })}
                  >
                    恢复示例历史
                  </button>
                </div>
              </div>
            ) : (
              <ul className="ppref-history-list">
                {history.map((entry) => (
                  <li className="ppref-history-item" key={entry.id}>
                    <div className="ppref-history-item-main">
                      <span
                        className={`ppref-status ppref-status--${entry.kind === 'report' ? 'ready' : 'failed'}`}
                      >
                        {entry.kind === 'report' ? '已生成（示例）' : '失败示例'}
                      </span>
                      <h3 className="ppref-history-item-title">{entry.title}</h3>
                      <p className="ppref-history-item-meta">
                        {entry.versionLabel} · {entry.createdAtLabel}
                      </p>
                      {entry.error ? (
                        <p className="ppref-history-item-error" role="note">
                          {entry.error}
                        </p>
                      ) : null}
                    </div>
                    <div className="ppref-history-item-actions">
                      <button
                        type="button"
                        className="ppref-btn"
                        onClick={() => dispatch({ type: 'open-history-entry', id: entry.id })}
                      >
                        {entry.kind === 'report' ? '打开报告' : '查看失败信息'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}

        <p className="ppref-footer">{previewFooterNote()}</p>
      </main>

      {state.showOriginal ? (
        <div
          className="ppref-modal"
          role="dialog"
          aria-modal="true"
          aria-label="报告原文"
          onClick={() => dispatch({ type: 'set-show-original', open: false })}
        >
          <div className="ppref-modal-card" onClick={(event) => event.stopPropagation()}>
            <header className="ppref-modal-head">
              <h2 className="ppref-modal-title">报告原文</h2>
              <button
                type="button"
                className="ppref-modal-close"
                aria-label="关闭报告原文"
                onClick={() => dispatch({ type: 'set-show-original', open: false })}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="ppref-modal-body">
              <pre className="ppref-pre">{report?.markdown || '还没有可查看的原文。'}</pre>
            </div>
            <div className="ppref-modal-actions">
              <button type="button" className="ppref-btn" onClick={() => handleCopy('报告原文')}>
                复制 Markdown（预览）
              </button>
              <button
                type="button"
                className="ppref-btn ppref-btn--primary"
                onClick={() => dispatch({ type: 'set-show-original', open: false })}
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {deleteTarget ? (
        <div
          className="ppref-modal"
          role="dialog"
          aria-modal="true"
          aria-label="删除产品"
          onClick={() => dispatch({ type: 'cancel-delete' })}
        >
          <div className="ppref-modal-card" onClick={(event) => event.stopPropagation()}>
            <header className="ppref-modal-head">
              <h2 className="ppref-modal-title">删除产品</h2>
              <button
                type="button"
                className="ppref-modal-close"
                aria-label="关闭删除确认"
                onClick={() => dispatch({ type: 'cancel-delete' })}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="ppref-modal-body">
              <p className="ppref-delete-text">
                删除「{deleteTarget.name.trim() || '未命名产品'}」及其示例报告？仅影响当前页面的预览，
                不会删除任何真实产品档案。
              </p>
            </div>
            <div className="ppref-modal-actions">
              <button
                type="button"
                className="ppref-btn"
                onClick={() => dispatch({ type: 'cancel-delete' })}
              >
                取消
              </button>
              <button
                type="button"
                className="ppref-btn ppref-btn--danger"
                onClick={() => dispatch({ type: 'confirm-delete' })}
              >
                确认删除（仅预览）
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {assist ? (
        <div
          className="ppref-modal"
          role="dialog"
          aria-modal="true"
          aria-label="AI 优化示例建议"
          onClick={() => setAssist(null)}
        >
          <div className="ppref-modal-card" onClick={(event) => event.stopPropagation()}>
            <header className="ppref-modal-head">
              <h2 className="ppref-modal-title">AI 优化 · 字段润色（示例）</h2>
              <button
                type="button"
                className="ppref-modal-close"
                aria-label="关闭 AI 优化"
                onClick={() => setAssist(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </header>
            <div className="ppref-modal-body">
              <p className="ppref-hint">
                字段：{assist.labels} · 仅展示本地示例建议，不调用模型、不读取真实资料。
              </p>
              <div className="ppref-chips" role="group" aria-label="优化方向（示例）">
                {['更简洁', '更具体', '更专业'].map((instruction) => (
                  <button
                    type="button"
                    key={instruction}
                    className={`ppref-chip${assist.instruction === instruction ? ' is-active' : ''}`}
                    aria-pressed={assist.instruction === instruction}
                    onClick={() =>
                      setAssist((prev) =>
                        prev ? { ...prev, instruction, error: undefined } : prev,
                      )
                    }
                  >
                    {instruction}
                  </button>
                ))}
              </div>
              <div className="ppref-suggestion">
                <span className="ppref-suggestion-label">原文</span>
                <p className="ppref-suggestion-text">{assist.value || '（当前为空）'}</p>
                <span className="ppref-suggestion-label">AI 优化建议（示例）</span>
                <p className="ppref-suggestion-text">{assistSuggestion}</p>
              </div>
              {assist.error ? (
                <p className="ppref-assist-error" role="alert">
                  {assist.error}
                </p>
              ) : null}
              <div className="ppref-assist-actions">
                <button
                  type="button"
                  className="ppref-btn ppref-btn--ghost"
                  onClick={() =>
                    setAssist((prev) =>
                      prev
                        ? {
                            ...prev,
                            error: '示例失败：AI 优化服务暂不可用，请稍后重试或手动填写。',
                          }
                        : prev,
                    )
                  }
                >
                  查看失败示例
                </button>
              </div>
            </div>
            <div className="ppref-modal-actions">
              <button type="button" className="ppref-btn" onClick={() => setAssist(null)}>
                不用
              </button>
              <button
                type="button"
                className="ppref-btn ppref-btn--primary"
                onClick={() => {
                  dispatch({
                    type: 'apply-field-suggestion',
                    target: assist.target,
                    ...(assist.specId ? { specId: assist.specId } : {}),
                    value: assistSuggestion,
                  })
                  setAssist(null)
                }}
              >
                采用建议
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
