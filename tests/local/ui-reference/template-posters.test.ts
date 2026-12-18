import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEMO_PRODUCT_ID,
  EMPTY_PRODUCT_ID,
  MISSING_MATERIALS_PRODUCT_ID,
  POSTER_KINDS,
  POSTER_SIZES,
  POSTER_THEMES,
  POSTER_THEME_BY_ID,
  demoImages,
  demoInsights,
  demoProduct,
  demoSellingPoints,
  emptyProduct,
  getDemoImage,
  isPreviewAction,
  missingMaterialsProduct,
  posterCopies,
  posterCopyById,
  previewFooterNote,
  productById,
  samplePosters,
} from '../../../src/local/ui-reference/index.ts'
import {
  DEFAULT_IMAGE_BY_KIND,
  DEFAULT_THEME_BY_KIND,
  KIND_SOURCE_LABELS,
  LONG_COPY_SAMPLE,
  POSTER_IMAGE_LABELS,
  POSTER_MAX_PREVIEW_BULLETS,
  POSTER_PREVIEW_MAX_HEIGHT,
  POSTER_PREVIEW_MAX_WIDTH,
  POSTER_PRODUCT_OPTIONS,
  POSTER_SIZE_DIMENSIONS,
  bulletsOf,
  bulletsToText,
  buildPosterDrafts,
  cloneDraft,
  countDraftsByKind,
  createInitialPosterEditorState,
  draftChipLabel,
  draftsForKind,
  formatHeadline,
  headlineLines,
  hiddenBulletCount,
  kindLabelOf,
  parseBulletLines,
  posterHasFail,
  posterHasWarn,
  posterImageLabel,
  posterPreviewWidth,
  posterSizeMeta,
  posterThemePalette,
  posterTitleFontSize,
  previewBullets,
  productOptionLabel,
  runPosterChecks,
  suggestedExportFileName,
  withLongCopySample,
  workTitle,
} from '../../../src/features/template-posters/model.ts'
import type { PosterDraft, PosterWork } from '../../../src/features/template-posters/model.ts'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..')
const FEATURE_DIR = 'src/features/template-posters'

