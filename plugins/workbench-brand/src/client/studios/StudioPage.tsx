/**
 * Shared editor for TitlesStudio and MomentsStudio.
 *
 * One form + one result workspace (StudioWorkspace) + one frame (StudioFrame)
 * serve both pages; only the method config differs. The session is keyed by
 * scope (space + project + page) so releasing and re-entering restores the
 * in-memory draft, while switching projects remounts with a different key and
 * cancels any in-flight request so late results can never leak across projects.
 */
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { getStudioPage } from './pages.ts'
import { getStudioMethodConfig } from './presets.ts'
import {
  addManualDraftItem,
  appendExecutionItems,
  buildStudioExecutionInput,
  buildStudioHandoff,
  cloneStudioForm,
  cloneStudioItems,
  createStudioVersion,
  firstStudioFormError,
  hydrateStudioState,
  nextVersionNumber,
  validateStudioForm,
  type StudioFormErrors,
} from './model.ts'
import {
  DEFAULT_HANDOFF_TIMEOUT_MS,
  readStudioConnection,
  resolveExecutionTimeout,
  runStudioExecution,
  runStudioHandoff,
  type StudioHandoffResult,
} from './execution.ts'
import { readStudioDraft, studioScopeKey, writeStudioDraft } from './draftStore.ts'
import { StudioFrame } from './StudioFrame.tsx'
import { StudioWorkspace } from './StudioWorkspace.tsx'
import type {
  StudioActions,
  StudioContext,
  StudioDraftItem,
  StudioExecutionViewState,
  StudioFormState,
  StudioHandoffMode,
  StudioHandoffViewState,
  StudioLocalState,
  StudioMethodConfig,
  StudioPageProps,
  StudioRewriteViewState,
  StudioSecondaryField,
  StudioWorkingPageId,
  StudioWorkspaceExecutionView,
} from './types.ts'

export interface StudioEditorProps extends StudioPageProps {
  readonly pageId: StudioWorkingPageId
}

export function StudioPage({ pageId, context, actions, injectStyle = true }: StudioEditorProps) {
  const config = getStudioMethodConfig(pageId)
  const scopeKey = studioScopeKey(pageId, context)
  return (
    <StudioPageSession
      key={scopeKey}
      scopeKey={scopeKey}
      config={config}
      context={context}
      actions={actions}
      injectStyle={injectStyle}
    />
  )
}

interface StudioPageSessionProps {
  readonly scopeKey: string
  readonly config: StudioMethodConfig
  readonly context?: StudioContext
  readonly actions?: StudioActions
  readonly injectStyle: boolean
}

