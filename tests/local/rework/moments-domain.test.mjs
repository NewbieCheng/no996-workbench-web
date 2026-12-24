import assert from 'node:assert/strict'
import test from 'node:test'
import {
  IDEA_MAX_LENGTH,
  KIND_LABEL,
  MOMENTS_EXAMPLES,
  MOMENTS_TIPS,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/options.ts'
import {
  buildMomentsDraftText,
  candidateKey,
  formatSlotLabel,
  isValidDateKey,
  isValidScheduleTime,
  momentsSummaryOf,
  momentsTitleOf,
  nextSlotTime,
  normalizeMomentsDraft,
  removeScheduleById,
  removeSchedulesForSource,
  sortSchedules,
  startOfWeek,
  toDateKey,
  updateCandidateBody,
  updateScheduleBodyForSource,
  updateScheduleTime,
  validRefId,
  weekRange,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/model.ts'

const PRODUCTS = [{ id: 'p1', label: '春茶礼盒', version: 'v2' }]
const PERSONAS = [{ id: 'a1', label: '茶店老板' }]

test('moments static copy stays separate from real drafts/history', () => {
  assert.equal(IDEA_MAX_LENGTH, 1200)
  assert.equal(MOMENTS_TIPS.length, 3)
  assert.equal(MOMENTS_EXAMPLES.length, 3)
  assert.deepEqual(KIND_LABEL, { daily: '日常分享', opinion: '观点表达', manual: '已采纳文案' })
  assert.match(MOMENTS_EXAMPLES[0], /固定步骤/)
})

test('week range is a Monday-to-Sunday local week across month/year boundaries', () => {
  const tuesday = new Date(2026, 11, 24, 15, 30)
  const sunday = new Date(2026, 11, 27, 23, 59)
  const monday = new Date(2026, 11, 21, 0, 1)
  for (const day of [tuesday, sunday, monday]) {
    assert.equal(toDateKey(startOfWeek(day)), '2026-12-21')
    const range = weekRange(day)
    assert.equal(range.weekStart, '2026-12-21')
    assert.equal(range.weekEnd, '2026-12-27')
    assert.deepEqual(range.dates, [
      '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24',
      '2026-12-25', '2026-12-26', '2026-12-27',
    ])
  }
  const newYearWeek = weekRange(new Date(2026, 0, 1))
  assert.equal(newYearWeek.weekStart, '2025-12-29')
  assert.equal(newYearWeek.weekEnd, '2026-01-04')
  assert.equal(isValidDateKey('2026-02-30'), false)
  assert.equal(isValidDateKey('2028-02-29'), true)
  assert.equal(isValidDateKey('2026-2-3'), false)
  assert.equal(isValidScheduleTime('2026-12-24T20:00'), true)
  assert.equal(isValidScheduleTime('2026-12-24 20:00'), false)
})

test('next publish slot is 20:00 and skips taken slots', () => {
  const first = nextSlotTime([])
  assert.match(first, /^\d{4}-\d{2}-\d{2}T20:00$/)
  const second = nextSlotTime([first])
  const third = nextSlotTime([first, second])
  assert.equal(new Set([first, second, third]).size, 3)
  assert.ok(second > first)
  assert.ok(third > second)
  assert.match(formatSlotLabel('2026-12-24T20:05'), /^12月24日 20:05$/)
  assert.equal(formatSlotLabel('not-a-slot'), 'not-a-slot')
})

test('new-shape normalization trims, caps candidates/schedules and validates refs', () => {
  const normalized = normalizeMomentsDraft({
    idea: '  ' + '想'.repeat(1300),
    personaRefId: 'a1',
    productRefId: 'missing',
    candidates: [
      { batchId: 'batch-1', kind: 'daily', body: '  日常正文  ' },
      { batchId: 'batch-1', kind: 'opinion', body: '观点正文' },
      { batchId: 'batch-1', kind: 'manual', body: '第三种被丢弃' },
    ],
    schedules: [
      { id: 's1', sourceKey: 'batch-1:daily', kind: 'daily', body: ' 安排一 ', scheduledAt: '2026-12-25T20:00' },
      { id: 's1', sourceKey: 'dup', kind: 'daily', body: '重复 id', scheduledAt: '2026-12-26T20:00' },
      { id: 's2', sourceKey: 'x', kind: 'unknown', body: '安排二', scheduledAt: '2026-12-27T09:30' },
      { id: 's3', kind: 'manual', body: '坏时间', scheduledAt: '2026-12-27 09:30' },
      { id: 's4', kind: 'manual', body: '   ', scheduledAt: '2026-12-27T09:30' },
    ],
  }, PRODUCTS, PERSONAS)
  assert.equal(normalized.idea.length, 1200)
  assert.equal(normalized.personaRefId, 'a1')
  assert.equal(normalized.productRefId, '')
  assert.deepEqual(normalized.candidates, [
    { batchId: 'batch-1', kind: 'daily', body: '日常正文' },
    { batchId: 'batch-1', kind: 'opinion', body: '观点正文' },
  ])
  assert.deepEqual(normalized.schedules, [
    { id: 's1', sourceKey: 'batch-1:daily', kind: 'daily', body: '安排一', scheduledAt: '2026-12-25T20:00' },
    { id: 's2', sourceKey: 'x', kind: 'manual', body: '安排二', scheduledAt: '2026-12-27T09:30' },
  ])
  const empty = normalizeMomentsDraft({ idea: '', candidates: [{ kind: 'daily', body: '无批次' }] }, [], [])
  assert.equal(empty.candidates[0].batchId, 'legacy-batch')
})

test('legacy drafts map read-only into idea and schedules without reviving candidates', () => {
  const today = toDateKey(new Date())
  const mapped = normalizeMomentsDraft({
    config: { businessPurpose: '  旧素材  ', productRefId: 'p1', personaRefId: 'nope' },
    copyItems: [
      { id: 'c1', date: '2026-12-20', body: ' 旧文案 ' },
      { id: 'c1', date: '2026-12-21', body: '重复' },
      { id: 'c2', date: '2026-13-40', body: '坏日期' },
    ],
    planItems: [
      { id: 'p1', date: '2026-12-22', topic: '旧文案' },
      { id: 'p2', date: '2026-12-23', topic: '旧选题' },
    ],
  }, PRODUCTS, PERSONAS)
  assert.equal(mapped.idea, '  旧素材  ')
  assert.equal(mapped.productRefId, 'p1')
  assert.equal(mapped.personaRefId, '')
  assert.deepEqual(mapped.candidates, [])
  assert.deepEqual(mapped.schedules, [
    { id: 'legacy-c1', sourceKey: '', kind: 'manual', body: '旧文案', scheduledAt: '2026-12-20T20:00' },
    { id: 'legacy-c2', sourceKey: '', kind: 'manual', body: '坏日期', scheduledAt: `${today}T20:00` },
    { id: 'legacy-plan-p2', sourceKey: '', kind: 'manual', body: '旧选题', scheduledAt: '2026-12-23T20:00' },
  ])
  const fallbackIdea = normalizeMomentsDraft({ config: { coreTasks: '旧任务素材' } }, [], [])
  assert.equal(fallbackIdea.idea, '旧任务素材')
  assert.equal(validRefId(PERSONAS, 'a1'), 'a1')
  assert.equal(validRefId(PERSONAS, 'none'), '')
})

test('candidate edit, adoption removal and schedule time edits are isolated by key/id', () => {
  const candidates = [
    { batchId: 'b1', kind: 'daily', body: '甲' },
    { batchId: 'b1', kind: 'opinion', body: '乙' },
  ]
  const key = candidateKey(candidates[0])
  assert.equal(key, 'b1:daily')
  assert.equal(candidateKey(candidates[1]), 'b1:opinion')
  const nextCandidates = updateCandidateBody(candidates, key, '甲改')
  assert.equal(nextCandidates[0].body, '甲改')
  assert.equal(nextCandidates[1], candidates[1])

  const schedules = [
    { id: 's1', sourceKey: 'b1:daily', kind: 'daily', body: '甲', scheduledAt: '2026-12-25T20:00' },
    { id: 's2', sourceKey: 'b1:opinion', kind: 'opinion', body: '乙', scheduledAt: '2026-12-24T20:00' },
  ]
  const synced = updateScheduleBodyForSource(schedules, 'b1:daily', '甲改')
  assert.equal(synced[0].body, '甲改')
  assert.equal(synced[1], schedules[1])
  assert.deepEqual(removeSchedulesForSource(schedules, 'b1:daily').map((item) => item.id), ['s2'])

  const moved = updateScheduleTime(schedules, 's1', '2026-12-28T09:30')
  assert.equal(moved[0].scheduledAt, '2026-12-28T09:30')
  assert.equal(moved[1].scheduledAt, '2026-12-24T20:00')
  const unchanged = updateScheduleTime(schedules, 's1', 'bad')
  assert.deepEqual(unchanged, schedules)
  assert.notEqual(unchanged, schedules)
  assert.deepEqual(removeScheduleById(schedules, 's2').map((item) => item.id), ['s1'])
  assert.deepEqual(sortSchedules(schedules).map((item) => item.id), ['s2', 's1'])
  assert.deepEqual(sortSchedules(schedules).map((item) => item.id), ['s2', 's1'])
  assert.equal(schedules[0].id, 's1', 'sorting does not mutate the source list')
})

test('moments draft title, summary and handoff text follow schedules/candidates', () => {
  const draft = {
    idea: '今天的小事',
    personaRefId: '',
    productRefId: '',
    candidates: [
      { batchId: 'b1', kind: 'daily', body: '日常候选' },
      { batchId: 'b1', kind: 'opinion', body: '观点候选' },
    ],
    schedules: [
      { id: 's2', sourceKey: 'b1:opinion', kind: 'opinion', body: '观点候选', scheduledAt: '2026-12-26T20:00' },
      { id: 's1', sourceKey: 'b1:daily', kind: 'daily', body: '日常候选', scheduledAt: '2026-12-25T20:00' },
    ],
  }
  assert.equal(momentsTitleOf(draft), '朋友圈 · 今天的小事')
  assert.equal(momentsTitleOf({ ...draft, idea: '   ' }), '朋友圈快捷创作草稿')
  assert.equal(momentsSummaryOf(draft), '2 条待发布安排')
  const text = buildMomentsDraftText({
    idea: draft.idea,
    persona: PERSONAS[0],
    product: PRODUCTS[0],
    candidates: draft.candidates,
    schedules: draft.schedules,
  })
  assert.deepEqual(text.split('\n'), [
    '朋友圈快捷创作 · 本地草稿',
    '素材输入：今天的小事',
    '人设：茶店老板',
    '产品：春茶礼盒',
    '',
    '日常分享（候选）：',
    '日常候选',
    '',
    '观点表达（候选）：',
    '观点候选',
    '',
    '发布安排（手动发布）：',
    '- 12月25日 20:00 · 日常分享：日常候选',
    '- 12月26日 20:00 · 观点表达：观点候选',
  ])
})
