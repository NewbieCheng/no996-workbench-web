/**
 * 采集与素材的静态配置、平台筛选选项与草稿纯逻辑。
 *
 * 本模块不引入 React、DOM 或宿主上下文；页面只负责交互与持久化。
 * 新增平台或筛选选项时只改这里与对应测试，未知持久化值按原策略回退。
 */

export type ExtensionTab = 'install' | 'capture' | 'materials'
export type CaptureMode = 'keyword' | 'links'
export type MaterialViewMode = 'grid' | 'list'
export type HandoffState = 'idle' | 'sending' | 'done' | 'error'
export type ExtensionRunState = 'idle' | 'running' | 'pending' | 'cancelled' | 'error' | 'done'

export const TAB_ORDER: readonly ExtensionTab[] = ['install', 'capture', 'materials']

export type PlatformId = 'xiaohongshu' | 'douyin' | 'bilibili'

export interface PlatformDef {
  readonly id: PlatformId
  readonly name: string
  readonly mark: string
  readonly tag: string
  readonly accent: string
}

export const PLATFORMS: readonly PlatformDef[] = [
  { id: 'xiaohongshu', name: '小红书', mark: '红', tag: '图文与生活笔记', accent: '#ff2442' },
  { id: 'douyin', name: '抖音', mark: '抖', tag: '短视频与热榜', accent: 'var(--foreground)' },
  { id: 'bilibili', name: 'B站', mark: 'B', tag: '中长视频与弹幕', accent: '#00aeec' },
]

export interface SelectOption {
  readonly value: string
  readonly label: string
}

export const STRATEGY_OPTIONS: readonly SelectOption[] = [
  { value: 'auto', label: '智能混合' },
  { value: 'api', label: 'API 极速采集（推荐）' },
  { value: 'rpa', label: 'RPA 真实页面采集' },
]

export const XHS_SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'most_liked', label: '最多点赞' },
  { value: 'general', label: '综合排序' },
  { value: 'latest', label: '最新发布' },
]

export const DOUYIN_SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'most-liked', label: '最多点赞' },
  { value: 'latest', label: '最新发布' },
  { value: 'comprehensive', label: '综合排序' },
]

export const BILIBILI_SORT_OPTIONS: readonly SelectOption[] = [
  { value: 'click', label: '最多播放' },
  { value: 'pubdate', label: '最新发布' },
  { value: 'stow', label: '最多收藏' },
  { value: 'dm', label: '最多弹幕' },
  { value: '', label: '综合排序' },
]

export const STANDARD_TIME_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时间' },
  { value: 'one-day', label: '一天内' },
  { value: 'one-week', label: '一周内' },
  { value: 'half-year', label: '半年内' },
]

export const BILIBILI_TIME_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时间' },
  { value: 'one-day', label: '一天内' },
  { value: 'one-week', label: '一周内' },
  { value: 'one-month', label: '一月内' },
]

export const MIN_LIKES_OPTIONS: readonly SelectOption[] = [
  { value: 'any', label: '不限点赞' },
  { value: '100', label: '至少 100 赞' },
  { value: '500', label: '至少 500 赞' },
  { value: '1000', label: '至少 1000 赞' },
  { value: '5000', label: '至少 5000 赞' },
  { value: '10000', label: '至少 10000 赞' },
]

export const MIN_COMMENTS_OPTIONS: readonly SelectOption[] = [
  { value: 'any', label: '不限评论' },
  { value: '10', label: '至少 10 条评论' },
  { value: '50', label: '至少 50 条评论' },
  { value: '100', label: '至少 100 条评论' },
  { value: '500', label: '至少 500 条评论' },
]

export const XHS_NOTE_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限笔记形式' },
  { value: 'video', label: '仅视频笔记' },
  { value: 'image-text', label: '仅图文笔记' },
]

export const XHS_SEARCH_RANGE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限搜索范围' },
  { value: 'recently-viewed', label: '已看过' },
  { value: 'not-viewed', label: '未看过' },
  { value: 'following', label: '已关注' },
]

export const DOUYIN_CONTENT_TYPE_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限内容形式' },
  { value: 'video', label: '视频' },
  { value: 'image-text', label: '图文' },
]

export const DOUYIN_DURATION_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时长' },
  { value: 'under-one-minute', label: '1分钟以下' },
  { value: 'one-to-five-minutes', label: '1–5分钟' },
  { value: 'over-five-minutes', label: '5分钟以上' },
]

export const BILIBILI_DURATION_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '全部时长' },
  { value: '1', label: '10 分钟以下' },
  { value: '2', label: '10–30 分钟' },
  { value: '3', label: '30–60 分钟' },
  { value: '4', label: '60 分钟以上' },
]

/** Per-platform filter fields rendered after the shared 条数/策略/排序/时间/点赞/评论 controls. */
export type PlatformFilterFieldId =
  | 'xhsNoteType'
  | 'xhsSearchRange'
  | 'douyinContentType'
  | 'douyinDuration'
  | 'bilibiliDuration'

export interface PlatformFilterField {
  readonly id: PlatformFilterFieldId
  readonly label: string
  readonly options: readonly SelectOption[]
}

export const PLATFORM_FILTER_FIELDS: Readonly<Record<PlatformId, readonly PlatformFilterField[]>> = {
  xiaohongshu: [
    { id: 'xhsNoteType', label: '笔记', options: XHS_NOTE_TYPE_OPTIONS },
    { id: 'xhsSearchRange', label: '范围', options: XHS_SEARCH_RANGE_OPTIONS },
  ],
  douyin: [
    { id: 'douyinContentType', label: '内容形式', options: DOUYIN_CONTENT_TYPE_OPTIONS },
    { id: 'douyinDuration', label: '视频时长', options: DOUYIN_DURATION_OPTIONS },
  ],
  bilibili: [{ id: 'bilibiliDuration', label: '视频时长', options: BILIBILI_DURATION_OPTIONS }],
}

