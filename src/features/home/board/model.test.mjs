import assert from 'node:assert/strict'
import test from 'node:test'
import { handoffs, members } from '../demo.ts'
import {
  BOARD_PEOPLE,
  FEEDBACK_STEP,
  LAYOUTS,
  REVIEW_FILES,
  arrowPoints,
  availableFiles,
  boardStatus,
  edgePath,
  edgeState,
  handoffDuration,
  layoutDensity,
  pointAt,
  resolveEdges,
  reviewerReceived,
  travelFor,
} from './model.ts'

test('七张人物面板、九条物理线路与十次交接一一对应', () => {
  assert.deepEqual(BOARD_PEOPLE, members.map((member) => member.id))
  for (const layout of Object.values(LAYOUTS)) {
    assert.equal(layout.edges.length, 9)
    assert.equal(new Set(layout.edges.map((edge) => edge.key)).size, 9)
    for (const edge of layout.edges) {
      assert.ok(layout.nodes[edge.from] && layout.nodes[edge.to])
      assert.equal(edgePath(edge.p), edgePath(edge.p))
    }
    const last = travelFor(layout.edges, FEEDBACK_STEP)
    assert.equal(last.reverse, true)
    assert.equal(last.from, 'reviewer')
    assert.equal(last.to, 'writer')
    assert.equal(last.tone, 'amber')
    assert.equal(last.key, 'writer-reviewer')
  }
})

test('评审收件只在到达后计入，3/4 到 4/4 且重播不重复', () => {
  assert.deepEqual(reviewerReceived(0, 0), [])
  assert.deepEqual(reviewerReceived(5, 0.4), [])
  assert.deepEqual(reviewerReceived(5, 1), ['copy'])
  assert.deepEqual(reviewerReceived(7, 0.5), ['copy', 'poster'])
  assert.deepEqual(reviewerReceived(7, 1), ['copy', 'poster', 'commerce'])
  assert.deepEqual(reviewerReceived(8, 0.42), ['copy', 'poster', 'commerce'])
  assert.deepEqual(reviewerReceived(8, 0.999), ['copy', 'poster', 'commerce'])
  assert.deepEqual(reviewerReceived(8, 1), REVIEW_FILES)
  assert.deepEqual(reviewerReceived(9, 0.2), REVIEW_FILES)
  assert.deepEqual(reviewerReceived(0, 0), [])
  assert.deepEqual(reviewerReceived(8, 1), REVIEW_FILES)
})

test('审核到达后才进入待修改或待复核，不自动通过', () => {
  assert.equal(boardStatus('sales', 8, false, 0.5), '传输中')
  assert.equal(boardStatus('sales', 8, false, 0.5), '传输中')
  assert.equal(boardStatus('sales', 8, false, 1), '已交付')
  assert.equal(boardStatus('reviewer', 8, false, 0.5), '审核中')
  assert.equal(boardStatus('reviewer', 8, false, 1), '审核中')
  assert.equal(boardStatus('reviewer', 9, false, 0.5), '反馈中')
  assert.equal(boardStatus('writer', 9, false, 0.5), '待审核')
  assert.equal(boardStatus('writer', 9, false, 1), '待修改')
  assert.equal(boardStatus('reviewer', 9, false, 1), '已反馈')
  assert.equal(boardStatus('writer', 9, true, 0.5), '待审核')
  assert.equal(boardStatus('writer', 9, true, 1), '待复核')
  assert.equal(boardStatus('reviewer', 9, true, 1), '待复核')
  assert.equal(boardStatus('product', 1, false, 0.5), '传输中')
  assert.equal(boardStatus('writer', 1, false, 0.5), '待接收')
  assert.equal(boardStatus('writer', 1, false, 1), '撰写中')
  assert.equal(boardStatus('product', 4, false, 1), '已分发')
})

test('尚未产出的文件不能打开，自己的在途原件可以打开', () => {
  assert.deepEqual(availableFiles('writer', 0), [])
  assert.deepEqual(availableFiles('writer', 4), [])
  assert.deepEqual(availableFiles('writer', 5), ['copy'])
  assert.deepEqual(availableFiles('product', 0), [])
  assert.deepEqual(availableFiles('product', 1), ['selling'])
  assert.deepEqual(availableFiles('designer', 6), ['poster'])
  assert.deepEqual(availableFiles('commerce', 7), ['commerce'])
  assert.deepEqual(availableFiles('sales', 8), ['sales'])
  assert.deepEqual(availableFiles('reviewer', 9), [])
})

test('第九条正向已完成，第十次反馈复用文案线路反向播放', () => {
  const edges = LAYOUTS.compact.edges
  assert.equal(edgeState(edges[5], 9, 0.5), 'feedback')
  assert.equal(edgeState(edges[5], 9, 1), 'done')
  assert.equal(edgeState(edges[6], 9, 0.5), 'done')
  const forward = travelFor(edges, 5)
  const backward = travelFor(edges, 9)
  assert.deepEqual(pointAt(backward.p, 0), pointAt(forward.p, 1))
  assert.deepEqual(pointAt(backward.p, 1), pointAt(forward.p, 0))
  assert.notEqual(arrowPoints(backward.p), arrowPoints(forward.p))
  assert.ok(handoffDuration(9) >= 560 && handoffDuration(9) <= 980)
  for (const step of [0, 3, 8]) assert.ok(handoffDuration(step) >= 560 && handoffDuration(step) <= 980)
})

test('拖动只改变相关人物端点和切线，连线始终贴住端口', () => {
  for (const layout of Object.values(LAYOUTS)) {
    const original = layout.edges
    const moved = resolveEdges(layout, { writer: { x: 30, y: -12 }, reviewer: { x: -18, y: 24 } })
    const untouched = moved.find((edge) => edge.key === 'lead-product')
    assert.deepEqual(untouched.p, original[0].p)
    const writerPath = moved.find((edge) => edge.key === 'product-writer')
    const q = original[1].p
    assert.deepEqual(writerPath.p.slice(4, 8), [q[4] + 30, q[5] - 12, q[6] + 30, q[7] - 12])
    const feedback = moved.find((edge) => edge.key === 'writer-reviewer')
    const r = original[5].p
    assert.deepEqual(feedback.p, [r[0] + 30, r[1] - 12, r[2] + 30, r[3] - 12, r[4] - 18, r[5] + 24, r[6] - 18, r[7] + 24])
  }
})

test('常见宽屏与窄屏选择不同密度，但沿用同一人物集合', () => {
  assert.equal(layoutDensity(1650, 840), 'regular')
  assert.equal(layoutDensity(1100, 560), 'compact')
  assert.equal(layoutDensity(350, 640), 'compact')
  assert.deepEqual(Object.keys(LAYOUTS.regular.nodes), BOARD_PEOPLE)
  assert.deepEqual(Object.keys(LAYOUTS.compact.nodes), BOARD_PEOPLE)
})