function StudioPageSession({ scopeKey, config, context, actions, injectStyle }: StudioPageSessionProps) {
  const pageDef = getStudioPage(config.pageId)
  const uid = useId()
  const topicId = `${uid}-topic`
  const topicHintId = `${uid}-topic-hint`
  const topicErrorId = `${uid}-topic-error`
  const productGroupLabelId = `${uid}-product-label`
  const productRefSelectId = `${uid}-product-ref`
  const productTextId = `${uid}-product-text`
  const productErrorId = `${uid}-product-error`
  const personaGroupLabelId = `${uid}-persona-label`
  const personaRefSelectId = `${uid}-persona-ref`
  const personaTextId = `${uid}-persona-text`
  const personaErrorId = `${uid}-persona-error`
  const goalId = `${uid}-goal`
  const platformId = `${uid}-platform`
  const paramsId = `${uid}-params`

  const topicRef = useRef<HTMLTextAreaElement | null>(null)
  const primaryRef = useRef<HTMLButtonElement | null>(null)

  const [local, setLocal] = useState<StudioLocalState>(() =>
    hydrateStudioState(readStudioDraft(scopeKey), config, context),
  )
  const localRef = useRef(local)
  localRef.current = local

  const [paramsOpen, setParamsOpen] = useState(false)
  const [errors, setErrors] = useState<StudioFormErrors>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [execState, setExecState] = useState<StudioExecutionViewState>({ kind: 'idle', message: '' })
  const [handoffState, setHandoffState] = useState<StudioHandoffViewState>({ kind: 'idle', message: '' })
  const [rewriteState, setRewriteState] = useState<StudioRewriteViewState>({ phase: 'idle' })
  const [rewriteNotice, setRewriteNotice] = useState<string | null>(null)

  const aliveRef = useRef(true)
  const submittingRef = useRef(false)
  const handingRef = useRef(false)
  const rewriteRef = useRef(false)
  const runSeqRef = useRef(0)
  const rewriteSeqRef = useRef(0)
  const cancelRef = useRef<AbortController | null>(null)
  const rewriteCancelRef = useRef<AbortController | null>(null)
  const focusPrimaryRef = useRef(false)

  const mutateLocal = useCallback(
    (updater: (previous: StudioLocalState) => StudioLocalState): StudioLocalState => {
      const previous = localRef.current
      const next = { ...updater(previous), revision: previous.revision + 1 }
      localRef.current = next
      setLocal(next)
      writeStudioDraft(scopeKey, next)
      return next
    },
    [scopeKey],
  )

  // Unmount cleanup: abort any in-flight request, invalidate sequence numbers,
  // release the in-flight guards and persist the latest in-memory draft.
  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      runSeqRef.current += 1
      rewriteSeqRef.current += 1
      submittingRef.current = false
      handingRef.current = false
      rewriteRef.current = false
      cancelRef.current?.abort()
      rewriteCancelRef.current?.abort()
      cancelRef.current = null
      rewriteCancelRef.current = null
      writeStudioDraft(scopeKey, localRef.current)
    }
  }, [scopeKey])

  const connection = readStudioConnection(context?.execution)
  const executing = execState.kind === 'submitting'
  const mainHandoffSending = handoffState.kind === 'sending'
  const handing = mainHandoffSending || rewriteState.phase === 'handoff-sending'
  const rewritePending = rewriteState.phase === 'pending'
  const requestBusy = executing || handing || rewritePending

  // Returning focus to the primary action only works after it is re-enabled;
  // focusing a disabled button is a no-op. Defer until the busy state clears.
  useEffect(() => {
    if (requestBusy || !focusPrimaryRef.current) return
    focusPrimaryRef.current = false
    if (aliveRef.current) primaryRef.current?.focus()
  }, [requestBusy])

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const selectedProduct = products.find((product) => product.id === local.form.productRefId) ?? null
  const selectedPersona = personas.find((persona) => persona.id === local.form.personaRefId) ?? null
  const projectLabel = context?.projectName?.trim()
    ? context.projectName.trim()
    : context?.projectId
      ? '已关联项目'
      : '未选择项目'

  const workspaceExecution: StudioWorkspaceExecutionView =
    execState.kind !== 'idle' && execState.message
      ? { kind: execState.kind, message: execState.message }
      : !connection.connected
        ? {
            kind: 'disconnected',
            message:
              '未连接 AI 执行：本页不会自动生成、填充或提交内容；可手写本地草稿，或点击「带到 AI 对话」把草稿交给宿主。',
          }
        : {
            kind: 'idle',
            message: `已连接 AI 执行，尚未提交；填写「${config.topicLabel}」后可点击「${config.generateLabel}」。`,
          }

  const notifyHost = (message: string, tone: 'info' | 'success' | 'error'): void => {
    try {
      actions?.notify?.(message, tone)
    } catch {
      // Host toast failures must never break the studio page.
    }
  }

  const updateForm = (patch: Partial<StudioFormState>, clearKey?: keyof StudioFormErrors): void => {
    setFormAlert(null)
    if (clearKey) setErrors((previous) => ({ ...previous, [clearKey]: undefined }))
    if (handoffState.kind === 'error' || handoffState.kind === 'done') {
      setHandoffState({ kind: 'idle', message: '' })
    }
    mutateLocal((previous) => ({ ...previous, form: { ...previous.form, ...patch } }))
  }

  const updateParam = (key: string, value: string): void => {
    setFormAlert(null)
    mutateLocal((previous) => ({
      ...previous,
      form: { ...previous.form, params: { ...previous.form.params, [key]: value } },
    }))
  }

  const validateNow = (): boolean => {
    const found = validateStudioForm(config, localRef.current.form)
    setErrors(found)
    const first = firstStudioFormError(found)
    if (first) {
      setFormAlert(first)
      topicRef.current?.focus()
      return false
    }
    setFormAlert(null)
    return true
  }

  const handleGenerate = async (): Promise<void> => {
    if (submittingRef.current || handingRef.current || rewriteRef.current) return
    if (!validateNow()) return
    const adapter = context?.execution
    const fresh = readStudioConnection(adapter)
    if (!adapter || !fresh.connected) {
      setExecState({
        kind: 'unavailable',
        message: '执行适配器当前不可用，未提交任何请求；输入与草稿已保留。',
      })
      return
    }
    submittingRef.current = true
    setRewriteNotice(null)
    const seq = ++runSeqRef.current
    const controller = new AbortController()
    cancelRef.current = controller
    const input = buildStudioExecutionInput(config, localRef.current.form, context, { mode: 'generate' })
    const timeoutMs = resolveExecutionTimeout(context)
    setHandoffState({ kind: 'idle', message: '' })
    setExecState({
      kind: 'submitting',
      message: '正在提交到执行适配器… 可点击「取消」或按 Esc 取消。',
    })
    try {
      const result = await runStudioExecution(adapter, input, { timeoutMs, signal: controller.signal })
      if (!aliveRef.current || seq !== runSeqRef.current) return
      if (result.kind === 'completed') {
        const appended = appendExecutionItems(
          localRef.current.items,
          result.items.map((item) => item.text),
          result.receiptId,
          Date.now(),
        )
        if (appended.added > 0) {
          mutateLocal((previous) => ({ ...previous, items: appended.items }))
          setExecState({
            kind: 'completed',
            message: `执行完成：已返回 ${result.items.length} 条内容，并追加 ${appended.added} 条到草稿；未覆盖你已有的手写内容。`,
          })
        } else {
          setExecState({
            kind: 'completed',
            message: `执行完成：返回的 ${result.items.length} 条内容与现有草稿重复，未新增条目。`,
          })
        }
      } else {
        setExecState({ kind: result.kind, message: result.message })
      }
      focusPrimaryRef.current = true
    } finally {
      if (seq === runSeqRef.current) {
        submittingRef.current = false
        cancelRef.current = null
      }
    }
  }

  const handleCancel = (): void => {
    if (!submittingRef.current) return
    cancelRef.current?.abort()
    cancelRef.current = null
    submittingRef.current = false
    runSeqRef.current += 1
    focusPrimaryRef.current = true
    setExecState({ kind: 'cancelled', message: '已取消本次提交，输入与草稿已保留。' })
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    if (!connection.connected) return
    void handleGenerate()
  }

  const runHandoff = async (
    mode: StudioHandoffMode,
    targetItem?: StudioDraftItem,
  ): Promise<StudioHandoffResult> => {
    if (handingRef.current || submittingRef.current || rewriteRef.current) {
      return { kind: 'error', message: '已有请求正在进行，未重复提交。' }
    }
    handingRef.current = true
    try {
      const handoff = buildStudioHandoff({
        config,
        form: localRef.current.form,
        items: localRef.current.items,
        context,
        scopeKey,
        revision: localRef.current.revision,
        mode,
        targetItem,
      })
      return await runStudioHandoff(actions?.bringToConversation, handoff, {
        timeoutMs: DEFAULT_HANDOFF_TIMEOUT_MS,
      })
    } catch (error) {
      const detail = error instanceof Error ? error.message : '未知错误'
      return { kind: 'error', message: `交给宿主失败：${detail}；草稿已保留在本页。` }
    } finally {
      handingRef.current = false
    }
  }

  const handleHandoff = async (): Promise<void> => {
    if (handingRef.current || submittingRef.current || rewriteRef.current) return
    if (!validateNow()) return
    setRewriteNotice(null)
    setHandoffState({ kind: 'sending', message: '正在把草稿交给宿主带入官方对话…', source: 'form' })
    const result = await runHandoff('generate')
    if (!aliveRef.current) return
    if (result.kind === 'done') {
      setHandoffState({ kind: 'done', message: result.message, source: 'form' })
      notifyHost('草稿已交给宿主，等待在官方对话中确认。', 'success')
    } else {
      setHandoffState({ kind: 'error', message: result.message, source: 'form' })
      notifyHost(result.message, 'error')
    }
  }

  const handleRewrite = async (item: StudioDraftItem): Promise<void> => {
    if (submittingRef.current || handingRef.current || rewriteRef.current) return
    const snapshot = item.text
    if (!snapshot.trim()) {
      setRewriteNotice('这一条草稿是空的，无法改写。')
      return
    }
    setRewriteNotice(null)
    const adapter = context?.execution
    const fresh = readStudioConnection(adapter)
    if (!adapter || !fresh.connected) {
      setRewriteState({ phase: 'handoff-ready', targetId: item.id, original: snapshot })
      return
    }
    rewriteRef.current = true
    const seq = ++rewriteSeqRef.current
    const controller = new AbortController()
    rewriteCancelRef.current = controller
    setRewriteState({ phase: 'pending', targetId: item.id, original: snapshot })
    try {
      const input = buildStudioExecutionInput(config, localRef.current.form, context, {
        mode: 'rewrite',
        targetItemId: item.id,
        targetText: snapshot,
      })
      const result = await runStudioExecution(adapter, input, {
        timeoutMs: resolveExecutionTimeout(context),
        signal: controller.signal,
      })
      if (!aliveRef.current || seq !== rewriteSeqRef.current) return
      if (result.kind === 'completed') {
        const suggestion = result.text ?? result.items[0]?.text ?? ''
        const current = localRef.current.items.find((entry) => entry.id === item.id)
        if (!current) {
          setRewriteState({
            phase: 'stale',
            targetId: item.id,
            original: snapshot,
            message: '原草稿已被删除，改写建议未应用。',
          })
          return
        }
        if (current.text !== snapshot) {
          setRewriteState({
            phase: 'stale',
            targetId: item.id,
            original: snapshot,
            message: '这一条在等待期间已被修改，晚到的改写建议已忽略，未覆盖你的修改。',
          })
          return
        }
        setRewriteState({ phase: 'proposal', targetId: item.id, original: snapshot, suggestion })
      } else if (result.kind === 'cancelled') {
        setRewriteState({ phase: 'idle' })
        setExecState({ kind: 'cancelled', message: result.message })
      } else {
        setRewriteState({
          phase: 'error',
          targetId: item.id,
          original: snapshot,
          message: result.message,
        })
      }
    } finally {
      if (seq === rewriteSeqRef.current) {
        rewriteRef.current = false
        rewriteCancelRef.current = null
      }
    }
  }

  const handleCancelRewrite = (): void => {
    if (!rewriteRef.current) return
    rewriteCancelRef.current?.abort()
    rewriteCancelRef.current = null
    rewriteRef.current = false
    rewriteSeqRef.current += 1
    focusPrimaryRef.current = true
    setRewriteState({ phase: 'idle' })
    setExecState({ kind: 'cancelled', message: '已取消改写提交，原稿与输入已保留。' })
  }

  // A focused primary button becomes disabled while submitting and browsers
  // move focus to <body>, so Escape must also be caught at the window level.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onWindowKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (submittingRef.current) {
        event.preventDefault()
        handleCancel()
      } else if (rewriteRef.current) {
        event.preventDefault()
        handleCancelRewrite()
      }
    }
    window.addEventListener('keydown', onWindowKeyDown)
    return () => window.removeEventListener('keydown', onWindowKeyDown)
  }, [])

  const handleRewriteHandoff = async (item: StudioDraftItem): Promise<void> => {
    if (handingRef.current || submittingRef.current || rewriteRef.current) return
    if (!item.text.trim()) return
    setRewriteNotice(null)
    setRewriteState({ phase: 'handoff-sending', targetId: item.id, original: item.text })
    const result = await runHandoff('rewrite', item)
    if (!aliveRef.current) return
    if (result.kind === 'done') {
      setRewriteState({ phase: 'idle' })
      setHandoffState({ kind: 'done', message: result.message, source: 'rewrite' })
      notifyHost('选中的草稿已交给宿主，等待在官方对话中确认。', 'success')
    } else {
      setRewriteState({
        phase: 'handoff-error',
        targetId: item.id,
        original: item.text,
        message: result.message,
      })
    }
  }

  const handleAcceptRewrite = (): void => {
    if (rewriteState.phase !== 'proposal') return
    const current = localRef.current.items.find((item) => item.id === rewriteState.targetId)
    if (!current || current.text !== rewriteState.original) {
      setRewriteState({
        phase: 'stale',
        targetId: rewriteState.targetId,
        original: rewriteState.original,
        message: '草稿已变化，改写建议未应用。',
      })
      return
    }
    mutateLocal((previous) => ({
      ...previous,
      items: previous.items.map((item) =>
        item.id === rewriteState.targetId
          ? { ...item, text: rewriteState.suggestion, updatedAt: Date.now() }
          : item,
      ),
    }))
    setRewriteState({ phase: 'idle' })
    setRewriteNotice('已用建议替换这一条草稿（仅本地内存，未保存到正式数据）。')
  }

  const handleDismissRewrite = (): void => {
    const phase = rewriteState.phase
    if (phase === 'pending') {
      handleCancelRewrite()
      return
    }
    if (phase === 'proposal') setRewriteNotice('已保留原稿，改写建议未应用。')
    else if (phase === 'handoff-ready') setRewriteNotice('已取消改写准备，未把草稿交给宿主。')
    else if (phase === 'error' || phase === 'stale' || phase === 'handoff-error') setRewriteNotice(null)
    setRewriteState({ phase: 'idle' })
  }

  const handleEditItem = (id: string, text: string): void => {
    mutateLocal((previous) => ({
      ...previous,
      items: previous.items.map((item) =>
        item.id === id ? { ...item, text, updatedAt: Date.now() } : item,
      ),
    }))
    if (
      (rewriteState.phase === 'proposal' || rewriteState.phase === 'handoff-ready') &&
      rewriteState.targetId === id
    ) {
      setRewriteState({ phase: 'idle' })
      setRewriteNotice('草稿已修改，未确认的改写内容已取消。')
    }
  }

  const handleDeleteItem = (id: string): void => {
    if (rewriteState.phase === 'pending' && rewriteState.targetId === id) {
      handleCancelRewrite()
    } else if (
      rewriteState.phase !== 'idle' &&
      rewriteState.phase !== 'handoff-sending' &&
      rewriteState.targetId === id
    ) {
      setRewriteState({ phase: 'idle' })
    }
    mutateLocal((previous) => ({
      ...previous,
      items: previous.items.filter((item) => item.id !== id),
    }))
  }

  const handleAddItem = (text: string): { readonly ok: boolean; readonly error?: string } => {
    const result = addManualDraftItem(localRef.current.items, text, Date.now(), {
      maxLength: config.itemMaxLength,
    })
    if (!result.ok) return { ok: false, error: result.error }
    mutateLocal((previous) => ({ ...previous, items: result.items ?? previous.items }))
    return { ok: true }
  }

  const handleSaveVersion = (): { readonly ok: boolean; readonly error?: string } => {
    const state = localRef.current
    if (state.versions.length >= 20) {
      return { ok: false, error: '本地版本已达上限（20 个），请先删除不需要的版本。' }
    }
    const hasContent =
      state.items.length > 0 ||
      Boolean(state.form.topic.trim() || state.form.productText.trim() || state.form.personaText.trim())
    if (!hasContent) {
      return { ok: false, error: '当前没有可保存的草稿内容；先填写主题或添加一条草稿。' }
    }
    const now = Date.now()
    const version = createStudioVersion(
      state.form,
      state.items,
      nextVersionNumber(state.versions),
      now,
    )
    mutateLocal((previous) => ({ ...previous, versions: [version, ...previous.versions] }))
    return { ok: true }
  }

  const handleRestoreVersion = (versionId: string): void => {
    const version = localRef.current.versions.find((entry) => entry.id === versionId)
    if (!version) return
    if (rewriteRef.current) handleCancelRewrite()
    setRewriteState({ phase: 'idle' })
    setRewriteNotice(null)
    setErrors({})
    setFormAlert(null)
    setExecState({ kind: 'idle', message: '' })
    setHandoffState({ kind: 'idle', message: '' })
    mutateLocal((previous) => ({
      ...previous,
      form: cloneStudioForm(version.form),
      items: cloneStudioItems(version.items),
      versions: previous.versions,
    }))
  }

  const handleDeleteVersion = (versionId: string): void => {
    mutateLocal((previous) => ({
      ...previous,
      versions: previous.versions.filter((entry) => entry.id !== versionId),
    }))
  }

  const handleRootKeyDown = (event: ReactKeyboardEvent<HTMLElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (execState.kind === 'submitting') {
      event.preventDefault()
      handleCancel()
      return
    }
    if (rewriteState.phase === 'pending') {
      event.preventDefault()
      handleCancelRewrite()
      return
    }
    if (
      rewriteState.phase === 'proposal' ||
      rewriteState.phase === 'handoff-ready' ||
      rewriteState.phase === 'error' ||
      rewriteState.phase === 'stale' ||
      rewriteState.phase === 'handoff-error'
    ) {
      event.preventDefault()
      setRewriteState({ phase: 'idle' })
      setRewriteNotice('已关闭改写面板，原稿未变动。')
    }
  }

  const renderSecondaryField = (field: StudioSecondaryField) => {
    const fieldId = `${uid}-param-${field.key}`
    const value = local.form.params[field.key] ?? ''
    return (
      <div className="no996-studio__field" key={field.key}>
        <label className="no996-studio__label" htmlFor={fieldId}>
          {field.label}
        </label>
        {field.kind === 'select' ? (
          <select
            id={fieldId}
            className="no996-studio__select"
            data-studio-param={field.key}
            value={value}
            onChange={(event) => updateParam(field.key, event.target.value)}
          >
            {(field.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <input
            id={fieldId}
            className="no996-studio__input"
            type="text"
            data-studio-param={field.key}
            value={value}
            maxLength={field.maxLength ?? 200}
            placeholder={field.placeholder}
            onChange={(event) => updateParam(field.key, event.target.value)}
          />
        )}
        {field.hint ? <p className="no996-studio__hint">{field.hint}</p> : null}
      </div>
    )
  }

  const selectFields = config.secondaryFields.filter((field) => field.kind === 'select')
  const textFields = config.secondaryFields.filter((field) => field.kind === 'text')

  return (
    <StudioFrame
      page={pageDef}
      connection={connection}
      projectLabel={projectLabel}
      projectId={context?.projectId ?? ''}
      spaceId={context?.spaceId ?? ''}
      busy={requestBusy}
      onBack={actions?.onBack}
      onKeyDown={handleRootKeyDown}
      injectStyle={injectStyle}
    >
      <div className="no996-studio__layout">
        <form className="no996-studio__card no996-studio__form" data-studio-form="" onSubmit={handleSubmit} noValidate>
          <div className="no996-studio__cardHead">
            <h2>填写这次要写的内容</h2>
            <p>
              必填项只有「{config.topicLabel}」；产品与人设引用可查看、可取消。所有输入只用于本页草稿与交接，不会自动发送。
            </p>
          </div>

          <div className="no996-studio__field">
            <div className="no996-studio__labelRow">
              <label className="no996-studio__label" htmlFor={topicId}>
                {config.topicLabel}
                <span className="no996-studio__req">必填</span>
              </label>
            </div>
            <textarea
              ref={topicRef}
              id={topicId}
              className="no996-studio__textarea"
              data-studio-field="topic"
              value={local.form.topic}
              rows={4}
              maxLength={config.topicMaxLength}
              placeholder={config.topicPlaceholder}
              aria-invalid={errors.topic ? 'true' : undefined}
              aria-describedby={errors.topic ? `${topicHintId} ${topicErrorId}` : topicHintId}
              onChange={(event) => updateForm({ topic: event.target.value }, 'topic')}
            />
            <p id={topicHintId} className="no996-studio__hint">
              {config.topicHint}
            </p>
            {errors.topic ? (
              <p id={topicErrorId} className="no996-studio__fieldError">
                {errors.topic}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={productGroupLabelId}>
            <span className="no996-studio__label" id={productGroupLabelId}>
              {config.productLabel}
              <span className="no996-studio__optional">可选 · 可取消引用</span>
            </span>
            {products.length > 0 ? (
              <div className="no996-studio__refSelect">
                <label className="no996-studio__hint" htmlFor={productRefSelectId}>
                  引用当前空间里的产品
                </label>
                <select
                  id={productRefSelectId}
                  className="no996-studio__select"
                  data-studio-field="product-ref"
                  value={local.form.productRefId}
                  onChange={(event) => updateForm({ productRefId: event.target.value })}
                >
                  <option value="">不引用已有产品</option>
                  {products.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.label}
                      {product.version ? ` · ${product.version}` : ''}
                    </option>
                  ))}
                </select>
                {selectedProduct ? (
                  <div className="no996-studio__refChip" data-studio-ref="product">
                    <span>
                      已引用：{selectedProduct.label}
                      {selectedProduct.version ? `（${selectedProduct.version}）` : ''}
                    </span>
                    <button
                      type="button"
                      className="no996-studio__chipBtn"
                      data-studio-clear-ref="product"
                      onClick={() => updateForm({ productRefId: '' })}
                    >
                      取消引用
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="no996-studio__hint" data-studio-ref-empty="product">
                当前空间未提供可引用的产品资料，可直接手写产品信息。
              </p>
            )}
            <label className="no996-studio__hint" htmlFor={productTextId}>
              {products.length > 0 ? '补充说明（手写）' : '手写产品信息'}
            </label>
            <input
              id={productTextId}
              className="no996-studio__input"
              type="text"
              data-studio-field="product-text"
              value={local.form.productText}
              maxLength={200}
              placeholder={products.length > 0 ? '补充一句产品信息，可留空' : '例如：春季新茶礼盒'}
              aria-invalid={errors.productText ? 'true' : undefined}
              aria-describedby={errors.productText ? productErrorId : undefined}
              onChange={(event) => updateForm({ productText: event.target.value }, 'productText')}
            />
            {errors.productText ? (
              <p id={productErrorId} className="no996-studio__fieldError">
                {errors.productText}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field" role="group" aria-labelledby={personaGroupLabelId}>
            <span className="no996-studio__label" id={personaGroupLabelId}>
              {config.personaLabel}
              <span className="no996-studio__optional">可选 · 可取消引用</span>
            </span>
            {personas.length > 0 ? (
              <div className="no996-studio__refSelect">
                <label className="no996-studio__hint" htmlFor={personaRefSelectId}>
                  引用当前空间里的人设
                </label>
                <select
                  id={personaRefSelectId}
                  className="no996-studio__select"
                  data-studio-field="persona-ref"
                  value={local.form.personaRefId}
                  onChange={(event) => updateForm({ personaRefId: event.target.value })}
                >
                  <option value="">不引用已有人设</option>
                  {personas.map((persona) => (
                    <option key={persona.id} value={persona.id}>
                      {persona.label}
                      {persona.version ? ` · ${persona.version}` : ''}
                    </option>
                  ))}
                </select>
                {selectedPersona ? (
                  <div className="no996-studio__refChip" data-studio-ref="persona">
                    <span>
                      已引用：{selectedPersona.label}
                      {selectedPersona.version ? `（${selectedPersona.version}）` : ''}
                    </span>
                    <button
                      type="button"
                      className="no996-studio__chipBtn"
                      data-studio-clear-ref="persona"
                      onClick={() => updateForm({ personaRefId: '' })}
                    >
                      取消引用
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="no996-studio__hint" data-studio-ref-empty="persona">
                当前空间未提供可引用的人设资料，可直接手写口吻或人设。
              </p>
            )}
            <label className="no996-studio__hint" htmlFor={personaTextId}>
              {personas.length > 0 ? '补充说明（手写）' : '手写人设 / 口吻'}
            </label>
            <input
              id={personaTextId}
              className="no996-studio__input"
              type="text"
              data-studio-field="persona-text"
              value={local.form.personaText}
              maxLength={200}
              placeholder={personas.length > 0 ? '补充一句人设或口吻，可留空' : '例如：亲切、克制的茶店老板口吻'}
              aria-invalid={errors.personaText ? 'true' : undefined}
              aria-describedby={errors.personaText ? personaErrorId : undefined}
              onChange={(event) => updateForm({ personaText: event.target.value }, 'personaText')}
            />
            {errors.personaText ? (
              <p id={personaErrorId} className="no996-studio__fieldError">
                {errors.personaText}
              </p>
            ) : null}
          </div>

          <div className="no996-studio__field">
            <label className="no996-studio__label" htmlFor={goalId}>
              {config.goalLabel}
            </label>
            <select
              id={goalId}
              className="no996-studio__select"
              data-studio-field="goal"
              value={local.form.goal}
              aria-invalid={errors.goal ? 'true' : undefined}
              onChange={(event) => updateForm({ goal: event.target.value }, 'goal')}
            >
              {config.goals.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.goal ? <p className="no996-studio__fieldError">{errors.goal}</p> : null}
          </div>

          {config.platformOptions && config.platformOptions.length > 0 ? (
            <div className="no996-studio__field">
              <label className="no996-studio__label" htmlFor={platformId}>
                {config.platformLabel ?? '目标平台'}
              </label>
              <select
                id={platformId}
                className="no996-studio__select"
                data-studio-field="platform"
                value={local.form.platform}
                aria-invalid={errors.platform ? 'true' : undefined}
                onChange={(event) => updateForm({ platform: event.target.value }, 'platform')}
              >
                {config.platformOptions.map((option) => (
                  <option key={option.value || 'none'} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              {errors.platform ? <p className="no996-studio__fieldError">{errors.platform}</p> : null}
            </div>
          ) : null}

          <div className="no996-studio__secondary">
            <button
              type="button"
              className="no996-studio__disclosure"
              aria-expanded={paramsOpen}
              aria-controls={paramsId}
              data-studio-disclosure=""
              onClick={() => setParamsOpen((open) => !open)}
            >
              <span className="no996-studio__disclosureText">
                <span>次要参数</span>
                <small>{config.secondarySummary}</small>
              </span>
              <span className="no996-studio__chev" aria-hidden="true">
                {paramsOpen ? '−' : '+'}
              </span>
            </button>
            <div
              id={paramsId}
              className="no996-studio__params"
              data-studio-params=""
              hidden={!paramsOpen}
            >
              {selectFields.length > 0 ? (
                <div className="no996-studio__paramGrid">{selectFields.map(renderSecondaryField)}</div>
              ) : null}
              {textFields.map(renderSecondaryField)}
            </div>
          </div>

          <div className="no996-studio__actions" data-studio-actions="">
            {connection.connected ? (
              <>
                <button
                  ref={primaryRef}
                  type="submit"
                  className="no996-studio__btn no996-studio__btn--primary"
                  data-studio-primary=""
                  data-studio-action="generate"
                  disabled={requestBusy}
                  aria-busy={executing ? true : undefined}
                >
                  {executing ? (
                    <>
                      <span className="no996-studio__spinner" aria-hidden="true" />
                      提交中…
                    </>
                  ) : (
                    config.generateLabel
                  )}
                </button>
                {executing ? (
                  <button
                    type="button"
                    className="no996-studio__btn no996-studio__btn--ghost"
                    data-studio-cancel=""
                    onClick={handleCancel}
                  >
                    取消提交
                  </button>
                ) : null}
                <button
                  type="button"
                  className="no996-studio__btn no996-studio__btn--ghost"
                  data-studio-action="handoff"
                  data-studio-handoff-secondary=""
                  disabled={requestBusy}
                  onClick={() => {
                    void handleHandoff()
                  }}
                >
                  {mainHandoffSending ? (
                    <>
                      <span className="no996-studio__spinner" aria-hidden="true" />
                      正在交给宿主…
                    </>
                  ) : (
                    '带到 AI 对话'
                  )}
                </button>
              </>
            ) : (
              <button
                ref={primaryRef}
                type="button"
                className="no996-studio__btn no996-studio__btn--primary"
                data-studio-primary=""
                data-studio-action="handoff"
                disabled={requestBusy}
                aria-busy={mainHandoffSending ? true : undefined}
                onClick={() => {
                  void handleHandoff()
                }}
              >
                {mainHandoffSending ? (
                  <>
                    <span className="no996-studio__spinner" aria-hidden="true" />
                    正在交给宿主…
                  </>
                ) : (
                  '带到 AI 对话'
                )}
              </button>
            )}
          </div>

          <p className="no996-studio__actionHint" data-studio-action-hint="">
            {connection.connected
              ? '生成会提交到宿主提供的执行适配器；是否受理、完成或失败以真实回执为准。'
              : '当前不会在本页生成或发送任何内容；点击只会把输入与草稿交给宿主带入官方对话，由你在官方对话中确认。'}
          </p>

          {formAlert ? (
            <p className="no996-studio__alert" role="alert" data-studio-form-error="">
              {formAlert}
            </p>
          ) : null}

          {handoffState.kind === 'sending' && handoffState.source !== 'rewrite' ? (
            <p className="no996-studio__statusLine" role="status" aria-live="polite" data-studio-handoff-state="sending">
              {handoffState.message}
            </p>
          ) : null}
          {handoffState.kind === 'done' && handoffState.source !== 'rewrite' ? (
            <p className="no996-studio__statusLine is-done" role="status" aria-live="polite" data-studio-handoff-state="done">
              {handoffState.message}
            </p>
          ) : null}
          {handoffState.kind === 'error' && handoffState.source !== 'rewrite' ? (
            <p className="no996-studio__alert" role="alert" data-studio-handoff-state="error" data-studio-handoff-error="">
              {handoffState.message}
            </p>
          ) : null}
        </form>

        <StudioWorkspace
          config={config}
          form={local.form}
          items={local.items}
          versions={local.versions}
          execution={workspaceExecution}
          rewrite={rewriteState}
          notice={rewriteNotice}
          handoff={handoffState}
          busy={requestBusy}
          onAddItem={handleAddItem}
          onEditItem={handleEditItem}
          onDeleteItem={handleDeleteItem}
          onSaveVersion={handleSaveVersion}
          onRestoreVersion={handleRestoreVersion}
          onDeleteVersion={handleDeleteVersion}
          onStartRewrite={(item) => {
            void handleRewrite(item)
          }}
          onAcceptRewrite={handleAcceptRewrite}
          onDismissRewrite={handleDismissRewrite}
          onCancelRewrite={handleCancelRewrite}
          onRewriteHandoff={(item) => {
            void handleRewriteHandoff(item)
          }}
          onDismissNotice={() => setRewriteNotice(null)}
        />
      </div>
    </StudioFrame>
  )
}
