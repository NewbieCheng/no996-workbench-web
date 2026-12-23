/**
 * Dedicated G2 contract for the editorial outline/config/model split.
 *
 * Covers shared outline pure rules, per-page static options and pure models,
 * SSR markup for both outline variants, controlled callback semantics,
 * source wiring, page SSR and a loopback browser pass over both real pages.
 * No model, DSH process or external network is involved.
 */
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test, { after, before } from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const RESTORED_DIR = 'plugins/workbench-brand/src/client/studios/restored'
const SHARED_DIR = `${RESTORED_DIR}/shared/editorial`

async function loadRepoModule(relative) {
  const result = await build({
    entryPoints: [resolve(repoRoot, relative)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    logLevel: 'silent',
  })
  const module = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, module, module.exports)
  return module.exports
}

const rules = await loadRepoModule(`${SHARED_DIR}/outline.ts`)
const outlinePanel = await loadRepoModule(`${SHARED_DIR}/outline.tsx`)
const wechatOptions = await loadRepoModule(`${RESTORED_DIR}/wechat/options.ts`)
const wechatModel = await loadRepoModule(`${RESTORED_DIR}/wechat/model.ts`)
const wechatRender = await loadRepoModule(`${RESTORED_DIR}/wechat/render.tsx`)
const xhsOptions = await loadRepoModule(`${RESTORED_DIR}/xiaohongshu/options.ts`)
const xhsModel = await loadRepoModule(`${RESTORED_DIR}/xiaohongshu/model.ts`)
const xhsRender = await loadRepoModule(`${RESTORED_DIR}/xiaohongshu/render.tsx`)

const VARIANTS = [
  {
    variant: 'wechat',
    pageId: 'wechat-article',
    file: 'wechat-article.tsx',
    classes: {
      panel: 'wx-subpanel',
      list: 'wx-candidateList',
      item: 'wx-candidate',
      textarea: 'ssc-textarea',
      actions: 'wx-candidateActions',
      button: 'ssc-text-btn',
      stale: 'ssc-action-hint',
      hint: 'ssc-hint',
    },
    title: '配图文字大纲（仅文字，不生成图片）',
    hint: rules.OUTLINE_HINT,
  },
  {
    variant: 'xiaohongshu',
    pageId: 'xiaohongshu',
    file: 'xiaohongshu.tsx',
    classes: {
      panel: 'xhs-subpanel',
      list: 'xhs-subpanel__list',
      item: 'xhs-subpanel__item',
      textarea: 'xhs-textarea',
      actions: 'xhs-subpanel__meta',
      button: 'xhs-text-btn',
      stale: 'xhs-hint xhs-hint--warn',
      hint: 'xhs-hint',
    },
    title: '配图文字大纲（仅文字，不生成图片）',
    hint: rules.OUTLINE_HINT,
  },
]

const noopHandlers = {
  onEdit: () => {},
  onAdd: () => {},
  onRemove: () => {},
}

function renderOutline(variant, overrides = {}) {
  return renderToStaticMarkup(
    React.createElement(outlinePanel.OutlineBlocks, {
      variant,
      blocks: ['大纲甲', '大纲乙'],
      stale: false,
      ...noopHandlers,
      ...overrides,
    }),
  )
}

/* ------------------------- shared pure outline rules ------------------------- */

test('shared outline rules cap at 5/1000, keep stale rules, normalize blocks and preserve payloads', () => {
  assert.equal(rules.OUTLINE_BLOCK_LIMIT, 5)
  assert.equal(rules.OUTLINE_BLOCK_MAX_LENGTH, 1000)
  assert.equal(rules.OUTLINE_STALE_MESSAGE, '标题或正文已变化，当前配图文字大纲可能已过期，可重新生成替换。')
  assert.equal(rules.OUTLINE_HINT, '仅文字大纲，不生成图片：这里只保存可编辑的文字大纲，不生成、不上传图片；可直接修改，也可重新生成替换。')

  assert.equal(rules.hasOutlineBlocks([]), false)
  assert.equal(rules.hasOutlineBlocks(['甲']), true)

  assert.equal(rules.canAddOutlineBlock([]), true)
  assert.equal(rules.canAddOutlineBlock(['甲', '乙', '丙', '丁']), true)
  assert.equal(rules.canAddOutlineBlock(['甲', '乙', '丙', '丁', '戊']), false)
  assert.equal(rules.canAddOutlineBlock(['甲', '乙'], 2), false, 'optional limit is honored')

  assert.deepEqual(rules.appendOutlineBlock(['甲']), ['甲', ''])
  assert.equal(rules.appendOutlineBlock(['甲', '乙', '丙', '丁', '戊']), null, 'full list must skip the draft write')
  assert.equal(rules.appendOutlineBlock(['甲', '乙'], 2), null)

  const edited = rules.editOutlineBlockAt(['甲', '乙'], 1, '字'.repeat(1005))
  assert.equal(edited[0], '甲')
  assert.equal(edited[1], '字'.repeat(1000))
  assert.equal(rules.editOutlineBlockAt(['甲'], 5, 'x')[0], '甲')

  assert.deepEqual(rules.removeOutlineBlockAt(['甲', '乙', '丙'], 1), ['甲', '丙'])
  assert.deepEqual(rules.removeOutlineBlockAt(['甲'], 0), [])

  assert.deepEqual(
    rules.normalizeOutlineBlocks([
      ' 第一块 ',
      '',
      3,
      '第二块'.repeat(400),
      '第三块',
      '第四块',
      '第五块',
      '第六块',
    ]),
    ['第一块', '第二块'.repeat(400).slice(0, 1000), '第三块', '第四块', '第五块'],
  )
  assert.deepEqual(rules.normalizeOutlineBlocks('not-an-array'), [])
  assert.deepEqual(rules.normalizeOutlineBlocks([null, '  ', {}]), [])

  assert.equal(rules.isOutlineStale([], '旧指纹', '新指纹'), false, 'empty blocks never show stale')
  assert.equal(rules.isOutlineStale(['甲'], '同一指纹', '同一指纹'), false)
  assert.equal(rules.isOutlineStale(['甲'], '旧指纹', '新指纹'), true)

  assert.equal(rules.outlinePageText([' 第一块 ', '第二块'], 0), '')
  assert.equal(rules.outlinePageText([' 第一块 ', ' 第二块 '], 1), '第一块')
  assert.equal(rules.outlinePageText(['第一块'], 2), '')
})

/* --------------------------- per-page static config ------------------------- */

