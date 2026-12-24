import type { MutableRefObject } from 'react'
import { Brain, CheckCircle2, ChevronRight, Clock, Crown, Route, Zap } from 'lucide-react'
import { GlassPanel } from '../../../design-kit/index.ts'
import { Button, Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import type { DepartmentSkillDef } from '../../../../../../../shared/department-skills.ts'
import type { OrchestrationAgentNode, OrchestrationSnapshot } from '../../orchestration/types.ts'
import { WORK_DEPARTMENTS } from '../../organization.ts'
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
  readonly advisorRef: MutableRefObject<HTMLDivElement | null>
  readonly dispatcherRef: MutableRefObject<HTMLDivElement | null>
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
  advisorRef,
  dispatcherRef,
  deptRefs,
  onSelectRole,
  onToggleDept,
  onOpenDeptSkills,
  onOpenTaskBoard,
  onOpenCanvas,
}: PanoramaBoardProps) {
  const departments = snapshot.departments.length > 0
    ? snapshot.departments
    : WORK_DEPARTMENTS.map((dept) => ({ ...dept, memberRoleIds: [] as string[] }))
  const advisor = snapshot.advisor
  const dispatcher = snapshot.dispatcher
  return (
    <GlassPanel>
      <div className="no996-pano__board" ref={boardRef}>
        <svg
          className="no996-pano__edges"
          data-pano-edges=""
          width={svgSize.w}
          height={svgSize.h}
          viewBox={`0 0 ${svgSize.w} ${svgSize.h}`}
          aria-hidden="true"
        >
          {geoms.map((g) => (
            <g
              key={g.id}
              data-pano-edge={g.id}
              data-pano-edge-direction={g.direction}
              data-pano-edge-active={g.active ? 'true' : 'false'}
            >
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

        {/* Tier 1: real command chain — advisor and dispatcher are separate nodes */}
        <div className="no996-pano__tier no996-pano__tier--chain">
          <div className="no996-pano__chainPair">
            <div
              ref={advisorRef}
              className="no996-pano__chainNode"
              data-pano-node="advisor"
              data-pano-active={advisor.active ? 'true' : 'false'}
            >
              <GlassPanel className={`is-interactive${advisor.active ? ' is-active' : ''}`}>
                <Pressable
                  className="no996-pano__hubCard"
                  title={`${advisor.name}：${advisor.statusText}`}
                  disabled={!advisor.roleId}
                  onClick={event => advisor.roleId && onSelectRole(advisor.roleId, event.currentTarget)}
                >
                  <span className="no996-pano__hubIcon is-teal" aria-hidden="true">
                    <Brain size={15} strokeWidth={1.9} />
                  </span>
                  <span className="no996-pano__hubBody">
                    <span className="no996-pano__hubTitle">
                      {advisor.name}
                      <span
                        className={`no996-pano__statusDot${advisor.active ? ' is-pulse' : ''}`}
                        style={{ '--dot-color': advisor.active ? 'var(--pano-teal)' : 'var(--s3-ink-3)' } as any}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="no996-pano__hubStatus">{advisor.statusText}</span>
                  </span>
                  {advisor.roleId ? <ChevronRight size={13} aria-hidden="true" /> : null}
                </Pressable>
              </GlassPanel>
            </div>
            <div
              ref={dispatcherRef}
              className="no996-pano__chainNode"
              data-pano-node="dispatcher"
              data-pano-active={dispatcher.active ? 'true' : 'false'}
            >
              <GlassPanel className={`is-interactive${dispatcher.active ? ' is-active' : ''}`}>
                <Pressable
                  className="no996-pano__hubCard"
                  onClick={event => dispatcher.roleId ? onSelectRole(dispatcher.roleId, event.currentTarget) : onOpenTaskBoard?.()}
                  title={dispatcher.roleId ? `${dispatcher.name}：${dispatcher.statusText}` : '打开工作群任务看板'}
                >
                  <span className="no996-pano__hubIcon is-indigo" aria-hidden="true">
                    <Route size={15} strokeWidth={1.9} />
                  </span>
                  <span className="no996-pano__hubBody">
                    <span className="no996-pano__hubTitle">
                      {dispatcher.name}
                      <span
                        className={`no996-pano__statusDot${dispatcher.active ? ' is-pulse' : ''}`}
                        style={{ '--dot-color': dispatcher.active ? 'var(--pano-indigo)' : 'var(--s3-ink-3)' } as any}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="no996-pano__hubStatus">{dispatcher.statusText}</span>
                  </span>
                  <ChevronRight size={13} style={{ flex: 'none', opacity: 0.5 }} aria-hidden="true" />
                </Pressable>
              </GlassPanel>
            </div>
          </div>
        </div>

        {/* Tier 2: 6 Departments across cleanly (zero left glow bar!) */}
        <div className="no996-pano__deptGrid" data-pano-dept-grid="">
          {departments.map((dept) => {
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
                  live={snapshot.source === 'live'}
                  agents={deptAgents}
                  collapsed={isCollapsed}
                  focusedRoleId={focusedRoleId}
                  onToggle={onToggleDept}
                  onOpenSkills={onOpenDeptSkills}
                  onSelectRole={onSelectRole}
                />
              </div>
            )
          })}
        </div>

        <div className="no996-pano__legend">
          <div className="no996-pano__legendItems">
            <span><i style={{ background: 'var(--pano-teal)' }} />回报</span>
            <span><i style={{ background: 'var(--pano-indigo)' }} />下达</span>
            <span><i style={{ background: 'var(--pano-amber)' }} />交接</span>
          </div>
          {onOpenCanvas ? (
            <Button variant="ghost" size="sm" className="pano-btn--xs" onClick={onOpenCanvas}>
              自由画布
              <ChevronRight size={11} />
            </Button>
          ) : null}
        </div>
      </div>
    </GlassPanel>
  )
}
