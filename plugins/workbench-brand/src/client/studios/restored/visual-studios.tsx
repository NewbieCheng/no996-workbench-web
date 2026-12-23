/**
 * Streamlined visual studio pages sharing the RestoredHeader single-row topbar:
 * - RestoredProductImagesStudio (产品细节图)
 * - RestoredPostersStudio (模板海报)
 * - RestoredPosterRemakeStudio (海报复刻)
 * - RestoredDetailPageStudio (电商详情页)
 *
 * All original options, reference records, screen structures and manual
 * controls are preserved. Drafts autosave to the Host-owned studio storage and
 * history versions restore as page copies. Only validated text fields from a
 * verified Skill become candidates. Neither action accepts images or attachments.
 *
 * 页面配置、纯函数与受控展示面板位于 ./visual/；本文件保留草稿、执行、
 * 历史写入编排及四个导出入口。
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Plus, Sparkles, Trash2 } from 'lucide-react'
import { RestoredColumnDivider, RestoredSelect, notify } from './shared/restored.tsx'
import {
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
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
  MAX_REPLACE,
  MAX_SCREENS,
  MAX_SCREEN_COPY,
  MAX_SCREEN_TITLE,
  MAX_SUBTITLE,
  MAX_TOPIC,
  POSTER_HIERARCHY_OPTIONS,
  POSTER_RATIO_OPTIONS,
  POSTER_TEMPLATES,
  POSTER_VISUAL_OPTIONS,
  PRODUCT_IMAGE_RATIO_OPTIONS,
  PRODUCT_IMAGE_STYLE_OPTIONS,
  REMAKE_RATIO_OPTIONS,
  REMAKE_SCOPE_OPTIONS,
  REMAKE_TONE_OPTIONS,
  createDefaultDetailState,
  createDefaultPosterRemakeState,
  createDefaultPostersState,
  createDefaultProductImagesState,
  validateDetail,
  validatePosterRemake,
  validatePosters,
  validateProductImages,
  visualOptionLabel,
  type DetailScreen,
  type VisualPageId,
} from '../pages/visual-model.ts'
import { submitStudioAction } from '../studio-action.ts'
import { visualFields } from '../../../../../../shared/studio-domains/visual.ts'
import type { StudioActions, StudioContext, StudioPageProps } from '../types.ts'
import {
  IDLE_RESULT,
  IDLE_REWRITE,
  MAX_PLAN,
  type DetailDraft,
  type ExecResultState,
  type PosterRemakeDraft,
  type PostersDraft,
  type ProductImagesDraft,
  type RewriteRunState,
  type VisualCandidateField,
  type VisualDraftController,
  type VisualHistoryActions,
  type VisualInput,
  type VisualPageMeta,
  type VisualRunPhase,
} from './visual/config.ts'
import {
  adoptSummarySuffix,
  appendSummarySuffix,
  applyDetailCandidates,
  applyPosterRemakeCandidates,
  applyPostersCandidates,
  applyProductImagesCandidates,
  buildVisualExecutionInput,
  buildVisualRewriteInput,
  buildVisualStudioHandoff,
  candidateDisplayLabel,
  describeDetail,
  describePosterRemake,
  describePosters,
  describeProductImages,
  detailReferenceText,
  fieldValues,
  normalizeDetailDraft,
  normalizePosterRemakeDraft,
  normalizePostersDraft,
  normalizeProductImagesDraft,
  posterRemakeReferenceText,
  postersReferenceText,
  productImagesReferenceText,
  visualErrorText,
} from './visual/model.ts'
import { ReferenceListEditor } from './visual/ReferenceListEditor.tsx'
import { OutputPane } from './visual/OutputPane.tsx'
import { VisualHistoryView, VisualShell } from './visual/shell.tsx'
import { VisualStudioEntry } from './visual-chat/VisualStudioEntry.tsx'
/* -------------------------- durable draft state -------------------------- */

