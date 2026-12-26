import assert from 'node:assert/strict'
import test from 'node:test'
import {
  hasDisplayTitle,
  studioConversationDisplayName,
  studioWorkDisplayName,
  studioWorkTitle,
} from '../../../shared/studio-work-label.ts'

test('work display names use page, readable title and stable ordinal only', () => {
  assert.equal(
    studioWorkDisplayName({ pageLabel: '营销海报', title: '春茶上新', sequence: 1 }),
    '营销海报 · 春茶上新 · 001',
  )
  assert.equal(
    studioWorkDisplayName({ pageLabel: '公众号', title: '第一杯春茶', sequence: 1234 }),
    '公众号 · 第一杯春茶 · 1234',
  )
})

test('missing title or ordinal stays honest instead of fabricating one', () => {
  assert.equal(studioWorkDisplayName({ pageLabel: '详情页', title: '  ', sequence: 2 }), '详情页 · 未命名作品 · 002')
  assert.equal(studioWorkDisplayName({ pageLabel: '海报', title: '茶', sequence: 0 }), '海报 · 茶')
  assert.equal(studioWorkDisplayName({ pageLabel: '海报', title: '茶', sequence: 1.5 }), '海报 · 茶')
  assert.equal(studioWorkDisplayName({ pageLabel: '海报', title: '茶', sequence: Number.NaN }), '海报 · 茶')
  assert.equal(hasDisplayTitle('   '), false)
  assert.equal(hasDisplayTitle('春茶'), true)
})

test('control characters, private-looking ids and excess length are flattened for display', () => {
  const dirty = `春茶\u202e上新\n${'很长'.repeat(40)}`
  const title = studioWorkTitle(dirty)
  assert.ok(!title.includes('\n') && !title.includes('\u202e'))
  assert.ok([...title].length <= 32)
  assert.ok(title.endsWith('…'))
  assert.equal(studioWorkTitle(undefined), '未命名作品')
  assert.equal(studioWorkTitle('   /  ·  '), '未命名作品')
  assert.equal(studioWorkDisplayName({ pageLabel: '\n', title: '茶' }), '创作 · 茶')
  assert.ok(!studioWorkDisplayName({ pageLabel: '海报', title: 'session-abc_123' }).includes('ID'))
})

test('conversation labels distinguish main, execution and task root', () => {
  const base = { pageLabel: '海报', title: '春茶', sequence: 7 }
  assert.deepEqual(studioConversationDisplayName(base), {
    role: 'main',
    label: '海报 · 春茶 · 007 · 主对话',
  })
  assert.equal(studioConversationDisplayName({ ...base, execution: true }).role, 'execution')
  assert.equal(studioConversationDisplayName({ ...base, taskRoot: true }).role, 'task-root')
  assert.match(studioConversationDisplayName({ ...base, execution: true }).label, /执行对话$/)
  assert.match(studioConversationDisplayName({ ...base, taskRoot: true }).label, /总控对话$/)
})
