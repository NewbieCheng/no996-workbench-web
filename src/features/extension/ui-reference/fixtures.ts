import type {
  CaptureHistoryItem,
  CaptureMode,
  CapturePlatformId,
  CaptureSettings,
  MaterialMedia,
  PlatformId,
  PlatformMeta,
  PluginMaterialCandidate,
  SampleAccount,
  SavedMaterial,
  SelectOption,
} from './types.ts'

/**
 * U13 采集与素材 UI 参考 · 本地虚构样例。
 *
 * 所有账号、作品、素材、互动数字与图片均为虚构示例，只用于页面展示。
 * 图片全部由本文件生成 data:image/svg+xml 本地矢量，不含外网资源、脚本或真实媒体地址。
 */

export const UI_EXTENSION_TITLE = '采集与素材'
export const UI_EXTENSION_DESCRIPTION =
  '连接知源扩展，自动复用当前浏览器登录态抓取爆款，本地沉淀二次创作素材。当前为纯本地 UI 预览，未连接真实插件。'
export const EXT_SAMPLE_VERSION = '3.7.9'
export const EXT_SAMPLE_OUTDATED_VERSION = '3.7.6'
export const EXT_SAMPLE_REQUIRED_VERSION = '3.7.9'
export const EXT_IMPORT_PAGE_SIZE = 3
export const EXT_DEMO_DATE_KEY = '2026-12-17'
export const EXT_DEMO_DATE_LABEL = '2026-12-17'
export const EXT_DEMO_NOW_LABEL = '刚刚（示例）'
export const EXT_IMPORT_BATCH_ID = 'batch-plugin-import-demo'
export const EXT_IMPORT_BATCH_TITLE = '插件素材导入（示例）'

export const PLATFORM_META: Record<PlatformId, PlatformMeta> = {
  xiaohongshu: { id: 'xiaohongshu', label: '小红书', badge: '红', tag: '图文与生活笔记' },
  douyin: { id: 'douyin', label: '抖音', badge: '抖', tag: '短视频与热榜' },
  bilibili: { id: 'bilibili', label: 'B站', badge: 'B', tag: '中长视频与弹幕' },
  weixin: { id: 'weixin', label: '微信公众号', badge: '微', tag: '长文与深度内容' },
}

export const CAPTURE_PLATFORMS: readonly CapturePlatformId[] = ['xiaohongshu', 'douyin', 'bilibili']

export const PLATFORM_FILTER_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '全部平台' },
  { value: 'xiaohongshu', label: '小红书' },
  { value: 'douyin', label: '抖音' },
  { value: 'bilibili', label: 'B站' },
  { value: 'weixin', label: '微信公众号' },
]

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

export const STANDARD_PUBLISH_TIME_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '不限时间' },
  { value: 'one-day', label: '一天内' },
  { value: 'one-week', label: '一周内' },
  { value: 'half-year', label: '半年内' },
]

export const BILIBILI_PUBLISH_TIME_OPTIONS: readonly SelectOption[] = [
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
  { value: 'under-one-minute', label: '1 分钟以下' },
  { value: 'one-to-five-minutes', label: '1–5 分钟' },
  { value: 'over-five-minutes', label: '5 分钟以上' },
]

export const BILIBILI_DURATION_OPTIONS: readonly SelectOption[] = [
  { value: 'all', label: '全部时长' },
  { value: '10', label: '10 分钟以下' },
  { value: '30', label: '10–30 分钟' },
  { value: '60', label: '30–60 分钟' },
  { value: 'over-60', label: '60 分钟以上' },
]

export const CAPTURE_LIMIT_OPTIONS: readonly SelectOption[] = [
  { value: '1', label: '1 篇' },
  { value: '3', label: '3 篇' },
  { value: '5', label: '5 篇' },
  { value: '8', label: '8 篇' },
  { value: '10', label: '10 篇' },
]

export const DEFAULT_CAPTURE_SETTINGS: CaptureSettings = {
  limit: 5,
  strategy: 'auto',
  sortType: 'most_liked',
  publishTime: 'all',
  minLikes: 'any',
  minComments: 'any',
  xhsNoteType: 'all',
  xhsSearchRange: 'all',
  douyinContentType: 'all',
  douyinDuration: 'all',
  bilibiliDuration: 'all',
}

