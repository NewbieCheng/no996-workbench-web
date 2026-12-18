import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as ui from '../../../src/local/ui-reference/index.ts'
import * as dp from '../../../src/features/detail-page/model.ts'

const FEATURE_DIR = join(process.cwd(), 'src', 'features', 'detail-page')

function readSource(name: string): string {
  return readFileSync(join(FEATURE_DIR, name), 'utf8')
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function importsOf(source: string): string[] {
  const fromImports = [...source.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!)
  const sideEffectImports = [...source.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!)
  return [...fromImports, ...sideEffectImports]
}

function demoCopy(id: 'A' | 'B' | 'C' = 'B') {
  return dp.cloneDetailCopies().find((copy) => copy.id === id)!
}

test('handoff card assembles the shared samples and keeps local edits separate', () => {
  const demo = dp.createHandoffView(ui.DEMO_PRODUCT_ID)
  assert.equal(demo.productName, ui.demoProduct.name)
  assert.equal(demo.materialsComplete, true)
  assert.deepEqual(demo.missingMaterials, [])
  assert.equal(demo.sellingPoints.length, 3)
  assert.ok(demo.sellingPoints.every((point) => point.title && point.benefit && point.evidence))
  assert.deepEqual(demo.audiences, [...ui.detailHandoff.targetUsers])
  assert.deepEqual(demo.scenes, [...ui.demoProduct.scenarios])
  assert.ok(demo.positioning.length > 0 && demo.price.length > 0 && demo.spec.length > 0)
  assert.ok(demo.resistances.length >= 2)
  assert.ok(demo.canSay.length >= 2 && demo.cannotSay.length >= 2)
  assert.ok(demo.mainline.length > 10)
  assert.equal(demo.tone, ui.detailHandoff.tone)
  assert.equal(demo.note, ui.detailHandoff.note)
  assert.deepEqual(dp.handoffMissingFields(demo), [])
  assert.notEqual(demo.audiences, ui.detailHandoff.targetUsers, 'view must copy shared arrays')
  assert.notEqual(demo.missingMaterials, ui.detailHandoff.missingMaterials)

  const missing = dp.createHandoffView(ui.MISSING_MATERIALS_PRODUCT_ID)
  assert.equal(missing.productName, ui.detailHandoffMissing.productName)
  assert.equal(missing.materialsComplete, false)
  assert.deepEqual(missing.missingMaterials, [...ui.detailHandoffMissing.missingMaterials])
  assert.deepEqual(missing.sellingPoints, [])
  assert.deepEqual(missing.audiences, [])
  assert.deepEqual(missing.scenes, [])
  assert.equal(missing.positioning, '')
  assert.equal(missing.canSay.length, 0)
  assert.equal(missing.cannotSay.length, 0)
  const missingFields = dp.handoffMissingFields(missing)
  for (const field of ['一句话定位', '核心卖点', '适用人群', '消费场景', '购买阻力', '事实边界']) {
    assert.ok(missingFields.includes(field), `missing field ${field}`)
  }

  // 未知 id 回落到演示样例，不读取共享对象引用。
  const fallback = dp.createHandoffView('not-a-product')
  assert.equal(fallback.productId, ui.DEMO_PRODUCT_ID)
})

test('handoff textarea helpers parse selling points and preserve editable newlines', () => {
  const text = '真实青柚汁添加｜果香自然｜配料表示例\n0 蔗糖 0 脂肪|每罐约 18 kcal|营养成分表示例'
  const parsed = dp.parseSellingPointLines(text)
  assert.deepEqual(parsed.map((item) => item.title), ['真实青柚汁添加', '0 蔗糖 0 脂肪'])
  assert.deepEqual(parsed.map((item) => item.benefit), ['果香自然', '每罐约 18 kcal'])
  assert.deepEqual(parsed.map((item) => item.evidence), ['配料表示例', '营养成分表示例'])
  assert.equal(
    dp.formatSellingPointLines(parsed),
    '真实青柚汁添加｜果香自然｜配料表示例\n0 蔗糖 0 脂肪｜每罐约 18 kcal｜营养成分表示例',
  )

  // 刚按回车后末尾空行不会立刻被受控值吞掉。
  assert.deepEqual(dp.editableLines('第一条\n'), ['第一条', ''])
  assert.equal(dp.linesText(dp.editableLines('第一条\n')), '第一条\n')
  assert.deepEqual(dp.editableLines(' 标题 ｜ 收益 ｜ 依据\n新行'), ['标题 ｜ 收益 ｜ 依据', '新行'])
  assert.deepEqual(dp.editableLines(''), [])
  assert.deepEqual(dp.textLines(' a \n\n b '), ['a', 'b'])
  assert.equal(dp.formatSellingPointLines(dp.parseSellingPointLines('标题｜收益｜依据\n')), '标题｜收益｜依据\n')
})

test('content framework gating and three editable copy versions behave locally', () => {
  const screens = dp.cloneDetailScreens()
  assert.equal(dp.canConfirmFramework('', screens), false)
  assert.equal(dp.canConfirmFramework('not-a-framework', screens), false)
  assert.equal(dp.canConfirmFramework('scenario', screens), true)
  assert.equal(dp.canConfirmFramework('scenario', screens.slice(0, 2)), false)
  assert.deepEqual(ui.DETAIL_FRAMEWORKS.map((item) => item.id), ['pain-point', 'scenario', 'ingredient-proof'])
  assert.deepEqual(dp.FRAMEWORK_COPY_DEFAULT, {
    'pain-point': 'A',
    scenario: 'B',
    'ingredient-proof': 'C',
  })
  assert.equal(dp.defaultCopyIdForFramework('ingredient-proof'), 'C')
  assert.equal(dp.frameworkLabel('scenario'), '场景代入')

  const copies = dp.cloneDetailCopies()
  assert.deepEqual(copies.map((copy) => copy.id), ['A', 'B', 'C'])
  assert.ok(copies.every((copy) => !dp.isCopyEdited(copy)))
  assert.notEqual(copies[0]?.bullets, ui.detailCopyVersions[0]?.bullets)
  assert.notEqual(copies[0]?.paragraphs, ui.detailCopyVersions[0]?.paragraphs)

  const edited = dp.patchCopyVersion(copies, 'B', {
    title: '本地改写的示例标题',
    bullets: ['改写条目 1', '改写条目 2'],
    paragraphs: ['改写正文第一段', '改写正文第二段'],
  })
  assert.equal(edited.find((copy) => copy.id === 'B')?.title, '本地改写的示例标题')
  assert.equal(edited.find((copy) => copy.id === 'B')?.subtitle, copies.find((copy) => copy.id === 'B')?.subtitle)
  assert.equal(copies.find((copy) => copy.id === 'B')?.title, ui.detailCopyVersions[1]?.title, 'input copies stay untouched')
  assert.equal(dp.isCopyEdited(edited.find((copy) => copy.id === 'B')!), true)
  assert.equal(dp.isCopyEdited(edited.find((copy) => copy.id === 'A')!), false)

  const reset = dp.resetCopyVersion(edited, 'B')
  assert.equal(reset.find((copy) => copy.id === 'B')?.title, ui.detailCopyVersions[1]?.title)
  assert.deepEqual(reset.find((copy) => copy.id === 'B')?.bullets, [...ui.detailCopyVersions[1]!.bullets])
  assert.equal(dp.isCopyEdited(reset.find((copy) => copy.id === 'B')!), false)
  assert.equal(reset.find((copy) => copy.id === 'A')?.title, edited.find((copy) => copy.id === 'A')?.title)

  // 三版文案分别映射到首屏、痛点、卖点、场景屏，且不回写共享分屏。
  for (const id of ['A', 'B', 'C'] as const) {
    const copy = demoCopy(id)
    const mapped = dp.applyCopyToScreens(screens, copy)
    assert.equal(mapped[0]?.title, copy.title.replace(/\n/g, '').trim())
    assert.equal(mapped[0]?.body, copy.subtitle)
    assert.deepEqual(mapped[0]?.bullets, [...copy.bullets])
    assert.equal(mapped[1]?.body, copy.paragraphs[0])
    assert.deepEqual(mapped[2]?.bullets, [...copy.bullets])
    assert.equal(mapped[3]?.body, copy.paragraphs[1])
    assert.equal(mapped[4]?.title, screens[4]?.title)
    assert.equal(mapped.every((screen, index) => screen.id === screens[index]?.id), true)
    assert.equal(mapped.every((screen, index) => screen.index === index), true)
  }
  assert.equal(dp.applyCopyToScreens(screens, demoCopy('B'))[0]?.title, '写朋友圈之前，先把素材交给助理')
  assert.notEqual(dp.applyCopyToScreens(screens, demoCopy('A'))[0]?.title, dp.applyCopyToScreens(screens, demoCopy('B'))[0]?.title)
  assert.equal(screens[0]?.title, ui.detailScreens[0]?.title, 'shared screens stay untouched')
})

test('wireframe planning can add, reorder, edit and remove screens with a three-screen minimum', () => {
  const base = dp.cloneDetailScreens()
  assert.equal(base.length, 5)
  assert.deepEqual(base.map((screen) => screen.index), [0, 1, 2, 3, 4])
  assert.notEqual(base[0]?.bullets, ui.detailScreens[0]?.bullets)

  const added = dp.appendScreen(base, 'screen-extra-1')
  assert.equal(added.length, 6)
  assert.equal(added[5]?.id, 'screen-extra-1')
  assert.equal(added[5]?.index, 5)
  assert.equal(added[5]?.imageId, '')
  assert.equal(base.length, 5, 'append returns a new list')

  const moved = dp.moveScreen(added, 5, -1)
  assert.equal(moved[4]?.id, 'screen-extra-1')
  assert.deepEqual(moved.map((screen) => screen.index), [0, 1, 2, 3, 4, 5])
  assert.equal(moved[5]?.id, added[4]?.id)
  assert.equal(moved[4]?.id, 'screen-extra-1')
  assert.equal(dp.moveScreen(added, 0, -1)[0]?.id, added[0]?.id, 'out-of-range move is a no-op')
  assert.equal(dp.moveScreen(added, 5, 1)[5]?.id, added[5]?.id)

  const patched = dp.patchScreen(moved, 1, {
    role: '新角色',
    title: '新标题',
    body: '新正文',
    bullets: ['要点 A', '要点 B'],
    layout: 'split',
    imageId: 'scene-ice',
  })
  assert.equal(patched[1]?.title, '新标题')
  assert.equal(patched[1]?.role, '新角色')
  assert.equal(patched[1]?.layout, 'split')
  assert.equal(patched[1]?.imageId, 'scene-ice')
  assert.equal(patched[1]?.id, moved[1]?.id)
  assert.equal(patched[1]?.index, 1)
  assert.notEqual(patched[1]?.bullets, moved[1]?.bullets)
  assert.equal(dp.patchScreen(base, 99, { title: '无效' })[99], undefined)

  let shrunk: ReturnType<typeof dp.cloneDetailScreens> = base
  for (let i = 0; i < 6; i += 1) shrunk = dp.removeScreen(shrunk, 0)
  assert.equal(shrunk.length, dp.MIN_DETAIL_SCREENS)
  assert.deepEqual(shrunk.map((screen) => screen.index), [0, 1, 2])
  assert.equal(shrunk[0]?.id, ui.detailScreens[2]?.id)
  assert.equal(ui.detailScreens.length, 5, 'shared fixtures are never spliced')
})

test('themes, local assets, visual plans and prompts update safely from shared palettes', () => {
  const screens = dp.cloneDetailScreens()
  const copy = demoCopy('B')
  assert.deepEqual(ui.DETAIL_THEMES.map((theme) => theme.id), ['red-white', 'warm-brown', 'deep-blue'])
  assert.deepEqual(ui.DETAIL_THEMES.map((theme) => theme.label), ['红白', '暖棕', '深蓝'])

  const assets = dp.buildDetailAssets(ui.DEMO_PRODUCT_ID)
  assert.equal(assets.length, 10)
  assert.equal(new Set(assets.map((asset) => asset.id)).size, 10)
  assert.ok(assets.every((asset) => asset.image.src.startsWith('data:image/svg+xml;charset=utf-8,')))
  assert.ok(assets.every((asset) => asset.name.length > 0 && asset.image.alt.length > 0))
  assert.equal(assets.filter((asset) => asset.isMain).length, 1)
  assert.deepEqual(dp.buildDetailAssets(ui.MISSING_MATERIALS_PRODUCT_ID), [])

  for (const theme of ui.DETAIL_THEMES) {
    const plan = dp.buildVisualPlan(screens, assets, theme.id, copy)
    assert.equal(plan.theme, theme.id)
    assert.equal(plan.screens.length, 5)
    assert.deepEqual(plan.screens.map((screen) => screen.screenId), screens.map((screen) => screen.id))
    assert.deepEqual(plan.screens.map((screen) => screen.layout), ['hero', 'split', 'cards', 'quote', 'specs'])
    assert.deepEqual(plan.screens.map((screen) => screen.imageRole), [
      'hero-product',
      'detail',
      'hero-product',
      'scene',
      'detail',
    ])
    assert.deepEqual(plan.screens.map((screen) => screen.assetId), [
      'photo-front',
      'photo-detail',
      'photo-angle-45',
      'scene-ice',
      'photo-package',
    ])
    for (const [index, screen] of plan.screens.entries()) {
      assert.ok(screen.prompt.includes('750px'))
      assert.ok(screen.prompt.includes(theme.label))
      assert.ok(screen.prompt.includes(dp.LAYOUT_LABELS[screen.layout]))
      assert.ok(screen.prompt.includes(screens[index]!.title))
      assert.equal(screen.prompt.includes(copy.cta), index === plan.screens.length - 1)
      assert.equal(/<script|<iframe|javascript:/i.test(screen.prompt), false)
    }
  }

  // 缺资料产品没有产品图资产：首屏占位，scene 图位退化为不放图。
  const emptyAssetsPlan = dp.buildVisualPlan(screens, [], 'red-white', copy)
  assert.equal(emptyAssetsPlan.screens[0]?.imageRole, 'hero-product')
  assert.equal(emptyAssetsPlan.screens[0]?.assetId, '')
  assert.equal(emptyAssetsPlan.screens[3]?.imageRole, 'none')
  assert.equal(emptyAssetsPlan.screens[3]?.assetId, '')
  assert.ok(emptyAssetsPlan.screens[3]?.prompt.includes('不放产品图'))

  const basePlan = dp.buildVisualPlan(screens, assets, 'red-white', copy)
  const layoutPatched = dp.patchVisualScreen(basePlan, screens, assets, 1, { layout: 'cta' }, copy)
  assert.equal(layoutPatched.screens[1]?.layout, 'cta')
  assert.equal(layoutPatched.screens[1]?.imageRole, 'detail')
  assert.equal(layoutPatched.screens[1]?.assetId, 'photo-detail')
  assert.ok(layoutPatched.screens[1]?.prompt.includes(dp.LAYOUT_LABELS.cta))
  assert.equal(layoutPatched.screens[0], basePlan.screens[0], 'other screens stay untouched')

  const nonePatched = dp.patchVisualScreen(basePlan, screens, assets, 0, { imageRole: 'none' }, copy)
  assert.equal(nonePatched.screens[0]?.imageRole, 'none')
  assert.equal(nonePatched.screens[0]?.assetId, '')
  assert.ok(nonePatched.screens[0]?.prompt.includes(dp.IMAGE_ROLE_LABELS.none))
  const scenePatched = dp.patchVisualScreen(nonePatched, screens, assets, 0, { imageRole: 'scene' }, copy)
  assert.equal(scenePatched.screens[0]?.imageRole, 'scene')
  assert.equal(scenePatched.screens[0]?.assetId, 'scene-ice')
  assert.ok(scenePatched.screens[0]?.prompt.includes('场景 · 内容创作'))
  const assetPatched = dp.patchVisualScreen(basePlan, screens, assets, 2, { assetId: 'scene-party' }, copy)
  assert.equal(assetPatched.screens[2]?.assetId, 'scene-party')
  assert.ok(assetPatched.screens[2]?.prompt.includes('场景 · 团队协作'))
  const placeholderPatched = dp.patchVisualScreen(basePlan, screens, assets, 0, { assetId: '' }, copy)
  assert.equal(placeholderPatched.screens[0]?.imageRole, 'hero-product')
  assert.equal(placeholderPatched.screens[0]?.assetId, '', 'explicit empty asset keeps the no-image placeholder')
  assert.ok(placeholderPatched.screens[0]?.prompt.includes('未选到产品图资产，使用占位'))
  const placeholderKept = dp.patchVisualScreen(placeholderPatched, screens, assets, 0, { layout: 'cta' }, copy)
  assert.equal(placeholderKept.screens[0]?.assetId, '', 'changing layout alone does not auto-fill an asset')
  assert.equal(placeholderKept.screens[0]?.layout, 'cta')
  const placeholderRefreshed = dp.refreshVisualPlan(placeholderPatched, screens, assets, 'warm-brown', copy)
  assert.equal(placeholderRefreshed.screens[0]?.assetId, '', 'theme refresh keeps the explicit placeholder')
  const invalidAsset = dp.patchVisualScreen(basePlan, screens, assets, 0, { assetId: 'not-an-asset' }, copy)
  assert.equal(invalidAsset.screens[0]?.assetId, '')
  assert.equal(dp.patchVisualScreen(basePlan, screens, assets, 99, { layout: 'cta' }, copy), basePlan)

  // 主题、CTA 与分屏变化后按屏幕 id 刷新，保留已选版式与图位。
  const themed = dp.refreshVisualPlan(layoutPatched, screens, assets, 'deep-blue', { ...copy, cta: '新的示例行动语' })
  assert.equal(themed.theme, 'deep-blue')
  assert.equal(themed.screens[1]?.layout, 'cta')
  assert.equal(themed.screens[1]?.imageRole, 'detail')
  assert.ok(themed.screens.every((screen) => screen.prompt.includes('深蓝')))
  assert.equal(themed.screens.slice(0, -1).every((screen) => screen.prompt.includes('新的示例行动语')), false)
  assert.ok(themed.screens[themed.screens.length - 1]?.prompt.includes('新的示例行动语'))

  const withAdded = dp.appendScreen(screens, 'screen-extra-refresh')
  const refreshed = dp.refreshVisualPlan(themed, withAdded, assets, 'warm-brown', copy)
  assert.equal(refreshed.screens.length, 6)
  assert.equal(refreshed.screens[5]?.screenId, 'screen-extra-refresh')
  assert.equal(refreshed.screens[5]?.layout, 'cards')
  assert.ok(refreshed.screens[5]?.assetId)
  assert.ok(refreshed.screens.every((screen) => screen.prompt.includes('暖棕')))
  assert.equal(basePlan.screens[1]?.layout, 'split', 'original plan stays untouched')
})

test('quality checks cover required copy, punctuation, banned words and fact boundaries', () => {
  const handoff = dp.createHandoffView(ui.DEMO_PRODUCT_ID)
  const copy = demoCopy('B')
  const screens = dp.applyCopyToScreens(dp.cloneDetailScreens(), copy)

  const clean = dp.runDetailChecks(handoff, copy, screens)
  assert.deepEqual(clean.map((item) => item.id), ['required', 'typo', 'compliance', 'boundary'])
  assert.equal(clean.every((item) => item.level === 'pass'), true)
  assert.equal(dp.hasBlockingChecks(clean), false)

  const terms = dp.forbiddenTermsFrom(handoff.cannotSay)
  for (const term of ['治愈', '减肥', '最强', '第一']) {
    assert.ok(terms.includes(term), `boundary term ${term}`)
  }
  assert.equal(new Set(terms).size, terms.length)

  const banned = dp.runDetailChecks(handoff, { ...copy, title: '最强气泡水，午后必喝' }, screens)
  assert.equal(banned.find((item) => item.id === 'compliance')?.level, 'fail')
  assert.ok(banned.find((item) => item.id === 'compliance')?.detail.includes('最'))
  assert.equal(banned.find((item) => item.id === 'boundary')?.level, 'fail')
  assert.ok(banned.find((item) => item.id === 'boundary')?.detail.includes('最强'))
  assert.equal(dp.hasBlockingChecks(banned), true)

  const punctuation = dp.runDetailChecks(handoff, { ...copy, title: '气泡水，，好喝' }, screens)
  assert.equal(punctuation.find((item) => item.id === 'typo')?.level, 'warn')
  assert.equal(dp.hasBlockingChecks(punctuation), false)

  const emptyTitle = dp.patchScreen(screens, 0, { title: '   ' })
  const required = dp.runDetailChecks(handoff, copy, emptyTitle)
  assert.equal(required.find((item) => item.id === 'required')?.level, 'fail')
  assert.equal(dp.hasBlockingChecks(required), true)
  const emptyCopy = dp.runDetailChecks(handoff, { ...copy, title: '', subtitle: '', bullets: [] }, screens)
  assert.equal(emptyCopy.find((item) => item.id === 'required')?.level, 'fail')

  const missingHandoff = dp.createHandoffView(ui.MISSING_MATERIALS_PRODUCT_ID)
  const missingChecks = dp.runDetailChecks(missingHandoff, copy, screens)
  assert.equal(missingChecks.find((item) => item.id === 'boundary')?.level, 'warn')
  assert.equal(dp.hasBlockingChecks(missingChecks), false)
})

test('five-step access, export naming and local history remain in-memory previews', () => {
  assert.equal(dp.canJumpToStep(1, 1, { frameworkReady: false, copiesReady: false, hasPlan: false }), true)
  assert.equal(dp.canJumpToStep(2, 1, { frameworkReady: false, copiesReady: false, hasPlan: false }), false)
  assert.equal(dp.canJumpToStep(2, 1, { frameworkReady: true, copiesReady: false, hasPlan: false }), true)
  assert.equal(dp.canJumpToStep(3, 1, { frameworkReady: true, copiesReady: true, hasPlan: false }), false, 'cannot skip ahead')
  assert.equal(dp.canJumpToStep(3, 2, { frameworkReady: true, copiesReady: true, hasPlan: false }), true)
  assert.equal(dp.canJumpToStep(4, 2, { frameworkReady: true, copiesReady: true, hasPlan: false }), false)
  assert.equal(dp.canJumpToStep(4, 3, { frameworkReady: true, copiesReady: true, hasPlan: false }), true)
  assert.equal(dp.canJumpToStep(5, 3, { frameworkReady: true, copiesReady: true, hasPlan: true }), false)
  assert.equal(dp.canJumpToStep(5, 4, { frameworkReady: true, copiesReady: true, hasPlan: false }), false)
  assert.equal(dp.canJumpToStep(5, 4, { frameworkReady: true, copiesReady: true, hasPlan: true }), true)
  assert.equal(dp.canJumpToStep(5, 5, { frameworkReady: true, copiesReady: true, hasPlan: true }), true)
  assert.equal(dp.canJumpToStep(3, 5, { frameworkReady: true, copiesReady: true, hasPlan: true }), true, 'going back is allowed')
  assert.equal(dp.canJumpToStep(6 as dp.DetailStepNumber, 5, { frameworkReady: true, copiesReady: true, hasPlan: true }), false)

  const names = dp.detailExportFileNames('AI超级助理', 5)
  assert.equal(names.full, 'AI超级助理-详情页-750长图.png')
  assert.equal(names.zip, 'AI超级助理-详情页-分屏图（5屏）.zip')
  assert.equal(names.html, 'AI超级助理-详情页.html')
  assert.deepEqual(names.screens, ['screen-01.png', 'screen-02.png', 'screen-03.png', 'screen-04.png', 'screen-05.png'])
  const fallbackNames = dp.detailExportFileNames('   ', 0)
  assert.equal(fallbackNames.full, '产品-详情页-750长图.png')
  assert.deepEqual(fallbackNames.screens, [])

  for (const theme of ui.DETAIL_THEMES) {
    const item = dp.createLocalHistoryItem({
      id: `local-${theme.id}`,
      title: `示例作品 · ${theme.label}`,
      frameworkId: 'scenario',
      copyVersionId: 'B',
      themeId: theme.id,
    })
    assert.equal(item.previewImageId, `detail-preview-${theme.id}`)
    assert.ok(ui.demoImages[item.previewImageId], item.previewImageId)
    assert.ok(ui.DETAIL_FRAMEWORKS.some((framework) => framework.id === item.framework))
    assert.equal(item.versionLabel, '本页示例 · 未写入存储')
    assert.ok(ui.detailHistoryItems.length >= 3)
    assert.ok(ui.detailHistoryItems.every((entry) => ui.demoImages[entry.previewImageId]))
  }
})

test('detail page source stays scoped, non-network, non-persistent and free of HTML injection', () => {
  const tsx = readSource('DetailPage.tsx')
  const model = readSource('model.ts')
  const css = readSource('detail-page.css')

  // 页面使用完整五步向导与共享组件/样例，默认导出无必填 props 的组件。
  assert.match(tsx, /export default function DetailPage\(\{\s*onNotice\s*\}:\s*DetailPageProps = \{\}\)/)
  assert.ok(tsx.includes("import { Button } from '@no996/ui/button'"))
  for (const label of [
    '1 · 详情页资料交接卡',
    '2 · 内容框架',
    '3 · 选定文案',
    '4 · 分屏线框确认',
    '5 · 逐屏视觉与质检',
    '手机预览 · 750px',
    '线框稿',
    '成稿',
    '重新生成这一版',
    '添加一屏',
    '上移',
    '下移',
    '历史与作品库',
    '导出预览',
    '分屏图 ZIP',
    '存为作品',
    '导出 750px 详情页长图',
    '手动复制',
  ]) {
    assert.ok(tsx.includes(label), `DetailPage.tsx should render ${label}`)
  }
  for (const stepLabel of ['资料交接卡', '内容框架', '选定文案', '分屏线框', '视觉导出']) {
    assert.ok(ui.DETAIL_STEPS.some((step) => step.label === stepLabel), `shared step ${stepLabel}`)
  }

  // 所有预览动作都走共享提示；未覆盖的页内动作走 createPreviewNotice。
  for (const action of [
    'select-product',
    'confirm-handoff',
    'select-framework',
    'select-detail-copy',
    'regenerate-detail-copy',
    'add-detail-screen',
    'reorder-detail-screens',
    'edit-detail-screen',
    'switch-detail-theme',
    'switch-detail-view',
    'open-detail-history',
    'export-detail-page',
  ]) {
    assert.ok(tsx.includes(`previewNotice('${action}'`), `uses previewNotice ${action}`)
    assert.ok(ui.PREVIEW_ACTION_IDS.includes(action as never), `shared action ${action}`)
  }
  assert.ok(tsx.includes('createPreviewNotice('))
  assert.ok(tsx.includes("previewFooterNote('zh-CN')"))
  assert.ok(tsx.includes('UI_REFERENCE_LABEL'))
  assert.ok(tsx.includes('demoImages'))
  assert.ok(!tsx.includes('detailHandoffByProduct'), 'page uses model adapter, not raw mutable fixtures')

  const allowedImports = new Set([
    'react',
    '@no996/ui/button',
    'lucide-react',
    '../../local/ui-reference/index.ts',
    './model.ts',
    './detail-page.css',
  ])
  for (const specifier of importsOf(tsx)) {
    assert.equal(allowedImports.has(specifier), true, `unexpected import ${specifier}`)
  }
  const modelImports = importsOf(model)
  assert.ok(modelImports.length >= 1)
  assert.equal(modelImports.every((specifier) => specifier === '../../local/ui-reference/index.ts'), true)

  const tsCode = stripComments(tsx)
  const modelCode = stripComments(model)
  for (const [name, code] of [['DetailPage.tsx', tsCode], ['model.ts', modelCode]] as const) {
    assert.equal(code.includes('dangerouslySetInnerHTML'), false, name)
    assert.equal(/\.innerHTML\b|\.outerHTML\b|srcDoc|iframe|eval\s*\(|new Function\s*\(/.test(code), false, name)
    assert.equal(/\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|openDatabase)\b/.test(code), false, name)
    assert.equal(/react-router|services\/|@\/api|@\/app|workbench-tasks|from ['"]@\//.test(code), false, name)
    assert.equal(/URL\.createObjectURL|document\.createElement|\.download\s*=|toPng|html-to-image|html2canvas|window\.open\b/.test(code), false, name)
    assert.equal(/https?:\/\//.test(code), false, `${name} must not reference remote URLs`)
  }

  // 唯一浏览器写入面是显式用户点击后的剪贴板提示词复制，不涉及存储与文件。
  const clipboardCalls = [...tsCode.matchAll(/navigator\.clipboard\?\.writeText/g)].length
  assert.equal(clipboardCalls, 1)
  assert.equal(/localStorage|sessionStorage|indexedDB/.test(tsCode), false)
  assert.ok(tsCode.includes("createPreviewNotice('存为示例作品'"))
  assert.ok(tsCode.includes("effect: '已加入本页历史列表（仅内存演示，不写入持久存储；刷新后不保留，样张为预置主题长图）。'"))

  // CSS 只允许作用在 .dp-page 及其 dp- 前缀类上；弹层为组件内覆盖层，不设整页固定布局。
  assert.ok(css.includes('.dp-page {'))
  assert.equal(/^\s*(?:html|body|:root)\b/m.test(css), false)
  assert.equal(/@import|url\s*\(/i.test(css), false)
  assert.equal(/https?:\/\//.test(css), false)
  const rootBlock = css.match(/\.dp-page\s*\{([^}]*)\}/)?.[1] ?? ''
  assert.equal(/position\s*:\s*fixed/.test(rootBlock), false)
  for (const token of ['var(--primary', 'var(--border)', 'var(--card)', 'var(--foreground)', 'var(--muted-foreground)']) {
    assert.ok(css.includes(token), `css uses workspace token ${token}`)
  }
  for (const selector of ['.dp-modal-backdrop', '.dp-visual-page', '.dp-wire-page', '.dp-preview-card', '@media (max-width: 1180px)', '@media (max-width: 640px)']) {
    assert.ok(css.includes(selector), `css includes ${selector}`)
  }
  assert.ok(css.includes('.dark .dp-page'))
})
