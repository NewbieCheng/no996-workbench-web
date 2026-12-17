/**
 * U13 采集与素材 UI 参考 · 本地类型。
 * 只描述当前页面的虚构样例与内存预览状态；不引用旧 extension / material / bridge 契约。
 */

export type PlatformId = 'xiaohongshu' | 'douyin' | 'bilibili' | 'weixin'
export type CapturePlatformId = 'xiaohongshu' | 'douyin' | 'bilibili'
export type ExtensionTab = 'install' | 'capture' | 'materials'
export type ConnectionPreview = 'connected' | 'disconnected' | 'outdated'
export type CaptureMode = 'keyword' | 'links'
export type MaterialViewMode = 'task' | 'date' | 'flat'
export type CaptureStrategy = 'auto' | 'api' | 'rpa'
export type MaterialCaptureType = 'keyword' | 'single_url' | 'batch_urls' | 'plugin_import'
export type MaterialMediaTab = 'image' | 'video' | 'cover'
export type CaptureHistoryStatus = 'completed' | 'empty' | 'failed'

export interface PlatformMeta {
  id: PlatformId
  label: string
  badge: string
  tag: string
}

export interface SampleAccount {
  platformId: CapturePlatformId
  displayName: string
  status: 'logged_in' | 'logged_out'
}

export interface MaterialMedia {
  /** 本机矢量示例图（data:image/svg+xml），不含外网资源。 */
  images: string[]
  /** 仅作为视频预览占位标记，不包含真实视频地址。 */
  videos: string[]
  covers: string[]
}

export interface SavedMaterial {
  id: string
  batchId: string
  batchTitle: string
  captureType: MaterialCaptureType
  captureKeyword?: string
  platformId: PlatformId
  title: string
  author: string
  body: string
  tags: string[]
  likes: number
  comments: number
  collects: number
  media: MaterialMedia
  batchTimeLabel: string
  captureTimeLabel: string
  dateKey: string
  dateLabel: string
}

export interface PluginMaterialCandidate {
  id: string
  platformId: PlatformId
  title: string
  author: string
  body: string
  tags: string[]
  likes: number
  comments: number
  collects: number
  media: MaterialMedia
}

export interface CaptureSettings {
  limit: number
  strategy: CaptureStrategy
  sortType: string
  publishTime: string
  minLikes: string
  minComments: string
  xhsNoteType: string
  xhsSearchRange: string
  douyinContentType: string
  douyinDuration: string
  bilibiliDuration: string
}

export interface CaptureHistoryItem {
  id: string
  mode: CaptureMode
  title: string
  status: CaptureHistoryStatus
  count: number
  timeLabel: string
  batchId?: string
  platformLabel?: string
  keyword?: string
}

export interface CaptureBatchResult {
  batchId: string
  title: string
  count: number
  itemIds: string[]
  mode: CaptureMode
  /** 链接批量采集中未解析的条数（示例）。 */
  failedCount?: number
}

export interface SelectOption {
  value: string
  label: string
}

export interface UniqueTaskGroup {
  batchId: string
  batchTitle: string
  captureType: MaterialCaptureType
  captureKeyword?: string
  batchTimeLabel: string
  items: SavedMaterial[]
}

export interface DateGroup {
  dateKey: string
  dateLabel: string
  items: SavedMaterial[]
}

export interface MaterialImportComputation {
  nextMaterials: SavedMaterial[]
  saved: number
  skipped: number
  failed: number
  createdIds: string[]
  message: string
  tone: 'ok' | 'error'
}

export interface ExtensionReferenceState {
  tab: ExtensionTab
  connection: ConnectionPreview
  showTutorial: boolean
  accounts: SampleAccount[]
  materials: SavedMaterial[]
  pluginCandidates: PluginMaterialCandidate[]
  captureMode: CaptureMode
  capturePlatform: CapturePlatformId
  keyword: string
  urlInput: string
  settings: CaptureSettings
  settingsOpen: boolean
  error: string
  lastBatchResult: CaptureBatchResult | null
  captureHistory: CaptureHistoryItem[]
  nextBatchSeq: number
  materialView: MaterialViewMode
  materialPlatform: 'all' | PlatformId
  materialSearch: string
  collapsedGroups: string[]
  selectedMaterialIds: string[]
  detailId: string | null
  focusedBatchId?: string
  persistImages: boolean
}

export type ExtensionAction =
  | { type: 'set-tab'; tab: ExtensionTab }
  | { type: 'set-connection'; connection: ConnectionPreview }
  | { type: 'toggle-tutorial' }
  | { type: 'set-capture-mode'; mode: CaptureMode }
  | { type: 'set-capture-platform'; platform: CapturePlatformId }
  | { type: 'set-keyword'; keyword: string }
  | { type: 'set-url-input'; urlInput: string }
  | { type: 'clear-url-input' }
  | { type: 'clear-capture-error' }
  | { type: 'update-settings'; patch: Partial<CaptureSettings> }
  | { type: 'toggle-settings' }
  | { type: 'begin-capture' }
  | { type: 'run-keyword-capture' }
  | { type: 'run-links-capture' }
  | { type: 'set-material-view'; view: MaterialViewMode }
  | { type: 'set-material-platform'; platform: 'all' | PlatformId }
  | { type: 'set-material-search'; search: string }
  | { type: 'clear-material-filters' }
  | { type: 'toggle-group-collapsed'; groupId: string }
  | { type: 'toggle-material-selection'; id: string }
  | { type: 'set-group-selection'; ids: string[]; selected: boolean }
  | { type: 'clear-material-selection' }
  | { type: 'delete-materials'; ids: string[] }
  | { type: 'clear-all-materials' }
  | { type: 'restore-sample-materials' }
  | { type: 'set-persist-images'; value: boolean }
  | { type: 'open-material-detail'; id: string }
  | { type: 'close-material-detail' }
  | { type: 'focus-batch-materials'; batchId: string }
  | { type: 'import-materials'; computation: MaterialImportComputation }