function readSource(relative: string): string {
  return readFileSync(join(ROOT, relative), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^[ \t]*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const cleaned = stripComments(source)
  const fromImports = [...cleaned.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...cleaned.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...new Set([...fromImports, ...sideEffectImports])]
}

function firstDraftOf(kind: (typeof POSTER_KINDS)[number]['id'], product = demoProduct): PosterDraft {
  const draft = draftsForKind(buildPosterDrafts(product), kind)[0]
  assert.ok(draft, `应存在 ${kind} 的首个草稿`)
  return cloneDraft(draft)
}

/* ------------------------------------------------------------------ */
/* 1. 共享样例与初始状态                                               */
/* ------------------------------------------------------------------ */

test('共享样例形状：三模板 / 三尺寸 / 三主题 / 三类历史样张齐全', () => {
  assert.deepEqual(
    POSTER_KINDS.map((item) => item.id),
    ['marketing-scene', 'marketing-selling-point', 'product-ingredient'],
  )
  assert.deepEqual(POSTER_KINDS.map((item) => item.label), ['营销场景', '营销卖点', '产品成分'])
  for (const item of POSTER_KINDS) {
    assert.ok(item.description.length > 6, `${item.label} 应有说明`)
  }
  assert.deepEqual(
    POSTER_SIZES.map((item) => item.id),
    ['3:4', '9:16', '1:1'],
  )
  assert.deepEqual(
    POSTER_THEMES.map((item) => item.id),
    ['warm-brown', 'red-white', 'emerald-green'],
  )
  assert.deepEqual(POSTER_THEMES.map((item) => item.label), ['暖棕', '红白', '翠绿'])
  for (const theme of POSTER_THEMES) {
    assert.equal(posterThemePalette(theme.id), POSTER_THEME_BY_ID[theme.id])
    for (const key of ['background', 'surface', 'foreground', 'muted', 'accent', 'accentForeground', 'border'] as const) {
      assert.match(theme[key], /^#[0-9a-f]{6}$/i, `${theme.label} 的 ${key} 应为色值`)
    }
  }

  // 共享历史样张恰好覆盖三种模板 × 三种尺寸 × 三种主题；它们的图片都能在 demoImages 取到。
  assert.equal(samplePosters.length, 3)
  assert.deepEqual(new Set(samplePosters.map((item) => item.kind)), new Set(POSTER_KINDS.map((item) => item.id)))
  assert.deepEqual(new Set(samplePosters.map((item) => item.size)), new Set(POSTER_SIZES.map((item) => item.id)))
  assert.deepEqual(new Set(samplePosters.map((item) => item.theme)), new Set(POSTER_THEMES.map((item) => item.id)))
  for (const sample of samplePosters) {
    assert.ok(getDemoImage(sample.previewImageId), `${sample.id} 的预览图应存在`)
    assert.ok(getDemoImage(sample.imageId), `${sample.id} 的主视觉图应存在`)
    assert.ok(posterCopyById[sample.copyId], `${sample.id} 的 copyId 应指向共享文案`)
    assert.equal(sample.status, 'finished')
    assert.ok(sample.versionLabel.length > 0)
  }
  assert.equal(posterCopies.length, 4)
})

test('初始状态确定且每次返回独立对象：完整样例产品 + 场景模板 + 3:4 + 暖棕 + 首个共享草稿', () => {
  const first = createInitialPosterEditorState()
  const second = createInitialPosterEditorState()
  assert.equal(first.productId, DEMO_PRODUCT_ID)
  assert.equal(first.kind, 'marketing-scene')
  assert.equal(first.size, '3:4')
  assert.equal(first.theme, 'warm-brown')
  assert.equal(first.draftId, 'copy-scene')
  assert.ok(first.draft)
  const copy = posterCopyById['copy-scene']!
  assert.equal(first.draft!.title, copy.title)
  assert.equal(first.draft!.badge, copy.badge)
  assert.equal(first.draft!.subtitle, copy.subtitle)
  assert.equal(first.draft!.bulletsText, copy.bullets.join('\n'))
  assert.equal(first.draft!.callToAction, copy.callToAction)
  assert.equal(first.draft!.origin, 'shared-sample')
  assert.equal(first.draft!.imageId, 'scene-ice')
  // 与默认配色 / 配图常量一致
  assert.equal(first.theme, DEFAULT_THEME_BY_KIND['marketing-scene'])
  assert.deepEqual(DEFAULT_THEME_BY_KIND, {
    'marketing-scene': 'warm-brown',
    'marketing-selling-point': 'red-white',
    'product-ingredient': 'emerald-green',
  })
  for (const kind of POSTER_KINDS) {
    assert.ok(getDemoImage(DEFAULT_IMAGE_BY_KIND[kind.id]), `${kind.label} 默认配图应存在`)
    assert.ok(KIND_SOURCE_LABELS[kind.id].length > 0, `${kind.label} 来源说明应存在`)
  }

  // 返回新对象：改第一份不会污染第二份，也不会污染共享样例
  assert.notEqual(first.draft, second.draft)
  first.draft!.title = '本地修改标题'
  first.draft!.bulletsText = '本地修改卖点'
  assert.equal(second.draft!.title, copy.title)
  assert.equal(second.draft!.bulletsText, copy.bullets.join('\n'))
  const fresh = createInitialPosterEditorState()
  assert.equal(fresh.draft!.title, copy.title)
})

/* ------------------------------------------------------------------ */
/* 2. 草稿池：多草稿、共享样例映射与未生成产品                         */
/* ------------------------------------------------------------------ */

test('草稿池：三类模板各有多个草稿（4 / 3 / 3），共享海报文案逐字段映射', () => {
  const all = buildPosterDrafts(demoProduct)
  assert.equal(all.length, 10)
  assert.deepEqual(countDraftsByKind(all), {
    'marketing-scene': 4,
    'marketing-selling-point': 3,
    'product-ingredient': 3,
  })
  assert.equal(new Set(all.map((item) => item.id)).size, all.length)
  for (const kind of POSTER_KINDS) {
    const list = draftsForKind(all, kind.id)
    assert.equal(list.length, countDraftsByKind(all)[kind.id])
    assert.ok(list.length >= 2, `${kind.label} 应至少有两个草稿可选（多草稿选择）`)
    assert.ok(list.every((item) => item.kind === kind.id && item.sourceLabel === KIND_SOURCE_LABELS[kind.id]))
  }
  assert.deepEqual(
    draftsForKind(all, 'marketing-scene').map((item) => item.id),
    ['copy-scene', 'copy-reference', 'copy-scene-commute', 'copy-scene-party'],
  )
  assert.deepEqual(
    draftsForKind(all, 'marketing-selling-point').map((item) => item.id),
    ['copy-selling', 'copy-selling-juice', 'copy-selling-bubbles'],
  )
  assert.deepEqual(
    draftsForKind(all, 'product-ingredient').map((item) => item.id),
    ['copy-ingredient', 'copy-ingredient-juice', 'copy-ingredient-bubbles'],
  )

  for (const copyId of ['copy-scene', 'copy-reference', 'copy-selling', 'copy-ingredient']) {
    const copy = posterCopyById[copyId]!
    const draft = all.find((item) => item.id === copyId)
    assert.ok(draft, `共享文案 ${copyId} 应映射为草稿`)
    assert.equal(draft!.origin, 'shared-sample')
    assert.equal(draft!.badge, copy.badge)
    assert.equal(draft!.title, copy.title)
    assert.equal(draft!.subtitle, copy.subtitle)
    assert.equal(draft!.bulletsText, copy.bullets.join('\n'))
    assert.equal(bulletsOf(draft!).map((item) => item.title).join('\n'), copy.bullets.join('\n'))
    assert.equal(draft!.callToAction, copy.callToAction)
    assert.equal(draft!.tone, copy.tone)
    assert.equal(draft!.productId, DEMO_PRODUCT_ID)
    assert.equal(draft!.productName, 'AI超级助理')
    assert.equal(draft!.signature, 'AI超级助理 · 今天不加班')
    assert.equal(draft!.imageId, DEFAULT_IMAGE_BY_KIND[draft!.kind])
  }
  assert.equal(draftsForKind(all, 'marketing-scene').find((item) => item.id === 'copy-reference')?.tone, '参考样本')

  for (const draft of all) {
    assert.equal(draft.productId, DEMO_PRODUCT_ID)
    assert.equal(draft.productName, 'AI超级助理')
    assert.ok(draft.badge.trim().length > 0, `${draft.id} 应有角标`)
    assert.ok(draft.title.trim().length > 0, `${draft.id} 应有主标题`)
    assert.ok(draft.subtitle.trim().length > 0, `${draft.id} 应有副标题`)
    assert.ok(bulletsOf(draft).length >= 3, `${draft.id} 应有卖点条`)
    assert.ok(draft.footnote.trim().length > 0, `${draft.id} 应有脚注`)
    assert.ok(draft.callToAction.trim().length > 0, `${draft.id} 应有行动语`)
    assert.ok(draft.signature.trim().length > 0, `${draft.id} 应有落款`)
    assert.ok(draft.sourceLabel.length > 0)
    assert.ok(getDemoImage(draft.imageId), `${draft.id} 的配图 ${draft.imageId} 应存在`)
    assert.ok(draft.origin === 'shared-sample' || draft.origin === 'derived-preview')
  }

  // 示例变体来自共享产品资料 / 洞察 / 卖点，只作为“资料派生示例”并注明来源
  const derived = all.filter((item) => item.origin === 'derived-preview')
  assert.equal(derived.length, 6)
  for (const draft of derived) {
    assert.ok(draft.sourceLabel.length > 0)
    assert.ok(getDemoImage(draft.imageId), `${draft.id} 应使用本地示例配图`)
  }
  const commute = all.find((item) => item.id === 'copy-scene-commute')!
  assert.equal(commute.title, demoInsights.find((item) => item.id === 'insight-commute')!.title)
  assert.equal(commute.imageId, 'scene-commute')
  const party = all.find((item) => item.id === 'copy-scene-party')!
  assert.equal(party.title, demoProduct.scenarios[2])
  assert.equal(party.imageId, 'scene-party')
  const juice = all.find((item) => item.id === 'copy-selling-juice')!
  assert.equal(juice.title, demoSellingPoints[0]!.title)
  assert.equal(juice.subtitle, demoSellingPoints[0]!.description)
  assert.ok(juice.footnote.includes(demoSellingPoints[0]!.evidence))
  const bubbles = all.find((item) => item.id === 'copy-selling-bubbles')!
  assert.equal(bubbles.title, demoSellingPoints[2]!.title)
  assert.ok(bubbles.footnote.includes(demoSellingPoints[2]!.evidence))
  assert.ok(all.find((item) => item.id === 'copy-ingredient-bubbles')!.title.includes('个人经历'))
})

test('缺资料产品与空产品未生成：草稿为空；空态选项可达、标签明确', () => {
  assert.deepEqual(buildPosterDrafts(missingMaterialsProduct), [])
  assert.deepEqual(buildPosterDrafts(emptyProduct), [])
  assert.deepEqual(buildPosterDrafts({ ...demoProduct, status: 'missing-materials' }), [])
  assert.deepEqual(buildPosterDrafts({ ...demoProduct, id: 'another-product' }), [])
  for (const kind of POSTER_KINDS) {
    assert.deepEqual(draftsForKind([], kind.id), [])
  }
  assert.deepEqual(countDraftsByKind([]), {
    'marketing-scene': 0,
    'marketing-selling-point': 0,
    'product-ingredient': 0,
  })

  assert.deepEqual(
    POSTER_PRODUCT_OPTIONS.map((item) => item.id),
    [DEMO_PRODUCT_ID, MISSING_MATERIALS_PRODUCT_ID, EMPTY_PRODUCT_ID],
  )
  assert.equal(POSTER_PRODUCT_OPTIONS[0]!.label, 'AI超级助理（完整样例）')
  assert.ok(POSTER_PRODUCT_OPTIONS[1]!.label.includes('待补资料版'))
  assert.ok(POSTER_PRODUCT_OPTIONS[1]!.label.includes('缺资料示例'))
  assert.ok(POSTER_PRODUCT_OPTIONS[2]!.label.includes('空态预览'))
  assert.equal(POSTER_PRODUCT_OPTIONS[2]!.status, 'empty')
  assert.equal(productOptionLabel(EMPTY_PRODUCT_ID), POSTER_PRODUCT_OPTIONS[2]!.label)
  assert.ok(productOptionLabel(MISSING_MATERIALS_PRODUCT_ID).includes('缺资料'))
  assert.equal(productOptionLabel('not-exist'), '未知产品')
  // 选项只来自共享样例：id 都能在 productById 解析
  for (const option of POSTER_PRODUCT_OPTIONS) assert.ok(productById[option.id])
})

test('草稿构建是纯函数：修改返回对象不写回共享样例或后续构建结果', () => {
  const beforeCopies = JSON.stringify(posterCopies)
  const beforeProduct = JSON.stringify(demoProduct)
  const beforeSamples = JSON.stringify(samplePosters)
  const beforeInsights = JSON.stringify(demoInsights)
  const first = buildPosterDrafts(demoProduct)
  for (const draft of first) {
    draft.title = '本地改写'
    draft.bulletsText = '本地要点'
    draft.badge = '本地角标'
    draft.imageId = ''
  }
  assert.equal(JSON.stringify(posterCopies), beforeCopies)
  assert.equal(JSON.stringify(demoProduct), beforeProduct)
  assert.equal(JSON.stringify(samplePosters), beforeSamples)
  assert.equal(JSON.stringify(demoInsights), beforeInsights)
  const second = buildPosterDrafts(demoProduct)
  assert.equal(second.length, 10)
  assert.equal(second[0]!.title, posterCopyById['copy-scene']!.title)
  assert.equal(second[0]!.bulletsText, posterCopyById['copy-scene']!.bullets.join('\n'))
  assert.notEqual(second[0], first[0])

  // cloneDraft 复制对象（草稿字段均为原始值，浅拷贝即可隔离）
  const clone = cloneDraft(second[0]!)
  clone.title = '克隆修改'
  assert.notEqual(clone, second[0])
  assert.notEqual(clone.title, second[0]!.title)
})

/* ------------------------------------------------------------------ */
/* 3. 文案编辑辅助：卖点条解析 / 标题断行 / 标题字号                   */
/* ------------------------------------------------------------------ */

test('卖点条解析：每行一条，支持全角 / 半角分隔说明，空行忽略且可往返', () => {
  const parsed = parseBulletLines(
    '真实青柚汁｜果香自然\n\n  0 蔗糖 0 脂肪  \n细密气泡|解腻不齁\n只有标题\n',
  )
  assert.deepEqual(parsed, [
    { title: '真实青柚汁', desc: '果香自然' },
    { title: '0 蔗糖 0 脂肪', desc: '' },
    { title: '细密气泡', desc: '解腻不齁' },
    { title: '只有标题', desc: '' },
  ])
  assert.equal(
    bulletsToText(parsed),
    '真实青柚汁｜果香自然\n0 蔗糖 0 脂肪\n细密气泡｜解腻不齁\n只有标题',
  )
  assert.deepEqual(parseBulletLines(bulletsToText(parsed)), parsed)
  assert.deepEqual(parseBulletLines(''), [])
  assert.deepEqual(parseBulletLines('  \n\t\n'), [])
  // 刚输入的半成品格式不丢标题：说明为空
  assert.deepEqual(parseBulletLines('标题｜'), [{ title: '标题', desc: '' }])
  assert.deepEqual(parseBulletLines('标题 | 说明'), [{ title: '标题', desc: '说明' }])
  // 文案里出现 HTML 只按普通文本保存，不做解析 / 执行
  const htmlLike = parseBulletLines('<b>粗体</b>｜<img src=x onerror=alert(1)>')
  assert.equal(htmlLike[0]!.title, '<b>粗体</b>')
  assert.equal(htmlLike[0]!.desc, '<img src=x onerror=alert(1)>')
  for (const draft of buildPosterDrafts(demoProduct)) {
    assert.equal(bulletsToText(bulletsOf(draft)), draft.bulletsText.split(/\r?\n/).filter((line) => line.trim()).join('\n'))
  }
})

test('标题断行与字号：保留手动换行、超 10 字按标点优先断行、字数越多字号越小', () => {
  assert.deepEqual(headlineLines('午后三点，\n给自己一罐青柚'), ['午后三点，', '给自己一罐青柚'])
  assert.equal(formatHeadline('午后三点，\n给自己一罐青柚'), '午后三点，\n给自己一罐青柚')
  // 无手动换行时，超过 10 字在首个标点后断开
  assert.deepEqual(headlineLines('0 蔗糖，也有真青柚香'), ['0 蔗糖，', '也有真青柚香'])
  assert.equal(formatHeadline('0 蔗糖，也有真青柚香'), '0 蔗糖，\n也有真青柚香')
  // 10 字以内不断行
  assert.deepEqual(headlineLines('午后三点，喝青柚'), ['午后三点，喝青柚'])
  // 无标点时保持一行，交给 CSS 自动截断 / 缩字号
  const noPunct = '这是一段没有任何标点但是很长很长的海报主标题文字'
  assert.deepEqual(headlineLines(noPunct), [noPunct])
  assert.deepEqual(headlineLines('  '), [])
  // 手动换行时忽略空行并 trim
  assert.deepEqual(headlineLines('  第一行  \n\n  第二行 '), ['第一行', '第二行'])

  const sizes = ['3:4', '9:16', '1:1'] as const
  const expected: Record<(typeof sizes)[number], number[]> = {
    '3:4': [86, 76, 64, 54],
    '9:16': [96, 84, 72, 60],
    '1:1': [70, 60, 50, 42],
  }
  for (const size of sizes) {
    const short = posterTitleFontSize(size, 'AI超级助理')
    const medium = posterTitleFontSize(size, '午后三点给自己一罐AI超级助理呀')
    const longer = posterTitleFontSize(size, '午后三点给自己一罐AI超级助理把今天剩下的时间慢慢还给自己')
    const longest = posterTitleFontSize(size, LONG_COPY_SAMPLE.title)
    assert.deepEqual([short, medium, longer, longest], expected[size], `${size} 的标题字号分档`)
    assert.ok(short > medium && medium > longer && longer > longest, `${size} 字号应逐档变小`)
    // 空白与换行不参与字数统计
    assert.equal(posterTitleFontSize(size, '午后三点，\n给自己一罐青柚'), short)
  }
  // 长文案标题在 1:1 方形上进一步缩小，避免挤爆底部
  assert.ok(posterTitleFontSize('1:1', LONG_COPY_SAMPLE.title) < posterTitleFontSize('3:4', LONG_COPY_SAMPLE.title))
  assert.equal(posterTitleFontSize('3:4', LONG_COPY_SAMPLE.title), 54)
  assert.equal(posterTitleFontSize('3:4', ''), 86)
})

/* ------------------------------------------------------------------ */
/* 4. 尺寸 / 主题 / 预览约束                                            */
/* ------------------------------------------------------------------ */

test('三档尺寸与原页画布一致：1080×1440 / 1080×1920 / 1080×1080，预览不超出 300×460', () => {
  const meta34 = posterSizeMeta('3:4')
  assert.deepEqual(
    { label: meta34.label, ratio: meta34.ratio, width: meta34.width, height: meta34.height },
    { label: '3:4', ratio: '3 / 4', width: 1080, height: 1440 },
  )
  assert.equal(meta34.description, POSTER_SIZES[0]!.description)
  assert.deepEqual(
    { width: posterSizeMeta('9:16').width, height: posterSizeMeta('9:16').height, label: posterSizeMeta('9:16').label },
    { width: 1080, height: 1920, label: '9:16' },
  )
  assert.deepEqual(
    { width: posterSizeMeta('1:1').width, height: posterSizeMeta('1:1').height, label: posterSizeMeta('1:1').label },
    { width: 1080, height: 1080, label: '1:1' },
  )
  assert.deepEqual(POSTER_SIZE_DIMENSIONS, {
    '3:4': { width: 1080, height: 1440 },
    '9:16': { width: 1080, height: 1920 },
    '1:1': { width: 1080, height: 1080 },
  })
  assert.equal(POSTER_PREVIEW_MAX_WIDTH, 300)
  assert.equal(POSTER_PREVIEW_MAX_HEIGHT, 460)
  assert.equal(posterPreviewWidth('3:4'), 300)
  assert.equal(posterPreviewWidth('9:16'), 259)
  assert.equal(posterPreviewWidth('1:1'), 300)
  for (const size of ['3:4', '9:16', '1:1'] as const) {
    const meta = posterSizeMeta(size)
    const width = posterPreviewWidth(size)
    assert.ok(width <= POSTER_PREVIEW_MAX_WIDTH, `${size} 预览宽不超上限`)
    const height = Math.round((width * meta.height) / meta.width)
    assert.ok(height <= POSTER_PREVIEW_MAX_HEIGHT + 1, `${size} 预览高不超上限（四舍五入容差 1px）`)
    assert.ok(Math.abs(width / height - meta.width / meta.height) < 0.01, `${size} 预览保持画布比例`)
  }
})

test('预览要点上限：1:1 最多 3 条，其余最多 5 条；超出时给出隐藏数量', () => {
  assert.deepEqual(POSTER_MAX_PREVIEW_BULLETS, { '3:4': 5, '9:16': 5, '1:1': 3 })
  const base = firstDraftOf('marketing-selling-point')
  assert.equal(bulletsOf(base).length, 3)
  for (const size of ['3:4', '9:16', '1:1'] as const) {
    assert.equal(previewBullets(base, size).length, 3)
    assert.equal(hiddenBulletCount(base, size), 0)
  }
  const five = cloneDraft(base)
  five.bulletsText = ['要点一', '要点二', '要点三', '要点四', '要点五'].join('\n')
  assert.equal(previewBullets(five, '3:4').length, 5)
  assert.equal(previewBullets(five, '9:16').length, 5)
  assert.deepEqual(previewBullets(five, '1:1').map((item) => item.title), ['要点一', '要点二', '要点三'])
  assert.equal(hiddenBulletCount(five, '3:4'), 0)
  assert.equal(hiddenBulletCount(five, '1:1'), 2)
  const six = cloneDraft(five)
  six.bulletsText += '\n要点六'
  assert.equal(previewBullets(six, '3:4').length, 5)
  assert.equal(hiddenBulletCount(six, '3:4'), 1)
  assert.equal(hiddenBulletCount(six, '9:16'), 1)
  assert.equal(hiddenBulletCount(six, '1:1'), 3)
  // 要点条目的说明也能解析并用在版式里
  const withDesc = cloneDraft(base)
  withDesc.bulletsText = '0 蔗糖 0 脂肪｜每罐约 18 kcal\n真实青柚汁添加｜果香自然'
  assert.equal(previewBullets(withDesc, '3:4')[0]!.desc, '每罐约 18 kcal')
})

test('配图与标签：全部草稿图片来自共享 demoImages；缺图 id 返回 undefined 供占位；空串可表示缺图', () => {
  assert.equal(getDemoImage(''), undefined)
  assert.equal(getDemoImage('scene-ice'), demoImages['scene-ice'])
  assert.equal(getDemoImage('not-an-image'), undefined)
  for (const id of demoProduct.imageIds) {
    assert.ok(getDemoImage(id), `产品图 ${id} 应能取到本地示例`)
    assert.ok(POSTER_IMAGE_LABELS[id], `产品图 ${id} 应有中文下拉标签`)
    assert.equal(posterImageLabel(id), POSTER_IMAGE_LABELS[id])
  }
  assert.equal(Object.keys(POSTER_IMAGE_LABELS).length, 10)
  assert.equal(posterImageLabel('unknown-id'), 'unknown-id')
  assert.equal(posterImageLabel(''), '')
  for (const draft of buildPosterDrafts(demoProduct)) {
    assert.ok(getDemoImage(draft.imageId), `${draft.id} 的配图应可解析`)
    assert.ok(Object.prototype.hasOwnProperty.call(POSTER_IMAGE_LABELS, draft.imageId))
  }
  // 缺图状态由草稿 imageId 为空串或未知 id 表达
  const missing = cloneDraft(firstDraftOf('product-ingredient'))
  missing.imageId = ''
  assert.equal(getDemoImage(missing.imageId), undefined)
  missing.imageId = 'missing-image'
  assert.equal(getDemoImage(missing.imageId), undefined)
})

/* ------------------------------------------------------------------ */
/* 5. 质检：默认全部通过；编辑可达 fail / warn                         */
/* ------------------------------------------------------------------ */

test('质检默认：10 个草稿的必填 / 事实核对 / 错字与标点 / 合规禁用词全部 pass', () => {
  const all = buildPosterDrafts(demoProduct)
  for (const draft of all) {
    const checks = runPosterChecks(draft, demoProduct)
    assert.deepEqual(
      checks.map((item) => item.id),
      ['required', 'fact', 'typo', 'compliance'],
      `${draft.id} 的检查项与原页一致`,
    )
    assert.deepEqual(checks.map((item) => item.label), ['必填文案', '事实核对', '错字与标点', '合规禁用词'])
    assert.deepEqual(
      checks.map((item) => item.level),
      ['pass', 'pass', 'pass', 'pass'],
      `${draft.id} 默认应全部通过：${checks.map((item) => item.detail).join(' | ')}`,
    )
    assert.ok(checks.every((item) => item.detail.length > 0))
    assert.equal(posterHasFail(checks), false)
    assert.equal(posterHasWarn(checks), false)
  }
  assert.ok(previewFooterNote().includes('UI 预览'))
})

test('质检 fail：空主标题 / 空副标题 / 空卖点条触发必填失败；极限词触发合规失败；导出前可据此阻断', () => {
  const base = firstDraftOf('product-ingredient')

  const noTitle = cloneDraft(base)
  noTitle.title = '   '
  const titleChecks = runPosterChecks(noTitle, demoProduct)
  assert.equal(titleChecks.find((item) => item.id === 'required')!.level, 'fail')
  assert.equal(posterHasFail(titleChecks), true)
  assert.ok(titleChecks.find((item) => item.id === 'required')!.detail.includes('主标题'))

  const noSubtitle = cloneDraft(base)
  noSubtitle.subtitle = ''
  assert.equal(runPosterChecks(noSubtitle, demoProduct).find((item) => item.id === 'required')!.level, 'fail')

  const noBullets = cloneDraft(base)
  noBullets.bulletsText = ' \n\n '
  const bulletChecks = runPosterChecks(noBullets, demoProduct)
  assert.equal(bulletChecks.find((item) => item.id === 'required')!.level, 'fail')
  assert.equal(bulletChecks.find((item) => item.id === 'compliance')!.level, 'pass')
  assert.equal(bulletChecks.find((item) => item.id === 'fact')!.level, 'pass')

  const banned = cloneDraft(base)
  banned.title = '最好的AI超级助理'
  const bannedChecks = runPosterChecks(banned, demoProduct)
  const compliance = bannedChecks.find((item) => item.id === 'compliance')!
  assert.equal(compliance.level, 'fail')
  assert.ok(compliance.detail.includes('最'))
  assert.ok(compliance.detail.includes('请修改文案'))
  assert.equal(posterHasFail(bannedChecks), true)

  for (const word of ['第一', '绝对', '100%', '保证', '彻底', '唯一']) {
    const draft = cloneDraft(base)
    draft.footnote = `这是示例脚注，包含${word}表达`
    assert.equal(runPosterChecks(draft, demoProduct).find((item) => item.id === 'compliance')!.level, 'fail', word)
  }

  // 只包含禁用词本身也会失败；合规词通过
  const safe = cloneDraft(base)
  safe.footnote = '示例脚注：不承诺功效，具体以产品标签为准。'
  assert.equal(runPosterChecks(safe, demoProduct).find((item) => item.id === 'compliance')!.level, 'pass')
})

test('质检 warn：未在共享样例 / 产品资料中找到原文时提示人工核对；源资料为空时提示无法回源；不阻断导出', () => {
  const base = firstDraftOf('marketing-scene')
  const edited = cloneDraft(base)
  edited.title = '新品上市，午后来点不一样的气泡'
  const checks = runPosterChecks(edited, demoProduct)
  const fact = checks.find((item) => item.id === 'fact')!
  assert.equal(fact.level, 'warn')
  assert.ok(fact.detail.includes('人工核对'))
  assert.ok(fact.detail.includes('新品上市'))
  assert.equal(posterHasFail(checks), false)
  assert.equal(posterHasWarn(checks), true)
  assert.equal(checks.find((item) => item.id === 'required')!.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'compliance')!.level, 'pass')

  // 来源资料为空时无法回源：事实核对为 warn（共享资料只挂在完整样例产品上）
  const emptySource: typeof demoProduct = {
    ...demoProduct,
    id: 'no-source-product',
    name: '',
    brand: '',
    category: '',
    description: '',
    tagline: '',
    materials: [],
    targetUsers: [],
    scenarios: [],
    sellingPoints: [],
    tone: '',
  }
  const bareChecks = runPosterChecks(cloneDraft(base), emptySource)
  assert.equal(bareChecks.find((item) => item.id === 'fact')!.level, 'warn')
  assert.ok(bareChecks.find((item) => item.id === 'fact')!.detail.includes('无法回源核对'))

  // 重复标点 / 多余空格 / 重复用词：错字与标点为 warn
  const punctuation = cloneDraft(base)
  punctuation.footnote = '示例脚注。。请核对'
  assert.equal(runPosterChecks(punctuation, demoProduct).find((item) => item.id === 'typo')!.level, 'warn')
  const spaces = cloneDraft(base)
  spaces.footnote = '示例  脚注'
  assert.equal(runPosterChecks(spaces, demoProduct).find((item) => item.id === 'typo')!.level, 'warn')
  const repeated = cloneDraft(base)
  repeated.footnote = '示例123123123'
  assert.equal(runPosterChecks(repeated, demoProduct).find((item) => item.id === 'typo')!.level, 'warn')
})

test('填入长文案示例：只改当前草稿，不产生 fail；标题字号降档，说明字段和要点说明一并生效', () => {
  const base = firstDraftOf('product-ingredient')
  const snapshot = JSON.stringify(base)
  const long = withLongCopySample(base)
  assert.notEqual(long, base)
  assert.equal(JSON.stringify(base), snapshot)
  assert.equal(long.title, LONG_COPY_SAMPLE.title)
  assert.equal(long.subtitle, LONG_COPY_SAMPLE.subtitle)
  assert.equal(long.bulletsText, LONG_COPY_SAMPLE.bulletsText)
  assert.equal(long.footnote, LONG_COPY_SAMPLE.footnote)
  assert.equal(long.callToAction, LONG_COPY_SAMPLE.callToAction)
  assert.equal(long.badge, base.badge)
  assert.equal(long.imageId, base.imageId)
  assert.ok(Array.from(LONG_COPY_SAMPLE.title).length > 50)
  assert.ok(Array.from(LONG_COPY_SAMPLE.subtitle).length > 40)
  const bullets = bulletsOf(long)
  assert.equal(bullets.length, 3)
  assert.ok(bullets.every((item) => item.title.length > 0 && item.desc.length > 0))
  assert.ok(bullets.every((item) => Array.from(item.desc).length > 20))

  const checks = runPosterChecks(long, demoProduct)
  assert.equal(posterHasFail(checks), false)
  assert.equal(checks.find((item) => item.id === 'required')!.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'compliance')!.level, 'pass')
  assert.equal(checks.find((item) => item.id === 'typo')!.level, 'pass')
  // 长文案让标题进入最小字号档
  assert.equal(posterTitleFontSize('3:4', base.title), 86)
  assert.equal(posterTitleFontSize('3:4', long.title), 54)
  assert.equal(posterTitleFontSize('9:16', long.title), 60)
  assert.equal(posterTitleFontSize('1:1', long.title), 42)
  // 长文案中的标签文案保持纯文本（可包含全角标点，不含 HTML 标签）
  assert.equal(/<[a-z/]/i.test(JSON.stringify(LONG_COPY_SAMPLE)), false)
})

