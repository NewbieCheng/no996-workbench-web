import assert from 'node:assert/strict'
import { isolated } from './live.mjs'

// U02 contract: AI results only enter the candidate review; the user applies
// them explicitly, then saves a version. A targeted rewrite stays bound to the
// selected stable title id and never receives the old confirm shortcut.
await isolated(async ({page,post})=>{
  const paths=[], runs=[], errors=[], presets=[]
  page.on('pageerror',e=>errors.push(e.name))
  page.on('request',req=>{
    const path=new URL(req.url()).pathname
    paths.push(path)
    if (path==='/api/session/create') presets.push(req.postDataJSON()?.payload?.args?.request?.agentPreset ?? 'default')
    if(path.endsWith('/studio/run/save')) runs.push(req.postDataJSON().run)
  })
  const open=async()=>{
    await page.waitForSelector('[data-stage3-root], [data-studio-current-page="titles"]')
    await page.evaluate(()=>window.dispatchEvent(new CustomEvent('no996:open-business-page',{detail:{pageId:'titles'}})))
    await page.waitForSelector('[data-titles-primary]')
  }
  const waitCandidateCount=async(count)=>{
    await page.waitForFunction(
      (expected)=>document.querySelectorAll('[data-studio-candidate-review] [data-candidate-id]').length===expected,
      count,
      {timeout:120000},
    )
  }
  const saveVersion=async()=>{
    await page.getByRole('button',{name:'保存版本'}).first().click()
    await page.waitForFunction(
      ()=>document.body.innerText.includes('已保存到当前空间的业务存储') || document.body.innerText.includes('保存失败'),
      undefined,
      {timeout:30000},
    )
    assert.ok((await page.locator('body').innerText()).includes('已保存到当前空间的业务存储'), 'manual save must confirm from the real storage')
  }
  // Official shell can asynchronously bootstrap one default session in a fresh HOME.
  // Observe that request before testing clicks; never ignore it in the action window.
  const bootstrap=page.waitForResponse(r=>new URL(r.url()).pathname==='/api/session/create', {timeout:6000}).catch(()=>null)
  await open()
  await bootstrap
  assert.ok(presets.length<=1 && presets.every(id=>id==='default'))
  const cards=page.locator('.tl-card__title')
  await page.fill('textarea[aria-label="目标受众"]','上班族')
  await page.fill('textarea[aria-label="标题主题"]','下雨后如何收纳通勤雨衣')
  const start=paths.length, presetStart=presets.length

  await page.click('[data-titles-primary]')
  await waitCandidateCount(5)
  // Nothing changed the draft yet; candidates are waiting for review.
  assert.equal(await cards.count(), 0, 'AI output must not auto-apply to the title draft')
  await page.click('[data-candidate-apply-all]')
  await page.waitForFunction(()=>document.querySelectorAll('.tl-card__title').length===5)
  await saveVersion()
  const before=await cards.allTextContents()
  assert.equal(before.length,5)

  // Select the first stable title row as rewrite target, then run rewrite.
  await page.locator('.tl-card__select').first().click()
  await page.getByRole('button',{name:'改写所选标题'}).click()
  await waitCandidateCount(1)
  assert.equal(await cards.count(),5,'rewrite candidate must not auto-apply')
  await page.locator('[data-candidate-apply]').first().click()
  await page.waitForFunction(()=>document.querySelectorAll('.tl-card__title').length===5)
  await saveVersion()
  const edited=await cards.allTextContents()
  const execution=paths.slice(start)
  assert.deepEqual(presets.slice(presetStart),['no996-text','no996-text'])
  assert.equal(execution.filter(p=>p==='/api/session/prompt').length,2)
  assert.ok(!execution.some(p=>/agentTeams\/setEnabled|subagents\/prompt|stage3\/(initialize|batch)/.test(p)))
  assert.notEqual(before[0],edited[0])
  assert.deepEqual(before.slice(1),edited.slice(1))
  const completed=runs.filter(r=>r.status==='completed')
  assert.deepEqual(completed.map(r=>r.actionId),['titles:generate','titles:rewrite'])
  assert.notEqual(completed[0].sessionId,completed[1].sessionId)
  for(const r of completed) {
    assert.equal(r.invocation.sourceKind,'skill-invocation')
    assert.equal(r.validation,'passed')
    assert.equal(r.model.model,'subq-savant-1.4-free')
  }
  // Let the explicit candidate application flush through the real draft autosave.
  await page.waitForTimeout(1600)
  await page.reload({waitUntil:'domcontentloaded'})
  await open()
  await cards.first().waitFor()
  assert.deepEqual(await cards.allTextContents(),edited)
  const snapshot=await post('/local/v1/panels/studio/snapshot',{pageId:'titles',projectId:null})
  for (const original of completed) {
    const stored=snapshot.runs.find(run=>run.runId===original.runId)
    assert.ok(stored && stored.versionId, 'completed run must link to its saved version')
    assert.equal(stored.adoption,original.actionId==='titles:rewrite'?'adopted':'filled')
    const version=snapshot.history.find(entry=>entry.id===stored.versionId)
    assert.ok(version, 'saved version referenced by run must still exist')
    assert.equal(version.source.execution.skill,original.skill.name)
    assert.equal(version.source.execution.version,original.skill.version)
    assert.equal(version.source.execution.adoption,stored.adoption)
    assert.equal(version.source.sessionId,original.sessionId)
  }
  assert.deepEqual(presets.filter(id=>id!=='default'),['no996-text','no996-text'])
  assert.equal(paths.filter(p=>p==='/api/session/prompt').length,2)
  assert.ok(!paths.some(p=>/agentTeams\/setEnabled|subagents\/prompt|stage3\/(initialize|batch)/.test(p)))
  assert.deepEqual(errors,[])
  console.log('标题页：生成 5 条先入候选、确认采用、定向改写只改所选、手动存版、刷新恢复与双会话通过')
})
