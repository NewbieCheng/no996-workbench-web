/**
 * Pure routing contract for H01/H02: exact task targeting, per-page delivery
 * filtering, completed-task grouping and history export. No DOM, network,
 * model call or fabrication of tasks/deliveries.
 */
import assert from 'node:assert/strict'
import test from 'node:test'

const taskModel = await import('../../../plugins/workbench-brand/src/client/stage3/taskCenter/model.ts')
const historyModel = await import('../../../plugins/workbench-brand/src/client/studios/restored/shared/history/model.ts')
const taskHistory = await import('../../../plugins/workbench-brand/src/client/studios/restored/shared/history/task-model.ts')
const exporter = await import('../../../plugins/workbench-brand/src/client/studios/restored/shared/history/export.ts')

function delivery(overrides = {}) {
  return {
    id: 'delivery-1',
    pageId: 'titles',
    pageLabel: '爆款标题',
    title: '通勤杯标题交付',
    summary: '三条标题',
    createdAt: 100,
    status: 'unread',
    rootSessionId: 'root-a',
    memberId: 'member-1',
    memberName: '文案助手',
    taskId: 'task-1',
    actionId: 'titles:generate',
    skillName: 'no996-text',
    skillVersion: '1.0.0',
    contentHash: 'hash-1',
    seq: 1,
    historyId: 'history-1',
    ...overrides,
  }
}

function row(overrides = {}) {
  return {
    key: 'root-a::task-1',
    source: 'official',
    sourceLabel: '官方任务',
    taskId: 'task-1',
    title: '任务一',
    description: '任务说明',
    status: 'completed',
    statusLabel: '已完成',
    ownerName: '文案助手',
    ownerKey: 'member',
    ownerDisplay: '文案助手',
    departmentId: '',
    departmentName: '内容部',
    blockedBy: [],
    blockedNames: [],
    blockedReason: '',
    deliverables: [],
    rootSessionId: 'root-a',
    sortIndex: 0,
    ...overrides,
  }
}

function entry(overrides = {}) {
  return {
    id: 'history-1',
    pageId: 'titles',
    projectId: 'project-a',
    title: '通勤杯标题',
    summary: '版本摘要',
    savedAt: 1_700_000_000_000,
    data: { titles: ['轻一点，出门更从容'] },
    ...overrides,
  }
}

test('task center request picks the exact row key and root, never the first same-id row', () => {
  const rowA = row({ key: 'root-a::task-1', rootSessionId: 'root-a' })
  const rowB = row({ key: 'root-b::task-1', rootSessionId: 'root-b' })
  const rows = [rowA, rowB]

  assert.equal(taskModel.findTaskRowByRequest(rows, {
    rowKey: 'root-b::task-1', rootSessionId: 'root-b', taskId: 'task-1',
  }), rowB)
  // rowKey wins over a bare taskId that would find the first row.
  assert.equal(taskModel.findTaskRowByRequest(rows, { rowKey: 'root-b::task-1', taskId: 'task-1' }), rowB)
  // A key with a mismatched root or task must not resolve to anything.
  assert.equal(taskModel.findTaskRowByRequest(rows, {
    rowKey: 'root-b::task-1', rootSessionId: 'root-a', taskId: 'task-1',
  }), undefined)
  assert.equal(taskModel.findTaskRowByRequest(rows, {
    rowKey: 'root-b::task-1', rootSessionId: 'root-b', taskId: 'task-2',
  }), undefined)
  assert.equal(taskModel.findTaskRowByRequest(rows, { rowKey: 'missing-key' }), undefined)
  assert.equal(taskModel.findTaskRowByRequest(rows, { rootSessionId: 'root-b', taskId: 'task-1' }), rowB)
  assert.equal(taskModel.findTaskRowByRequest(rows, { taskId: 'task-1' }), rowA)
})