/* ------------------------------------------------------------------ */
/* 6. 标签 / 导出文件名 / 作品与历史样例映射                            */
/* ------------------------------------------------------------------ */

test('草稿标签与作品标题：压成单行并按字符（不是 UTF-16 单元）截断', () => {
  assert.equal(draftChipLabel(firstDraftOf('marketing-scene')), '每天写内容， 先让助理出初稿')
  const long = cloneDraft(firstDraftOf('marketing-scene'))
  long.title = '这是一个特别特别长的海报主标题用于检查截断行为'
  const label = draftChipLabel(long)
  assert.equal(Array.from(label).length, 19)
  assert.ok(label.endsWith('…'))
  assert.equal(label, '这是一个特别特别长的海报主标题用于检…')
  long.title = '😀'.repeat(20)
  assert.equal(draftChipLabel(long), `${'😀'.repeat(18)}…`)
  assert.equal(Array.from(draftChipLabel(long, 4)).pop(), '…')
  long.title = '   '
  long.badge = '角标兜底'
  assert.equal(draftChipLabel(long), '角标兜底')
  long.badge = ''
  assert.equal(draftChipLabel(long), '未命名草稿')
  assert.equal(kindLabelOf('marketing-selling-point'), '营销卖点')
  assert.equal(kindLabelOf('product-ingredient'), '产品成分')
})

