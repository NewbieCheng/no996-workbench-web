import assert from 'node:assert/strict'
import test from 'node:test'
import { LocalApiError } from '../../../src/services/local-workbench/errors.ts'
import { LocalAssistantStore } from '../../../src/services/local-workbench/store.ts'
import { selectAssistantView } from '../../../src/features/ai-assistant/presentation.ts'
import { FakeSocket, FakeTimers, IDS, deferred, flushMicrotasks, frame, makeReceipt, makeSnapshot, makeStatus } from './helpers.mjs'

class FakeClient {
  constructor() {
    this.bootstrapCalls = 0
    this.statusCalls = 0
    this.createCalls = []
    this.submitCalls = []
    this.stopCalls = []
    this.snapshotCalls = []
    this.ticketCalls = []
    this.sockets = []
    this.status = makeStatus()
    this.statusHandler = async () => this.status
    this.bootstrapHandler = async () => {}
    this.createHandler = null
    this.submitHandler = async (conversationId, body) =>
      makeReceipt({ conversationId, requestId: body.requestId, runId: IDS.r1, state: 'accepted' })
    this.stopHandler = async (runId) =>
      makeReceipt({ runId, requestId: IDS.q1, state: 'stopping' })
    this.snapshotHandler = async (conversationId) => makeSnapshot(conversationId)
    this.conversationIds = [IDS.c1, IDS.c2, IDS.c3]
    this.eventsUrl = 'ws://127.0.0.1:4000/local/v1/events'
  }
  async bootstrapFromLocation() {
    this.bootstrapCalls += 1
    await this.bootstrapHandler()
  }
  async getStatus() {
    this.statusCalls += 1
    return this.statusHandler()
  }
  async createConversation(requestId) {
    this.createCalls.push(requestId)
    if (this.createHandler) return this.createHandler(requestId, this.createCalls.length)
    return { conversationId: this.conversationIds[this.createCalls.length - 1] }
  }
  async submitTurn(conversationId, body) {
    this.submitCalls.push({ conversationId, body })
    return this.submitHandler(conversationId, body)
  }
  async stopRun(runId) {
    this.stopCalls.push(runId)
    return this.stopHandler(runId)
  }
  async getSnapshot(conversationId) {
    this.snapshotCalls.push(conversationId)
    return this.snapshotHandler(conversationId, this.snapshotCalls.length)
  }
  async createEventTicket(conversationId, signal) {
    this.ticketCalls.push({ conversationId, signal })
    return {
      ticket: `ticket-${this.ticketCalls.length}-abcdefghijklmnop`,
      expiresAt: new Date(Date.now() + 15000).toISOString(),
    }
  }
  getEventsUrl() {
    return this.eventsUrl
  }
  openWebSocket(url) {
    const socket = new FakeSocket(url)
    this.sockets.push(socket)
    queueMicrotask(() => {
      if (!socket.closed.length) socket.open()
    })
    return socket
  }
}

function makeIdFactory() {
  let n = 0
  return () => {
    n += 1
    return `aaaaaaaa-aaaa-4aaa-8aaa-${String(n).padStart(12, '0')}`
  }
}

async function mount(client, options = {}) {
  const timers = new FakeTimers()
  const store = new LocalAssistantStore(client, {
    timers,
    createId: makeIdFactory(),
    ...options,
  })
  store.activate()
  await flushMicrotasks(16)
  return { store, timers }
}

function transportError() {
  return new LocalApiError(
    { code: 'RUNTIME_FAILED', message: '无法连接本地工作台服务。', action: 'reconnect' },
    { kind: 'transport' },
  )
}

test('启动：激活读取授权与状态；面板开合保留草稿；deactivate 不触发 stop', async () => {
  const client = new FakeClient()
  const { store } = await mount(client)
  assert.equal(client.bootstrapCalls, 1)
  assert.equal(client.statusCalls, 1)
  let state = store.getState()
  assert.equal(state.boot, 'ready')
  assert.equal(state.panelOpen, false)
  assert.equal(selectAssistantView(state).isEmpty, true)

  store.actions.openPanel({ draft: '草稿一段' })
  state = store.getState()
  assert.equal(state.panelOpen, true)
  assert.equal(state.draft, '草稿一段')
  const focus1 = state.focusRequest
  store.actions.closePanel()
  assert.equal(store.getState().panelOpen, false)
  assert.equal(store.getState().draft, '草稿一段')

  store.actions.openPanel()
  assert.equal(store.getState().panelOpen, true)
  assert.equal(store.getState().draft, '草稿一段')
  assert.ok(store.getState().focusRequest > focus1)

  store.actions.openPanel({ draft: '' })
  assert.equal(store.getState().draft, '草稿一段', '空 draft 不覆盖已有输入')

  store.actions.openSettings()
  assert.equal(store.getState().settingsOpen, true)
  store.actions.closeSettings()
  assert.equal(store.getState().settingsOpen, false)

  store.deactivate()
  assert.equal(client.stopCalls.length, 0)
  assert.equal(store.getState().status?.state, 'ready')
})

