import { lazy, Suspense, useCallback } from 'react'
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LayoutTemplate } from 'lucide-react'
import { TooltipProvider } from '@no996/ui/tooltip'
import { ThemeProvider } from '@/app/ThemeProvider'
import { ZoomProvider } from '@/app/ZoomProvider'
import WorkbenchFrame, {
  WorkbenchConfigurationMenu,
  useWorkbenchSidebarState,
} from '@/app/WorkbenchFrame'
import WorkbenchOutlet from '@/app/WorkbenchOutlet'
import { WorkbenchNavIcon } from '@/app/WorkbenchNavIcon'
import { InkCapsuleToaster } from '@/components/InkCapsuleToaster'
import {
  LocalAssistantPanel,
  LocalAssistantProvider,
  openAssistant,
} from '@/features/ai-assistant'
import {
  LOCAL_HOME_PATH,
  LOCAL_REFERENCE_PAGES,
  LOCAL_TEAM_PAGES,
  resolveLocalPath,
  type LocalReferencePage,
  type LocalTeamPage,
} from './shell-model'
import { LocalReferenceLinks } from './ui-reference/LocalReferenceLinks.tsx'
import './local-workbench.css'

/**
 * 本地工作台独立入口（D06 / D07 的 local.html → src/local/main.tsx）。
 *
 * - 不挂旧登录 / 任务 Provider（旧 App 原样保留），不伪造登录；
 * - 只开放既有团队演示页（control/team/memory/knowledge/projects），
 *   账号/会员/五页业务入口在本轮不出现，避免死链；
 * - 唯一真实的发送路径是 D05 的右侧 AI 对话；关闭/未配置订阅也能看壳层与演示；
 * - 旧 src/main.tsx、src/App.tsx、dev:team 完全不经过这里。
 */

const TeamShortcuts = lazy(() => import('@/features/home/TeamShortcuts'))
const PageWorkbenchBridge = lazy(() => import('@/features/panels/page-bridge'))
const BrainPage = lazy(() => import('@/features/brain/BrainPage'))
const MissionControlPage = lazy(() => import('@/features/mission/MissionControlPage'))
const PanelsPage = lazy(() => import('@/features/panels/PanelsPage'))
const ScriptLabReference = lazy(() => import('@/features/script-lab/ui-reference/ScriptLabReferencePage'))
const referencePages = {
  'persona': lazy(() => import('@/features/persona/ui-reference/PersonaReferencePage')),
  'product-hub': lazy(() => import('@/features/product-hub/ProductHubPage')),
  'product-images': lazy(() => import('@/features/product-images/ProductImagesPage')),
  'template-posters': lazy(() => import('@/features/template-posters/TemplatePostersPage')),
  'poster-remake': lazy(() => import('@/features/poster-remake/PosterRemakePage')),
  'detail-page': lazy(() => import('@/features/detail-page/DetailPage')),
  'product-position': lazy(
    () => import('@/features/product-position/ui-reference/ProductPositionReferencePage'),
  ),
  'titles': lazy(() => import('@/features/titles/ui-reference/TitlesReferencePage')),
  'xiaohongshu': lazy(
    () => import('@/features/xiaohongshu/ui-reference/XiaohongshuReferencePage'),
  ),
  'wechat-article': lazy(
    () => import('@/features/wechat-article/ui-reference/WechatArticleReferencePage'),
  ),
  'moments': lazy(() => import('@/features/moments/ui-reference/MomentsReferencePage')),
  'voice': lazy(() => import('@/features/voice/ui-reference/VoiceReferencePage')),
  'digital-human': lazy(
    () => import('@/features/digital-human/ui-reference/DigitalHumanReferencePage'),
  ),
  'extension': lazy(() => import('@/features/extension/ui-reference/ExtensionReferencePage')),
  'account': lazy(() => import('@/features/account/ui-reference/AccountReferencePage')),
  'membership': lazy(
    () => import('@/features/membership/ui-reference/MembershipReferencePage'),
  ),
} as const

/** 顶栏“本地工作台 · 演示”标识：提醒这里的团队/检查表数据只是界面演示。 */
function LocalStatusBadge() {
  const { t } = useTranslation('workbench')
  const label = t('localTopbarStatus')
  return (
    <span className="lw-topbar-badge" role="img" aria-label={label} title={label}>
      <span className="lw-topbar-badge__dot" aria-hidden />
      <span className="lw-topbar-badge__text">{label}</span>
    </span>
  )
}

function LocalLoading() {
  const { t } = useTranslation('workbench')
  return (
    <div className="lw-loading" role="status" aria-live="polite">
      {t('localLoading')}
    </div>
  )
}

/** 本地壳独有入口：真实的“我的面板”，不改动旧团队演示导航常量。 */
function LocalPanelsLink({
  iconRail,
  onNavigate,
}: {
  iconRail: boolean
  onNavigate?: () => void
}) {
  return (
    <section className={`wb-nav-group lw-panels-link${iconRail ? ' lw-panels-link--rail' : ''}`} aria-label="我的面板">
      <NavLink
        to="/workbench/panels"
        onClick={onNavigate}
        className={({ isActive }) => `wb-nav-item ${isActive ? 'wb-nav-item--active' : ''}`}
        aria-label="我的面板"
      >
        <WorkbenchNavIcon icon={LayoutTemplate} />
        <span>我的面板</span>
      </NavLink>
    </section>
  )
}

