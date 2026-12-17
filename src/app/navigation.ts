import {
  AudioLines,
  BadgeHelp,
  BookOpen,
  Brain,
  Clapperboard,
  CreditCard,
  FolderKanban,
  Images,
  LayoutDashboard,
  LayoutTemplate,
  Mic,
  Package,
  Palette,
  PenLine,
  Puzzle,
  Sparkles,
  Target,
  UserRound,
  Users,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import {
  WORKBENCH_BRAND_WECHAT,
  WORKBENCH_BRAND_WECHAT_MOMENTS,
  WORKBENCH_BRAND_XIAOHONGSHU,
} from './workbench-brand-assets'

export type NavAvailability = 'demo' | 'pending' | 'desktop'

export type NavItem = {
  id: string
  labelKey: string
  descriptionKey: string
  group: string
  groupKey?: string
  icon: LucideIcon
  brandIcon?: string
  path?: string
  availability: NavAvailability
  badge?: 'beta' | 'new'
}

export const DESKTOP_ONLY_GROUP = 'desktop-only'
export const DESKTOP_ONLY_GROUP_KEY = 'navGroupDesktopOnly'

/** 保留的团队演示导航。 */
export const teamNavigation = [
  { id: 'control', labelKey: 'navControl', icon: LayoutDashboard, path: '/workbench/control' },
  { id: 'team', labelKey: 'navTeam', icon: Users, path: '/workbench/team' },
  { id: 'memory', labelKey: 'navMemory', icon: Brain, path: '/workbench/memory' },
  { id: 'knowledge', labelKey: 'navKnowledge', icon: BookOpen, path: '/workbench/knowledge' },
  { id: 'projects', labelKey: 'navProjects', icon: FolderKanban, path: '/workbench/projects' },
] as const

export const localWorkbenchNavigation = teamNavigation
export type LocalWorkbenchPageId = (typeof localWorkbenchNavigation)[number]['id']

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
  labelKey: string
  descriptionKey: string
  icon: LucideIcon
  brandIcon?: string
  path: string
  groupKey: 'navGroupContent' | 'navGroupAv' | 'navGroupDownload' | 'navGroupAccount'
}

export const localReferenceNavigation: readonly LocalReferenceNavItem[] = [
  { id: 'persona', labelKey: 'navPersona', descriptionKey: 'navDescPersona', icon: UserRound, path: '/workbench/persona', groupKey: 'navGroupContent' },
  { id: 'product-hub', labelKey: 'navProductHub', descriptionKey: 'navDescProductHub', icon: Package, path: '/workbench/product-hub', groupKey: 'navGroupContent' },
  { id: 'product-images', labelKey: 'navProductImages', descriptionKey: 'navDescProductImages', icon: Images, path: '/workbench/product-images', groupKey: 'navGroupContent' },
  { id: 'template-posters', labelKey: 'navTemplatePosters', descriptionKey: 'navDescTemplatePosters', icon: Palette, path: '/workbench/template-posters', groupKey: 'navGroupContent' },
  { id: 'poster-remake', labelKey: 'navPosterRemake', descriptionKey: 'navDescPosterRemake', icon: Sparkles, path: '/workbench/poster-remake', groupKey: 'navGroupContent' },
  { id: 'detail-page', labelKey: 'navDetailPage', descriptionKey: 'navDescDetailPage', icon: LayoutTemplate, path: '/workbench/detail-page', groupKey: 'navGroupContent' },
  { id: 'product-position', labelKey: 'navProductPosition', descriptionKey: 'navDescProductPosition', icon: Target, path: '/workbench/product-position', groupKey: 'navGroupContent' },
  { id: 'titles', labelKey: 'navTitles', descriptionKey: 'navDescTitles', icon: BadgeHelp, path: '/workbench/titles', groupKey: 'navGroupContent' },
  { id: 'video-script', labelKey: 'navVideoScript', descriptionKey: 'navDescVideoScript', icon: Clapperboard, path: '/workbench/video-script', groupKey: 'navGroupContent' },
  { id: 'live-script', labelKey: 'navLiveScript', descriptionKey: 'navDescLiveScript', icon: Mic, path: '/workbench/live-script', groupKey: 'navGroupContent' },
  { id: 'xiaohongshu', labelKey: 'navXiaohongshu', descriptionKey: 'navDescXiaohongshu', icon: PenLine, brandIcon: WORKBENCH_BRAND_XIAOHONGSHU, path: '/workbench/xiaohongshu', groupKey: 'navGroupContent' },
  { id: 'wechat-article', labelKey: 'navWechatArticle', descriptionKey: 'navDescWechatArticle', icon: PenLine, brandIcon: WORKBENCH_BRAND_WECHAT, path: '/workbench/wechat-article', groupKey: 'navGroupContent' },
  { id: 'moments', labelKey: 'navMoments', descriptionKey: 'navDescMoments', icon: Images, brandIcon: WORKBENCH_BRAND_WECHAT_MOMENTS, path: '/workbench/moments', groupKey: 'navGroupContent' },
  { id: 'voice', labelKey: 'navVoice', descriptionKey: 'navDescVoice', icon: AudioLines, path: '/workbench/voice', groupKey: 'navGroupAv' },
  { id: 'digital-human', labelKey: 'navDigitalHuman', descriptionKey: 'navDescDigitalHuman', icon: UserRound, path: '/workbench/digital-human', groupKey: 'navGroupAv' },
  { id: 'extension', labelKey: 'navExtension', descriptionKey: 'navDescExtension', icon: Puzzle, path: '/workbench/extension', groupKey: 'navGroupDownload' },
  { id: 'account', labelKey: 'navAccount', descriptionKey: 'navDescAccount', icon: WalletCards, path: '/workbench/account', groupKey: 'navGroupAccount' },
  { id: 'membership', labelKey: 'navMembership', descriptionKey: 'navDescMembership', icon: CreditCard, path: '/workbench/membership', groupKey: 'navGroupAccount' },
]

export const localReferencePaths: readonly string[] = localReferenceNavigation.map((item) => item.path)

export const navGroups = ['navGroupContent', 'navGroupAv', 'navGroupDownload', 'navGroupAccount'] as const

export const navGroupKeys: Record<(typeof navGroups)[number] | typeof DESKTOP_ONLY_GROUP, string> = {
  navGroupContent: 'navGroupContent',
  navGroupAv: 'navGroupAv',
  navGroupDownload: 'navGroupDownload',
  navGroupAccount: 'navGroupAccount',
  [DESKTOP_ONLY_GROUP]: DESKTOP_ONLY_GROUP_KEY,
}

export const navGroupIcons: Record<(typeof navGroups)[number] | typeof DESKTOP_ONLY_GROUP, LucideIcon> = {
  navGroupContent: Sparkles,
  navGroupAv: AudioLines,
  navGroupDownload: Puzzle,
  navGroupAccount: WalletCards,
  [DESKTOP_ONLY_GROUP]: Sparkles,
}

export const navGroupBrandIcons: Partial<Record<(typeof navGroups)[number] | typeof DESKTOP_ONLY_GROUP, string>> = {}

const groupLabel: Record<LocalReferenceNavItem['groupKey'], string> = {
  navGroupContent: '内容创作',
  navGroupAv: '音视频',
  navGroupDownload: '下载与安装',
  navGroupAccount: '账号',
}

/** 可添加的本地面板工具列表（账号/会员不是工具面板）。 */
export const navigation: NavItem[] = localReferenceNavigation.map((item) => ({
  ...item,
  group: groupLabel[item.groupKey],
  availability: 'demo',
}))

export const desktopOnlyNavigation: NavItem[] = []
