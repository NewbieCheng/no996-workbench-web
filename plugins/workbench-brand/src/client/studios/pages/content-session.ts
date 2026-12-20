/**
 * Shared session hook for the five content studio pages.
 *
 * Owns local in-memory draft state, the honest execution adapter bridge
 * (single-flight guard, timeout, cancel/Esc, late-result guards), per-segment
 * rewrite comparison, local versions with overwrite confirmation and reference
 * pruning when the host withdraws a reference. It never calls a model, network
 * or persistent storage directly.
 */
import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react'
import {
  DEFAULT_HANDOFF_TIMEOUT_MS,
  readStudioConnection,
  resolveExecutionTimeout,
  runStudioExecution,
  runStudioHandoff,
  type StudioConnectionView,
} from '../execution.ts'
import {
  CONTENT_VERSION_MAX,
  applyContentBlockRewrite,
  applyContentExecutionResult,
  buildContentExecutionInput,
  buildContentHandoff,
  contentDraftKey,
  contentGenerateLabel,
  contentHasSavableContent,
  contentStateMatchesVersion,
  createContentVersion,
  firstContentError,
  getContentRewriteTarget,
  hydrateContentState,
  pruneContentRefs,
  readContentDraft,
  restoreContentVersion,
  validateContentState,
  writeContentDraft,
  type ContentForm,
  type ContentPageId,
  type ContentState,
  type ContentVersion,
} from './content-model.ts'
import type {
  StudioActions,
  StudioContext,
  StudioExecutionViewState,
  StudioHandoffViewState,
  StudioRewriteViewState,
  StudioWorkspaceExecutionView,
} from '../types.ts'

export interface ContentStudioApi {
  readonly state: ContentState
  readonly scopeKey: string
  readonly connection: StudioConnectionView
  readonly projectLabel: string
  readonly workspaceExecution: StudioWorkspaceExecutionView
  readonly busy: boolean
  readonly executing: boolean
  readonly handing: boolean
  readonly rewriting: boolean
  readonly generateLabel: string
  readonly execState: StudioExecutionViewState
  readonly handoffState: StudioHandoffViewState
  readonly rewriteState: StudioRewriteViewState
  readonly errors: Readonly<Record<string, string>>
  readonly formAlert: string | null
  readonly notice: string | null
  readonly localNotice: string | null
  readonly primaryRef: RefObject<HTMLButtonElement>
  readonly updateForm: (patch: Partial<ContentForm> & { readonly params?: Record<string, string> }) => void
  readonly mutate: (updater: (previous: ContentState) => ContentState) => ContentState
  readonly setNotice: (message: string | null) => void
  readonly setLocalNotice: (message: string | null) => void
  readonly generate: () => Promise<void>
  readonly handoff: () => Promise<void>
  readonly cancelGenerate: () => void
  readonly startRewrite: (blockId: string) => Promise<void>
  readonly acceptRewrite: () => void
  readonly dismissRewrite: () => void
  readonly cancelRewrite: () => void
  readonly rewriteHandoff: () => Promise<void>
  readonly noteBlockEdited: (blockId: string) => void
  readonly noteBlockDeleted: (blockId: string) => void
  readonly handleRootKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void
  readonly saveVersion: () => { readonly ok: boolean; readonly error?: string }
  readonly matchesVersion: (version: ContentVersion) => boolean
  readonly restoreVersion: (version: ContentVersion) => void
  readonly deleteVersion: (versionId: string) => void
}

function focusInvalidField(pageId: ContentPageId, key: string): void {
  if (typeof document === 'undefined') return
  const root = document.querySelector(`[data-studio-content-page="${pageId}"]`)
  const field = root?.querySelector(`[data-studio-field="${key}"]`)
  if (field instanceof HTMLElement) field.focus()
}