test('static editorial option tables keep their original values, order and copy', () => {
  const expressions = [
    { value: 'dry_goods', label: '干货清单', sub: '步骤清晰·高收藏', glyph: 'clipboard' },
    { value: 'seeding', label: '真诚种草', sub: '痛点直击·高转化', glyph: 'sparkles' },
    { value: 'story', label: '故事心路', sub: '反差起伏·高共鸣', glyph: 'book' },
    { value: 'review', label: '深度测评', sub: '多维对比·避坑指南', glyph: 'search' },
  ]
  for (const options of [wechatOptions, xhsOptions]) {
    assert.deepEqual(options.EXPRESSION_OPTIONS, expressions)
    assert.deepEqual(options.LENGTH_OPTIONS, [
      { value: 'short', label: '简短' },
      { value: 'standard', label: '标准' },
      { value: 'long', label: '长文' },
    ])
    assert.deepEqual(options.VOICE_OPTIONS, [
      { value: 'bestie', label: '闺蜜亲切' },
      { value: 'professional', label: '专业严谨' },
      { value: 'humorous', label: '幽默风趣' },
    ])
  }
  assert.equal(wechatOptions.WECHAT_TITLE_MAX, 64)
  assert.deepEqual(wechatOptions.THEMES, [
    { key: 'green', name: '清新绿', color: 'var(--dsw-alias-state-success-primary, var(--primary))' },
    { key: 'default', name: '商务蓝', color: 'var(--dsw-alias-state-info-primary, var(--primary))' },
    { key: 'red', name: '热情红', color: 'var(--dsw-alias-state-error-primary, var(--destructive))' },
    {
      key: 'purple',
      name: '优雅紫',
      color:
        'color-mix(in srgb, var(--dsw-alias-state-info-primary, var(--primary)) 55%, var(--dsw-alias-state-error-primary, var(--destructive)))',
    },
    { key: 'dark', name: '极客黑', color: 'var(--dsw-alias-label-primary, var(--foreground))' },
  ])
  assert.deepEqual(wechatOptions.TEMPLATES, [
    { value: 'clean', label: '简约商务' },
    { value: 'editorial', label: '人文排版' },
    { value: 'warm', label: '亲切明快' },
  ])
  assert.equal(xhsOptions.XHS_TAG_MAX, 10)
  assert.equal(xhsOptions.XHS_TAG_LENGTH_MAX, 16)
  assert.equal(xhsOptions.XHS_TITLE_MAX, 40)
  assert.equal(xhsOptions.XHS_ARTICLE_TITLE_MAX, 64)
})

/* ---------------------------- pure page models ------------------------------ */

const CONTEXT = {
  products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
  personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
  materials: [{ id: 'm1', label: '春茶产品资料', version: 'v3' }],
  prefill: {
    topic: '通勤保温杯',
    goal: '获客',
    productRefId: 'p1',
    personaRefId: 'a1',
    params: { themeKey: 'red', articleTemplate: 'editorial', extra: '保持简洁' },
  },
}

test('initial editorial states keep platform defaults, prefill refs and independent arrays', () => {
  const blankWechat = wechatModel.createInitialWechatState()
  assert.equal(blankWechat.workMode, 'advanced')
  assert.equal(blankWechat.mode, 'article')
  assert.equal(blankWechat.layoutView, 'wechat')
  assert.equal(blankWechat.device, 'pc')
  assert.equal(blankWechat.themeKey, 'green')
  assert.equal(blankWechat.articleTemplate, 'clean')
  assert.equal(blankWechat.expressionStyle, 'seeding')
  assert.equal(blankWechat.length, 'standard')
  assert.equal(blankWechat.imageCount, 3)
  assert.equal(blankWechat.voiceTone, 'bestie')
  assert.equal(blankWechat.autoTags, true)
  assert.equal(blankWechat.hardCheck, true)
  assert.equal(blankWechat.authorized, false)
  assert.deepEqual(blankWechat.materialRefIds, [])
  assert.deepEqual(blankWechat.angleCandidates, [])
  assert.deepEqual(blankWechat.outlineBlocks, [])
  assert.equal(blankWechat.outlineFingerprint, '')

  const blankXhs = xhsModel.createInitialXhsState()
  assert.equal(blankXhs.mode, 'image_text')
  assert.equal(blankXhs.imageCount, 4)
  assert.equal(blankXhs.summary, '')
  assert.deepEqual(blankXhs.tags, [])
  assert.equal(blankXhs.workMode, 'advanced')
  assert.deepEqual(blankXhs.outlineBlocks, [])
  assert.equal(blankXhs.outlineFingerprint, '')

  const prefilledWechat = wechatModel.createInitialWechatState(CONTEXT)
  assert.equal(prefilledWechat.topic, '通勤保温杯')
  assert.equal(prefilledWechat.goal, '获客')
  assert.equal(prefilledWechat.themeKey, 'red')
  assert.equal(prefilledWechat.articleTemplate, 'editorial')
  assert.equal(prefilledWechat.extraParams, '保持简洁')
  assert.equal(prefilledWechat.productRefId, 'p1')
  assert.equal(prefilledWechat.personaRefId, 'a1')

  const prefilledXhs = xhsModel.createInitialXhsState(CONTEXT)
  assert.equal(prefilledXhs.topic, '通勤保温杯')
  assert.equal(prefilledXhs.productRefId, 'p1')
  assert.equal(prefilledXhs.personaRefId, 'a1')

  const unknownRefs = xhsModel.createInitialXhsState({
    products: [{ id: 'p1', label: '春茶礼盒' }],
    prefill: { productRefId: 'missing' },
  })
  assert.equal(unknownRefs.productRefId, '')

  const first = wechatModel.createInitialWechatState()
  const second = wechatModel.createInitialWechatState()
  first.materialRefIds.push('m1')
  first.outlineBlocks.push('只改第一份')
  assert.deepEqual(second.materialRefIds, [])
  assert.deepEqual(second.outlineBlocks, [])
})

