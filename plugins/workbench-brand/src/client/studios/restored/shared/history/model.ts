/**
 * Pure history state model for the restored studio pages: stable storage
 * keys, scope helpers, filtering/selection, status copy, provenance labels
 * and delivery-state derivation. No React, DOM or host dependency.
 */
import type {
  StudioContext,
  StudioStorage,
  StudioStorageSnapshot,
  StudioVersionRecord,
} from '../../../types.ts'
import type { StudioDelivery } from '../../../../../../../../shared/studio-delivery.ts'

export const STUDIO_HISTORY_DEFAULT_MAX = 500

export type StudioViewMode = 'work' | 'history'

export type StudioHistoryEntry<T> = StudioVersionRecord<T>
export type StudioHistoryStatus = 'loading' | 'ready' | 'unavailable' | 'error'

export interface StudioHistoryController<T> {
  readonly key: string
  readonly entries: StudioHistoryEntry<T>[]
  readonly draft: StudioStorageSnapshot<T>['draft']
  readonly runs: StudioStorageSnapshot['runs']
  readonly revision: number
  readonly status: StudioHistoryStatus
  readonly error: string | null
  readonly conflict: boolean
  readonly saving: boolean
  readonly save: (
    title: string,
    data: T,
    summary?: string,
    source?: StudioHistoryEntry<T>['source'],
  ) => Promise<StudioHistoryEntry<T> | null>
  readonly saveDraft: (
    draftId: string,
    title: string,
    data: T,
    summary?: string,
    source?: StudioHistoryEntry<T>['source'],
  ) => Promise<boolean>
  readonly remove: (id: string) => Promise<boolean>
  readonly clear: () => Promise<boolean>
  readonly reload: () => Promise<void>
}

export interface StudioHistoryOptions {
  readonly max?: number
  /** Test/offline injection; production uses context.studioStorage. */
  readonly storage?: StudioStorage | null
  readonly projectId?: string | null
}

export interface StudioHistoryViewProps<T> {
  /** Stable page id used to show only this page's verified completed tasks. */
  readonly pageId?: string
  readonly pageLabel: string
  readonly entries: readonly StudioHistoryEntry<T>[]
  readonly onSaveCurrent: () => void
  readonly onRestore: (entry: StudioHistoryEntry<T>) => void
  readonly onDelete: (id: string) => void
  readonly onClear?: () => void
  readonly status?: StudioHistoryStatus
  readonly error?: string | null
  readonly saving?: boolean
  readonly conflict?: boolean
  readonly onRetry?: () => void
  readonly onContinue?: (entry: StudioHistoryEntry<T>) => void
  readonly onReference?: (entry: StudioHistoryEntry<T>) => void
  readonly onAdopt?: (entry: StudioHistoryEntry<T>) => void
}

/** Stable storage key for one page inside a space/project scope. */
export function studioHistoryKey(
  spaceId: string | null | undefined,
  pageId: string,
  projectId: string | null = null,
): string {
  const safeSpace = (spaceId || 'default').replace(/[^A-Za-z0-9._-]/g, '_')
  const safeProject = (projectId || 'no-project').replace(/[^A-Za-z0-9._-]/g, '_')
  return `studio:${safeSpace}:${safeProject}:${pageId}`
}

export function historyContextOf(
  input: StudioContext | string | null | undefined,
): Pick<StudioContext, 'studioStorage' | 'projectId' | 'spaceId'> {
  if (input && typeof input === 'object') return input
  return { spaceId: typeof input === 'string' ? input : undefined, projectId: null }
}

export function historyErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback
}

export function cleanHistoryTitle(title: string): string {
  return title.trim().slice(0, 200) || '未命名草稿'
}

export function cleanHistorySummary(summary: string | undefined): string | undefined {
  return summary?.trim() ? summary.trim().slice(0, 500) : undefined
}

export interface MemoryHistoryEntryInput<T> {
  readonly id: string
  readonly now: number
  readonly revision: number
  readonly pageId: StudioHistoryEntry<T>['pageId']
  readonly projectId: string | null
  readonly title: string
  readonly summary?: string
  readonly data: T
  readonly source?: StudioHistoryEntry<T>['source']
}

/** Build the in-memory fallback version used when no storage adapter exists. */
export function buildMemoryHistoryEntry<T>(input: MemoryHistoryEntryInput<T>): StudioHistoryEntry<T> {
  return {
    id: input.id,
    pageId: input.pageId,
    projectId: input.projectId,
    title: input.title,
    ...(input.summary ? { summary: input.summary } : {}),
    savedAt: input.now,
    updatedAt: input.now,
    revision: input.revision,
    data: input.data,
    ...(input.source ? { source: input.source } : {}),
  }
}

/** Prepend a memory version for the current render only, bounded by `max`. */
export function insertMemoryHistoryEntry<T>(
  entries: readonly StudioHistoryEntry<T>[],
  entry: StudioHistoryEntry<T>,
  max: number = STUDIO_HISTORY_DEFAULT_MAX,
): StudioHistoryEntry<T>[] {
  return [entry, ...entries].slice(0, Math.max(1, max))
}

export interface NormalizedHistorySnapshot<T> {
  readonly entries: StudioHistoryEntry<T>[]
  readonly draft: StudioStorageSnapshot<T>['draft']
  readonly runs: StudioStorageSnapshot['runs']
  readonly revision: number
}

