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
    { platformId: 'xiaohongshu', displayName: '青柚研究所（虚构账号）', status: 'logged_in' },
    { platformId: 'douyin', displayName: '青柚气泡水（虚构账号）', status: 'logged_in' },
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
    batchTitle: '小红书: "通勤咖啡" (4)',
    captureType: 'keyword',
    captureKeyword: '通勤咖啡',
    platformId: 'xiaohongshu',
    title: '早八通勤咖啡｜3 分钟出门的轻盈配方',
    author: '青柚研究所',
    body: '早上时间紧，又想喝到一杯顺口的咖啡。这篇整理了我常用的冷萃浓缩分装法：前一晚把浓缩液分装进小瓶，早上加入冰水或气泡水即可。\n\n示例配方：浓缩液 30ml、冰水 150ml、少许柠檬皮。口感清爽，不额外加糖。',
    tags: ['通勤', '咖啡', '效率'],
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
    batchTitle: '小红书: "通勤咖啡" (4)',
    captureType: 'keyword',
    captureKeyword: '通勤咖啡',
    platformId: 'xiaohongshu',
    title: '办公室咖啡角改造，小工位也能很治愈',
    author: '小满的工位',
    body: '只需要一块托盘、一个密封豆罐和一只随行杯，就能把工位一角变成专属咖啡角。\n\n重点是保持动线短：取豆、注水、清洗都在一臂之内完成，午休后收拾也更省事。',
    tags: ['工位改造', '咖啡角', '收纳'],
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
    batchTitle: '小红书: "通勤咖啡" (4)',
    captureType: 'keyword',
    captureKeyword: '通勤咖啡',
    platformId: 'xiaohongshu',
    title: '不苦不酸的冷萃公式，配方拆解',
    author: '阿柚的厨房',
    body: '冷萃怕苦，通常是研磨太细或浸泡太久。示例比例用中粗研磨、1:12 粉水比，冷藏浸泡 12 小时后再滤出。\n\n喝之前按口味加冰水稀释，入口会更干净。',
    tags: ['冷萃', '配方', '咖啡'],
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
    batchTitle: '小红书: "通勤咖啡" (4)',
    captureType: 'keyword',
    captureKeyword: '通勤咖啡',
    platformId: 'xiaohongshu',
    title: '通勤包里的咖啡随行杯清单',
    author: '青柚研究所',
    body: '挑随行杯先看三个点：杯盖密封、单手开合、能放进通勤包侧袋。这里整理了三类容量与适用场景的示例清单。',
    tags: ['随行杯', '通勤', '好物'],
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
    title: '30 秒学会的气泡冰美式，办公室也能做',
    author: '青柚气泡水',
    body: '浓缩咖啡液倒入冰杯，再慢慢注入气泡水，最后放一片橙皮提香。视频已转为本地示例封面，仅用于查看详情页媒体状态。',
    tags: ['气泡水', '冰美式', '短视频'],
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
    title: '一杯气泡水的 5 种下午茶搭配，实测不踩雷',
    author: '慢半拍实验室',
    body: '从清爽到醇厚，按甜度、气泡感和搭配成本做了横向记录。第 2 种加青柠与薄荷最适合下午犯困时喝。',
    tags: ['气泡水', '下午茶', '测评'],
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
    title: '低糖气泡饮横评：办公室抽屉常备哪一瓶',
    author: '小满的工位',
    body: '从配料表、甜味来源、开盖后的气泡保持时间三个维度做对比。口味偏清淡的可以优先看清甜味来源。',
    tags: ['低糖', '气泡饮', '横评'],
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
    batchTitle: '抖音: "办公室拉伸" (2)',
    captureType: 'keyword',
    captureKeyword: '办公室拉伸',
    platformId: 'douyin',
    title: '久坐族的 60 秒肩颈拉伸，工位前就能跟练',
    author: '青柚气泡水',
    body: '保持坐姿，先把肩膀缓慢向前绕环，再向后绕环。动作幅度以不引起疼痛为准。\n\n视频为本地静态占位，不包含真实视频流。',
    tags: ['久坐', '拉伸', '办公室'],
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
    batchTitle: '抖音: "办公室拉伸" (2)',
    captureType: 'keyword',
    captureKeyword: '办公室拉伸',
    platformId: 'douyin',
    title: '下班前 3 分钟放松手腕，打字党必看',
    author: '慢半拍实验室',
    body: '轻轻握拳再张开，配合手腕缓慢上下活动。每工作一小时可以花一分钟做一组，具体以自身舒适度为准。',
    tags: ['手腕', '放松', '办公健康'],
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
    title: '手冲入门：新手也能稳定复刻的注水节奏',
    author: '青柚气泡水',
    body: '把闷蒸、绕圈注水与等待滴滤分成三段，记录每段的时间和水量，新手也能降低翻车率。',
    tags: ['手冲', '入门', '教程'],
    likes: 1890,
    comments: 76,
    collects: 620,
    palette: 0,
    video: true,
  },
  {
    id: 'import-xhs-focus',
    platformId: 'xiaohongshu',
    title: '工位专注力清单｜把手机放远一点',
    author: '小满的工位',
    body: '开始重要任务前，先把手机放到伸手够不到的位置，再用一张便签写下这一小时唯一要完成的事。',
    tags: ['专注力', '效率', '工位'],
    likes: 1432,
    comments: 58,
    collects: 710,
    palette: 3,
  },
  {
    id: 'import-bili-coldtea',
    platformId: 'bilibili',
    title: '冷泡茶与气泡水的 3 种低糖组合',
    author: '慢半拍实验室',
    body: '用冷泡茶做基底，加入少量气泡水和柑橘片，口感有层次又不会太甜。',
    tags: ['冷泡茶', '低糖', '搭配'],
    likes: 760,
    comments: 121,
    collects: 980,
    palette: 2,
    extraImages: 2,
  },
  {
    id: 'm-coffee-2',
    platformId: 'xiaohongshu',
    title: '办公室咖啡角改造，小工位也能很治愈',
    author: '小满的工位',
    body: '该候选项与素材库已有条目同编号，用于演示导入时跳过已存在素材的计数。',
    tags: ['工位改造', '咖啡角', '已存在示例'],
    likes: 986,
    comments: 47,
    collects: 410,
    palette: 1,
  },
  {
    id: 'import-xhs-desk',
    platformId: 'xiaohongshu',
    title: '桌面收纳 10 分钟整理法，给灵感留个空位',
    author: '小满的工位',
    body: '先清空桌面，只留下今天会用到的三样东西，再按使用频率安排抽屉分区。',
    tags: ['收纳', '桌面整理', '工位'],
    likes: 1108,
    comments: 43,
    collects: 523,
    palette: 5,
  },
  {
    id: 'import-douyin-breath',
    platformId: 'douyin',
    title: '会议间隙的 3 次深呼吸，快速回到状态',
    author: '青柚气泡水',
    body: '用一分钟做三次缓慢呼吸，再回到座位时先写下下一个最小行动，帮助自己平稳切换任务。',
    tags: ['呼吸', '状态切换', '短视频'],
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
      title: '小红书: "通勤咖啡" (4)',
      status: 'completed',
      count: 4,
      timeLabel: '2026-12-16 17:30',
      batchId: 'batch-kw-coffee',
      platformLabel: '小红书',
      keyword: '通勤咖啡',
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
      title: '抖音: "办公室拉伸" (2)',
      status: 'completed',
      count: 2,
      timeLabel: '2026-12-12 11:05',
      batchId: 'batch-kw-stretch',
      platformLabel: '抖音',
      keyword: '办公室拉伸',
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
      title: '工位午休 15 分钟回血法，下午不靠咖啡硬撑',
      author: '小满的工位',
      body: '离开屏幕走一小段路，回来再做两组肩颈活动。示例流程只作界面展示，不构成健康建议。',
      tags: ['午休', '工位', '效率'],
      likes: 1024,
      comments: 52,
      collects: 389,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '通勤路上的灵感收集法，手机备忘录这样用',
      author: '青柚研究所',
      body: '先记关键词，不急着整理成句。到工位后再补上场景、对象和一句可能用到的表达。',
      tags: ['灵感', '通勤', '备忘录'],
      likes: 876,
      comments: 31,
      collects: 512,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '桌面小绿植养护清单，新手也能养得久',
      author: '阿柚的厨房',
      body: '先确认工位光照和空调出风口位置，再决定浇水频率。示例图片均为本地色块样张。',
      tags: ['绿植', '工位', '清单'],
      likes: 1532,
      comments: 68,
      collects: 730,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '下班前 5 分钟收尾，把明天开工变轻松',
      author: '小满的工位',
      body: '清空桌面、列出明天最重要的三件事、给未完成事项补一句下一步说明。',
      tags: ['收尾', '时间管理', '效率'],
      likes: 2120,
      comments: 94,
      collects: 1102,
      video: false,
    },
    {
      platformId: 'xiaohongshu',
      title: '办公室饮品搭配记录：气泡水加这一片更清爽',
      author: '青柚研究所',
      body: '用一片青柠或少量橙皮增加香气，不加糖浆也很耐喝。',
      tags: ['饮品', '气泡水', '搭配'],
      likes: 1320,
      comments: 45,
      collects: 470,
      video: false,
    },
  ],
  douyin: [
    {
      platformId: 'douyin',
      title: '15 秒整理工位，明天上班心情不一样',
      author: '青柚气泡水',
      body: '把文件归回同一侧，只留水杯和电脑，再擦一遍桌面。示例视频仅展示封面占位。',
      tags: ['工位整理', '短视频', '效率'],
      likes: 2860,
      comments: 93,
      collects: 604,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '午休后 3 分钟唤醒，跟着节奏慢慢动起来',
      author: '慢半拍实验室',
      body: '动作幅度以舒适为准，不在饭后立刻做大幅度前屈。',
      tags: ['午休', '拉伸', '状态'],
      likes: 4010,
      comments: 150,
      collects: 720,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '一杯冷萃的 3 个出品变化，气泡版最解腻',
      author: '青柚气泡水',
      body: '改变水、气泡水和柑橘的比例，就能得到完全不同的口感层次。',
      tags: ['冷萃', '气泡水', '饮品'],
      likes: 1870,
      comments: 77,
      collects: 512,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '打字党手腕放松操，三个动作轮流做',
      author: '慢半拍实验室',
      body: '缓慢活动手腕，每个动作之间停一下，感受是否有拉扯不适。',
      tags: ['手腕', '办公健康', '拉伸'],
      likes: 3380,
      comments: 121,
      collects: 660,
      video: true,
    },
    {
      platformId: 'douyin',
      title: '桌面好物分享：不占地方的随行杯收纳位',
      author: '青柚研究所',
      body: '利用桌边粘贴式杯架，把常用杯子固定在顺手的位置。',
      tags: ['好物', '收纳', '工位'],
      likes: 2190,
      comments: 65,
      collects: 430,
      video: true,
    },
  ],
  bilibili: [
    {
      platformId: 'bilibili',
      title: '把工位改成低干扰工作区，我做了这四步',
      author: '慢半拍实验室',
      body: '从灯光、声音、视线遮挡和桌面动线四方面逐一调整，并记录了一周的使用感受。',
      tags: ['工位改造', '效率', '实测'],
      likes: 910,
      comments: 160,
      collects: 1320,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '五款冷萃基底横向对比，口感差异在哪',
      author: '阿柚的厨房',
      body: '分别从香气、酸度、苦感和余韵四个角度做记录，结果仅代表本期示例样品。',
      tags: ['冷萃', '横评', '咖啡'],
      likes: 1240,
      comments: 208,
      collects: 1790,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '用电纸书整理工作笔记的一周记录',
      author: '青柚研究所',
      body: '把会议要点、随手灵感和待办分开归档，周末再做一次收拢。',
      tags: ['笔记', '效率', '一周记录'],
      likes: 760,
      comments: 132,
      collects: 980,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '午后饮品搭配实验：茶、果汁与气泡水',
      author: '慢半拍实验室',
      body: '用三种常见基底做对照，记录甜度、香气和适合的饮用时间。',
      tags: ['饮品', '下午茶', '实验'],
      likes: 1080,
      comments: 174,
      collects: 1440,
      video: false,
    },
    {
      platformId: 'bilibili',
      title: '一张桌面动线图，减少每天找东西的时间',
      author: '小满的工位',
      body: '把最常用的物品放在主手一侧一臂范围内，低频物品移出桌面。',
      tags: ['桌面整理', '动线', '效率'],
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
