/**
 * 朋友圈快捷创作（直连官方 AI 文本执行 + 空间业务存储）。
 *
 * 按《六页交互原型》朋友圈页重做：上方左边一个素材输入框、右边输入建议；
 * 下方并排「日常分享 / 观点表达」两版候选，支持换一批、逐版编辑、复制、采纳；
 * 底部发布安排只收纳被采纳的版本并标注建议时间，手动发布、绝不自动发送。
 *
 * 执行契约说明：现有官方动作 `moments:day` 仍只校验「单条 {date,topic,body}」，
 * 因此一次点击依次执行两次该动作（copyTopic 标注版本），拼成一对候选；
 * 任一版失败都保留上一批成功结果。旧周计划/重排/排期表单分支已删除；
 * 旧草稿（config/copyItems/planItems）在 normalize 时只读映射为新结构。
 */
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react'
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
  Button,
  Select,
  TextArea,
} from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  StudioHistoryView,
  StudioViewCompactSelect,
  StudioViewSwitch,
  useStudioDeliveryHistoryFocus,
} from './shared/history.tsx'
import type { StudioExecutionInput, StudioPageProps, StudioReference } from '../types.ts'
import {
  IDEA_MAX_LENGTH,
  KIND_LABEL,
  MOMENTS_EXAMPLES,
  MOMENTS_TIPS,
  type MomentCandidate,
  type MomentKind,
  type MomentSchedule,
  type MomentsDraft,
  type MomentsRunState,
} from './moments/options.ts'
import {
  buildMomentsDraftText,
  candidateKey,
  formatSlotLabel,
  momentsTitleOf,
  nextSlotTime,
  removeScheduleById,
  removeSchedulesForSource,
  scopeKeyOf,
  sortSchedules,
  toDateKey,
  updateCandidateBody,
  updateScheduleBodyForSource,
  updateScheduleTime,
  validRefId,
  weekRange,
} from './moments/model.ts'
import { useMomentsPersistence } from './moments/useMomentsPersistence.ts'
import { CandidateCard } from './moments/components/CandidateCard.tsx'
import { CandidatePlaceholder } from './moments/components/CandidatePlaceholder.tsx'
import { MomentsMasthead } from './moments/components/MomentsMasthead.tsx'
import { SchedulePlanRow } from './moments/components/SchedulePlanRow.tsx'
import { handoffMomentsTargetCandidate } from './moments/target-handoff.ts'
import { handoffMomentsTargetSchedule } from './moments/schedule-target-handoff.ts'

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
  const [schedules, setSchedules] = useState<readonly MomentSchedule[]>([])
  const [tipIndex, setTipIndex] = useState(0)
  const [runState, setRunState] = useState<MomentsRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [handoffState, setHandoffState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle')
  const [targetHandoffBusy, setTargetHandoffBusy] = useState(false)
  const [composing, setComposing] = useState(false)

  const scheduleSeq = useRef(0)
  const ideaInputRef = useRef<HTMLTextAreaElement | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  /** One native-draft handoff at a time, shared by whole-draft, candidates and schedules. */
  const handoffBusyRef = useRef(false)
  const candidatesRef = useRef(candidates)
  candidatesRef.current = candidates
  const schedulesRef = useRef(schedules)
  schedulesRef.current = schedules
  const runStateRef = useRef(runState)
  runStateRef.current = runState
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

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

  const sortedSchedules = useMemo(() => sortSchedules(schedules), [schedules])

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

  const persistence = useMomentsPersistence({
    context,
    actions,
    products,
    personas,
    snapshot,
    snapshotJson,
    composing,
    setters: { setIdea, setPersonaRefId, setProductRefId, setCandidates, setSchedules, setPageView },
  })
  const {
    history,
    persistSnapshot,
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
    kind: Exclude<MomentKind, 'manual'>,
    base: { idea: string; persona: StudioReference | null; product: StudioReference | null },
    controller: AbortController,
  ): Promise<string> => {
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
    if (!outcome.items?.length || outcome.itemsTruncated) throw Error('缺少完整的朋友圈候选')
    const parsed = JSON.parse(outcome.items[0]?.text ?? '') as { date?: unknown; body?: unknown }
    const body = typeof parsed.body === 'string' ? parsed.body.trim().slice(0, 5000) : ''
    if (!body || parsed.date !== today) throw Error('候选内容不完整')
    return body
  }

  const handleGenerate = async (): Promise<void> => {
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
    const base = { idea: ideaText, persona: selectedPersona, product: selectedProduct }
    const startedWith = JSON.stringify({ idea: base.idea, personaRefId, productRefId })
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在生成两版朋友圈文案（仅文本）…')
    setHandoffState('idle')

    const kinds: readonly Exclude<MomentKind, 'manual'>[] = ['daily', 'opinion']
    const results = new Map<Exclude<MomentKind, 'manual'>, string>()
    const failures: string[] = []
    try {
      for (const kind of kinds) {
        try {
          const body = await runVariant(kind, base, controller)
          results.set(kind, body)
        } catch (error) {
          if (error instanceof Error && error.message === '__cancelled__') throw error
          failures.push(KIND_LABEL[kind])
        }
        if (controller.signal.aborted) throw Error('__cancelled__')
        if (JSON.stringify({ idea: ideaText, personaRefId, productRefId }) !== startedWith) {
          throw Error('生成期间输入已变化，请重新生成')
        }
      }
    } catch (error) {
      if (error instanceof Error && error.message === '__cancelled__') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有草稿保留。')
        notify(actions, '已取消本次执行。', 'info')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有草稿未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
      abortRef.current = null
      return
    }

    try {
      if (results.size === 0) throw Error(`${failures.join('、')} 生成失败，上一批候选已保留`)
      const batchId = `batch-${Date.now()}`
      const nextCandidates: MomentCandidate[] = kinds
        .filter((kind) => results.has(kind))
        .map((kind) => ({ batchId, kind, body: results.get(kind) ?? '' }))
      const nextSnapshot: MomentsDraft = { ...snapshot, candidates: nextCandidates }
      setCandidates(nextCandidates)
      const note =
        failures.length > 0
          ? `已生成 ${nextCandidates.length} 版（${failures.join('、')}未成功，可再点换一批重试）。`
          : '已生成日常分享与观点表达两版。可逐版编辑、复制或采纳；采纳后会进入下方发布安排。'
      setRunState('done')
      setRunMessage(note)
      notify(actions, note, 'ok')
      if (context?.studioStorage) {
        void persistSnapshot(JSON.stringify(nextSnapshot), nextSnapshot)
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '执行失败'
      setRunState('error')
      setRunMessage(`执行失败：${message}。现有草稿未改变。`)
      notify(actions, `执行失败：${message}`, 'error')
    } finally {
      abortRef.current = null
    }
  }

  /* ---------- 候选编辑 / 采纳 / 发布安排 ---------- */

  const saveCandidateBody = (candidate: MomentCandidate, body: string): void => {
    const key = candidateKey(candidate)
    setCandidates((previous) => updateCandidateBody(previous, key, body))
    setSchedules((previous) => updateScheduleBodyForSource(previous, key, body))
    setHandoffState('idle')
    notify(actions, '已保存修改。', 'ok')
  }

  const toggleAdopt = (candidate: MomentCandidate, adopt: boolean): void => {
    const key = candidateKey(candidate)
    if (adopt) {
      if (!candidate.body.trim()) {
        notify(actions, '请先补充文案再采纳。', 'warning')
        return
      }
      scheduleSeq.current += 1
      const item: MomentSchedule = {
        id: `sched-${scheduleSeq.current}-${Date.now()}`,
        sourceKey: key,
        kind: candidate.kind,
        body: candidate.body,
        scheduledAt: nextSlotTime(schedules.map((schedule) => schedule.scheduledAt)),
      }
      setSchedules((previous) => [...previous, item])
      notify(actions, `已采纳${KIND_LABEL[candidate.kind]}，已加入发布安排。`, 'ok')
    } else {
      setSchedules((previous) => removeSchedulesForSource(previous, key))
      notify(actions, `已取消采纳${KIND_LABEL[candidate.kind]}，发布安排中已移除。`, 'info')
    }
    setHandoffState('idle')
  }

  const updateScheduleTimeFor = (id: string, scheduledAt: string): void => {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(scheduledAt)) return
    setSchedules((previous) => updateScheduleTime(previous, id, scheduledAt))
  }

  const removeSchedule = (id: string): void => {
    setSchedules((previous) => removeScheduleById(previous, id))
    notify(actions, '已移除该条发布安排。', 'info')
  }

  const copyCandidate = async (candidate: MomentCandidate): Promise<void> => {
    const result = await copyTextToClipboard(candidate.body.trim())
    notify(actions, result.ok ? '文案已复制' : result.error || '复制失败，请手动选取文字复制。', result.ok ? 'ok' : 'warning')
  }

  const handleCandidateTarget = async (
    candidate: MomentCandidate,
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = runStateRef.current === 'running'
    if (handoffBusyRef.current || runningNow || handoffState === 'sending') {
      return { ok: false, message: '已有一份朋友圈草稿或修改说明正在带入，请稍候再试；候选与发布安排保持不变。' }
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
      return { ok: false, message: '未能把这一版带到原生对话；候选文案和发布安排保持不变。' }
    } finally {
      handoffBusyRef.current = false
      if (mountedRef.current) setTargetHandoffBusy(false)
    }
  }

  const handleScheduleTarget = async (
    schedule: MomentSchedule,
    excerpt: string,
    mode: 'selection' | 'whole',
  ): Promise<{ readonly ok: boolean; readonly message: string }> => {
    const runningNow = runStateRef.current === 'running'
    if (handoffBusyRef.current || runningNow || handoffState === 'sending') {
      return { ok: false, message: '已有一份朋友圈草稿或修改说明正在带入，请稍候再试；候选与发布安排保持不变。' }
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
      return { ok: false, message: '未能把这条已采纳文案带到原生对话；文案、时间与发布安排保持不变。' }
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
      !window.confirm('套用示例会替换当前输入框里的内容；候选文案与发布安排不会改变。继续吗？')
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
    ? `AI 执行未就绪：${executionReason || '当前宿主未提供 AI 执行入口'}。可先编辑已有候选，或仅把草稿带到 AI 对话。`
    : !idea.trim()
      ? '先写下一点想法，再点击生成朋友圈文案。'
      : ''

  const candidateFor = (kind: Exclude<MomentKind, 'manual'>): MomentCandidate | undefined =>
    candidates.find((candidate) => candidate.kind === kind)

  const isAdopted = (candidate: MomentCandidate): boolean =>
    schedules.some((item) => item.sourceKey === candidateKey(candidate))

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
                <MomentsMasthead
                  titleId={`${uid}-composerTitle`}
                  candidateCount={candidates.length}
                  scheduleCount={sortedSchedules.length}
                  runState={runState}
                  ready={studioReady}
                />

                <div className="mm-desk__grid">
                  <section className="mm-brief" aria-labelledby={`${uid}-briefTitle`}>
                    <header className="mm-secHead">
                      <span className="mm-secHead__no" aria-hidden="true">01</span>
                      <div className="mm-secHead__copy">
                        <h2 id={`${uid}-briefTitle`} className="mm-secHead__title">今日想法</h2>
                        <p className="mm-secHead__note">只写你真正经历过的；不必先想好怎么写得漂亮。</p>
                      </div>
                    </header>

                    <div className="mm-brief__compose">
                      <TextArea
                        ref={ideaInputRef}
                        id={`${uid}-idea`}
                        label="素材输入"
                        hint="写下今天的经历、一个观点，或直接粘贴一段素材；一次生成日常分享与观点表达两版。"
                        containerClassName="mm-brief__field"
                        textareaClassName="mm-brief__textarea"
                        aria-label="朋友圈素材"
                        data-moments-idea-input=""
                        rows={6}
                        maxLength={IDEA_MAX_LENGTH}
                        value={idea}
                        placeholder="写下今天的经历、一个观点，或者直接粘贴一段素材…"
                        onChange={(event) => {
                          setIdea(event.target.value)
                          setHandoffState('idle')
                        }}
                      />
                      <div className="mm-brief__meta">
                        <span className="mm-fieldHint mm-brief__count">
                          {idea.length} / {IDEA_MAX_LENGTH}
                        </span>
                        <Button size="sm"
                          data-moments-idea-clear=""
                          disabled={!idea || running}
                          onClick={clearIdea}
                          icon={<Trash2 size={12} aria-hidden="true" />}
                        >
                          清空
                        </Button>
                      </div>
                    </div>

                    <div className="mm-brief__actions">
                      <div className="mm-runGroup">
                        <Button variant="primary"
                          data-moments-primary=""
                          data-moments-run-state={runState}
                          disabled={!canGenerate}
                          aria-busy={running || undefined}
                          title={!studioReady ? executionReason || '当前宿主未提供 AI 执行入口' : !idea.trim() ? '先写下一点想法吧' : '生成日常分享与观点表达两版'}
                          onClick={() => void handleGenerate()}
                          icon={<Sparkles size={14} aria-hidden="true" />}
                        >
                          {running ? '正在生成两版文案…' : '生成朋友圈文案'}
                        </Button>
                        {running ? (
                          <Button onClick={() => abortRef.current?.abort()}>
                            取消执行
                          </Button>
                        ) : null}
                        <Button
                          data-moments-handoff=""
                          data-handoff-state={handoffAvailable ? handoffState : 'unavailable'}
                          disabled={!canHandoff || handoffState === 'sending' || running || targetHandoffBusy}
                          title={!handoffAvailable ? '宿主未提供 AI 对话交接能力' : '仅把当前草稿带到官方 AI 对话，不自动发送'}
                          onClick={() => void handleHandoff()}
                        >
                          {handoffState === 'sending' || targetHandoffBusy ? '正在带入 AI 对话…' : '仅带到 AI 对话'}
                        </Button>
                      </div>
                    </div>

                    <div className="mm-statusRegion">
                      {heroHint ? (
                        <p className="mm-fieldHint mm-condHint" role="status" aria-live="polite">
                          {heroHint}
                        </p>
                      ) : null}
                      {runState !== 'idle' && runMessage ? (
                        <p
                          className={`mm-handoffMsg${runState === 'error' ? ' is-error' : runState === 'done' ? ' is-ok' : ''}`}
                          role={runState === 'error' ? 'alert' : 'status'}
                          aria-live="polite"
                          data-moments-run-state={runState}
                        >
                          {runMessage}
                        </p>
                      ) : null}
                      {handoffState === 'done' ? (
                        <p className="mm-handoffMsg is-ok" role="status" aria-live="polite">
                          已带入 AI 对话；请在官方对话中确认发送。
                        </p>
                      ) : null}
                      {handoffState === 'error' ? (
                        <p className="mm-handoffMsg is-error" role="status" aria-live="polite">
                          未能带入 AI 对话，本地草稿已保留，可稍后重试。
                        </p>
                      ) : null}
                    </div>

                    <aside className="mm-ideaSide" aria-label="输入建议">
                      <div className="mm-ideaSide__head">
                        <Sparkles size={14} aria-hidden="true" />
                        <span>输入建议</span>
                      </div>
                      <p className="mm-ideaSide__tip">{MOMENTS_TIPS[tipIndex]}</p>
                      <div className="mm-ideaSide__actions">
                        <Button size="sm" disabled={running} onClick={applyExample}>
                          套用示例
                        </Button>
                        <Button size="sm"
                          disabled={running}
                          onClick={() => setTipIndex((index) => (index + 1) % MOMENTS_TIPS.length)}
                          icon={<RefreshCw size={12} aria-hidden="true" />}
                        >
                          换一个
                        </Button>
                      </div>
                    </aside>

                    <div className="mm-brief__refs">
                      <p className="mm-brief__refsTitle">引用与口吻（可选）</p>
                      <div className="mm-grid2 mm-brief__refsGrid">
                        <Select
                          id={`${uid}-persona`}
                          label="人设（可选）"
                          ariaLabel="关联人设"
                          variant="field"
                          value={personaRefId}
                          options={personaOptions}
                          onChange={(value) => {
                            setPersonaRefId(value)
                            setHandoffState('idle')
                          }}
                        />
                        <Select
                          id={`${uid}-product`}
                          label="产品（可不关联）"
                          ariaLabel="关联产品"
                          variant="field"
                          value={productRefId}
                          options={productOptions}
                          onChange={(value) => {
                            setProductRefId(value)
                            setHandoffState('idle')
                          }}
                        />
                      </div>
                    </div>
                  </section>

                  <section className="mm-stream" aria-labelledby={`${uid}-resultsTitle`}>
                    <header className="mm-resultsHead">
                      <div className="mm-secHead mm-resultsBar">
                        <span className="mm-secHead__no" aria-hidden="true">02</span>
                        <div className="mm-secHead__copy">
                          <h2 id={`${uid}-resultsTitle`} className="mm-secHead__title">朋友圈候选</h2>
                          <p className="mm-secHead__note">同一件事的两种说法：日常分享偏记录，观点表达偏态度。挑一版，或先改到你满意。</p>
                        </div>
                        <div className="mm-secHead__tools">
                          <span className="mm-countTag">
                            {candidates.length > 0 ? `${candidates.length} 版待挑` : '等待生成'}
                          </span>
                          <Button size="sm"
                            disabled={!idea.trim() || running}
                            title={!idea.trim() ? '先写下一点想法吧' : '重新生成两版，保留已采纳安排'}
                            onClick={() => void handleGenerate()}
                            icon={<RefreshCw size={12} aria-hidden="true" />}
                          >
                            换一批
                          </Button>
                        </div>
                      </div>
                    </header>

                    {candidates.length === 0 ? (
                      <p className="mm-stream__wait">
                        还没有候选。写下一个真实的想法后，点「生成朋友圈文案」，这里会出现两版可编辑的文案。
                      </p>
                    ) : null}

                    <div className="mm-copyList" data-moments-copy-list="">
                      {(['daily', 'opinion'] as const).map((kind) => {
                        const candidate = candidateFor(kind)
                        const versionLabel = kind === 'daily' ? '版本 A' : '版本 B'
                        if (!candidate) {
                          return (
                            <CandidatePlaceholder
                              key={kind}
                              kindLabel={KIND_LABEL[kind]}
                              versionLabel={versionLabel}
                              hasIdea={Boolean(idea.trim())}
                            />
                          )
                        }
                        return (
                          <CandidateCard
                            key={candidateKey(candidate)}
                            kindLabel={KIND_LABEL[kind]}
                            versionLabel={versionLabel}
                            body={candidate.body}
                            adopted={isAdopted(candidate)}
                            disabled={running}
                            targetDisabled={targetHandoffBusy || handoffState === 'sending'}
                            onSave={(body) => saveCandidateBody(candidate, body)}
                            onToggleAdopt={(adopt) => toggleAdopt(candidate, adopt)}
                            onCopy={() => void copyCandidate(candidate)}
                            onTarget={handoffAvailable
                              ? (excerpt, mode) => handleCandidateTarget(candidate, excerpt, mode)
                              : undefined}
                          />
                        )
                      })}
                    </div>
                  </section>
                </div>

                <section className="mm-scheduleBand" aria-labelledby={`${uid}-scheduleTitle`}>
                  <header className="mm-secHead mm-scheduleBand__head">
                    <span className="mm-secHead__no" aria-hidden="true">03</span>
                    <div className="mm-secHead__copy">
                      <h2 id={`${uid}-scheduleTitle`} className="mm-secHead__title">发布安排</h2>
                      <p className="mm-secHead__note">
                        被采纳的文案会按建议发布时间排进这条本地时间带；时间可以随时改，发布要你手动去发。
                      </p>
                    </div>
                    <div className="mm-scheduleBand__meta">
                      <span className="mm-countTag">
                        {sortedSchedules.length > 0 ? `${sortedSchedules.length} 条待发布` : '时间带为空'}
                      </span>
                      <span className="mm-stamp">手动发布，不会自动发送</span>
                    </div>
                  </header>

                  {sortedSchedules.length > 0 ? (
                    <ol className="mm-planList">
                      {sortedSchedules.map((item) => (
                        <SchedulePlanRow
                          key={item.id}
                          schedule={item}
                          disabled={running}
                          targetDisabled={targetHandoffBusy || handoffState === 'sending'}
                          onUpdateTime={updateScheduleTimeFor}
                          onRemove={removeSchedule}
                          onTarget={handoffAvailable ? handleScheduleTarget : undefined}
                        />
                      ))}
                    </ol>
                  ) : (
                    <div className="mm-timelineEmpty" role="status">
                      <span className="mm-timelineEmpty__mark" aria-hidden="true" />
                      <div className="mm-timelineEmpty__copy">
                        <p className="mm-timelineEmpty__title">时间带还空着</p>
                        <p className="mm-timelineEmpty__text">
                          在候选里挑一版点「采纳」，它会带着建议发布时间出现在这里；挪动时间不会改动原文，也不会自动发出。
                        </p>
                      </div>
                    </div>
                  )}
                </section>
              </div>
            </div>
          )}
        </RestoredBody>
      </div>
    </RestoredRoot>
  )
}
