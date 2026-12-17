import {
  BILIBILI_DURATION_OPTIONS,
  BILIBILI_PUBLISH_TIME_OPTIONS,
  BILIBILI_SORT_OPTIONS,
  CAPTURE_CONTENT_BANK,
  CAPTURE_LIMIT_OPTIONS,
  CAPTURE_MODE_LABELS,
  DEFAULT_CAPTURE_SETTINGS,
  DOUYIN_CONTENT_TYPE_OPTIONS,
  DOUYIN_DURATION_OPTIONS,
  DOUYIN_SORT_OPTIONS,
  EXT_DEMO_DATE_KEY,
  EXT_DEMO_DATE_LABEL,
  EXT_DEMO_NOW_LABEL,
  EXT_IMPORT_BATCH_ID,
  EXT_IMPORT_BATCH_TITLE,
  MIN_COMMENTS_OPTIONS,
  MIN_LIKES_OPTIONS,
  PLATFORM_META,
  STANDARD_PUBLISH_TIME_OPTIONS,
  STRATEGY_OPTIONS,
  XHS_NOTE_TYPE_OPTIONS,
  XHS_SEARCH_RANGE_OPTIONS,
  XHS_SORT_OPTIONS,
  createInitialAccounts,
  createInitialCaptureHistory,
  createInitialMaterials,
  createInitialPluginCandidates,
  createSampleMedia,
  platformLabelOf,
} from './fixtures.ts'
import type {
  CaptureHistoryItem,
  CaptureMode,
  CapturePlatformId,
  CaptureSettings,
  DateGroup,
  ExtensionAction,
  ExtensionReferenceState,
  MaterialImportComputation,
  MaterialMediaTab,
  MaterialViewMode,
  PluginMaterialCandidate,
  SavedMaterial,
  SelectOption,
  UniqueTaskGroup,
} from './types.ts'

/** U13 采集与素材 UI 参考 · 纯状态与纯函数（无 React / DOM / 时间 / 随机 / 网络 / 存储）。 */

export function optionLabel(options: readonly SelectOption[], value: string): string {
  return options.find((option) => option.value === value)?.label ?? value
}

export function sortOptionsFor(platform: CapturePlatformId): readonly SelectOption[] {
  if (platform === 'douyin') return DOUYIN_SORT_OPTIONS
  if (platform === 'bilibili') return BILIBILI_SORT_OPTIONS
  return XHS_SORT_OPTIONS
}

export function publishTimeOptionsFor(platform: CapturePlatformId): readonly SelectOption[] {
  return platform === 'bilibili' ? BILIBILI_PUBLISH_TIME_OPTIONS : STANDARD_PUBLISH_TIME_OPTIONS
}

export function defaultSortFor(platform: CapturePlatformId): string {
  return sortOptionsFor(platform)[0]!.value
}

export function clampCaptureLimit(limit: number): number {
  if (!Number.isFinite(limit)) return 5
  return Math.min(10, Math.max(1, Math.round(limit)))
}

export function captureSettingsSummary(settings: CaptureSettings, platform: CapturePlatformId): string {
  const limitLabel = `${clampCaptureLimit(settings.limit)} 篇`
  return [
    limitLabel,
    optionLabel(STRATEGY_OPTIONS, settings.strategy),
    optionLabel(sortOptionsFor(platform), settings.sortType),
    optionLabel(publishTimeOptionsFor(platform), settings.publishTime),
  ].join(' · ')
}

export function platformBadgeClass(platformId: string): string {
  if (platformId === 'xiaohongshu') return 'extref-platform-badge--xhs'
  if (platformId === 'douyin') return 'extref-platform-badge--dy'
  if (platformId === 'bilibili') return 'extref-platform-badge--bili'
  return 'extref-platform-badge--wx'
}

