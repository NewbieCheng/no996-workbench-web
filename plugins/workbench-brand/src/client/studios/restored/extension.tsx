/**
 * Restored 采集与素材 (extension) studio page — main-branch visual layer.
 *
 * Phase 1 is deliberately local-only: this page restores the main-branch
 * extension install/connection, capture workbench and material-library layout
 * on top of the shared `.no996-restored` tokens. It never touches the network,
 * browser storage, the extension bridge, file pickers, media URLs or the
 * backend: extension detection, download, capture, import and previews are
 * shown as honest「待接入」states. The only data source is the host-forwarded
 * `context.materials` reference list; explicit selections may be handed to the
 * official conversation through `handoffDraft` after a user gesture.
 */
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react'
import type { StudioExecutionInput, StudioPageProps, StudioReference } from '../types.ts'
import {
  RestoredBody,
  RestoredHeader,
  RestoredRoot,
  RestoredSelect,
  RestoredTopbarButton,
  RestoredTopbarStatus,
  handoffDraft,
  notify,
  useRestoredStyle,
} from './shared/restored.tsx'
import {
  StudioHistoryView,
  StudioViewSwitch,
  useStudioHistory,
  useStudioDeliveryHistoryFocus,
  type StudioHistoryEntry,
  type StudioViewMode,
} from './shared/history.tsx'
import sharedCss from './shared/restored.css'
import extensionCss from './extension.css'
import { submitStudioAction } from '../studio-action.ts'

const EXTENSION_CSS = `${sharedCss}\n${extensionCss}`

/* ------------------------------------------------------------------ */
/* Small dependency-free icons (the main-branch lucide icons redrawn)  */
/* ------------------------------------------------------------------ */

type GlyphName =
  | 'puzzle'
  | 'search'
  | 'link'
  | 'layers'
  | 'download'
  | 'refresh'
  | 'checkCircle'
  | 'alert'
  | 'shield'
  | 'folder'
  | 'arrowRight'
  | 'arrowLeft'
  | 'book'
  | 'external'
  | 'chevronDown'
  | 'grid'
  | 'list'
  | 'sparkles'
  | 'trash'
  | 'check'
  | 'plug'
  | 'user'

const ICON_BODIES: Record<GlyphName, ReactNode> = {
  puzzle: (
    <path d="M9.5 4.5a2.5 2.5 0 0 1 5 0V6H17a2 2 0 0 1 2 2v2.5h-1.5a2.5 2.5 0 0 0 0 5H19V18a2 2 0 0 1-2 2h-3.5v-1.5a2.5 2.5 0 0 0-5 0V20H6a2 2 0 0 1-2-2v-3.5h1.5a2.5 2.5 0 0 0 0-5H4V8a2 2 0 0 1 2-2h3.5V4.5Z" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </>
  ),
  link: (
    <>
      <path d="M9 15 15 9" />
      <path d="M11 6 12.5 4.5a4.5 4.5 0 0 1 6.4 6.4L17.5 12.5" />
      <path d="M13 18 11.5 19.5a4.5 4.5 0 0 1-6.4-6.4L6.5 11.5" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </>
  ),
  download: (
    <>
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M4 20h16" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 11a8 8 0 0 0-14.3-4.9L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.3 4.9L20 16" />
      <path d="M20 20v-4h-4" />
    </>
  ),
  checkCircle: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.5 2.4 2.4 4.6-5" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5" />
      <path d="M12 16.5h.01" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3 5 6v5c0 4.4 2.9 8.1 7 9.5 4.1-1.4 7-5.1 7-9.5V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  ),
  folder: (
    <>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      <path d="M3 11h18" />
    </>
  ),
  arrowRight: (
    <>
      <path d="M4 12h15" />
      <path d="m13 6 6 6-6 6" />
    </>
  ),
  arrowLeft: (
    <>
      <path d="M20 12H5" />
      <path d="m11 6-6 6 6 6" />
    </>
  ),
  book: (
    <>
      <path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V4Z" />
      <path d="M5 16h13" />
      <path d="M9 8h5" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
    </>
  ),
  chevronDown: <path d="m6 9 6 6 6-6" />,
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.5" />
      <rect x="13" y="4" width="7" height="7" rx="1.5" />
      <rect x="4" y="13" width="7" height="7" rx="1.5" />
      <rect x="13" y="13" width="7" height="7" rx="1.5" />
    </>
  ),
  list: (
    <>
      <path d="M8 6h12" />
      <path d="M8 12h12" />
      <path d="M8 18h12" />
      <path d="M4 6h.01" />
      <path d="M4 12h.01" />
      <path d="M4 18h.01" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3Z" />
      <path d="m19 15.5.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
    </>
  ),
  trash: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V4h6v3" />
      <path d="m6 7 1 13h10l1-13" />
      <path d="M10 11v5" />
      <path d="M14 11v5" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  plug: (
    <>
      <path d="M9 3v5" />
      <path d="M15 3v5" />
      <path d="M7 8h10v3a5 5 0 0 1-10 0V8Z" />
      <path d="M12 16v5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </>
  ),
}

function Glyph({ name, size = 14 }: { readonly name: GlyphName; readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_BODIES[name]}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Static configuration (main-branch labels, local-only controls)      */
/* ------------------------------------------------------------------ */

type ExtensionTab = 'install' | 'capture' | 'materials'
type CaptureMode = 'keyword' | 'links'
type MaterialViewMode = 'grid' | 'list'
type HandoffState = 'idle' | 'sending' | 'done' | 'error'

const TAB_ORDER: readonly ExtensionTab[] = ['install', 'capture', 'materials']

type PlatformId = 'xiaohongshu' | 'douyin' | 'bilibili'

interface PlatformDef {
  readonly id: PlatformId
  readonly name: string
  readonly mark: string
  readonly tag: string
  readonly accent: string
}

const PLATFORMS: readonly PlatformDef[] = [
  { id: 'xiaohongshu', name: '小红书', mark: '红', tag: '图文与生活笔记', accent: '#ff2442' },
  { id: 'douyin', name: '抖音', mark: '抖', tag: '短视频与热榜', accent: 'var(--foreground)' },
  { id: 'bilibili', name: 'B站', mark: 'B', tag: '中长视频与弹幕', accent: '#00aeec' },
]

interface SelectOption {
  readonly value: string
  readonly label: string
}

const STRATEGY_OPTIONS: readonly SelectOption[] = [
  { value: 'auto', label: '智能混合' },
  { value: 'api', label: 'API 极速采集（推荐）' },
  { value: 'rpa', label: 'RPA 真实页面采集' },
]

const XHS_SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'most_liked', label: '最多点赞' },
  { value: 'general', label: '综合排序' },
  { value: 'latest', label: '最新发布' },
]

const DOUYIN_SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'most-liked', label: '最多点赞' },
  { value: 'latest', label: '最新发布' },
  { value: 'comprehensive', label: '综合排序' },
]

const BILIBILI_SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'click', label: '最多播放' },
  { value: 'pubdate', label: '最新发布' },
  { value: 'stow', label: '最多收藏' },
  { value: 'dm', label: '最多弹幕' },
  { value: '', label: '综合排序' },
]

const STANDARD_TIME_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时间' },
  { value: 'one-day', label: '一天内' },
  { value: 'one-week', label: '一周内' },
  { value: 'half-year', label: '半年内' },
]

const BILIBILI_TIME_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时间' },
  { value: 'one-day', label: '一天内' },
  { value: 'one-week', label: '一周内' },
  { value: 'one-month', label: '一月内' },
]

const MIN_LIKES_OPTIONS: readonly SelectOption[] = [
  { value: 'any', label: '不限点赞' },
  { value: '100', label: '至少 100 赞' },
  { value: '500', label: '至少 500 赞' },
  { value: '1000', label: '至少 1000 赞' },
  { value: '5000', label: '至少 5000 赞' },
  { value: '10000', label: '至少 10000 赞' },
]

const MIN_COMMENTS_OPTIONS: readonly SelectOption[] = [
  { value: 'any', label: '不限评论' },
  { value: '10', label: '至少 10 条评论' },
  { value: '50', label: '至少 50 条评论' },
  { value: '100', label: '至少 100 条评论' },
  { value: '500', label: '至少 500 条评论' },
]

const XHS_NOTE_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限笔记形式' },
  { value: 'video', label: '仅视频笔记' },
  { value: 'image-text', label: '仅图文笔记' },
]

const XHS_SEARCH_RANGE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限搜索范围' },
  { value: 'recently-viewed', label: '已看过' },
  { value: 'not-viewed', label: '未看过' },
  { value: 'following', label: '已关注' },
]

const DOUYIN_CONTENT_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限内容形式' },
  { value: 'video', label: '视频' },
  { value: 'image-text', label: '图文' },
]

const DOUYIN_DURATION_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时长' },
  { value: 'under-one-minute', label: '1分钟以下' },
  { value: 'one-to-five-minutes', label: '1–5分钟' },
  { value: 'over-five-minutes', label: '5分钟以上' },
]

const BILIBILI_DURATION_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '全部时长' },
  { value: '1', label: '10 分钟以下' },
  { value: '2', label: '10–30 分钟' },
  { value: '3', label: '30–60 分钟' },
  { value: '4', label: '60 分钟以上' },
]

function sortOptionsFor(platform: PlatformId): readonly SelectOption[] {
  if (platform === 'xiaohongshu') return XHS_SORT_OPTIONS
  if (platform === 'douyin') return DOUYIN_SORT_OPTIONS
  return BILIBILI_SORT_OPTIONS
}

function timeOptionsFor(platform: PlatformId): readonly SelectOption[] {
  return platform === 'bilibili' ? BILIBILI_TIME_OPTIONS : STANDARD_TIME_OPTIONS
}

function defaultSortFor(platform: PlatformId): string {
  if (platform === 'xiaohongshu') return 'most_liked'
  if (platform === 'douyin') return 'most-liked'
  return 'click'
}

function labelOf(options: readonly SelectOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? '默认'
}

function clampLimit(raw: string): number {
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed)) return 5
  return Math.min(50, Math.max(1, parsed))
}

const TUTORIAL_STEPS = [
  { id: 'open', num: '01', navTitle: '进入扩展程序页', title: '进入扩展程序页', hint: '打开扩展管理', badge: '', badgeTone: '', body: '点击浏览器右上角扩展拼图图标，找到【管理扩展】；或在浏览器地址栏输入' },
  { id: 'devmode', num: '02', navTitle: '打开开发者模式', title: '打开开发者模式', hint: '开启开发模式', badge: '开发者模式', badgeTone: 'blue', body: '在扩展程序页面右上角开启【开发者模式】开关，页面上会出现安装本地插件需要用到的操作按钮。' },
  { id: 'drag', num: '03', navTitle: '拖拽安装插件', title: '拖拽安装插件（或解压加载）', hint: 'ZIP 拖拽 / 解压加载', badge: '支持拖拽 ZIP', badgeTone: 'indigo', body: '将下载好的压缩包直接拖拽至扩展程序页面中央区域，松开鼠标即可自动完成安装。' },
  { id: 'sync', num: '04', navTitle: '连接并同步账号', title: '连接并同步账号', hint: '返回工作台检测', badge: '待接入', badgeTone: 'amber', body: '安装完成后返回工作台刷新页面，工作台会尝试探测扩展连接并读取平台登录态。本阶段尚未接入扩展通信、版本校验与账号同步，本页不会发起任何探测。' },
] as const

