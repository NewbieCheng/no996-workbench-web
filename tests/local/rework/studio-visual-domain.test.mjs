import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {visualDomain,visualFields} from '../../../shared/studio-domains/visual.ts'
import {STUDIO_ACTIONS} from '../../../shared/studio-actions.ts'
import {studioInput,validateStudioOutput} from '../../../shared/studio-action-validation.ts'

const subject='通勤保温杯'
const aiPlan='建议杯身朝前，画面右侧留白。'
const samples={
  'product-images':[{subject,compositionLabel:'杯盖特写'}, {keepFeatures:'保留杯盖',extra:'避免反光',aiPlan}],
  posters:[{subject,topic:'通勤带水',templateLabel:'上下分区'}, {topic:'出发前装满一杯',subtitle:'陪你通勤路上喝水',badge:'便携杯',aiPlan}],
  'poster-remake':[{references:'自有海报（未上传）',replaceText:'替换文案'}, {replaceText:'更换标题',keepText:'保留原有版式',extra:'确认授权',aiPlan}],
  'detail-page':[{subject,screenCount:'2',screens:'第一屏开场，第二屏杯盖'}, {screens:[{index:1,title:'通勤带水',copy:'清晨出发前装好水'},{index:2,title:'细看杯盖',copy:'这里展示杯盖结构'}],aiPlan}],
}
const action=id=>STUDIO_ACTIONS.find(a=>a.actionId===id)
for(const [page,[input,output]] of Object.entries(samples)) {
  test(`${page}: exact text fields only, no fake images, no prompts or media routes`,()=>{
    const plan=action(`${page}:plan`)
    const fields=visualFields(page,Number(input.screenCount))
    assert.deepEqual(studioInput(plan,input),input)
    assert.throws(()=>studioInput(plan,{...input,presetId:'no996-image'}),/INVALID_INPUT/)
    assert.throws(()=>studioInput(plan,{}),/INVALID_INPUT/)
    const validate=o=>validateStudioOutput(plan,input,JSON.stringify(o))
    const values=validate(output)
    assert.equal(values.length,fields.length)
    assert.equal(values.at(-1),aiPlan)
    assert.equal(values[0],page==='detail-page'?output.screens[0].title:output[fields[0][0]])
    for(const invalid of [' ',null,'图片已生成','已查看参考图','从原图中看出主体是红色','![成品](fake.png)','文字'.repeat(2001)]) {
      assert.throws(()=>validate({...output,aiPlan:invalid}),/INVALID_OUTPUT/)
    }
    assert.throws(()=>validate({...output,attachments:[]}),/INVALID_OUTPUT/)
    assert.throws(()=>validate({error:'信息不足'}),/INVALID_OUTPUT/)
    for (const key of ['generate','edit-image']) assert.equal(action(`${page}:${key}`).kind,'blocked')
  })
  test(`${page}: local rewrite checks every target, length and actual change`,()=>{
    const rewrite=action(`${page}:rewrite`)
    for(const [targetItemId,,max,multiline] of visualFields(page,Number(input.screenCount))) {
      const fields=studioInput(rewrite,{...input,targetItemId,targetText:'原文'})
      const validate=(text,id=targetItemId)=>validateStudioOutput(rewrite,fields,JSON.stringify({targetItemId:id,text}))
      assert.deepEqual(validate('突出杯盖'),['突出杯盖'])
      assert.throws(()=>validate('突出杯盖','wrong'),/INVALID_OUTPUT/)
      assert.throws(()=>validate('原 文！'),/INVALID_OUTPUT/)
      assert.throws(()=>validate('过'.repeat(max+1)),/INVALID_OUTPUT/)
      if(!multiline)assert.throws(()=>validate('标题\n其他'),/INVALID_OUTPUT/)
    }
  })
}

test('detail: reject missing, reordered or repeated screens',()=>{
  const [input,{screens}]=samples['detail-page']
  const validate=s=>visualDomain['detail-page:plan'].validate({screens:s,aiPlan},input)
  for (const invalid of [[],screens.slice(1),screens.toReversed(),[screens[0],{...screens[0],index:2}]]) {
    assert.throws(()=>validate(invalid),/INVALID_OUTPUT/)
  }
  assert.throws(()=>visualFields('detail-page',13),/INVALID_OUTPUT/)
})

test('eight visual skills match pins; page submits only through the shared entry',()=>{
  assert.equal(Object.keys(visualDomain).length,8)
  for(const id of Object.keys(visualDomain)) {
    const {skillName,skillVersion}=action(id)
    const skill=readFileSync(new URL(`../../../studio-skills/${skillName}/SKILL.md`,import.meta.url),'utf8').replaceAll('\r\n','\n')
    assert.ok(skill.startsWith(`---\nname: ${skillName}\n`))
    assert.ok(skill.includes(`\nversion: ${skillVersion}\n---\n`))
  }
  const read=(relative)=>readFileSync(new URL(`../../../plugins/workbench-brand/src/client/studios/restored/${relative}`,import.meta.url),'utf8')
  const ui=read('visual-studios.tsx')
  const execution=read('visual/hooks/use-visual-execution.ts')
  const adoption=read('visual/adoption.ts')
  assert.doesNotMatch(ui,/adapter\.submit|presetId|rewriteInstruction|readOutcomeAttachments|outputHint|labeledValue/)
  assert.equal((ui.match(/await submitStudioAction\(/g) || []).length,0,'entry delegates execution to the shared hook')
  assert.equal(execution.match(/await submitStudioAction\(/g)?.length,2,'generate and rewrite await the shared action in one execution hook')
  assert.doesNotMatch(execution,/adapter\.submit|presetId|rewriteInstruction|readOutcomeAttachments|outputHint|labeledValue/)
  assert.match(adoption,/result\.formFingerprint !== JSON\.stringify\(draft\.data\)/)
})
