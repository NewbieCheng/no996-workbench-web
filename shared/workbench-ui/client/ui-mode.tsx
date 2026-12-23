/**
 * 全工作台统一的界面显示模式：用户版（默认，user）只保留日常入口；开发版
 * （developer）展开完整工具、高级设置与调试信息。
 *
 * 单一偏好存储在浏览器 `localStorage` 的
 * `no996.workbench.ui-mode.global.v1`（`GLOBAL_UI_MODE_STORAGE_KEY`）：
 * - 只影响本机显示，不参与鉴权，不写入/上传任何记忆、知识库或业务数据；
 * - 合法值只有 `'user'` / `'developer'`。缺失、损坏、存储禁用/异常时回退
 *   `'user'`，写入失败不抛错并在当前会话内保留刚选择的显示模式；
 * - 同一页面内独立打包的插件通过 `window` 上的
 *   `GLOBAL_UI_MODE_EVENT`（`CustomEvent`）同步；跨标签页/窗口通过 `storage`
 *   事件同步；订阅在最后一个监听者释放时自动卸载。
 *
 * 旧独立键迁移规则（只读兼容）：
 * - `no996.workbench.ui-mode.memory.v1` 与
 *   `no996.workbench.ui-mode.knowledge.v1`（`GLOBAL_UI_MODE_LEGACY_KEYS`）；
 * - 仅当全局键**不存在**（读到 `null`/`undefined`）时，才读取这两个旧键；
 *   两旧键都为合法值时 `'developer'` 优先，否则任一合法值生效，均无效回退
 *   `'user'`；
 * - 全局键一旦存在且合法（或存在但值非法），旧键即被忽略；全局键非法按损坏
 *   回退 `'user'`，不会回退到旧键；
 * - 新写入只写全局键，不写/不删除旧键。旧键是只读迁移来源，避免出现两个
 *   互相覆盖的事实来源。
 *
 * 推荐 API：
 * - `useGlobalUiMode(): readonly [UiMode, (next: UiMode) => void]`
 *   订阅全局模式，setter 写回全局键；全工作台唯一开关入口。
 * - `readGlobalUiMode(store?)` / `writeGlobalUiMode(mode, store?)` 读取/写入
 *   全局模式（可注入存储便于测试）。
 * - `subscribeGlobalUiMode(listener)` 订阅本页/跨标签页的全局变化。
 * - `GLOBAL_UI_MODE_STORAGE_KEY` / `GLOBAL_UI_MODE_EVENT` /
 *   `GLOBAL_UI_MODE_LEGACY_KEYS` / `GLOBAL_UI_MODE_OPTIONS` 供控件和测试复用。
 *
 * 兼容 API：`useUiMode(pluginKey)` 保留原签名与二元组返回值，但现在读取/写入
 * 全局模式（`pluginKey` 仅为源码兼容保留，不再读写该插件的独立旧键）；
 * `readUiMode` / `writeUiMode` / `uiModeStorageKey` 仍是底层按键读写辅助，
 * 供旧调用与测试使用。新插件不要再用独立键制造第二套模式。
 */
import { useCallback, useSyncExternalStore } from 'react'
import { Chip, Segmented } from './ui.tsx'

export type UiMode = 'user' | 'developer'

export const DEFAULT_UI_MODE: UiMode = 'user'

/** 全工作台唯一的持久显示偏好键（仅 UI，不是业务数据源）。 */
export const GLOBAL_UI_MODE_STORAGE_KEY = 'no996.workbench.ui-mode.global.v1'

/** 同页面跨独立插件 bundle 的 `window` 自定义事件名。 */
export const GLOBAL_UI_MODE_EVENT = 'no996.workbench.ui-mode.change'

export const UI_MODE_OPTIONS = [
  { value: 'user', label: '用户模式' },
  { value: 'developer', label: '开发者模式' },
] as const

/** 全局控件的用户语言选项：用户版 / 开发版。 */
export const GLOBAL_UI_MODE_OPTIONS = [
  { value: 'user', label: '用户版', description: '只显示日常常用入口' },
  { value: 'developer', label: '开发版', description: '显示完整工具、高级设置与调试信息' },
] as const

const MODE_DESCRIPTIONS: Record<UiMode, string> = {
  user: '只显示日常使用需要的入口。用分类查看、确认记忆，或用标签页浏览知识和项目；设置收在右上角齿轮里。',
  developer: '展开完整条目管理、数据根、引擎与同步状态、绑定、原始审计等高级信息，便于排查和深度配置。',
}

export function parseUiMode(value: unknown): UiMode {
  return value === 'developer' ? 'developer' : 'user'
}

export function uiModeStorageKey(plugin: string): string {
  return `no996.workbench.ui-mode.${plugin}.v1`
}

