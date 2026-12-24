import test from 'node:test'
import assert from 'node:assert/strict'
import { matchTaskRoutingRules, formatTaskRoutingTable, TASK_ROUTING_RULES } from '../../../shared/task-routing-rules.ts'
import { DEPARTMENT_SKILLS } from '../../../shared/department-skills.ts'
import { compileTeamDispatchInstruction } from '../../../plugins/workbench-brand/src/client/stage3/dispatchInstruction.ts'

test('poster/image requests route to no996-image with codex_image_generate and Playwright ban', () => {
  const matched = matchTaskRoutingRules('制作梦芝享蓝金海报复刻成图')
  const imageRule = matched.find((r) => r.id === 'image-generation')
  assert.ok(imageRule, 'expected image-generation routing rule to match')
  assert.equal(imageRule.presetId, 'no996-image')
  assert.deepEqual(imageRule.requiredTools, ['skill', 'codex_image_generate'])
  assert.ok(imageRule.stopRule?.includes('Playwright'))
  assert.ok(imageRule.stopRule?.includes('待配图'))
})

test('short video script, review, and copywriting requests match explicit Studio skills', () => {
  const video = matchTaskRoutingRules('编写口播短视频执行稿')
  assert.ok(video.some((r) => r.id === 'video-script' && r.presetId === 'no996-text'))
  assert.ok(video.some((r) => r.skills.includes('no996-studio-video-script')))

  const review = matchTaskRoutingRules('独立审校整套发布内容')
  assert.ok(review.some((r) => r.id === 'review' && r.presetId === 'no996-review'))

  const moments = matchTaskRoutingRules('撰写两条朋友圈文案')
  assert.ok(moments.some((r) => r.id === 'moments' && r.skills.includes('no996-studio-moments-day')))

  const table = formatTaskRoutingTable()
  assert.ok(table.includes('no996-image'))
  assert.ok(table.includes('codex_image_generate'))
})

test('every department skill reaches the lead and a capable preset, separating video writing from editing', () => {
  const table = formatTaskRoutingTable()
  for (const dept of DEPARTMENT_SKILLS) {
    for (const skill of dept.skills) {
      const route = TASK_ROUTING_RULES.find(rule => rule.skills.includes(skill.id))
      assert.equal(route?.presetId, dept.id === 'dept-video' ? 'no996-text' : dept.presetId, skill.id)
      assert.ok(table.includes(skill.id), skill.id)
    }
  }
  assert.deepEqual(matchTaskRoutingRules('编写分镜脚本与配音稿').map(rule => rule.presetId), ['no996-text'])
  assert.deepEqual(matchTaskRoutingRules('剪辑并导出视频').map(rule => rule.presetId), ['openfilm-video-editing'])
  assert.deepEqual(matchTaskRoutingRules('商务提案和用户画像').map(rule => rule.presetId), ['no996-business', 'no996-product-ops'])
})

test('compileTeamDispatchInstruction injects matched preset, Skill and stop-rule hints', () => {
  const text = compileTeamDispatchInstruction({
    instruction: '制作梦芝享蓝金海报并写两条朋友圈文案',
    architecture: 'parallel',
  })
  assert.ok(text.includes('三点五、建议命中的预设与 Skill 路由'))
  assert.ok(text.includes('`no996-image`'))
  assert.ok(text.includes('codex_image_generate'))
  assert.ok(text.includes('no996-studio-moments-day'))
  assert.ok(text.includes('Playwright'))
})
