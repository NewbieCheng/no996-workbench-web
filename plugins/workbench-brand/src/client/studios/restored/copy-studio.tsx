/**
 * Streamlined 爆款文案 (copy) sharing the RestoredHeader single-row topbar.
 * Inputs stay in the current page draft, and the primary action executes
 * directly through the host-provided `context.execution` adapter. Only a
 * verified `completed` outcome may fill the editable output. Draft autosave and
 * explicit versions use the injected business storage; there is no browser
 * storage or chat UI here.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import {
  acquireSharedStyle,
  Button,
  Input,
  Select,
  TextArea,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { submitStudioAction } from '../studio-action.ts'
import restoredCss from './shared/restored.css'
import copyCss from './copy/copy-workspace.css'
import {
  RestoredBody,
  RestoredColumnDivider,
  RestoredHeader,
  RestoredRoot,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import type {
  StudioExecutionInput,
  StudioFormState,
  StudioPageProps,
} from '../types.ts'
import {
  GOAL_OPTIONS,
  PLATFORM_OPTIONS,
  STYLE_OPTIONS,
  completedCopyOf,
  copySummaryOf,
  copyTitleOf,
  goalLabelOf,
  normalizeCopyDraft,
  platformLabelOf,
  resolveGoal,
  resolvePlatform,
  resolveStyle,
  scopeKeyOf,
  styleLabelOf,
  validRefId,
  type CopyDraft,
} from './copy/model.ts'
import { CopyTargetOutputPane } from './copy/components/CopyTargetOutputPane.tsx'
import { handoffCopyTarget } from './copy/target-handoff.ts'

type CopyRunState = 'idle' | 'running' | 'pending' | 'done' | 'error' | 'cancelled'

export function RestoredCopyStudio(props: StudioPageProps) {
  const scopeKey = scopeKeyOf(props.context)
  return <CopySession key={scopeKey} {...props} />
}

function CopySession({ context, actions, injectStyle = true }: StudioPageProps) {
  const titleId = useId()
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('copy-studio', injectStyle ? `${restoredCss}\n${copyCss}` : '')

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const prefillParams = prefill?.params ?? {}

  const [view, setView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('copy', () => setView('history'))
  const [platform, setPlatform] = useState(() => resolvePlatform(prefill?.platform ?? prefillParams.platform))
  const [style, setStyle] = useState(() => resolveStyle(prefillParams.style))
  const [goal, setGoal] = useState(() => resolveGoal(prefill?.goal ?? prefillParams.goal))
  const [topic, setTopic] = useState(() =>
    typeof prefill?.topic === 'string'
      ? prefill.topic
      : typeof prefillParams.topic === 'string'
        ? prefillParams.topic
        : '',
  )
  const [sellingPoints, setSellingPoints] = useState(() =>
    typeof prefillParams.sellingPoints === 'string'
      ? prefillParams.sellingPoints
      : typeof prefill?.productText === 'string'
        ? prefill.productText
        : '',
  )
  const [audience, setAudience] = useState(() =>
    typeof prefillParams.audience === 'string'
      ? prefillParams.audience
      : typeof prefill?.personaText === 'string'
        ? prefill.personaText
        : '',
  )
  const [extra, setExtra] = useState(() =>
    typeof prefillParams.extra === 'string'
      ? prefillParams.extra
      : typeof prefillParams.constraints === 'string'
        ? prefillParams.constraints
        : '',
  )
  const [productRefId, setProductRefId] = useState(() =>
    validRefId(products, prefill?.productRefId ?? prefillParams.productRefId) ||
    validRefId(products, context?.defaultProductId ?? undefined),
  )
  const [personaRefId, setPersonaRefId] = useState(() =>
    validRefId(personas, prefill?.personaRefId ?? prefillParams.personaRefId) ||
    validRefId(personas, context?.defaultPersonaId ?? undefined),
  )
  const [output, setOutput] = useState('')
  const [notice, setNotice] = useState('')
  const [runState, setRunState] = useState<CopyRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)
  const [composing, setComposing] = useState(false)

  const history = useStudioHistory<CopyDraft>(context, 'copy')
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: CopyDraft; source?: StudioHistoryEntry<CopyDraft>['source'] } | null>(null)
  historyRef.current = history
  /** One native-draft handoff at a time, shared by whole-draft and located paths. */
  const handoffBusyRef = useRef(false)
  const outputRef = useRef(output)
  outputRef.current = output
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const adapterStatus = context?.execution?.status() ?? null
  const connected = adapterStatus?.state === 'ready'
  const adapterReason = !context?.execution
    ? '当前宿主未提供 AI 执行入口，可先手写文案或仅把草稿带到 AI 对话。'
    : adapterStatus?.reason || '当前空间尚未配置可用模型。'

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productRefId) ?? null,
    [products, productRefId],
  )
  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === personaRefId) ?? null,
    [personas, personaRefId],
  )
  const platformLabel = platformLabelOf(platform)
  const styleLabel = styleLabelOf(style)
  const goalLabel = goalLabelOf(goal)

  const productOptions = [
    { value: '', label: '不引用产品' },
    ...products.map((product) => ({
      value: product.id,
      label: `${product.label}${product.version ? `（${product.version}）` : ''}`,
    })),
  ]
  const personaOptions = [
    { value: '', label: '不引用人设' },
    ...personas.map((persona) => ({
      value: persona.id,
      label: `${persona.label}${persona.version ? `（${persona.version}）` : ''}`,
    })),
  ]

  const promptPreview = useMemo(() => {
    return [
      `平台/场景：${platformLabel}`,
      `表达风格：${styleLabel}`,
      `写作目标：${goalLabel}`,
      selectedProduct ? `关联产品：${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}` : '',
      selectedPersona ? `关联人设：${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}` : '',
      topic.trim() ? `主题/产品：${topic.trim()}` : '',
      sellingPoints.trim() ? `核心卖点：${sellingPoints.trim()}` : '',
      audience.trim() ? `目标人群：${audience.trim()}` : '',
      extra.trim() ? `补充要求：${extra.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  }, [platformLabel, styleLabel, goalLabel, selectedProduct, selectedPersona, topic, sellingPoints, audience, extra])

  const snapshot = useMemo<CopyDraft>(
    () => ({
      topic,
      sellingPoints,
      audience,
      extra,
      platform,
      style,
      productRefId,
      personaRefId,
      goal,
      output,
    }),
    [topic, sellingPoints, audience, extra, platform, style, productRefId, personaRefId, goal, output],
  )
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const initialSnapshotJsonRef = useRef(snapshotJson)
  const snapshotRef = useRef(snapshot)
  snapshotRef.current = snapshot

  const sanitizeCopyDraft = useCallback(
    (raw: unknown): CopyDraft => {
      const next = normalizeCopyDraft(raw)
      return {
        ...next,
        productRefId: validRefId(products, next.productRefId),
        personaRefId: validRefId(personas, next.personaRefId),
      }
    },
    [products, personas],
  )

  const applyDraft = useCallback(
    (raw: unknown): CopyDraft => {
      const next = sanitizeCopyDraft(raw)
      setTopic(next.topic)
      setSellingPoints(next.sellingPoints)
      setAudience(next.audience)
      setExtra(next.extra)
      setPlatform(next.platform)
      setStyle(next.style)
      setGoal(next.goal)
      setProductRefId(next.productRefId)
      setPersonaRefId(next.personaRefId)
      setOutput(next.output)
      setRunState('idle')
      setRunMessage('')
      setHandoffState('idle')
      lastSavedJsonRef.current = JSON.stringify(next)
      return next
    },
    [sanitizeCopyDraft],
  )

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      // The user edited before storage finished loading. Keep the local edit
      // visible and let the conflict rules govern the next write.
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(
    async (
      json: string,
      data: CopyDraft,
      source?: StudioHistoryEntry<CopyDraft>['source'],
    ): Promise<boolean> => {
      if (savePendingRef.current) {
        queuedSnapshotRef.current = { json, data, source }
        return false
      }
      savePendingRef.current = true
      try {
        let currentJson = json
        let currentData = data
        let currentSource = source
        let allOk = true
        for (;;) {
          const controller = historyRef.current
          if (controller.status !== 'ready' || controller.conflict) {
            allOk = false
            break
          }
          const ok = await controller.saveDraft(
            'copy:current',
            copyTitleOf(currentData),
            currentData,
            copySummaryOf(currentData),
            currentSource,
          )
          if (ok) lastSavedJsonRef.current = currentJson
          else allOk = false
          const queued = queuedSnapshotRef.current
          queuedSnapshotRef.current = null
          if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
          currentJson = queued.json
          currentData = queued.data
          currentSource = queued.source
        }
        return allOk
      } finally {
        savePendingRef.current = false
      }
    },
    [],
  )

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      if (snapshotJson === lastSavedJsonRef.current) return
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const saveCurrentVersion = useCallback(async (): Promise<boolean> => {
    const saved = await historyRef.current.save(
      copyTitleOf(snapshot),
      snapshot,
      copySummaryOf(snapshot),
      { kind: 'manual' },
    )
    const message = saved
      ? '已保存到当前空间历史'
      : '保存失败，当前内容仍保留，请稍后重试。'
    setNotice(message)
    notify(
      actions,
      saved ? '已保存到当前空间的业务存储。' : '保存失败，当前内容仍保留，请稍后重试。',
      saved ? 'ok' : 'error',
    )
    return Boolean(saved)
  }, [snapshot, actions])

  const restoreEntry = (entry: StudioHistoryEntry<CopyDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setView('work')
    setNotice(`已恢复「${entry.title}」为当前页面副本`)
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<CopyDraft>): Promise<void> => {
    const adopted = applyDraft(entry.data)
    const ok = await historyRef.current.save(
      copyTitleOf(adopted),
      adopted,
      `${copySummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setView('work')
    setNotice(ok ? `已采用「${entry.title}」为新版` : '采用版本保存失败，当前页面仍保留恢复内容。')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<CopyDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '爆款文案 · 历史原会话')
    notify(
      actions,
      opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。',
      opened ? 'info' : 'error',
    )
  }

  const handleReference = async (entry: StudioHistoryEntry<CopyDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const old = normalizeCopyDraft(entry.data)
    if (!old.output.trim()) {
      notify(actions, '这条历史记录没有可引用的文案结果。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, old.output.trim())
    notify(
      actions,
      result === 'referenced'
        ? '已将所选文案放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选文案，请在官方输入框粘贴后由你发送。'
          : '未能引用所选文案，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleHandoff = async (): Promise<void> => {
    if (
      !actions?.bringToConversation
      || handoffBusyRef.current
      || handoffState === 'sending'
      || runStateRef.current === 'running'
    ) return
    handoffBusyRef.current = true
    setHandoffState('sending')
    try {
      const ok = await handoffDraft(actions, {
        pageId: 'copy',
        methodId: 'copy',
        title: `爆款文案 · ${topic.trim() || platformLabel}`,
        draftText: promptPreview,
        context,
        mode: 'generate',
      })
      if (!mountedRef.current) return
      setHandoffState(ok ? 'done' : 'error')
      notify(
        actions,
        ok
          ? '已将草稿带到官方 AI 对话，请在官方输入框中确认发送。'
          : '带入 AI 对话失败，本地草稿已保留，可稍后重试。',
        ok ? 'ok' : 'error',
      )
    } finally {
      handoffBusyRef.current = false
    }
  }

  const handleCopyTarget = async (
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = runStateRef.current === 'running'
    if (handoffBusyRef.current || runningNow || handoffState === 'sending') {
      return { ok: false, message: '已有一份文案草稿或修改说明正在带入，请稍候再试；当前文案保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffCopyTarget(
        {
          actions,
          context,
          title: `爆款文案 · ${topic.trim() || platformLabel}`,
          running: runningNow,
          getOutput: () => outputRef.current,
        },
        platformLabel,
        styleLabel,
        excerpt,
        mode,
      )
    } catch {
      return { ok: false, message: '未能把文案修改说明带到原生对话；当前文案和历史保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleGenerate = async (): Promise<void> => {
    const adapter = context?.execution
    if (!adapter) {
      setNotice('当前宿主未提供 AI 执行入口，可先手写文案或仅把草稿带到 AI 对话。')
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写文案或仅把草稿带到 AI 对话。', 'warning')
      return
    }
    if (runState === 'running') return
    if (!topic.trim()) {
      setNotice('请先填写文案主题或产品名称')
      notify(actions, '请先填写文案主题或产品名称。', 'warning')
      return
    }
    const currentStatus = adapter.status()
    if (currentStatus.state !== 'ready') {
      const reason = currentStatus.reason || '当前空间尚未配置可用模型。'
      setRunState('error')
      setRunMessage(reason)
      notify(actions, reason, 'warning')
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在创建官方会话并生成文案…')
    setNotice('')

    const form: StudioFormState = {
      topic: topic.trim(),
      productRefId: selectedProduct?.id ?? '',
      productText: selectedProduct
        ? `${selectedProduct.label}${selectedProduct.version ? `（${selectedProduct.version}）` : ''}`
        : sellingPoints.trim(),
      personaRefId: selectedPersona?.id ?? '',
      personaText: selectedPersona
        ? `${selectedPersona.label}${selectedPersona.version ? `（${selectedPersona.version}）` : ''}`
        : audience.trim(),
      goal,
      platform: platformLabel,
      params: {
        style,
        styleLabel,
        goalLabel,
        sellingPoints: sellingPoints.trim(),
        audience: audience.trim(),
        extra: extra.trim(),
      },
    }
    const input: StudioExecutionInput = {
      pageId: 'copy',
      actionId: 'copy:generate',
      methodId: 'copy',
      mode: 'generate',
      form,
      product: selectedProduct ?? null,
      persona: selectedPersona ?? null,
      goal,
      goalLabel,
      platform: platformLabel,
      params: form.params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }

    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        return
      }
      const status = typeof outcome?.status === 'string' ? outcome.status : ''
      if (status === 'completed') {
        const generated = completedCopyOf(outcome)
        if (!generated) {
          setRunState('error')
          setRunMessage('官方会话已完成，但没有可回填的有效文案；现有内容未改变。')
          notify(actions, '没有可回填的有效文案，现有内容未改变。', 'error')
          return
        }
        if (JSON.stringify(snapshotRef.current)!==snapshotJson || (output.trim() && !window.confirm(`采用候选文案替换当前内容？\n${generated}`))) {
          setRunState('done')
          setRunMessage('保留当前草稿，可在本次官方会话查看候选。')
          return
        }
        const nextData: CopyDraft = { ...snapshotRef.current, output: generated }
        setOutput(generated)
        const source: StudioHistoryEntry<CopyDraft>['source'] = {
          kind: 'ai',
          ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
          ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
          ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
          ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
        }
        const draftOk = await historyRef.current.saveDraft(
          'copy:current',
          copyTitleOf(nextData),
          nextData,
          copySummaryOf(nextData),
          source,
        )
        if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextData)
        const saved = await historyRef.current.save(
          copyTitleOf(nextData),
          nextData,
          `${copySummaryOf(nextData)} · 官方 AI 生成`,
          source,
        )
        const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
        setRunState(saved ? 'done' : 'error')
        setRunMessage(`已回填官方生成文案。${savedNote}`)
        notify(actions, `已回填官方生成文案。${savedNote}`, saved ? 'ok' : 'error')
        return
      }
      if (status === 'failed' || status === 'rejected') {
        const message = outcome.error || outcome.message || '官方执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
        return
      }
      if (status === 'cancelled') {
        const message = outcome.error || outcome.message || '已取消本次执行，输入与现有草稿保留。'
        setRunState('cancelled')
        setRunMessage(message)
        notify(actions, message, 'info')
        return
      }
      const pendingMessage =
        outcome.message ||
        outcome.error ||
        (status === 'accepted'
          ? '任务已受理，等待官方会话处理；当前尚未回填结果。'
          : status === 'input-required'
            ? '官方会话需要你的确认或补充，请展开右侧栏处理；当前尚未回填结果。'
            : '官方执行尚未完成回填，请查看右侧会话；当前尚未回填结果。')
      setRunState('pending')
      setRunMessage(pendingMessage)
      notify(actions, pendingMessage, 'info')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  const running = runState === 'running'
  const trimmedOutput = output.trim()
  const heroState = running
    ? { key: 'running', label: '正在生成' }
    : runState === 'pending'
      ? { key: 'pending', label: '等待会话回填' }
      : runState === 'error'
        ? { key: 'error', label: '上次执行未完成' }
        : runState === 'cancelled'
          ? { key: 'cancelled', label: '本次已取消 · 草稿保留' }
          : runState === 'done'
            ? { key: 'done', label: trimmedOutput ? '已成稿 · 待校对' : '执行完成' }
            : trimmedOutput
              ? { key: 'draft', label: connected ? '草稿已就位 · AI 就绪' : '草稿已就位 · AI 未连接' }
              : { key: connected ? 'ready' : 'offline', label: connected ? 'AI 就绪 · 等待落笔' : '未连接 AI · 可先写简报' }
  const versionSummary = history.status === 'loading'
    ? '正在读取版本'
    : history.entries.length > 0
      ? `${history.entries.length} 个历史版本`
      : '尚无历史版本'

  return (
    <RestoredRoot pageId="copy" labelledBy={titleId}>
      <RestoredHeader
        title="爆款文案"
        titleId={titleId}
        aiStatus={connected ? 'ready' : 'unavailable'}
        aiStatusTitle={connected ? '已连接 AI 执行' : (adapterReason || '未连接 AI 执行')}
        leading={
          <StudioViewSwitch view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="爆款文案视图" />
        }
        compact={<StudioViewCompactSelect view={view} onChange={setView} historyCount={history.entries.length} ariaLabel="爆款文案视图" />}
        actions={
          <Button variant="secondary" disabled={history.saving} onClick={() => void saveCurrentVersion()}>
            {history.saving ? '正在保存…' : '保存版本'}
          </Button>
        }
        onBack={actions?.onBack}
      />
      <RestoredBody defaultWidth={1320}>
        <div className={`cp-workspace${view === 'history' ? ' is-history' : ''}`} data-copy-workspace="">
          {view === 'history' ? (
            <StudioHistoryView
              pageLabel="爆款文案"
              entries={history.entries}
              status={history.status}
              error={history.error}
              saving={history.saving}
              conflict={history.conflict}
              onSaveCurrent={() => void saveCurrentVersion()}
              onRetry={() => void history.reload()}
              onRestore={restoreEntry}
              onAdopt={(entry) => void adoptEntry(entry)}
              onContinue={handleContinue}
              onReference={(entry) => void handleReference(entry)}
              onDelete={(id) => void handleDeleteEntry(id)}
              onClear={() => void handleClearHistory()}
            />
          ) : (
            <>
              <header className="cp-hero" data-copy-hero="">
                <div className="cp-heroCopy">
                  <p className="cp-kicker">
                    <span className="cp-kickerBar" aria-hidden="true" />
                    <span>COPY DESK · 爆款文案工作台</span>
                  </p>
                  <h2 className="cp-heroTitle">
                    把卖点，写成让人<span className="cp-heroAccent">读完</span>的那一段。
                  </h2>
                  <p className="cp-heroLead">
                    左边把平台、受众与卖点讲清楚，右边就是你的成稿桌面。AI 生成的文案回到稿纸上，可以直接校对、复制；选中一句再点「指哪改」，只改那一处。
                  </p>
                </div>
                <dl className="cp-heroMeta" aria-label="当前创作概览">
                  <div className="cp-heroMetaItem">
                    <dt>当前状态</dt>
                    <dd>
                      <span className={`cp-heroStatus is-${heroState.key}`} data-copy-hero-state={heroState.key}>
                        <span className="cp-heroStatusDot" aria-hidden="true" />
                        {heroState.label}
                      </span>
                    </dd>
                  </div>
                  <div className="cp-heroMetaItem">
                    <dt>写作目标</dt>
                    <dd>{goalLabel}</dd>
                  </div>
                  <div className="cp-heroMetaItem">
                    <dt>历史版本</dt>
                    <dd>{versionSummary}</dd>
                  </div>
                  <div className="cp-heroMetaItem">
                    <dt>当前稿</dt>
                    <dd>{trimmedOutput ? `${trimmedOutput.length} 字` : '尚未成稿'}</dd>
                  </div>
                </dl>
              </header>

              <div className="cp-desk" data-copy-desk="">
                <aside
                  className="cp-brief"
                  aria-label="简报与需求"
                  onCompositionStart={() => setComposing(true)}
                  onCompositionEnd={() => setComposing(false)}
                >
                  <div className="cp-briefHead">
                    <span className="cp-sectionNo" aria-hidden="true">01</span>
                    <div className="cp-sectionBody">
                      <p className="cp-eyebrow">THE BRIEF</p>
                      <h2 className="cp-sectionTitle">简报与需求</h2>
                      <p className="cp-sectionLead">
                        先选平台与调性，再交代给谁看、要让他做什么。卖点越具体，成稿越准。
                      </p>
                    </div>
                  </div>
                  <div className="cp-briefBody">
                    <div className="cp-fields">
                      <div className="cp-fieldRow">
                        <div className="cp-field">
                          <label className="cp-label" htmlFor={`${titleId}-platform`}><span>发布平台</span></label>
                          <Select
                            id={`${titleId}-platform`}
                            variant="field"
                            ariaLabel="平台"
                            value={platform}
                            options={[...PLATFORM_OPTIONS]}
                            onChange={setPlatform}
                          />
                        </div>
                        <div className="cp-field">
                          <label className="cp-label" htmlFor={`${titleId}-style`}><span>表达风格</span></label>
                          <Select
                            id={`${titleId}-style`}
                            variant="field"
                            ariaLabel="风格"
                            value={style}
                            options={[...STYLE_OPTIONS]}
                            onChange={setStyle}
                          />
                        </div>
                      </div>
                      <div className="cp-field">
                        <label className="cp-label" htmlFor={`${titleId}-topic`}>
                          <span>主题 / 产品名称<span className="cp-labelReq">*</span></span>
                          <span className="cp-labelHint">必填</span>
                        </label>
                        <Input
                          id={`${titleId}-topic`}
                          type="text"
                          value={topic}
                          onChange={(e) => {
                            setTopic(e.currentTarget.value)
                            setHandoffState('idle')
                          }}
                          placeholder="例如：秋冬哑光陶瓷保温杯，主打早八通勤"
                        />
                      </div>
                      <div className="cp-field">
                        <label className="cp-label" htmlFor={`${titleId}-selling`}>
                          <span>核心卖点</span>
                          <span className="cp-labelHint">2–4 个客观卖点</span>
                        </label>
                        <TextArea
                          id={`${titleId}-selling`}
                          value={sellingPoints}
                          onChange={(e) => {
                            setSellingPoints(e.currentTarget.value)
                            setHandoffState('idle')
                          }}
                          placeholder="列出 2-4 个客观卖点，例如：陶瓷内胆不串味、12小时保温、仅重 230g"
                        />
                      </div>
                      <div className="cp-fieldRow">
                        <div className="cp-field">
                          <label className="cp-label" htmlFor={`${titleId}-audience`}><span>目标人群</span></label>
                          <Input
                            id={`${titleId}-audience`}
                            type="text"
                            value={audience}
                            onChange={(e) => {
                              setAudience(e.currentTarget.value)
                              setHandoffState('idle')
                            }}
                            placeholder="例如：上班族 / 咖啡爱好者"
                          />
                        </div>
                        <div className="cp-field">
                          <label className="cp-label" htmlFor={`${titleId}-extra`}><span>补充要求</span></label>
                          <Input
                            id={`${titleId}-extra`}
                            type="text"
                            value={extra}
                            onChange={(e) => {
                              setExtra(e.currentTarget.value)
                              setHandoffState('idle')
                            }}
                            placeholder="例如：300字内，带互动结尾"
                          />
                        </div>
                      </div>
                      <div className="cp-fieldRow">
                        <div className="cp-field">
                          <label className="cp-label" htmlFor={`${titleId}-product`}><span>关联产品</span></label>
                          <Select
                            id={`${titleId}-product`}
                            variant="field"
                            ariaLabel="关联产品"
                            value={productRefId}
                            options={productOptions}
                            onChange={(value) => {
                              setProductRefId(value)
                              setHandoffState('idle')
                            }}
                          />
                        </div>
                        <div className="cp-field">
                          <label className="cp-label" htmlFor={`${titleId}-persona`}><span>关联人设</span></label>
                          <Select
                            id={`${titleId}-persona`}
                            variant="field"
                            ariaLabel="关联人设"
                            value={personaRefId}
                            options={personaOptions}
                            onChange={(value) => {
                              setPersonaRefId(value)
                              setHandoffState('idle')
                            }}
                          />
                        </div>
                      </div>
                      <div className="cp-field">
                        <label className="cp-label" htmlFor={`${titleId}-goal`}><span>写作目标</span></label>
                        <Select
                          id={`${titleId}-goal`}
                          variant="field"
                          ariaLabel="写作目标"
                          value={goal}
                          options={[...GOAL_OPTIONS]}
                          onChange={(value) => {
                            setGoal(value)
                            setHandoffState('idle')
                          }}
                        />
                      </div>
                    </div>
                    {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                      <div className="cp-notices">
                        <p className="cp-note cp-note--alert" role="alert">
                          草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                        </p>
                      </div>
                    ) : null}
                    {!connected || notice || handoffState !== 'idle' ? (
                      <div className="cp-notices">
                        {!connected ? (
                          <p className="cp-note" role="note" data-copy-adapter-reason="">
                            {adapterReason}
                          </p>
                        ) : null}
                        {notice ? <p className="cp-note" role="status" aria-live="polite">{notice}</p> : null}
                        {handoffState !== 'idle' ? (
                          <p className="cp-note" role="status" aria-live="polite">
                            {handoffState === 'sending'
                              ? '正在打开官方 AI 对话并带入草稿…'
                              : handoffState === 'done'
                                ? '已把草稿带到官方 AI 对话；是否发送由你在官方输入框中确认。'
                                : '未能带入 AI 对话，本地草稿已保留，可稍后重试。'}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="cp-actions">
                      <div className="cp-primarySlot">
                        <Button
                          variant="primary"
                          disabled={!connected || running}
                          aria-busy={running || undefined}
                          title={connected ? '通过当前空间的官方 AI 会话生成文案' : adapterReason}
                          onClick={() => void handleGenerate()}
                        >
                          <Sparkles size={14} aria-hidden="true" />
                          <span>{running ? '生成中…' : '立即生成'}</span>
                        </Button>
                      </div>
                      {running || actions?.bringToConversation ? (
                        <div className="cp-secondaryActions">
                          {running ? (
                            <Button type="button" variant="secondary" onClick={() => abortRef.current?.abort()}>
                              取消执行
                            </Button>
                          ) : null}
                          {actions?.bringToConversation ? (
                            <Button
                              variant="secondary"
                              disabled={!promptPreview.trim() || handoffState === 'sending' || running || targetHandoffBusy}
                              title="仅把当前草稿带入官方 AI 对话，不会自动发送"
                              onClick={() => void handleHandoff()}
                            >
                              {handoffState === 'sending' || targetHandoffBusy ? '正在带入…' : '仅带到 AI 对话'}
                            </Button>
                          ) : null}
                        </div>
                      ) : null}
                      <p className="cp-actionNote">
                        只有官方会话核验完成后，结果才会回填稿纸；取消或失败时，输入与现有稿件保持原样。也可以只把简报带到对话中，由你确认是否发送。
                      </p>
                    </div>
                  </div>
                </aside>
                <RestoredColumnDivider
                  label="拖动调整简报与稿纸的比例"
                  previewSelector=".cp-brief"
                  widthVariable="--cp-brief-width"
                  defaultRatio={0.35}
                  minWidth={300}
                  maxWidth={520}
                  minMainWidth={440}
                />
                <CopyTargetOutputPane
                  output={output}
                  running={running}
                  runState={runState}
                  runMessage={runMessage}
                  platformLabel={platformLabel}
                  styleLabel={styleLabel}
                  targetDisabled={targetHandoffBusy || handoffState === 'sending'}
                  onCopyNotice={setNotice}
                  onTarget={typeof actions?.bringToConversation === 'function' ? handleCopyTarget : undefined}
                />
              </div>
            </>
          )}
        </div>
      </RestoredBody>
    </RestoredRoot>
  )
}
