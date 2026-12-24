import { Eye, LayoutGrid, ListTodo, ScrollText, type LucideIcon } from 'lucide-react'
import type { PanoWidgetId } from './model.ts'

export interface PanoWidgetMeta {
  readonly id: PanoWidgetId
  readonly title: string
  readonly description: string
  readonly icon: LucideIcon
}

/** Titles, icons and library blurbs for the four real rail widgets. */
export const PANO_WIDGET_META: Record<PanoWidgetId, PanoWidgetMeta> = {
  reviews: {
    id: 'reviews',
    title: '等你审阅',
    description: '真实待审项与演示拍板入口',
    icon: Eye,
  },
  recentTasks: {
    id: 'recentTasks',
    title: '最近任务',
    description: '最近任务的状态、负责人与任务中心入口',
    icon: ListTodo,
  },
  team: {
    id: 'team',
    title: '团队概览',
    description: '当前快照的指标、指挥节点与协作部门',
    icon: LayoutGrid,
  },
  logs: {
    id: 'logs',
    title: '运行日志',
    description: '开发版运行记录，可按分类筛选与展开',
    icon: ScrollText,
  },
}
