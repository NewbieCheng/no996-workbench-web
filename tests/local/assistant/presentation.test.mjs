import assert from 'node:assert/strict'
import test from 'node:test'
import {
  describeFailure,
  describeService,
  selectAssistantView,
} from '../../../src/features/ai-assistant/presentation.ts'
import { createProjection } from '../../../src/services/local-workbench/state.ts'
import { IDS, makeStatus } from './helpers.mjs'

function state(overrides = {}) {
  return {
    panelOpen: false,
    settingsOpen: false,
    focusRequest: 0,
    draft: '',
    inputError: null,
    boot: 'ready',
    bootError: null,
    status: makeStatus(),
    statusError: null,
    statusLoading: false,
    conversationId: null,
    projection: createProjection(),
    connection: { phase: 'idle', attempt: 0, nextRetryMs: null, failure: null, conversationId: null },
    pending: null,
    turnPending: false,
    conversationPending: false,
    stopPending: false,
    error: null,
    retryText: null,
    uncertain: null,
    ...overrides,
  }
}

test('服务状态只按真实 state/provider/model/streamMode/connection 描述，不宣称余额或假 Key', () => {
  assert.equal(describeService(state({ boot: 'loading', status: null })).tone, 'muted')
  assert.equal(describeService(state({ status: makeStatus({ state: 'starting' }) })).label, '本地服务启动中…')
  assert.equal(describeService(state({ status: makeStatus({ state: 'setup_required' }) })).label, '未完成订阅配置')
  assert.equal(describeService(state({ status: makeStatus({ state: 'unavailable', error: { code: 'SUBSCRIPTION_AUTH', message: '订阅登录失效。', action: 'setup' } }) })).label, '模型暂不可用')
  const ready = describeService(state({ status: makeStatus({ provider: 'openai-codex', model: 'gpt-5.3-codex' }) }))
  assert.equal(ready.tone, 'ok')
  assert.match(ready.detail, /openai-codex/)
  assert.match(ready.detail, /gpt-5\.3-codex/)
  assert.ok(!ready.detail.includes('sk-'))
  const auth = describeService(state({ statusError: { code: 'LOCAL_AUTH_REQUIRED', message: '本地授权失效。', action: 'none' } }))
  assert.match(auth.label, /本机启动入口/)
  assert.match(auth.detail, /本地授权/)
  assert.equal(describeService(state({ status: null, boot: 'error', statusError: { code: 'RUNTIME_FAILED', message: '无法连接。', action: 'reconnect' } })).tone, 'error')
})

test('错误提示按错误码给出可执行下一步，只有明确额度错误才提示额度', () => {
  const quota = describeFailure({ code: 'QUOTA_EXHAUSTED', message: '额度可能不足。', action: 'setup' })
  assert.match(quota.hint, /原生设置页/)
  assert.match(quota.hint, /重置窗口/)
  assert.equal(quota.action, 'setup')

  const rate = describeFailure({ code: 'RATE_LIMITED', message: '请求过于频繁。', action: 'wait' })
  assert.match(rate.hint, /不会自动循环/)
  assert.ok(!rate.hint.includes('额度不足'))
  assert.notEqual(rate.title, quota.title)

  assert.equal(describeFailure({ code: 'SETUP_REQUIRED', message: '未配置。', action: 'setup' }).action, 'setup')
  assert.equal(describeFailure({ code: 'SUBSCRIPTION_AUTH', message: '需登录。', action: 'setup' }).action, 'setup')
  assert.equal(describeFailure({ code: 'MODEL_UNAVAILABLE', message: '模型不可用。', action: 'setup' }).action, 'setup')
  assert.equal(describeFailure({ code: 'LOCAL_AUTH_REQUIRED', message: '授权过期。', action: 'none' }).action, 'reenter')
  assert.match(describeFailure({ code: 'LOCAL_AUTH_REQUIRED', message: '授权过期。', action: 'none' }).hint, /不代表订阅失效/)
  assert.equal(describeFailure({ code: 'BUSY', message: '忙。', action: 'wait' }).action, 'wait')
  assert.equal(describeFailure({ code: 'OUTCOME_UNKNOWN', message: '未知。', action: 'review' }).action, 'review')
  assert.match(describeFailure({ code: 'OUTCOME_UNKNOWN', message: '未知。', action: 'review' }).hint, /不要立即重复发送/)
  assert.equal(describeFailure({ code: 'RUNTIME_FAILED', message: '断开。', action: 'reconnect' }).action, 'reconnect')
  assert.equal(describeFailure({ code: 'INPUT_TOO_LARGE', message: '过大。', action: 'none' }).title, '输入超过上限')
})