test('首次发送建会话并订阅；回执/started 不重复用户消息；空 delta 不画气泡；completed 整段覆盖；重复终帧丢弃', async () => {
  const client = new FakeClient()
  let submitDeferred
  let submittedBody = null
  const submittedConversationIds = []
  client.submitHandler = (conversationId, body) => {
    submittedBody = body
    submittedConversationIds.push(conversationId)
    submitDeferred = deferred()
    return submitDeferred.promise
  }
  const { store } = await mount(client)

  store.actions.openPanel()
  store.actions.setDraft('记住\n青竹')
  const sendPromise = store.send()
  await flushMicrotasks(14)

  assert.equal(client.createCalls.length, 1)
  assert.equal(client.submitCalls.length, 1)
  assert.equal(submittedConversationIds[0], IDS.c1)
  assert.equal(submittedBody.text, '记住\n青竹', '保留原始换行，不 trim 提交正文')
  let state = store.getState()
  assert.equal(state.conversationId, IDS.c1)
  assert.equal(state.turnPending, true)
  assert.equal(state.pending.requestId, submittedBody.requestId)
  let view = selectAssistantView(state)
  assert.equal(view.items.length, 1)
  assert.equal(view.items[0].role, 'user')
  assert.equal(view.items[0].status, 'pending')
  assert.equal(view.items[0].text, '记住\n青竹')
  assert.equal(view.showStop, true)
  assert.equal(view.stopDisabled, true, '未拿到 runId 前不能停止')
  assert.equal(view.showTyping, true)

  const socket = client.sockets.at(-1)
  assert.equal(socket.sent.length, 1)
  assert.deepEqual(JSON.parse(socket.sent[0]), {
    type: 'subscribe',
    ticket: 'ticket-1-abcdefghijklmnop',
    conversationId: IDS.c1,
    afterSeq: 0,
  })

  submitDeferred.resolve(makeReceipt({ conversationId: IDS.c1, requestId: submittedBody.requestId, runId: IDS.r1, state: 'accepted' }))
  await sendPromise
  await flushMicrotasks(6)
  state = store.getState()
  assert.equal(state.turnPending, false)
  assert.equal(state.draft, '', '用户未改写输入时，受理成功后清空草稿')
  assert.equal(state.projection.latestRun.state, 'accepted')
  assert.equal(state.pending.runId, IDS.r1)
  view = selectAssistantView(state)
  assert.equal(view.items.length, 1, '回执阶段不重复插入助手空气泡')
  assert.equal(view.showStop, true)

  // 生成期间可以继续输入下一句，不被禁用/吞掉。
  store.actions.setDraft('下一句草稿')
  assert.equal(store.getState().draft, '下一句草稿')

  // started 对齐待确认的乐观用户消息，不产生第二条用户消息。
  socket.message(JSON.stringify(frame('started', 1, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '记住\n青竹' })))
  state = store.getState()
  assert.equal(state.pending, null)
  assert.equal(state.projection.messages.filter((m) => m.role === 'user').length, 1)
  assert.equal(state.projection.messages[0].text, '记住\n青竹')
  view = selectAssistantView(state)
  assert.equal(view.items.length, 1)
  assert.equal(view.showTyping, true)
  assert.equal(view.thinkingLabel, '正在回复…')

  socket.message(JSON.stringify(frame('textDelta', 2, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '收' })))
  let assistant = store.getState().projection.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistant.length, 1)
  assert.equal(assistant[0].text, '收')

  socket.message(JSON.stringify(frame('textDelta', 3, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '' })))
  assistant = store.getState().projection.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistant.length, 1)
  assert.equal(assistant[0].text, '收')

  socket.message(JSON.stringify(frame('textDelta', 4, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '到' })))
  socket.message(JSON.stringify(frame('completed', 5, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '收到，记住青竹' })))
  state = store.getState()
  assistant = state.projection.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistant.length, 1)
  assert.equal(assistant[0].text, '收到，记住青竹')
  assert.equal(assistant[0].status, 'final')
  assert.equal(state.projection.messages.filter((m) => m.role === 'user').length, 1)
  assert.equal(state.draft, '下一句草稿', '生成期间输入的新草稿不被覆盖或吞掉')
  assert.equal(state.projection.latestRun.state, 'completed')

  // 重复终帧、终态后迟到增量不改写正文、不产生新气泡。
  socket.message(JSON.stringify(frame('completed', 5, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '重复终帧' })))
  socket.message(JSON.stringify(frame('textDelta', 6, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '迟到增量' })))
  assistant = store.getState().projection.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistant.length, 1)
  assert.equal(assistant[0].text, '收到，记住青竹')
  assert.equal(client.submitCalls.length, 1)
  view = selectAssistantView(store.getState())
  assert.equal(view.showStop, false)
  assert.equal(view.canSend, true)
})

