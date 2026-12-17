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

  const authHeaders = { authorization: `Bearer ${accessToken}` }
  const overview = await fetch(`${base}/system/overview`, { headers: authHeaders })
  assert.equal(overview.status, 200)
  assert.equal((await overview.json() as { product: string }).product, '不加班 AI 工作台')
  assert.equal((await fetch(`${base}/system/overview`)).status, 401)

  const brainSave = await post(
    '/brain/document/save',
    { requestId: randomUUID(), title: '集成测试记忆', body: '只在隔离的临时数据目录里。', templateKey: 'blank' },
    accessToken,
  )
  assert.equal(brainSave.status, 200)
  const brainSnapshot = await post('/brain/snapshot', {}, accessToken)
  assert.equal(brainSnapshot.status, 200)
  const brainBody = await brainSnapshot.json() as { documents: Array<{ title: string }> }
  assert.equal(brainBody.documents.length, 1)
  assert.equal(brainBody.documents[0]!.title, '集成测试记忆')
  const brainProposal = await post(
    '/brain/proposal/create',
    {
      requestId: randomUUID(),
      title: '来自对话候选',
      body: '只作为候选，不自动改写正式记忆。',
      templateKey: 'blank',
      sourceKind: 'conversation',
      sourceText: '只作为候选，不自动改写正式记忆。',
      rationale: '集成测试手动选择。',
    },
    accessToken,
  )
  assert.equal(brainProposal.status, 200, await brainProposal.clone().text())
  assert.equal((await brainProposal.json() as { proposal: { status: string } }).proposal.status, 'pending')

  const panelSave = await post(
    '/panels/save',
    { requestId: randomUUID(), name: '集成测试面板' },
    accessToken,
  )
  assert.equal(panelSave.status, 200)
  const panelBody = await panelSave.json() as { name: string; revision: number }
  assert.equal(panelBody.name, '集成测试面板')
  assert.equal(panelBody.revision, 1)
  const panelSnapshot = await post('/panels/snapshot', {}, accessToken)
  assert.equal(panelSnapshot.status, 200)
  assert.equal((await panelSnapshot.json() as { panels: unknown[] }).panels.length, 1)

  const teamSnapshot = await post('/team/snapshot', { conversationId }, accessToken)
  assert.equal(teamSnapshot.status, 200)
  const teamBody = await teamSnapshot.json() as {
    native: { observed: boolean }
    capabilities: { sendToLead: boolean }
  }
  assert.equal(teamBody.native.observed, false)
  assert.equal(teamBody.capabilities.sendToLead, true)

  abort.abort('test complete')
  const report = await mainPromise
  assert.equal(report.closed, true)
  assert.equal(runtime.closeCalls, 1)
  await assert.rejects(readFile(join(root, 'local.lock'), 'utf8'))
})
