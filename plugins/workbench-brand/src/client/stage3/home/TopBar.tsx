import type { RefObject } from 'react'
import { ChevronDown, MoreHorizontal, Send, Users } from 'lucide-react'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import type { SessionSummaryLite } from '../api.ts'
import { ArchitecturePanel } from './ArchitecturePanel.tsx'
import { ComposerRecipient } from './ComposerRecipient.tsx'
import { ViewMenu } from './ViewMenu.tsx'
import { stage3ModeLabel, type DisplayMode, type Stage3Mode } from './config.ts'
import type { resolveComposerRecipient } from './model.ts'

export interface TopBarProps {
  readonly state: import('./model.ts').HomeState
  readonly mode: Stage3Mode
  readonly lastDisplayMode: DisplayMode
  readonly defaultMode: Stage3Mode
  readonly plan: TeamArchitecture
  readonly defaultPlan: TeamArchitecture
  readonly fresh: boolean
  readonly occupied: boolean
  readonly starting: boolean
  readonly loading: boolean
  readonly root: string
  readonly roots: readonly SessionSummaryLite[]
  readonly panelOpen: boolean
  readonly panelRef: RefObject<HTMLDivElement>
  readonly panelTrigger: RefObject<HTMLButtonElement>
  readonly sessionMenuOpen: boolean
  readonly sessionMenuRef: RefObject<HTMLDivElement>
  readonly viewMenuOpen: boolean
  readonly viewMenuRef: RefObject<HTMLDivElement>
  readonly moreOpen: boolean
  readonly moreRef: RefObject<HTMLDivElement>
  readonly recipient: ReturnType<typeof resolveComposerRecipient>
  readonly onTogglePanel: () => void
  readonly onChoosePlan: (id: TeamArchitecture) => void
  readonly onSetDefaultPlan: () => void
  readonly onToggleSessionMenu: () => void
  readonly onSelectSession: (id: string) => void
  readonly onCloseSessionMenu: () => void
  readonly onOpenPlugins: () => void
  readonly onRefresh: () => void
  readonly onOpenDispatch: (trigger?: HTMLElement | null) => void
  readonly onToggleViewMenu: () => void
  readonly onSelectView: (id: DisplayMode) => void
  readonly onSetDefaultView: (id: DisplayMode) => void
  readonly onOpenTeamTab: () => void
  readonly onToggleMore: () => void
  readonly onSetDefaultCurrentMode: () => void
  readonly onOpenSessionPanel: () => void
  readonly onRefreshFromMenu: () => void
  readonly onOpenPluginsFromMenu: () => void
}

