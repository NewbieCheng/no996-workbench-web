/**
 * 朋友圈快捷创作（直连官方 AI 文本执行 + 空间业务存储）。
 *
 * 发布计划按日期分组，时间只是建议文本，绝不自动调度或发送。
 * AI 结果（moments:day）只进入共享候选审阅区，采用后才写入本地草稿并可撤销；
 * 单条改写没有正式结构化动作（moments:rewrite 不存在），因此「指哪改」只走
 * 原生对话草稿交接，不自动发送。
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import restoredCss from './shared/restored.css'
import momentsCss from './moments.css'
import momentsUiCss from './shared/shared-controls.css'
import { submitStudioAction } from '../studio-action.ts'
import { copyTextToClipboard } from '../clipboard.ts'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  acquireSharedStyle,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
} from './shared/history.tsx'
import type { StudioExecutionInput, StudioPageProps, StudioReference } from '../types.ts'
import {
  IDEA_MAX_LENGTH,
  KIND_LABEL,
  MOMENTS_EXAMPLES,
  MOMENTS_TIPS,
  type MomentCandidate,
  type MomentPlanItem,
  type MomentVariant,
  type MomentsDraft,
  type MomentsRunState,
} from './moments/options.ts'
import {
  addPlanItem,
  buildMomentsDraftText,
  candidateKey,
  formatPlanDateLabel,
  isValidDateKey,
  movePlanItemWithinDay,
  momentsTitleOf,
  nextPlanItemId,
  removeCandidateById,
  removeScheduleById,
  removeSchedulesForSource,
  scopeKeyOf,
  suggestTimeHint,
  syncAdoptedPlanBody,
  toDateKey,
  updateCandidateBody,
  updatePlanItemBody,
  updatePlanItemDate,
  updatePlanItemTimeHint,
  validRefId,
  weekRange,
} from './moments/model.ts'
import { useMomentsPersistence } from './moments/useMomentsPersistence.ts'
import { MomentsBriefPanel } from './moments/components/MomentsBriefPanel.tsx'
import { MomentsCandidatePanel } from './moments/components/MomentsCandidatePanel.tsx'
import { MomentsPlanPanel } from './moments/components/MomentsPlanPanel.tsx'
import { handoffMomentsTargetCandidate } from './moments/target-handoff.ts'
import { handoffMomentsTargetSchedule } from './moments/schedule-target-handoff.ts'
import { StudioCandidateReview } from './shared/candidate/review.tsx'
import { useStudioUndo } from './shared/candidate/use-undo.ts'
import { studioWorkKey, studioWorkKeyString } from './shared/candidate/model.ts'
import {
  buildMomentCandidateReviewItems,
  createMomentCandidateActions,
} from './moments/candidate-controller.ts'
import { createMomentCandidate, type MomentAiCandidate } from './moments/candidate.ts'
import {
  parseMomentDayOutcome,
  runMomentDayBatch,
  type MomentDaySuccess,
} from './moments/generate.ts'
import { downloadMomentsPlanMarkdown } from './moments/export.ts'

interface MomentsUndoSnapshot {
  readonly candidates: readonly MomentCandidate[]
  readonly schedules: readonly MomentPlanItem[]
  readonly pending: readonly MomentAiCandidate[]
  readonly candidateRevisions: Readonly<Record<string, number>>
  readonly planRevisions: Readonly<Record<string, number>>
}

export function RestoredMomentsStudio(props: StudioPageProps) {
  const scopeKey = scopeKeyOf(props.context)
  return <MomentsSession key={scopeKey} {...props} />
}

function MomentsSession({ context, actions, injectStyle = true }: StudioPageProps) {
  useEffect(() => acquireSharedStyle(), [])
  useRestoredStyle('moments', injectStyle ? `${restoredCss}\n${momentsCss}\n${momentsUiCss}` : '')

  const products = context?.products ?? []
  const personas = context?.personas ?? []
  const prefill = context?.prefill
  const uid = useId()

  const [pageView, setPageView] = useState<'work' | 'history'>('work')
  useStudioDeliveryHistoryFocus('moments', () => setPageView('history'))

  const [idea, setIdea] = useState(() => (typeof prefill?.topic === 'string' ? prefill.topic.slice(0, IDEA_MAX_LENGTH) : ''))
  const [personaRefId, setPersonaRefId] = useState(
    () =>
      validRefId(personas, prefill?.personaRefId) ||
      validRefId(personas, context?.defaultPersonaId ?? undefined),
  )
  const [productRefId, setProductRefId] = useState(
    () =>
      validRefId(products, prefill?.productRefId) ||
      validRefId(products, context?.defaultProductId ?? undefined),
  )
  const [candidates, setCandidates] = useState<readonly MomentCandidate[]>([])
  const [schedules, setSchedules] = useState<readonly MomentPlanItem[]>([])
  const [pendingCandidates, setPendingCandidates] = useState<readonly MomentAiCandidate[]>([])
  const [failedKinds, setFailedKinds] = useState<readonly MomentVariant[]>([])
  const [tipIndex, setTipIndex] = useState(0)
  const [runState, setRunState] = useState<MomentsRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)
  const [composing, setComposing] = useState(false)

  const ideaInputRef = useRef<HTMLTextAreaElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  /** One native-draft handoff at a time, shared by whole-draft, candidates and plan items. */
  const handoffBusyRef = useRef(false)
  const candidatesRef = useRef(candidates)
  candidatesRef.current = candidates
  const schedulesRef = useRef(schedules)
  schedulesRef.current = schedules
  const pendingRef = useRef(pendingCandidates)
  pendingRef.current = pendingCandidates
  const candidateRevisionsRef = useRef<Map<string, number>>(new Map())
  const planRevisionsRef = useRef<Map<string, number>>(new Map())
  const seenCandidateIdsRef = useRef<Set<string>>(new Set())
  const draftSourceRef = useRef<StudioHistoryEntry<MomentsDraft>['source']>({ kind: 'manual' })
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const setCandidatesNow = (next: readonly MomentCandidate[]): void => {
    candidatesRef.current = next
    setCandidates(next)
  }
  const setSchedulesNow = (next: readonly MomentPlanItem[]): void => {
    schedulesRef.current = next
    setSchedules(next)
  }
  const setPendingNow = (next: readonly MomentAiCandidate[]): void => {
    pendingRef.current = next
    setPendingCandidates(next)
  }

  const undo = useStudioUndo<MomentsUndoSnapshot>()

  const rememberBefore = (label: string): void => {
    draftSourceRef.current = { kind: 'manual' }
    undo.push(label, {
      candidates: candidatesRef.current.map((item) => ({ ...item })),
      schedules: schedulesRef.current.map((item) => ({ ...item })),
      pending: pendingRef.current.map((item) => ({ ...item })),
      candidateRevisions: Object.fromEntries(candidateRevisionsRef.current),
      planRevisions: Object.fromEntries(planRevisionsRef.current),
    })
  }

  const restoreSnapshot = (snapshot: MomentsUndoSnapshot): void => {
    draftSourceRef.current = { kind: 'manual' }
    candidateRevisionsRef.current = new Map(Object.entries(snapshot.candidateRevisions))
    planRevisionsRef.current = new Map(Object.entries(snapshot.planRevisions))
    setCandidatesNow(snapshot.candidates.map((item) => ({ ...item })))
    setSchedulesNow(snapshot.schedules.map((item) => ({ ...item })))
    setPendingNow(snapshot.pending.map((item) => ({ ...item })))
    setHandoffState('idle')
  }

  const handleUndo = (): void => {
    const label = undo.undo(restoreSnapshot)
    if (!label) return
    notify(actions, `已撤销：${label}。当前草稿已恢复到操作前。`, 'info')
  }

  const selectedProduct = useMemo(
    () => products.find((product) => product.id === productRefId) ?? null,
    [productRefId, products],
  )
  const selectedPersona = useMemo(
    () => personas.find((persona) => persona.id === personaRefId) ?? null,
    [personaRefId, personas],
  )
  const productOptions = [
    { value: '', label: '不关联产品' },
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

  const studioReady = context?.execution?.status().state === 'ready'
  const executionReason = context?.execution?.status().reason ?? ''
  const running = runState === 'running'
  const canGenerate = Boolean(idea.trim()) && studioReady && !running

  /* ---------- 草稿持久化（空间业务存储，1 秒防抖自动保存） ---------- */

  const snapshot = useMemo<MomentsDraft>(
    () => ({ idea, personaRefId, productRefId, candidates, schedules }),
    [idea, personaRefId, productRefId, candidates, schedules],
  )
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])

  const getDraftSource = useCallback((): StudioHistoryEntry<MomentsDraft>['source'] => draftSourceRef.current, [])

  const persistence = useMomentsPersistence({
    context,
    actions,
    products,
    personas,
    snapshot,
    snapshotJson,
    composing,
    setters: { setIdea, setPersonaRefId, setProductRefId, setCandidates, setSchedules, setPageView },
    getDraftSource,
    onDraftApplied: () => {
      setPendingNow([])
      setFailedKinds([])
      candidateRevisionsRef.current.clear()
      planRevisionsRef.current.clear()
      undo.clear()
    },
  })
  const {
    history,
    saveCurrentVersion,
    restoreEntry,
    adoptEntry,
    handleContinue,
    handleReference,
    handleDeleteEntry,
    handleClearHistory,
  } = persistence

  /* ---------- 官方 AI 执行：一次点击，两次 moments:day（日常分享 / 观点表达） ---------- */

  const runVariant = async (
    kind: MomentVariant,
    base: { idea: string; persona: StudioReference | null; product: StudioReference | null },
    controller: AbortController,
  ): Promise<MomentDaySuccess> => {
    const adapter = context?.execution
    if (!adapter) throw Error('当前宿主未提供 AI 执行入口')
    const today = toDateKey(new Date())
    const range = weekRange(new Date())
    const kindInstruction = kind === 'daily' ? '【日常分享版】' : '【观点表达版】'
    const params: Record<string, string> = {
      weekStart: range.weekStart,
      weekEnd: range.weekEnd,
      date: today,
      copyTopic: `${kindInstruction}${base.idea}`,
      dayPlan: '[]',
      mode: 'daily',
      activityName: '',
      businessPurpose: base.idea,
      coreTasks: '',
      splitByDay: 'false',
      perWeek: '1',
      perDay: '1/1/1/1/1/1/1',
    }
    const form = {
      topic: base.idea,
      productRefId: base.product?.id ?? '',
      productText: base.product ? `${base.product.label}${base.product.version ? `（${base.product.version}）` : ''}` : '',
      personaRefId: base.persona?.id ?? '',
      personaText: base.persona ? `${base.persona.label}${base.persona.version ? `（${base.persona.version}）` : ''}` : '',
      goal: '',
      platform: '朋友圈',
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'moments',
      actionId: 'moments:day',
      methodId: 'moments',
      mode: 'generate',
      form,
      product: base.product,
      persona: base.persona,
      goal: '',
      goalLabel: '',
      platform: '朋友圈',
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
    }
    const outcome = await submitStudioAction(adapter, input, {
      signal: controller.signal,
      timeoutMs: context?.executionTimeoutMs ?? 120_000,
    })
    if (controller.signal.aborted || outcome.status === 'cancelled') throw Error('__cancelled__')
    if (outcome.status === 'accepted' || outcome.status === 'processing') {
      throw Error(outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。')
    }
    if (outcome.status !== 'completed') throw Error(outcome.error || outcome.message || '执行失败')
    const parsed = parseMomentDayOutcome(outcome, today)
    return {
      kind,
      ...parsed,
      outcome: {
        ...(outcome.receiptId ? { receiptId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      },
    }
  }

  const handleGenerate = async (requestedKinds?: readonly MomentVariant[]): Promise<void> => {
    if (running || abortRef.current) return
    const ideaText = idea.trim()
    if (!ideaText) {
      notify(actions, '先写下一点想法吧', 'warning')
      ideaInputRef.current?.focus()
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手写或仅带到对话。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const kinds: readonly MomentVariant[] = requestedKinds && requestedKinds.length > 0
      ? requestedKinds
      : ['daily', 'opinion']
    const base = { idea: ideaText, persona: selectedPersona, product: selectedProduct }
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在生成朋友圈文案（仅文本）…')
    setHandoffState('idle')
    const workKey = studioWorkKeyString(studioWorkKey(context, 'moments', 'moments:current'))
    const requestToken = `request-${Date.now()}`
    // Freeze the target baseline at request time; edits to other candidates or
    // reordering never invalidate it, edits/deletes of the target do.
    const targets = new Map<MomentVariant, { id: string; text: string; revision: number } | null>()
    for (const kind of kinds) {
      const target = candidatesRef.current.find((item) => item.kind === kind)
      targets.set(
        kind,
        target
          ? { id: target.id, text: target.body, revision: candidateRevisionsRef.current.get(target.id) ?? 0 }
          : null,
      )
    }
    let batch
    try {
      batch = await runMomentDayBatch({
        kinds,
        run: (kind) => runVariant(kind, base, controller),
        isCancelled: () => controller.signal.aborted,
      })
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
    if (!mountedRef.current) return
    const added: MomentAiCandidate[] = []
    for (const success of batch.successes) {
      const candidate = createMomentCandidate({
        workKey,
        actionId: 'moments:day',
        outcome: success.outcome,
        requestToken: `${requestToken}:${success.kind}`,
        kind: success.kind,
        text: success.body,
        date: success.date,
        topic: success.topic,
        target: targets.get(success.kind) ?? null,
        createdAt: Date.now(),
      })
      if (seenCandidateIdsRef.current.has(candidate.id)) continue
      seenCandidateIdsRef.current.add(candidate.id)
      added.push(candidate)
    }
    if (added.length > 0) setPendingNow([...pendingRef.current, ...added])
    const failed = batch.failures.map((failure) => failure.kind)
    setFailedKinds((previous) => {
      const next = new Set(previous)
      for (const kind of kinds) next.delete(kind)
      for (const kind of failed) next.add(kind)
      return [...next]
    })
    if (batch.cancelled) {
      setRunState('cancelled')
      const note = added.length > 0
        ? `已取消本次执行；已返回的 ${added.length} 版成功结果已保留在候选审阅区，尚未写入草稿。`
        : '已取消本次执行，输入与现有草稿保留。'
      setRunMessage(note)
      notify(actions, '已取消本次执行。', 'info')
      return
    }
    if (failed.length === 0) {
      if (added.length === 0) {
        setRunState('done')
        setRunMessage('已收到相同回执，未重复添加候选；当前草稿保持不变。')
        return
      }
      const note = added.length === kinds.length && kinds.length >= 2
        ? '已生成日常分享与观点表达两版，尚未写入草稿；请在候选审阅区核对后采用或放弃。'
        : `已生成 ${added.length} 版新候选，尚未写入草稿；请在候选审阅区核对后采用或放弃。`
      setRunState('done')
      setRunMessage(note)
      notify(actions, note, 'info')
      return
    }
    const failedLabels = failed.map((kind) => KIND_LABEL[kind]).join('、')
    if (added.length > 0) {
      setRunState('partial')
      const note = `已生成 ${added.length} 版（${failedLabels}未成功，可单独重试）；成功结果已保留在候选审阅区，尚未写入草稿。`
      setRunMessage(note)
      notify(actions, note, 'warning')
    } else {
      setRunState('error')
      const note = `执行失败：${failedLabels} 生成失败。现有草稿与候选未改变，可稍后重试。`
      setRunMessage(note)
      notify(actions, note, 'error')
    }
  }

  /* ---------- 候选编辑 / 采纳 / 发布计划 ---------- */

  const saveCandidateBody = (candidate: MomentCandidate, body: string): void => {
    const key = candidateKey(candidate)
    const previousBody = candidate.body
    rememberBefore('编辑候选文案')
    candidateRevisionsRef.current.set(candidate.id, (candidateRevisionsRef.current.get(candidate.id) ?? 0) + 1)
    setCandidatesNow(updateCandidateBody(candidatesRef.current, key, body))
    setSchedulesNow(syncAdoptedPlanBody(schedulesRef.current, key, previousBody, body))
    setHandoffState('idle')
    notify(actions, '已保存修改。', 'ok')
  }

  const removeCandidate = (candidate: MomentCandidate): void => {
    rememberBefore('移除候选')
    candidateRevisionsRef.current.delete(candidate.id)
    setCandidatesNow(removeCandidateById(candidatesRef.current, candidate.id))
    setHandoffState('idle')
    notify(actions, '已移除该候选；已加入发布计划的文案不受影响。', 'info')
  }

  const toggleAdopt = (candidate: MomentCandidate, adopt: boolean): void => {
    const key = candidateKey(candidate)
    if (adopt) {
      if (!candidate.body.trim()) {
        notify(actions, '请先补充文案再采纳。', 'warning')
        return
      }
      if (schedulesRef.current.some((item) => item.sourceKey === key)) return
      rememberBefore('采纳文案')
      const today = toDateKey(new Date())
      const existingHints = schedulesRef.current
        .filter((item) => item.date === today)
        .map((item) => item.timeHint)
      const item: MomentPlanItem = {
        id: nextPlanItemId(schedulesRef.current),
        sourceKey: key,
        kind: candidate.kind,
        body: candidate.body,
        date: today,
        timeHint: suggestTimeHint(existingHints),
        origin: candidate.source ? 'ai' : 'manual',
        ...(candidate.source ? { source: candidate.source } : {}),
      }
      setSchedulesNow(addPlanItem(schedulesRef.current, item))
      notify(actions, `已采纳${KIND_LABEL[candidate.kind]}，已加入发布计划。`, 'ok')
    } else {
      rememberBefore('取消采纳')
      setSchedulesNow(removeSchedulesForSource(schedulesRef.current, key))
      notify(actions, `已取消采纳${KIND_LABEL[candidate.kind]}，发布计划中已移除。`, 'info')
    }
    setHandoffState('idle')
  }

  const updatePlanDateFor = (id: string, date: string): void => {
    if (!isValidDateKey(date)) return
    const current = schedulesRef.current.find((item) => item.id === id)
    if (!current || current.date === date) return
    rememberBefore('移动发布计划日期')
    planRevisionsRef.current.set(id, (planRevisionsRef.current.get(id) ?? 0) + 1)
    setSchedulesNow(updatePlanItemDate(schedulesRef.current, id, date))
    notify(actions, `已移动到 ${formatPlanDateLabel(date)}；文案与来源保持不变。`, 'info')
  }

  const updatePlanTimeHintFor = (id: string, timeHint: string): void => {
    const current = schedulesRef.current.find((item) => item.id === id)
    if (!current || current.timeHint === timeHint.trim()) return
    draftSourceRef.current = { kind: 'manual' }
    setSchedulesNow(updatePlanItemTimeHint(schedulesRef.current, id, timeHint))
  }

  const updatePlanBodyFor = (id: string, body: string): void => {
    const current = schedulesRef.current.find((item) => item.id === id)
    if (!current || current.body === body.trim()) return
    rememberBefore('编辑发布计划文案')
    planRevisionsRef.current.set(id, (planRevisionsRef.current.get(id) ?? 0) + 1)
    setSchedulesNow(updatePlanItemBody(schedulesRef.current, id, body))
    notify(actions, '已保存修改。', 'ok')
  }

  const movePlanItem = (id: string, direction: -1 | 1): void => {
    const next = movePlanItemWithinDay(schedulesRef.current, id, direction)
    if (next.every((item, index) => item.id === schedulesRef.current[index]?.id)) return
    rememberBefore(direction < 0 ? '发布计划上移' : '发布计划下移')
    setSchedulesNow(next)
  }

  const removePlanItem = (id: string): void => {
    rememberBefore('移除发布计划')
    setSchedulesNow(removeScheduleById(schedulesRef.current, id))
    notify(actions, '已移除该条发布计划。', 'info')
  }

  const addManualPlanItem = (input: { readonly body: string; readonly date: string; readonly timeHint: string }): void => {
    const body = input.body.trim()
    if (!body || !isValidDateKey(input.date)) {
      notify(actions, '请填写正文并选择有效日期。', 'warning')
      return
    }
    rememberBefore('手动添加发布计划')
    const item: MomentPlanItem = {
      id: nextPlanItemId(schedulesRef.current),
      sourceKey: '',
      kind: 'manual',
      body: body.slice(0, 5000),
      date: input.date,
      timeHint: input.timeHint.trim().slice(0, 40),
      origin: 'manual',
    }
    setSchedulesNow(addPlanItem(schedulesRef.current, item))
    notify(actions, '已加入发布计划；不会自动定时或发送。', 'ok')
  }

  const copyItem = async (text: string): Promise<void> => {
    const result = await copyTextToClipboard(text.trim())
    if (!result.ok) {
      notify(actions, '复制失败，请手动选取文字复制。', 'error')
      return
    }
    notify(actions, '文案已复制', 'ok')
  }

  const handleDownloadPlan = (): void => {
    if (schedulesRef.current.length === 0) {
      notify(actions, '发布计划为空，暂无可下载内容。', 'warning')
      return
    }
    const ok = downloadMomentsPlanMarkdown(schedulesRef.current)
    notify(
      actions,
      ok ? '已下载发布计划 Markdown（仅当前已写内容）。' : '当前环境无法下载，请手动复制各条文案。',
      ok ? 'ok' : 'warning',
    )
  }

  const candidateActions = createMomentCandidateActions({
    candidatesRef,
    pendingRef,
    revisionsRef: candidateRevisionsRef,
    rememberBefore,
    recordAppliedSource: (source) => {
      draftSourceRef.current = source ?? { kind: 'manual' }
    },
    setCandidatesNow,
    setPendingNow,
    notify: (message, tone) => notify(actions, message, tone),
  })

  const reviewItems = useMemo(
    () => buildMomentCandidateReviewItems(pendingCandidates, candidates, candidateRevisionsRef.current),
    [pendingCandidates, candidates],
  )

  const handleCandidateTarget = async (
    candidate: MomentCandidate,
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = runStateRef.current === 'running'
    if (handoffBusyRef.current || runningNow || handoffState === 'sending') {
      return { ok: false, message: '已有一份朋友圈草稿或修改说明正在带入，请稍候再试；候选与发布计划保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffMomentsTargetCandidate(
        {
          actions,
          context,
          title: momentsTitleOf(snapshot),
          running: runningNow,
          getCandidates: () => candidatesRef.current,
        },
        candidate,
        excerpt,
        mode,
      )
    } catch {
      return { ok: false, message: '未能把这一版带到原生对话；候选文案和发布计划保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleScheduleTarget = async (
    schedule: MomentPlanItem,
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = runStateRef.current === 'running'
    if (handoffBusyRef.current || runningNow || handoffState === 'sending') {
      return { ok: false, message: '已有一份朋友圈草稿或修改说明正在带入，请稍候再试；候选与发布计划保持不变。' }
    }
    handoffBusyRef.current = true
    setTargetHandoffBusy(true)
    try {
      return await handoffMomentsTargetSchedule(
        {
          actions,
          context,
          title: momentsTitleOf(snapshot),
          running: runningNow,
          getSchedules: () => schedulesRef.current,
        },
        schedule,
        excerpt,
        mode,
      )
    } catch {
      return { ok: false, message: '未能把这条发布计划带到原生对话；文案、日期与时间建议保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const clearIdea = (): void => {
    if (running) {
      notify(actions, '正在生成中，请先取消本次执行再清空输入。', 'warning')
      return
    }
    setIdea('')
    setHandoffState('idle')
    ideaInputRef.current?.focus()
  }

  const applyExample = (): void => {
    if (running) {
      notify(actions, '正在生成中，请先取消本次执行再替换输入。', 'warning')
      return
    }
    const example = MOMENTS_EXAMPLES[tipIndex] ?? MOMENTS_EXAMPLES[0] ?? ''
    if (!example) return
    const current = idea.trim()
    if (
      current &&
      current !== example &&
      typeof window !== 'undefined' &&
      !window.confirm('套用示例会替换当前输入框里的内容；候选文案与发布计划不会改变。继续吗？')
    ) {
      return
    }
    setIdea(example)
    setHandoffState('idle')
    ideaInputRef.current?.focus()
  }

  /* ---------- 带入 AI 对话（次级入口） ---------- */

  const handoffAvailable = Boolean(actions?.bringToConversation)
  const draftText = useMemo(() => buildMomentsDraftText({
    idea,
    persona: selectedPersona,
    product: selectedProduct,
    candidates,
    schedules,
  }), [idea, selectedPersona, selectedProduct, candidates, schedules])

  const canHandoff = handoffAvailable && Boolean(idea.trim() || candidates.length > 0 || schedules.length > 0)

  const handleHandoff = async (): Promise<void> => {
    if (
      !actions?.bringToConversation
      || handoffState === 'sending'
      || running
      || handoffBusyRef.current
    ) return
    handoffBusyRef.current = true
    setHandoffState('sending')
    try {
      const ok = await handoffDraft(actions, {
        pageId: 'moments',
        methodId: 'moments',
        title: momentsTitleOf(snapshot),
        draftText,
        context,
        items: [
          ...candidates.map((item) => ({ id: candidateKey(item), text: item.body })),
          ...schedules.map((item) => ({ id: item.id, text: item.body })),
        ],
        selectedItemIds: [],
        targetItemId: null,
        mode: 'generate',
      })
      if (!mountedRef.current) return
      if (ok) {
        setHandoffState('done')
        notify(actions, '仅已将朋友圈草稿带到 AI 对话，请在官方对话中确认是否发送。', 'ok')
      } else {
        setHandoffState('error')
        notify(actions, '未能带入 AI 对话，请稍后重试；本地草稿已保留。', 'error')
      }
    } finally {
      handoffBusyRef.current = false
    }
  }

  const heroHint = !studioReady
    ? `AI 执行未就绪：${executionReason || '当前宿主未提供 AI 执行入口'}。可先手动添加发布计划，或仅把草稿带到 AI 对话。`
    : !idea.trim()
      ? '先写下一点想法，再点击生成朋友圈文案；也可以直接在发布计划里手动添加一条。'
      : ''

  const candidateFor = (kind: MomentVariant): MomentCandidate | undefined =>
    candidates.find((candidate) => candidate.kind === kind)

  const primaryIds = new Set<string>()
  for (const kind of ['daily', 'opinion'] as const) {
    const candidate = candidateFor(kind)
    if (candidate) primaryIds.add(candidate.id)
  }
  const extraCandidates = candidates.filter((candidate) => !primaryIds.has(candidate.id))

  const isAdopted = (candidate: MomentCandidate): boolean =>
    schedules.some((item) => item.sourceKey === candidateKey(candidate))

  const today = toDateKey(new Date())

  return (
    <RestoredRoot pageId="moments" className="mm-page wb-ui" labelledBy={`${uid}-title`}>
      <div className="mm-redesign" data-redesign-page="moments">
        <RestoredHeader
          title="朋友圈快捷创作"
          titleId={`${uid}-title`}
          leading={
            <StudioViewSwitch
              view={pageView}
              onChange={setPageView}
              historyCount={history.entries.length}
              ariaLabel="朋友圈快捷创作视图"
            />
          }
          compact={
            <StudioViewCompactSelect
              view={pageView}
              onChange={setPageView}
              historyCount={history.entries.length}
              ariaLabel="朋友圈快捷创作视图"
            />
          }
          actions={
            <span className="mm-badge">
              {selectedPersona ? `人设：${selectedPersona.label}` : '本地草稿 · 手动发布'}
            </span>
          }
          onBack={actions?.onBack}
        />

        <RestoredBody defaultWidth={1200} minWidth={720} className="mm-page__body">
          {pageView === 'history' ? (
            <div role="tabpanel" aria-label="朋友圈快捷创作历史">
              <StudioHistoryView
                pageId="moments"
                pageLabel="朋友圈快捷创作"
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
            </div>
          ) : (
            <div
              className="mm-workWrap"
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={() => setComposing(false)}
            >
              {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
                <p role="alert" className="mm-fieldHint mm-persistAlert" data-moments-persist-error="">
                  草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
                </p>
              ) : null}

              <div className="mm-workspace">
                <div className="mm-desk__grid">
                  <MomentsBriefPanel
                    uid={uid}
                    idea={idea}
                    ideaInputRef={ideaInputRef}
                    running={running}
                    studioReady={studioReady}
                    executionReason={executionReason}
                    canGenerate={canGenerate}
                    runState={runState}
                    runMessage={runMessage}
                    failedKinds={failedKinds}
                    heroHint={heroHint}
                    handoffAvailable={handoffAvailable}
                    handoffState={handoffState}
                    targetHandoffBusy={targetHandoffBusy}
                    canHandoff={canHandoff}
                    tipIndex={tipIndex}
                    personaRefId={personaRefId}
                    productRefId={productRefId}
                    personaOptions={personaOptions}
                    productOptions={productOptions}
                    onIdeaChange={(value) => {
                      setIdea(value)
                      setHandoffState('idle')
                    }}
                    onClearIdea={clearIdea}
                    onGenerate={() => void handleGenerate()}
                    onCancel={() => abortRef.current?.abort()}
                    onRetryFailed={() => void handleGenerate(failedKinds)}
                    onHandoff={() => void handleHandoff()}
                    onApplyExample={applyExample}
                    onNextTip={() => setTipIndex((index) => (index + 1) % MOMENTS_TIPS.length)}
                    onPersonaChange={(value) => {
                      setPersonaRefId(value)
                      setHandoffState('idle')
                    }}
                    onProductChange={(value) => {
                      setProductRefId(value)
                      setHandoffState('idle')
                    }}
                  />

                  <MomentsCandidatePanel
                    uid={uid}
                    idea={idea}
                    candidates={candidates}
                    pendingCandidates={pendingCandidates}
                    reviewItems={reviewItems}
                    running={running}
                    targetHandoffBusy={targetHandoffBusy}
                    handoffState={handoffState}
                    handoffAvailable={handoffAvailable}
                    candidateActions={candidateActions}
                    isAdopted={isAdopted}
                    onGenerate={() => void handleGenerate()}
                    onSaveCandidate={saveCandidateBody}
                    onToggleAdopt={toggleAdopt}
                    onCopyCandidate={(candidate) => void copyItem(candidate.body)}
                    onRemoveCandidate={removeCandidate}
                    onTargetCandidate={handleCandidateTarget}
                  />
                </div>

                <MomentsPlanPanel
                  schedules={schedules}
                  disabled={running}
                  targetDisabled={targetHandoffBusy || handoffState === 'sending'}
                  canUndo={undo.canUndo}
                  undoLabel={undo.nextLabel}
                  defaultDate={today}
                  onUndo={handleUndo}
                  onDownload={handleDownloadPlan}
                  onAddManual={addManualPlanItem}
                  onUpdateDate={updatePlanDateFor}
                  onUpdateTimeHint={updatePlanTimeHintFor}
                  onUpdateBody={updatePlanBodyFor}
                  onMove={movePlanItem}
                  onCopy={(item) => void copyItem(item.body)}
                  onRemove={removePlanItem}
                  onTarget={handoffAvailable ? handleScheduleTarget : undefined}
                />
              </div>
            </div>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
