/**
 * Read-only adapter over official model/provider RPCs.
 * Never calls credentials/settings/discoverModels or reads DSH_HOME files.
 */
import { nativeRpc } from './api.ts'

export type SourceState = { readonly ok: true } | { readonly ok: false; readonly error: string }

export interface LiveRoute {
  readonly id: string
  readonly name: string
}

export interface DirectoryEntry {
  readonly provider: string
  readonly displayName: string
  readonly settingsNs?: string
  readonly declared?: boolean
}

export interface CatalogModel {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly badge?: string
}

export interface CatalogGroup {
  readonly id: string
  readonly name: string
  readonly models: readonly CatalogModel[]
}

export interface ProviderOverview {
  readonly liveRoutes: readonly LiveRoute[]
  readonly directory: readonly DirectoryEntry[]
  readonly defaultSelection: { readonly provider: string; readonly model: string; readonly reasoningEffort?: string } | null
  readonly routableProviders: readonly string[]
  readonly groups: readonly CatalogGroup[]
  readonly failures: readonly string[]
  readonly sources: {
    readonly live: SourceState
    readonly directory: SourceState
    readonly catalog: SourceState
  }
}

export interface ProviderSubscription {
  readonly id: 'codex-subscription' | 'opencode-go' | 'doubao-work'
  readonly label: string
  readonly package: string | null
  readonly providerIds: readonly string[]
  readonly routeNote: string
  readonly compatibility: 'user-local-confirmed-static'
}

export interface SubscriptionStatus extends ProviderSubscription {
  readonly liveRoute: boolean
  readonly directoryEntry: boolean
  readonly liveKnown: boolean
  readonly directoryKnown: boolean
}

export interface CatalogReadiness {
  readonly state: 'routable' | 'name-only' | 'unknown' | 'absent'
  readonly label: string
}

/** User's local compatibility confirmation, kept strictly as a static registration. */
export const PROVIDER_SUBSCRIPTIONS: readonly ProviderSubscription[] = Object.freeze([
  {
    id: 'codex-subscription',
    label: 'Codex 订阅',
    package: 'dsh-codex-subscription@3.4.0',
    providerIds: ['openai-codex'],
    routeNote: 'stock pi-ai 目录也含同名 openai-codex；目录或 live 命中都不能证明是本订阅已装/已授权。',
    compatibility: 'user-local-confirmed-static',
  },
  {
    id: 'opencode-go',
    label: 'OpenCode Go',
    package: 'dsh-opencode-go@0.7.4',
    providerIds: ['dsh-opencode-go'],
    routeNote: '项目指定路由 dsh-opencode-go；stock 的 opencode-go 不是同一路由。',
    compatibility: 'user-local-confirmed-static',
  },
  {
    id: 'doubao-work',
    label: '豆包工作',
    package: null,
    providerIds: [],
    routeNote: '豆包包名、版本与 provider id 未核实；以本机官方插件页和设置页为准，不猜测。',
    compatibility: 'user-local-confirmed-static',
  },
])

function errorText(error: unknown): string {
  if (error instanceof Error) return error.message.slice(0, 200)
  return String(error ?? '未知错误').slice(0, 200)
}

async function safeRpc<T>(method: string, signal?: AbortSignal): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  try {
    return { ok: true, value: await nativeRpc<T>(method, {}, signal) }
  } catch (error) {
    return { ok: false, error: errorText(error) }
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : []
}

export function normalizeLiveRoutes(value: unknown): LiveRoute[] {
  if (!Array.isArray(value)) return []
  const rows: LiveRoute[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string' || record.id.length === 0) continue
    rows.push({ id: record.id, name: typeof record.name === 'string' && record.name ? record.name : record.id })
  }
  return rows
}

export function normalizeDirectory(value: unknown): DirectoryEntry[] {
  if (!Array.isArray(value)) return []
  const rows: DirectoryEntry[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (typeof record.provider !== 'string' || record.provider.length === 0) continue
    rows.push({
      provider: record.provider,
      displayName: typeof record.displayName === 'string' && record.displayName ? record.displayName : record.provider,
      ...(typeof record.settingsNs === 'string' ? { settingsNs: record.settingsNs } : {}),
      ...(typeof record.declared === 'boolean' ? { declared: record.declared } : {}),
    })
  }
  return rows
}