/** Top bar chrome: architecture popover, explicit dispatch trigger, view menu, more menu and recipient pill. */
export function TopBar({
  state,
  mode,
  lastDisplayMode,
  defaultMode,
  plan,
  defaultPlan,
  fresh,
  occupied,
  starting,
  loading,
  root,
  roots,
  panelOpen,
  panelRef,
  panelTrigger,
  sessionMenuOpen,
  sessionMenuRef,
  viewMenuOpen,
  viewMenuRef,
  moreOpen,
  moreRef,
  recipient,
  onTogglePanel,
  onChoosePlan,
  onSetDefaultPlan,
  onToggleSessionMenu,
  onSelectSession,
  onCloseSessionMenu,
  onOpenPlugins,
  onRefresh,
  onOpenDispatch,
  onToggleViewMenu,
  onSelectView,
  onSetDefaultView,
  onOpenTeamTab,
  onToggleMore,
  onSetDefaultCurrentMode,
  onOpenSessionPanel,
  onRefreshFromMenu,
  onOpenPluginsFromMenu,
}: TopBarProps) {
  return (
    <div className="no996-s3__topBar">
      <div className="no996-s3__archWrap" ref={panelRef}>
        <button className="no996-s3__archTrigger" ref={panelTrigger} aria-haspopup="dialog" aria-expanded={panelOpen}
          data-stage3-team-state={state} onClick={onTogglePanel}>
          <span className="no996-s3__archTriggerText">{fresh ? '新一轮 · ' : ''}{TEAM_ARCHITECTURES[plan].name}</span>
          <ChevronDown size={14} strokeWidth={2} className="no996-s3__archTriggerChevron" aria-hidden="true" />
        </button>
        {panelOpen && (
          <ArchitecturePanel
            plan={plan}
            defaultPlan={defaultPlan}
            occupied={occupied}
            starting={starting}
            roots={roots}
            root={root}
            sessionMenuOpen={sessionMenuOpen}
            sessionMenuRef={sessionMenuRef}
            onChoosePlan={onChoosePlan}
            onSetDefaultPlan={onSetDefaultPlan}
            onToggleSessionMenu={onToggleSessionMenu}
            onSelectSession={onSelectSession}
            onCloseSessionMenu={onCloseSessionMenu}
            onOpenPlugins={onOpenPlugins}
            onRefresh={onRefresh}
            refreshDisabled={!root || loading}
          />
        )}
      </div>
      <button
        type="button"
        className="no996-s3__dispatchTrigger"
        data-stage3-dispatch-open="top"
        disabled={starting}
        onClick={(event) => onOpenDispatch(event.currentTarget)}
        title="按当前架构向团队主管派工：先预览并确认，确认后只派发一次（独立于官方输入框）"
        style={{
          appearance: 'none', display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px',
          borderRadius: 999, border: '1px solid var(--s3-accent)', background: 'var(--s3-accent)', color: 'var(--s3-on-accent)',
          boxShadow: '0 6px 16px -10px color-mix(in srgb, var(--s3-accent) 65%, transparent)', fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap',
          cursor: starting ? 'not-allowed' : 'pointer', opacity: starting ? 0.6 : 1,
        }}
      >
        <Send size={13} strokeWidth={1.9} aria-hidden="true" />
        <span>按当前架构派工</span>
      </button>
      <div className="no996-s3__hudBar no996-s3__hudBar--top">
        <ViewMenu
          mode={mode}
          lastDisplayMode={lastDisplayMode}
          defaultMode={defaultMode}
          open={viewMenuOpen}
          menuRef={viewMenuRef}
          onToggle={onToggleViewMenu}
          onSelectMode={onSelectView}
          onSetDefaultMode={onSetDefaultView}
        />
        <button
          type="button"
          id="no996-s3-tab-team"
          data-stage3-mode-tab="team"
          className={`no996-s3__mode${mode === 'team' ? ' is-active' : ''}`}
          aria-pressed={mode === 'team'}
          onClick={onOpenTeamTab}
        >
          <Users size={14} />
          <span>我的团队</span>
        </button>
        <span className="no996-s3__hudSep" aria-hidden="true" />
        <div className="no996-s3__moreWrap" ref={moreRef}>
          <button type="button" className="no996-s3__moreBtn" aria-label="更多操作" aria-haspopup="menu" aria-expanded={moreOpen}
            onClick={onToggleMore}>
            <MoreHorizontal size={16} />
          </button>
          {moreOpen && <div className="no996-s3__hudMenu is-down" role="menu" aria-label="本页操作">
            <button
              type="button"
              role="menuitem"
              className="no996-s3__hudMenuItem"
              disabled={mode === defaultMode}
              onClick={onSetDefaultCurrentMode}
            >
              {mode === defaultMode ? '当前已是默认视图' : `设「${stage3ModeLabel(mode)}」为默认`}
            </button>
            <div className="no996-s3__hudMenuSep" role="separator" />
            <button type="button" role="menuitem" className="no996-s3__hudMenuItem" onClick={onOpenSessionPanel}>切换主会话</button>
            <button type="button" role="menuitem" className="no996-s3__hudMenuItem" disabled={!root || loading}
              onClick={onRefreshFromMenu}>刷新团队任务</button>
            <button type="button" role="menuitem" className="no996-s3__hudMenuItem"
              onClick={onOpenPluginsFromMenu}>管理插件</button>
          </div>}
        </div>
      </div>
      <ComposerRecipient recipient={recipient} />
    </div>
  )
}