/* -------------------------------------------------------------------------- */
/* 本地矢量示例图                                                              */
/* -------------------------------------------------------------------------- */

const COVER_PALETTES: readonly { from: string; via: string; to: string; ink: string; accent: string }[] = [
  { from: '#3b2a22', via: '#8a5a44', to: '#e8b88a', ink: '#fff8f1', accent: '#ffd18c' },
  { from: '#1d2b3a', via: '#355c7d', to: '#8ec5d6', ink: '#f5fbff', accent: '#ffd27d' },
  { from: '#22372f', via: '#3f6b57', to: '#b7d8a8', ink: '#f7fff4', accent: '#ffe29a' },
  { from: '#3a2633', via: '#7a4a5e', to: '#e6b3c1', ink: '#fff7fb', accent: '#ffd6a5' },
  { from: '#2a2b33', via: '#555a6e', to: '#b8bfd4', ink: '#f8f9ff', accent: '#ffc98b' },
  { from: '#3c321d', via: '#7f6a35', to: '#e7d193', ink: '#fffdf3', accent: '#ffb86b' },
]

function escapeXml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function splitCoverTitle(title: string): [string, string] {
  const flat = Array.from(title.replace(/[｜|]/g, ' '))
  const first = flat.slice(0, 10).join('')
  const rest = flat.slice(10)
  const second = rest.length > 10 ? `${rest.slice(0, 9).join('')}…` : rest.join('')
  return [first, second]
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.replace(/\s{2,}/g, ' ').trim())}`
}

function buildCover(seed: string, title: string, paletteIndex: number, variantLabel: string): string {
  const palette = COVER_PALETTES[paletteIndex % COVER_PALETTES.length]!
  const [line1, line2] = splitCoverTitle(title)
  const seedNumber = Array.from(seed).reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const cx = 120 + (seedNumber % 240)
  const cy = 130 + (seedNumber % 90)
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="600" viewBox="0 0 480 600">',
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette.from}"/><stop offset="0.55" stop-color="${palette.via}"/><stop offset="1" stop-color="${palette.to}"/></linearGradient></defs>`,
    '<rect width="480" height="600" fill="url(#g)"/>',
    `<circle cx="${cx}" cy="${cy}" r="170" fill="${palette.accent}" opacity="0.24"/>`,
    `<circle cx="${460 - cx}" cy="${cy + 150}" r="120" fill="${palette.ink}" opacity="0.1"/>`,
    `<rect x="36" y="34" width="112" height="34" rx="17" fill="${palette.ink}" opacity="0.16"/>`,
    `<text x="92" y="56" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="${palette.ink}">本地示例图</text>`,
    `<text x="38" y="424" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="${palette.ink}">${escapeXml(line1)}</text>`,
    line2
      ? `<text x="38" y="470" font-family="system-ui, sans-serif" font-size="34" font-weight="800" fill="${palette.ink}">${escapeXml(line2)}</text>`
      : '',
    `<text x="38" y="548" font-family="system-ui, sans-serif" font-size="15" fill="${palette.ink}" opacity="0.76">虚构样张 · ${escapeXml(variantLabel)}</text>`,
    '</svg>',
  ].join('')
  return svgDataUrl(svg)
}

/** 构造一套本地媒体样例；纯函数、确定性。视频素材只附带占位标记，不含真实视频文件。 */
export function createSampleMedia(
  seed: string,
  title: string,
  paletteIndex: number,
  video: boolean,
  extraImageCount = 1,
): MaterialMedia {
  const cover = buildCover(seed, title, paletteIndex, video ? '视频封面' : '素材封面')
  if (video) {
    return { images: [], videos: ['demo-video-placeholder'], covers: [cover] }
  }
  const images = [cover]
  for (let i = 0; i < extraImageCount; i += 1) {
    images.push(buildCover(`${seed}-${i + 1}`, title, paletteIndex + i + 1, `图 ${i + 2}`))
  }
  return { images, videos: [], covers: [cover] }
}

/* -------------------------------------------------------------------------- */
/* 账号 / 初始素材 / 插件导入候选项                                             */
/* -------------------------------------------------------------------------- */

