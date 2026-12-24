/**
 * Phase 3 step 05 probe plugin: deterministic fake LlmAdapter + event evidence.
 *
 * Loaded only through the project-local overlay `probe.patch.yml` into a fresh
 * temporary DSH_HOME. It never calls a network or a real model. The fake model
 * is a tiny scripted policy: it finds the latest user-role message containing
 * one of the marker keys below and advances through that marker's script by
 * counting assistant messages after it. The scripts exercise real official
 * tools (subagent, send_message, team_task_*) so the Host's real execution
 * chain owns child creation, inbox delivery and the durable task board.
 *
 * NO996_TEAM05_OUT points at the evidence directory; NO996_TEAM05_CONTROL
 * points at a test-owned JSON control file (only `releaseA` for the hold gate).
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { LlmAdapter } from '@deepseek-ai/dsh-llm'

export const name = 'no996-team05-probe'
export const inject = ['llm', 'tools']

const PROVIDER = 'no996-probe'
const MODEL = 'team05-probe-v1'
const sleep = (ms) => new Promise((resolveSleep) => setTimeout(resolveSleep, ms))

export const FINAL_DESC = [
  '【TEAM05 两成员一任务】A 起草交接稿，B 复核并给出结论。',
  '初始要求：A 在 deliverables/team05/draft.md 写入初稿；结果引用 A_HANDOFF_TOKEN。',
  'A 交付记录（结果引用）：A_HANDOFF_TOKEN / deliverables/team05/draft.md。',
  '复核结论：通过。确认 A 的交付引用 A_HANDOFF_TOKEN；复核令牌 B_REVIEW_TOKEN；结果引用：deliverables/team05/review.md。',
].join('\n')

const HANDOFF_MSG = 'A→B 交接：task-1 初稿已交付，结果引用 A_HANDOFF_TOKEN；当前由 lead 持有任务板，请复核并等待总指挥转交后写入复核结论 B_REVIEW_TOKEN。'
const REVIEW_RETURN_MSG = 'B→lead 回传：task-1 复核通过，结果引用 B_REVIEW_TOKEN，确认 A_HANDOFF_TOKEN。'

const S = (text) => ({ kind: 'text', text })
const T = (toolName, args) => ({ kind: 'tool', toolName, args })

const SCRIPTS = {
  // ---- main session (root) ------------------------------------------------
  'ROOT_SPAWN_A': [
    T('subagent', {
      description: 'Writer member A',
      name: 'member-a',
      prompt: 'A_INTRO: 你是成员 A（起草）。请只回复 A_READY_ACK。',
    }),
    S('ROOT_SPAWNED_A: member-a 已创建。'),
  ],
  'ROOT_SPAWN_B': [
    T('subagent', {
      description: 'Reviewer member B',
      name: 'member-b',
      prompt: 'B_INTRO: 你是成员 B（复核）。请只回复 B_READY_ACK。',
    }),
    S('ROOT_SPAWNED_B: member-b 已创建。'),
  ],
  'ROOT_SPAWN_DUP': [
    T('subagent', {
      description: 'Duplicate name attempt',
      name: 'member-a',
      prompt: 'DUP_PROMPT: 该调用应被官方重名检查拒绝，不启动新成员。',
    }),
    S('ROOT_DUP_ATTEMPT_DONE: 已尝试重名创建。'),
  ],
  'ROOT_TASK_CREATE': [
    T('team_task_create', {
      subject: 'TEAM05 交接稿：A 起草 → B 复核',
      description: '【TEAM05 两成员一任务】A 起草交接稿，B 复核并给出结论。验收：任务描述中含 A_HANDOFF_TOKEN 与 B_REVIEW_TOKEN，负责人按阶段为 member-a 后转 member-b。',
      write_scopes: ['deliverables/team05'],
    }),
    T('team_task_list', {}),
    S('ROOT_TASK_CREATED: 已创建共享任务并读取任务板。'),
  ],
  'ROOT_ASSIGN_A': [
    T('team_task_update', { task_id: 'task-1', expected_revision: 1, action: 'reassign', owner: 'member-a' }),
    T('send_message', {
      agent: 'member-a',
      message: 'A_DRAFT_REQUEST: 共享任务 task-1 已由总指挥指派给你（当前 revision 2，in_progress）。请读任务、写入初稿交付记录并完成，然后把初稿交接给 member-b。',
    }),
    S('ROOT_ASSIGNED_A: task-1 已指派 member-a。'),
  ],
  'ROOT_REASSIGN_B': [
    T('team_task_get', { task_id: 'task-1' }),
    T('team_task_update', { task_id: 'task-1', expected_revision: 4, action: 'reopen' }),
    T('team_task_update', { task_id: 'task-1', expected_revision: 5, action: 'reassign', owner: 'member-b' }),
    T('send_message', {
      agent: 'member-b',
      message: 'B_REVIEW_REQUEST: task-1 已转交你复核（当前 revision 6，in_progress）。请核对 A_HANDOFF_TOKEN，把复核结论 B_REVIEW_TOKEN 写入任务描述并完成，然后回传 lead。',
    }),
    S('ROOT_REASSIGNED_B: task-1 已重开并转交 member-b。'),
  ],
  'B→lead 回传': [
    T('team_task_get', { task_id: 'task-1' }),
    S('ROOT_FINAL_ACK: 收到 member-b 复核回传，task-1 已完成（completed，owner member-b）。'),
  ],
  'ROOT_FOLLOWUP_B': [
    T('send_message', {
      agent: 'member-b',
      message: 'B_FOLLOWUP: 请在同一会话中继续追问一次，确认历史中仍有 B_REVIEW_TOKEN。',
    }),
    S('ROOT_FOLLOWUP_SENT: 已向 member-b 继续追问。'),
  ],
  'ROOT_LITERAL_AT': [
    S('ROOT_LITERAL_AT_ACK: 主会话直接收到带字面量 @member-a 的输入，原生未解析 @ 路由。'),
  ],
  'ROOT_SEND_GHOST': [
    T('send_message', { agent: 'ghost-member', message: 'GHOST_DIRECTED_MESSAGE: 该调用应向不存在的成员失败。' }),
    S('ROOT_GHOST_ATTEMPT_DONE: 已尝试向不存在的成员定向。'),
  ],

  // ---- member A -----------------------------------------------------------
  'A_INTRO': [S('A_READY_ACK: member-a 已就绪。')],
  'A_DRAFT_REQUEST': [
    T('team_task_get', { task_id: 'task-1' }),
    T('team_task_update', {
      task_id: 'task-1',
      expected_revision: 2,
      action: 'edit',
      description: '【TEAM05 两成员一任务】A 起草交接稿，B 复核并给出结论。\nA 交付记录（结果引用）：A_HANDOFF_TOKEN / deliverables/team05/draft.md。状态：A 初稿完成，待 B 复核。',
    }),
    T('team_task_update', { task_id: 'task-1', expected_revision: 3, action: 'complete' }),
    T('send_message', { agent: 'member-b', message: HANDOFF_MSG }),
    S('A_DONE: 初稿已交付，结果引用 A_HANDOFF_TOKEN；task-1 已 complete。'),
  ],
  'A_HOLD_GATE': { hold: true, text: 'A_HOLD_RELEASED_ACK: 保持同一轮完成后释放。' },
  'A_DIRECT_USER_MSG': [S('A_DIRECT_REPLY_ACK: member-a 同一会话直达回复成功。')],
  'A_FAIL_TEST': { fail: true },
  'A_AFTER_FAIL': [S('A_AFTER_FAIL_ACK: 失败后同一会话可继续。')],

  // ---- member B -----------------------------------------------------------
  'B_INTRO': [S('B_READY_ACK: member-b 已就绪。')],
  'A→B 交接': [
    T('team_task_get', { task_id: 'task-1' }),
    T('team_task_update', {
      task_id: 'task-1',
      expected_revision: 4,
      action: 'edit',
      description: 'B 越权尝试（预期被 TEAM_TASK_UNAUTHORIZED 拒绝，不应改写任务）。',
    }),
    S('B_HANDOFF_ACK: 已收到 member-a 交接；越权改写被拒绝，当前 task-1 仍归 member-a，等待 lead 转交复核。'),
  ],
  'B_REVIEW_REQUEST': [
    T('team_task_get', { task_id: 'task-1' }),
    T('team_task_update', {
      task_id: 'task-1',
      expected_revision: 6,
      action: 'edit',
      description: FINAL_DESC,
    }),
    T('team_task_update', { task_id: 'task-1', expected_revision: 7, action: 'complete' }),
    T('send_message', { agent: 'lead', message: REVIEW_RETURN_MSG }),
    S('B_REVIEW_DONE: 复核通过，结果引用 B_REVIEW_TOKEN。'),
  ],
  'B_FOLLOWUP': [S('B_FOLLOWUP_ACK: 同一 member-b 会话续接成功，历史含 B_REVIEW_TOKEN。')],
  'B_BUSY_TIME': [S('B_BUSY_TIME_ACK: 在 member-a 处理中时由 member-b 独立回复。')],
  'B_DIRECT_USER_MSG': [S('B_DIRECT_REPLY_ACK: member-b 同一会话直达回复成功。')],

  // ---- gen2 role preset dispatch -----------------------------------------
  'PRESET_DISPATCH': [
    T('subagent', {
      description: 'Writer role preset child',
      name: 'role-writer',
      prompt: 'ROLE_WRITER_INTRO: 请按 team05-writer 岗位预设回复 ROLE_WRITER_ACK。',
      agent_preset: 'team05-writer',
    }),
    S('PRESET_DISPATCH_DONE: 已按 team05-writer 角色预设派发。'),
  ],
  'ROLE_WRITER_INTRO': [S('ROLE_WRITER_ACK: 由 team05-writer 岗位预设运行。')],

  // ---- gen2 cold resume after restart ------------------------------------
  'ROOT_AFTER_RESTART': [S('ROOT_AFTER_RESTART_ACK: 重启后主会话恢复。')],
  'A_AFTER_RESTART': [S('A_AFTER_RESTART_ACK: 重启后 member-a 冷恢复并继续同一会话。')],
}

export function apply(ctx) {
  const outDir = process.env.NO996_TEAM05_OUT
  if (typeof outDir !== 'string' || outDir.length === 0) {
    throw new Error('no996-team05-probe: NO996_TEAM05_OUT is required')
  }
  mkdirSync(outDir, { recursive: true })
  const requestsDir = join(outDir, 'requests')
  mkdirSync(requestsDir, { recursive: true })
  const eventsFile = join(outDir, 'events.jsonl')
  const controlFile = process.env.NO996_TEAM05_CONTROL || join(outDir, 'control.json')
  if (!existsSync(controlFile)) writeFileSync(controlFile, JSON.stringify({ releaseA: false }))

  let requestSeq = 0
  function record(entry) {
    try {
      appendFileSync(eventsFile, JSON.stringify({ observedAt: new Date().toISOString(), ...entry }) + '\n')
    } catch (error) {
      console.error('no996-team05-probe: append evidence failed: ' + String(error))
    }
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
  function textOf(content) {
    if (typeof content === 'string') return content
    if (!Array.isArray(content)) return ''
    return content.filter((block) => block && block.type === 'text').map((block) => block.text).join('')
  }
  function incomingText(options) {
    const messages = Array.isArray(options.messages) ? options.messages : []
    // Runtime snapshots, skill catalogs and time reminders are appended after
    // the real human/agent message; the last raw user-role message would be a
    // reminder, so skip those synthetic sources when naming the incoming input.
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
    const id = 'team05-call-' + index
    const raw = JSON.stringify(args)
    yield { type: 'block-start', index: 0, blockType: 'tool-call' }
    yield { type: 'tool-call-delta', index: 0, id, name: toolName, argumentsDelta: raw }
    yield { type: 'block-end', index: 0, block: { type: 'tool-call', id, name: toolName, arguments: raw } }
    yield { type: 'usage', usage: { inputTokens: 64, outputTokens: 12 } }
    yield { type: 'finish', reason: { kind: 'tool-calls' } }
  }

  class Team05ProbeAdapter extends LlmAdapter {
    providerInfo(provider) {
      return { id: provider, name: 'No996 Team05 Probe (offline test double)' }
    }
    listModels(provider) {
      return Promise.resolve([{
        provider,
        id: MODEL,
        name: 'Team05 Probe Deterministic',
        description: 'Offline fake model for Agent Teams native probes; never calls a network.',
      }])
    }
    resolveModel(provider, model) {
      return Promise.resolve({
        provider,
        id: model,
        name: 'Team05 Probe Deterministic',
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
      const snapshotFile = join(requestsDir, snapshotName)
      writeFileSync(snapshotFile, JSON.stringify(snapshot, null, 2))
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
      // Auxiliary requests (session title etc.) always answer plain text.
      if (options.purpose !== undefined) {
        yield* plainTextChunks('Team05 Probe Title')
        return
      }
      if (trigger === null) {
        yield* plainTextChunks('PROBE_PLAIN_REPLY: 仅目标会话收到并回复。')
        return
      }
      if (step === null || step < 0) {
        yield* plainTextChunks('PROBE_PLAIN_REPLY: 仅目标会话收到并回复。')
        return
      }
      if (!Array.isArray(trigger.script)) {
        // Hold gate: stay inside this exact turn until the test flips control.
        if (trigger.script.fail === true) {
          throw new Error('no996-team05-probe: forced failure for ' + trigger.key)
        }
        if (trigger.script.hold === true) {
          const started = Date.now()
          while (readControl().releaseA !== true && Date.now() - started < 90_000) await sleep(40)
          yield* plainTextChunks(trigger.script.text)
          return
        }
        throw new Error('no996-team05-probe: malformed script for ' + trigger.key)
      }
      const entry = trigger.script[step]
      if (entry === undefined) {
        yield* plainTextChunks('PROBE_PLAIN_REPLY: 仅目标会话收到并回复。')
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
  ctx.on('agent/pre-step', async (payload, next) => {
    record({
      kind: 'agent-pre-step',
      agentId: payload.agent.id,
      sessionId: payload.agent.session?.id ?? payload.agent.id,
      turn: payload.turn,
      step: payload.step,
      messages: payload.messages.map((message) => ({
        id: message.id,
        source: message.source,
        text: textOf(message.content),
      })),
    })
    return next()
  })
  ctx.on('agent/error', (payload) => {
    record({
      kind: 'agent-event',
      eventType: 'agent/error',
      agentId: payload.agent?.id ?? null,
      sessionId: payload.agent?.session?.id ?? payload.agent?.id ?? null,
      turn: payload.turn,
      step: payload.step,
      error: String(payload.error),
    })
  })
  ctx.on('system-prompt/assemble', async (assembly, context, next) => {
    const session = context.session ?? context.agent?.session
    record({
      kind: 'system-prompt-assemble',
      sessionId: session?.id ?? null,
      sectionNames: assembly.sections.map((section) => section.name),
      contextNames: assembly.contexts.map((entry) => entry.name),
      header: session?.header ?? null,
    })
    return next()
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

  ctx.llm.registerAdapter([PROVIDER], new Team05ProbeAdapter())
  record({ kind: 'plugin-load', plugin: name, provider: PROVIDER, model: MODEL })
}
