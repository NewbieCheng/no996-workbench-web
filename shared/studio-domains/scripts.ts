import type { StudioDomain } from '../studio-domain.ts'

type Row = Record<string, string>

function invalid(reason: string): never {
  throw Error(`INVALID_OUTPUT：${reason}，原稿已保留`)
}

function object(value: unknown, keys: string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value) ||
      Object.keys(value).length !== keys.length || !keys.every(k => Object.hasOwn(value, k))) {
    invalid('结果字段与动作不符')
  }
  return value as Record<string, unknown>
}

function row(value: unknown, limits: Record<string, number>): Row {
  const record = object(value, Object.keys(limits))
  const result: Row = {}
  for (const [field, limit] of Object.entries(limits)) {
    const text = record[field]
    if (typeof text !== 'string' || !text.trim() || text.trim().length > limit) invalid(`${field} 为空或过长`)
    result[field] = text.trim()
  }
  return result
}

function unique(values: string[]) {
  const keys = values.map(value => value.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, ''))
  if (keys.includes('') || new Set(keys).size !== keys.length) invalid('内容为空、重复或未实质改写')
}

// One canonical item per UI card. The page decodes these trusted rows, never model prose.
function cards(rows: Row[]) {
  return rows.map(item => JSON.stringify(item))
}

const common = ['topic', 'productText', 'personaText', 'platform', 'goal']
const target = ['targetItemId', 'targetText']

function script(live: boolean, rewrite: boolean): StudioDomain {
  return {
    inputs: [...common, 'durationSec', 'durationLabel', 'structureId', 'structureNames', 'customStructure', 'intro',
      'audience', 'sellingPoints', 'pain', 'strength', 'strengthLabel', 'mustWords', 'bannedWords', 'refGood',
      'refCompetitor', 'offer', 'personaOn', ...(live ? ['interactionNodes', 'products'] : []),
      ...(rewrite ? [...target, 'targetName', 'targetPurpose', live ? 'targetAction' : 'targetVisual', 'currentSegments'] : [])],
    required: rewrite ? target : ['topic', 'durationSec'],
    validate(data, input) {
      if (rewrite) {
        const result = row(data, { targetItemId: 160, spoken: 20000 })
        if (!input.targetText || result.targetItemId !== input.targetItemId) invalid('改写目标不匹配')
        unique([input.targetText, result.spoken])
        return [result.spoken]
      }
      const { segments } = object(data, ['segments'])
      if (!Array.isArray(segments) || segments.length < 2 || segments.length > 30) invalid('脚本应有 2 至 30 段')
      const rows = segments.map(value => row(value, { name: 120, purpose: 300, spoken: 20000, [live ? 'action' : 'visual']: 2000 }))
      unique(rows.map(item => item.spoken))
      return cards(rows)
    },
  }
}

function week(input: Row) {
  const start = new Date(`${input.weekStart}T00:00:00Z`)
  if (start.getUTCDay() !== 1) invalid('周期起点不是周一')
  const dates = Array.from({ length: 7 }, (_, i) => new Date(+start + i * 86400000).toISOString().slice(0, 10))
  if (dates[0] !== input.weekStart || dates[6] !== input.weekEnd) invalid('周计划日期区间不符')
  return dates
}

function moments(mode: 'generate' | 'day' | 'rewrite'): StudioDomain {
  const day = mode === 'day'
  const additions = day ? ['date'] : mode === 'rewrite' ? [...target, 'revision'] : []
  return {
    inputs: [...common, 'mode', 'activityName', 'businessPurpose', 'coreTasks', 'splitByDay', 'perWeek', 'perDay',
      'weekStart', 'weekEnd', ...additions, ...(day ? ['copyTopic', 'dayPlan'] : [])],
    required: ['topic', 'weekStart', 'weekEnd', ...additions, ...(day ? [] : ['splitByDay', 'perWeek', 'perDay'])],
    validate(data, input) {
      const dates = week(input)
      if (day) {
        const copy = row(data, { date: 10, topic: 120, body: 5000 })
        if (!dates.includes(copy.date) || copy.date !== input.date) invalid('文案不是所选日期')
        unique([copy.body])
        return cards([copy])
      }
      const result = object(data, mode === 'rewrite' ? ['targetItemId', 'posts'] : ['posts'])
      if (mode === 'rewrite' && (input.targetItemId !== `moments:week:${input.weekStart}` ||
          result.targetItemId !== input.targetItemId)) invalid('重排目标不是本周')
      if (!['true', 'false'].includes(input.splitByDay) || !/^[0-4](\/[0-4]){6}$/.test(input.perDay)) invalid('无效发布节奏')
      const byDay = input.splitByDay === 'true'
      const counts = input.perDay.split('/').map(Number)
      const count = byDay ? counts.reduce((sum, n) => sum + n, 0) : Number(input.perWeek)
      if (!Array.isArray(result.posts) || result.posts.length !== count || count < 1 || count > 28) invalid('周计划数量不匹配')
      const rows = result.posts.map(value => row(value, { date: 10, topic: 120, contentDirection: 80, captureSuggestion: 200, body: 5000 }))
      for (const post of rows) {
        const index = dates.indexOf(post.date)
        if (index < 0 || (byDay && --counts[index] < 0)) invalid('排期越界或每日数量不匹配')
      }
      unique(rows.map(item => item.body))
      return cards(rows)
    },
  }
}

export const scriptsDomain: Record<string, StudioDomain> = {
  'video-script:generate': script(false, false),
  'video-script:rewrite': script(false, true),
  'live-script:generate': script(true, false),
  'live-script:rewrite': script(true, true),
  'moments:generate': moments('generate'),
  'moments:rewrite': moments('rewrite'),
  'moments:day': moments('day'),
}