test('未就绪/空白/超限在本地拒绝且保留输入；确定性失败保留原输入，修改后重试生成新请求 ID', async () => {
  const client = new FakeClient()
  client.status = makeStatus({ state: 'setup_required', provider: null, model: null })
  const { store } = await mount(client)
  store.actions.setDraft('已写好的草稿')
  let view = selectAssistantView(store.getState())
  assert.equal(view.serviceReady, false)
  assert.equal(view.canSend, false)
  assert.equal(view.connectionNotice.action, 'settings')
  assert.match(view.connectionNotice.text, /订阅配置/)

  await store.send()
  assert.equal(client.createCalls.length, 0)
  assert.equal(client.submitCalls.length, 0)
  assert.equal(store.getState().draft, '已写好的草稿')
  assert.match(store.getState().inputError, /订阅配置/)

  client.status = makeStatus()
  await store.refreshStatus()
  assert.equal(store.getState().status.state, 'ready')
  view = selectAssistantView(store.getState())
  assert.equal(view.connectionNotice, null)
  assert.equal(view.canSend, true)

  store.actions.setDraft('   \n\t ')
  await store.send()
  assert.equal(client.createCalls.length, 0)
  assert.match(store.getState().inputError, /请输入/)
  assert.equal(store.getState().draft, '   \n\t ')

  const huge = '字'.repeat(12001)
  store.actions.setDraft(huge)
  view = selectAssistantView(store.getState())
  assert.equal(view.overLimit, true)
  assert.equal(view.canSend, false)
  await store.send()
  assert.equal(client.createCalls.length, 0)
  assert.match(store.getState().inputError, /12000/)
  assert.equal(store.getState().draft, huge, '超限不截断输入')

  // 确定性服务端失败：保留原输入、不写入助手正文、可修改后明确重发（新 requestId）。
  let failNext = true
  let lastRequestId = null
  client.submitHandler = async (conversationId, body) => {
    lastRequestId = body.requestId
    if (failNext) {
      throw new LocalApiError(
        { code: 'BUSY', message: '当前会话仍有活动轮次。', action: 'wait' },
        { kind: 'http', status: 409 },
      )
    }
    return makeReceipt({ conversationId, requestId: body.requestId, runId: IDS.r1, state: 'accepted' })
  }
  store.actions.setDraft('原问题')
  await store.send()
  let state = store.getState()
  assert.equal(state.turnPending, false)
  assert.equal(state.pending, null)
  assert.equal(state.error.code, 'BUSY')
  assert.equal(state.draft, '原问题')
  assert.equal(state.retryText, '原问题')
  assert.equal(state.projection.messages.length, 0, '错误诊断不进入助手正文投影')
  assert.equal(client.submitCalls.length, 1)
  const firstRequestId = lastRequestId

  failNext = false
  await store.send()
  state = store.getState()
  assert.equal(client.submitCalls.length, 2)
  assert.notEqual(lastRequestId, firstRequestId, '用户再次点击是新的明确请求')
  assert.equal(state.error, null)
  assert.equal(state.draft, '')
  assert.equal(state.projection.latestRun.state, 'accepted')
})

