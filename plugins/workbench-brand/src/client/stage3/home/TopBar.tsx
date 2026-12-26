import { useRef, type KeyboardEvent, type RefObject } from 'react'
import { ChevronDown, House, MoreHorizontal, Send, Sparkles, Users } from 'lucide-react'
import { Button, Pressable } from '../../../../../../shared/workbench-ui/client/ui.tsx'
import { TEAM_ARCHITECTURES, type TeamArchitecture } from '../../../../../../shared/team-architectures.ts'
import type { SessionSummaryLite } from '../api.ts'
import { ArchitecturePanel } from './ArchitecturePanel.tsx'
import { ViewMenu } from './ViewMenu.tsx'
import { stage3ModeLabel, type DisplayMode, type Stage3Mode } from './config.ts'
import type { resolveComposerRecipient } from './model.ts'
import type { ScopeIdentity } from '../../../../../../shared/scope-identity.ts'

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
  /** Kept for call-site compatibility; the recipient status now lives by the footer composer. */
  readonly recipient?: ReturnType<typeof resolveComposerRecipient>
  /** True when a mobile/global mode wants developer entries visible (menu still holds them). */
  readonly demoEnabled?: boolean
  readonly devLogs?: boolean
  readonly onOpenHome?: () => void
  readonly onToggleDemo?: () => void
  readonly onToggleDevLogs?: () => void
  readonly onOpenTaskCenter?: () => void
  readonly onCloseMore?: () => void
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
  readonly onOpenProject?: () => void
  /** Verified space / native workspace / project identity, or null before verification. */
  readonly scopeIdentity?: ScopeIdentity | null
}

