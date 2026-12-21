/**
 * Single source of truth mapping clear business task intents to native DSH
 * agent presets, required tools, and Studio Skill prefixes.
 *
 * Pure static metadata only: grants no permissions, creates no sessions, and
 * performs no model calls. Consumed by:
 * - `shared/team-presets.ts` (lead & specialist persona instructions)
 * - `plugins/workbench-brand/src/client/stage3/dispatchInstruction.ts`
 */

export interface TaskRoutingRule {
  readonly id: 'image-generation' | 'video-editing' | 'review' | 'business' | 'video-script' | 'xiaohongshu' | 'wechat-article' | 'moments' | 'titles' | 'positioning' | 'copywriting'
  readonly label: string
  readonly presetId: string
  readonly requiredTools: readonly string[]
  readonly skills: readonly string[]
  readonly keywords: readonly string[]
  readonly stopRule?: string
}

export const TASK_ROUTING_RULES: readonly TaskRoutingRule[] = Object.freeze([
  Object.freeze({
    id: 'image-generation',
    label: '海报 / 配图 / 复刻 / 改图',
    presetId: 'no996-image',
    requiredTools: Object.freeze(['skill', 'codex_image_generate']),
    skills: Object.freeze([
      'no996-studio-posters-plan',
      'no996-studio-poster-remake-plan',
      'no996-studio-product-images-plan',
      'no996-studio-detail-page-plan',
    ]),
    keywords: Object.freeze(['海报', '做图', '生图', '配图', '出图', '复刻', '改图', '主图', '详情页图', '封面图', '插画', '图片']),
    stopRule: '严禁改用 HTML/CSS/SVG/Canvas/Playwright 脚本渲染冒充生图成品；codex_image_generate 不可用、未登录或无附件回执时必须立即停止并回报「待配图」及原因。',
  }),
  Object.freeze({
    id: 'video-editing',
    label: '分镜 / 剪辑 / 字幕 / 成片导出',
    presetId: 'openfilm-video-editing',
    requiredTools: Object.freeze([]),
    skills: Object.freeze([]),
    keywords: Object.freeze(['剪辑', '成片', '分镜剪辑', '加字幕', '视频动效', '导出视频', '混剪']),
  }),
  Object.freeze({
    id: 'review',
    label: '独立审校 / 合规复核',
    presetId: 'no996-review',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-dept-legal-compliance', 'no996-studio-review-draft']),
    keywords: Object.freeze(['审校', '审核', '复核', '质检', '校对', '合规检查', '法务', '禁用词', '广告法']),
  }),
  Object.freeze({
    id: 'business',
    label: '商务合作 / 渠道提案 / 客户简报',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-dept-business-brief', 'no996-studio-material-organize']),
    keywords: Object.freeze(['商务', '渠道', '提案', '合作方案', '客户简报', '分销', '联名']),
  }),
  Object.freeze({
    id: 'video-script',
    label: '口播短视频 / 直播脚本',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-video-script', 'no996-studio-live-script', 'no996-studio-voice-rewrite']),
    keywords: Object.freeze(['短视频', '口播', '脚本', '直播稿', '分镜脚本', '台词']),
  }),
  Object.freeze({
    id: 'xiaohongshu',
    label: '小红书笔记 / 切入点 / 大纲',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-xiaohongshu-angles', 'no996-studio-xiaohongshu-outline', 'no996-studio-xiaohongshu-generate']),
    keywords: Object.freeze(['小红书', '笔记', '种草']),
  }),
  Object.freeze({
    id: 'wechat-article',
    label: '公众号文章 / 长文',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-wechat-article-angles', 'no996-studio-wechat-article-outline', 'no996-studio-wechat-article-generate']),
    keywords: Object.freeze(['公众号', '推文', '长文', '微信文章']),
  }),
  Object.freeze({
    id: 'moments',
    label: '朋友圈文案 / 周计划',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-moments-plan', 'no996-studio-moments-day']),
    keywords: Object.freeze(['朋友圈', '私域', '日更']),
  }),
  Object.freeze({
    id: 'titles',
    label: '爆款标题',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-viral-titles', 'no996-studio-rewrite-title']),
    keywords: Object.freeze(['标题', '爆款标题', '起名']),
  }),
  Object.freeze({
    id: 'positioning',
    label: '人设 / 产品定位 / 卖点',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-persona-positioning', 'no996-studio-product-positioning', 'no996-studio-product-selling-points']),
    keywords: Object.freeze(['人设', '定位', '卖点']),
  }),
  Object.freeze({
    id: 'copywriting',
    label: '通用文案',
    presetId: 'no996-text',
    requiredTools: Object.freeze(['skill']),
    skills: Object.freeze(['no996-studio-copywriting']),
    keywords: Object.freeze(['文案', '宣发', '介绍稿']),
  }),
])

/** Match every routing rule whose keywords appear in the user instruction or context text. */
export function matchTaskRoutingRules(text: string): TaskRoutingRule[] {
  const normalized = (text || '').trim().toLowerCase()
  if (!normalized) return []
  return TASK_ROUTING_RULES.filter((rule) =>
    rule.keywords.some((kw) => normalized.includes(kw.toLowerCase())),
  )
}

/** Compact summary line for embedding inside agent instructions and dispatch prompts. */
export function formatTaskRoutingTable(): string {
  return TASK_ROUTING_RULES
    .filter((rule) => ['image-generation', 'video-editing', 'review', 'business', 'video-script', 'xiaohongshu', 'wechat-article', 'moments', 'titles', 'positioning'].includes(rule.id))
    .map((rule) => {
      const extras = [
        rule.requiredTools.length ? `工具:${rule.requiredTools.join('/')}` : '',
        rule.skills.length ? `Skill:${rule.skills.slice(0, 2).join('/')}` : '',
      ].filter(Boolean).join('，')
      return `${rule.label}→${rule.presetId}${extras ? `(${extras})` : ''}`
    })
    .join('；')
}