test('视图模型：空态、待发送/生成中/停止中/已停止、输入可用性与连接提示', () => {
  const empty = selectAssistantView(state())
  assert.equal(empty.isEmpty, true)
  assert.equal(empty.items.length, 0)
  assert.equal(empty.showStop, false)
  assert.equal(empty.showTyping, false)
  assert.equal(empty.canSend, false)
  assert.equal(empty.connectionNotice, null)
  assert.equal(empty.newLabel, '新对话')

  // 待提交阶段：显示停止按钮但禁用（无 runId），提示正在发送。
  const pending = selectAssistantView(
    state({ draft: '', pending: { conversationId: null, requestId: IDS.q1, text: '草稿\n多行', runId: null }, turnPending: true }),
  )
  assert.equal(pending.items.length, 1)
  assert.equal(pending.items[0].text, '草稿\n多行')
  assert.equal(pending.items[0].status, 'pending')
  assert.equal(pending.showTyping, true)
  assert.equal(pending.thinkingLabel, '正在发送…')
  assert.equal(pending.showStop, true)
  assert.equal(pending.stopDisabled, true)
  assert.equal(pending.stopLabel, '发送中…')
  assert.equal(pending.canNewConversation, false)

  // final 模式生成中：真实整段回复未到前只显示生成提示；不做计时逐字假流式。
  const finalProjection = {
    ...createProjection(IDS.c1),
    lastSeq: 1,
    latestRun: { runId: IDS.r1, requestId: IDS.q1, state: 'running', error: null },
    messages: [{ runId: IDS.r1, role: 'user', text: '问', status: 'final' }],
  }
  const finalMode = selectAssistantView(
    state({
      status: makeStatus({ streamMode: 'final', currentConversationId: IDS.c1 }),
      conversationId: IDS.c1,
      projection: finalProjection,
      connection: { phase: 'live', attempt: 0, nextRetryMs: null, failure: null, conversationId: IDS.c1 },
    }),
  )
  assert.equal(finalMode.showTyping, true)
  assert.equal(finalMode.thinkingLabel, '正在生成，完成后显示完整回复…')
  assert.equal(finalMode.runStatusLabel, '生成中…')
  assert.equal(finalMode.showStop, true)
  assert.equal(finalMode.canStop, true)
  assert.equal(finalMode.canSend, false)

  // live 模式有正文：不再显示占位，展示生成中状态与可停止。
  const liveProjection = {
    ...finalProjection,
    messages: [
      { runId: IDS.r1, role: 'user', text: '问', status: 'final' },
      { runId: IDS.r1, role: 'assistant', text: '增量正文', status: 'streaming' },
    ],
  }
  const live = selectAssistantView(
    state({
      conversationId: IDS.c1,
      projection: liveProjection,
      connection: { phase: 'live', attempt: 0, nextRetryMs: null, failure: null, conversationId: IDS.c1 },
    }),
  )
  assert.equal(live.showTyping, false)
  assert.equal(live.runStatusLabel, '回复生成中…')
  assert.equal(live.items[1].status, 'streaming')
  assert.equal(live.canStop, true)

  // 停止中：按钮禁用并显示停止中。
  const stoppingProjection = { ...liveProjection, latestRun: { ...liveProjection.latestRun, state: 'stopping' } }
  const stopping = selectAssistantView(state({ conversationId: IDS.c1, projection: stoppingProjection }))
  assert.equal(stopping.stopLabel, '停止中…')
  assert.equal(stopping.stopDisabled, true)
  assert.equal(stopping.thinkingLabel, '正在停止…')
  assert.equal(stopping.runStatusLabel, '停止中…')

  // 已停止：残文标记未完成，不再显示停止。
  const stoppedProjection = {
    ...createProjection(IDS.c1),
    lastSeq: 3,
    latestRun: { runId: IDS.r1, requestId: IDS.q1, state: 'stopped', error: null },
    messages: [
      { runId: IDS.r1, role: 'user', text: '问', status: 'final' },
      { runId: IDS.r1, role: 'assistant', text: '残文', status: 'incomplete' },
    ],
  }
  const stopped = selectAssistantView(state({ conversationId: IDS.c1, projection: stoppedProjection }))
  assert.equal(stopped.showStop, false)
  assert.equal(stopped.runStatusLabel, '已停止 · 未完成')
  assert.equal(stopped.items[1].status, 'incomplete')
  assert.equal(stopped.items[1].text, '残文')
})

