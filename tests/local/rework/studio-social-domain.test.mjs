import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { socialDomain } from '../../../shared/studio-domains/social.ts'

const topic = '雨天通勤如何收纳湿雨衣'
const article = { title: '雨衣怎么收', content: '先沥水，再收进防水袋。\n回家后及时晾干。' }
const note = { ...article, summary: '沥水、收纳和晾干', tags: ['雨天', '通勤'] }

const pageActions = {
  'xiaohongshu': ['generate', 'rewrite', 'angles', 'outline', 'image'],
  'wechat-article': ['generate', 'rewrite'],
}

for (const [page, actions] of Object.entries(pageActions)) {
  const domain = action => socialDomain[`${page}:${action}`]

  test(`${page} exposes its scoped skills without page-owned prompts or presets`, () => {
    // The xiaohongshu entry composes split domain modules; the execution
    // assertions point at the real owners (entry + binding/input + runs).
    const ownerFiles = page === 'xiaohongshu'
      ? ['xiaohongshu.tsx', 'xiaohongshu/execution.ts', 'xiaohongshu/useXhsTextRuns.ts']
      : ['wechat-article.tsx']
    const sources = ownerFiles.map((file) => readFileSync(
      new URL(`../../../plugins/workbench-brand/src/client/studios/restored/${file}`, import.meta.url),
      'utf8',
    ))
    for (const code of sources) {
      assert.doesNotMatch(code,/adapter\.submit|params\.instruction|outputHint|presetId:|parseGeneratedCandidates/)
    }
    const source = sources.join('\n')
    assert.match(source,/submitStudioAction\(adapter, input/)
    assert.match(source, page === 'wechat-article'
      ? /wechatDocumentSnapshot\(base\) !== snapshotJson/
      : /createXhsCandidate\([\s\S]*state: base/)
    assert.match(source,/studioBinding\(/)
    for (const action of actions) {
      const { inputs, required } = domain(action)
      assert.ok(required.every(key => inputs.includes(key)))
      assert.ok(!inputs.includes('instruction'))
      assert.equal(inputs.includes('targetItemId'), action === 'rewrite')
      const name = `no996-studio-${page}-${action}`
      const skill = readFileSync(new URL(`../../../studio-skills/${name}/SKILL.md`,import.meta.url),'utf8').replaceAll('\r\n','\n')
      assert.ok(skill.startsWith(`---\nname: ${name}\ndescription: `))
      assert.match(skill,/\nversion: 1\.0\.0\n---\n/)
    }
    if (page === 'wechat-article') {
      assert.equal(domain('angles'), undefined)
      assert.equal(domain('outline'), undefined)
    }
  })

  test(`${page} rejects wrong or unchanged targets and non-text delivery`, () => {
    const { validate } = domain('rewrite')
    const input = { targetText: '取下！', targetItemId: 'content' }
    assert.deepEqual(validate({ content: article.content },input),[article.content])
    assert.throws(() => validate({ content: article.content },{...input,targetItemId:'title'}))
    for (const data of [article,{content:' 取下。'},{content:'图片已生成'},{content:'![图片](https://example.test)'},{content:' '},{error:'缺少正文'}]) {
      assert.throws(() => validate(data,input),/INVALID_OUTPUT/)
    }
  })

  if (page === 'xiaohongshu') {
    test('xiaohongshu keeps three distinct angles and three to five text blocks separate', () => {
      const angles = ['下雨前如何准备','上车时如何沥水','到家后如何晾晒']
      const blocks = [...angles,'清洁步骤','晾晒位置']
      assert.deepEqual(domain('angles').validate({angles},{topic}),angles)
      assert.deepEqual(domain('outline').validate({blocks},{topic}),blocks)
      for (const data of [{blocks},{angles:angles.slice(1)},{angles:[...angles,'多一条']},{angles:['A','Ａ！','B']}]) {
        assert.throws(() => domain('angles').validate(data,{topic}),/INVALID_OUTPUT/)
      }
      for (const data of [{angles},{blocks:angles.slice(1)},{blocks:[...angles,'已上传图片']},{blocks:[...blocks,'多一张']},{blocks:[...angles,'另\n一张']}]) {
        assert.throws(() => domain('outline').validate(data,{topic}),/INVALID_OUTPUT/)
      }
    })

    test('xiaohongshu:image echoes the page caption unchanged and rejects anything else', () => {
      const { validate } = domain('image')
      const input = { topic, pageIndex: '0', caption: '封面：雨衣沥水三步' }
      assert.deepEqual(validate({ caption: input.caption }, input), [input.caption])
      for (const data of [{ caption: '改过的图注' }, { caption: input.caption, url: 'x' }, {}, { caption: '图片已生成' }]) {
        assert.throws(() => validate(data, input), /INVALID_OUTPUT/)
      }
    })
  }
}

test('generation validates page-specific fields, title limits, and automatic tag selection', () => {
  const xhs = socialDomain['xiaohongshu:generate'].validate
  const wechat = socialDomain['wechat-article:generate'].validate
  assert.deepEqual(xhs(note,{topic,autoTags:'true'}),[note.title,note.content,note.summary,...note.tags])
  assert.deepEqual(wechat(article,{topic}),[article.title,article.content])
  assert.throws(() => wechat(note,{topic}))
  assert.throws(() => xhs(article,{topic}))
  assert.throws(() => xhs(note,{topic,autoTags:'false'}))
  assert.throws(() => xhs({...note,tags:[]},{topic,autoTags:'true'}))
  assert.throws(() => xhs({...note,tags:['#话题']},{topic}))
  assert.throws(() => xhs({...note,title:'题'.repeat(41)},{topic}))
  assert.throws(() => wechat({...article,title:'题'.repeat(65)},{topic}))
  assert.throws(() => wechat({...article,content:''},{topic}))
})