export function createInitialAccounts(): SampleAccount[] {
  return [
    { platformId: 'xiaohongshu', displayName: '四海--AI落地创业者（示例账号）', status: 'logged_in' },
    { platformId: 'douyin', displayName: '今天不加班科技（示例账号）', status: 'logged_in' },
    { platformId: 'bilibili', displayName: '未登录示例账号', status: 'logged_out' },
  ]
}

interface MaterialSeed {
  id: string
  batchId: string
  batchTitle: string
  captureType: SavedMaterial['captureType']
  captureKeyword?: string
  platformId: PlatformId
  title: string
  author: string
  body: string
  tags: string[]
  likes: number
  comments: number
  collects: number
  palette: number
  video?: boolean
  extraImages?: number
  batchTimeLabel: string
  captureTimeLabel: string
  dateKey: string
  dateLabel: string
}

function materialFromSeed(seed: MaterialSeed): SavedMaterial {
  return {
    id: seed.id,
    batchId: seed.batchId,
    batchTitle: seed.batchTitle,
    captureType: seed.captureType,
    captureKeyword: seed.captureKeyword,
    platformId: seed.platformId,
    title: seed.title,
    author: seed.author,
    body: seed.body,
    tags: [...seed.tags],
    likes: seed.likes,
    comments: seed.comments,
    collects: seed.collects,
    media: createSampleMedia(seed.id, seed.title, seed.palette, Boolean(seed.video), seed.extraImages ?? 1),
    batchTimeLabel: seed.batchTimeLabel,
    captureTimeLabel: seed.captureTimeLabel,
    dateKey: seed.dateKey,
    dateLabel: seed.dateLabel,
  }
}

