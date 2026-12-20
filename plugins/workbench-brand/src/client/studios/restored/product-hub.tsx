/**
 * Streamlined 产品中心 (product-hub) sharing RestoredHeader single-row topbar.
 * Reuses `foundation-model.ts` and `foundation-store.ts` 100% with zero lost
 * fields, selling points, or draft storage.
 */
import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  type StudioViewMode,
} from './shared/history.tsx'
import {
  MAX_SELLING_POINTS,
  PRODUCT_LIMITS,
  cloneProductForm,
  createProductState,
  findReference,
  formatSellingPoints,
  nextFoundationId,
  productEntryKey,
  validateProduct,
  withProductSource,
  type ProductForm,
  type ProductLocalState,
} from '../pages/foundation-model.ts'
import {
  readFoundationDraft,
  rememberFoundationProductChoice,
  writeFoundationDraft,
} from '../pages/foundation-store.ts'
import { studioScopeKey } from '../draftStore.ts'
import type { StudioPageProps } from '../types.ts'

export function RestoredProductHubStudio({ context, actions }: StudioPageProps) {
  const titleId = useId()
  useRestoredStyle('product-hub', `${restoredCss}\n${visualCss}`)

  const scopeKey = useMemo(
    () => studioScopeKey({ spaceId: context?.spaceId, projectId: context?.projectId, pageId: 'product-hub' }),
    [context?.spaceId, context?.projectId],
  )
  const [state, setState] = useState<ProductLocalState>(() => {
    const saved = readFoundationDraft<ProductLocalState>(scopeKey)
    return saved ?? createProductState(context)
  })
  const [view, setView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<ProductForm>(context?.spaceId, 'product-hub')
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [aiResult, setAiResult] = useState('')
  const [running, setRunning] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  const connected = context?.execution?.status().state === 'ready'
  const currentKey = productEntryKey(state.sourceId)
  const form = state.drafts[currentKey] ?? state.drafts.__new__ ?? {
    name: '', sellingPoints: [], specs: '', price: '', certificates: '', masterDocRef: '', materialRefIds: [],
  }

  const commit = useCallback(
    (next: ProductLocalState) => {
      writeFoundationDraft(scopeKey, next)
      setState(next)
    },
    [scopeKey],
  )

  const updateForm = useCallback(
    (updater: (prev: ProductForm) => ProductForm) => {
      setState((prev) => {
        const key = productEntryKey(prev.sourceId)
        const base = prev.drafts[key] ?? {
          name: '', sellingPoints: [], specs: '', price: '', certificates: '', masterDocRef: '', materialRefIds: [],
        }
        const nextForm = updater(base)
        const next: ProductLocalState = {
          ...prev,
          drafts: { ...prev.drafts, [key]: nextForm },
        }
        writeFoundationDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

  const hostProducts = context?.products ?? []
  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return hostProducts
    return hostProducts.filter((p) => p.label.toLowerCase().includes(q) || p.id.toLowerCase().includes(q))
  }, [hostProducts, query])

  const validation = validateProduct(form)

  const draftSummary = useMemo(() => {
    return [
      `产品名称：${form.name || '（未填）'}`,
      `核心卖点：\n${formatSellingPoints(form.sellingPoints)}`,
      form.specs ? `规格：${form.specs}` : '',
      form.price ? `价格口径：${form.price}` : '',
      form.certificates ? `证书 / 资质：${form.certificates}` : '',
      form.masterDocRef ? `母文档引用：${form.masterDocRef}` : '',
    ].filter(Boolean).join('\n')
  }, [form])

  const handleSave = () => {
    if (!validation.ok) {
      setNotice(validation.error || '请先填写产品名称')
      return
    }
    const key = productEntryKey(state.sourceId)
    const nextVersion = (state.versions[key] ?? 0) + 1
    commit({
      ...state,
      baselines: { ...state.baselines, [key]: cloneProductForm(form) },
      versions: { ...state.versions, [key]: nextVersion },
    })
    rememberFoundationProductChoice(scopeKey, state.sourceId)
    history.save(form.name.trim() || '未命名产品', cloneProductForm(form), form.specs || form.price || undefined)
    setNotice(`已保存本地产品草稿 v${nextVersion}`)
  }

  const handleExtract = async () => {
    const adapter = context?.execution
    if (!adapter || adapter.status().state !== 'ready') {
      await handoffDraft(actions, {
        pageId: 'product-hub',
        methodId: 'product-hub',
        title: `产品中心 · ${form.name || '卖点提炼'}`,
        draftText: `请帮我基于以下产品信息提炼 3-5 条高转化核心卖点与依据：\n${draftSummary}`,
        context,
      })
      return
    }
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setRunning(true)
    setNotice('')
    try {
      const outcome = await adapter.submit(
        {
          pageId: 'product-hub',
          presetId: 'content-creation',
          methodId: 'product-hub',
          mode: 'generate',
          projectId: context?.projectId ?? null,
          spaceId: context?.spaceId ?? null,
          form: {
            topic: form.name || '产品卖点提炼',
            productRefId: state.sourceId,
            productText: draftSummary,
            personaRefId: '',
            personaText: '',
            goal: '提炼核心卖点与证据口径',
            platform: '',
            params: {},
          },
          items: [],
          selectedItemIds: [],
          targetItemId: null,
          draftText: draftSummary,
          requestId: `rv-product-${Date.now()}`,
        },
        { signal: controller.signal, timeoutMs: context?.executionTimeoutMs ?? 60_000 },
      )
      if (controller.signal.aborted) return
      setAiResult(outcome.text || outcome.items?.map((i) => i.text).filter(Boolean).join('\n') || outcome.message || '')
    } catch (err) {
      if (!controller.signal.aborted) setNotice(err instanceof Error ? err.message : '提炼失败')
    } finally {
      setRunning(false)
    }
  }

  return (
    <RestoredRoot pageId="product-hub" labelledBy={titleId}>
      <RestoredHeader
        title="产品中心"
        titleId={titleId}
        leading={
          <>
            <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />
            <input
              type="search"
              className="rv-input"
              style={{ width: 200, height: 32, borderRadius: 999 }}
              value={query}
              onChange={(e) => setQuery(e.currentTarget.value)}
              placeholder="搜索产品或草稿…"
              aria-label="搜索产品"
            />
          </>
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品中心视图" />}
        actions={
          <>
            <RestoredTopbarStatus title={connected ? '已连接官方 AI 执行' : '未连接 AI 执行'}>
              <span className={`rv-statusDot ${connected ? 'is-live' : 'is-idle'}`} aria-hidden="true" />
              <span>{connected ? '已连接 AI 执行' : '未连接'}</span>
            </RestoredTopbarStatus>
            <RestoredTopbarButton onClick={() => commit(withProductSource(state, '', null, context))}>
              + 新建产品
            </RestoredTopbarButton>
          </>
        }
        onBack={actions?.onBack}
      />
      <RestoredBody>
        <div className="rv-wrap">
          {view === 'history' ? (
            <StudioHistoryView
              pageLabel="产品中心"
              entries={history.entries}
              onSaveCurrent={handleSave}
              onRestore={(entry) => {
                updateForm(() => cloneProductForm(entry.data))
                setView('work')
                setNotice(`已恢复「${entry.title}」`)
              }}
              onDelete={history.remove}
              onClear={history.clear}
            />
          ) : (
          <div className="rv-split">
            <div className="rv-pane rv-pane--left" style={{ flexBasis: 'var(--rv-ph-width, 270px)' }}>
              <div className="rv-card">
                <div className="rv-cardHead">
                  <h2 className="rv-cardTitle">产品档案</h2>
                  <span className="rv-cardMeta">{filteredProducts.length + 1} 项</span>
                </div>
                <button
                  type="button"
                  className={`rv-listItem${state.sourceId === '' ? ' is-active' : ''}`}
                  onClick={() => commit(withProductSource(state, '', null, context))}
                >
                  <strong>{state.drafts.__new__?.name || '新建本地产品草稿'}</strong>
                  <span>本地编辑 · 版本 v{state.versions.__new__ ?? 0}</span>
                </button>
                {filteredProducts.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`rv-listItem${state.sourceId === item.id ? ' is-active' : ''}`}
                    onClick={() => commit(withProductSource(state, item.id, findReference(hostProducts, item.id), context))}
                  >
                    <strong>{item.label}</strong>
                    <span>{item.version || item.id}</span>
                  </button>
                ))}
              </div>
            </div>
            <RestoredColumnDivider
              label="拖动调整产品列表宽度"
              previewSelector=".rv-pane--left"
              widthVariable="--rv-ph-width"
              defaultWidth={270}
              minWidth={210}
              minMainWidth={360}
            />
            <div className="rv-pane rv-pane--right">
              <div className="rv-card">
                <div className="rv-cardHead">
                  <h2 className="rv-cardTitle">{state.sourceId ? '编辑产品' : '新建产品草稿'}</h2>
                  <span className="rv-cardMeta">版本 v{state.versions[currentKey] ?? 0}</span>
                </div>

                <div className="rv-field">
                  <div className="rv-label">
                    <span>产品名称<span className="rv-labelReq">*</span></span>
                    <span className="rv-count">{form.name.length}/{PRODUCT_LIMITS.name}</span>
                  </div>
                  <input
                    type="text"
                    className="rv-input"
                    value={form.name}
                    maxLength={PRODUCT_LIMITS.name}
                    placeholder="例如：轻量陶瓷保温杯 450ml"
                    onChange={(e) => updateForm((p) => ({ ...p, name: e.currentTarget.value }))}
                  />
                </div>

                <div className="rv-fieldRow">
                  <div className="rv-field">
                    <div className="rv-label"><span>价格口径</span></div>
                    <input
                      type="text"
                      className="rv-input"
                      value={form.price}
                      maxLength={PRODUCT_LIMITS.price}
                      placeholder="例如：日常 129 元 / 活动 99 元"
                      onChange={(e) => updateForm((p) => ({ ...p, price: e.currentTarget.value }))}
                    />
                  </div>
                  <div className="rv-field">
                    <div className="rv-label"><span>母文档引用</span></div>
                    <input
                      type="text"
                      className="rv-input"
                      value={form.masterDocRef}
                      maxLength={PRODUCT_LIMITS.masterDocRef}
                      placeholder="可选：知识库文档 ID 或名称"
                      onChange={(e) => updateForm((p) => ({ ...p, masterDocRef: e.currentTarget.value }))}
                    />
                  </div>
                </div>

                <div className="rv-field">
                  <div className="rv-label"><span>规格参数</span></div>
                  <textarea
                    className="rv-textarea"
                    value={form.specs}
                    maxLength={PRODUCT_LIMITS.specs}
                    placeholder="材质、容量、重量、颜色等客观事实"
                    onChange={(e) => updateForm((p) => ({ ...p, specs: e.currentTarget.value }))}
                  />
                </div>

                <div className="rv-field">
                  <div className="rv-label"><span>证书 / 资质</span></div>
                  <input
                    type="text"
                    className="rv-input"
                    value={form.certificates}
                    maxLength={PRODUCT_LIMITS.certificates}
                    placeholder="可选：食品接触检测报告、专利号等"
                    onChange={(e) => updateForm((p) => ({ ...p, certificates: e.currentTarget.value }))}
                  />
                </div>

                <div className="rv-cardHead">
                  <h3 className="rv-cardTitle">核心卖点与依据 ({form.sellingPoints.length}/{MAX_SELLING_POINTS})</h3>
                  <button
                    type="button"
                    className="rv-btn rv-btn--sm"
                    disabled={form.sellingPoints.length >= MAX_SELLING_POINTS}
                    onClick={() =>
                      updateForm((p) => ({
                        ...p,
                        sellingPoints: [...p.sellingPoints, { id: nextFoundationId('sp'), text: '', evidence: '' }],
                      }))
                    }
                  >
                    <Plus size={12} aria-hidden="true" />
                    <span>添加卖点</span>
                  </button>
                </div>

                {form.sellingPoints.length > 0 ? (
                  <div className="rv-screenList">
                    {form.sellingPoints.map((sp, idx) => (
                      <div key={sp.id} className="rv-screenCard">
                        <div className="rv-screenHead">
                          <span className="rv-screenIndex">{idx + 1}</span>
                          <input
                            type="text"
                            className="rv-input"
                            value={sp.text}
                            maxLength={PRODUCT_LIMITS.sellingPointText}
                            placeholder="卖点描述（如：陶瓷内胆不串味）"
                            onChange={(e) =>
                              updateForm((p) => ({
                                ...p,
                                sellingPoints: p.sellingPoints.map((item) =>
                                  item.id === sp.id ? { ...item, text: e.currentTarget.value } : item,
                                ),
                              }))
                            }
                          />
                          <button
                            type="button"
                            className="rv-iconBtn"
                            aria-label="删除卖点"
                            onClick={() =>
                              updateForm((p) => ({
                                ...p,
                                sellingPoints: p.sellingPoints.filter((item) => item.id !== sp.id),
                              }))
                            }
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        </div>
                        <input
                          type="text"
                          className="rv-input"
                          value={sp.evidence}
                          maxLength={PRODUCT_LIMITS.sellingPointEvidence}
                          placeholder="依据 / 实测来源（可选）"
                          onChange={(e) =>
                            updateForm((p) => ({
                              ...p,
                              sellingPoints: p.sellingPoints.map((item) =>
                                item.id === sp.id ? { ...item, evidence: e.currentTarget.value } : item,
                              ),
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                ) : null}

                {notice ? <p className="rv-notice">{notice}</p> : null}

                <div className="rv-actions">
                  <button type="button" className="rv-primaryBtn" onClick={handleSave}>
                    保存草稿
                  </button>
                  <button type="button" className="rv-btn" disabled={running} onClick={() => void handleExtract()}>
                    <Sparkles size={14} aria-hidden="true" />
                    <span>{running ? '提炼中…' : 'AI 提炼卖点'}</span>
                  </button>
                </div>

                {aiResult ? <pre className="rv-outputPre">{aiResult}</pre> : null}
              </div>
            </div>
          </div>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
