import assert from 'node:assert/strict'
import test from 'node:test'
import { loadConversationHistory } from '../../../src/features/ai-assistant/conversation-history.ts'

const base = {
  archived: false,
  metadataVersion: 1,
  model: null,
  projectId: null,
  shareMode: 'off',
  activeRunId: null,
}

test('history groups only from real timestamps, keeps unknown explicit and sorts archived last', () => {
  const now = new Date('2026-12-18T10:00:00+08:00')
  const sections = loadConversationHistory(
    [
      { ...base, conversationId: 'a', title: '今天的旧项', createdAt: null, updatedAt: '2026-12-18T01:00:00Z' },
      { ...base, conversationId: 'b', title: '已归档的今天', createdAt: null, updatedAt: '2026-12-18T02:00:00Z', archived: true },
      { ...base, conversationId: 'c', title: '本周', createdAt: null, updatedAt: '2026-12-16T02:00:00Z' },
      { ...base, conversationId: 'd', title: '更早', createdAt: null, updatedAt: '2026-11-01T02:00:00Z' },
      { ...base, conversationId: 'e', title: '时间未知', createdAt: null, updatedAt: null },
      { ...base, conversationId: 'f', title: '坏时间', createdAt: 'not-a-date', updatedAt: null },
    ],
    now,
  )
  assert.deepEqual(sections.map((section) => [section.key, section.items.map((item) => item.title)]), [
    ['today', ['今天的旧项', '已归档的今天']],
    ['week', ['本周']],
    ['earlier', ['更早']],
    ['unknown', ['时间未知', '坏时间']],
  ])
})

test('history returns an empty list for an empty directory (no sample conversations)', () => {
  assert.deepEqual(loadConversationHistory([], new Date()), [])
})