/** 旧独立键：只在全局键缺失时作为只读迁移来源。 */
export const GLOBAL_UI_MODE_LEGACY_KEYS = [
  uiModeStorageKey('memory'),
  uiModeStorageKey('knowledge'),
] as const

const LEGACY_KEY_SET: ReadonlySet<string> = new Set(GLOBAL_UI_MODE_LEGACY_KEYS)

function browserStorage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

export function readUiMode(key: string, store: Pick<Storage, 'getItem'> | null = browserStorage()): UiMode {
  try {
    return parseUiMode(store?.getItem(key))
  } catch {
    return DEFAULT_UI_MODE
  }
}

export function writeUiMode(key: string, mode: UiMode, store: Pick<Storage, 'setItem'> | null = browserStorage()): void {
  try {
    store?.setItem(key, parseUiMode(mode))
  } catch {
    // 存储不可用时保持当前会话内的模式，不影响业务数据。
  }
}

/* --------------------------- global mode store --------------------------- */

/**
 * Browser-only session fallback. Set when the browser preference cannot be
 * persisted (storage unavailable/quota) or when another same-page bundle
 * broadcasts a newly selected mode, so all hooks keep the current session's
 * visible mode without writing any business data.
 */
let sessionFallback: UiMode | undefined

const subscribers = new Set<() => void>()
let bridgeAttached = false
let bridgeCustom: ((event: Event) => void) | null = null
let bridgeStorage: ((event: StorageEvent) => void) | null = null

/** Identity token for this bundled module copy (events from other copies). */
const MODULE_TOKEN = {}

function notifySubscribers(): void {
  for (const listener of Array.from(subscribers)) {
    try {
      listener()
    } catch {
      // One broken subscriber must not block other plugins from following.
    }
  }
}

function onCustomEvent(event: Event): void {
  const detail = (event as CustomEvent<{ source?: unknown; mode?: unknown }>).detail
  if (detail && detail.source === MODULE_TOKEN) return
  if (detail && (detail.mode === 'user' || detail.mode === 'developer')) {
    sessionFallback = detail.mode
  }
  notifySubscribers()
}

function onStorageEvent(event: StorageEvent): void {
  if (event.key === null) {
    sessionFallback = undefined
    notifySubscribers()
    return
  }
  if (event.key === GLOBAL_UI_MODE_STORAGE_KEY) {
    sessionFallback = undefined
    notifySubscribers()
    return
  }
  if (LEGACY_KEY_SET.has(event.key)) notifySubscribers()
}

function attachBridge(): void {
  if (bridgeAttached || typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  bridgeAttached = true
  bridgeCustom = onCustomEvent
  bridgeStorage = onStorageEvent
  window.addEventListener(GLOBAL_UI_MODE_EVENT, bridgeCustom)
  window.addEventListener('storage', bridgeStorage)
}

function detachBridge(): void {
  if (!bridgeAttached) return
  bridgeAttached = false
  if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
    if (bridgeCustom) window.removeEventListener(GLOBAL_UI_MODE_EVENT, bridgeCustom)
    if (bridgeStorage) window.removeEventListener('storage', bridgeStorage)
  }
  bridgeCustom = null
  bridgeStorage = null
}

/**
 * Subscribe to global mode changes from this module, other bundles on the same
 * page and other tabs. Returns an unsubscribe that detaches the window bridge
 * once the last subscriber leaves.
 */
export function subscribeGlobalUiMode(listener: () => void): () => void {
  if (typeof listener !== 'function') return () => {}
  subscribers.add(listener)
  attachBridge()
  return () => {
    subscribers.delete(listener)
    if (subscribers.size === 0) detachBridge()
  }
}

function dispatchGlobalModeChange(mode: UiMode): void {
  if (
    typeof window === 'undefined'
    || typeof window.dispatchEvent !== 'function'
    || typeof window.CustomEvent !== 'function'
  ) return
  try {
    window.dispatchEvent(new window.CustomEvent(GLOBAL_UI_MODE_EVENT, {
      detail: { source: MODULE_TOKEN, mode },
    }))
  } catch {
    // Same-page other bundles are an enhancement; this module still notified.
  }
}

function resolveGlobalUiMode(store: Pick<Storage, 'getItem'>): UiMode {
  try {
    const rawGlobal = store.getItem(GLOBAL_UI_MODE_STORAGE_KEY)
    if (rawGlobal === 'user' || rawGlobal === 'developer') return rawGlobal
    // A present-but-corrupt global value is authoritative corruption, never
    // a reason to resurrect a legacy per-plugin mode.
    if (rawGlobal !== null && rawGlobal !== undefined) return DEFAULT_UI_MODE

    let legacyUser = false
    for (const key of GLOBAL_UI_MODE_LEGACY_KEYS) {
      const legacy = store.getItem(key)
      if (legacy === 'developer') return 'developer'
      if (legacy === 'user') legacyUser = true
    }
    return legacyUser ? 'user' : DEFAULT_UI_MODE
  } catch {
    return DEFAULT_UI_MODE
  }
}