export function createInitialExtensionState(): ExtensionReferenceState {
  return {
    tab: 'install',
    connection: 'connected',
    showTutorial: false,
    accounts: createInitialAccounts(),
    materials: createInitialMaterials(),
    pluginCandidates: createInitialPluginCandidates(),
    captureMode: 'keyword',
    capturePlatform: 'xiaohongshu',
    keyword: '',
    urlInput: '',
    settings: { ...DEFAULT_CAPTURE_SETTINGS },
    settingsOpen: false,
    error: '',
    lastBatchResult: null,
    captureHistory: createInitialCaptureHistory(),
    nextBatchSeq: 1,
    materialView: 'task',
    materialPlatform: 'all',
    materialSearch: '',
    collapsedGroups: [],
    selectedMaterialIds: [],
    detailId: null,
    focusedBatchId: undefined,
    persistImages: false,
  }
}

/* -------------------------------------------------------------------------- */
/* 素材查询 / 分组 / 导入                                                       */
/* -------------------------------------------------------------------------- */

export function isVideoMaterial(material: SavedMaterial): boolean {
  return material.media.videos.length > 0
}

export function mediaCountLabel(material: SavedMaterial): string {
  if (isVideoMaterial(material)) return '视频'
  const imageCount = material.media.images.length
  if (imageCount > 0) return `${imageCount} 图`
  if (material.media.covers.length > 0) return '封面'
  return '无媒体'
}

export function defaultMediaTab(material: SavedMaterial): MaterialMediaTab {
  if (material.media.images.length > 0) return 'image'
  if (material.media.videos.length > 0) return 'video'
  return 'cover'
}

export function defaultMediaIndex(material: SavedMaterial, tab: MaterialMediaTab): number {
  if (tab === 'image') return 0
  if (tab === 'video') return 0
  return material.media.covers.length > 0 || material.media.images.length === 0 ? 0 : 0
}

export function filterMaterials(
  materials: readonly SavedMaterial[],
  platform: 'all' | string,
  query: string,
): SavedMaterial[] {
  const keyword = query.trim().toLowerCase()
  return materials.filter((material) => {
    if (platform !== 'all' && material.platformId !== platform) return false
    if (!keyword) return true
    const haystack = [
      material.title,
      material.body,
      material.author,
      ...material.tags,
      platformLabelOf(material.platformId),
      material.captureKeyword ?? '',
      material.batchTitle,
    ]
      .join('\n')
      .toLowerCase()
    return haystack.includes(keyword)
  })
}

export function groupMaterialsByTask(materials: readonly SavedMaterial[]): UniqueTaskGroup[] {
  const groups: UniqueTaskGroup[] = []
  const index = new Map<string, UniqueTaskGroup>()
  for (const material of materials) {
    let group = index.get(material.batchId)
    if (!group) {
      group = {
        batchId: material.batchId,
        batchTitle: material.batchTitle,
        captureType: material.captureType,
        captureKeyword: material.captureKeyword,
        batchTimeLabel: material.batchTimeLabel,
        items: [],
      }
      index.set(material.batchId, group)
      groups.push(group)
    }
    group.items.push(material)
  }
  return groups
}

export function groupMaterialsByDate(materials: readonly SavedMaterial[]): DateGroup[] {
  const groups: DateGroup[] = []
  const index = new Map<string, DateGroup>()
  for (const material of materials) {
    let group = index.get(material.dateKey)
    if (!group) {
      group = { dateKey: material.dateKey, dateLabel: material.dateLabel, items: [] }
      index.set(material.dateKey, group)
      groups.push(group)
    }
    group.items.push(material)
  }
  return groups
}

export function getMaterialById(materials: readonly SavedMaterial[], id: string): SavedMaterial | undefined {
  return materials.find((material) => material.id === id)
}

export function historyMaterials(
  materials: readonly SavedMaterial[],
  item: CaptureHistoryItem,
): SavedMaterial[] {
  if (!item.batchId) return []
  return materials.filter((material) => material.batchId === item.batchId)
}