const MATERIAL_SEEDS: readonly MaterialSeed[] = [
  {
    id: 'm-coffee-1',
    batchId: 'batch-kw-coffee',
    batchTitle: '小红书: "AI落地" (4)',
    captureType: 'keyword',
    captureKeyword: 'AI落地',
    platformId: 'xiaohongshu',
    title: '老板用 AI 写朋友圈｜3 步出第一版初稿',
    author: '四海--AI落地创业者',
    body: '很多人不是不会写，是每次都要把业务重讲一遍。这篇整理了我常用的做法：先写下今天真实发生的一件事，再选好这次要参考的产品资料，让本地部署的 AI超级助理 先出一版初稿。\n\n示例流程：写素材、选资料、核对改稿。改完把原因留下来，下一次会更懂你。',
    tags: ['AI落地', '朋友圈', '效率'],
    likes: 1286,
    comments: 64,
    collects: 532,
    palette: 0,
    extraImages: 1,
    batchTimeLabel: '2026-12-16 17:30',
    captureTimeLabel: '2026-12-16 17:30',
    dateKey: '2026-12-16',
    dateLabel: '2026-12-16',
  },
  {
    id: 'm-coffee-2',
    batchId: 'batch-kw-coffee',
    batchTitle: '小红书: "AI落地" (4)',
    captureType: 'keyword',
    captureKeyword: 'AI落地',
    platformId: 'xiaohongshu',
    title: '一人公司的工位改造，把资料都收进一个资料夹',
    author: '四海的工位',
    body: '不用买新设备，先把散落在各处的个人经历、产品资料、客户常见问题和过往作品分开放好。\n\n动线越短，写内容时越不用临时翻找。',
    tags: ['工位改造', '资料整理', '一人公司'],
    likes: 986,
    comments: 47,
    collects: 410,
    palette: 1,
    batchTimeLabel: '2026-12-16 17:30',
    captureTimeLabel: '2026-12-16 17:30',
    dateKey: '2026-12-16',
    dateLabel: '2026-12-16',
  },
  {
    id: 'm-coffee-3',
    batchId: 'batch-kw-coffee',
    batchTitle: '小红书: "AI落地" (4)',
    captureType: 'keyword',
    captureKeyword: 'AI落地',
    platformId: 'xiaohongshu',
    title: 'AI 写出来不像我？先把这三类资料放进去',
    author: '增长头马',
    body: '想让 AI 写出来的内容像自己，先把三类资料整理好：个人经历、产品资料、几篇过往作品。\n\n资料越具体，初稿越像你。',
    tags: ['AI落地', '资料库', '方法'],
    likes: 2451,
    comments: 132,
    collects: 903,
    palette: 5,
    extraImages: 2,
    batchTimeLabel: '2026-12-16 17:30',
    captureTimeLabel: '2026-12-16 17:30',
    dateKey: '2026-12-16',
    dateLabel: '2026-12-16',
  },
  {
    id: 'm-coffee-4',
    batchId: 'batch-kw-coffee',
    batchTitle: '小红书: "AI落地" (4)',
    captureType: 'keyword',
    captureKeyword: 'AI落地',
    platformId: 'xiaohongshu',
    title: '老板用 AI 前，先梳理这三件事',
    author: '四海--AI落地创业者',
    body: '用户从哪里来、如何一步步转化、公司内部如何经营管理。业务本身是核心，AI 是辅助工具。先梳理清楚业务，再判断 AI 用在哪。',
    tags: ['AI落地', '业务增长', '清单'],
    likes: 620,
    comments: 29,
    collects: 388,
    palette: 2,
    batchTimeLabel: '2026-12-16 17:30',
    captureTimeLabel: '2026-12-16 17:30',
    dateKey: '2026-12-16',
    dateLabel: '2026-12-16',
  },
  {
    id: 'm-links-1',
    batchId: 'batch-links-drinks',
    batchTitle: '链接批量采集 (3)',
    captureType: 'batch_urls',
    platformId: 'douyin',
    title: '30 秒看懂：一次内容创作怎么从素材到初稿',
    author: '今天不加班科技',
    body: '把今天的素材交给本地部署的 AI超级助理，选好这次要参考的资料，先出一版初稿，再核对事实、改措辞。视频已转为本地示例封面，仅用于查看详情页媒体状态。',
    tags: ['AI超级助理', '内容创作', '短视频'],
    likes: 3420,
    comments: 108,
    collects: 760,
    palette: 4,
    video: true,
    batchTimeLabel: '2026-12-15 14:10',
    captureTimeLabel: '2026-12-15 14:10',
    dateKey: '2026-12-15',
    dateLabel: '2026-12-15',
  },
  {
    id: 'm-links-2',
    batchId: 'batch-links-drinks',
    batchTitle: '链接批量采集 (3)',
    captureType: 'batch_urls',
    platformId: 'bilibili',
    title: '5 种老板最常写的内容，哪些适合先交给助理',
    author: '增长观察室',
    body: '朋友圈、短视频口播、公众号、小红书图文、客户问答，这五类内容里，先从每周最稳定要发的那一类开始。',
    tags: ['内容创作', 'AI落地', '测评'],
    likes: 880,
    comments: 230,
    collects: 1240,
    palette: 3,
    extraImages: 2,
    batchTimeLabel: '2026-12-15 14:10',
    captureTimeLabel: '2026-12-15 14:10',
    dateKey: '2026-12-15',
    dateLabel: '2026-12-15',
  },
  {
    id: 'm-links-3',
    batchId: 'batch-links-drinks',
    batchTitle: '链接批量采集 (3)',
    captureType: 'batch_urls',
    platformId: 'xiaohongshu',
    title: '本地部署还是在线工具？给老板的对比清单',
    author: '四海的工位',
    body: '本地部署：资料留在自己电脑上，一台电脑一套。在线工具：上手快，但要反复交代业务。按自己的资料敏感度和使用习惯选。',
    tags: ['本地部署', 'AI超级助理', '对比'],
    likes: 1560,
    comments: 87,
    collects: 430,
    palette: 2,
    batchTimeLabel: '2026-12-15 14:10',
    captureTimeLabel: '2026-12-15 14:10',
    dateKey: '2026-12-15',
    dateLabel: '2026-12-15',
  },
  {
    id: 'm-stretch-1',
    batchId: 'batch-kw-stretch',
    batchTitle: '抖音: "AI落地" (2)',
    captureType: 'keyword',
    captureKeyword: 'AI落地',
    platformId: 'douyin',
    title: '老板自己不用 AI，团队为什么推不动',
    author: '今天不加班科技',
    body: '老板要先用起来。先在一个具体场景里自己用一遍，再把流程讲给团队。\n\n视频为本地静态占位，不包含真实视频流。',
    tags: ['AI落地', '老板', '短视频'],
    likes: 5200,
    comments: 210,
    collects: 880,
    palette: 4,
    video: true,
    batchTimeLabel: '2026-12-12 11:05',
    captureTimeLabel: '2026-12-12 11:05',
    dateKey: '2026-12-12',
    dateLabel: '2026-12-12',
  },
  {
    id: 'm-stretch-2',
    batchId: 'batch-kw-stretch',
    batchTitle: '抖音: "AI落地" (2)',
    captureType: 'keyword',
    captureKeyword: 'AI落地',
    platformId: 'douyin',
    title: '写内容前 3 分钟，先把资料选对',
    author: '增长观察室',
    body: '写之前先想清楚：这篇是写给谁看、要参考哪份产品资料。选对资料，初稿才不会跑偏。',
    tags: ['内容创作', '资料', '效率'],
    likes: 2100,
    comments: 95,
    collects: 360,
    palette: 1,
    batchTimeLabel: '2026-12-12 11:05',
    captureTimeLabel: '2026-12-12 11:05',
    dateKey: '2026-12-12',
    dateLabel: '2026-12-12',
  },
]

