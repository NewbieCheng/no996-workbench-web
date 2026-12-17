import assert from 'node:assert/strict'
import test from 'node:test'
import {
  applyEventFrame,
  applyReceipt,
  applySnapshot,
  createProjection,
  isActiveRunState,
} from '../../../src/services/local-workbench/state.ts'
import { IDS, frame, makeReceipt } from './helpers.mjs'

test('§8.3 快照已含第 2 帧，重放 2、3、4、4 后只有一条「收到」，空 delta 不画气泡', () => {
  // 快照包含 lastSeq=2（用户 + 助手临时文本「收」），之后收到 2（重复）、3、4、4。
  let state = applySnapshot({
    conversationId: IDS.c1,
    lastSeq: 2,
    truncated: false,
    latestRun: { conversationId: IDS.c1, runId: IDS.r1, requestId: IDS.q1, state: 'running' },
    messages: [
      { runId: IDS.r1, role: 'user', text: '记住青竹' },
      { runId: IDS.r1, role: 'assistant', text: '收' },
    ],
    error: null,
  })
  assert.equal(state.messages.filter((m) => m.role === 'assistant').length, 1)

  const replay2 = applyEventFrame(state, frame('textDelta', 2, { text: '收' }))
  assert.equal(replay2.effect, 'ignored')
  assert.equal(replay2.state, state)

  const r3 = applyEventFrame(state, frame('textDelta', 3, { type: 'textDelta', text: '到' }))
  assert.equal(r3.effect, 'applied')
  state = r3.state
  let assistants = state.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistants.length, 1)
  assert.equal(assistants[0].text, '收到')
  assert.equal(assistants[0].status, 'streaming')

  // 空 delta 应用序号但不产生新的空气泡或改变文本。
  const r3b = applyEventFrame(state, frame('textDelta', 4, { text: '' }))
  assert.equal(r3b.effect, 'applied')
  state = r3b.state
  assert.equal(state.messages.filter((m) => m.role === 'assistant').length, 1)
  assert.equal(state.messages.find((m) => m.role === 'assistant').text, '收到')

  const r4 = applyEventFrame(state, frame('completed', 5, { text: '收到' }))
  assert.equal(r4.effect, 'applied')
  state = r4.state
  assistants = state.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistants.length, 1)
  assert.equal(assistants[0].text, '收到')
  assert.equal(assistants[0].status, 'final')
  assert.equal(state.latestRun.state, 'completed')
  assert.equal(state.lastSeq, 5)
  assert.equal(state.messages.filter((m) => m.role === 'user').length, 1)
  assert.equal(state.messages.find((m) => m.role === 'user').text, '记住青竹')

  // 重复终帧、终态后迟到 frame 都不能改写最终正文。
  const dup = applyEventFrame(state, frame('completed', 5, { text: '收到' }))
  assert.equal(dup.effect, 'ignored')
  const late = applyEventFrame(state, frame('textDelta', 6, { text: '迟到增量' }))
  assert.equal(late.effect, 'ignored')
  assert.equal(late.state.messages.find((m) => m.role === 'assistant').text, '收到')
})

test('started 对齐用户消息不新增第二条；replace 空串清除废弃尝试；最终 completed 整段覆盖', () => {
  let state = createProjection(IDS.c1)
  state = applyEventFrame(state, frame('started', 1, { text: '你好\n世界' })).state
  assert.equal(state.messages.length, 1)
  assert.deepEqual(
    state.messages.map((m) => [m.role, m.text, m.status]),
    [['user', '你好\n世界', 'final']],
  )

  // 没有任何 delta，直接 completed：started → completed 也能正确成屏。
  const direct = applyEventFrame(state, frame('completed', 2, { text: '完整回答' }))
  assert.equal(direct.effect, 'applied')
  assert.equal(direct.state.messages.length, 2)
  assert.equal(direct.state.messages[1].text, '完整回答')
  assert.equal(direct.state.messages[1].status, 'final')

  // 新轮次：textDelta、空 delta、replace 空串清除、replace 全文、completed 覆盖。
  let next = createProjection(IDS.c1)
  next = applyEventFrame(next, frame('started', 1, { runId: IDS.r2, requestId: IDS.q2, text: '追问' })).state
  next = applyEventFrame(next, frame('textDelta', 2, { runId: IDS.r2, requestId: IDS.q2, text: '草' })).state
  assert.equal(next.messages[1].text, '草')
  next = applyEventFrame(next, frame('textDelta', 3, { runId: IDS.r2, requestId: IDS.q2, text: '' })).state
  assert.equal(next.messages[1].text, '草')
  next = applyEventFrame(next, frame('replace', 4, { runId: IDS.r2, requestId: IDS.q2, text: '' })).state
  assert.equal(next.messages.filter((m) => m.role === 'assistant').length, 0)
  next = applyEventFrame(next, frame('replace', 5, { runId: IDS.r2, requestId: IDS.q2, text: '临时全文' })).state
  assert.equal(next.messages[1].text, '临时全文')
  next = applyEventFrame(next, frame('completed', 6, { runId: IDS.r2, requestId: IDS.q2, text: '最终全文' })).state
  assert.equal(next.messages[1].text, '最终全文')
  assert.equal(next.messages[1].status, 'final')
  assert.equal(next.messages.filter((m) => m.role === 'user').length, 1)
})