type TutorialStepId = (typeof TUTORIAL_STEPS)[number]['id']

interface ExtensionDraft {
  readonly tab: ExtensionTab
  readonly tutorialStep: TutorialStepId
  readonly captureMode: CaptureMode
  readonly keyword: string
  readonly platform: PlatformId
  readonly limitInput: string
  readonly strategy: string
  readonly sortType: string
  readonly publishTime: string
  readonly minLikes: string
  readonly minComments: string
  readonly xhsNoteType: string
  readonly xhsSearchRange: string
  readonly douyinContentType: string
  readonly douyinDuration: string
  readonly bilibiliDuration: string
  readonly urlInput: string
  readonly query: string
  readonly onlySelected: boolean
  readonly viewMode: MaterialViewMode
  readonly selectedKeys: readonly string[]
  readonly activeKey: string | null
  readonly organizedText: string
}

type ExtensionRunState = 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'

function pickOption(options: readonly SelectOption[], value: string, fallback: string): string {
  return options.some((option) => option.value === value) ? value : fallback
}

function normalizeExtensionDraft(raw: unknown, validMaterialKeys: ReadonlySet<string>): ExtensionDraft {
  const value = raw && typeof raw === 'object' ? (raw as Partial<ExtensionDraft>) : {}
  const tab: ExtensionTab = value.tab === 'capture' || value.tab === 'materials' ? value.tab : 'install'
  const tutorialStep: TutorialStepId = TUTORIAL_STEPS.some((step) => step.id === value.tutorialStep)
    ? (value.tutorialStep as TutorialStepId)
    : 'open'
  const platform: PlatformId =
    value.platform === 'douyin' || value.platform === 'bilibili' ? value.platform : 'xiaohongshu'
  const sortOptions = sortOptionsFor(platform)
  const timeOptions = timeOptionsFor(platform)
  const rawKeys = Array.isArray(value.selectedKeys) ? value.selectedKeys : []
  const selectedKeys = Array.from(
    new Set(
      rawKeys.filter(
        (key): key is string => typeof key === 'string' && validMaterialKeys.has(key),
      ),
    ),
  )
    .sort()
    .slice(0, 500)
  const activeKey =
    typeof value.activeKey === 'string' && validMaterialKeys.has(value.activeKey) ? value.activeKey : null
  const limitDigits =
    typeof value.limitInput === 'string' ? value.limitInput.replace(/[^\d]/g, '').slice(0, 2) : ''
  return {
    tab,
    tutorialStep,
    captureMode: value.captureMode === 'links' ? 'links' : 'keyword',
    keyword: typeof value.keyword === 'string' ? value.keyword.slice(0, 80) : '',
    platform,
    limitInput: limitDigits || '5',
    strategy: pickOption(STRATEGY_OPTIONS, typeof value.strategy === 'string' ? value.strategy : '', 'auto'),
    sortType: pickOption(sortOptions, typeof value.sortType === 'string' ? value.sortType : '', defaultSortFor(platform)),
    publishTime: pickOption(timeOptions, typeof value.publishTime === 'string' ? value.publishTime : '', 'all'),
    minLikes: pickOption(MIN_LIKES_OPTIONS, typeof value.minLikes === 'string' ? value.minLikes : '', 'any'),
    minComments: pickOption(MIN_COMMENTS_OPTIONS, typeof value.minComments === 'string' ? value.minComments : '', 'any'),
    xhsNoteType: pickOption(XHS_NOTE_TYPE_OPTIONS, typeof value.xhsNoteType === 'string' ? value.xhsNoteType : '', 'all'),
    xhsSearchRange: pickOption(
      XHS_SEARCH_RANGE_OPTIONS,
      typeof value.xhsSearchRange === 'string' ? value.xhsSearchRange : '',
      'all',
    ),
    douyinContentType: pickOption(
      DOUYIN_CONTENT_TYPE_OPTIONS,
      typeof value.douyinContentType === 'string' ? value.douyinContentType : '',
      'all',
    ),
    douyinDuration: pickOption(
      DOUYIN_DURATION_OPTIONS,
      typeof value.douyinDuration === 'string' ? value.douyinDuration : '',
      'all',
    ),
    bilibiliDuration: pickOption(
      BILIBILI_DURATION_OPTIONS,
      typeof value.bilibiliDuration === 'string' ? value.bilibiliDuration : '',
      'all',
    ),
    urlInput: typeof value.urlInput === 'string' ? value.urlInput.slice(0, 20000) : '',
    query: typeof value.query === 'string' ? value.query.slice(0, 100) : '',
    onlySelected: Boolean(value.onlySelected),
    viewMode: value.viewMode === 'list' ? 'list' : 'grid',
    selectedKeys,
    activeKey,
    organizedText: typeof value.organizedText === 'string' ? value.organizedText.slice(0, 20000) : '',
  }
}

function extensionTitleOf(data: ExtensionDraft): string {
  const keyword = data.keyword.trim()
  if (keyword) return `采集与素材 · ${keyword.slice(0, 30)}`
  if (data.selectedKeys.length > 0) return `素材整理 · ${data.selectedKeys.length} 条引用`
  return '采集与素材草稿'
}

function extensionSummaryOf(data: ExtensionDraft): string {
  const tabLabel = data.tab === 'capture' ? '爆款采集' : data.tab === 'materials' ? '素材库' : '安装与状态'
  return `${tabLabel} · 已选 ${data.selectedKeys.length} 条素材引用`
}

/* ------------------------------------------------------------------ */
/* Host material references (same sanitising rules as the current page) */
/* ------------------------------------------------------------------ */

interface MaterialEntry {
  readonly key: string
  readonly id: string
  readonly label: string
  readonly version: string
  readonly hint: string
  readonly ref: StudioReference
}

interface NormalizedMaterials {
  readonly entries: readonly MaterialEntry[]
  readonly invalidCount: number
  readonly duplicateCount: number
}

/** Unique per ID + version; identical references are shown once. */
function materialKeyOf(id: string, version: string): string {
  return version ? `${id}@${version}` : id
}

function normalizeMaterials(input: readonly StudioReference[] | undefined): NormalizedMaterials {
  if (!Array.isArray(input)) return { entries: [], invalidCount: 0, duplicateCount: 0 }
  const seen = new Set<string>()
  const entries: MaterialEntry[] = []
  let invalidCount = 0
  let duplicateCount = 0
  for (const item of input) {
    if (!item || typeof item !== 'object') {
      invalidCount += 1
      continue
    }
    const id = typeof item.id === 'string' ? item.id.trim().slice(0, 120) : ''
    const label = typeof item.label === 'string' ? item.label.trim().slice(0, 120) : ''
    if (!id || !label) {
      invalidCount += 1
      continue
    }
    const version = typeof item.version === 'string' ? item.version.trim().slice(0, 40) : ''
    const hint = typeof item.hint === 'string' ? item.hint.trim().slice(0, 240) : ''
    const key = materialKeyOf(id, version)
    if (seen.has(key)) {
      duplicateCount += 1
      continue
    }
    seen.add(key)
    entries.push({ key, id, label, version, hint, ref: item })
  }
  return { entries, invalidCount, duplicateCount }
}

function matchesQuery(entry: MaterialEntry, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [entry.label, entry.id, entry.version, entry.hint].some((text) =>
    text.toLowerCase().includes(needle),
  )
}

function materialTextOf(entry: MaterialEntry): string {
  return `${entry.label}（ID：${entry.id}，版本：${entry.version || '未标注'}）${entry.hint ? `：${entry.hint}` : ''}`
}

function gradientClass(index: number): string {
  const slot = ((index % 5) + 5) % 5
  return `rext-coverGrad rext-coverGrad--${slot}`
}

function initialOf(label: string): string {
  return label.trim().slice(0, 1) || '·'
}

/* ------------------------------------------------------------------ */
/* Presentational helpers                                              */
/* ------------------------------------------------------------------ */

function BrowserMock({ children }: { readonly children: ReactNode }) {
  return (
    <div className="rext-browserMock" aria-hidden="true">
      <div className="rext-browserBar">
        <span className="rext-trafficDot rext-trafficDot--r" />
        <span className="rext-trafficDot rext-trafficDot--y" />
        <span className="rext-trafficDot rext-trafficDot--g" />
        <span className="rext-browserAddress">
          <span>chrome://extensions/</span>
          <Glyph name="puzzle" size={12} />
        </span>
      </div>
      <div className="rext-browserBody">{children}</div>
    </div>
  )
}

function TutorialIllustration({ step }: { readonly step: TutorialStepId }) {
  if (step === 'open') {
    return (
      <BrowserMock>
        <div className="rext-mockRow">
          <div className="rext-mockSkeleton">
            <span />
            <span />
            <span />
          </div>
          <div className="rext-mockMenu">
            <span className="rext-mockMenuItem">已安装扩展</span>
            <span className="rext-mockMenuItem">选项与权限</span>
            <span className="rext-mockMenuHighlight">
              <Glyph name="puzzle" size={13} /> 管理扩展
            </span>
          </div>
        </div>
      </BrowserMock>
    )
  }
  if (step === 'devmode') {
    return (
      <BrowserMock>
        <div className="rext-mockRow rext-mockRow--between">
          <span className="rext-mockTitle">
            <Glyph name="puzzle" size={15} /> 扩展程序
          </span>
          <span className="rext-mockSwitchWrap">
            开发者模式
            <span className="rext-mockSwitch">
              <span />
            </span>
          </span>
        </div>
        <div className="rext-mockChips">
          <span className="rext-mockChip is-primary">加载已解压的扩展程序</span>
          <span className="rext-mockChip">打包扩展程序</span>
          <span className="rext-mockChip">更新</span>
        </div>
      </BrowserMock>
    )
  }
  if (step === 'drag') {
    return (
      <BrowserMock>
        <div className="rext-dropWrap">
          <div className="rext-dropzone">
            <span className="rext-puzzleTile">
              <Glyph name="puzzle" size={20} />
            </span>
            <strong>将 ZIP 拖入此处松开自动安装</strong>
            <span>支持 Chrome / Edge / 360 / QQ 等 Chromium 浏览器</span>
          </div>
          <div className="rext-zipFloat">
            <Glyph name="folder" size={18} />
            <span>
              <strong>zhiyuan-extension.zip</strong>
              <small>拖拽安装示意</small>
            </span>
          </div>
        </div>
      </BrowserMock>
    )
  }
  return (
    <BrowserMock>
      <div className="rext-syncMock">
        <div className="rext-syncMockHead">
          <span className="rext-mockTitle">
            <Glyph name="plug" size={15} /> 扩展连接检测
          </span>
          <span className="rext-pill rext-pill--accent">待接入</span>
        </div>
        {['扩展通信与版本校验', '平台账号登录态', '本机素材采集'].map((label) => (
          <div key={label} className="rext-syncMockRow">
            <span>{label}</span>
            <span className="rext-syncMockState">未接入</span>
          </div>
        ))}
      </div>
    </BrowserMock>
  )
}

