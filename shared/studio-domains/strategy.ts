import type { StudioDomain } from '../studio-domain.ts'

const common = ['topic', 'platform', 'goal', 'productText', 'personaText']
const persona = [...common, 'mode', 'profile', 'modules', 'selectedPositioning', 'selectedPackaging']
const personaConversation = [...persona, 'conversation', 'version', 'targetText']
const position = [...common, 'productName', 'productType', 'specs', 'answers']
const target = ['targetItemId', 'targetText']
const basics = ['productName', 'productType', 'specs']
const modules = ['advantages', 'audience', 'positioning', 'packaging', 'redlines']
const personaIntro = ['所属行业', '职业身份', '核心产品/服务', '业务特色', '年龄段', '客户单次消费水平', '地域', '职业特征', '现状', '困扰', '需求', '障碍']
const chapters = Array.from({length: 6}, (_, i) => `chapter-${i + 1}`)

function invalid(): never {
  throw Error('INVALID_OUTPUT：策略候选的结构、依据、目标或内容不符合要求，原稿已保留')
}

function exact(data: unknown, keys: string[]): Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).length !== keys.length ||
    !keys.every(key => Object.hasOwn(data, key))) invalid()
  return data as Record<string, unknown>
}

function closed(data: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some(key => !allowed.includes(key))) invalid()
  return data as Record<string, unknown>
}

const normalized = (text: string) => text.normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}\s]/gu, '')

