import type { MutableRefObject } from 'react'
import { CheckCircle2, ChevronRight, ClipboardList, Clock, Crown, Zap } from 'lucide-react'
import { GlassPanel, KitButton } from '../../../design-kit/index.ts'
import type { DepartmentSkillDef } from '../../../../../../../shared/department-skills.ts'
import type { OrchestrationAgentNode, OrchestrationSnapshot } from '../../orchestration/types.ts'
import { PanoramaDeptCard } from './PanoramaDeptCard.tsx'
import type { EdgeGeom } from './model.ts'

export interface PanoramaBoardProps {
  readonly snapshot: OrchestrationSnapshot
  readonly agentsByDept: ReadonlyMap<string, readonly OrchestrationAgentNode[]>
  readonly collapsedDepts: readonly string[]
  readonly focusedRoleId: string
  readonly geoms: readonly EdgeGeom[]
  readonly svgSize: { readonly w: number; readonly h: number }
  readonly boardRef: MutableRefObject<HTMLDivElement | null>
  readonly ownerRef: MutableRefObject<HTMLDivElement | null>
  readonly taskBoardRef: MutableRefObject<HTMLDivElement | null>
  readonly deptRefs: MutableRefObject<Map<string, HTMLDivElement>>
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
  readonly onToggleDept: (deptId: string) => void
  readonly onOpenDeptSkills: (skillDef: DepartmentSkillDef) => void
  readonly onOpenTaskBoard?: () => void
  readonly onOpenCanvas?: () => void
}

export function PanoramaBoard({
  snapshot,
  agentsByDept,
  collapsedDepts,
  focusedRoleId,
  geoms,
  svgSize,
  boardRef,
  ownerRef,
  taskBoardRef,
  deptRefs,
  onSelectRole,
  onToggleDept,
  onOpenDeptSkills,
  onOpenTaskBoard,
  onOpenCanvas,
}: PanoramaBoardProps) {
  return (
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
            const isCollapsed = collapsedDepts.includes(dept.id)
            return (
              <div
                key={dept.id}
                ref={(el) => {
                  if (el) deptRefs.current.set(dept.id, el)
                  else deptRefs.current.delete(dept.id)
                }}
              >
                <PanoramaDeptCard
                  dept={dept}
                  agents={deptAgents}
                  collapsed={isCollapsed}
                  focusedRoleId={focusedRoleId}
                  onToggle={onToggleDept}
                  onOpenSkills={onOpenDeptSkills}
                  onSelectRole={onSelectRole}
                />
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
  )
}