test('wechat normalization keeps limits, fallbacks, fingerprint truncation and outline handling', () => {
  const normalized = wechatModel.normalizeWechatState(
    {
      workMode: 'wizard',
      mode: 'image_text',
      layoutView: 'web',
      device: 'mobile',
      themeKey: 'purple',
      articleTemplate: 'warm',
      topic: '主'.repeat(1005),
      audience: '读'.repeat(205),
      goal: '目'.repeat(125),
      expressionStyle: 'story',
      length: 'long',
      imageCount: 99,
      voiceTone: 'humorous',
      creativeRequirements: '要'.repeat(3005),
      referenceText: '参'.repeat(12005),
      autoTags: false,
      hardCheck: false,
      authorized: true,
      extraParams: '补'.repeat(305),
      productRefId: 'p1',
      productText: '产'.repeat(205),
      personaRefId: 'a1',
      personaText: '人'.repeat(205),
      materialRefIds: ['m1', 'm1', 'unknown', 3],
      materialText: '材'.repeat(1005),
      title: '题'.repeat(70),
      content: '文'.repeat(50005),
      angleCandidates: [' 甲 ', '', 5, '乙'.repeat(805), '丙', '丁'],
      angleFingerprint: 'f'.repeat(40),
      outlineBlocks: [' 大纲一 ', '', 7, '大纲二'.repeat(400), '大纲三', '大纲四', '大纲五', '大纲六'],
      outlineFingerprint: 'e'.repeat(40),
    },
    CONTEXT,
  )
  assert.equal(normalized.workMode, 'wizard')
  assert.equal(normalized.mode, 'image_text')
  assert.equal(normalized.layoutView, 'web')
  assert.equal(normalized.device, 'mobile')
  assert.equal(normalized.themeKey, 'purple')
  assert.equal(normalized.articleTemplate, 'warm')
  assert.equal(normalized.expressionStyle, 'story')
  assert.equal(normalized.length, 'long')
  assert.equal(normalized.voiceTone, 'humorous')
  assert.equal(normalized.imageCount, 9)
  assert.equal(normalized.topic.length, 1000)
  assert.equal(normalized.audience.length, 200)
  assert.equal(normalized.goal.length, 120)
  assert.equal(normalized.creativeRequirements.length, 3000)
  assert.equal(normalized.referenceText.length, 12000)
  assert.equal(normalized.extraParams.length, 300)
  assert.equal(normalized.title.length, 64)
  assert.equal(normalized.content.length, 50000)
  assert.equal(normalized.productRefId, 'p1')
  assert.equal(normalized.personaRefId, 'a1')
  assert.equal(normalized.productText.length, 200)
  assert.equal(normalized.personaText.length, 200)
  assert.equal(normalized.materialText.length, 1000)
  assert.deepEqual(normalized.materialRefIds, ['m1'])
  assert.equal(normalized.autoTags, false)
  assert.equal(normalized.hardCheck, false)
  assert.equal(normalized.authorized, true)
  assert.deepEqual(normalized.angleCandidates, ['甲', '乙'.repeat(800), '丙'])
  assert.equal(normalized.angleFingerprint, 'f'.repeat(32))
  assert.deepEqual(normalized.outlineBlocks, ['大纲一', '大纲二'.repeat(400).slice(0, 1000), '大纲三', '大纲四', '大纲五'])
  assert.equal(normalized.outlineFingerprint, 'e'.repeat(32))

  const fallback = wechatModel.normalizeWechatState({
    workMode: 'unknown',
    mode: 'unknown',
    layoutView: 'unknown',
    device: 'unknown',
    themeKey: 'unknown',
    articleTemplate: 'unknown',
    expressionStyle: 'unknown',
    length: 'unknown',
    voiceTone: 'unknown',
    imageCount: 'not-a-number',
  })
  assert.equal(fallback.workMode, 'advanced')
  assert.equal(fallback.mode, 'article')
  assert.equal(fallback.layoutView, 'wechat')
  assert.equal(fallback.device, 'pc')
  assert.equal(fallback.themeKey, 'green')
  assert.equal(fallback.articleTemplate, 'clean')
  assert.equal(fallback.expressionStyle, 'seeding')
  assert.equal(fallback.length, 'standard')
  assert.equal(fallback.voiceTone, 'bestie')
  assert.equal(fallback.imageCount, 3)
  assert.equal(wechatModel.normalizeWechatState({ imageCount: 0.2 }).imageCount, 1)
  assert.equal(wechatModel.normalizeWechatState(null).mode, 'article')
})

test('xiaohongshu normalization keeps tag cleanup/dedupe/caps and mode-dependent title limits', () => {
  const tags = [
    ' #春茶 ',
    '春茶',
    '#春 茶',
    '甲'.repeat(20),
    12,
    '乙',
    '丙',
    '丁',
    '戊',
    '己',
    '庚',
    '辛',
    '壬',
    '癸',
  ]
  const article = xhsModel.normalizeXhsState(
    {
      workMode: 'wizard',
      mode: 'article',
      imageCount: 10,
      title: '标'.repeat(70),
      summary: '摘'.repeat(405),
      tags,
      materialRefIds: ['m1', 'm1', 'unknown', 3],
      productRefId: 'p1',
      personaRefId: 'a1',
      angleCandidates: [' 角 ', '', 'x'.repeat(805), 'y', 'z'],
      outlineBlocks: [' 一 ', '', 3, '二'.repeat(400), '三', '四', '五', '六'],
      outlineFingerprint: 'e'.repeat(40),
    },
    CONTEXT,
  )
  assert.equal(article.mode, 'article')
  assert.equal(article.workMode, 'wizard')
  assert.equal(article.imageCount, 9)
  assert.equal(article.title.length, 64)
  assert.equal(article.summary.length, 400)
  assert.deepEqual(article.materialRefIds, ['m1'])
  assert.equal(article.productRefId, 'p1')
  assert.equal(article.personaRefId, 'a1')
  assert.deepEqual(article.tags, ['春茶', '甲'.repeat(16), '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬'])
  assert.deepEqual(article.angleCandidates, ['角', 'x'.repeat(800), 'y'])
  assert.deepEqual(article.outlineBlocks, ['一', '二'.repeat(400), '三', '四', '五'])
  assert.equal(article.outlineFingerprint, 'e'.repeat(32))

  const note = xhsModel.normalizeXhsState({ mode: 'image_text', title: '标'.repeat(70) })
  assert.equal(note.title.length, 40)
  const fallback = xhsModel.normalizeXhsState({ mode: 'unknown', title: '题' })
  assert.equal(fallback.mode, 'image_text')
  assert.equal(fallback.imageCount, 4)
  assert.equal(fallback.expressionStyle, 'seeding')
  assert.equal(xhsModel.normalizeXhsState({ imageCount: 0.2 }).imageCount, 1)
})

