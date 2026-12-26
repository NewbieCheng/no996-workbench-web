/**
 * Phase 3 step 06 probe plugin: deterministic fake LlmAdapter + evidence.
 *
 * Loaded only through the project-local overlay `probe.patch.yml` into a fresh
 * OS-temp DSH_HOME. It never calls the network or a real model. The fake model
 * is a tiny marker-scripted policy: it finds the latest user-role message whose
 * text contains one of the markers below and advances through that marker's
 * script by counting assistant messages after it. Scripts drive real official
 * tools (subagent, team_task_*, team_task_update, send_message) so the Host's
 * real execution chain owns role-preset dispatch, task assignment and durable
 * events.
 *
 * NO996_BIND06_OUT points at the evidence directory.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'

export const name = 'no996-bind06-probe'
export const inject = ['llm', 'tools']

const PROVIDER = 'no996-bind06-probe'
const MODEL = 'bind06-probe-v1'
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms))

const S = (text) => ({ kind: 'text', text })
const T = (toolName, args) => ({ kind: 'tool', toolName, args })

const SCRIPTS = {
  // A single native composer turn, with no calls to the batch dispatcher.
  HOME_TEAM_PROBE: [
    T('team_task_create', { subject: '[商务部] 测试简报', description: '离线验证共享板与岗位绑定' }),
    ...[
      ['advisor', 'no996-advisor'], ['dispatcher', 'no996-dispatcher'],
      ['business', 'no996-business'], ['content', 'no996-text'], ['visual', 'no996-image'],
      ['video-edit', 'openfilm-video-editing'], ['product-ops', 'no996-product-ops'], ['legal', 'no996-review'],
    ].map(([name, agent_preset]) => T('subagent', {
      name, agent_preset, description: `离线岗位 ${name}`,
      prompt: name === 'business' ? 'HOME_BIZ_PROBE' : '仅确认就绪，不生成素材。',
    })),
    S('离线组织验证结束。'),
  ],
  HOME_BIZ_PROBE: [
    T('team_task_update', { task_id: 'task-1', expected_revision: 1, action: 'claim' }),
    T('skill', { name: 'no996-dept-business-brief' }),
    T('team_task_update', { task_id: 'task-1', expected_revision: 2, action: 'complete' }),
    S('合成简报，不代表真实交付。'),
  ],
  // Delivery template: stable topological worker names, no script for the root.
  '，行 planner）。': [
    T('skill', {name:'no996-studio-xiaohongshu-angles'}),
    T('team_task_update', {task_id:'task-1', expected_revision:2, action:'complete'}),
    T('send_message', {agent:'worker-2', message:'NATIVE_COPY_HANDOFF: 方案已确认。'}),
    T('send_message', {agent:'worker-3', message:'NATIVE_PLAN_HANDOFF: 方案已确认。'}),
    S('NATIVE_PLAN_SENT'),
  ],
  NATIVE_COPY_HANDOFF: [
    T('skill', {name:'no996-studio-copywriting'}),
    T('team_task_update', {task_id:'task-2', expected_revision:1, action:'claim'}),
    T('team_task_update', {task_id:'task-2', expected_revision:2, action:'complete'}),
    T('send_message', {agent:'worker-4', message:'NATIVE_COPY_READY: 样例标题。'}),
    S('NATIVE_COPY_SENT'),
  ],
  NATIVE_PLAN_HANDOFF: [
    T('skill', {name:'no996-studio-product-images-plan'}),
    T('team_task_update', {task_id:'task-3', expected_revision:1, action:'claim'}),
    T('team_task_update', {task_id:'task-3', expected_revision:2, action:'complete'}),
    T('send_message', {agent:'worker-4', message:'NATIVE_PLAN_READY: 产品细节文字方案。'}),
    S('NATIVE_VISUAL_PLAN_SENT'),
  ],
  NATIVE_COPY_READY: [S('已接收样例标题。')],
  NATIVE_PLAN_READY: [S('已接收视觉文字方案。')],
  // ---- root: commander preset tool schema check --------------------------
  ROOT_SCHEMA_CHECK: [
    S('ROOT_SCHEMA_ACK: 总指挥工具模式已读取。'),
  ],
  // One user turn; the real Host delivers both cross-member messages.
  ROOT_COLLABORATE: [
    T('team_task_create', { subject: '标题创作', description: '写标题并交给审核成员。' }),
    T('subagent', { name: 'reviewer', description: '独立审核', agent_preset: 'no996-review', prompt: 'REVIEW_READY: 等待交接。' }),
    T('subagent', { name: 'author', description: '文本创作', agent_preset: 'no996-text', prompt: 'AUTHOR_READY: 等待分派。' }),
    T('team_task_update', { task_id: 'task-1', expected_revision: 1, action: 'reassign', owner: 'author' }),
    T('send_message', { agent: 'author', message: 'WRITE_TITLE: 完成 task-1 后交接给 reviewer。' }),
    S('已分工。'),
  ],
  REVIEW_READY: [S('等待文案。')],
  AUTHOR_READY: [S('等待分工。')],
  WRITE_TITLE: [
    T('team_task_update', { task_id: 'task-1', expected_revision: 2, action: 'complete' }),
    T('send_message', { agent: 'reviewer', message: 'CHECK_TITLE: 标题「春风入杯」，请核对 task-1。' }),
    S('文案已提交。'),
  ],
  CHECK_TITLE: [
    T('team_task_get', { task_id: 'task-1' }),
    T('send_message', { agent: 'lead', message: 'TITLE_APPROVED: 审核通过，春风入杯。' }),
    S('已回传审核结果。'),
  ],
  TITLE_APPROVED: [S('ROOT_DELIVERY: 春风入杯。')],

  // ---- root: spawn one role-preset child with an arbitrary runtime name ---
  ROOT_SPAWN_COPYWRITER: [
    T('subagent', {
      description: '文案岗成员（任意运行名）',
      name: 'xiaowang',
      prompt: 'MEMBER_INTRO: 请只回复就绪确认。',
      agent_preset: 'no996-text',
    }),
    S('ROOT_SPAWNED_COPYWRITER: xiaowang 已创建。'),
  ],

  // ---- root: create task-1 then assign it to the runtime child name ------
  ROOT_CREATE_TASK: [
    T('team_task_create', {
      subject: 'BIND06 标题改写：文案岗定向修改',
      description: '合成任务：请文案岗把标题改短并引用 task-1。当前为初始任务描述。',
      write_scopes: ['deliverables/binding06'],
    }),
    T('team_task_list', {}),
    S('ROOT_TASK_CREATED: task-1 已创建。'),
  ],
  ROOT_ASSIGN_TASK: [
    T('team_task_update', {
      task_id: 'task-1',
      expected_revision: 1,
      action: 'reassign',
      owner: 'xiaowang',
    }),
    S('ROOT_TASK_ASSIGNED: task-1 已指派 xiaowang。'),
  ],

  // ---- root: invalid preset not allowed for this commander ---------------
  ROOT_BAD_PRESET: [
    T('subagent', {
      description: '不在允许清单内的岗位',
      name: 'bad-preset-member',
      prompt: 'BAD_PRESET_PROMPT: 不应创建。',
      agent_preset: 'no996-team-lead',
    }),
    S('ROOT_BAD_PRESET_DONE: 已尝试越权岗位派发。'),
  ],

  // ---- root: pre-start select flow session --------------------------------
  PRESET_SELECT_CHECK: [
    S('PRESET_SELECT_ACK: 预选总指挥预设会话已按总指挥工具模式就绪。'),
  ],
  ROOT_AFTER_RESTART: [
    S('ROOT_RESTART_ACK: 重启后总指挥会话仍可恢复。'),
  ],

  // ---- child: copywriter preset member ------------------------------------
  MEMBER_INTRO: [
    S('MEMBER_INTRO_ACK: 文案岗成员就绪。'),
  ],
  MEMBER_DIRECT_EDIT: [
    T('team_task_get', { task_id: 'task-1' }),
    T('team_task_update', {
      task_id: 'task-1',
      expected_revision: 2,
      action: 'edit',
      description: '合成任务：文案岗已按群内定向要求把标题改短并引用 task-1；BIND06_EDIT_TOKEN。',
    }),
    S('MEMBER_DIRECT_EDIT_ACK: 已把标题改短并引用任务 task-1。'),
  ],
  MEMBER_HOLD: {
    hold: true,
    text: 'MEMBER_HOLD_RELEASED_ACK: 忙碌保持轮已释放并完成。',
  },
  MEMBER_BUSY_SECOND: [
    S('MEMBER_BUSY_SECOND_ACK: 忙碌期间排队的定向消息已在后续回合完成。'),
  ],
}

export function apply(ctx) {
  const outDir = process.env.NO996_BIND06_OUT
  if (typeof outDir !== 'string' || outDir.length === 0) {
    throw new Error('no996-bind06-probe: NO996_BIND06_OUT is required')
  }
  mkdirSync(outDir, { recursive: true })
  const requestsDir = join(outDir, 'requests')
  mkdirSync(requestsDir, { recursive: true })
  const eventsFile = join(outDir, 'events.jsonl')
  const controlFile = process.env.NO996_BIND06_CONTROL || join(outDir, 'control.json')
  if (!existsSync(controlFile)) writeFileSync(controlFile, JSON.stringify({ releaseMember: false }))
  let requestSeq = 0

  function record(entry) {
    try {
      appendFileSync(eventsFile, JSON.stringify({ observedAt: new Date().toISOString(), ...entry }) + '\n')
    } catch (error) {
      console.error('no996-bind06-probe: append evidence failed: ' + String(error))
    }
  }
  function textOf(content) {
    if (typeof content === 'string') return content
    if (!Array.isArray(content)) return ''
    return content.filter((block) => block && block.type === 'text').map((block) => block.text).join('')
  }
  function readControl() {
    try {
      if (!existsSync(controlFile)) return {}
      const parsed = JSON.parse(readFileSync(controlFile, 'utf8'))
      return parsed !== null && typeof parsed === 'object' ? parsed : {}
    } catch {
      return {}
    }
  }
  function incomingText(options) {
    const messages = Array.isArray(options.messages) ? options.messages : []
    const synthetic = new Set(['runtime-context', 'skill-catalog', 'time-context', 'agent-instructions'])
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const message = messages[i]
      if (message?.role !== 'user') continue
      if (synthetic.has(message.source?.kind)) continue
      return textOf(message.content)
    }
    return ''
  }
  function findTrigger(options) {
    const messages = Array.isArray(options.messages) ? options.messages : []
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const message = messages[i]
      if (message?.role !== 'user') continue
      const text = textOf(message.content)
      for (const key of Object.keys(SCRIPTS)) {
        if (text.includes(key)) return { key, index: i, script: SCRIPTS[key], text }
      }
    }
    return null
  }
  function assistantCountAfter(options, index) {
    let count = 0
    for (let i = index + 1; i < options.messages.length; i += 1) {
      if (options.messages[i]?.role === 'assistant') count += 1
    }
    return count
  }
  function* plainTextChunks(text) {
    yield { type: 'block-start', index: 0, blockType: 'text' }
    yield { type: 'text-delta', index: 0, text }
    yield { type: 'block-end', index: 0, block: { type: 'text', text } }
    yield { type: 'usage', usage: { inputTokens: 64, outputTokens: 8 } }
    yield { type: 'finish', reason: { kind: 'stop' } }
  }
  function* toolCallChunks(index, toolName, args) {
    const id = 'bind06-call-' + index
    const raw = JSON.stringify(args)
    yield { type: 'block-start', index: 0, blockType: 'tool-call' }
    yield { type: 'tool-call-delta', index: 0, id, name: toolName, argumentsDelta: raw }
    yield { type: 'block-end', index: 0, block: { type: 'tool-call', id, name: toolName, arguments: raw } }
    yield { type: 'usage', usage: { inputTokens: 64, outputTokens: 12 } }
    yield { type: 'finish', reason: { kind: 'tool-calls' } }
  }

  class Bind06ProbeAdapter extends LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: 'No996 Bind06 Probe (offline test double)' }
    }
    listModels(provider) {
      return Promise.resolve([{
        provider,
        id: MODEL,
        name: 'Bind06 Probe Deterministic',
        description: 'Offline fake model for role-binding probes; never calls a network.',
      }])
    }
    resolveModel(provider, model) {
      return Promise.resolve({
        provider,
        id: model,
        name: 'Bind06 Probe Deterministic',
        context: { contextWindow: 128000 },
      })
    }
    async *stream(options) {
      const index = ++requestSeq
      const trigger = findTrigger(options)
      const step = trigger === null ? null : assistantCountAfter(options, trigger.index)
      const incoming = incomingText(options)
      const systemText = Array.isArray(options.messages) && options.messages[0]?.role === 'system'
        ? textOf(options.messages[0].content)
        : ''
      const snapshot = {
        capturedAt: new Date().toISOString(),
        index,
        note: 'Exact GenerateOptions at registered LlmAdapter.stream; signal omitted.',
        provider: options.provider,
        model: options.model,
        ...(options.purpose === undefined ? {} : { purpose: options.purpose }),
        ...(options.sessionId === undefined ? {} : { sessionId: options.sessionId }),
        ...(options.tools === undefined ? {} : { tools: options.tools }),
        ...(options.toolHistory === undefined ? {} : { toolHistory: options.toolHistory }),
        messages: options.messages,
      }
      const snapshotName = String(index).padStart(4, '0') + '.json'
      writeFileSync(join(requestsDir, snapshotName), JSON.stringify(snapshot, null, 2))
      record({
        kind: 'adapter-request',
        index,
        provider: options.provider,
        model: options.model,
        purpose: options.purpose ?? null,
        sessionId: options.sessionId ?? null,
        incomingText: incoming.slice(0, 600),
        systemHead: systemText.slice(0, 240),
        toolNames: Array.isArray(options.tools) ? options.tools.map((tool) => tool.name).sort() : null,
        trigger: trigger?.key ?? null,
        step,
        snapshotFile: 'requests/' + snapshotName,
      })
      if (options.purpose !== undefined) {
        yield* plainTextChunks('Bind06 Probe Title')
        return
      }
      if (trigger === null || step === null) {
        yield* plainTextChunks('BIND06_PLAIN_REPLY: 无脚本标记，仅回复。')
        return
      }
      if (['NATIVE_COPY_READY','NATIVE_PLAN_READY'].includes(trigger.key) &&
          ['NATIVE_COPY_READY','NATIVE_PLAN_READY'].every(key => options.messages.some(m => m.role === 'user' && textOf(m.content).includes(key)))) {
        trigger.script = [
          T('skill', {name:'no996-studio-review-draft'}),
          T('team_task_update', {task_id:'task-4', expected_revision:1, action:'claim'}),
          T('team_task_update', {task_id:'task-4', expected_revision:2, action:'complete'}),
          S('NATIVE_REVIEW_DONE'),
        ]
      }
      if (!Array.isArray(trigger.script)) {
        if (trigger.script.hold === true) {
          const started = Date.now()
          while (readControl().releaseMember !== true && Date.now() - started < 60_000) await sleep(40)
          yield* plainTextChunks(trigger.script.text)
          return
        }
        throw new Error('no996-bind06-probe: malformed script for ' + trigger.key)
      }
      const entry = Array.isArray(trigger.script) ? trigger.script[step] : undefined
      if (entry === undefined) {
        yield* plainTextChunks('BIND06_PLAIN_REPLY: 脚本已完成，仅回复。')
        return
      }
      if (entry.kind === 'text') {
        yield* plainTextChunks(entry.text)
        return
      }
      yield* toolCallChunks(index, entry.toolName, entry.args)
    }
  }

  // ---------------------------------------------------------------------
  // Evidence recorders only; they never mutate events or deliver messages.
  // ---------------------------------------------------------------------
  ctx.on('session/event', (session, event) => {
    record({ kind: 'session-event', sessionId: session.id, event })
  })
  ctx.on('agent/created', (payload) => {
    const agent = payload?.agent
    record({
      kind: 'agent-event',
      eventType: 'agent/created',
      agentId: agent?.id ?? null,
      sessionId: agent?.session?.id ?? null,
      source: payload?.source ?? null,
      header: agent?.session?.header ?? null,
      payloadKeys: payload && typeof payload === 'object' ? Object.keys(payload) : [],
      agentKeys: agent && typeof agent === 'object' ? Object.keys(agent) : [],
    })
  })
  ctx.on('agent/inbox/claimed', (payload) => {
    record({
      kind: 'agent-event',
      eventType: 'agent/inbox/claimed',
      agentId: payload.agent.id,
      sessionId: payload.agent.session?.id ?? payload.agent.id,
      turn: payload.turn,
      messageId: payload.message.id,
      messageText: textOf(payload.message.content),
      messageSource: payload.message.source,
    })
  })
  ctx.on('subagent/start', (info) => {
    record({ kind: 'subagent-event', eventType: 'subagent/start', ...info })
  })
  ctx.on('subagent/end', (info) => {
    record({
      kind: 'subagent-event',
      eventType: 'subagent/end',
      runId: info.runId,
      provider: info.provider,
      parentSessionId: info.parentSessionId,
      id: info.id,
      local: info.local,
      stopReason: info.stopReason,
      lastText: textOf(info.lastAssistantMessage),
    })
  })

  ctx.llm.registerAdapter([PROVIDER], new Bind06ProbeAdapter())
  record({ kind: 'plugin-load', plugin: name, provider: PROVIDER, model: MODEL })
}