test('建议导出文件名只用于界面展示：清理换行与路径字符，空字段有兜底', () => {
  const base = firstDraftOf('marketing-scene')
  assert.equal(suggestedExportFileName(base, 'png'), 'AI超级助理-内容创作.png')
  assert.equal(suggestedExportFileName(base, 'html'), 'AI超级助理-内容创作.html')
  const tricky = cloneDraft(base)
  tricky.productName = '青柚/气泡水\n限定'
  tricky.badge = 'A\\B:C*D?E"F<G>H|I'
  const png = suggestedExportFileName(tricky, 'png')
  assert.ok(png.endsWith('.png'))
  assert.equal(/[\\/:*?"<>|\n]/.test(png), false)
  assert.ok(png.startsWith('青柚 气泡水 限定-'))
  const bare = cloneDraft(base)
  bare.productName = ''
  bare.badge = '  '
  bare.kind = 'marketing-selling-point'
  assert.equal(suggestedExportFileName(bare, 'html'), '未命名产品-营销卖点.html')
})

test('作品快照与历史样张映射：保存用副本隔离编辑；三张预置样张均能映射回对应种类草稿', () => {
  const draft = firstDraftOf('marketing-scene')
  const work: PosterWork = { id: 'poster-work-1', draft: cloneDraft(draft), size: '3:4', theme: 'warm-brown' }
  assert.equal(workTitle(work), '每天写内容， 先让助理出初稿')
  // 编辑当前草稿不影响已保存快照
  draft.title = '保存后又被编辑'
  assert.equal(work.draft.title, posterCopyById['copy-scene']!.title)
  assert.equal(workTitle(work), '每天写内容， 先让助理出初稿')
  const emptyTitle = cloneDraft(work.draft)
  emptyTitle.title = '\n '
  emptyTitle.badge = '徽标兜底'
  assert.equal(workTitle({ ...work, draft: emptyTitle }), '徽标兜底')
  emptyTitle.badge = ''
  assert.equal(workTitle({ ...work, draft: emptyTitle }), '未命名作品')

  // 模拟页面的“打开历史样张为实时预览”：按 sample.kind 找草稿，copyId 必须命中；配图用 sample.imageId。
  const all = buildPosterDrafts(productById[samplePosters[0]!.productId] ?? demoProduct)
  for (const sample of samplePosters) {
    assert.equal(sample.productId, DEMO_PRODUCT_ID)
    const sourceDrafts = draftsForKind(all, sample.kind)
    assert.ok(sourceDrafts.length > 0, `${sample.id} 应有对应种类草稿`)
    const base = sourceDrafts.find((item) => item.id === sample.copyId) ?? sourceDrafts[0]!
    assert.equal(base.id, sample.copyId, `${sample.id} 的 copyId 应命中草稿`)
    assert.ok(getDemoImage(sample.imageId), `${sample.id} 的 imageId 应可解析`)
    const loaded: PosterDraft = { ...cloneDraft(base), imageId: sample.imageId || base.imageId }
    assert.equal(loaded.kind, sample.kind)
    assert.equal(loaded.imageId, sample.imageId)
    assert.equal(loaded.productName, 'AI超级助理')
    assert.equal(getDemoImage(loaded.imageId)!.id, sample.imageId)
    // 载入后尺寸与主题跟随样张元数据，且都来自共享目录
    assert.ok(POSTER_SIZES.some((item) => item.id === sample.size))
    assert.ok(POSTER_THEME_BY_ID[sample.theme])
    assert.ok(sample.templateLabel.length > 0)
  }
  // 切换三档尺寸 / 三套主题 / 三类模板的组合都有定义
  for (const kind of POSTER_KINDS) {
    assert.ok(draftsForKind(all, kind.id).length >= 2)
    for (const size of POSTER_SIZES) {
      assert.ok(posterPreviewWidth(size.id) > 0)
      for (const theme of POSTER_THEMES) assert.ok(posterThemePalette(theme.id).background)
    }
  }
})

/* ------------------------------------------------------------------ */
/* 7. 源码边界：完整对齐原页控件 / 安全 React 渲染 / 无网络存储下载      */
/* ------------------------------------------------------------------ */

test('界面内容完整：步骤、字段、三类模板、尺寸、主题、历史弹层、导出与预览态文案都在源码中', () => {
  const page = readSource(`${FEATURE_DIR}/TemplatePostersPage.tsx`)
  const canvas = readSource(`${FEATURE_DIR}/PosterCanvas.tsx`)
  const model = readSource(`${FEATURE_DIR}/model.ts`)
  const css = readSource(`${FEATURE_DIR}/template-posters.css`)
  const all = `${page}\n${canvas}\n${model}`

  const requiredInPage = [
    'export default function TemplatePostersPage',
    'TemplatePostersPageProps',
    'onNotice',
    "import './template-posters.css'",
    'POSTER_KINDS',
    'POSTER_SIZES',
    'POSTER_THEMES',
    'samplePosters',
    'previewFooterNote()',
    '1 · 选模板',
    '2 · 文案与样式',
    '3 · 质检（事实核对 · 错字检查 · 合规检查）',
    '未生成',
    '作品库（',
    '历史样张',
    '预览 · ',
    '选择产品后这里会显示海报预览',
    '当前为空态预览',
    // 原页 1 步：产品 / 三类模板 / 草稿起点
    'aria-label="选择产品"',
    'POSTER_PRODUCT_OPTIONS',
    '选一条文案作为起点',
    '已选草稿：',
    '共享样例文案',
    '资料派生示例',
    // 原页 2 步：字段与样式
    '主标题（可回车断行）',
    '副标题 / 一句利益',
    '卖点条 / 组成项（每行一条，格式：标题｜说明）',
    '脚注（证据 / 解决路径）',
    '角标（左上标签）',
    '落款（底部品牌）',
    '行动语（底部按钮）',
    '恢复草稿原文',
    '填入长文案示例',
    '长文案会自动缩小标题字号并限制行数',
    '1:1 版式最多展示',
    '尺寸',
    '配色',
    '配图',
    '不使用配图（缺图占位）',
    'aria-label="海报尺寸"',
    'aria-label="海报配色"',
    // 原页 3 步：质检（检查项标签由 model 输出并在页面逐条渲染）
    'runPosterChecks(draft, product)',
    'tp-check is-${item.level}',
    'item.label',
    'item.detail',
    '质检有未通过项，导出前请先修改文案',
    '质检有提示项，导出前请核对带 ⚠ 的条目',
    // 导出 / 保存 / 历史
    '导出 PNG',
    '正在导出…',
    '下载 HTML',
    '存为作品',
    '建议文件名：',
    '仅展示，未写入磁盘',
    'PNG 导出预览',
    'HTML 导出预览',
    '关闭导出预览',
    'aria-label="海报实时预览"',
    'title="删除"',
    '打开为实时预览',
    'role="dialog"',
    'aria-modal="true"',
    'aria-labelledby="tp-history-title"',
    "event.key === 'Escape'",
    'aria-label="关闭历史样张"',
    'aria-label="关闭提示"',
    'role="status"',
    'aria-live="polite"',
    'UI 预览',
    '当前草稿缺少可用配图',
    '当前 {size} 版式只展示前',
  ]
  for (const text of requiredInPage) {
    assert.ok(page.includes(text), `TemplatePostersPage.tsx 缺少预期内容：${text}`)
  }

  // 预览画布：三种模板不同的内容层次 + 缺图占位 + 长文省略
  const requiredInCanvas = [
    'export function PosterCanvas',
    'role="img"',
    'data-poster-kind={kind}',
    'data-poster-size={size}',
    'data-poster-theme={theme}',
    'data-media-state={image ? \'image\' : \'missing\'}',
    '缺图占位',
    '未填写主标题',
    '未填写卖点条 / 组成项',
    "kind === 'marketing-scene'",
    "kind === 'marketing-selling-point'",
    'tp-poster__content--scene',
    'tp-poster__content--selling',
    'tp-poster__content--ingredient',
    'tp-poster__media tp-poster__media--${variant}',
    'variant="hero"',
    'variant="thumb"',
    'variant="tall"',
    'tp-poster__points tp-poster__points--${variant}',
    "'scene' | 'cards' | 'ingredient'",
    'tp-poster__footnote',
    'tp-poster__cta',
    'tp-poster__signature',
    'formatHeadline(draft.title)',
    'posterTitleFontSize(size, draft.title)',
    'src={image.src}',
    'alt={image.alt}',
  ]
  for (const text of requiredInCanvas) {
    assert.ok(canvas.includes(text), `PosterCanvas.tsx 缺少预期内容：${text}`)
  }
  for (const text of [
    'marketing-scene',
    'marketing-selling-point',
    'product-ingredient',
    'derived-preview',
    'shared-sample',
    '空态预览 · 尚无产品档案',
    '（缺资料示例）',
    '（完整样例）',
    '必填文案',
    '事实核对',
    '错字与标点',
    '合规禁用词',
  ]) {
    assert.ok(all.includes(text), `feature 源码缺少：${text}`)
  }

  // 样式：布局 / 三档尺寸 / 色板自定义属性 / 文本截断 / 响应式断点
  for (const marker of [
    'aspect-ratio: var(--tp-w) / var(--tp-h)',
    'container-type: inline-size',
    '--tp-u: calc(100cqw / 1080)',
    "data-poster-size='3:4'",
    "data-poster-size='9:16'",
    "data-poster-size='1:1'",
    '--tp-title-size',
    '-webkit-line-clamp',
    'display: -webkit-box',
    'overflow-wrap: anywhere',
    '@media (max-width: 1180px)',
    '@media (max-width: 720px)',
    '@media (prefers-reduced-motion: reduce)',
    '@keyframes tp-spin',
    'var(--card)',
    'var(--border)',
    'var(--foreground)',
    'var(--primary)',
  ]) {
    assert.ok(css.includes(marker), `template-posters.css 缺少预期样式：${marker}`)
  }
  // 原页布局：左列编辑 / 右侧吸附预览，1180px 折叠为单列
  assert.ok(css.includes('.tp-page .tp-layout {'))
  assert.ok(css.includes('position: sticky'))
  assert.ok(/@media \(max-width: 1180px\) \{[\s\S]*?\.tp-layout \{\s*flex-direction: column;\s*\}/.test(css))
})

test('所有业务动作都走 previewNotice / createPreviewNotice 并在页内提示；通知回调可选，刷新不落盘', () => {
  const page = readSource(`${FEATURE_DIR}/TemplatePostersPage.tsx`)
  const cleaned = stripComments(page)

  // 每个 notify 都先设置页内提示并调用可选的 onNotice
  assert.ok(cleaned.includes('setNotice({ text: next.text, tone })'))
  assert.ok(cleaned.includes('onNotice?.(next)'))
  assert.ok((cleaned.match(/\bnotify\(/g) ?? []).length >= 15, '各交互处理器应调用 notify')
  assert.ok(cleaned.includes("const [notice, setNotice] = useState<NoticeState | null>(null)"))
  assert.ok(cleaned.includes('setNotice(null)'), '提示条可关闭')
  assert.ok(cleaned.includes('{notice.text}'), '提示条以纯文本渲染')
  assert.ok(cleaned.includes('createPreviewNotice('), '页内额外动作使用 createPreviewNotice')
  assert.ok(cleaned.includes('previewFooterNote()'), '页脚使用统一只读说明')

  // 所有标准动作 id 必须存在于共享 PREVIEW_ACTIONS，并覆盖 U3 规定的动作
  const actionIds = [...cleaned.matchAll(/previewNotice\('([^']+)'/g)].map((match) => match[1]!)
  assert.ok(actionIds.length >= 9)
  const expected = [
    'select-product',
    'select-template',
    'select-copy-draft',
    'edit-copy',
    'switch-size',
    'switch-theme',
    'save-poster-work',
    'open-poster-history',
    'export-poster',
  ]
  for (const id of expected) {
    assert.ok(isPreviewAction(id), `${id} 应是共享标准动作`)
    assert.ok(actionIds.includes(id), `页面应调用 previewNotice('${id}')`)
  }
  for (const id of actionIds) assert.ok(isPreviewAction(id), `previewNotice 的 action 必须是共享标准动作：${id}`)
  for (const label of ['切换版式配图', '填入长文案示例', '恢复草稿原文', '下载 HTML', '删除作品']) {
    assert.ok(cleaned.includes(`createPreviewNotice('${label}'`), `页内自定义动作用 createPreviewNotice('${label}')`)
  }

  // 没有异步真实服务：无 fetch / 网络对象 / 存储对象 / 模型调用
  assert.equal(/\basync\b|\bawait\b/.test(`${cleaned}\n${stripComments(readSource(`${FEATURE_DIR}/model.ts`))}`), false)

  // 页面是客户端内存状态：没有外部 store / reducer 依赖，所有状态均在组件内 useState
  assert.ok(cleaned.includes('useState<PosterWork[]>([])'), '作品库初始为空，仅当前会话保存')
  assert.ok(cleaned.includes("useState<ExportFeedback | null>(null)"))
  assert.ok(cleaned.includes('window.setTimeout('), '导出只做本地预览计时反馈')
  assert.ok(cleaned.includes('window.clearTimeout('), '卸载或切换时清理计时器')
  assert.ok(cleaned.includes('if (exportRunRef.current !== run) return'), '旧草稿的导出反馈不会串到新预览')
})

test('安全渲染：不使用 HTML 注入 / 可执行字符串 / 动态脚本；文本全部作为 React 文本节点输出', () => {
  const featureFiles = readdirSync(join(ROOT, FEATURE_DIR)).filter((name) => /\.(?:tsx?|css)$/.test(name))
  assert.ok(featureFiles.includes('TemplatePostersPage.tsx'))
  assert.ok(featureFiles.includes('PosterCanvas.tsx'))
  assert.ok(featureFiles.includes('model.ts'))
  assert.ok(featureFiles.includes('template-posters.css'))

  const page = stripComments(readSource(`${FEATURE_DIR}/TemplatePostersPage.tsx`))
  const canvas = stripComments(readSource(`${FEATURE_DIR}/PosterCanvas.tsx`))
  const model = stripComments(readSource(`${FEATURE_DIR}/model.ts`))
  const css = stripComments(readSource(`${FEATURE_DIR}/template-posters.css`))
  const tsCombined = `${page}\n${canvas}\n${model}`

  // 原始文件里也不允许出现这些危险 token（含注释之外的任何地方）
  const rawAll =
    readSource(`${FEATURE_DIR}/TemplatePostersPage.tsx`) +
    readSource(`${FEATURE_DIR}/PosterCanvas.tsx`) +
    readSource(`${FEATURE_DIR}/model.ts`) +
    readSource(`${FEATURE_DIR}/template-posters.css`)
  for (const token of ['dangerouslySetInnerHTML', 'innerHTML', 'outerHTML', 'document.write', 'insertAdjacentHTML', 'eval(', 'new Function', 'javascript:', 'srcdoc']) {
    assert.equal(rawAll.includes(token), false, `feature 源码不应出现 ${token}`)
  }

  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /XMLHttpRequest/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /EventSource/],
    ['sendBeacon', /navigator\.sendBeacon/],
    ['localStorage', /localStorage/],
    ['sessionStorage', /sessionStorage/],
    ['indexedDB', /indexedDB/],
    ['document.cookie', /document\.cookie/],
    ['dangerouslySetInnerHTML', /dangerouslySetInnerHTML/],
    ['innerHTML / outerHTML', /(?:inner|outer)HTML/],
    ['html-to-image / toPng', /html-to-image|\btoPng\b/],
    ['Blob / File', /\bnew\s+Blob\b|\bnew\s+File\b/],
    ['createObjectURL / revokeObjectURL', /URL\.(?:create|revoke)ObjectURL/],
    ['anchor download property', /\.download\s*=/],
    ['download attribute', /setAttribute\(\s*['"]download['"]|\bdownload\s*=/],
    ['dynamic anchor', /document\.createElement\(['"]a['"]\)/],
    ['programmatic click', /\.click\s*\(/],
    ['window.open', /window\.open\s*\(/],
    ['clipboard', /navigator\.clipboard/],
    ['eval', /\beval\s*\(/],
    ['new Function', /new Function\s*\(/],
    ['FileReader', /FileReader/],
    ['file picker API', /show(?:Open|Save)FilePicker/],
    ['file input', /type=['"]file['"]/],
    ['old service import', /from ['"][^'"]*(?:\/services\/|\/api\/|\/auth\/|\/agent\/|@\/features\/home)/],
    ['DSH / model SDK', /@deepseek-ai\/|dsh-sdk|runPrompt|generateImage/i],
    ['external URL', /https?:\/\//],
    ['network import', /from ['"][^'"]*(?:axios|ws|socket\.io|node-fetch)/],
    ['style url()', /url\s*\(/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(tsCombined), false, `TemplatePostersPage / PosterCanvas / model 不应出现 ${name}`)
  }
  // CSS 不加载外部资源、不覆盖全局壳层
  assert.equal(/@import|url\s*\(|https?:\/\//i.test(css), false)

  // 模型层保持纯净：不依赖 React / DOM / 定时器 / 网络
  assert.deepEqual(importsOf(readSource(`${FEATURE_DIR}/model.ts`)), ['../../local/ui-reference/index.ts'])
  assert.equal(/\b(?:window|document|React|setTimeout|setInterval)\b/.test(model), false)

  // 图片 src 只来自共享示例素材的 image 对象（data URL），不接受用户输入或外链
  assert.ok(canvas.includes('<img src={image.src} alt={image.alt} width={image.width} height={image.height} draggable={false} />'))
  assert.equal(/<img[^>]*\bsrc=\{(?!image\.src\})/.test(canvas), false)
  assert.equal(/<img[^>]*\bsrc=\{(?!image\.src\})/.test(page), false)
  assert.equal(/<img[^>]*\bsrc=["']/.test(`${page}\n${canvas}`), false)
  // 页面不直接拼装 HTML 字符串；所有可编辑字段都走受控 value + onChange
  for (const field of ['title', 'subtitle', 'bulletsText', 'footnote', 'badge', 'signature', 'callToAction']) {
    assert.ok(page.includes(`draft.${field}`), `编辑区应绑定草稿字段 ${field}`)
  }
  assert.ok((page.match(/onChange=\{/g) ?? []).length >= 9, '全部输入控件都是受控输入')
  assert.ok(page.includes('value={draft.title}'))
  assert.ok(page.includes('value={draft.bulletsText}'))
  assert.ok(page.includes('value={draft.subtitle}'))
  assert.ok(page.includes('value={draft.footnote}'))
  assert.ok(page.includes('value={draft.callToAction}'))
})

test('导入边界：页面仅依赖 React、图标、共享 ui-reference 与自身目录；样式限定在 .tp-page 作用域', () => {
  const pageSource = readSource(`${FEATURE_DIR}/TemplatePostersPage.tsx`)
  const canvasSource = readSource(`${FEATURE_DIR}/PosterCanvas.tsx`)
  const modelSource = readSource(`${FEATURE_DIR}/model.ts`)
  assert.deepEqual(importsOf(pageSource).sort(), [
    '../../local/ui-reference/index.ts',
    './PosterCanvas.tsx',
    './model.ts',
    './template-posters.css',
    'lucide-react',
    'react',
  ])
  assert.deepEqual(importsOf(canvasSource).sort(), [
    '../../local/ui-reference/index.ts',
    './model.ts',
    'lucide-react',
    'react',
  ])
  assert.deepEqual(importsOf(modelSource), ['../../local/ui-reference/index.ts'])
  // 相对导入都带 .ts / .tsx 扩展且落在共享底座或自身目录
  for (const source of [pageSource, canvasSource, modelSource]) {
    for (const spec of importsOf(source)) {
      if (spec.startsWith('.')) {
        assert.match(spec, /\.(?:ts|tsx|css)$/, `相对导入应显式带扩展名：${spec}`)
      }
    }
  }
  // 没有导入旧 UI 库 / 服务 / store / i18n / router
  for (const source of [pageSource, canvasSource, modelSource]) {
    const cleaned = stripComments(source)
    assert.equal(/@no996|react-i18next|react-router|@\/i18n|@\/services|@\/api|@\/auth|@\/agent/.test(cleaned), false)
  }

  // CSS 作用域解析：每个选择器都必须以 .tp-page 开头
  const css = stripComments(readSource(`${FEATURE_DIR}/template-posters.css`))
  assert.equal(css.includes('!important'), false)
  let scoped = css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '')
  scoped = scoped.replace(/@media[^{]*\{/g, '')
  const selectors: string[] = []
  for (const match of scoped.matchAll(/([^{}]+)\{/g)) {
    for (const part of match[1]!.split(',')) {
      const selector = part.trim()
      if (selector) selectors.push(selector)
    }
  }
  assert.ok(selectors.length > 140, `应解析到足够的 scoped 规则（实际 ${selectors.length}）`)
  // 仅允许页面根节点内的通用盒模型重置（.tp-page * / ::before / ::after），不触碰页面外任何节点
  const scopedResets = new Set(['.tp-page *', '.tp-page *::before', '.tp-page *::after'])
  for (const selector of selectors) {
    assert.ok(
      selector.startsWith('.tp-page'),
      `template-posters.css 的每个选择器都必须以 .tp-page 开头，发现：${selector}`,
    )
    if (scopedResets.has(selector)) continue
    assert.equal(
      /(?:^|[,\s>+~])(?:body|html|:root|\*)(?:$|[\s,.:#[\s>+~])/.test(selector.replace(/\.tp-page\s*/, '')),
      false,
      `不应夹带全局选择器：${selector}`,
    )
  }
  // 唯一允许的 fixed 定位是历史样张弹层遮罩，且位于页面根节点内（不写整页 fixed 布局）
  const fixedMatches = [...css.matchAll(/position:\s*fixed/g)]
  assert.equal(fixedMatches.length, 1)
  const overlayRule = css.slice(css.indexOf('.tp-page .tp-modal-overlay'), css.indexOf('}', css.indexOf('.tp-page .tp-modal-overlay')) + 1)
  assert.ok(overlayRule.includes('position: fixed'))
  assert.equal(/position:\s*fixed/.test(css.replace(overlayRule, '')), false)
  // 关键根布局：flex column + min-width 0；不覆盖全局令牌
  assert.ok(css.includes('.tp-page {'))
  assert.ok(/\.tp-page \{[\s\S]*?display: flex;[\s\S]*?flex-direction: column;[\s\S]*?min-width: 0;/.test(css))
  // 不使用共享 catalog 之外的尺寸 / 主题硬编码标签
  for (const hardcoded of ['3:4 小红书', '16:9', '4:5']) {
    assert.equal(css.includes(hardcoded), false)
  }
})

test('三套主题切换与三类模板的视觉层次由共享色板 / 尺寸驱动，而非写死颜色', () => {
  const canvas = readSource(`${FEATURE_DIR}/PosterCanvas.tsx`)
  const css = readSource(`${FEATURE_DIR}/template-posters.css`)
  // 画布通过内联自定义属性注入共享色板，样式全部消费 var(--tp-*)
  for (const key of [
    '--tp-bg',
    '--tp-fg',
    '--tp-muted',
    '--tp-accent',
    '--tp-accent-fg',
    '--tp-w',
    '--tp-h',
    '--tp-title-size',
  ]) {
    assert.ok(canvas.includes(`'${key}'`), `PosterCanvas 应注入 ${key}`)
    assert.ok(css.includes(`var(${key}`), `CSS 应消费 ${key}`)
  }
  assert.ok(canvas.includes('palette.background'))
  assert.ok(canvas.includes('palette.foreground'))
  assert.ok(canvas.includes('palette.accent'))
  assert.ok(canvas.includes('palette.accentForeground'))
  assert.ok(canvas.includes('posterThemePalette(theme)'))
  assert.ok(canvas.includes('posterSizeMeta(size)'))
  // 海报内部样式使用主题变量，不写死主题十六进制（红色 / 绿色只出现在页面按钮与提示的语义色）
  const posterSection = css.slice(css.indexOf('/* 海报实时画布'))
  assert.equal(/#[0-9a-f]{3,8}\b/i.test(posterSection), false, '海报画布样式不应写死十六进制色值')
  // 三类模板具备各自的版式差异：场景三列短句 / 卖点编号卡 / 成分双栏清单
  assert.ok(posterSection.includes('.tp-poster__content--scene'))
  assert.ok(posterSection.includes('grid-template-rows: auto minmax(0, 1fr) auto;'))
  assert.ok(posterSection.includes('.tp-poster__selling-head'))
  assert.ok(posterSection.includes('grid-template-columns: minmax(0, 1fr) calc(var(--tp-thumb) * var(--tp-u));'))
  assert.ok(posterSection.includes('.tp-poster__ingredient-body'))
  assert.ok(posterSection.includes('grid-template-columns: minmax(0, 1fr) calc(300 * var(--tp-u));'))
  assert.ok(posterSection.includes('.tp-poster__points--cards'))
  assert.ok(posterSection.includes('.tp-poster__points--ingredient'))
  assert.ok(posterSection.includes('aspect-ratio: 4 / 5;'))
})

test('共享样例在多轮模型调用后保持原值（只读共享约定）', () => {
  const before = JSON.stringify({ posterCopies, samplePosters, demoSellingPoints, demoInsights, product: demoProduct })
  let drafts = buildPosterDrafts(demoProduct)
  drafts = drafts.map((item) => ({ ...item, title: `本地-${item.title}`, bulletsText: '本地' }))
  for (const item of drafts) {
    withLongCopySample(item)
    runPosterChecks(item, demoProduct)
  }
  const sample = samplePosters[0]!
  const base = drafts.find((item) => item.kind === sample.kind)!
  const loaded = { ...cloneDraft(base), imageId: sample.imageId }
  loaded.title = '载入后修改'
  const state = createInitialPosterEditorState()
  if (state.draft) state.draft.badge = '改写'
  const after = JSON.stringify({ posterCopies, samplePosters, demoSellingPoints, demoInsights, product: demoProduct })
  assert.equal(after, before)
  for (const copy of posterCopies) {
    assert.ok(copy.title.length > 0 && copy.bullets.length >= 3)
    assert.equal(posterCopyById[copy.id]!.title, copy.title)
  }
})