function cloneMaterialFromCandidate(candidate: PluginMaterialCandidate): SavedMaterial {
  return {
    id: candidate.id,
    batchId: EXT_IMPORT_BATCH_ID,
    batchTitle: EXT_IMPORT_BATCH_TITLE,
    captureType: 'plugin_import',
    platformId: candidate.platformId,
    title: candidate.title,
    author: candidate.author,
    body: candidate.body,
    tags: [...candidate.tags],
    likes: candidate.likes,
    comments: candidate.comments,
    collects: candidate.collects,
    media: {
      images: [...candidate.media.images],
      videos: [...candidate.media.videos],
      covers: [...candidate.media.covers],
    },
    batchTimeLabel: '2026-12-17 09:00（示例）',
    captureTimeLabel: '2026-12-17 09:00（示例）',
    dateKey: EXT_DEMO_DATE_KEY,
    dateLabel: EXT_DEMO_DATE_LABEL,
  }
}

/**
 * 计算“从插件导入”的结果：与已存在素材同编号的跳过，无效候选项计失败。
 * 只在内存中构造下一份素材数组，不读写任何真实存储。
 */
export function computeMaterialImport(
  existingMaterials: readonly SavedMaterial[],
  selectedCandidates: readonly PluginMaterialCandidate[],
): MaterialImportComputation {
  if (selectedCandidates.length === 0) {
    return {
      nextMaterials: [...existingMaterials],
      saved: 0,
      skipped: 0,
      failed: 0,
      createdIds: [],
      message: '请先勾选要导入的示例素材。',
      tone: 'error',
    }
  }
  const existingIds = new Set(existingMaterials.map((material) => material.id))
  const nextMaterials = [...existingMaterials]
  const createdIds: string[] = []
  let saved = 0
  let skipped = 0
  let failed = 0
  for (const candidate of selectedCandidates) {
    const valid =
      Boolean(candidate) &&
      typeof candidate.id === 'string' &&
      candidate.id.trim().length > 0 &&
      typeof candidate.title === 'string' &&
      candidate.title.trim().length > 0 &&
      Object.prototype.hasOwnProperty.call(PLATFORM_META, candidate.platformId) &&
      Boolean(candidate.media) &&
      Array.isArray(candidate.media.images)
    if (!valid) {
      failed += 1
      continue
    }
    if (existingIds.has(candidate.id)) {
      skipped += 1
      continue
    }
    existingIds.add(candidate.id)
    nextMaterials.unshift(cloneMaterialFromCandidate(candidate))
    createdIds.push(candidate.id)
    saved += 1
  }
  const message = `导入完成：成功 ${saved} 条，已存在跳过 ${skipped} 条，失败 ${failed} 条。仅加入当前页面的示例素材库，不写入真实存储。`
  return {
    nextMaterials,
    saved,
    skipped,
    failed,
    createdIds,
    message,
    tone: saved > 0 || skipped > 0 ? 'ok' : 'error',
  }
}

/* -------------------------------------------------------------------------- */
/* 采集输入解析                                                                 */
/* -------------------------------------------------------------------------- */