function useVisualDraftState<T extends object>(
  pageId: VisualPageId,
  context: StudioContext | undefined,
  createDefault: (ctx?: StudioContext) => T,
  normalize: (raw: unknown, ctx?: StudioContext) => T,
  describe: (data: T, ctx?: StudioContext) => { readonly title: string; readonly summary: string },
): VisualDraftController<T> {
  const history = useStudioHistory<T>(context, pageId)
  const [data, setDataState] = useState<T>(() => createDefault(context))
  const [composing, setComposing] = useState(false)
  const historyRef = useRef(history)
  historyRef.current = history
  const dataRef = useRef(data)
  dataRef.current = data
  const contextRef = useRef(context)
  contextRef.current = context
  const describeRef = useRef(describe)
  describeRef.current = describe
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const initialJsonRef = useRef('')
  if (!initialJsonRef.current) initialJsonRef.current = JSON.stringify(data)
  const chainRef = useRef<Promise<boolean>>(Promise.resolve(true))
  const snapshotJson = useMemo(() => JSON.stringify(data), [data])

  const setData = useCallback((next: T) => {
    dataRef.current = next
    setDataState(next)
  }, [])

  const applyDraft = useCallback((raw: unknown): T => {
    const next = normalize(raw, contextRef.current)
    dataRef.current = next
    setDataState(next)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [normalize])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // The user typed before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson === initialJsonRef.current ? snapshotJson : ''
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const saveDraftNow = useCallback((
    nextData: T,
    source?: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<boolean> => {
    const json = JSON.stringify(nextData)
    const task = chainRef.current.catch(() => false).then(async () => {
      // Let useStudioHistory publish the previous snapshot's revision before
      // the next expectedRevision write starts.
      await new Promise<void>((resolve) => setTimeout(resolve, 20))
      const controller = historyRef.current
      if (!contextRef.current?.studioStorage || controller.status !== 'ready' || controller.conflict) return false
      const meta = describeRef.current(nextData, contextRef.current)
      const summary = appendSummarySuffix(meta.summary, summarySuffix)
      const ok = await controller.saveDraft(`${pageId}:current`, meta.title, nextData, summary, source)
      if (ok) lastSavedJsonRef.current = json
      return ok
    })
    chainRef.current = task.catch(() => false)
    return task
  }, [pageId])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      if (JSON.stringify(dataRef.current) === lastSavedJsonRef.current) return
      void saveDraftNow(dataRef.current, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, data, history.status, history.conflict, composing, context?.studioStorage, saveDraftNow])

  const saveVersionNow = useCallback(async (
    nextData?: T,
    source?: StudioHistoryEntry<T>['source'],
    summarySuffix?: string,
  ): Promise<StudioHistoryEntry<T> | null> => {
    const value = nextData ?? dataRef.current
    const meta = describeRef.current(value, contextRef.current)
    const summary = appendSummarySuffix(meta.summary, summarySuffix)
    const saved = await historyRef.current.save(meta.title, value, summary, source ?? { kind: 'manual' })
    return saved
  }, [])

  const update = useCallback((updater: (prev: T) => T) => {
    const next = updater(dataRef.current)
    dataRef.current = next
    setDataState(next)
  }, [])

  const isDirty = useCallback(() => JSON.stringify(dataRef.current) !== lastSavedJsonRef.current, [])
  const removeEntry = useCallback((id: string) => historyRef.current.remove(id), [])
  const clearEntries = useCallback(() => historyRef.current.clear(), [])

  return {
    history,
    data,
    setData,
    update,
    applyDraft,
    composing,
    setComposing,
    isDirty,
    saveDraftNow,
    saveVersionNow,
    removeEntry,
    clearEntries,
  }
}

async function saveVisualVersion<T extends object>(
  draft: VisualDraftController<T>,
  context: StudioContext | undefined,
  actions: StudioActions | undefined,
  setNotice: (message: string) => void,
): Promise<void> {
  let saved: StudioHistoryEntry<T> | null = null
  try {
    saved = await draft.saveVersionNow()
  } catch {
    saved = null
  }
  if (!saved) {
    setNotice('保存失败，当前内容仍保留，请稍后重试。')
    notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    return
  }
  const durable = Boolean(context?.studioStorage)
  const message = durable
    ? '已保存到当前空间的业务存储。'
    : '已保存为当前会话的临时版本（未连接业务存储）。'
  setNotice(durable ? '已保存历史版本到当前空间。' : '已保存临时版本（未连接业务存储）。')
  notify(actions, message, 'success')
}

/* -------------------------- result adoption -------------------------- */

async function adoptVisualResult<T extends object>(
  draft: VisualDraftController<T>,
  actions: StudioActions | undefined,
  setNotice: (message: string) => void,
  result: ExecResultState,
  applyCandidates: (prev: T, candidates: readonly VisualCandidateField[]) => T,
  markAdopted: (fingerprint: string) => void,
): Promise<void> {
  if (result.formFingerprint !== JSON.stringify(draft.data)) {
    notify(actions, '草稿已变更，请重新生成文字方案。', 'warning')
    return
  }
  if (result.phase !== 'done') {
    notify(actions, '只有已完成且返回有效文字的结果才能回填。', 'warning')
    return
  }
  const nextData = applyCandidates(draft.data, result.candidates)
  if (JSON.stringify(nextData) === JSON.stringify(draft.data)) {
    notify(actions, '候选字段为空，未改动当前草稿。', 'warning')
    return
  }
  draft.setData(nextData)
  markAdopted(JSON.stringify(nextData))
  const source: StudioHistoryEntry<T>['source'] = {
    kind: result.edited ? 'manual' : 'ai',
    ...(result.receiptId ? { runId: result.receiptId } : {}),
    ...(result.sessionId ? { sessionId: result.sessionId } : {}),
    ...(result.turn !== undefined ? { turn: result.turn } : {}),
    ...(result.seq !== undefined ? { seq: result.seq } : {}),
  }
  const draftOk = await draft.saveDraftNow(nextData, source, adoptSummarySuffix(result))
  const saved = await draft.saveVersionNow(nextData, source, adoptSummarySuffix(result))
  if (!saved) {
    const message = '已回填到当前草稿，但历史版本保存失败，请勿刷新并稍后重试保存。'
    setNotice(message)
    notify(actions, message, 'error')
    return
  }
  const adoptedRewrite = result.lastMode === 'rewrite'
  const message = draftOk
    ? (adoptedRewrite ? '已采用局部改写结果到当前草稿，并保存为历史版本。' : '已采用文字结果到当前草稿，并保存为历史版本。')
    : (adoptedRewrite
      ? '已采用局部改写结果到当前草稿并保存历史版本；草稿暂存失败，内容仍保留在页面，稍后会自动重试。'
      : '已采用到当前草稿并保存历史版本；草稿暂存失败，内容仍保留在页面，稍后会自动重试。')
  setNotice(message)
  notify(actions, message, draftOk ? 'success' : 'info')
}

function useVisualExecution(pageId: VisualPageId, formFingerprint: string, context?: StudioContext) {
  const [result, setResult] = useState<ExecResultState>(IDLE_RESULT)
  const [rewrite, setRewrite] = useState<RewriteRunState>(IDLE_REWRITE)
  const abortRef = useRef<AbortController | null>(null)
  const runningRef = useRef(false)
  const resultRef = useRef(result)
  resultRef.current = result
  const status = context?.execution?.status()
  const connected = status?.state === 'ready'
  const busy = result.phase === 'running' || rewrite.phase === 'running'

  const cancel = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const setCandidate = useCallback((key: string, value: string) => {
    setResult((prev) => {
      if (prev.phase !== 'done') return prev
      return {
        ...prev,
        adopted: false,
        edited: true,
        candidates: prev.candidates.map((field) => (field.key === key ? { ...field, value } : field)),
      }
    })
  }, [])

  const markAdopted = useCallback((fingerprint: string) => {
    setResult((prev) => (prev.phase === 'done' ? { ...prev, adopted: true, formFingerprint:fingerprint } : prev))
  }, [])

  const run = useCallback(async (
    input: VisualInput,
    options?: { readonly existingScreens?: number },
  ): Promise<{ readonly phase: VisualRunPhase; readonly message: string } | null> => {
    if (runningRef.current) return null
    setRewrite(IDLE_REWRITE)
    const previous = resultRef.current
    const incomplete = (state: ExecResultState) => setResult(previous.phase === 'done'
      ? { ...previous, message: `${state.message} 下方保留的是上一次成功的候选。` }
      : state)
    const adapter = context?.execution
    if (!adapter) {
      const message = '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      incomplete({ ...IDLE_RESULT, phase: 'error', message })
      return { phase: 'error', message }
    }
    const adapterStatus = adapter.status()
    if (adapterStatus.state !== 'ready') {
      const message = adapterStatus.reason || '当前空间尚未配置可用模型，无法提交。'
      incomplete({ ...IDLE_RESULT, phase: 'error', message })
      return { phase: 'error', message }
    }
    runningRef.current = true
    const controller = new AbortController()
    abortRef.current = controller
    setResult({ ...IDLE_RESULT, phase: 'running', message: '正在通过当前空间官方会话执行，请稍候…' })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        const message = '已取消本次执行；输入、未采用结果与手写草稿均保留。'
        incomplete({ ...IDLE_RESULT, phase: 'cancelled', message })
        return { phase: 'cancelled', message }
      }
      if (!outcome || typeof outcome !== 'object') {
        const message = '执行适配器未返回有效结果，原稿未改变。'
        incomplete({ ...IDLE_RESULT, phase: 'error', message })
        return { phase: 'error', message }
      }
      const rawStatus = typeof outcome.status === 'string' ? outcome.status : ''
      const receiptId = typeof outcome.receiptId === 'string' ? outcome.receiptId : ''
      const sessionId = typeof outcome.sessionId === 'string' ? outcome.sessionId : ''
      const meta = {
        receiptId,
        sessionId,
        ...(typeof outcome.turn === 'number' && Number.isFinite(outcome.turn) ? { turn: outcome.turn } : {}),
        ...(typeof outcome.seq === 'number' && Number.isFinite(outcome.seq) ? { seq: outcome.seq } : {}),
      }
      if (rawStatus === 'completed') {
        const fields = visualFields(pageId, options?.existingScreens)
        const values = fieldValues(outcome,fields.map(f=>f[2]))
        const candidates = fields.map(([key,label,maxLength,multiline],index)=>({
          key,label:`${label}（可编辑）`,maxLength,multiline,value:values[index],hint:'留空则保持原内容不变',
        }))
        const message = '官方会话已完成；结果仅为文字方案，请确认后采用到创作。'
        setResult({
          ...IDLE_RESULT,
          ...meta,
          phase: 'done',
          message,
          candidates,
          lastMode: 'generate',
          formFingerprint,
        })
        return { phase: 'done', message }
      }
      if (rawStatus === 'cancelled') {
        const message = outcome.error || outcome.message || '已取消本次执行；输入与草稿已保留。'
        incomplete({ ...IDLE_RESULT, ...meta, phase: 'cancelled', message })
        return { phase: 'cancelled', message }
      }
      if (rawStatus === 'failed' || rawStatus === 'rejected') {
        const message = outcome.error || outcome.message || '执行未成功，请稍后重试。'
        incomplete({ ...IDLE_RESULT, ...meta, phase: 'error', message })
        return { phase: 'error', message }
      }
      const pendingMessage = outcome.message || outcome.error
        || (rawStatus === 'accepted' || rawStatus === 'processing' || rawStatus === 'input-required'
          ? '官方任务尚未完成回填，请稍候或在右侧官方会话中确认。'
          : '官方执行尚未完成回填，请查看右侧官方会话。')
      incomplete({ ...IDLE_RESULT, ...meta, phase: 'pending', message: pendingMessage })
      return { phase: 'pending', message: pendingMessage }
    } catch (error) {
      if (controller.signal.aborted) {
        const message = '已取消本次执行；输入、未采用结果与手写草稿均保留。'
        incomplete({ ...IDLE_RESULT, phase: 'cancelled', message })
        return { phase: 'cancelled', message }
      }
      const message = error instanceof Error && error.message ? error.message : '执行失败，请稍后重试。'
      incomplete({ ...IDLE_RESULT, phase: 'error', message })
      return { phase: 'error', message }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      runningRef.current = false
    }
  }, [context, pageId, formFingerprint])

  const runRewrite = useCallback(async (
    input: VisualInput,
    target: VisualCandidateField,
  ): Promise<{ readonly phase: VisualRunPhase; readonly message: string } | null> => {
    if (runningRef.current) return null
    if (resultRef.current.phase !== 'done') {
      const message = '只有已完成的结果才能局部改写。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: target.label, message })
      return { phase: 'error', message }
    }
    const adapter = context?.execution
    if (!adapter) {
      const message = '当前宿主未提供 AI 执行入口，无法局部改写。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: target.label, message })
      return { phase: 'error', message }
    }
    const adapterStatus = adapter.status()
    if (adapterStatus.state !== 'ready') {
      const message = adapterStatus.reason || '当前空间尚未配置可用模型，无法局部改写。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: target.label, message })
      return { phase: 'error', message }
    }
    runningRef.current = true
    const controller = new AbortController()
    abortRef.current = controller
    const label = candidateDisplayLabel(target.label)
    setRewrite({
      ...IDLE_REWRITE,
      phase: 'running',
      targetKey: target.key,
      targetLabel: label,
      message: `正在局部改写「${label}」…`,
    })
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        const message = '已取消局部改写。'
        setRewrite({ ...IDLE_REWRITE, phase: 'cancelled', targetKey: target.key, targetLabel: label, message })
        return { phase: 'cancelled', message }
      }
      if (!outcome || typeof outcome !== 'object') {
        const message = '执行适配器未返回有效结果，原有候选结果保持不变。'
        setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: label, message })
        return { phase: 'error', message }
      }
      const rawStatus = typeof outcome.status === 'string' ? outcome.status : ''
      const receiptId = typeof outcome.receiptId === 'string' ? outcome.receiptId : ''
      const sessionId = typeof outcome.sessionId === 'string' ? outcome.sessionId : ''
      const runMeta = {
        receiptId,
        sessionId,
        ...(typeof outcome.turn === 'number' && Number.isFinite(outcome.turn) ? { turn: outcome.turn } : {}),
        ...(typeof outcome.seq === 'number' && Number.isFinite(outcome.seq) ? { seq: outcome.seq } : {}),
      }
      if (rawStatus === 'completed') {
        const [nextValue] = fieldValues(outcome,[target.maxLength])
        const message = `已完成局部改写「${label}」，仅更新该项；请确认后采用到创作。`
        setResult((prev) => {
          if (prev.phase !== 'done') return prev
          const hasTarget = prev.candidates.some((field) => field.key === target.key && field.value === target.value)
          if (!hasTarget) return prev
          const { turn: _oldTurn, seq: _oldSeq, ...withoutOldRun } = prev
          return {
            ...withoutOldRun,
            ...runMeta,
            phase: 'done',
            candidates: prev.candidates.map((field) => (
              field.key === target.key
                ? { ...field, value: nextValue }
                : field
            )),
            adopted: false,
            lastMode: 'rewrite',
            rewriteTargetKey: target.key,
            rewriteTargetLabel: label,
            message,
          }
        })
        setRewrite(IDLE_REWRITE)
        return { phase: 'done', message }
      }
      if (rawStatus === 'cancelled') {
        const message = outcome.error || outcome.message || '已取消局部改写。'
        setRewrite({ ...IDLE_REWRITE, phase: 'cancelled', targetKey: target.key, targetLabel: label, message })
        return { phase: 'cancelled', message }
      }
      if (rawStatus === 'failed' || rawStatus === 'rejected') {
        const message = outcome.error || outcome.message || '局部改写未成功，请稍后重试。'
        setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: label, message })
        return { phase: 'error', message }
      }
      const pendingMessage = outcome.message || outcome.error
        || (rawStatus === 'accepted' || rawStatus === 'processing' || rawStatus === 'input-required'
          ? '官方任务尚未完成回填，请稍候或在右侧官方会话中确认。'
          : '官方执行尚未完成回填，请查看右侧官方会话。')
      setRewrite({
        ...IDLE_REWRITE,
        phase: 'pending',
        targetKey: target.key,
        targetLabel: label,
        message: pendingMessage,
        receiptId,
        sessionId,
      })
      return { phase: 'pending', message: pendingMessage }
    } catch (error) {
      if (controller.signal.aborted) {
        const message = '已取消局部改写。'
        setRewrite({ ...IDLE_REWRITE, phase: 'cancelled', targetKey: target.key, targetLabel: label, message })
        return { phase: 'cancelled', message }
      }
      const message = error instanceof Error && error.message ? error.message : '局部改写失败，请稍后重试。'
      setRewrite({ ...IDLE_REWRITE, phase: 'error', targetKey: target.key, targetLabel: label, message })
      return { phase: 'error', message }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
      runningRef.current = false
    }
  }, [context, pageId])

  return { connected, status, result, rewrite, busy, run, runRewrite, cancel, setCandidate, markAdopted, setResult }
}