export function platformFilterFieldsFor(platform: PlatformId): readonly PlatformFilterField[] {
  return PLATFORM_FILTER_FIELDS[platform] ?? PLATFORM_FILTER_FIELDS.xiaohongshu
}

export function sortOptionsFor(platform: PlatformId): readonly SelectOption[] {
  if (platform === 'xiaohongshu') return XHS_SORT_OPTIONS
  if (platform === 'douyin') return DOUYIN_SORT_OPTIONS
  return BILIBILI_SORT_OPTIONS
}

export function timeOptionsFor(platform: PlatformId): readonly SelectOption[] {
  return platform === 'bilibili' ? BILIBILI_TIME_OPTIONS : STANDARD_TIME_OPTIONS
}

export function defaultSortFor(platform: PlatformId): string {
  if (platform === 'xiaohongshu') return 'most_liked'
  if (platform === 'douyin') return 'most-liked'
  return 'click'
}

export function platformNameOf(platform: PlatformId): string {
  return PLATFORMS.find((item) => item.id === platform)?.name ?? platform
}

export function labelOf(options: readonly SelectOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? '默认'
}

export function clampLimit(raw: string): number {
  const parsed = Number.parseInt(raw, 10)
  if (!Number.isFinite(parsed)) return 5
  return Math.min(50, Math.max(1, parsed))
}

/** 平台切换时只保留新平台有效的排序与时间条件，其余共享条件不动。 */
export interface PlatformSwitchPatch {
  readonly platform: PlatformId
  readonly sortType: string
  readonly publishTime: string
}

export function switchPlatformPatch(next: PlatformId): PlatformSwitchPatch {
  return { platform: next, sortType: defaultSortFor(next), publishTime: 'all' }
}

/** Arrow/Home/End keyboard navigation across the page tabs; null means "not a tab key". */
export function nextTabFor(tab: ExtensionTab, key: string): ExtensionTab | null {
  const current = TAB_ORDER.indexOf(tab)
  if (key === 'ArrowRight') return TAB_ORDER[(current + 1) % TAB_ORDER.length]
  if (key === 'ArrowLeft') return TAB_ORDER[(current - 1 + TAB_ORDER.length) % TAB_ORDER.length]
  if (key === 'Home') return TAB_ORDER[0]
  if (key === 'End') return TAB_ORDER[TAB_ORDER.length - 1]
  return null
}

export const TUTORIAL_STEPS = [
  { id: 'open', num: '01', navTitle: '进入扩展程序页', title: '进入扩展程序页', hint: '打开扩展管理', badge: '', badgeTone: '', body: '点击浏览器右上角扩展拼图图标，找到【管理扩展】；或在浏览器地址栏输入' },
  { id: 'devmode', num: '02', navTitle: '打开开发者模式', title: '打开开发者模式', hint: '开启开发模式', badge: '开发者模式', badgeTone: 'blue', body: '在扩展程序页面右上角开启【开发者模式】开关，页面上会出现安装本地插件需要用到的操作按钮。' },
  { id: 'drag', num: '03', navTitle: '拖拽安装插件', title: '拖拽安装插件（或解压加载）', hint: 'ZIP 拖拽 / 解压加载', badge: '支持拖拽 ZIP', badgeTone: 'indigo', body: '将下载好的压缩包直接拖拽至扩展程序页面中央区域，松开鼠标即可自动完成安装。' },
  { id: 'sync', num: '04', navTitle: '连接并同步账号', title: '连接并同步账号', hint: '返回工作台检测', badge: '待接入', badgeTone: 'amber', body: '安装完成后返回工作台刷新页面，工作台会尝试探测扩展连接并读取平台登录态。本阶段尚未接入扩展通信、版本校验与账号同步，本页不会发起任何探测。' },
] as const

export type TutorialStepId = (typeof TUTORIAL_STEPS)[number]['id']

/** 教程翻页只改安装教程的本地步骤，不触碰采集条件或结果。 */
export function tutorialStepAt(step: TutorialStepId, offset: number): TutorialStepId {
  const current = TUTORIAL_STEPS.findIndex((item) => item.id === step)
  const base = current >= 0 ? current : 0
  const nextIndex = Math.min(TUTORIAL_STEPS.length - 1, Math.max(0, base + offset))
  return TUTORIAL_STEPS[nextIndex].id
}

export interface ExtensionDraft {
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

export function pickOption(options: readonly SelectOption[], value: string, fallback: string): string {
  return options.some((option) => option.value === value) ? value : fallback
}

export function normalizeExtensionDraft(raw: unknown, validMaterialKeys: ReadonlySet<string>): ExtensionDraft {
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

export function extensionTitleOf(data: ExtensionDraft): string {
  const keyword = data.keyword.trim()
  if (keyword) return `采集与素材 · ${keyword.slice(0, 30)}`
  if (data.selectedKeys.length > 0) return `素材整理 · ${data.selectedKeys.length} 条引用`
  return '采集与素材草稿'
}

export function extensionSummaryOf(data: ExtensionDraft): string {
  const tabLabel = data.tab === 'capture' ? '爆款采集' : data.tab === 'materials' ? '素材库' : '安装与状态'
  return `${tabLabel} · 已选 ${data.selectedKeys.length} 条素材引用`
}
