// Isolated browser: the official RPC transport and sidebar service are synthetic.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { buildStudioBatchTemplate } from '../../../shared/studio-batch-templates.ts'
import { visualUiStub } from '../rework/visual-ui-stub.mjs'
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const bundle = await build({ stdin: { resolveDir: process.cwd(), loader: 'tsx', contents: `
    import { createRoot } from 'react-dom/client'
    import { Stage3Home } from './plugins/workbench-brand/src/client/stage3/Stage3Home.tsx'
    import { registerNativeChat } from './plugins/workbench-brand/src/client/chat/register.ts'
    import css from './plugins/workbench-brand/src/client/stage3/stage3.css'
    document.querySelector('style').textContent=css
    localStorage.setItem('no996:team:root:test:defaultMode', 'island')
    const chatDock=registerNativeChat({effect(){},layout:{panelInfo:{getSnapshot:()=>({activePanelId:'team'})}}})
    window.chatTarget=()=>chatDock.getSnapshot().target
    createRoot(document.getElementById('home')).render(<Stage3Home chatDock={chatDock} spaceId="test" />)
  ` }, bundle:true, write:false, jsx:'automatic', loader:{'.webp':'dataurl','.css':'text'}, plugins:[visualUiStub(), {
    name: 'native-views-dockkit', setup(builder) {
      builder.onResolve({filter:/^@deepseek-ai\/dsh-client-ui-dockkit\/client$/}, () => ({path:'dockkit',namespace:'stub'}))
      builder.onLoad({filter:/.*/,namespace:'stub'}, () => ({contents:'export const FLOAT_MIN_SIZE = { width:360,height:260 }; export const resizedRect = rect => rect'}))
    },
  }] })
