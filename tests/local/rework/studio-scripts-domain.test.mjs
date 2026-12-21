import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { scriptsDomain } from '../../../shared/studio-domains/scripts.ts'
import { STUDIO_ACTIONS } from '../../../shared/studio-actions.ts'

test('script and moments pages bind all seven contracts and only use the thin studio entry', () => {
  const actions = STUDIO_ACTIONS.filter(a => a.kind === 'skill-ai' && ['live-script', 'video-script', 'moments'].includes(a.pageId))
  assert.equal(actions.length, 7)
  assert.deepEqual(Object.keys(scriptsDomain).sort(), actions.map(a => a.actionId).sort())
  for (const action of actions) {
    const domain = scriptsDomain[action.actionId]
    assert.equal(new Set(domain.inputs).size, domain.inputs.length)
    assert.ok(domain.required.every(k => domain.inputs.includes(k)))
    const source = readFileSync(new URL(`../../../studio-skills/${action.skillName}/SKILL.md`, import.meta.url), 'utf8').replaceAll('\r\n', '\n')
    assert.ok(source.startsWith(`---\nname: ${action.skillName}\n`))
    assert.ok(source.includes(`\nversion: ${action.skillVersion}\n---\n`))
    for (const value of [null, {}, [], { error: '缺少资料' }]) assert.throws(() => domain.validate(value, {}), /INVALID_OUTPUT/)
  }
  for (const name of ['script-lab', 'moments']) {
    const page = readFileSync(new URL(`../../../plugins/workbench-brand/src/client/studios/restored/${name}.tsx`, import.meta.url), 'utf8')
    assert.match(page, /submitStudioAction\(adapter, input/)
    assert.match(page, /studioBinding\(/)
    assert.doesNotMatch(page, /adapter\.submit\(|presetId:|outputHint|parseMomentsOutcome|parseScriptSections/)
  }
})

for (const [page, detail] of [['video-script', 'visual'], ['live-script', 'action']]) {
  test(`${page}: whole scripts preserve row boundaries and require mode-specific, distinct segments`, () => {
    const { validate } = scriptsDomain[`${page}:generate`]
    const input = { topic: '雨衣收纳', durationSec: '30' }
    const first = { name: '开场', purpose: '提出问题', spoken: '下雨后，\n雨衣放哪里？', [detail]: '展示雨衣' }
    const second = { ...first, name: '示范', spoken: '先把水抖掉，再挂好。' }
    const segments = [first, second]
    assert.deepEqual(validate({ segments }, input).map(JSON.parse), segments)
    for (const bad of [[], [first], [first, { ...first, spoken: '下雨后雨衣放哪里!' }],
      [first, { ...second, [detail]: '' }], [first, { ...second, mediaUrl: 'fake' }],
      [first, { ...second, name: '字'.repeat(121) }], Array(31).fill(first)]) {
      assert.throws(() => validate({ segments: bad }, input), /INVALID_OUTPUT/)
    }
  })
  test(`${page}: rewrite verifies the selected ID and allows only a changed spoken field`, () => {
    const { validate } = scriptsDomain[`${page}:rewrite`]
    const input = { targetItemId: 'row-1', targetText: '打开收纳袋。' }
    const candidate = { targetItemId: 'row-1', spoken: '先拉开袋子的拉链。' }
    assert.deepEqual(validate(candidate, input), [candidate.spoken])
    for (const bad of [{ targetItemId: 'row-2' }, { spoken: '打开收纳袋！' }, { [detail]: '改动作' }, { spoken: null }]) {
      assert.throws(() => validate({ ...candidate, ...bad }, input), /INVALID_OUTPUT/)
    }
  })
}

const week = { weekStart: '2026-12-28', weekEnd: '2027-01-03', topic: '雨衣', perWeek: '2', splitByDay: 'false', perDay: '1/0/0/0/0/0/1' }
const first = { date: week.weekStart, topic: '清洗', body: '清洗前先读洗标。', contentDirection: '方法', captureSuggestion: '展示洗标' }
const last = { ...first, date: week.weekEnd, topic: '收纳', body: '收纳前先彻底晾干。' }

test('weekly moments enforce calendar, configured frequency, complete copy and no publishing claims as fields', () => {
  const { validate } = scriptsDomain['moments:generate']
  const posts = [first, last]
  const split = { ...week, splitByDay: 'true', perWeek: '7' }
  for (const input of [week, split]) {
    assert.deepEqual(validate({ posts }, input).map(JSON.parse), posts)
    for (const bad of [{ posts: [first] }, { posts, sent: true }, { posts: [first, { ...last, body: first.body }] },
      { posts: [first, { ...last, date: '2027-01-04' }] }, { posts: [first, { ...last, captureSuggestion: null }] }]) {
      assert.throws(() => validate(bad, input), /INVALID_OUTPUT/)
    }
  }
  assert.throws(() => validate({ posts }, { ...week, weekEnd: '2027-01-02' }), /INVALID_OUTPUT/)
  assert.throws(() => validate({ posts }, { ...split, perDay: '1/1/0/0/0/0/0' }), /INVALID_OUTPUT/)
})

test('weekly revision needs the matching week ID and same calendar rules', () => {
  const { validate } = scriptsDomain['moments:rewrite']
  const input = { ...week, targetItemId: `moments:week:${week.weekStart}`, revision: '结尾写收纳', targetText: '原有计划' }
  const result = { targetItemId: input.targetItemId, posts: [first, last] }
  assert.equal(validate(result, input).length, 2)
  assert.throws(() => validate({ ...result, targetItemId: 'wrong' }, input), /INVALID_OUTPUT/)
  assert.throws(() => validate({ ...result, posts: [first] }, input), /INVALID_OUTPUT/)
})

test('daily copy cannot change a different date or include calendar changes', () => {
  const { validate } = scriptsDomain['moments:day']
  const input = { ...week, date: first.date }
  const result = { date: first.date, topic: first.topic, body: first.body }
  assert.deepEqual(validate(result, input).map(JSON.parse), [result])
  for (const bad of [first, { ...result, body: ' ' }, { ...result, date: last.date }, { ...result, scheduled: true }]) {
    assert.throws(() => validate(bad, input), /INVALID_OUTPUT/)
  }
})