test('受理回执丢失：先 GET 快照按 requestId 核对，匹配即恢复且不重发；无记录则 OUTCOME_UNKNOWN，刷新核对后清除', async () => {
  // 4a：回执丢失但快照已受理。
  {
    const client = new FakeClient()
    const initial = makeSnapshot(IDS.c1, {
      lastSeq: 2,
      latestRun: null,
      messages: [
        { runId: IDS.r1, role: 'user', text: '旧问题' },
        { runId: IDS.r1, role: 'assistant', text: '旧回答' },
      ],
    })
    client.status = makeStatus({ currentConversationId: IDS.c1 })
    let lastSubmitted = null
    let snapshotCalls = 0
    client.submitHandler = async (_conv, body) => {
      lastSubmitted = body.requestId
      throw transportError()
    }
    client.snapshotHandler = async (conversationId) => {
      snapshotCalls += 1
      if (snapshotCalls === 1) return initial
      return makeSnapshot(conversationId, {
        lastSeq: 4,
        latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: lastSubmitted, state: 'running' },
        messages: [
          { runId: IDS.r1, role: 'user', text: '旧问题' },
          { runId: IDS.r1, role: 'assistant', text: '旧回答' },
          { runId: IDS.r2, role: 'user', text: '新问题' },
        ],
      })
    }
    const { store } = await mount(client)
    assert.equal(store.getState().projection.messages.length, 2)
    const socketsBefore = client.sockets.length
    store.actions.openPanel()
    store.actions.setDraft('新问题')
    await store.send()
    await flushMicrotasks(10)
    const state = store.getState()
    assert.equal(client.submitCalls.length, 1, '受理回执丢失不自动再次提交')
    assert.equal(client.snapshotCalls.length, 2)
    assert.equal(lastSubmitted, client.submitCalls[0].body.requestId)
    assert.equal(state.error, null)
    assert.equal(state.uncertain, null)
    assert.equal(state.retryText, null)
    assert.equal(state.pending, null)
    assert.equal(state.turnPending, false)
    assert.equal(state.draft, '', '核对为已受理后清空草稿')
    assert.equal(state.projection.latestRun.requestId, lastSubmitted)
    assert.equal(state.projection.latestRun.state, 'running')
    assert.equal(state.projection.lastSeq, 4)
    assert.equal(state.projection.messages.length, 3)
    assert.equal(client.sockets.length, socketsBefore + 1)
    assert.equal(JSON.parse(client.sockets.at(-1).sent[0]).afterSeq, 4)
    // 之后正常终帧仍能到达。
    client.sockets.at(-1).message(
      JSON.stringify(frame('completed', 5, { conversationId: IDS.c1, runId: IDS.r2, requestId: lastSubmitted, text: '核对后的答复' })),
    )
    const assistant = store.getState().projection.messages.filter((m) => m.role === 'assistant').at(-1)
    assert.equal(assistant.text, '核对后的答复')
    assert.equal(assistant.status, 'final')
  }

  // 4b：回执丢失且快照暂未显示该请求。
  {
    const client = new FakeClient()
    const initial = makeSnapshot(IDS.c1, { lastSeq: 0 })
    client.status = makeStatus({ currentConversationId: IDS.c1 })
    let lastSubmitted = null
    let snapshotCalls = 0
    client.submitHandler = async (_conv, body) => {
      lastSubmitted = body.requestId
      throw transportError()
    }
    client.snapshotHandler = async (conversationId) => {
      snapshotCalls += 1
      if (snapshotCalls <= 2) return initial
      return makeSnapshot(conversationId, {
        lastSeq: 1,
        latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: lastSubmitted, state: 'running' },
        messages: [{ runId: IDS.r2, role: 'user', text: '结果未知的问题' }],
      })
    }
    const { store } = await mount(client)
    store.actions.setDraft('结果未知的问题')
    await store.send()
    await flushMicrotasks(10)
    let state = store.getState()
    assert.equal(client.submitCalls.length, 1)
    assert.equal(state.error.code, 'OUTCOME_UNKNOWN')
    assert.equal(state.uncertain.requestId, lastSubmitted)
    assert.equal(state.retryText, '结果未知的问题')
    assert.equal(state.draft, '结果未知的问题', '结果未知时保留原输入，供用户核对/修改')
    assert.equal(state.pending, null)
    assert.equal(state.turnPending, false)
    assert.equal(state.projection.messages.length, 0)

    // 用户显式刷新会话：快照出现同一 requestId 后清除未知状态，不重发。
    await store.refreshConversation()
    await flushMicrotasks(10)
    state = store.getState()
    assert.equal(state.error, null)
    assert.equal(state.uncertain, null)
    assert.equal(state.retryText, null)
    assert.equal(state.projection.latestRun.requestId, lastSubmitted)
    assert.equal(client.submitCalls.length, 1)
  }
})

