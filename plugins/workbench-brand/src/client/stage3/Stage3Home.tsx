import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  adoptTemplate,
  directMemberPrompt,
  getStage3State,
  getTeamProjection,
  getTemplates,
  readRootSessions,
  type NativeMember,
  type NativeTask,
  type SessionSummaryLite,
  type Stage3Role,
  type Stage3State,
  type Stage3Template,
} from './api.ts'
import { Stage3Island } from './Stage3Island.tsx'
import { CollaborationPanel } from './CollaborationPanel.tsx'
import { ProvidersHomeSummary } from '../providers/ProvidersSection.tsx'

export type Stage3Mode = 'plane' | 'island' | 'group'

export interface Stage3HomeProps {
  openConversation: () => void
  openPlugins: () => void
  sessions?: any
  uiWorkspace?: { openSession?: (sessionId: string) => void } | null
}

const MODE_LABELS: ReadonlyArray<{ id: Stage3Mode; label: string; hint: string }> = [
  { id: 'plane', label: '平面指挥', hint: '看分工、依赖与任务' },
  { id: 'island', label: '3D 工位', hint: '按七个工位定位岗位' },
  { id: 'group', label: '工作群', hint: '看交接与请此人修改' },
]

const STATUS_LABEL: Record<string, string> = {
  pending: '待办',
  in_progress: '进行中',
  completed: '已完成',
  deleted: '已删除',
  ready: '就绪',
}

const SAMPLE_TASKS: Record<string, { title: string; detail: string }> = {
  'ecommerce-launch': {
    title: '给一款新茶做上新资料',
    detail: '示例：产品策划定卖点，视觉统筹定方向，文案/详情/摄影/海报分别交付，总指挥汇总缺项与版本。',
  },
  'selfmedia-ops': {
    title: '把一次新品发布改成三种内容',
    detail: '示例：内容主编派发标题、图文与短视频脚本三个工位，只启动任务真正需要的岗位。',
  },
  'audience-insight': {
    title: '为两类人群各做一套卖点和标题',
    detail: '示例：人群研究标注样本与证据，产品研究核规格，渠道策划与创意验证交叉引用。',
  },
  'brand-delivery': {
    title: '给新品做统一口径的海报、详情页与社媒稿',
    detail: '示例：内容/设计主管分派，文案、主视觉、详情页交付，独立审核岗逐项核对后老板复核。',
  },
  'social-review': {
    title: '根据上周反馈准备下周公众号和朋友圈草稿',
    detail: '示例：数据与用户反馈汇合后，选题编辑定主题，再分发到公众号与朋友圈编辑。',
  },
}

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error ?? '未知错误')
}

function matchMember(role: Stage3Role, members: NativeMember[]): NativeMember | undefined {
  if (!role.presetId) return undefined
  return members.find((member) => member.agentPreset === role.presetId)
}

function safeRole(role: Stage3Role) {
  const duty = role.duty ?? role.brief ?? '职责待补充'
  return {
    duty,
    inputs: role.inputs ?? [],
    outputs: role.outputs ?? [],
    tools: role.tools ?? [],
    acceptance: role.acceptance ?? [],
    handoffTo: role.handoffTo ?? [],
  }
}

/** A real owner change observed between two consecutive official projections. */
interface Stage3TransferEvent {
  /** Island member ids (old owner -> new owner), not role ids or workstation numbers. */
  from: string
  to: string
  seq: number
  taskId: string
  fromRoleId: string
  toRoleId: string
  fromRoleName: string
  toRoleName: string
}

/** Only the official projection fields needed to detect an owner change. */
interface ProjectionBaseline {
  sessionId: string
  templateId: string
  enabled: boolean
  tasks: Array<{ id: string; ownerId: string | null }>
}

interface TransferContext {
  sessionId: string
  templateId: string
  enabled: boolean
  tasks: NativeTask[]
  members: NativeMember[]
  roles: Stage3Role[]
}

/**
 * Mirrors Stage3Island's `sameMember` + `mapMembersToSeats` binding: a member
 * counts only when it is the one actually bound to a role with a valid
 * workstation 0..6 (and that seat is not already taken by an earlier role).
 */
function seatedRoleByMemberId(roles: Stage3Role[], members: NativeMember[]): Map<string, Stage3Role> {
  const byMember = new Map<string, Stage3Role>()
  const takenSeats = new Set<number>()
  for (const role of roles) {
    if (!role.presetId) continue
    const seat = role.workstation
    if (typeof seat !== 'number' || !Number.isInteger(seat) || seat < 0 || seat > 6) continue
    const member = members.find((item) => item.agentPreset === role.presetId)
    if (!member || byMember.has(member.id) || takenSeats.has(seat)) continue
    takenSeats.add(seat)
    byMember.set(member.id, role)
  }
  return byMember
}

/**
 * Detect a real handoff: the same taskId keeps existing in two enabled
 * projections of the same bound session/template, and its ownerId changes
 * between two distinct real members who are both mapped to different roles.
 * Creation (none -> owner), removal (owner -> none) and revisions/subject or
 * task-list order changes are not transfers. Within one snapshot the lowest
 * taskId wins so the result is deterministic.
 */