export function normalizeCatalog(value: any): {
  defaultSelection: ProviderOverview['defaultSelection']
  routableProviders: string[]
  groups: CatalogGroup[]
  failures: string[]
} {
  const rawDefault = value?.default
  const defaultSelection = rawDefault && typeof rawDefault.provider === 'string' && typeof rawDefault.model === 'string'
    ? {
        provider: rawDefault.provider,
        model: rawDefault.model,
        ...(typeof rawDefault.reasoningEffort === 'string' ? { reasoningEffort: rawDefault.reasoningEffort } : {}),
      }
    : null
  const groups: CatalogGroup[] = []
  if (Array.isArray(value?.groups)) {
    for (const group of value.groups) {
      if (!group || typeof group !== 'object' || typeof group.id !== 'string') continue
      const models: CatalogModel[] = []
      if (Array.isArray(group.models)) {
        for (const model of group.models) {
          if (!model || typeof model !== 'object' || typeof model.id !== 'string') continue
          models.push({
            id: model.id,
            name: typeof model.name === 'string' && model.name ? model.name : model.id,
            ...(typeof model.description === 'string' ? { description: model.description } : {}),
            ...(typeof model.badge === 'string' ? { badge: model.badge } : {}),
          })
        }
      }
      groups.push({ id: group.id, name: typeof group.name === 'string' && group.name ? group.name : group.id, models })
    }
  }
  const failures = Array.isArray(value?.failures)
    ? value.failures.map((item: any) => {
        if (typeof item === 'string') return item.slice(0, 200)
        if (item && typeof item === 'object') {
          const provider = typeof item.provider === 'string' ? `${item.provider}: ` : ''
          const message = typeof item.message === 'string' ? item.message : typeof item.error === 'string' ? item.error : '读取失败'
          return `${provider}${message}`.slice(0, 200)
        }
        return '读取失败'
      })
    : []
  return {
    defaultSelection,
    routableProviders: strings(value?.routableProviders),
    groups,
    failures,
  }
}

export async function getProviderOverview(signal?: AbortSignal): Promise<ProviderOverview> {
  const [live, directory, catalog] = await Promise.all([
    safeRpc<unknown>('llm/listProviders', signal),
    safeRpc<unknown>('llm/listConfigurableProviders', signal),
    safeRpc<any>('models/catalog', signal),
  ])
  const normalizedCatalog = catalog.ok ? normalizeCatalog(catalog.value) : { defaultSelection: null, routableProviders: [], groups: [], failures: [] }
  return {
    liveRoutes: live.ok ? normalizeLiveRoutes(live.value) : [],
    directory: directory.ok ? normalizeDirectory(directory.value) : [],
    defaultSelection: normalizedCatalog.defaultSelection,
    routableProviders: normalizedCatalog.routableProviders,
    groups: normalizedCatalog.groups,
    failures: normalizedCatalog.failures,
    sources: {
      live: live.ok ? { ok: true } : { ok: false, error: live.error },
      directory: directory.ok ? { ok: true } : { ok: false, error: directory.error },
      catalog: catalog.ok ? { ok: true } : { ok: false, error: catalog.error },
    },
  }
}

export function isLiveRoute(overview: ProviderOverview, providerId: string): boolean {
  return overview.liveRoutes.some((route) => route.id === providerId)
}

export function findDirectoryEntry(overview: ProviderOverview, providerId: string): DirectoryEntry | undefined {
  return overview.directory.find((entry) => entry.provider === providerId)
}

export function subscriptionsWithStatus(overview: ProviderOverview): SubscriptionStatus[] {
  const liveKnown = overview.sources.live.ok
  const directoryKnown = overview.sources.directory.ok
  return PROVIDER_SUBSCRIPTIONS.map((subscription) => ({
    ...subscription,
    liveKnown,
    directoryKnown,
    liveRoute: liveKnown && subscription.providerIds.some((id) => isLiveRoute(overview, id)),
    directoryEntry: directoryKnown && subscription.providerIds.some((id) => Boolean(findDirectoryEntry(overview, id))),
  }))
}

export function catalogReadiness(overview: ProviderOverview): CatalogReadiness {
  if (!overview.sources.catalog.ok) return { state: 'unknown', label: '官方模型目录读取失败，不能判断可用性。' }
  if (!overview.defaultSelection) return { state: 'absent', label: '官方未给出默认模型配置名。' }
  const { provider, model } = overview.defaultSelection
  const routable = overview.routableProviders.includes(provider) &&
    overview.groups.some((group) => group.id === provider && group.models.some((item) => item.id === model))
  return routable
    ? { state: 'routable', label: '官方模型目录列出了该默认模型的可路由项。' }
    : { state: 'name-only', label: '仅为默认配置名，当前官方目录没有该模型的可路由项。' }
}

export function overviewStatus(overview: ProviderOverview): 'ready' | 'partial' | 'error' {
  const states = [overview.sources.live.ok, overview.sources.directory.ok, overview.sources.catalog.ok]
  const ok = states.filter(Boolean).length
  if (ok === states.length) return 'ready'
  return ok === 0 ? 'error' : 'partial'
}

export function routableModelCount(overview: ProviderOverview): number {
  return overview.groups.reduce((total, group) => total + group.models.length, 0)
}