test('停止：生成时展示停止，双击只发一次 stopRun；stopping/stopped 标未完成；终态后迟到帧不改写', async () => {
  const client = new FakeClient()
  const snapshot = makeSnapshot(IDS.c1, {
    lastSeq: 2,
    latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'running' },
    messages: [
      { runId: IDS.r2, role: 'user', text: '写一段长文' },
      { runId: IDS.r2, role: 'assistant', text: '写到一半' },
    ],
  })
  client.status = makeStatus({ currentConversationId: IDS.c1 })
  client.snapshotHandler = async () => snapshot
  let stopDeferred
  client.stopHandler = (runId) => {
    stopDeferred = deferred()
    return stopDeferred.promise
  }
  const { store } = await mount(client)
  let view = selectAssistantView(store.getState())
  assert.equal(view.showStop, true)
  assert.equal(view.canStop, true)
  assert.equal(view.stopDisabled, false)
  assert.equal(view.stopLabel, '停止')
  const socket = client.sockets.at(-1)

  const first = store.stop()
  const second = store.stop()
  await second
  await flushMicrotasks(6)
  assert.equal(client.stopCalls.length, 1, '停止中再次点击不触发第二次 close')
  assert.equal(client.stopCalls[0], IDS.r2)
  assert.equal(store.getState().stopPending, true)
  assert.equal(selectAssistantView(store.getState()).stopLabel, '停止中…')

  stopDeferred.resolve(makeReceipt({ conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'stopping' }))
  await first
  await flushMicrotasks(6)
  assert.equal(client.stopCalls.length, 1)
  let state = store.getState()
  assert.equal(state.stopPending, false)
  assert.equal(state.projection.latestRun.state, 'stopping')
  view = selectAssistantView(state)
  assert.equal(view.stopDisabled, true, 'stopping 状态不允许再次停止')
  assert.equal(view.stopLabel, '停止中…')
  await store.stop()
  assert.equal(client.stopCalls.length, 1)

  socket.message(JSON.stringify(frame('stopped', 3, { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2 })))
  state = store.getState()
  assert.equal(state.projection.latestRun.state, 'stopped')
  const assistant = state.projection.messages.filter((m) => m.role === 'assistant')
  assert.equal(assistant.length, 1)
  assert.equal(assistant[0].text, '写到一半')
  assert.equal(assistant[0].status, 'incomplete')
  view = selectAssistantView(state)
  assert.equal(view.runStatusLabel, '已停止 · 未完成')
  assert.equal(view.items.find((item) => item.role === 'assistant').status, 'incomplete')
  assert.equal(view.showStop, false)

  // 迟到 completed 不能把已停止的残文变成功。
  socket.message(JSON.stringify(frame('completed', 4, { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, text: '迟到完整回答' })))
  assert.equal(store.getState().projection.messages.find((m) => m.role === 'assistant').text, '写到一半')
  assert.equal(store.getState().projection.latestRun.state, 'stopped')
  await store.stop()
  assert.equal(client.stopCalls.length, 1)

  // 已完成轮次不再显示停止，调用 stop 不发请求。
  const before = client.stopCalls.length
  await store.stop()
  assert.equal(client.stopCalls.length, before)
})

