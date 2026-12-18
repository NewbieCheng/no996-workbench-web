import { useEffect, useReducer } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  PRODUCT_HUB_STEPS,
  UI_REFERENCE_LABEL,
  previewFooterNote,
  type UiPreviewNotice,
} from '../../local/ui-reference/index.ts'
import {
  CATEGORY_PRESETS,
  DOC_IDS,
  DOC_META,
  SAMPLE_MATERIAL_OPTIONS,
  cognitionStatusLabel,
  confidenceText,
  createInitialHubState,
  docFileLabel,
  docStatusLabel,
  getSelectedRecord,
  hubReducer,
  latestUpdateLabel,
  materialStatusLabel,
  statusOfRecord,
  type HubProductPatch,
  type HubTab,
  type ProductHubState,
} from './model.ts'
import './product-hub.css'

export interface ProductHubPageProps {
  /**
   * 可选的外部提示接收器：每次产生共享的 UI 预览 / 未连接提示时回调一次。
   * 不传时只在本页顶部展示提示条；组件不要求任何必填 props。
   */
  onNotice?: (notice: UiPreviewNotice) => void
  /**
   * 仅供本地预览与 SSR 测试注入起始的纯状态；不传即使用确定初始样例。
   * 页面交互始终只改内存状态，刷新即回到初始样例。
   */
  initialState?: ProductHubState
}

type HubStepId = (typeof PRODUCT_HUB_STEPS)[number]['id']

function resolveStepTab(id: HubStepId): HubTab {
  if (id === 'materials') return 'info'
  if (id === 'cognition') return 'cognition'
  return 'docs'
}