test('工作群、平面、3D、我的团队共享主管会话，切换和重载不重发', {skip: !existsSync(chrome)}, async () => {
  const browser = await chromium.launch({executablePath:chrome, headless:true, args:['--enable-unsafe-swiftshader']})
  try {
    const page = await browser.newPage({viewport:{width:1100,height:780}})
    page.setDefaultTimeout(4500)
    const errors = [], calls = [], previews = [], confirms = []
    const planDigest = 'a'.repeat(64)
    page.on('pageerror', e => errors.push(e.message))
    await page.route('**/*', async route => {
      const req = route.request()
      if (req.url() === 'http://127.0.0.1/') return route.fulfill({contentType:'text/html', body:'<style></style><main id="home" style="height:96vh;container:no996-stage / inline-size"></main>'})
      if (req.url() === 'http://127.0.0.1/local/v1/stage3/batch/preview') {
        const body = req.postDataJSON()
        previews.push(body)
        const valid = previews.length > 1
        return route.fulfill({json:{ok:true,data:{valid,planDigest,rows:body.rows,issues:valid ? [] : [{code:'MODEL_UNAVAILABLE',message:'模型未选择'}]}}})
      }
      if (req.url() === 'http://127.0.0.1/local/v1/stage3/batch/confirm') {
        const body = req.postDataJSON()
        confirms.push(body)
        const rows = body.rows.map(({rowId,actionId},i) => ({rowId,actionId,memberName:`worker-${i+1}`,memberId:['b','a'][i],taskId:`task-${i+1}`}))
        return route.fulfill({json:{ok:true,data:{status:'accepted',rootSessionId:body.leadSessionId,planDigest:body.planDigest,clientMutationId:body.clientMutationId,rows}}})
      }
      if (!req.url().startsWith('http://127.0.0.1/api/')) return route.abort()
      const {rpcId,method,payload:{args}} = req.postDataJSON()
      calls.push(method)
      const root = args.request?.sessionId === 'lead-id'
      const value = method === 'session/create' ? {sessionId:'lead-id', agentPreset:args.request.agentPreset} : method === 'session/projections' ? { values: root ? {
        agentPreset:'no996-team-lead', agentTeam:{enabled:true,tasks:confirms.length ? [{id:'task-1',ownerId:'b',status:'in_progress',subject:'测试标题',revision:1},{id:'task-2',ownerId:'a',status:'pending',subject:'产品细节文字方案',revision:1}] : []},
        subagentCatalog:confirms.length ? ['b','a'].map((id,i)=>({id,name:`worker-${i+1}`,mode:'continuable'})) : [],
      } : {agentPreset:'no996-text'} } : null
      return route.fulfill({json:{type:'server-response',rpcId,result:{ok:true,value}}})
    })
    const mount = async () => { await page.goto('http://127.0.0.1/'); await page.addScriptTag({content:bundle.outputFiles[0].text}) }
    const more = async selector => {
      const trigger = page.locator('[data-stage3-more-trigger]')
      if (await trigger.getAttribute('aria-expanded') !== 'true') await trigger.click()
      await page.locator(selector).click()
    }
    const switchView = async mode => {
      if (mode === 'team') return more('[data-stage3-more-action=team]')
      await page.locator('[data-stage3-mode-tab][aria-haspopup=menu]').click()
      await page.getByRole('menuitemradio', {name: {plane:/平面指挥/, island:/3D 空间/, group:/工作群/}[mode]}).click()
    }
    const taskBoard = page.getByTitle('展开或收起共享任务看板')
    await mount()
    await page.locator('[data-stage3-view=island]').waitFor()
    if (process.env.NO996_TEST_SCREEN) {
      await page.locator('[data-stage3-island] canvas').first().waitFor()
      await page.screenshot({path:'.verify/team-island.png'})
    }
    await switchView('plane')
    for (const [plan,count] of [['quick',2],['delivery',5],['parallel',3]]) {
      await more('[data-stage3-arch-trigger]')
      assert.deepEqual(await page.locator('[data-team-plan]').evaluateAll(nodes=>nodes.map(node=>node.dataset.teamPlan)), ['quick','parallel','delivery'])
      await page.locator(`[data-team-plan=${plan}]`).click()
      await page.waitForFunction(n => document.querySelectorAll('[data-stage3-role-node]').length === n,count)
    }
    assert.deepEqual(calls, [])
    await switchView('group')
    await page.locator('[data-stage3-group-dispatch]').click()
    const input = page.getByLabel('工作指令', { exact: true })
    const submit = page.locator('[data-stage3-dispatch-confirm]')
    await input.fill('标题和产品细节文字方案')
    const instruction = await page.locator('[data-stage3-dispatch-preview]').textContent()
    assert.match(instruction, /标题和产品细节文字方案/)
    await submit.click()
    await page.locator('[data-stage3-dispatch-error]').filter({hasText:'模型未选择'}).waitFor()
    assert.equal(await input.inputValue(),'标题和产品细节文字方案')
    assert.equal(confirms.length, 0)
    await submit.click()
    await submit.waitFor({state:'hidden'})
    await taskBoard.click()
    await page.locator('[data-stage3-task-id=task-1]').waitFor()
    await taskBoard.click()
    const expected = {leadSessionId:'lead-id', rows:buildStudioBatchTemplate('parallel',{topic:instruction})}
    assert.deepEqual(previews,[expected,expected])
    assert.equal(confirms.length,1)
    assert.ok(confirms[0].clientMutationId)
    assert.deepEqual(confirms[0],{...expected, planDigest,clientMutationId:confirms[0].clientMutationId})
    assert.equal(await page.evaluate(()=>window.chatTarget()),undefined)
    const openSide = page.getByTitle('在右侧协作面板打开')
    await openSide.click()
    assert.equal(await page.evaluate(()=>window.chatTarget().sessionId),'lead-id')
    await page.locator('[data-stage3-group-member=member-b]').click()
    await openSide.click()
    const target = await page.evaluate(()=>window.chatTarget())
    assert.deepEqual([target.kind,target.childSessionId,target.parentSessionId,target.subagentMode],['subagent','b','lead-id','continuable'])
    for (const mode of ['plane','island','team','group']) {
      await switchView(mode)
      await page.locator(`[data-stage3-view=${mode}][data-stage3-bound-session=lead-id]`).waitFor()
      if (mode==='plane') await page.locator('[data-stage3-member=b][data-stage3-working=true] .no996-s3-node__flow').waitFor()
      if (mode==='island') await page.locator('[data-stage3-island-state]').first().waitFor()
      if (mode==='island') assert.equal(await page.locator('[data-stage3-island]').getAttribute('data-stage3-island-visible'),'6')
      if (mode==='team') await page.locator('[data-stage3-team-view]').waitFor()
    }
    await page.setViewportSize({width:450,height:690})
    await mount()
    await page.locator('[data-stage3-view=island]').waitFor()
    await switchView('group')
    await taskBoard.click()
    await page.locator('[data-stage3-task-id=task-1]').waitFor()
    assert.equal(previews.length,2)
    assert.equal(confirms.length,1)
    assert.deepEqual(calls.filter(m=>m!=='session/projections'),['session/create','agentTeams/setEnabled'])
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
})
