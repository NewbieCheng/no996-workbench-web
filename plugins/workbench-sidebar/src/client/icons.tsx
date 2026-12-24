/**
 * Unified icon catalog for @no996/workbench-sidebar.
 *
 * Uses `lucide-react` (16px, strokeWidth 1.75, currentColor) for EVERY UI/nav
 * icon so the entire sidebar shares one cohesive open-source icon language.
 * The only colored exceptions are the 3 official social platform marks
 * (小红书 / 公众号 / 朋友圈) copied verbatim from no996-design-kit.
 */
import {
  AudioLines,
  Bell,
  Blocks,
  Brain,
  Check,
  ChevronDown,
  Clapperboard,
  Clock,
  Copy,
  Download,
  FolderKanban,
  Image,
  LayoutGrid,
  LayoutTemplate,
  Library,
  MessageSquare,
  Mic,
  Package,
  PanelRight,
  PanelsTopLeft,
  PenLine,
  Plus,
  Puzzle,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Target,
  Type,
  UserRound,
  UserSquare2,
  Users,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  WechatIcon,
  WechatMomentsIcon,
  XiaohongshuIcon,
} from '../../../workbench-brand/src/client/design-kit/PlatformIcons.tsx'
import type { SidebarBucketId } from './model.ts'

export { Bell, Check, ChevronDown, LayoutGrid, MessageSquare, PanelRight, Plus, Puzzle, RotateCcw, Search, Settings, X }

const PANEL_ICON_BY_LABEL = new Map<string, LucideIcon>([
  ['总控台', LayoutGrid],
  ['我的团队', Users],
  ['记忆', Brain],
  ['我的记忆', Brain],
  ['知识库', Library],
  ['我的项目', FolderKanban],
  ['我的面板', PanelsTopLeft],
  ['人设账号卡', UserRound],
  ['产品中心', Package],
  ['产品细节图', Image],
  ['模板海报', LayoutTemplate],
  ['海报复刻', Copy],
  ['电商详情页', ShoppingBag],
  ['产品定位', Target],
  ['爆款标题', Type],
  ['视频脚本', Clapperboard],
  ['直播脚本', Mic],
  ['配音工坊', AudioLines],
  ['数字人', UserSquare2],
  ['采集与素材', Download],
  ['插件', Blocks],
  ['自动化任务', Clock],
])

export function renderUnifiedPanelIcon(label: string, size = 16) {
  if (label === '小红书工坊') return <XiaohongshuIcon size={size} />
  if (label === '公众号工坊') return <WechatIcon size={size} />
  if (label === '朋友圈运营') return <WechatMomentsIcon size={size} />
  const Icon = PANEL_ICON_BY_LABEL.get(label)
  if (Icon) return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
  return null
}

export function UnifiedGroupIcon({ id, size = 16 }: { id: SidebarBucketId; size?: number }) {
  if (id === 'content') return <PenLine size={size} strokeWidth={1.75} aria-hidden="true" />
  if (id === 'audio-video') return <Video size={size} strokeWidth={1.75} aria-hidden="true" />
  return <Puzzle size={size} strokeWidth={1.75} aria-hidden="true" />
}
