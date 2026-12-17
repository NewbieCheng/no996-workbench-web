import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runMain } from '../../../server/local/main.ts'
import { FakeRuntime, okEnd } from '../workbench/fake-runtime.ts'
import type { LaunchReadyInfo } from '../../../server/local/launcher.ts'

test('production composition: launch, bootstrap, real HTTP+WS state owner, clean shutdown', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'no996-integration-'))
  const staticDir = join(root, 'static')
  await mkdir(join(staticDir, 'assets'), { recursive: true })
  await writeFile(
    join(staticDir, 'index.html'),
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/workbench/assets/app.js"></script></body></html>',
  )
  await writeFile(join(staticDir, 'assets', 'app.js'), 'console.log("integration fixture")')
  t.after(async () => { await rm(root, { recursive: true, force: true }) })

  const runtime = new FakeRuntime()
  runtime.runHandler = (call) => {
    assert.equal(call.input.text, '集成测试：只回复收到')
    return okEnd('收到')
  }
  const abort = new AbortController()
  t.after(() => abort.abort('test cleanup'))
  let ready!: LaunchReadyInfo
  let resolveReady!: () => void
  const readyPromise = new Promise<void>((resolve) => { resolveReady = resolve })
  const mainPromise = runMain({
    rootDir: root,
    staticDir,
    env: { ...process.env, WORKBENCH_NO_OPEN: '1', WORKBENCH_LOCAL_PORT: '0' },
    runtimeFactory: () => runtime,
    signal: abort.signal,
    onReady: (info) => { ready = info; resolveReady() },
  })
  await readyPromise

  const page = await fetch(`${ready.origin}/workbench/control`)
  assert.equal(page.status, 200)
  assert.match(await page.text(), /\/workbench\/assets\/app\.js/)
  const asset = await fetch(`${ready.origin}/workbench/assets/app.js`)
  assert.equal(asset.status, 200)
  assert.match(await asset.text(), /integration fixture/)

  const manual = await readFile(join(root, 'open-url.txt'), 'utf8')
  const bootstrapUrl = new URL(manual.trim())
  const code = decodeURIComponent(bootstrapUrl.hash.replace(/^#bootstrap=/, ''))
  const origin = `${bootstrapUrl.protocol}//${bootstrapUrl.host}`
  const base = `${origin}/local/v1`
  const post = (path: string, body: unknown, token?: string) => fetch(base + path, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  })
  const boot = await post('/bootstrap', { code })
  assert.equal(boot.status, 200)
  const { accessToken } = await boot.json() as { accessToken: string }
  assert.ok(accessToken.length > 16)
  assert.equal((await post('/bootstrap', { code })).status, 401)

  const status = await fetch(`${base}/status`, { headers: { authorization: `Bearer ${accessToken}` } })
  assert.equal(status.status, 200)
  const statusJson = await status.json() as { state: string; provider: string; model: string }
  assert.equal(statusJson.state, 'ready')
  assert.equal(statusJson.provider, 'openai-codex')
  assert.equal(statusJson.model, 'gpt-5-codex')

  const create = await post('/conversations', { requestId: randomUUID() }, accessToken)
  assert.equal(create.status, 201)
  const { conversationId } = await create.json() as { conversationId: string }
  const turn = await post(`/conversations/${conversationId}/turns`, {
    requestId: randomUUID(),
    text: '集成测试：只回复收到',
  }, accessToken)
  assert.equal(turn.status, 202)
  assert.equal((await turn.json() as { state: string }).state, 'accepted')

  let snapshot: { lastSeq: number; latestRun?: { state: string } | null; messages: Array<{ role: string; text: string }> } | undefined
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const response = await fetch(`${base}/conversations/${conversationId}`, {
      headers: { authorization: `Bearer ${accessToken}` },
    })
    assert.equal(response.status, 200)
    snapshot = await response.json() as typeof snapshot
    if (snapshot?.latestRun?.state === 'completed') break
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
  assert.equal(snapshot?.latestRun?.state, 'completed')
  assert.deepEqual(snapshot?.messages, [
    { runId: runtime.lastRun().input.runId, role: 'user', text: '集成测试：只回复收到' },
    { runId: runtime.lastRun().input.runId, role: 'assistant', text: '收到' },
  ])

  abort.abort('test complete')
  const report = await mainPromise
  assert.equal(report.closed, true)
  assert.equal(runtime.closeCalls, 1)
  await assert.rejects(readFile(join(root, 'local.lock'), 'utf8'))
})
