import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ARTICLE_KINDS,
  EXPRESSION_OPTIONS,
  LENGTH_OPTIONS,
  TEMPLATES,
  THEMES,
  VOICE_OPTIONS,
  WECHAT_EXAMPLES,
  WECHAT_TIPS,
  WECHAT_TITLE_MAX,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/options.ts'
import {
  IMAGE_BLOCK,
  MAX_IMAGE_DATA_URL_LENGTH,
  buildWechatClipboardHtml,
  clipboardInline,
  escapeHtmlText,
  listImages,
  splitBlocks,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/article.ts'
import {
  buildWechatDraftText,
  createInitialWechatState,
  normalizeWechatState,
  wechatDraftSummary,
  wechatDraftTitle,
  wechatReferenceText,
} from '../../../plugins/workbench-brand/src/client/studios/restored/wechat/model.ts'

test('wechat static options keep article kinds, themes/templates and examples separate', () => {
  assert.equal(WECHAT_TITLE_MAX, 64)
  assert.deepEqual(ARTICLE_KINDS.map((item) => item.value), ['product', 'tutorial', 'opinion'])
  assert.deepEqual(ARTICLE_KINDS.map((item) => item.expressionStyle), ['seeding', 'dry_goods', 'review'])
  assert.ok(ARTICLE_KINDS.every((item) => EXPRESSION_OPTIONS.some((option) => option.value === item.expressionStyle)))
  assert.deepEqual(TEMPLATES.map((item) => item.value), ['clean', 'editorial', 'warm'])
  assert.deepEqual(THEMES.map((item) => item.key), ['green', 'default', 'red', 'purple', 'dark'])
  assert.equal(LENGTH_OPTIONS.length, 3)
  assert.equal(VOICE_OPTIONS.length, 3)
  assert.equal(WECHAT_TIPS.length, 2)
  assert.equal(WECHAT_EXAMPLES.length, 3)
  assert.match(WECHAT_EXAMPLES[0], /^给第一次接触这款产品的顾客写一篇介绍/)
  assert.ok(MAX_IMAGE_DATA_URL_LENGTH > 0)
})

test('article blocks split normalized paragraphs and detect standalone images', () => {
  assert.deepEqual(splitBlocks('第一段\r\n\r\n  ## 小标题 \r\n\r\n\r\n![](data:image/png;base64,AAA)'), [
    '第一段',
    '## 小标题',
    '![](data:image/png;base64,AAA)',
  ])
  const content = [
    '开头 ![内联图](a.png) 不算独立块',
    '',
    '![封面](data:image/png;base64,AAA)',
    '',
    '中间文字',
    '',
    '![配图](data:image/png;base64,BBB)',
  ].join('\n')
  assert.deepEqual(listImages(content), [
    { blockIndex: 1, alt: '封面', url: 'data:image/png;base64,AAA' },
    { blockIndex: 3, alt: '配图', url: 'data:image/png;base64,BBB' },
  ])
  assert.match('![](x)', IMAGE_BLOCK)
  assert.deepEqual(listImages('没有图片'), [])
})

test('clipboard HTML renders headings, inline emphasis, quotes, lists, hr and images with inline styles only', () => {
  assert.equal(escapeHtmlText('a & <b> "c"'), 'a &amp; &lt;b&gt; &quot;c&quot;')
  assert.equal(clipboardInline('**重点**<x>'), '<strong>重点</strong>&lt;x&gt;')
  const markdown = [
    '## 二级标题',
    '',
    '# 一级标题',
    '',
    '#### 四级标题',
    '',
    '正文 **加粗** 与 `代码`',
    '',
    '> 引用一句',
    '',
    '- 列表项',
    '',
    '1. 有序项',
    '',
    '---',
    '',
    '![产品图](data:image/png;base64,AAA)',
  ].join('\n')
  const html = buildWechatClipboardHtml('文章标题', markdown)
  assert.match(html, /^<section style="font-family:/)
  assert.ok(html.includes('文章标题'))
  assert.ok(html.includes('font-size:18px'))
  assert.ok(html.includes('font-size:20px'))
  assert.ok(html.includes('font-size:16px'))
  assert.ok(html.includes('<strong>加粗</strong>'))
  assert.ok(html.includes('color:#37474f;">· 列表项</p>'))
  assert.ok(html.includes('>· 有序项</p>'))
  assert.ok(html.includes('<img src="data:image/png;base64,AAA" alt="产品图"'))
  assert.ok(html.includes('border-top:1px solid #dfe8e9'))
  assert.ok(html.includes('background:#f4f8f8'))
  assert.equal(html.includes('class='), false)
  assert.equal(html.includes('<script'), false)
  const escaped = buildWechatClipboardHtml('<标题>', '<script>alert(1)</script> **a&b**')
  assert.equal(escaped.includes('<script>'), false)
  assert.ok(escaped.includes('&lt;标题&gt;'))
  assert.ok(escaped.includes('<strong>a&amp;b</strong>'))
  assert.equal(buildWechatClipboardHtml('', '').includes('font-size:22px'), false)
})

test('wechat draft normalization caps fields and preserves theme/template/refs', () => {
  const context = {
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v2' }],
    personas: [{ id: 'a1', label: '茶店老板' }],
    materials: [{ id: 'm1', label: '资料' }],
    prefill: { topic: '初始主题', productRefId: 'p1' },
  }
  const initial = createInitialWechatState(context)
  assert.equal(initial.topic, '初始主题')
  assert.equal(initial.productRefId, 'p1')
  assert.equal(initial.themeKey, 'green')
  assert.equal(initial.articleTemplate, 'clean')
  assert.equal(initial.mode, 'article')

  const normalized = normalizeWechatState({
    title: '标'.repeat(80),
    topic: '话'.repeat(1200),
    content: '正文',
    themeKey: 'purple',
    articleTemplate: 'warm',
    productRefId: 'p1',
    personaRefId: 'missing',
    materialRefIds: ['m1', 'm1', 'bad'],
    expressionStyle: 'review',
    length: 'long',
    voiceTone: 'humorous',
    hardCheck: false,
  }, context)
  assert.equal(normalized.title.length, 64)
  assert.equal(normalized.topic.length, 1000)
  assert.equal(normalized.themeKey, 'purple')
  assert.equal(normalized.articleTemplate, 'warm')
  assert.equal(normalized.productRefId, 'p1')
  assert.equal(normalized.personaRefId, '')
  assert.deepEqual(normalized.materialRefIds, ['m1'])
  assert.equal(normalized.expressionStyle, 'review')
  assert.equal(normalized.hardCheck, false)
  assert.equal(normalizeWechatState({ themeKey: 'invalid', articleTemplate: 'invalid' }, context).themeKey, 'green')
  assert.equal(wechatDraftTitle(normalized), normalized.title.trim())
  assert.equal(wechatDraftSummary(normalized), '长文章 · 2 字')
  assert.equal(wechatReferenceText({ ...normalized, title: ' 标题 ', content: ' 正文 ' }), '标题\n\n正文')
  const text = buildWechatDraftText({ ...normalized, title: '标题', topic: '话题', content: '正文' }, context)
  assert.match(text, /^【公众号工坊 · 草稿】/)
  assert.match(text, /主题：话题/)
  assert.match(text, /排版：公众号排版；设备：PC；主题色：优雅紫；模板：亲切明快/)
  assert.match(text, /标题：标题\n正文：\n正文$/)
})
