import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  WECHAT_ARTWORKS,
  WECHAT_BENCHMARKS,
  WECHAT_COVER_TEMPLATES,
  WECHAT_DEFAULT_PRODUCT_ID,
  WECHAT_DEMO_PERSONA,
  WECHAT_DEMO_PRODUCTS,
  WECHAT_DESIGN_THEMES,
  WECHAT_FRAMEWORKS,
  WECHAT_HISTORY_ITEMS,
  WECHAT_QUICK_IDEAS,
  WECHAT_QUICK_SAMPLE_MATERIALS,
  WECHAT_QUICK_SKILL,
  WECHAT_REWRITE_STYLES,
  WECHAT_SAMPLE_AUDIENCE,
  WECHAT_SAMPLE_MATERIAL,
  WECHAT_SKILL_BUILTIN,
  WECHAT_SKILL_CUSTOM_SAMPLE,
  WECHAT_WIZARD_STEPS,
  buildWechatAdvancedDraft,
  buildWechatAdvancedSample,
  buildWechatAngles,
  buildWechatLocalDraft,
  buildWechatRewriteSample,
  buildWechatSkillDraft,
  buildWechatWizardOutline,
  buildWechatWizardResult,
  clampWechatImageCount,
  createDefaultWechatBrief,
  createDefaultWechatWizardConfig,
  layoutWechatArticle,
  parseWechatMarkdown,
  pickWechatIdea,
  splitWechatInline,
  validateWechatLayout,
  wechatArtworkById,
  wechatBenchmarkById,
  wechatCoverTemplateById,
  wechatFrameworkById,
  wechatFrameworkStructureText,
  wechatHistoryItemToDraft,
  wechatImageIds,
  wechatLayoutSummary,
  wechatPlainText,
  wechatPreviewNotice,
  wechatProductById,
  wechatThemeById,
  wechatWizardStepLabel,
} from '../../../src/features/wechat-article/ui-reference/model.ts'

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

test('只读样例：产品记忆、人设、Skill、六套框架、三套主题与向导步骤', () => {
  assert.equal(WECHAT_DEMO_PRODUCTS.length, 2)
  assert.equal(WECHAT_DEFAULT_PRODUCT_ID, WECHAT_DEMO_PRODUCTS[0].id)
  assert.equal(WECHAT_DEMO_PRODUCTS[0].name, 'AI超级助理')
  assert.equal(WECHAT_DEMO_PRODUCTS[0].memoryReady, true)
  assert.equal(WECHAT_DEMO_PRODUCTS[1].memoryReady, false)
  assert.equal(wechatProductById('missing-product').id, WECHAT_DEFAULT_PRODUCT_ID)
  assert.equal(WECHAT_DEMO_PERSONA.name, '陈知行')
  assert.equal(WECHAT_QUICK_SKILL.name, 'wechat-article-workflow')
  assert.match(WECHAT_QUICK_SKILL.tag, /快速模式/)
  assert.equal(WECHAT_SKILL_BUILTIN.name, 'gzh-design')
  assert.equal(WECHAT_SKILL_BUILTIN.builtin, true)
  assert.equal(WECHAT_SKILL_CUSTOM_SAMPLE.builtin, false)
  assert.match(WECHAT_SKILL_CUSTOM_SAMPLE.name, /示例 Skill/)
  assert.deepEqual(
    WECHAT_FRAMEWORKS.map((item) => item.name),
    ['观点深度文', '干货教程文', '案例复盘文', '清单盘点文', '随笔手记文', '产品解读文'],
  )
  assert.deepEqual(
    WECHAT_FRAMEWORKS.map((item) => item.sections.length),
    [5, 4, 5, 5, 4, 5],
  )
  assert.equal(wechatFrameworkById('opinion')?.name, '观点深度文')
  assert.equal(wechatFrameworkById('missing'), null)
  assert.equal(wechatFrameworkById(undefined), null)
  assert.equal(wechatFrameworkStructureText(WECHAT_FRAMEWORKS[0]), '01 现象 → 02 原因 → 03 我的判断 → 04 怎么做 → 05 写在最后')
  assert.deepEqual(
    WECHAT_DESIGN_THEMES.map((item) => item.name),
    ['石墨极简', '橄榄手记', '红白色系'],
  )
  assert.deepEqual(
    WECHAT_DESIGN_THEMES.map((item) => item.swatch),
    ['#52525B', '#ed7b2f', '#DC2626'],
  )
  assert.equal(wechatThemeById('graphite-minimal').name, '石墨极简')
  assert.equal(wechatThemeById('missing').id, 'red-white')
  assert.equal(WECHAT_DESIGN_THEMES.every((item) => item.desc.length > 12), true)
  assert.deepEqual(
    WECHAT_WIZARD_STEPS.map((item) => item.label),
    ['创作起点', '选择爆款', '选择模板', '其他调整', '内容规划', 'AI生成'],
  )
  assert.equal(wechatWizardStepLabel('benchmark', 'benchmark_clone'), '选择爆款')
  assert.equal(wechatWizardStepLabel('benchmark', 'topic_ideation'), '策划切入点')
  assert.equal(WECHAT_BENCHMARKS.length, 3)
  assert.equal(wechatBenchmarkById('wx-benchmark-meeting')?.title.includes('周会'), true)
  assert.equal(wechatBenchmarkById('missing'), null)
  assert.equal(WECHAT_COVER_TEMPLATES.length, 4)
  assert.equal(wechatCoverTemplateById('missing').id, 'editorial-cover')
  assert.equal(WECHAT_REWRITE_STYLES.length, 5)
  assert.equal(WECHAT_QUICK_IDEAS.length, 4)
  assert.equal(WECHAT_QUICK_SAMPLE_MATERIALS.length, 2)
  assert.equal(WECHAT_ARTWORKS.length, 9)
  assert.equal(WECHAT_DEMO_PRODUCTS.every((item) => item.id.startsWith('wx-product-')), true)
})

