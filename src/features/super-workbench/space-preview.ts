/**
 * 圆角工作台 · 空间管理设计预览的纯状态机。
 * 只演示界面与确认流程；不调用 SpaceManager、/local/v1、真实启动器或存储。
 */
import { SUPER_PREVIEW_FIXTURE, type SpaceId, type SpaceState, type SuperSpace } from './model.ts'

export interface PreviewSpace extends Omit<SuperSpace, 'state'> {
  readonly state: SpaceState
  readonly mounted: boolean
  /** 仅界面示例，不存在真实任务。 */
  readonly runningTasks: number
  readonly failOnce: boolean
  readonly failure: string | null
}

export interface PreviewSpaceState {
  readonly spaces: readonly PreviewSpace[]
  readonly activeId: SpaceId
  readonly pendingSwitchTo: SpaceId | null
  readonly pendingUnmountId: SpaceId | null
  readonly nextNumber: number
}

export type PreviewSpaceAction =
  | { readonly type: 'REQUEST_SWITCH'; readonly to: SpaceId }
  | { readonly type: 'CANCEL_SWITCH' }
  | { readonly type: 'SWITCH_NOW'; readonly to: SpaceId }
  | { readonly type: 'ADD_SPACE'; readonly label: string; readonly failFirst: boolean }
  | { readonly type: 'START_BEGIN'; readonly id: SpaceId }
  | { readonly type: 'START_RESULT'; readonly id: SpaceId; readonly ok: boolean }
  | { readonly type: 'MOUNT_SPACE'; readonly id: SpaceId }
  | { readonly type: 'REQUEST_UNMOUNT'; readonly id: SpaceId }
  | { readonly type: 'CANCEL_UNMOUNT' }
  | { readonly type: 'CONFIRM_UNMOUNT' }

export const PREVIEW_SPACE_LABEL_MAX = 20

export function initialPreviewSpaceState(): PreviewSpaceState {
  const spaces: PreviewSpace[] = SUPER_PREVIEW_FIXTURE.spaces.map((space, index) => ({
    ...space,
    mounted: true,
    runningTasks: index === 0 ? 1 : 0,
    failOnce: false,
    failure: null,
  }))
  return {
    spaces,
    activeId: spaces[0]!.id,
    pendingSwitchTo: null,
    pendingUnmountId: null,
    nextNumber: 1,
  }
}

export function previewSpaceLabelError(label: string, existing: readonly PreviewSpace[]): string | null {
  const trimmed = label.trim()
  if (trimmed.length === 0) return '请输入空间名称。'
  if (trimmed.length > PREVIEW_SPACE_LABEL_MAX) return `空间名称最多 ${PREVIEW_SPACE_LABEL_MAX} 个字符。`
  if (/[\u0000-\u001f\u007f]/u.test(trimmed)) return '空间名称不能包含控制字符。'
  if (existing.some((space) => space.label === trimmed)) return '已有同名示例空间，请换一个名称。'
  return null
}

export function activePreviewSpace(state: PreviewSpaceState): PreviewSpace {
  return state.spaces.find((space) => space.id === state.activeId) ?? state.spaces[0]!
}

export function findPreviewSpace(state: PreviewSpaceState, id: SpaceId): PreviewSpace | undefined {
  return state.spaces.find((space) => space.id === id)
}

export function unmountBlocker(state: PreviewSpaceState, id: SpaceId): string | null {
  const target = findPreviewSpace(state, id)
  if (target === undefined || !target.mounted) return '这个空间已经解除挂载。'
  if (state.spaces.filter((space) => space.mounted).length <= 1) {
    return '至少保留一个已挂载的示例空间；当前工作台不能没有活动空间。'
  }
  return null
}

export function mountedPreviewSpaces(state: PreviewSpaceState): readonly PreviewSpace[] {
  return state.spaces.filter((space) => space.mounted)
}

function patchSpace(
  state: PreviewSpaceState,
  id: SpaceId,
  update: (space: PreviewSpace) => PreviewSpace,
): PreviewSpaceState {
  let changed = false
  const spaces = state.spaces.map((space) => {
    if (space.id !== id) return space
    const next = update(space)
    if (next !== space) changed = true
    return next
  })
  return changed ? { ...state, spaces } : state
}