test('page-filtered task rows keep the task once and only this page studio deliveries', () => {
  const titlesDelivery = delivery({ id: 'd-titles', historyId: 'h-titles' })
  const xhsDelivery = delivery({ id: 'd-xhs', pageId: 'xiaohongshu', pageLabel: '小红书快捷创作' })
  const collabItem = {
    id: 'collab-1', source: 'collab', sourceLabel: '协作交付', title: '协作交付', summary: '协作',
    pageLabel: '爆款标题',
  }
  const rowWithBoth = row({
    key: 'root-a::task-1',
    deliverables: [
      { id: 'studio-titles', source: 'studio', sourceLabel: '工坊交付', title: '标题', summary: '三条', pageLabel: '爆款标题', delivery: titlesDelivery },
      { id: 'studio-xhs', source: 'studio', sourceLabel: '工坊交付', title: '笔记', summary: '一篇', pageLabel: '小红书快捷创作', delivery: xhsDelivery },
      collabItem,
    ],
  })
  const rowOtherPage = row({
    key: 'root-b::task-2', rootSessionId: 'root-b', taskId: 'task-2', sortIndex: 1,
    deliverables: [
      { id: 'studio-xhs-2', source: 'studio', sourceLabel: '工坊交付', title: '笔记', summary: '一篇', pageLabel: '小红书快捷创作', delivery: delivery({ id: 'd-xhs-2', rootSessionId: 'root-b', taskId: 'task-2', pageId: 'xiaohongshu' }) },
    ],
  })
  const rowWithoutDeliveries = row({ key: 'root-c::task-3', rootSessionId: 'root-c', taskId: 'task-3', sortIndex: 2 })

  const titles = taskModel.filterTaskCenterRows(
    [rowWithBoth, rowOtherPage, rowWithoutDeliveries],
    { ...taskModel.DEFAULT_TASK_CENTER_FILTERS, pageId: 'titles' },
  )
  assert.equal(titles.length, 1, 'same task stays one row and other pages are excluded')
  assert.equal(titles[0].key, 'root-a::task-1')
  assert.deepEqual(titles[0].deliverables.map((item) => item.id), ['studio-titles'])
  assert.equal(rowWithBoth.deliverables.length, 3, 'source rows are not mutated')

  const all = taskModel.filterTaskCenterRows(
    [rowWithBoth, rowOtherPage, rowWithoutDeliveries],
    taskModel.DEFAULT_TASK_CENTER_FILTERS,
  )
  assert.equal(all.length, 3)
  assert.equal(all[0].deliverables.length, 3)
})

test('history task groups merge only real same root+task deliveries and link exact entries', () => {
  const h1 = entry({ id: 'history-1' })
  const h2 = entry({ id: 'history-2', source: { delivery: { id: 'delivery-2' } } })
  const entries = [h1, h2]

  const sameTaskOlder = delivery({ id: 'delivery-1', historyId: 'history-1', createdAt: 100, status: 'unread' })
  const sameTaskNewer = delivery({
    id: 'delivery-2', historyId: 'history-missing', createdAt: 300, status: 'viewed', title: '更新标题',
  })
  const sameTaskNoEntry = delivery({
    id: 'delivery-3', historyId: 'history-absent', createdAt: 200, status: 'unread', taskId: 'task-1',
  })
  const otherRootSameTask = delivery({
    id: 'delivery-4', rootSessionId: 'root-b', taskId: 'task-1', historyId: 'history-1', createdAt: 250,
  })
  const noTaskIdA = delivery({
    id: 'delivery-5', rootSessionId: 'root-a', taskId: '', historyId: 'history-1', createdAt: 50,
  })
  const noTaskIdB = delivery({
    id: 'delivery-6', rootSessionId: 'root-a', taskId: '', historyId: 'history-1', createdAt: 60,
  })
  const otherPage = delivery({
    id: 'delivery-7', pageId: 'xiaohongshu', taskId: 'task-9', historyId: 'history-1', createdAt: 400,
  })

  const groups = taskHistory.buildHistoryTaskGroups(
    [sameTaskOlder, sameTaskNewer, sameTaskNoEntry, otherRootSameTask, noTaskIdA, noTaskIdB, otherPage],
    entries,
    'titles',
  )
  // root-a::task-1, root-b::task-1, root-a::delivery:delivery-5, root-a::delivery:delivery-6
  assert.equal(groups.length, 4)
  const main = groups.find((group) => group.key === 'root-a::task-1')
  assert.ok(main)
  assert.equal(main.unreadCount, 2)
  assert.equal(main.title, '更新标题')
  assert.deepEqual(main.deliveries.map(({ delivery: d }) => d.id), ['delivery-2', 'delivery-3', 'delivery-1'])
  // historyId wins; otherwise the persisted entry's verified delivery id links.
  assert.equal(main.deliveries.find(({ delivery: d }) => d.id === 'delivery-2').entryId, 'history-2')
  assert.equal(main.deliveries.find(({ delivery: d }) => d.id === 'delivery-1').entryId, 'history-1')
  assert.equal('entryId' in main.deliveries.find(({ delivery: d }) => d.id === 'delivery-3'), false)

  // Same taskId under another root and empty-task deliveries stay separate.
  assert.deepEqual(
    groups.filter((group) => group.deliveries.some(({ delivery: d }) => d.id === 'delivery-4')).map((g) => g.key),
    ['root-b::task-1'],
  )
  assert.deepEqual(
    groups.filter((group) => group.taskId === '').map((group) => group.key).sort(),
    ['root-a::delivery:delivery-5', 'root-a::delivery:delivery-6'],
  )
  assert.equal(groups.some((group) => group.deliveries.some(({ delivery: d }) => d.id === 'delivery-7')), false)

  const filtered = taskHistory.filterHistoryTaskGroups(groups, '更新标题')
  assert.deepEqual(filtered.map((group) => group.key), ['root-a::task-1'])
  assert.equal(taskHistory.filterHistoryTaskGroups(groups, '').length, groups.length)
})