function detectOwnerTransfer(
  previous: ProjectionBaseline | null,
  next: TransferContext,
): { taskId: string; from: string; to: string; fromRole: Stage3Role; toRole: Stage3Role } | null {
  if (!previous || !previous.enabled || !next.enabled) return null
  if (!next.templateId || previous.sessionId !== next.sessionId || previous.templateId !== next.templateId) return null
  const previousOwners = new Map(previous.tasks.map((task) => [task.id, task.ownerId]))
  const roleByMember = seatedRoleByMemberId(next.roles, next.members)
  const candidates: Array<{ taskId: string; from: string; to: string; fromRole: Stage3Role; toRole: Stage3Role }> = []
  for (const task of next.tasks) {
    if (!previousOwners.has(task.id)) continue
    const before = previousOwners.get(task.id) ?? null
    const after = typeof task.ownerId === 'string' && task.ownerId.length > 0 ? task.ownerId : null
    if (!before || !after || before === after) continue
    const fromRole = roleByMember.get(before)
    const toRole = roleByMember.get(after)
    if (!fromRole || !toRole || fromRole.id === toRole.id) continue
    candidates.push({ taskId: task.id, from: before, to: after, fromRole, toRole })
  }
  if (candidates.length === 0) return null
  candidates.sort((a, b) => (a.taskId < b.taskId ? -1 : a.taskId > b.taskId ? 1 : 0))
  return candidates[0]
}

interface NodePosition {
  role: Stage3Role
  x: number
  y: number
}

function layoutNodes(template: Stage3Template): NodePosition[] {
  const roles = template.roles ?? []
  const width = 760
  const leadIndex = roles.findIndex((role) => role.lead)
  const lead = leadIndex >= 0 ? roles[leadIndex] : roles[0]
  const rest = roles.filter((role) => role !== lead)
  const columns = rest.length <= 4 ? 2 : 3
  const rows = Math.max(1, Math.ceil(rest.length / columns))
  const positions: NodePosition[] = []
  if (lead) positions.push({ role: lead, x: width / 2, y: 52 })
  rest.forEach((role, index) => {
    const column = index % columns
    const row = Math.floor(index / columns)
    const slotWidth = width / columns
    positions.push({
      role,
      x: slotWidth * column + slotWidth / 2,
      y: 200 + row * 118 + (rows > 1 && column === columns - 1 && rest.length % columns === 1 ? 0 : 0),
    })
  })
  return positions
}

function NodeCard({
  role,
  member,
  selected,
  onSelect,
  onOpenMember,
  compact = false,
}: {
  role: Stage3Role
  member?: NativeMember
  selected: boolean
  onSelect: () => void
  onOpenMember?: () => void
  compact?: boolean
}) {
  return (
    <div
      className={`no996-s3-node${selected ? ' is-selected' : ''}${compact ? ' is-compact' : ''}`}
      data-stage3-role-node={role.id}
      data-stage3-selected={selected ? 'true' : 'false'}
    >
      <button
        type="button"
        className="no996-s3-node__main"
        onClick={onSelect}
        aria-pressed={selected}
        aria-label={`选择岗位 ${role.name}`}
      >
        <span className="no996-s3-node__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
        <span className="no996-s3-node__text">
          <strong>{role.name}</strong>
          <small>{member ? `成员 ${member.label || member.name || member.id.slice(0, 8)}` : '预设岗位 · 未启动'}</small>
        </span>
        {role.reviewer ? <span className="no996-s3-tag no996-s3-tag--review">独立审核</span> : null}
      </button>
      {member && onOpenMember ? (
        <button
          type="button"
          className="no996-s3-node__open"
          onClick={onOpenMember}
          data-stage3-open-member={member.id}
          title={`打开与 ${member.label || member.name || '成员'} 的原生对话`}
        >
          对话
        </button>
      ) : null}
    </div>
  )
}

