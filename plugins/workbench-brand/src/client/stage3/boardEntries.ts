/**
 * Role display helpers and the business-page entry seam for board nodes.
 *
 * Studio pages are owned by their own tickets. A node entry dispatches a
 * cancelable `no996:open-business-page` event (and checks the optional
 * `window.__no996OpenBusinessPage` hook); when nothing is registered the
 * caller shows a truthful "not connected yet" note and never pretends a page
 * opened. Entries never send a prompt, dispatch a member or write a task.
 *
 * Studio (the right-hand side of the boundary) only accepts canonical ids.
 * 产品定位 (`position`) has been merged into 产品中心 (`product-hub`), so legacy
 * `product-position`, `position` and `template-posters` ids are normalized at
 * this boundary before any event, hook call or recommendation leaves this module.
 */
import type { Stage3Role } from './api.ts'

export type RoleCategory = 'lead' | 'review' | 'plan' | 'visual' | 'writing' | 'video' | 'general'

export interface RolePageEntry {
  pageId: string
  label: string
}

export interface BusinessPageContext {
  roleId: string
  templateId: string
  source: 'node' | 'detail'
}

export interface BusinessPageDetail extends BusinessPageContext {
  pageId: string
}

export const PAGE_TABS: Readonly<Record<string, string>> = Object.freeze({
  'product-hub': '产品中心',
  'product-images': '产品细节图',
  posters: '模板海报',
  'poster-remake': '海报复刻',
  'detail-page': '电商详情页',
  titles: '爆款标题',
  'video-script': '视频脚本',
  'live-script': '直播脚本',
  xiaohongshu: '小红书工坊',
  'wechat-article': '公众号工坊',
  moments: '朋友圈运营',
  voice: '配音工坊',
  'digital-human': '数字人',
})

/** Legacy panel/route ids → canonical Studio page ids. */
export const PAGE_ID_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  'product-position': 'product-hub',
  position: 'product-hub',
  'template-posters': 'posters',
})

/** Normalize a legacy page id to the canonical Studio id; unknown ids pass through trimmed. */
export function normalizeBusinessPageId(pageId: string): string {
  const trimmed = typeof pageId === 'string' ? pageId.trim() : ''
  return PAGE_ID_ALIASES[trimmed] ?? trimmed
}

/** Display label for a canonical or legacy page id. */
export function businessPageLabel(pageId: string): string | undefined {
  return PAGE_TABS[normalizeBusinessPageId(pageId)]
}

export const BUSINESS_PAGE_EVENT = 'no996:open-business-page'

function roleNameText(role: Stage3Role): string {
  return `${role.id} ${role.name}`
}

function roleText(role: Stage3Role): string {
  return `${role.id} ${role.name} ${role.duty ?? ''} ${role.brief ?? ''}`
}

export function roleCategory(role: Stage3Role): RoleCategory {
  if (role.lead) return 'lead'
  if (role.reviewer) return 'review'
  if (role.presetId === 'openfilm-video-editing') return 'video'
  const name = roleNameText(role)
  if (/视频|分镜|短视频|剪辑/.test(name)) return 'video'
  if (/详情|编排|组版/.test(name)) return 'writing'
  if (/摄影|海报|主视觉|设计|视觉|画面|图片生成/.test(name)) return 'visual'
  if (/文本创作/.test(name)) return 'writing'
  if (/文案|标题|编辑|主编|选题|公众号|朋友圈|社媒|稿件|内容主管|内容/.test(name)) return 'writing'
  if (/产品|策划|研究|策略|洞察|渠道|投放|数据|反馈|运营|分析/.test(name)) return 'plan'
  const text = roleText(role)
  if (/视频|分镜|短视频/.test(text)) return 'video'
  if (/详情|编排|组版/.test(text)) return 'writing'
  if (/摄影|海报|主视觉|设计|视觉|画面/.test(text)) return 'visual'
  if (/文案|标题|编辑|主编|选题|公众号|朋友圈|社媒|稿件|内容主管/.test(text)) return 'writing'
  if (/产品|策划|研究|策略|洞察|渠道|投放|数据|反馈|运营|分析/.test(text)) return 'plan'
  return 'general'
}

