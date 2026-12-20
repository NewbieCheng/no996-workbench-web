// Isolated browser: the official RPC transport and sidebar service are synthetic.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
test('工作群、平面、3D、我的团队共享主管会话，切换和重载不重发', {skip: !existsSync(chrome)}, async () => {
  const bundle = await build({ stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
    import { createRoot } from 'react-dom/client'
    import { Stage3Home } from './plugins/workbench-brand/src/client/stage3/Stage3Home.tsx'
    import { registerNativeChat } from './plugins/workbench-brand/src/client/chat/register.ts'
    import css from './plugins/workbench-brand/src/client/stage3/stage3.css'
    document.querySelector('style').textContent=css
    const chatDock=registerNativeChat({effect(){},sidebarRight:{openResource(url){ window.address=url }}})
    createRoot(document.getElementById('home')).render(<Stage3Home chatDock={chatDock} spaceId="test" />)
  ` }, bundle:true, write:false, jsx:'automatic', loader:{'.webp':'dataurl','.css':'text'} })
  const browser = await chromium.launch({executablePath:chrome, headless:true, args:['--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({viewport:{width:1100,height:780}})
    page.setDefaultTimeout(4500)
    const errors = [], calls = [], starts = []
    let initialized = false
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', async route => {
      const req = route.request()
      if (req.url() === 'http://127.0.0.1/') return route.fulfill({contentType:'text/html', body:'<style></style><main id="home" style="height:96vh;container:no996-stage / inline-size"></main>'})
      if (req.url() === 'http://127.0.0.1/local/v1/stage3/initialize') {
        starts.push(req.postDataJSON())
        if (starts.length === 1) return route.fulfill({status:409,json:{ok:false,error:{message:'模型未选择'}}})
        initialized = true
        return route.fulfill({json:{ok:true,data:{sessionId:'lead-id',members:[{id:'a',name:'text'},{id:'b',name:'image'}],taskIds:['task-1','task-2']}}})
      }
      if (!req.url().startsWith('http://127.0.0.1/api/')) return route.abort()
      const {rpcId,method,payload:{args}} = req.postDataJSON()
      calls.push(method)
      const root = args.request?.sessionId === 'lead-id'
      const value = method === 'session/create' ? {sessionId:'lead-id', agentPreset:args.request.agentPreset} : method === 'session/projections' ? { values: root ? {
        agentPreset:'no996-team-lead', agentTeam:{enabled:true,tasks:initialized ? [{id:'task-1',ownerId:'b',status:'in_progress',subject:'测试标题',revision:1},{id:'task-2',ownerId:'a',status:'pending',revision:1}] : []},
        subagentCatalog:initialized ? ['a','b'].map(id=>({id,name:'writer-'+id,mode:'continuable'})) : [],
      } : {agentPreset:'no996-text'} } : null
      return route.fulfill({json:{type:'server-response',rpcId,result:{ok:true,value}}})
    })
    const mount = async () => { await page.goto('http://127.0.0.1/'); await page.addScriptTag({content:bundle.outputFiles[0].text}) }
    await mount()
    await page.locator('[data-stage3-view=island]').waitFor()
    if (process.env.NO996_TEST_SCREEN) {
      await page.locator('[data-stage3-island] canvas').first().waitFor()
      await page.screenshot({path:'.verify/team-island.png'})
    }
    await page.locator('[data-stage3-mode-tab=plane]').click()
    for (const [plan,count] of [['quick',2],['delivery',5],['parallel',3]]) {
      await page.locator('[data-stage3-team-state]').click()
      await page.locator(`[data-team-plan=${plan}]`).click()
      await page.waitForFunction(n => document.querySelectorAll('[data-stage3-role-node]').length === n,count)
    }
    assert.deepEqual(calls, [])
    const input = page.getByLabel('工作指令')
    await input.fill('标题配图')
    await input.press('Enter')
    await page.getByText(/模型未选择/).waitFor()
    assert.equal(await input.inputValue(),'标题配图')
    await page.getByRole('button',{name:'核对任务'}).click()
    await page.getByRole('button',{name:'应用并执行'}).click()
    await page.locator('[data-stage3-task-id=task-1]').waitFor()
    assert.equal(starts.length,2)
    assert.deepEqual(starts[1],{sessionId:'lead-id',architecture:'parallel',instruction:'标题配图'})
    assert.equal(await page.evaluate(()=>window.address),undefined)
    await page.locator('[data-stage3-group-open-main]').click()
    assert.equal(await page.evaluate(()=>window.address),'dsh-resource://subagentchat/session/lead-id')
    await page.locator('[data-stage3-group-member=member-b]').click()
    await page.locator('[data-stage3-group-open-member=b]').click()
    assert.equal(await page.evaluate(()=>window.address),'dsh-resource://subagentchat/session/b?parent=lead-id&mode=continuable')
    for (const mode of ['plane','island','team','group']) {
      await page.locator(`[data-stage3-mode-tab=${mode}]`).click()
      await page.locator(`[data-stage3-view=${mode}][data-stage3-bound-session=lead-id]`).waitFor()
      if (mode==='plane') await page.locator('[data-stage3-member=b][data-stage3-working=true] .no996-s3-node__flow').waitFor()
      if (mode==='island') await page.locator('[data-stage3-island-state]').first().waitFor()
      if (mode==='island') assert.equal(await page.locator('[data-stage3-island]').getAttribute('data-stage3-island-visible'),'6')
      if (mode==='team') await page.locator('[data-stage3-team-view]').waitFor()
    }
    await page.setViewportSize({width:450,height:690})
    await mount()
    await page.locator('[data-stage3-view=island]').waitFor()
    await page.locator('[data-stage3-mode-tab=group]').click()
    await page.locator('[data-stage3-task-id=task-1]').waitFor()
    assert.equal(starts.length,2)
    assert.deepEqual(calls.filter(m=>m!=='session/projections'),['session/create','agentTeams/setEnabled'])
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
})