/* -------------------------- history actions -------------------------- */

function useVisualHistoryActions<T extends object>(params: {
  readonly label: string
  readonly context: StudioContext | undefined
  readonly actions: StudioActions | undefined
  readonly draft: VisualDraftController<T>
  readonly normalize: (raw: unknown, context?: StudioContext) => T
  readonly describe: (data: T, context?: StudioContext) => VisualPageMeta
  readonly referenceText: (data: T, context?: StudioContext) => string
  readonly setView: (view: StudioViewMode) => void
}): VisualHistoryActions<T> {
  const { label, context, actions, draft, normalize, describe, referenceText, setView } = params

  const restoreEntry = (entry: StudioHistoryEntry<T>): void => {
    if (
      typeof window !== 'undefined'
      && draft.isDirty()
      && !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    draft.applyDraft(entry.data)
    setView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const adopted = normalize(entry.data, context)
    draft.applyDraft(adopted)
    const meta = describe(adopted, context)
    const saved = await draft.saveVersionNow(adopted, {
      kind: 'restored',
      ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}),
    })
    setView('work')
    notify(
      actions,
      saved
        ? `已采用「${meta.title}」为新的页面版本；旧版本仍保留。`
        : '采用版本保存失败，当前页面仍保留恢复内容。',
      saved ? 'success' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<T>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, `${label} · 历史原会话`)
    notify(
      actions,
      opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。',
      opened ? 'info' : 'error',
    )
  }

  const handleReference = async (entry: StudioHistoryEntry<T>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const normalized = normalize(entry.data, context)
    const text = referenceText(normalized, context).trim()
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文字内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选文字放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选文字，请在官方输入框粘贴后由你发送。'
          : '未能引用所选文字，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDelete = async (id: string): Promise<void> => {
    const ok = await draft.removeEntry(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClear = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await draft.clearEntries()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  return { restoreEntry, adoptEntry, handleContinue, handleReference, handleDelete, handleClear }
}

function copyText(text: string): Promise<boolean> {
  if (!text || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return Promise.resolve(false)
  return navigator.clipboard.writeText(text).then(() => true).catch(() => false)
}

/* -------------------------------------------------------------------------- */
/* 1. 产品细节图 (product-images)                                               */
/* -------------------------------------------------------------------------- */
function LegacyProductImagesStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('product-images', () => setView('history'))
  const [notice, setNotice] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const draft = useVisualDraftState<ProductImagesDraft>(
    'product-images',
    context,
    createDefaultProductImagesState,
    normalizeProductImagesDraft,
    describeProductImages,
  )
  const { data: state, update, history } = draft
  const formFingerprint = JSON.stringify(state)
  const exec = useVisualExecution('product-images', formFingerprint, context)
  const errors = validateProductImages(state, context)
  const historyActions = useVisualHistoryActions({
    label: '产品细节图',
    context,
    actions,
    draft,
    normalize: normalizeProductImagesDraft,
    describe: describeProductImages,
    referenceText: (data) => productImagesReferenceText(data),
    setView,
  })
  const summaryPills = useMemo(() => [
    visualOptionLabel(PRODUCT_IMAGE_RATIO_OPTIONS, state.params.ratio),
    visualOptionLabel(PRODUCT_IMAGE_STYLE_OPTIONS, state.params.style),
    visualOptionLabel(COMPOSITION_OPTIONS, state.composition),
  ], [state.params.ratio, state.params.style, state.composition])
  const studioReady = context?.execution?.status().state === 'ready'
  const running = exec.busy
  const stale = exec.result.phase === 'done'
    && Boolean(exec.result.formFingerprint)
    && exec.result.formFingerprint !== formFingerprint

  const handleSave = () => saveVisualVersion(draft, context, actions, setNotice)

  const handleGenerate = async (): Promise<void> => {
    if (running) return
    if (!studioReady) {
      const reason = context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      notify(actions, reason, 'warning')
      return
    }
    const firstError = visualErrorText(Object.values(errors)[0])
    if (firstError) {
      setNotice(firstError)
      notify(actions, firstError, 'warning')
      return
    }
    const meta = describeProductImages(state, context)
    const input = buildVisualExecutionInput('product-images', meta, context)
    const finished = await exec.run(input)
    if (finished && finished.phase !== 'done') {
      setNotice(finished.message)
      notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
    } else if (finished?.phase === 'done') {
      notify(actions, '官方会话已完成，返回了可编辑的文字方案；请确认后采用到创作。', 'info')
    }
  }

  const handleAdopt = () => adoptVisualResult(
    draft,
    actions,
    setNotice,
    exec.result,
    applyProductImagesCandidates,
    exec.markAdopted,
  )

  const handleRewrite = async (target: VisualCandidateField): Promise<void> => {
    if (exec.busy) return
    if (exec.result.phase !== 'done') {
      notify(actions, '只有已完成的结果才能局部改写。', 'warning')
      return
    }
    const current = exec.result.candidates.find((field) => field.key === target.key) ?? target
    const meta = describeProductImages(state, context)
    const input = buildVisualRewriteInput('product-images', meta, context, current, current.value)
    const finished = await exec.runRewrite(input, current)
    if (!finished) return
    setNotice(finished.message)
    notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending') return
    setHandoffState('sending')
    try {
      const meta = describeProductImages(state, context)
      const scopeKey = `${context?.spaceId ?? ''}::${context?.projectId ?? ''}`
      const handoff = buildVisualStudioHandoff('product-images', meta, context, scopeKey, history.revision || 1)
      const result = await actions.bringToConversation(handoff)
      if (result === false) {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
        return
      }
      setHandoffState('done')
      notify(actions, '已将需求草稿带到官方 AI 对话，请在官方对话中确认发送。', 'success')
    } catch {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
    }
  }

  return (
    <VisualShell
      pageId="product-images"
      title="产品细节图"
      connected={exec.connected}
      reason={exec.status?.reason}
      saving={history.saving}
      onSaveDraft={() => void handleSave()}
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
        <VisualHistoryView
          pageLabel="产品细节图"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="rv-error">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；可在历史页保存为版本或重试读取。' : history.error}
                </p>
              ) : null}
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
                {errors.product ? <p className="rv-error">{visualErrorText(errors.product)}</p> : null}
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

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <textarea
                    className="rv-textarea"
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}

              {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={running || !studioReady}
                  title={
                    !studioReady
                      ? (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')
                      : running
                        ? '任务执行中，可先取消'
                        : undefined
                  }
                  onClick={() => void handleGenerate()}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{running ? '执行中…' : !studioReady ? 'AI 执行未就绪' : '生成文字方案'}</span>
                </button>
                {running ? (
                  <button type="button" className="rv-btn" onClick={exec.cancel}>取消执行</button>
                ) : null}
                {actions?.bringToConversation ? (
                  <button
                    type="button"
                    className="rv-btn"
                    disabled={running || handoffState === 'sending'}
                    onClick={() => void handleHandoff()}
                  >
                    {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                  </button>
                ) : null}
              </div>
              {!studioReady ? (
                <p className="rv-notice">{context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'}</p>
              ) : null}
              {handoffState !== 'idle' ? (
                <p
                  className="rv-notice"
                  role={handoffState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {handoffState === 'sending'
                    ? '正在打开官方 AI 对话并带入需求草稿…'
                    : handoffState === 'done'
                      ? '已把需求草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                      : '未能带入 AI 对话，已填写的需求与草稿仍保留，可稍后重试。'}
                </p>
              ) : null}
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
            pageId="product-images"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={stale}
            summaryPills={summaryPills}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void handleRewrite(field)}
            onCancel={exec.cancel}
            saving={history.saving}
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
  useStudioDeliveryHistoryFocus('posters', () => setView('history'))
  const [notice, setNotice] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const draft = useVisualDraftState<PostersDraft>(
    'posters',
    context,
    createDefaultPostersState,
    normalizePostersDraft,
    describePosters,
  )
  const { data: state, update, history } = draft
  const formFingerprint = JSON.stringify(state)
  const exec = useVisualExecution('posters', formFingerprint, context)
  const errors = validatePosters(state, context)
  const historyActions = useVisualHistoryActions({
    label: '模板海报',
    context,
    actions,
    draft,
    normalize: normalizePostersDraft,
    describe: describePosters,
    referenceText: (data) => postersReferenceText(data),
    setView,
  })
  const summaryPills = useMemo(() => [
    visualOptionLabel(POSTER_TEMPLATES, state.templateId),
    visualOptionLabel(POSTER_RATIO_OPTIONS, state.params.ratio),
    visualOptionLabel(POSTER_VISUAL_OPTIONS, state.params.visual),
  ], [state.templateId, state.params.ratio, state.params.visual])
  const studioReady = context?.execution?.status().state === 'ready'
  const running = exec.busy
  const stale = exec.result.phase === 'done'
    && Boolean(exec.result.formFingerprint)
    && exec.result.formFingerprint !== formFingerprint

  const handleSave = () => saveVisualVersion(draft, context, actions, setNotice)

  const handleGenerate = async (): Promise<void> => {
    if (running) return
    if (!studioReady) {
      const reason = context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      notify(actions, reason, 'warning')
      return
    }
    const firstError = visualErrorText(Object.values(errors)[0])
    if (firstError) {
      setNotice(firstError)
      notify(actions, firstError, 'warning')
      return
    }
    const meta = describePosters(state, context)
    const input = buildVisualExecutionInput('posters', meta, context)
    const finished = await exec.run(input)
    if (finished && finished.phase !== 'done') {
      setNotice(finished.message)
      notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
    } else if (finished?.phase === 'done') {
      notify(actions, '官方会话已完成，返回了可编辑的文字方案；请确认后采用到创作。', 'info')
    }
  }

  const handleAdopt = () => adoptVisualResult(
    draft,
    actions,
    setNotice,
    exec.result,
    applyPostersCandidates,
    exec.markAdopted,
  )

  const handleRewrite = async (target: VisualCandidateField): Promise<void> => {
    if (exec.busy) return
    if (exec.result.phase !== 'done') {
      notify(actions, '只有已完成的结果才能局部改写。', 'warning')
      return
    }
    const current = exec.result.candidates.find((field) => field.key === target.key) ?? target
    const meta = describePosters(state, context)
    const input = buildVisualRewriteInput('posters', meta, context, current, current.value)
    const finished = await exec.runRewrite(input, current)
    if (!finished) return
    setNotice(finished.message)
    notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending') return
    setHandoffState('sending')
    try {
      const meta = describePosters(state, context)
      const scopeKey = `${context?.spaceId ?? ''}::${context?.projectId ?? ''}`
      const handoff = buildVisualStudioHandoff('posters', meta, context, scopeKey, history.revision || 1)
      const result = await actions.bringToConversation(handoff)
      if (result === false) {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
        return
      }
      setHandoffState('done')
      notify(actions, '已将需求草稿带到官方 AI 对话，请在官方对话中确认发送。', 'success')
    } catch {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
    }
  }

  return (
    <VisualShell
      pageId="posters"
      title="模板海报"
      connected={exec.connected}
      reason={exec.status?.reason}
      saving={history.saving}
      onSaveDraft={() => void handleSave()}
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
        <VisualHistoryView
          pageLabel="模板海报"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="rv-error">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；可在历史页保存为版本或重试读取。' : history.error}
                </p>
              ) : null}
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
                {errors.topic ? <p className="rv-error">{visualErrorText(errors.topic)}</p> : null}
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

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <textarea
                    className="rv-textarea"
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}

              {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={running || !studioReady}
                  title={
                    !studioReady
                      ? (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')
                      : running
                        ? '任务执行中，可先取消'
                        : undefined
                  }
                  onClick={() => void handleGenerate()}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{running ? '执行中…' : !studioReady ? 'AI 执行未就绪' : '生成文字方案'}</span>
                </button>
                {running ? (
                  <button type="button" className="rv-btn" onClick={exec.cancel}>取消执行</button>
                ) : null}
                {actions?.bringToConversation ? (
                  <button
                    type="button"
                    className="rv-btn"
                    disabled={running || handoffState === 'sending'}
                    onClick={() => void handleHandoff()}
                  >
                    {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                  </button>
                ) : null}
              </div>
              {!studioReady ? (
                <p className="rv-notice">{context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'}</p>
              ) : null}
              {handoffState !== 'idle' ? (
                <p
                  className="rv-notice"
                  role={handoffState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {handoffState === 'sending'
                    ? '正在打开官方 AI 对话并带入需求草稿…'
                    : handoffState === 'done'
                      ? '已把需求草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                      : '未能带入 AI 对话，已填写的需求与草稿仍保留，可稍后重试。'}
                </p>
              ) : null}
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
            pageId="posters"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={stale}
            summaryPills={summaryPills}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void handleRewrite(field)}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualShell>
  )
}

/* -------------------------------------------------------------------------- */
/* 3. 海报复刻 (poster-remake)                                                  */
/* -------------------------------------------------------------------------- */
function LegacyPosterRemakeStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('poster-remake', () => setView('history'))
  const [notice, setNotice] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const draft = useVisualDraftState<PosterRemakeDraft>(
    'poster-remake',
    context,
    createDefaultPosterRemakeState,
    normalizePosterRemakeDraft,
    describePosterRemake,
  )
  const { data: state, update, history } = draft
  const formFingerprint = JSON.stringify(state)
  const exec = useVisualExecution('poster-remake', formFingerprint, context)
  const errors = validatePosterRemake(state, context)
  const historyActions = useVisualHistoryActions({
    label: '海报复刻',
    context,
    actions,
    draft,
    normalize: normalizePosterRemakeDraft,
    describe: describePosterRemake,
    referenceText: (data) => posterRemakeReferenceText(data),
    setView,
  })
  const summaryPills = useMemo(() => [
    visualOptionLabel(REMAKE_RATIO_OPTIONS, state.params.ratio),
    visualOptionLabel(REMAKE_SCOPE_OPTIONS, state.params.scope),
    visualOptionLabel(REMAKE_TONE_OPTIONS, state.params.tone),
  ], [state.params.ratio, state.params.scope, state.params.tone])
  const studioReady = context?.execution?.status().state === 'ready'
  const running = exec.busy
  const stale = exec.result.phase === 'done'
    && Boolean(exec.result.formFingerprint)
    && exec.result.formFingerprint !== formFingerprint

  const handleSave = () => saveVisualVersion(draft, context, actions, setNotice)

  const handleGenerate = async (): Promise<void> => {
    if (running) return
    if (!studioReady) {
      const reason = context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      notify(actions, reason, 'warning')
      return
    }
    const firstError = visualErrorText(Object.values(errors)[0])
    if (firstError) {
      setNotice(firstError)
      notify(actions, firstError, 'warning')
      return
    }
    const meta = describePosterRemake(state, context)
    const input = buildVisualExecutionInput('poster-remake', meta, context)
    const finished = await exec.run(input)
    if (finished && finished.phase !== 'done') {
      setNotice(finished.message)
      notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
    } else if (finished?.phase === 'done') {
      notify(actions, '官方会话已完成，返回了可编辑的文字方案；请确认后采用到创作。', 'info')
    }
  }

  const handleAdopt = () => adoptVisualResult(
    draft,
    actions,
    setNotice,
    exec.result,
    applyPosterRemakeCandidates,
    exec.markAdopted,
  )

  const handleRewrite = async (target: VisualCandidateField): Promise<void> => {
    if (exec.busy) return
    if (exec.result.phase !== 'done') {
      notify(actions, '只有已完成的结果才能局部改写。', 'warning')
      return
    }
    const current = exec.result.candidates.find((field) => field.key === target.key) ?? target
    const meta = describePosterRemake(state, context)
    const input = buildVisualRewriteInput('poster-remake', meta, context, current, current.value)
    const finished = await exec.runRewrite(input, current)
    if (!finished) return
    setNotice(finished.message)
    notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending') return
    setHandoffState('sending')
    try {
      const meta = describePosterRemake(state, context)
      const scopeKey = `${context?.spaceId ?? ''}::${context?.projectId ?? ''}`
      const handoff = buildVisualStudioHandoff('poster-remake', meta, context, scopeKey, history.revision || 1)
      const result = await actions.bringToConversation(handoff)
      if (result === false) {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
        return
      }
      setHandoffState('done')
      notify(actions, '已将需求草稿带到官方 AI 对话，请在官方对话中确认发送。', 'success')
    } catch {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
    }
  }

  return (
    <VisualShell
      pageId="poster-remake"
      title="海报复刻"
      connected={exec.connected}
      reason={exec.status?.reason}
      saving={history.saving}
      onSaveDraft={() => void handleSave()}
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
        <VisualHistoryView
          pageLabel="海报复刻"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="rv-error">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；可在历史页保存为版本或重试读取。' : history.error}
                </p>
              ) : null}
              <ReferenceListEditor
                title="参考海报"
                hint="上传参考图或填写参考海报说明"
                entries={state.references}
                materials={context?.materials}
                onChange={(references) => update((p) => ({ ...p, references }))}
              />
              {errors.references ? <p className="rv-error">{visualErrorText(errors.references)}</p> : null}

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

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <textarea
                    className="rv-textarea"
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}

              {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={running || !studioReady}
                  title={
                    !studioReady
                      ? (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')
                      : running
                        ? '任务执行中，可先取消'
                        : undefined
                  }
                  onClick={() => void handleGenerate()}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{running ? '执行中…' : !studioReady ? 'AI 执行未就绪' : '生成文字方案'}</span>
                </button>
                {running ? (
                  <button type="button" className="rv-btn" onClick={exec.cancel}>取消执行</button>
                ) : null}
                {actions?.bringToConversation ? (
                  <button
                    type="button"
                    className="rv-btn"
                    disabled={running || handoffState === 'sending'}
                    onClick={() => void handleHandoff()}
                  >
                    {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                  </button>
                ) : null}
              </div>
              {!studioReady ? (
                <p className="rv-notice">{context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'}</p>
              ) : null}
              {handoffState !== 'idle' ? (
                <p
                  className="rv-notice"
                  role={handoffState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {handoffState === 'sending'
                    ? '正在打开官方 AI 对话并带入需求草稿…'
                    : handoffState === 'done'
                      ? '已把需求草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                      : '未能带入 AI 对话，已填写的需求与草稿仍保留，可稍后重试。'}
                </p>
              ) : null}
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
            pageId="poster-remake"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={stale}
            summaryPills={summaryPills}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void handleRewrite(field)}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualShell>
  )
}

/* -------------------------------------------------------------------------- */
/* 4. 电商详情页 (detail-page)                                                  */
/* -------------------------------------------------------------------------- */
function LegacyDetailPageStudio({ context, actions }: StudioPageProps) {
  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('detail-page', () => setView('history'))
  const [notice, setNotice] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const draft = useVisualDraftState<DetailDraft>(
    'detail-page',
    context,
    createDefaultDetailState,
    normalizeDetailDraft,
    describeDetail,
  )
  const { data: state, update, history } = draft
  const formFingerprint = JSON.stringify(state)
  const exec = useVisualExecution('detail-page', formFingerprint, context)
  const errors = validateDetail(state, context)
  const historyActions = useVisualHistoryActions({
    label: '电商详情页',
    context,
    actions,
    draft,
    normalize: normalizeDetailDraft,
    describe: describeDetail,
    referenceText: (data) => detailReferenceText(data),
    setView,
  })
  const summaryPills = useMemo(() => [
    visualOptionLabel(DETAIL_STRUCTURES, state.structureId),
    visualOptionLabel(DETAIL_TONE_OPTIONS, state.params.tone),
    `${state.screens.length} 屏`,
  ], [state.structureId, state.params.tone, state.screens.length])
  const studioReady = context?.execution?.status().state === 'ready'
  const running = exec.busy
  const stale = exec.result.phase === 'done'
    && Boolean(exec.result.formFingerprint)
    && exec.result.formFingerprint !== formFingerprint

  const handleSave = () => saveVisualVersion(draft, context, actions, setNotice)

  const handleGenerate = async (): Promise<void> => {
    if (running) return
    if (!studioReady) {
      const reason = context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'
      notify(actions, reason, 'warning')
      return
    }
    const firstError = visualErrorText(Object.values(errors)[0])
    if (firstError) {
      setNotice(firstError)
      notify(actions, firstError, 'warning')
      return
    }
    const meta = describeDetail(state, context)
    const input = buildVisualExecutionInput('detail-page', meta, context)
    const finished = await exec.run(input, { existingScreens: state.screens.length })
    if (finished && finished.phase !== 'done') {
      setNotice(finished.message)
      notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
    } else if (finished?.phase === 'done') {
      notify(actions, '官方会话已完成，返回了可编辑的文字方案；请确认后采用到创作。', 'info')
    }
  }

  const handleAdopt = () => adoptVisualResult(
    draft,
    actions,
    setNotice,
    exec.result,
    applyDetailCandidates,
    exec.markAdopted,
  )

  const handleRewrite = async (target: VisualCandidateField): Promise<void> => {
    if (exec.busy) return
    if (exec.result.phase !== 'done') {
      notify(actions, '只有已完成的结果才能局部改写。', 'warning')
      return
    }
    const current = exec.result.candidates.find((field) => field.key === target.key) ?? target
    const meta = describeDetail(state, context)
    const input = buildVisualRewriteInput('detail-page', meta, context, current, current.value)
    const finished = await exec.runRewrite(input, current)
    if (!finished) return
    setNotice(finished.message)
    notify(actions, finished.message, finished.phase === 'error' ? 'error' : 'info')
  }

  const handleHandoff = async (): Promise<void> => {
    if (!actions?.bringToConversation || handoffState === 'sending') return
    setHandoffState('sending')
    try {
      const meta = describeDetail(state, context)
      const scopeKey = `${context?.spaceId ?? ''}::${context?.projectId ?? ''}`
      const handoff = buildVisualStudioHandoff('detail-page', meta, context, scopeKey, history.revision || 1)
      const result = await actions.bringToConversation(handoff)
      if (result === false) {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
        return
      }
      setHandoffState('done')
      notify(actions, '已将需求草稿带到官方 AI 对话，请在官方对话中确认发送。', 'success')
    } catch {
      setHandoffState('error')
      notify(actions, '未能带入 AI 对话，请稍后重试；已填写的需求与草稿仍保留。', 'error')
    }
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
      saving={history.saving}
      onSaveDraft={() => void handleSave()}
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
        <VisualHistoryView
          pageLabel="电商详情页"
          draft={draft}
          historyActions={historyActions}
          onSaveCurrent={() => void handleSave()}
        />
      ) : (
        <div
          className="rv-split"
          onCompositionStart={() => draft.setComposing(true)}
          onCompositionEnd={() => draft.setComposing(false)}
        >
          <div className="rv-pane rv-pane--left">
            <div className="rv-card">
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="rv-error">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；可在历史页保存为版本或重试读取。' : history.error}
                </p>
              ) : null}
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
                {errors.product ? <p className="rv-error">{visualErrorText(errors.product)}</p> : null}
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

              {state.aiPlan?.trim() ? (
                <div className="rv-field">
                  <div className="rv-label">
                    <span>文字方案（仅文字，不是图片成品）</span>
                    <span className="rv-count">{(state.aiPlan ?? '').length}/{MAX_PLAN}</span>
                  </div>
                  <textarea
                    className="rv-textarea"
                    rows={3}
                    value={state.aiPlan ?? ''}
                    maxLength={MAX_PLAN}
                    placeholder="采用的 AI 文字方案会保存在这里，可继续编辑"
                    onChange={(e) => update((p) => ({ ...p, aiPlan: e.currentTarget.value }))}
                  />
                </div>
              ) : null}

              {notice ? <p className="rv-notice" role="status" aria-live="polite">{notice}</p> : null}

              <div className="rv-actions">
                <button
                  type="button"
                  className="rv-primaryBtn"
                  disabled={running || !studioReady}
                  title={
                    !studioReady
                      ? (context?.execution?.status().reason || '当前宿主未提供 AI 执行入口')
                      : running
                        ? '任务执行中，可先取消'
                        : undefined
                  }
                  onClick={() => void handleGenerate()}
                >
                  <Sparkles size={14} aria-hidden="true" />
                  <span>{running ? '执行中…' : !studioReady ? 'AI 执行未就绪' : '生成文字方案'}</span>
                </button>
                {running ? (
                  <button type="button" className="rv-btn" onClick={exec.cancel}>取消执行</button>
                ) : null}
                {actions?.bringToConversation ? (
                  <button
                    type="button"
                    className="rv-btn"
                    disabled={running || handoffState === 'sending'}
                    onClick={() => void handleHandoff()}
                  >
                    {handoffState === 'sending' ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                  </button>
                ) : null}
              </div>
              {!studioReady ? (
                <p className="rv-notice">{context?.execution?.status().reason || '当前宿主未提供 AI 执行入口，可先手写或仅带到 AI 对话。'}</p>
              ) : null}
              {handoffState !== 'idle' ? (
                <p
                  className="rv-notice"
                  role={handoffState === 'error' ? 'alert' : 'status'}
                  aria-live="polite"
                >
                  {handoffState === 'sending'
                    ? '正在打开官方 AI 对话并带入需求草稿…'
                    : handoffState === 'done'
                      ? '已把需求草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                      : '未能带入 AI 对话，已填写的需求与草稿仍保留，可稍后重试。'}
                </p>
              ) : null}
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
            pageId="detail-page"
            result={exec.result}
            rewrite={exec.rewrite}
            stale={stale}
            summaryPills={summaryPills}
            onCopy={(text) => void copyText(text).then((ok) => setNotice(ok ? '已复制到剪贴板' : '复制失败'))}
            onSaveDraft={() => void handleSave()}
            onAdopt={() => void handleAdopt()}
            onCandidateChange={exec.setCandidate}
            onRewrite={(field) => void handleRewrite(field)}
            onCancel={exec.cancel}
            saving={history.saving}
          />
        </div>
      )}
    </VisualShell>
  )
}

/* -------------------------------------------------------------------------- */
/* Two-pane entries (default) for the three visual pages.                      */
/* The legacy text-plan workbenches above stay behind the explicit legacy link. */
/* -------------------------------------------------------------------------- */

export function RestoredProductImagesStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="product-images"
      title="产品细节图"
      context={context}
      actions={actions}
      legacy={<LegacyProductImagesStudio context={context} actions={actions} />}
    />
  )
}

export function RestoredPosterRemakeStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="poster-remake"
      title="海报复刻"
      context={context}
      actions={actions}
      legacy={<LegacyPosterRemakeStudio context={context} actions={actions} />}
    />
  )
}

export function RestoredDetailPageStudio({ context, actions }: StudioPageProps) {
  return (
    <VisualStudioEntry
      pageId="detail-page"
      title="电商详情页"
      context={context}
      actions={actions}
      legacy={<LegacyDetailPageStudio context={context} actions={actions} />}
    />
  )
}