function nextMountedId(state: PreviewSpaceState, excluded: SpaceId): SpaceId | null {
  const candidates = state.spaces.filter((space) => space.mounted && space.id !== excluded)
  return (candidates.find((space) => space.state === 'ready') ?? candidates[0])?.id ?? null
}

export function previewSpaceReducer(state: PreviewSpaceState, action: PreviewSpaceAction): PreviewSpaceState {
  switch (action.type) {
    case 'REQUEST_SWITCH': {
      const target = findPreviewSpace(state, action.to)
      if (target === undefined || target.id === state.activeId || !target.mounted) return state
      const active = activePreviewSpace(state)
      if (active.runningTasks > 0) return { ...state, pendingSwitchTo: action.to, pendingUnmountId: null }
      return { ...state, activeId: target.id, pendingSwitchTo: null, pendingUnmountId: null }
    }
    case 'CANCEL_SWITCH':
      return state.pendingSwitchTo === null ? state : { ...state, pendingSwitchTo: null }
    case 'SWITCH_NOW': {
      const target = findPreviewSpace(state, action.to)
      if (target === undefined || target.id === state.activeId || !target.mounted) return state
      return { ...state, activeId: target.id, pendingSwitchTo: null, pendingUnmountId: null }
    }
    case 'ADD_SPACE': {
      let number = state.nextNumber
      let id = `sample-preview-${number}`
      while (state.spaces.some((space) => space.id === id)) {
        number += 1
        id = `sample-preview-${number}`
      }
      const space: PreviewSpace = {
        id,
        label: action.label.trim(),
        state: 'starting',
        sample: true,
        mounted: true,
        runningTasks: 0,
        failOnce: action.failFirst,
        failure: null,
      }
      return {
        spaces: [...state.spaces, space],
        activeId: id,
        pendingSwitchTo: null,
        pendingUnmountId: null,
        nextNumber: number + 1,
      }
    }
    case 'START_BEGIN':
      return patchSpace(state, action.id, (space) => {
        if (!space.mounted || space.state !== 'error') return space
        return { ...space, state: 'starting', failure: null }
      })
    case 'START_RESULT':
      return patchSpace(state, action.id, (space) => {
        if (space.state !== 'starting' || !space.mounted) return space
        if (action.ok) return { ...space, state: 'ready', failure: null, failOnce: false }
        return {
          ...space,
          state: 'error',
          failOnce: false,
          failure: '示例启动失败：未创建真实实例，也没有留下未关闭进程。可重试。',
        }
      })
    case 'MOUNT_SPACE': {
      if (state.pendingUnmountId !== null) return state
      const target = findPreviewSpace(state, action.id)
      if (target === undefined || target.mounted) return state
      return {
        ...patchSpace(state, action.id, (space) => ({
          ...space,
          mounted: true,
          state: 'starting',
          runningTasks: 0,
          failure: null,
        })),
        activeId: action.id,
        pendingSwitchTo: null,
      }
    }
    case 'REQUEST_UNMOUNT':
      if (unmountBlocker(state, action.id) !== null) return state
      return { ...state, pendingUnmountId: action.id, pendingSwitchTo: null }
    case 'CANCEL_UNMOUNT':
      return state.pendingUnmountId === null ? state : { ...state, pendingUnmountId: null }
    case 'CONFIRM_UNMOUNT': {
      const id = state.pendingUnmountId
      if (id === null || unmountBlocker(state, id) !== null) return state
      const afterUnmount: PreviewSpaceState = {
        ...patchSpace(state, id, (space) => ({
          ...space,
          mounted: false,
          state: 'stopped',
          runningTasks: 0,
          failure: null,
        })),
        pendingUnmountId: null,
      }
      if (state.activeId !== id) return afterUnmount
      const next = nextMountedId(afterUnmount, id)
      return next === null ? afterUnmount : { ...afterUnmount, activeId: next }
    }
    default:
      return state
  }
}
