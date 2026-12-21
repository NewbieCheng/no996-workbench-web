import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronRight,
  Database,
  Eye,
  FileText,
  Pause,
  Play,
  Sparkles,
  X,
} from 'lucide-react'
import type { OrchestrationSnapshot } from './orchestration/types.ts'
import panoramaCss from './panorama.css'

export interface PanoramaCanvasProps {
  snapshot: OrchestrationSnapshot
  selectedRoleId?: string
  onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  onDecideReview?: (reviewId: string, decision: 'approved' | 'rejected') => void
  onSwitchSubView?: (view: 'panorama' | 'canvas') => void
  activeSubView?: 'panorama' | 'canvas'
}

interface EdgeGeom {
  id: string
  d: string
  direction: 'dispatch' | 'report' | 'handoff'
  active: boolean
}

function centerOf(el: HTMLElement | null, root: HTMLElement | null): { x: number; y: number; top: number; bottom: number } | null {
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

export function PanoramaCanvas({
  snapshot,
  selectedRoleId,
  onSelectRole,
  onDecideReview,
  onSwitchSubView,
  activeSubView = 'panorama',
}: PanoramaCanvasProps) {
  const boardRef = useRef<HTMLDivElement | null>(null)
  const ownerRef = useRef<HTMLDivElement | null>(null)
  const advisorRef = useRef<HTMLDivElement | null>(null)
  const dispatcherRef = useRef<HTMLDivElement | null>(null)
  const deptRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const [paused, setPaused] = useState(false)
  const [expandedDepts, setExpandedDepts] = useState<string[]>(() =>
    snapshot.departments.map((d) => d.id),
  )
  const [reportOpen, setReportOpen] = useState(false)
  const [geoms, setGeoms] = useState<EdgeGeom[]>([])
  const [svgSize, setSvgSize] = useState({ w: 800, h: 460 })

  useEffect(() => {
    if (typeof document === 'undefined') return undefined
    const style = document.createElement('style')
    style.setAttribute('data-no996-panorama', '')
    style.textContent = panoramaCss
    document.head.appendChild(style)
    return () => { style.remove() }
  }, [])

  useEffect(() => {
    setExpandedDepts(snapshot.departments.map((d) => d.id))
  }, [snapshot.source, snapshot.scenarioId])

  useEffect(() => {
    setExpandedDepts((prev) => {
      const known = new Set(snapshot.departments.map((d) => d.id))
      const kept = prev.filter((id) => known.has(id))
      return kept.length > 0 ? kept : snapshot.departments.map((d) => d.id)
    })
  }, [snapshot.departments])

  const measureEdges = () => {
    const root = boardRef.current
    if (!root) return
    setSvgSize({ w: root.clientWidth || 800, h: root.clientHeight || 460 })

    const nodeAnchor = (id: string) => {
      if (id === 'boss') return centerOf(ownerRef.current, root)
      if (id === 'advisor') return centerOf(advisorRef.current, root)
      if (id === 'dispatcher') return centerOf(dispatcherRef.current, root)
      return centerOf(deptRefs.current.get(id) ?? null, root)
    }

    const next: EdgeGeom[] = []
    for (const edge of snapshot.edges) {
      const from = nodeAnchor(edge.fromId)
      const to = nodeAnchor(edge.toId)
      if (!from || !to) continue
      let d: string
      if (edge.direction === 'handoff') {
        const midX = (from.x + to.x) / 2
        const curveY = Math.min(from.top, to.top) - 26
        d = `M ${from.x} ${from.top} Q ${midX} ${curveY} ${to.x} ${to.top}`
      } else if (edge.direction === 'dispatch') {
        const startY = from.bottom
        const endY = to.top
        const midY = startY + (endY - startY) * 0.5
        d = `M ${from.x} ${startY} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${endY}`
      } else {
        const startY = from.top
        const endY = to.bottom
        const midY = startY + (endY - startY) * 0.5
        d = `M ${from.x} ${startY} C ${from.x} ${midY}, ${to.x} ${midY}, ${to.x} ${endY}`
      }
      next.push({ id: edge.id, d, direction: edge.direction, active: edge.active })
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
  }, [snapshot.edges, snapshot.departments, expandedDepts])

  const agentsByDept = useMemo(() => {
    const map = new Map<string, typeof snapshot.agents[number][]>()
    for (const agent of snapshot.agents) {
      const list = map.get(agent.departmentId) ?? []
      list.push(agent)
      map.set(agent.departmentId, list)
    }
    return map
  }, [snapshot.agents])

  const toggleDept = (deptId: string) => {
    setExpandedDepts((prev) =>
      prev.includes(deptId) ? prev.filter((id) => id !== deptId) : [...prev, deptId],
    )
  }

  const kpis = [
    { label: '协作部门', value: snapshot.kpi.departmentsCount, unit: '个', sub: `${snapshot.kpi.rolesCount} 个岗位已登记`, accent: '#6366f1', Icon: Building2 },
    { label: '知识资产', value: snapshot.kpi.knowledgeAssets, unit: '项', sub: '受控索引与共享素材', accent: '#10b981', Icon: BookOpen },
    { label: '等你审阅', value: snapshot.kpi.pendingReviews, unit: '项', sub: snapshot.source === 'demo' ? '可点击拍板推进' : '来自实时任务板', accent: '#f59e0b', Icon: Eye },
    { label: '执行中', value: snapshot.kpi.runningCount, unit: '项', sub: `已完成 ${snapshot.kpi.completedCount} 项`, accent: '#3b82f6', Icon: Activity },
    { label: '资料连接', value: `${snapshot.kpi.connectedSources}/${snapshot.kpi.totalSources}`, unit: '', sub: '受控接入 · 按空间隔离', accent: '#64748b', Icon: Database },
  ]

  return (
    <section
      className={`no996-pano${paused ? ' is-paused' : ''}`}
      data-stage3-panorama=""
      data-stage3-source={snapshot.source}
      aria-label="AI 团队协作全景"
    >
      <div className="no996-pano__head">
        <div className="no996-pano__titleWrap">
          <div className="no996-pano__titleRow">
            <h1 className="no996-pano__title">{snapshot.scenarioTitle}</h1>
            <span className={`no996-pano__badge ${snapshot.source === 'demo' ? 'is-demo' : 'is-live'}`}>
              {snapshot.source === 'demo' ? <Sparkles size={11} /> : <span className="no996-pano__pulseDot" />}
              {snapshot.source === 'demo' ? '演示模式 · 可替换数据' : '实时联动'}
            </span>
          </div>
          <p className="no996-pano__sub">
            {snapshot.stepTitle ? `当前阶段：${snapshot.stepTitle} · ` : ''}{snapshot.scenarioSubtitle}
          </p>
        </div>

        <div className="no996-pano__headActions">
          {snapshot.finalReport?.ready ? (
            <button
              type="button"
              className="no996-pano__pillBtn"
              data-stage3-open-report=""
              onClick={() => setReportOpen(true)}
            >
              <FileText size={13} />
              <span>查看最终汇报</span>
            </button>
          ) : null}
          <button
            type="button"
            className="no996-pano__pillBtn"
            onClick={() => setPaused((v) => !v)}
          >
            {paused ? <Play size={12} /> : <Pause size={12} />}
            <span>{paused ? '继续动画' : '暂停动画'}</span>
          </button>
          {onSwitchSubView ? (
            <div className="no996-pano__seg" role="group" aria-label="平面子视图">
              <button
                type="button"
                className={`no996-pano__segBtn${activeSubView === 'panorama' ? ' is-active' : ''}`}
                onClick={() => onSwitchSubView('panorama')}
              >
                全景协作
              </button>
              <button
                type="button"
                data-stage3-switch-canvas=""
                className={`no996-pano__segBtn${activeSubView === 'canvas' ? ' is-active' : ''}`}
                onClick={() => onSwitchSubView('canvas')}
              >
                自由画布
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Top 5 KPIs */}
      <div className="no996-pano__kpis">
        {kpis.map(({ label, value, unit, sub, accent, Icon }) => (
          <div key={label} className="no996-pano__kpi" style={{ ['--kpi-accent' as string]: accent }}>
            <span className="no996-pano__kpiIcon" aria-hidden="true">
              <Icon size={17} strokeWidth={1.9} />
            </span>
            <div className="no996-pano__kpiBody">
              <span className="no996-pano__kpiLabel">{label}</span>
              <span className="no996-pano__kpiVal">
                {value}
                {unit ? <small>{unit}</small> : null}
              </span>
              <span className="no996-pano__kpiSub">{sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Center topology + Right rail */}
      <div className="no996-pano__body">
        <div ref={boardRef} className="no996-pano__board">
          <svg
            className="no996-pano__svg"
            width={svgSize.w}
            height={svgSize.h}
            viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
            aria-hidden="true"
          >
            {geoms.map((edge) => (
              <g key={edge.id}>
                <path className={`no996-pano__edgeBase is-${edge.direction}`} d={edge.d} />
                {edge.active ? (
                  <path className={`no996-pano__edgeFlow is-${edge.direction}`} d={edge.d} />
                ) : null}
              </g>
            ))}
          </svg>

          {/* Tier 1: Owner decision node */}
          <div className="no996-pano__tier no996-pano__tierOwner">
            <div ref={ownerRef} className="no996-pano__ownerCard">
              <span className="no996-pano__ownerOrb" aria-hidden="true">
                {snapshot.ownerTitle.slice(0, 1)}
              </span>
              <div className="no996-pano__ownerText">
                <strong>{snapshot.ownerTitle}</strong>
                <small>{snapshot.ownerSubtitle}</small>
                <div className="no996-pano__ownerPills">
                  <span className="no996-pano__miniPill is-warn">待你拍板 {snapshot.kpi.pendingReviews}</span>
                  <span className="no996-pano__miniPill">进行中 {snapshot.kpi.runningCount}</span>
                  <span className="no996-pano__miniPill">已完成 {snapshot.kpi.completedCount}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tier 2: Dual hubs */}
          <div className="no996-pano__tier no996-pano__tierHubs">
            <div ref={advisorRef} className={`no996-pano__hub is-advisor${snapshot.advisor.active ? ' is-active' : ''}`}>
              <div className="no996-pano__hubLeft">
                <span className="no996-pano__hubIcon" aria-hidden="true"><ArrowUp size={16} strokeWidth={2.2} /></span>
                <div>
                  <div className="no996-pano__hubTitleRow">
                    <strong>{snapshot.advisor.name}</strong>
                    <span className="no996-pano__pulseDot" aria-hidden="true" />
                  </div>
                  <div className="no996-pano__hubMeta">{snapshot.advisor.statusText}</div>
                </div>
              </div>
              <span className="no996-pano__hubTag">成果回报</span>
            </div>

            <div ref={dispatcherRef} className={`no996-pano__hub is-dispatcher${snapshot.dispatcher.active ? ' is-active' : ''}`}>
              <div className="no996-pano__hubLeft">
                <span className="no996-pano__hubIcon" aria-hidden="true"><ArrowDown size={16} strokeWidth={2.2} /></span>
                <div>
                  <div className="no996-pano__hubTitleRow">
                    <strong>{snapshot.dispatcher.name}</strong>
                    <span className="no996-pano__pulseDot" aria-hidden="true" />
                  </div>
                  <div className="no996-pano__hubMeta">{snapshot.dispatcher.statusText}</div>
                </div>
              </div>
              <span className="no996-pano__hubTag">任务下达</span>
            </div>
          </div>

          {/* Tier 3: Expandable departments & interactive Agent chips */}
          <div className="no996-pano__tier no996-pano__tierDepts">
            {snapshot.departments.map((dept) => {
              const deptAgents = agentsByDept.get(dept.id) ?? []
              const active = deptAgents.some((a) => a.status === 'running' || a.status === 'review' || a.status === 'handoff')
              const open = expandedDepts.includes(dept.id)
              return (
                <div
                  key={dept.id}
                  ref={(node) => {
                    if (node) deptRefs.current.set(dept.id, node)
                    else deptRefs.current.delete(dept.id)
                  }}
                  className={`no996-pano__dept${active ? ' is-active' : ''}`}
                  data-stage3-dept={dept.id}
                  style={{ ['--dept-accent' as string]: dept.accent }}
                >
                  <div className="no996-pano__deptTop">
                    <span className="no996-pano__deptChar" aria-hidden="true">{dept.badgeChar}</span>
                    <span className="no996-pano__deptName">{dept.name}</span>
                  </div>
                  <p className="no996-pano__deptSum">{dept.summary}</p>
                  {open ? (
                    <div className="no996-pano__deptAgents">
                      {deptAgents.map((agent) => (
                        <button
                          key={agent.roleId}
                          type="button"
                          className={`no996-pano__agentChip${selectedRoleId === agent.roleId ? ' is-selected' : ''}`}
                          data-stage3-pano-role={agent.roleId}
                          onClick={(e) => onSelectRole(agent.roleId, e.currentTarget)}
                        >
                          <span className="no996-pano__agentHead">
                            <span className="no996-pano__agentName">
                              <span className={`no996-pano__agentDot is-${agent.status}`} aria-hidden="true" />
                              {agent.name}
                            </span>
                            <ChevronRight size={12} opacity={0.6} />
                          </span>
                          <span className="no996-pano__agentAct">{agent.currentAction}</span>
                          {typeof agent.progress === 'number' && agent.progress > 0 ? (
                            <span className="no996-pano__progress" aria-hidden="true">
                              <i style={{ width: `${Math.min(100, agent.progress)}%` }} />
                            </span>
                          ) : null}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <button type="button" className="no996-pano__deptToggle" onClick={() => toggleDept(dept.id)}>
                    <span>{open ? '收起岗位' : `展开岗位 (${deptAgents.length})`}</span>
                    <ChevronRight size={11} style={{ transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 140ms ease' }} />
                  </button>
                </div>
              )
            })}
          </div>

          <div className="no996-pano__legend">
            <span><i style={{ background: '#14b8a6' }} />青色上行：成果回报</span>
            <span><i style={{ background: '#6366f1' }} />紫色下行：任务下达</span>
            <span><i style={{ background: '#f59e0b' }} />琥珀弧线：跨部门交接</span>
            <span>点击任意岗位卡片可查看执行步骤、工具调用与交付物。</span>
          </div>
        </div>

        {/* Right rail: 等你审阅 + LIVE events */}
        <aside className="no996-pano__rail" aria-label="待审阅与实时事件">
          <div className="no996-pano__railCard">
            <div className="no996-pano__railHead">
              <strong>等你审阅</strong>
              <span className="no996-pano__miniPill is-warn">{snapshot.kpi.pendingReviews}</span>
            </div>
            <div className="no996-pano__reviewList">
              {snapshot.reviews.length > 0 ? snapshot.reviews.map((rev) => (
                <div key={rev.id} className={`no996-pano__reviewItem is-${rev.status}`}>
                  <span className="no996-pano__reviewDept">{rev.departmentName}</span>
                  <span className="no996-pano__reviewTitle">{rev.title}</span>
                  <span className="no996-pano__reviewSub">{rev.subtitle}</span>
                  {rev.status === 'pending' && onDecideReview && snapshot.source === 'demo' ? (
                    <div className="no996-pano__reviewBtns">
                      <button type="button" className="is-ok" onClick={() => onDecideReview(rev.id, 'approved')}>拍板通过</button>
                      <button type="button" onClick={() => onDecideReview(rev.id, 'rejected')}>退回修改</button>
                    </div>
                  ) : (
                    <span className="no996-pano__reviewSub" style={{ fontWeight: 700, color: rev.status === 'approved' ? '#059669' : rev.status === 'rejected' ? '#dc2626' : undefined }}>
                      {rev.status === 'approved' ? '已拍板通过' : rev.status === 'rejected' ? '已退回修改' : '点击对应部门查看'}
                    </span>
                  )}
                </div>
              )) : (
                <p className="no996-pano__reviewSub" style={{ margin: 0 }}>
                  {snapshot.source === 'demo' ? '当前阶段暂无待审阅项，稍后送审将自动出现。' : '当前无待审阅共享任务。'}
                </p>
              )}
            </div>
          </div>

          <div className="no996-pano__railCard" style={{ flex: '1 1 auto' }}>
            <div className="no996-pano__railHead">
              <strong>最近任务事件</strong>
              <span className="no996-pano__liveTag"><span className="no996-pano__pulseDot" />LIVE</span>
            </div>
            <div className="no996-pano__eventList">
              {snapshot.events.length > 0 ? snapshot.events.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  className="no996-pano__eventItem"
                  onClick={() => { if (ev.roleId) onSelectRole(ev.roleId) }}
                >
                  <span className={`no996-pano__eventDot is-${ev.kind}`} aria-hidden="true" />
                  <span>
                    <strong>{ev.actorName}</strong>：{ev.label}
                  </span>
                  <span className="no996-pano__eventTime">{ev.timestamp}</span>
                </button>
              )) : (
                <p className="no996-pano__reviewSub" style={{ margin: 0 }}>暂无任务事件，开始协作或开启演示模式后将实时滚动。</p>
              )}
            </div>
          </div>
        </aside>
      </div>

      {reportOpen && snapshot.finalReport ? (
        <div className="no996-pano__reportOverlay" role="dialog" aria-modal="true" aria-label="最终成果汇报">
          <div className="no996-pano__reportCard">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={20} color="#10b981" />
                <strong style={{ fontSize: 16 }}>{snapshot.finalReport.headline}</strong>
              </div>
              <button type="button" className="no996-pano__pillBtn" onClick={() => setReportOpen(false)} aria-label="关闭汇报">
                <X size={14} />
              </button>
            </div>
            <div className="no996-pano__reportMetrics">
              {snapshot.finalReport.metrics.map((m) => (
                <div key={m.label} className="no996-pano__reportMetric">
                  <strong>{m.value}</strong>
                  <span>{m.label}</span>
                </div>
              ))}
            </div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, lineHeight: 1.5 }}>
              {snapshot.finalReport.highlights.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" className="no996-pano__pillBtn" onClick={() => setReportOpen(false)}>关闭</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  )
}