test('fingerprints stay stable, trim upstream text and keep platform-specific fields', () => {
  assert.equal(wechatModel.stableFingerprint({ a: 1 }), '8b9e4511')
  assert.equal(wechatModel.stableFingerprint({ topic: '春茶' }), '9e775f91')
  assert.equal(xhsModel.stableFingerprint({ a: 1 }), '8b9e4511')

  const spaced = wechatModel.normalizeWechatState({ topic: ' 春茶 ', title: ' 标题 ', content: ' 正文 ' })
  const tight = wechatModel.normalizeWechatState({ topic: '春茶', title: '标题', content: '正文' })
  assert.equal(wechatModel.wechatAngleFingerprint(spaced), wechatModel.wechatAngleFingerprint(tight))
  assert.equal(wechatModel.wechatOutlineFingerprint(spaced), wechatModel.wechatOutlineFingerprint(tight))
  assert.match(wechatModel.wechatOutlineFingerprint(tight), /^[0-9a-f]+$/)

  const templateChanged = { ...tight, articleTemplate: 'warm' }
  assert.notEqual(wechatModel.wechatAngleFingerprint(tight), wechatModel.wechatAngleFingerprint(templateChanged))
  assert.notEqual(wechatModel.wechatOutlineFingerprint(tight), wechatModel.wechatOutlineFingerprint(templateChanged))

  const x1 = xhsModel.normalizeXhsState({ topic: '春茶', content: '正文', summary: '摘要一' })
  const x2 = xhsModel.normalizeXhsState({ topic: '春茶', content: '正文', summary: '摘要二' })
  assert.notEqual(xhsModel.xhsAngleFingerprint(x1), xhsModel.xhsAngleFingerprint(x2))
  assert.notEqual(xhsModel.xhsOutlineFingerprint(x1), xhsModel.xhsOutlineFingerprint(x2))
  const spaces = xhsModel.normalizeXhsState({ topic: ' 春茶 ', content: ' 正文 ', summary: ' 摘要 ' })
  const plain = xhsModel.normalizeXhsState({ topic: '春茶', content: '正文', summary: '摘要' })
  assert.equal(xhsModel.xhsOutlineFingerprint(spaces), xhsModel.xhsOutlineFingerprint(plain))
})

test('draft text, titles, summaries and history sources keep their original copy', () => {
  const wechat = {
    ...wechatModel.createInitialWechatState(CONTEXT),
    workMode: 'advanced',
    mode: 'image_text',
    layoutView: 'web',
    device: 'mobile',
    themeKey: 'dark',
    articleTemplate: 'editorial',
    topic: '春茶上新',
    audience: '目标读者',
    goal: '获客',
    expressionStyle: 'story',
    length: 'long',
    imageCount: 4,
    voiceTone: 'humorous',
    creativeRequirements: ' 补充要求 ',
    referenceText: '参考正文',
    extraParams: '参数',
    hardCheck: false,
    autoTags: false,
    materialRefIds: ['m1'],
    title: '春茶标题',
    content: '正文内容',
    outlineBlocks: ['大纲一'],
    outlineFingerprint: 'abc',
  }
  assert.equal(
    wechatModel.buildWechatDraftText(wechat, CONTEXT),
    [
      '【公众号工坊 · 草稿】',
      '内容模式：贴图模式',
      '创作模式：灵感创作',
      '主题：春茶上新',
      '目标读者：目标读者',
      '创作目标：获客',
      '表达风格：故事心路',
      '篇幅：长文',
      '语气风格：幽默风趣',
      '配图数量：4 张（仅占位，未生成图片）',
      '排版：Web 排版；设备：手机；主题色：极客黑；模板：人文排版',
      '引用产品：春茶礼盒',
      '引用人设：茶店老板',
      '参考素材：春茶产品资料',
      '合规自检：关闭；自动话题标签：关闭',
      '补充要求：补充要求',
      '参考素材正文：\n参考正文',
      '补充参数：参数',
      '---',
      '标题：春茶标题',
      '正文：\n正文内容',
    ].join('\n'),
  )
  assert.equal(wechatModel.buildWechatDraftText({ ...wechat, mode: 'article' }, CONTEXT).includes('配图数量'), false)
  assert.equal(wechatModel.wechatDraftTitle(wechat), '春茶标题')
  assert.equal(wechatModel.wechatDraftTitle({ ...wechat, title: '  ', topic: '  ' }), '公众号文章草稿')
  assert.equal(wechatModel.wechatDraftTitle({ ...wechat, title: '', topic: '主题' }), '主题')
  assert.equal(wechatModel.wechatDraftSummary(wechat), '贴图模式 · 4 字')
  assert.equal(wechatModel.wechatDraftSummary({ ...wechat, mode: 'article' }), '长文章 · 4 字')
  assert.equal(wechatModel.wechatReferenceText({ ...wechat, tags: ['不应出现'] }), '春茶标题\n\n正文内容')
  assert.equal(wechatModel.wechatReferenceText({ ...wechat, title: ' ', content: '' }), '')

  const xhs = {
    ...xhsModel.createInitialXhsState(CONTEXT),
    workMode: 'wizard',
    mode: 'image_text',
    topic: '春茶上新',
    audience: '通勤人群',
    goal: '获客',
    expressionStyle: 'dry_goods',
    length: 'short',
    imageCount: 4,
    voiceTone: 'professional',
    creativeRequirements: '简洁',
    referenceText: '参考资料',
    summary: '三段摘要',
    autoTags: true,
    hardCheck: true,
    title: '春茶标题',
    content: '正文内容',
    tags: ['春茶', '通勤'],
    materialRefIds: ['m1'],
  }
  assert.equal(
    xhsModel.buildXhsDraftText(xhs, CONTEXT),
    [
      '【小红书工坊 · 草稿】',
      '内容模式：图文笔记',
      '创作模式：爆款复刻',
      '主题：春茶上新',
      '目标读者：通勤人群',
      '创作目标：获客',
      '表达风格：干货清单',
      '篇幅：简短',
      '语气风格：专业严谨',
      '配图数量：4 张（仅占位，未生成图片）',
      '引用产品：春茶礼盒',
      '引用人设：茶店老板',
      '参考素材：春茶产品资料',
      '合规自检：开启；自动话题标签：开启',
      '补充要求：简洁',
      '参考素材正文：\n参考资料',
      '补充参数：保持简洁',
      '---',
      '标题：春茶标题',
      '摘要：三段摘要',
      '正文：\n正文内容',
      '话题标签：#春茶 #通勤',
    ].join('\n'),
  )
  assert.equal(xhsModel.buildXhsDraftText({ ...xhs, mode: 'article' }, CONTEXT).includes('配图数量'), false)
  assert.equal(xhsModel.xhsDraftTitle(xhs), '春茶标题')
  assert.equal(xhsModel.xhsDraftTitle({ ...xhs, title: '  ', topic: '  ' }), '小红书笔记草稿')
  assert.equal(xhsModel.xhsDraftSummary(xhs), '图文笔记 · 4 字')
  assert.equal(xhsModel.xhsDraftSummary({ ...xhs, mode: 'article' }), '长文章 · 4 字')
  assert.equal(xhsModel.xhsReferenceText(xhs), '春茶标题\n\n正文内容\n\n#春茶 #通勤')
  assert.equal(xhsModel.xhsReferenceText({ ...xhs, title: ' ', content: '', tags: [] }), '')
  assert.deepEqual(xhsModel.withSubtitle('提示'), { subtitle: '提示' })

  for (const model of [wechatModel, xhsModel]) {
    assert.equal(model.pendingOutcomeLabel('accepted'), '已受理')
    assert.equal(model.pendingOutcomeLabel('processing'), '处理中')
    assert.equal(model.pendingOutcomeLabel('input-required'), '需要你补充确认')
    assert.equal(model.pendingOutcomeLabel('queued'), '等待官方返回')
    assert.equal(model.pendingOutcomeLabel(undefined), '等待官方返回')
    assert.deepEqual(model.normalizeGeneratedList([' a ', '', 3, 'b'.repeat(5)], 2, 4), ['a', 'bbbb'])
  }
  assert.deepEqual(
    wechatModel.wechatAiSource({ receiptId: 'run-1', sessionId: 'sess-1', turn: 2, seq: 5 }),
    { kind: 'ai', runId: 'run-1', sessionId: 'sess-1', turn: 2, seq: 5 },
  )
  assert.deepEqual(wechatModel.wechatAiSource({}), { kind: 'ai' })
  assert.deepEqual(xhsModel.xhsAiSource({ receiptId: 'run-2' }), { kind: 'ai', runId: 'run-2' })
})