test('公众号本地草稿与 Skill 示例：六套框架章节骨架、标题选取、生成器标记与重复调用隔离', () => {
  const local = buildWechatLocalDraft()
  assert.equal(local.generator, 'local-draft')
  assert.equal(local.frameworkName, '')
  assert.equal(local.createdAt, '2026-01-01T00:00:00.000Z')
  assert.equal(local.title, '关于 AI超级助理，想和你聊清楚这几件事')
  assert.match(local.markdown, /^# 关于 AI超级助理/)
  assert.match(local.markdown, /^> 把本人经历和业务资料/m)
  assert.equal((local.markdown.match(/^## /gm) ?? []).length, 4)
  assert.equal((local.markdown.match(/^## /gm) ?? []).length, 4)
  assert.equal(local.markdown.includes('以上为本地示例成稿'), false)

  const defaultSkill = buildWechatSkillDraft()
  assert.equal(defaultSkill.generator, 'skill')
  assert.equal(defaultSkill.title, local.title)
  assert.match(defaultSkill.markdown, /以上为本地示例成稿/)
  assert.equal(defaultSkill.markdown.includes('## 先说一个常见的处境'), true)

  for (const framework of WECHAT_FRAMEWORKS) {
    const draft = buildWechatLocalDraft({ frameworkId: framework.id, topic: '' })
    assert.equal(draft.generator, 'local-draft')
    assert.equal(draft.frameworkName, framework.name)
    assert.ok(draft.title.includes('AI超级助理'))
    const headings = [...draft.markdown.matchAll(/^## (.+)$/gm)].map((match) => match[1])
    assert.deepEqual(headings, [...framework.sections], `${framework.name} 的章节顺序应与框架一致`)
    const skill = buildWechatSkillDraft({ frameworkId: framework.id, topic: '本地标题测试' })
    assert.equal(skill.generator, 'skill')
    assert.equal(skill.title, '本地标题测试')
    assert.equal((skill.markdown.match(/^## /gm) ?? []).length, framework.sections.length)
    assert.equal(skill.markdown.includes('以上为本地示例成稿'), true)
    assert.notEqual(skill.markdown, draft.markdown)
  }

  // 主题标题清洗：像指令/带引号/过长的输入不作为标题
  assert.equal(buildWechatLocalDraft({ topic: '写一条朋友圈文案' }).title.includes('AI超级助理'), true)
  assert.equal(buildWechatLocalDraft({ topic: '「标题」' }).title.includes('AI超级助理'), true)
  assert.equal(buildWechatLocalDraft({ topic: '这是一段特别特别特别特别特别特别长的输入内容不应该被拿来做标题呀' }).title.includes('AI超级助理'), true)
  assert.equal(buildWechatLocalDraft({ topic: '把周会缩短一半的议程模板' }).title, '把周会缩短一半的议程模板')
  assert.equal(buildWechatLocalDraft({ topic: '第一行标题\n第二行正文' }).title, '第一行标题')

  // 缺资料产品仍生成示例草稿，不改写样例对象
  const missingProduct = buildWechatLocalDraft({ productId: 'wx-product-peach', frameworkId: 'opinion' })
  assert.match(missingProduct.title, /AI超级助理 · 企业版/)
  assert.equal(missingProduct.generator, 'local-draft')
  missingProduct.markdown = '本地改写'
  assert.notEqual(buildWechatLocalDraft().markdown, '本地改写')
})

test('Markdown 解析与结构化排版：标题、导语、章节、引用、列表、强调数统计与三套主题', () => {
  const md = [
    '# 示例标题',
    '',
    '> 一句导语引用',
    '',
    '## 第一章',
    '',
    '这里有 **重点短语** 和普通文字。',
    '',
    '另一段包含 **第二处重点** 与 **第三处重点**。',
    '',
    '- 列表一项 **加粗项**',
    '- 列表二项',
    '',
    '1. 有序一',
    '2. 有序二',
    '',
    '---',
    '',
    '### 小标题',
    '',
    '结尾段落。',
  ].join('\n')
  const blocks = parseWechatMarkdown(md)
  assert.equal(blocks[0].type, 'heading')
  assert.equal(blocks[1].type, 'quote')
  assert.equal(blocks.filter((block) => block.type === 'heading' && block.level === 2).length, 1)
  const ordered = blocks.find((block) => block.type === 'list' && block.ordered)
  assert.ok(ordered && ordered.type === 'list')
  assert.deepEqual(ordered.items, ['有序一', '有序二'])
  const unordered = blocks.find((block) => block.type === 'list' && !block.ordered)
  assert.ok(unordered && unordered.type === 'list')
  assert.equal(unordered.items.length, 2)
  assert.equal(blocks.some((block) => block.type === 'hr'), true)
  assert.equal(blocks.some((block) => block.type === 'heading' && block.level === 3), true)

  const graphite = layoutWechatArticle(md, 'graphite-minimal', '陈知行')
  assert.equal(graphite.title, '示例标题')
  assert.equal(graphite.subtitle, '一句导语引用')
  assert.equal(graphite.themeId, 'graphite-minimal')
  assert.equal(graphite.themeName, '石墨极简')
  assert.equal(graphite.sectionCount, 1)
  assert.equal(graphite.markedCount, 4)
  assert.equal(graphite.authorName, '陈知行')
  assert.equal('html' in graphite, false)
  assert.equal(graphite.blocks.some((block) => block.type === 'heading' && block.level === 1), false)
  assert.equal(graphite.blocks.some((block) => block.type === 'quote'), false)
  const serialized = JSON.stringify(graphite)
  assert.equal(/<section|<p |class=/.test(serialized), false)

  const olive = layoutWechatArticle(md, 'olive-journal', '  ')
  assert.equal(olive.themeName, '橄榄手记')
  assert.equal(olive.authorName, undefined)
  const red = layoutWechatArticle(md, 'red-white')
  assert.equal(red.themeName, '红白色系')
  const fallback = layoutWechatArticle(md, 'not-a-theme')
  assert.equal(fallback.themeId, 'red-white')
  assert.equal(layoutWechatArticle('没有标题也没有导语', 'red-white').title, '未命名文章')
  assert.equal(layoutWechatArticle('没有标题也没有导语', 'red-white').subtitle, '')

  // 行内标记安全拆分：尖括号与事件字样只保留为纯文本 segment
  const segments = splitWechatInline('这里有 **重点** 和 <script>alert(1)</script> 以及 `code`')
  assert.equal(segments.some((segment) => segment.bold && segment.text === '重点'), true)
  assert.equal(segments.some((segment) => !segment.bold && segment.text.includes('<script>alert(1)</script>')), true)
  assert.equal(segments.some((segment) => segment.text.includes('`')), false)
  assert.deepEqual(splitWechatInline('无标记'), [{ text: '无标记', bold: false }])
  assert.deepEqual(splitWechatInline(''), [])
})

test('排版校验：通过时给出章节与重点数量；危险标签 / 事件 / 协议报错，不生成 HTML', () => {
  const draft = buildWechatSkillDraft({ frameworkId: 'opinion', topic: '内容口径' })
  const layout = layoutWechatArticle(draft.markdown, 'red-white', '陈知行')
  const check = validateWechatLayout(layout)
  assert.equal(check.valid, true)
  assert.deepEqual(check.errors, [])
  assert.match(
    wechatLayoutSummary(layout),
    /^排版校验通过：无禁用样式，\d+ 个章节，\d+ 处重点已按「红白色系」主题标记$/,
  )
  assert.equal(layout.sectionCount, 5)
  assert.ok(layout.markedCount >= 2)

  const scriptLayout = layoutWechatArticle('# 标题\n\n正文里有 <script>alert(1)</script> 片段', 'graphite-minimal')
  const scriptCheck = validateWechatLayout(scriptLayout)
  assert.equal(scriptCheck.valid, false)
  assert.ok(scriptCheck.errors.some((error) => error.includes('禁用标签')))
  assert.match(wechatLayoutSummary(scriptLayout), /^排版校验未通过：/)

  const eventLayout = layoutWechatArticle('# 标题\n\n正文里有 <img src=x onerror=alert(1)> 片段', 'red-white')
  const eventCheck = validateWechatLayout(eventLayout)
  assert.equal(eventCheck.valid, false)
  assert.ok(eventCheck.errors.some((error) => error.includes('内联事件')))

  const protocolLayout = layoutWechatArticle('# 标题\n\n[点我](javascript:alert(1))', 'olive-journal')
  const protocolCheck = validateWechatLayout(protocolLayout)
  assert.equal(protocolCheck.valid, false)
  assert.ok(protocolCheck.errors.some((error) => error.includes('危险链接')))

  const styleLayout = layoutWechatArticle('# 标题\n\n<iframe src="x"></iframe>', 'red-white')
  assert.equal(validateWechatLayout(styleLayout).errors.some((error) => error.includes('禁用标签')), true)

  const emptyWarnings = validateWechatLayout(layoutWechatArticle('', 'red-white'))
  assert.equal(emptyWarnings.valid, true)
  assert.ok(emptyWarnings.warnings.includes('缺少 H1 文章标题'))
  assert.ok(emptyWarnings.warnings.includes('正文为空'))

  assert.equal(scriptLayout.blocks.some((block) => block.type === 'paragraph' && block.text.includes('<script>')), true)
  assert.equal(JSON.stringify(layout).includes('dangerously'), false)
})

test('灵感创作示例：长文章与贴图模式、主题 / 模板 / 附件占位数据、变体与样例隔离', () => {
  const brief = createDefaultWechatBrief()
  assert.deepEqual(brief, {
    topic: '',
    audience: '',
    expressionStyle: 'dry_goods',
    length: 'standard',
    imageCount: 3,
    voiceTone: 'professional',
    creativeRequirements: '',
    referenceText: '',
    themeId: 'red-white',
    articleTemplate: 'clean',
    hardCheck: true,
    autoTags: true,
  })
  assert.equal(clampWechatImageCount(0), 1)
  assert.equal(clampWechatImageCount(100), 9)
  assert.equal(clampWechatImageCount(Number.NaN), 3)
  assert.deepEqual(wechatImageIds(3, 0), ['wx-art-desk', 'wx-art-notebook', 'wx-art-table'])
  assert.equal(wechatImageIds(99).length, 9)
  assert.equal(wechatImageIds(9).length, new Set(wechatImageIds(9)).size)
  assert.equal(wechatArtworkById('not-exist').id, WECHAT_ARTWORKS[0].id)

  const article = buildWechatAdvancedDraft({
    brief: { ...brief, topic: '让团队选题更有条理', audience: '小团队内容负责人', referenceText: '先记录受众问题，再整理候选选题。' },
    contentMode: 'article',
  })
  assert.equal(article.images.length, 3)
  assert.equal(article.tags.length, 3)
  assert.match(article.title, /让团队选题更有条理/)
  assert.match(article.summary, /小团队内容负责人/)
  assert.match(article.content, /^> 先记录受众问题/)
  assert.match(article.content, /## 一、先说一个常见处境/)
  assert.match(article.content, /## 三、可以照着做的四个动作/)
  assert.match(article.content, /\*\*只保留一个入口\*\*/)
  assert.match(article.content, /本次为本地虚构示例成稿|本地虚构示例成稿/)
  const articleLayout = layoutWechatArticle(`# ${article.title}\n\n${article.content}`, 'red-white', WECHAT_DEMO_PERSONA.name)
  assert.equal(validateWechatLayout(articleLayout).valid, true)
  assert.equal(articleLayout.sectionCount, 4)
  assert.ok(articleLayout.markedCount >= 3)

  const nine = buildWechatAdvancedDraft({ brief: { ...brief, topic: '九张配图', imageCount: 99 }, contentMode: 'article' })
  assert.equal(nine.images.length, 9)
  assert.equal(new Set(nine.images).size, 9)

  const imageText = buildWechatAdvancedDraft({ brief: { ...brief, topic: '周五小报', audience: '运营新人' }, contentMode: 'image_text' })
  assert.equal(imageText.images.length, 1)
  assert.match(imageText.content, /\*\*先说结论\*\*/)
  assert.match(imageText.content, /本地虚构示例/)
  assert.match(imageText.summary, /运营新人/)
  const stickerLayout = layoutWechatArticle(`# ${imageText.title}\n\n${imageText.content}`, 'olive-journal')
  assert.equal(stickerLayout.subtitle, '')
  assert.equal(stickerLayout.sectionCount, 0)
  assert.ok(stickerLayout.markedCount >= 3)
  assert.equal(validateWechatLayout(stickerLayout).valid, true)
  const projected = wechatPlainText(`# 标题\n\n> 导语\n\n## 小节\n\n**重点**与普通\n\n- 条目一\n- 条目二`)
  assert.equal(projected.includes('#'), false)
  assert.equal(projected.includes('**'), false)
  assert.match(projected, /^标题\n\n导语\n\n小节\n\n重点与普通\n\n· 条目一\n· 条目二$/)

  const noTags = buildWechatAdvancedDraft({ brief: { ...brief, topic: '无标签', autoTags: false, hardCheck: false }, contentMode: 'image_text' })
  assert.deepEqual(noTags.tags, [])
  assert.equal(noTags.content.includes('发布前请核对事实与产品口径'), false)
  assert.match(noTags.content, /自行核对事实/)

  const variants = [0, 1, 2].map((variant) => buildWechatAdvancedDraft({ brief: { ...brief, topic: '统一主题' }, contentMode: 'article', variant }))
  assert.equal(new Set(variants.map((item) => item.title)).size, 3)
  assert.notDeepEqual(variants[0].images, variants[1].images)

  const sampleArticle = buildWechatAdvancedSample('article')
  const sampleSticker = buildWechatAdvancedSample('image_text')
  assert.match(sampleArticle.title, /让团队选题更有条理/)
  assert.match(sampleSticker.content, /先说结论/)
  assert.ok(sampleArticle.content.includes(WECHAT_SAMPLE_MATERIAL) || sampleArticle.content.includes('先记录受众问题'))
  assert.equal(WECHAT_SAMPLE_AUDIENCE, '小团队的内容负责人')
  sampleArticle.tags.push('#本地改动')
  sampleArticle.images.push('wx-local-mutated')
  const freshSample = buildWechatAdvancedSample('article')
  assert.equal(freshSample.tags.includes('#本地改动'), false)
  assert.equal(freshSample.images.includes('wx-local-mutated'), false)
})

test('爆款复刻向导与改写示例：大纲、配图计划、成稿字段、轮换选题与三种改写长度', () => {
  const outline = buildWechatWizardOutline({ benchmarkTitle: '如何把周会缩短一半', templateId: 'editorial-cover' })
  assert.equal(outline.suggestedTitles.length, 3)
  assert.equal(outline.sections.length, 3)
  assert.equal(outline.imagePlans.length, 4)
  assert.equal(outline.imagePlans[0].role, 'cover')
  assert.equal(outline.imagePlans[0].badgeText, '深度长文')
  assert.equal(outline.imagePlans.slice(1).every((plan) => plan.role === 'section'), true)
  assert.ok(outline.suggestedTitles[0].includes('如何把周会缩短一半'))
  assert.ok(outline.hook.includes('如何把周会缩短一半'))

  const noCover = buildWechatWizardOutline({ topic: '主题灵感', templateId: 'clean-no-cover' })
  assert.equal(noCover.imagePlans.length, 4)
  assert.equal(noCover.imagePlans.every((plan) => plan.role === 'section'), true)
  assert.ok(noCover.suggestedTitles[0].includes('主题灵感'))

  const angleOutline = buildWechatWizardOutline({ topic: '选题会', angleTitle: '先写清判断标准', templateId: 'big-opinion' })
  assert.equal(angleOutline.imagePlans[0].badgeText, '强观点')
  assert.ok(angleOutline.sections[1].bodyDraft.includes('先写清判断标准'))

  const result = buildWechatWizardResult({
    outline,
    selectedTitle: '本地选中的长文标题',
    templateId: 'editorial-cover',
    origin: 'benchmark_clone',
    benchmarkTitle: '如何把周会缩短一半',
  })
  assert.equal(result.title, '本地选中的长文标题')
  assert.match(result.content, /以下是|建议|^> 这是「如何把周会缩短一半」/)
  assert.match(result.content, /## 现象：问题不在努力，而在没有共用依据/)
  assert.match(result.content, /## 做法与边界：能照做，也知道何时不适用/)
  assert.equal(result.images.length, 4)
  assert.equal(new Set(result.images).size, 4)
  assert.equal(result.tags.length, 3)
  assert.equal(result.templateName, '编辑式长文头图')
  assert.equal(result.origin, 'benchmark_clone')
  assert.equal(result.benchmarkTitle, '如何把周会缩短一半')
  const resultLayout = layoutWechatArticle(`# ${result.title}\n\n${result.content}`, 'graphite-minimal', '陈知行')
  assert.equal(validateWechatLayout(resultLayout).valid, true)
  assert.equal(resultLayout.sectionCount, 3)

  const ideation = buildWechatWizardResult({ outline: noCover, templateId: 'clean-no-cover', origin: 'topic_ideation', angleTitle: '角度标题' })
  assert.equal(ideation.title, noCover.suggestedTitles[0])
  assert.equal(ideation.angleTitle, '角度标题')
  assert.equal(ideation.templateName, '不生成封面')
  const cfg = createDefaultWechatWizardConfig()
  assert.equal(cfg.wordCount, '500')
  assert.equal(cfg.useEmoji, true)
  assert.equal(cfg.imageResolution, 'standard')
  outline.sections[0].headline = '本地修改'
  assert.notEqual(buildWechatWizardOutline({ benchmarkTitle: '如何把周会缩短一半', templateId: 'editorial-cover' }).sections[0].headline, '本地修改')

  const angles = buildWechatAngles('把选题会开短一点')
  assert.equal(angles.length, 3)
  assert.equal(new Set(angles.map((item) => item.id)).size, 3)
  assert.equal(angles.every((item) => item.title.includes('把选题会开短一点')), true)
  assert.equal(buildWechatAngles('').length, 3)

  assert.equal(pickWechatIdea(0), WECHAT_QUICK_IDEAS[0])
  assert.equal(pickWechatIdea(4), WECHAT_QUICK_IDEAS[0])
  assert.equal(pickWechatIdea(-1), WECHAT_QUICK_IDEAS[3])

  const rewrite = buildWechatRewriteSample('为什么选题会总是超时', '先把决定事项和分歧分开。', 'trust_persona')
  assert.equal(rewrite.styleLabel, '专业人设')
  assert.equal(rewrite.titles.length, 5)
  assert.ok(rewrite.titles[0].includes('为什么选题会总是超时'))
  assert.equal(rewrite.original.body, '先把决定事项和分歧分开。')
  assert.ok(rewrite.rewritten.body.includes('本地固定示例'))
  assert.ok(rewrite.rewritten.body.includes('专业人设'))
  assert.equal(/<script/i.test(rewrite.rewritten.body), false)
  assert.equal(buildWechatRewriteSample('', '', 'unknown' as never).styleId, 'pain_leads')
  assert.ok(buildWechatRewriteSample('', '').titles.every((item) => item.length > 4))
  assert.equal(buildWechatRewriteSample('', '').original.title, '改写前的标题')
})

test('历史样张与历史打开：三条预置覆盖长文 / 贴图、框架与主题；转草稿返回独立副本', () => {
  assert.equal(WECHAT_HISTORY_ITEMS.length, 3)
  assert.equal(new Set(WECHAT_HISTORY_ITEMS.map((item) => item.id)).size, 3)
  assert.equal(WECHAT_HISTORY_ITEMS.some((item) => item.mode === 'article'), true)
  assert.equal(WECHAT_HISTORY_ITEMS.some((item) => item.mode === 'image_text'), true)
  assert.deepEqual(
    [...new Set(WECHAT_HISTORY_ITEMS.map((item) => item.frameworkName))].sort(),
    ['观点深度文', '案例复盘文', '清单盘点文'].sort(),
  )
  for (const item of WECHAT_HISTORY_ITEMS) {
    assert.equal(item.source, 'preset')
    assert.ok(item.title.length > 0)
    assert.ok(item.content.length > 30)
    assert.ok(item.images.length > 0)
    assert.ok(item.tags.length > 0)
    assert.ok(['graphite-minimal', 'olive-journal', 'red-white'].includes(item.themeId))
    const layout = layoutWechatArticle(`# ${item.title}\n\n${item.content}`, item.themeId, WECHAT_DEMO_PERSONA.name)
    assert.equal(validateWechatLayout(layout).valid, true)
    assert.equal(item.meta.includes('预置历史样张'), true)
  }
  const item = WECHAT_HISTORY_ITEMS[0]
  const draft = wechatHistoryItemToDraft(item)
  assert.equal(draft.title, item.title)
  assert.equal(draft.mode, item.mode)
  assert.equal(draft.themeId, item.themeId)
  assert.notEqual(draft.images, item.images)
  assert.notEqual(draft.tags, item.tags)
  draft.images.push('wx-local-mutated')
  draft.tags.push('#本地改动')
  assert.equal(item.images.includes('wx-local-mutated'), false)
  assert.equal(item.tags.includes('#本地改动'), false)
})

test('预览提示：统一标明 UI 预览与未连接真实服务，复制 / 同步 / 保存都不假报成功', () => {
  const notice = wechatPreviewNotice('生成并排版', '本地草稿', { effect: '已载入本地示例成稿并排版', level: 'success' })
  assert.equal(notice.action, '生成并排版')
  assert.equal(notice.target, '本地草稿')
  assert.equal(notice.label, 'UI 预览')
  assert.equal(notice.level, 'success')
  assert.match(notice.text, /已载入本地示例成稿并排版/)
  assert.match(notice.text, /仅作 UI 预览/)
  assert.match(notice.text, /未连接真实服务/)
  assert.match(notice.text, /不会调用模型/)
  assert.match(notice.text, /不写入剪贴板|不会.*复制|复制、写入存储/)
  for (const action of ['一键复制到公众号', '复制 Markdown', '同步草稿', '存为示例历史', '打开示例历史', '本地草稿预览', '取消示例生成']) {
    const row = wechatPreviewNotice(action)
    assert.equal(row.action, action)
    assert.equal(row.label, 'UI 预览')
    assert.match(row.text, /未连接真实服务/)
    assert.equal(/已发布|同步成功|复制成功|上传成功/.test(row.text), false)
  }
  assert.equal(wechatPreviewNotice('步骤提示', undefined, { effect: '请先完成当前步骤', level: 'warn' }).level, 'warn')
})

test('源码边界：页面 / 模型 / 样式不接旧服务、不联网、不写存储、不读盘、不写入剪贴板、不使用危险 HTML', () => {
  const page = readSource('src/features/wechat-article/ui-reference/WechatArticleReferencePage.tsx')
  const model = readSource('src/features/wechat-article/ui-reference/model.ts')
  const css = readSource('src/features/wechat-article/ui-reference/wechat-article-reference.css')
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
    ['old codex helper', /generateWechat|WithCodex/],
    ['external URL in code', /https?:\/\//],
    ['innerHTML assignment', /\.innerHTML\s*=/],
    ['innerHTML read', /\.innerHTML\b/],
    ['insertAdjacentHTML', /insertAdjacentHTML/],
    ['outerHTML', /\.outerHTML\b/],
    ['document.write', /document\.write\s*\(/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `WechatArticleReferencePage.tsx / model.ts 不应出现 ${name}`)
  }
  assert.equal(/https?:\/\//i.test(css), false)
  assert.equal(/@import|url\s*\(/i.test(css), false)
  assert.equal(/type=['"]file['"]/.test(page), false)
  assert.equal(/from ['"]react['"]|from ['"]lucide-react['"]/.test(model), false)

  // 样式作用域：只允许 .wx-ref 根和前缀，不覆盖全局元素
  assert.ok((css.match(/\.wx-ref/g) ?? []).length > 120)
  for (const globalSelector of ['\nbody', '\nhtml', '\n:root', '\n* {', '\n.dark', '\n:where(body', '\nbutton {', '\ninput {']) {
    assert.equal(css.includes(globalSelector), false, `wechat-article-reference.css 不应包含全局选择器 ${globalSelector.trim()}`)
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
      assert.ok(part.startsWith('.wx-ref'), `样式选择器必须以 .wx-ref 开头：${part}`)
    }
  }
  const keyframeNames = [...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((match) => match[1])
  assert.ok(keyframeNames.length > 0)
  for (const name of keyframeNames) assert.ok(name.startsWith('wx-ref-'), `关键帧名称需带作用域：${name}`)

  // 正文解析与排版只返回结构化数据，不生成 html 字段
  const layout = layoutWechatArticle(buildWechatSkillDraft().markdown, 'red-white')
  assert.equal(Object.prototype.hasOwnProperty.call(layout, 'html'), false)
  assert.equal(Object.keys(layout).includes('html'), false)
})

test('页面结构与关键文案：三模式、快捷排版结果、本地草稿预览、向导、预览编辑、历史与空态齐全', () => {
  const page = readSource('src/features/wechat-article/ui-reference/WechatArticleReferencePage.tsx')
  const model = readSource('src/features/wechat-article/ui-reference/model.ts')
  for (const modelText of [
    'wechat-article-workflow',
    '观点深度文',
    '干货教程文',
    '案例复盘文',
    '清单盘点文',
    '随笔手记文',
    '产品解读文',
    '石墨极简',
    '橄榄手记',
    '红白色系',
    '排版校验通过：无禁用样式',
    'AI生成',
    '未连接真实服务',
  ]) {
    assert.ok(model.includes(modelText), `model.ts 缺少预期样例或提示：${modelText}`)
  }
  const required = [
    'export default function WechatArticleReferencePage',
    "import './wechat-article-reference.css'",
    "from './model.ts'",
    '快捷创作',
    '爆款复刻',
    '灵感创作',
    '产品记忆',
    '自动匹配',
    '内容 Skill',
    '排版 Skill',
    '上传 Skill 文件',
    '恢复内置',
    'gzh-design',
    '上传资料',
    '没有想法？让 AI 帮我选',
    '内容框架',
    '排版主题',
    '生成并排版',
    '本地草稿预览',
    '本地草稿（仅供排版预览；正式生成请使用 Skill）',
    '一键复制到公众号',
    '排版预览',
    '查看 Markdown 原文',
    '复制 Markdown',
    '还没有公众号示例结果',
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
    '生成长文',
    '我想写的主题或灵感',
    '核心表达风格',
    '更多创作定制与受众偏好',
    '微信排版主题色调',
    '排版样式模板',
    '附件（示例占位）',
    '添加示例附件',
    '智能改写',
    '查看改写示例对比',
    '填入示例成稿',
    '还没有成稿',
    '全部重新生成',
    '生成图片',
    '贴图模式',
    '长文章',
    '微信',
    '网页',
    '电脑',
    '手机',
    '同步草稿',
    '存为示例历史',
    '历史记录',
    '清空示例历史',
    '暂无可展示的历史作品',
    '恢复示例历史',
    'role="status"',
    'aria-live="polite"',
    'UI 预览',
  ]
  for (const text of required) {
    assert.ok(page.includes(text), `WechatArticleReferencePage.tsx 缺少预期内容：${text}`)
  }
  assert.equal(/from ['"][^'"]*services/.test(page), false)
  assert.equal(/from ['"][^'"]*WechatArticlePage/.test(page), false)
  assert.equal(/<input[^>]*type=["']file/.test(page), false)
  assert.equal(/\.innerHTML/.test(page), false)
})
