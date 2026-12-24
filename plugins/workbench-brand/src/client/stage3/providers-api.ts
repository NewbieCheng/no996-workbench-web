/**
 * Read-only adapter over official model/provider RPCs.
 * Only the three public read-only routes are called; no write, discovery,
 * account or local-file surface is touched, and only whitelisted display
 * fields are kept.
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
  readonly catalogKnown: boolean
  readonly defaultSelected: boolean
  readonly models: readonly ProviderModelEntry[]
}

export interface ProviderModelEntry {
  readonly providerId: string
  readonly groupId: string
  readonly groupName: string
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly badge?: string
}

export type ProviderCheckState = 'present' | 'absent' | 'unknown'

export interface ProviderCheck {
  readonly state: ProviderCheckState
  readonly known: boolean
  readonly text: string
}

export type RpcSourceKey = 'live' | 'directory' | 'catalog'

export interface ProviderSourceIssue {
  readonly key: RpcSourceKey
  readonly rpc: string
  readonly error: string
}

export interface ProviderSourceSummary {
  readonly key: RpcSourceKey
  readonly rpc: string
  readonly label: string
  readonly ok: boolean
  readonly error?: string
  readonly summary: string
}

export interface ProviderStatus {
  readonly id: ProviderSubscription['id']
  readonly label: string
  readonly package: string | null
  readonly providerIds: readonly string[]
  readonly routeNote: string
  readonly compatibility: 'user-local-confirmed-static'
  readonly identityKnown: boolean
  readonly live: ProviderCheck
  readonly directory: ProviderCheck
  readonly catalog: ProviderCheck
  readonly models: readonly ProviderModelEntry[]
  readonly defaultSelected: boolean
  readonly sourceIssues: readonly ProviderSourceIssue[]
  readonly headline: string
  readonly nextStep: string
  /** Official read-only RPCs expose none of the following; never inferred. */
  readonly installed: 'not-exposed'
  readonly configured: 'not-exposed'
  readonly credential: 'not-read'
  readonly availability: 'not-verified'
  readonly authorization: 'not-exposed'
  readonly quota: 'not-exposed'
}

export interface CatalogReadiness {
  readonly state: 'routable' | 'name-only' | 'unknown' | 'absent'
  readonly label: string
}

export interface ProviderOverviewOptions {
  /** Per-RPC timeout; every read-only call gets its own timer and abort scope. */
  readonly timeoutMs?: number
}

export const DEFAULT_PROVIDER_TIMEOUT_MS = 8000

/** User's local compatibility confirmation, kept strictly as a static registration. */
export const PROVIDER_SUBSCRIPTIONS: readonly ProviderSubscription[] = Object.freeze([
  {
    id: 'codex-subscription',
    label: 'Codex 订阅',
    package: 'dsh-codex-subscription@3.6.3',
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

export const RPC_SOURCE_LABELS: Readonly<Record<RpcSourceKey, { readonly rpc: string; readonly label: string }>> = Object.freeze({
  live: { rpc: 'llm/listProviders', label: '实时路由' },
  directory: { rpc: 'llm/listConfigurableProviders', label: '可配置目录' },
  catalog: { rpc: 'models/catalog', label: '模型目录' },
})

/** Redact credential-like fragments and control characters from displayed errors. */
export function sanitizeErrorText(error: unknown, maxLength = 160): string {
  let text = error instanceof Error ? error.message : String(error ?? '')
  text = text.replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
  text = text.replace(/Bearer\s+[A-Za-z0-9._~+\/-]+/gi, 'Bearer [redacted]')
  text = text.replace(/\b(?:sk|pk|rk|ghp|gho|github_pat|xoxb|xoxp|AKIA)[-_A-Za-z0-9]{8,}\b/g, '[redacted]')
  text = text.replace(/\b(api[_-]?key|token|secret|password|authorization|cookie)\s*[:=]\s*[^\s,;]+/gi, '$1=[redacted]')
  text = text.replace(/([?&](?:key|token|api_key|access_token|secret)=)[^&\s]+/gi, '$1[redacted]')
  if (!text) return '未知错误'
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text
}

function resolveTimeoutMs(value: number | undefined): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return Math.min(value, 30000)
  return DEFAULT_PROVIDER_TIMEOUT_MS
}

async function safeRpc<T>(
  method: string,
  signal: AbortSignal | undefined,
  timeoutMs: number,
): Promise<{ ok: true; value: T } | { ok: false; error: string }> {
  if (signal?.aborted) return { ok: false, error: '读取已取消' }
  const controller = new AbortController()
  let timedOut = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let rejectAborted: ((reason: Error) => void) | undefined
  const aborted = new Promise<never>((_, reject) => { rejectAborted = reject })
  const onAbort = (): void => {
    controller.abort()
    rejectAborted?.(new Error('__aborted__'))
  }
  if (signal) signal.addEventListener('abort', onAbort, { once: true })
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      timedOut = true
      controller.abort()
      reject(new Error('__timeout__'))
    }, timeoutMs)
  })
  try {
    const value = await Promise.race(signal
      ? [nativeRpc<T>(method, {}, controller.signal), timeout, aborted]
      : [nativeRpc<T>(method, {}, controller.signal), timeout])
    return { ok: true, value }
  } catch (error) {
    if (timedOut) return { ok: false, error: `${method} 读取超时（${timeoutMs} ms）` }
    if (signal?.aborted) return { ok: false, error: '读取已取消' }
    return { ok: false, error: sanitizeErrorText(error) }
  } finally {
    if (timer !== undefined) clearTimeout(timer)
    if (signal) signal.removeEventListener('abort', onAbort)
  }
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && item.length > 0).slice(0, 500)
    : []
}

