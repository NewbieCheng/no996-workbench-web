import { randomUUID } from 'node:crypto'
import { mkdtemp, mkdir, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { chromium } from 'playwright-core'
import { startWorkbenchService } from '../../../../server/workbench-app/index.ts'

export async function isolated(callback, extraPatches = [], beforeLoad) {
  if (process.env.STUDIO_FREE_TEST !== '1') throw Error('Opt in with STUDIO_FREE_TEST=1')
  const root = await mkdtemp(join(tmpdir(), 'studio-test-'))
  const home = join(root,'home')
  let service, browser
  try {
    await mkdir(home)
    service = await startWorkbenchService({repoRoot:resolve(import.meta.dirname,'../../../..'), port:0, autoEnter:true,
      dataRoot:join(root,'data'), bootstrapCode:randomUUID(), extraPatches,
      envForSpace:()=>({HOME:home,USERPROFILE:home})})
    browser = await chromium.launch({channel:'chrome',headless:true})
    const page = await browser.newPage()
    await beforeLoad?.(page)
    await page.goto(service.bootstrapUrl,{waitUntil:'domcontentloaded',timeout:120000})
    await page.waitForSelector('#root, main',{state:'attached'})
    const calls=[]
    const post = (path,body)=>{
      calls.push(path)
      return page.evaluate(async ({path,body})=>{
      const res = await fetch(path,{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify(body)})
      if (!res.ok) throw Error(`${path}: HTTP ${res.status}`)
      return res.json()
      },{path,body})
    }
    async function rpc(method,args={}) {
      const rpcId = randomUUID()
      const res = await post('/api/'+method,{type:'client-request',rpcId,method,payload:{args}})
      if (res.rpcId!==rpcId || !res.result?.ok) throw Error(`${method}: ${res.result?.error?.code}`)
      return res.result.value
    }
    const provider='opencode-go', model='subq-savant-1.4-free'
    const catalog=await rpc('models/catalog')
    if (!catalog.routableProviders.includes(provider) || !catalog.groups.find(g=>g.id===provider)?.models.some(m=>m.id===model)) throw Error('Free model unavailable')
    async function create(agentPreset) {
      const {sessionId}=await rpc('session/create',{request:{agentPreset}})
      await rpc('session/selectModel',{request:{sessionId,provider,model}})
      return sessionId
    }
    async function collect(sessionId) {
      for(let i=0;i<16;i++) {
        const result=await rpc('session/wait',{request:{sessionId,afterSeq:0,timeoutMs:15000,maxMessages:100}})
        if(result.reason==='input-required') throw Error('Input required')
        if(result.reason==='idle') {
          const page=await rpc('session/events',{request:{address:{kind:'session',sessionId},maxMessages:100}})
          return page.records.map(r=>r.event).filter(Boolean).sort((a,b)=>a.seq-b.seq)
        }
      }
      throw Error('Model timeout')
    }
    await callback({page,post,rpc,create,collect,calls})
  } finally {
    await browser?.close()
    await service?.close()
    await rm(root,{recursive:true,force:true,maxRetries:3})
  }
}
