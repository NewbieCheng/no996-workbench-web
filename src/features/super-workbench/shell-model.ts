/**
 * 超级工作台外壳的纯展示模型：二级导航宽度、空间状态与分组说明。
 * 这里不接触 DOM、网络或持久化，供 Node 测试直接校验。
 */
import type { SuperNavGroupId, SpaceState } from './model.ts'

export const SWB_SECONDARY_MIN = 174
export const SWB_SECONDARY_MAX = 315
export const SWB_SECONDARY_DEFAULT = 211
export const SWB_SECONDARY_STEP = 12

/** 一级导航显示名；首页模块的二级栏标题仍使用 model 中的「总控台」。 */
export const SUPER_RAIL_LABELS: Readonly<Record<SuperNavGroupId, string>> = {
  home: '首页',
  chat: '对话',
  agents: '智能体',
  tools: '工具',
  projects: '项目',
  memory: '记忆',
  knowledge: '知识库',
  settings: '设置',
}

export function clampSecondaryWidth(width: number): number {
  if (!Number.isFinite(width)) return SWB_SECONDARY_DEFAULT
  return Math.round(Math.min(SWB_SECONDARY_MAX, Math.max(SWB_SECONDARY_MIN, width)))
}

/** 拖柄键盘操作：方向键步进，Home/End 到边界，其余按键不处理。 */
export function nextSecondaryWidth(current: number, key: string, step = SWB_SECONDARY_STEP): number | null {
  switch (key) {
    case 'ArrowLeft':
      return clampSecondaryWidth(current - step)
    case 'ArrowRight':
      return clampSecondaryWidth(current + step)
    case 'Home':
      return SWB_SECONDARY_MIN
    case 'End':
      return SWB_SECONDARY_MAX
    default:
      return null
  }
}

/** 首次进入首页时二级栏默认收起；其他分组默认展开。 */
export function defaultSecondaryOpen(pageGroup: SuperNavGroupId): boolean {
  return pageGroup !== 'home'
}

export type SpaceTone = 'ok' | 'idle' | 'busy' | 'error'

export interface SpaceStatePresentation {
  readonly tone: SpaceTone
  /** 明确带「示例」字样，避免把设计预览看成真实连接状态。 */
  readonly label: string
  /** 窄屏顶栏仍要显示的文字状态，不能只靠颜色圆点。 */
  readonly shortLabel: string
}

export const SPACE_STATE_PRESENTATION: Readonly<Record<SpaceState, SpaceStatePresentation>> = {
  ready: { tone: 'ok', label: '就绪 · 示例', shortLabel: '就绪' },
  stopped: { tone: 'idle', label: '未启动 · 示例', shortLabel: '未启动' },
  starting: { tone: 'busy', label: '启动中 · 示例', shortLabel: '启动中' },
  draining: { tone: 'busy', label: '收尾中 · 示例', shortLabel: '收尾中' },
  error: { tone: 'error', label: '启动失败 · 示例', shortLabel: '启动失败' },
}

export function describeSpaceState(state: SpaceState): SpaceStatePresentation {
  return SPACE_STATE_PRESENTATION[state]
}

/** 预览中允许页面读取/写入的能力边界：只有本地界面与只读示例，不含发送或会话能力。 */
export const SUP_PREVIEW_CAPABILITIES = [
  'page.read',
  'reference.preview',
  'draft.local',
  'space.read',
  'workspace.read',
] as const