interface SelectFieldProps {
  readonly label: string
  readonly value: string
  readonly options: readonly SelectOption[]
  readonly onChange: (value: string) => void
  readonly full?: boolean
}

function SelectField({ label, value, options, onChange, full = false }: SelectFieldProps) {
  return (
    <label
      className={`wb-capture-settings-field${full ? ' wb-capture-settings-field--limit' : ''}`}
    >
      <span className="wb-capture-settings-label">{label}</span>
      <RestoredSelect
        variant="field"
        ariaLabel={label}
        value={value}
        options={options}
        onChange={onChange}
      />
    </label>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function RestoredExtensionStudio(props: StudioPageProps) {
  const { context, actions, injectStyle = true } = props
  useRestoredStyle('extension', injectStyle ? EXTENSION_CSS : '')

  const uid = useId()
  const [pageView, setPageView] = useState<StudioViewMode>('work')
  useStudioDeliveryHistoryFocus('extension', () => setPageView('history'))
  const history = useStudioHistory<ExtensionDraft>(context, 'extension')
  const titleId = `${uid}-title`
  const settingsBodyId = `${uid}-settings`
  const captureDisabledId = `${uid}-capture-disabled`
  const materialsNoteId = `${uid}-materials-note`
  const stepPanelId = `${uid}-step-panel`

  /* ---------------- shared page state ---------------- */
  const [tab, setTab] = useState<ExtensionTab>('install')
  const projectLabel =
    context?.projectName?.trim() || (context?.projectId ? '已关联项目' : '未选择项目')

  /* ---------------- install tab: local tutorial state ---------------- */
  const [tutorialStep, setTutorialStep] = useState<TutorialStepId>('open')
  const tutorialIndex = TUTORIAL_STEPS.findIndex((step) => step.id === tutorialStep)
  const activeStep = TUTORIAL_STEPS[tutorialIndex >= 0 ? tutorialIndex : 0]

  /* ---------------- capture tab: local-only form state ---------------- */
  const [captureMode, setCaptureMode] = useState<CaptureMode>('keyword')
  const [keyword, setKeyword] = useState('')
  const [platform, setPlatform] = useState<PlatformId>('xiaohongshu')
  const [limitInput, setLimitInput] = useState('5')
  const [strategy, setStrategy] = useState('auto')
  const [sortType, setSortType] = useState(defaultSortFor('xiaohongshu'))
  const [publishTime, setPublishTime] = useState('all')
  const [minLikes, setMinLikes] = useState('any')
  const [minComments, setMinComments] = useState('any')
  const [xhsNoteType, setXhsNoteType] = useState('all')
  const [xhsSearchRange, setXhsSearchRange] = useState('all')
  const [douyinContentType, setDouyinContentType] = useState('all')
  const [douyinDuration, setDouyinDuration] = useState('all')
  const [bilibiliDuration, setBilibiliDuration] = useState('all')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [urlInput, setUrlInput] = useState('')

  const sortOptions = sortOptionsFor(platform)
  const timeOptions = timeOptionsFor(platform)
  const settingsSummary = `${clampLimit(limitInput)} 篇 · ${labelOf(STRATEGY_OPTIONS, strategy)} · ${labelOf(sortOptions, sortType)} · ${labelOf(timeOptions, publishTime)}`
  const linkCount = urlInput.split('\n').filter((line) => line.trim().length > 0).length

  const selectPlatform = (next: PlatformId): void => {
    setPlatform(next)
    setSortType(defaultSortFor(next))
    setPublishTime('all')
  }

  /* ---------------- materials tab: host references only ---------------- */
  const materials = useMemo(() => normalizeMaterials(context?.materials), [context?.materials])
  const entries = materials.entries

  const [query, setQuery] = useState('')
  const [onlySelected, setOnlySelected] = useState(false)
  const [viewMode, setViewMode] = useState<MaterialViewMode>('grid')
  const [selectedKeys, setSelectedKeys] = useState<ReadonlySet<string>>(() => new Set<string>())
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const [organizedText, setOrganizedText] = useState('')
  const [handoffState, setHandoffState] = useState<HandoffState>('idle')
  const [handoffMessage, setHandoffMessage] = useState('')
  const [runState, setRunState] = useState<ExtensionRunState>('idle')
  const [runMessage, setRunMessage] = useState('')
  const [composing, setComposing] = useState(false)
  const handoffBusyRef = useRef(false)
  const abortRef = useRef<AbortController | null>(null)
  const hydratedRef = useRef(false)
  const lastSavedJsonRef = useRef('')
  const historyRef = useRef(history)
  const savePendingRef = useRef(false)
  const queuedSnapshotRef = useRef<{ json: string; data: ExtensionDraft } | null>(null)
  historyRef.current = history

  // Host references can disappear between renders; prune stale local choices.
  useEffect(() => {
    const valid = new Set(entries.map((entry) => entry.key))
    setSelectedKeys((previous) => {
      if (previous.size === 0) return previous
      let changed = false
      const next = new Set<string>()
      for (const key of previous) {
        if (valid.has(key)) next.add(key)
        else changed = true
      }
      return changed ? next : previous
    })
    setActiveKey((previous) => (previous && valid.has(previous) ? previous : null))
  }, [entries])

  const snapshot = useMemo<ExtensionDraft>(() => ({
    tab,
    tutorialStep,
    captureMode,
    keyword,
    platform,
    limitInput,
    strategy,
    sortType,
    publishTime,
    minLikes,
    minComments,
    xhsNoteType,
    xhsSearchRange,
    douyinContentType,
    douyinDuration,
    bilibiliDuration,
    urlInput,
    query,
    onlySelected,
    viewMode,
    selectedKeys: Array.from(selectedKeys).sort(),
    activeKey,
    organizedText,
  }), [
    tab,
    tutorialStep,
    captureMode,
    keyword,
    platform,
    limitInput,
    strategy,
    sortType,
    publishTime,
    minLikes,
    minComments,
    xhsNoteType,
    xhsSearchRange,
    douyinContentType,
    douyinDuration,
    bilibiliDuration,
    urlInput,
    query,
    onlySelected,
    viewMode,
    selectedKeys,
    activeKey,
    organizedText,
  ])
  const snapshotJson = useMemo(() => JSON.stringify(snapshot), [snapshot])
  const latestDraft = useRef(snapshotJson)
  latestDraft.current = snapshotJson
  const actionId = organizedText.trim() ? 'extension:rewrite' : 'extension:generate'
  const initialSnapshotJsonRef = useRef(snapshotJson)

  const applyDraft = useCallback((raw: unknown): ExtensionDraft => {
    const valid = new Set(entries.map((entry) => entry.key))
    const next = normalizeExtensionDraft(raw, valid)
    setTab(next.tab)
    setTutorialStep(next.tutorialStep)
    setCaptureMode(next.captureMode)
    setKeyword(next.keyword)
    setPlatform(next.platform)
    setLimitInput(next.limitInput)
    setStrategy(next.strategy)
    setSortType(next.sortType)
    setPublishTime(next.publishTime)
    setMinLikes(next.minLikes)
    setMinComments(next.minComments)
    setXhsNoteType(next.xhsNoteType)
    setXhsSearchRange(next.xhsSearchRange)
    setDouyinContentType(next.douyinContentType)
    setDouyinDuration(next.douyinDuration)
    setBilibiliDuration(next.bilibiliDuration)
    setUrlInput(next.urlInput)
    setQuery(next.query)
    setOnlySelected(next.onlySelected)
    setViewMode(next.viewMode)
    setSelectedKeys(new Set(next.selectedKeys))
    setActiveKey(next.activeKey)
    setOrganizedText(next.organizedText)
    lastSavedJsonRef.current = JSON.stringify(next)
    return next
  }, [entries])

  useEffect(() => {
    if (hydratedRef.current || history.status !== 'ready') return
    const remote = history.draft?.data
    if (remote && snapshotJson === initialSnapshotJsonRef.current) {
      applyDraft(remote)
    } else if (remote) {
      lastSavedJsonRef.current = ''
    } else {
      lastSavedJsonRef.current = snapshotJson
    }
    hydratedRef.current = true
  }, [history.status, history.draft, snapshotJson, applyDraft])

  const persistSnapshot = useCallback(async (
    json: string,
    data: ExtensionDraft,
    source?: StudioHistoryEntry<ExtensionDraft>['source'],
  ): Promise<boolean> => {
    if (savePendingRef.current) {
      queuedSnapshotRef.current = { json, data }
      return false
    }
    savePendingRef.current = true
    try {
      let currentJson = json
      let currentData = data
      let allOk = true
      for (;;) {
        const controller = historyRef.current
        if (controller.status !== 'ready' || controller.conflict) {
          allOk = false
          break
        }
        const ok = await controller.saveDraft(
          'extension:current',
          extensionTitleOf(currentData),
          currentData,
          extensionSummaryOf(currentData),
          source,
        )
        if (ok) lastSavedJsonRef.current = currentJson
        else allOk = false
        const queued = queuedSnapshotRef.current
        queuedSnapshotRef.current = null
        if (!ok || !queued || queued.json === lastSavedJsonRef.current) break
        currentJson = queued.json
        currentData = queued.data
      }
      return allOk
    } finally {
      savePendingRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!context?.studioStorage || history.status !== 'ready' || !hydratedRef.current) return undefined
    if (history.conflict || composing || snapshotJson === lastSavedJsonRef.current) return undefined
    const timer = setTimeout(() => {
      void persistSnapshot(snapshotJson, snapshot, { kind: 'manual' })
    }, 1000)
    return () => clearTimeout(timer)
  }, [snapshotJson, snapshot, history.status, history.conflict, composing, context?.studioStorage, persistSnapshot])

  const selectedEntries = useMemo(
    () => entries.filter((entry) => selectedKeys.has(entry.key)),
    [entries, selectedKeys],
  )
  const searchedEntries = useMemo(
    () => entries.filter((entry) => matchesQuery(entry, query)),
    [entries, query],
  )
  const visibleEntries = onlySelected
    ? searchedEntries.filter((entry) => selectedKeys.has(entry.key))
    : searchedEntries
  const activeEntry = activeKey
    ? entries.find((entry) => entry.key === activeKey) ?? null
    : null
  const activeEntryIndex = activeEntry ? entries.indexOf(activeEntry) : -1
  const activeSelected = activeEntry ? selectedKeys.has(activeEntry.key) : false

  const toggleSelected = (key: string, checked: boolean): void => {
    setSelectedKeys((previous) => {
      if (previous.has(key) === checked) return previous
      const next = new Set(previous)
      if (checked) next.add(key)
      else next.delete(key)
      return next
    })
    setHandoffState('idle')
    setHandoffMessage('')
  }

  const clearSelection = (): void => {
    setSelectedKeys((previous) => (previous.size === 0 ? previous : new Set<string>()))
    setHandoffState('idle')
    setHandoffMessage('')
  }

  const openDetail = (key: string): void => {
    setActiveKey(key)
  }

  const runHandoff = async (): Promise<void> => {
    if (handoffBusyRef.current) return
    const chosen = entries.filter((entry) => selectedKeys.has(entry.key))
    if (chosen.length === 0) {
      setHandoffState('error')
      setHandoffMessage('请先勾选至少一条素材引用，再仅带到 AI 对话。')
      return
    }
    handoffBusyRef.current = true
    setHandoffState('sending')
    setHandoffMessage('正在把显式勾选的素材引用交给宿主…')
    const itemText = (entry: MaterialEntry): string =>
      `${entry.label}（ID：${entry.id}，版本：${entry.version || '未标注'}）${entry.hint ? `：${entry.hint}` : ''}`
    const draftText = [
      `素材引用清单（来自「采集与素材」页，仅包含显式勾选的 ${chosen.length} 条）：`,
      ...chosen.map((entry) => `- ${itemText(entry)}`),
    ].join('\n')
    const ok = await handoffDraft(actions, {
      pageId: 'extension',
      methodId: 'extension',
      title: '采集与素材 · 素材引用',
      draftText,
      context,
      items: chosen.map((entry) => ({ id: entry.key, text: itemText(entry) })),
      selectedItemIds: chosen.map((entry) => entry.key),
    })
    handoffBusyRef.current = false
    if (ok) {
      setHandoffState('done')
      setHandoffMessage(
        `仅已把 ${chosen.length} 条素材引用带到 AI 对话；不会自动发送，请在对话中确认后再提交。`,
      )
      notify(actions, `仅已把 ${chosen.length} 条素材引用带到 AI 对话。`, 'info')
    } else {
      setHandoffState('error')
      setHandoffMessage('宿主未提供或未接受对话交接入口；所选素材引用仍保留在本页，未发送任何内容。')
      notify(actions, '未能带到 AI 对话：宿主未提供交接入口。', 'error')
    }
  }

  /* ---------------- 草稿持久化与历史操作 ---------------- */

  const saveCurrentVersion = useCallback(async (): Promise<void> => {
    const saved = await historyRef.current.save(
      extensionTitleOf(snapshot),
      snapshot,
      extensionSummaryOf(snapshot),
      { kind: 'manual' },
    )
    if (saved) {
      const note = context?.studioStorage
        ? '已保存当前草稿到业务历史。'
        : '当前预览未连接业务存储，记录仅保留在本次会话内存中。'
      notify(actions, note, context?.studioStorage ? 'ok' : 'warning')
    } else {
      notify(actions, '保存失败，当前内容仍保留，请稍后重试。', 'error')
    }
  }, [actions, context?.studioStorage, snapshot])

  const restoreEntry = (entry: StudioHistoryEntry<ExtensionDraft>): void => {
    if (
      typeof window !== 'undefined' &&
      snapshotJson !== lastSavedJsonRef.current &&
      !window.confirm('当前页面有未保存修改。恢复为创作副本会替换当前页面内容，原历史版本不会改变。继续吗？')
    ) {
      return
    }
    applyDraft(entry.data)
    setPageView('work')
    notify(actions, '已恢复为当前页面副本；原历史版本保持不变。', 'info')
  }

  const adoptEntry = async (entry: StudioHistoryEntry<ExtensionDraft>): Promise<void> => {
    const valid = new Set(entries.map((item) => item.key))
    const adopted = normalizeExtensionDraft(entry.data, valid)
    applyDraft(adopted)
    const ok = await historyRef.current.save(
      extensionTitleOf(adopted),
      adopted,
      `${extensionSummaryOf(adopted)} · 采用历史版本为新版`,
      { kind: 'restored', ...(entry.source?.sessionId ? { sessionId: entry.source.sessionId } : {}) },
    )
    setPageView('work')
    notify(
      actions,
      ok ? '已采用为新的页面版本；旧版本仍保留。' : '采用版本保存失败，当前页面仍保留恢复内容。',
      ok ? 'ok' : 'error',
    )
  }

  const handleContinue = (entry: StudioHistoryEntry<ExtensionDraft>): void => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.openSession) {
      notify(actions, '这条记录没有可打开的原会话；可恢复版本继续编辑。', 'warning')
      return
    }
    const opened = actions.openSession(sessionId, '采集与素材 · 历史原会话')
    notify(actions, opened ? '已打开该版本的原会话，未新增消息。' : '未能打开原会话，请确认它仍可用。', opened ? 'info' : 'error')
  }

  const handleReference = async (entry: StudioHistoryEntry<ExtensionDraft>): Promise<void> => {
    const sessionId = entry.source?.sessionId
    if (!sessionId || !actions?.referenceResult) {
      notify(actions, '这条记录没有可引用的原会话，无法自动引用。', 'warning')
      return
    }
    const valid = new Set(entries.map((item) => item.key))
    const old = normalizeExtensionDraft(entry.data, valid)
    const oldEntries = entries.filter((item) => old.selectedKeys.includes(item.key))
    const text =
      old.organizedText.trim() ||
      (oldEntries.length > 0
        ? oldEntries.map((item) => `- ${materialTextOf(item)}`).join('\n')
        : old.keyword.trim() || old.urlInput.trim())
    if (!text) {
      notify(actions, '这条历史记录没有可引用的文本内容。', 'warning')
      return
    }
    const result = await actions.referenceResult(sessionId, text)
    notify(
      actions,
      result === 'referenced'
        ? '已将所选内容放入原会话的官方输入框，尚未发送。'
        : result === 'copied'
          ? '已打开原会话并复制所选内容，请在官方输入框粘贴后由你发送。'
          : '未能引用所选内容，可恢复版本后手动复制。',
      result === 'failed' ? 'error' : 'info',
    )
  }

  const handleDeleteEntry = async (id: string): Promise<void> => {
    const ok = await historyRef.current.remove(id)
    notify(actions, ok ? '已删除该历史记录；原会话和附件不受影响。' : '删除失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  const handleClearHistory = async (): Promise<void> => {
    if (typeof window !== 'undefined' && !window.confirm('清空本页的历史版本？当前草稿和原会话不会被删除。')) return
    const ok = await historyRef.current.clear()
    notify(actions, ok ? '已清空本页历史版本。' : '清空失败，原记录仍保留。', ok ? 'info' : 'error')
  }

  /* ---------------- 官方 AI 直接执行（仅文本整理素材，不采集/不上传） ---------------- */

  const handleOrganize = async (): Promise<void> => {
    if (runState === 'running') return
    const chosen = entries.filter((entry) => selectedKeys.has(entry.key))
    if (chosen.length === 0) {
      notify(actions, '请先勾选至少一条素材引用，再让 AI 整理文本。', 'warning')
      return
    }
    const adapter = context?.execution
    if (!adapter) {
      notify(actions, '当前宿主未提供 AI 执行入口，可先手选引用或仅带到对话。', 'warning')
      return
    }
    if (adapter.status().state !== 'ready') {
      notify(actions, adapter.status().reason || '当前空间尚未配置可用模型。', 'warning')
      return
    }
    const controller = new AbortController()
    abortRef.current = controller
    setRunState('running')
    setRunMessage('正在整理所选素材的文本说明…')
    const platformName = PLATFORMS.find((item) => item.id === platform)?.name ?? platform
    const selectedText = chosen.map((entry) => `- ${materialTextOf(entry).replace(/[\r\n]+/g,' ')}`).join('\n')
    const previousText = organizedText.trim()
    const params: Record<string, string> = {
      captureMode,
      platform: platformName,
      keyword: keyword.trim(),
      limit: String(clampLimit(limitInput)),
      strategy,
      sortType,
      publishTime,
      minLikes,
      minComments,
      links: urlInput.trim(),
      selectedMaterials: selectedText,
      query: query.trim(),
      projectName: context?.projectName?.trim() ?? '',
    }
    const goalLabelText = '素材引用文本整理（仅文本）'
    const form = {
      topic: keyword.trim() || chosen.map((entry) => entry.label).join('、') || '素材整理',
      productRefId: '',
      productText: '',
      personaRefId: '',
      personaText: '',
      goal: goalLabelText,
      platform: platformName,
      params,
    }
    const input: StudioExecutionInput = {
      pageId: 'extension',
      actionId,
      methodId: 'extension',
      mode: previousText ? 'rewrite' : 'generate',
      form,
      product: null,
      persona: null,
      ...(chosen.length > 0 ? { materials: chosen.map((entry) => entry.ref) } : {}),
      goal: 'organize-materials',
      goalLabel: goalLabelText,
      platform: platformName,
      params,
      projectId: context?.projectId ?? null,
      spaceId: context?.spaceId ?? null,
      ...(previousText
        ? { targetItemId: 'extension:organized', targetText: previousText }
        : {}),
    }
    try {
      const outcome = await submitStudioAction(adapter, input, {
        signal: controller.signal,
        timeoutMs: context?.executionTimeoutMs ?? 120_000,
      })
      if (controller.signal.aborted || outcome.status === 'cancelled') {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文本保留。')
        notify(actions, '已取消本次执行。', 'info')
        return
      }
      if (outcome.status === 'accepted' || outcome.status === 'processing') {
        setRunState('pending')
        const pendingMessage = outcome.message || outcome.error || '官方执行尚未完成回填，请稍后查看。'
        setRunMessage(pendingMessage)
        notify(actions, pendingMessage, 'info')
        return
      }
      if (outcome.status !== 'completed') {
        const failure = outcome.error || outcome.message || '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${failure}。现有文本未改变。`)
        notify(actions, `执行失败：${failure}`, 'error')
        return
      }
      let resultText = typeof outcome.text === 'string' ? outcome.text.trim() : ''
      if (!resultText && Array.isArray(outcome.items)) {
        resultText = outcome.items
          .map((item) => (item && typeof item.text === 'string' ? item.text.trim() : ''))
          .filter(Boolean)
          .join('\n\n')
      }
      if (!resultText) {
        setRunState('error')
        setRunMessage('官方会话已完成，但没有可回填的有效文本；现有文本未改变。')
        notify(actions, '没有可回填的有效文本，现有文本未改变。', 'error')
        return
      }
      if (latestDraft.current!==snapshotJson || (previousText && !window.confirm(`采用新整理结果？\n${resultText}`))) {
        setRunState('cancelled')
        setRunMessage('保留当前素材说明，可在本次官方会话查看候选。')
        return
      }
      const bounded = resultText.slice(0, 20000)
      setOrganizedText(bounded)
      const nextSnapshot: ExtensionDraft = { ...snapshot, organizedText: bounded }
      const source: StudioHistoryEntry<ExtensionDraft>['source'] = {
        kind: 'ai',
        ...(outcome.receiptId ? { runId: outcome.receiptId } : {}),
        ...(outcome.sessionId ? { sessionId: outcome.sessionId } : {}),
        ...(outcome.turn !== undefined ? { turn: outcome.turn } : {}),
        ...(outcome.seq !== undefined ? { seq: outcome.seq } : {}),
      }
      const draftOk = await historyRef.current.saveDraft(
        'extension:current',
        extensionTitleOf(nextSnapshot),
        nextSnapshot,
        `${extensionSummaryOf(nextSnapshot)} · AI 文本整理`,
        source,
      )
      if (draftOk) lastSavedJsonRef.current = JSON.stringify(nextSnapshot)
      const saved = await historyRef.current.save(
        extensionTitleOf(nextSnapshot),
        nextSnapshot,
        `${extensionSummaryOf(nextSnapshot)} · AI 文本整理`,
        source,
      )
      const truncated = resultText.length > 20000 ? '（超出 20000 字的部分已截断）' : ''
      const note = `已回填 AI 整理的文本${truncated}；未采集、未上传、未发布任何内容。`
      const savedNote = saved ? '结果已保存到业务历史。' : '结果已回填，但历史保存失败，请勿刷新并重试保存。'
      setRunState(saved ? 'done' : 'error')
      setRunMessage(`${note}${savedNote}`)
      notify(actions, `${note}${savedNote}`, saved ? 'ok' : 'error')
    } catch (error) {
      if (controller.signal.aborted) {
        setRunState('cancelled')
        setRunMessage('已取消本次执行，输入与现有文本保留。')
      } else {
        const message = error instanceof Error ? error.message : '执行失败'
        setRunState('error')
        setRunMessage(`执行失败：${message}。现有文本未改变。`)
        notify(actions, `执行失败：${message}`, 'error')
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null
    }
  }

  /* ---------------- keyboard plumbing ---------------- */
  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    const current = TAB_ORDER.indexOf(tab)
    let nextIndex = -1
    if (event.key === 'ArrowRight') nextIndex = (current + 1) % TAB_ORDER.length
    else if (event.key === 'ArrowLeft') nextIndex = (current - 1 + TAB_ORDER.length) % TAB_ORDER.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = TAB_ORDER.length - 1
    else return
    event.preventDefault()
    const next = TAB_ORDER[nextIndex]
    setTab(next)
    const target = event.currentTarget.querySelector<HTMLButtonElement>(`[data-rext-tab="${next}"]`)
    target?.focus()
  }

  const handleShellKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || tab !== 'materials' || !activeEntry) return
    event.preventDefault()
    setActiveKey(null)
  }

  const goTutorialStep = (offset: number): void => {
    const nextIndex = Math.min(TUTORIAL_STEPS.length - 1, Math.max(0, tutorialIndex + offset))
    setTutorialStep(TUTORIAL_STEPS[nextIndex].id)
  }

  const studioReady = context?.execution?.status().state === 'ready'
  const runStatusNote = () => {
    if (runState === 'idle' || !runMessage) return null
    const toneClass = runState === 'error' ? 'error' : runState === 'done' ? 'done' : 'sending'
    return (
      <p
        className={`rext-handoffNote is-${toneClass}`}
        role={runState === 'error' ? 'alert' : 'status'}
        aria-live="polite"
        data-rext-run-state={runState}
      >
        {runMessage}
      </p>
    )
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                              */
  /* ------------------------------------------------------------------ */

  const tabs: readonly { readonly id: ExtensionTab; readonly label: string; readonly badge?: string; readonly pendingDot?: boolean }[] = [
    { id: 'install', label: '安装与状态', pendingDot: true },
    { id: 'capture', label: '爆款采集' },
    { id: 'materials', label: '素材库', badge: String(entries.length) },
  ]

  return (
    <RestoredRoot
      pageId="extension"
      className="no996-restored--extension"
      labelledBy={titleId}
    >
      <RestoredHeader
        titleId={titleId}
        title="采集与素材"
        onBack={actions?.onBack}
        leading={
          <div
            className="rext-tabs no996-topbarSeg"
            role="tablist"
            aria-label="采集与素材视图"
            onKeyDown={handleTabKeyDown}
          >
            {tabs.map((entry) => (
              <button
                key={entry.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${entry.id}`}
                data-rext-tab={entry.id}
                aria-selected={tab === entry.id}
                aria-controls={`${uid}-panel-${entry.id}`}
                tabIndex={tab === entry.id ? 0 : -1}
                className="rext-tab"
                onClick={() => setTab(entry.id)}
              >
                {entry.pendingDot ? (
                  <span className="rext-tabDot" aria-hidden="true" title="扩展连接待接入" />
                ) : null}
                {entry.label}
                {entry.badge ? <span className="rext-tabCount">{entry.badge}</span> : null}
              </button>
            ))}
          </div>
        }
        compact={
          <RestoredSelect
            variant="topbar"
            ariaLabel="采集与素材视图"
            value={tab}
            options={tabs.map((entry) => ({ value: entry.id, label: entry.label }))}
            onChange={(value) => setTab(value as ExtensionTab)}
          />
        }
        actions={
          <>
            <StudioViewSwitch view={pageView} onChange={setPageView} historyCount={history.entries.length} ariaLabel="采集与素材历史视图" />
            <RestoredTopbarStatus className="rext-chip">
              <Glyph name="folder" size={12} /> {projectLabel}
            </RestoredTopbarStatus>
            {tab === 'install' ? (
              <RestoredTopbarStatus className="rext-toolbarStatus">
                <span className="rext-statusDot" aria-hidden="true" />
                扩展连接：待接入
              </RestoredTopbarStatus>
            ) : null}
            {tab === 'capture' ? (
              <div className="rext-segment no996-topbarSeg" role="group" aria-label="采集方式">
                <button
                  type="button"
                  className={captureMode === 'keyword' ? 'is-active' : ''}
                  aria-pressed={captureMode === 'keyword'}
                  onClick={() => setCaptureMode('keyword')}
                >
                  <Glyph name="search" size={12} /> 关键词抓取
                </button>
                <button
                  type="button"
                  className={captureMode === 'links' ? 'is-active' : ''}
                  aria-pressed={captureMode === 'links'}
                  onClick={() => setCaptureMode('links')}
                >
                  <Glyph name="link" size={12} /> 链接采集
                </button>
              </div>
            ) : null}
            {tab === 'materials' ? (
              <RestoredTopbarButton
                className="rext-btn rext-btn--outline rext-btn--sm"
                disabled
                title="插件素材导入将在第二阶段接入"
              >
                <Glyph name="download" size={13} /> 从插件导入（待接入）
              </RestoredTopbarButton>
            ) : null}
          </>
        }
      />

      <RestoredBody defaultWidth={1120} minWidth={720}>
        {pageView === 'history' ? (
          <StudioHistoryView
            pageLabel="采集与素材"
            entries={history.entries}
            status={history.status}
            error={history.error}
            saving={history.saving}
            conflict={history.conflict}
            onSaveCurrent={() => void saveCurrentVersion()}
            onRetry={() => void history.reload()}
            onRestore={restoreEntry}
            onAdopt={(entry) => void adoptEntry(entry)}
            onContinue={handleContinue}
            onReference={(entry) => void handleReference(entry)}
            onDelete={(id) => void handleDeleteEntry(id)}
            onClear={() => void handleClearHistory()}
          />
        ) : (
        <>
      <div
        className="rext-shell"
        onKeyDown={handleShellKeyDown}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={() => setComposing(false)}
      >
        {context?.studioStorage && (history.conflict || (history.error && history.status !== 'unavailable')) ? (
          <p role="alert" className="rext-inlineNote" data-rext-persist-error="">
            草稿保存状态：{history.conflict ? '草稿已在其他窗口更新，当前页面修改未覆盖它；请先保存为历史版本或重载。' : history.error}
          </p>
        ) : null}

        {/* ================= Tab 1: 安装与状态 ================= */}
        {tab === 'install' ? (
          <div
            className="rext-panel rext-install"
            role="tabpanel"
            id={`${uid}-panel-install`}
            aria-labelledby={`${uid}-tab-install`}
            data-rext-panel="install"
          >
            {/* Connection / account / material summary cards */}
            <div className="rext-summaryGrid">
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="plug" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">扩展连接</span>
                  <strong className="rext-summaryValue">待接入</strong>
                  <span className="rext-summaryDesc">未检测插件状态；浏览器扩展通信与版本校验将在第二阶段接入。</span>
                </div>
              </article>
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="user" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">平台账号</span>
                  <strong className="rext-summaryValue">未检测</strong>
                  <span className="rext-summaryDesc">小红书、抖音、B站登录态均未接入检测，不会显示伪造的已登录状态。</span>
                </div>
              </article>
              <article className="rext-summaryCard">
                <span className="rext-summaryIcon" aria-hidden="true">
                  <Glyph name="layers" size={17} />
                </span>
                <div className="rext-summaryCopy">
                  <span className="rext-summaryLabel">素材引用</span>
                  <strong className="rext-summaryValue">{entries.length} 条</strong>
                  <span className="rext-summaryDesc">仅来自当前空间宿主上下文；没有本地采集或导入的素材。</span>
                  <button
                    type="button"
                    className="rext-btn rext-btn--outline rext-btn--sm rext-summaryAction"
                    onClick={() => setTab('materials')}
                  >
                    查看素材库 <Glyph name="arrowRight" size={12} />
                  </button>
                </div>
              </article>
            </div>

            <div className="rext-installLayout">
              {/* Left: extension profile + connection status */}
              <div className="rext-heroCol">
                <div className="rext-heroCard">
                  <h2 className="rext-heroTitle">安装插件，开始找爆款</h2>
                  <p className="rext-heroSub">
                    跟着右侧教程完成安装，接入后抓取抖音、小红书、B站热门笔记；当前阶段仅展示安装指引。
                  </p>
                  <div className="rext-heroIcon" aria-hidden="true">
                    <Glyph name="puzzle" size={40} />
                  </div>
                  <h3 className="rext-heroName">知源</h3>
                  <p className="rext-heroVersion">工作台版 · 版本待接入</p>
                  <span className="rext-heroPill">支持 Chrome、Edge、Firefox 和 QQ 浏览器</span>

                  <div className="rext-statusBox">
                    <div className="rext-statusBoxTitle">插件通信检测</div>
                    <div className="rext-statusBadge is-pending">
                      <Glyph name="alert" size={16} /> 未检测到扩展连接 · 待接入
                    </div>
                    <p className="rext-statusHint">
                      当前不会探测浏览器扩展；安装包下载、版本校验与连接检测将在第二阶段接入，本页不会伪造已安装状态。
                    </p>
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--full"
                      disabled
                      aria-describedby={`${uid}-install-note`}
                    >
                      <Glyph name="refresh" size={13} /> 检测安装状态（待接入）
                    </button>
                    <button
                      type="button"
                      className="rext-btn rext-btn--primary rext-btn--full"
                      disabled
                      aria-describedby={`${uid}-install-note`}
                    >
                      <Glyph name="download" size={15} /> 下载安装包（待接入）
                    </button>
                    <p id={`${uid}-install-note`} className="rext-statusHint">
                      未接入下载地址与扩展文件：本页不提供任何下载链接或安装包。
                    </p>
                  </div>

                  <p className="rext-sandboxNote">
                    <Glyph name="shield" size={14} />
                    <span>设计目标：原生浏览器沙箱运行，Cookie 严守本机；扩展尚未接入本页。</span>
                  </p>
                </div>
              </div>

              {/* Right: browser tutorial with side navigation */}
              <div className="rext-tutorialCol">
                <section className="rext-tutorialCard" aria-labelledby={`${uid}-tutorial-title`}>
                  <div className="rext-sectionHead">
                    <div>
                      <h2 className="rext-sectionTitle" id={`${uid}-tutorial-title`}>
                        浏览器安装教程
                      </h2>
                      <p className="rext-sectionSub">
                        按照以下步骤在浏览器中安装知源扩展；本页仅作步骤参考，下载与连接检测待接入。
                      </p>
                    </div>
                    <span className="rext-pill">
                      <Glyph name="book" size={12} /> 安装指引
                    </span>
                  </div>

                  <div className="rext-tutorialBody">
                    <nav className="rext-tutorialNav" aria-label="安装教程步骤">
                      {TUTORIAL_STEPS.map((step) => {
                        const active = step.id === tutorialStep
                        return (
                          <button
                            key={step.id}
                            type="button"
                            className="rext-tutorialNavBtn"
                            aria-current={active ? 'step' : undefined}
                            data-rext-tutorial-step={step.id}
                            onClick={() => setTutorialStep(step.id)}
                          >
                            <span className="rext-stepNumBadge">{step.num}</span>
                            <span className="rext-tutorialNavCopy">
                              <span className="rext-tutorialNavTitle">{step.navTitle}</span>
                              <span className="rext-tutorialNavHint">{step.hint}</span>
                            </span>
                          </button>
                        )
                      })}
                    </nav>

                    <div
                      className="rext-tutorialPanel"
                      id={stepPanelId}
                      role="tabpanel"
                      aria-label={`步骤 ${activeStep.num}：${activeStep.title}`}
                    >
                      <div className="rext-stepHead">
                        <div className="rext-stepHeadMain">
                          <span className="rext-stepBig" aria-hidden="true">
                            {activeStep.num}
                          </span>
                          <h3 className="rext-stepTitle">{activeStep.title}</h3>
                        </div>
                        {activeStep.badge ? (
                          <span className={`rext-stepBadge rext-stepBadge--${activeStep.badgeTone}`}>
                            {activeStep.badge}
                          </span>
                        ) : null}
                      </div>

                      <p className="rext-stepBody">
                        {activeStep.id === 'open' ? (
                          <>
                            点击浏览器右上角扩展拼图图标，找到【管理扩展】；或在浏览器地址栏输入{' '}
                            <code className="rext-code">chrome://extensions/</code> 直接进入。
                          </>
                        ) : activeStep.id === 'drag' ? (
                          <>
                            将下载好的 <code className="rext-code">zhiyuan-extension.zip</code>{' '}
                            压缩包直接拖拽至扩展程序页面中央区域，松开鼠标即可自动完成安装。
                          </>
                        ) : (
                          activeStep.body
                        )}
                      </p>

                      <TutorialIllustration step={activeStep.id} />

                      {activeStep.id === 'drag' ? (
                        <div className="rext-notice" role="note">
                          <span className="rext-noticeIcon" aria-hidden="true">
                            <Glyph name="alert" size={17} />
                          </span>
                          <div className="rext-noticeCopy">
                            <strong>若浏览器提示【无法直接加载压缩文件】或未响应：</strong>
                            <p>1. 先将下载的 ZIP 压缩包解压为一个文件夹；</p>
                            <p>2. 在扩展程序页面左上角点击【加载已解压的扩展程序】；</p>
                            <p>3. 选择刚才解压出的文件夹，点击确定即可完成安装！</p>
                          </div>
                        </div>
                      ) : null}

                      {activeStep.id === 'sync' ? (
                        <div className="rext-notice rext-notice--info" role="note">
                          <span className="rext-noticeIcon" aria-hidden="true">
                            <Glyph name="alert" size={17} />
                          </span>
                          <div className="rext-noticeCopy">
                            <strong>当前阶段说明</strong>
                            <p>
                              浏览器扩展检测、版本校验与平台账号同步尚未接入，不会发起任何通信，也不会显示已连接或已登录状态。
                            </p>
                          </div>
                        </div>
                      ) : null}

                      <div className="rext-stepPager">
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          disabled={tutorialIndex <= 0}
                          onClick={() => goTutorialStep(-1)}
                        >
                          <Glyph name="arrowLeft" size={13} /> 上一步
                        </button>
                        <span className="rext-stepCounter" aria-live="polite">
                          第 {tutorialIndex + 1} / {TUTORIAL_STEPS.length} 步
                        </span>
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          disabled={tutorialIndex >= TUTORIAL_STEPS.length - 1}
                          onClick={() => goTutorialStep(1)}
                        >
                          下一步 <Glyph name="arrowRight" size={13} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rext-ctaCard">
                    <div>
                      <h4 className="rext-ctaTitle">安装完成后，立即同步账号</h4>
                      <p className="rext-ctaDesc">
                        返回工作台刷新页面，接入后即可复用浏览器登录态直接采集作品；当前阶段仅展示安装指引，检测与同步待接入。
                      </p>
                    </div>
                    <button type="button" className="rext-btn rext-btn--primary" disabled>
                      <Glyph name="refresh" size={14} /> 检测连接状态（待接入）
                    </button>
                  </div>
                </section>
              </div>
            </div>
          </div>
        ) : null}

        {/* ================= Tab 2: 爆款采集 ================= */}
        {tab === 'capture' ? (
          <div
            className="rext-panel rext-capture"
            role="tabpanel"
            id={`${uid}-panel-capture`}
            aria-labelledby={`${uid}-tab-capture`}
            data-rext-panel="capture"
          >
            {captureMode === 'keyword' ? (
              <div className="rext-captureCard">
                {/* Core keyword input + disabled primary action */}
                <div className="rext-searchRow">
                  <div className="rext-inputWrap">
                    <span className="rext-inputIcon" aria-hidden="true">
                      <Glyph name="search" size={17} />
                    </span>
                    <input
                      className="rext-input rext-input--lg"
                      type="search"
                      value={keyword}
                      maxLength={80}
                      placeholder="输入要抓取的关键词，如：AI副业 / 减脂食谱 / 穿搭公式 / 水煮肉片"
                      aria-label="采集关键词"
                      onChange={(event) => setKeyword(event.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className="rext-btn rext-btn--primary rext-btn--lg"
                    disabled
                    aria-describedby={captureDisabledId}
                  >
                    <Glyph name="sparkles" size={14} /> 开始抓取（待接入）
                  </button>
                </div>
                <p id={captureDisabledId} className="rext-inlineNote">
                  未连接浏览器扩展与采集服务：关键词只保留在本页输入框，不会发起搜索、抓取或生成示例结果。
                </p>

                {/* Target platform cards */}
                <div className="rext-platformBlock">
                  <div className="rext-fieldLabel">选择采集目标平台（仅本地预览）</div>
                  <div className="rext-platformGrid" role="group" aria-label="采集目标平台">
                    {PLATFORMS.map((item) => {
                      const selected = platform === item.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`rext-platformCard${selected ? ' is-selected' : ''}`}
                          style={{ '--rext-platform-color': item.accent } as CSSProperties}
                          aria-pressed={selected}
                          data-rext-platform={item.id}
                          onClick={() => selectPlatform(item.id)}
                        >
                          <span
                            className="rext-platformMark"
                            data-platform={item.id}
                            aria-hidden="true"
                          >
                            {item.mark}
                          </span>
                          <span className="rext-platformCopy">
                            <span className="rext-platformName">
                              {item.name}
                              <span className="rext-platformLogin">登录态待接入</span>
                            </span>
                            <span className="rext-platformTag">{item.tag}</span>
                          </span>
                          <span className="rext-platformCheck" aria-hidden="true">
                            {selected ? <Glyph name="checkCircle" size={16} /> : null}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Collapsible capture settings (main branch wb-capture-settings) */}
                <section
                  className="wb-capture-settings"
                  aria-label="采集条件"
                >
                  <button
                    type="button"
                    className="wb-capture-settings__head"
                    aria-expanded={settingsOpen}
                    aria-controls={settingsBodyId}
                    onClick={() => setSettingsOpen((open) => !open)}
                  >
                    <span className="wb-capture-settings__head-main">
                      <span className="wb-capture-settings__title">采集条件</span>
                      {!settingsOpen ? (
                        <span className="wb-capture-settings__summary">{settingsSummary}</span>
                      ) : null}
                    </span>
                    <span className="wb-capture-settings__chevron" aria-hidden="true">
                      <Glyph name="chevronDown" size={16} />
                    </span>
                  </button>

                  {settingsOpen ? (
                    <div className="wb-capture-settings__body" id={settingsBodyId}>
                      <div className="wb-capture-settings__grid">
                        <label className="wb-capture-settings-field wb-capture-settings-field--limit">
                          <span className="wb-capture-settings-label">条数</span>
                          <input
                            className="rext-input rext-input--sm"
                            type="number"
                            inputMode="numeric"
                            min={1}
                            max={50}
                            value={limitInput}
                            aria-label="采集条数（最多 50）"
                            onChange={(event) =>
                              setLimitInput(event.target.value.replace(/[^\d]/g, '').slice(0, 2))
                            }
                            onBlur={() => setLimitInput(String(clampLimit(limitInput)))}
                          />
                        </label>
                        <SelectField
                          label="策略"
                          value={strategy}
                          options={STRATEGY_OPTIONS}
                          onChange={setStrategy}
                        />
                        <SelectField
                          label="排序"
                          value={sortType}
                          options={sortOptions}
                          onChange={setSortType}
                        />
                        <SelectField
                          label="时间"
                          value={publishTime}
                          options={timeOptions}
                          onChange={setPublishTime}
                        />
                        <SelectField
                          label="点赞"
                          value={minLikes}
                          options={MIN_LIKES_OPTIONS}
                          onChange={setMinLikes}
                        />
                        <SelectField
                          label="评论"
                          value={minComments}
                          options={MIN_COMMENTS_OPTIONS}
                          onChange={setMinComments}
                        />
                        {platform === 'xiaohongshu' ? (
                          <>
                            <SelectField
                              label="笔记"
                              value={xhsNoteType}
                              options={XHS_NOTE_TYPE_OPTIONS}
                              onChange={setXhsNoteType}
                            />
                            <SelectField
                              label="范围"
                              value={xhsSearchRange}
                              options={XHS_SEARCH_RANGE_OPTIONS}
                              onChange={setXhsSearchRange}
                            />
                          </>
                        ) : null}
                        {platform === 'douyin' ? (
                          <>
                            <SelectField
                              label="内容形式"
                              value={douyinContentType}
                              options={DOUYIN_CONTENT_TYPE_OPTIONS}
                              onChange={setDouyinContentType}
                            />
                            <SelectField
                              label="视频时长"
                              value={douyinDuration}
                              options={DOUYIN_DURATION_OPTIONS}
                              onChange={setDouyinDuration}
                            />
                          </>
                        ) : null}
                        {platform === 'bilibili' ? (
                          <SelectField
                            label="视频时长"
                            value={bilibiliDuration}
                            options={BILIBILI_DURATION_OPTIONS}
                            onChange={setBilibiliDuration}
                          />
                        ) : null}
                      </div>
                      <p className="rext-settingsNote">
                        调整条件不会触发采集。
                      </p>
                    </div>
                  ) : null}
                </section>

                <div className="rext-tipRow">
                  <span>提示：抓取前需先在浏览器登录对应平台；当前阶段尚未接入登录态、采集策略与抓取能力。</span>
                </div>
              </div>
            ) : (
              <div className="rext-captureCard">
                <div className="rext-cardHeadRow">
                  <div>
                    <h3 className="rext-cardTitle">作品链接直接采集（单条 / 多行批量）</h3>
                    <p className="rext-cardSub">
                      支持粘贴抖音、小红书、B站作品链接，每行一条；当前阶段仅本地输入，不会解析或访问链接。
                    </p>
                  </div>
                  <span className="rext-pill">支持多行批量</span>
                </div>
                <textarea
                  className="rext-textarea"
                  rows={4}
                  value={urlInput}
                  maxLength={20000}
                  spellCheck={false}
                  placeholder={'请粘贴作品链接，支持多行批量输入，例如：\nv.douyin.com/…\nxiaohongshu.com/explore/…\nbilibili.com/video/BV…'}
                  aria-label="作品链接"
                  onChange={(event) => setUrlInput(event.target.value)}
                />
                <div className="rext-linksMeta">
                  <span>已输入 {linkCount} 条链接</span>
                  <span>链接只保留在本页输入框，不会发送到网络</span>
                </div>
                <div className="rext-formActions">
                  <button
                    type="button"
                    className="rext-btn rext-btn--outline rext-btn--sm"
                    disabled={!urlInput}
                    onClick={() => setUrlInput('')}
                  >
                    清空输入
                  </button>
                  <button
                    type="button"
                    className="rext-btn rext-btn--primary"
                    disabled
                    aria-describedby={`${uid}-links-note`}
                  >
                    <Glyph name="sparkles" size={14} /> 开始采集（待接入）
                  </button>
                </div>
                <p id={`${uid}-links-note`} className="rext-inlineNote">
                  未连接浏览器扩展与采集服务：不会读取链接、不会产生采集任务、进度或素材回执。
                </p>
              </div>
            )}

            {/* Honest results placeholder (no fabricated captured items) */}
            <div className="rext-resultEmpty" data-rext-capture-result="empty">
              <span className="rext-emptyIcon" aria-hidden="true">
                <Glyph name="folder" size={26} />
              </span>
              <div>
                <strong>尚无采集结果</strong>
                <p>
                  当前阶段未连接扩展与采集服务，本页不会生成示例作品、下载链接或采集回执。已有素材引用来自宿主上下文，可在素材库查看。
                </p>
              </div>
              <button
                type="button"
                className="rext-btn rext-btn--outline rext-btn--sm"
                onClick={() => setTab('materials')}
              >
                查看素材库{entries.length ? `（${entries.length}）` : ''}
              </button>
            </div>

            <section className="rext-accountsCard" aria-labelledby={`${uid}-accounts-title`}>
              <div className="rext-cardHeadRow">
                <h3 className="rext-cardTitle" id={`${uid}-accounts-title`}>
                  平台账号登录态
                </h3>
                <span className="rext-pill">仅展示 · 待接入</span>
              </div>
              <ul className="rext-accountList">
                {PLATFORMS.map((item) => (
                  <li key={item.id} className="rext-accountRow">
                    <span
                      className="rext-platformMark rext-platformMark--sm"
                      data-platform={item.id}
                      aria-hidden="true"
                    >
                      {item.mark}
                    </span>
                    <span className="rext-accountName">{item.name}</span>
                    <span className="rext-accountState">未接入登录态检测</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}

        {/* ================= Tab 3: 素材库 ================= */}
        {tab === 'materials' ? (
          <div
            className="rext-panel rext-materials"
            role="tabpanel"
            id={`${uid}-panel-materials`}
            aria-labelledby={`${uid}-tab-materials`}
            data-rext-panel="materials"
          >
            <section className="rext-captureCard" aria-labelledby={`${uid}-organize-title`}>
              <div className="rext-cardHeadRow">
                <div>
                  <h3 className="rext-cardTitle" id={`${uid}-organize-title`}>
                    AI 素材整理（仅文本）
                  </h3>
                  <p className="rext-cardSub">
                    仅把显式勾选的素材引用整理成可编辑文字；不采集平台内容、不上传素材、不发布任何作品。
                  </p>
                </div>
                <span className="rext-pill">仅文本 · 可手动编辑</span>
              </div>
              <textarea
                className="rext-textarea"
                rows={4}
                value={organizedText}
                maxLength={20000}
                placeholder="勾选素材后点击「AI 整理素材（仅文本）」，AI 只返回文字整理结果；也可以在这里手写整理笔记。"
                aria-label="AI 素材整理文本"
                data-rext-organized-text=""
                onChange={(event) => setOrganizedText(event.target.value)}
              />
              <p className="rext-inlineNote">
                这里的文字只保存在当前空间的草稿与历史版本中，不会触发抓取、上传或发布。
              </p>
            </section>
            {activeEntry ? (
              /* Main-branch detail stage: rail + preview stage */
              <div className="wb-material-detail-wrap" data-rext-material-detail={activeEntry.key}>
                <div className="wb-material-detail-toolbar">
                  <button
                    type="button"
                    className="rext-btn rext-btn--ghost rext-btn--sm"
                    onClick={() => setActiveKey(null)}
                  >
                    <Glyph name="arrowLeft" size={16} /> 返回素材库
                  </button>
                  <div className="wb-material-detail-toolbar-actions">
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      disabled
                      title="宿主未提供原文地址，原帖读取待接入"
                    >
                      <Glyph name="external" size={14} /> 打开原文（待接入）
                    </button>
                    <button
                      type="button"
                      className={`rext-btn rext-btn--sm ${activeSelected ? 'rext-btn--outline' : 'rext-btn--soft'}`}
                      aria-pressed={activeSelected}
                      onClick={() => toggleSelected(activeEntry.key, !activeSelected)}
                    >
                      {activeSelected ? (
                        <>
                          <Glyph name="check" size={13} /> 取消选择
                        </>
                      ) : (
                        '选择此素材'
                      )}
                    </button>
                    <button
                      type="button"
                      className="rext-btn rext-btn--ghost rext-btn--sm rext-btn--danger"
                      disabled
                      title="删除与素材写入待接入"
                    >
                      <Glyph name="trash" size={14} /> 删除（待接入）
                    </button>
                  </div>
                </div>

                <div className="wb-material-detail-layout">
                  <aside className="wb-material-rail" aria-label="素材引用列表">
                    <div className="wb-material-rail-head">
                      <span>素材列表</span>
                      <strong>{entries.length}</strong>
                    </div>
                    <ul className="wb-material-rail-list">
                      {entries.map((entry, index) => {
                        const isActive = entry.key === activeEntry.key
                        return (
                          <li key={entry.key}>
                            <button
                              type="button"
                              className={`wb-material-rail-item${isActive ? ' is-active' : ''}`}
                              aria-current={isActive ? 'true' : undefined}
                              onClick={() => setActiveKey(entry.key)}
                            >
                              <span
                                className={`wb-material-rail-thumb ${gradientClass(index)}`}
                                aria-hidden="true"
                              >
                                {initialOf(entry.label)}
                              </span>
                              <span className="wb-material-rail-copy">
                                <strong>{entry.label}</strong>
                                <p>{entry.version ? `版本 ${entry.version}` : '版本未标注'}</p>
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </aside>

                  <div className="wb-material-stage">
                    <header className="wb-material-stage-head">
                      <h2 className="wb-material-stage-title">{activeEntry.label}</h2>
                      <p className="wb-material-stage-meta">
                        素材引用 · ID：{activeEntry.id}
                        {activeEntry.version ? ` · 版本：${activeEntry.version}` : ' · 版本未标注'}
                      </p>
                      <div className="wb-material-stage-chips">
                        <span className="wb-material-chip">来源：当前空间宿主上下文</span>
                        <span className="wb-material-chip">仅引用元数据</span>
                        {activeSelected ? (
                          <span className="wb-material-chip rext-chip--accent">已勾选</span>
                        ) : null}
                      </div>
                    </header>

                    <div
                      className={`rext-previewFrame ${gradientClass(activeEntryIndex)}`}
                      role="img"
                      aria-label={`素材引用预览占位：${activeEntry.label}`}
                    >
                      <span className="rext-previewTag">素材预览 · 占位</span>
                      <strong className="rext-previewTitle">{activeEntry.label}</strong>
                      <span className="rext-previewMeta">
                        ID：{activeEntry.id}
                        {activeEntry.version ? ` · v${activeEntry.version}` : ''}
                      </span>
                    </div>
                    <p className="rext-inlineNote">
                      宿主仅提供素材引用（ID、版本、说明），未提供媒体文件；本页不读取本地文件，也不访问原帖或生成缩略图。
                    </p>

                    <div className="wb-material-attach-block">
                      <span className="wb-material-attach-label">附件</span>
                      <div className="wb-material-attach-strip">
                        <span className="wb-material-attach-empty">
                          未提供媒体附件（图片 / 视频预览待接入）
                        </span>
                      </div>
                    </div>

                    <div className="wb-material-stage-body">
                      <h3 className="rext-stageSubTitle">说明</h3>
                      <p className="wb-material-stage-content">
                        {activeEntry.hint || '该素材引用未附带说明。'}
                      </p>
                    </div>

                    <div className="rext-detailActions">
                      <button
                        type="button"
                        className="rext-btn rext-btn--primary rext-btn--sm"
                        data-rext-primary=""
                        data-rext-run-state={runState}
                        disabled={!studioReady || runState === 'running' || selectedEntries.length === 0}
                        onClick={() => void handleOrganize()}
                        title={
                          !studioReady
                            ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
                            : selectedEntries.length === 0
                              ? '请先勾选至少一条素材引用'
                              : '直接执行官方 AI 文本整理；不采集、不上传、不发布'
                        }
                      >
                        {runState === 'running' ? '正在整理文本…' : 'AI 整理素材（仅文本）'}
                      </button>
                      {runState === 'running' ? (
                        <button
                          type="button"
                          className="rext-btn rext-btn--ghost rext-btn--sm"
                          onClick={() => abortRef.current?.abort()}
                        >
                          取消执行
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="rext-btn rext-btn--outline rext-btn--sm"
                        data-rext-handoff=""
                        disabled={selectedEntries.length === 0 || handoffState === 'sending' || runState === 'running'}
                        onClick={() => void runHandoff()}
                        title="仅把显式勾选的素材引用带到官方 AI 对话，不自动发送"
                      >
                        {handoffState === 'sending'
                          ? '正在交接…'
                          : `仅带到 AI 对话${selectedEntries.length ? `（${selectedEntries.length}）` : ''}`}
                      </button>
                    </div>
                    {runStatusNote()}
                    {handoffMessage ? (
                      <p
                        className={`rext-handoffNote is-${handoffState}`}
                        role="status"
                        aria-live="polite"
                      >
                        {handoffMessage}
                      </p>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <p className="rext-memoryNote" id={materialsNoteId}>
                  <Glyph name="alert" size={13} />
                  <span>
                    选择素材不会自动上传或发送。
                  </span>
                </p>

                {/* Single-line main style library toolbar */}
                <div className="rext-libraryToolbar">
                  <div className="rext-toolbarLeft">
                    <div className="rext-segment no996-seg" role="group" aria-label="素材库视图">
                      <button
                        type="button"
                        className={viewMode === 'grid' ? 'is-active' : ''}
                        aria-pressed={viewMode === 'grid'}
                        onClick={() => setViewMode('grid')}
                      >
                        <Glyph name="grid" size={12} /> 网格
                      </button>
                      <button
                        type="button"
                        className={viewMode === 'list' ? 'is-active' : ''}
                        aria-pressed={viewMode === 'list'}
                        onClick={() => setViewMode('list')}
                      >
                        <Glyph name="list" size={12} /> 列表
                      </button>
                    </div>
                    <button
                      type="button"
                      className={`rext-filterToggle${onlySelected ? ' is-active' : ''}`}
                      aria-pressed={onlySelected}
                      onClick={() => setOnlySelected((value) => !value)}
                    >
                      <Glyph name="checkCircle" size={13} /> 仅看已选
                      {selectedEntries.length ? `（${selectedEntries.length}）` : ''}
                    </button>
                  </div>
                  <div className="rext-toolbarRight">
                    <div className="rext-searchWrap">
                      <span className="rext-searchIcon" aria-hidden="true">
                        <Glyph name="search" size={13} />
                      </span>
                      <input
                        className="rext-input rext-input--sm rext-searchInput"
                        type="search"
                        value={query}
                        maxLength={100}
                        placeholder="搜索素材名称、ID、版本或说明…"
                        aria-label="搜索素材引用"
                        data-rext-material-search=""
                        onChange={(event) => setQuery(event.target.value)}
                      />
                      {query ? (
                        <button
                          type="button"
                          className="rext-searchClear"
                          aria-label="清空搜索"
                          onClick={() => setQuery('')}
                        >
                          ×
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>

                <div className="rext-libraryMetaRow">
                  <span data-rext-materials-count="">
                    显示 {visibleEntries.length} / {entries.length} 条 · 已选 {selectedEntries.length} 条
                  </span>
                  <div className="rext-libraryMetaActions">
                    {selectedEntries.length > 0 ? (
                      <button type="button" className="rext-linkBtn" onClick={clearSelection}>
                        清空已选
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rext-btn rext-btn--primary rext-btn--sm"
                      data-rext-primary=""
                      data-rext-run-state={runState}
                      disabled={!studioReady || runState === 'running' || selectedEntries.length === 0}
                      onClick={() => void handleOrganize()}
                      title={
                        !studioReady
                          ? context?.execution?.status().reason || '当前宿主未提供 AI 执行入口'
                          : selectedEntries.length === 0
                            ? '请先勾选至少一条素材引用'
                            : '直接执行官方 AI 文本整理；不采集、不上传、不发布'
                      }
                    >
                      {runState === 'running' ? '正在整理文本…' : 'AI 整理素材（仅文本）'}
                    </button>
                    {runState === 'running' ? (
                      <button
                        type="button"
                        className="rext-btn rext-btn--ghost rext-btn--sm"
                        onClick={() => abortRef.current?.abort()}
                      >
                        取消执行
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      data-rext-handoff=""
                      disabled={selectedEntries.length === 0 || handoffState === 'sending' || runState === 'running'}
                      onClick={() => void runHandoff()}
                      title="仅把显式勾选的素材引用带到官方 AI 对话，不自动发送"
                    >
                      {handoffState === 'sending'
                        ? '正在交接…'
                        : `仅带到 AI 对话${selectedEntries.length ? `（${selectedEntries.length}）` : ''}`}
                    </button>
                  </div>
                </div>

                {runStatusNote()}
                {handoffMessage ? (
                  <p
                    className={`rext-handoffNote is-${handoffState}`}
                    role="status"
                    aria-live="polite"
                  >
                    {handoffMessage}
                  </p>
                ) : null}

                {materials.invalidCount > 0 || materials.duplicateCount > 0 ? (
                  <p className="rext-inlineNote" data-rext-materials-sanitized="">
                    已忽略 {materials.invalidCount} 条无效引用、合并 {materials.duplicateCount}{' '}
                    条重复引用（同一 ID 与版本只显示一次）；未伪造缺失素材。
                  </p>
                ) : null}

                {entries.length === 0 ? (
                  <div className="rext-emptyCard" data-rext-materials-empty="no-materials">
                    <span className="rext-emptyIcon" aria-hidden="true">
                      <Glyph name="folder" size={32} />
                    </span>
                    <strong>暂无可用素材引用</strong>
                    <p>
                      {materials.invalidCount > 0
                        ? `宿主提供的素材引用中未解析出有效条目（已忽略 ${materials.invalidCount} 条无效引用）。`
                        : '当前空间未向本页提供素材引用。采集、导入与素材预览将在第二阶段接入，本页不会伪造素材库或示例素材。'}
                    </p>
                    <button
                      type="button"
                      className="rext-btn rext-btn--outline rext-btn--sm"
                      onClick={() => setTab('capture')}
                    >
                      查看爆款采集（待接入）
                    </button>
                  </div>
                ) : visibleEntries.length === 0 ? (
                  <div className="rext-emptyCard" data-rext-materials-empty="no-match">
                    <strong>
                      {onlySelected ? '没有可显示的已选素材' : '暂无匹配的素材引用'}
                    </strong>
                    <p>
                      {onlySelected && selectedEntries.length === 0
                        ? `还没有勾选任何素材；关闭「仅看已选」或清空搜索即可查看全部 ${entries.length} 条引用。已选素材不会因此改变。`
                        : `当前筛选没有匹配项${query.trim() ? `（搜索词「${query.trim()}」）` : ''}；已选素材与搜索词不会被自动修改。`}
                    </p>
                    <div className="rext-emptyActions">
                      {onlySelected ? (
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          onClick={() => setOnlySelected(false)}
                        >
                          显示全部素材
                        </button>
                      ) : null}
                      {query.trim() ? (
                        <button
                          type="button"
                          className="rext-btn rext-btn--outline rext-btn--sm"
                          onClick={() => setQuery('')}
                        >
                          清空搜索
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : viewMode === 'grid' ? (
                  <ul
                    className="rext-materialGrid"
                    data-rext-materials-list="grid"
                    aria-label="素材引用网格"
                  >
                    {visibleEntries.map((entry) => {
                      const originalIndex = entries.indexOf(entry)
                      const checked = selectedKeys.has(entry.key)
                      return (
                        <li
                          key={entry.key}
                          className="rext-materialItem"
                          data-rext-material-key={entry.key}
                        >
                          <div className="rext-materialCard">
                            <div
                              className={`rext-materialCover ${gradientClass(originalIndex)}${checked ? ' is-selected' : ''}`}
                            >
                              <label className="rext-cardCheck" title={checked ? '取消选择' : '选择素材'}>
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  data-rext-material-check={entry.key}
                                  aria-label={`选择素材：${entry.label}`}
                                  onChange={(event) => toggleSelected(entry.key, event.target.checked)}
                                />
                                <span className="rext-checkVisual" aria-hidden="true">
                                  {checked ? <Glyph name="check" size={12} /> : null}
                                </span>
                              </label>
                              <span className="rext-coverBadge">
                                {entry.version ? `v${entry.version}` : '素材引用'}
                              </span>
                              <button
                                type="button"
                                className="rext-coverBtn"
                                aria-label={`打开素材详情：${entry.label}`}
                                onClick={() => openDetail(entry.key)}
                              >
                                <span className="rext-coverTitle">{entry.label}</span>
                                <span className="rext-coverFoot">
                                  <span>ID：{entry.id}</span>
                                  <span>查看详情 →</span>
                                </span>
                              </button>
                            </div>
                            <div className="rext-materialInfo">
                              <h3 className="rext-materialTitle">
                                <button
                                  type="button"
                                  className="rext-materialTitleBtn"
                                  onClick={() => openDetail(entry.key)}
                                >
                                  {entry.label}
                                </button>
                              </h3>
                              <p className="rext-materialMeta">
                                素材引用 · ID：{entry.id}
                                {entry.version ? ` · v${entry.version}` : ''}
                              </p>
                              {entry.hint ? (
                                <p className="rext-materialHint">{entry.hint}</p>
                              ) : null}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <ul
                    className="rext-materialList"
                    data-rext-materials-list="list"
                    aria-label="素材引用列表"
                  >
                    {visibleEntries.map((entry) => {
                      const originalIndex = entries.indexOf(entry)
                      const checked = selectedKeys.has(entry.key)
                      return (
                        <li
                          key={entry.key}
                          className={`rext-materialRow${checked ? ' is-selected' : ''}`}
                          data-rext-material-key={entry.key}
                        >
                          <label className="rext-rowCheck" title={checked ? '取消选择' : '选择素材'}>
                            <input
                              type="checkbox"
                              checked={checked}
                              data-rext-material-check={entry.key}
                              aria-label={`选择素材：${entry.label}`}
                              onChange={(event) => toggleSelected(entry.key, event.target.checked)}
                            />
                          </label>
                          <span
                            className={`rext-rowThumb ${gradientClass(originalIndex)}`}
                            aria-hidden="true"
                          >
                            {initialOf(entry.label)}
                          </span>
                          <div className="rext-rowCopy">
                            <button
                              type="button"
                              className="rext-rowTitle"
                              onClick={() => openDetail(entry.key)}
                            >
                              {entry.label}
                            </button>
                            <div className="rext-tagRow">
                              <span className="rext-tag">ID：{entry.id}</span>
                              <span className="rext-tag">版本：{entry.version || '未标注'}</span>
                              {entry.hint ? (
                                <span className="rext-rowHint">{entry.hint}</span>
                              ) : null}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="rext-btn rext-btn--outline rext-btn--sm rext-rowOpen"
                            onClick={() => openDetail(entry.key)}
                          >
                            查看详情
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )}
          </div>
        ) : null}
      </div>
        </>
        )}
      </RestoredBody>
    </RestoredRoot>
  )
}