export function parseLinkLines(input: string): string[] {
  return input
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

/** 将示例链接编号归类到平台；真实链接不会被访问或解析。 */
export function classifyLinkLine(line: string): CapturePlatformId | null {
  const normalized = line.trim().toLowerCase()
  if (!normalized) return null
  if (normalized.startsWith('xhs:') || normalized.startsWith('xhs：') || normalized.includes('xiaohongshu') || normalized.includes('xhslink')) {
    return 'xiaohongshu'
  }
  if (normalized.startsWith('dy:') || normalized.startsWith('dy：') || normalized.includes('douyin')) {
    return 'douyin'
  }
  if (normalized.startsWith('bili:') || normalized.startsWith('bili：') || normalized.includes('bilibili') || normalized.includes('bv1')) {
    return 'bilibili'
  }
  return null
}

export function keywordHasNoResults(keyword: string): boolean {
  return keyword.includes('冷门') || keyword.includes('无结果') || keyword.includes('不存在')
}

export function accountForPlatform(
  accounts: ExtensionReferenceState['accounts'],
  platform: CapturePlatformId,
): ExtensionReferenceState['accounts'][number] | undefined {
  return accounts.find((account) => account.platformId === platform)
}

export function isAccountLoggedIn(
  accounts: ExtensionReferenceState['accounts'],
  platform: CapturePlatformId,
): boolean {
  return accountForPlatform(accounts, platform)?.status === 'logged_in'
}

export function canStartKeywordCapture(state: ExtensionReferenceState): boolean {
  return (
    state.connection === 'connected' &&
    state.keyword.trim().length > 0 &&
    isAccountLoggedIn(state.accounts, state.capturePlatform)
  )
}

export function canStartLinksCapture(state: ExtensionReferenceState): boolean {
  return state.connection === 'connected' && parseLinkLines(state.urlInput).length > 0
}

export interface CaptureExecution {
  ok: boolean
  error: string
  materials: SavedMaterial[]
  historyItem?: CaptureHistoryItem
  result?: ExtensionReferenceState['lastBatchResult']
  nextBatchSeq: number
  successCount: number
  failedCount: number
  clearUrlInput: boolean
}

function connectionError(state: ExtensionReferenceState): string {
  if (state.connection === 'outdated') {
    return '当前示例插件 v3.7.6 过旧，请先更新到 v3.7.9 再抓取（示例）。'
  }
  return '插件未连接，请先在“安装与状态”页确认知源扩展已正常运行（示例）。'
}

function buildKeywordMaterials(
  state: ExtensionReferenceState,
  keyword: string,
  batchId: string,
  batchTitle: string,
  limit: number,
): SavedMaterial[] {
  const bank = CAPTURE_CONTENT_BANK[state.capturePlatform]
  const materials: SavedMaterial[] = []
  for (let i = 0; i < limit; i += 1) {
    const round = Math.floor(i / bank.length)
    const template = bank[i % bank.length]!
    const title = round > 0 ? `${template.title}（示例副本 ${round + 1}）` : template.title
    const id = `${batchId}-m${i + 1}`
    materials.push({
      id,
      batchId,
      batchTitle,
      captureType: 'keyword',
      captureKeyword: keyword,
      platformId: template.platformId,
      title,
      author: template.author,
      body: template.body,
      tags: [...template.tags],
      likes: template.likes + state.nextBatchSeq * 11 + i * 7,
      comments: template.comments + i * 2,
      collects: template.collects + i * 5,
      media: createSampleMedia(id, title, (state.nextBatchSeq + i) % 6, template.video, 1),
      batchTimeLabel: EXT_DEMO_NOW_LABEL,
      captureTimeLabel: EXT_DEMO_NOW_LABEL,
      dateKey: EXT_DEMO_DATE_KEY,
      dateLabel: EXT_DEMO_DATE_LABEL,
    })
  }
  return materials
}

export function executeKeywordCapture(state: ExtensionReferenceState): CaptureExecution {
  const base: CaptureExecution = {
    ok: false,
    error: '',
    materials: [],
    nextBatchSeq: state.nextBatchSeq,
    successCount: 0,
    failedCount: 0,
    clearUrlInput: false,
  }
  if (state.connection !== 'connected') {
    return { ...base, error: connectionError(state) }
  }
  const keyword = state.keyword.trim()
  if (!keyword) {
    return { ...base, error: '请输入要抓取的关键词（示例）。' }
  }
  if (!isAccountLoggedIn(state.accounts, state.capturePlatform)) {
    return {
      ...base,
      error: `示例账号「${platformLabelOf(state.capturePlatform)}」未登录，请先查看登录入口位置后再切换平台。`,
    }
  }
  if (keywordHasNoResults(keyword)) {
    return {
      ...base,
      error: `未找到与关键词“${keyword}”相关的热门作品，请尝试更换关键词（示例）。`,
    }
  }
  const limit = clampCaptureLimit(state.settings.limit)
  const seq = state.nextBatchSeq
  const platformLabel = platformLabelOf(state.capturePlatform)
  const batchId = `batch-kw-demo-${seq}`
  const batchTitle = `${platformLabel}: "${keyword}" (${limit})`
  const materials = buildKeywordMaterials(state, keyword, batchId, batchTitle, limit)
  const historyItem: CaptureHistoryItem = {
    id: `history-demo-${seq}`,
    mode: 'keyword',
    title: batchTitle,
    status: 'completed',
    count: materials.length,
    timeLabel: EXT_DEMO_NOW_LABEL,
    batchId,
    platformLabel,
    keyword,
  }
  return {
    ok: true,
    error: '',
    materials,
    historyItem,
    result: {
      batchId,
      title: batchTitle,
      count: materials.length,
      itemIds: materials.map((material) => material.id),
      mode: 'keyword',
      failedCount: 0,
    },
    nextBatchSeq: seq + 1,
    successCount: materials.length,
    failedCount: 0,
    clearUrlInput: false,
  }
}

export function executeLinksCapture(state: ExtensionReferenceState): CaptureExecution {
  const base: CaptureExecution = {
    ok: false,
    error: '',
    materials: [],
    nextBatchSeq: state.nextBatchSeq,
    successCount: 0,
    failedCount: 0,
    clearUrlInput: false,
  }
  if (state.connection !== 'connected') {
    return { ...base, error: connectionError(state) }
  }
  const lines = parseLinkLines(state.urlInput)
  if (lines.length === 0) {
    return { ...base, error: '请输入至少一条示例作品链接编号。' }
  }
  if (lines.length > 20) {
    return { ...base, error: '示例一次最多解析 20 条链接，请减少输入行数。' }
  }
  const seq = state.nextBatchSeq
  const batchId = `batch-links-demo-${seq}`
  const singleLine = lines.length === 1
  const draft: { templateIndex: number; template: (typeof CAPTURE_CONTENT_BANK)[CapturePlatformId][number]; line: string; platform: CapturePlatformId; id: string; round: number }[] = []
  const perPlatformCount = new Map<CapturePlatformId, number>()
  let failedCount = 0
  lines.forEach((line, index) => {
    const platform = classifyLinkLine(line)
    if (!platform || !isAccountLoggedIn(state.accounts, platform)) {
      failedCount += 1
      return
    }
    const bank = CAPTURE_CONTENT_BANK[platform]
    const used = perPlatformCount.get(platform) ?? 0
    perPlatformCount.set(platform, used + 1)
    draft.push({
      templateIndex: index,
      template: bank[used % bank.length]!,
      line,
      platform,
      id: `${batchId}-m${used + 1}`,
      round: Math.floor(used / bank.length),
    })
  })
  if (draft.length === 0) {
    return {
      ...base,
      failedCount,
      error: '所有输入的链接均未能解析，请检查示例链接编号格式，或确认示例账号已登录对应平台。',
    }
  }
  const singleTitleBase = singleLine ? draft[0]!.template.title : ''
  const batchTitle = singleLine
    ? `单篇作品采集 · ${singleTitleBase}`
    : `链接批量采集 (${draft.length})`
  const materials: SavedMaterial[] = draft.map((entry, i) => {
    const title = entry.round > 0 ? `${entry.template.title}（示例副本 ${entry.round + 1}）` : entry.template.title
    const template = entry.template
    return {
      id: entry.id,
      batchId,
      batchTitle,
      captureType: singleLine ? 'single_url' : 'batch_urls',
      platformId: entry.platform,
      title,
      author: template.author,
      body: template.body,
      tags: [...template.tags],
      likes: template.likes + seq * 13 + i * 5,
      comments: template.comments + i * 2,
      collects: template.collects + i * 6,
      media: createSampleMedia(entry.id, title, (seq + i + 2) % 6, template.video, 1),
      batchTimeLabel: EXT_DEMO_NOW_LABEL,
      captureTimeLabel: EXT_DEMO_NOW_LABEL,
      dateKey: EXT_DEMO_DATE_KEY,
      dateLabel: EXT_DEMO_DATE_LABEL,
    }
  })
  const historyItem: CaptureHistoryItem = {
    id: `history-demo-${seq}`,
    mode: 'links',
    title: batchTitle,
    status: 'completed',
    count: materials.length,
    timeLabel: EXT_DEMO_NOW_LABEL,
    batchId,
    platformLabel: singleLine ? platformLabelOf(materials[0]!.platformId) : '多平台',
  }
  return {
    ok: true,
    error: '',
    materials,
    historyItem,
    result: {
      batchId,
      title: batchTitle,
      count: materials.length,
      itemIds: materials.map((material) => material.id),
      mode: 'links',
      failedCount,
    },
    nextBatchSeq: seq + 1,
    successCount: materials.length,
    failedCount,
    clearUrlInput: true,
  }
}

/* -------------------------------------------------------------------------- */
/* Reducer                                                                     */
/* -------------------------------------------------------------------------- */

function uniquePush(list: readonly string[], id: string): string[] {
  return list.includes(id) ? [...list] : [...list, id]
}

function without(list: readonly string[], id: string): string[] {
  return list.filter((value) => value !== id)
}

function sameIds(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false
  const set = new Set(left)
  return right.every((id) => set.has(id))
}

function applyCapture(state: ExtensionReferenceState, execution: CaptureExecution): ExtensionReferenceState {
  if (!execution.ok) {
    return { ...state, error: execution.error }
  }
  return {
    ...state,
    error: '',
    materials: [...execution.materials, ...state.materials],
    captureHistory: execution.historyItem
      ? [execution.historyItem, ...state.captureHistory]
      : state.captureHistory,
    lastBatchResult: execution.result ?? null,
    nextBatchSeq: execution.nextBatchSeq,
    focusedBatchId: execution.result?.batchId ?? state.focusedBatchId,
    urlInput: execution.clearUrlInput ? '' : state.urlInput,
    selectedMaterialIds: state.selectedMaterialIds.filter(
      (id) => !execution.materials.some((material) => material.id === id),
    ),
    detailId: state.detailId && execution.materials.some((material) => material.id === state.detailId) ? null : state.detailId,
  }
}

export function extensionReferenceReducer(
  state: ExtensionReferenceState,
  action: ExtensionAction,
): ExtensionReferenceState {
  switch (action.type) {
    case 'set-tab':
      return { ...state, tab: action.tab, error: '' }
    case 'set-connection':
      return { ...state, connection: action.connection, showTutorial: false, error: '' }
    case 'toggle-tutorial':
      return state.connection === 'connected'
        ? { ...state, showTutorial: !state.showTutorial }
        : state
    case 'set-capture-mode':
      return { ...state, captureMode: action.mode, error: '' }
    case 'set-capture-platform': {
      if (action.platform === state.capturePlatform) return state
      if (!isAccountLoggedIn(state.accounts, action.platform)) {
        return {
          ...state,
          error: `示例账号「${platformLabelOf(action.platform)}」未登录，无法设为采集目标。`,
        }
      }
      return {
        ...state,
        capturePlatform: action.platform,
        settings: {
          ...state.settings,
          sortType: defaultSortFor(action.platform),
          publishTime: 'all',
        },
        error: '',
      }
    }
    case 'set-keyword':
      return { ...state, keyword: action.keyword, error: '' }
    case 'set-url-input':
      return { ...state, urlInput: action.urlInput, error: '' }
    case 'clear-url-input':
      return { ...state, urlInput: '', error: '' }
    case 'clear-capture-error':
      return { ...state, error: '' }
    case 'update-settings':
      return { ...state, settings: { ...state.settings, ...action.patch }, error: '' }
    case 'toggle-settings':
      return { ...state, settingsOpen: !state.settingsOpen }
    case 'begin-capture':
      return { ...state, error: '', lastBatchResult: null }
    case 'run-keyword-capture':
      return applyCapture(state, executeKeywordCapture(state))
    case 'run-links-capture':
      return applyCapture(state, executeLinksCapture(state))
    case 'set-material-view':
      return { ...state, materialView: action.view as MaterialViewMode }
    case 'set-material-platform':
      return { ...state, materialPlatform: action.platform }
    case 'set-material-search':
      return { ...state, materialSearch: action.search }
    case 'clear-material-filters':
      return { ...state, materialPlatform: 'all', materialSearch: '' }
    case 'toggle-group-collapsed':
      return {
        ...state,
        collapsedGroups: state.collapsedGroups.includes(action.groupId)
          ? without(state.collapsedGroups, action.groupId)
          : [...state.collapsedGroups, action.groupId],
      }
    case 'toggle-material-selection': {
      if (!state.materials.some((material) => material.id === action.id)) return state
      return {
        ...state,
        selectedMaterialIds: state.selectedMaterialIds.includes(action.id)
          ? without(state.selectedMaterialIds, action.id)
          : [...state.selectedMaterialIds, action.id],
      }
    }
    case 'set-group-selection': {
      const existing = new Set(state.materials.map((material) => material.id))
      const validIds = action.ids.filter((id) => existing.has(id))
      if (action.selected) {
        const merged = [...state.selectedMaterialIds]
        for (const id of validIds) {
          if (!merged.includes(id)) merged.push(id)
        }
        return { ...state, selectedMaterialIds: merged }
      }
      const remove = new Set(validIds)
      return { ...state, selectedMaterialIds: state.selectedMaterialIds.filter((id) => !remove.has(id)) }
    }
    case 'clear-material-selection':
      return { ...state, selectedMaterialIds: [] }
    case 'delete-materials': {
      const remove = new Set(action.ids)
      if (remove.size === 0) return state
      const materials = state.materials.filter((material) => !remove.has(material.id))
      const focusStillHasItems = state.focusedBatchId
        ? materials.some((material) => material.batchId === state.focusedBatchId)
        : false
      return {
        ...state,
        materials,
        selectedMaterialIds: state.selectedMaterialIds.filter((id) => !remove.has(id)),
        detailId: state.detailId && remove.has(state.detailId) ? null : state.detailId,
        focusedBatchId: focusStillHasItems ? state.focusedBatchId : undefined,
      }
    }
    case 'clear-all-materials':
      return {
        ...state,
        materials: [],
        selectedMaterialIds: [],
        detailId: null,
        focusedBatchId: undefined,
      }
    case 'restore-sample-materials':
      return {
        ...state,
        materials: createInitialMaterials(),
        selectedMaterialIds: [],
        detailId: null,
        focusedBatchId: undefined,
        materialPlatform: 'all',
        materialSearch: '',
        collapsedGroups: [],
      }
    case 'set-persist-images':
      return { ...state, persistImages: action.value }
    case 'open-material-detail':
      return state.materials.some((material) => material.id === action.id)
        ? { ...state, detailId: action.id }
        : state
    case 'close-material-detail':
      return { ...state, detailId: null }
    case 'focus-batch-materials':
      return {
        ...state,
        tab: 'materials',
        focusedBatchId: action.batchId,
        detailId: null,
        materialPlatform: 'all',
        materialSearch: '',
        error: '',
      }
    case 'import-materials':
      return {
        ...state,
        materials: action.computation.nextMaterials,
        selectedMaterialIds: state.selectedMaterialIds.filter((id) =>
          action.computation.nextMaterials.some((material) => material.id === id),
        ),
      }
    default:
      return state
  }
}

export { CAPTURE_LIMIT_OPTIONS, CAPTURE_MODE_LABELS, DOUYIN_CONTENT_TYPE_OPTIONS, DOUYIN_DURATION_OPTIONS, BILIBILI_DURATION_OPTIONS, MIN_COMMENTS_OPTIONS, MIN_LIKES_OPTIONS, STRATEGY_OPTIONS, XHS_NOTE_TYPE_OPTIONS, XHS_SEARCH_RANGE_OPTIONS }

/** 读取某个任务分组在筛选后是否还有条目；用于历史列表按钮状态。 */
export function groupHasMaterials(materials: readonly SavedMaterial[], groupId: string): boolean {
  return materials.some((material) => material.batchId === groupId)
}

/** 比较两个 id 集合内容是否一致；纯辅助，供测试与组件使用。 */
export function idSelectionEquals(left: readonly string[], right: readonly string[]): boolean {
  return sameIds(left, right)
}

/** 返回去重后的选择列表，避免外部输入重复 id。 */
export function normalizeSelection(ids: readonly string[]): string[] {
  return ids.reduce<string[]>((acc, id) => uniquePush(acc, id), [])
}

export type { CaptureMode }