/** 每次调用返回新的初始素材数组，不与模块常量共享可变的嵌套数组。 */
export function createInitialMaterials(): SavedMaterial[] {
  return MATERIAL_SEEDS.map(materialFromSeed)
}

export const SAMPLE_MATERIAL_IDS: readonly string[] = MATERIAL_SEEDS.map((seed) => seed.id)

interface CandidateSeed {
  id: string
  platformId: PlatformId
  title: string
  author: string
  body: string
  tags: string[]
  likes: number
  comments: number
  collects: number
  palette: number
  video?: boolean
  extraImages?: number
}

const CANDIDATE_SEEDS: readonly CandidateSeed[] = [
  {
    id: 'import-douyin-pour',
    platformId: 'douyin',
    title: '朋友圈开头 3 秒，别急着讲产品',
    author: '今天不加班科技',
    body: '先写一个具体场景或客户常问的问题，再自然带出你做了什么。',
    tags: ['朋友圈', '文案', '方法'],
    likes: 1890,
    comments: 76,
    collects: 620,
    palette: 0,
    video: true,
  },
  {
    id: 'import-xhs-focus',
    platformId: 'xiaohongshu',
    title: '写内容前 10 分钟，把手机放远一点',
    author: '四海的工位',
    body: '开始写之前，先把手机放到伸手够不到的位置，再用一张便签写下今天只想说清楚的一件事。',
    tags: ['专注力', '效率', '内容创作'],
    likes: 1432,
    comments: 58,
    collects: 710,
    palette: 3,
  },
  {
    id: 'import-bili-coldtea',
    platformId: 'bilibili',
    title: '本地部署、在线工具、通用 AI 的 3 种用法对比',
    author: '增长观察室',
    body: '按资料在哪、要不要重复交代业务、适不适合老板自己用三个维度做对比。',
    tags: ['本地部署', '对比', 'AI超级助理'],
    likes: 760,
    comments: 121,
    collects: 980,
    palette: 2,
    extraImages: 2,
  },
  {
    id: 'm-coffee-2',
    platformId: 'xiaohongshu',
    title: '一人公司的工位改造，把资料都收进一个资料夹',
    author: '四海的工位',
    body: '该候选项与素材库已有条目同编号，用于演示导入时跳过已存在素材的计数。',
    tags: ['工位改造', '资料整理', '已存在示例'],
    likes: 986,
    comments: 47,
    collects: 410,
    palette: 1,
  },
  {
    id: 'import-xhs-desk',
    platformId: 'xiaohongshu',
    title: '桌面资料整理 10 分钟法，写内容前不翻找',
    author: '四海的工位',
    body: '先清空桌面，只留下今天要用的资料，再按个人经历、产品资料、客户常见问题分区。',
    tags: ['资料整理', '桌面整理', '工位'],
    likes: 1108,
    comments: 43,
    collects: 523,
    palette: 5,
  },
  {
    id: 'import-douyin-breath',
    platformId: 'douyin',
    title: '开写前 1 分钟，先说清这篇写给谁',
    author: '今天不加班科技',
    body: '用一句话写下这篇内容的读者和目的，再让助理出初稿，改稿时不容易跑偏。',
    tags: ['内容创作', '开头', '短视频'],
    likes: 2340,
    comments: 91,
    collects: 502,
    palette: 4,
    video: true,
  },
]

