import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import {
  apply,
  buildPrompt,
  createDoubaoAdapter,
  parseCliEvent,
  PROVIDER_ID,
  resolveCliPath,
} from '../../../plugins/doubao-cli/index.js'

function fakeCli(lines: string[], options: { code?: number; stderr?: string } = {}) {
  const captured: { cmd?: string; args?: string[]; options?: unknown; prompt?: string } = {}
  const spawn = (cmd: string, args: string[], spawnOptions: unknown) => {
    captured.cmd = cmd
    captured.args = args
    captured.options = spawnOptions
    const child = new EventEmitter() as EventEmitter & {
      stdout: PassThrough
      stderr: PassThrough
      stdin: { end(text: string, encoding?: string): void }
      kill(signal?: string): void
    }
    child.stdout = new PassThrough()
    child.stderr = new PassThrough()
    child.kill = () => {}
    child.stdin = {
      end(text: string) {
        captured.prompt = text
        setImmediate(() => {
          for (const line of lines) child.stdout.write(`${line}\n`)
          if (options.stderr) child.stderr.write(options.stderr)
          child.stdout.end()
          child.stderr.end()
          child.emit('close', options.code ?? 0, null)
        })
      },
    }
    return child
  }
  return { spawn, captured }
}

function userMessage(text: string) {
  return { role: 'user', content: [{ type: 'text', text }] }
}

test('cli path resolution honors config, env, then per-user install', () => {
  assert.equal(resolveCliPath({ cliPath: '/custom/doubao' }, { HOME: '/home/demo' }), '/custom/doubao')
  assert.equal(resolveCliPath({}, { HOME: '/home/demo', DOUBAO_CLI_PATH: '/env/doubao' }), '/env/doubao')
  const fallback = resolveCliPath({}, { HOME: '/tmp/definitely-missing-home-xyz' })
  assert.equal(fallback, 'doubao')
})

test('prompt flattening keeps one user turn raw and omits DSH system/developer rows', () => {
  assert.equal(buildPrompt({ messages: [userMessage('你好')] }), '你好')

  const prompt = buildPrompt({
    messages: [
      { role: 'system', content: [{ type: 'text', text: 'DSH ONLY SYSTEM PROMPT' }] },
      { role: 'developer', content: [{ type: 'text', text: 'tool addition' }] },
      userMessage('第一问'),
      { role: 'assistant', content: [{ type: 'text', text: '第一答' }, { type: 'reasoning', text: 'hidden' }] },
      userMessage('第二问'),
    ],
  })
  assert.equal(prompt.includes('DSH ONLY SYSTEM PROMPT'), false)
  assert.equal(prompt.includes('hidden'), false)
  assert.match(prompt, /用户：第一问/)
  assert.match(prompt, /助手：第一答/)
  assert.match(prompt, /用户：第二问/)
  assert.equal(buildPrompt({ messages: [] }), '')
})

test('stream-json parsing extracts text, reasoning, and result events', () => {
  assert.deepEqual(
    parseCliEvent(
      JSON.stringify({
        type: 'stream_event',
        event: { type: 'content_block_delta', delta: { type: 'text_delta', text: '你好' } },
      }),
    ),
    { type: 'text-delta', text: '你好' },
  )
  assert.deepEqual(
    parseCliEvent(
      JSON.stringify({
        type: 'stream_event',
        event: { type: 'content_block_delta', delta: { type: 'thinking_delta', thinking: '思考中' } },
      }),
    ),
    { type: 'reasoning-delta', text: '思考中' },
  )
  assert.deepEqual(
    parseCliEvent(JSON.stringify({ type: 'result', is_error: false, result: { type: 'text', content: '完成' } })),
    { type: 'result', isError: false, subtype: '', content: '完成' },
  )
  assert.equal(parseCliEvent('not json'), null)
})

