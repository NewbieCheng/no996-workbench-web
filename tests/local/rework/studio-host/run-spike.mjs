import { isolated } from './live.mjs'
import { name, metadata } from './skill-spike.mjs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

await isolated(async ({rpc,create,collect,calls})=>{
  const text=`/${name}\n按已加载的指令回复验收词，禁止使用其他工具。`
  const single=await create('no996-text')
  const list=await rpc('skills/list',{request:{sessionId:single}})
  assert.ok(JSON.stringify(list).includes(name),'Skill missing')
  await rpc('session/prompt',{request:{sessionId:single,requestId:crypto.randomUUID(),mode:'queue',content:[{type:'text',text}]}})
  const events=await collect(single)
  assert.equal(calls.filter(path=>path==='/api/session/create').length,1)
  assert.ok(!calls.some(path=>/agentTeams|subagents|stage3|batch/.test(path)))
  await mkdir('.verify/skill-spike',{recursive:true})
  const messages=events.filter(e=>e.type==='assistant/message'||e.data?.source?.kind==='skill-invocation').map(({seq,type,data})=>{
    const message=type==='user/message'?data:data.message
    return {seq,type,source:message.source.kind,name:message.source.name,form:message.source.form,
      content:message.content.filter(c=>c.type==='text')}
  })
  console.log(single,messages.map(m=>[m.seq,m.type,m.source]))
  await writeFile('.verify/skill-spike/direct.json',JSON.stringify({single,calls,metadata,messages},null,2))
  const loads=messages.filter(m=>m.source==='skill-invocation')
  assert.equal(loads.length,1)
  const [load]=loads
  assert.equal(load.name,name)
  assert.equal(load.form,'instructions')
  const body=load.content[0].text.match(/<skill_instructions>\n([\s\S]*)\n<\/skill_instructions>/)?.[1]
  assert.equal(createHash('sha256').update(body).digest('hex'),metadata.contentHash)
  assert.ok(messages.some(m=>m.seq>load.seq && m.type==='assistant/message' && m.content?.some(c=>c.text.trim()==='STUDIO-ORCHID-6729')))
},[join(import.meta.dirname,'skill-spike.patch.yml')])
