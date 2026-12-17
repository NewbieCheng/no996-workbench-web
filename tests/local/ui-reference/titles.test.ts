import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import * as model from '../../../src/features/titles/ui-reference/model.ts'
import * as shared from '../../../src/local/ui-reference/index.ts'

/* -------------------------------------------------------------------------- */
/* 辅助                                                                        */
/* -------------------------------------------------------------------------- */

const ROOT = process.cwd()
const FEATURE_DIR = 'src/features/titles/ui-reference'
const PAGE = `${FEATURE_DIR}/TitlesReferencePage.tsx`
const MODEL = `${FEATURE_DIR}/model.ts`
const CSS = `${FEATURE_DIR}/titles-reference.css`

function read(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function importSpecifiers(source: string): string[] {
  const cleaned = stripComments(source)
  return [...cleaned.matchAll(/(?:from|import)\s*['"]([^'"]+)['"]/g)].map((match) => match[1]!)
}

function apply(state: model.TitlesState, ...actions: model.TitlesAction[]): model.TitlesState {
  return actions.reduce((current, action) => model.titlesReducer(current, action), state)
}

function cssSelectors(css: string): string[] {
  let source = stripComments(css)
  source = source.replace(/@keyframes\s+[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  source = source.replace(/@(?:media|container)[^{]+\{/g, '')
  const selectors: string[] = []
  for (const match of source.matchAll(/([^{}]+)\{/g)) {
    const prelude = match[1]!.trim()
    if (!prelude || prelude.startsWith('@')) continue
    for (const part of prelude.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  return selectors
}

function snapshotOfFixtures(): unknown {
  return structuredClone({
    titleExamples: model.titleExamples,
    titleTemplates: model.titleTemplates,
    sampleMaterials: model.SAMPLE_MATERIALS,
    stages: model.TITLE_STAGES,
    aiUsage: model.AI_ASSISTANT_USAGE,
  })
}

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import TitlesReferencePage from './src/features/titles/ui-reference/TitlesReferencePage.tsx'",
        'export { createElement, renderToStaticMarkup, TitlesReferencePage }',
      ].join('\n')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'titles-reference-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'titles-reference-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-titles-reference-${process.pid}-${Date.now()}.cjs`)
      writeFileSync(outfile, result.outputFiles[0]!.text, 'utf8')
      try {
        return createRequire(import.meta.url)(outfile)
      } finally {
        try {
          unlinkSync(outfile)
        } catch {
          /* 临时文件清理失败不影响断言 */
        }
      }
    })()
  }
  return bundlePromise
}

async function render(state?: model.TitlesState): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = {}
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.TitlesReferencePage, props)) as string
}

function titlesOfExample(example: (typeof model.titleExamples)[number]): string[] {
  return [...new Set(Object.values(example.titles))]
}

/* -------------------------------------------------------------------------- */
/* 纯模型：补丁 06 的示例、模板与平台                                            */
/* -------------------------------------------------------------------------- */

test('U8 标题示例与模板对齐补丁 06：3 组示例、12 个句式、4 个分组与 4 个平台选项', () => {
  assert.deepEqual([...model.PLATFORM_OPTIONS], ['小红书', '抖音', '公众号', '视频号'])
  assert.equal(model.PLATFORM_OPTIONS.includes('小红书'), true)
  assert.equal(model.PLATFORM_OPTIONS.includes('视频号'), true)
  assert.equal(model.PLATFORM_OPTIONS.includes('B站'), false)
  assert.equal(model.maxCharsOf('抖音'), 30)
  assert.equal(model.maxCharsOf('小红书'), 20)
  assert.equal(model.maxCharsOf('公众号'), 32)
  assert.equal(model.maxCharsOf('B站'), 40)
  assert.equal(model.maxCharsOf('视频号'), 30)
  assert.equal(model.maxCharsOf('知乎'), 40)
  assert.deepEqual([...model.TITLE_TEMPLATE_GROUPS], ['全部', '提问', '避坑', '实用', '反差'])

  assert.equal(model.titleExamples.length, 3)
  assert.deepEqual(
    model.titleExamples.map((example) => [example.audience, example.topic, example.platform, example.tone]),
    [
      ['企业老板', 'AI超级助理', '小红书', 50],
      ['个人IP', 'AI写朋友圈', '公众号', 45],
      ['大健康创业者', '短视频选题', '抖音', 55],
    ],
  )
  for (const example of model.titleExamples) {
    assert.equal(Object.keys(example.titles).length, 12)
    assert.equal(titlesOfExample(example).length, 12)
    assert.ok(example.focus.length > 10)
    assert.equal(model.findTitleExample(` ${example.topic} `, ` ${example.audience} `), example)
    const cards = model.templatesFor(example.topic, example.audience)
    assert.equal(cards.length, 12)
    assert.equal(new Set(cards.map((card) => card.pattern)).size, 12)
    for (const card of cards) {
      assert.equal(card.pattern, example.titles[card.id])
      const title = model.previewTitle(card.pattern, example.topic, example.audience)
      assert.equal(title, card.pattern)
      assert.ok(title.length <= model.maxCharsOf(example.platform), `${example.topic}/${card.id} 超长：${title}`)
      // 示例之间不串词。
      assert.doesNotMatch(title, /穿搭|减脂|厨房|水煮肉片|上班族|【主题】/)
      const drafts = model.exampleDrafts(example.topic, example.audience, card.id)
      assert.ok(drafts)
      assert.equal(drafts.length, 6)
      assert.equal(new Set(drafts.map((item) => item.pattern)).size, 6)
      assert.equal(drafts[1]?.id, card.id)
      assert.equal(model.previewTitle(drafts[1]!.pattern, example.topic, example.audience), title)
    }
  }
  // 三个示例互不混用主题词。
  assert.deepEqual(model.titleExamples.map((example) => titlesOfExample(example)[0]), [
    '老板用AI超级助理，先教它什么？',
    '想让AI写得像你，先给它看哪条朋友圈？',
    '大健康老板，第一条视频拍什么？',
  ])

  assert.equal(model.titleTemplates.length, 12)
  assert.deepEqual(
    model.titleTemplates.map((template) => template.id),
    ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12'],
  )
  assert.deepEqual(
    [...new Set(model.titleTemplates.map((template) => template.group))].sort(),
    ['反差', '实用', '提问', '避坑'].sort(),
  )
  assert.equal(new Set(model.titleTemplates.map((template) => template.name)).size, 12)
  assert.equal(new Set(model.titleTemplates.map((template) => template.pattern)).size, 12)

  // 占位符替换与空值回退。
  assert.equal(
    model.previewTitle('{主题}，{人群}从哪入手？', '产品摄影', '摄影师'),
    '产品摄影，摄影师从哪入手？',
  )
  assert.equal(model.previewTitle('给{人群}的{主题}入门清单', '', ''), '给【人群】的【主题】入门清单')
  assert.equal(model.previewTitle('没有占位符的句式', '主题', '人群'), '没有占位符的句式')

  // 用户自填的受众和主题仍然使用通用模板。
  assert.equal(model.findTitleExample('短视频选题流程', '新手博主'), undefined)
  assert.equal(model.exampleDrafts('产品摄影', '摄影师'), undefined)
  const generic = model.templatesFor('产品摄影', '摄影师')
  assert.equal(generic.length, 12)
  assert.equal(generic[0]?.pattern, '{主题}，{人群}从哪入手？')
  assert.equal(model.previewTitle(generic[0]!.pattern, '产品摄影', '摄影师'), '产品摄影，摄影师从哪入手？')

  // 分组过滤。
  assert.equal(model.visibleTemplates('产品摄影', '摄影师', '全部').length, 12)
  assert.equal(model.visibleTemplates('产品摄影', '摄影师', '提问').length, 3)
  assert.equal(model.visibleTemplates('产品摄影', '摄影师', '避坑').length, 3)
  assert.equal(model.visibleTemplates('产品摄影', '摄影师', '实用').length, 3)
  assert.equal(model.visibleTemplates('产品摄影', '摄影师', '反差').length, 3)
  assert.ok(model.visibleTemplates('产品摄影', '摄影师', '提问').every((item) => item.group === '提问'))

  // 默认选中模板为 T08（当未指定时），第六条候选里始终保留选中的句式。
  const defaultDrafts = model.exampleDrafts('AI超级助理', '企业老板')
  assert.deepEqual(defaultDrafts?.map((item) => item.id), ['T01', 'T08', 'T02', 'T03', 'T04', 'T05'])
  const pickedDrafts = model.exampleDrafts('AI超级助理', '企业老板', 'T01')
  assert.deepEqual(pickedDrafts?.map((item) => item.id), ['T02', 'T01', 'T03', 'T04', 'T05', 'T06'])
  assert.equal(model.exampleDrafts('AI超级助理', '企业老板', 'T99')?.[1]?.id, 'T08')

  // 示例背景：来自补丁 04 的 AI超级助理 usage，可被关闭；非示例主题不注入。
  const context = model.productContextFor('AI超级助理', '企业老板')
  assert.ok(context)
  assert.ok(context.startsWith('AI超级助理 · 内容创作\n'))
  assert.ok(context.includes('从企业老板的角度'))
  assert.ok(context.includes('目前主打内容创作，面向企业老板、创业者、个人 IP 创作者和业务负责人'))
  assert.equal(model.productContextFor('AI超级助理', '企业老板', false), undefined)
  assert.equal(model.productContextFor('产品摄影', '摄影师'), undefined)
  assert.equal(model.findTitleExample('AI超级助理', '大健康创业者'), undefined)

  assert.equal(model.SAMPLE_MATERIALS.length, 3)
  assert.ok(model.SAMPLE_MATERIALS.every((sample) => sample.label.includes('示例')))
  assert.equal(model.TITLE_STAGES.length, 8)
  assert.deepEqual(
    model.TITLE_STAGES.map((stage) => stage.roleName),
    ['理解员', '句式库', '取词员', '写手', '硬校验', '评审', '编辑', '选优'],
  )
  assert.deepEqual(
    [0, 33, 34, 66, 67, 100].map((tone) => model.toneLabel(tone)),
    ['克制', '克制', '抓人', '抓人', '犀利', '犀利'],
  )
})

test('U8 未保存的共享示例与模板在多次构建中保持不变', () => {
  const before = snapshotOfFixtures()
  model.buildSamplePayload({
    audience: '企业老板',
    topic: 'AI超级助理',
    platform: '小红书',
    toneIntensity: 50,
    templateId: 'T01',
  })
  model.templatesFor('AI超级助理', '企业老板')
  model.exampleDrafts('AI超级助理', '企业老板', 'T01')
  assert.deepEqual(snapshotOfFixtures(), before)
})

/* -------------------------------------------------------------------------- */
/* 纯模型：示例候选生成、演示数据与 Markdown                                     */
/* -------------------------------------------------------------------------- */

test('U8 生成示例为 6 条虚构候选：示例命中、模板/平台覆盖、Pareto 与改写轨迹', () => {
  const input: model.UserInputSpec = {
    audience: '企业老板',
    topic: 'AI超级助理',
    platform: '小红书',
    toneIntensity: 50,
    templateId: 'T01',
    supplement: '账号名称统一为 AI超级助理（示例）',
    materialIds: ['material-case'],
    productContext: model.productContextFor('AI超级助理', '企业老板'),
  }
  const frozenInput = structuredClone(input)
  const payload = model.buildSamplePayload(input)
  assert.deepEqual(input, frozenInput)
  assert.deepEqual(model.buildSamplePayload(input), payload)

  assert.equal(payload.usedMock, true)
  assert.equal(payload.run, null)
  assert.equal(payload.candidates.length, 6)
  assert.equal(new Set(payload.candidates.map((candidate) => candidate.title)).size, 6)
  assert.deepEqual(payload.candidates.map((candidate) => candidate.rank), [1, 2, 3, 4, 5, 6])
  assert.deepEqual(payload.candidates.map((candidate) => candidate.id), [1, 2, 3, 4, 5, 6])
  assert.equal(payload.candidates.filter((candidate) => candidate.isRecommended).length, 1)
  assert.equal(payload.candidates[0]?.isRecommended, true)
  assert.equal(payload.candidates[0]?.isParetoOptimal, true)
  assert.deepEqual(
    payload.candidates.map((candidate) => candidate.isParetoOptimal),
    [true, true, false, true, false, false],
  )
  for (const candidate of payload.candidates) {
    assert.equal(candidate.charCount, candidate.title.length)
    assert.equal(candidate.maxCharCount, 20)
    assert.ok(candidate.score > 40 && candidate.score < 100)
    assert.ok(candidate.ctr > 0 && candidate.ctr < 20)
    assert.ok(candidate.credibility >= 40 && candidate.credibility <= 100)
    assert.ok(candidate.rounds.length >= 1)
    assert.ok(candidate.formulaName.length > 0)
    assert.ok(candidate.sourceTag.length > 0)
  }
  // 选中的 T01 是第二条候选，标题是示例里为 T01 写好的那一句。
  assert.equal(payload.candidates[1]?.title, '老板用AI超级助理，先教它什么？')
  assert.equal(payload.candidates[1]?.formulaName, '从哪开始')
  assert.equal(payload.candidates[1]?.sourceTag, '四海大脑 · 提问')
  // 未选模板时默认把 T08 放在第二条。
  const withoutTemplate = model.buildSamplePayload({ ...input, templateId: undefined })
  assert.equal(withoutTemplate.candidates[1]?.title, 'AI总写错卖点？先查它用的哪版资料')
  assert.equal(withoutTemplate.candidates[1]?.formulaName, '容易忽略')
  // 第一条候选保留了 3 轮改写轨迹，其余只有终稿。
  const first = payload.candidates[0]!
  assert.deepEqual(first.rounds.map((round) => round.round), [1, 2, 3])
  assert.ok(first.rounds[0]?.issue?.includes('结尾缺少明确'))
  assert.ok(first.rounds[0]?.improvement?.includes('具体、可执行'))
  assert.ok((first.rounds[0]?.score ?? 0) < first.score)
  assert.ok((first.rounds[1]?.score ?? 0) < first.score)
  assert.equal(first.rounds[2]?.title, first.title)
  assert.equal(payload.candidates[1]?.rounds.length, 1)

  assert.deepEqual(payload.requirement, {
    theme: 'AI超级助理',
    audience: '企业老板',
    painPoints: 'AI超级助理缺少可执行的方法与判断标准',
    goal: '点击',
    platform: '小红书',
    toneIntensity: 50,
  })
  assert.equal(payload.formulas.length, 6)
  assert.deepEqual(payload.formulas.slice(0, 2).map((formula) => formula.id), ['T02', 'T01'])
  assert.ok(payload.formulas.every((formula) => formula.sourceTag.startsWith('四海大脑 · ')))
  assert.ok(payload.formulas.every((formula) => formula.applicablePlatforms[0] === '小红书'))
  assert.ok(payload.formulas[1]?.templateWords.includes('老板用AI超级助理，先教它什么？'))
  assert.equal(payload.evidence.length, 1)
  assert.ok(payload.evidence[0]?.includes('演示检索'))
  assert.ok(payload.evidence[0]?.includes('未联网'))
  assert.ok(payload.evidence[0]?.includes('不可作为事实依据'))
  assert.equal(payload.hardCheck.pass, true)
  assert.deepEqual(payload.hardCheck.hits, [])
  assert.equal(payload.hardCheck.charCount, first.charCount)
  assert.deepEqual(payload.review.rounds.map((round) => round.round), [1, 2])
  assert.equal(payload.review.rounds[0]?.mustFixCount, 1)
  assert.equal(payload.review.rounds[1]?.mustFixCount, 0)
  assert.equal(payload.review.items.length, 6)
  assert.ok(payload.review.items.every((item) => item.mustFix === false))
  assert.equal(payload.input.audience, '企业老板')
  assert.equal(payload.input.topic, 'AI超级助理')
  assert.equal(payload.input.platform, '小红书')
  assert.equal(payload.input.toneIntensity, 50)
  assert.equal(payload.input.templateId, 'T01')
  assert.equal(payload.input.supplement, '账号名称统一为 AI超级助理（示例）')
  assert.deepEqual(payload.input.materialIds, ['material-case'])
  assert.ok(payload.input.productContext?.includes('AI超级助理 · 内容创作'))
  assert.equal(model.recommendedCandidate(payload)?.id, 1)
  assert.equal(model.recommendedCandidate(null), null)

  // 相同输入再构建一次得到深相等结果；修改一次结果不影响下一次。
  const firstTitle = first.title
  payload.candidates[0]!.title = '被改写'
  payload.candidates.push({ ...first })
  assert.equal(model.buildSamplePayload(input).candidates.length, 6)
  assert.equal(model.buildSamplePayload(input).candidates[0]?.title, firstTitle)
})

test('U8 通用主题使用通用句式；选中模板进入第二候选；超长时硬校验给出提示', () => {
  const payload = model.buildSamplePayload({
    audience: '摄影师',
    topic: '产品摄影',
    platform: '视频号',
    toneIntensity: 75,
    templateId: 'T06',
  })
  assert.equal(payload.candidates.length, 6)
  assert.equal(payload.candidates[0]?.title, '产品摄影实用指南：先把这几条理清')
  assert.equal(payload.candidates[1]?.title, '产品摄影，跟着这几步试一次')
  assert.equal(payload.candidates[1]?.formulaName, '分步上手')
  assert.equal(payload.candidates[1]?.sourceTag, '内置句式库')
  assert.equal(payload.candidates[2]?.title, '写给摄影师的产品摄影参考建议')
  assert.ok(payload.candidates.every((candidate) => !candidate.title.includes('AI超级助理')))
  assert.ok(payload.candidates.every((candidate) => candidate.maxCharCount === 30))
  assert.ok(payload.formulas.every((formula) => formula.sourceTag === '内置句式库'))
  assert.equal(payload.formulas[1]?.id, 'T06')
  assert.ok(payload.formulas[1]?.templateWords.includes('{主题}，跟着这几步试一次'))
  assert.equal(payload.input.productContext, undefined)
  assert.equal(payload.hardCheck.pass, true)

  // 更高语气强度会让示例分数提高（确定性 ±2）。
  const gentle = model.buildSamplePayload({
    audience: '摄影师',
    topic: '产品摄影',
    platform: '视频号',
    toneIntensity: 20,
  })
  assert.ok((payload.candidates[0]?.score ?? 0) > (gentle.candidates[0]?.score ?? 0))
  assert.equal(gentle.candidates[1]?.title, '大多数人做产品摄影都忽视了这一步')

  // 小红书 20 字上限：过长的主题会触发硬校验失败项。
  const longTopic = '一个非常非常长的主题名称用来验证平台字数上限是否生效'
  const overflow = model.buildSamplePayload({
    audience: '想系统学习内容创作的职场新人',
    topic: longTopic,
    platform: '小红书',
    toneIntensity: 50,
  })
  assert.equal(overflow.hardCheck.pass, false)
  assert.ok(overflow.hardCheck.hits.length >= 1)
  assert.ok(overflow.hardCheck.hits[0]?.label.includes('超出平台字数上限'))
  assert.ok(overflow.hardCheck.hits[0]?.detail.includes('小红书'))
  assert.ok(overflow.hardCheck.hits[0]?.detail.includes('20 字上限'))
  assert.ok(overflow.hardCheck.hits[0]?.detail.includes('示例'))
  assert.equal(
    overflow.hardCheck.hits.every((hit) => typeof hit.segmentId === 'number'),
    true,
  )

  // Markdown 预览：标题、元信息、首选、全部候选、轮次与硬校验；不含真实外链。
  const markdown = model.buildTitleMarkdown(payload)
  assert.ok(markdown.startsWith('# 爆款标题 · 产品摄影\n'))
  assert.ok(markdown.includes('> 演示：'))
  assert.ok(markdown.includes('- 受众：摄影师'))
  assert.ok(markdown.includes('- 主题：产品摄影'))
  assert.ok(markdown.includes('- 平台：视频号'))
  assert.ok(markdown.includes('- 标题模板：T06'))
  assert.ok(markdown.includes('## 首选推荐'))
  assert.ok(markdown.includes('## 全部候选'))
  assert.ok(markdown.includes('| 排名 | 标题 | 句式 | 字数 | 预估点击率 | 可信度 | 综合分 | 最优曲线 |'))
  assert.ok(markdown.includes(payload.candidates[0]!.title))
  assert.ok(markdown.includes('## 改写轨迹'))
  assert.ok(markdown.includes('第 1 轮：'))
  assert.ok(markdown.includes('## 合规硬校验'))
  assert.ok(markdown.includes('- 通过（字数、违禁词、绝对化用语、无依据数字均已检查；示例数据）'))
  assert.ok(markdown.includes('## 迭代轮次'))
  assert.ok(markdown.includes('UI 预览 · 仅在当前页面内展示'))
  assert.equal(/https?:\/\//.test(markdown), false)
  const failedMarkdown = model.buildTitleMarkdown(overflow)
  assert.ok(failedMarkdown.includes('超出平台字数上限'))
  assert.equal(failedMarkdown.includes('- 通过（字数、违禁词'), false)

  // 示例的 12 个模板都能进入“第二条候选”，且标题都来自示例且不超平台上限。
  for (const example of model.titleExamples) {
    const cards = model.templatesFor(example.topic, example.audience)
    for (const card of cards) {
      const one = model.buildSamplePayload({
        audience: example.audience,
        topic: example.topic,
        platform: example.platform,
        toneIntensity: example.tone,
        templateId: card.id,
      })
      assert.equal(one.candidates.length, 6)
      assert.equal(new Set(one.candidates.map((candidate) => candidate.title)).size, 6)
      assert.equal(one.candidates[1]?.title, example.titles[card.id])
      assert.equal(one.hardCheck.pass, true, `${example.topic}/${card.id}`)
    }
  }
})

/* -------------------------------------------------------------------------- */
/* 纯模型：初始状态、选择器与互不污染                                            */
/* -------------------------------------------------------------------------- */

test('U8 标题初始状态确定且与共享示例隔离；示例历史含 2 条成功与 1 条失败', () => {
  const before = snapshotOfFixtures()
  const first = model.createInitialTitlesState()
  const second = model.createInitialTitlesState()
  assert.deepEqual(first, second)
  assert.equal(first.audience, '企业老板')
  assert.equal(first.topic, 'AI超级助理')
  assert.equal(first.platform, '小红书')
  assert.equal(first.toneIntensity, 50)
  assert.equal(first.supplement, '')
  assert.equal(first.templateId, undefined)
  assert.deepEqual(first.materialIds, [])
  assert.equal(first.productContextEnabled, true)
  assert.equal(first.pageView, 'work')
  assert.equal(first.historyLayout, 'cards')
  assert.equal(first.resultView, 'list')
  assert.equal(first.templateGroup, '全部')
  assert.equal(first.templatesOpen, true)
  assert.equal(first.busy, false)
  assert.equal(first.stageIndex, 0)
  assert.equal(first.error, null)
  assert.equal(first.fatalError, null)
  assert.equal(first.payload, null)
  assert.equal(first.selectedCandidateId, null)
  assert.equal(first.notice, null)
  assert.equal(first.chartZoomed, false)
  assert.equal(first.canvasOpen, false)
  assert.equal(first.nextHistorySeq, 1)

  assert.equal(first.history.length, 3)
  assert.deepEqual(first.history.map((item) => item.kind), ['success', 'success', 'failure'])
  assert.equal(first.history[0]?.id, 'history-seed-1')
  assert.equal(first.history[0]?.input.templateId, 'T01')
  assert.equal(first.history[0]?.input.materialIds[0], 'material-case')
  assert.equal(first.history[0]?.payload?.candidates.length, 6)
  assert.equal(first.history[0]?.payload?.candidates[1]?.title, '老板用AI超级助理，先教它什么？')
  assert.equal(first.history[1]?.input.audience, '个人IP')
  assert.equal(first.history[1]?.input.topic, 'AI写朋友圈')
  assert.equal(first.history[1]?.input.platform, '公众号')
  assert.equal(first.history[1]?.payload?.candidates.length, 6)
  assert.equal(first.history[2]?.input.audience, '大健康创业者')
  assert.equal(first.history[2]?.input.platform, '抖音')
  assert.ok(first.history[2]?.error?.includes('演示检索未返回结果'))
  assert.equal(first.history[2]?.payload, undefined)

  // 深隔离：两个初始状态的嵌套对象不共享；改动页面副本不影响共享只读样例。
  assert.notEqual(first.history, second.history)
  assert.notEqual(first.history[0], second.history[0])
  assert.notEqual(first.history[0]?.payload, second.history[0]?.payload)
  const originalFirstTitle = first.history[0]?.payload?.candidates[0]?.title
  first.history[0]!.payload!.candidates[0]!.title = '被改写'
  first.history[0]!.input.audience = '被改写'
  first.materialIds.push('mutated')
  first.templateGroup = '提问'
  assert.equal(second.history[0]?.payload?.candidates[0]?.title, originalFirstTitle)
  assert.equal(second.history[0]?.input.audience, '企业老板')
  assert.deepEqual(second.materialIds, [])
  assert.equal(second.templateGroup, '全部')
  assert.deepEqual(snapshotOfFixtures(), before)
  const fresh = model.createInitialTitlesState()
  assert.equal(fresh.history[0]?.payload?.candidates[0]?.title, originalFirstTitle)
  assert.equal(fresh.history[0]?.input.audience, '企业老板')
  assert.equal(model.titleExamples[0]?.audience, '企业老板')
  assert.equal(model.titleExamples[0]?.topic, 'AI超级助理')

  // 选择器（用未被上面故意改写的 second 验证）。
  assert.equal(model.materialFilledCount(second), 1)
  assert.equal(model.productContextOfState(second)?.startsWith('AI超级助理 · 内容创作'), true)
  assert.equal(model.selectedTemplate(second), undefined)
  assert.equal(model.isPayloadStale(second), false)
  const matching = { ...second, ...second.history[0]!.input, payload: second.history[0]!.payload! }
  assert.equal(model.isPayloadStale(matching), false)
})

/* -------------------------------------------------------------------------- */
/* 纯模型：表单、示例、模板、素材与产品背景                                      */
/* -------------------------------------------------------------------------- */

test('U8 表单编辑、套用示例、模板选择/分组、素材与产品背景切换可纯状态验证', () => {
  const initial = model.createInitialTitlesState()
  assert.equal(apply(initial, { type: 'set-audience', value: '新受众' }).audience, '新受众')
  assert.equal(apply(initial, { type: 'set-topic', value: '新主题' }).topic, '新主题')
  assert.equal(apply(initial, { type: 'set-platform', value: '视频号' }).platform, '视频号')
  assert.equal(apply(initial, { type: 'set-tone', value: 80 }).toneIntensity, 80)
  assert.equal(apply(initial, { type: 'set-tone', value: 500 }).toneIntensity, 100)
  assert.equal(apply(initial, { type: 'set-tone', value: -5 }).toneIntensity, 0)
  assert.equal(apply(initial, { type: 'set-supplement', value: '补充' }).supplement, '补充')
  assert.equal(apply(initial, { type: 'set-page-view', view: 'history' }).pageView, 'history')
  assert.equal(apply(initial, { type: 'set-history-layout', layout: 'list' }).historyLayout, 'list')
  assert.equal(apply(initial, { type: 'set-result-view', view: 'chart' }).resultView, 'chart')
  assert.equal(
    model.titlesReducer(initial, { type: 'set-page-view', view: 'work' }),
    initial,
  )

  // 套用示例：第 2 个示例的受众/主题/平台/语气一并带入，并更新背景。
  const example = apply(initial, { type: 'apply-example', topic: 'AI写朋友圈' })
  assert.equal(example.audience, '个人IP')
  assert.equal(example.topic, 'AI写朋友圈')
  assert.equal(example.platform, '公众号')
  assert.equal(example.toneIntensity, 45)
  assert.equal(example.notice?.action, '套用示例')
  assert.ok(example.notice?.text.includes('UI 预览'))
  assert.ok(model.productContextOfState(example)?.includes('用AI超级助理写朋友圈'))
  assert.equal(apply(initial, { type: 'apply-example', topic: '不存在的示例' }), initial)
  const example3 = apply(initial, { type: 'apply-example', topic: '短视频选题' })
  assert.equal(example3.audience, '大健康创业者')
  assert.equal(example3.platform, '抖音')
  assert.equal(example3.toneIntensity, 55)

  // 模板：选择、再次选择取消、显式 undefined 取消、分组与折叠。
  const selected = apply(initial, { type: 'select-template', id: 'T03' })
  assert.equal(selected.templateId, 'T03')
  assert.equal(model.selectedTemplate(selected)?.name, '人群清单')
  assert.equal(selected.notice?.action, '选择标题模板')
  assert.ok(selected.notice?.text.includes('标题模板'))
  const toggledOff = apply(selected, { type: 'select-template', id: 'T03' })
  assert.equal(toggledOff.templateId, undefined)
  assert.ok(toggledOff.notice?.text.includes('恢复默认的通用句式'))
  assert.equal(apply(selected, { type: 'select-template' }).templateId, undefined)
  assert.equal(apply(initial, { type: 'select-template', id: 'T99' }), initial)
  const grouped = apply(initial, { type: 'set-template-group', group: '提问' })
  assert.equal(grouped.templateGroup, '提问')
  assert.equal(grouped.templatesOpen, true)
  assert.equal(apply(grouped, { type: 'toggle-templates', open: false }).templatesOpen, false)
  assert.equal(apply(grouped, { type: 'toggle-templates' }).templatesOpen, false)
  assert.equal(apply(initial, { type: 'toggle-templates' }).templatesOpen, false)
  assert.equal(apply(initial, { type: 'toggle-templates', open: false }).templatesOpen, false)
  assert.equal(model.visibleTemplates(grouped.topic, grouped.audience, grouped.templateGroup).length, 3)

  // 素材与产品背景：materialFilledCount 会随补充文本、素材与背景变化。
  const withMaterial = apply(initial, { type: 'toggle-material', id: 'material-case' })
  assert.deepEqual(withMaterial.materialIds, ['material-case'])
  assert.equal(model.materialFilledCount(withMaterial), 2)
  assert.equal(withMaterial.notice?.action, '选择示例素材')
  assert.ok(withMaterial.notice?.text.includes('不会被真实解析或上传'))
  const withoutMaterial = apply(withMaterial, { type: 'toggle-material', id: 'material-case' })
  assert.deepEqual(withoutMaterial.materialIds, [])
  assert.equal(withoutMaterial.notice?.action, '移除示例素材')
  assert.equal(apply(withMaterial, { type: 'toggle-material', id: 'nope' }), withMaterial)
  const filled = apply(withMaterial, { type: 'set-supplement', value: '粘贴的额外约束' })
  assert.equal(model.materialFilledCount(filled), 3)
  const noContext = apply(filled, { type: 'toggle-product-context' })
  assert.equal(noContext.productContextEnabled, false)
  assert.equal(model.productContextOfState(noContext), undefined)
  assert.equal(model.materialFilledCount(noContext), 2)
  assert.equal(noContext.notice?.action, '切换 AI 助手背景')
  assert.ok(noContext.notice?.text.includes('AI超级助理'))
  assert.equal(apply(noContext, { type: 'toggle-product-context' }).productContextEnabled, true)

  // 重置：清空输入与结果，但保留示例历史。
  const afterReset = apply(filled, { type: 'reset-form' })
  assert.equal(afterReset.audience, '')
  assert.equal(afterReset.topic, '')
  assert.equal(afterReset.platform, '小红书')
  assert.equal(afterReset.toneIntensity, 50)
  assert.equal(afterReset.supplement, '')
  assert.equal(afterReset.templateId, undefined)
  assert.deepEqual(afterReset.materialIds, [])
  assert.equal(afterReset.payload, null)
  assert.equal(afterReset.pageView, 'work')
  assert.equal(afterReset.history.length, 3)
  assert.equal(afterReset.notice?.action, '重置创作表单')
  // 清空后点击生成被表单校验拦住。
  const blocked = apply(afterReset, { type: 'generate-start' })
  assert.equal(blocked.error, '请先填写受众与主题。')
  assert.equal(blocked.busy, false)
  assert.equal(blocked.payload, null)
  assert.ok(blocked.notice?.text.includes('请先填写受众与主题'))
  // 只填一项也会被拦住。
  const half = apply(initial, { type: 'set-audience', value: '' }, { type: 'generate-start' })
  assert.equal(half.error, '请先填写受众与主题。')
  assert.equal(half.busy, false)
  assert.equal(apply(half, { type: 'set-audience', value: '新受众' }).error, null)
})

/* -------------------------------------------------------------------------- */
/* 纯模型：生成、阶段、失败、重试、候选与历史                                     */
/* -------------------------------------------------------------------------- */

test('U8 生成流程：校验 → 8 阶段进度 → 示例候选 → 历史；失败与重试可验证', () => {
  let state = model.createInitialTitlesState()
  state = apply(state, { type: 'generate-start' })
  assert.equal(state.busy, true)
  assert.equal(state.stageIndex, 0)
  assert.equal(state.payload, null)
  assert.equal(state.error, null)
  assert.equal(state.fatalError, null)
  assert.equal(state.submittedLabel, '刚刚（示例）')
  assert.ok(state.notice?.text.includes('不调用模型'))
  // 生成中重复开始无效；推进到末尾后不再增加。
  assert.equal(apply(state, { type: 'generate-start' }), state)
  let advanced = state
  for (let index = 0; index < 20; index += 1) advanced = apply(advanced, { type: 'advance-stage' })
  assert.equal(advanced.stageIndex, model.TITLE_STAGES.length - 1)
  assert.equal(apply(advanced, { type: 'advance-stage' }), advanced)

  // 停止示例生成：停止进度、没有候选、给出预览提示。
  const cancelled = apply(state, { type: 'cancel-generate' })
  assert.equal(cancelled.busy, false)
  assert.equal(cancelled.payload, null)
  assert.equal(cancelled.fatalError, null)
  assert.ok(cancelled.notice?.text.includes('停止示例生成'))
  assert.equal(apply(cancelled, { type: 'cancel-generate' }), cancelled)

  // 完成：得到 6 条候选、首选被选中、写入一条成功历史。
  const completed = apply(advanced, { type: 'generate-complete' })
  assert.equal(completed.busy, false)
  assert.equal(completed.stageIndex, 0)
  assert.ok(completed.payload)
  assert.equal(completed.payload?.candidates.length, 6)
  assert.equal(completed.payload?.usedMock, true)
  assert.equal(completed.selectedCandidateId, 1)
  assert.equal(completed.history.length, 4)
  assert.equal(completed.history[0]?.id, 'local-history-1')
  assert.equal(completed.history[0]?.kind, 'success')
  assert.equal(completed.history[0]?.title, 'AI超级助理 · 标题方案')
  assert.equal(completed.history[0]?.payload, completed.payload)
  assert.equal(completed.nextHistorySeq, 2)
  assert.equal(completed.activeHistoryId, 'local-history-1')
  assert.ok(completed.notice?.text.includes('已切换到示例候选结果'))
  assert.ok(completed.notice?.text.includes('未调用模型'))
  assert.equal(completed.fatalError, null)
  assert.equal(model.recommendedCandidate(completed.payload)?.title, '老板用AI超级助理，先教它什么？')
  assert.equal(apply(completed, { type: 'generate-complete' }), completed)
  assert.equal(apply(completed, { type: 'advance-stage' }), completed)
  assert.equal(model.isPayloadStale(completed), false)

  // 改了输入或模板：结果提示为旧设置产物。
  assert.equal(model.isPayloadStale(apply(completed, { type: 'set-topic', value: '新主题' })), true)
  assert.equal(model.isPayloadStale(apply(completed, { type: 'set-audience', value: '新受众' })), true)
  assert.equal(model.isPayloadStale(apply(completed, { type: 'set-platform', value: '抖音' })), true)
  assert.equal(model.isPayloadStale(apply(completed, { type: 'set-tone', value: 80 })), true)
  assert.equal(model.isPayloadStale(apply(completed, { type: 'set-supplement', value: '新约束' })), true)
  assert.equal(model.isPayloadStale(apply(completed, { type: 'select-template', id: 'T04' })), true)
  assert.equal(model.isPayloadStale(apply(completed, { type: 'toggle-material', id: 'material-case' })), true)

  // 按新设置重新生成：表单先被保留，结果按新主题更新。
  const changed = apply(completed, { type: 'set-topic', value: '新主题示例' })
  const regeneratedStart = apply(changed, { type: 'generate-start' })
  assert.equal(regeneratedStart.busy, true)
  assert.equal(regeneratedStart.payload, null)
  assert.equal(regeneratedStart.selectedCandidateId, null)
  const regenerated = apply(regeneratedStart, { type: 'generate-complete' })
  assert.equal(regenerated.payload?.input.topic, '新主题示例')
  assert.equal(regenerated.payload?.candidates[0]?.title, '新主题示例实用指南：先把这几条理清')
  assert.equal(regenerated.history.length, 5)
  assert.equal(regenerated.history[0]?.title, '新主题示例 · 标题方案')
  assert.equal(regenerated.nextHistorySeq, 3)

  // 失败示例：保留输入、写入失败历史、不生成候选。
  const failed = apply(model.createInitialTitlesState(), { type: 'generate-fail' })
  assert.equal(failed.busy, false)
  assert.equal(failed.payload, null)
  assert.equal(failed.fatalError, '示例失败：演示检索未返回结果，已保留输入，可重试。')
  assert.equal(failed.history.length, 4)
  assert.equal(failed.history[0]?.kind, 'failure')
  assert.ok(failed.history[0]?.error?.includes('演示检索未返回结果'))
  assert.equal(failed.history[0]?.input.topic, 'AI超级助理')
  assert.ok(failed.notice?.text.includes('没有生成候选标题'))
  assert.equal(model.inputOfState(failed).topic, 'AI超级助理')

  // 重试：失败后再次生成，完成后恢复候选并清空失败状态。
  const retry = apply(failed, { type: 'generate-start' }, { type: 'generate-complete' })
  assert.equal(retry.busy, false)
  assert.equal(retry.fatalError, null)
  assert.ok(retry.payload)
  assert.equal(retry.payload?.candidates.length, 6)
  assert.equal(retry.history.length, 5)
  assert.equal(retry.history[0]?.kind, 'success')
  // 自定义失败信息。
  const customFail = apply(model.createInitialTitlesState(), {
    type: 'generate-fail',
    error: '自定义示例错误',
  })
  assert.equal(customFail.fatalError, '自定义示例错误')
  assert.equal(customFail.history[0]?.error, '自定义示例错误')

  // 候选选择、展开轨迹、复制（本地高亮，不写剪贴板）。
  const selected2 = apply(completed, { type: 'select-candidate', id: 2 })
  assert.equal(selected2.selectedCandidateId, 2)
  assert.equal(apply(selected2, { type: 'select-candidate', id: 2 }), selected2)
  assert.equal(apply(completed, { type: 'select-candidate', id: 99 }), completed)
  const expanded = apply(completed, { type: 'toggle-expanded', id: 1 })
  assert.equal(expanded.expandedCandidateId, 1)
  assert.equal(expanded.selectedCandidateId, 1)
  const copied = apply(expanded, { type: 'copy-candidate', id: 1 })
  assert.equal(copied.copiedCandidateId, 1)
  assert.ok(copied.notice?.text.includes('不会写入系统剪贴板'))
  assert.ok(copied.notice?.text.includes('老板用AI超级助理，先教它什么？'))
  assert.equal(apply(copied, { type: 'toggle-expanded', id: 1 }).expandedCandidateId, null)
  assert.equal(apply(completed, { type: 'copy-candidate', id: 99 }), completed)
  assert.equal(apply(completed, { type: 'toggle-expanded', id: 99 }), completed)

  // 缩放与流程画布开关。
  const zoomed = apply(completed, { type: 'zoom-chart', open: true })
  assert.equal(zoomed.chartZoomed, true)
  assert.equal(apply(zoomed, { type: 'zoom-chart', open: false }).chartZoomed, false)
  assert.equal(apply(zoomed, { type: 'zoom-chart', open: true }), zoomed)
  const canvas = apply(completed, { type: 'set-canvas-open', open: true })
  assert.equal(canvas.canvasOpen, true)
  assert.equal(apply(canvas, { type: 'set-canvas-open', open: false }).canvasOpen, false)
  assert.equal(apply(canvas, { type: 'set-canvas-open', open: true }), canvas)
})

test('U8 历史记录：清空、恢复、载入成功方案与失败记录均只改本地状态', () => {
  const initial = model.createInitialTitlesState()
  const cleared = apply(initial, { type: 'clear-history' })
  assert.deepEqual(cleared.history, [])
  assert.equal(cleared.activeHistoryId, null)
  assert.ok(cleared.notice?.text.includes('清空当前页面的示例记录'))
  assert.equal(apply(cleared, { type: 'clear-history' }), cleared)

  const restored = apply(cleared, { type: 'restore-sample-history' })
  assert.equal(restored.history.length, 3)
  assert.deepEqual(restored.history.map((item) => item.id), ['history-seed-1', 'history-seed-2', 'history-seed-3'])
  assert.ok(restored.notice?.text.includes('已恢复 3 条虚构示例历史'))
  assert.equal(restored.history[0]?.input.templateId, 'T01')

  // 载入第 2 条成功历史：输入与结果一起恢复。
  const loaded = apply(initial, { type: 'set-result-view', view: 'chart' }, { type: 'open-history-item', id: 'history-seed-2' })
  assert.equal(loaded.pageView, 'work')
  assert.equal(loaded.audience, '个人IP')
  assert.equal(loaded.topic, 'AI写朋友圈')
  assert.equal(loaded.platform, '公众号')
  assert.equal(loaded.toneIntensity, 45)
  assert.equal(loaded.templateId, 'T05')
  assert.equal(loaded.payload?.candidates.length, 6)
  assert.equal(loaded.payload?.candidates[1]?.title, '为什么AI一写朋友圈就像在发广告？')
  assert.equal(loaded.selectedCandidateId, 1)
  assert.equal(loaded.activeHistoryId, 'history-seed-2')
  assert.equal(loaded.fatalError, null)
  assert.equal(loaded.chartZoomed, false)
  assert.equal(loaded.canvasOpen, false)
  assert.ok(loaded.notice?.text.includes('载入历史方案'))
  assert.ok(loaded.notice?.text.includes('AI写朋友圈 · 标题方案'))
  assert.equal(apply(initial, { type: 'open-history-item', id: 'nope' }), initial)

  // 载入失败历史：输入恢复、只显示错误，没有候选。
  const failed = apply(initial, { type: 'open-history-item', id: 'history-seed-3' })
  assert.equal(failed.pageView, 'work')
  assert.equal(failed.audience, '大健康创业者')
  assert.equal(failed.topic, '短视频选题')
  assert.equal(failed.platform, '抖音')
  assert.equal(failed.toneIntensity, 55)
  assert.equal(failed.payload, null)
  assert.equal(failed.selectedCandidateId, null)
  assert.equal(failed.fatalError, '示例失败：演示检索未返回结果，已保留输入，可重试。')
  assert.equal(failed.activeHistoryId, 'history-seed-3')
  assert.ok(failed.notice?.text.includes('查看失败记录'))

  // 生成中不能从历史载入并覆盖当前流程。
  const busy = apply(initial, { type: 'generate-start' })
  assert.equal(apply(busy, { type: 'open-history-item', id: 'history-seed-2' }), busy)

  // 通知开关。
  const notified = apply(initial, { type: 'notify', notice: { kind: 'preview', action: 'test', label: 'UI 预览', locale: 'zh-CN', text: 'UI 预览：测试' } })
  assert.equal(notified.notice?.text, 'UI 预览：测试')
  assert.equal(apply(notified, { type: 'dismiss-notice' }).notice, null)
  assert.equal(apply(initial, { type: 'dismiss-notice' }), initial)
  const preview = shared.createPreviewNotice('测试动作', { target: '对象' })
  assert.equal(preview.kind, 'preview')
  assert.ok(preview.text.includes('UI 预览'))
  assert.ok(preview.text.includes('仅用于界面演示'))
})

/* -------------------------------------------------------------------------- */
/* 源码边界：独立组件、无旧 Agent / 服务 / 网络 / 存储 / 剪贴板 / 下载             */
/* -------------------------------------------------------------------------- */

test('U8 标题页面默认导出、只依赖共享只读样例与本地模型，并包含预览辅助与全部可见状态', () => {
  const page = read(PAGE)
  const pageImports = [...new Set(importSpecifiers(page))].sort()
  assert.deepEqual(pageImports, [
    '../../../local/ui-reference/index.ts',
    './model.ts',
    './titles-reference.css',
    'lucide-react',
    'react',
  ])
  assert.match(page, /export default function TitlesReferencePage\b/)
  assert.ok(page.includes('onNotice?: (notice: UiPreviewNotice) => void'))
  assert.ok(page.includes('onNotice?.(state.notice)'))
  assert.ok(page.includes('initialState?: TitlesState'))

  for (const marker of [
    'createPreviewNotice(',
    'unavailableNotice(',
    'previewFooterNote(',
    'data-preview-notice',
    'aria-live="polite"',
    'role="dialog"',
    'aria-modal="true"',
    'aria-busy=',
    'aria-pressed=',
    'aria-expanded=',
    'aria-selected=',
    'role="tablist"',
    'role="tab"',
    'role="alert"',
    'aria-current=',
  ]) {
    assert.ok(page.includes(marker), `页面应包含 ${marker}`)
  }

  for (const text of [
    '爆款标题',
    'UI 预览',
    '演示',
    '我想在',
    '写一组',
    '的标题。',
    '试试：',
    '语气：',
    '创作素材（选填）',
    '开始生成',
    '多阶段执行中…',
    '标题模板',
    '点击套用，保留上方素材',
    '取消套用',
    '全部',
    '提问',
    '避坑',
    '实用',
    '反差',
    'AI超级助理',
    'AI写朋友圈',
    '短视频选题',
    '企业老板',
    '个人IP',
    '大健康创业者',
    '小红书',
    '抖音',
    '公众号',
    '视频号',
    '标题进化图',
    '精选候选标题',
    '查看图表',
    '推荐',
    '综合分',
    '复制',
    '已复制（预览）',
    '查看进化轨迹',
    '第 1 轮',
    '初稿',
    '终稿',
    '查看 Markdown',
    '流程画布',
    '重置全部',
    '收起输入配置',
    '展开输入配置',
    '历史记录',
    '卡片视图',
    '列表视图',
    '暂无标题创作历史',
    '立即开始创作',
    '恢复示例历史',
    '清空示例历史',
    '生成失败（示例）',
    '重试示例生成',
    '查看失败示例',
    '硬校验未通过项',
    '按新设置重新生成',
    '放大图表',
    '关闭',
    '复制 Markdown（预览）',
    '下载 Markdown 文件（未连接）',
    'AI 助手背景（示例）',
    '标题进化图 · 高清视图（示例）',
    '爆款标题 · 生产流程画布（示例）',
    'Markdown 预览（示例）',
    '停止示例生成',
    '在最优曲线上',
  ]) {
    assert.ok(page.includes(text), `页面缺少文案：${text}`)
  }

  for (const marker of [
    'PLATFORM_OPTIONS.map(',
    'titleExamples.map(',
    'TITLE_TEMPLATE_GROUPS.map(',
    'templates.map(',
    'TITLE_STAGES.map(',
    'candidates.map(',
    'state.history.map(',
    'metricItems.map(',
    'SAMPLE_MATERIALS.map(',
    'candidate.rounds.map(',
  ]) {
    assert.ok(page.includes(marker), `页面缺少动态渲染标记：${marker}`)
  }

  // 不沿用原页那些会假报真实生成 / 复制的文案。
  for (const fake of [
    'Codex',
    '已生成真实',
    '真实生成成功',
    '已保存到真实历史',
    '已下载到本地',
    '已写入剪贴板',
    '真实联网检索完成',
  ]) {
    assert.equal(page.includes(fake), false, fake)
  }
})

test('U8 标题页面与模型没有网络、存储、真实文件、剪贴板、旧 Agent 或旧服务依赖', () => {
  const page = stripComments(read(PAGE))
  const modelSource = stripComments(read(MODEL))

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /\bXMLHttpRequest\b/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /\bEventSource\b/],
    ['sendBeacon', /\bsendBeacon\b/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['indexedDB', /\bindexedDB\b/],
    ['FileReader', /\bFileReader\b/],
    ['createObjectURL', /\bcreateObjectURL\b/],
    ['navigator', /\bnavigator\b/],
    ['document.', /\bdocument\./],
    ['window.confirm', /\bwindow\.confirm\b/],
    ['window.open', /\bwindow\.open\b/],
    ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
    ['document.cookie', /\bdocument\.cookie\b/],
    ['new Image', /\bnew\s+Image\b/],
    ['new Blob', /\bnew\s+Blob\b/],
    ['new FormData', /\bnew\s+FormData\b/],
    ['eval', /\beval\s*\(/],
    ['new Function', /\bnew\s+Function\b/],
    ['file input', /type\s*=\s*['"{]?file\b/],
    ['accept image', /\baccept\s*=\s*['"]image/],
    ['download attribute', /\bdownload\s*=/],
    ['anchor tag', /<a\b/],
    ['execCommand', /\bexecCommand\b/],
    ['clipboard api', /\b(?:navigator\.)?clipboard\b/i],
    ['IndexedDB', /\bIndexedDB\b/],
    ['old agent/service import', /(?:@\/agent|src\/agent|@\/services|src\/services|@\/api|src\/api|workbench-tasks|react-i18next|sonner)/],
    ['old provider/hook', /(?:AuthProvider|usePersonaInjection|PersonaBinding|personaInject|useWorkbenchSessionTask|useTranslation)/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(page), false, `页面不得使用 ${name}`)
    assert.equal(pattern.test(modelSource), false, `模型不得使用 ${name}`)
  }

  // 页面没有浏览器全局调用（计时器用全局 setTimeout），也没有文件输入或下载锚点。
  assert.deepEqual(
    [...new Set([...page.matchAll(/\bwindow\.([A-Za-z]+)/g)].map((match) => match[1]!))],
    [],
  )
  assert.equal(/<input\b(?![^>]*type=["']range["'])[^>]*>/.test(page), false)
  assert.equal(/\b(?:localStorage|sessionStorage|indexedDB|URLSearchParams)\b|window\.history|window\.location/.test(page), false)

  // 模型纯函数：只导入共享只读 ui-reference；无时间 / 随机数 / 定时器 / DOM / React。
  assert.deepEqual([...new Set(importSpecifiers(modelSource))], ['../../../local/ui-reference/index.ts'])
  for (const token of [
    'Math.random',
    'Date.now',
    'new Date',
    'setTimeout',
    'setInterval',
    'requestAnimationFrame',
    'process.',
    'require(',
    'react',
    'lucide-react',
    'structuredClone',
  ]) {
    assert.equal(modelSource.includes(token), false, `模型不得包含 ${token}`)
  }

  // 不继承原页 / 旧 Agent / 旧服务的符号名。
  for (const symbol of [
    'runTitlesFlow',
    'createTitlesMockResponder',
    'createAgentClients',
    'enqueueTitlesGenerate',
    'useWorkbenchTasks',
    'useWorkbenchTaskActions',
    'WorkbenchTaskHistory',
    'TitlesTaskPayload',
    'TITLES_FLOW_ID',
    'TITLES_STAGES',
    'useChatPromptAttachments',
    'prepareAttachmentsFromItems',
    'TitleResultList',
    'TitlesResultViewTabs',
    'AgentWorkflowCanvas',
    'WorkflowRunCard',
    'usePersonaFormPrefill',
    'deriveTitlesPrefillPatch',
    'toastWarning',
    'isAbortError',
    'createMemorySink',
    'useNavigate',
  ]) {
    assert.equal(page.includes(symbol), false, `页面不得引用旧符号 ${symbol}`)
    assert.equal(modelSource.includes(symbol), false, `模型不得引用旧符号 ${symbol}`)
  }
})

/* -------------------------------------------------------------------------- */
/* 样式：作用域、主题令牌、响应式与动效                                          */
/* -------------------------------------------------------------------------- */

test('U8 标题样式全部限定在 .tref-root 下并复用本仓主题令牌', () => {
  const css = stripComments(read(CSS))
  const selectors = cssSelectors(css)
  assert.ok(selectors.length > 80, `expected substantial scoped stylesheet, got ${selectors.length}`)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.tref-root'), `unscoped selector: ${selector}`)
  }
  assert.equal(/(^|[},])\s*(?:body|html|:root)\b/.test(css), false)

  for (const token of [
    'var(--primary)',
    'var(--primary-foreground)',
    'var(--card)',
    'var(--foreground)',
    'var(--muted-foreground)',
    'var(--muted)',
    'var(--border)',
    'var(--background)',
    'var(--ring)',
    'var(--destructive)',
  ]) {
    assert.ok(css.includes(token), `CSS 应复用令牌 ${token}`)
  }
  for (const token of ['--tref-success:', '--tref-warning:', '--tref-danger:']) {
    assert.ok(css.includes(token), `CSS 应在根作用域声明局部令牌 ${token}`)
  }
  assert.ok(css.includes('container-type: inline-size'))
  assert.ok(css.includes('@container'))
  assert.ok(css.includes('@media (max-width: 720px)'))
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'))
  assert.ok(css.includes(':focus-visible'))

  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(css), false, '不得写死十六进制颜色')
  assert.equal(/@import\b/.test(css), false)
  assert.equal(/\burl\s*\(/.test(css), false)
  assert.equal(/!important/.test(css), false)

  const keyframes = [...css.matchAll(/@keyframes\s+([A-Za-z0-9_-]+)/g)].map((match) => match[1]!)
  assert.ok(keyframes.length >= 2)
  assert.ok(keyframes.every((name) => name.startsWith('tref-')), keyframes.join(','))
  const classNames = [...new Set([...css.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map((match) => match[1]!))]
  assert.ok(classNames.length > 40)
  for (const className of classNames) {
    assert.ok(className.startsWith('tref-') || className.startsWith('is-'), `unprefixed class: ${className}`)
  }

  assert.equal(/\.tref-root\s*\{[^}]*position:\s*fixed/.test(css), false)
  assert.ok(/\.tref-root \.tref-modal\s*\{[^}]*position:\s*fixed/.test(css))
})

/* -------------------------------------------------------------------------- */
/* SSR：默认页、进度、结果、图表、失败、历史、模板与弹层                          */
/* -------------------------------------------------------------------------- */

test('U8 标题默认页、执行中、候选结果、图表、失败、历史与弹层均可本地渲染', async () => {
  const initial = model.createInitialTitlesState()

  const initialHtml = await render()
  assert.ok(initialHtml.includes('爆款标题'))
  assert.ok(initialHtml.includes('UI 预览'))
  assert.ok(initialHtml.includes('我想在'))
  assert.ok(initialHtml.includes('试试：'))
  assert.ok(initialHtml.includes('企业老板 · AI超级助理'))
  assert.ok(initialHtml.includes('个人IP · AI写朋友圈'))
  assert.ok(initialHtml.includes('大健康创业者 · 短视频选题'))
  assert.ok(initialHtml.includes('AI 助手背景（示例）'))
  assert.ok(initialHtml.includes('目前主打内容创作'))
  assert.ok(initialHtml.includes('标题模板'))
  assert.ok(initialHtml.includes('点击套用，保留上方素材'))
  assert.ok(initialHtml.includes('老板用AI超级助理，先教它什么？'))
  assert.ok(initialHtml.includes('创作素材（选填）'))
  assert.ok(initialHtml.includes('填写上方表单并生成（示例）'))
  assert.equal(initialHtml.includes('type="file"'), false)
  assert.equal(initialHtml.includes('<a '), false)
  assert.ok(initialHtml.includes('UI 预览 · 页面中的产品、图片、文案均为虚构示例'))

  // 模板分组过滤与模板选中态。
  const templateSelected = apply(
    initial,
    { type: 'set-template-group', group: '实用' },
    { type: 'select-template', id: 'T03' },
  )
  const templateHtml = await render(templateSelected)
  assert.ok(templateHtml.includes('已选 · 人群清单'))
  assert.ok(templateHtml.includes('取消套用'))
  assert.ok(templateHtml.includes('aria-pressed="true"'))
  assert.ok(templateHtml.includes('给老板的AI超级助理资料清单'))
  assert.equal(templateHtml.includes('老板用AI超级助理，先教它什么？'), false)
  assert.ok(templateHtml.includes('data-preview-notice'))
  assert.ok(templateHtml.includes('选择标题模板'))

  // 执行中：8 个阶段、进度与停止入口。
  const busyState = apply(initial, { type: 'generate-start' })
  const busyHtml = await render(busyState)
  assert.ok(busyHtml.includes('aria-busy="true"'))
  assert.ok(busyHtml.includes('多阶段执行中（示例）'))
  assert.ok(busyHtml.includes('第 1 / 8 步'))
  assert.ok(busyHtml.includes('理解员'))
  assert.ok(busyHtml.includes('取词员'))
  assert.ok(busyHtml.includes('停止示例生成'))
  assert.ok(busyHtml.includes('不调用模型'))
  assert.ok(busyHtml.includes('正在展示 8 个示例处理阶段'))
  assert.ok(busyHtml.includes('收起输入配置'))

  // 候选结果：6 条、推荐、标签、操作与 Markdown 按钮。
  const completed = apply(busyState, { type: 'generate-complete' })
  const resultHtml = await render(completed)
  assert.ok(resultHtml.includes('精选候选标题'))
  assert.ok(resultHtml.includes('查看图表'))
  assert.ok(resultHtml.includes('查看 Markdown'))
  assert.ok(resultHtml.includes('流程画布'))
  assert.ok(resultHtml.includes('重置全部'))
  assert.ok(resultHtml.includes('推荐'))
  assert.ok(resultHtml.includes('在最优曲线上'))
  assert.ok(resultHtml.includes('综合分'))
  assert.ok(resultHtml.includes('老板用AI超级助理，先教它什么？'))
  assert.ok(resultHtml.includes('AI总写错卖点？先查它用的哪版资料'))
  assert.ok(resultHtml.includes('查看进化轨迹'))
  assert.ok(resultHtml.includes('已切换到示例候选结果'))
  assert.ok(resultHtml.includes('收起输入配置'))
  assert.equal(resultHtml.includes('当前结果是旧设置的产物'), false)

  // 展开轨迹 + 复制（只高亮并提示）。
  const expandedHtml = await render(
    apply(completed, { type: 'toggle-expanded', id: 1 }, { type: 'copy-candidate', id: 1 }),
  )
  assert.ok(expandedHtml.includes('第 1 轮 · 初稿'))
  assert.ok(expandedHtml.includes('发现问题：初稿结尾缺少明确的下一步动作'))
  assert.ok(expandedHtml.includes('优化方向：在结尾加一句具体、可执行的引导'))
  assert.ok(expandedHtml.includes('已复制（预览）'))
  assert.ok(expandedHtml.includes('不会写入系统剪贴板'))

  // 改设置后的 stale 提示与重新生成入口。
  const staleHtml = await render(apply(completed, { type: 'set-topic', value: '新主题示例' }))
  assert.ok(staleHtml.includes('当前结果是旧设置的产物'))
  assert.ok(staleHtml.includes('按新设置重新生成'))

  // 图表视图：SVG、指标与放大入口。
  const chartHtml = await render(apply(completed, { type: 'set-result-view', view: 'chart' }))
  assert.ok(chartHtml.includes('<svg'))
  assert.ok(chartHtml.includes('标题进化图'))
  assert.ok(chartHtml.includes('标题进化图：横轴预估点击率，纵轴可信度'))
  assert.ok(chartHtml.includes('首选综合分'))
  assert.ok(chartHtml.includes('预估点击率'))
  assert.ok(chartHtml.includes('可信度'))
  assert.ok(chartHtml.includes('最优曲线'))
  assert.ok(chartHtml.includes('打磨轮次'))
  assert.ok(chartHtml.includes('放大图表'))
  assert.ok(chartHtml.includes('在最优曲线上'))
  assert.equal(chartHtml.includes('id="tref-result-panel-list"'), false)

  // 高清图表弹层与流程画布弹层。
  const zoomHtml = await render(
    apply(completed, { type: 'set-result-view', view: 'chart' }, { type: 'zoom-chart', open: true }),
  )
  assert.ok(zoomHtml.includes('role="dialog"'))
  assert.ok(zoomHtml.includes('aria-modal="true"'))
  assert.ok(zoomHtml.includes('标题进化图 · 高清视图（示例）'))
  const canvasHtml = await render(apply(completed, { type: 'set-canvas-open', open: true }))
  assert.ok(canvasHtml.includes('爆款标题 · 生产流程画布（示例）'))
  assert.ok(canvasHtml.includes('示例完成'))
  assert.ok(canvasHtml.includes('不显示内部提示词'))
  assert.ok(canvasHtml.includes('aria-modal="true"'))

  // 失败示例与重试入口。
  const failureHtml = await render(apply(initial, { type: 'generate-fail' }))
  assert.ok(failureHtml.includes('role="alert"'))
  assert.ok(failureHtml.includes('生成失败（示例）'))
  assert.ok(failureHtml.includes('演示检索未返回结果'))
  assert.ok(failureHtml.includes('重试示例生成'))
  assert.ok(failureHtml.includes('查看历史记录'))
  assert.ok(failureHtml.includes('查看失败示例'))
  assert.ok(failureHtml.includes('已保留输入'))

  // 历史页：卡片 / 列表与空态。
  const historyHtml = await render(apply(initial, { type: 'set-page-view', view: 'history' }))
  assert.ok(historyHtml.includes('历史记录'))
  assert.ok(historyHtml.includes('AI超级助理 · 标题方案'))
  assert.ok(historyHtml.includes('AI写朋友圈 · 标题方案'))
  assert.ok(historyHtml.includes('短视频选题 · 标题方案（失败示例）'))
  assert.ok(historyHtml.includes('载入此方案'))
  assert.ok(historyHtml.includes('查看失败示例'))
  assert.ok(historyHtml.includes('卡片视图'))
  assert.ok(historyHtml.includes('列表视图'))
  assert.ok(historyHtml.includes('tref-history-list--cards'))
  const listHtml = await render(
    apply(initial, { type: 'set-page-view', view: 'history' }, { type: 'set-history-layout', layout: 'list' }),
  )
  assert.ok(listHtml.includes('tref-history-list--list'))
  const emptyHistoryHtml = await render(
    apply(initial, { type: 'clear-history' }, { type: 'set-page-view', view: 'history' }),
  )
  assert.ok(emptyHistoryHtml.includes('暂无标题创作历史'))
  assert.ok(emptyHistoryHtml.includes('立即开始创作'))
  assert.ok(emptyHistoryHtml.includes('恢复示例历史'))
  assert.equal(emptyHistoryHtml.includes('载入此方案'), false)
  assert.equal(emptyHistoryHtml.includes('type="file"'), false)
})
