/**
 * Shared contract for real Studio task deliveries and their unread state.
 *
 * One delivery projects one verified, already-persisted Studio history version.
 * It never carries chat content, credentials, a model client or scheduling
 * authority. The creative page/history remains the owner of the result; this
 * ledger only remembers which version was delivered and whether the user has
 * opened it yet.
 */
export const STUDIO_DELIVERY_API = '/local/v1/studio-deliveries' as const
export const STUDIO_DELIVERY_ACTIONS: Readonly<{ state: string; viewed: string; adopt: string }> = Object.freeze({
  state: 'state',
  viewed: 'viewed',
  adopt: 'adopted',
})

export type StudioDeliveryStatus = 'unread' | 'viewed'

export interface StudioDelivery {
  readonly id: string
  readonly pageId: string
  readonly pageLabel: string
  readonly title: string
  readonly summary: string
  /**
   * Lightweight state does not repeat the full creative text; the complete
   * body is read from the target Studio history entry (`historyId`).
   */
  readonly content?: string
  readonly createdAt: number
  readonly status: StudioDeliveryStatus
  readonly adoptedAt?: number
  readonly rootSessionId: string
  readonly memberId: string
  readonly memberName: string
  readonly taskId: string
  readonly taskRevision?: number
  readonly actionId: string
  readonly skillName: string
  readonly skillVersion: string
  readonly contentHash: string
  readonly seq: number
  readonly turn?: number
  readonly historyId: string
}

export interface StudioDeliveryState {
  readonly revision: number
  readonly deliveries: readonly StudioDelivery[]
  readonly unreadByPage: Readonly<Record<string, number>>
  /** Bounded diagnostic list for real completions that could not be delivered yet. */
  readonly pending?: readonly StudioDeliveryPending[]
}

export interface StudioDeliveryPending {
  readonly id: string
  readonly pageId?: string
  readonly title?: string
  readonly reason: string
  readonly updatedAt: number
}

export const STUDIO_DELIVERY_PAGE_LABELS: Readonly<Record<string, string>> = Object.freeze({
  persona: '建立人设',
  'product-hub': '产品中心',
  'product-images': '产品细节图',
  posters: '模板海报',
  'poster-remake': '海报复刻',
  'detail-page': '电商详情页',
  position: '产品定位',
  titles: '爆款标题',
  'video-script': '短视频创作',
  'live-script': '直播脚本',
  xiaohongshu: '小红书快捷创作',
  'wechat-article': '公众号快捷创作',
  moments: '朋友圈快捷创作',
  copy: '通用文案',
  voice: '配音工坊',
  'digital-human': '数字人',
  extension: '素材整理',
})

export function studioDeliveryPageLabel(pageId: string): string {
  return STUDIO_DELIVERY_PAGE_LABELS[pageId] ?? pageId
}

export function unreadCountsByPage(
  deliveries: readonly Pick<StudioDelivery, 'pageId' | 'status'>[],
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const delivery of deliveries) {
    if (delivery.status !== 'unread') continue
    counts[delivery.pageId] = (counts[delivery.pageId] ?? 0) + 1
  }
  return counts
}

export function isStudioDeliveryState(value: unknown): value is StudioDeliveryState {
  if (!value || typeof value !== 'object') return false
  const state = value as Record<string, unknown>
  return Array.isArray(state.deliveries) && typeof state.revision === 'number' && Boolean(state.unreadByPage)
}

export const STUDIO_DELIVERY_EVENT = 'no996:studio-delivery-change'
export const STUDIO_DELIVERY_VIEW_EVENT = 'no996:studio-delivery-viewed'
export const STUDIO_DELIVERY_OPEN_EVENT = 'no996:studio-delivery-open'
/** Tells a mounted Studio page to show its history and focus one persisted entry. */
export const STUDIO_DELIVERY_FOCUS_EVENT = 'no996:studio-delivery-focus'

export interface StudioDeliveryFocusDetail {
  readonly id: string
  readonly pageId: string
  readonly historyId: string
}
