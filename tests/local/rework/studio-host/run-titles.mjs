import assert from 'node:assert/strict'
import { isolated } from './live.mjs'
import { resolveStudioAction } from '../../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../../shared/studio-skill-manifest.ts'
import { studioInput, studioRequest, verifyDirectStudioTurn, validateStudioOutput } from '../../../../shared/studio-action-validation.ts'

const selectedMaterials='- 通勤杯清洁记录（ID：demo，版本：v1）：杯盖可以拆下单独清洗'
const topic='通勤杯盖拆洗：先拆密封圈，冲净后晾干'
const position={productName:'通勤杯',productType:'随身杯',specs:'350ml：59元'}
const week={topic,weekStart:'2026-12-21',weekEnd:'2026-12-27',splitByDay:'false',perWeek:'3',perDay:'1/1/1/1/1/1/1'}
const subject='白色通勤杯，杯盖可拆洗'
const visuals={
  'product-images':{subject,compositionLabel:'居中'},
  posters:{topic,subject,templateLabel:'极简信息海报'},
  'poster-remake':{replaceText:topic,references:'有权使用的自有海报记录，未上传'},
  'detail-page':{subject,screenCount:'2',screens:'第一屏介绍通勤杯，第二屏拆洗说明'},
}
const cases=[
    ['titles:generate',{topic:'雨天骑车通勤怎么收纳湿雨衣',audience:'城市骑行上班族',count:'5'}],
    ['titles:rewrite',{targetText:'骑行通勤下雨后怎么处理湿雨衣',constraints:'简洁自然，突出收纳'}],
    ['copy:generate',{topic:'通勤杯清洁',sellingPoints:'可拆杯盖',audience:'城市骑行上班族'}],
    ['voice:rewrite',{targetText:'今天我们来讨论一下关于通勤途中收纳雨衣的问题。',tone:'自然'}],
    ['voice:split',{targetText:'下雨了，先停好车。把雨衣挂起来，等水滴干再收。'}],
    ['digital-human:rewrite',{targetText:'接下来我将为大家介绍清洗通勤杯的注意事项。',targetItemId:'seg-1'}],
    ['extension:generate',{selectedMaterials}],
    ['extension:rewrite',{selectedMaterials,targetText:'杯盖需要清洗',targetItemId:'extension:organized'}],
    ['persona:generate',{topic,profile:'{"身份":"收纳师","用户":"通勤族"}'}],
    ['persona:rewrite',{topic,targetItemId:'advantages',targetText:'{"真实优势":"擅长收纳通勤装备"}'}],
    ['product-hub:generate',{productText:'轻量通勤杯，350ml 容量，可拆杯盖'}],
    ['position:generate',position],['position:rewrite',{...position,targetItemId:'chapter-1',targetText:'建议服务通勤人群'}],
    ...['xiaohongshu','wechat-article'].flatMap(page=>['generate','angles','outline','rewrite'].map(mode=>[
      `${page}:${mode}`,mode==='rewrite'?{topic,targetItemId:'content',targetText:'通勤的朋友们要记得清洗杯子。'}:{topic},
    ])),
    ...Object.entries(visuals).flatMap(([page,fields])=>[[`${page}:plan`,fields],[`${page}:rewrite`,{...fields,targetItemId:'aiPlan',targetText:'建议居中展示产品。'}]]),
    ...['video-script','live-script'].flatMap(page=>[[`${page}:generate`,{topic,durationSec:'60'}],[`${page}:rewrite`,{topic,targetItemId:'seg-1',targetText:'大家平时要记得清洗通勤杯。'}]]),
    ['moments:generate',week],['moments:day',{...week,date:week.weekStart}],
    ['moments:rewrite',{...week,targetItemId:'moments:week:2026-12-21',targetText:'周一周二周三讲杯子清洗',revision:'改成隔天分享'}],
]
const ids=process.argv.length>2?process.argv.slice(2):['titles:generate','titles:rewrite']
const selected=cases.filter(([id])=>ids.includes(id)||ids.includes(id.split(':')[0])||ids.includes('all'))
assert.ok(selected.length)
await isolated(async ({rpc,create,collect,calls,post})=>{
  const failed=[]
  for(const [id,fields] of selected) {
    try {
    const {action,skill,route}=resolveStudioAction(id,STUDIO_SKILLS)
    const input=studioInput(action,fields)
    const text=studioRequest(skill,input)
    const sessionId=await create(route.presetId)
    const check=await post('/local/v1/panels/studio/skill',{sessionId,actionId:id})
    assert.deepEqual(check.data.skill,skill)
    assert.equal(check.data.presetId,route.presetId)
    assert.equal(check.data.model.model,'subq-savant-1.4-free')
    const list=await rpc('skills/list',{request:{sessionId}})
    assert.ok(JSON.stringify(list).includes(skill.name),'缺少产品 Skill')
    await rpc('session/prompt',{request:{sessionId,requestId:crypto.randomUUID(),mode:'queue',content:[{type:'text',text}]}})
    const events=await collect(sessionId)
    const result=await verifyDirectStudioTurn(events,skill,text)
    const titles=validateStudioOutput(action,input,result.text)
    console.log({id,sessionId,load:result.invocation.seq,seq:result.seq,count:titles.length})
    } catch(error) { failed.push(id); console.error(id,error.message.slice(0,140)) }
  }
  assert.deepEqual(failed,[])
  assert.equal(calls.filter(p=>p==='/api/session/create').length,selected.length)
  assert.equal(calls.filter(p=>p==='/api/session/prompt').length,selected.length)
  assert.ok(!calls.some(path=>/agentTeams|subagents|stage3|batch/.test(path)))
})