function shortText(value: unknown, maxLength = 240): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined
  return value.length > maxLength ? `${value.slice(0, maxLength)}…` : value
}

export function normalizeLiveRoutes(value: unknown): LiveRoute[] {
  if (!Array.isArray(value)) return []
  const rows: LiveRoute[] = []
  for (const item of value) {
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    if (typeof record.id !== 'string' || record.id.length === 0) continue
    const id = record.id.slice(0, 160)
    rows.push({ id, name: shortText(record.name, 120) ?? id })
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
    const provider = record.provider.slice(0, 160)
    const settingsNs = typeof record.settingsNs === 'string' && record.settingsNs ? shortText(record.settingsNs, 120) : undefined
    rows.push({
      provider,
      displayName: shortText(record.displayName, 120) ?? provider,
      ...(settingsNs ? { settingsNs } : {}),
      ...(typeof record.declared === 'boolean' ? { declared: record.declared } : {}),
    })
  }
  return rows
}

function normalizeFailure(item: unknown): string {
  if (typeof item === 'string') return sanitizeErrorText(item, 200)
  if (item && typeof item === 'object') {
    const record = item as Record<string, unknown>
    const provider = typeof record.provider === 'string' && record.provider ? `${shortText(record.provider, 80)}: ` : ''
    const message = typeof record.message === 'string'
      ? record.message
      : typeof record.error === 'string'
        ? record.error
        : '读取失败'
    return sanitizeErrorText(`${provider}${message}`, 200)
  }
  return '读取失败'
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
        provider: rawDefault.provider.slice(0, 160),
        model: rawDefault.model.slice(0, 160),
        ...(typeof rawDefault.reasoningEffort === 'string' ? { reasoningEffort: shortText(rawDefault.reasoningEffort, 80) } : {}),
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
          const id = model.id.slice(0, 160)
          const description = shortText(model.description, 300)
          const badge = shortText(model.badge, 80)
          models.push({
            id,
            name: shortText(model.name, 120) ?? id,
            ...(description ? { description } : {}),
            ...(badge ? { badge } : {}),
          })
        }
      }
      groups.push({
        id: group.id.slice(0, 160),
        name: shortText(group.name, 120) ?? group.id.slice(0, 160),
        models,
      })
    }
  }
  const failures = Array.isArray(value?.failures) ? value.failures.map(normalizeFailure) : []
  return {
    defaultSelection,
    routableProviders: strings(value?.routableProviders),
    groups,
    failures,
  }
}