/**
 * Compact command bar: one home button, one view dropdown, one "more" menu.
 * Architecture, task center, advanced dispatch, session switching, demo and
 * developer diagnostics are grouped in the menu instead of crowding the top.
 */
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
  demoEnabled = false,
  devLogs = false,
  onOpenHome,
  onToggleDemo,
  onToggleDevLogs,
  onOpenTaskCenter,
  onCloseMore,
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
  onOpenProject,
  scopeIdentity,
}: TopBarProps) {
  const moreButtonRef = useRef<HTMLButtonElement>(null)

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape') return
    if (panelOpen) {
      event.preventDefault()
      event.stopPropagation()
      onTogglePanel()
      panelTrigger.current?.focus()
      return
    }
    if (moreOpen) {
      event.preventDefault()
      event.stopPropagation()
      onCloseMore?.()
      moreButtonRef.current?.focus()
    }
  }

  const closeMore = () => { onCloseMore?.() }

  return (
    <div
      className="no996-s3__topBar"
      data-stage3-topbar=""
      data-stage3-team-state={state}
      onKeyDown={onKeyDown}
    >
      <Pressable
        id="no996-s3-home"
        className="no996-s3__homeBtn"
        data-stage3-home=""
        aria-label="回总控台主页"
        title="回总控台主页"
        onClick={onOpenHome}
      >
        <House size={16} strokeWidth={2} aria-hidden="true" />
      </Pressable>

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

      <div className="no996-s3__archWrap" ref={panelRef} data-stage3-arch-anchor="">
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

      <div
        className="no996-s3__widgetSlot"
        data-no996-widget-menu-slot=""
        data-stage3-widget-menu-slot=""
      >
        {scopeIdentity ? (
          <div
            className="no996-s3__scopeIdentity"
            data-stage3-scope-identity=""
            data-scope-verified={scopeIdentity.verified ? 'true' : 'false'}
            title={scopeIdentity.reason ?? `业务空间：${scopeIdentity.labels.space}；文件工作区：${scopeIdentity.labels.nativeWorkspace}；业务项目：${scopeIdentity.labels.project}`}
            aria-label={`当前作用域：业务空间 ${scopeIdentity.labels.space}，文件工作区 ${scopeIdentity.labels.nativeWorkspace}，业务项目 ${scopeIdentity.labels.project}`}
          >
            <span data-scope-kind="space">空间 · {scopeIdentity.labels.space}</span>
            <span data-scope-kind="workspace">工作区 · {scopeIdentity.labels.nativeWorkspace}</span>
            <span data-scope-kind="project">项目 · {scopeIdentity.labels.project}</span>
          </div>
        ) : null}
        {onOpenProject ? (
          <Button
            variant="secondary"
            size="sm"
            className="no996-s3__projectTrigger"
            data-stage3-project-trigger=""
            onClick={onOpenProject}
          >
            {scopeIdentity?.project ? '项目设置' : '关联项目'}
          </Button>
        ) : null}
      </div>

      <div className="no996-s3__moreWrap" ref={moreRef}>
        <Pressable
          ref={moreButtonRef}
          className="no996-s3__moreBtn no996-s3__moreBtn--top"
          data-stage3-more-trigger=""
          aria-label="更多操作"
          aria-haspopup="menu"
          aria-expanded={moreOpen}
          onClick={onToggleMore}
        >
          <MoreHorizontal size={16} />
        </Pressable>
        {moreOpen ? (
          <div className="no996-s3__hudMenu is-down no996-s3__moreMenu" role="menu" aria-label="本页操作">
            <div className="no996-s3__hudMenuLabel" role="presentation">工作视图</div>
            <Pressable
              role="menuitem"
              id="no996-s3-tab-team"
              data-stage3-mode-tab="team"
              data-stage3-more-action="team"
              className="no996-s3__hudMenuItem"
              onClick={() => { onOpenTeamTab(); closeMore() }}
            >
              <Users size={13} style={{ marginRight: 7, opacity: 0.75 }} aria-hidden="true" />
              我的团队
            </Pressable>
            <div className="no996-s3__hudMenuSep" role="separator" />

            <div className="no996-s3__hudMenuLabel" role="presentation">架构与任务</div>
            <Pressable
              role="menuitem"
              ref={panelTrigger}
              data-stage3-more-action="architecture"
              data-stage3-arch-trigger=""
              className="no996-s3__hudMenuItem"
              aria-haspopup="dialog"
              aria-expanded={panelOpen}
              onClick={onTogglePanel}
            >
              <span className="no996-s3__moreMenuLabel">团队架构：{TEAM_ARCHITECTURES[plan].name}{fresh ? ' · 新一轮' : ''}</span>
              <ChevronDown size={13} style={{ marginLeft: 'auto', opacity: 0.65 }} aria-hidden="true" />
            </Pressable>
            <Pressable
              role="menuitem"
              className="no996-s3__hudMenuItem"
              data-stage3-more-action="tasks"
              disabled={!onOpenTaskCenter}
              onClick={() => { onOpenTaskCenter?.(); closeMore() }}
            >
              打开任务中心
            </Pressable>
            <Pressable
              role="menuitem"
              className="no996-s3__hudMenuItem"
              data-stage3-dispatch-open="more"
              disabled={starting || !onOpenDispatch}
              title="按当前架构向团队主管派工：先预览并确认，确认后只派发一次（独立于官方输入框）"
              onClick={(event) => {
                const trigger = event.currentTarget
                onOpenDispatch(trigger)
                closeMore()
              }}
            >
              <Send size={13} style={{ marginRight: 7, opacity: 0.75 }} aria-hidden="true" />
              按当前架构派工…
            </Pressable>
            <div className="no996-s3__hudMenuSep" role="separator" />

            <div className="no996-s3__hudMenuLabel" role="presentation">会话与团队</div>
            <Pressable role="menuitem" className="no996-s3__hudMenuItem" data-stage3-more-action="session" onClick={onOpenSessionPanel}>
              切换主会话
            </Pressable>
            <Pressable role="menuitem" className="no996-s3__hudMenuItem" data-stage3-more-action="refresh" disabled={!root || loading}
              onClick={onRefreshFromMenu}>刷新团队任务</Pressable>
            <Pressable role="menuitem" className="no996-s3__hudMenuItem" data-stage3-more-action="plugins"
              onClick={onOpenPluginsFromMenu}>管理插件</Pressable>
            <div className="no996-s3__hudMenuSep" role="separator" />

            <div className="no996-s3__hudMenuLabel" role="presentation">显示与开发</div>
            <Pressable
              role="menuitem"
              className="no996-s3__hudMenuItem"
              data-stage3-more-action="default-view"
              disabled={mode === defaultMode}
              onClick={onSetDefaultCurrentMode}
            >
              {mode === defaultMode ? '当前已是默认视图' : `设「${stage3ModeLabel(mode)}」为默认`}
            </Pressable>
            <Pressable
              role="menuitem"
              className="no996-s3__hudMenuItem"
              data-stage3-demo-toggle=""
              aria-pressed={demoEnabled}
              onClick={() => { onToggleDemo?.(); closeMore() }}
            >
              <Sparkles size={13} style={{ marginRight: 7, opacity: 0.75 }} aria-hidden="true" />
              {demoEnabled ? '退出演示' : '演示模式（开发）'}
            </Pressable>
            <Pressable
              role="menuitem"
              className="no996-s3__hudMenuItem"
              data-stage3-dev-logs-toggle=""
              aria-pressed={devLogs}
              onClick={() => { onToggleDevLogs?.(); closeMore() }}
            >
              {devLogs ? '隐藏运行日志' : '显示运行日志（开发）'}
            </Pressable>
          </div>
        ) : null}
      </div>
    </div>
  )
}
