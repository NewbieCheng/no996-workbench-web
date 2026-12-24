import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

// Synthetic native session store and RPCs. No service, user profile, real model or sender is involved.
const fixture = `
import { createRoot } from 'react-dom/client'
import { Stage3Home } from './plugins/workbench-brand/src/client/stage3/Stage3Home.tsx'
import { resolveTeamDockSession } from './plugins/workbench-brand/src/client/chat/teamDock.ts'
const pin = 'no996:team:root:space-a'
localStorage.setItem(pin, 'ordinary')
const state = window.fixture = { mode: 'closed', enabled: false, reject: true, calls: [], retained: [], released: [], resolveTeamDockSession }
const drafts = state.drafts = { ordinary: '原聊天草稿' }
window.fetch = async (url, options) => {
  if (!String(url).startsWith('/api/')) return new Response('{}', { status: 404 })
  const { rpcId, method, payload: { args } } = JSON.parse(options.body)
  const id = args.agentId || args.request?.sessionId
  state.calls.push([method, id])
  const reply = (value, error) => Response.json({ type:'server-response', rpcId, result: error ? { ok:false, error } : { ok:true, value } })
  if (method === 'session/create') return reply({ sessionId: 'verified', agentPreset: args.request.agentPreset })
  if (method === 'agentTeams/setEnabled') {
    if (state.reject) return reply(null, { code:'DENIED', message:'模拟开关失败' })
    state.enabled = true
    return reply(null)
  }
  if (method === 'session/projections') {
    if (state.hold) await new Promise(resolve => { state.resume = resolve })
    return reply({ values: { agentPreset:id === 'verified' ? 'no996-team-lead' : 'default', agentTeam:{ enabled: state.enabled, tasks:[] } } })
  }
  return reply(null, { message:'unexpected RPC' })
}
const listeners = new Set()
state.toggle = mode => { state.mode = mode; listeners.forEach(fn => fn()) }
const dock = { getSnapshot: () => ({ mode: state.mode }), subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) }, open() {} }
const sessions = {
  list: { getSnapshot: () => ({ ids:['ordinary'], byId:{ ordinary:{ id:'ordinary' } } }) },
  retain(id) {
    state.retained.push(id)
    return { id, ready:Promise.resolve(), release: () => state.released.push(id) }
  },
}
const Provider = ({ session, children }) => <section data-fixture-session={session.id}>{children}<output>{drafts[session.id]}</output></section>
const root = createRoot(document.querySelector('main'))
state.unmount = () => root.unmount()
root.render(<Stage3Home sessions={sessions} chatDock={dock} spaceId="space-a" SessionProvider={Provider}
  renderSlot={key => <span data-slot={key} />} openConversation={() => {}} openPlugins={() => {}} />)
`

test('native home and split dock share the confirmed lead, reject stale replies and never retain the old chat', async t => {
  const executablePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  if (!existsSync(executablePath)) return t.skip('Chrome not installed')
  const bundle = await build({
    stdin: { contents: fixture, resolveDir: fileURLToPath(new URL('../../../', import.meta.url)), loader:'tsx' },
    bundle:true, write:false, logLevel:'error', platform:'browser', jsx:'automatic', loader:{ '.css':'text', '.webp':'dataurl' },
    define:{ 'process.env.NODE_ENV':'"production"' }, plugins:[{
      name:'mock-primitives', setup(builder) {
        builder.onResolve({ filter:/^@deepseek-ai\/dsh-client-ui-primitives$/ }, () => ({ path:'icons', namespace:'stub' }))
        builder.onLoad({ filter:/.*/, namespace:'stub' }, () => ({ contents: ['Modal','Tooltip', ...['Check','ChevronDown','ChevronLeft','ChevronRight','Close','Info','Search','Warning'].map(name => `Icon${name}OutlineRegular`)].map(name => `export const ${name} = ({children}) => children ?? null`).join('\n') }))
      },
    }],
  })
  const browser = await chromium.launch({ executablePath, headless:true })
  t.after(() => browser.close())
  const page = await browser.newPage()
  page.setDefaultTimeout(6000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', route => route.fulfill({ contentType:'text/html', body:'<main></main>' }))
  await page.goto('http://127.0.0.1/')
  await page.addScriptTag({ content:bundle.outputFiles[0].text })
  await page.getByText(/模拟开关失败/).waitFor().catch(async error => {
    throw new Error(JSON.stringify({ errors, state:await page.evaluate(() => [window.fixture?.calls, document.body.innerText.slice(-160)]) }), { cause:error })
  })
  assert.deepEqual(await page.evaluate(() => window.fixture.retained), [])
  await page.evaluate(() => { window.fixture.reject = false })
  await page.getByRole('button', { name:'重试', exact:true }).click()
  const composer = page.locator('[data-fixture-session="verified"] [data-slot="no996.stage3.composer"]')
  await composer.waitFor({ state:'attached' })
  await page.evaluate(() => { window.fixture.drafts.verified = '团队草稿' })
  assert.deepEqual(await page.evaluate(() => window.fixture.resolveTeamDockSession()), { sessionId:'verified' })
  await page.evaluate(() => window.fixture.toggle('dock'))
  await composer.waitFor({ state:'detached' })
  await page.waitForFunction(() => window.fixture.released.length === 1)
  await page.evaluate(() => window.fixture.toggle('closed'))
  await composer.waitFor({ state:'attached' })
  assert.equal(await page.locator('[data-fixture-session] output').textContent(), '团队草稿')
  assert.equal(await page.evaluate(() => window.fixture.drafts.ordinary), '原聊天草稿')
  const state = await page.evaluate(() => ({ retained:window.fixture.retained, calls:window.fixture.calls }))
  assert.deepEqual(state.retained, ['verified', 'verified'])
  assert.deepEqual(state.calls.filter(([name]) => name !== 'session/projections'), [
    ['session/create', undefined], ['agentTeams/setEnabled', 'verified'], ['agentTeams/setEnabled', 'verified'],
  ])
  await page.evaluate(() => { window.fixture.hold = true; window.fixture.pending = window.fixture.resolveTeamDockSession() })
  await page.waitForFunction(() => !!window.fixture.resume)
  const late = await page.evaluate(() => { window.fixture.unmount(); window.fixture.resume(); return window.fixture.pending })
  assert.ok(late.error && !late.sessionId)
  assert.deepEqual(errors, [])
})
