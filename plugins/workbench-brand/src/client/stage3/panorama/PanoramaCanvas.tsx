import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Clock,
  Crown,
  Database,
  ExternalLink,
  PanelRightOpen,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react'
import { GlassPanel, KitButton } from '../../design-kit/index.ts'
import { acquireSharedStyle, Chip, Dialog, SideSheet } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  getDepartmentSkillsById,
  getDepartmentSkillsByName,
  type DepartmentSkillDef,
} from '../../../../../../shared/department-skills.ts'
import type { OrchestrationSnapshot } from '../orchestration/types.ts'
import { PanoramaKpiGrid, type KpiDisplayState } from './PanoramaKpiGrid.tsx'
import { PanoramaIntelligenceStrip, type IntelDisplayState } from './PanoramaIntelligenceStrip.tsx'
import { PanoramaActivityRail } from './PanoramaActivityRail.tsx'
import panoramaCss from './panorama.css'

export interface PanoramaCanvasProps {
  readonly snapshot: OrchestrationSnapshot
  readonly selectedRoleId?: string
  readonly storageKey?: string
  readonly telemetryLoading?: boolean
  readonly useReducedMotion?: boolean
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
  readonly onOpenPanel?: (panelId: string) => void
  readonly onOpenTeam?: () => void
  readonly onOpenCanvas?: () => void
  readonly onOpenTaskBoard?: () => void
}

interface EdgeGeom {
  id: string
  d: string
  direction: 'dispatch' | 'report' | 'handoff'
  active: boolean
}

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const val = localStorage.getItem(key) as T | null
    if (val && allowed.includes(val)) return val
  } catch { /* ignore */ }
  return fallback
}

function anchorOf(el: HTMLElement | null, root: HTMLElement | null) {
  if (!el || !root) return null
  const r = el.getBoundingClientRect()
  const base = root.getBoundingClientRect()
  return {
    x: r.left - base.left + r.width / 2,
    y: r.top - base.top + r.height / 2,
    top: r.top - base.top,
    bottom: r.bottom - base.top,
  }
}

const NODE_STATUS_COLOR: Record<string, string> = {
  running: 'var(--s3-accent)',
  handoff: 'var(--pano-amber)',
  review: '#6366f1',
  queued: 'var(--pano-amber)',
  done: 'var(--pano-emerald)',
  blocked: 'var(--pano-rose)',
  idle: 'var(--s3-ink-3)',
}

