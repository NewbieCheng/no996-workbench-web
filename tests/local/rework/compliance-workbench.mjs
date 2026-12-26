import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {resolve} from 'node:path'
import {startWorkbenchService} from '../../../server/workbench-app/index.ts'
await fs.mkdir('.verify',{recursive:true})
const home=await fs.mkdtemp('.verify/compliance-')
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1440,height:930}})
p.setDefaultTimeout(12000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,100)))
p.on('dialog',d=>d.accept())
// Capture the exact command without writing to the user's clipboard or relying on dock editor DOM.
await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{
  writeText:async text=>{window.copiedInstruction=text}
}}))
// Exclude .local/dev-models.json entirely. Use the real skill registry and an offline model.
const repoRoot=resolve(home,'repo')
await fs.mkdir(repoRoot)
for(const dir of ['plugins','config','node_modules'])await fs.symlink(resolve(dir),resolve(repoRoot,dir),'junction')
let host
async function runSkill(button,name){
 await p.getByText('复制指令',{exact:true}).first().click()
 const text=await p.evaluate(()=>window.copiedInstruction)
 assert.ok(text.startsWith(`/${name}\n`))
 const requested=p.waitForRequest(r=>r.url().endsWith('/api/skills/list') && !!r.postDataJSON()?.payload?.args?.request?.sessionId)
 await p.getByText(button,{exact:true}).first().click()
 const {sessionId}=(await requested).postDataJSON().payload.args.request
 const output=p.locator('[data-department-result]')
 await output.waitFor({timeout:10000}).catch(async()=>{
   throw Error((await p.locator('[role=status]').allTextContents()).join(' ').slice(0,300))
 })
 assert.match(await output.innerText(),/STUDIO_PROBE_PLAIN_REPLY/)
 assert.equal(await p.locator('[data-no996-chat-panel]:visible').count(),0)
 assert.equal(await p.locator('.no996-restored h1:visible').count(),1)
 assert.ok(await p.locator('.no996-restored h1:visible').evaluate(el=>el.offsetHeight<32))
 assert.ok((await fs.readFile(resolve(home,'probe/probe-events.jsonl'),'utf8')).split('\n').filter(Boolean)
   .map(line=>JSON.parse(line)).some(e=>e.sessionId===sessionId&&e.incomingText===text&&e.reply.startsWith('STUDIO_PROBE_PLAIN_REPLY')))
 await p.locator('.no996-restored').getByText('AI 对话',{exact:true}).click()
 await p.locator('[data-no996-chat-panel]').waitFor()
 await p.locator('[data-no996-chat-action="close"]').click()
 console.log(name,'已核验加载正文和离线回复')
}
try{
 host=await startWorkbenchService({repoRoot,dataRoot:resolve(home,'space'),port:0,
   extraPatches:[resolve('tests/local/rework/studio-host/studio-probe.patch.yml')],
   envForSpace:()=>({NO996_STUDIO_PROBE_OUT:resolve(home,'probe'),NO996_TELEMETRY_DISABLED:'1'})})
 await p.goto(host.bootstrapUrl,{waitUntil:'domcontentloaded',timeout:45000}).catch(()=>assert.fail('工作台入口加载失败'))
  await p.getByText('合规审核',{exact:true}).first().click()
  const f=p.locator('[data-local-review]')
  const click=s=>f.locator(s).click()
  await click('#tea');await click('#start')
  assert.equal(await f.locator('.dept-issue').count(),3)
  await click('#bulk');assert.equal(await f.locator('.dept-issue').count(),0)
 await click('#recheck')
 const dl=p.waitForEvent('download')
 await click('#export')
 const revised=await fs.readFile(await (await dl).path(),'utf8')
 assert(revised.trim()&&!revised.includes('微信'))
 await click('#reviewDraft')
 const draft=p.locator('textarea[placeholder^="粘贴待核查"]')
 assert.equal(await draft.inputValue(),revised.replace(/^\uFEFF/,'') )
 await runSkill('发起合规复核','no996-dept-legal-compliance')
 await p.getByRole('tab',{name:/历史/}).first().click()
 await p.locator('[data-studio-history-entry]').first().waitFor({timeout:3000})
 await p.getByText('恢复到创作',{exact:true}).first().click()
 assert.equal(await draft.inputValue(),revised.replace(/^\uFEFF/,''))
 await p.getByText('本地预审',{exact:true}).click()
 await f.locator('#report').waitFor()
 await p.getByText('商务提案',{exact:true}).first().click()
 const brief=p.locator('textarea[placeholder^="填写产品核心卖点"]')
 await brief.fill('测试产品：茶叶，渠道为门店联营。')
 await runSkill('生成商务提案','no996-dept-business-brief')
 await brief.fill('待恢复')
 await p.getByRole('tab',{name:/历史/}).first().click()
 await p.getByText('恢复到创作',{exact:true}).first().click()
 assert.equal(await brief.inputValue(),'测试产品：茶叶，渠道为门店联营。')
 await p.getByText('建立人设',{exact:true}).first().click()
 const personaChat=p.locator('[data-persona-chat-toggle]')
 await personaChat.waitFor()
 assert.equal(await p.locator('[data-no996-chat-panel]:visible').count(),0)
 await personaChat.click()
 await p.locator('[data-no996-chat-panel]').waitFor()
 assert.deepEqual(errors,[])
 console.log('合规预审、导出、页内生成、手动打开 AI 对话与历史恢复通过')
} finally {
 await b.close()
 await host?.close()
}
