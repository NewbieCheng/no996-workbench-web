import assert from 'node:assert/strict'
import test from 'node:test'
import {
  SUGGESTION_STARTERS,
  XHS_ARTICLE_TITLE_MAX,
  XHS_STRUCTURE_OPTIONS,
  XHS_TAG_LENGTH_MAX,
  XHS_TAG_MAX,
  XHS_TITLE_MAX,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/options.ts'
import {
  buildXhsPages,
  normalizeXhsExtendedState,
  xhsExtSummary,
  xhsImagePrompt,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/pages.ts'
import {
  buildXhsExecutionInput,
  xhsBinding,
} from '../../../plugins/workbench-brand/src/client/studios/restored/xiaohongshu/execution.ts'

const VERIFIED_ATTACHMENT = `sha256:${'a'.repeat(64)}`

const CONTEXT = {
  spaceId: 'sp-xhs',
  projectId: 'proj-1',
  products: [{ id: 'p1', label: '春茶礼盒', version: 'v2' }],
  personas: [{ id: 'a1', label: '茶店老板', version: 'v3' }],
  materials: [{ id: 'm1', label: '茶叶资料' }],
  prefill: { topic: '雨天通勤如何收纳湿雨衣', productRefId: 'p1' },
}

test('xiaohongshu platform limits and structure options stay stable', () => {
  assert.equal(XHS_TAG_MAX, 10)
  assert.equal(XHS_TAG_LENGTH_MAX, 16)
  assert.equal(XHS_TITLE_MAX, 40)
  assert.equal(XHS_ARTICLE_TITLE_MAX, 64)
  assert.deepEqual(XHS_STRUCTURE_OPTIONS.map((item) => item.value), [
    '', '问题痛点型', '清单干货型', '经验复盘型', '对比避坑型', '案例拆解型',
  ])
  assert.deepEqual(XHS_STRUCTURE_OPTIONS.map((item) => item.expressionStyle), [
    null, 'seeding', 'dry_goods', 'story', 'review', 'review',
  ])
  assert.equal(SUGGESTION_STARTERS.length, 4)
})

test('page captions derive from title/paragraphs/sentences and clamp page count 1..9', () => {
  const one = buildXhsPages('   ', '   ', 0)
  assert.equal(one.length, 1)
  assert.equal(one[0].role, 'cover')
  assert.equal(one[0].caption, '小红书笔记')
  assert.equal(one[0].status, 'idle')
  assert.equal(one[0].attachmentId, '')

  const many = buildXhsPages('标题', '正文', 99)
  assert.equal(many.length, 9)
  assert.deepEqual(many.map((page) => page.role), ['cover', ...Array(8).fill('inner')])
  assert.equal(buildXhsPages('标题', '正文', Number.NaN).length, 4)

  const content = [
    '第一段先讲雨天到公司的狼狈。',
    '',
    '## 第二步：先沥水再收纳',
    '',
    '把雨衣折好放进防水袋，回家再晾干。',
  ].join('\n')
  const pages = buildXhsPages('雨衣三步收纳', content, 4)
  assert.equal(pages.length, 4)
  assert.equal(pages[0].role, 'cover')
  assert.equal(pages[0].caption, '雨衣三步收纳')
  assert.equal(pages[1].role, 'inner')
  assert.ok(pages.slice(1).every((page) => page.caption.length > 0 && page.caption.length <= 160))
  assert.match(pages[1].caption, /第一段先讲雨天到公司的狼狈/)
})

test('image prompt includes page role/index/topic/caption and optional product context', () => {
  const page = buildXhsPages('雨衣收纳', '把雨衣放进防水袋。', 2)[1]
  const prompt = xhsImagePrompt(page, 1, 2, '  雨天通勤  ', '雨衣收纳', '春茶礼盒（v2）')
  assert.match(prompt, /^小红书笔记第 2\/2 页，内页图，竖版 3:4 构图。/)
  assert.ok(prompt.includes('主题：雨天通勤。'))
  assert.ok(prompt.includes('本页要表达：'))
  assert.ok(prompt.includes('产品信息（仅作画面参考，不得虚构产品外观细节）：春茶礼盒（v2）。'))
  assert.ok(prompt.includes('不要虚构实拍证据'))
  const cover = buildXhsPages('封面标题', '正文', 2)[0]
  const noProduct = xhsImagePrompt(cover, 0, 2, '', '封面标题', '')
  assert.match(noProduct, /第 1\/2 页，封面图/)
  assert.ok(noProduct.includes('主题：封面标题。'))
  assert.equal(noProduct.includes('产品信息'), false)
})

test('extended-state normalization keeps old drafts as image_text图文 with capped pages/library', () => {
  const old = normalizeXhsExtendedState({
    workMode: 'wizard',
    mode: 'article',
    title: '标'.repeat(50),
    topic: '话题',
    content: '正文内容',
    structure: '清单干货型',
    tags: ['#标签一', '标签一', '#标签二', 'x'.repeat(30)],
    pages: Array.from({ length: 12 }, (_, index) => ({
      caption: `页${index}`,
      role: index === 0 ? 'cover' : 'inner',
      status: index === 2 ? 'running' : index === 3 ? 'done' : index === 4 ? 'failed' : 'idle',
      attachmentId: index === 3 ? VERIFIED_ATTACHMENT : '',
      sessionId: index === 3 ? 'sess-3' : '',
      mediaType: index === 3 ? 'image/png' : '',
      bytes: '10',
      width: index === 3 ? 900 : 0,
      height: index === 3 ? 1200 : 0,
    })),
    breakdownBlocks: ['块1', '块2', '块3', '块4', '块5', '块6'],
    suggestions: ['建议1', '建议2', '建议3', '建议4'],
    referenceLibrary: Array.from({ length: 22 }, (_, index) => ({
      text: index === 0 ? '参考正文' : `参考${index}`,
      title: index === 0 ? undefined : `标题${index}`,
      savedAt: 'bad',
    })),
    outlineBlocks: ['不应显示'],
    angleCandidates: ['候选'],
    productRefId: 'p1',
    materialRefIds: ['m1'],
  }, CONTEXT)
  assert.equal(old.mode, 'image_text')
  assert.equal(old.title.length, 40)
  assert.equal(old.structure, '清单干货型')
  assert.equal(old.pages.length, 9)
  assert.equal(old.pages[0].role, 'cover')
  assert.equal(old.pages[1].role, 'inner')
  assert.deepEqual(old.pages.map((page) => page.status), [
    'idle', 'idle', 'idle', 'done', 'failed', 'idle', 'idle', 'idle', 'idle',
  ])
  assert.equal(old.pages[3].bytes, 10)
  assert.equal(old.pages[3].attachmentId, VERIFIED_ATTACHMENT)
  assert.deepEqual(old.breakdownBlocks, ['块1', '块2', '块3', '块4', '块5'])
  assert.deepEqual(old.suggestions, ['建议1', '建议2', '建议3'])
  assert.equal(old.referenceLibrary.length, 20)
  assert.equal(old.referenceLibrary[0].id, 'ref-1')
  assert.equal(old.referenceLibrary[0].title, '参考正文')
  assert.equal(old.referenceLibrary[1].title, '标题1')
  assert.deepEqual(old.tags, ['标签一', '标签二', 'x'.repeat(16)])
  assert.equal(old.productRefId, 'p1')
  assert.deepEqual(old.materialRefIds, ['m1'])
  assert.equal(xhsExtSummary(old), `图文笔记 · 9 页图片（1/9 页已核验） · ${old.content.trim().length} 字`)
  const invalidStructure = normalizeXhsExtendedState({ structure: '未知结构', pages: 'bad' }, CONTEXT)
  assert.equal(invalidStructure.structure, '')
  assert.deepEqual(invalidStructure.pages, [])
})

test('execution input builder keeps action ids, rewrite/outline/image targets and platform fields', () => {
  const state = normalizeXhsExtendedState({
    topic: '雨天通勤如何收纳湿雨衣',
    title: '雨衣三步收纳',
    content: '先沥水，再收纳。',
    referenceText: '参考笔记全文',
    breakdownBlocks: ['拆解一'],
    structure: '清单干货型',
    expressionStyle: 'seeding',
    length: 'long',
    voiceTone: 'humorous',
    autoTags: true,
    hardCheck: true,
    imageCount: 4,
    productRefId: 'p1',
    productText: '补充产品描述',
    personaRefId: 'a1',
    personaText: '补充人设描述',
    materialRefIds: ['m1'],
    materialText: '写前素材',
    tags: ['雨天', '收纳'],
  }, CONTEXT)
  const product = CONTEXT.products[0]
  const persona = CONTEXT.personas[0]
  const materials = CONTEXT.materials
  const baseOptions = {
    state,
    selectedProduct: product,
    selectedPersona: persona,
    selectedMaterials: materials,
    context: CONTEXT,
  }
  const generate = buildXhsExecutionInput({ ...baseOptions, task: 'generate' })
  assert.equal(generate.pageId, 'xiaohongshu')
  assert.equal(generate.actionId, 'xiaohongshu:generate')
  assert.equal(generate.methodId, 'xiaohongshu')
  assert.equal(generate.mode, 'generate')
  assert.equal(generate.projectId, 'proj-1')
  assert.equal(generate.spaceId, 'sp-xhs')
  assert.equal(generate.platform, '小红书')
  assert.equal(generate.form.platform, '小红书')
  assert.equal(generate.form.productText, '春茶礼盒（v2）；补充产品描述')
  assert.equal(generate.form.personaText, '茶店老板（v3）；补充人设描述')
  assert.deepEqual(generate.materials, materials)
  assert.equal(generate.params.contentMode, 'image_text')
  assert.equal(generate.params.expressionStyle, 'dry_goods')
  assert.ok(String(generate.params.creativeRequirements).includes('笔记结构：清单干货型'))
  assert.equal(generate.params.tags, '雨天,收纳')
  assert.equal(generate.params.autoTags, 'true')
  assert.equal(generate.params.hardCheck, 'true')
  assert.equal(generate.params.title, undefined)
  assert.equal(generate.targetItemId, undefined)

  const rewrite = buildXhsExecutionInput({ ...baseOptions, task: 'rewrite', targetText: '先沥水，再收纳。' })
  assert.equal(rewrite.actionId, 'xiaohongshu:rewrite')
  assert.equal(rewrite.mode, 'rewrite')
  assert.equal(rewrite.targetItemId, 'content')
  assert.equal(rewrite.targetText, '先沥水，再收纳。')
  assert.equal(rewrite.params.title, '雨衣三步收纳')
  assert.equal(rewrite.params.contentMode, 'image_text')

  const outline = buildXhsExecutionInput({ ...baseOptions, task: 'outline' })
  assert.equal(outline.actionId, 'xiaohongshu:outline')
  assert.equal(outline.params.title, '雨衣三步收纳')
  assert.equal(outline.params.imageCount, '4')
  assert.equal(outline.params.content, '参考笔记全文')
  assert.equal(outline.form.topic, '雨天通勤如何收纳湿雨衣')

  const image = buildXhsExecutionInput({
    ...baseOptions,
    task: 'image',
    imagePage: { index: 1, page: { ...buildXhsPages('标题', '正文', 3)[1] }, totalPages: 3 },
  })
  assert.equal(image.actionId, 'xiaohongshu:image')
  assert.equal(image.mode, 'generate')
  assert.equal(image.params.pageIndex, '1')
  assert.equal(image.params.pageRole, 'inner')
  assert.equal(image.params.structure, '清单干货型')
  assert.match(String(image.params.imagePrompt), /第 2\/3 页，内页图/)
  assert.equal(image.params.imageCount, undefined)

  const noRefs = buildXhsExecutionInput({
    state: normalizeXhsExtendedState({ topic: '主题' }, undefined),
    selectedProduct: null,
    selectedPersona: null,
    selectedMaterials: [],
    task: 'generate',
  })
  assert.equal('materials' in noRefs, false)
  assert.equal(noRefs.form.productText, '')
  assert.equal(noRefs.params.expressionStyle, 'seeding')
  assert.ok(String(noRefs.params.creativeRequirements).includes('自动匹配'))
  assert.equal(xhsBinding('generate').ready, true)
  assert.match(xhsBinding('generate').label, /xiaohongshu-generate/)
  assert.match(xhsBinding('image').label, /xiaohongshu-image/)
})