/** 壳层（顶栏/侧栏）本身不依赖登录或任务状态。 */
function LocalShellLayout() {
  const { t } = useTranslation('workbench')
  const sidebar = useWorkbenchSidebarState()

  return (
    <WorkbenchFrame
      sidebar={sidebar}
      homePath={LOCAL_HOME_PATH}
      nav={{
        team: true,
        full: false,
        shortcuts: (
          <>
            <LocalPanelsLink
              iconRail={sidebar.iconRail}
              onNavigate={() => sidebar.setMobileOpen(false)}
            />
            <LocalReferenceLinks
              iconRail={sidebar.iconRail}
              onNavigate={() => sidebar.setMobileOpen(false)}
            />
            <Suspense fallback={null}>
              <TeamShortcuts
                iconRail={sidebar.iconRail}
                localDemo
                onNavigate={() => sidebar.setMobileOpen(false)}
              />
            </Suspense>
          </>
        ),
        notice: (
          <p className="lw-sidebar-note" role="note">
            {t('localSidebarNote')}
          </p>
        ),
      }}
      topbarActions={
        <>
          <LocalStatusBadge />
          <WorkbenchConfigurationMenu allowAutoTheme />
        </>
      }
    >
      <WorkbenchOutlet />
      <Suspense fallback={null}>
        <PageWorkbenchBridge />
      </Suspense>
    </WorkbenchFrame>
  )
}

/** 团队页：总控台草稿只交给 D05 面板（不自动发送）；其余页面保持演示。 */
function LocalTeamPage({ page }: { page: LocalTeamPage }) {
  const handOffDraft = useCallback((draft?: string) => {
    // D05 约定：非空字符串才会覆盖输入框草稿；不会自动发送或创建轮次。
    if (draft && draft.trim()) openAssistant({ draft })
  }, [])

  return (
    <Suspense fallback={<LocalLoading />}>
      {page === 'memory' ? (
        <BrainPage context="memory" />
      ) : page === 'knowledge' ? (
        <BrainPage context="knowledge" />
      ) : page === 'projects' ? (
        <BrainPage context="projects" />
      ) : (
        <MissionControlPage
          initialView={page === 'team' ? 'team' : 'board'}
          onOpenAssistant={handOffDraft}
        />
      )}
    </Suspense>
  )
}

/** 五页 UI 参考的本地路由容器：只读共享样例与页内预览，不接业务服务。 */
function LocalReferencePageView({ page }: { page: LocalReferencePage }) {
  if (page === 'video-script' || page === 'live-script') {
    return (
      <div className="lw-reference-page" data-lw-reference-page={page}>
        <Suspense fallback={<LocalLoading />}>
          <ScriptLabReference mode={page === 'video-script' ? 'video' : 'live'} />
        </Suspense>
      </div>
    )
  }
  const ReferencePage = referencePages[page]
  return (
    <div className="lw-reference-page" data-lw-reference-page={page}>
      <Suspense fallback={<LocalLoading />}>
        <ReferencePage />
      </Suspense>
    </div>
  )
}

/** `/`、`/workbench`、`/local.html` 在 Router 内回到本地总控台；未知路径给出本地说明。 */
function LocalPathFallback() {
  const { t } = useTranslation('workbench')
  const location = useLocation()
  const decision = resolveLocalPath(location.pathname)

  if (decision.kind === 'redirect') {
    return <Navigate to={decision.to} replace />
  }
  if (decision.kind === 'page') {
    return <Navigate to={`/workbench/${decision.page}`} replace />
  }
  return (
    <main className="lw-not-found">
      <h1>{t('localNotFoundTitle')}</h1>
      <p>{t('localNotFoundDescription')}</p>
      <Link className="lw-not-found__action" to={LOCAL_HOME_PATH}>
        {t('localNotFoundAction')}
      </Link>
    </main>
  )
}

function LocalRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={LOCAL_HOME_PATH} replace />} />
      <Route path="/workbench" element={<LocalShellLayout />}>
        <Route index element={<Navigate to="control" replace />} />
        <Route
          path="panels"
          element={
            <Suspense fallback={<LocalLoading />}>
              <PanelsPage onOpenAssistant={(draft) => openAssistant(draft ? { draft } : undefined)} />
            </Suspense>
          }
        />
        {LOCAL_TEAM_PAGES.map((page) => (
          <Route key={page} path={page} element={<LocalTeamPage page={page} />} />
        ))}
        {LOCAL_REFERENCE_PAGES.map((page) => (
          <Route key={page} path={page} element={<LocalReferencePageView page={page} />} />
        ))}
      </Route>
      <Route path="*" element={<LocalPathFallback />} />
    </Routes>
  )
}

export default function LocalWorkbench() {
  return (
    // 路由仍使用完整的 `/workbench/...` 路径：现有导航、WorkbenchOutlet 键与
    // workbenchSurfaceClassFromPathname 都按完整 pathname 编写，因此不设 basename。
    // Vite 的 `base: '/workbench/'` 只影响静态资源地址（assetUrl 使用 BASE_URL）。
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ZoomProvider>
        <ThemeProvider timed>
          <TooltipProvider delay={180}>
            <LocalAssistantProvider>
              <LocalRoutes />
              {/* D05 在本地壳里唯一挂载：关闭时只保留它自己的右下角入口。 */}
              <LocalAssistantPanel />
              <InkCapsuleToaster />
            </LocalAssistantProvider>
          </TooltipProvider>
        </ThemeProvider>
      </ZoomProvider>
    </BrowserRouter>
  )
}