test('history selection is exact and never falls back to the first version', () => {
  const filtered = [entry({ id: 'a' }), entry({ id: 'b' }), entry({ id: 'c' })]
  assert.equal(historyModel.pickSelectedHistoryEntry(filtered, 'b', 'c'), filtered[1])
  assert.equal(historyModel.pickSelectedHistoryEntry(filtered, 'missing', 'c'), null)
  assert.equal(historyModel.pickSelectedHistoryEntry(filtered, null, null), null)
  assert.equal(historyModel.pickSelectedHistoryEntry(filtered, 'missing', 'also-missing'), null)
  assert.equal(historyModel.pickSelectedHistoryEntry([], 'b', 'c'), null)
})

test('history export renders the human-readable preview without raw ids or secrets', () => {
  const record = entry({
    id: 'entry-raw-internal-id',
    summary: '本版摘要',
    source: {
      sessionId: 'session-secret',
      delivery: {
        id: 'delivery-secret',
        pageLabel: '爆款标题',
        content: '交付原文',
        createdAt: 1,
        rootSessionId: 'root-secret',
        memberId: 'member-secret',
        taskId: 'task-secret',
        actionId: 'titles:generate',
        skillName: 'no996-text',
        skillVersion: '1.0',
        contentHash: 'hash-secret',
        seq: 1,
      },
    },
  })
  const preview = [
    { id: 'candidates', label: '标题候选', kind: 'items', items: [{ text: '轻一点，出门更从容', detail: '强调重量' }] },
    { id: 'fields', label: '结构字段', kind: 'fields', fields: [{ label: '受众', value: '上班族' }] },
    { id: 'body', label: '正文', kind: 'text', text: '整理好的正文段落' },
    { id: 'article', label: '文章', kind: 'article', blocks: [{ title: '小节', subtitle: '副题', paragraphs: ['第一段'] }] },
  ]
  const markdown = exporter.buildHistoryExportMarkdown(record, preview)
  for (const text of ['# 通勤杯标题', '本版摘要', '标题候选', '1. 轻一点，出门更从容', '受众：上班族', '整理好的正文段落', '### 小节', '第一段', '已核验的 Studio 交付']) {
    assert.ok(markdown.includes(text), `export should include ${text}`)
  }
  for (const secret of ['entry-raw-internal-id', 'session-secret', 'delivery-secret', 'root-secret', 'hash-secret']) {
    assert.ok(!markdown.includes(secret), `export must not leak ${secret}`)
  }
  const fileName = exporter.historyExportFileName({ id: 'a/b:c*?"<>|entry-raw-internal-id', title: '标题/带 空格' })
  assert.equal(fileName.endsWith('.md'), true)
  assert.equal(/[\\/:*?"<>|]/.test(fileName), false)
  assert.equal(exporter.downloadHistoryText(fileName, markdown), false, 'no browser download in Node')
})