export default function ProductHubPage({ onNotice, initialState }: ProductHubPageProps = {}) {
  const [state, dispatch] = useReducer(
    hubReducer,
    initialState,
    (seed: ProductHubState | undefined): ProductHubState => seed ?? createInitialHubState(),
  )

  const selected = getSelectedRecord(state)
  const product = selected?.product ?? null
  const cognition = selected?.cognition ?? null
  const docs = selected?.docs ?? {}
  const history = selected?.history ?? {}
  const currentDoc = docs[state.docTab] ?? null
  const docHistory = history[state.docTab] ?? []

  /* 模拟处理中占位：只切到预置示例结果，不调用任何模型。 */
  useEffect(() => {
    if (!state.analyzing) return
    const timer = window.setTimeout(() => dispatch({ type: 'cognition-complete' }), 360)
    return () => window.clearTimeout(timer)
  }, [state.analyzing, state.selectedId])

  /* 仅用于页头「保存中 → 已更新本地预览（不落盘）」的视图反馈。 */
  useEffect(() => {
    if (state.saveState !== 'saving') return
    const version = state.saveVersion
    const timer = window.setTimeout(() => dispatch({ type: 'save-finish', version }), 420)
    return () => window.clearTimeout(timer)
  }, [state.saveState, state.saveVersion])

  useEffect(() => {
    if (onNotice && state.notice && state.notice.kind !== 'error') onNotice(state.notice)
  }, [state.notice, onNotice])

  const update = (patch: HubProductPatch): void => {
    dispatch({ type: 'update-product', patch })
  }

  return (
    <section className="ph-root" data-page="product-hub" aria-label="产品中心（UI 预览）">
      <header className="ph-header">
        <div className="ph-header-main">
          <div className="ph-title-row">
            <h1 className="ph-page-title">产品中心</h1>
            <span className="ph-preview-badge">{UI_REFERENCE_LABEL}</span>
          </div>
          <p className="ph-page-desc">
            上传产品资料，AI 解析出基础认知，再形成产品母文档、核心卖点卡与用户洞察卡，供所有创作调用
          </p>
        </div>
        <div className="ph-actions">
          {state.saveState === 'saving' && (
            <span className="ph-save-state" data-save-state="saving" role="status" aria-live="polite">
              <Loader2 size={13} className="ph-spin" aria-hidden="true" />
              保存中…（仅预览）
            </span>
          )}
          {state.saveState === 'saved' && (
            <span
              className="ph-save-state ph-save-state--ok"
              data-save-state="saved"
              role="status"
              aria-live="polite"
            >
              <Check size={13} aria-hidden="true" />
              已更新本地预览（不落盘）
            </span>
          )}
          <button
            type="button"
            className="ph-btn ph-btn--outline ph-btn--sm"
            onClick={() => dispatch({ type: 'create-product' })}
          >
            <Plus size={15} aria-hidden="true" /> 新建产品
          </button>
        </div>
      </header>

      {state.notice && (
        <div
          className={`ph-notice ph-notice--${state.notice.kind}`}
          data-notice-kind={state.notice.kind}
          role={state.notice.kind === 'error' ? 'alert' : 'status'}
          aria-live={state.notice.kind === 'error' ? 'assertive' : 'polite'}
        >
          {state.notice.kind === 'error' && (
            <span className="ph-notice-label">
              <AlertCircle size={12} aria-hidden="true" />
              {state.notice.label}
            </span>
          )}
          <p className="ph-notice-text">{state.notice.text}</p>
          <button
            type="button"
            className="ph-icon-btn"
            aria-label="关闭提示"
            onClick={() => dispatch({ type: 'dismiss-notice' })}
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="ph-layout">
        <aside className="ph-list" aria-label="产品列表">
          <div className="ph-list-title">产品档案（{state.items.length}）</div>
          {state.items.length === 0 ? (
            <div className="ph-list-empty">
              还没有产品档案。
              <br />
              点「新建产品」开始整理第一个产品。
            </div>
          ) : (
            <ul>
              {state.items.map((record) => {
                const status = statusOfRecord(record)
                const active = record.product.id === state.selectedId
                return (
                  <li key={record.product.id}>
                    <button
                      type="button"
                      className={`ph-list-item${active ? ' is-active' : ''}`}
                      aria-pressed={active}
                      onClick={() =>
                        dispatch({ type: 'select-product', id: record.product.id })
                      }
                    >
                      <span className="ph-list-name">
                        {record.product.name.trim() || '未命名产品'}
                      </span>
                      <span className="ph-list-meta">
                        <span className={`ph-status ph-status--${status.tone}`}>
                          {status.text}
                        </span>
                        <span className="ph-list-time">{latestUpdateLabel(record)}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section className="ph-main" aria-label="产品中心工作区">
          {!selected || !product || !cognition ? (
            <div className="ph-empty">
              <div className="ph-empty-title">从一份产品资料开始</div>
              <p>
                填写产品名称、类别、规格、品牌和简介，上传产品资料，AI
                会整理出结构化基础认知，再生成三份母文档：产品母文档、核心卖点卡、用户洞察卡。
              </p>
              <button
                type="button"
                className="ph-btn ph-btn--primary"
                onClick={() => dispatch({ type: 'create-product' })}
              >
                <Plus size={16} aria-hidden="true" /> 新建产品
              </button>
            </div>
          ) : (
            <>
              <div className="ph-head">
                <div className="ph-head-title">
                  {state.renaming ? (
                    <form
                      className="ph-rename-form"
                      onSubmit={(event) => {
                        event.preventDefault()
                        dispatch({ type: 'rename-save' })
                      }}
                    >
                      <label className="ph-sr-only" htmlFor="ph-rename-input">
                        产品名称
                      </label>
                      <input
                        id="ph-rename-input"
                        className="ph-input"
                        value={state.renameDraft}
                        placeholder="输入产品名称"
                        maxLength={80}
                        autoFocus
                        onChange={(event) =>
                          dispatch({ type: 'rename-change', value: event.target.value })
                        }
                      />
                      <button type="submit" className="ph-btn ph-btn--primary ph-btn--sm">
                        <Check size={14} aria-hidden="true" /> 保存名称
                      </button>
                      <button
                        type="button"
                        className="ph-btn ph-btn--ghost ph-btn--sm"
                        onClick={() => dispatch({ type: 'rename-cancel' })}
                      >
                        取消
                      </button>
                    </form>
                  ) : (
                    <>
                      <h2>{product.name.trim() || '未命名产品'}</h2>
                      <button
                        type="button"
                        className="ph-btn ph-btn--ghost ph-btn--sm ph-rename-btn"
                        onClick={() => dispatch({ type: 'rename-start' })}
                      >
                        <Pencil size={13} aria-hidden="true" /> 重命名
                      </button>
                    </>
                  )}
                </div>
                <div className="ph-tabs" role="tablist" aria-label="产品记忆步骤">
                  {PRODUCT_HUB_STEPS.map((step, index) => {
                    const tab = resolveStepTab(step.id)
                    const active = state.tab === tab
                    return (
                      <button
                        key={step.id}
                        type="button"
                        role="tab"
                        id={`ph-tab-${tab}`}
                        aria-selected={active}
                        aria-controls={`ph-panel-${tab}`}
                        className={`ph-tab${active ? ' is-active' : ''}`}
                        onClick={() => dispatch({ type: 'set-tab', tab })}
                      >
                        {index + 1} {step.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              {state.tab === 'info' && (
                <div
                  className="ph-info"
                  id="ph-panel-info"
                  role="tabpanel"
                  aria-labelledby="ph-tab-info"
                >
                  <div className="ph-hint">
                    填入产品基本信息并添加产品资料。TXT / Markdown
                    示例会直接展示示例文本；PDF 和图片示例先保存为待解析占位，点「查看示例解析」查看示例摘要（UI
                    预览：不读取本机文件、不连接桥接服务、不调用模型）。
                  </div>

                  <div className="ph-form-grid">
                    <label className="ph-field ph-field--wide">
                      <span>
                        产品名称<em>*</em>
                      </span>
                      <input
                        className="ph-input"
                        value={product.name}
                        placeholder="例如：AI超级助理"
                        maxLength={80}
                        onChange={(event) => update({ name: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>产品类别</span>
                      <input
                        className="ph-input"
                        list="ph-category-options"
                        value={product.category}
                        placeholder="选择或填写，例如：软件 / 工具"
                        onChange={(event) => update({ category: event.target.value })}
                      />
                      <datalist id="ph-category-options">
                        {CATEGORY_PRESETS.map((item) => (
                          <option key={item} value={item} />
                        ))}
                      </datalist>
                    </label>
                    <label className="ph-field">
                      <span>品牌</span>
                      <input
                        className="ph-input"
                        value={product.brand}
                        placeholder="例如：今天不加班"
                        onChange={(event) => update({ brand: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>规格</span>
                      <input
                        className="ph-input"
                        value={product.spec}
                        placeholder="例如：一台电脑一套"
                        onChange={(event) => update({ spec: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>价格</span>
                      <input
                        className="ph-input"
                        value={product.price}
                        placeholder="例如：示例价 6 元 / 罐"
                        onChange={(event) => update({ price: event.target.value })}
                      />
                    </label>
                    <label className="ph-field ph-field--wide">
                      <span>一句话卖点</span>
                      <input
                        className="ph-input"
                        value={product.tagline}
                        placeholder="例如：把本人与业务，装进自己的 AI 工作台"
                        onChange={(event) => update({ tagline: event.target.value })}
                      />
                    </label>
                    <label className="ph-field ph-field--wide">
                      <span>产品简介</span>
                      <textarea
                        className="ph-textarea"
                        rows={3}
                        value={product.description}
                        placeholder="一句话或几句话介绍产品是什么、给谁用、解决什么问题"
                        onChange={(event) => update({ description: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>目标用户（每行一条）</span>
                      <textarea
                        className="ph-textarea"
                        rows={3}
                        value={product.targetUsers}
                        placeholder="例如：企业老板、创业者、个人 IP 创作者"
                        onChange={(event) => update({ targetUsers: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>核心卖点（每行一条）</span>
                      <textarea
                        className="ph-textarea"
                        rows={3}
                        value={product.sellingPoints}
                        placeholder="例如：本地部署，一台电脑一套"
                        onChange={(event) => update({ sellingPoints: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>使用场景（每行一条）</span>
                      <textarea
                        className="ph-textarea"
                        rows={3}
                        value={product.scenarios}
                        placeholder="例如：写朋友圈"
                        onChange={(event) => update({ scenarios: event.target.value })}
                      />
                    </label>
                    <label className="ph-field">
                      <span>表达语气</span>
                      <textarea
                        className="ph-textarea"
                        rows={2}
                        value={product.tone}
                        placeholder="例如：清爽、松弛、真诚；不夸大功效"
                        onChange={(event) => update({ tone: event.target.value })}
                      />
                    </label>
                  </div>

                  <div className="ph-upload">
                    <div className="ph-upload-head">
                      <div>
                        <div className="ph-section-title">产品资料上传</div>
                        <div className="ph-section-hint">
                          支持 PDF、Word、TXT、Markdown、图片；可添加多份示例资料，不会上传或读取本机文件。
                        </div>
                      </div>
                      <button
                        type="button"
                        className="ph-btn ph-btn--outline ph-btn--sm"
                        aria-expanded={state.addPanelOpen}
                        aria-controls="ph-add-panel"
                        onClick={() =>
                          dispatch({ type: state.addPanelOpen ? 'close-add-panel' : 'open-add-panel' })
                        }
                      >
                        <Upload size={15} aria-hidden="true" />{' '}
                        {state.addPanelOpen ? '收起添加' : '上传资料'}
                      </button>
                    </div>

                    {state.addPanelOpen && (
                      <div
                        className="ph-add-panel"
                        id="ph-add-panel"
                        role="region"
                        aria-label="添加产品资料（示例）"
                      >
                        <div className="ph-add-tabs" role="tablist" aria-label="添加资料方式">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={state.addMode === 'sample'}
                            className={`ph-add-tab${state.addMode === 'sample' ? ' is-active' : ''}`}
                            onClick={() => dispatch({ type: 'set-add-mode', mode: 'sample' })}
                          >
                            选择示例文件
                          </button>
                          <button
                            type="button"
                            role="tab"
                            aria-selected={state.addMode === 'paste'}
                            className={`ph-add-tab${state.addMode === 'paste' ? ' is-active' : ''}`}
                            onClick={() => dispatch({ type: 'set-add-mode', mode: 'paste' })}
                          >
                            粘贴文本
                          </button>
                        </div>

                        {state.addMode === 'sample' ? (
                          <>
                            <p className="ph-add-hint">
                              选择一份本地预置的示例资料，仅登记示例文件名、状态与示例解析文本；不会打开文件选择器，也不会上传或解析真实文件。
                            </p>
                            <ul className="ph-sample-list">
                              {SAMPLE_MATERIAL_OPTIONS.map((option) => (
                                <li key={option.id}>
                                  <div className="ph-sample-meta">
                                    <span className="ph-sample-icon">
                                      {option.kind === 'image' ? (
                                        <ImageIcon size={15} aria-hidden="true" />
                                      ) : (
                                        <FileText size={15} aria-hidden="true" />
                                      )}
                                    </span>
                                    <div>
                                      <div className="ph-sample-name">{option.fileName}</div>
                                      <div className="ph-sample-sub">
                                        {option.kindLabel} · {option.sizeLabel} ·{' '}
                                        {option.status === 'pending' ? '待解析占位（示例）' : '可直接查看示例解析'}
                                      </div>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    className="ph-btn ph-btn--outline ph-btn--sm"
                                    onClick={() =>
                                      dispatch({ type: 'add-sample-material', sampleId: option.id })
                                    }
                                  >
                                    <Plus size={13} aria-hidden="true" /> 添加示例
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </>
                        ) : (
                          <div className="ph-paste-form">
                            <label className="ph-field">
                              <span>资料名称（可选）</span>
                              <input
                                className="ph-input"
                                value={state.materialLabel}
                                placeholder="例如：产品补充说明（示例）"
                                onChange={(event) =>
                                  dispatch({ type: 'set-material-label', value: event.target.value })
                                }
                              />
                            </label>
                            <label className="ph-field">
                              <span>
                                资料内容<em>*</em>
                              </span>
                              <textarea
                                className="ph-textarea"
                                rows={4}
                                value={state.materialText}
                                placeholder="粘贴一两段产品资料文本（仅用于当前页面演示）"
                                onChange={(event) =>
                                  dispatch({ type: 'set-material-text', value: event.target.value })
                                }
                              />
                            </label>
                            {state.materialError && (
                              <p className="ph-inline-error" role="alert">
                                {state.materialError}
                              </p>
                            )}
                            <div className="ph-add-actions">
                              <button
                                type="button"
                                className="ph-btn ph-btn--primary ph-btn--sm"
                                onClick={() => dispatch({ type: 'add-pasted-material' })}
                              >
                                <Plus size={14} aria-hidden="true" /> 添加为示例资料
                              </button>
                              <button
                                type="button"
                                className="ph-btn ph-btn--ghost ph-btn--sm"
                                onClick={() => dispatch({ type: 'close-add-panel' })}
                              >
                                取消
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {product.materials.length === 0 ? (
                      <div className="ph-upload-empty">还没有上传资料</div>
                    ) : (
                      <ul className="ph-source-list">
                        {product.materials.map((material) => {
                          const expanded = state.expandedMaterialId === material.id
                          const pending = material.status === 'pending'
                          return (
                            <li key={material.id} className="ph-source-item">
                              <div className="ph-source-row">
                                <span className="ph-source-icon">
                                  {material.kind === 'image' ? (
                                    <ImageIcon size={16} aria-hidden="true" />
                                  ) : (
                                    <FileText size={16} aria-hidden="true" />
                                  )}
                                </span>
                                <span className="ph-source-name" title={material.label}>
                                  {material.label}
                                </span>
                                <span
                                  className={`ph-source-status ph-source-status--${material.status}`}
                                >
                                  {pending && (
                                    <Loader2 size={11} className="ph-spin" aria-hidden="true" />
                                  )}
                                  {materialStatusLabel(material.status)}
                                </span>
                                <button
                                  type="button"
                                  className="ph-text-btn"
                                  aria-expanded={expanded}
                                  onClick={() =>
                                    dispatch({ type: 'toggle-material-parse', id: material.id })
                                  }
                                >
                                  {expanded ? '收起示例解析' : '查看示例解析'}
                                </button>
                                <button
                                  type="button"
                                  className="ph-icon-btn"
                                  aria-label={`移除 ${material.label}`}
                                  onClick={() =>
                                    dispatch({ type: 'remove-material', id: material.id })
                                  }
                                >
                                  <X size={15} aria-hidden="true" />
                                </button>
                              </div>
                              {pending && (
                                <div className="ph-source-uploading" role="status">
                                  <Loader2 size={12} className="ph-spin" aria-hidden="true" />
                                  上传占位（示例）· 尚未真正上传或解析，点「查看示例解析」查看示例摘要
                                </div>
                              )}
                              {expanded && (
                                <div className="ph-source-preview" data-material-preview={material.id}>
                                  <div className="ph-source-preview-head">
                                    <span>示例解析结果</span>
                                    <span>
                                      {material.kind === 'image'
                                        ? '图片资料'
                                        : material.kind === 'document'
                                          ? '文档资料'
                                          : '文本资料'}
                                      {' · '}
                                      仅示例文本
                                    </span>
                                  </div>
                                  <p className="ph-source-preview-text">{material.content}</p>
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ul>
                    )}
                  </div>

                  <label className="ph-field ph-field--wide">
                    <span>口述 / 补充资料</span>
                    <textarea
                      className="ph-textarea"
                      rows={4}
                      value={product.notes}
                      placeholder="直接写下产品要点、成分、卖点、客户常问的问题等，每行一条即可"
                      onChange={(event) => update({ notes: event.target.value })}
                    />
                  </label>

                  <div className="ph-info-footer">
                    <button
                      type="button"
                      className="ph-btn ph-btn--primary"
                      onClick={() => dispatch({ type: 'start-cognition' })}
                      disabled={state.analyzing}
                    >
                      {state.analyzing ? (
                        <Loader2 size={15} className="ph-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles size={15} aria-hidden="true" />
                      )}
                      {state.analyzing ? '解析中（示例）…' : '开始 AI 解析'}
                    </button>
                    <button
                      type="button"
                      className="ph-btn ph-btn--ghost ph-btn--danger-text"
                      onClick={() => dispatch({ type: 'request-delete', id: product.id })}
                    >
                      <Trash2 size={15} aria-hidden="true" /> 删除产品
                    </button>
                  </div>

                  {state.deletingId === product.id && (
                    <div
                      className="ph-confirm"
                      role="alertdialog"
                      aria-label="确认删除产品"
                      aria-describedby="ph-delete-confirm-desc"
                    >
                      <div className="ph-confirm-body">
                        <div className="ph-confirm-title">
                          删除产品「{product.name.trim() || '未命名产品'}」及其三份母文档？
                        </div>
                        <p id="ph-delete-confirm-desc">
                          仅从当前页面的本地预览中移除；刷新页面会恢复初始样例，不会删除任何真实产品档案或数据。
                        </p>
                      </div>
                      <div className="ph-confirm-actions">
                        <button
                          type="button"
                          className="ph-btn ph-btn--danger ph-btn--sm"
                          onClick={() => dispatch({ type: 'confirm-delete' })}
                        >
                          <Trash2 size={14} aria-hidden="true" /> 确认删除
                        </button>
                        <button
                          type="button"
                          className="ph-btn ph-btn--outline ph-btn--sm"
                          onClick={() => dispatch({ type: 'cancel-delete' })}
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {state.tab === 'cognition' && (
                <div
                  className="ph-cognition"
                  id="ph-panel-cognition"
                  role="tabpanel"
                  aria-labelledby="ph-tab-cognition"
                >
                  {state.analyzing && (
                    <div className="ph-processing" role="status" aria-live="polite">
                      <Loader2 size={18} className="ph-spin" aria-hidden="true" />
                      <div>
                        <div className="ph-processing-title">示例解析处理中…</div>
                        <p>
                          正在整理产品资料与基础认知的示例结果；不会调用模型、上传资料或写入持久存储。
                        </p>
                      </div>
                    </div>
                  )}

                  {cognition.status === 'not-generated' ? (
                    <div className="ph-empty">
                      <div className="ph-empty-title">还没有基础认知</div>
                      <p>先填写产品资料，再点「开始 AI 解析」。</p>
                      <button
                        type="button"
                        className="ph-btn ph-btn--primary"
                        onClick={() => dispatch({ type: 'start-cognition' })}
                        disabled={state.analyzing}
                      >
                        <Sparkles size={15} aria-hidden="true" />{' '}
                        {state.analyzing ? '解析中（示例）…' : '开始 AI 解析'}
                      </button>
                    </div>
                  ) : state.cognitionEditing && state.cognitionDraft ? (
                    <div className="ph-cognition-edit">
                      <div className="ph-cognition-head">
                        <div className="ph-section-title">编辑基础认知（仅当前页面）</div>
                        <span className="ph-status ph-status--partial">示例草稿 · 编辑中</span>
                      </div>
                      <div className="ph-cognition-sections">
                        <label className="ph-cognition-card">
                          <span className="ph-cognition-label">一句话总结</span>
                          <span className="ph-cognition-hint">
                            概括产品是什么、核心记忆点与场景
                          </span>
                          <textarea
                            className="ph-textarea"
                            rows={4}
                            value={state.cognitionDraft.summary}
                            onChange={(event) =>
                              dispatch({
                                type: 'cognition-edit-change',
                                field: 'summary',
                                value: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="ph-cognition-card">
                          <span className="ph-cognition-label">目标人群</span>
                          <span className="ph-cognition-hint">适合谁、典型使用场景、不适合谁</span>
                          <textarea
                            className="ph-textarea"
                            rows={3}
                            value={state.cognitionDraft.targetAudience}
                            onChange={(event) =>
                              dispatch({
                                type: 'cognition-edit-change',
                                field: 'targetAudience',
                                value: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="ph-cognition-card">
                          <span className="ph-cognition-label">核心定位</span>
                          <span className="ph-cognition-hint">一句话定位与差异化</span>
                          <textarea
                            className="ph-textarea"
                            rows={2}
                            value={state.cognitionDraft.positioning}
                            onChange={(event) =>
                              dispatch({
                                type: 'cognition-edit-change',
                                field: 'positioning',
                                value: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="ph-cognition-card">
                          <span className="ph-cognition-label">表达语气</span>
                          <span className="ph-cognition-hint">沟通口吻与表达边界</span>
                          <textarea
                            className="ph-textarea"
                            rows={2}
                            value={state.cognitionDraft.tone}
                            onChange={(event) =>
                              dispatch({
                                type: 'cognition-edit-change',
                                field: 'tone',
                                value: event.target.value,
                              })
                            }
                          />
                        </label>
                        <label className="ph-cognition-card ph-cognition-card--wide">
                          <span className="ph-cognition-label">关键词</span>
                          <span className="ph-cognition-hint">用顿号、逗号或换行分隔</span>
                          <textarea
                            className="ph-textarea"
                            rows={2}
                            value={state.cognitionDraft.keywordsText}
                            onChange={(event) =>
                              dispatch({
                                type: 'cognition-edit-change',
                                field: 'keywordsText',
                                value: event.target.value,
                              })
                            }
                          />
                        </label>
                      </div>
                      <div className="ph-cognition-edit-actions">
                        <button
                          type="button"
                          className="ph-btn ph-btn--primary"
                          onClick={() => dispatch({ type: 'cognition-edit-save' })}
                        >
                          <Check size={15} aria-hidden="true" /> 保存修改
                        </button>
                        <button
                          type="button"
                          className="ph-btn ph-btn--outline"
                          onClick={() => dispatch({ type: 'cognition-edit-cancel' })}
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="ph-cognition-head">
                        <div className="ph-section-title">产品理解与结构化信息</div>
                        <span
                          className={`ph-status ph-status--${
                            cognition.status === 'confirmed' ? 'ready' : 'partial'
                          }`}
                        >
                          {cognitionStatusLabel(cognition)} · 示例置信度：
                          {confidenceText(cognition.confidence)}
                        </span>
                      </div>
                      <div className="ph-cognition-grid">
                        <div className="ph-cognition-sections">
                          <div className="ph-cognition-card">
                            <span className="ph-cognition-label">一句话总结</span>
                            <span className="ph-cognition-hint">产品摘要（示例）</span>
                            <p className="ph-cognition-value">{cognition.summary}</p>
                          </div>
                          <div className="ph-cognition-card">
                            <span className="ph-cognition-label">目标人群</span>
                            <span className="ph-cognition-hint">适合谁与典型场景</span>
                            <p className="ph-cognition-value">{cognition.targetAudience}</p>
                          </div>
                          <div className="ph-cognition-card">
                            <span className="ph-cognition-label">核心定位</span>
                            <span className="ph-cognition-hint">一句话定位与差异化</span>
                            <p className="ph-cognition-value">{cognition.positioning}</p>
                          </div>
                          <div className="ph-cognition-card">
                            <span className="ph-cognition-label">表达语气</span>
                            <span className="ph-cognition-hint">沟通口吻与表达边界</span>
                            <p className="ph-cognition-value">{cognition.tone}</p>
                          </div>
                          <div className="ph-cognition-card ph-cognition-card--wide">
                            <span className="ph-cognition-label">关键词</span>
                            <span className="ph-cognition-hint">来自当前页面的示例认知</span>
                            <ul className="ph-cognition-keywords">
                              {cognition.keywords.map((keyword) => (
                                <li key={keyword}>{keyword}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <aside className="ph-summary">
                          <div className="ph-summary-title">AI 结构化总结</div>
                          <dl>
                            <div>
                              <dt>核心定位</dt>
                              <dd>{cognition.positioning || '（待补充）'}</dd>
                            </div>
                            <div>
                              <dt>适用人群</dt>
                              <dd>{cognition.targetAudience || '（待补充）'}</dd>
                            </div>
                            <div>
                              <dt>关键词</dt>
                              <dd>{cognition.keywords.join('、') || '（待补充）'}</dd>
                            </div>
                            <div>
                              <dt>语气基调</dt>
                              <dd>{cognition.tone || '（待补充）'}</dd>
                            </div>
                            <div>
                              <dt>生成方式</dt>
                              <dd>示例草稿（未调用模型）</dd>
                            </div>
                            <div>
                              <dt>当前状态</dt>
                              <dd>{cognitionStatusLabel(cognition)}</dd>
                            </div>
                          </dl>
                          <div className="ph-summary-actions">
                            {cognition.status === 'draft' && (
                              <button
                                type="button"
                                className="ph-btn ph-btn--primary ph-summary-btn"
                                onClick={() => dispatch({ type: 'confirm-cognition' })}
                              >
                                <CheckCircle2 size={15} aria-hidden="true" /> 确认认知
                              </button>
                            )}
                            <button
                              type="button"
                              className="ph-btn ph-btn--outline ph-summary-btn"
                              onClick={() => dispatch({ type: 'cognition-edit-start' })}
                            >
                              <Pencil size={15} aria-hidden="true" /> 编辑认知
                            </button>
                            <button
                              type="button"
                              className="ph-btn ph-btn--primary ph-summary-btn"
                              onClick={() => dispatch({ type: 'generate-all-docs' })}
                            >
                              <Sparkles size={15} aria-hidden="true" /> 生成三份母文档
                            </button>
                            <button
                              type="button"
                              className="ph-btn ph-btn--outline ph-summary-btn"
                              onClick={() => dispatch({ type: 'start-cognition' })}
                              disabled={state.analyzing}
                            >
                              <RefreshCw size={15} aria-hidden="true" /> 重新解析
                            </button>
                          </div>
                        </aside>
                      </div>
                    </>
                  )}
                </div>
              )}

              {state.tab === 'docs' && (
                <div
                  className="ph-docs"
                  id="ph-panel-docs"
                  role="tabpanel"
                  aria-labelledby="ph-tab-docs"
                >
                  {DOC_IDS.every((id) => !docs[id]) ? (
                    <div className="ph-empty">
                      <div className="ph-empty-title">还没有生成三份母文档</div>
                      <p>
                        先完成基础认知，再点「生成三份母文档」。示例生成仅整理当前页面内容，不调用模型。
                      </p>
                      <button
                        type="button"
                        className="ph-btn ph-btn--primary"
                        onClick={() => dispatch({ type: 'generate-all-docs' })}
                      >
                        <Sparkles size={15} aria-hidden="true" /> 生成三份母文档
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="ph-doc-tabs" role="tablist" aria-label="三份母文档">
                        {DOC_IDS.map((id) => {
                          const meta = DOC_META[id]
                          const doc = docs[id]
                          const active = state.docTab === id
                          const statusTone = doc
                            ? doc.status === 'confirmed'
                              ? 'confirmed'
                              : 'draft'
                            : 'missing'
                          return (
                            <button
                              key={id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              className={`ph-doc-tab${active ? ' is-active' : ''}`}
                              onClick={() => dispatch({ type: 'open-doc-tab', docTab: id })}
                            >
                              <span className="ph-doc-tab-title">{meta.title}</span>
                              <span className="ph-doc-tab-role">{meta.role}</span>
                              <span className={`ph-doc-status ph-doc-status--${statusTone}`}>
                                {doc ? docStatusLabel(doc) : '未生成'}
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      {!currentDoc ? (
                        <div className="ph-empty">
                          <div className="ph-empty-title">
                            《{DOC_META[state.docTab].title}》还没生成
                          </div>
                          <button
                            type="button"
                            className="ph-btn ph-btn--primary"
                            onClick={() => dispatch({ type: 'generate-all-docs' })}
                          >
                            <Sparkles size={15} aria-hidden="true" /> 生成三份母文档
                          </button>
                        </div>
                      ) : (
                        <div className="ph-doc-panel">
                          <div className="ph-doc-bar">
                            <div className="ph-doc-file">
                              <FileText size={15} aria-hidden="true" />
                              <span className="ph-doc-file-name">{docFileLabel(currentDoc)}</span>
                              <span className="ph-doc-meta">
                                {currentDoc.status === 'confirmed' ? '示例确认' : '示例草稿'} ·{' '}
                                {currentDoc.updatedLabel}
                              </span>
                            </div>
                            <div className="ph-doc-actions">
                              {!state.editingDoc ? (
                                <button
                                  type="button"
                                  className="ph-btn ph-btn--outline ph-btn--sm"
                                  onClick={() => dispatch({ type: 'start-edit-doc' })}
                                >
                                  <Pencil size={14} aria-hidden="true" /> 编辑
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    className="ph-btn ph-btn--primary ph-btn--sm"
                                    onClick={() => dispatch({ type: 'save-doc' })}
                                  >
                                    <Check size={14} aria-hidden="true" /> 保存修改
                                  </button>
                                  <button
                                    type="button"
                                    className="ph-btn ph-btn--ghost ph-btn--sm"
                                    onClick={() => dispatch({ type: 'cancel-edit-doc' })}
                                  >
                                    取消
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                className="ph-btn ph-btn--outline ph-btn--sm"
                                onClick={() => dispatch({ type: 'regenerate-doc' })}
                              >
                                <RefreshCw size={14} aria-hidden="true" /> 重新生成
                              </button>
                              {currentDoc.status !== 'confirmed' && (
                                <button
                                  type="button"
                                  className="ph-btn ph-btn--primary ph-btn--sm"
                                  onClick={() => dispatch({ type: 'confirm-doc' })}
                                >
                                  <CheckCircle2 size={14} aria-hidden="true" /> 确认入库
                                </button>
                              )}
                              <button
                                type="button"
                                className="ph-btn ph-btn--outline ph-btn--sm"
                                onClick={() => dispatch({ type: 'copy-doc' })}
                              >
                                <ClipboardCopy size={14} aria-hidden="true" /> 复制
                              </button>
                              <button
                                type="button"
                                className="ph-btn ph-btn--outline ph-btn--sm"
                                onClick={() => dispatch({ type: 'download-doc' })}
                              >
                                <Download size={14} aria-hidden="true" /> 下载
                              </button>
                            </div>
                          </div>

                          {state.editingDoc ? (
                            <textarea
                              className="ph-textarea ph-doc-editor"
                              aria-label={`编辑 ${currentDoc.title}`}
                              value={state.docDraft}
                              rows={26}
                              spellCheck={false}
                              onChange={(event) =>
                                dispatch({ type: 'change-doc-draft', value: event.target.value })
                              }
                            />
                          ) : (
                            <article
                              className="ph-md"
                              aria-label={`${currentDoc.title} 正文（示例）`}
                            >
                              <h1>{currentDoc.title}</h1>
                              <div className="ph-md-summary">摘要：{currentDoc.summary}</div>
                              {currentDoc.sections.map((section, index) => (
                                <section key={`${section.heading}-${index}`}>
                                  <h2>{section.heading}</h2>
                                  {section.paragraphs.map((paragraph, paragraphIndex) => (
                                    <p key={paragraphIndex}>{paragraph}</p>
                                  ))}
                                </section>
                              ))}
                              <p className="ph-md-foot">
                                版本：{currentDoc.versionLabel} · 更新：{currentDoc.updatedLabel} ·
                                示例内容仅作 UI 预览，发布前请人工核对。
                              </p>
                            </article>
                          )}

                          {docHistory.length > 0 && (
                            <div className="ph-history">
                              <button
                                type="button"
                                className="ph-history-toggle"
                                aria-expanded={state.showHistory}
                                onClick={() => dispatch({ type: 'open-doc-history' })}
                              >
                                历史版本（{docHistory.length}）{state.showHistory ? ' ▴' : ' ▾'}
                              </button>
                              {state.showHistory && (
                                <ul>
                                  {docHistory.map((snapshot, index) => (
                                    <li key={`${snapshot.versionLabel}-${index}`}>
                                      <span className="ph-history-version">
                                        {snapshot.versionLabel}
                                      </span>
                                      <span className="ph-history-label">
                                        {snapshot.savedLabel}
                                      </span>
                                      <span className="ph-history-summary">
                                        {snapshot.summary}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      <div className="ph-docs-footer">
                        <button
                          type="button"
                          className="ph-btn ph-btn--outline"
                          onClick={() => dispatch({ type: 'generate-all-docs' })}
                        >
                          <Sparkles size={15} aria-hidden="true" /> 全部重新生成
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <footer className="ph-footer">
        <span>{previewFooterNote('zh-CN')}</span>
      </footer>
    </section>
  )
}