test('adapter spawns doubao -p -, pipes the prompt, and streams text blocks', async () => {
  const fake = fakeCli([
    JSON.stringify({ type: 'system', subtype: 'init', session_id: 's1' }),
    JSON.stringify({
      type: 'stream_event',
      event: { type: 'content_block_delta', delta: { type: 'text_delta', text: '插件' } },
    }),
    JSON.stringify({
      type: 'stream_event',
      event: { type: 'content_block_delta', delta: { type: 'text_delta', text: '成功' } },
    }),
    JSON.stringify({ type: 'result', is_error: false, result: { type: 'text', content: '插件成功' } }),
  ])
  const adapter = createDoubaoAdapter(
    { permissionMode: 'ask_always', cwd: '/tmp/workspace' },
    { spawn: fake.spawn as never, cliPath: 'doubao', env: {} },
  )
  const chunks = []
  for await (const chunk of adapter.stream({
    provider: PROVIDER_ID,
    model: 'seed-2-2-preview',
    reasoningEffort: 'high',
    messages: [userMessage('只回复插件成功')],
  })) {
    chunks.push(chunk)
  }
  assert.equal(fake.captured.cmd, 'doubao')
  assert.deepEqual(fake.captured.args, [
    '-C',
    '/tmp/workspace',
    '--permission-mode',
    'ask_always',
    '--model',
    'seed-2-2-preview',
    '--output-format',
    'stream-json',
    '--effort',
    'high',
    '-p',
    '-',
  ])
  assert.equal(fake.captured.prompt, '只回复插件成功')
  assert.deepEqual(chunks, [
    { type: 'block-start', index: 0, blockType: 'text' },
    { type: 'text-delta', index: 0, text: '插件' },
    { type: 'text-delta', index: 0, text: '成功' },
    { type: 'block-end', index: 0, block: { type: 'text', text: '插件成功' } },
    { type: 'finish', reason: { kind: 'stop' } },
  ])
  assert.equal(adapter.providerInfo(PROVIDER_ID).id, PROVIDER_ID)
})

test('adapter falls back to the result payload when the CLI emits no deltas', async () => {
  const fake = fakeCli([
    JSON.stringify({ type: 'result', is_error: false, result: { type: 'text', content: '只有最终文本' } }),
  ])
  const adapter = createDoubaoAdapter({}, { spawn: fake.spawn as never, cliPath: 'doubao', env: {} })
  const chunks = []
  for await (const chunk of adapter.stream({
    provider: PROVIDER_ID,
    model: 'seed-2-2-preview',
    messages: [userMessage('你好')],
  })) {
    chunks.push(chunk)
  }
  assert.deepEqual(chunks, [
    { type: 'block-start', index: 0, blockType: 'text' },
    { type: 'text-delta', index: 0, text: '只有最终文本' },
    { type: 'block-end', index: 0, block: { type: 'text', text: '只有最终文本' } },
    { type: 'finish', reason: { kind: 'stop' } },
  ])
})

test('adapter classifies CLI login failure and non-zero exit', async () => {
  const loginFail = fakeCli([
    JSON.stringify({ type: 'result', is_error: true, subtype: 'error', result: { content: '未登录，请先登录' } }),
  ])
  const adapter = createDoubaoAdapter({}, { spawn: loginFail.spawn as never, cliPath: 'doubao', env: {} })
  await assert.rejects(async () => {
    for await (const _ of adapter.stream({
      provider: PROVIDER_ID,
      model: 'seed-2-2-preview',
      messages: [userMessage('你好')],
    })) {
      // drain
    }
  }, (error: any) => error.code === 'ACCOUNT_SIGN_IN_REQUIRED')

  const exitFail = fakeCli([], { code: 2, stderr: 'network disconnected' })
  const adapter2 = createDoubaoAdapter({}, { spawn: exitFail.spawn as never, cliPath: 'doubao', env: {} })
  await assert.rejects(async () => {
    for await (const _ of adapter2.stream({
      provider: PROVIDER_ID,
      model: 'seed-2-2-preview',
      messages: [userMessage('你好')],
    })) {
      // drain
    }
  }, (error: any) => error.code === 'UNKNOWN' && /network disconnected/.test(error.message))
})

test('apply registers the doubao-cli route on ctx.llm and disposes it', () => {
  let disposed = false
  const registrations: string[][] = []
  const disposedCallbacks: Array<() => void> = []
  const ctx = {
    llm: {
      registerAdapter(providers: string[]) {
        registrations.push(providers)
        return () => {
          disposed = true
        }
      },
    },
    effect(fn: () => () => void) {
      disposedCallbacks.push(fn())
    },
  }
  apply(ctx as never, {})
  assert.deepEqual(registrations, [['doubao-cli']])
  disposedCallbacks[0]?.()
  assert.equal(disposed, true)
})