export function Stage3Home({ openConversation, openPlugins, sessions, uiWorkspace }: Stage3HomeProps) {
  const [templates, setTemplates] = useState<Stage3Template[]>([])
  const [state, setState] = useState<Stage3State | null>(null)
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('')
  const [mode, setMode] = useState<Stage3Mode>('plane')
  const [selectedRoleId, setSelectedRoleId] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [adopting, setAdopting] = useState(false)
  const [adoptError, setAdoptError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [showArchitectures, setShowArchitectures] = useState(false)
  const [rootSessions, setRootSessions] = useState<SessionSummaryLite[]>([])
  const [boundSessionId, setBoundSessionId] = useState<string>('')
  const [projection, setProjection] = useState<{ enabled: boolean; tasks: NativeTask[]; members: NativeMember[] } | null>(null)
  const [projectionError, setProjectionError] = useState<string | null>(null)
  const [projectionLoading, setProjectionLoading] = useState(false)
  const [pendingTransfer, setPendingTransfer] = useState<Stage3TransferEvent | null>(null)
  const [acceptedTransfer, setAcceptedTransfer] = useState<Stage3TransferEvent | null>(null)
  const [instruction, setInstruction] = useState('')
  const [delivery, setDelivery] = useState<'queue' | 'steer'>('queue')
  const [sending, setSending] = useState(false)
  const [promptReceipt, setPromptReceipt] = useState<string | null>(null)
  const [promptError, setPromptError] = useState<string | null>(null)
  const aliveRef = useRef(true)
  const loadSeqRef = useRef(0)
  const projectionSeqRef = useRef(0)
  const previousProjectionRef = useRef<ProjectionBaseline | null>(null)
  const pendingTransferRef = useRef<Stage3TransferEvent | null>(null)
  const transferSeqRef = useRef(0)
  const templateRef = useRef<{ id: string; roles: Stage3Role[] }>({ id: '', roles: [] })
  const modeButtonRefs = useRef<Partial<Record<Stage3Mode, HTMLButtonElement | null>>>({})

  useEffect(() => {
    aliveRef.current = true
    return () => { aliveRef.current = false }
  }, [])

  const loadBootstrap = useCallback(async () => {
    const seq = ++loadSeqRef.current
    setLoading(true)
    setLoadError(null)
    try {
      const [listed, current] = await Promise.all([getTemplates(), getStage3State()])
      if (!aliveRef.current || seq !== loadSeqRef.current) return
      const nextTemplates = Array.isArray(listed?.templates) ? listed.templates : []
      setTemplates(nextTemplates)
      setState(current)
      setSelectedTemplateId(current?.adoptedTemplateId || listed?.defaultTemplateId || nextTemplates[0]?.id || '')
      setLoading(false)
    } catch (error) {
      if (!aliveRef.current || seq !== loadSeqRef.current) return
      setLoadError(errorText(error))
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadBootstrap() }, [loadBootstrap])

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  )
  const adoptedTemplate = useMemo(
    () => templates.find((template) => template.id === state?.adoptedTemplateId) ?? null,
    [templates, state?.adoptedTemplateId],
  )
  const isPreview = !state?.adoptedTemplateId || state.adoptedTemplateId !== selectedTemplateId
  const roles = selectedTemplate?.roles ?? []
  templateRef.current = { id: selectedTemplateId, roles }
  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles.find((role) => role.lead) ?? roles[0] ?? null
  const members = projection?.members ?? []
  const tasks = projection?.tasks ?? []
  const matchedMemberIds = useMemo(() => {
    const ids = new Set<string>()
    for (const role of roles) {
      const member = matchMember(role, members)
      if (member) ids.add(member.id)
    }
    return ids
  }, [roles, members])
  const unassignedMembers = members.filter((member) => !matchedMemberIds.has(member.id))

  const clearTransferState = useCallback(() => {
    previousProjectionRef.current = null
    pendingTransferRef.current = null
    setPendingTransfer(null)
    setAcceptedTransfer(null)
  }, [])

  // A different bound session or template preview starts a fresh baseline: old
  // pending events and old owner snapshots must never leak across the switch.
  useEffect(() => {
    clearTransferState()
  }, [boundSessionId, selectedTemplateId, clearTransferState])

  useEffect(() => {
    if (roles.length === 0) { setSelectedRoleId(''); return }
    if (!roles.some((role) => role.id === selectedRoleId)) {
      setSelectedRoleId((roles.find((role) => role.lead) ?? roles[0]).id)
    }
  }, [roles, selectedRoleId])

  const refreshSessions = useCallback(() => {
    const next = readRootSessions(sessions)
    setRootSessions(next)
    setBoundSessionId((current) => {
      if (current && next.some((row) => row.id === current)) return current
      return next[0]?.id ?? ''
    })
  }, [sessions])

  useEffect(() => {
    refreshSessions()
    if (!sessions?.list?.subscribe) return undefined
    let unsubscribe: (() => void) | undefined
    try {
      unsubscribe = sessions.list.subscribe(() => refreshSessions())
    } catch {
      unsubscribe = undefined
    }
    const timer = setInterval(refreshSessions, 2500)
    return () => {
      clearInterval(timer)
      try { unsubscribe?.() } catch { /* ignore */ }
    }
  }, [sessions, refreshSessions])

  const refreshProjection = useCallback(async () => {
    const seq = ++projectionSeqRef.current
    if (!boundSessionId) {
      previousProjectionRef.current = null
      setProjection(null)
      setProjectionError(null)
      setProjectionLoading(false)
      return
    }
    setProjectionLoading(true)
    try {
      const next = await getTeamProjection(boundSessionId)
      if (!aliveRef.current || seq !== projectionSeqRef.current) return
      const template = templateRef.current
      const candidate = detectOwnerTransfer(previousProjectionRef.current, {
        sessionId: boundSessionId,
        templateId: template.id,
        enabled: next.enabled === true,
        tasks: next.tasks,
        members: next.members,
        roles: template.roles,
      })
      // Only a successful official snapshot advances the baseline. Failed
      // refreshes keep the previous baseline and never fabricate a transfer.
      previousProjectionRef.current = {
        sessionId: boundSessionId,
        templateId: template.id,
        enabled: next.enabled === true,
        tasks: next.tasks.map((task) => ({
          id: task.id,
          ownerId: typeof task.ownerId === 'string' && task.ownerId.length > 0 ? task.ownerId : null,
        })),
      }
      if (candidate) {
        const event: Stage3TransferEvent = {
          from: candidate.from,
          to: candidate.to,
          seq: ++transferSeqRef.current,
          taskId: candidate.taskId,
          fromRoleId: candidate.fromRole.id,
          toRoleId: candidate.toRole.id,
          fromRoleName: candidate.fromRole.name,
          toRoleName: candidate.toRole.name,
        }
        pendingTransferRef.current = event
        setPendingTransfer(event)
        if (typeof console !== 'undefined') {
          try {
            console.info(`[no996-stage3] owner transfer observed ${JSON.stringify({
              seq: event.seq,
              taskId: event.taskId,
              from: event.from,
              to: event.to,
              fromRoleId: event.fromRoleId,
              toRoleId: event.toRoleId,
            })}`)
          } catch { /* logging must never break the projection update */ }
        }
      }
      setProjection(next)
      setProjectionError(null)
    } catch (error) {
      if (!aliveRef.current || seq !== projectionSeqRef.current) return
      setProjectionError(errorText(error))
    } finally {
      if (aliveRef.current && seq === projectionSeqRef.current) setProjectionLoading(false)
    }
  }, [boundSessionId])

  useEffect(() => {
    void refreshProjection()
    if (!boundSessionId) return undefined
    const timer = setInterval(() => { void refreshProjection() }, 4000)
    return () => clearInterval(timer)
  }, [boundSessionId, refreshProjection])

  const openMember = useCallback((memberId: string) => {
    try {
      if (typeof uiWorkspace?.openSession === 'function') {
        uiWorkspace.openSession(memberId)
        return
      }
    } catch {
      // Fall through to the native conversation panel when direct navigation is unavailable.
    }
    openConversation()
  }, [uiWorkspace, openConversation])

  // Island notifies this only after it accepted the transfer for two seated
  // members. Until then the event stays pending (and never claims playback).
  const acceptIslandTransfer = useCallback((transfer: { from: string; to: string; seq: number }) => {
    const current = pendingTransferRef.current
    if (!current || current.seq !== transfer.seq || current.from !== transfer.from || current.to !== transfer.to) return
    pendingTransferRef.current = null
    setPendingTransfer(null)
    setAcceptedTransfer(current)
  }, [])

  const selectTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId)
    setNotice(null)
    setAdoptError(null)
    const next = templates.find((template) => template.id === templateId)
    const nextRole = next?.roles.find((role) => role.lead) ?? next?.roles[0]
    setSelectedRoleId(nextRole?.id ?? '')
    setShowArchitectures(false)
  }

  const onAdopt = async () => {
    if (!selectedTemplateId || adopting) return
    setAdopting(true)
    setAdoptError(null)
    setNotice(null)
    try {
      const result = await adoptTemplate(selectedTemplateId)
      if (!aliveRef.current) return
      setState(result.state)
      setNotice(
        result.changed
          ? `已采用「${selectedTemplate?.name ?? selectedTemplateId}」并保存到当前空间，共 ${result.state.presetIds.length} 个岗位预设映射。预览不等于已启动成员或已发生模型调用。`
          : `当前空间已采用「${selectedTemplate?.name ?? selectedTemplateId}」，未重复写入。`,
      )
    } catch (error) {
      if (aliveRef.current) setAdoptError(errorText(error))
    } finally {
      if (aliveRef.current) setAdopting(false)
    }
  }

  const sample = selectedTemplate ? SAMPLE_TASKS[selectedTemplate.id] : undefined
  const detail = selectedRole ? safeRole(selectedRole) : null
  const selectedMember = selectedRole ? matchMember(selectedRole, members) : undefined
  const nodes = selectedTemplate ? layoutNodes(selectedTemplate) : []
  const roleById = new Map(roles.map((role) => [role.id, role]))

  useEffect(() => {
    setInstruction('')
    setPromptReceipt(null)
    setPromptError(null)
  }, [selectedRole?.id, selectedMember?.id])

  const sendTargeted = async () => {
    const member = selectedMember
    const text = instruction.trim()
    if (!member || text.length === 0 || sending) return
    setSending(true)
    setPromptError(null)
    setPromptReceipt(null)
    try {
      const receipt = await directMemberPrompt(member.id, text, delivery)
      if (!aliveRef.current) return
      setPromptReceipt(receipt.messageId)
      setInstruction('')
      void refreshProjection()
    } catch (sendError) {
      if (aliveRef.current) setPromptError(errorText(sendError))
    } finally {
      if (aliveRef.current) setSending(false)
    }
  }

  return (
    <section
      className="no996-wb no996-s3"
      data-no996-brand-root=""
      data-stage3-root=""
      aria-label="不加班 · 工作台首页"
      data-stage3-transfer-pending={pendingTransfer ? 'true' : undefined}
      data-stage3-transfer-pending-seq={pendingTransfer ? pendingTransfer.seq : undefined}
      data-stage3-transfer-pending-from={pendingTransfer ? pendingTransfer.from : undefined}
      data-stage3-transfer-pending-to={pendingTransfer ? pendingTransfer.to : undefined}
      data-stage3-transfer-pending-task={pendingTransfer ? pendingTransfer.taskId : undefined}
      data-stage3-transfer-accepted={acceptedTransfer ? 'true' : undefined}
      data-stage3-transfer-from={acceptedTransfer ? acceptedTransfer.from : undefined}
      data-stage3-transfer-to={acceptedTransfer ? acceptedTransfer.to : undefined}
      data-stage3-transfer-seq={acceptedTransfer ? acceptedTransfer.seq : undefined}
      data-stage3-transfer-task={acceptedTransfer ? acceptedTransfer.taskId : undefined}
      data-stage3-transfer-from-role={acceptedTransfer ? acceptedTransfer.fromRoleId : undefined}
      data-stage3-transfer-to-role={acceptedTransfer ? acceptedTransfer.toRoleId : undefined}
    >
      <div className="no996-s3__inner">
        <header className="no996-s3__top">
          <div className="no996-s3__titleBlock">
            <span className="no996-s3__eyebrow">不加班 AI 工作台 · 首页</span>
            <h1 className="no996-s3__title">{selectedTemplate?.name ?? (loading ? '正在读取组织架构…' : '工作台首页')}</h1>
            <p className="no996-s3__sub">
              {selectedTemplate?.tagline || selectedTemplate?.description || '一个团队、一块共享任务板、一条原生执行链。'}
            </p>
          </div>
          <div className="no996-s3__topActions">
            <button
              type="button"
              className="no996-s3__btn"
              data-stage3-action="toggle-architectures"
              aria-expanded={showArchitectures}
              onClick={() => setShowArchitectures((value) => !value)}
            >
              {showArchitectures ? '收起架构' : '换架构'}
            </button>
            <button
              type="button"
              className="no996-s3__btn no996-s3__btn--primary"
              data-stage3-action="adopt"
              disabled={adopting || loading || !selectedTemplate}
              onClick={() => void onAdopt()}
            >
              {adopting ? '保存中…' : state?.adoptedTemplateId === selectedTemplateId ? '已采用 · 当前架构' : '采用并生成岗位预设'}
            </button>
            <button type="button" className="no996-s3__btn no996-s3__btn--ghost" data-no996-action="open-plugins" onClick={openPlugins}>
              管理插件
            </button>
          </div>
        </header>

        <div className="no996-s3__banners">
          <span
            className={`no996-s3__badge${isPreview ? ' is-preview' : ' is-adopted'}`}
            data-stage3-adoption={isPreview ? 'preview' : 'adopted'}
          >
            {isPreview ? '推荐预览 · 尚未采用' : '已采用 · 当前空间配置'}
          </span>
          {state?.adoptedTemplateId ? (
            <span className="no996-s3__muted" data-stage3-adopted-name>
              当前已采用：{adoptedTemplate?.name ?? state.adoptedTemplateId}
            </span>
          ) : (
            <span className="no996-s3__muted">尚未采用任何架构；切架构只预览，不写配置也不启动模型。</span>
          )}
          <span className="no996-s3__muted">{roles.length} 个 AI 岗位 · 预设包映射 {state?.presetIds?.length ?? 0} 项（当前已采用）</span>
        </div>

        <ProvidersHomeSummary />

        {notice ? <div className="no996-s3__notice" role="status" data-stage3-notice="">{notice}</div> : null}
        {adoptError ? <div className="no996-s3__error" role="alert" data-stage3-adopt-error="">采用失败：{adoptError}</div> : null}
        {pendingTransfer ? (
          <div
            className="no996-s3__notice"
            role="status"
            aria-live="polite"
            data-stage3-transfer-pending-note=""
            data-stage3-transfer-note-seq={pendingTransfer.seq}
          >
            观测到任务交接：{pendingTransfer.fromRoleName} → {pendingTransfer.toRoleName}（seq {pendingTransfer.seq}，尚未在 3D 工位确认展示；进入「3D 工位」后由小岛消费一次）
          </div>
        ) : null}
        {acceptedTransfer ? (
          <div
            className="no996-s3__notice"
            role="status"
            aria-live="polite"
            data-stage3-transfer-status=""
            data-stage3-transfer-status-seq={acceptedTransfer.seq}
          >
            已观测任务交接：{acceptedTransfer.fromRoleName} → {acceptedTransfer.toRoleName}
          </div>
        ) : null}
        {loadError ? (
          <div className="no996-s3__error" role="alert" data-stage3-load-error="">
            读取组织模板失败：{loadError}
            <button type="button" className="no996-s3__link" onClick={() => void loadBootstrap()}>重试</button>
          </div>
        ) : null}

        {showArchitectures ? (
          <div className="no996-s3__architectures" data-stage3-architectures="" role="group" aria-label="五套组织架构预览">
            {templates.map((template) => (
              <button
                key={template.id}
                type="button"
                className={`no996-s3__archCard${template.id === selectedTemplateId ? ' is-selected' : ''}`}
                data-stage3-template-card={template.id}
                onClick={() => selectTemplate(template.id)}
                aria-pressed={template.id === selectedTemplateId}
              >
                <span className="no996-s3__archTop">
                  <strong>{template.name}</strong>
                  <span>{template.aiCount ?? template.roles.length} 岗</span>
                </span>
                <span className="no996-s3__archDesc">{template.tagline || template.description}</span>
                <span className="no996-s3__archMeta">
                  {state?.adoptedTemplateId === template.id ? '当前已采用' : template.id === selectedTemplateId ? '正在预览' : '点击预览'}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="no996-s3__toolbar">
          <div className="no996-s3__modes" role="tablist" aria-label="三种展示模式">
            {MODE_LABELS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                ref={(element) => { modeButtonRefs.current[item.id] = element }}
                aria-selected={mode === item.id}
                tabIndex={mode === item.id ? 0 : -1}
                className={`no996-s3__mode${mode === item.id ? ' is-active' : ''}`}
                data-stage3-mode-tab={item.id}
                onClick={() => setMode(item.id)}
                onKeyDown={(event) => {
                  let nextIndex = -1
                  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % MODE_LABELS.length
                  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + MODE_LABELS.length) % MODE_LABELS.length
                  else if (event.key === 'Home') nextIndex = 0
                  else if (event.key === 'End') nextIndex = MODE_LABELS.length - 1
                  if (nextIndex < 0) return
                  event.preventDefault()
                  const next = MODE_LABELS[nextIndex]
                  setMode(next.id)
                  modeButtonRefs.current[next.id]?.focus()
                }}
                title={item.hint}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="no996-s3__sessionBar">
            <label className="no996-s3__sessionLabel">
              <span>主会话</span>
              <select
                className="no996-s3__select"
                data-stage3-session-select=""
                value={boundSessionId}
                onChange={(event) => { setBoundSessionId(event.target.value); setProjection(null); setProjectionError(null) }}
                aria-label="选择绑定原生主会话"
              >
                <option value="">未绑定（仅预览，不读取任务）</option>
                {rootSessions.map((session) => (
                  <option key={session.id} value={session.id}>
                    {(session.displayTitle || session.title || session.id).slice(0, 34)}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={openConversation} data-no996-action="open-conversation">
              打开原生对话
            </button>
          </div>
        </div>

        <div className="no996-s3__stateLine" role="status" data-stage3-team-state={projectionError ? 'error' : projection?.enabled ? 'enabled' : boundSessionId ? 'disabled' : 'unbound'}>
          {!boundSessionId ? (
            <span>未绑定主会话：三视图只展示「{selectedTemplate?.name ?? '架构'}」的推荐岗位预览，不显示真实任务或成员。</span>
          ) : projectionError ? (
            <span className="no996-s3__warn">读取原生团队投影失败：{projectionError}（可重试，页面不会伪造状态）</span>
          ) : projectionLoading && !projection ? (
            <span>正在读取原生 Agent Teams 投影…</span>
          ) : projection?.enabled ? (
            <span className="no996-s3__ok">原生 Agent Teams 已开启 · 读取到 {members.length} 个成员、{tasks.length} 个共享任务。</span>
          ) : (
            <span>当前主会话尚未开启官方 Agent Teams；可在官方对话的模型/推理菜单开启。三视图不会伪造成员、任务或进度。</span>
          )}
          {boundSessionId ? (
            <span className="no996-s3__sessionId" data-stage3-bound-session={boundSessionId}>会话 {boundSessionId}</span>
          ) : null}
        </div>

        <div className="no996-s3__body">
          <div className="no996-s3__stage" data-stage3-mode={mode}>
            {mode === 'plane' ? (
              <div className="no996-s3-plane" data-stage3-plane="">
                <div className="no996-s3-plane__canvas" style={{ minHeight: Math.max(330, 220 + Math.ceil(Math.max(0, roles.length - 1) / (roles.length > 4 ? 3 : 2)) * 118) }}>
                  <svg className="no996-s3-plane__edges" viewBox="0 0 760 520" preserveAspectRatio="none" aria-hidden="true">
                    {nodes.map((node) => {
                      const manager = roleById.get(node.role.managerId ?? '')
                      const managerNode = nodes.find((item) => item.role === manager) ?? (node.role.lead ? null : nodes.find((item) => item.role.lead))
                      if (!managerNode || managerNode === node) return null
                      return (
                        <line
                          key={`edge-${managerNode.role.id}-${node.role.id}`}
                          x1={managerNode.x}
                          y1={managerNode.y + 28}
                          x2={node.x}
                          y2={node.y - 28}
                          stroke="currentColor"
                          strokeWidth="1.4"
                        />
                      )
                    })}
                  </svg>
                  {nodes.map((node) => (
                    <div
                      key={node.role.id}
                      className="no996-s3-plane__slot"
                      style={{ left: `${(node.x / 760) * 100}%`, top: node.y - 28 }}
                    >
                      <NodeCard
                        role={node.role}
                        member={matchMember(node.role, members)}
                        selected={selectedRole?.id === node.role.id}
                        onSelect={() => setSelectedRoleId(node.role.id)}
                        onOpenMember={matchMember(node.role, members) ? () => openMember(matchMember(node.role, members)!.id) : undefined}
                      />
                    </div>
                  ))}
                </div>
                <div className="no996-s3-board" data-stage3-board="">
                  <div className="no996-s3-board__head">
                    <div>
                      <span className="no996-s3__label">共享任务板</span>
                      <small>{isPreview ? '示例（尚未采用/启动）' : projection?.enabled ? '原生 Agent Teams 投影只读' : '未连接真实任务'}</small>
                    </div>
                    <span className="no996-s3__counter" data-stage3-task-count={tasks.length}>{tasks.length} 个真实任务</span>
                  </div>
                  {projection?.enabled && tasks.length > 0 ? (
                    <ul className="no996-s3-board__list" data-stage3-task-list="">
                      {tasks.map((task) => (
                        <li key={task.id} className="no996-s3-task" data-stage3-task-id={task.id} data-stage3-task-status={task.status ?? ''}>
                          <div className="no996-s3-task__top">
                            <strong>{task.subject || task.id}</strong>
                            <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>{STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}</span>
                          </div>
                          <p>{task.description || '（无任务描述）'}</p>
                          <div className="no996-s3-task__meta">
                            <span>负责人：{task.ownerName || '未认领'}</span>
                            <span>rev {task.revision ?? '—'}</span>
                            {task.writeScopes && task.writeScopes.length > 0 ? <span>范围：{task.writeScopes.join('、')}</span> : null}
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : isPreview && sample ? (
                    <div className="no996-s3-sample" data-stage3-sample-task="">
                      <span className="no996-s3-tag no996-s3-tag--sample">示例 · 未启动</span>
                      <strong>{sample.title}</strong>
                      <p>{sample.detail}</p>
                      <span className="no996-s3__muted">示例不是运行记录，不会发送消息或写入任务。</span>
                    </div>
                  ) : (
                    <div className="no996-s3-board__empty" data-stage3-board-empty="">
                      <strong>{projection?.enabled ? '当前主会话还没有共享任务' : '还没有可读取的原生团队任务'}</strong>
                      <p>
                        {projection?.enabled
                          ? '在官方对话中让模型用 team_task_create 创建任务并分派给成员后，这里会按原生投影只读展示。'
                          : '先在官方对话中启用 Agent Teams 并创建主任务；工作台不另建可写任务库，也不会模拟进度。'}
                      </p>
                      <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={openConversation}>去原生对话</button>
                    </div>
                  )}
                  <div className="no996-s3-board__legend">
                    <span>只读投影：`agentTeam.tasks`</span>
                    <span>写任务仅经官方模型工具</span>
                    {unassignedMembers.length > 0 ? (
                      <span className="no996-s3__warn" data-stage3-unassigned-members={unassignedMembers.length}>
                        未映射岗位的成员：{unassignedMembers.map((member) => member.label || member.name || member.id.slice(0, 8)).join('、')}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {mode === 'island' ? (
              <Stage3Island
                template={selectedTemplate}
                roles={roles}
                members={members}
                selectedRoleId={selectedRole?.id}
                isPreview={isPreview}
                onSelectRole={setSelectedRoleId}
                onOpenMember={openMember}
                transfer={pendingTransfer ?? undefined}
                onTransfer={acceptIslandTransfer}
              />
            ) : null}

            {mode === 'group' ? (
              <div className="no996-s3-group" data-stage3-group="">
                <div className="no996-s3-group__members" role="group" aria-label="群成员">
                  <span className="no996-s3__label">当前团队岗位</span>
                  {roles.map((role) => {
                    const member = matchMember(role, members)
                    return (
                      <button
                        key={role.id}
                        type="button"
                        className={`no996-s3-memberChip${selectedRole?.id === role.id ? ' is-selected' : ''}`}
                        data-stage3-group-member={role.id}
                        onClick={() => setSelectedRoleId(role.id)}
                        aria-pressed={selectedRole?.id === role.id}
                      >
                        <span className="no996-s3-node__avatar" aria-hidden="true">{role.name.slice(0, 1)}</span>
                        <span>{role.name}</span>
                        <small>{member ? (member.label || member.name || '已启动') : '未启动'}</small>
                      </button>
                    )
                  })}
                </div>
                <div className="no996-s3-group__feed">
                  <div className="no996-s3-board__head">
                    <div>
                      <span className="no996-s3__label">工作群 · 交接与成果</span>
                      <small>仅展示官方投影可读的任务/成员；不伪造聊天记录或发送回执</small>
                    </div>
                    {selectedRole ? (
                      <span className="no996-s3-recipient" data-stage3-recipient={selectedRole.id}>
                        当前选中：{selectedRole.name}{selectedMember ? `（成员 ${selectedMember.label || selectedMember.name || selectedMember.id.slice(0, 8)}）` : '（未启动）'}
                      </span>
                    ) : null}
                  </div>
                  {projection?.enabled && tasks.length > 0 ? (
                    <ul className="no996-s3-group__tasks">
                      {tasks.map((task) => (
                        <li key={task.id} className="no996-s3-handoff" data-stage3-handoff-task={task.id}>
                          <span className={`no996-s3-status is-${task.status ?? 'unknown'}`}>{STATUS_LABEL[task.status ?? ''] ?? task.status ?? '未知'}</span>
                          <div>
                            <strong>{task.subject || task.id}</strong>
                            <p>负责人：{task.ownerName || '未认领'} · 修订 rev {task.revision ?? '—'}</p>
                            <p>{task.description || '（无交接描述）'}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : isPreview && sample ? (
                    <div className="no996-s3-sample">
                      <span className="no996-s3-tag no996-s3-tag--sample">示例预览 · 未启动</span>
                      <strong>{sample.title}</strong>
                      <p>{sample.detail}</p>
                    </div>
                  ) : (
                    <div className="no996-s3-board__empty">
                      <strong>{projection?.enabled ? '还没有可见的任务交接' : '未绑定已开启 Agent Teams 的主会话'}</strong>
                      <p>原生不解析文本 @，也没有群聊广播。请从上方明确选中一个岗位/成员，再从右侧打开与该成员的原生对话；无 @ 或明确切回总指挥才走主会话。</p>
                      <button type="button" className="no996-s3__btn no996-s3__btn--small" onClick={openConversation}>打开主会话</button>
                    </div>
                  )}
                  <div className="no996-s3-group__note">
                    提示：当前官方投影只读共享任务与成员目录，没有群聊消息时间线；实际成员对话请在各自原生子会话查看。
                  </div>
                </div>
                <CollaborationPanel
                  template={selectedTemplate}
                  templates={templates}
                  roles={roles}
                  members={members}
                  tasks={tasks}
                  projectionEnabled={projection?.enabled === true}
                  boundSessionId={boundSessionId}
                  selectedRole={selectedRole}
                  selectedMember={selectedMember}
                  refreshProjection={refreshProjection}
                />
              </div>
            ) : null}
          </div>

          <aside className="no996-s3-detail" data-stage3-detail="" aria-label="岗位详情">
            {selectedRole && detail ? (
              <>
                <div className="no996-s3-detail__head">
                  <span className="no996-s3-detail__avatar" aria-hidden="true">{selectedRole.name.slice(0, 1)}</span>
                  <div>
                    <span className="no996-s3__label">岗位详情</span>
                    <h2>{selectedRole.name}</h2>
                    <p>{selectedMember ? `已匹配成员：${selectedMember.label || selectedMember.name || selectedMember.id}` : '预设岗位 · 未启动（不虚构在线）'}</p>
                  </div>
                </div>
                <div className="no996-s3-detail__chips">
                  {selectedRole.lead ? <span className="no996-s3-tag">总指挥 / 负责人</span> : null}
                  {selectedRole.reviewer ? <span className="no996-s3-tag no996-s3-tag--review">独立审核</span> : null}
                  <span className="no996-s3-tag">工位 #{typeof selectedRole.workstation === 'number' ? selectedRole.workstation + 1 : '—'}</span>
                  {selectedRole.presetId ? <span className="no996-s3-tag no996-s3-tag--preset">{selectedRole.presetId}</span> : null}
                </div>
                <div className="no996-s3-detail__section">
                  <h3>职责</h3>
                  <p>{detail.duty}</p>
                </div>
                <div className="no996-s3-detail__grid">
                  <div>
                    <h3>输入</h3>
                    <ul>{detail.inputs.length ? detail.inputs.map((item, index) => <li key={`in-${index}`}>{item}</li>) : <li>待补充</li>}</ul>
                  </div>
                  <div>
                    <h3>交付物</h3>
                    <ul>{detail.outputs.length ? detail.outputs.map((item, index) => <li key={`out-${index}`}>{item}</li>) : <li>待补充</li>}</ul>
                  </div>
                  <div>
                    <h3>工具</h3>
                    <ul>{detail.tools.length ? detail.tools.map((item, index) => <li key={`tool-${index}`}>{item}</li>) : <li>按当前空间授权</li>}</ul>
                  </div>
                  <div>
                    <h3>验收</h3>
                    <ul>{detail.acceptance.length ? detail.acceptance.map((item, index) => <li key={`ac-${index}`}>{item}</li>) : <li>按交付合同验收</li>}</ul>
                  </div>
                </div>
                <div className="no996-s3-detail__section">
                  <h3>交接对象</h3>
                  <p>{detail.handoffTo.length ? detail.handoffTo.map((id) => roleById.get(id)?.name ?? id).join('、') : '由总指挥按任务需要分派'}</p>
                </div>
                <div className="no996-s3-detail__actions">
                  {selectedMember ? (
                    <button
                      type="button"
                      className="no996-s3__btn no996-s3__btn--primary"
                      data-stage3-open-selected-member={selectedMember.id}
                      onClick={() => openMember(selectedMember.id)}
                    >
                      打开与 {selectedMember.label || selectedMember.name || '成员'} 的原生对话
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="no996-s3__btn no996-s3__btn--primary"
                      data-stage3-open-main-conversation=""
                      onClick={openConversation}
                    >
                      到原生会话发起任务
                    </button>
                  )}
                  <span className="no996-s3__muted">
                    {selectedMember
                      ? '查看或继续该成员对话不会自动发送消息；定向修改仍走官方成员会话。'
                      : isPreview
                        ? '当前是推荐预览；采用架构并启动任务前不会创建成员或发送模型请求。'
                        : '该岗位尚未绑定成员；请先在官方主会话中按需要派发。'}
                  </span>
                  {selectedMember ? (
                    <div className="no996-s3-target" data-stage3-targeted="" data-stage3-targeted-member={selectedMember.id}>
                      <div className="no996-s3-target__head">
                        <strong>定向修改 / 审核返工</strong>
                        <span>仅发送给 {selectedMember.label || selectedMember.name || '该成员'}</span>
                      </div>
                      <p className="no996-s3-target__note">明确发给选中成员，不是群发；不会按文本 @ 猜人，也不会自动改投总指挥。实际任务变更以官方投影或成员原生对话为准。</p>
                      <label className="no996-s3-target__label">
                        <span>修改要求 / 退回原因</span>
                        <textarea
                          className="no996-s3-target__input"
                          data-stage3-targeted-input=""
                          value={instruction}
                          onChange={(event) => setInstruction(event.target.value)}
                          rows={3}
                          maxLength={2000}
                          placeholder="写清任务、要改的事实/版本/验收项与退回原因；只有收到官方受理回执才显示已受理。"
                          disabled={sending}
                        />
                      </label>
                      <div className="no996-s3-target__row">
                        <label>
                          <span>投递方式</span>
                          <select
                            className="no996-s3-target__select"
                            data-stage3-targeted-delivery=""
                            value={delivery}
                            onChange={(event) => setDelivery(event.target.value === 'steer' ? 'steer' : 'queue')}
                            disabled={sending}
                          >
                            <option value="queue">queue · 成员忙时排队</option>
                            <option value="steer">steer · 优先转向</option>
                          </select>
                        </label>
                        <button
                          type="button"
                          className="no996-s3__btn no996-s3__btn--primary"
                          data-stage3-targeted-send=""
                          disabled={sending || instruction.trim().length === 0}
                          onClick={() => void sendTargeted()}
                        >
                          {sending ? '发送中…' : '定向发送修改要求'}
                        </button>
                      </div>
                      {promptReceipt ? (
                        <div className="no996-s3-target__receipt" role="status" data-stage3-targeted-receipt={promptReceipt}>
                          官方已受理 · 回执 {promptReceipt} · 仅确认进入该成员收件箱，结果请查看任务投影或成员对话。
                        </div>
                      ) : null}
                      {promptError ? (
                        <div className="no996-s3-target__error" role="alert" data-stage3-targeted-error="">发送失败：{promptError}</div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <div className="no996-s3-detail__empty">
                <strong>选择一个岗位</strong>
                <p>从平面指挥、3D 工位或工作群中选择岗位，查看职责、输入、交付物、验收与允许的工具。</p>
              </div>
            )}
          </aside>
        </div>

        <footer className="no996-s3__foot">
          <span>不加班 AI 工作台 · 三视图共用同一岗位选择与原生主会话</span>
          <span>所有真实任务/成员来自官方 Agent Teams 投影；未连接时只显示明确的预览或空态。</span>
          <button type="button" className="no996-s3__link" onClick={openPlugins}>管理插件</button>
        </footer>
      </div>
    </section>
  )
}
