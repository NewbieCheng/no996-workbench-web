import {
  Briefcase,
  Building2,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Package,
  Palette,
  PenLine,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { GlassPanel } from '../../../design-kit/index.ts'
import { Pressable } from '../../../../../../../shared/workbench-ui/client/ui.tsx'
import {
  getDepartmentSkillsById,
  getDepartmentSkillsByName,
  type DepartmentSkillDef,
} from '../../../../../../../shared/department-skills.ts'
import type { OrchestrationAgentNode, OrchestrationDepartment } from '../../orchestration/types.ts'
import { NODE_STATUS_COLOR, clampProgress, deptHasRunning } from './model.ts'

/** Each canonical department gets its own real Lucide glyph; no text badge. */
const DEPT_BADGE_ICONS: Record<string, LucideIcon> = {
  'dept-biz': Briefcase,
  'dept-content': PenLine,
  'dept-visual': Palette,
  'dept-video': Clapperboard,
  'dept-product': Package,
  'dept-legal': ShieldCheck,
}

export interface PanoramaDeptCardProps {
  readonly live?: boolean
  readonly dept: OrchestrationDepartment
  readonly agents: readonly OrchestrationAgentNode[]
  readonly collapsed: boolean
  readonly focusedRoleId: string
  readonly onToggle: (deptId: string) => void
  readonly onOpenSkills: (skillDef: DepartmentSkillDef) => void
  readonly onSelectRole: (roleId: string, trigger?: HTMLElement | null) => void
}

export function PanoramaDeptCard({
  live,
  dept,
  agents,
  collapsed,
  focusedRoleId,
  onToggle,
  onOpenSkills,
  onSelectRole,
}: PanoramaDeptCardProps) {
  const hasRunning = deptHasRunning(agents)
  const deptSkillDef = getDepartmentSkillsById(dept.id) ?? getDepartmentSkillsByName(dept.name)
  const state = agents.length === 0 ? 'standby' : hasRunning ? 'running' : 'idle'
  const BadgeIcon = DEPT_BADGE_ICONS[dept.id] ?? Building2
  return (
    <GlassPanel className={`no996-pano__deptCard${hasRunning ? ' is-running' : ''}`} data-pano-dept-state={state}>
      <div className="no996-pano__deptHead">
        <span
          className="no996-pano__deptBadge"
          style={{ '--dept-accent': dept.accent } as any}
          data-pano-dept-icon={dept.id}
          aria-hidden="true"
        >
          <BadgeIcon size={13} strokeWidth={2.1} aria-hidden="true" />
        </span>
        <div className="no996-pano__deptTitleWrap">
          <strong>{dept.name}</strong>
        </div>
        <div className="no996-pano__deptActions">
          {deptSkillDef ? (
            <Pressable
              className="no996-pano__skillCountBtn"
              data-pano-dept-skills={deptSkillDef.id}
              onClick={() => onOpenSkills(deptSkillDef)}
              title={`查看「${deptSkillDef.name}」绑定的 ${deptSkillDef.skills.length} 个真实 Skill`}
              aria-label={`${deptSkillDef.name}绑定 ${deptSkillDef.skills.length} 个 Skill`}
            >
              <Wrench size={10} strokeWidth={2.2} aria-hidden="true" />
              <span>{deptSkillDef.skills.length}</span>
            </Pressable>
          ) : null}
          <Pressable
            className="no996-pano__collapseIconBtn"
            onClick={() => onToggle(dept.id)}
            title={collapsed ? '展开岗位' : '收起岗位'}
            aria-label={collapsed ? `展开${dept.name}岗位` : `收起${dept.name}岗位`}
          >
            {collapsed ? <ChevronDown size={12} /> : <ChevronUp size={12} />}
          </Pressable>
        </div>
      </div>

      {!collapsed && agents.length === 0 ? (
        <div className="no996-pano__deptStandby" data-pano-dept-standby="">
          <span className="no996-pano__deptStandbyLabel">
            <span className="no996-pano__statusDot" style={{ '--dot-color': 'var(--s3-ink-3)' } as any} aria-hidden="true" />
            {live ? '可调用' : '待命中'}
          </span>
          <span className="no996-pano__deptStandbyHint">{live ? '尚未创建成员' : '暂无执行中任务'}</span>
          {dept.summary ? <span className="no996-pano__deptSummary">{dept.summary}</span> : null}
        </div>
      ) : null}

      {!collapsed && agents.length > 0 ? (
        <div className="no996-pano__roleList">
          {agents.map((agent) => {
            const dotColor = NODE_STATUS_COLOR[agent.status] ?? NODE_STATUS_COLOR.idle
            const isActive = agent.status === 'running' || agent.status === 'handoff'
            const progress = clampProgress(agent.progress)
            return (
              <Pressable
                key={agent.roleId}
                className={`no996-pano__roleBtn${focusedRoleId === agent.roleId ? ' is-selected' : ''}`}
                onClick={(e) => onSelectRole(agent.roleId, e.currentTarget)}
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
              </Pressable>
            )
          })}
        </div>
      ) : null}
    </GlassPanel>
  )
}
