/**
 * Human-readable projection of a persisted Studio version for the unified
 * history reader. Pure view-model only: no network, storage writes or AI.
 * Unknown fields are omitted rather than leaking ids/hashes into the reading UI.
 */
export interface HistoryPreviewField {
  readonly label: string
  readonly value: string
}
export interface HistoryPreviewItem {
  readonly text: string
  readonly detail?: string
}
export interface HistoryPreviewSection {
  readonly id: string
  readonly label: string
  readonly kind: 'text' | 'fields' | 'items'
  readonly text?: string
  readonly fields?: readonly HistoryPreviewField[]
  readonly items?: readonly HistoryPreviewItem[]
  readonly tone?: 'default' | 'candidate'
}

const LABELS: Readonly<Record<string, string>> = {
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
  instruction: '补充指令', extra: '补充要求', ratio: '画面比例', visual: '视觉方向',
  scope: '内容范围', toneLabel: '语气标签', scopeLabel: '范围标签', productImageLabel: '产品图引用',
  preservedText: '保留原文', originalText: '原始内容', rewrite: '改写结果', final: '最终稿',
  advantages: '真实优势', packaging: '账号包装', redlines: '表达红线', persona: '账号人设',
  benefitPoints: '核心利益点', productPoints: '产品要点', platforms: '发布渠道', notesList: '要点清单',
  keywords: '关键词', hashtags: '话题标签', comments: '评论引导', opening: '开场', ending: '结尾',
  brandName: '品牌名称', category: '产品品类', targetAudience: '目标用户', toneOfVoice: '表达风格',
  description: '简介', slogan: '品牌口号', issue: '期数 / 主题', daily: '每日内容', week: '本周规划',
}

const SKIP_KEYS = new Set([
  'id', 'ids', '__new__', 'selectedId', 'selected', 'expanded', 'createdAt', 'updatedAt', 'savedAt', 'revision',
  'knowledgeDoc', 'memoryProposal', 'materialRefIds', 'materialIds', 'personaRefId', 'brandRefId',
  'productImageRefId', 'masterDocRef', 'selectedPositioning', 'selectedPackaging', 'injectOn', 'mode',
  'phase', 'dubMode', 'rate', 'volume', 'pitch', 'skipConfirm', 'templateId', 'structureId', 'role',
  'moduleId', 'field', 'note', 'origin', 'selectedId', 'status', 'placeholder',
])

const TEXT_KEYS = new Set(['aiPlan', 'output', 'manuscript', 'script', 'body', 'copy', 'scriptText', 'speech', 'rewrite'])

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function words(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function labelOf(key: string): string {
  return LABELS[key] ?? words(key)
}

function readable(value: unknown): string {
  if (typeof value === 'string') return value.trim()
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) {
    return value.map((entry) => {
      if (typeof entry === 'string') return entry.trim()
      const item = record(entry)
      if (!item) return ''
      for (const key of ['text', 'title', 'copy', 'label', 'name', 'value']) {
        if (typeof item[key] === 'string' && item[key].trim()) return item[key].trim()
      }
      return fieldsOf(item).map((field) => `${field.label}：${field.value}`).join('\n')
    }).filter(Boolean).join('\n')
  }
  const item = record(value)
  if (!item) return ''
  return fieldsOf(item).map((field) => `${field.label}：${field.value}`).join('\n')
}

function fieldsOf(source: Record<string, unknown>, prefix = ''): HistoryPreviewField[] {
  const fields: HistoryPreviewField[] = []
  for (const [key, value] of Object.entries(source)) {
    if (SKIP_KEYS.has(key) || TEXT_KEYS.has(key) || value === null || value === undefined) continue
    if (Array.isArray(value) || (typeof value === 'object')) {
      if (key === 'profile' || key === 'modules' || key === 'params') {
        const nested = record(value)
        if (nested) fields.push(...fieldsOf(nested, prefix))
      }
      continue
    }
    const text = readable(value)
    if (!text || /^[a-f0-9]{24,}$/i.test(text)) continue
    fields.push({ label: labelOf(key), value: text })
  }
  return fields
}

function itemList(value: readonly unknown[], key: string): HistoryPreviewItem[] {
  const items: HistoryPreviewItem[] = []
  for (const raw of value) {
    if (typeof raw === 'string' && raw.trim()) { items.push({ text: raw.trim() }); continue }
    const item = record(raw)
    if (!item) continue
    let text = ''
    for (const candidate of ['text', 'title', 'copy', 'manuscript', 'script', 'content', 'value', 'name', 'description']) {
      if (typeof item[candidate] === 'string' && item[candidate].trim()) { text = item[candidate].trim(); break }
    }
    if (!text && key === 'screens' && typeof item.copy === 'string') text = item.copy.trim()
    if (!text) {
      const nested = fieldsOf(item)
      if (nested.length) items.push({ text: nested.map((field) => `${field.label}：${field.value}`).join('\n') })
      continue
    }
    const details: string[] = []
    if (typeof item.evidence === 'string' && item.evidence.trim()) details.push(`依据：${item.evidence.trim()}`)
    if (key === 'screens' && typeof item.copy === 'string' && item.copy.trim() && item.copy.trim() !== text) {
      details.push(item.copy.trim())
    }
    if (typeof item.summary === 'string' && item.summary.trim() && item.summary.trim() !== text) details.push(item.summary.trim())
    if (typeof item.field === 'string' && item.field.trim() && !LABELS[item.field]) details.push(labelOf(item.field))
    items.push({ text, ...(details.length ? { detail: details.join('\n') } : {}) })
  }
  return items
}

/** Turn persisted page data (and optional verified delivery text) into sections. */
export function buildHistoryPreview(
  _pageId: string,
  rawData: unknown,
  delivery?: { readonly content?: string; readonly title?: string; readonly skillName?: string },
): HistoryPreviewSection[] {
  const sections: HistoryPreviewSection[] = []
  const data = record(rawData)
  if (data) {
    const fields = fieldsOf(data)
    if (fields.length) sections.push({ id: 'fields', label: '内容要点', kind: 'fields', fields })

    for (const [key, value] of Object.entries(data)) {
      if (!Array.isArray(value) || value.length === 0 || SKIP_KEYS.has(key)) continue
      const items = itemList(value, key)
      if (!items.length) continue
      sections.push({
        id: `list-${key}`,
        label: labelOf(key),
        kind: 'items',
        items,
        ...(key === 'candidates' ? { tone: 'candidate' as const } : {}),
      })
    }
    // Narrative fields are the main reading surface after structured fields.
    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value) || value === null || value === undefined || SKIP_KEYS.has(key)) continue
      if (record(value)) continue
      const text = readable(value)
      if (text && TEXT_KEYS.has(key)) {
        sections.unshift({ id: `text-${key}`, label: labelOf(key), kind: 'text', text })
      }
    }
  }

  const deliveryText = delivery?.content?.trim() ?? ''
  if (deliveryText) {
    const trimmed = deliveryText.replace(/^```(?:json)?\s*|\s*```$/gi, '').trim()
    let structured = false
    try {
      const parsed = JSON.parse(trimmed)
      structured = parsed !== null && typeof parsed === 'object'
    } catch { structured = false }
    if (!structured) {
      const alreadyShown = sections.some((section) =>
        section.text?.includes(trimmed) || section.items?.some((item) => item.text.includes(trimmed)))
      if (!alreadyShown) {
        sections.push({
          id: 'delivery-original',
          label: sections.length > 0 ? '交付原文' : '本次交付内容',
          kind: 'text',
          text: trimmed,
        })
      }
    }
  }
  return sections
}
