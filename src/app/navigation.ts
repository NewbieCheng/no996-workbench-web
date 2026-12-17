import {
  AudioLines,
  BookOpen,
  Brain,
  FolderKanban,
  LayoutDashboard,
  Users,
  BadgeHelp,
  Clapperboard,
  Film,
  Folder,
  Globe,
  House,
  Images,
  LayoutTemplate,
  Mic,
  Monitor,
  Package,
  Palette,
  PenLine,
  Presentation,
  Puzzle,
  Scissors,
  ShieldCheck,
  Sparkles,
  SquareTerminal,
  Target,
  TrendingUp,
  UserRound,
  CreditCard,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import {
  WORKBENCH_BRAND_AUDIO_VIDEO,
  WORKBENCH_BRAND_WECHAT,
  WORKBENCH_BRAND_WECHAT_MOMENTS,
  WORKBENCH_BRAND_XIAOHONGSHU,
} from './workbench-brand-assets'

export type PageId =
  | 'home'
  | 'persona'
  | 'product-position'
  | 'titles'
  | 'video-script'
  | 'live-script'
  | 'xiaohongshu'
  | 'wechat-article'
  | 'moments'
  | 'voice'
  | 'digital-human'
  | 'ip-video'
  | 'video-factory'
  | 'extension'
  | 'account'
  | 'membership'

export type DesktopNavId =
  | 'desktop-product'
  | 'desktop-product-marketing'
  | 'desktop-ppt'
  | 'desktop-ecom-visual'
  | 'desktop-promo-key-visual'
  | 'desktop-compliance'
  | 'desktop-files'
  | 'desktop-terminal'
  | 'desktop-computer-use'
  | 'desktop-browser'
  | 'desktop-ai-video-edit'

export type NavItemId = PageId | DesktopNavId

export type NavAvailability = 'demo' | 'pending' | 'desktop'

export type NavItem = {
  id: NavItemId
  /** i18n key under `workbench` namespace */
  labelKey: string
  /** i18n key for short description under `workbench` namespace */
  descriptionKey: string
  group: string
  /** i18n key for group title; empty = top-level (home) */
  groupKey?: string
  icon: LucideIcon
  /** Full-color mark from `public/`; overrides stroke icon when set. */
  brandIcon?: string
  path?: string
  availability: NavAvailability
  /** Small label beside the title in the sidebar (e.g. Beta / New). */
  badge?: 'beta' | 'new'
}

export const DESKTOP_ONLY_GROUP = '桌面端专属'
export const DESKTOP_ONLY_GROUP_KEY = 'navGroupDesktopOnly'

/** 本地开发和演示版共用工作台，保留原首页与业务分组。 */
export const showTeamPages = import.meta.env.DEV || import.meta.env.MODE === 'team-demo'
export const teamNavigation = [
  { id: 'control', labelKey: 'navControl', icon: LayoutDashboard, path: '/workbench/control' },
  { id: 'team', labelKey: 'navTeam', icon: Users, path: '/workbench/team' },
  { id: 'memory', labelKey: 'navMemory', icon: Brain, path: '/workbench/memory' },
  { id: 'knowledge', labelKey: 'navKnowledge', icon: BookOpen, path: '/workbench/knowledge' },
  { id: 'projects', labelKey: 'navProjects', icon: FolderKanban, path: '/workbench/projects' },
] as const

/**
 * 本地工作台（独立入口，D06）显式使用的页面集合：只保留既有团队演示，
 * 不要求旧登录，也不包含账号/会员与第二批尚未迁入的五页入口。
 * 旧 `showTeamPages`（DEV / team-demo）语义保持原样；本地入口不依赖它。
 */
export const localWorkbenchNavigation = teamNavigation
export type LocalWorkbenchPageId = (typeof localWorkbenchNavigation)[number]['id']

/**
 * 第二批五页 UI 参考（U1–U5）的本地导航。
 * 只由本地壳显式渲染，不加入旧版 `navigation`（旧 dev/team-demo 的 App 未注册这些路由）；
 * 顺序对齐 §2.4：位于“人设定位”之后、“产品定位”之前——本地壳没有这两个业务页，
 * 因此作为“内容创作”分组的前五个入口出现。
 */
export type LocalReferencePageId =
  | 'persona'
  | 'product-hub'
  | 'product-images'
  | 'template-posters'
  | 'poster-remake'
  | 'detail-page'
  | 'product-position'
  | 'titles'
  | 'video-script'
  | 'live-script'
  | 'xiaohongshu'
  | 'wechat-article'
  | 'moments'
  | 'voice'
  | 'digital-human'
  | 'extension'
  | 'account'
  | 'membership'

export type LocalReferenceNavItem = {
  id: LocalReferencePageId
  /** i18n key under `workbench` namespace */
  labelKey: string
  /** i18n key under `workbench` namespace */
  descriptionKey: string
  icon: LucideIcon
  brandIcon?: string
  path: string
  groupKey: 'navGroupContent' | 'navGroupAv' | 'navGroupDownload' | 'navGroupAccount'
}

export const localReferenceNavigation: readonly LocalReferenceNavItem[] = [
  {
    id: 'persona',
    labelKey: 'navPersona',
    descriptionKey: 'navDescPersona',
    icon: UserRound,
    path: '/workbench/persona',
    groupKey: 'navGroupContent',
  },
  {
    id: 'product-hub',
    labelKey: 'navProductHub',
    descriptionKey: 'navDescProductHub',
    icon: Package,
    path: '/workbench/product-hub',
    groupKey: 'navGroupContent',
  },
  {
    id: 'product-images',
    labelKey: 'navProductImages',
    descriptionKey: 'navDescProductImages',
    icon: Images,
    path: '/workbench/product-images',
    groupKey: 'navGroupContent',
  },
  {
    id: 'template-posters',
    labelKey: 'navTemplatePosters',
    descriptionKey: 'navDescTemplatePosters',
    icon: Palette,
    path: '/workbench/template-posters',
    groupKey: 'navGroupContent',
  },
  {
    id: 'poster-remake',
    labelKey: 'navPosterRemake',
    descriptionKey: 'navDescPosterRemake',
    icon: Sparkles,
    path: '/workbench/poster-remake',
    groupKey: 'navGroupContent',
  },
  {
    id: 'detail-page',
    labelKey: 'navDetailPage',
    descriptionKey: 'navDescDetailPage',
    icon: LayoutTemplate,
    path: '/workbench/detail-page',
    groupKey: 'navGroupContent',
  },
  {
    id: 'product-position',
    labelKey: 'navProductPosition',
    descriptionKey: 'navDescProductPosition',
    icon: Target,
    path: '/workbench/product-position',
    groupKey: 'navGroupContent',
  },
  {
    id: 'titles',
    labelKey: 'navTitles',
    descriptionKey: 'navDescTitles',
    icon: BadgeHelp,
    path: '/workbench/titles',
    groupKey: 'navGroupContent',
  },
  {
    id: 'video-script',
    labelKey: 'navVideoScript',
    descriptionKey: 'navDescVideoScript',
    icon: Clapperboard,
    path: '/workbench/video-script',
    groupKey: 'navGroupContent',
  },
  {
    id: 'live-script',
    labelKey: 'navLiveScript',
    descriptionKey: 'navDescLiveScript',
    icon: Mic,
    path: '/workbench/live-script',
    groupKey: 'navGroupContent',
  },
  {
    id: 'xiaohongshu',
    labelKey: 'navXiaohongshu',
    descriptionKey: 'navDescXiaohongshu',
    icon: PenLine,
    brandIcon: WORKBENCH_BRAND_XIAOHONGSHU,
    path: '/workbench/xiaohongshu',
    groupKey: 'navGroupContent',
  },
  {
    id: 'wechat-article',
    labelKey: 'navWechatArticle',
    descriptionKey: 'navDescWechatArticle',
    icon: PenLine,
    brandIcon: WORKBENCH_BRAND_WECHAT,
    path: '/workbench/wechat-article',
    groupKey: 'navGroupContent',
  },
  {
    id: 'moments',
    labelKey: 'navMoments',
    descriptionKey: 'navDescMoments',
    icon: Images,
    brandIcon: WORKBENCH_BRAND_WECHAT_MOMENTS,
    path: '/workbench/moments',
    groupKey: 'navGroupContent',
  },
  {
    id: 'voice',
    labelKey: 'navVoice',
    descriptionKey: 'navDescVoice',
    icon: AudioLines,
    path: '/workbench/voice',
    groupKey: 'navGroupAv',
  },
  {
    id: 'digital-human',
    labelKey: 'navDigitalHuman',
    descriptionKey: 'navDescDigitalHuman',
    icon: UserRound,
    path: '/workbench/digital-human',
    groupKey: 'navGroupAv',
  },
  {
    id: 'extension',
    labelKey: 'navExtension',
    descriptionKey: 'navDescExtension',
    icon: Puzzle,
    path: '/workbench/extension',
    groupKey: 'navGroupDownload',
  },
  {
    id: 'account',
    labelKey: 'navAccount',
    descriptionKey: 'navDescAccount',
    icon: WalletCards,
    path: '/workbench/account',
    groupKey: 'navGroupAccount',
  },
  {
    id: 'membership',
    labelKey: 'navMembership',
    descriptionKey: 'navDescMembership',
    icon: CreditCard,
    path: '/workbench/membership',
    groupKey: 'navGroupAccount',
  },
]

/** 五页参考路由的本地 surface 修饰（`workbench-surface.ts` 由主控补充；本地壳用包装器兜底）。 */
export const localReferencePaths: readonly string[] = localReferenceNavigation.map((item) => item.path)

export const navigation: NavItem[] = [
  {
    id: 'home',
    labelKey: 'navHome',
    descriptionKey: 'navDescHome',
    group: '',
    icon: House,
    path: '/workbench',
    availability: 'demo',
  },
  {
    id: 'persona',
    labelKey: 'navPersona',
    descriptionKey: 'navDescPersona',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: UserRound,
    path: '/workbench/persona',
    availability: 'demo',
  },
  {
    id: 'product-position',
    labelKey: 'navProductPosition',
    descriptionKey: 'navDescProductPosition',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: Target,
    path: '/workbench/product-position',
    availability: 'demo',
    badge: 'new',
  },
  {
    id: 'titles',
    labelKey: 'navTitles',
    descriptionKey: 'navDescTitles',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: BadgeHelp,
    path: '/workbench/titles',
    availability: 'demo',
  },
  {
    id: 'video-script',
    labelKey: 'navVideoScript',
    descriptionKey: 'navDescVideoScript',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: Clapperboard,
    path: '/workbench/video-script',
    availability: 'demo',
  },
  {
    id: 'live-script',
    labelKey: 'navLiveScript',
    descriptionKey: 'navDescLiveScript',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: Mic,
    path: '/workbench/live-script',
    availability: 'demo',
  },
  {
    id: 'xiaohongshu',
    labelKey: 'navXiaohongshu',
    descriptionKey: 'navDescXiaohongshu',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: PenLine,
    brandIcon: WORKBENCH_BRAND_XIAOHONGSHU,
    path: '/workbench/xiaohongshu',
    availability: 'demo',
    badge: 'beta',
  },
  {
    id: 'wechat-article',
    labelKey: 'navWechatArticle',
    descriptionKey: 'navDescWechatArticle',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: PenLine,
    brandIcon: WORKBENCH_BRAND_WECHAT,
    path: '/workbench/wechat-article',
    availability: 'demo',
    badge: 'beta',
  },
  {
    id: 'moments',
    labelKey: 'navMoments',
    descriptionKey: 'navDescMoments',
    group: '内容创作',
    groupKey: 'navGroupContent',
    icon: Images,
    brandIcon: WORKBENCH_BRAND_WECHAT_MOMENTS,
    path: '/workbench/moments',
    availability: 'demo',
    badge: 'new',
  },
  {
    id: 'voice',
    labelKey: 'navVoice',
    descriptionKey: 'navDescVoice',
    group: '音视频',
    groupKey: 'navGroupAv',
    icon: AudioLines,
    path: '/workbench/voice',
    availability: 'demo',
  },
  {
    id: 'digital-human',
    labelKey: 'navDigitalHuman',
    descriptionKey: 'navDescDigitalHuman',
    group: '音视频',
    groupKey: 'navGroupAv',
    icon: UserRound,
    path: '/workbench/digital-human',
    availability: 'pending',
  },
  {
    id: 'ip-video',
    labelKey: 'navIPVideo',
    descriptionKey: 'navDescIPVideo',
    group: '音视频',
    groupKey: 'navGroupAv',
    icon: Clapperboard,
    path: '/workbench/ip-video',
    availability: 'demo',
    badge: 'beta',
  },
  {
    id: 'video-factory',
    labelKey: 'navVideoFactory',
    descriptionKey: 'navDescVideoFactory',
    group: '音视频',
    groupKey: 'navGroupAv',
    icon: Film,
    path: '/workbench/video-factory',
    availability: 'demo',
    badge: 'beta',
  },
  {
    id: 'extension',
    labelKey: 'navExtension',
    descriptionKey: 'navDescExtension',
    group: '下载与安装',
    groupKey: 'navGroupDownload',
    icon: Puzzle,
    path: '/workbench/extension',
    availability: 'demo',
    badge: 'beta',
  },
  {
    id: 'account',
    labelKey: 'navAccount',
    descriptionKey: 'navDescAccount',
    group: '账号',
    groupKey: 'navGroupAccount',
    icon: WalletCards,
    path: '/workbench/account',
    availability: 'demo',
  },
  {
    id: 'membership',
    labelKey: 'navMembership',
    descriptionKey: 'navDescMembership',
    group: '账号',
    groupKey: 'navGroupAccount',
    icon: CreditCard,
    path: '/workbench/membership',
    availability: 'demo',
  },
]

/** 桌面端专属入口：侧栏展示但不可导航。 */
export const desktopOnlyNavigation: NavItem[] = [
  {
    id: 'desktop-product',
    labelKey: 'navDesktopProduct',
    descriptionKey: 'navDescDesktopProduct',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Package,
    availability: 'desktop',
  },
  {
    id: 'desktop-product-marketing',
    labelKey: 'navDesktopProductMarketing',
    descriptionKey: 'navDescDesktopProductMarketing',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: TrendingUp,
    availability: 'desktop',
  },
  {
    id: 'desktop-ppt',
    labelKey: 'navDesktopPpt',
    descriptionKey: 'navDescDesktopPpt',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Presentation,
    availability: 'desktop',
  },
  {
    id: 'desktop-ecom-visual',
    labelKey: 'navDesktopEcomVisual',
    descriptionKey: 'navDescDesktopEcomVisual',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Images,
    availability: 'desktop',
  },
  {
    id: 'desktop-promo-key-visual',
    labelKey: 'navDesktopPromoKeyVisual',
    descriptionKey: 'navDescDesktopPromoKeyVisual',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Palette,
    availability: 'desktop',
  },
  {
    id: 'desktop-compliance',
    labelKey: 'navDesktopCompliance',
    descriptionKey: 'navDescDesktopCompliance',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: ShieldCheck,
    availability: 'desktop',
  },
  {
    id: 'desktop-files',
    labelKey: 'navDesktopFiles',
    descriptionKey: 'navDescDesktopFiles',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Folder,
    availability: 'desktop',
  },
  {
    id: 'desktop-terminal',
    labelKey: 'navDesktopTerminal',
    descriptionKey: 'navDescDesktopTerminal',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: SquareTerminal,
    availability: 'desktop',
  },
  {
    id: 'desktop-computer-use',
    labelKey: 'navDesktopComputerUse',
    descriptionKey: 'navDescDesktopComputerUse',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Monitor,
    availability: 'desktop',
  },
  {
    id: 'desktop-browser',
    labelKey: 'navDesktopBrowser',
    descriptionKey: 'navDescDesktopBrowser',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Globe,
    availability: 'desktop',
  },
  {
    id: 'desktop-ai-video-edit',
    labelKey: 'navDesktopAiVideoEdit',
    descriptionKey: 'navDescDesktopAiVideoEdit',
    group: DESKTOP_ONLY_GROUP,
    groupKey: DESKTOP_ONLY_GROUP_KEY,
    icon: Scissors,
    availability: 'desktop',
  },
]

export const navGroups = ['内容创作', '音视频', '下载与安装', '账号'] as const

export const navGroupKeys: Record<(typeof navGroups)[number], string> = {
  内容创作: 'navGroupContent',
  音视频: 'navGroupAv',
  '下载与安装': 'navGroupDownload',
  账号: 'navGroupAccount',
}

/** 一级分组图标（对齐桌面 nav-group-trigger）。 */
export const navGroupIcons: Record<(typeof navGroups)[number] | typeof DESKTOP_ONLY_GROUP, LucideIcon> = {
  内容创作: PenLine,
  音视频: AudioLines,
  '下载与安装': Puzzle,
  账号: WalletCards,
  [DESKTOP_ONLY_GROUP]: Monitor,
}

export const navGroupBrandIcons: Partial<
  Record<(typeof navGroups)[number] | typeof DESKTOP_ONLY_GROUP, string>
> = {
  音视频: WORKBENCH_BRAND_AUDIO_VIDEO,
}

export const legacyRoutes: Record<string, string> = {
  '/': '/workbench',
  '/home': '/workbench',
  '/account': '/workbench/account',
  '/membership': '/workbench/membership',
  '/pricing': '/workbench/membership',
  '/persona': '/workbench/persona',
  '/titles': '/workbench/titles',
  '/video': '/workbench/video-script',
  '/live': '/workbench/live-script',
  '/note': '/workbench/xiaohongshu',
  '/wechat': '/workbench/wechat-article',
  '/moments': '/workbench/moments',
  '/voice': '/workbench/voice',
  '/digital': '/workbench/digital-human',
  '/extension': '/workbench/extension',
}
