import assert from 'node:assert/strict'
import test from 'node:test'
import {STUDIO_ACTIONS, STUDIO_PAGES, CAPABILITY_ROUTES, resolveStudioAction, studioPage, studioAction} from '../../../shared/studio-actions.ts'

test('preserve 17 studio keys and distinguish each atomic mode',()=>{
  const pages=Object.keys(STUDIO_PAGES)
  assert.equal(pages.length,17)
  assert.equal(studioPage('posters').label,'模板海报')
  assert.equal(studioPage('position').label,'产品定位')
  const names=new Set()
  for(const page of pages){
    const rows=STUDIO_ACTIONS.filter(a=>a.pageId===page)
    assert.ok(rows.some(a=>a.kind==='skill-ai'))
    for(const a of rows){
      assert.equal(studioAction(a.actionId),a)
      if(a.kind!=='skill-ai'){
        assert.equal('skillName' in a,false)
        assert.throws(()=>resolveStudioAction(a.actionId,[]),/ACTION_BLOCKED|ACTION_NOT_AI/)
        continue
      }
      assert.match(a.skillName,/^no996-studio-[a-z0-9]+(-[a-z0-9]+)*$/)
      assert.ok(!names.has(a.skillName))
      names.add(a.skillName)
      assert.ok(a.required.length && a.required.every(key=>a.inputs.includes(key)))
      assert.ok(a.references.length && a.adoption.slot && a.output && a.skillVersion)
      assert.ok(CAPABILITY_ROUTES[a.capability].requiredTools.includes('skill'))
      assert.throws(()=>resolveStudioAction(a.actionId,[]),/SKILL_NOT_REGISTERED/)
    }
  }
  const expected={
    persona:'generate rewrite build profile intro','product-hub':'generate knowledge insights extract',position:'generate rewrite',titles:'generate rewrite',
    'video-script':'generate rewrite','live-script':'generate rewrite',xiaohongshu:'generate rewrite angles outline',
    'wechat-article':'generate rewrite angles outline',moments:'generate rewrite day',copy:'generate review',
    voice:'rewrite split','digital-human':'rewrite',extension:'generate rewrite',
    'product-images':'plan rewrite',posters:'plan rewrite','poster-remake':'plan rewrite','detail-page':'plan rewrite',
  }
  const ids=Object.entries(expected).flatMap(([page,keys])=>keys.split(' ').map(k=>`${page}:${k}`))
  assert.deepEqual(STUDIO_ACTIONS.filter(a=>a.kind==='skill-ai').map(a=>a.actionId).sort(),ids.sort())
})

test('resolve only the pinned action; reject unknown, stale or incompatible manifests',()=>{
  const id='titles:generate'
  const pin={actionId:id,name:'no996-studio-viral-titles',version:'1.0.0',provider:'runtime',contentHash:'a'.repeat(64),
    capability:'writing',outputContract:'titles',requiredTools:['skill']}
  assert.equal(resolveStudioAction(id,[pin]).route.presetId,'no996-text')
  assert.throws(()=>resolveStudioAction('titles:bogus',[pin]),/ACTION_UNKNOWN/)
  assert.throws(()=>resolveStudioAction(id,[pin,pin]),/VERSION_MISMATCH/)
  for(const change of [{name:''},{version:'2.0.0'},{contentHash:'abc'},{provider:''},{capability:'image'},
    {actionId:'titles:rewrite'},{outputContract:'field'},{requiredTools:[]}]){
    assert.throws(()=>resolveStudioAction(id,[{...pin,...change}]),/SKILL_/)
  }
})