export async function getProviderOverview(
  signal?: AbortSignal,
  options: ProviderOverviewOptions = {},
): Promise<ProviderOverview> {
  const timeoutMs = resolveTimeoutMs(options.timeoutMs)
  const [live, directory, catalog] = await Promise.all([
    safeRpc<unknown>('llm/listProviders', signal, timeoutMs),
    safeRpc<unknown>('llm/listConfigurableProviders', signal, timeoutMs),
    safeRpc<any>('models/catalog', signal, timeoutMs),
  ])
  const normalizedCatalog = catalog.ok
    ? normalizeCatalog(catalog.value)
    : { defaultSelection: null, routableProviders: [], groups: [], failures: [] }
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

function providerModels(overview: ProviderOverview, providerIds: readonly string[]): ProviderModelEntry[] {
  const rows: ProviderModelEntry[] = []
  for (const providerId of providerIds) {
    for (const group of overview.groups) {
      if (group.id !== providerId) continue
      for (const model of group.models) {
        rows.push({
          providerId,
          groupId: group.id,
          groupName: group.name,
          id: model.id,
          name: model.name,
          ...(model.description ? { description: model.description } : {}),
          ...(model.badge ? { badge: model.badge } : {}),
        })
      }
    }
  }
  return rows
}

export function subscriptionsWithStatus(overview: ProviderOverview): SubscriptionStatus[] {
  const liveKnown = overview.sources.live.ok
  const directoryKnown = overview.sources.directory.ok
  const catalogKnown = overview.sources.catalog.ok
  return PROVIDER_SUBSCRIPTIONS.map((subscription) => {
    const models = catalogKnown && subscription.providerIds.length > 0
      ? providerModels(overview, subscription.providerIds)
      : []
    return {
      ...subscription,
      liveKnown,
      directoryKnown,
      catalogKnown,
      liveRoute: liveKnown && subscription.providerIds.some((id) => isLiveRoute(overview, id)),
      directoryEntry: directoryKnown && subscription.providerIds.some((id) => Boolean(findDirectoryEntry(overview, id))),
      defaultSelected: Boolean(overview.defaultSelection && subscription.providerIds.includes(overview.defaultSelection.provider)),
      models,
    }
  })
}

function failedSources(overview: ProviderOverview): ProviderSourceIssue[] {
  const issues: ProviderSourceIssue[] = []
  for (const key of ['live', 'directory', 'catalog'] as const) {
    const source = overview.sources[key]
    if (source.ok) continue
    issues.push({ key, rpc: RPC_SOURCE_LABELS[key].rpc, error: source.error })
  }
  return issues
}

/**
 * Split each candidate provider into provable official signals.
 * Missing/failed sources stay `unknown`; unexposed dimensions stay explicitly
 * unexposed and are never derived from static compatibility.
 */
export function providerStatuses(overview: ProviderOverview | null): ProviderStatus[] {
  const issues = overview ? failedSources(overview) : []
  return PROVIDER_SUBSCRIPTIONS.map((subscription) => {
    const providerIds = subscription.providerIds
    const identityKnown = providerIds.length > 0
    if (!overview) {
      const pending: ProviderCheck = { state: 'unknown', known: false, text: '尚未读取官方只读接口' }
      return {
        ...subscription,
        identityKnown,
        live: pending,
        directory: pending,
        catalog: pending,
        models: [],
        defaultSelected: false,
        sourceIssues: issues,
        headline: '等待官方只读状态',
        nextStep: '等待读取完成，或点击刷新重试',
        installed: 'not-exposed',
        configured: 'not-exposed',
        credential: 'not-read',
        availability: 'not-verified',
        authorization: 'not-exposed',
        quota: 'not-exposed',
      }
    }

    let live: ProviderCheck
    let directory: ProviderCheck
    let catalog: ProviderCheck
    if (!identityKnown) {
      const unknownText = '路由身份未核实，无法关联官方实时路由'
      live = { state: 'unknown', known: false, text: unknownText }
      directory = { state: 'unknown', known: false, text: '路由身份未核实，无法关联可配置目录' }
      catalog = { state: 'unknown', known: false, text: '路由身份未核实，无法关联目录模型' }
    } else {
      if (!overview.sources.live.ok) {
        live = { state: 'unknown', known: false, text: '无法确认（llm/listProviders 读取失败）' }
      } else {
        const matched = providerIds.filter((id) => isLiveRoute(overview, id))
        live = matched.length > 0
          ? { state: 'present', known: true, text: `已见 live 路由 ${matched.join('、')}（不证明已登录或可用）` }
          : { state: 'absent', known: true, text: `当前未见精确 live 路由（${providerIds.join('、')}）；未启用或未注册，不证明插件未安装` }
      }
      if (!overview.sources.directory.ok) {
        directory = { state: 'unknown', known: false, text: '无法确认（llm/listConfigurableProviders 读取失败）' }
      } else {
        const matched = providerIds.filter((id) => Boolean(findDirectoryEntry(overview, id)))
        directory = matched.length > 0
          ? { state: 'present', known: true, text: `目录有精确项 ${matched.join('、')}（不证明插件已安装或已授权）` }
          : { state: 'absent', known: true, text: `可配置目录未见精确项（${providerIds.join('、')}）：未配置或未启用，不能据此断言未安装` }
      }
      if (!overview.sources.catalog.ok) {
        catalog = { state: 'unknown', known: false, text: '无法确认（models/catalog 读取失败）' }
      } else {
        const models = providerModels(overview, providerIds)
        const routable = providerIds.some((id) => overview.routableProviders.includes(id))
        if (models.length > 0 && routable) {
          catalog = { state: 'present', known: true, text: `目录列出 ${models.length} 个模型（不保证调用成功）` }
        } else if (models.length > 0) {
          catalog = { state: 'absent', known: true, text: '目录分组列出模型，但未标记为可路由' }
        } else {
          catalog = { state: 'absent', known: true, text: '当前目录未列出该路由模型（不可确认可用）' }
        }
      }
    }

    const models = identityKnown && overview.sources.catalog.ok
      ? providerModels(overview, providerIds)
      : []
    const defaultSelected = Boolean(overview.defaultSelection && providerIds.includes(overview.defaultSelection.provider))
    let headline: string
    if (!identityKnown) {
      headline = '身份待核 · 无法确认安装、连接或模型'
    } else if (issues.length > 0) {
      headline = '部分状态无法确认（接口失败）'
    } else if (live.state === 'present' && models.length > 0) {
      headline = `路由已注册 · 目录 ${models.length} 个模型`
    } else if (live.state === 'present') {
      headline = '路由已注册 · 目录未列出模型'
    } else if (directory.state === 'present' && models.length > 0) {
      headline = `目录可见 · 目录 ${models.length} 个模型`
    } else if (directory.state === 'present') {
      headline = '目录可见 · 未见 live 路由'
    } else if (models.length > 0) {
      headline = `目录 ${models.length} 个模型 · 未见 live 路由`
    } else {
      headline = '官方列表未见精确项'
    }
    let nextStep: string
    if (!identityKnown) {
      nextStep = '在官方插件页与设置页核对安装和路由身份'
    } else if (issues.length > 0) {
      nextStep = '重试只读接口后再确认状态'
    } else if (live.state === 'present') {
      nextStep = '在官方设置「模型」中查看或管理连接'
    } else {
      nextStep = '在官方设置「模型」或插件页核对安装与启用'
    }
    return {
      ...subscription,
      identityKnown,
      live,
      directory,
      catalog,
      models,
      defaultSelected,
      sourceIssues: issues,
      headline,
      nextStep,
      installed: 'not-exposed',
      configured: 'not-exposed',
      credential: 'not-read',
      availability: 'not-verified',
      authorization: 'not-exposed',
      quota: 'not-exposed',
    }
  })
}

/** Compact per-interface status rows; each failure stays isolated and retryable. */
export function sourceSummaries(overview: ProviderOverview | null): ProviderSourceSummary[] {
  if (!overview) {
    return (['live', 'directory', 'catalog'] as const).map((key) => ({
      key,
      rpc: RPC_SOURCE_LABELS[key].rpc,
      label: RPC_SOURCE_LABELS[key].label,
      ok: false,
      summary: '等待读取',
    }))
  }
  const rows: ProviderSourceSummary[] = []
  for (const key of ['live', 'directory', 'catalog'] as const) {
    const source = overview.sources[key]
    const base = { key, rpc: RPC_SOURCE_LABELS[key].rpc, label: RPC_SOURCE_LABELS[key].label }
    if (!source.ok) {
      rows.push({ ...base, ok: false, error: source.error, summary: '读取失败' })
      continue
    }
    if (key === 'live') {
      rows.push({ ...base, ok: true, summary: `已读取 ${overview.liveRoutes.length} 条 live 路由` })
    } else if (key === 'directory') {
      rows.push({ ...base, ok: true, summary: `已读取 ${overview.directory.length} 条可配置目录项` })
    } else {
      const count = overview.groups.reduce((total, group) => total + group.models.length, 0)
      rows.push({
        ...base,
        ok: true,
        summary: `已读取 ${overview.groups.length} 组 / ${count} 个模型${overview.failures.length > 0 ? `；目录内部失败项 ${overview.failures.length} 条` : ''}`,
      })
    }
  }
  return rows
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