test('moved markdown-lite renderers stay safe and identical across both pages', () => {
  const source = '# 标题\n\n**粗体** 段落\n\n- 项一\n- 项二\n\n> 引用 #标签\n\n---\n\n<script>alert(1)</script>'
  const wechatHtml = renderToStaticMarkup(React.createElement(React.Fragment, null, wechatRender.renderRichText(source, 'w')))
  const xhsHtml = renderToStaticMarkup(React.createElement(React.Fragment, null, xhsRender.renderRichText(source, 'x')))
  assert.equal(wechatHtml, xhsHtml)
  assert.ok(wechatHtml.includes('<h2><span>标题</span></h2>'))
  assert.ok(wechatHtml.includes('<strong>粗体</strong>'))
  assert.ok(wechatHtml.includes('<ul><li><span>项一</span></li><li><span>项二</span></li></ul>'))
  assert.ok(wechatHtml.includes('<blockquote><p><span>引用 </span><span class="no996-inline-tag">#标签</span></p></blockquote>'))
  assert.ok(wechatHtml.includes('<hr/>'))
  assert.ok(wechatHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
  assert.equal(wechatHtml.includes('<script>'), false)
})

/* --------------------------- shared outline SSR ----------------------------- */

test('SSR hides empty outlines, shows the 5-block cap, stale notice and each page own DOM classes and copy', () => {
  for (const spec of VARIANTS) {
    assert.equal(renderOutline(spec.variant, { blocks: [] }), '', `${spec.variant}: 0 blocks must render nothing`)
    assert.equal(
      renderOutline(spec.variant, { blocks: [], stale: true }),
      '',
      `${spec.variant}: stale flag alone must not reveal the empty panel`,
    )

    const html = renderOutline(spec.variant)
    assert.ok(html.includes(`class="${spec.classes.panel}"`), `${spec.variant}: panel class`)
    assert.ok(html.includes('data-studio-field="outlineBlocks"'))
    assert.ok(html.includes(`class="${spec.classes.list}"`), `${spec.variant}: list class`)
    assert.ok(html.includes(`class="${spec.classes.item}"`), `${spec.variant}: item class`)
    assert.ok(html.includes(`class="${spec.classes.textarea}"`), `${spec.variant}: plain textarea class`)
    assert.ok(html.includes(spec.classes.actions), `${spec.variant}: action row class`)
    assert.ok(html.includes(`class="${spec.classes.button}"`), `${spec.variant}: action button class`)
    assert.ok(html.includes(`class="${spec.classes.hint}"`), `${spec.variant}: hint class`)
    assert.ok(html.includes(spec.title), `${spec.variant}: outline title`)
    assert.ok(html.includes(spec.hint), `${spec.variant}: text-only hint`)
    assert.ok(html.includes('添加文字大纲块'))
    assert.ok(html.includes('删除该块'))
    assert.ok(html.includes('第 1 块'))
    assert.equal(html.split('data-studio-count="outline">')[1]?.split('<')[0], '2/5')
    assert.equal((html.match(/<textarea/g) ?? []).length, 2)
    assert.ok(html.includes('data-studio-field="outline-block-1"'))
    assert.ok(html.includes('data-studio-field="outline-block-2"'))
    assert.ok(html.includes('maxLength="1000"'))
    assert.ok(html.includes('rows="2"'))
    assert.ok(html.includes('aria-label="配图文字大纲第 1 块"'))
    assert.ok(html.includes('placeholder="画面/配图块 2（仅文字大纲）"'))
    assert.ok(html.includes('>大纲甲</textarea>'))
    assert.equal(html.includes('contenteditable'), false, 'outline stays plain textareas')
    assert.equal(html.includes('data-stale="true"'), false, 'fresh outline shows no stale prompt')
    assert.equal(html.includes(rules.OUTLINE_STALE_MESSAGE), false)
    assert.ok(html.includes('aria-label="删除配图文字大纲第 2 块"'))
  }
  assert.ok(renderOutline('wechat').includes('aria-label="配图文字大纲"') === false)
  assert.ok(renderOutline('xiaohongshu').includes('aria-label="配图文字大纲"'))
  const wechatAddIndex = renderOutline('wechat').indexOf('添加文字大纲块')
  const wechatHintIndex = renderOutline('wechat').indexOf(rules.OUTLINE_HINT)
  assert.ok(wechatAddIndex >= 0 && wechatAddIndex < wechatHintIndex, 'wechat keeps the add action in the section header')
  const xhsHtml = renderOutline('xiaohongshu')
  assert.ok(xhsHtml.indexOf('添加文字大纲块') > xhsHtml.indexOf('xhs-subpanel__list'), 'xhs keeps the add action after the list')
})

test('SSR caps the add action at 5 and renders the shared stale notice with each stale class', () => {
  for (const spec of VARIANTS) {
    const full = renderOutline(spec.variant, { blocks: ['甲', '乙', '丙', '丁', '戊'], stale: true })
    assert.equal((full.match(/<textarea/g) ?? []).length, 5)
    assert.ok(full.includes('5/5'))
    assert.equal(full.includes('添加文字大纲块'), false, `${spec.variant}: 5 blocks hide the add action`)
    assert.ok(full.includes('role="status"'))
    assert.ok(full.includes('data-stale="true"'))
    assert.ok(full.includes(`class="${spec.classes.stale}"`), `${spec.variant}: stale prompt class`)
    assert.ok(full.includes(rules.OUTLINE_STALE_MESSAGE))

    const customLimit = renderOutline(spec.variant, { blocks: ['甲', '乙'], limit: 2, stale: false })
    assert.ok(customLimit.includes('2/2'), `${spec.variant}: optional limit drives the counter`)
    assert.equal(customLimit.includes('添加文字大纲块'), false, `${spec.variant}: optional limit hides the add action`)
  }
})

/* ------------------------- controlled outline callbacks --------------------- */

const FRAGMENT = React.Fragment

function expand(node, out = []) {
  if (node === null || node === undefined || typeof node === 'boolean') return out
  if (Array.isArray(node)) {
    for (const child of node) expand(child, out)
    return out
  }
  if (typeof node !== 'object') return out
  if (node.type === FRAGMENT) {
    expand(node.props?.children, out)
    return out
  }
  if (typeof node.type === 'function') {
    expand(node.type(node.props), out)
    return out
  }
  out.push(node)
  expand(node.props?.children, out)
  return out
}

test('shared controlled outline panel forwards edit/add/remove callbacks for both variants', () => {
  for (const spec of VARIANTS) {
    const calls = { edits: [], adds: 0, removes: [] }
    const makeProps = (overrides = {}) => ({
      variant: spec.variant,
      blocks: ['大纲甲', '大纲乙'],
      stale: false,
      onEdit: (index, value) => calls.edits.push([index, value]),
      onAdd: () => { calls.adds += 1 },
      onRemove: (index) => calls.removes.push(index),
      ...overrides,
    })

    const nodes = expand(outlinePanel.OutlineBlocks(makeProps()))
    const textareas = nodes.filter((node) => node.type === 'textarea')
    assert.equal(textareas.length, 2, `${spec.variant}: two controlled textareas`)
    assert.equal(textareas[0].props.value, '大纲甲')
    assert.equal(textareas[1].props.value, '大纲乙')
    assert.equal(textareas[0].props.maxLength, 1000)
    assert.equal(textareas[0].props.rows, 2)
    textareas[1].props.onChange({ target: { value: '编辑后的第二块' } })
    assert.deepEqual(calls.edits, [[1, '编辑后的第二块']])

    const addButtons = nodes.filter((node) => node.type === 'button' && node.props.children === '添加文字大纲块')
    assert.equal(addButtons.length, 1, `${spec.variant}: add button while below the cap`)
    addButtons[0].props.onClick()
    assert.equal(calls.adds, 1)

    const fullNodes = expand(outlinePanel.OutlineBlocks(makeProps({ blocks: ['甲', '乙', '丙', '丁', '戊'] })))
    assert.equal(
      fullNodes.filter((node) => node.type === 'button' && node.props.children === '添加文字大纲块').length,
      0,
      `${spec.variant}: no add button at 5`,
    )

    const deleteButton = nodes.find((node) => node.type === 'button' && node.props['aria-label'] === '删除配图文字大纲第 2 块')
    assert.ok(deleteButton, `${spec.variant}: accessible delete button`)
    assert.equal(deleteButton.props.children, '删除该块')
    deleteButton.props.onClick()
    assert.deepEqual(calls.removes, [1])

    assert.equal(outlinePanel.OutlineBlocks(makeProps({ blocks: [] })), null)
  }
})

/* ---------------------------- source wiring -------------------------------- */

test('both editorial pages delegate the outline panel, rules, options and pure models to modules', () => {
  for (const spec of VARIANTS) {
    const source = read(`${RESTORED_DIR}/${spec.file}`)
    assert.ok(source.includes("from './shared/editorial/outline.tsx'"), `${spec.file}: shared panel import`)
    assert.ok(source.includes("from './shared/editorial/outline.ts'"), `${spec.file}: shared rules import`)
    assert.match(source, new RegExp(`<OutlineBlocks\\s+variant="${spec.variant}"`), `${spec.file}: shared panel usage`)
    for (const helper of ['editOutlineBlockAt', 'appendOutlineBlock', 'removeOutlineBlockAt', 'isOutlineStale']) {
      assert.ok(source.includes(helper), `${spec.file}: should use shared helper ${helper}`)
    }
    assert.equal(source.includes('function WechatOutlinePanel'), false, `${spec.file}: local wechat outline panel removed`)
    assert.equal(source.includes('function XhsOutlinePanel'), false, `${spec.file}: local xhs outline panel removed`)
    assert.equal(source.includes('data-studio-field="outlineBlocks"'), false, `${spec.file}: outline markup lives in shared component`)
    assert.equal(source.includes('标题或正文已变化'), false, `${spec.file}: stale copy lives in shared component`)
    assert.equal(source.includes('仅文字大纲，不生成图片'), false, `${spec.file}: hint copy lives in shared component`)
    assert.equal(source.includes('添加文字大纲块'), false, `${spec.file}: add copy lives in shared component`)
    assert.equal(source.includes('function Glyph('), false, `${spec.file}: glyph component moved out`)
    assert.equal(source.includes('function renderRichText('), false, `${spec.file}: renderer moved out`)
    assert.equal(source.includes('const EXPRESSION_OPTIONS'), false, `${spec.file}: static options moved out`)
    assert.equal(source.includes('const THEMES'), false, `${spec.file}: themes moved out`)
    assert.equal(source.includes('const TEMPLATES'), false, `${spec.file}: templates moved out`)
    assert.equal(source.includes('const GLYPHS'), false, `${spec.file}: glyph table moved out`)
  }
  const wechatSource = read(`${RESTORED_DIR}/wechat-article.tsx`)
  const xhsSource = read(`${RESTORED_DIR}/xiaohongshu.tsx`)
  assert.ok(wechatSource.includes("from './wechat/options.ts'"))
  assert.ok(wechatSource.includes("from './wechat/model.ts'"))
  assert.ok(xhsSource.includes("from './xiaohongshu/options.ts'"))
  assert.ok(xhsSource.includes("from './xiaohongshu/model.ts'"))
  assert.equal(xhsSource.includes('outlinePageText as readOutlinePageText'), true)
  for (const moduleFile of [
    `${RESTORED_DIR}/wechat/options.ts`,
    `${RESTORED_DIR}/wechat/model.ts`,
    `${RESTORED_DIR}/wechat/glyphs.tsx`,
    `${RESTORED_DIR}/wechat/render.tsx`,
    `${RESTORED_DIR}/xiaohongshu/options.ts`,
    `${RESTORED_DIR}/xiaohongshu/model.ts`,
    `${RESTORED_DIR}/xiaohongshu/glyphs.tsx`,
    `${RESTORED_DIR}/xiaohongshu/render.tsx`,
    `${SHARED_DIR}/outline.ts`,
    `${SHARED_DIR}/outline.tsx`,
  ]) {
    assert.ok(read(moduleFile).length > 0, `${moduleFile} exists and is non-empty`)
  }
  assert.equal(wechatSource.includes('function normalizeWechatState'), false)
  assert.equal(xhsSource.includes('function normalizeXhsState'), false)
})

/* ------------------------------ page SSR ----------------------------------- */

const HOST_BUNDLE = await build({
  entryPoints: [resolve(repoRoot, 'plugins/workbench-brand/src/client/studios/index.ts')],
  bundle: true,
  write: false,
  format: 'cjs',
  platform: 'node',
  target: 'node20',
  jsx: 'automatic',
  loader: { '.css': 'text' },
  external: ['react', 'react/jsx-runtime'],
  logLevel: 'silent',
})
const hostModule = { exports: {} }
new Function('require', 'module', 'exports', HOST_BUNDLE.outputFiles[0].text)(require, hostModule, hostModule.exports)

test('both pages still SSR with the shared shell and hide the empty outline panel', () => {
  for (const [pageId, label] of [
    ['wechat-article', '公众号快捷创作'],
    ['xiaohongshu', '小红书快捷创作'],
  ]) {
    const html = renderToStaticMarkup(
      React.createElement(hostModule.exports.StudioHost, {
        pageId,
        context: { spaceId: 'outline-ssr-space' },
      }),
    )
    assert.ok(html.includes('data-no996-studio-root=""'), `${pageId}: studio root marker`)
    assert.ok(html.includes('data-no996-restored=""'), `${pageId}: restored marker`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId}: page marker`)
    assert.ok(html.includes(label), `${pageId}: page title`)
    assert.equal(html.includes('data-studio-field="outlineBlocks"'), false, `${pageId}: empty outline is hidden`)
    assert.equal(html.includes('仅文字大纲，不生成图片'), false, `${pageId}: empty outline copy is not rendered`)
  }
})

/* --------------------------- browser behavior ------------------------------ */

const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
let server
let baseUrl
let browser
let setupError

const HARNESS_ENTRY = `
import React from 'react'
import { createRoot } from 'react-dom/client'
import { StudioHost } from './plugins/workbench-brand/src/client/studios/index.ts'

let root = null
const clone = (value) => JSON.parse(JSON.stringify(value))

window.__mountOutline = (options = {}) => {
  const pageId = options.pageId
  const calls = { notify: [] }
  const state = { revision: 1, draft: null, history: [], runs: [] }
  if (options.seedDraft) {
    state.draft = {
      id: pageId + ':current',
      pageId,
      projectId: null,
      title: 'outline-seed',
      data: clone(options.seedDraft),
      revision: 1,
      updatedAt: Date.now(),
    }
  }
  const snapshot = () => ({
    scope: { pageId, projectId: null },
    revision: state.revision,
    draft: state.draft ? clone(state.draft) : null,
    history: [],
    runs: [],
    available: true,
  })
  const storage = {
    id: 'editorial-outline-test-storage',
    async snapshot() { return snapshot() },
    async saveDraft(input) {
      state.revision += 1
      state.draft = {
        id: input.draftId,
        pageId,
        projectId: null,
        title: input.title,
        ...(input.summary ? { summary: input.summary } : {}),
        updatedAt: Date.now(),
        revision: state.revision,
        data: clone(input.data),
        ...(input.source ? { source: clone(input.source) } : {}),
      }
      return snapshot()
    },
    async saveVersion() { return snapshot() },
    async deleteVersion() { return snapshot() },
    async clearHistory() { return snapshot() },
    async saveRun() { return snapshot() },
  }
  window.__outlineTest = { calls, state }
  if (!root) root = createRoot(document.getElementById('root'))
  root.render(React.createElement(StudioHost, {
    pageId,
    context: { spaceId: 'editorial-outline-space', studioStorage: storage },
    actions: { notify: (message, tone) => calls.notify.push({ message, tone }) },
  }))
}

window.__unmountOutline = () => {
  if (root) {
    root.unmount()
    root = null
  }
}
`

before(async () => {
  try {
    if (!existsSync(CHROME_PATH)) {
      setupError = new Error(`Chrome not found at ${CHROME_PATH}`)
      return
    }
    const result = await build({
      stdin: {
        contents: HARNESS_ENTRY,
        resolveDir: repoRoot,
        loader: 'tsx',
        sourcefile: 'editorial-outline-refactor-harness.tsx',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      target: 'es2020',
      jsx: 'automatic',
      loader: { '.css': 'text' },
      define: { 'process.env.NODE_ENV': '"production"' },
      logLevel: 'silent',
    })
    const bundleCode = result.outputFiles[0].text
    server = createServer((request, response) => {
      if (request.url === '/bundle.js') {
        response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8' })
        response.end(bundleCode)
        return
      }
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      response.end('<!doctype html><html lang="zh-CN"><body><div id="root"></div><script src="/bundle.js"></script></body></html>')
    })
    await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen))
    baseUrl = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ executablePath: CHROME_PATH, headless: true, args: ['--no-sandbox'] })
  } catch (error) {
    setupError = error
  }
})

after(async () => {
  try {
    await browser?.close()
  } finally {
    if (server) await new Promise((resolveClose) => server.close(resolveClose))
  }
})

test('browser: both pages hydrate, edit, mark stale, cap and clear the shared outline panel', async (t) => {
  if (setupError) {
    t.skip(`browser setup unavailable: ${setupError.message}`)
    return
  }
  for (const spec of VARIANTS) {
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(String(error)))
    try {
      await page.goto(baseUrl)
      await page.waitForFunction(() => typeof window.__mountOutline === 'function')

      // No outline blocks yet: the shared panel stays hidden on the real page.
      await page.evaluate((pageId) => window.__mountOutline({ pageId }), spec.pageId)
      await page.waitForSelector(`[data-studio-page="${spec.pageId}"]`)
      await page.waitForTimeout(120)
      assert.equal(await page.locator('[data-studio-field="outlineBlocks"]').count(), 0, `${spec.variant}: empty outline hidden`)

      // Hydrate persisted outline blocks with a matching upstream fingerprint: fresh, not stale.
      const seedDraft = { topic: '原始主题', content: '原始正文', outlineBlocks: ['大纲甲', '大纲乙'] }
      const normalized = spec.variant === 'wechat'
        ? wechatModel.normalizeWechatState(seedDraft)
        : xhsModel.normalizeXhsState(seedDraft)
      const outlineFingerprint = spec.variant === 'wechat'
        ? wechatModel.wechatOutlineFingerprint(normalized)
        : xhsModel.xhsOutlineFingerprint(normalized)
      await page.evaluate(({ pageId, draft }) => {
        window.__unmountOutline()
        window.__mountOutline({ pageId, seedDraft: draft })
      }, { pageId: spec.pageId, draft: { ...seedDraft, outlineFingerprint } })

      const panel = page.locator('[data-studio-field="outlineBlocks"]')
      await panel.waitFor()
      assert.equal(
        await panel.evaluate((element, className) => element.classList.contains(className), spec.classes.panel),
        true,
        `${spec.variant}: own panel class`,
      )
      assert.equal(await panel.locator(`textarea.${spec.classes.textarea}`).count(), 2, `${spec.variant}: own textarea class`)
      assert.equal(await panel.locator(`.${spec.classes.list}`).count(), 1)
      assert.equal(await panel.locator(`.${spec.classes.item}`).count(), 2)
      assert.equal(await panel.locator(`.${spec.classes.actions}`).count(), 2)
      assert.equal(await panel.locator(`button.${spec.classes.button}`).count(), 3)
      assert.deepEqual(
        await panel.locator('textarea').evaluateAll((elements) => elements.map((element) => element.value)),
        ['大纲甲', '大纲乙'],
      )
      assert.equal(await page.locator('[data-studio-count="outline"]').innerText(), '2/5')
      assert.equal(await panel.locator('[data-stale="true"]').count(), 0, `${spec.variant}: matching fingerprint is fresh`)
      assert.ok(await panel.textContent().then((text) => text.includes(spec.hint)))
      assert.equal(await panel.getByRole('button', { name: '添加文字大纲块', exact: true }).count(), 1)

      // Editing an outline block writes back to the draft without touching topic/body.
      await panel.locator('[data-studio-field="outline-block-2"]').fill('改写后的第二块')
      assert.equal(await panel.locator('[data-stale="true"]').count(), 0, `${spec.variant}: outline edits keep the saved fingerprint`)
      await page.waitForFunction(
        () => window.__outlineTest.state.draft?.data?.outlineBlocks?.[1] === '改写后的第二块',
        null,
        { timeout: 5000 },
      )
      assert.equal(await page.inputValue('[data-studio-field="topic"]'), '原始主题')
      assert.equal(await page.inputValue('[data-studio-field="body"]'), '原始正文')
      assert.equal((await page.evaluate(() => window.__outlineTest.state.draft.data.outlineBlocks)).length, 2)

      // Editing upstream article body marks the generated outline stale, keeping all blocks editable.
      await page.fill('[data-studio-field="body"]', '更新后的正文内容')
      const stale = panel.locator('[data-stale="true"]')
      await stale.waitFor()
      assert.equal(await stale.count(), 1)
      assert.equal(await stale.innerText(), rules.OUTLINE_STALE_MESSAGE)
      assert.equal(await stale.getAttribute('role'), 'status')
      assert.equal(await panel.locator(`.${spec.classes.stale.split(' ').join('.')}`).count(), 1)
      assert.deepEqual(
        await panel.locator('textarea').evaluateAll((elements) => elements.map((element) => element.value)),
        ['大纲甲', '改写后的第二块'],
      )

      // Add up to the shared cap of 5; the add action disappears at 5/5.
      const add = panel.getByRole('button', { name: '添加文字大纲块', exact: true })
      for (let index = 0; index < 3; index += 1) {
        await add.click()
      }
      await page.waitForFunction(
        () => document.querySelectorAll('[data-studio-field="outlineBlocks"] textarea').length === 5,
      )
      assert.equal(await page.locator('[data-studio-count="outline"]').innerText(), '5/5')
      assert.equal(await panel.getByRole('button', { name: '添加文字大纲块', exact: true }).count(), 0, `${spec.variant}: capped at 5`)
      assert.equal(await panel.locator('textarea').nth(4).inputValue(), '')

      // Remove the fifth block; the add action returns.
      await panel.locator('[aria-label="删除配图文字大纲第 5 块"]').click()
      await page.waitForFunction(
        () => document.querySelectorAll('[data-studio-field="outlineBlocks"] textarea').length === 4,
      )
      assert.equal(await panel.getByRole('button', { name: '添加文字大纲块', exact: true }).count(), 1)
      assert.deepEqual(
        await panel.locator('textarea').evaluateAll((elements) => elements.map((element) => element.value)),
        ['大纲甲', '改写后的第二块', '', ''],
      )

      // Remove the remaining blocks one by one; the empty panel hides again.
      for (let remaining = 4; remaining >= 1; remaining -= 1) {
        await panel.locator(`[aria-label="删除配图文字大纲第 ${remaining} 块"]`).click()
        if (remaining > 1) {
          await page.waitForFunction(
            (count) => document.querySelectorAll('[data-studio-field="outlineBlocks"] textarea').length === count,
            remaining - 1,
          )
        }
      }
      await page.waitForFunction(() => !document.querySelector('[data-studio-field="outlineBlocks"]'))
      assert.equal(await page.locator('[data-studio-field="outlineBlocks"]').count(), 0, `${spec.variant}: emptied panel hidden`)
      assert.equal(/已生成图片|图片已生成/.test(await page.evaluate(() => document.body.innerText)), false)
      assert.deepEqual(errors, [], `${spec.variant}: no page errors`)
    } finally {
      await context.close()
    }
  }
})
