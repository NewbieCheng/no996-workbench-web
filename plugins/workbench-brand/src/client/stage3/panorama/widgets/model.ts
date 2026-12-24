/**
 * Pure view model for the Panorama right-rail widget panel.
 *
 * Everything here is React/DOM-free (except the explicitly guarded local
 * preference readers) so ordering, resizing, visibility and persistence
 * normalisation can be tested without a browser. Only UI preferences live in
 * this model — never tasks, reviews or any other business data.
 */

export const PANO_WIDGET_IDS = ['reviews', 'recentTasks', 'team', 'logs'] as const
export type PanoWidgetId = (typeof PANO_WIDGET_IDS)[number]

export const PANO_WIDGET_TITLES: Record<PanoWidgetId, string> = {
  reviews: '等你审阅',
  recentTasks: '最近任务',
  team: '团队概览',
  logs: '运行日志',
}

export const PANO_WIDGET_DEFAULTS: readonly PanoWidgetId[] = ['reviews', 'recentTasks']

export const DEFAULT_RAIL_WIDTH = 292
export const MIN_RAIL_WIDTH = 240
export const MAX_RAIL_WIDTH = 520
/** Horizontal room the panorama board must keep on wide layouts. */
export const MIN_BOARD_WIDTH = 560
export const MIN_WIDGET_WIDTH = 180
export const MAX_WIDGET_WIDTH = 520
export const MIN_WIDGET_HEIGHT = 96
export const MAX_WIDGET_HEIGHT = 640
export const WIDGET_RESIZE_STEP = 16
export const WIDGETS_STORAGE_PREFIX = 'no996.pano.widgets.v1:'

export type ResizeAxis = 'x' | 'y' | 'xy'

export interface PanoWidgetPref {
  readonly id: PanoWidgetId
  readonly visible: boolean
  /** Pixel width, or null for "fill the rail". */
  readonly width: number | null
  /** Pixel height, or null for "fit content". */
  readonly height: number | null
}

export interface PanoWidgetsConfig {
  readonly version: 1
  readonly railWidth: number
  readonly widgets: readonly PanoWidgetPref[]
}