test('并发提交/双击只发一次；活动轮次中禁止并发与新对话；新对话只切业务绑定，旧会话事件不串话', async () => {
  const client = new FakeClient()
  let submitDeferred
  let submitBody = null
  client.submitHandler = (conversationId, body) => {
    submitBody = body
    submitDeferred = deferred()
    return submitDeferred.promise
  }
  const { store } = await mount(client)
  store.actions.openPanel()
  store.actions.setDraft('问题一')
  const first = store.send()
  const duplicate = store.send()
  await duplicate
  await flushMicrotasks(12)
  assert.equal(client.submitCalls.length, 1, '双击只触发一次提交')
  assert.equal(client.createCalls.length, 1)
  const firstConvSockets = client.sockets.length
  assert.equal(firstConvSockets, 1)
  await store.newConversation()
  assert.equal(client.createCalls.length, 1, '发送中不能新建会话')

  submitDeferred.resolve(makeReceipt({ conversationId: IDS.c1, requestId: submitBody.requestId, runId: IDS.r1, state: 'accepted' }))
  await first
  await flushMicrotasks(6)
  const socket1 = client.sockets[0]
  socket1.message(JSON.stringify(frame('started', 1, { conversationId: IDS.c1, runId: IDS.r1, requestId: submitBody.requestId, text: '问题一' })))
  assert.equal(store.getState().projection.latestRun.state, 'running')

  store.actions.setDraft('期间输入')
  await store.send()
  assert.equal(client.submitCalls.length, 1, '活动轮次中不并发提交')
  assert.equal(store.getState().draft, '期间输入')
  await store.newConversation()
  assert.equal(client.createCalls.length, 1, '活动轮次中不创建新会话')

  socket1.message(JSON.stringify(frame('completed', 2, { conversationId: IDS.c1, runId: IDS.r1, requestId: submitBody.requestId, text: '答一' })))
  assert.equal(store.getState().projection.messages.length, 2)

  store.actions.setDraft('新对话草稿')
  await store.newConversation()
  await flushMicrotasks(10)
  let state = store.getState()
  assert.equal(client.createCalls.length, 2)
  assert.equal(state.conversationId, IDS.c2)
  assert.equal(state.status.currentConversationId, IDS.c2)
  assert.equal(state.projection.messages.length, 0, '新会话不显示旧会话消息')
  assert.equal(state.projection.latestRun, null)
  assert.equal(state.draft, '新对话草稿', '新对话保留未发草稿')
  assert.equal(state.error, null)
  assert.ok(socket1.closed.length >= 1, '旧订阅已关闭')
  assert.equal(client.sockets.length, firstConvSockets + 1)
  assert.equal(JSON.parse(client.sockets.at(-1).sent[0]).conversationId, IDS.c2)
  assert.equal(JSON.parse(client.sockets.at(-1).sent[0]).afterSeq, 0)

  // 新会话发送使用 c2，不携带旧会话历史；旧 socket 上迟到事件不影响当前状态。
  submitDeferred = null
  client.submitHandler = async (conversationId, body) =>
    makeReceipt({ conversationId, requestId: body.requestId, runId: IDS.r2, state: 'accepted' })
  store.actions.setDraft('新会话问题')
  await store.send()
  await flushMicrotasks(8)
  state = store.getState()
  assert.equal(state.conversationId, IDS.c2)
  assert.equal(client.submitCalls.length, 2)
  assert.equal(client.submitCalls[1].conversationId, IDS.c2)
  assert.equal(client.submitCalls[1].body.text, '新会话问题')
  assert.equal(state.projection.messages.length, 0, '新会话不拼接旧消息')
  const socketsBeforeOld = client.sockets.length
  socket1.onmessage?.({
    data: JSON.stringify(frame('textDelta', 99, { conversationId: IDS.c1, runId: IDS.r1, requestId: submitBody.requestId, text: '旧会话迟到' })),
  })
  assert.equal(store.getState().projection.messages.length, 0)
  assert.equal(client.sockets.length, socketsBeforeOld)
})

