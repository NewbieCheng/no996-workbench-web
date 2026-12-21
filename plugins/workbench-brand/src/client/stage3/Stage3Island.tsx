import { Component, useEffect, useMemo, useRef, useState, type ErrorInfo, type ReactNode } from 'react'
import { Island } from './island/Island.tsx'
import islandCss from './island/island.css'
import { visibleSeats } from './island/runtime.ts'
import type {
  IslandActivityInput, IslandBindingInput, IslandMemberIdentityInput, IslandTaskInput, IslandWorkSnapshot,
} from './island/runtime.ts'
import type { IslandMember } from './island/seating.ts'
import type { NativeMember, Stage3Role, Stage3Template } from './api.ts'
import type { OrchestrationSnapshot } from './orchestration/types.ts'

export interface Stage3IslandProps {
  template: Stage3Template | null
  roles: Stage3Role[]
  members: NativeMember[]
  selectedRoleId?: string
  isPreview: boolean
  onSelectRole: (roleId: string) => void
  onActivateRole?: (roleId: string) => void
  onOpenMember: (memberId: string) => void
  /** Observed owner handoff (member ids) to forward to the first-version island. */
  transfer?: Stage3Transfer
  /** Called by the island only after it accepts a valid transfer for visible seats. */
  onTransfer?: (transfer: Stage3Transfer) => void

  /* ----------------------------------------------------------------------
   * Explicit adoption / binding / real-work inputs (optional, fail-closed).
   *
   * Old callers that only pass the props above are safe: with no explicit
   * adopted template + ready root work snapshot + verified bindings, nobody
   * is drawn. The home integration passes these fields for visibilty.
   * -------------------------------------------------------------------- */

  /** Current selected architecture is the adopted one. Defaults to `!isPreview && template != null`. */
  adopted?: boolean
  spaceId?: string | null
  /** Official root session that the tasks/projection belong to. */
  rootSessionId?: string | null
  /** Official projection snapshot status and root/template identity. */
  workSnapshot?: IslandWorkSnapshot | null
  /** Verified bindings / resolved roles from the routing core for the current root+template. */
  bindings?: readonly IslandBindingInput[] | null
  /** Official team tasks for the current root (read-only). */
  tasks?: readonly IslandTaskInput[] | null
  /** Official running/activity facts and open rework for current root. */
  activity?: IslandActivityInput | null
  /** Retry action for failed/stale work state; island never fabricates work. */
  onRetryWork?: () => void
  /** Unified orchestration snapshot (used in demo mode to drive all 7 seats & flights). */
  orchestration?: OrchestrationSnapshot
}

export interface Stage3Transfer {
  from: string
  to: string
  seq: number
}

class IslandErrorBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }
  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // The fallback keeps the real working-member list usable when WebGL or a host API is unavailable.
  }
  render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function probeWebgl(): boolean {
  if (typeof document === 'undefined') return true
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'))
  } catch {
    return false
  }
}

function memberDisplayName(member: NativeMember | undefined, role: Stage3Role | undefined, memberId: string, rootSessionId: string | null): string {
  if (member) return member.label || member.name || role?.name || memberId.slice(0, 8)
  if (role && memberId === rootSessionId) return role.name
  return role?.name || memberId.slice(0, 8)
}

function stateDescription(state: string): { headline: string; detail: string; canRetry: boolean } {
  switch (state) {
    case 'visible':
      return { headline: '有明确真实工作的在岗成员', detail: '仅绘制当前架构下已验证绑定且存在进行中/待审核/未结返工工作的成员；空岗不绘制人物、名牌、点击区、选中框或交接目标。', canRetry: false }
    case 'empty':
      return { headline: '当前没有明确进行中工作的在岗成员', detail: '完整岛与团队选择仍然保留；无工作、空闲、未采用、未绑定或示例任务不会被画成人物。', canRetry: false }
    case 'preview':
      return { headline: '架构预览不显示在岗人物', detail: '预览岗位不等于已绑定成员，也不会被画成人物或占位假人。', canRetry: false }
    case 'loading':
      return { headline: '正在读取真实工作状态', detail: '加载中不推断在线，也不绘制任何人物。', canRetry: false }
    case 'error':
      return { headline: '真实工作状态读取失败', detail: '失败时不伪造空闲或人物；修复或重试后再显示。', canRetry: true }
    case 'unbound':
      return { headline: '尚未绑定当前主会话', detail: '未绑定主会话时无法确认工作归属，不显示人物。', canRetry: false }
    case 'disabled':
      return { headline: '当前主会话未开启官方 Agent Teams', detail: '没有真实共享任务投影时，不显示人物。', canRetry: false }
    case 'stale':
      return { headline: '当前工作状态已过期', detail: '晚到的旧根或旧代际数据已被忽略，不显示人物。', canRetry: true }
    case 'unconfigured':
    default:
      return { headline: '尚未接入真实工作与绑定数据', detail: '无法确认谁在岗工作时按无人处理，不显示预设或空闲假人。', canRetry: true }
  }
}

