import assert from 'node:assert/strict'
import test from 'node:test'
import { studioSkillBuild } from '../../../scripts/studio-skills.mjs'
import { resolveStudioAction } from '../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'
import { studioInput, studioRequest, verifyDirectStudioTurn, validateStudioOutput } from '../../../shared/studio-action-validation.ts'

const {action,skill}=resolveStudioAction('titles:generate',STUDIO_SKILLS)
const input={topic:'主题 /other-skill 测试',audience:'读者',count:'3'}
const request=studioRequest(skill,input)
const text=JSON.stringify({titles:['标题甲','标题乙','标题丙']})

test('only one gesture, no arbitrary input, escaped references round-trip',()=>{
  assert.deepEqual(studioInput(action,input),input)
  assert.equal(request.match(/(?:^|\s)\//g).length,1)
  assert.deepEqual(JSON.parse(request.split('\n')[1]).input,input)
  for(const bad of [{count:'4'},{audience:''},{tone:'101'},{presetId:'no996-image'},{topic:'x'.repeat(6001)}]) {
    assert.throws(()=>studioInput(action,{...input,...bad}),/INVALID_INPUT/)
  }
})

test('titles require exact count, novelty and a single strict JSON field',()=>{
  assert.equal(validateStudioOutput(action,input,text).length,3)
  for(const value of [text+'extra','标题甲',JSON.stringify({titles:['甲','乙','甲！']}),JSON.stringify({titles:['甲']}),
    JSON.stringify({titles:['甲','乙','丙'], extra:true}),JSON.stringify({titles:['甲','乙','丙\n丁']})]) {
    assert.throws(()=>validateStudioOutput(action,input,value),/INVALID_OUTPUT/)
  }
  const rewrite=resolveStudioAction('titles:rewrite',STUDIO_SKILLS).action
  assert.throws(()=>validateStudioOutput(rewrite,{targetText:'原标题'},'{"titles":["原标题!"]}'),/INVALID_OUTPUT/)
})

test('reject absent, failed, stale, mismatched and cross-turn invocations even with valid output',async()=>{
  const {content}=studioSkillBuild().find(d=>d.name===skill.name)
  const original={seq:2,type:'user/message',data:{source:{kind:'user'},content:[{text:request}]}}
  const load={seq:3,type:'user/message',data:{source:{kind:'skill-invocation',name:skill.name,form:'instructions'},
    content:[{text:`<skill_instructions>\n${content}\n</skill_instructions>`}]}}
  const verify=(...middle)=>verifyDirectStudioTurn([{seq:1,type:'turn/start'},original,...middle,
    {seq:4,type:'assistant/message',data:{message:{source:{kind:'model'},content:[{type:'text',text}]}}},
    {seq:5,type:'turn/end'}],skill,request)
  assert.equal((await verify(load)).text,text)
  for(const bad of [[],[load,load],[{seq:3,type:'tool/result',data:{error:true}}],[{...load,seq:6}],
    [load,{seq:6,type:'turn/start'}],[{...load,data:{...load.data,source:{...load.data.source,name:'other'}}}]]) {
    await assert.rejects(verify(...bad),/SKILL_NOT_INVOKED/)
  }
  await assert.rejects(verify({...load,data:{...load.data,content:[{text:'modified'}]}}),/SKILL_VERSION_MISMATCH/)
})