function pushPages(target: RolePageEntry[], ids: readonly string[], seen: Set<string>): void {
  for (const id of ids) {
    const canonical = normalizeBusinessPageId(id)
    if (seen.has(canonical)) continue
    const label = PAGE_TABS[canonical]
    if (!label) continue
    seen.add(canonical)
    target.push({ pageId: canonical, label })
  }
}

/** Related creation pages derived from the role's real duty keywords. */
export function relatedPagesForRole(role: Stage3Role): RolePageEntry[] {
  const category = roleCategory(role)
  const name = roleNameText(role)
  const text = roleText(role)
  const pages: RolePageEntry[] = []
  const seen = new Set<string>()
  if (category === 'lead' || category === 'review') return pages

  if (/详情|编排|组版/.test(name)) {
    pushPages(pages, ['detail-page'], seen)
    if (/编排/.test(name)) pushPages(pages, ['product-images'], seen)
    return pages
  }
  if (category === 'video') {
    pushPages(pages, /直播/.test(name) ? ['live-script', 'video-script'] : ['video-script'], seen)
  } else if (category === 'visual') {
    if (/摄影|细节图|配图|图片/.test(name)) pushPages(pages, ['product-images'], seen)
    if (/复刻|参考图/.test(name)) pushPages(pages, ['poster-remake'], seen)
    if (/海报|主视觉|设计|视觉/.test(name)) pushPages(pages, ['posters'], seen)
    pushPages(pages, ['product-images', 'posters'], seen)
  } else if (category === 'writing') {
    if (/朋友圈/.test(name)) pushPages(pages, ['moments'], seen)
    if (/公众号/.test(name)) pushPages(pages, ['wechat-article'], seen)
    if (/小红书|图文/.test(name)) pushPages(pages, ['xiaohongshu'], seen)
    if (/标题|选题|主编|内容主管|内容/.test(name)) pushPages(pages, ['titles'], seen)
    if (/内容主管|主编/.test(name)) pushPages(pages, ['wechat-article'], seen)
    if (/社媒|朋友圈/.test(text) && !/朋友圈/.test(name)) pushPages(pages, ['moments'], seen)
    pushPages(pages, ['titles', /社媒|朋友圈/.test(text) ? 'moments' : 'wechat-article'], seen)
  } else if (category === 'plan') {
    if (/数据|反馈|复盘|运营/.test(name)) pushPages(pages, ['moments', 'wechat-article'], seen)
    if (/渠道|投放|创意|验证/.test(name)) pushPages(pages, ['titles', 'product-hub'], seen)
    if (/产品|定位|策划|研究|卖点/.test(name)) pushPages(pages, ['product-hub'], seen)
    pushPages(pages, ['product-hub'], seen)
  } else {
    pushPages(pages, ['product-hub'], seen)
  }
  return pages.slice(0, 4)
}

/** First sentence / compact duty used on the node card. */
export function shortDuty(role: Stage3Role, max = 42): string {
  const source = (role.duty ?? role.brief ?? '职责待补充').replace(/\s+/g, ' ').trim()
  if (source.length <= max) return source
  return `${source.slice(0, max - 1)}…`
}

/**
 * Dispatch the business-page request and report whether a registered page
 * accepted it. The caller must show a truthful message when this is false.
 */
export function openBusinessPage(pageId: string, context: BusinessPageContext): boolean {
  const detail: BusinessPageDetail = { pageId: normalizeBusinessPageId(pageId), ...context }
  let handled = false
  const target = (globalThis as any).window
  if (target && typeof target.dispatchEvent === 'function' && typeof target.CustomEvent === 'function') {
    try {
      const event = new target.CustomEvent(BUSINESS_PAGE_EVENT, { detail, cancelable: true })
      handled = target.dispatchEvent(event) === false
    } catch {
      handled = false
    }
  }
  if (!handled && target && typeof target.__no996OpenBusinessPage === 'function') {
    try {
      handled = target.__no996OpenBusinessPage(detail) !== false
    } catch {
      handled = false
    }
  }
  return handled
}
