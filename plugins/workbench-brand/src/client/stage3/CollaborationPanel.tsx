import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  Stage3ApiError,
  createCollaborationDelivery,
  createCollaborationReview,
  getCollaborationState,
  type CollaborationDelivery,
  type CollaborationDeliveryInput,
  type CollaborationReview,
  type CollaborationReviewInput,
  type CollaborationState,
  type NativeMember,
  type NativeTask,
  type Stage3Role,
  type Stage3Template,
} from './api.ts'

export interface CollaborationPanelProps {
  template: Stage3Template | null
  templates: Stage3Template[]
  roles: Stage3Role[]
  members: NativeMember[]
  tasks: NativeTask[]
  projectionEnabled: boolean
  boundSessionId: string
  selectedRole: Stage3Role | null
  selectedMember: NativeMember | undefined
  refreshProjection: () => Promise<void> | void
}

type DeliveryStatus = 'pending' | 'approved' | 'returned'

interface FormProblem {
  kind: 'local' | 'server'
  message: string
  code?: string
  status?: number
}

interface FlowFeedback {
  action: 'delivery-created' | 'review-approved' | 'review-returned'
  text: string
  deliveryId?: string
  reviewId?: string
}

const DELIVERY_STATUS_LABEL: Record<DeliveryStatus, string> = {
  pending: '待独立审核',
  approved: '独立审核通过（业务记录，非发布）',
  returned: '已退回（旧轮锁定）',
}

function matchMember(role: Stage3Role, members: NativeMember[]): NativeMember | undefined {
  if (!role.presetId) return undefined
  return members.find((member) => member.agentPreset === role.presetId)
}

function describeMember(memberId: string, members: NativeMember[]): string {
  const member = members.find((item) => item.id === memberId)
  if (!member) return `${memberId}（当前投影未列出）`
  return `${member.label || member.name || member.id}（${member.id}）`
}

function describeRole(template: Stage3Template | undefined, roleId: string): string {
  const role = template?.roles.find((item) => item.id === roleId)
  return role ? `${role.name}（${role.id}）` : roleId
}

function splitList(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
}

