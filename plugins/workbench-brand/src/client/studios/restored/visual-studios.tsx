/**
 * Streamlined visual studio pages sharing the RestoredHeader single-row topbar:
 * - RestoredProductImagesStudio (产品细节图)
 * - RestoredPostersStudio (模板海报)
 * - RestoredPosterRemakeStudio (海报复刻)
 * - RestoredDetailPageStudio (电商详情页)
 *
 * All original options, reference images, screen structures, local drafts and
 * version history from `visual-model.ts` are preserved 100%, with zero bulky
 * yellow warning banners and real `context.execution` wiring.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Copy, Plus, Sparkles, Trash2, Upload } from 'lucide-react'
import restoredCss from './shared/restored.css'
import visualCss from './visual-studios.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import {
  COMPOSITION_OPTIONS,
  DETAIL_ROLE_OPTIONS,
  DETAIL_STRUCTURES,
  DETAIL_TONE_OPTIONS,
  MAX_BADGE,
  MAX_EXTRA,
  MAX_KEEP,
  MAX_KEEP_TEXT,
  MAX_PRODUCT_TEXT,
  MAX_REF_ENTRIES,
  MAX_REF_NOTE,
  MAX_REPLACE,
  MAX_SCREENS,
  MAX_SCREEN_COPY,
  MAX_SCREEN_TITLE,
  MAX_SUBTITLE,
  MAX_TOPIC,
  MAX_VERSIONS,
  POSTER_HIERARCHY_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  POSTER_VISUAL_OPTIONS,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  buildVisualHandoff,
  createDefaultDetailState,
  createDefaultPosterRemakeState,
  createDefaultPostersState,
  createDefaultProductImagesState,
  createVisualVersion,
  hydrateVisualSession,
  nextVisualVersionNumber,
  readVisualDraft,
  sanitizeDetailState,
  sanitizePosterRemakeState,
  sanitizePostersState,
  sanitizeProductImagesState,
  validateDetail,
  validatePosterRemake,
  validatePosters,
  validateProductImages,
  visualScopeKey,
  writeVisualDraft,
  type DetailScreen,
  type DetailState,
  type PosterRemakeState,
  type PostersState,
  type ProductImagesState,
  type VisualPageId,
  type VisualRefEntry,
  type VisualStoredState,
} from '../pages/visual-model.ts'
import type { StudioContext, StudioExecutionOutcome, StudioPageProps, StudioReference } from '../types.ts'

const VIEW_OPTIONS = [
  { value: 'work', label: '创作' },
  { value: 'history', label: '历史' },
] as const

interface ExecResultState {
  readonly phase: 'idle' | 'running' | 'done' | 'error'
  readonly text: string
  readonly items: readonly { readonly id?: string; readonly text?: string }[]
  readonly message: string
}

const IDLE_RESULT: ExecResultState = { phase: 'idle', text: '', items: [], message: '' }

function useVisualDraftSession<T>(
  pageId: VisualPageId,
  context: StudioContext | undefined,
  createDefault: (ctx?: StudioContext) => T,
  sanitize: (raw: unknown, ctx?: StudioContext) => T,
) {
  const scopeKey = useMemo(
    () => visualScopeKey(pageId, { spaceId: context?.spaceId, projectId: context?.projectId }),
    [pageId, context?.spaceId, context?.projectId],
  )
  const [session, setSession] = useState<VisualStoredState<T>>(() =>
    hydrateVisualSession(readVisualDraft<T>(scopeKey), createDefault, sanitize, context).session,
  )

  useEffect(() => {
    setSession(hydrateVisualSession(readVisualDraft<T>(scopeKey), createDefault, sanitize, context).session)
  }, [scopeKey])

  const commit = useCallback(
    (next: VisualStoredState<T>) => {
      writeVisualDraft(scopeKey, next)
      setSession(next)
    },
    [scopeKey],
  )

  const update = useCallback(
    (updater: (prev: T) => T) => {
      setSession((prev) => {
        const current = updater(prev.current)
        const next: VisualStoredState<T> = { ...prev, current, revision: prev.revision + 1 }
        writeVisualDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

  const saveVersion = useCallback(() => {
    let savedLabel = ''
    setSession((prev) => {
      const num = nextVisualVersionNumber(prev.versions)
      const version = createVisualVersion(prev.current, num, Date.now())
      savedLabel = version.label
      const next: VisualStoredState<T> = {
        ...prev,
        versions: [version, ...prev.versions].slice(0, MAX_VERSIONS),
        revision: prev.revision + 1,
      }
      writeVisualDraft(scopeKey, next)
      return next
    })
    return savedLabel
  }, [scopeKey])

  const restoreVersion = useCallback(
    (id: string) => {
      setSession((prev) => {
        const found = prev.versions.find((v) => v.id === id)
        if (!found) return prev
        const next: VisualStoredState<T> = { ...prev, current: found.state, revision: prev.revision + 1 }
        writeVisualDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

  const deleteVersion = useCallback(
    (id: string) => {
      setSession((prev) => {
        const next: VisualStoredState<T> = { ...prev, versions: prev.versions.filter((v) => v.id !== id) }
        writeVisualDraft(scopeKey, next)
        return next
      })
    },
    [scopeKey],
  )

  return { scopeKey, session, commit, update, saveVersion, restoreVersion, deleteVersion }
}

function useVisualExecution(context?: StudioContext) {
  const [result, setResult] = useState<ExecResultState>(IDLE_RESULT)
  const abortRef = useRef<AbortController | null>(null)
  const status = context?.execution?.status()
  const connected = status?.state === 'ready'

  useEffect(() => () => { abortRef.current?.abort() }, [])

  const run = useCallback(
    async (pageId: VisualPageId, handoff: ReturnType<typeof buildVisualHandoff>) => {
      const adapter = context?.execution
      if (!adapter || adapter.status().state !== 'ready') {
        setResult({ phase: 'error', text: '', items: [], message: '当前未连接 AI 执行，可点击「带到 AI 对话」继续。' })
        return
      }
      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller
      setResult({ phase: 'running', text: '', items: [], message: '正在执行，请稍候…' })
      try {
        const outcome: StudioExecutionOutcome = await adapter.submit(
          {
            pageId,
            presetId: handoff.presetId,
            methodId: handoff.methodId,
            mode: handoff.mode,
            projectId: handoff.projectId,
            spaceId: handoff.spaceId,
            form: handoff.form,
            items: handoff.items,
            selectedItemIds: handoff.selectedItemIds,
            targetItemId: handoff.targetItemId,
            draftText: handoff.draftText,
            requestId: `rv-${pageId}-${Date.now()}`,
          },
          { signal: controller.signal, timeoutMs: context?.executionTimeoutMs ?? 60_000 },
        )
        if (controller.signal.aborted) return
        if (outcome.status === 'failed' || outcome.status === 'rejected') {
          setResult({
            phase: 'error',
            text: '',
            items: [],
            message: outcome.error || outcome.message || '执行未成功，请稍后重试。',
          })
          return
        }
        setResult({
          phase: 'done',
          text: outcome.text ?? '',
          items: outcome.items ?? [],
          message: outcome.message || '已生成结果',
        })
      } catch (err) {
        if (controller.signal.aborted) return
        setResult({
          phase: 'error',
          text: '',
          items: [],
          message: err instanceof Error ? err.message : '执行失败',
        })
      }
    },
    [context],
  )

  return { connected, status, result, setResult, run }
}

function StatusPill({ connected, reason }: { connected: boolean; reason?: string }) {
  return (
    <RestoredTopbarStatus title={connected ? '已连接官方 AI 执行' : (reason || '未连接 AI 执行')}>
      <span className={`rv-statusDot ${connected ? 'is-live' : 'is-idle'}`} aria-hidden="true" />
      <span>{connected ? '已连接 AI 执行' : '未连接'}</span>
    </RestoredTopbarStatus>
  )
}

function copyText(text: string): Promise<boolean> {
  if (!text || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return Promise.resolve(false)
  return navigator.clipboard.writeText(text).then(() => true).catch(() => false)
}

function ReferenceListEditor({
  entries,
  materials,
  onChange,
  title = '参考图 / 素材',
  hint = '支持选择本地文件名或粘贴参考说明',
}: {
  entries: readonly VisualRefEntry[]
  materials?: readonly StudioReference[]
  onChange: (next: VisualRefEntry[]) => void
  title?: string
  hint?: string
}) {
  const [note, setNote] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const addEntry = (label: string, kind: 'material' | 'note' = 'note', materialId?: string) => {
    const clean = label.trim().slice(0, MAX_REF_NOTE)
    if (!clean || entries.length >= MAX_REF_ENTRIES) return
    onChange([
      ...entries,
      { id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind, materialId, label: clean },
    ])
  }

  return (
    <div className="rv-field">
      <div className="rv-label">
        <span>{title}</span>
        <span className="rv-count">{entries.length}/{MAX_REF_ENTRIES}</span>
      </div>
      <div className="rv-refAddRow">
        <input
          type="text"
          className="rv-input"
          value={note}
          maxLength={MAX_REF_NOTE}
          placeholder={hint}
          onChange={(e) => setNote(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && note.trim()) {
              e.preventDefault()
              addEntry(note)
              setNote('')
            }
          }}
        />
        <button
          type="button"
          className="rv-btn"
          disabled={!note.trim() || entries.length >= MAX_REF_ENTRIES}
          onClick={() => { addEntry(note); setNote('') }}
        >
          <Plus size={14} aria-hidden="true" />
          <span>添加</span>
        </button>
        <button
          type="button"
          className="rv-btn"
          disabled={entries.length >= MAX_REF_ENTRIES}
          onClick={() => fileRef.current?.click()}
          title="选择本地参考图记录名称"
        >
          <Upload size={13} aria-hidden="true" />
          <span>选图</span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? [])
            const remaining = MAX_REF_ENTRIES - entries.length
            const additions: VisualRefEntry[] = files.slice(0, remaining).map((file, idx) => ({
              id: `file-${Date.now()}-${idx}`,
              kind: 'note',
              label: `参考图：${file.name}`.slice(0, MAX_REF_NOTE),
            }))
            if (additions.length > 0) onChange([...entries, ...additions])
            e.currentTarget.value = ''
          }}
        />
      </div>

      {materials && materials.length > 0 ? (
        <div className="rv-chips">
          {materials.slice(0, 6).map((mat) => (
            <button
              key={mat.id}
              type="button"
              className="rv-chip"
              disabled={entries.length >= MAX_REF_ENTRIES}
              onClick={() => addEntry(mat.label, 'material', mat.id)}
            >
              + {mat.label}
            </button>
          ))}
        </div>
      ) : null}

      {entries.length > 0 ? (
        <div className="rv-refList">
          {entries.map((entry) => (
            <div key={entry.id} className="rv-refItem">
              <div className="rv-refItemMain">
                <span className="rv-refTag">{entry.kind === 'material' ? '素材' : '参考'}</span>
                <span className="rv-refItemText">{entry.label}</span>
              </div>
              <button
                type="button"
                className="rv-iconBtn"
                aria-label="移除参考"
                onClick={() => onChange(entries.filter((item) => item.id !== entry.id))}
              >
                <Trash2 size={13} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function OutputPane({
  result,
  handoffText,
  summaryPills,
  onCopy,
  onSaveDraft,
  onBringToChat,
  canBringToChat,
}: {
  result: ExecResultState
  handoffText: string
  summaryPills?: readonly string[]
  onCopy: (text: string) => void
  onSaveDraft: () => void
  onBringToChat: () => void
  canBringToChat: boolean
}) {
  const display = result.text || handoffText
  return (
    <div className="rv-pane rv-pane--right">
      <div className="rv-cardHead">
        <h2 className="rv-cardTitle">
          <Sparkles size={14} aria-hidden="true" />
          <span>{result.phase === 'done' ? 'AI 执行结果' : '产出预览'}</span>
        </h2>
        <div className="rv-actions">
          {result.phase === 'done' || result.text ? (
            <button type="button" className="rv-btn rv-btn--sm" onClick={() => onCopy(display)}>
              <Copy size={12} aria-hidden="true" />
              <span>复制</span>
            </button>
          ) : null}
          <button type="button" className="rv-btn rv-btn--sm" onClick={onSaveDraft}>
            保存草稿
          </button>
        </div>
      </div>

      {result.phase === 'running' ? (
        <div className="rv-idleCanvas">
          <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
          <p className="rv-idleTitle">正在执行…</p>
          <p className="rv-idleDesc">正在通过当前空间官方会话处理中，请稍候。</p>
        </div>
      ) : result.phase === 'error' ? (
        <div className="rv-idleCanvas">
          <p className="rv-error">{result.message}</p>
          {canBringToChat ? (
            <button type="button" className="rv-btn" onClick={onBringToChat}>带到 AI 对话继续</button>
          ) : null}
        </div>
      ) : result.phase === 'done' || result.items.length > 0 || result.text ? (
        <>
          {result.items.length > 0 ? (
            <div className="rv-refList">
              {result.items.map((item, idx) => (
                <div key={item.id ?? idx} className="rv-itemCard">
                  <span>{item.text}</span>
                  {item.text ? (
                    <button type="button" className="rv-iconBtn" onClick={() => onCopy(item.text ?? '')} aria-label="复制此条">
                      <Copy size={13} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          {result.text ? <pre className="rv-outputPre">{result.text}</pre> : null}
          {canBringToChat ? (
            <div className="rv-actions">
              <button type="button" className="rv-btn" onClick={onBringToChat}>
                带到 AI 对话继续精修
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="rv-idleCanvas">
          <span className="rv-idleIcon" aria-hidden="true"><Sparkles size={20} /></span>
          <p className="rv-idleTitle">准备就绪</p>
          <p className="rv-idleDesc">填写左侧核心信息后，点击「立即生成」实时产出结果。</p>
          {summaryPills && summaryPills.length > 0 ? (
            <div className="rv-idlePills">
              {summaryPills.filter(Boolean).map((pill) => (
                <span key={pill} className="rv-idlePill">{pill}</span>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

function HistoryPane<T>({
  pageLabel,
  entries,
  onSaveCurrent,
  onRestore,
  onDelete,
  onClear,
}: {
  pageLabel: string
  entries: readonly StudioHistoryEntry<T>[]
  onSaveCurrent: () => void
  onRestore: (entry: StudioHistoryEntry<T>) => void
  onDelete: (id: string) => void
  onClear?: () => void
}) {
  return (
    <StudioHistoryView
      pageLabel={pageLabel}
      entries={entries}
      onSaveCurrent={onSaveCurrent}
      onRestore={onRestore}
      onDelete={onDelete}
      onClear={onClear}
    />
  )
}

function VisualShell({
  pageId,
  title,
  leading,
  compact,
  connected,
  reason,
  onSaveDraft,
  onBack,
  children,
}: {
  pageId: VisualPageId
  title: string
  leading: ReactNode
  compact?: ReactNode
  connected: boolean
  reason?: string
  onSaveDraft: () => void
  onBack?: () => void
  children: ReactNode
}) {
  const titleId = useId()
  useRestoredStyle('visual-studios', `${restoredCss}\n${visualCss}`)
  return (
    <RestoredRoot pageId={pageId} labelledBy={titleId}>
      <RestoredHeader
        title={title}
        titleId={titleId}
        leading={leading}
        compact={compact}
        actions={
          <>
            <StatusPill connected={connected} reason={reason} />
            <RestoredTopbarButton onClick={onSaveDraft}>保存草稿</RestoredTopbarButton>
          </>
        }
        onBack={onBack}
      />
      <RestoredBody>
        <div className="rv-wrap">{children}</div>
      </RestoredBody>
    </RestoredRoot>
  )
}

/* -------------------------------------------------------------------------- */
/* 1. 产品细节图 (product-images)                                               */
/* -------------------------------------------------------------------------- */
export function RestoredProductImagesStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<ProductImagesState>(context?.spaceId, 'product-images')
  const [notice, setNotice] = useState('')
  const { scopeKey, session, update, saveVersion } = useVisualDraftSession<ProductImagesState>(
    'product-images', context, createDefaultProductImagesState, sanitizeProductImagesState,
  )
  const exec = useVisualExecution(context)
  const state = session.current
  const errors = validateProductImages(state, context)
  const handoff = useMemo(
    () => buildVisualHandoff({ pageId: 'product-images', state, context, scopeKey, revision: session.revision }),
    [state, context, scopeKey, session.revision],
  )

  const handleSave = () => {
    const label = saveVersion()
    history.save(state.productText.trim() || label || '产品细节图草稿', state, `${state.params.ratio} · ${state.params.style}`)
    setNotice(`已保存到本空间历史「${label}」`)
  }

  return (
    <VisualShell
      pageId="product-images"
      title="产品细节图"
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={handleSave}
      onBack={actions?.onBack}
      leading={
        <>
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品细节图视图" />
          <RestoredSelect
            variant="topbar"
            value={state.params.ratio}
            options={PRODUCT_IMAGE_RATIO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, ratio: v } }))}
            ariaLabel="图片比例"
          />
          <RestoredSelect
            variant="topbar"
            value={state.params.style}
            options={PRODUCT_IMAGE_STYLE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, style: v } }))}
            ariaLabel="画面风格"
          />
        </>
      }
      compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="产品细节图视图" />}
    >
      {view === 'history' ? (
        <HistoryPane
          pageLabel="产品细节图"
          entries={history.entries}
          onSaveCurrent={handleSave}
          onRestore={(entry) => { update(() => entry.data); setView('work'); setNotice(`已恢复「${entry.title}」`) }}
          onDelete={history.remove}
          onClear={history.clear}
        />
      ) : (
        <div className="rv-split">
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              <div className="rv-field">
                <div className="rv-label">
                  <span>产品名称 / 描述<span className="rv-labelReq">*</span></span>
                  <span className="rv-count">{state.productText.length}/{MAX_PRODUCT_TEXT}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.productText}
                  maxLength={MAX_PRODUCT_TEXT}
                  placeholder="例如：哑光陶瓷保温杯 450ml，奶白色，带硅胶杯底"
                  onChange={(e) => update((p) => ({ ...p, productText: e.currentTarget.value }))}
                />
                {errors.product ? <p className="rv-error">{errors.product}</p> : null}
              </div>

              <div className="rv-field">
                <div className="rv-label"><span>画面构图</span></div>
                <div className="rv-chips">
                  {COMPOSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`rv-chip${state.composition === opt.value ? ' is-active' : ''}`}
                      onClick={() => update((p) => ({ ...p, composition: opt.value }))}
                      title={opt.description}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>必须保留的特征</span>
                  <span className="rv-count">{state.keepFeatures.length}/{MAX_KEEP}</span>
                </div>
                <textarea
                  className="rv-textarea"
                  value={state.keepFeatures}
                  maxLength={MAX_KEEP}
                  placeholder="例如：杯身 LOGO 位置不变、哑光磨砂质感清晰可见"
                  onChange={(e) => update((p) => ({ ...p, keepFeatures: e.currentTarget.value }))}
                />
              </div>

              <ReferenceListEditor
                entries={state.references}
                materials={context?.materials}
                onChange={(references) => update((p) => ({ ...p, references }))}
              />

              <div className="rv-field">
                <div className="rv-label">
                  <span>补充要求</span>
                  <span className="rv-count">{state.params.extra.length}/{MAX_EXTRA}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：柔和侧光、浅灰背景、无多余文字"
                  onChange={(e) => update((p) => ({ ...p, params: { ...p.params, extra: e.currentTarget.value } }))}
                />
              </div>

              {notice ? <p className="rv-notice">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={exec.result.phase === 'running'}
                  onClick={() => void exec.run('product-images', handoff)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{exec.result.phase === 'running' ? '执行中…' : '立即生成'}</span>
                </button>
                <button type="button" className="rv-btn" onClick={() => void actions?.bringToConversation?.(handoff)}>
                  带到 AI 对话
                </button>
              </div>
            </div>
          </div>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            result={exec.result}
            handoffText={handoff.draftText}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={handleSave}
            onBringToChat={() => void actions?.bringToConversation?.(handoff)}
            canBringToChat={Boolean(actions?.bringToConversation)}
          />
        </div>
      )}
    </VisualShell>
  )
}

