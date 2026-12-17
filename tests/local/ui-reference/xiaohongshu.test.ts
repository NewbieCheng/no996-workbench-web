import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  XHS_ARTWORKS,
  XHS_BENCHMARKS,
  XHS_COVER_TEMPLATES,
  XHS_DEFAULT_PRODUCT_ID,
  XHS_DEMO_PERSONA,
  XHS_DEMO_PRODUCTS,
  XHS_EXPRESSION_OPTIONS,
  XHS_FRAMEWORKS,
  XHS_HISTORY_ITEMS,
  XHS_PAGE_COUNTS,
  XHS_QUICK_IDEAS,
  XHS_QUICK_SAMPLE_MATERIALS,
  XHS_QUICK_SKILL,
  XHS_REWRITE_STYLES,
  XHS_SAMPLE_AUDIENCE,
  XHS_SAMPLE_TOPIC,
  XHS_WIZARD_PRESET_REQUIREMENTS,
  XHS_WIZARD_STEPS,
  buildXhsAdvancedDraft,
  buildXhsAdvancedSample,
  buildXhsAngles,
  buildXhsQuickResult,
  buildXhsRewriteSample,
  buildXhsWizardOutline,
  buildXhsWizardResult,
  clampXhsImageCount,
  createDefaultXhsBrief,
  createDefaultXhsWizardConfig,
  pickXhsIdea,
  xhsArtworkById,
  xhsBenchmarkById,
  xhsCoverTemplateById,
  xhsFrameworkById,
  xhsFrameworkStructureText,
  xhsHistoryItemToDraft,
  xhsImageIds,
  xhsPreviewNotice,
  xhsQuickResultText,
  xhsWizardStepLabel,
} from '../../../src/features/xiaohongshu/ui-reference/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')

function readSource(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
}

function splitSelectorParts(selector: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let index = 0; index < selector.length; index += 1) {
    const char = selector[index]
    if (char === '(') depth += 1
    else if (char === ')') depth -= 1
    else if (char === ',' && depth === 0) {
      parts.push(selector.slice(start, index).trim())
      start = index + 1
    }
  }
  parts.push(selector.slice(start).trim())
  return parts.filter(Boolean)
}

test('只读样例：产品、人设、Skill、框架、页数、模板与步骤齐全且为虚构本地数据', () => {
  assert.equal(XHS_DEMO_PRODUCTS.length, 2)
  assert.equal(XHS_DEFAULT_PRODUCT_ID, XHS_DEMO_PRODUCTS[0].id)
  assert.equal(XHS_DEMO_PRODUCTS[0].name, '青柚气泡水')
  assert.equal(XHS_DEMO_PRODUCTS[0].memoryReady, true)
  assert.equal(XHS_DEMO_PRODUCTS[1].memoryReady, false)
  assert.equal(XHS_DEMO_PERSONA.name, '林小满')
  assert.equal(XHS_QUICK_SKILL.name, 'xhs-graphic-workflow')
  assert.match(XHS_QUICK_SKILL.tag, /快速模式/)
  assert.match(XHS_QUICK_SKILL.description, /没有输入时自动从记忆取题/)
  assert.deepEqual(
    XHS_FRAMEWORKS.map((item) => item.name),
    ['问题痛点型', '清单干货型', '经验复盘型', '对比避坑型', '案例拆解型'],
  )
  assert.deepEqual([...XHS_PAGE_COUNTS], [6, 7, 8])
  assert.equal(XHS_COVER_TEMPLATES.length, 4)
  assert.equal(xhsCoverTemplateById('missing-template').id, 'big-text-warning')
  assert.equal(XHS_BENCHMARKS.length, 3)
  assert.equal(xhsBenchmarkById('xhs-benchmark-desk')?.title.includes('书桌'), true)
  assert.equal(xhsBenchmarkById('missing'), null)
  assert.deepEqual(
    XHS_WIZARD_STEPS.map((item) => item.label),
    ['创作起点', '选择爆款', '选择模板', '其他调整', '内容规划', 'AI生成'],
  )
  assert.equal(xhsWizardStepLabel('benchmark', 'benchmark_clone'), '选择爆款')
  assert.equal(xhsWizardStepLabel('benchmark', 'topic_ideation'), '策划切入点')
  assert.equal(xhsWizardStepLabel('outline', 'topic_ideation'), '内容规划')
  assert.equal(XHS_REWRITE_STYLES.length, 5)
  assert.equal(XHS_EXPRESSION_OPTIONS.length, 4)
  assert.equal(XHS_WIZARD_PRESET_REQUIREMENTS.length, 5)
  assert.equal(XHS_QUICK_SAMPLE_MATERIALS.length, 2)
  assert.equal(XHS_QUICK_IDEAS.length, 4)
  assert.equal(XHS_ARTWORKS.length, 9)
  assert.equal(XHS_DEMO_PRODUCTS.every((item) => item.id.startsWith('xhs-product-')), true)
})

