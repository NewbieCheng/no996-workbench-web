import { PAGE_REGISTRY } from '../../shared/panel-contract.ts'
import {
  CapabilityCatalogSchema,
  type CapabilityAvailability,
  type CapabilityCatalog,
  type CapabilityCategory,
  type CapabilityItem,
} from '../../shared/capability-contract.ts'
import type { SystemOverview } from '../../shared/system-contract.ts'

const IMAGE_PAGES = new Set(['product-images', 'template-posters', 'poster-remake', 'detail-page'])
const READONLY_PAGES = new Set(['account', 'membership'])
const ANALYSIS_PAGES = new Set(['knowledge', 'projects', 'memory', 'product-hub', 'persona', 'product-position', 'extension'])

function categoryFor(pageId: string): CapabilityCategory {
  if (READONLY_PAGES.has(pageId)) return 'readonly'
  if (IMAGE_PAGES.has(pageId)) return 'image'
  if (ANALYSIS_PAGES.has(pageId)) return 'analysis'
  return 'text'
}

/**
 * Page registry metadata for the V3 workbench. Model/tool readiness belongs to
 * the official Host and must come from its runtime receipt; this catalog does
 * not infer readiness from installed files or old SDK configuration.
 */
export function buildCapabilityCatalog(overview: SystemOverview): CapabilityCatalog {
  const items: CapabilityItem[] = Object.values(PAGE_REGISTRY).map((entry) => {
    const category = categoryFor(entry.id)
    const availability: CapabilityAvailability = 'preview_only'
    const reason =
      category === 'readonly'
        ? '账号与会员仅支持本人只读核对，不开放自动写入或代付。'
        : '该页面目前是官方客户端内的离线 UI 预览；真实模型与业务动作由各自专项接入后另行验收。'

    return {
      id: `${entry.id}/${entry.primaryActionKey}@1`,
      pageId: entry.id,
      action: entry.primaryActionKey,
      version: 1,
      title: entry.label,
      category,
      availability,
      reason,
      slotKey: entry.outputSlotKeys[0] ?? 'draft',
    }
  })

  return CapabilityCatalogSchema.parse({
    generatedAt: overview.observedAt,
    textReady: false,
    imageReady: false,
    teamObservedReady: false,
    items,
  })
}