test('错会话丢弃、空洞触发 resync 且不前进游标、旧序号丢弃', () => {
  let state = applySnapshot({
    conversationId: IDS.c1,
    lastSeq: 1,
    truncated: false,
    latestRun: { conversationId: IDS.c1, runId: IDS.r1, requestId: IDS.q1, state: 'running' },
    messages: [{ runId: IDS.r1, role: 'user', text: '问' }],
    error: null,
  })
  const wrong = applyEventFrame(state, frame('textDelta', 2, { conversationId: IDS.c2, text: '串话' }))
  assert.equal(wrong.effect, 'ignored')
  assert.equal(wrong.state, state)

  const gap = applyEventFrame(state, frame('textDelta', 3, { text: '跳号' }))
  assert.equal(gap.effect, 'resync')
  assert.equal(gap.state, state)
  assert.equal(gap.state.lastSeq, 1)

  const old = applyEventFrame(state, frame('textDelta', 1, { text: '旧帧' }))
  assert.equal(old.effect, 'ignored')
  assert.equal(old.state.messages.length, 1)
})

test('failed/unknown 不把诊断写进助手正文；停止后残文标未完成且不再接受迟到帧', () => {
  let state = createProjection(IDS.c1)
  state = applyEventFrame(state, frame('started', 1, { text: '测试' })).state
  state = applyEventFrame(state, frame('textDelta', 2, { text: '部分输出' })).state
  const failure = { code: 'RATE_LIMITED', message: '请求过于频繁，请稍后重试。', action: 'wait' }
  state = applyEventFrame(state, frame('failed', 3, { error: failure })).state
  const assistant = state.messages.find((m) => m.role === 'assistant')
  assert.equal(assistant.text, '部分输出')
  assert.equal(assistant.status, 'incomplete')
  assert.equal(state.latestRun.state, 'failed')
  assert.deepEqual(state.latestRun.error, failure)
  assert.ok(!assistant.text.includes('频繁'))
  // 终态后迟到 completed 不能覆盖成成功。
  const late = applyEventFrame(state, frame('completed', 4, { text: '完整替代' }))
  assert.equal(late.effect, 'ignored')
  assert.equal(late.state.latestRun.state, 'failed')

  // 停止流程：started → stopping → stopped；残文 incomplete，之后 delta 丢弃。
  let stopping = createProjection(IDS.c1)
  stopping = applyEventFrame(stopping, frame('started', 1, { text: '长回答' })).state
  stopping = applyEventFrame(stopping, frame('textDelta', 2, { text: '写到一半' })).state
  stopping = applyEventFrame(stopping, frame('stopping', 3)).state
  assert.equal(stopping.latestRun.state, 'stopping')
  assert.equal(isActiveRunState(stopping.latestRun.state), true)
  stopping = applyEventFrame(stopping, frame('stopped', 4)).state
  assert.equal(stopping.latestRun.state, 'stopped')
  assert.equal(stopping.messages.find((m) => m.role === 'assistant').status, 'incomplete')
  const afterStop = applyEventFrame(stopping, frame('textDelta', 5, { text: '迟到残片' }))
  assert.equal(afterStop.effect, 'ignored')
  assert.equal(afterStop.state.messages.find((m) => m.role === 'assistant').text, '写到一半')
})

