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
  assert.equal(actions.length,37)
  assert.equal(STUDIO_SKILLS.length,actions.length)
  for (const {actionId} of actions) {
    const {route}=resolveStudioAction(actionId,STUDIO_SKILLS)
    assert.equal(route.presetId,actionId==='copy:review'?'no996-review':'no996-text')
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