/** Normalize optional snapshot fields without inventing history content. */
export function normalizeHistorySnapshot<T>(snapshot: StudioStorageSnapshot): NormalizedHistorySnapshot<T> {
  return {
    entries: (snapshot.history ?? []) as StudioHistoryEntry<T>[],
    draft: (snapshot.draft ?? null) as StudioStorageSnapshot<T>['draft'],
    runs: snapshot.runs ?? [],
    revision: snapshot.revision ?? 0,
  }
}

/** Resolve the saved version from a save mutation's returned snapshot. */
export function pickSavedHistoryEntry<T>(
  snapshot: Pick<StudioStorageSnapshot, 'history'>,
): StudioHistoryEntry<T> | null {
  const savedId = snapshot.history[0]?.id
  return (savedId
    ? snapshot.history.find((item) => item.id === savedId)
    : snapshot.history[0]) as StudioHistoryEntry<T> | undefined ?? null
}

/** Case-insensitive filter over title, summary and delivery member name. */
export function filterHistoryEntries<T>(
  entries: readonly StudioHistoryEntry<T>[],
  query: string,
): readonly StudioHistoryEntry<T>[] {
  const q = query.trim().toLowerCase()
  if (!q) return entries
  return entries.filter((item) =>
    item.title.toLowerCase().includes(q)
    || (item.summary?.toLowerCase().includes(q) ?? false)
    || (item.source?.delivery?.memberName?.toLowerCase().includes(q) ?? false))
}

/**
 * Exact selection only. Missing or delayed targets return null instead of
 * falling back to another version (which could display and mark the wrong item).
 */
export function pickSelectedHistoryEntry<T>(
  filtered: readonly StudioHistoryEntry<T>[],
  selectedId: string | null,
  focusHistoryId: string | null,
): StudioHistoryEntry<T> | null {
  const target = selectedId ?? focusHistoryId
  if (!target) return null
  return filtered.find((entry) => entry.id === target) ?? null
}

export interface HistoryStatusInput {
  readonly saving: boolean
  readonly conflict: boolean
  readonly status: StudioHistoryStatus
  readonly count: number
}

export function historyStatusText({ saving, conflict, status, count }: HistoryStatusInput): string {
  return saving
    ? '正在保存…'
    : conflict
      ? '保存冲突 · 当前草稿未被覆盖'
      : status === 'loading'
        ? '正在读取历史记录…'
        : status === 'error'
          ? '历史记录读取失败'
          : status === 'unavailable'
            ? '未连接业务存储'
            : `${count} 条版本 · 已连接业务存储`
}

export function historyStatusTone(
  input: Pick<HistoryStatusInput, 'saving' | 'conflict' | 'status'>,
): '' | 'is-error' | 'is-idle' {
  return input.conflict || input.status === 'error'
    ? 'is-error'
    : input.status === 'ready' && !input.saving ? '' : 'is-idle'
}

export function historySaveDisabled(status: StudioHistoryStatus, saving: boolean): boolean {
  return saving || status !== 'ready'
}

export function historySaveTitle(status: StudioHistoryStatus, saving: boolean): string {
  return status !== 'ready'
    ? '业务存储尚未就绪，暂不能保存历史版本'
    : saving ? '正在保存当前草稿为历史版本' : '将当前草稿保存为新的历史版本'
}

export function sourceLabel(source: StudioHistoryEntry<unknown>['source']): string {
  if (!source) return '手动保存'
  if (source.demo) return source.demo.label || '示例 · 文档导入'
  if (source.delivery) return 'AI 交付'
  if (source.kind === 'ai') return 'AI 生成'
  if (source.kind === 'restored') return '恢复版本'
  if (source.kind === 'handoff') return '交接内容'
  return '手动保存'
}

export function provenanceSource(source: StudioHistoryEntry<unknown>['source']): string {
  if (!source) return '手动保存 · 无模型会话'
  if (source.demo) return `${source.demo.label || '示例 · 文档导入'} · 用户提供文档，非真实 AI 生成/无回执`
  if (source.delivery) return '总控台任务真实交付 · 已核验并保存'
  if (source.kind === 'ai') return 'AI 创作 · 会话来源'
  if (source.kind === 'restored') return '由历史版本恢复'
  if (source.kind === 'handoff') return '创作页交接'
  return '手动保存'
}

export function isDeliveryEntry(entry: StudioHistoryEntry<unknown>): boolean {
  return Boolean(entry.source?.delivery)
}

export function findEntryDelivery(
  entry: StudioHistoryEntry<unknown>,
  deliveries: readonly StudioDelivery[],
): StudioDelivery | undefined {
  const deliveryId = entry.source?.delivery?.id
  if (!deliveryId) return undefined
  return deliveries.find((item) => item.id === deliveryId)
}

/** A delivery entry is unread while the live store (or stored projection) says so. */
export function isUnreadDeliveryEntry(
  entry: StudioHistoryEntry<unknown>,
  deliveries: readonly StudioDelivery[],
): boolean {
  const stored = entry.source?.delivery
  if (!stored) return false
  return (findEntryDelivery(entry, deliveries)?.status ?? stored.status) === 'unread'
}

/** Reader eyebrow label for deliveries, falling back to the stored source label. */
export function deliveryReadLabel(
  entry: StudioHistoryEntry<unknown>,
  liveDelivery: StudioDelivery | undefined,
): string {
  const deliveryMeta = entry.source?.delivery
  if (!deliveryMeta) return sourceLabel(entry.source)
  return liveDelivery?.adoptedAt ? '已采用'
    : liveDelivery?.status === 'viewed' || deliveryMeta.status === 'viewed' ? '已查看'
      : '新交付'
}