export interface WidgetAvailability {
  readonly hasSnapshot: boolean
  readonly showLogs: boolean
  readonly logCount: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function finiteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

export function isPanoWidgetId(value: unknown): value is PanoWidgetId {
  return typeof value === 'string' && (PANO_WIDGET_IDS as readonly string[]).includes(value)
}

export function defaultWidgetPref(id: PanoWidgetId, visible = false): PanoWidgetPref {
  return { id, visible, width: null, height: null }
}

/** Fresh default: only the two real default widgets are visible. */
export function defaultWidgetsConfig(): PanoWidgetsConfig {
  return {
    version: 1,
    railWidth: DEFAULT_RAIL_WIDTH,
    widgets: PANO_WIDGET_IDS.map((id) => defaultWidgetPref(id, PANO_WIDGET_DEFAULTS.includes(id))),
  }
}

/** Highest rail width that still leaves the board usable at this container width. */
export function maxRailForContainer(containerWidth: number): number {
  const width = Number.isFinite(containerWidth) && containerWidth > 0 ? containerWidth : 1440
  if (width <= 820) return MAX_RAIL_WIDTH
  return clamp(Math.floor(width - MIN_BOARD_WIDTH), MIN_RAIL_WIDTH, MAX_RAIL_WIDTH)
}

export function clampRailWidth(value: number, maxWidth: number = MAX_RAIL_WIDTH): number {
  const safeMax = clamp(
    Number.isFinite(maxWidth) ? Math.floor(maxWidth) : MAX_RAIL_WIDTH,
    MIN_RAIL_WIDTH,
    MAX_RAIL_WIDTH,
  )
  const safeValue = Number.isFinite(value) ? Math.round(value) : DEFAULT_RAIL_WIDTH
  return clamp(safeValue, MIN_RAIL_WIDTH, safeMax)
}

export function clampWidgetWidth(value: number): number {
  if (!Number.isFinite(value)) return MAX_WIDGET_WIDTH
  const safe = Math.round(value)
  return clamp(Number.isNaN(safe) ? MIN_WIDGET_WIDTH : safe, MIN_WIDGET_WIDTH, MAX_WIDGET_WIDTH)
}

export function clampWidgetHeight(value: number): number {
  if (!Number.isFinite(value)) return MIN_WIDGET_HEIGHT
  return clamp(Math.round(value), MIN_WIDGET_HEIGHT, MAX_WIDGET_HEIGHT)
}

/**
 * Parse a stored preference object (or JSON string) into a valid config.
 * Corrupt JSON, wrong versions or a missing widget list fall back to defaults;
 * unknown/duplicate widget ids are dropped, missing ids appended hidden and
 * invalid sizes reset to auto without losing the rest of the layout.
 */
export function normalizeWidgetsConfig(raw: unknown): PanoWidgetsConfig {
  let value = raw
  if (typeof value === 'string') {
    try {
      value = JSON.parse(value)
    } catch {
      return defaultWidgetsConfig()
    }
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaultWidgetsConfig()
  const record = value as Record<string, unknown>
  if (record.version !== 1 || !Array.isArray(record.widgets)) return defaultWidgetsConfig()

  const seen = new Set<PanoWidgetId>()
  const widgets: PanoWidgetPref[] = []
  for (const entry of record.widgets) {
    if (!entry || typeof entry !== 'object') continue
    const item = entry as Record<string, unknown>
    if (!isPanoWidgetId(item.id) || seen.has(item.id)) continue
    seen.add(item.id)
    const rawWidth = finiteOrNull(item.width)
    const rawHeight = finiteOrNull(item.height)
    widgets.push({
      id: item.id,
      visible: item.visible === true,
      width: rawWidth === null ? null : clampWidgetWidth(rawWidth),
      height: rawHeight === null ? null : clampWidgetHeight(rawHeight),
    })
  }
  for (const id of PANO_WIDGET_IDS) {
    if (!seen.has(id)) widgets.push(defaultWidgetPref(id, false))
  }
  const rail = finiteOrNull(record.railWidth)
  return {
    version: 1,
    railWidth: rail === null ? DEFAULT_RAIL_WIDTH : clampRailWidth(rail),
    widgets,
  }
}

export function serializeWidgetsConfig(config: PanoWidgetsConfig): string {
  return JSON.stringify(config)
}

/** Storage key scoped by an explicit scope, the stable canvas storageKey or page. */
export function widgetStorageKey(scope?: string | null): string {
  const raw = typeof scope === 'string' ? scope.trim() : ''
  return WIDGETS_STORAGE_PREFIX + (raw || 'page')
}

export function resolveWidgetScope(
  explicit?: string | null,
  storageKey?: string | null,
  domScope?: string | null,
): string {
  for (const candidate of [explicit, storageKey, domScope]) {
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim()
  }
  return 'page'
}

/** Stable DOM fallback when the canvas does not pass an explicit scope. */
export function readWidgetScopeFromDom(): string | null {
  try {
    if (typeof document === 'undefined') return null
    const el = document.querySelector<HTMLElement>('[data-pano-storage-scope], [data-no996-storage-scope]')
    return el?.getAttribute('data-pano-storage-scope') ?? el?.getAttribute('data-no996-storage-scope') ?? null
  } catch {
    return null
  }
}

function resolveStorage(storage?: Pick<Storage, 'getItem' | 'setItem'> | null): Pick<Storage, 'getItem' | 'setItem'> | null {
  if (storage !== undefined) return storage
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage
  } catch {
    return null
  }
}

export function readWidgetsConfig(
  scope: string,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): PanoWidgetsConfig {
  try {
    const target = resolveStorage(storage)
    if (!target) return defaultWidgetsConfig()
    const raw = target.getItem(widgetStorageKey(scope))
    if (!raw) return defaultWidgetsConfig()
    return normalizeWidgetsConfig(raw)
  } catch {
    return defaultWidgetsConfig()
  }
}

export function writeWidgetsConfig(
  scope: string,
  config: PanoWidgetsConfig,
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null,
): boolean {
  try {
    const target = resolveStorage(storage)
    if (!target) return false
    target.setItem(widgetStorageKey(scope), serializeWidgetsConfig(config))
    return true
  } catch {
    return false
  }
}

export function widgetPref(config: PanoWidgetsConfig, id: PanoWidgetId): PanoWidgetPref | undefined {
  return config.widgets.find((w) => w.id === id)
}

/** Hide a widget without deleting its size or touching any business data. */
export function removeWidget(config: PanoWidgetsConfig, id: PanoWidgetId): PanoWidgetsConfig {
  if (!config.widgets.some((w) => w.id === id)) return config
  return {
    ...config,
    widgets: config.widgets.map((w) => (w.id === id ? { ...w, visible: false } : w)),
  }
}

/** Show a widget again, keeping its position and size. Never creates duplicates. */
export function addWidget(config: PanoWidgetsConfig, id: PanoWidgetId): PanoWidgetsConfig {
  if (!isPanoWidgetId(id)) return config
  let found = false
  const widgets = config.widgets.map((w) => {
    if (w.id !== id) return w
    found = true
    return w.visible ? w : { ...w, visible: true }
  })
  if (found) return { ...config, widgets }
  return { ...config, widgets: [...widgets, { id, visible: true, width: null, height: null }] }
}

export function setWidgetVisibility(
  config: PanoWidgetsConfig,
  id: PanoWidgetId,
  visible: boolean,
): PanoWidgetsConfig {
  return visible ? addWidget(config, id) : removeWidget(config, id)
}

export function setWidgetSize(
  config: PanoWidgetsConfig,
  id: PanoWidgetId,
  patch: { readonly width?: number | null; readonly height?: number | null },
): PanoWidgetsConfig {
  let changed = false
  const widgets = config.widgets.map((w) => {
    if (w.id !== id) return w
    const nextWidth = patch.width === undefined
      ? w.width
      : patch.width === null ? null : clampWidgetWidth(patch.width)
    const nextHeight = patch.height === undefined
      ? w.height
      : patch.height === null ? null : clampWidgetHeight(patch.height)
    if (nextWidth === w.width && nextHeight === w.height) return w
    changed = true
    return { ...w, width: nextWidth, height: nextHeight }
  })
  return changed ? { ...config, widgets } : config
}

export function setRailWidth(
  config: PanoWidgetsConfig,
  width: number,
  maxWidth: number = MAX_RAIL_WIDTH,
): PanoWidgetsConfig {
  const next = clampRailWidth(width, maxWidth)
  return next === config.railWidth ? config : { ...config, railWidth: next }
}

/**
 * Move one id to `toIndex` in the resulting order. Unknown ids or non-finite
 * targets are tolerated; out-of-range indices clamp to the ends.
 */
export function moveWidget<T extends string>(
  order: readonly T[],
  id: T,
  toIndex: number,
): T[] {
  const rest = order.filter((x) => x !== id)
  if (!order.includes(id)) return rest
  const target = Number.isFinite(toIndex) ? Math.trunc(toIndex) : 0
  rest.splice(clamp(target, 0, rest.length), 0, id)
  return rest
}

/** Reorder only the widgets currently visible, keeping hidden prefs in place. */
export function reorderVisibleWidgets(
  config: PanoWidgetsConfig,
  visibleIds: readonly PanoWidgetId[],
  nextVisibleOrder: readonly PanoWidgetId[],
): PanoWidgetsConfig {
  const visibleSet = new Set(visibleIds)
  if (
    nextVisibleOrder.length !== visibleIds.length
    || nextVisibleOrder.some((id) => !visibleSet.has(id))
    || new Set(nextVisibleOrder).size !== nextVisibleOrder.length
  ) return config
  const byId = new Map(config.widgets.map((w) => [w.id, w] as const))
  let cursor = 0
  let changed = false
  const widgets = config.widgets.map((w) => {
    if (!visibleSet.has(w.id)) return w
    const nextId = nextVisibleOrder[cursor++]
    const next = byId.get(nextId)
    if (!next) return w
    if (next.id !== w.id) changed = true
    return next
  })
  return changed ? { ...config, widgets } : config
}

/** ids available with the current props (unavailable widgets stay in prefs). */
export function availableWidgetIds(input: WidgetAvailability): PanoWidgetId[] {
  const ids: PanoWidgetId[] = ['reviews', 'recentTasks']
  if (input.hasSnapshot) ids.push('team')
  if (input.showLogs && input.logCount > 0) ids.push('logs')
  // Stored order decides presentation order; this list keeps library order stable.
  return ids
}

/** Visible + available widget ids in stored order. */
export function widgetsInVisibleOrder(
  config: PanoWidgetsConfig,
  availableIds: readonly PanoWidgetId[],
): PanoWidgetId[] {
  const available = new Set(availableIds)
  return config.widgets.filter((w) => w.visible && available.has(w.id)).map((w) => w.id)
}

/** All available ids including hidden ones, for the "添加组件" library. */
export function libraryWidgetIds(
  config: PanoWidgetsConfig,
  availableIds: readonly PanoWidgetId[],
): PanoWidgetId[] {
  const available = new Set(availableIds)
  const ordered = config.widgets.map((w) => w.id).filter((id) => available.has(id))
  for (const id of availableIds) if (!ordered.includes(id)) ordered.push(id)
  return ordered
}

export interface DropRect {
  readonly id: string
  readonly top: number
  readonly bottom: number
}

/**
 * Insertion slot among the other cards using their vertical midpoints.
 * Returns an index in the order *without* the dragged card.
 */
export function dropIndexForRects(
  rects: readonly DropRect[],
  pointerY: number,
  activeId: string,
): number {
  let index = 0
  for (const rect of rects) {
    if (rect.id === activeId) continue
    const center = (rect.top + rect.bottom) / 2
    if (center < pointerY) index += 1
  }
  return index
}

export interface ResizeDragInput {
  readonly axis: ResizeAxis
  readonly startWidth: number
  readonly startHeight: number
  readonly dx: number
  readonly dy: number
  /** Current inner width of the rail list. */
  readonly maxWidth?: number
}

/** Compute the next stored width/height while dragging a resize handle. */
export function resizeWidgetFromDrag(input: ResizeDragInput): {
  readonly width: number | null
  readonly height: number | null
} {
  const canWidth = input.axis === 'x' || input.axis === 'xy'
  const canHeight = input.axis === 'y' || input.axis === 'xy'
  const maxWidth = clamp(
    Number.isFinite(input.maxWidth) ? Math.floor(input.maxWidth as number) : MAX_WIDGET_WIDTH,
    MIN_WIDGET_WIDTH,
    MAX_WIDGET_WIDTH,
  )
  const baseW = Number.isFinite(input.startWidth) ? input.startWidth : MIN_WIDGET_WIDTH
  const baseH = Number.isFinite(input.startHeight) ? input.startHeight : MIN_WIDGET_HEIGHT
  const dx = Number.isFinite(input.dx) ? input.dx : 0
  const dy = Number.isFinite(input.dy) ? input.dy : 0
  return {
    width: canWidth ? clamp(Math.round(baseW + dx), MIN_WIDGET_WIDTH, maxWidth) : null,
    height: canHeight ? clampWidgetHeight(baseH + dy) : null,
  }
}

/** Keyboard rail resize keeps the stored value inside [min, max, container limit]. */
export function nudgeRailWidth(current: number, delta: number, maxWidth: number): number {
  return clampRailWidth(clampRailWidth(current, maxWidth) + delta, maxWidth)
}

/** Keyboard widget resize: only the requested axis changes. */
export function nudgeWidgetSize(
  width: number,
  height: number,
  axis: ResizeAxis,
  delta: number,
): { readonly width: number | null; readonly height: number | null } {
  const canWidth = axis === 'x' || axis === 'xy'
  const canHeight = axis === 'y' || axis === 'xy'
  const safeW = Number.isFinite(width) ? width : MIN_WIDGET_WIDTH
  const safeH = Number.isFinite(height) ? height : MIN_WIDGET_HEIGHT
  return {
    width: canWidth ? clampWidgetWidth(safeW + delta) : null,
    height: canHeight ? clampWidgetHeight(safeH + delta) : null,
  }
}