function formatTime(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

function toProblem(error: unknown): FormProblem {
  if (error instanceof Stage3ApiError) {
    return { kind: 'server', code: error.code, message: error.message, status: error.status }
  }
  if (error instanceof Error) return { kind: 'server', code: 'REQUEST_FAILED', message: error.message }
  return { kind: 'server', code: 'REQUEST_FAILED', message: String(error ?? '未知错误') }
}

function problemText(problem: FormProblem): string {
  if (problem.kind === 'server') {
    const status = typeof problem.status === 'number' && problem.status > 0 ? `（HTTP ${problem.status}）` : ''
    return `${problem.code ?? 'REQUEST_FAILED'}：${problem.message}${status}`
  }
  return `本地校验：${problem.message}`
}

function ProblemAlert({ problem, attrs }: { problem: FormProblem; attrs: Record<string, string> }) {
  return (
    <div
      className="no996-collab__error"
      role="alert"
      aria-live="assertive"
      data-collab-error-kind={problem.kind}
      data-collab-error-code={problem.code ?? ''}
      data-collab-error-status={problem.status !== undefined ? String(problem.status) : ''}
      {...attrs}
    >
      {problemText(problem)}
    </div>
  )
}

export function CollaborationPanel({
  template,
  templates,
  roles: _roles,
  members,
  tasks,
  projectionEnabled,
  boundSessionId,
  selectedRole,
  selectedMember,
  refreshProjection,
}: CollaborationPanelProps) {
  const [state, setState] = useState<CollaborationState | null>(null)
  const [loading, setLoading] = useState(true)
  const [stateError, setStateError] = useState<FormProblem | null>(null)
  const [reloadNonce, setReloadNonce] = useState(0)
  const [feedback, setFeedback] = useState<FlowFeedback | null>(null)
  const aliveRef = useRef(true)
  const loadSeqRef = useRef(0)

  const [taskId, setTaskId] = useState('')
  const [note, setNote] = useState('')
  const [evidenceText, setEvidenceText] = useState('')
  const [deliverableId, setDeliverableId] = useState('')
  const [deliverableVersion, setDeliverableVersion] = useState('')
  const [createPending, setCreatePending] = useState(false)
  const [createProblem, setCreateProblem] = useState<FormProblem | null>(null)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
      loadSeqRef.current += 1
    }
  }, [])

  // Read the business record state once on mount (and on explicit retry after an error).
  useEffect(() => {
    const controller = new AbortController()
    const seq = ++loadSeqRef.current
    setLoading(true)
    setStateError(null)
    getCollaborationState(controller.signal)
      .then((next) => {
        if (!aliveRef.current || seq !== loadSeqRef.current) return
        setState(next)
        setLoading(false)
      })
      .catch((error: unknown) => {
        if (!aliveRef.current || seq !== loadSeqRef.current || controller.signal.aborted) return
        if ((error as { name?: string } | null)?.name === 'AbortError') return
        setStateError(toProblem(error))
        setLoading(false)
      })
    return () => {
      controller.abort()
    }
  }, [reloadNonce])

  useEffect(() => {
    if (tasks.length === 0) {
      if (taskId !== '') setTaskId('')
      return
    }
    if (!tasks.some((task) => task.id === taskId)) setTaskId(tasks[0].id)
  }, [tasks, taskId])

  const selectedTask = tasks.find((task) => task.id === taskId) ?? null
  const taskRevision = selectedTask
    && typeof selectedTask.revision === 'number'
    && Number.isSafeInteger(selectedTask.revision)
    && selectedTask.revision >= 1
    ? selectedTask.revision
    : null

  const createDisabledReasons = useMemo(() => {
    const reasons: string[] = []
    if (!template) reasons.push('当前没有可用的组织架构模板')
    if (!selectedRole) reasons.push('尚未选中岗位')
    else if (!selectedMember) reasons.push(`当前岗位「${selectedRole.name}」还没有已绑定成员，不能作为交付作者`)
    if (!boundSessionId) reasons.push('未绑定官方主会话')
    if (!projectionEnabled) reasons.push('官方 Agent Teams 投影未开启或未就绪，不能读取真实任务')
    if (tasks.length === 0) reasons.push('当前主会话没有可引用的真实任务')
    else if (!selectedTask) reasons.push('尚未选择真实任务')
    else if (taskRevision === null) reasons.push('所选任务缺少有效 revision，不能登记 taskRevision')
    return reasons
  }, [template, selectedRole, selectedMember, boundSessionId, projectionEnabled, tasks.length, selectedTask, taskRevision])

  const createDisabled = createPending || createDisabledReasons.length > 0

  const taskDeliveries = useMemo(() => {
    if (!state || !selectedTask) return []
    return state.deliveries.filter((delivery) => delivery.taskId === selectedTask.id)
  }, [state, selectedTask])

  const reworkHint = useMemo(() => {
    if (!state || !selectedTask || taskDeliveries.length === 0) return null
    const latest = taskDeliveries.reduce((current, delivery) => (
      !current || delivery.round > current.round ? delivery : current
    ), null as CollaborationDelivery | null)
    if (!latest) return null
    const latestReturned = state.reviews.some(
      (review) => review.deliveryId === latest.id && review.decision === 'returned',
    )
    const nextRound = latest.round + 1
    if (latestReturned) {
      return {
        mode: 'rework',
        round: nextRound,
        of: latest.id,
        text: `该任务第 ${latest.round} 轮交付已退回：新交付将成为第 ${nextRound} 轮返工，并自动关联上一轮退回记录 ${latest.id}。服务会自动设置 round 与 reworkOfDeliveryId。`,
      }
    }
    return {
      mode: 'awaiting-return',
      round: nextRound,
      of: latest.id,
      text: `该任务第 ${latest.round} 轮交付尚未被退回：服务只允许在上一轮被退回后登记下一轮（现在提交会被服务以 ROUND_NOT_OPEN 拒绝，不会产生新轮次）。`,
    }
  }, [state, selectedTask, taskDeliveries])

  const clearCreateProblem = () => {
    setCreateProblem((current) => (current?.kind === 'local' ? null : current))
  }

  const refreshOfficialProjection = () => {
    try {
      void Promise.resolve(refreshProjection()).catch(() => undefined)
    } catch {
      // A read-only projection refresh failure is surfaced by Stage3Home; it never affects saved records.
    }
  }

  const submitCreate = async (event?: FormEvent) => {
    event?.preventDefault()
    if (createPending) return
    setCreateProblem(null)

    if (createDisabledReasons.length > 0 || !template || !selectedRole || !selectedMember || !selectedTask
      || taskRevision === null || !boundSessionId) {
      setCreateProblem({ kind: 'local', message: createDisabledReasons[0] ?? '缺少创建交付引用的必要条件' })
      return
    }

    if (note.length > 2000) {
      setCreateProblem({ kind: 'local', message: '交付说明不能超过 2000 字符' })
      return
    }
    const evidenceRefs = splitList(evidenceText)
    if (evidenceRefs.length > 20) {
      setCreateProblem({ kind: 'local', message: `证据/回执引用最多 20 条（当前 ${evidenceRefs.length} 条）` })
      return
    }
    const tooLongRef = evidenceRefs.findIndex((item) => item.length > 300)
    if (tooLongRef >= 0) {
      setCreateProblem({ kind: 'local', message: `第 ${tooLongRef + 1} 条证据/回执引用超过 300 字符` })
      return
    }

    const cleanDeliverableId = deliverableId.trim()
    const cleanDeliverableVersion = deliverableVersion.trim()
    let versionNumber: number | undefined
    if (cleanDeliverableVersion.length > 0) {
      if (cleanDeliverableId.length === 0) {
        setCreateProblem({ kind: 'local', message: '填写 deliverableVersion 时必须同时填写 deliverableId（仅引用，不复制正文）' })
        return
      }
      if (!/^[1-9]\d*$/.test(cleanDeliverableVersion) || !Number.isSafeInteger(Number(cleanDeliverableVersion))) {
        setCreateProblem({ kind: 'local', message: 'deliverableVersion 必须是正整数' })
        return
      }
      versionNumber = Number(cleanDeliverableVersion)
    }
    if (cleanDeliverableId.length > 128) {
      setCreateProblem({ kind: 'local', message: 'deliverableId 不能超过 128 字符' })
      return
    }

    const trimmedNote = note.trim()
    const input: CollaborationDeliveryInput = {
      templateId: template.id,
      roleId: selectedRole.id,
      memberId: selectedMember.id,
      rootSessionId: boundSessionId,
      taskId: selectedTask.id,
      taskRevision,
      ...(trimmedNote.length > 0 ? { note: trimmedNote } : {}),
      ...(evidenceRefs.length > 0 ? { evidenceRefs } : {}),
      ...(cleanDeliverableId.length > 0 ? { deliverableId: cleanDeliverableId } : {}),
      ...(versionNumber !== undefined ? { deliverableVersion: versionNumber } : {}),
    }

    setCreatePending(true)
    try {
      const result = await createCollaborationDelivery(input)
      if (!aliveRef.current) return
      setState(result.state)
      setNote('')
      setEvidenceText('')
      setDeliverableId('')
      setDeliverableVersion('')
      setFeedback({
        action: 'delivery-created',
        deliveryId: result.delivery.id,
        text: `已登记交付引用 ${result.delivery.id}（第 ${result.delivery.round} 轮）。仅业务记录：未修改官方任务、未发送模型消息、未自动发布。`,
      })
      refreshOfficialProjection()
    } catch (error) {
      if (!aliveRef.current) return
      setCreateProblem(toProblem(error))
    } finally {
      if (aliveRef.current) setCreatePending(false)
    }
  }

  const handleReviewSuccess = (
    result: { review: CollaborationReview; delivery: CollaborationDelivery; state: CollaborationState },
  ) => {
    if (!aliveRef.current) return
    setState(result.state)
    if (result.review.decision === 'returned') {
      setFeedback({
        action: 'review-returned',
        deliveryId: result.delivery.id,
        reviewId: result.review.id,
        text: `已记录独立审核退回：交付 ${result.delivery.id} / 审核 ${result.review.id}。旧轮交付已锁定，可在上方创建表单为该任务登记下一轮返工交付。仅业务记录，未修改官方任务、未发布。`,
      })
    } else {
      setFeedback({
        action: 'review-approved',
        deliveryId: result.delivery.id,
        reviewId: result.review.id,
        text: `已记录独立审核通过：交付 ${result.delivery.id} / 审核 ${result.review.id}。仅为业务记录，不代表老板验收，不会发布或修改官方任务。`,
      })
    }
    refreshOfficialProjection()
  }

  const summary = state?.summary ?? { deliveryCount: 0, approvedCount: 0, returnedCount: 0, openReworkCount: 0 }
  const statusAttr = loading && !state ? 'loading' : stateError && !state ? 'error' : state ? 'ready' : 'loading'

  return (
    <section
      className="no996-collab"
      data-no996-collab-root=""
      data-collab-status={statusAttr}
      data-collab-delivery-count={state ? String(summary.deliveryCount) : ''}
      data-collab-approved-count={state ? String(summary.approvedCount) : ''}
      data-collab-returned-count={state ? String(summary.returnedCount) : ''}
      data-collab-open-rework-count={state ? String(summary.openReworkCount) : ''}
      aria-label="协作与复核（业务记录）"
      aria-busy={loading || createPending}
    >
      <header className="no996-collab__head">
        <div className="no996-collab__heading">
          <span className="no996-collab__eyebrow">业务记录 · 协作与复核</span>
          <h2 className="no996-collab__title">协作与复核（业务记录）</h2>
          <p className="no996-collab__desc">
            官方任务仍只读；模型写任务只走官方工具。这里只存交付引用、独立审核记录与返工轮次，
            <strong>不自动发布、不修改官方任务、不发送模型消息</strong>。独立审核通过仅为业务记录，
            不代表老板验收，也不会改变官方任务状态或交付物正文。
          </p>
        </div>
        <div className="no996-collab__summary" data-collab-summary-group="" aria-label="协作记录汇总">
          <div className="no996-collab__metric" data-collab-summary="deliveryCount" title="交付引用总数（按交付引用计数）">
            <strong data-collab-summary-value={state ? summary.deliveryCount : ''}>{state ? summary.deliveryCount : '—'}</strong>
            <span>交付引用</span>
          </div>
          <div className="no996-collab__metric no996-collab__metric--approved" data-collab-summary="approvedCount" title="有独立审核通过记录且未被退回的交付数（仅业务记录）">
            <strong data-collab-summary-value={state ? summary.approvedCount : ''}>{state ? summary.approvedCount : '—'}</strong>
            <span>已通过（业务记录）</span>
          </div>
          <div className="no996-collab__metric no996-collab__metric--returned" data-collab-summary="returnedCount" title="至少有一条退回审核记录的交付数">
            <strong data-collab-summary-value={state ? summary.returnedCount : ''}>{state ? summary.returnedCount : '—'}</strong>
            <span>已退回</span>
          </div>
          <div className="no996-collab__metric no996-collab__metric--open" data-collab-summary="openReworkCount" title="已被退回但尚无下一轮返工交付引用的交付数">
            <strong data-collab-summary-value={state ? summary.openReworkCount : ''}>{state ? summary.openReworkCount : '—'}</strong>
            <span>待返工</span>
          </div>
        </div>
      </header>

      {feedback ? (
        <div
          className="no996-collab__success"
          role="status"
          aria-live="polite"
          data-collab-feedback=""
          data-collab-last-action={feedback.action}
          data-collab-last-delivery={feedback.deliveryId ?? ''}
          data-collab-last-review={feedback.reviewId ?? ''}
        >
          {feedback.text}
        </div>
      ) : null}

      {loading && !state ? (
        <div className="no996-collab__loading" role="status" aria-live="polite" data-collab-loading="">
          正在读取协作记录（业务数据）…
        </div>
      ) : null}

      {stateError && !state ? (
        <div
          className="no996-collab__error"
          role="alert"
          data-collab-state-error=""
          data-collab-error-code={stateError.code ?? 'REQUEST_FAILED'}
          data-collab-error-status={stateError.status !== undefined ? String(stateError.status) : ''}
        >
          <span>读取协作记录失败：{problemText(stateError)}</span>
          <button
            type="button"
            className="no996-collab__btn no996-collab__btn--small"
            data-collab-retry=""
            onClick={() => setReloadNonce((value) => value + 1)}
          >
            重试
          </button>
        </div>
      ) : null}

      {state ? (
        <>
          <form
            className="no996-collab__panel no996-collab__form"
            data-collab-create-form=""
            onSubmit={(event) => void submitCreate(event)}
            noValidate
            aria-label="新建交付引用"
          >
            <div className="no996-collab__subhead">新建交付引用（交付引用 / 返工轮）</div>
            <div className="no996-collab__author" data-collab-author="">
              <div className="no996-collab__authorRow">
                <span className="no996-collab__label">当前作者（来自三视图共享选择）</span>
                <strong data-collab-author-role={selectedRole?.id ?? ''}>
                  {selectedRole ? `${selectedRole.name}（${selectedRole.id}）` : '未选择岗位'}
                </strong>
                <span data-collab-author-member={selectedMember?.id ?? ''}>
                  {selectedMember ? describeMember(selectedMember.id, members) : '尚无已绑定成员'}
                </span>
              </div>
              <span className="no996-collab__muted">
                模板：{template ? `${template.name}（${template.id}）` : '—'} · 主会话：{boundSessionId || '未绑定'}
              </span>
            </div>

            <div className="no996-collab__grid">
              <label className="no996-collab__field">
                <span>引用真实任务（官方投影只读，显示主题与修订）</span>
                <select
                  className="no996-collab__select"
                  data-collab-task-select=""
                  value={taskId}
                  onChange={(event) => { setTaskId(event.target.value); clearCreateProblem() }}
                  disabled={createPending || tasks.length === 0}
                  aria-label="选择要登记交付引用的真实任务"
                >
                  {tasks.length === 0 ? (
                    <option value="">当前没有可引用的真实任务</option>
                  ) : !taskId ? (
                    <option value="">请选择真实任务</option>
                  ) : null}
                  {tasks.map((task) => (
                    <option
                      key={task.id}
                      value={task.id}
                      data-collab-task-option={task.id}
                      data-collab-task-revision={task.revision !== undefined ? String(task.revision) : ''}
                    >
                      {task.subject || task.id} · rev {task.revision ?? '—'} · {task.id}
                    </option>
                  ))}
                </select>
              </label>
              <div className="no996-collab__field">
                <span>所选任务修订（自动作为 taskRevision，不写回任务）</span>
                <div className="no996-collab__readonly" data-collab-task-revision={taskRevision !== null ? String(taskRevision) : ''}>
                  {selectedTask ? (taskRevision !== null ? `rev ${taskRevision}` : '缺少有效 revision') : '—'}
                </div>
              </div>
            </div>

            {reworkHint ? (
              <div
                className={`no996-collab__hint no996-collab__hint--${reworkHint.mode}`}
                data-collab-rework-hint=""
                data-collab-rework-mode={reworkHint.mode}
                data-collab-rework-round={String(reworkHint.round)}
                data-collab-rework-of={reworkHint.of}
              >
                {reworkHint.text}
              </div>
            ) : null}

            <div className="no996-collab__grid">
              <label className="no996-collab__field">
                <span>交付物 ID 引用（可选；仅引用，不复制或校验正文）</span>
                <input
                  type="text"
                  className="no996-collab__input"
                  data-collab-deliverable-id=""
                  value={deliverableId}
                  onChange={(event) => { setDeliverableId(event.target.value); clearCreateProblem() }}
                  maxLength={160}
                  placeholder="例如 deliverable-ref-001；留空表示不关联"
                  disabled={createPending}
                />
              </label>
              <label className="no996-collab__field">
                <span>交付物版本（可选；须同时填写 ID，正整数）</span>
                <input
                  type="text"
                  inputMode="numeric"
                  className="no996-collab__input"
                  data-collab-deliverable-version=""
                  value={deliverableVersion}
                  onChange={(event) => { setDeliverableVersion(event.target.value); clearCreateProblem() }}
                  maxLength={16}
                  placeholder="例如 2；仅引用版本号"
                  disabled={createPending}
                />
              </label>
            </div>

            <label className="no996-collab__field">
              <span>交付说明 note（≤2000 字符，可选）</span>
              <textarea
                className="no996-collab__textarea"
                data-collab-note=""
                rows={2}
                value={note}
                onChange={(event) => { setNote(event.target.value); clearCreateProblem() }}
                maxLength={2000}
                placeholder="说明本轮交付范围或返工修正；不会作为任务描述或聊天消息发送。"
                disabled={createPending}
              />
            </label>

            <label className="no996-collab__field">
              <span>证据 / 回执引用（按行或逗号分隔；最多 20 条、每条 ≤300 字符；可为空）</span>
              <textarea
                className="no996-collab__textarea"
                data-collab-evidence-refs=""
                rows={2}
                value={evidenceText}
                onChange={(event) => { setEvidenceText(event.target.value); clearCreateProblem() }}
                placeholder="每行或逗号一条引用字符串；仅保存引用，不校验回执或附件真实性。"
                disabled={createPending}
              />
            </label>

            <p className="no996-collab__muted">
              以上交付物 ID/版本与证据字符串仅为引用记录：不复制正文、不验证附件或回执存在；实际产物与任务进度仍以官方能力为准。
            </p>

            {createDisabledReasons.length > 0 ? (
              <div className="no996-collab__disabled" role="status" data-collab-create-disabled-reason="">
                不能创建交付引用：{createDisabledReasons.join('；')}。
              </div>
            ) : null}

            {createProblem ? (
              <ProblemAlert problem={createProblem} attrs={{ 'data-collab-create-error': '' }} />
            ) : null}

            <div className="no996-collab__actions">
              <button
                type="submit"
                className="no996-collab__btn no996-collab__btn--primary"
                data-collab-create-delivery=""
                disabled={createDisabled}
                title={createDisabledReasons[0] ?? ''}
                aria-busy={createPending}
              >
                {createPending ? '登记中…' : '登记交付引用'}
              </button>
              <span className="no996-collab__muted">
                成功后以服务返回的 state 为准；只追加业务记录，不修改官方任务、不自动发布。
              </span>
            </div>
          </form>

          <div className="no996-collab__listHead">
            <h3 className="no996-collab__listTitle">交付引用与独立审核记录</h3>
            <span className="no996-collab__muted">
              按服务创建顺序展示；状态由 state.reviews 与后续轮次推导，未审核不显示通过。
            </span>
          </div>

          {state.deliveries.length === 0 ? (
            <div className="no996-collab__empty" data-collab-empty="" role="status">
              <strong>还没有交付引用或独立审核记录</strong>
              <span>
                选择已绑定成员的岗位与真实任务后登记第一条交付引用；这里不会伪造进度、审核结论或发布状态。
              </span>
            </div>
          ) : (
            <ul className="no996-collab__list" data-collab-deliveries="">
              {state.deliveries.map((delivery) => {
                const deliveryReviews = state.reviews.filter((review) => review.deliveryId === delivery.id)
                const hasReturned = deliveryReviews.some((review) => review.decision === 'returned')
                const hasApproved = deliveryReviews.some((review) => review.decision === 'approved')
                const status: DeliveryStatus = hasReturned ? 'returned' : hasApproved ? 'approved' : 'pending'
                const reworkDelivery = state.deliveries.find(
                  (other) => other.taskId === delivery.taskId && other.round === delivery.round + 1,
                )
                const deliveryTemplate = templates.find((item) => item.id === delivery.templateId)
                  ?? (template?.id === delivery.templateId ? template : undefined)
                const task = tasks.find((item) => item.id === delivery.taskId)
                const reworkState = status === 'returned' ? (reworkDelivery ? 'created' : 'open') : 'none'
                return (
                  <li
                    key={delivery.id}
                    className={`no996-collab__card is-${status}`}
                    data-collab-delivery={delivery.id}
                    data-collab-delivery-round={delivery.round}
                    data-collab-delivery-status={status}
                    data-collab-delivery-task={delivery.taskId}
                    data-collab-rework-state={reworkState}
                    data-collab-rework-of={delivery.reworkOfDeliveryId ?? ''}
                  >
                    <div className="no996-collab__cardTop">
                      <div className="no996-collab__cardTitle">
                        <span className="no996-collab__round">第 {delivery.round} 轮</span>
                        <strong>{task ? `${task.subject || task.id}` : delivery.taskId}</strong>
                        <span className="no996-collab__mono">{delivery.taskId}</span>
                      </div>
                      <span className={`no996-collab__badge is-${status}`} data-collab-delivery-status-badge="">
                        {DELIVERY_STATUS_LABEL[status]}
                      </span>
                    </div>

                    <dl className="no996-collab__facts">
                      <div className="no996-collab__fact">
                        <dt>作者岗位 / 成员</dt>
                        <dd>
                          {describeRole(deliveryTemplate, delivery.roleId)} / {describeMember(delivery.memberId, members)}
                        </dd>
                      </div>
                      <div className="no996-collab__fact">
                        <dt>官方任务与修订引用</dt>
                        <dd>
                          {task ? `${task.subject || task.id}（${delivery.taskId}）` : delivery.taskId} · rev {delivery.taskRevision}
                          {task && typeof task.revision === 'number' && task.revision !== delivery.taskRevision
                            ? `（当前投影 rev ${task.revision}）`
                            : ''}
                        </dd>
                      </div>
                      <div className="no996-collab__fact">
                        <dt>模板 / 主会话引用</dt>
                        <dd>{deliveryTemplate ? `${deliveryTemplate.name}（${delivery.templateId}）` : delivery.templateId} · {delivery.rootSessionId}</dd>
                      </div>
                      <div className="no996-collab__fact">
                        <dt>交付物引用（仅 ID / 版本，不复制正文）</dt>
                        <dd data-collab-delivery-deliverable={delivery.deliverableId ?? ''}>
                          {delivery.deliverableId
                            ? `${delivery.deliverableId}${delivery.deliverableVersion !== undefined ? ` · 版本 ${delivery.deliverableVersion}` : ' · 未填版本'}`
                            : '（未关联交付物引用）'}
                        </dd>
                      </div>
                      <div className="no996-collab__fact">
                        <dt>交付引用 ID</dt>
                        <dd className="no996-collab__mono">{delivery.id}</dd>
                      </div>
                      <div className="no996-collab__fact">
                        <dt>记录时间（服务端）</dt>
                        <dd>
                          <time dateTime={delivery.createdAt} title={delivery.createdAt}>{formatTime(delivery.createdAt)}</time>
                        </dd>
                      </div>
                    </dl>

                    {delivery.reworkOfDeliveryId ? (
                      <p className="no996-collab__meta" data-collab-rework-of-note={delivery.reworkOfDeliveryId}>
                        返工自上一轮退回交付：<span className="no996-collab__mono">{delivery.reworkOfDeliveryId}</span>
                      </p>
                    ) : null}

                    <div className="no996-collab__section">
                      <span className="no996-collab__label">交付说明</span>
                      <p className="no996-collab__bodyText" data-collab-delivery-note="">
                        {delivery.note.length > 0 ? delivery.note : '（未填写说明）'}
                      </p>
                    </div>

                    <div className="no996-collab__section">
                      <span className="no996-collab__label">证据 / 回执引用（调用方填写，仅字符串，未校验真实性）</span>
                      {delivery.evidenceRefs.length > 0 ? (
                        <ul className="no996-collab__refs" data-collab-delivery-evidence={delivery.evidenceRefs.join('\n')}>
                          {delivery.evidenceRefs.map((item, index) => <li key={`${delivery.id}-ref-${index}`}>{item}</li>)}
                        </ul>
                      ) : (
                        <p className="no996-collab__muted" data-collab-delivery-evidence="">（未填写证据 / 回执引用）</p>
                      )}
                    </div>

                    {status === 'returned' ? (
                      <p className="no996-collab__hint" data-collab-rework-state-note={delivery.id}>
                        {reworkDelivery
                          ? `已有第 ${reworkDelivery.round} 轮返工交付 ${reworkDelivery.id}；旧轮退回记录保留，未自动发布。`
                          : `待返工：尚未登记第 ${delivery.round + 1} 轮返工交付；旧轮已锁定。`}
                      </p>
                    ) : null}

                    <div className="no996-collab__reviews" data-collab-delivery-reviews={delivery.id}>
                      <div className="no996-collab__subhead">本轮审核记录（{deliveryReviews.length}）</div>
                      {deliveryReviews.length === 0 ? (
                        <p className="no996-collab__muted" data-collab-reviews-empty={delivery.id}>
                          尚无独立审核记录；未审核不代表通过。
                        </p>
                      ) : (
                        <ul className="no996-collab__reviewList">
                          {deliveryReviews.map((review) => (
                            <li
                              key={review.id}
                              data-collab-review={review.id}
                              data-collab-review-decision={review.decision}
                              data-collab-review-round={review.round}
                              data-collab-review-reviewer-role={review.reviewerRoleId}
                              data-collab-review-reviewer-member={review.reviewerMemberId}
                            >
                              <div className="no996-collab__reviewHead">
                                <span className={`no996-collab__decision is-${review.decision}`}>
                                  {review.decision === 'approved' ? '独立审核通过（业务记录，非发布）' : '退回返工'}
                                </span>
                                <time dateTime={review.createdAt} title={review.createdAt}>{formatTime(review.createdAt)}</time>
                              </div>
                              <p className="no996-collab__meta">
                                审核岗位：{describeRole(deliveryTemplate, review.reviewerRoleId)} · 审核成员：{describeMember(review.reviewerMemberId, members)}
                              </p>
                              <p className="no996-collab__meta">
                                审核记录 <span className="no996-collab__mono">{review.id}</span> · 第 {review.round} 轮交付{' '}
                                <span className="no996-collab__mono">{review.deliveryId}</span>
                              </p>
                              {review.reasons.length > 0 ? (
                                <ul className="no996-collab__reasons" data-collab-review-reasons-list={review.id}>
                                  {review.reasons.map((reason, index) => <li key={`${review.id}-reason-${index}`}>{reason}</li>)}
                                </ul>
                              ) : (
                                <p className="no996-collab__muted">（未填写审核原因）</p>
                              )}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {status === 'returned' ? (
                      <div className="no996-collab__locked" role="status" data-collab-review-locked={delivery.id}>
                        <strong>该轮交付已被退回并锁定</strong>
                        <span>不能继续批准或退回；请用上方「新建交付引用」为该任务登记下一轮返工交付，再对新交付做独立审核。</span>
                      </div>
                    ) : (
                      <DeliveryReviewForm
                        key={delivery.id}
                        delivery={delivery}
                        template={deliveryTemplate}
                        members={members}
                        reviews={deliveryReviews}
                        hasApproved={hasApproved}
                        onSuccess={handleReviewSuccess}
                      />
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      ) : null}
    </section>
  )
}

interface DeliveryReviewFormProps {
  delivery: CollaborationDelivery
  template: Stage3Template | undefined
  members: NativeMember[]
  reviews: CollaborationReview[]
  hasApproved: boolean
  onSuccess: (result: { review: CollaborationReview; delivery: CollaborationDelivery; state: CollaborationState }) => void
}

function DeliveryReviewForm({
  delivery,
  template,
  members,
  reviews,
  hasApproved,
  onSuccess,
}: DeliveryReviewFormProps) {
  const [reviewerRoleId, setReviewerRoleId] = useState('')
  const [reasonsText, setReasonsText] = useState('')
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<FormProblem | null>(null)
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  const reviewerOptions = useMemo(() => {
    const options: Array<{ role: Stage3Role; member: NativeMember }> = []
    for (const role of template?.roles ?? []) {
      const member = matchMember(role, members)
      if (!member) continue
      // Independent review requires both a different role AND a different member.
      if (role.id === delivery.roleId || member.id === delivery.memberId) continue
      if (reviews.some(
        (review) => review.reviewerRoleId === role.id || review.reviewerMemberId === member.id,
      )) continue
      options.push({ role, member })
    }
    return options
  }, [template, members, reviews, delivery.roleId, delivery.memberId])

  useEffect(() => {
    if (reviewerRoleId.length > 0 && !reviewerOptions.some((option) => option.role.id === reviewerRoleId)) {
      setReviewerRoleId('')
    }
  }, [reviewerOptions, reviewerRoleId])

  const selectedOption = reviewerOptions.find((option) => option.role.id === reviewerRoleId) ?? null
  const noReviewerAvailable = reviewerOptions.length === 0
  const controlsDisabled = pending || noReviewerAvailable
  const submitDisabled = pending || selectedOption === null

  const submitReview = async (decision: 'approved' | 'returned') => {
    if (pending) return
    setProblem(null)
    if (!selectedOption) {
      setProblem({ kind: 'local', message: '请先显式选择一位独立于作者的已绑定审核岗位/成员；系统不会默认选中作者。' })
      return
    }
    const reasons = splitList(reasonsText)
    if (decision === 'returned' && reasons.length === 0) {
      setProblem({ kind: 'local', message: '退回审核必须至少填写一条原因（每行或逗号一条）；未向服务发送请求。' })
      return
    }
    if (reasons.length > 20) {
      setProblem({ kind: 'local', message: `审核原因最多 20 条（当前 ${reasons.length} 条）` })
      return
    }
    const tooLongReason = reasons.findIndex((item) => item.length > 500)
    if (tooLongReason >= 0) {
      setProblem({ kind: 'local', message: `第 ${tooLongReason + 1} 条审核原因超过 500 字符` })
      return
    }
    const input: CollaborationReviewInput = {
      deliveryId: delivery.id,
      reviewerRoleId: selectedOption.role.id,
      reviewerMemberId: selectedOption.member.id,
      decision,
      ...(reasons.length > 0 ? { reasons } : {}),
    }
    setPending(true)
    try {
      const result = await createCollaborationReview(input)
      if (!aliveRef.current) return
      setReasonsText('')
      setReviewerRoleId('')
      onSuccess(result)
    } catch (error) {
      if (!aliveRef.current) return
      setProblem(toProblem(error))
    } finally {
      if (aliveRef.current) setPending(false)
    }
  }

  return (
    <div
      className="no996-collab__reviewForm"
      data-collab-review-form={delivery.id}
      aria-busy={pending}
    >
      <div className="no996-collab__subhead">独立审核（需显式选择独立于作者的已绑定审核人）</div>
      {hasApproved ? (
        <p className="no996-collab__hint">
          已有独立审核通过记录（仅业务记录，非发布）。其他独立审核人仍可审核或退回；同一审核角色或成员不能重复审核，退回会锁定旧轮。
        </p>
      ) : null}
      <div className="no996-collab__grid">
        <label className="no996-collab__field">
          <span>独立审核岗位（仅列出已绑定真实成员且独立于作者的岗位）</span>
          <select
            className="no996-collab__select"
            data-collab-reviewer-role=""
            value={reviewerRoleId}
            onChange={(event) => { setReviewerRoleId(event.target.value); setProblem(null) }}
            disabled={controlsDisabled}
            aria-label={`为交付 ${delivery.id} 选择独立审核岗位`}
          >
            <option value="">
              {noReviewerAvailable ? '无其他可用独立审核岗位' : '请选择独立审核岗位（不默认选中）'}
            </option>
            {reviewerOptions.map(({ role, member }) => (
              <option
                key={role.id}
                value={role.id}
                data-collab-reviewer-option={role.id}
                data-collab-reviewer-option-member={member.id}
              >
                {role.name} · {member.label || member.name || member.id}（{member.id}）
              </option>
            ))}
          </select>
        </label>
        <div className="no996-collab__field">
          <span>审核成员（自动取该岗位当前已绑定成员，不默认作者）</span>
          <div
            className="no996-collab__readonly"
            data-collab-reviewer-member={selectedOption?.member.id ?? ''}
            aria-live="polite"
          >
            {selectedOption ? describeMember(selectedOption.member.id, members) : '尚未选择审核岗位'}
          </div>
        </div>
      </div>

      {noReviewerAvailable ? (
        <p className="no996-collab__disabled" role="status" data-collab-review-disabled-reason={delivery.id}>
          没有其他已绑定且未审核该交付的独立岗位/成员：需要另一位已启动成员，且审核角色与审核成员都必须独立于作者（也不能重复本交付已用过的审核角色/成员）。
        </p>
      ) : null}

      <label className="no996-collab__field">
        <span>审核原因（退回必填；每行或逗号分隔，最多 20 条、每条 ≤500 字符；通过可选）</span>
        <textarea
          className="no996-collab__textarea"
          data-collab-review-reasons=""
          rows={2}
          value={reasonsText}
          onChange={(event) => { setReasonsText(event.target.value); setProblem(null) }}
          placeholder="退回时必须填写至少一条具体原因；通过可留空或填写核对要点。"
          disabled={controlsDisabled}
          aria-label={`为交付 ${delivery.id} 填写审核原因`}
        />
      </label>

      {problem ? (
        <ProblemAlert problem={problem} attrs={{ 'data-collab-review-error': delivery.id }} />
      ) : null}

      <div className="no996-collab__actions">
        <button
          type="button"
          className="no996-collab__btn no996-collab__btn--primary"
          data-collab-approve={delivery.id}
          disabled={submitDisabled}
          aria-busy={pending}
          onClick={() => void submitReview('approved')}
        >
          独立审核通过
        </button>
        <button
          type="button"
          className="no996-collab__btn no996-collab__btn--danger"
          data-collab-return={delivery.id}
          disabled={submitDisabled}
          aria-busy={pending}
          onClick={() => void submitReview('returned')}
        >
          退回返工
        </button>
        <span className="no996-collab__muted">
          审核决定只追加业务记录；不发布、不改官方任务、不代表老板验收。
          {!noReviewerAvailable && !selectedOption ? ' 请先在上方显式选择独立审核岗位。' : ''}
        </span>
      </div>
    </div>
  )
}
