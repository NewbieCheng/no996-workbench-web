import {
  Boxes,
  ChevronDown,
  CreditCard,
  LogOut,
  WalletCards,
} from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import WorkbenchOutlet from './WorkbenchOutlet'
import WorkbenchFrame, {
  useWorkbenchSidebarState,
  WorkbenchConfigurationMenu,
} from './WorkbenchFrame'
import { Button } from '@no996/ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@no996/ui/dropdown-menu'
import { showTeamPages, teamNavigation } from './navigation'
import { useAuth } from '../auth/AuthContext'
import { formatAnnouncementBadgeCount } from '@/api/announcements'
import { AnnouncementDialog } from '@/features/announcements/AnnouncementDialog'
import { useWorkbenchAnnouncements } from '@/features/announcements/useWorkbenchAnnouncements'
import { TaskCenterTrigger } from '../features/tasks/TaskCenterDrawer'
import { UserAvatar } from '../components/UserAvatar'
import { notifyOperationError, notifyOperationWarning, toastInfo } from '../lib/toast'
import { spaceKey, type SpaceSummary } from '../api/space'
import { apiErrorMessage } from '../api/client'

const TeamShortcuts = showTeamPages ? lazy(() => import('../features/home/TeamShortcuts')) : null

/** 兼容旧导出：Brand 已随展示骨架移入 WorkbenchFrame。 */
export { Brand } from './WorkbenchFrame'