test('视图模型：未就绪/重连/离线/授权失败/超限时输入与提示关系正确', () => {
  const setup = selectAssistantView(state({ status: makeStatus({ state: 'setup_required', provider: null, model: null }), draft: '草稿' }))
  assert.equal(setup.canSend, false)
  assert.match(setup.sendDisabledReason, /尚未就绪/)
  assert.equal(setup.connectionNotice.action, 'settings')
  assert.equal(setup.connectionNotice.actionLabel, '查看设置说明')
  assert.equal(setup.serviceReady, false)

  const unavailable = selectAssistantView(
    state({ status: makeStatus({ state: 'unavailable', error: { code: 'SUBSCRIPTION_AUTH', message: '订阅登录需要更新。', action: 'setup' } }), draft: '草稿' }),
  )
  assert.equal(unavailable.canSend, false)
  assert.equal(unavailable.connectionNotice.action, 'settings')
  assert.match(unavailable.connectionNotice.text, /订阅登录需要更新/)

  const starting = selectAssistantView(state({ status: makeStatus({ state: 'starting' }), draft: '草稿' }))
  assert.equal(starting.canSend, false)
  assert.equal(starting.connectionNotice.action, 'none')
  assert.match(starting.connectionNotice.text, /正在启动/)

  const connecting = state({ draft: '问题', connection: { phase: 'connecting', attempt: 0, nextRetryMs: null, failure: null, conversationId: null } })
  assert.equal(selectAssistantView(connecting).canSend, true, '首次发送前无会话订阅，connecting 状态不影响发送')

  const reconnecting = selectAssistantView(
    state({
      draft: '问题',
      conversationId: IDS.c1,
      connection: { phase: 'reconnecting', attempt: 2, nextRetryMs: 2000, failure: null, conversationId: IDS.c1 },
    }),
  )
  assert.equal(reconnecting.connectionNotice.tone, 'warn')
  assert.match(reconnecting.connectionNotice.text, /第 2 次/)
  assert.equal(reconnecting.connectionNotice.action, 'none')
  assert.equal(reconnecting.canSend, true, '重连退避期间 HTTP 仍可用于发送，事件将按 afterSeq 补发')

  const offline = selectAssistantView(
    state({
      draft: '问题',
      conversationId: IDS.c1,
      connection: { phase: 'offline', attempt: 5, nextRetryMs: null, failure: { code: 'RUNTIME_FAILED', message: '断开。', action: 'reconnect' }, conversationId: IDS.c1 },
    }),
  )
  assert.equal(offline.connectionNotice.tone, 'error')
  assert.equal(offline.connectionNotice.action, 'reconnect')
  assert.equal(offline.connectionNotice.actionLabel, '重新连接')
  assert.equal(offline.canSend, false)
  assert.match(offline.sendDisabledReason, /实时连接不可用/)

  const auth = selectAssistantView(
    state({
      draft: '问题',
      connection: { phase: 'auth-required', attempt: 0, nextRetryMs: null, failure: { code: 'LOCAL_AUTH_REQUIRED', message: '本地授权失效。', action: 'none' }, conversationId: null },
    }),
  )
  assert.equal(auth.connectionNotice.action, 'none')
  assert.match(auth.connectionNotice.text, /本机启动入口/)
  assert.equal(auth.canSend, false)

  const over = selectAssistantView(state({ draft: '字'.repeat(12001) }))
  assert.equal(over.overLimit, true)
  assert.equal(over.codePointCount, 12001)
  assert.equal(over.maxCodePoints, 12000)
  assert.equal(over.canSend, false)
  assert.match(over.sendDisabledReason, /12000/)

  const exact = selectAssistantView(state({ draft: '𠀀'.repeat(12000) }))
  assert.equal(exact.overLimit, false)
  assert.equal(exact.canSend, true)

  const busy = selectAssistantView(state({ draft: '问题', turnPending: true }))
  assert.equal(busy.canSend, false)
  assert.equal(busy.canNewConversation, false)
})
