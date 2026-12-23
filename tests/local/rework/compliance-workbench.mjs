import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
await fs.mkdir('.verify',{recursive:true})
const home=await fs.mkdtemp('.verify/compliance-')
const b=await chromium.launch({channel:'chrome'})
const p=await b.newPage({viewport:{width:1440,height:930}})
p.setDefaultTimeout(12000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,100)))
p.on('dialog',d=>d.accept())
const host=spawn(process.execPath,['scripts/start-workbench.mjs','--home',home+'/space','--port','0','--no-open','--no-build'],{env:{...process.env,HOME:process.cwd()+'/'+home},stdio:['ignore','ignore','inherit']})
try{
 let url
 for(let i=0;i<150&&!url;i++){
   await delay(200)
   url=await fs.readFile(home+'/space/open-url.txt','utf8').catch(()=>null)
 }
 assert(url)
 await p.goto(url.trim(),{waitUntil:'domcontentloaded',timeout:30000}).catch(()=>assert.fail('工作台入口加载失败'))
 await p.getByText('合规审核',{exact:true}).first().click()
 const f=p.frameLocator('iframe[title="本地合规预审"]')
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
 await p.getByText('发起合规复核',{exact:true}).first().click()
 await p.getByText(/已填入专属会话草稿/).first().waitFor({timeout:6000})
 await p.getByRole('tab',{name:/历史/}).first().click()
 await p.locator('[data-studio-history-entry]').first().waitFor({timeout:3000})
 await p.getByText('恢复到创作',{exact:true}).first().click()
 assert.equal(await draft.inputValue(),revised.replace(/^\uFEFF/,''))
 await p.getByText('本地预审',{exact:true}).click()
 await f.locator('#report').waitFor()
 assert.deepEqual(errors,[])
 console.log('合规预审、导出、AI 会话草稿与历史恢复通过')
} finally {
 host.kill()
 await b.close()
}
