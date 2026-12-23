/**
 * Static sidebar configuration and small persisted UI preferences.
 * Pure constants/helpers only; no React or DOM imports beyond guarded storage.
 */

export type SidebarTabId = 'workbench' | 'workspaces'

export const TAB_STORAGE_KEY = 'no996.l4.sidebar.tab.v1'

export function readActiveTab(): SidebarTabId {
  try {
    if (typeof localStorage === 'undefined') return 'workbench'
    return localStorage.getItem(TAB_STORAGE_KEY) === 'workspaces' ? 'workspaces' : 'workbench'
  } catch {
    return 'workbench'
  }
}

export function writeActiveTab(tab: SidebarTabId): void {
  try {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(TAB_STORAGE_KEY, tab)
  } catch {
    // Ignore storage errors.
  }
}

export interface InstalledExtensionBundle {
  readonly name: string
  readonly label: string
  readonly enabled: boolean
}

export interface SidebarSpaceInfo {
  readonly spaceId: string
  readonly label: string
  readonly controlOrigin: string
}

export type SidebarRowBadge = 'new' | 'beta'

/** Static promo badges for rows without unread deliveries. */
export const ROW_BADGES: ReadonlyMap<string, SidebarRowBadge> = new Map<string, SidebarRowBadge>([
  ['产品定位', 'new'],
  ['小红书工坊', 'beta'],
  ['公众号工坊', 'beta'],
  ['朋友圈运营', 'new'],
  ['采集与素材', 'beta'],
])
