import test from 'node:test'
import assert from 'node:assert/strict'
import { matchTaskRoutingRules, formatTaskRoutingTable } from '../../../shared/task-routing-rules.ts'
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
  assert.ok(moments.some((r) => r.id === 'moments' && r.skills.includes('no996-studio-moments-plan')))

  const table = formatTaskRoutingTable()
  assert.ok(table.includes('no996-image'))
  assert.ok(table.includes('codex_image_generate'))
})

test('compileTeamDispatchInstruction injects matched preset, Skill and stop-rule hints', () => {
  const text = compileTeamDispatchInstruction({
    instruction: '制作梦芝享蓝金海报并写两条朋友圈文案',
    architecture: 'parallel',
  })
  assert.ok(text.includes('三点五、建议命中的预设与 Skill 路由'))
  assert.ok(text.includes('`no996-image`'))
  assert.ok(text.includes('codex_image_generate'))
  assert.ok(text.includes('no996-studio-moments-plan'))
  assert.ok(text.includes('Playwright'))
})