test('unknown 终态保留错误对象与未完成标记；快照空助手消息不生成空气泡', () => {
  let state = applySnapshot({
    conversationId: IDS.c1,
    lastSeq: 0,
    truncated: false,
    latestRun: { conversationId: IDS.c1, runId: IDS.r1, requestId: IDS.q1, state: 'accepted' },
    messages: [
      { runId: IDS.r1, role: 'user', text: '问题' },
      { runId: IDS.r1, role: 'assistant', text: '' },
    ],
    error: null,
  })
  assert.equal(state.messages.length, 1)
  assert.equal(state.messages[0].role, 'user')
  assert.equal(state.latestRun.state, 'accepted')

  const unknownFailure = { code: 'OUTCOME_UNKNOWN', message: '结果未知，请核对。', action: 'review' }
  const next = applyEventFrame(state, frame('unknown', 1, { error: unknownFailure }))
  assert.equal(next.effect, 'applied')
  assert.equal(next.state.latestRun.state, 'unknown')
  assert.deepEqual(next.state.latestRun.error, unknownFailure)
  assert.equal(next.state.messages.filter((m) => m.role === 'assistant').length, 0)
})

test('快照中已终态轮次：迟到同轮事件丢弃，新轮次可继续追加', () => {
  let state = applySnapshot({
    conversationId: IDS.c1,
    lastSeq: 4,
    truncated: true,
    latestRun: { conversationId: IDS.c1, runId: IDS.r1, requestId: IDS.q1, state: 'completed' },
    messages: [
      { runId: IDS.r1, role: 'user', text: '第一轮' },
      { runId: IDS.r1, role: 'assistant', text: '第一答' },
    ],
    error: null,
  })
  assert.equal(state.truncated, true)
  const late = applyEventFrame(state, frame('textDelta', 5, { text: '不应出现' }))
  assert.equal(late.effect, 'ignored')

  const newRun = applyEventFrame(state, frame('started', 5, { runId: IDS.r2, requestId: IDS.q2, text: '第二轮' }))
  assert.equal(newRun.effect, 'applied')
  state = newRun.state
  assert.equal(state.messages.length, 3)
  assert.equal(state.messages[2].text, '第二轮')
  assert.equal(state.latestRun.runId, IDS.r2)
  assert.equal(state.latestRun.state, 'running')
  state = applyEventFrame(state, frame('completed', 6, { runId: IDS.r2, requestId: IDS.q2, text: '第二答' })).state
  assert.equal(state.messages[3].text, '第二答')
  assert.equal(state.messages[3].status, 'final')
})

test('回执只更新运行现态，不伪造正文；已确认 completed 不被迟到停止回执或 stopped 事件覆盖', () => {
  let state = createProjection(IDS.c1)
  state = applyReceipt(state, makeReceipt({ state: 'accepted' }))
  assert.equal(state.latestRun.state, 'accepted')
  assert.equal(state.messages.length, 0)
  state = applyReceipt(state, makeReceipt({ state: 'running' }))
  assert.equal(state.latestRun.state, 'running')
  state = applyEventFrame(state, frame('started', 1, { text: '问' })).state
  state = applyEventFrame(state, frame('completed', 2, { text: '最终答复' })).state
  const afterStopReceipt = applyReceipt(state, makeReceipt({ state: 'stopping' }))
  assert.equal(afterStopReceipt, state)
  const afterStopped = applyEventFrame(state, frame('stopped', 3))
  assert.equal(afterStopped.effect, 'ignored')
  assert.equal(afterStopped.state.latestRun.state, 'completed')
  assert.equal(afterStopped.state.messages.find((m) => m.role === 'assistant').text, '最终答复')
  assert.equal(afterStopped.state.messages.find((m) => m.role === 'assistant').status, 'final')

  // 已停止的回执把已有助手气泡标为未完成，不添加诊断文字。
  let run2 = createProjection(IDS.c1)
  run2 = applyEventFrame(run2, frame('started', 1, { text: '问' })).state
  run2 = applyEventFrame(run2, frame('textDelta', 2, { text: '残文' })).state
  run2 = applyReceipt(run2, makeReceipt({ state: 'stopped' }))
  assert.equal(run2.latestRun.state, 'stopped')
  assert.equal(run2.messages.find((m) => m.role === 'assistant').text, '残文')
  assert.equal(run2.messages.find((m) => m.role === 'assistant').status, 'incomplete')
  assert.equal(run2.messages.find((m) => m.role === 'assistant').text.includes('停止'), false)
})