function candidateFromSeed(seed: CandidateSeed): PluginMaterialCandidate {
  const media = createSampleMedia(`import-${seed.id}`, seed.title, seed.palette, Boolean(seed.video), seed.extraImages ?? 1)
  return {
    id: seed.id,
    platformId: seed.platformId,
    title: seed.title,
    author: seed.author,
    body: seed.body,
    tags: [...seed.tags],
    likes: seed.likes,
    comments: seed.comments,
    collects: seed.collects,
    media: {
      images: [...media.images],
      videos: [...media.videos],
      covers: [...media.covers],
    },
  }
}

/** 插件内可导入的虚构素材候选（两页，共 6 条，其中 1 条与已有素材同编号）。 */
export function createInitialPluginCandidates(): PluginMaterialCandidate[] {
  return CANDIDATE_SEEDS.map(candidateFromSeed)
}

export function createInitialCaptureHistory(): CaptureHistoryItem[] {
  return [
    {
      id: 'history-kw-coffee',
      mode: 'keyword',
      title: '小红书: "AI落地" (4)',
      status: 'completed',
      count: 4,
      timeLabel: '2026-12-16 17:30',
      batchId: 'batch-kw-coffee',
      platformLabel: '小红书',
      keyword: 'AI落地',
    },
    {
      id: 'history-links-drinks',
      mode: 'links',
      title: '链接批量采集 (3)',
      status: 'completed',
      count: 3,
      timeLabel: '2026-12-15 14:10',
      batchId: 'batch-links-drinks',
      platformLabel: '抖音 / 小红书 / B站',
    },
    {
      id: 'history-kw-stretch',
      mode: 'keyword',
      title: '抖音: "AI落地" (2)',
      status: 'completed',
      count: 2,
      timeLabel: '2026-12-12 11:05',
      batchId: 'batch-kw-stretch',
      platformLabel: '抖音',
      keyword: 'AI落地',
    },
    {
      id: 'history-empty-craft',
      mode: 'keyword',
      title: 'B站: "极小众手作" (5)',
      status: 'empty',
      count: 0,
      timeLabel: '2026-12-11 09:20',
      platformLabel: 'B站',
      keyword: '极小众手作',
    },
    {
      id: 'history-failed-links',
      mode: 'links',
      title: '链接批量采集 · 0 条可用',
      status: 'failed',
      count: 0,
      timeLabel: '2026-12-10 16:40',
      platformLabel: '多平台',
    },
  ]
}

/* -------------------------------------------------------------------------- */
/* 新采集批次的示例内容库（确定性，无随机数）                                     */
/* -------------------------------------------------------------------------- */

export interface CaptureTemplate {
  platformId: CapturePlatformId
  title: string
  author: string
  body: string
  tags: string[]
  likes: number
  comments: number
  collects: number
  video: boolean
}