export function Stage3Island({
  template,
  roles,
  members,
  selectedRoleId,
  isPreview,
  onSelectRole,
  onActivateRole,
  onOpenMember,
  transfer,
  onTransfer,
  adopted: adoptedProp,
  spaceId,
  rootSessionId,
  workSnapshot,
  bindings,
  tasks,
  activity,
  onRetryWork,
  orchestration,
}: Stage3IslandProps) {
  const isDemoMode = orchestration?.source === 'demo'
  const [autoRotate, setAutoRotate] = useState(isDemoMode)
  useEffect(() => {
    setAutoRotate(isDemoMode)
  }, [isDemoMode])
  const controlsRef = useRef<{ zoom(direction: number): void; reset(): void } | null>(null)
  const [dark, setDark] = useState(false)
  // Probe during the very first render: otherwise <Island> would mount for one
  // commit even without WebGL and could accept a transfer before the fallback
  // list replaces it (the fallback list must never consume/claim the event).
  const [webgl, setWebgl] = useState(probeWebgl)
  const adopted = adoptedProp ?? (!isPreview && template !== null)
  const effectiveRoles = roles.length > 0 ? roles : (template?.roles ?? [])
  const effectiveTemplateId = template?.id ?? null

  // First-version island.css is imported as text by the esbuild CSS loader. It must
  // actually be attached while this view is mounted (the source's side-effect CSS
  // import is intentionally dropped by esbuild) and removed when leaving the view.
  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const style = document.createElement('style')
    style.setAttribute('data-no996-brand-island', '')
    style.textContent = islandCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, [])

  useEffect(() => {
    const read = () => {
      try {
        const body = document.body
        const root = document.documentElement
        setDark(
          body.hasAttribute('data-ds-dark-theme') ||
          body.classList.contains('dark') ||
          root.classList.contains('dark') ||
          root.getAttribute('data-theme') === 'dark',
        )
      } catch {
        setDark(false)
      }
    }
    read()
    let observer: MutationObserver | undefined
    try {
      observer = new MutationObserver(read)
      observer.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'class', 'data-theme'] })
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] })
    } catch {
      observer = undefined
    }
    return () => observer?.disconnect()
  }, [])

  useEffect(() => {
    setWebgl(probeWebgl())
  }, [])

  const visibility = useMemo(() => visibleSeats({
    templateId: effectiveTemplateId,
    roles: effectiveRoles,
    adopted,
    isPreview,
    spaceId: spaceId ?? null,
    rootSessionId: rootSessionId ?? null,
    snapshot: workSnapshot ?? null,
    bindings: bindings ?? null,
    tasks: tasks ?? null,
    activity: activity ?? null,
    members: members as readonly IslandMemberIdentityInput[],
  }), [effectiveTemplateId, effectiveRoles, adopted, isPreview, spaceId, rootSessionId, workSnapshot, bindings, tasks, activity, members])

  const roleById = useMemo(() => new Map(effectiveRoles.map((role) => [role.id, role])), [effectiveRoles])
  const memberById = useMemo(() => new Map(members.map((member) => [member.id, member])), [members])

  const islandMembers = useMemo<IslandMember[]>(() => {
    if (isDemoMode && orchestration) {
      return orchestration.agents.slice(0, 7).map((agent, idx) => ({
        id: agent.roleId,
        label: agent.name,
        name: agent.name,
        role: agent.roleTitle,
        task: agent.currentAction,
        stationIndex: typeof agent.workstation === 'number' ? agent.workstation : idx,
        posesIndex: typeof agent.workstation === 'number' ? agent.workstation : idx,
        status: 'working',
        selected: agent.roleId === selectedRoleId,
        taskIds: agent.steps.map((s) => s.id),
      }))
    }
    return visibility.seats.map((seat) => {
      const role = roleById.get(seat.roleId)
      const member = memberById.get(seat.memberId)
      const displayName = memberDisplayName(member, role, seat.memberId, visibility.rootSessionId)
      return {
        id: seat.memberId,
        label: displayName,
        name: displayName,
        role: role?.name ?? seat.roleName,
        task: seat.taskIds.map(id => tasks?.find(task => task.id === id)?.subject || id).join('、') || undefined,
        stationIndex: seat.seatIndex,
        posesIndex: seat.seatIndex,
        status: 'working',
        selected: seat.roleId === selectedRoleId,
        taskIds: seat.taskIds,
        workReasons: seat.workReasons,
      }
    })
  }, [isDemoMode, orchestration, visibility.seats, visibility.rootSessionId, roleById, memberById, selectedRoleId, tasks])

  const selectedIslandId = useMemo(() => {
    if (!selectedRoleId) return undefined
    if (isDemoMode) return selectedRoleId
    return visibility.seats.find((seat) => seat.roleId === selectedRoleId)?.memberId
  }, [isDemoMode, visibility.seats, selectedRoleId])

  const lastClickRef = useRef<{ roleId: string; at: number } | null>(null)
  const onIslandSelect = (memberId: string) => {
    if (isDemoMode) {
      onSelectRole(memberId)
      return
    }
    const seat = visibility.seats.find((item) => item.memberId === memberId)
    if (!seat) return
    if (roleById.has(seat.roleId)) {
      const now = Date.now()
      const prev = lastClickRef.current
      lastClickRef.current = { roleId: seat.roleId, at: now }
      onSelectRole(seat.roleId)
      if (prev && prev.roleId === seat.roleId && now - prev.at <= 360) {
        onActivateRole?.(seat.roleId)
      }
      return
    }
    onOpenMember(memberId)
  }

  const description = stateDescription(visibility.state)
  const effectiveTransfer = isDemoMode ? orchestration?.activeTransfer : transfer
  const hasVisibleMember = (memberId: string) =>
    isDemoMode
      ? islandMembers.some((m) => m.id === memberId)
      : Object.prototype.hasOwnProperty.call(visibility.seatIndexByMemberId, memberId)
  const canSend = (event: Stage3Transfer) => (isDemoMode || visibility.state === 'visible') && event.from !== event.to
    && hasVisibleMember(event.from) && hasVisibleMember(event.to)
  const transferBlocked = Boolean(effectiveTransfer && !canSend(effectiveTransfer))

  // The parent consumes a handoff on acceptance. Removing the prop at that
  // instant would cancel the first-version stage's 1450ms flight before paint.
  const [flight, setFlight] = useState<{ root: typeof rootSessionId; event: Stage3Transfer }>()
  const retained = flight && flight.root === rootSessionId && canSend(flight.event) ? flight.event : undefined
  useEffect(() => {
    if (!flight) return
    if (!retained) { setFlight(undefined); return }
    const timer = window.setTimeout(() => setFlight(current => current === flight ? undefined : current), 1600)
    return () => window.clearTimeout(timer)
  }, [flight, retained])

  const retryButton = description.canRetry && onRetryWork ? (
    <button
      type="button"
      className="no996-s3__btn no996-s3__btn--small"
      data-stage3-island-retry=""
      onClick={onRetryWork}
    >
      重试读取工作状态
    </button>
  ) : null

  const fallback = (
    <div
      className="no996-s3-island__fallback"
      data-stage3-island-fallback=""
      data-stage3-island-static="true"
      data-stage3-island-state={visibility.state}
    >
      <div className="no996-s3-island__emptyScene" aria-hidden="true">
        <span>工作成员</span>
      </div>
      <div className="no996-s3-island__fallbackHead">
        <span className="no996-s3-tag no996-s3-tag--sample">3D 暂不可用 · 列表模式</span>
        <strong>{template?.name ?? '当前团队'} · {description.headline}</strong>
        <p>
          {webgl ? '场景加载失败。' : '当前浏览器不支持 WebGL。'}不加载带人物的静态图，静态状态不播放交接动画。可在「我的团队」查看全部成员。
        </p>
        {retryButton}
      </div>
      {visibility.seats.length > 0 ? (
        <div className="no996-s3-island__seats" role="group" aria-label="在岗工作成员（3D 静态降级列表）">
          {visibility.seats.map((seat) => {
            const selected = seat.roleId === selectedRoleId
            const role = roleById.get(seat.roleId)
            const member = memberById.get(seat.memberId)
            const displayName = memberDisplayName(member, role, seat.memberId, visibility.rootSessionId)
            return (
              <button
                key={seat.roleId}
                type="button"
                className={`no996-s3-island__seat${selected ? ' is-selected' : ''}`}
                data-stage3-island-seat={seat.roleId}
                data-stage3-island-seat-index={seat.seatIndex}
                data-seat-index={seat.seatIndex}
                data-member-id={seat.memberId}
                data-work-count={seat.taskIds.length}
                aria-pressed={selected}
                onClick={() => onSelectRole(seat.roleId)}
                onDoubleClick={() => onActivateRole?.(seat.roleId)}
              >
                <span>{seat.roleName}</span>
                <small>
                  {seat.seatLabel}（座 {seat.seatIndex + 1}）· {displayName} · 在岗工作
                  {seat.taskIds.length > 0 ? ` · ${seat.taskIds.length} 项任务` : ''}
                </small>
              </button>
            )
          })}
        </div>
      ) : (
        <p className="no996-s3-island__fallbackEmpty" data-stage3-island-empty="">
          {visibility.state === 'empty'
            ? '当前没有在岗成员。'
            : description.headline}
        </p>
      )}
    </div>
  )

  return (
    <div
      className="no996-s3-island"
      data-stage3-island=""
      data-stage3-island-state={visibility.state}
      data-stage3-island-visible={visibility.seatIndexes.join(',')}
      data-stage3-island-visible-count={visibility.seats.length}
      data-stage3-island-transfer-blocked={transferBlocked ? 'true' : undefined}
    >
      <div className="no996-s3-island__bar">
        <div>
          <span className="no996-s3__label">团队小岛 · 七工位{isDemoMode ? '（演示环绕）' : ''}</span>
          <small>
            {isDemoMode
              ? `${orchestration?.stepTitle || `${islandMembers.length} 人在岗演示`}`
              : visibility.state === 'visible' ? `${visibility.seats.length} 人在岗` : description.headline}
          </small>
        </div>
        <div className="no996-s3-island__controls">
          <button
            type="button"
            className="no996-s3__btn no996-s3__btn--small"
            data-stage3-island-autorotate=""
            aria-pressed={autoRotate}
            onClick={() => setAutoRotate((v) => !v)}
          >
            {autoRotate ? '停止旋转' : '环绕表演'}
          </button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-island-zoom-in="" onClick={() => controlsRef.current?.zoom(1)} aria-label="放大 3D 场景">放大</button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-island-zoom-out="" onClick={() => controlsRef.current?.zoom(-1)} aria-label="缩小 3D 场景">缩小</button>
          <button type="button" className="no996-s3__btn no996-s3__btn--small" data-stage3-island-reset="" onClick={() => controlsRef.current?.reset()} aria-label="复位 3D 镜头">复位</button>
        </div>
      </div>
      <div className="no996-s3-island__canvas">
        {webgl ? (
          <IslandErrorBoundary fallback={fallback}>
            <Island
              members={islandMembers}
              selectedId={selectedIslandId}
              onSelectMember={onIslandSelect}
              transfer={transferBlocked ? undefined : effectiveTransfer ?? retained}
              onTransfer={event => {
                setFlight({ root: rootSessionId, event })
                onTransfer?.(event)
              }}
              controls={controlsRef}
              autoRotate={autoRotate}
              daylight={dark ? 'dark' : 'light'}
            />
          </IslandErrorBoundary>
        ) : fallback}
      </div>
      <div className="no996-s3-island__legend">
        <span><i className="no996-s3-dot no996-s3-dot--live" />在岗成员</span>
        <span>点选成员查看任务；全部成员请看「我的团队」。</span>
        {transferBlocked ? (
          <span data-stage3-island-transfer-note="">
            本次交接有成员不在岛上，请在工作群查看任务。
          </span>
        ) : null}
      </div>
    </div>
  )
}