test('快捷图文示例：6/7/8 页结果含封面、逐页文案与画面提示词，结构 / 主题可改变示例', () => {
  const base = buildXhsQuickResult()
  assert.equal(base.generator, 'xhs-graphic-workflow')
  assert.equal(base.pages.length, 6)
  assert.equal(base.pages[0].index, 1)
  assert.equal(base.pages[0].role, 'cover')
  assert.equal(base.pages[0].badge, '午后灵感')
  assert.equal(base.frameworkName, '不指定')
  assert.equal(base.title, '午后三点的清爽，不靠第二杯咖啡')
  assert.ok(base.body.includes(base.pages.length.toString()))
  assert.equal(base.tags.length, 4)

  for (const count of XHS_PAGE_COUNTS) {
    const result = buildXhsQuickResult({ pageCount: count })
    assert.equal(result.pages.length, count)
    assert.deepEqual(
      result.pages.map((page) => page.index),
      Array.from({ length: count }, (_, index) => index + 1),
    )
    assert.equal(result.pages[0].role, 'cover')
    assert.equal(new Set(result.pages.map((page) => page.role)).size, count)
    for (const page of result.pages) {
      assert.ok(page.headline.length > 0)
      assert.ok(page.copy.length > 0)
      assert.ok(page.visual.length > 10)
      assert.equal(/<script|onerror=|javascript:/i.test(page.visual + page.copy), false)
    }
    const text = xhsQuickResultText(result)
    assert.match(text, /^标题：/)
    assert.ok(text.includes(result.pages[result.pages.length - 1].headline.replace(/\n/g, ' ')))
    assert.equal(/https?:\/\//i.test(text), false)
  }

  // 非法页数回落到 6 页；主题与结构写入示例
  const fallback = buildXhsQuickResult({ pageCount: 99 })
  assert.equal(fallback.pages.length, 6)
  const custom = buildXhsQuickResult({ pageCount: 7, frameworkId: 'story', topic: '通勤包里的轻负担小物', productName: '青柚气泡水' })
  assert.equal(custom.pages.length, 7)
  assert.equal(custom.frameworkName, '经验复盘型')
  assert.match(custom.title, /通勤包里的轻负担小物/)
  assert.equal(custom.pages[2].badge, '经验复盘型')
  assert.match(custom.pages[2].copy, /遇到的挑战/)
  assert.match(custom.cover.sub, /青柚气泡水的轻量图文示例/)

  // 每次返回新对象，修改不污染后续结果
  const first = buildXhsQuickResult({ pageCount: 8 })
  first.pages[0].headline = '本地修改'
  first.tags.push('#本地追加')
  first.cover.badge = '改动'
  const second = buildXhsQuickResult({ pageCount: 8 })
  assert.notEqual(second.pages[0].headline, '本地修改')
  assert.equal(second.tags.includes('#本地追加'), false)
  assert.equal(second.cover.badge, '午后灵感')
  assert.equal(xhsQuickResultText({ ...base, cover: { ...base.cover } }).includes('<div'), false)
})

test('选题与角度纯函数：轮换取题、配图限制、三个切入点与改写示例', () => {
  assert.equal(pickXhsIdea(0), XHS_QUICK_IDEAS[0])
  assert.equal(pickXhsIdea(4), XHS_QUICK_IDEAS[0])
  assert.equal(pickXhsIdea(-1), XHS_QUICK_IDEAS[3])
  assert.equal(pickXhsIdea(7), XHS_QUICK_IDEAS[3])

  assert.equal(clampXhsImageCount(0), 1)
  assert.equal(clampXhsImageCount(-3), 1)
  assert.equal(clampXhsImageCount(12), 9)
  assert.equal(clampXhsImageCount(4.8), 4)
  assert.equal(clampXhsImageCount(Number.NaN), 4)
  assert.deepEqual(xhsImageIds(3, 0), ['xhs-art-ice', 'xhs-art-desk', 'xhs-art-picnic'])
  assert.deepEqual(xhsImageIds(2, 7), ['xhs-art-rose', 'xhs-art-night'])
  assert.equal(xhsImageIds(99).length, 9)
  assert.equal(xhsArtworkById('not-exist').id, XHS_ARTWORKS[0].id)

  const angles = buildXhsAngles('午后犯困')
  assert.equal(angles.length, 3)
  assert.equal(new Set(angles.map((item) => item.id)).size, 3)
  assert.equal(angles.every((item) => item.title.includes('午后犯困')), true)
  angles[0].title = '改写'
  assert.notEqual(buildXhsAngles('午后犯困')[0].title, '改写')
  assert.equal(buildXhsAngles('  ').every((item) => item.title.length > 0), true)

  const rewrite = buildXhsRewriteSample('原文标题', '', 'contrarian_traffic')
  assert.equal(rewrite.styleLabel, '反常识观点')
  assert.equal(rewrite.titles.length, 5)
  assert.equal(rewrite.titles[0], '别再堆模板了：原文标题，先做这一步')
  assert.equal(rewrite.original.title, '原文标题')
  assert.ok(rewrite.rewritten.body.includes('本地固定示例'))
  assert.equal(/<script/i.test(rewrite.rewritten.body), false)
  assert.equal(buildXhsRewriteSample('', '').styleLabel, '痛点切入')
  assert.equal(buildXhsRewriteSample('', '', 'unknown' as never).styleId, 'pain_leads')
})

test('灵感创作：图文与长文章成稿字段、配图数量、篇幅与合规提醒随输入变化', () => {
  const baseBrief = createDefaultXhsBrief()
  assert.deepEqual(baseBrief, {
    topic: '',
    audience: '',
    expressionStyle: 'dry_goods',
    length: 'standard',
    imageCount: 4,
    voiceTone: 'bestie',
    creativeRequirements: '',
    referenceText: '',
    hardCheck: true,
    autoTags: true,
    publishType: 'auto',
  })

  const imageText = buildXhsAdvancedDraft({ brief: { ...baseBrief, topic: XHS_SAMPLE_TOPIC, audience: '内容新人' }, contentMode: 'image_text' })
  assert.equal(imageText.images.length, 4)
  assert.equal(imageText.tags.length, 4)
  assert.match(imageText.content, /小团队的选题库整理方法|小团队/)
  assert.match(imageText.content, /发布前提醒/)
  assert.match(imageText.summary, /内容新人/)
  assert.equal(/<script|onerror=/i.test(`${imageText.title}\n${imageText.content}`), false)

  const nineImages = buildXhsAdvancedDraft({ brief: { ...baseBrief, topic: '九图测试', imageCount: 99 }, contentMode: 'image_text' })
  assert.equal(nineImages.images.length, 9)
  assert.equal(new Set(nineImages.images).size, 9)

  const noTags = buildXhsAdvancedDraft({ brief: { ...baseBrief, topic: '不加标签', autoTags: false, hardCheck: false }, contentMode: 'image_text' })
  assert.deepEqual(noTags.tags, [])
  assert.match(noTags.content, /自行核对/)
  assert.equal(noTags.content.includes('发布前提醒'), false)

  const article = buildXhsAdvancedDraft({
    brief: { ...baseBrief, topic: '选题库复盘', audience: '小团队负责人', referenceText: '先记录原话，再复盘。' },
    contentMode: 'article',
  })
  assert.equal(article.images.length, 2)
  assert.match(article.title, /选题库复盘/)
  assert.match(article.content, /一、先承认问题/)
  assert.match(article.content, /四、用真实反馈决定下一步/)
  assert.match(article.content, /先记录原话，再复盘。/)
  assert.match(article.summary, /小团队负责人/)

  const variants = [0, 1, 2].map((variant) => buildXhsAdvancedDraft({ brief: { ...baseBrief, topic: '统一主题' }, contentMode: 'image_text', variant }))
  assert.equal(new Set(variants.map((item) => item.title)).size, 3)
  assert.notDeepEqual(variants[0].images, variants[1].images)

  const sampleImage = buildXhsAdvancedSample('image_text')
  const sampleArticle = buildXhsAdvancedSample('article')
  assert.match(sampleImage.title, /选题库/)
  assert.match(sampleArticle.title, /选题库/)
  assert.match(sampleArticle.content, /一、/)
  assert.notEqual(sampleImage.content, sampleArticle.content)
  sampleImage.tags.push('#本地改动')
  assert.equal(buildXhsAdvancedSample('image_text').tags.includes('#本地改动'), false)
  assert.equal(XHS_SAMPLE_AUDIENCE, '内容运营新人')
  assert.equal(XHS_SAMPLE_TOPIC, '小团队的选题库整理方法')
})

test('爆款复刻向导：大纲、配图计划与成稿示例均为可重复的纯函数结果', () => {
  assert.equal(xhsFrameworkById('problem')?.name, '问题痛点型')
  assert.equal(xhsFrameworkById('missing'), null)
  assert.equal(xhsFrameworkById(undefined), null)
  assert.equal(xhsFrameworkStructureText(XHS_FRAMEWORKS[0]), '具体处境 → 拆开原因 → 给方法或判断 → 轻行动收束')

  const outline = buildXhsWizardOutline({ benchmarkTitle: '出租屋书桌改造', templateId: 'big-text-warning' })
  assert.equal(outline.suggestedTitles.length, 3)
  assert.equal(outline.sections.length, 3)
  assert.equal(outline.imagePlans.length, 4)
  assert.equal(outline.imagePlans[0].role, 'cover')
  assert.equal(outline.imagePlans.slice(1).every((plan) => plan.role === 'section'), true)
  assert.equal(outline.imagePlans[0].badgeText, '干货爆款')
  assert.equal(outline.suggestedTitles[0].includes('出租屋书桌改造'), true)
  assert.equal(outline.sections[1].bodyDraft.length > 10, true)

  const noCover = buildXhsWizardOutline({ topic: '主题灵感', templateId: 'clean-no-cover' })
  assert.equal(noCover.imagePlans.length, 4)
  assert.equal(noCover.imagePlans.every((plan) => plan.role === 'section'), true)
  assert.equal(noCover.suggestedTitles[0].includes('主题灵感'), true)

  const withAngle = buildXhsWizardOutline({ topic: '午后犯困', angleTitle: '先被说中，再给判断', templateId: 'bento-guide' })
  assert.equal(withAngle.imagePlans[0].badgeText, '知识科普')
  assert.ok(withAngle.sections[1].bodyDraft.includes('先被说中，再给判断'))

  const result = buildXhsWizardResult({
    outline,
    selectedTitle: '本地选中的标题',
    templateId: 'big-text-warning',
    origin: 'benchmark_clone',
    benchmarkTitle: '出租屋书桌改造',
  })
  assert.equal(result.title, '本地选中的标题')
  assert.match(result.content, /^围绕「出租屋书桌改造」/)
  assert.match(result.content, /先承认问题：为什么越整理越乱/)
  assert.match(result.content, /边界与复盘：哪些情况不适用/)
  assert.equal(result.content.includes('## '), false)
  assert.equal(result.images.length, 4)
  assert.equal(result.tags.length, 3)
  assert.equal(result.templateName, '大字警示冲击版')
  assert.equal(result.origin, 'benchmark_clone')
  assert.equal(result.selectedBenchmarkTitle, '出租屋书桌改造')

  const fallbackTitle = buildXhsWizardResult({ outline })
  assert.equal(fallbackTitle.title, outline.suggestedTitles[0])
  const ideation = buildXhsWizardResult({ outline: noCover, origin: 'topic_ideation', angleTitle: '角度' })
  assert.equal(ideation.origin, 'topic_ideation')
  assert.equal(ideation.angleTitle, '角度')

  const cfg = createDefaultXhsWizardConfig()
  assert.equal(cfg.wordCount, '300')
  assert.equal(cfg.useEmoji, true)
  assert.equal(cfg.imageResolution, 'standard')
  outline.sections[0].headline = '被本地改写'
  assert.notEqual(buildXhsWizardOutline({ benchmarkTitle: '出租屋书桌改造', templateId: 'big-text-warning' }).sections[0].headline, '被本地改写')
})

test('历史样张与历史打开：三条预置覆盖图文 / 长文，转草稿返回独立副本', () => {
  assert.equal(XHS_HISTORY_ITEMS.length, 3)
  assert.equal(new Set(XHS_HISTORY_ITEMS.map((item) => item.id)).size, 3)
  assert.equal(XHS_HISTORY_ITEMS.some((item) => item.mode === 'image_text'), true)
  assert.equal(XHS_HISTORY_ITEMS.some((item) => item.mode === 'article'), true)
  for (const item of XHS_HISTORY_ITEMS) {
    assert.equal(item.source, 'preset')
    assert.ok(item.title.length > 0)
    assert.ok(item.content.length > 20)
    assert.ok(item.images.length > 0)
    assert.ok(item.tags.length > 0)
    assert.ok(item.meta.includes('预置历史样张'))
  }
  const item = XHS_HISTORY_ITEMS[0]
  const draft = xhsHistoryItemToDraft(item)
  assert.equal(draft.title, item.title)
  assert.equal(draft.mode, item.mode)
  assert.notEqual(draft.images, item.images)
  assert.notEqual(draft.tags, item.tags)
  draft.images.push('local-mutated')
  draft.tags.push('#本地改动')
  assert.equal(item.images.includes('local-mutated'), false)
  assert.equal(item.tags.includes('#本地改动'), false)
  assert.equal(XHS_HISTORY_ITEMS.every((row) => row.id.startsWith('xhs-history-')), true)
})

test('预览提示：统一标明 UI 预览，不把示例状态假报为真实生成 / 保存', () => {
  const notice = xhsPreviewNotice('生成图文方案', '午后灵感', { effect: '已载入本地示例图文方案', level: 'success' })
  assert.equal(notice.action, '生成图文方案')
  assert.equal(notice.target, '午后灵感')
  assert.equal(notice.label, 'UI 预览')
  assert.equal(notice.level, 'success')
  assert.match(notice.text, /已载入本地示例图文方案/)
  assert.match(notice.text, /仅作 UI 预览/)
  assert.match(notice.text, /未连接真实服务/)
  assert.match(notice.text, /不会调用模型/)
  for (const action of ['载入示例结果', '导出 PNG', '复制预览', '同步草稿', '存为示例历史', '打开示例历史', '取消示例生成']) {
    const item = xhsPreviewNotice(action)
    assert.equal(item.action, action)
    assert.equal(item.label, 'UI 预览')
    assert.match(item.text, /未连接真实服务/)
    assert.equal(/已保存|已发布|上传成功|生成成功/.test(item.text), false)
  }
  const warn = xhsPreviewNotice('步骤提示', '内容规划', { effect: '请先完成前面的选择', level: 'warn' })
  assert.equal(warn.level, 'warn')
  assert.equal(warn.text.includes('「内容规划」'), true)
})

test('源码边界：页面 / 模型 / 样式不接旧服务、不联网、不写存储、不读盘、不生成真实文件', () => {
  const page = readSource('src/features/xiaohongshu/ui-reference/XiaohongshuReferencePage.tsx')
  const model = readSource('src/features/xiaohongshu/ui-reference/model.ts')
  const css = readSource('src/features/xiaohongshu/ui-reference/xiaohongshu-reference.css')
  const combined = `${stripComments(page)}\n${stripComments(model)}`

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /XMLHttpRequest/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /EventSource/],
    ['localStorage', /localStorage/],
    ['sessionStorage', /sessionStorage/],
    ['indexedDB', /indexedDB/],
    ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
    ['html-to-image / toPng', /html-to-image|\btoPng\b/],
    ['clipboard', /navigator\.clipboard|ClipboardItem|execCommand/],
    ['createObjectURL', /URL\.(?:create|revoke)ObjectURL/],
    ['anchor download', /\.download\s*=/],
    ['dynamic anchor', /document\.createElement\(['"]a['"]\)/],
    ['window.open', /window\.open\s*\(/],
    ['eval', /\beval\s*\(/],
    ['new Function', /new Function\s*\(/],
    ['FileReader', /FileReader/],
    ['file picker API', /show(?:Open|Save)FilePicker/],
    ['file input', /type=['"]file['"]/],
    ['old service import', /from ['"][^'"]*(?:\/services\/|\/api\/|\/agent\/|\/auth\/|@\/features\/home)/],
    ['old codex helper', /generateXhs|WithCodex/],
    ['external URL in code', /https?:\/\//],
    ['innerHTML assignment', /\.innerHTML\s*=/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `XiaohongshuReferencePage.tsx / model.ts 不应出现 ${name}`)
  }
  assert.equal(/https?:\/\//i.test(css), false)
  assert.equal(/@import|url\s*\(/i.test(css), false)
  assert.equal(/type=['"]file['"]/.test(page), false)
  assert.equal(/from ['"]react['"]|from ['"]lucide-react['"]/.test(model), false)

  // 样式作用域：只允许 .xhs-ref 根和前缀，不覆盖全局元素
  assert.ok((css.match(/\.xhs-ref/g) ?? []).length > 120)
  for (const globalSelector of ['\nbody', '\nhtml', '\n:root', '\n* {', '\n.dark', '\n:where(body', '\nbutton {', '\ninput {']) {
    assert.equal(css.includes(globalSelector), false, `xiaohongshu-reference.css 不应包含全局选择器 ${globalSelector.trim()}`)
  }
  assert.equal(/position:\s*fixed/.test(css), false)
  const selectors = css
    .split(/\n(?=[^\s@}/][^{}]*\{)/)
    .map((block) => block.split('{')[0]?.trim() ?? '')
    .filter((selector) => selector.length > 0 && !selector.startsWith('@') && !/^(from|to)(\s|,|$)/.test(selector) && !/^\d+%/.test(selector))
  for (const selector of selectors) {
    if (selector.startsWith('/*') || selector.endsWith('*/')) continue
    for (const part of splitSelectorParts(selector)) {
      if (part === 'from' || part === 'to') continue
      assert.ok(part.startsWith('.xhs-ref'), `样式选择器必须以 .xhs-ref 开头：${part}`)
    }
  }
  const keyframeNames = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((match) => match[1])
  assert.ok(keyframeNames.length > 0)
  for (const name of keyframeNames) assert.ok(name.startsWith('xhs-ref-'), `关键帧名称需带作用域：${name}`)
})

test('页面结构与关键文案：三模式、快捷结果、向导、预览编辑、历史与空态均有可操作界面', () => {
  const page = readSource('src/features/xiaohongshu/ui-reference/XiaohongshuReferencePage.tsx')
  const model = readSource('src/features/xiaohongshu/ui-reference/model.ts')
  assert.ok(model.includes('AI生成'), '向导最后一步标签由模型常量提供')
  assert.ok(model.includes('大字警示冲击版') && model.includes('经验复盘型'), '模板与内容结构名称由模型样例提供')
  assert.ok(model.includes('未连接真实服务'), '统一提示文案由模型提供')
  const required = [
    'export default function XiaohongshuReferencePage',
    "import './xiaohongshu-reference.css'",
    "from './model.ts'",
    '快捷创作',
    '爆款复刻',
    '灵感创作',
    '产品记忆',
    '自动匹配',
    '内容 Skill',
    '上传资料',
    '没有想法？让 AI 帮我选',
    '内容结构',
    '配图页数',
    '生成图文方案',
    '复制整套文案',
    '复制正文和标签',
    '逐页图文',
    '复制本页文案',
    '导出 PNG',
    '画面提示词（无字）',
    'xhs-graphic-workflow',
    '六步向导',
    '创作起点',
    '选择爆款',
    '选择模板',
    '其他调整',
    '内容规划',
    '采集 3 篇示例爆款',
    'AI 主题灵感',
    '策划切入点',
    '发布正文设置',
    '视觉配图策略与清晰度',
    '全局内容定制与风格注入',
    '核对或修改示例大纲',
    '立即进入创作画布',
    '我想写的主题或灵感',
    '核心表达风格',
    '更多创作定制与受众偏好',
    '智能改写',
    '查看改写示例对比',
    '填入示例成稿',
    '还没有成稿',
    '全部重新生成',
    '生成图片',
    '同步草稿',
    '存为示例历史',
    '历史记录',
    '清空示例历史',
    '暂无可展示的历史作品',
    '恢复示例历史',
    '还没有示例图文结果',
    'role="status"',
    'aria-live="polite"',
    'UI 预览',
  ]
  for (const text of required) {
    assert.ok(page.includes(text), `XiaohongshuReferencePage.tsx 缺少预期内容：${text}`)
  }
  assert.equal(/from ['"][^'"]*services/.test(page), false)
  assert.equal(/from ['"][^'"]*XiaohongshuPage/.test(page), false)
  assert.equal(/<input[^>]*type=["']file/.test(page), false)
})