export function useContentStudio(
  pageId: ContentPageId,
  context?: StudioContext,
  actions?: StudioActions,
): ContentStudioApi {
  const [scopeKey] = useState<string>(() => contentDraftKey(pageId, context))
  const [state, setState] = useState<ContentState>(() =>
    hydrateContentState(pageId, readContentDraft(scopeKey), context),
  )
  const stateRef = useRef(state)
  stateRef.current = state

  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formAlert, setFormAlert] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [localNotice, setLocalNotice] = useState<string | null>(null)
  const [execState, setExecState] = useState<StudioExecutionViewState>({ kind: 'idle', message: '' })
  const [handoffState, setHandoffState] = useState<StudioHandoffViewState>({ kind: 'idle', message: '' })
  const [rewriteState, setRewriteState] = useState<StudioRewriteViewState>({ phase: 'idle' })

  const primaryRef = useRef<HTMLButtonElement>(null)
  const aliveRef = useRef(true)
  const submittingRef = useRef(false)
  const handingRef = useRef(false)
  const rewriteRef = useRef(false)
  const runSeqRef = useRef(0)
  const rewriteSeqRef = useRef(0)
  const cancelRef = useRef<AbortController | null>(null)
  const rewriteCancelRef = useRef<AbortController | null>(null)
  const focusPrimaryRef = useRef(false)

  const connection = readStudioConnection(context?.execution)
  const projectLabel = context?.projectName?.trim()
    ? context.projectName.trim()
    : context?.projectId
      ? '已关联项目'
      : '未选择项目'

  const mutate = useCallback(
    (updater: (previous: ContentState) => ContentState): ContentState => {
      const previous = stateRef.current
      const next = updater(previous)
      if (next === previous) return previous
      const bumped = { ...next, revision: previous.revision + 1 } as ContentState
      stateRef.current = bumped
      setState(bumped)
      writeContentDraft(scopeKey, bumped)
      return bumped
    },
    [scopeKey],
  )

  const notifyHost = useCallback(
    (message: string, tone: 'info' | 'success' | 'error'): void => {
      try {
        actions?.notify?.(message, tone)
      } catch {
        // Host toast failures must never break the studio page.
      }
    },
    [actions],
  )

  const updateForm = useCallback(
    (patch: Partial<ContentForm> & { readonly params?: Record<string, string> }): void => {
      setFormAlert(null)
      const clearKeys = new Set<string>()
      if ('topic' in patch) clearKeys.add('topic')
      if ('platform' in patch) {
        clearKeys.add('scenario')
        clearKeys.add('platform')
      }
      if (clearKeys.size > 0) {
        setErrors((previous) => {
          let changed = false
          const next = { ...previous }
          for (const key of clearKeys) {
            if (key in next) {
              delete next[key]
              changed = true
            }
          }
          return changed ? next : previous
        })
      }
      const { params, ...rest } = patch
      mutate((previous) => {
        const nextForm: ContentForm = {
          ...previous.form,
          ...rest,
          params: params ? { ...previous.form.params, ...params } : previous.form.params,
        }
        if (patch.materialRefIds) nextForm.materialRefIds = [...patch.materialRefIds]
        return { ...previous, form: nextForm } as ContentState
      })
    },
    [mutate],
  )

  const validateNow = useCallback((): boolean => {
    const validation = validateContentState(stateRef.current)
    setErrors({ ...validation.errors })
    const first = firstContentError(validation)
    if (first) {
      setFormAlert(first.message)
      focusInvalidField(pageId, first.key)
      return false
    }
    setFormAlert(null)
    return true
  }, [pageId])

  const cancelGenerate = useCallback((): void => {
    if (!submittingRef.current) return
    cancelRef.current?.abort()
    cancelRef.current = null
    submittingRef.current = false
    runSeqRef.current += 1
    focusPrimaryRef.current = true
    setExecState({ kind: 'cancelled', message: '已取消本次提交，输入与草稿已保留。' })
  }, [])

  const cancelRewrite = useCallback((): void => {
    if (!rewriteRef.current) return
    rewriteCancelRef.current?.abort()
    rewriteCancelRef.current = null
    rewriteRef.current = false
    rewriteSeqRef.current += 1
    focusPrimaryRef.current = true
    setRewriteState({ phase: 'idle' })
    setExecState({ kind: 'cancelled', message: '已取消改写提交，原稿与输入已保留。' })
  }, [])

  const executing = execState.kind === 'submitting'
  const mainHandoffSending = handoffState.kind === 'sending' && handoffState.source !== 'rewrite'
  const handing = mainHandoffSending || rewriteState.phase === 'handoff-sending'
  const rewriting = rewriteState.phase === 'pending'
  const busy = executing || handing || rewriting

  const cancelGenerateRef = useRef(cancelGenerate)
  cancelGenerateRef.current = cancelGenerate
  const cancelRewriteRef = useRef(cancelRewrite)
  cancelRewriteRef.current = cancelRewrite

  // Unmount cleanup: abort in-flight work, invalidate sequences and keep the
  // latest in-memory draft for re-entry within the same page session.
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
      writeContentDraft(scopeKey, stateRef.current)
    }
  }, [scopeKey])

  // Drop references the host no longer offers (permission withdrawn) without
  // touching hand-written content.
  useEffect(() => {
    const pruned = pruneContentRefs(stateRef.current, context)
    if (!pruned.changed) return
    mutate(() => pruned.state)
    setLocalNotice('有引用的资料在当前空间已不可用，已取消引用；你手写的内容保留。')
  }, [context?.products, context?.personas, context?.materials, context, mutate])

  // Restore focus to the primary action once a request stops being busy.
  useEffect(() => {
    if (busy || !focusPrimaryRef.current) return
    focusPrimaryRef.current = false
    if (aliveRef.current) primaryRef.current?.focus()
  }, [busy])

  // A focused primary button becomes disabled while submitting, so Escape must
  // also be observed at the window level.
  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const onWindowKeyDown = (event: globalThis.KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (submittingRef.current) {
        event.preventDefault()
        cancelGenerateRef.current()
      } else if (rewriteRef.current) {
        event.preventDefault()
        cancelRewriteRef.current()
      }
    }
    window.addEventListener('keydown', onWindowKeyDown)
    return () => window.removeEventListener('keydown', onWindowKeyDown)
  }, [])

  const generate = useCallback(async (): Promise<void> => {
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
    setNotice(null)
    const seq = ++runSeqRef.current
    const controller = new AbortController()
    cancelRef.current = controller
    const input = buildContentExecutionInput({ state: stateRef.current, context, mode: 'generate' })
    const timeoutMs = resolveExecutionTimeout(context)
    setHandoffState({ kind: 'idle', message: '' })
    setExecState({ kind: 'submitting', message: '正在提交到执行适配器… 可点击「取消」或按 Esc 取消。' })
    try {
      const result = await runStudioExecution(adapter, input, { timeoutMs, signal: controller.signal })
      if (!aliveRef.current || seq !== runSeqRef.current) return
      if (result.kind === 'completed') {
        const applied = applyContentExecutionResult(
          stateRef.current,
          result.items.map((item) => item.text),
          result.receiptId,
          Date.now(),
        )
        if (applied.added > 0) {
          mutate(() => applied.state)
          setExecState({
            kind: 'completed',
            message: `执行完成：已返回 ${result.items.length} 条内容，并追加 ${applied.added} 条到草稿；未覆盖你已有的手写内容。`,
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
    } catch (error) {
      if (!aliveRef.current || seq !== runSeqRef.current) return
      const detail = error instanceof Error ? error.message : '未知错误'
      setExecState({ kind: 'failed', message: `执行失败：${detail}。输入与草稿已保留，可重试。` })
      focusPrimaryRef.current = true
    } finally {
      if (seq === runSeqRef.current) {
        submittingRef.current = false
        cancelRef.current = null
      }
    }
  }, [context, mutate, validateNow])

  const handoff = useCallback(async (): Promise<void> => {
    if (submittingRef.current || handingRef.current || rewriteRef.current) return
    if (!validateNow()) return
    handingRef.current = true
    setNotice(null)
    setHandoffState({ kind: 'sending', message: '正在把草稿交给宿主带入官方对话…', source: 'form' })
    try {
      const payload = buildContentHandoff({
        state: stateRef.current,
        context,
        scopeKey,
        mode: 'generate',
      })
      const result = await runStudioHandoff(actions?.bringToConversation, payload, {
        timeoutMs: DEFAULT_HANDOFF_TIMEOUT_MS,
      })
      if (!aliveRef.current) return
      if (result.kind === 'done') {
        setHandoffState({ kind: 'done', message: result.message, source: 'form' })
        notifyHost('草稿已交给宿主，等待在官方对话中确认。', 'success')
      } else {
        setHandoffState({ kind: 'error', message: result.message, source: 'form' })
        notifyHost(result.message, 'error')
      }
    } catch (error) {
      if (!aliveRef.current) return
      const detail = error instanceof Error ? error.message : '未知错误'
      const message = `交给宿主失败：${detail}；草稿已保留在本页。`
      setHandoffState({ kind: 'error', message, source: 'form' })
      notifyHost(message, 'error')
    } finally {
      handingRef.current = false
    }
  }, [actions, context, notifyHost, scopeKey, validateNow])

  const startRewrite = useCallback(
    async (blockId: string): Promise<void> => {
      if (submittingRef.current || handingRef.current || rewriteRef.current) return
      const target = getContentRewriteTarget(stateRef.current, blockId)
      if (!target || !target.text.trim()) {
        setNotice('这一段还没有可改写的内容，请先填写后再试。')
        return
      }
      setNotice(null)
      const adapter = context?.execution
      const fresh = readStudioConnection(adapter)
      if (!adapter || !fresh.connected) {
        setRewriteState({ phase: 'handoff-ready', targetId: blockId, original: target.text })
        return
      }
      rewriteRef.current = true
      const seq = ++rewriteSeqRef.current
      const controller = new AbortController()
      rewriteCancelRef.current = controller
      setRewriteState({ phase: 'pending', targetId: blockId, original: target.text })
      try {
        const input = buildContentExecutionInput({
          state: stateRef.current,
          context,
          mode: 'rewrite',
          targetBlockId: blockId,
        })
        const result = await runStudioExecution(adapter, input, {
          timeoutMs: resolveExecutionTimeout(context),
          signal: controller.signal,
        })
        if (!aliveRef.current || seq !== rewriteSeqRef.current) return
        if (result.kind === 'completed') {
          const suggestion = result.text ?? result.items[0]?.text ?? ''
          const current = getContentRewriteTarget(stateRef.current, blockId)
          if (!current) {
            setRewriteState({
              phase: 'stale',
              targetId: blockId,
              original: target.text,
              message: '原草稿已被删除，改写建议未应用。',
            })
          } else if (current.text !== target.text) {
            setRewriteState({
              phase: 'stale',
              targetId: blockId,
              original: target.text,
              message: '这一条在等待期间已被修改，晚到的改写建议已忽略，未覆盖你的修改。',
            })
          } else if (!suggestion.trim()) {
            setRewriteState({
              phase: 'error',
              targetId: blockId,
              original: target.text,
              message: '执行已返回完成，但没有可用的改写内容；未改动原稿。',
            })
          } else {
            setRewriteState({ phase: 'proposal', targetId: blockId, original: target.text, suggestion })
          }
        } else if (result.kind === 'cancelled') {
          setRewriteState({ phase: 'idle' })
          setExecState({ kind: 'cancelled', message: result.message })
        } else {
          setRewriteState({
            phase: 'error',
            targetId: blockId,
            original: target.text,
            message: result.message,
          })
        }
      } catch (error) {
        if (aliveRef.current && seq === rewriteSeqRef.current) {
          const detail = error instanceof Error ? error.message : '未知错误'
          setRewriteState({
            phase: 'error',
            targetId: blockId,
            original: target.text,
            message: `改写失败：${detail}；原稿未改动。`,
          })
        }
      } finally {
        if (seq === rewriteSeqRef.current) {
          rewriteRef.current = false
          rewriteCancelRef.current = null
        }
      }
    },
    [context],
  )

  const acceptRewrite = useCallback((): void => {
    if (rewriteState.phase !== 'proposal') return
    const { targetId, original, suggestion } = rewriteState
    const applied = applyContentBlockRewrite(stateRef.current, targetId, original, suggestion, Date.now())
    if (!applied.ok) {
      setRewriteState({
        phase: 'stale',
        targetId,
        original,
        message: applied.message ?? '草稿已变化，改写建议未应用。',
      })
      return
    }
    mutate(() => applied.state)
    setRewriteState({ phase: 'idle' })
    setNotice('已用建议替换这一段（仅本地内存，未保存到正式数据）。')
  }, [mutate, rewriteState])

  const dismissRewrite = useCallback((): void => {
    const phase = rewriteState.phase
    if (phase === 'pending') {
      cancelRewrite()
      return
    }
    if (phase === 'proposal') setNotice('已保留原稿，改写建议未应用。')
    else if (phase === 'handoff-ready') setNotice('已取消改写准备，未把草稿交给宿主。')
    else if (phase === 'handoff-sending') return
    else if (phase === 'error' || phase === 'stale' || phase === 'handoff-error') setNotice(null)
    setRewriteState({ phase: 'idle' })
  }, [cancelRewrite, rewriteState])

  const rewriteHandoff = useCallback(async (): Promise<void> => {
    if (submittingRef.current || handingRef.current || rewriteRef.current) return
    if (rewriteState.phase !== 'handoff-ready') return
    const target = getContentRewriteTarget(stateRef.current, rewriteState.targetId)
    if (!target || !target.text.trim()) {
      setRewriteState({ phase: 'idle' })
      setNotice('这一段已被删除或为空，未发起改写交接。')
      return
    }
    const original = rewriteState.original
    setNotice(null)
    setRewriteState({ phase: 'handoff-sending', targetId: target.id, original })
    try {
      const payload = buildContentHandoff({
        state: stateRef.current,
        context,
        scopeKey,
        mode: 'rewrite',
        targetBlockId: target.id,
      })
      const result = await runStudioHandoff(actions?.bringToConversation, payload, {
        timeoutMs: DEFAULT_HANDOFF_TIMEOUT_MS,
      })
      if (!aliveRef.current) return
      if (result.kind === 'done') {
        setRewriteState({ phase: 'idle' })
        setHandoffState({ kind: 'done', message: result.message, source: 'rewrite' })
        notifyHost('选中的段落已交给宿主，等待在官方对话中确认。', 'success')
      } else {
        setRewriteState({
          phase: 'handoff-error',
          targetId: target.id,
          original,
          message: result.message,
        })
      }
    } catch (error) {
      if (!aliveRef.current) return
      const detail = error instanceof Error ? error.message : '未知错误'
      setRewriteState({
        phase: 'handoff-error',
        targetId: target.id,
        original,
        message: `交给宿主失败：${detail}；草稿已保留在本页。`,
      })
    }
  }, [actions, context, notifyHost, rewriteState, scopeKey])

  const noteBlockEdited = useCallback(
    (blockId: string): void => {
      if (
        (rewriteState.phase === 'proposal' || rewriteState.phase === 'handoff-ready') &&
        rewriteState.targetId === blockId
      ) {
        setRewriteState({ phase: 'idle' })
        setNotice('草稿已修改，未确认的改写内容已取消。')
      }
    },
    [rewriteState],
  )

  const noteBlockDeleted = useCallback(
    (blockId: string): void => {
      if (rewriteState.phase === 'pending' && rewriteState.targetId === blockId) {
        rewriteCancelRef.current?.abort()
        rewriteCancelRef.current = null
        rewriteRef.current = false
        rewriteSeqRef.current += 1
        setRewriteState({ phase: 'idle' })
        setExecState({ kind: 'cancelled', message: '原段落已删除，已取消改写提交，其它内容已保留。' })
      } else if (
        rewriteState.phase !== 'idle' &&
        rewriteState.phase !== 'handoff-sending' &&
        rewriteState.targetId === blockId
      ) {
        setRewriteState({ phase: 'idle' })
      }
    },
    [rewriteState],
  )

  const handleRootKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>): void => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      if (execState.kind === 'submitting') {
        event.preventDefault()
        cancelGenerate()
        return
      }
      if (rewriteState.phase === 'pending') {
        event.preventDefault()
        cancelRewrite()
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
        setNotice('已关闭改写面板，原稿未变动。')
      }
    },
    [cancelGenerate, cancelRewrite, execState.kind, rewriteState.phase],
  )

  const saveVersion = useCallback((): { readonly ok: boolean; readonly error?: string } => {
    const current = stateRef.current
    if (current.versions.length >= CONTENT_VERSION_MAX) {
      const message = `本地版本已达上限（${CONTENT_VERSION_MAX} 个），请先删除不需要的版本。`
      setLocalNotice(message)
      return { ok: false, error: message }
    }
    if (!contentHasSavableContent(current)) {
      const message = '当前没有可保存的草稿内容；先填写主题或添加一段草稿。'
      setLocalNotice(message)
      return { ok: false, error: message }
    }
    const version = createContentVersion(current, Date.now())
    mutate((previous) => ({ ...previous, versions: [version, ...previous.versions] }) as ContentState)
    setLocalNotice('已存为本地版本（仅内存，刷新或关闭后丢失）。')
    return { ok: true }
  }, [mutate])

  const matchesVersion = useCallback(
    (version: ContentVersion): boolean => contentStateMatchesVersion(stateRef.current, version),
    [],
  )

  const restoreVersion = useCallback(
    (version: ContentVersion): void => {
      if (submittingRef.current) {
        cancelRef.current?.abort()
        cancelRef.current = null
        submittingRef.current = false
        runSeqRef.current += 1
        setExecState({ kind: 'idle', message: '' })
      }
      if (rewriteRef.current) {
        rewriteCancelRef.current?.abort()
        rewriteCancelRef.current = null
        rewriteRef.current = false
        rewriteSeqRef.current += 1
      }
      setRewriteState({ phase: 'idle' })
      setNotice(null)
      setErrors({})
      setFormAlert(null)
      setHandoffState({ kind: 'idle', message: '' })
      mutate((previous) => restoreContentVersion(previous, version))
      setLocalNotice(`已用「${version.label}」恢复当前表单与草稿（仅内存，未保存到正式数据）。`)
    },
    [mutate],
  )

  const deleteVersion = useCallback(
    (versionId: string): void => {
      const target = stateRef.current.versions.find((version) => version.id === versionId)
      mutate(
        (previous) =>
          ({ ...previous, versions: previous.versions.filter((version) => version.id !== versionId) }) as ContentState,
      )
      setLocalNotice(target ? `已删除本地版本「${target.label}」。` : '已删除本地版本。')
    },
    [mutate],
  )

  const generateLabel = contentGenerateLabel(state)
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
            message: `已连接 AI 执行，尚未提交；填写主题后可点击「${generateLabel}」。`,
          }

  return {
    state,
    scopeKey,
    connection,
    projectLabel,
    workspaceExecution,
    busy,
    executing,
    handing,
    rewriting,
    generateLabel,
    execState,
    handoffState,
    rewriteState,
    errors,
    formAlert,
    notice,
    localNotice,
    primaryRef,
    updateForm,
    mutate,
    setNotice,
    setLocalNotice,
    generate,
    handoff,
    cancelGenerate,
    startRewrite,
    acceptRewrite,
    dismissRewrite,
    cancelRewrite,
    rewriteHandoff,
    noteBlockEdited,
    noteBlockDeleted,
    handleRootKeyDown,
    saveVersion,
    matchesVersion,
    restoreVersion,
    deleteVersion,
  }
}
