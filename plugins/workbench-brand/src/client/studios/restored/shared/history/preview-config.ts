/**
 * Static presentation configuration for the unified history preview:
 * human-readable field labels, keys that must never leak into the reader and
 * narrative keys promoted to text sections. No data or host dependency.
 */
export const HISTORY_PREVIEW_LABELS: Readonly<Record<string, string>> = {
  name: '产品名称', productName: '产品名称', productText: '产品资料', productRefId: '关联产品',
  topic: '选题 / 主题', audience: '目标人群', goal: '创作目标', platform: '发布平台', style: '内容风格',
  constraints: '约束条件', tone: '语气', toneIntensity: '语气强度', supplement: '补充要求',
  sellingPoints: '核心卖点', specs: '规格参数', price: '价格口径', certificates: '资质与凭证',
  positioning: '定位结论', productPositioning: '产品定位', aiPlan: 'AI 规划方案', aiSummary: '结果摘要',
  composition: '画面构图', keepFeatures: '需要保留的特征', references: '参考资料',
  templateId: '模板', brand: '品牌口径', hierarchy: '信息层级', subtitle: '副标题', badge: '角标 / 标签',
  replaceText: '需要替换的文字', keepText: '需要保留的元素', screens: '详情页分屏', structureId: '页面结构',
  manuscript: '口播稿件', speech: '口播稿', script: '脚本', body: '正文', title: '标题', copy: '正文',
  outline: '内容大纲', angles: '切入角度', generated: '生成内容', text: '正文', output: '生成正文',
  items: '生成内容', candidates: '待采用建议', profile: '账号档案', modules: '人设模块',
  benefits: '核心价值', proof: '信任证据', story: '故事线', cta: '行动引导',
  painPoints: '用户痛点', features: '功能特点', notes: '补充说明', summary: '摘要',
  hooks: '开场钩子', slides: '分镜列表', scriptText: '脚本正文', dialogue: '对白', voice: '音色',
  instruction: '补充指令', extra: '补充要求', ratio: '画面比例', visual: '画面描述',
  scope: '内容范围', toneLabel: '语气标签', scopeLabel: '范围标签', productImageLabel: '产品图引用',
  preservedText: '保留原文', originalText: '原始内容', rewrite: '改写结果', final: '最终稿',
  advantages: '真实优势', packaging: '账号包装', redlines: '表达红线', persona: '账号人设',
  benefitPoints: '核心利益点', productPoints: '产品要点', platforms: '发布渠道', notesList: '要点清单',
  keywords: '关键词', hashtags: '话题标签', comments: '评论引导', opening: '开场', ending: '结尾',
  brandName: '品牌名称', category: '产品品类', targetAudience: '目标用户', toneOfVoice: '表达风格',
  description: '简介', slogan: '品牌口号', issue: '期数 / 主题', daily: '每日内容', week: '本周规划',
  segments: '内容环节', chapters: '内容章节', steps: '步骤', shots: '分镜', scenes: '场景',
  purpose: '环节目的', spoken: '口播内容', action: '互动动作',
  answer: '回答', reply: '回复', result: '结果', results: '结果', details: '详情',
  tips: '提示', products: '产品清单', product: '产品',
  host: '主播', hostName: '主播', audienceLabel: '目标人群', duration: '时长', order: '顺序',
  points: '要点', highlights: '亮点', suggestions: '建议', suggestionsList: '建议清单',
  insights: '洞察', risks: '风险', warnings: '注意事项', conclusion: '结论',
  theme: '主题', headline: '标题', subject: '主题', tagline: '一句话主旨',
  fullText: '全文', post: '帖子', article: '文章', rating: '评分', score: '得分',
  brief: '简报', summaryText: '摘要', caption: '配文', hashtagsLabel: '话题标签',
  tags: '话题标签', titles: '备选标题', plan: '方案', plans: '计划', meta: '补充信息', metadata: '补充信息',
  scripts: '脚本', lines: '台词', quote: '原句', quotes: '依据摘录', reason: '理由', analysis: '分析',
  keyPoints: '关键要点', takeaways: '要点回顾', nextSteps: '下一步', checklist: '检查清单',
  interactions: '互动设计', interaction: '互动环节', structure: '结构', strategy: '策略',
  count: '数量', date: '日期', time: '时间',
}

export const HISTORY_PREVIEW_SKIP_KEYS: ReadonlySet<string> = new Set([
  'id', 'ids', '__new__', 'selectedId', 'selected', 'expanded', 'createdAt', 'updatedAt', 'savedAt', 'revision',
  'knowledgeDoc', 'memoryProposal', 'materialRefIds', 'materialIds', 'personaRefId', 'brandRefId',
  'productImageRefId', 'masterDocRef', 'selectedPositioning', 'selectedPackaging', 'injectOn', 'mode',
  'phase', 'dubMode', 'rate', 'volume', 'pitch', 'skipConfirm', 'templateId', 'structureId', 'role',
  'moduleId', 'field', 'note', 'origin', 'selectedId', 'status', 'placeholder',
  'demo', 'sourceIds', 'assetIds', 'promptIds', 'dependsOn', 'inputAssetIds',
])

export const HISTORY_PREVIEW_TEXT_KEYS: ReadonlySet<string> = new Set([
  'aiPlan', 'output', 'manuscript', 'script', 'body', 'copy', 'scriptText', 'speech', 'rewrite',
])
