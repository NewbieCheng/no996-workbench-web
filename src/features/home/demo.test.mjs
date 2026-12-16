import assert from 'node:assert/strict'
import test from 'node:test'
import { filenames, getMember, handoffs, initialCopy, members, memberStatus } from './demo.ts'
import { daylight } from '../../app/daylight.ts'

test('手动明暗覆盖时钟，自动在 06:00 和 19:00 联动页面主题', () => {
  const at = (hour, minute, mode) => daylight(new Date(2026, 5, 21, hour, minute), mode)
  assert.equal(at(5, 59).dark, true)
  assert.equal(at(6, 0).dark, false)
  assert.equal(at(18, 59).dark, false)
  assert.equal(at(19, 0).dark, true)
  assert.deepEqual(at(23, 0, 'light'), at(12, 0))
  assert.deepEqual(at(12, 0, 'dark'), at(0, 0))
})

test('海岛按本地时间渐变，跨午夜不跳色', () => {
  const at = (hour, minute = 0) => daylight(new Date(2026, 5, 21, hour, minute))
  assert.equal(at(6, 45).gold, 1)
  assert.equal(at(12).day, 1)
  assert.equal(at(18).gold, 1)
  assert.equal(at(22).night, 1)
  assert.ok(at(5, 45).night > at(6).night)
  assert.ok(at(19).night > at(18, 45).night)
  assert.ok(Math.abs(at(23, 59).moonArc - at(0).moonArc) < 0.002)
  let prev = at(0)
  for (let minute = 1; minute <= 1440; minute++) {
    const light = at(0, minute)
    for (const key of ['day', 'gold', 'night']) {
      assert.ok(light[key] >= 0 && light[key] <= 1)
      assert.ok(Math.abs(prev[key] - light[key]) < 0.02)
    }
    prev = light
  }
})

test('七个海岛工位与角色顺序一致，所有交接都有真实样例接收人', () => {
  assert.deepEqual(
    members.map((m) => m.id),
    ['lead', 'product', 'writer', 'designer', 'commerce', 'sales', 'reviewer'],
  )
  assert.equal(new Set(members.map((m) => m.name)).size, 7)
  for (const { from, to, file } of handoffs) {
    assert.ok(getMember(from) && getMember(to))
    assert.notEqual(from, to)
    if (file) assert.ok(filenames[file])
  }
})

test('先共享卖点再交付，文案与设计的状态随交接分别变化', () => {
  const lanes = ['writer', 'designer', 'commerce', 'sales']
  assert.deepEqual(
    handoffs.filter((h) => h.file === 'selling').map((h) => h.to),
    lanes,
  )
  assert.deepEqual(
    handoffs.filter((h) => h.to === 'reviewer').map((h) => h.from),
    lanes,
  )
  assert.equal(memberStatus('designer', 1, false), '待接收')
  assert.equal(memberStatus('writer', 1, false), '撰写中')
  const submitted = handoffs.findIndex((h) => h.file === 'copy')
  assert.equal(memberStatus('reviewer', submitted, false), '审核中')
  assert.equal(memberStatus('designer', submitted, false), '设计中')
})

test('审核关联初稿第二条，手改后只进入待复核而非自动通过', () => {
  assert.equal(initialCopy.length, 3)
  assert.match(initialCopy[1], /消除所有疲劳/)
  const review = handoffs.findIndex((h) => h.file === 'review')
  assert.match(handoffs[review].text, /消除所有疲劳/)
  assert.equal(memberStatus('writer', review, false), '待修改')
  assert.equal(memberStatus('reviewer', review, true), '待复核')
})
