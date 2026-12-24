import type { TeamArchitecture } from '../../../../../../shared/team-architectures.ts'

/** Top-level Stage3 modes. Ids and labels are the stable persisted/display contract. */
export const STAGE3_MODE_OPTIONS = [
  ['panorama', '全景协作'],
  ['plane', '平面指挥'],
  ['island', '3D 空间'],
  ['group', '工作群'],
  ['team', '我的团队'],
] as const
export type Stage3Mode = typeof STAGE3_MODE_OPTIONS[number][0]
export const STAGE3_MODE_IDS: readonly Stage3Mode[] = STAGE3_MODE_OPTIONS.map(([id]) => id)

/** Modes offered by the top-bar view menu (the team roster is a separate tab). */
export const DISPLAY_MODE_OPTIONS = [
  ['panorama', '全景协作', '指挥中枢、部门联动与记忆知识全景'],
  ['plane', '平面指挥', '节点画布与分工连线'],
  ['island', '3D 空间', '立体工位与协作动效'],
  ['group', '工作群', '消息流与任务进度'],
] as const
export type DisplayMode = typeof DISPLAY_MODE_OPTIONS[number][0]
export const DISPLAY_MODE_IDS: readonly DisplayMode[] = DISPLAY_MODE_OPTIONS.map(([id]) => id)

/** Default home is the live collaboration panorama; a stored user choice still wins. */
export const DEFAULT_STAGE3_MODE: Stage3Mode = 'panorama'
export const DEFAULT_ARCHITECTURE: TeamArchitecture = 'parallel'
export const TEAM_ARCHITECTURE_IDS: readonly TeamArchitecture[] = ['quick', 'parallel', 'delivery', 'multimedia']
export const QUICK_KINDS = ['text', 'image', 'video'] as const
export type Stage3QuickKind = typeof QUICK_KINDS[number]

const isOneOf = <T extends string>(value: string | null, options: readonly T[]): value is T =>
  value !== null && (options as readonly string[]).includes(value)

export const isStage3Mode = (value: string | null): value is Stage3Mode => isOneOf(value, STAGE3_MODE_IDS)
export const isDisplayMode = (value: string | null): value is DisplayMode => isOneOf(value, DISPLAY_MODE_IDS)
export const isTeamArchitecture = (value: string | null): value is TeamArchitecture => isOneOf(value, TEAM_ARCHITECTURE_IDS)

export function stage3ModeLabel(mode: Stage3Mode): string {
  return STAGE3_MODE_OPTIONS.find(([id]) => id === mode)?.[1] ?? mode
}

/** The `team` tab is not a persisted display mode: it falls back to the default panorama. */
export function defaultDisplayModeFor(mode: Stage3Mode): DisplayMode {
  if (mode === 'panorama' || mode === 'plane' || mode === 'island' || mode === 'group') return mode
  return 'panorama'
}

/** Storage keys for one exact space/root pointer. Never a second board or session store. */
export function homeStorageKeys(pin: string) {
  return {
    root: pin,
    defaultMode: `${pin}:defaultMode`,
    defaultPlan: `${pin}:default`,
    planForRoot: (root: string) => `${pin}:plan:${root}`,
    demoScenario: `${pin}:demoScenario`,
    panorama: `${pin}:pano`,
  } as const
}
