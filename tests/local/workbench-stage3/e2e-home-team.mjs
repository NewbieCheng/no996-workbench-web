// Run after npm run build. Real Web Host and Agent Teams, deterministic offline LLM.
import assert from 'node:assert/strict'
import { mkdtemp, rm, mkdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { startWorkbenchService } from '../../../server/workbench-app/index.ts'
import { TEAM_PRESETS, TEAM_VIDEO_PRESET } from '../../../shared/team-presets.ts'

const home = await mkdtemp(join(tmpdir(), 'no996-home-team-'))
let host, browser
try {
  const profile = join(home, 'profile')
  await mkdir(profile)
  host = await startWorkbenchService({
    repoRoot: resolve(import.meta.dirname, '../../..'), dataRoot: join(home, 'data'), port: 0, autoEnter: true,
    extraPatches: [join(import.meta.dirname, 'bind-probe/home.patch.yml')],
    envForSpace: () => ({ HOME: profile, USERPROFILE: profile, NO996_BIND06_OUT: join(home, 'probe'), NO996_TELEMETRY_DISABLED: '1' }),
  })
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 980 } })
  const methods = []
  page.on('request', req => { if (req.method() === 'POST') methods.push(new URL(req.url()).pathname) })
  await page.goto(host.bootstrapUrl, { waitUntil: 'domcontentloaded', timeout: 90000 }).catch(() => assert.fail('Isolated bootstrap failed'))
  const root = page.locator('[data-stage3-root]')
  const input = root.locator('[data-stage3-native-composer] :is([contenteditable=true],textarea):visible').first()
  const rpc = (method, args) => page.evaluate(async ({ method, args }) => {
    const rpcId = crypto.randomUUID()
    const result = await fetch(`/api/${method}`, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ type: 'client-request', method, rpcId, payload: { args } }) }).then(r => r.json())
    if (result.rpcId !== rpcId || !result.result?.ok) throw Error(`${method}: ${result.result?.error?.code}`)
    return result.result.value
  }, { method, args })
  const projection = async sessionId => (await rpc('session/projections', { request: { sessionId } })).values
  await input.waitFor()
  const sessionId = await root.getAttribute('data-stage3-bound-session')
  const initial = await projection(sessionId)
  assert.equal(initial.agentPreset, 'no996-team-lead')
  assert.equal(initial.agentTeam.enabled, true)
  assert.equal(initial.agentTeam.tasks.length, 0)
  console.log('Verified initial lead with enabled, empty Team')
  const selected = await rpc('session/selectModel', { request: { sessionId, provider: 'no996-bind06-probe', model: 'bind06-probe-v1' } })
  assert.equal(selected.selected.provider, 'no996-bind06-probe')
  await input.click()
  await page.keyboard.insertText('HOME_TEAM_PROBE 全部门合成任务')
  await Promise.all([
    page.waitForResponse(res => new URL(res.url()).pathname === '/api/session/prompt' && res.ok()),
    page.keyboard.press('Enter'),
  ])
  await rpc('session/wait', { request: { sessionId, afterSeq: 0, timeoutMs: 30000 } })
  const board = await projection(sessionId)
  const members = board.subagentCatalog
  const ids = await Promise.all(members.map(async member => (await projection(member.id)).agentPreset))
  console.log('Official member presets:', ids, 'task states:', board.agentTeam.tasks.map(task => task.status))
  assert.deepEqual(ids.sort(), [...TEAM_PRESETS.slice(1).map(p => p.id), TEAM_VIDEO_PRESET].sort())
  assert.equal(board.agentTeam.tasks.length, 1)
  assert.equal(board.agentTeam.tasks[0].ownerId, members.find(m => m.name === 'business').id)
  assert.equal(board.agentTeam.tasks[0].status, 'completed')
  const events = (await readFile(join(home, 'probe/events.jsonl'), 'utf8')).trim().split('\n')
    .map(line => JSON.parse(line)).filter(row => row.kind === 'session-event' && row.sessionId === board.agentTeam.tasks[0].ownerId)
    .map(row => row.event)
  const skill = events.find(e => e.type === 'tool/call' && e.data.name === 'skill')
  assert.equal(JSON.parse(skill.data.arguments).name, 'no996-dept-business-brief')
  const result = events.find(e => e.type === 'tool/result' && e.data.message.toolCallId === skill.data.callId)
  assert.ok(result && !result.data.message.isError, 'The native business skill must load successfully')
  console.log('Verified successful department Skill receipt')
  assert.equal(methods.some(path => path.startsWith('/local/v1/stage3/')), false)
  await root.locator('[data-pano-recent-task="task-1"]').waitFor()
  const departments = root.locator('[data-pano-dept-grid] .no996-pano__roleBtn')
  await departments.nth(5).waitFor()
  assert.equal(await departments.count(), 6)
  for (const node of ['advisor', 'dispatcher']) {
    await root.locator(`[data-pano-node="${node}"] button`).click()
    await root.locator('[data-stage3-composer-recipient="member"]').waitFor()
    await root.getByRole('button', { name: '切回团队主管' }).click()
    await root.locator('[data-stage3-composer-recipient="lead"]').waitFor()
  }
  console.log('Verified six department cards, task widget and management chat targets')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await input.waitFor()
  assert.equal(await root.getAttribute('data-stage3-bound-session'), sessionId)
  assert.equal(methods.filter(path => path === '/api/agentTeams/setEnabled').length, 1)
  assert.equal((await projection(sessionId)).agentTeam.tasks.length, 1)
  console.log('Verified reload without duplicate enable or dispatch')
  const ordinary = await rpc('session/create', { request: {} })
  await page.evaluate(({ sessionId, ordinaryId }) => {
    const pin = Object.keys(localStorage).find(key => key.startsWith('no996:team:root:') && localStorage.getItem(key) === sessionId)
    if (!pin) throw Error('Team pointer missing')
    localStorage.setItem(pin, ordinaryId)
  }, { sessionId, ordinaryId: ordinary.sessionId })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await input.waitFor()
  const migrated = await root.getAttribute('data-stage3-bound-session')
  assert.notEqual(migrated, ordinary.sessionId)
  assert.equal((await projection(migrated)).agentPreset, 'no996-team-lead')
  assert.equal((await projection(ordinary.sessionId)).agentTeam.enabled, false)
  console.log('Verified old ordinary pointer is replaced without enabling the ordinary session')
  await rpc('agentTeams/setEnabled', { agentId: migrated, enabled: false })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await root.getByRole('button', { name: '开启团队', exact: true }).first().waitFor()
  assert.equal((await projection(migrated)).agentTeam.enabled, false)
  console.log('Verified manual disable survives reload')
} finally {
  await browser?.close()
  await host?.close()
  await rm(home, { recursive: true, force: true, maxRetries: 4 })
}
