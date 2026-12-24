import {isolated} from './live.mjs'
import {probes} from './team-spike.mjs'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {mkdir,writeFile} from 'node:fs/promises'

await isolated(async({rpc,create,post,collect})=>{
  const root=await create('no996-team-lead')
  await rpc('agentTeams/setEnabled',{agentId:root,enabled:true})
  const result=await post('/test-studio-team',{sessionId:root})
  assert.equal(result.error,undefined)
  async function readChild(sessionId) {
    let lastError
    for (let i=0;i<45;i++) {
      try {
        await rpc('session/wait',{request:{sessionId,afterSeq:0,timeoutMs:15000,maxMessages:100}})
        const page=await rpc('session/page',{request:{address:{kind:'subagent',parentSessionId:root,childSessionId:sessionId,mode:'continuable'},maxMessages:250}})
        const events=page.records.filter(r=>r.type==='event').map(r=>r.event).filter(Boolean).sort((a,b)=>a.seq-b.seq)
        const last=events.filter(e=>e.type==='assistant/message').at(-1)
        if(last) return events
      } catch(error) {
        lastError=error
        if(!String(error?.message).includes('agent-busy')) throw error
      }
      await new Promise(resolve=>setTimeout(resolve,1500))
    }
    throw lastError ?? Error(`no assistant message for ${sessionId}`)
  }
  const rows=[]
  for(const child of result.children){
    const events=await readChild(child.id)
    const projection=await rpc('session/projections',{request:{sessionId:child.id}})
    const preset=projection.values?.agentPreset
    const probe=probes.find(p=>p.role===child.role)
    const tools=events.filter(e=>e.type==='tool/call').map(({data,seq})=>{
      const response=events.find(e=>e.type==='tool/result'&&e.data?.message?.toolCallId===data.callId)
      const message=response?.data.message
      const text=message?.content?.map(c=>c.text).join('')??''
      const args=JSON.parse(data.arguments)
      return {seq,callId:data.callId,name:data.name,action:args.action,task:args.taskId??args.task_id,skill:args.name,result:response?.seq,ok:!!message&&!message.isError,body:text.includes(probe.content)}
    })
    const last=events.filter(e=>e.type==='assistant/message').at(-1)
    const answer=last?.data.message.content.filter(c=>c.type==='text').map(c=>c.text).join('').trim()
    rows.push({...child,preset,tools,seq:last?.seq,token:answer===probe.token,hash:probe.hash})
    console.log(child.role,preset,tools.map(t=>[t.name,t.action,t.skill,t.ok,t.body]),answer===probe.token)
  }
  const {values}=await rpc('session/projections',{request:{sessionId:root}})
  const tasks=values.agentTeam.tasks.map(({id,ownerId,status,revision})=>({id,ownerId,status,revision}))
  console.log(tasks)
  await mkdir('.verify/skill-spike',{recursive:true})
  await writeFile('.verify/skill-spike/team.json',JSON.stringify({root,rows,tasks},null,2))
  assert.equal(tasks.length,2)
  assert.equal(values.subagentCatalog.length,2)
  for(const [i,row] of rows.entries()){
    assert.equal(row.preset,`no996-${probes[i].role}`)
    assert.ok(values.subagentCatalog.some(m=>m.id===row.id))
    assert.ok(tasks.some(t=>t.id===row.taskId&&t.ownerId===row.id&&t.status==='completed'))
    const loads=row.tools.filter(t=>t.name==='skill')
    assert.equal(loads.length,1)
    assert.ok(loads[0].skill===probes[i].name&&loads[0].ok&&loads[0].body&&loads[0].result<row.seq&&row.token)
  }
},[join(import.meta.dirname,'team-spike.patch.yml')])