test('断流空洞触发回读快照并以新 lastSeq 重订阅；手动重连读取失败显示 offline 后可恢复', async () => {
  const client = new FakeClient()
  const active = makeSnapshot(IDS.c1, {
    lastSeq: 1,
    latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'running' },
    messages: [{ runId: IDS.r2, role: 'user', text: '问' }],
  })
  client.status = makeStatus({ currentConversationId: IDS.c1 })
  let snapshotCalls = 0
  let latestSnapshot = active
  let failSnapshot = false
  client.snapshotHandler = async () => {
    snapshotCalls += 1
    if (failSnapshot) throw transportError()
    return latestSnapshot
  }
  const { store } = await mount(client)
  const socket0 = client.sockets[0]
  assert.equal(JSON.parse(socket0.sent[0]).afterSeq, 1)
  socket0.message(JSON.stringify(frame('textDelta', 2, { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, text: '半' })))
  assert.equal(store.getState().projection.messages.find((m) => m.role === 'assistant').text, '半')

  // 下一帧跳到 seq 4：游标空洞，触发 resync 回读快照。
  latestSnapshot = makeSnapshot(IDS.c1, {
    lastSeq: 4,
    latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'completed' },
    messages: [
      { runId: IDS.r2, role: 'user', text: '问' },
      { runId: IDS.r2, role: 'assistant', text: '完整回答' },
    ],
  })
  socket0.message(JSON.stringify(frame('textDelta', 4, { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, text: '跳号' })))
  await flushMicrotasks(14)
  let state = store.getState()
  assert.equal(snapshotCalls, 2)
  assert.equal(state.projection.lastSeq, 4)
  assert.equal(state.projection.messages.length, 2)
  assert.equal(state.projection.messages[1].text, '完整回答')
  assert.equal(state.projection.messages[1].status, 'final')
  assert.equal(state.projection.latestRun.state, 'completed')
  assert.equal(client.sockets.length, 2)
  assert.ok(socket0.closed.length >= 1)
  assert.equal(JSON.parse(client.sockets[1].sent[0]).afterSeq, 4)
  assert.equal(client.submitCalls.length, 0, 'resync 不重发 prompt')

  // 手动重连时快照读取失败 -> offline + 错误提示；恢复后再手动重连成功。
  failSnapshot = true
  await store.manualReconnect()
  await flushMicrotasks(8)
  state = store.getState()
  assert.equal(state.connection.phase, 'offline')
  assert.equal(state.connection.failure.action, 'reconnect')
  assert.ok(state.error)
  assert.match(state.error.message, /手动重新连接/)
  assert.equal(state.projection.messages[1].text, '完整回答', '读取失败不清空已确认展示')
  const views = selectAssistantView(state)
  assert.equal(views.connectionNotice.action, 'reconnect')
  assert.equal(views.connectionNotice.actionLabel, '重新连接')

  failSnapshot = false
  latestSnapshot = makeSnapshot(IDS.c1, {
    lastSeq: 5,
    latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'completed' },
    messages: [
      { runId: IDS.r2, role: 'user', text: '问' },
      { runId: IDS.r2, role: 'assistant', text: '核对后的完整回答' },
    ],
  })
  await store.manualReconnect()
  await flushMicrotasks(14)
  state = store.getState()
  assert.equal(state.error, null)
  assert.equal(state.projection.messages[1].text, '核对后的完整回答')
  assert.equal(state.connection.phase, 'live')
  assert.equal(client.sockets.length, 3)
  assert.equal(JSON.parse(client.sockets[2].sent[0]).afterSeq, 5)
  assert.equal(client.submitCalls.length, 0)
})

test('关闭抽屉不取消后台轮次；deactivate 仅清理本页连接与计时器；重新激活只恢复快照不重发', async () => {
  const client = new FakeClient()
  let snapshot = makeSnapshot(IDS.c1, {
    lastSeq: 1,
    latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'running' },
    messages: [{ runId: IDS.r2, role: 'user', text: '后台继续' }],
  })
  client.status = makeStatus({ currentConversationId: IDS.c1 })
  client.snapshotHandler = async () => snapshot
  const { store } = await mount(client)
  store.actions.openPanel()
  const socket = client.sockets[0]
  store.actions.closePanel()
  assert.equal(store.getState().panelOpen, false)
  assert.equal(client.stopCalls.length, 0)
  assert.ok(socket.closed.length === 0, '关闭抽屉不断开运行时/事件订阅')
  socket.message(JSON.stringify(frame('textDelta', 2, { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, text: '抽屉关闭时到达的增量' })))
  assert.equal(store.getState().projection.messages.find((m) => m.role === 'assistant').text, '抽屉关闭时到达的增量')
  store.actions.openPanel()
  assert.equal(selectAssistantView(store.getState()).items.length, 2)
  assert.equal(client.stopCalls.length, 0)

  store.deactivate()
  assert.ok(socket.closed.length >= 1)
  assert.equal(client.stopCalls.length, 0, '组件卸载/停用不调用停止服务端轮次')
  assert.equal(store.getState().connection.phase, 'idle')

  snapshot = makeSnapshot(IDS.c1, {
    lastSeq: 3,
    latestRun: { conversationId: IDS.c1, runId: IDS.r2, requestId: IDS.q2, state: 'completed' },
    messages: [
      { runId: IDS.r2, role: 'user', text: '后台继续' },
      { runId: IDS.r2, role: 'assistant', text: '服务端完成后的回答' },
    ],
  })
  store.activate()
  await flushMicrotasks(16)
  const state = store.getState()
  assert.equal(state.boot, 'ready')
  assert.equal(state.projection.messages[1].text, '服务端完成后的回答')
  assert.equal(state.projection.messages[1].status, 'final')
  assert.equal(client.submitCalls.length, 0, '刷新/重挂载只恢复快照，不自动重发')
  assert.equal(client.stopCalls.length, 0)
  assert.equal(client.sockets.length, 2)
  assert.equal(JSON.parse(client.sockets[1].sent[0]).afterSeq, 3)
})

