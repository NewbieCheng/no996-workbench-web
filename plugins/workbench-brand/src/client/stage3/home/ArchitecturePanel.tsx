import { Check, ChevronDown } from 'lucide-react'
import type { RefObject } from 'react'
import { Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import type { SessionSummaryLite } from '../api.ts'
import { TEAM_ARCHITECTURE_IDS } from './config.ts'
import { ARCH_ICONS } from './navigation.ts'
import { formatSessionMeta, resolveArchitectureCount, resolveSessionPickerLabel } from './model.ts'

export interface ArchitecturePanelProps {
  readonly plan: TeamArchitecture
  readonly defaultPlan: TeamArchitecture
  readonly occupied: boolean
  readonly starting: boolean
  readonly roots: readonly SessionSummaryLite[]
  readonly root: string
  readonly sessionMenuOpen: boolean
  readonly sessionMenuRef: RefObject<HTMLDivElement>
  readonly onChoosePlan: (id: TeamArchitecture) => void
  readonly onSetDefaultPlan: () => void
  readonly onToggleSessionMenu: () => void
  readonly onSelectSession: (id: string) => void
  readonly onCloseSessionMenu: () => void
  readonly onOpenPlugins: () => void
  readonly onRefresh: () => void
  readonly refreshDisabled: boolean
}

/** Controlled "工作群设置" popover: architecture choice, default plan, root session picker. */
export function ArchitecturePanel({
  plan,
  defaultPlan,
  occupied,
  starting,
  roots,
  root,
  sessionMenuOpen,
  sessionMenuRef,
  onChoosePlan,
  onSetDefaultPlan,
  onToggleSessionMenu,
  onSelectSession,
  onCloseSessionMenu,
  onOpenPlugins,
  onRefresh,
  refreshDisabled,
}: ArchitecturePanelProps) {
  return (
    <div className="no996-s3__archPop" role="dialog" aria-label="工作群设置">
      <div className="no996-s3__archPopHead"><strong>{occupied ? '为新一轮选择架构' : '团队架构'}</strong><span>切换不中断任务</span></div>
      <div className="no996-s3__archList">
        {TEAM_ARCHITECTURE_IDS.map(id => {
          const item = TEAM_ARCHITECTURES[id]
          const ArchIcon = ARCH_ICONS[id]
          const selectedArch = plan === id
          return <Pressable key={id} className={`no996-s3__archItem${selectedArch ? ' is-selected' : ''}`}
            aria-pressed={selectedArch} data-team-plan={id} disabled={starting} onClick={() => onChoosePlan(id)}>
            <span className="no996-s3__archItemIcon" aria-hidden="true"><ArchIcon size={15} strokeWidth={1.9} /></span>
            <span className="no996-s3__archItemBody">
              <span className="no996-s3__archItemTitle">
                <strong>{item.name}</strong>
                <span className="no996-s3__archItemCount">{resolveArchitectureCount(item.steps.length)} 角色</span>
                {defaultPlan === id && <span className="no996-s3__archDefaultBadge">默认</span>}
              </span>
              <span className="no996-s3__archItemDesc">{item.description}</span>
            </span>
            <span className="no996-s3__archItemCheck" aria-hidden="true">
              {selectedArch ? <Check size={15} strokeWidth={2.2} /> : null}
            </span>
          </Pressable>
        })}
      </div>
      <div className="no996-s3__archSep" role="separator" />
      <Pressable className="no996-s3__archSetDefault" disabled={plan === defaultPlan} onClick={onSetDefaultPlan}>{plan === defaultPlan ? '当前已是默认架构' : `设「${TEAM_ARCHITECTURES[plan].name}」为默认`}</Pressable>
      <div className="no996-s3__sessionPick" ref={sessionMenuRef} style={{ position: 'relative' }}>
        <span>主会话</span>
        <Pressable
          className="no996-s3__select"
          data-stage3-session-select=""
          aria-haspopup="listbox"
          aria-expanded={sessionMenuOpen}
          disabled={starting}
          onClick={onToggleSessionMenu}
          style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, textAlign: 'left', cursor: starting ? 'not-allowed' : 'pointer' }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {resolveSessionPickerLabel(root, roots)}
          </span>
          <ChevronDown size={13} strokeWidth={2} style={{ flex: 'none', opacity: 0.7, transform: sessionMenuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 140ms ease' }} />
        </Pressable>
        {sessionMenuOpen ? (
          <div
            role="listbox"
            aria-label="选择主会话"
            style={{
              position: 'absolute', left: 0, right: 0, top: 'calc(100% + 4px)', zIndex: 90,
              maxHeight: 240, overflowY: 'auto', padding: 4, borderRadius: 12,
              border: '1px solid var(--s3-border)', background: 'var(--s3-surface)',
              boxShadow: '0 14px 36px rgba(15, 23, 42, 0.14)',
              display: 'flex', flexDirection: 'column', gap: 2,
            }}
          >
            <Pressable
              role="option"
              aria-selected={!root}
              className={`no996-s3__archItem${!root ? ' is-selected' : ''}`}
              style={{ padding: '7px 9px', borderRadius: 8, fontSize: 12 }}
              onClick={() => onSelectSession('')}
            >
              <span style={{ flex: 1, fontWeight: !root ? 600 : 500 }}>新工作群（不删除原会话）</span>
              {!root ? <Check size={13} strokeWidth={2.2} /> : null}
            </Pressable>
            {root && !roots.some(s => s.id === root) ? (
              <Pressable
                role="option"
                aria-selected={true}
                className="no996-s3__archItem is-selected"
                style={{ padding: '7px 9px', borderRadius: 8, fontSize: 12 }}
                onClick={onCloseSessionMenu}
              >
                <span style={{ flex: 1, fontWeight: 600 }}>当前工作群 · #{root.slice(-6)}</span>
                <Check size={13} strokeWidth={2.2} />
              </Pressable>
            ) : null}
            {roots.map((s, i) => {
              const isSelected = root === s.id
              const title = s.displayTitle || s.title || `会话 ${i + 1}`
              return (
                <Pressable
                  key={s.id}
                  role="option"
                  aria-selected={isSelected}
                  className={`no996-s3__archItem${isSelected ? ' is-selected' : ''}`}
                  style={{ padding: '7px 9px', borderRadius: 8, fontSize: 12, gap: 6 }}
                  onClick={() => onSelectSession(s.id)}
                >
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: isSelected ? 600 : 500 }}>
                    {title}
                  </span>
                  <span style={{ flex: 'none', fontSize: 10.5, color: 'var(--s3-ink-3)' }}>{formatSessionMeta(s)}</span>
                  {isSelected ? <Check size={13} strokeWidth={2.2} style={{ flex: 'none' }} /> : null}
                </Pressable>
              )
            })}
          </div>
        ) : null}
      </div>
      <div className="no996-s3__archFoot">
        <Pressable className="no996-s3__btn" onClick={onOpenPlugins}>管理插件</Pressable>
        <Pressable className="no996-s3__btn" disabled={refreshDisabled} onClick={onRefresh}>刷新团队</Pressable>
      </div>
    </div>
  )
}