function WorkspaceMenu() {
  const { t } = useTranslation('workbench')
  const { currentSpace, spaces, isAuthenticated } = useAuth()
  const current = spaces.find(space => spaceKey(space) === spaceKey(currentSpace))
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="wb-topbar-nav-action inline-flex items-center gap-1.5" aria-label={t('workspaceMenu')}>
        <Boxes size={16} />
        <span className="hidden sm:inline">{t('workspaceMenu')}</span>
        <ChevronDown size={13} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{isAuthenticated ? current?.name || t('workspaceMenu') : t('previewGuest')}</DropdownMenuLabel>
        <SpaceSwitcher />
        <DropdownMenuSeparator />
        {teamNavigation.filter(item => item.id === 'control' || item.id === 'projects').map(item => (
          <DropdownMenuItem key={item.id} render={<Link to={item.path} />}>
            <item.icon />{t(item.labelKey)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SpaceSwitcher() {
  const { t } = useTranslation('workbench')
  const { spaces, currentSpace, spacesLoading, switchSpace, enableSpace } = useAuth()
  const [busyKey, setBusyKey] = useState<string | null>(null)
  // 只有一个空间的用户没有「切换」这件事：不显示控件，避免一个永远只有一个选项的菜单。
  if (spaces.length < 2) return null

  const selectSpace = async (target: SpaceSummary) => {
    const key = spaceKey(target)
    if (busyKey || key === spaceKey(currentSpace)) return
    setBusyKey(key)
    try {
      if (target.status === 'locked') {
        if (!target.can_enable) {
          notifyOperationWarning(t('spaceLockedHint'))
          return
        }
        await enableSpace(target)
      }
      await switchSpace(target)
      toastInfo(t('spaceSwitched', { name: target.name }))
    } catch (error) {
      notifyOperationError(apiErrorMessage(error))
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <>
      <DropdownMenuSeparator />
      <DropdownMenuLabel>{t('spaceMenuLabel')}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={spaceKey(currentSpace)}
        onValueChange={(value) => {
          const target = spaces.find((space) => spaceKey(space) === value)
          if (target) void selectSpace(target)
        }}
      >
        {spaces.map((space) => (
          <DropdownMenuRadioItem
            key={spaceKey(space)}
            value={spaceKey(space)}
            disabled={spacesLoading || space.status === 'removed' || busyKey != null}
          >
            <span className="min-w-0 flex-1 truncate">{space.name || t('spaceMenuLabel')}</span>
            {space.status !== 'enabled' ? (
              <span className="text-xs text-muted-foreground">
                {space.status === 'locked' ? t('spaceLockedBadge') : t('spaceRemovedBadge')}
              </span>
            ) : null}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
}

function UserMenu({ onExit, bottom = false }: { onExit: () => void; bottom?: boolean }) {
  const { t } = useTranslation('workbench')
  const { t: tc } = useTranslation('common')
  const { userEmail, userDisplayName, isAuthenticated } = useAuth()
  const displayName = isAuthenticated ? userDisplayName || t('accountFallbackName') : t('previewGuest')
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" className={bottom ? 'sidebar-user' : 'topbar-user'} aria-label={t('accountMenuAria')} />
        }
      >
        <UserAvatar alt={displayName} />
        <span className="user-label">
          {bottom ? <strong>{displayName}</strong> : <span className="topbar-user-label">{displayName}</span>}
          {bottom && <small>{userEmail || t('accountSignedIn')}</small>}
        </span>
        <ChevronDown className="wb-disclosure-chevron" size={14} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" side={bottom ? 'top' : 'bottom'} className="min-w-48">
        <DropdownMenuLabel>{isAuthenticated ? userEmail || t('accountCurrent') : t('previewGuest')}</DropdownMenuLabel>
        {!showTeamPages && <SpaceSwitcher />}
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link to="/workbench/account" />}>
          <WalletCards />
          {t('accountAssets')}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/workbench/membership" />}>
          <CreditCard />
          {t('accountMembership')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {isAuthenticated ? (
          <DropdownMenuItem onClick={onExit}>
            <LogOut />
            {tc('logout')}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem render={<Link to="/login" />}>{t('previewLogin')}</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * 旧工作台布局：保留登录、任务、公告、账号等既有状态与行为，
 * 视觉骨架委托给无副作用的 `WorkbenchFrame`。外部调用保持 `<WorkbenchLayout onExit={…} />`。
 */
export default function WorkbenchLayout({ onExit }: { onExit: () => void }) {
  const { t } = useTranslation('workbench')
  const sidebar = useWorkbenchSidebarState()
  const { mode, persistMode } = sidebar
  const location = useLocation()
  const prevPathRef = useRef(location.pathname)
  const sidebarModeBeforeVideoFactoryRef = useRef<typeof mode | null>(null)
  const modeRef = useRef(mode)
  modeRef.current = mode
  const [announcementOpen, setAnnouncementOpen] = useState(false)
  const {
    items: announcementItems,
    unreadCount: announcementUnreadCount,
    loading: announcementLoading,
    onRead: onAnnouncementRead,
  } = useWorkbenchAnnouncements()

  useEffect(() => {
    if (announcementLoading || announcementUnreadCount <= 0) return
    try {
      if (sessionStorage.getItem('no996_wb_ann_auto_open_v1') === '1') return
      sessionStorage.setItem('no996_wb_ann_auto_open_v1', '1')
    } catch {
      /* private mode: still open once this mount */
    }
    setAnnouncementOpen(true)
  }, [announcementLoading, announcementUnreadCount])

  useEffect(() => {
    const prev = prevPathRef.current
    const curr = location.pathname
    prevPathRef.current = curr

    const wasOnVideoFactory = prev.includes('/workbench/video-factory')
    const isOnVideoFactory = curr.includes('/workbench/video-factory')

    if (isOnVideoFactory && !wasOnVideoFactory) {
      sidebarModeBeforeVideoFactoryRef.current = modeRef.current
      persistMode('rail')
    } else if (!isOnVideoFactory && wasOnVideoFactory && sidebarModeBeforeVideoFactoryRef.current) {
      persistMode(sidebarModeBeforeVideoFactoryRef.current)
      sidebarModeBeforeVideoFactoryRef.current = null
    }
  }, [location.pathname, persistMode])

  const shortcuts = TeamShortcuts ? (
    <Suspense fallback={null}>
      <TeamShortcuts iconRail={sidebar.iconRail} onNavigate={() => sidebar.setMobileOpen(false)} />
    </Suspense>
  ) : undefined

  return (
    <WorkbenchFrame
      sidebar={sidebar}
      nav={{ team: showTeamPages, full: true, shortcuts }}
      topbarLeading={
        <button
          type="button"
          className="wb-topbar-nav-action wb-topbar-announcement-trigger"
          aria-label={
            announcementUnreadCount > 0
              ? t('announcementTopbarAriaWithCount', { count: announcementUnreadCount })
              : t('topbarAnnouncements')
          }
          onClick={() => setAnnouncementOpen(true)}
        >
          {t('topbarAnnouncements')}
          {announcementUnreadCount > 0 ? (
            <span className="wb-topbar-announcement-badge" aria-hidden>
              {formatAnnouncementBadgeCount(announcementUnreadCount)}
            </span>
          ) : null}
        </button>
      }
      topbarActions={
        <>
          {showTeamPages && <WorkspaceMenu />}
          <TaskCenterTrigger />
          <WorkbenchConfigurationMenu allowAutoTheme={showTeamPages} />
          <span className="topbar-divider" />
          <UserMenu onExit={onExit} />
        </>
      }
      overlays={
        <AnnouncementDialog
          open={announcementOpen}
          onOpenChange={setAnnouncementOpen}
          activeItems={announcementItems}
          unreadCount={announcementUnreadCount}
          onRead={onAnnouncementRead}
        />
      }
    >
      <WorkbenchOutlet />
    </WorkbenchFrame>
  )
}
