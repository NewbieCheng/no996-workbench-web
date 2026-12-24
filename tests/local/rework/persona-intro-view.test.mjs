/**
 * 人设档案页签的纯展示派生：单字段确认状态与分组进度保持原文案/边界。纯 Node。
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import {
  introFieldConfirmedOf,
  introGroupStatsOf,
  introValueOf,
  isIntroPending,
} from '../../../plugins/workbench-brand/src/client/studios/restored/persona/intro.ts'
import { INTRO_GROUPS } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/options.ts'
import { emptyDraft, emptyModuleValues } from '../../../plugins/workbench-brand/src/client/studios/restored/persona/draft.ts'

test('intro value lookup treats missing/non-string fields as blank', () => {
  const profile = emptyDraft()
  profile.industry = '茶叶零售'
  profile.products = { not: 'a string' }
  assert.equal(introValueOf(profile, 'industry'), '茶叶零售')
  assert.equal(introValueOf(profile, 'products'), '')
  assert.equal(introValueOf(profile, 'missing'), '')
  assert.equal(introValueOf({}, 'industry'), '')
})

test('field confirmation requires an explicit check and non-pending content', () => {
  const profile = emptyDraft()
  const confirmed = Array(12).fill(true)
  assert.equal(introFieldConfirmedOf(profile, confirmed, 0), false, 'blank never counts as confirmed')
  profile.industry = '待补充：还缺行业'
  assert.equal(introFieldConfirmedOf(profile, confirmed, 0), false, 'pending placeholder never counts')
  profile.industry = '茶叶零售'
  assert.equal(introFieldConfirmedOf(profile, confirmed, 0), true)
  assert.equal(introFieldConfirmedOf(profile, Array(12).fill(false), 0), false)
  assert.equal(introFieldConfirmedOf(profile, confirmed, 99), false)
  assert.equal(isIntroPending('  待补充'), true)
  assert.equal(isIntroPending('待 补 充'), false)
})

test('group progress mirrors original per-tab counters and all-confirmed gate', () => {
  const profile = emptyDraft()
  const confirmed = Array(12).fill(false)
  const emptyStats = introGroupStatsOf(profile, confirmed, 0)
  assert.deepEqual(emptyStats, { confirmed: 0, filled: 0, total: 4, allConfirmed: false })
  const group = INTRO_GROUPS[0]
  group.fields.forEach((field, index) => {
    (profile)[field.key] = `已核实内容${index}`
  })
  assert.deepEqual(introGroupStatsOf(profile, confirmed, 0), { confirmed: 0, filled: 4, total: 4, allConfirmed: false })
  const threeConfirmed = confirmed.map((_, index) => index < 3)
  assert.deepEqual(introGroupStatsOf(profile, threeConfirmed, 0), { confirmed: 3, filled: 4, total: 4, allConfirmed: false })
  const allConfirmed = confirmed.map((_, index) => index < 4)
  assert.deepEqual(introGroupStatsOf(profile, allConfirmed, 0), { confirmed: 4, filled: 4, total: 4, allConfirmed: true })
  assert.deepEqual(introGroupStatsOf(profile, confirmed, 9), { confirmed: 0, filled: 0, total: 0, allConfirmed: false })
  assert.notEqual(emptyDraft(), emptyDraft())
  assert.equal(Object.keys(emptyModuleValues()).length, 5)
})