test('本地授权失败：启动显示需从本机启动入口重新进入，不把本地票据问题说成订阅失效', async () => {
  const client = new FakeClient()
  client.bootstrapHandler = async () => {
    throw new LocalApiError(
      { code: 'LOCAL_AUTH_REQUIRED', message: '本地授权已失效。', action: 'none' },
      { kind: 'http', status: 401 },
    )
  }
  const { store } = await mount(client)
  const state = store.getState()
  assert.equal(state.boot, 'error')
  assert.equal(state.bootError.code, 'LOCAL_AUTH_REQUIRED')
  assert.equal(state.statusError.code, 'LOCAL_AUTH_REQUIRED')
  assert.equal(state.connection.phase, 'auth-required')
  assert.equal(client.statusCalls, 0)
  const view = selectAssistantView(state)
  assert.equal(view.serviceReady, false)
  assert.equal(view.connectionNotice.action, 'none')
  assert.match(view.connectionNotice.text, /本机启动入口/)
  assert.match(view.service.label, /本机启动入口/)
  assert.ok(!view.connectionNotice.text.includes('订阅失效'))
})

test('未知/失败事件的诊断与助手正文隔离；终态后用户可再次明确发送新轮次', async () => {
  const client = new FakeClient()
  let submitDeferred
  let submittedBody = null
  let call = 0
  client.submitHandler = (conversationId, body) => {
    call += 1
    submittedBody = body
    if (call === 1) {
      submitDeferred = deferred()
      return submitDeferred.promise
    }
    return Promise.resolve(makeReceipt({ conversationId, requestId: body.requestId, runId: IDS.r2, state: 'accepted' }))
  }
  const { store } = await mount(client)
  store.actions.setDraft('第一问')
  const first = store.send()
  await flushMicrotasks(12)
  submitDeferred.resolve(makeReceipt({ conversationId: IDS.c1, requestId: submittedBody.requestId, runId: IDS.r1, state: 'accepted' }))
  await first
  await flushMicrotasks(6)
  const socket = client.sockets[0]
  socket.message(JSON.stringify(frame('started', 1, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '第一问' })))
  socket.message(JSON.stringify(frame('textDelta', 2, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, text: '不完整' })))
  const failure = { code: 'RATE_LIMITED', message: '请求过于频繁，请稍后重试。', action: 'wait' }
  socket.message(JSON.stringify(frame('failed', 3, { conversationId: IDS.c1, runId: IDS.r1, requestId: submittedBody.requestId, error: failure })))
  const state = store.getState()
  assert.equal(state.error, null, '运行失败诊断不混入发送动作错误')
  assert.equal(state.projection.latestRun.state, 'failed')
  assert.deepEqual(state.projection.latestRun.error, failure)
  const assistant = state.projection.messages.find((m) => m.role === 'assistant')
  assert.equal(assistant.text, '不完整')
  assert.equal(assistant.status, 'incomplete')
  assert.ok(!assistant.text.includes('频繁'))
  const view = selectAssistantView(state)
  assert.equal(view.runStatusLabel, '回复失败 · 未完成')
  assert.equal(view.showStop, false)
  assert.equal(view.canSend, false, '草稿为空时发送禁用')

  store.actions.setDraft('新的一问')
  const second = store.send()
  await second
  await flushMicrotasks(8)
  assert.equal(client.submitCalls.length, 2, '终态后再次点击是新的明确请求')
  assert.equal(client.submitCalls[1].conversationId, IDS.c1)
  assert.notEqual(client.submitCalls[1].body.requestId, client.submitCalls[0].body.requestId)
})

test('归档当前会话清空 conversationId 后，新对话仍可创建并保留草稿', async () => {
  const client = new FakeClient()
  const { store } = await mount(client)
  assert.equal(store.getState().conversationId, null, '初始或归档后没有当前会话')
  store.actions.setDraft('归档后仍想保留的草稿')
  await store.newConversation()
  await flushMicrotasks(12)
  const state = store.getState()
  assert.equal(client.createCalls.length, 1, '空当前会话不得吞掉新对话请求')
  assert.equal(state.conversationId, IDS.c1)
  assert.equal(state.status.currentConversationId, IDS.c1)
  assert.equal(state.draft, '归档后仍想保留的草稿')
  assert.equal(state.conversationPending, false)
  assert.equal(client.sockets.length, 1)
  assert.equal(JSON.parse(client.sockets[0].sent[0]).conversationId, IDS.c1)
})