/**
 * Read the resolved global display mode. With the default browser storage a
 * failed write's session fallback wins until storage changes or succeeds
 * again. An explicit store (including null) reads only that store's keys:
 * global first, then legacy migration only when the global key is absent.
 */
export function readGlobalUiMode(store?: Pick<Storage, 'getItem'> | null): UiMode {
  if (store !== undefined) {
    if (store === null) return DEFAULT_UI_MODE
    return resolveGlobalUiMode(store)
  }
  if (sessionFallback !== undefined) return sessionFallback
  const storage = browserStorage()
  if (!storage) return DEFAULT_UI_MODE
  return resolveGlobalUiMode(storage)
}

/**
 * Persist the global display mode. Invalid values normalize to 'user'.
 * Writes only `GLOBAL_UI_MODE_STORAGE_KEY`; storage errors never throw and
 * keep the chosen mode for the current browser session.
 */
export function writeGlobalUiMode(mode: UiMode, store?: Pick<Storage, 'setItem'> | null): void {
  const normalized = parseUiMode(mode)
  if (store !== undefined) {
    if (store === null) return
    try {
      store.setItem(GLOBAL_UI_MODE_STORAGE_KEY, normalized)
    } catch {
      // Caller-provided storage (tests/SSR adapters) stays fail-safe.
    }
    return
  }
  const storage = browserStorage()
  let saved = false
  try {
    if (storage) {
      storage.setItem(GLOBAL_UI_MODE_STORAGE_KEY, normalized)
      saved = true
    }
  } catch {
    saved = false
  }
  sessionFallback = saved ? undefined : normalized
  notifySubscribers()
  dispatchGlobalModeChange(normalized)
}

const getGlobalUiModeSnapshot = (): UiMode => readGlobalUiMode()
const getGlobalUiModeServerSnapshot = (): UiMode => DEFAULT_UI_MODE

/**
 * Subscribe a component to the single workbench-wide display mode.
 * SSR/hydration always starts from the safe default 'user' snapshot.
 */
export function useGlobalUiMode(): readonly [UiMode, (next: UiMode) => void] {
  const mode = useSyncExternalStore(
    subscribeGlobalUiMode,
    getGlobalUiModeSnapshot,
    getGlobalUiModeServerSnapshot,
  )
  const update = useCallback((next: UiMode) => {
    writeGlobalUiMode(parseUiMode(next))
  }, [])
  return [mode, update] as const
}

/**
 * @deprecated Compatibility hook for existing per-plugin call sites. It now
 * follows and writes the global preference; `key` is ignored on purpose so
 * plugins cannot diverge. Use `useGlobalUiMode()` for new code.
 */
export function useUiMode(_key: string): readonly [UiMode, (next: UiMode) => void] {
  return useGlobalUiMode()
}

export function UiModeSwitch({
  mode,
  onChange,
  pluginLabel,
  idPrefix = 'wb',
  scopeNote,
}: {
  mode: UiMode
  onChange: (mode: UiMode) => void
  pluginLabel: string
  idPrefix?: string
  /** Optional truthful note describing whether the switch is shared. */
  scopeNote?: string
}) {
  const titleId = `${idPrefix}-ui-mode-title`
  return (
    <section className="wb-mode-card" data-wb-mode-switch="" data-wb-ui-mode={mode} aria-labelledby={titleId}>
      <div className="wb-mode-card__copy">
        <div className="wb-mode-card__title-row">
          <h2 className="wb-section-title" id={titleId}>使用模式</h2>
          <Chip tone={mode === 'developer' ? 'warn' : 'ok'}>{mode === 'developer' ? '高级视图' : '默认'}</Chip>
        </div>
        <p className="wb-mode-card__description">{MODE_DESCRIPTIONS[mode]}</p>
      </div>
      <div className="wb-mode-card__controls">
        <Segmented
          value={mode}
          options={UI_MODE_OPTIONS.map((option) => ({
            ...option,
            data: { 'data-wb-mode-option': option.value },
          }))}
          onChange={(next) => onChange(parseUiMode(next))}
          ariaLabel="使用模式"
          size="sm"
        />
        <span className="wb-mode-card__note">{scopeNote ?? `全工作台共用这一显示偏好：只改变界面显示，不会修改或上传${pluginLabel}数据。`}</span>
      </div>
    </section>
  )
}