function value(raw: unknown, max: number, min = 4): string {
  if (typeof raw !== 'string' || raw.length > max || normalized(raw).length < min ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]|```|<\/?skill_instructions>|^(?:待补充|暂无|[Nn]\/?[Aa])$/.test(raw.trim())) invalid()
  return raw.trim()
}

function unique(values: string[]): string[] {
  if (new Set(values.map(normalized)).size !== values.length) invalid()
  return values
}

function sections(data: unknown, keys: string[], max: number, min: number) {
  const record = exact(data, keys)
  return unique(keys.map(key => value(record[key], max, min)))
}
const validatePersona = (data: unknown) => sections(data, modules, 500, 4)

const insightCoreKeys = ['audience', 'needs', 'scenarios', 'valueProposition'] as const
const insightCommunicationKeys = [
  'scenarios', 'valueSellingPoints', 'purchaseBarriers', 'decisionBarriers', 'priority', 'mainline',
] as const

/** 只保留已验证的结构字段；缺省/空白的维度不补造，也不进入结果。 */
function optionalStrings(raw: unknown, keys: readonly string[], max: number): Record<string, string> | undefined {
  const record = closed(raw, keys)
  const out: Record<string, string> = {}
  for (const key of keys) {
    if (Object.hasOwn(record, key)) out[key] = value(record[key], max, 2)
  }
  return Object.keys(out).length ? out : undefined
}

function insightReport(raw: unknown): Record<string, unknown> {
  const record = closed(raw, ['core', 'priorityAudiences', 'communication'])
  const out: Record<string, unknown> = {}
  if (Object.hasOwn(record, 'core')) {
    const core = optionalStrings(record.core, insightCoreKeys, 1200)
    if (core) out.core = core
  }
  if (Object.hasOwn(record, 'priorityAudiences')) {
    const list = record.priorityAudiences
    if (!Array.isArray(list) || list.length < 1 || list.length > 5) invalid()
    const names: string[] = []
    out.priorityAudiences = list.map(rawItem => {
      const item = exact(rawItem, ['name', 'needs', 'pains'])
      const name = value(item.name, 80, 2)
      names.push(name)
      return { name, needs: value(item.needs, 600, 2), pains: value(item.pains, 600, 2) }
    })
    unique(names)
  }
  if (Object.hasOwn(record, 'communication')) {
    const communication = optionalStrings(record.communication, insightCommunicationKeys, 1500)
    if (communication) out.communication = communication
  }
  return out
}

const extractionLimits = {
  name: [80, 400],
  specs: [400, 400],
  price: [80, 400],
  certificates: [400, 400],
  sellingPoint: [200, 120],
} as const

type ExtractionField = keyof typeof extractionLimits

function isExtractionField(value: unknown): value is ExtractionField {
  return typeof value === 'string' && Object.hasOwn(extractionLimits, value)
}

export const strategyDomain: Record<string, StudioDomain> = {
  'persona:generate': {
    inputs: persona, required: ['profile'],
    validate: validatePersona,
  },
  'persona:build': {
    inputs: personaConversation, required: ['profile'],
    validate: validatePersona,
  },
  'persona:profile': {
    inputs: personaConversation, required: ['profile'],
    validate: validatePersona,
  },
  'persona:intro': {
    inputs: personaConversation, required: ['profile'],
    validate: data => sections(data, personaIntro, 4000, 2),
  },
  'persona:rewrite': {
    inputs: [...persona, ...target], required: target,
    validate(data, input) {
      const record = exact(data, ['moduleId', 'fields'])
      if (!modules.includes(input.targetItemId) || record.moduleId !== input.targetItemId) invalid()
      let original: Record<string, unknown>
      try { original = JSON.parse(input.targetText) } catch { return invalid() }
      if (!original || typeof original !== 'object' || Array.isArray(original)) invalid()
      const keys = Object.keys(original)
      if (!keys.length || keys.length > 11) invalid()
      const out = sections(record.fields, keys, 4000, 2)
      if (keys.every((key, i) => normalized(value(original[key], 4000, 1)) === normalized(out[i]))) invalid()
      return out
    },
  },
  'product-hub:generate': {
    inputs: ['topic', 'platform', 'goal', 'productText', 'price', 'specs', 'certificates', 'sellingPoints', 'targetText'],
    required: ['productText'],
    validate(data, input) {
      const {points} = exact(data, ['points'])
      if (!Array.isArray(points) || points.length < 3 || points.length > 5) invalid()
      const suggestions: string[] = []
      const items = points.map(raw => {
        const point = exact(raw, ['suggestion', 'quote'])
        const suggestion = value(point.suggestion, 190)
        const quote = value(point.quote, 110, 2)
        if (/[\r\n]/.test(suggestion + quote) || !input.productText.includes(quote)) invalid()
        suggestions.push(suggestion)
        return `建议：${suggestion}\n原文：${quote}`
      })
      unique(suggestions)
      return items
    },
  },
  'product-hub:knowledge': {
    inputs: ['topic', 'platform', 'goal', 'productText', 'price', 'specs', 'certificates', 'sellingPoints'],
    required: ['productText'],
    validate(data) {
      const {document} = exact(data, ['document'])
      return [value(document, 9000, 120)]
    },
  },
  'product-hub:extract': {
    inputs: ['topic', 'platform', 'goal', 'productText'],
    required: ['productText'],
    validate(data, input) {
      const {fields} = exact(data, ['fields'])
      if (!Array.isArray(fields) || fields.length > 13) invalid()
      const singles = new Set<string>()
      const points = new Set<string>()
      const out: Array<{ field: ExtractionField; value: string; quote: string }> = []
      for (const raw of fields) {
        const item = exact(raw, ['field', 'value', 'quote'])
        if (!isExtractionField(item.field)) invalid()
        const field = item.field
        const [maxValue, maxQuote] = extractionLimits[field]
        const text = value(item.value, maxValue, 2)
        const quote = value(item.quote, maxQuote, 2)
        if (/[\r\n]/.test(quote) || !input.productText.includes(quote)) invalid()
        if (field === 'sellingPoint') {
          if (points.size >= 5) invalid()
          const key = normalized(text)
          if (points.has(key)) invalid()
          points.add(key)
        } else {
          if (singles.has(field)) invalid()
          singles.add(field)
        }
        out.push({ field, value: text, quote })
      }
      return [JSON.stringify({ fields: out })]
    },
  },
  'product-hub:insights': {
    inputs: ['topic', 'platform', 'goal', 'productText', 'targetText'],
    required: ['productText', 'targetText'],
    validate(data) {
      const record = closed(data, ['document', 'insightReport'])
      if (!Object.hasOwn(record, 'document')) invalid()
      const items = [value(record.document, 9000, 120)]
      if (Object.hasOwn(record, 'insightReport')) items.push(JSON.stringify(insightReport(record.insightReport)))
      return items
    },
  },
  'position:generate': {
    inputs: position, required: basics,
    validate: data => sections(data, chapters, 3000, 12),
  },
  'position:rewrite': {
    inputs: [...position, ...target], required: [...basics, ...target],
    validate(data, input) {
      const {chapterId, content} = exact(data, ['chapterId', 'content'])
      if (!chapters.includes(input.targetItemId) || chapterId !== input.targetItemId) invalid()
      const text = value(content, 6000, 12)
      if (normalized(text) === normalized(input.targetText) || /^\s*#{1,6}\s/m.test(text)) invalid()
      return [text]
    },
  },
}
