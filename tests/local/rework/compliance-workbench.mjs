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
 await p.getByText(/已填入专属会话草稿/).first().waitFor({timeout:6000}).catch(async()=>{
   throw Error((await p.locator('[role=status]').allTextContents()).join(' ').slice(0,300))
 })
 await p.evaluate(async({sessionId,text})=>{
   async function rpc(method,request){
     const rpcId=crypto.randomUUID()
     const res=await fetch('/api/'+method,{method:'POST',headers:{'content-type':'application/json'},
       body:JSON.stringify({type:'client-request',rpcId,method,payload:{args:{request}}})})
     const {result}=await res.json()
     if(!result?.ok)throw Error(method+' failed')
     return result.value
   }
   await rpc('session/prompt',{sessionId,requestId:crypto.randomUUID(),mode:'queue',content:[{type:'text',text}]})
   await rpc('session/wait',{sessionId,timeoutMs:12000,maxMessages:100,afterSeq:0})
 },{sessionId,text})
 assert.ok((await fs.readFile(resolve(home,'probe/probe-events.jsonl'),'utf8')).split('\n').filter(Boolean)
   .map(line=>JSON.parse(line)).some(e=>e.sessionId===sessionId&&e.incomingText===text&&e.reply.startsWith('STUDIO_PROBE_PLAIN_REPLY')))
 await p.getByText('核验上次调用',{exact:true}).click()
 await p.getByText(`已核验 /${name}`,{exact:false}).first().waitFor({timeout:5000}).catch(async()=>{
   throw Error((await p.locator('[role=status]').allTextContents()).join(' ').slice(0,300))
 })
 console.log(name,'已核验加载正文和离线回复')
}
try{
 host=await startWorkbenchService({repoRoot,dataRoot:resolve(home,'space'),port:0,
   extraPatches:[resolve('tests/local/rework/studio-host/studio-probe.patch.yml')],
   envForSpace:()=>({NO996_STUDIO_PROBE_OUT:resolve(home,'probe'),NO996_TELEMETRY_DISABLED:'1'})})
 await p.goto(host.bootstrapUrl,{waitUntil:'domcontentloaded',timeout:30000}).catch(()=>assert.fail('工作台入口加载失败'))
 await p.getByText('合规审核',{exact:true}).first().click()
 const f=p.locator('.dept-review')
 const click=s=>f.locator(s).click()
 await click('#tea');await click('#start')
 assert.equal(await f.locator('.issue').count(),3)
 await click('#bulk');assert.equal(await f.locator('.issue').count(),0)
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
 assert.deepEqual(errors,[])
 console.log('合规预审、导出、AI 会话草稿与历史恢复通过')
} finally {
 await b.close()
 await host?.close()
}
