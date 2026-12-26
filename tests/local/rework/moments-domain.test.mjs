import assert from 'node:assert/strict'
import test from 'node:test'
import {
  IDEA_MAX_LENGTH,
  KIND_LABEL,
  MOMENTS_EXAMPLES,
  MOMENTS_TIPS,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/options.ts'
import {
  addPlanItem,
  buildMomentsDraftText,
  candidateKey,
  formatPlanDate,
  formatPlanDateLabel,
  formatSlotLabel,
  groupPlanByDate,
  isValidDateKey,
  isValidScheduleTime,
  momentsSummaryOf,
  momentsTitleOf,
  movePlanItemWithinDay,
  nextPlanItemId,
  nextSlotTime,
  normalizeMomentsDraft,
  removeCandidateById,
  removeScheduleById,
  removeSchedulesForSource,
  sortSchedules,
  startOfWeek,
  suggestTimeHint,
  syncAdoptedPlanBody,
  toDateKey,
  updateCandidateBody,
  updatePlanItemBody,
  updatePlanItemDate,
  updatePlanItemTimeHint,
  updateScheduleBodyForSource,
  updateScheduleTime,
  validRefId,
  weekRange,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/model.ts'
import {
  buildMomentsPlanMarkdown,
  momentsPlanFilename,
} from '../../../plugins/workbench-brand/src/client/studios/restored/moments/export.ts'

const PRODUCTS = [{ id: 'p1', label: '春茶礼盒', version: 'v2' }]
const PERSONAS = [{ id: 'a1', label: '茶店老板' }]

test('moments static copy stays separate from real drafts/history', () => {
  assert.equal(IDEA_MAX_LENGTH, 1200)
  assert.equal(MOMENTS_TIPS.length, 3)
  assert.equal(MOMENTS_EXAMPLES.length, 3)
  assert.deepEqual(KIND_LABEL, { daily: '日常分享', opinion: '观点表达', manual: '手动文案' })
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

test('plan dates format as local day labels and time hints are free text', () => {
  assert.equal(formatPlanDate('2026-12-25'), '12月25日')
  assert.equal(formatPlanDateLabel('2026-12-25'), '12月25日 · 周五')
  assert.equal(formatPlanDateLabel('2026-12-26'), '12月26日 · 周六')
  assert.equal(formatPlanDateLabel('bad'), 'bad')
  assert.equal(suggestTimeHint([]), '20:00')
  assert.equal(suggestTimeHint(['20:00']), '20:30')
  assert.equal(suggestTimeHint(['20:00', '20:30', '21:00', '21:30', '22:00']), '20:00')
})

test('new-shape normalization trims, caps, assigns stable ids and validates refs', () => {
  const normalized = normalizeMomentsDraft({
    idea: '  ' + '想'.repeat(1300),
    personaRefId: 'a1',
    productRefId: 'missing',
    candidates: [
      {
        id: 'c-daily',
        batchId: 'batch-1',
        kind: 'daily',
        body: '  日常正文  ',
        source: { kind: 'ai', runId: 'run-1', sessionId: 'sess-1', turn: 1, seq: 2 },
      },
      { batchId: 'batch-1', kind: 'opinion', body: '观点正文' },
      { batchId: 'batch-1', kind: 'manual', body: '第三种被丢弃' },
    ],
    schedules: [
      {
        id: 'plan-1',
        sourceKey: 'c-daily',
        kind: 'daily',
        body: ' 计划一 ',
        date: '2026-12-25',
        timeHint: ' 20:00 ',
        origin: 'ai',
        source: { kind: 'ai', runId: 'run-1', sessionId: 'sess-1' },
      },
      { id: 'plan-1', sourceKey: 'dup', kind: 'daily', body: '重复 id', date: '2026-12-26', timeHint: '20:00' },
      { id: 'plan-2', sourceKey: 'x', kind: 'unknown', body: '计划二', scheduledAt: '2026-12-27T09:30' },
      { id: 'plan-3', kind: 'manual', body: '坏日期', scheduledAt: '2026-12-27 09:30' },
      { id: 'plan-4', kind: 'manual', body: '   ', date: '2026-12-27', timeHint: '20:00' },
    ],
  }, PRODUCTS, PERSONAS)
  assert.equal(normalized.idea.length, 1200)
  assert.equal(normalized.personaRefId, 'a1')
  assert.equal(normalized.productRefId, '')
  assert.deepEqual(normalized.candidates, [
    {
      id: 'c-daily',
      batchId: 'batch-1',
      kind: 'daily',
      body: '日常正文',
      source: { kind: 'ai', runId: 'run-1', sessionId: 'sess-1', turn: 1, seq: 2 },
    },
    { id: 'batch-1:opinion', batchId: 'batch-1', kind: 'opinion', body: '观点正文' },
  ])
  assert.deepEqual(normalized.schedules, [
    {
      id: 'plan-1',
      sourceKey: 'c-daily',
      kind: 'daily',
      body: '计划一',
      date: '2026-12-25',
      timeHint: '20:00',
      origin: 'ai',
      source: { kind: 'ai', runId: 'run-1', sessionId: 'sess-1' },
    },
    {
      id: 'plan-2',
      sourceKey: 'x',
      kind: 'manual',
      body: '计划二',
      date: '2026-12-27',
      timeHint: '09:30',
      origin: 'manual',
    },
  ])
  const empty = normalizeMomentsDraft({ idea: '', candidates: [{ kind: 'daily', body: '无批次' }] }, [], [])
  assert.equal(empty.candidates[0].batchId, 'legacy-batch')
  assert.equal(empty.candidates[0].id, 'legacy-batch:daily')
})

test('legacy drafts map read-only into idea and date-based plan without reviving candidates', () => {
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
    { id: 'legacy-c1', sourceKey: '', kind: 'manual', body: '旧文案', date: '2026-12-20', timeHint: '20:00', origin: 'manual' },
    { id: 'legacy-c2', sourceKey: '', kind: 'manual', body: '坏日期', date: today, timeHint: '20:00', origin: 'manual' },
    { id: 'legacy-plan-p2', sourceKey: '', kind: 'manual', body: '旧选题', date: '2026-12-23', timeHint: '20:00', origin: 'manual' },
  ])
  const fallbackIdea = normalizeMomentsDraft({ config: { coreTasks: '旧任务素材' } }, [], [])
  assert.equal(fallbackIdea.idea, '旧任务素材')
  assert.equal(validRefId(PERSONAS, 'a1'), 'a1')
  assert.equal(validRefId(PERSONAS, 'none'), '')
})

test('candidate edit, adoption removal and plan edits are isolated by stable id', () => {
  const candidates = [
    { id: 'c-daily', batchId: 'b1', kind: 'daily', body: '甲' },
    { id: 'c-opinion', batchId: 'b1', kind: 'opinion', body: '乙' },
  ]
  assert.equal(candidateKey(candidates[0]), 'c-daily')
  assert.equal(candidateKey({ batchId: 'b1', kind: 'daily', body: '旧' }), 'b1:daily')
  const nextCandidates = updateCandidateBody(candidates, 'c-daily', '甲改')
  assert.equal(nextCandidates[0].body, '甲改')
  assert.equal(nextCandidates[1], candidates[1])
  assert.deepEqual(removeCandidateById(candidates, 'c-daily').map((item) => item.id), ['c-opinion'])

  const schedules = [
    { id: 'plan-1', sourceKey: 'c-daily', kind: 'daily', body: '甲', date: '2026-12-25', timeHint: '20:00', origin: 'manual' },
    { id: 'plan-2', sourceKey: 'c-opinion', kind: 'opinion', body: '乙', date: '2026-12-24', timeHint: '21:00', origin: 'manual' },
  ]
  const synced = updateScheduleBodyForSource(schedules, 'c-daily', '甲改')
  assert.equal(synced[0].body, '甲改')
  assert.equal(synced[1], schedules[1])
  assert.deepEqual(removeSchedulesForSource(schedules, 'c-daily').map((item) => item.id), ['plan-2'])

  // Only plan items still carrying the candidate's previous body are synced.
  const diverged = [
    { ...schedules[0], body: '手动改过' },
    { ...schedules[1] },
  ]
  const untouched = syncAdoptedPlanBody(diverged, 'c-daily', '甲', '甲改')
  assert.equal(untouched[0].body, '手动改过')
  assert.equal(syncAdoptedPlanBody(schedules, 'c-daily', '甲', '甲改')[0].body, '甲改')

  const moved = updatePlanItemDate(schedules, 'plan-1', '2026-12-28')
  assert.equal(moved[0].date, '2026-12-28')
  assert.equal(moved[0].id, 'plan-1')
  assert.equal(moved[1].date, '2026-12-24')
  assert.deepEqual(updatePlanItemDate(schedules, 'plan-1', 'bad'), schedules)
  const hinted = updatePlanItemTimeHint(schedules, 'plan-1', '  晚饭后  ')
  assert.equal(hinted[0].timeHint, '晚饭后')
  assert.equal(hinted[0].id, 'plan-1')
  const edited = updatePlanItemBody(schedules, 'plan-1', '  新正文  ')
  assert.equal(edited[0].body, '新正文')
  assert.deepEqual(updatePlanItemBody(schedules, 'plan-1', '   '), schedules)
  const legacyTime = updateScheduleTime(schedules, 'plan-1', '2026-12-28T09:30')
  assert.equal(legacyTime[0].date, '2026-12-28')
  assert.equal(legacyTime[0].timeHint, '09:30')
  assert.deepEqual(updateScheduleTime(schedules, 'plan-1', 'bad'), schedules)
  assert.deepEqual(removeScheduleById(schedules, 'plan-2').map((item) => item.id), ['plan-1'])
  assert.deepEqual(sortSchedules(schedules).map((item) => item.id), ['plan-2', 'plan-1'])
  assert.equal(schedules[0].id, 'plan-1', 'sorting does not mutate the source list')
})

test('plan items keep stable ids across normalization, date moves and reorder', () => {
  const plan = [
    {
      id: 'plan-1',
      sourceKey: 'c-daily',
      kind: 'daily',
      body: '甲',
      date: '2026-12-25',
      timeHint: '20:00',
      origin: 'ai',
      source: { kind: 'ai', runId: 'run-1', sessionId: 'sess-1' },
    },
    { id: 'plan-2', sourceKey: 'c-opinion', kind: 'opinion', body: '乙', date: '2026-12-25', timeHint: '21:00', origin: 'manual' },
    { id: 'plan-3', sourceKey: '', kind: 'manual', body: '丙', date: '2026-12-26', timeHint: '09:00', origin: 'manual' },
  ]
  const moved = updatePlanItemDate(plan, 'plan-1', '2026-12-27')
  assert.equal(moved[0].id, 'plan-1')
  assert.equal(moved[0].body, '甲')
  assert.deepEqual(moved[0].source, plan[0].source)
  assert.deepEqual(groupPlanByDate(moved).map((day) => [day.id, day.date, day.items.map((item) => item.id)]), [
    ['day:2026-12-25', '2026-12-25', ['plan-2']],
    ['day:2026-12-26', '2026-12-26', ['plan-3']],
    ['day:2026-12-27', '2026-12-27', ['plan-1']],
  ])
  const reordered = movePlanItemWithinDay(plan, 'plan-2', -1)
  assert.deepEqual(reordered.map((item) => item.id), ['plan-2', 'plan-1', 'plan-3'])
  assert.deepEqual(reordered.map((item) => item.body), ['乙', '甲', '丙'])
  assert.deepEqual(movePlanItemWithinDay(plan, 'plan-1', -1).map((item) => item.id), ['plan-1', 'plan-2', 'plan-3'])
  assert.deepEqual(movePlanItemWithinDay(plan, 'plan-3', 1).map((item) => item.id), ['plan-1', 'plan-2', 'plan-3'])

  const normalized = normalizeMomentsDraft({ idea: 'x', schedules: moved }, [], [])
  assert.deepEqual(normalized.schedules.map((item) => item.id), ['plan-1', 'plan-2', 'plan-3'])
  assert.deepEqual(normalized.schedules[0].source, plan[0].source)
  assert.equal(normalized.schedules[0].date, '2026-12-27')
  assert.equal(nextPlanItemId(plan), 'plan-4')
  assert.equal(nextPlanItemId([]), 'plan-1')
  assert.deepEqual(addPlanItem(plan, { ...plan[0], id: 'plan-1' }).map((item) => item.id), ['plan-1', 'plan-2', 'plan-3'])
  assert.deepEqual(addPlanItem(plan, { ...plan[0], id: 'plan-4' }).map((item) => item.id), ['plan-1', 'plan-2', 'plan-3', 'plan-4'])
})

test('moments draft title, summary and handoff text follow date-grouped plan', () => {
  const draft = {
    idea: '今天的小事',
    personaRefId: '',
    productRefId: '',
    candidates: [
      { id: 'c1', batchId: 'b1', kind: 'daily', body: '日常候选' },
      { id: 'c2', batchId: 'b1', kind: 'opinion', body: '观点候选' },
    ],
    schedules: [
      { id: 's2', sourceKey: 'c2', kind: 'opinion', body: '观点候选', date: '2026-12-26', timeHint: '21:00', origin: 'manual' },
      { id: 's1', sourceKey: 'c1', kind: 'daily', body: '日常候选', date: '2026-12-25', timeHint: '20:00', origin: 'manual' },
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
    '发布计划（手动发布，不自动发送）：',
    '12月25日 · 周五',
    '- 20:00 · 日常分享：日常候选',
    '12月26日 · 周六',
    '- 21:00 · 观点表达：观点候选',
  ])
})

test('whole-plan Markdown export contains only written plan content and no editor controls', () => {
  const plan = [
    { id: 's2', sourceKey: 'c2', kind: 'opinion', body: '观点候选', date: '2026-12-26', timeHint: '21:00', origin: 'manual' },
    { id: 's1', sourceKey: 'c1', kind: 'daily', body: '日常候选', date: '2026-12-25', timeHint: '20:00', origin: 'manual' },
    { id: 's3', sourceKey: '', kind: 'manual', body: '无时间建议', date: '2026-12-25', timeHint: '', origin: 'manual' },
  ]
  const markdown = buildMomentsPlanMarkdown(plan)
  assert.equal(markdown, [
    '# 朋友圈发布计划',
    '',
    '## 2026-12-25',
    '',
    '### 20:00 · 日常分享',
    '',
    '日常候选',
    '',
    '### 手动文案',
    '',
    '无时间建议',
    '',
    '## 2026-12-26',
    '',
    '### 21:00 · 观点表达',
    '',
    '观点候选',
    '',
  ].join('\n'))
  for (const forbidden of ['复制', '指哪改', '编辑', '下载', '撤销', '移除', '采纳', '加入计划']) {
    assert.equal(markdown.includes(forbidden), false, forbidden)
  }
  assert.equal(buildMomentsPlanMarkdown([]), '# 朋友圈发布计划\n')
  assert.equal(momentsPlanFilename(new Date(2026, 11, 26)), '朋友圈发布计划-2026-12-26.md')
})