export function PanoramaCanvas({
  snapshot,
  selectedRoleId,
  storageKey = 'no996:pano',
  telemetryLoading = false,
  useReducedMotion = false,
  onSelectRole,
  onDecideReview,
  onOpenPanel,
  onOpenTeam,
  onOpenCanvas,
  onOpenTaskBoard,
}: PanoramaCanvasProps) {
  const boardRef = useRef<HTMLDivElement | null>(null)
  const ownerRef = useRef<HTMLDivElement | null>(null)
  const taskBoardRef = useRef<HTMLDivElement | null>(null)
  const reviewSectionRef = useRef<HTMLDivElement | null>(null)
  const deptRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const [kpiMode, setKpiMode] = useState<KpiDisplayState>(() =>
    readStored(`${storageKey}:kpi`, ['expanded', 'dots', 'hidden'] as const, 'expanded'),
  )
  // Default Memory & Knowledge strip to ultra-clean compact dots so entire cockpit fits 1440x900
  const [intelMode, setIntelMode] = useState<IntelDisplayState>(() =>
    readStored(`${storageKey}:intel`, ['expanded', 'dots', 'hidden'] as const, 'dots'),
  )
  const [railOpen, setRailOpen] = useState<boolean>(() =>
    readStored(`${storageKey}:rail`, ['open', 'closed'] as const, 'open') === 'open',
  )
  const [collapsedDepts, setCollapsedDepts] = useState<string[]>([])
  const [focusedRoleId, setFocusedRoleId] = useState<string>(selectedRoleId ?? '')
  const [reportOpen, setReportOpen] = useState(false)
  const [sourcesOpen, setSourcesOpen] = useState(false)
  const [activeDeptSkills, setActiveDeptSkills] = useState<DepartmentSkillDef | null>(null)
  const [geoms, setGeoms] = useState<EdgeGeom[]>([])
  const [svgSize, setSvgSize] = useState({ w: 800, h: 420 })

  useEffect(() => {
    if (selectedRoleId) setFocusedRoleId(selectedRoleId)
  }, [selectedRoleId])

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const releaseShared = acquireSharedStyle()
    const style = document.createElement('style')
    style.setAttribute('data-no996-panorama', '')
    style.textContent = panoramaCss
    document.head.appendChild(style)
    return () => {
      style.remove()
      releaseShared()
    }
  }, [])

  const saveKpi = (next: KpiDisplayState) => {
    setKpiMode(next)
    try { localStorage.setItem(`${storageKey}:kpi`, next) } catch { /* ignore */ }
  }
  const saveIntel = (next: IntelDisplayState) => {
    setIntelMode(next)
    try { localStorage.setItem(`${storageKey}:intel`, next) } catch { /* ignore */ }
  }
  const saveRail = (open: boolean) => {
    setRailOpen(open)
    try { localStorage.setItem(`${storageKey}:rail`, open ? 'open' : 'closed') } catch { /* ignore */ }
  }

  const measureEdges = () => {
    const root = boardRef.current
    if (!root) return
    setSvgSize({ w: root.clientWidth || 800, h: root.clientHeight || 420 })
    const nodeAnchor = (id: string) => {
      if (id === 'boss') return anchorOf(ownerRef.current, root)
      if (id === 'advisor' || id === 'dispatcher' || id === 'taskboard') return anchorOf(taskBoardRef.current, root)
      return anchorOf(deptRefs.current.get(id) ?? null, root)
    }
    const next: EdgeGeom[] = []
    const seen = new Set<string>()
    for (const edge of snapshot.edges) {
      const normFrom = edge.fromId === 'advisor' || edge.fromId === 'dispatcher' ? 'taskboard' : edge.fromId
      const normTo = edge.toId === 'advisor' || edge.toId === 'dispatcher' ? 'taskboard' : edge.toId
      if (normFrom === normTo) continue
      const dedupeKey = `${normFrom}->${normTo}:${edge.direction}`
      if (seen.has(dedupeKey)) continue
      seen.add(dedupeKey)
      const from = nodeAnchor(normFrom)
      const to = nodeAnchor(normTo)
      if (!from || !to) continue
      let d: string
      if (edge.direction === 'handoff') {
        const midX = (from.x + to.x) / 2
        const curveY = Math.min(from.top, to.top) - 18
        d = `M ${from.x} ${from.top} Q ${midX} ${curveY} ${to.x} ${to.top}`
      } else if (edge.direction === 'dispatch') {
        const midY = from.bottom + (to.top - from.bottom) * 0.5
        d = `M ${from.x} ${from.bottom} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.top}`
      } else {
        const midY = from.top + (to.bottom - from.top) * 0.5
        d = `M ${from.x} ${from.top} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${to.bottom}`
      }
      next.push({ id: dedupeKey, d, direction: edge.direction, active: edge.active })
    }
    setGeoms(next)
  }

  useLayoutEffect(() => {
    const raf = requestAnimationFrame(measureEdges)
    const ro = typeof ResizeObserver !== 'undefined' && boardRef.current
      ? new ResizeObserver(() => measureEdges())
      : null
    if (ro && boardRef.current) ro.observe(boardRef.current)
    window.addEventListener('resize', measureEdges)
    return () => {
      cancelAnimationFrame(raf)
      ro?.disconnect()
      window.removeEventListener('resize', measureEdges)
    }
  }, [snapshot.edges, snapshot.departments, collapsedDepts, kpiMode, intelMode, railOpen])

  const agentsByDept = useMemo(() => {
    const map = new Map<string, typeof snapshot.agents[number][]>()
    for (const agent of snapshot.agents) {
      const list = map.get(agent.departmentId) ?? []
      list.push(agent)
      map.set(agent.departmentId, list)
    }
    return map
  }, [snapshot.agents])

  const toggleDept = (id: string) => {
    setCollapsedDepts((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  const focusReviews = () => {
    if (!railOpen) saveRail(true)
    requestAnimationFrame(() => reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }))
  }

  const logs = useMemo(() => {
    if (snapshot.activityLogs && snapshot.activityLogs.length > 0) return snapshot.activityLogs
    return snapshot.events.map((ev) => ({
      id: ev.id,
      category: (ev.kind === 'review' ? 'review' : ev.kind === 'delivered' ? 'delivery' : 'agent') as any,
      title: ev.label,
      summary: ev.targetName ? `${ev.actorName} → ${ev.targetName}` : ev.actorName,
      actor: ev.actorName,
      status: (ev.kind === 'running' ? 'running' : 'ok') as any,
      timestamp: ev.timestamp,
      target: ev.roleId ? { kind: 'role' as const, id: ev.roleId } : undefined,
    }))
  }, [snapshot.activityLogs, snapshot.events])

  const paused = useReducedMotion
  const isDemo = snapshot.source === 'demo'
  const showMiniToolbar = kpiMode === 'hidden' || (intelMode === 'hidden' && Boolean(snapshot.telemetry)) || Boolean(snapshot.finalReport?.ready) || !railOpen

  const handleRoleClick = (roleId: string, trigger?: HTMLElement | null) => {
    setFocusedRoleId(roleId)
    onSelectRole(roleId, trigger)
  }

  return (
    <section
      className={`no996-pano wb-ui${paused ? ' is-paused' : ''}`}
      data-stage3-panorama=""
      aria-label="团队协作全景"
    >
      {/* Compact restore/report bar only when widgets are hidden or report ready */}
      {showMiniToolbar ? (
        <div className="no996-pano__miniBar">
          {kpiMode === 'hidden' ? (
            <button type="button" className="no996-pano__dotPill" onClick={() => saveKpi('dots')}>
              <span className="no996-pano__statusDot" style={{ '--dot-color': 'var(--s3-ink-2)' } as any} />
              显示指标
            </button>
          ) : null}
          {intelMode === 'hidden' && snapshot.telemetry ? (
            <button type="button" className="no996-pano__dotPill" onClick={() => saveIntel('dots')}>
              <span className="no996-pano__statusDot" style={{ '--dot-color': 'var(--pano-teal)' } as any} />
              记忆/知识
            </button>
          ) : null}
          {snapshot.finalReport?.ready ? (
            <KitButton variant="primary" size="xs" onClick={() => setReportOpen(true)}>
              <Sparkles size={12} />
              成果汇报
            </KitButton>
          ) : null}
          {!railOpen ? (
            <KitButton variant="glass" size="xs" onClick={() => saveRail(true)}>
              <PanelRightOpen size={12} />
              审阅与日志
              {snapshot.kpi.pendingReviews > 0 ? <Chip tone="warn">{snapshot.kpi.pendingReviews}</Chip> : null}
            </KitButton>
          ) : null}
        </div>
      ) : null}

      {/* Top 5 KPI cards (no glow bars; collapsible to dots or hidden) */}
      <PanoramaKpiGrid
        kpi={snapshot.kpi}
        telemetry={snapshot.telemetry}
        displayState={kpiMode}
        onChangeDisplayState={saveKpi}
        onOpenTeam={onOpenTeam}
        onOpenAssets={() => {
          if (intelMode === 'hidden' || intelMode === 'dots') saveIntel('expanded')
          else setSourcesOpen(true)
        }}
        onFocusReviews={focusReviews}
        onFocusRunning={() => {}}
        onOpenSources={() => setSourcesOpen(true)}
      />

      {/* Main layout: strict top-down flow + right rail */}
      <div className={`no996-pano__main${railOpen ? '' : ' is-rail-collapsed'}`}>
        <div className="no996-pano__centerCol">
          <GlassPanel>
            <div className="no996-pano__board" ref={boardRef}>
              <svg
                className="no996-pano__edges"
                width={svgSize.w}
                height={svgSize.h}
                viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
                aria-hidden="true"
              >
                {geoms.map((g) => (
                  <g key={g.id}>
                    <path className="no996-pano__edgeBase" d={g.d} />
                    {g.active ? (
                      <path className={`no996-pano__edgeFlow is-${g.direction}`} d={g.d} />
                    ) : null}
                  </g>
                ))}
              </svg>

              {/* Tier 0: Owner card with real Crown SVG icon and single orbiting border stream */}
              <div className="no996-pano__tier">
                <div ref={ownerRef} className="no996-pano__ownerOrbit">
                  <div className="no996-pano__bossCard">
                    <span className="no996-pano__bossIcon" aria-hidden="true">
                      <Crown size={18} strokeWidth={1.9} />
                    </span>
                    <div className="no996-pano__bossBody">
                      <strong>{snapshot.ownerTitle}</strong>
                      <div className="no996-pano__iconStats" role="group" aria-label="任务状态汇总">
                        <span className="no996-pano__iconStat is-warn" title={`待拍板 ${snapshot.kpi.pendingReviews} 项`}>
                          <Clock size={12} strokeWidth={2.1} aria-hidden="true" />
                          <span>{snapshot.kpi.pendingReviews}</span>
                        </span>
                        <span className="no996-pano__iconStat is-run" title={`进行中 ${snapshot.kpi.runningCount} 项`}>
                          <Zap size={12} strokeWidth={2.1} aria-hidden="true" />
                          <span>{snapshot.kpi.runningCount}</span>
                        </span>
                        <span className="no996-pano__iconStat is-ok" title={`已完成 ${snapshot.kpi.completedCount} 项`}>
                          <CheckCircle2 size={12} strokeWidth={2.1} aria-hidden="true" />
                          <span>{snapshot.kpi.completedCount}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tier 1: Single real Shared Task Board hub (replaces split advisor/dispatcher) */}
              <div className="no996-pano__tier">
                <div ref={taskBoardRef} className="no996-pano__taskBoardWrap">
                  <GlassPanel className={`is-interactive${snapshot.dispatcher.active || snapshot.advisor.active ? ' is-active' : ''}`}>
                    <button
                      type="button"
                      className="no996-pano__taskBoardCard"
                      onClick={() => onOpenTaskBoard?.()}
                      title="打开共享任务板（工作群）"
                    >
                      <span className="no996-pano__hubIcon is-indigo" aria-hidden="true">
                        <ClipboardList size={15} strokeWidth={1.9} />
                      </span>
                      <span className="no996-pano__hubBody">
                        <span className="no996-pano__hubTitle">
                          共享任务板
                          <span
                            className={`no996-pano__statusDot${snapshot.dispatcher.active || snapshot.advisor.active ? ' is-pulse' : ''}`}
                            style={{ '--dot-color': snapshot.dispatcher.active ? 'var(--pano-indigo)' : 'var(--pano-teal)' } as any}
                          />
                        </span>
                        <span className="no996-pano__hubStatus">
                          {snapshot.dispatcher.active ? snapshot.dispatcher.statusText : snapshot.advisor.active ? snapshot.advisor.statusText : '任务调度与汇总'}
                        </span>
                      </span>
                      <ChevronRight size={13} style={{ flex: 'none', opacity: 0.5 }} />
                    </button>
                  </GlassPanel>
                </div>
              </div>

              {/* Tier 2: 6 Departments across cleanly (zero left glow bar!) */}
              <div className="no996-pano__deptGrid">
                {snapshot.departments.length > 0 ? snapshot.departments.map((dept) => {
                  const deptAgents = agentsByDept.get(dept.id) ?? []
                  const hasRunning = deptAgents.some((a) => a.status === 'running' || a.status === 'handoff' || a.status === 'review')
                  const isCollapsed = collapsedDepts.includes(dept.id)
                  const deptSkillDef = getDepartmentSkillsById(dept.id) ?? getDepartmentSkillsByName(dept.name)
                  return (
                    <div
                      key={dept.id}
                      ref={(el) => {
                        if (el) deptRefs.current.set(dept.id, el)
                        else deptRefs.current.delete(dept.id)
                      }}
                    >
                      <GlassPanel className={`no996-pano__deptCard${hasRunning ? ' is-running' : ''}`}>
                        <div className="no996-pano__deptHead">
                          <span className="no996-pano__deptBadge" style={{ '--dept-accent': dept.accent } as any} aria-hidden="true">
                            {dept.badgeChar}
                          </span>
                          <div className="no996-pano__deptTitleWrap">
                            <strong>{dept.name}</strong>
                          </div>
                          {deptSkillDef ? (
                            <button
                              type="button"
                              className="no996-pano__skillCountBtn"
                              data-pano-dept-skills={deptSkillDef.id}
                              onClick={() => setActiveDeptSkills(deptSkillDef)}
                              title={`查看「${deptSkillDef.name}」绑定的 ${deptSkillDef.skills.length} 个真实 Skill`}
                              aria-label={`${deptSkillDef.name}绑定 ${deptSkillDef.skills.length} 个 Skill`}
                            >
                              <Wrench size={10} strokeWidth={2.2} aria-hidden="true" />
                              <span>{deptSkillDef.skills.length}</span>
                            </button>
                          ) : null}
                          <button
                            type="button"
                            className="no996-pano__collapseIconBtn"
                            onClick={() => toggleDept(dept.id)}
                            title={isCollapsed ? '展开岗位' : '收起岗位'}
                            aria-label={isCollapsed ? `展开${dept.name}岗位` : `收起${dept.name}岗位`}
                          >
                            {isCollapsed ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
                          </button>
                        </div>

                        {!isCollapsed && deptAgents.length > 0 ? (
                          <div className="no996-pano__roleList">
                            {deptAgents.map((agent) => {
                              const dotColor = NODE_STATUS_COLOR[agent.status] ?? NODE_STATUS_COLOR.idle
                              const isActive = agent.status === 'running' || agent.status === 'handoff'
                              const progress = Math.max(0, Math.min(100, agent.progress ?? 0))
                              return (
                                <button
                                  key={agent.roleId}
                                  type="button"
                                  className={`no996-pano__roleBtn${focusedRoleId === agent.roleId ? ' is-selected' : ''}`}
                                  onClick={(e) => handleRoleClick(agent.roleId, e.currentTarget)}
                                  title={`${agent.name} · ${agent.currentAction}`}
                                >
                                  <span className="no996-pano__roleTop">
                                    <span className="no996-pano__roleName">
                                      <span
                                        className={`no996-pano__statusDot${isActive ? ' is-pulse' : ''}`}
                                        style={{ '--dot-color': dotColor } as any}
                                      />
                                      {agent.name}
                                    </span>
                                  </span>
                                  <span className="no996-pano__roleAction">{agent.currentAction}</span>
                                  {progress > 0 ? (
                                    <span className="no996-pano__progressTrack" aria-hidden="true">
                                      <span
                                        className={`no996-pano__progressFill${isActive ? ' is-running' : ''}`}
                                        style={{ width: `${progress}%`, background: dotColor }}
                                      />
                                    </span>
                                  ) : null}
                                </button>
                              )
                            })}
                          </div>
                        ) : null}
                      </GlassPanel>
                    </div>
                  )
                }) : (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '14px 0', color: 'var(--s3-ink-2)', fontSize: 12 }}>
                    尚未创建协作部门，可在顶栏「按当前架构派工」启动或开启左下角演示模式。
                  </div>
                )}
              </div>

              <div className="no996-pano__legend">
                <div className="no996-pano__legendItems">
                  <span><i style={{ background: 'var(--pano-teal)' }} />回报</span>
                  <span><i style={{ background: 'var(--pano-indigo)' }} />下达</span>
                  <span><i style={{ background: 'var(--pano-amber)' }} />交接</span>
                </div>
                {onOpenCanvas ? (
                  <KitButton variant="ghost" size="xs" onClick={onOpenCanvas}>
                    自由画布
                    <ChevronRight size={11} />
                  </KitButton>
                ) : null}
              </div>
            </div>
          </GlassPanel>

          {snapshot.telemetry ? (
            <PanoramaIntelligenceStrip
              telemetry={snapshot.telemetry}
              isDemo={isDemo}
              displayState={intelMode}
              onChangeDisplayState={saveIntel}
              onOpenPanel={onOpenPanel}
            />
          ) : null}
        </div>

        {railOpen ? (
          <PanoramaActivityRail
            isDemo={isDemo}
            loading={telemetryLoading}
            reviews={snapshot.reviews}
            pendingCount={snapshot.kpi.pendingReviews}
            logs={logs}
            paused={paused}
            onSelectRole={(id) => handleRoleClick(id)}
            onOpenPanel={onOpenPanel}
            onDecideReview={onDecideReview}
            onCollapseRail={() => saveRail(false)}
            reviewSectionRef={reviewSectionRef}
          />
        ) : null}
      </div>

      {/* Sources side sheet */}
      <SideSheet open={sourcesOpen} onClose={() => setSourcesOpen(false)} title="资料与连接" width={400}>
        <div className="no996-pano__sourceList">
          {(snapshot.telemetry?.sources ?? []).map((src) => (
            <div key={src.id} className="no996-pano__sourceRow">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: 13 }}>
                  <Database size={13} />
                  {src.name}
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--wb-fg-2)' }}>{src.detail}</span>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none' }}>
                <Chip tone={src.connected ? 'ok' : 'warn'}>{src.connected ? '已连接' : '未连接'}</Chip>
                {src.panelId && onOpenPanel ? (
                  <KitButton variant="ghost" size="icon-sm" onClick={() => { setSourcesOpen(false); onOpenPanel(src.panelId!) }} aria-label={`打开${src.name}`}>
                    <ExternalLink size={13} />
                  </KitButton>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </SideSheet>

      {/* Department real Skills dialog (reuses shared workbench-ui Dialog) */}
      <Dialog
        open={Boolean(activeDeptSkills)}
        onClose={() => setActiveDeptSkills(null)}
        title={activeDeptSkills ? `${activeDeptSkills.name} · 绑定 Skill` : '绑定 Skill'}
        description={activeDeptSkills ? `原生预设：${activeDeptSkills.presetId}` : undefined}
        size="md"
        footer={(
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {activeDeptSkills && onOpenPanel && (activeDeptSkills.id === 'dept-legal' || activeDeptSkills.id === 'dept-biz') ? (
              <KitButton
                variant="outline"
                size="sm"
                onClick={() => {
                  const targetPanel = activeDeptSkills.id === 'dept-legal'
                    ? 'no996.dept.legal-review'
                    : 'no996.dept.business-brief'
                  setActiveDeptSkills(null)
                  onOpenPanel(targetPanel)
                }}
              >
                {activeDeptSkills.id === 'dept-legal' ? '打开合规审核' : '打开商务提案'}
                <ExternalLink size={12} />
              </KitButton>
            ) : null}
            <KitButton variant="primary" size="sm" onClick={() => setActiveDeptSkills(null)}>关闭</KitButton>
          </div>
        )}
      >
        {activeDeptSkills ? (
          <div className="no996-pano__sourceList">
            {activeDeptSkills.skills.map((skill) => (
              <div key={skill.id} className="no996-pano__sourceRow">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{skill.name}</span>
                  <span style={{ fontSize: 11.5, color: 'var(--wb-fg-2)' }}>{skill.summary}</span>
                  <code style={{ fontSize: 10.5, color: 'var(--wb-muted)' }}>{skill.id}</code>
                </div>
                <Chip tone={skill.source === 'team-presets' ? 'accent' : 'ok'}>
                  {skill.source === 'team-presets' ? '团队预设' : '创作工坊'}
                </Chip>
              </div>
            ))}
          </div>
        ) : null}
      </Dialog>

      {/* Final report dialog */}
      <Dialog
        open={reportOpen && Boolean(snapshot.finalReport)}
        onClose={() => setReportOpen(false)}
        title={snapshot.finalReport?.headline ?? '成果汇报'}
        size="md"
        footer={<KitButton variant="primary" size="sm" onClick={() => setReportOpen(false)}>关闭</KitButton>}
      >
        {snapshot.finalReport ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
              {snapshot.finalReport.metrics.map((m) => (
                <div key={m.label} style={{ padding: 10, borderRadius: 11, border: '1px solid var(--wb-border)', background: 'var(--wb-surface-2)', textAlign: 'center' }}>
                  <strong style={{ display: 'block', fontSize: 15 }}>{m.value}</strong>
                  <span style={{ fontSize: 11, color: 'var(--wb-fg-2)' }}>{m.label}</span>
                </div>
              ))}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
              {snapshot.finalReport.highlights.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </Dialog>
    </section>
  )
}