/* -------------------------------------------------------------------------- */
/* 2. 模板海报 (posters)                                                        */
/* -------------------------------------------------------------------------- */
export function RestoredPostersStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<PostersState>(context?.spaceId, 'posters')
  const [notice, setNotice] = useState('')
  const { scopeKey, session, update, saveVersion } = useVisualDraftSession<PostersState>(
    'posters', context, createDefaultPostersState, sanitizePostersState,
  )
  const exec = useVisualExecution(context)
  const state = session.current
  const errors = validatePosters(state, context)
  const handoff = useMemo(
    () => buildVisualHandoff({ pageId: 'posters', state, context, scopeKey, revision: session.revision }),
    [state, context, scopeKey, session.revision],
  )

  const handleSave = () => {
    const label = saveVersion()
    history.save(state.topic.trim() || label || '模板海报草稿', state, state.params.subtitle || state.productText || undefined)
    setNotice(`已保存到本空间历史「${label}」`)
  }

  return (
    <VisualShell
      pageId="posters"
      title="模板海报"
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={handleSave}
      onBack={actions?.onBack}
      leading={
        <>
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="模板海报视图" />
          <RestoredSelect
            variant="topbar"
            value={state.templateId}
            options={POSTER_TEMPLATES.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, templateId: v }))}
            ariaLabel="海报模板"
          />
          <RestoredSelect
            variant="topbar"
            value={state.params.ratio}
            options={POSTER_RATIO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, ratio: v } }))}
            ariaLabel="海报比例"
          />
        </>
      }
      compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="模板海报视图" />}
    >
      {view === 'history' ? (
        <HistoryPane
          pageLabel="模板海报"
          entries={history.entries}
          onSaveCurrent={handleSave}
          onRestore={(entry) => { update(() => entry.data); setView('work'); setNotice(`已恢复「${entry.title}」`) }}
          onDelete={history.remove}
          onClear={history.clear}
        />
      ) : (
        <div className="rv-split">
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              <div className="rv-field">
                <div className="rv-label">
                  <span>海报主标题<span className="rv-labelReq">*</span></span>
                  <span className="rv-count">{state.topic.length}/{MAX_TOPIC}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.topic}
                  maxLength={MAX_TOPIC}
                  placeholder="例如：秋冬新品首发 · 暖意随行"
                  onChange={(e) => update((p) => ({ ...p, topic: e.currentTarget.value }))}
                />
                {errors.topic ? <p className="rv-error">{errors.topic}</p> : null}
              </div>

              <div className="rv-fieldRow">
                <div className="rv-field">
                  <div className="rv-label">
                    <span>副标题 / 卖点</span>
                    <span className="rv-count">{state.params.subtitle.length}/{MAX_SUBTITLE}</span>
                  </div>
                  <input
                    type="text"
                    className="rv-input"
                    value={state.params.subtitle}
                    maxLength={MAX_SUBTITLE}
                    placeholder="例如：12小时长效保温 · 轻巧便携"
                    onChange={(e) => update((p) => ({ ...p, params: { ...p.params, subtitle: e.currentTarget.value } }))}
                  />
                </div>
                <div className="rv-field">
                  <div className="rv-label">
                    <span>角标文案</span>
                    <span className="rv-count">{state.params.badge.length}/{MAX_BADGE}</span>
                  </div>
                  <input
                    type="text"
                    className="rv-input"
                    value={state.params.badge}
                    maxLength={MAX_BADGE}
                    placeholder="例如：限时上新"
                    onChange={(e) => update((p) => ({ ...p, params: { ...p.params, badge: e.currentTarget.value } }))}
                  />
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>产品 / 主体说明</span>
                  <span className="rv-count">{state.productText.length}/{MAX_PRODUCT_TEXT}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.productText}
                  maxLength={MAX_PRODUCT_TEXT}
                  placeholder="例如：哑光奶油白保温杯置于浅米色台面"
                  onChange={(e) => update((p) => ({ ...p, productText: e.currentTarget.value }))}
                />
              </div>

              <div className="rv-field">
                <div className="rv-label"><span>主视觉重点</span></div>
                <div className="rv-chips">
                  {POSTER_VISUAL_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`rv-chip${state.params.visual === opt.value ? ' is-active' : ''}`}
                      onClick={() => update((p) => ({ ...p, params: { ...p.params, visual: opt.value } }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label"><span>信息层级</span></div>
                <div className="rv-chips">
                  {POSTER_HIERARCHY_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      className={`rv-chip${state.params.hierarchy === opt.value ? ' is-active' : ''}`}
                      onClick={() => update((p) => ({ ...p, params: { ...p.params, hierarchy: opt.value } }))}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>补充要求</span>
                  <span className="rv-count">{state.params.extra.length}/{MAX_EXTRA}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：暖橘点缀色、极简留白"
                  onChange={(e) => update((p) => ({ ...p, params: { ...p.params, extra: e.currentTarget.value } }))}
                />
              </div>

              {notice ? <p className="rv-notice">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={exec.result.phase === 'running'}
                  onClick={() => void exec.run('posters', handoff)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{exec.result.phase === 'running' ? '执行中…' : '立即生成'}</span>
                </button>
                <button type="button" className="rv-btn" onClick={() => void actions?.bringToConversation?.(handoff)}>
                  带到 AI 对话
                </button>
              </div>
            </div>
          </div>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            result={exec.result}
            handoffText={handoff.draftText}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={handleSave}
            onBringToChat={() => void actions?.bringToConversation?.(handoff)}
            canBringToChat={Boolean(actions?.bringToConversation)}
          />
        </div>
      )}
    </VisualShell>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. 海报复刻 (poster-remake)                                                  */
/* -------------------------------------------------------------------------- */
export function RestoredPosterRemakeStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<PosterRemakeState>(context?.spaceId, 'poster-remake')
  const [notice, setNotice] = useState('')
  const { scopeKey, session, update, saveVersion } = useVisualDraftSession<PosterRemakeState>(
    'poster-remake', context, createDefaultPosterRemakeState, sanitizePosterRemakeState,
  )
  const exec = useVisualExecution(context)
  const state = session.current
  const errors = validatePosterRemake(state, context)
  const handoff = useMemo(
    () => buildVisualHandoff({ pageId: 'poster-remake', state, context, scopeKey, revision: session.revision }),
    [state, context, scopeKey, session.revision],
  )

  const handleSave = () => {
    const label = saveVersion()
    history.save(state.replaceText.trim().slice(0, 24) || label || '海报复刻草稿', state, state.keepText || undefined)
    setNotice(`已保存到本空间历史「${label}」`)
  }

  return (
    <VisualShell
      pageId="poster-remake"
      title="海报复刻"
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={handleSave}
      onBack={actions?.onBack}
      leading={
        <>
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="海报复刻视图" />
          <RestoredSelect
            variant="topbar"
            value={state.params.scope}
            options={REMAKE_SCOPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, scope: v } }))}
            ariaLabel="替换范围"
          />
          <RestoredSelect
            variant="topbar"
            value={state.params.ratio}
            options={REMAKE_RATIO_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, ratio: v } }))}
            ariaLabel="比例"
          />
          <RestoredSelect
            variant="topbar"
            value={state.params.tone}
            options={REMAKE_TONE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, tone: v } }))}
            ariaLabel="色调"
          />
        </>
      }
      compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="海报复刻视图" />}
    >
      {view === 'history' ? (
        <HistoryPane
          pageLabel="海报复刻"
          entries={history.entries}
          onSaveCurrent={handleSave}
          onRestore={(entry) => { update(() => entry.data); setView('work'); setNotice(`已恢复「${entry.title}」`) }}
          onDelete={history.remove}
          onClear={history.clear}
        />
      ) : (
        <div className="rv-split">
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              <ReferenceListEditor
                title="参考海报"
                hint="上传参考图或填写参考海报说明"
                entries={state.references}
                materials={context?.materials}
                onChange={(references) => update((p) => ({ ...p, references }))}
              />
              {errors.references ? <p className="rv-error">{errors.references}</p> : null}

              <div className="rv-field">
                <div className="rv-label">
                  <span>要替换的内容</span>
                  <span className="rv-count">{state.replaceText.length}/{MAX_REPLACE}</span>
                </div>
                <textarea
                  className="rv-textarea"
                  value={state.replaceText}
                  maxLength={MAX_REPLACE}
                  placeholder="例如：把中间的产品换成我们的保温杯，主标题改为「冬日暖饮计划」"
                  onChange={(e) => update((p) => ({ ...p, replaceText: e.currentTarget.value }))}
                />
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>要保留的元素</span>
                  <span className="rv-count">{state.keepText.length}/{MAX_KEEP_TEXT}</span>
                </div>
                <textarea
                  className="rv-textarea"
                  value={state.keepText}
                  maxLength={MAX_KEEP_TEXT}
                  placeholder="例如：保留原图构图、光影方向与顶部标题排布"
                  onChange={(e) => update((p) => ({ ...p, keepText: e.currentTarget.value }))}
                />
              </div>

              <div className="rv-field">
                <div className="rv-label">
                  <span>补充要求</span>
                  <span className="rv-count">{state.params.extra.length}/{MAX_EXTRA}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.params.extra}
                  maxLength={MAX_EXTRA}
                  placeholder="例如：保持高级感，文字简洁清晰"
                  onChange={(e) => update((p) => ({ ...p, params: { ...p.params, extra: e.currentTarget.value } }))}
                />
              </div>

              {notice ? <p className="rv-notice">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={exec.result.phase === 'running'}
                  onClick={() => void exec.run('poster-remake', handoff)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{exec.result.phase === 'running' ? '执行中…' : '立即生成'}</span>
                </button>
                <button type="button" className="rv-btn" onClick={() => void actions?.bringToConversation?.(handoff)}>
                  带到 AI 对话
                </button>
              </div>
            </div>
          </div>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            result={exec.result}
            handoffText={handoff.draftText}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={handleSave}
            onBringToChat={() => void actions?.bringToConversation?.(handoff)}
            canBringToChat={Boolean(actions?.bringToConversation)}
          />
        </div>
      )}
    </VisualShell>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. 电商详情页 (detail-page)                                                  */
/* -------------------------------------------------------------------------- */
export function RestoredDetailPageStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  const history = useStudioHistory<DetailState>(context?.spaceId, 'detail-page')
  const [notice, setNotice] = useState('')
  const { scopeKey, session, update, saveVersion } = useVisualDraftSession<DetailState>(
    'detail-page', context, createDefaultDetailState, sanitizeDetailState,
  )
  const exec = useVisualExecution(context)
  const state = session.current
  const errors = validateDetail(state, context)
  const handoff = useMemo(
    () => buildVisualHandoff({ pageId: 'detail-page', state, context, scopeKey, revision: session.revision }),
    [state, context, scopeKey, session.revision],
  )

  const handleSave = () => {
    const label = saveVersion()
    history.save(state.productText.trim() || label || '电商详情页草稿', state, `${state.screens.length} 屏`)
    setNotice(`已保存到本空间历史「${label}」`)
  }

  const applyStructure = (structureId: string) => {
    const found = DETAIL_STRUCTURES.find((s) => s.value === structureId)
    if (!found) return
    update((prev) => ({
      ...prev,
      structureId,
      screens: found.roles.map((role, idx) => ({
        id: `screen-${Date.now()}-${idx}`,
        role,
        title: DETAIL_ROLE_OPTIONS.find((r) => r.value === role)?.label ?? `第 ${idx + 1} 屏`,
        copy: '',
        needsImage: true,
      })),
    }))
  }

  const updateScreen = (id: string, patch: Partial<DetailScreen>) => {
    update((prev) => ({
      ...prev,
      screens: prev.screens.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }))
  }

  const addScreen = () => {
    if (state.screens.length >= MAX_SCREENS) return
    update((prev) => ({
      ...prev,
      screens: [
        ...prev.screens,
        { id: `screen-${Date.now()}`, role: 'custom', title: `第 ${prev.screens.length + 1} 屏`, copy: '', needsImage: true },
      ],
    }))
  }

  return (
    <VisualShell
      pageId="detail-page"
      title="电商详情页"
      connected={exec.connected}
      reason={exec.status?.reason}
      onSaveDraft={handleSave}
      onBack={actions?.onBack}
      leading={
        <>
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="电商详情页视图" />
          <RestoredSelect
            variant="topbar"
            value={state.structureId}
            options={DETAIL_STRUCTURES.map((o) => ({ value: o.value, label: o.label }))}
            onChange={applyStructure}
            ariaLabel="详情结构"
          />
          <RestoredSelect
            variant="topbar"
            value={state.params.tone}
            options={DETAIL_TONE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
            onChange={(v) => update((p) => ({ ...p, params: { ...p.params, tone: v } }))}
            ariaLabel="语气风格"
          />
        </>
      }
      compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="电商详情页视图" />}
    >
      {view === 'history' ? (
        <HistoryPane
          pageLabel="电商详情页"
          entries={history.entries}
          onSaveCurrent={handleSave}
          onRestore={(entry) => { update(() => entry.data); setView('work'); setNotice(`已恢复「${entry.title}」`) }}
          onDelete={history.remove}
          onClear={history.clear}
        />
      ) : (
        <div className="rv-split">
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              <div className="rv-field">
                <div className="rv-label">
                  <span>产品名称 / 卖点概述<span className="rv-labelReq">*</span></span>
                  <span className="rv-count">{state.productText.length}/{MAX_PRODUCT_TEXT}</span>
                </div>
                <input
                  type="text"
                  className="rv-input"
                  value={state.productText}
                  maxLength={MAX_PRODUCT_TEXT}
                  placeholder="例如：轻量陶瓷保温杯 450ml，主打通勤便携与不串味"
                  onChange={(e) => update((p) => ({ ...p, productText: e.currentTarget.value }))}
                />
                {errors.product ? <p className="rv-error">{errors.product}</p> : null}
              </div>

              <div className="rv-cardHead">
                <h2 className="rv-cardTitle">分屏策划 ({state.screens.length}/{MAX_SCREENS})</h2>
                <button type="button" className="rv-btn rv-btn--sm" disabled={state.screens.length >= MAX_SCREENS} onClick={addScreen}>
                  <Plus size={12} aria-hidden="true" />
                  <span>加一屏</span>
                </button>
              </div>

              <div className="rv-screenList">
                {state.screens.map((screen, idx) => (
                  <div key={screen.id} className="rv-screenCard">
                    <div className="rv-screenHead">
                      <span className="rv-screenIndex">{idx + 1}</span>
                      <select
                        className="rv-select"
                        style={{ maxWidth: 132 }}
                        value={screen.role}
                        onChange={(e) => updateScreen(screen.id, { role: e.currentTarget.value })}
                      >
                        {DETAIL_ROLE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        className="rv-input"
                        value={screen.title}
                        maxLength={MAX_SCREEN_TITLE}
                        placeholder="本屏标题"
                        onChange={(e) => updateScreen(screen.id, { title: e.currentTarget.value })}
                      />
                      <button
                        type="button"
                        className="rv-iconBtn"
                        aria-label="删除本屏"
                        onClick={() => update((p) => ({ ...p, screens: p.screens.filter((s) => s.id !== screen.id) }))}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                    <textarea
                      className="rv-textarea"
                      style={{ minHeight: 54 }}
                      value={screen.copy}
                      maxLength={MAX_SCREEN_COPY}
                      placeholder="本屏核心文案 / 画面要求"
                      onChange={(e) => updateScreen(screen.id, { copy: e.currentTarget.value })}
                    />
                    <label className="rv-checkRow">
                      <input
                        type="checkbox"
                        checked={screen.needsImage}
                        onChange={(e) => updateScreen(screen.id, { needsImage: e.currentTarget.checked })}
                      />
                      <span>本屏需要配图</span>
                    </label>
                  </div>
                ))}
              </div>

              {notice ? <p className="rv-notice">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={exec.result.phase === 'running'}
                  onClick={() => void exec.run('detail-page', handoff)}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{exec.result.phase === 'running' ? '执行中…' : '立即生成'}</span>
                </button>
                <button type="button" className="rv-btn" onClick={() => void actions?.bringToConversation?.(handoff)}>
                  带到 AI 对话
                </button>
              </div>
            </div>
          </div>
          <RestoredColumnDivider
            label="拖动调整左右面板比例"
            previewSelector=".rv-pane--left"
            widthVariable="--rv-left-width"
            defaultRatio={0.5}
            minWidth={300}
            minMainWidth={280}
          />
          <OutputPane
            result={exec.result}
            handoffText={handoff.draftText}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={handleSave}
            onBringToChat={() => void actions?.bringToConversation?.(handoff)}
            canBringToChat={Boolean(actions?.bringToConversation)}
          />
        </div>
      )}
    </VisualShell>
  )
}
