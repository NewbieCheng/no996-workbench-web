/**
 * Runtime store for the brand-owned sidebar entries. Keeps the committed
 * preferences, the active space identity, and the editor modal state; only a
 * successful storage write replaces the committed preferences. React
 * components and the slot registration effect subscribe to this store.
 */
import {
  NAV_CATALOG,
  defaultNavPrefs,
  navEntryById,
  navHiddenReason,
  readNavPrefs,
  visibleNavIds,
  writeNavPrefs,
  type NavCatalog,
  type NavPrefs,
  type NavReadSource,
  type StorageLike,
} from './nav.ts'
import { loadSpaceContext, type SpaceContext } from '../shell/space-context.ts'
import { browserStorage } from '../shell/storage.ts'

export type NavSpaceStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface NavSnapshot {
  readonly prefs: NavPrefs
  readonly spaceId: string | null
  readonly spaceLabel: string | null
  readonly readSource: NavReadSource
  readonly spaceStatus: NavSpaceStatus
  readonly spaceError: string | null
  readonly modalOpen: boolean
}

export interface NavCommitFailure {
  readonly ok: false
  readonly error: string
}
export interface NavCommitSuccess {
  readonly ok: true
  readonly prefs: NavPrefs
}

export interface NavControllerOptions {
  readonly storage?: StorageLike | null
  readonly catalog?: NavCatalog
  readonly loadSpace?: (signal?: AbortSignal) => Promise<SpaceContext>
}

export class NavController {
  readonly catalog: NavCatalog
  private readonly storage: StorageLike | null
  private readonly loadSpace: (signal?: AbortSignal) => Promise<SpaceContext>
  private readonly listeners = new Set<() => void>()
  private snapshot: NavSnapshot
  private spaceRequest: { promise: Promise<void>; controller: AbortController } | null = null
  private disposed = false

  constructor(options: NavControllerOptions = {}) {
    this.catalog = options.catalog ?? NAV_CATALOG
    this.storage = options.storage ?? browserStorage()
    this.loadSpace = options.loadSpace ?? loadSpaceContext
    this.snapshot = {
      prefs: defaultNavPrefs(this.catalog),
      spaceId: null,
      spaceLabel: null,
      readSource: 'unavailable',
      spaceStatus: 'idle',
      spaceError: null,
      modalOpen: false,
    }
  }

  getSnapshot = (): NavSnapshot => this.snapshot

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  private publish(patch: Partial<NavSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch }
    for (const listener of [...this.listeners]) listener()
  }

  /** Resolve the stable space id once and read its preference record. */
  refreshSpace(): Promise<void> {
    if (this.disposed) return Promise.resolve()
    if (this.spaceRequest !== null) return this.spaceRequest.promise
    const controller = new AbortController()
    this.publish({ spaceStatus: 'loading', spaceError: null })
    const promise = this.loadSpace(controller.signal)
      .then((context) => {
        if (this.disposed || controller.signal.aborted) return
        const read = readNavPrefs(this.storage, context.spaceId, this.catalog)
        this.publish({
          spaceId: context.spaceId,
          spaceLabel: context.label,
          readSource: read.source,
          prefs: read.prefs,
          spaceStatus: 'ready',
          spaceError: null,
        })
      })
      .catch((error: unknown) => {
        if (this.disposed || controller.signal.aborted) return
        const message = error instanceof Error && error.message.trim().length > 0
          ? error.message
          : '读取当前空间标识失败'
        this.publish({ spaceStatus: 'error', spaceError: message })
      })
      .finally(() => {
        if (this.spaceRequest?.promise === promise) this.spaceRequest = null
      })
    this.spaceRequest = { promise, controller }
    return promise
  }

  visibleIds(): string[] {
    return visibleNavIds(this.snapshot.prefs, this.catalog)
  }

  hiddenReason(id: string): 'hidden' | 'group' | null {
    return navHiddenReason(this.snapshot.prefs, id, this.catalog)
  }

  entryLabel(id: string): string {
    return navEntryById(id, this.catalog)?.label ?? id
  }

  /** Persist a complete draft; on failure the committed preferences stay untouched. */
  commit(next: NavPrefs): NavCommitSuccess | NavCommitFailure {
    if (this.disposed) return { ok: false, error: '侧栏已卸载，未保存' }
    if (this.snapshot.spaceStatus !== 'ready' || this.snapshot.spaceId === null) {
      return { ok: false, error: '尚未取得当前空间标识，未保存；请重试读取空间信息' }
    }
    const written = writeNavPrefs(this.storage, this.snapshot.spaceId, next, this.catalog)
    if (!written.ok) return written
    this.publish({ prefs: written.prefs, readSource: 'stored' })
    return written
  }

  openEditor(): void {
    if (this.disposed || this.snapshot.modalOpen) return
    this.publish({ modalOpen: true })
  }

  closeEditor(): void {
    if (this.disposed || !this.snapshot.modalOpen) return
    this.publish({ modalOpen: false })
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    this.spaceRequest?.controller.abort()
    this.spaceRequest = null
    this.listeners.clear()
  }
}
