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
  'product-hub:insights': {
    inputs: ['topic', 'platform', 'goal', 'productText', 'targetText'],
    required: ['productText', 'targetText'],
    validate(data) {
      const {document} = exact(data, ['document'])
      return [value(document, 9000, 120)]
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