export const CAPTURE_CONTENT_BANK: Record<CapturePlatformId, readonly CaptureTemplate[]> = {
  xiaohongshu: [
    {
      platformId: 'xiaohongshu',
      title: '写朋友圈前，先花 10 分钟整理今天的素材',
      author: '四海的工位',
      body: '把今天真实发生的一件事写下来，再选好这次要参考的资料。示例流程只作界面展示。',
      tags: ['内容创作', '朋友圈', '效率'],
      likes: 1024,
      comments: 52,
      collects: 389,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '灵感收集法：手机备忘录里的素材怎么归类',
      author: '四海--AI落地创业者',
      body: '先记关键词，不急着整理成句。写内容前再把场景、对象和一句自己的判断补上。',
      tags: ['灵感', '素材', '备忘录'],
      likes: 876,
      comments: 31,
      collects: 512,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '个人经历、产品资料、客户问答：资料库怎么分',
      author: '增长头马',
      body: '按三类分开存放，写内容前更容易选对这次要参考的那一份。示例图片均为本地色块样张。',
      tags: ['资料库', '个人IP', '清单'],
      likes: 1532,
      comments: 68,
      collects: 730,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '下班前 5 分钟收尾，把明天开工变轻松',
      author: '四海的工位',
      body: '清空桌面、列出明天最重要的三件事、把今天没改完的稿子补一句下一步说明。',
      tags: ['收尾', '时间管理', '效率'],
      likes: 2120,
      comments: 94,
      collects: 1102,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: 'AI超级助理是什么：一台电脑一套的本地工作台',
      author: '今天不加班科技',
      body: '本地部署，资料留在自己电脑上。当前聚焦内容创作，交付已部署的工作台和可独立操作的创作流程。',
      tags: ['AI超级助理', '本地部署', '产品说明'],
      likes: 1320,
      comments: 45,
      collects: 470,
      video: false,
    },
  ],
  douyin: [
    {
      platformId: 'douyin',
      title: '15 秒讲清楚：为什么 AI 写出来不像你',
      author: '今天不加班科技',
      body: '不是工具不行，是没给它你自己的资料和改稿记录。示例视频仅展示封面占位。',
      tags: ['AI落地', '短视频', '内容创作'],
      likes: 2860,
      comments: 93,
      collects: 604,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '老板用 AI 第一步：先梳理自己的业务',
      author: '增长观察室',
      body: '业务本身是核心，AI 是辅助工具。先想清楚用户从哪里来、如何转化、怎么经营。',
      tags: ['AI落地', '业务增长', '老板'],
      likes: 4010,
      comments: 150,
      collects: 720,
      video: true,
    },
    {
      platformId: 'douyin',
      title: 'AI 写内容的三步：给素材、出初稿、改措辞',
      author: '今天不加班科技',
      body: '给素材、选资料、让助理出初稿，再核对事实、改措辞，把改稿原因留下来。',
      tags: ['内容创作', 'AI超级助理', '短视频'],
      likes: 1870,
      comments: 77,
      collects: 512,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '为什么每次写内容都要把业务重讲一遍',
      author: '增长观察室',
      body: '资料散落在各处，每次都要从头解释。先把资料放进本地资料库，写内容前直接选。',
      tags: ['内容创作', '资料', '短视频'],
      likes: 3380,
      comments: 121,
      collects: 660,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '客户常问：AI 写出来会不会不像我',
      author: '今天不加班科技',
      body: '会先不像，再慢慢像。前提是把个人经历、产品资料、客户常见问题和过往作品放进去，并持续按改稿更新要求。',
      tags: ['客户问答', 'AI超级助理', '短视频'],
      likes: 2190,
      comments: 65,
      collects: 430,
      video: true,
    },
  ],
  bilibili: [
    {
      platformId: 'bilibili',
      title: '把资料库搭起来，我做了这四步',
      author: '增长观察室',
      body: '从个人经历、产品资料、客户常见问题和过往作品四方面逐一整理，并记录了一周的使用感受。',
      tags: ['资料库', '效率', '实测'],
      likes: 910,
      comments: 160,
      collects: 1320,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '五款 AI 写作工具横向对比，差在哪里',
      author: '增长头马',
      body: '分别从资料在哪、是否需要重复交代业务、改稿能不能留下来三个角度做记录，结果仅代表本期示例。',
      tags: ['AI工具', '横评', '内容创作'],
      likes: 1240,
      comments: 208,
      collects: 1790,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '把过往作品整理成写作样例的一周记录',
      author: '四海--AI落地创业者',
      body: '把文章、朋友圈、视频口播稿分开归档，写内容前再做一次挑选。',
      tags: ['过往作品', '效率', '一周记录'],
      likes: 760,
      comments: 132,
      collects: 980,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '同一条素材，三种语气写作实验',
      author: '增长观察室',
      body: '用同一个素材做三版初稿，记录语气、结构和适合发布的渠道。',
      tags: ['内容创作', '写作实验', 'AI超级助理'],
      likes: 1080,
      comments: 174,
      collects: 1440,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '一张内容流程图，减少每天想题的时间',
      author: '四海的工位',
      body: '把选题、素材、资料、初稿、改稿串成一条流程，哪一步卡住就补哪一步。',
      tags: ['内容规划', '流程', '效率'],
      likes: 830,
      comments: 119,
      collects: 1150,
      video: false,
    },
  ],
}

export const CAPTURE_MODE_LABELS: Record<CaptureMode, string> = {
  keyword: '关键词抓取',
  links: '链接采集',
}

export function platformLabelOf(platformId: PlatformId): string {
  return PLATFORM_META[platformId].label
}
