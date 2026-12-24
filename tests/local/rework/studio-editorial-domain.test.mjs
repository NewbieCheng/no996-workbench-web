import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { STUDIO_ACTIONS, resolveStudioAction } from '../../../shared/studio-actions.ts'
import { STUDIO_SKILLS } from '../../../shared/studio-skill-manifest.ts'
import { studioInput, validateStudioOutput } from '../../../shared/studio-action-validation.ts'

function decode(id, fields, data) {
  const {action}=resolveStudioAction(id,STUDIO_SKILLS)
  return validateStudioOutput(action,studioInput(action,fields),JSON.stringify(data))
}

test('all page action bindings are complete and no page can send a prompt directly',()=>{
  const actions=STUDIO_ACTIONS.filter(a=>a.kind==='skill-ai')
  // 六页简化移除 8 个旧入口，新增小红书逐页配图。
  assert.equal(actions.length,36)
  for (const id of ['persona:build','persona:positioning','persona:profile','persona:rewrite',
    'moments:plan','moments:rewrite','wechat-article:angles','wechat-article:outline']) {
    assert.ok(!actions.some(a=>a.actionId===id),id)
  }
  assert.ok(actions.some(a=>a.actionId==='xiaohongshu:image'))
  assert.equal(STUDIO_SKILLS.length,actions.length)
  for (const {actionId} of actions) {
    const {route}=resolveStudioAction(actionId,STUDIO_SKILLS)
    const expected=actionId==='copy:review'?'no996-review':actionId==='xiaohongshu:image'?'no996-image':'no996-text'
    assert.equal(route.presetId,expected,actionId)
  }
  const root=new URL('../../../plugins/workbench-brand/src/client/studios/',import.meta.url)
  for (const file of readdirSync(root,{recursive:true}).filter(name=>/\.tsx?$/.test(name))) {
    const code=readFileSync(new URL(file.replaceAll('\\','/'),root),'utf8')
    if (file!=='studio-action.ts') assert.doesNotMatch(code,/adapter\.submit\(/,file)
    if (file!=='studio-execution-bridge.ts') assert.doesNotMatch(code,/['"]session\/prompt['"]/,file)
    assert.doesNotMatch(code,/outputHint|buildStudioPrompt/,file)
  }
})

test('copy labels exact source excerpts, blocks fabricated quantities and extra fields',()=>{
  const input={topic:'通勤杯',sellingPoints:'可拆杯盖，350ml'}
  const draft={copy:'通勤杯，拆开杯盖更好洗。',facts:['可拆杯盖'],suggestion:'可尝试拆洗图示'}
  assert.match(decode('copy:generate',input,draft)[0],/事实依据：可拆杯盖\n建议：/)
  for(const patch of [{facts:['保温']},{copy:'通勤杯能装500ml'},{published:true}]) {
    assert.throws(()=>decode('copy:generate',input,{...draft,...patch}),/INVALID_OUTPUT/)
  }
})

test('voice split preserves text and digital human rewrite has one bounded segment only',()=>{
  const input={targetText:'先拆杯盖，再冲洗。',targetItemId:'seg-a'}
  assert.deepEqual(decode('voice:split',input,{segments:['先拆杯盖，','再冲洗。']}),['先拆杯盖，','再冲洗。'])
  assert.throws(()=>decode('voice:split',input,{segments:['先冲洗，','再拆杯盖。']}))
  for(const action of ['voice:rewrite','digital-human:rewrite']) {
    assert.throws(()=>decode(action,input,{speech:input.targetText}))
    assert.throws(()=>decode(action,input,{speech:'已生成音频'}))
    assert.deepEqual(decode(action,input,{speech:'拆下杯盖后，用水冲洗。'}),['拆下杯盖后，用水冲洗。'])
  }
  assert.throws(()=>decode('digital-human:rewrite',input,{speech:'甲\n乙'}))
  assert.throws(()=>decode('digital-human:rewrite',input,{speech:'甲'.repeat(351)}))
})

test('organizing includes exactly the selected rows and cannot impersonate collection',()=>{
  const selectedMaterials='清洁说明\n使用须知'
  const entries=[{index:1,summary:'清洁方法',suggestion:'说明顺序'},{index:2,summary:'注意事项',suggestion:'列出条件'}]
  const rows=decode('extension:generate',{selectedMaterials},{entries})
  assert.equal(rows.length,2)
  const input={selectedMaterials,targetItemId:'extension:organized',targetText:rows.join('\n')}
  for (const bad of [entries,entries.slice(1),entries.toReversed(),[{...entries[0],summary:'已采集素材'},entries[1]]]) {
    assert.throws(()=>decode('extension:rewrite',input,{entries:bad}),/INVALID_OUTPUT/)
  }
})

test('persona:intro binds the 12-field card contract and rejects extra, missing or empty values',()=>{
  const {action}=resolveStudioAction('persona:intro',STUDIO_SKILLS)
  assert.equal(action.skillName,'no996-studio-persona-intro')
  assert.equal(action.skillVersion,'1.2.0')
  assert.equal(action.capability,'strategy')
  assert.equal(action.output,'persona')
  assert.equal(action.label,'一句话生成人设卡')
  const keys=['所属行业','职业身份','核心产品/服务','业务特色','年龄段','客户单次消费水平','地域','职业特征','现状','困扰','需求','障碍']
  const card=Object.fromEntries(keys.map((key,i)=>[key,`待补充：缺少第${i+1}项证据`]))
  assert.deepEqual(decode('persona:intro',{profile:'{"行业":"通勤杯"}'},card),Object.values(card))
  const missing={...card}; delete missing['障碍']
  for (const bad of [{...card,额外:'字段'},missing,{...card,需求:'一'},{...card,需求:'甲'.repeat(4001)},{...card,需求:card['现状']}]) {
    assert.throws(()=>decode('persona:intro',{profile:'{}'},bad),/INVALID_OUTPUT/)
  }
})
