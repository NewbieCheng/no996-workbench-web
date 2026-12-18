import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'
import * as model from '../../../src/features/extension/ui-reference/model.ts'
import * as fixtures from '../../../src/features/extension/ui-reference/fixtures.ts'

/* -------------------------------------------------------------------------- */
/* 辅助                                                                        */
/* -------------------------------------------------------------------------- */

const ROOT = process.cwd()
const FEATURE_DIR = join(ROOT, 'src', 'features', 'extension', 'ui-reference')

function read(name: string): string {
  return readFileSync(join(FEATURE_DIR, name), 'utf8')
}

function featureFiles(extension: string): string[] {
  return readdirSync(FEATURE_DIR).filter((name) => name.endsWith(extension)).sort()
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1')
}

function importSpecifiers(source: string): string[] {
  const cleaned = stripComments(source)
  return [
    ...[...cleaned.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]!),
    ...[...cleaned.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm)].map((match) => match[1]!),
  ]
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

function apply(
  state: model.ExtensionReferenceState,
  ...actions: model.ExtensionAction[]
): model.ExtensionReferenceState {
  return actions.reduce((current, action) => model.extensionReferenceReducer(current, action), state)
}

function initialWith(...actions: model.ExtensionAction[]): model.ExtensionReferenceState {
  return apply(model.createInitialExtensionState(), ...actions)
}

let bundlePromise: Promise<Record<string, any>> | null = null

async function loadBundle(): Promise<Record<string, any>> {
  if (!bundlePromise) {
    bundlePromise = (async () => {
      const entry = [
        "import { createElement } from 'react'",
        "import { renderToStaticMarkup } from 'react-dom/server'",
        "import ExtensionReferencePage from './src/features/extension/ui-reference/ExtensionReferencePage.tsx'",
        'export { createElement, renderToStaticMarkup, ExtensionReferencePage }',
      ].join('\n')
      const result = await build({
        stdin: {
          contents: entry,
          resolveDir: ROOT,
          loader: 'tsx',
          sourcefile: 'extension-reference-render-entry.tsx',
        },
        bundle: true,
        format: 'cjs',
        platform: 'node',
        target: 'node22',
        jsx: 'automatic',
        write: false,
        outfile: 'extension-reference-render.cjs',
        loader: { '.css': 'empty' },
        define: { 'process.env.NODE_ENV': '"production"' },
        logLevel: 'silent',
      })
      const outfile = join(tmpdir(), `dsh-extension-reference-${process.pid}-${Date.now()}.cjs`)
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

async function render(state?: model.ExtensionReferenceState): Promise<string> {
  const mod = await loadBundle()
  const props: Record<string, unknown> = {}
  if (state) props.initialState = state
  return mod.renderToStaticMarkup(mod.createElement(mod.ExtensionReferencePage, props)) as string
}

/* -------------------------------------------------------------------------- */
/* 静态边界：依赖、网络 / 存储、危险 HTML、旧桥接                                   */
/* -------------------------------------------------------------------------- */

test('U13 采集与素材源文件只依赖 React、图标、共享只读 ui-reference 与本目录模块/样式', () => {
  const files = [...featureFiles('.ts'), ...featureFiles('.tsx')]
  assert.ok(files.includes('ExtensionReferencePage.tsx'))
  assert.ok(files.includes('model.ts'))
  assert.ok(files.includes('fixtures.ts'))
  const allowedExact = new Set(['react', 'lucide-react', '../../../local/ui-reference/index.ts'])
  for (const file of files) {
    const source = stripComments(read(file))
    for (const specifier of importSpecifiers(source)) {
      if (specifier.startsWith('./')) continue
      assert.ok(allowedExact.has(specifier), `${file} 导入了未允许的依赖 ${specifier}`)
    }
  }
  const page = stripComments(read('ExtensionReferencePage.tsx'))
  assert.equal(page.includes('export default function ExtensionReferencePage'), true)
})

test('U13 采集与素材源码不调用旧扩展桥接、网络、存储、文件下载、剪贴板或危险 HTML', () => {
  const files = [...featureFiles('.ts'), ...featureFiles('.tsx')]
  const combined = files.map((file) => stripComments(read(file))).join('\n')
  const forbidden: Array<[string, RegExp]> = [
    ['fetch', /\bfetch\s*\(/],
    ['XMLHttpRequest', /\bXMLHttpRequest\b/],
    ['WebSocket', /\bWebSocket\b/],
    ['EventSource', /\bEventSource\b/],
    ['sendBeacon', /\bsendBeacon\b/],
    ['localStorage', /\blocalStorage\b/],
    ['sessionStorage', /\bsessionStorage\b/],
    ['indexedDB', /\bindexedDB\b/],
    ['navigator', /\bnavigator\b/],
    ['document', /\bdocument\./],
    ['window', /\bwindow\./],
    ['clipboard', /\bclipboard\b/i],
    ['dangerouslySetInnerHTML', /\bdangerouslySetInnerHTML\b/],
    ['innerHTML', /\binnerHTML\b/],
    ['eval', /\beval\s*\(/],
    ['new Function', /\bnew\s+Function\b/],
    ['FileReader', /\bFileReader\b/],
    ['createObjectURL', /\bcreateObjectURL\b/],
    ['Blob', /\bnew\s+Blob\b/],
    ['FormData', /\bnew\s+FormData\b/],
    ['anchor tag', /<a\b/],
    ['download attribute', /\bdownload\s*=/],
    ['iframe tag', /<iframe\b/i],
    ['postMessage', /\bpostMessage\b/],
    ['old extension client', /extensionClient|materialRepository|WorkbenchBridge/],
    ['old services/api/auth imports', /(?:@\/services|src\/services|@\/api|src\/api|@\/auth|AuthContext|useAuth|extension\/extension-client)/],
    ['old toast / router / i18n', /toastSuccess|toastInfo|useNavigate|react-router-dom|react-i18next/],
  ]
  for (const [name, pattern] of forbidden) {
    assert.equal(pattern.test(combined), false, `源码不得使用 ${name}`)
  }
  const withoutXmlns = combined.replaceAll('xmlns="http://www.w3.org/2000/svg"', '')
  assert.equal(/https?:\/\//.test(withoutXmlns), false, '不得出现外部网络地址')
})

test('U13 采集与素材的 fixtures/model/types 为纯模块：无 React、DOM、计时器、随机数或当前时间', () => {
  const pureFiles = ['fixtures.ts', 'model.ts', 'types.ts']
  const modelSource = stripComments(read('model.ts'))
  const fixturesSource = stripComments(read('fixtures.ts'))
  const typesSource = stripComments(read('types.ts'))
  const combined = modelSource + '\n' + fixturesSource + '\n' + typesSource
  for (const token of [
    'react',
    'lucide-react',
    'document.',
    'window.',
    'navigator',
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'setTimeout',
    'setInterval',
    'requestAnimationFrame',
    'Math.random',
    'Date.now',
    'new Date',
    'structuredClone',
    'require(',
    'process.',
    'fetch(',
    'XMLHttpRequest',
    'WebSocket',
  ]) {
    assert.equal(combined.includes(token), false, `纯模块不得包含 ${token}`)
  }
  for (const file of pureFiles) {
    const specifiers = importSpecifiers(stripComments(read(file)))
    for (const specifier of specifiers) {
      assert.ok(specifier.startsWith('./'), `${file} 只能导入本目录模块，发现 ${specifier}`)
    }
  }
})

test('U13 采集与素材本地示例图全部为受控 SVG data URL，不含脚本、事件或外链', () => {
  const state = model.createInitialExtensionState()
  const covers = [
    ...state.materials.flatMap((material) => [
      ...material.media.images,
      ...material.media.covers,
    ]),
    ...state.pluginCandidates.flatMap((candidate) => candidate.media.covers),
  ]
  assert.ok(covers.length >= 20)
  for (const source of covers) {
    assert.ok(source.startsWith('data:image/svg+xml;charset=utf-8,'), '示例图必须是本地 SVG data URL')
    const decoded = decodeURIComponent(source.slice(source.indexOf(',') + 1))
    assert.ok(decoded.startsWith('<svg '))
    assert.equal(/<script|onload|onerror|javascript:|<foreignObject|href=/i.test(decoded), false)
    const withoutXmlns = decoded.replaceAll('xmlns="http://www.w3.org/2000/svg"', '')
    assert.equal(/https?:\/\//.test(withoutXmlns), false)
  }
})

/* -------------------------------------------------------------------------- */
/* 样式：作用域、令牌、响应式                                                   */
/* -------------------------------------------------------------------------- */

test('U13 采集与素材样式全部限定在 .extref-root 下并复用本仓主题令牌', () => {
  const css = stripComments(read('extension-reference.css'))
  const selectors = cssSelectors(css)
  assert.ok(css.length > 0)
  assert.ok(selectors.length > 80, `expected substantial scoped stylesheet, got ${selectors.length}`)
  for (const selector of selectors) {
    assert.ok(selector.startsWith('.extref-root'), `unscoped selector: ${selector}`)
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
    'var(--popover)',
  ]) {
    assert.ok(css.includes(token), `CSS 应复用令牌 ${token}`)
  }
  for (const token of ['--extref-success:', '--extref-warning:']) {
    assert.ok(css.includes(token), `CSS 应声明局部令牌 ${token}`)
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
  assert.ok(keyframes.length >= 3)
  assert.ok(keyframes.every((name) => name.startsWith('extref-')), keyframes.join(','))
  assert.equal(/\.extref-root\s*\{[^}]*position:\s*fixed/.test(css), false)
  assert.ok(/\.extref-root \.extref-modal-backdrop\s*\{[^}]*position:\s*fixed/.test(css))
})

/* -------------------------------------------------------------------------- */
/* 初始样例、分组、筛选、导入                                                    */
/* -------------------------------------------------------------------------- */

test('U13 采集初始状态：三页签、连接与账号样例、9 条素材、5 条历史与 6 条导入候选', () => {
  const state = model.createInitialExtensionState()
  assert.equal(state.tab, 'install')
  assert.equal(state.connection, 'connected')
  assert.equal(state.showTutorial, false)
  assert.deepEqual(state.accounts.map((account) => [account.platformId, account.status]), [
    ['xiaohongshu', 'logged_in'],
    ['douyin', 'logged_in'],
    ['bilibili', 'logged_out'],
  ])
  assert.equal(state.materials.length, 9)
  assert.deepEqual(
    [...new Set(state.materials.map((material) => material.batchId))],
    ['batch-kw-coffee', 'batch-links-drinks', 'batch-kw-stretch'],
  )
  assert.deepEqual(
    model.groupMaterialsByTask(state.materials).map((group) => [group.batchId, group.items.length]),
    [
      ['batch-kw-coffee', 4],
      ['batch-links-drinks', 3],
      ['batch-kw-stretch', 2],
    ],
  )
  assert.deepEqual(
    model.groupMaterialsByDate(state.materials).map((group) => [group.dateKey, group.items.length]),
    [
      ['2026-12-16', 4],
      ['2026-12-15', 3],
      ['2026-12-12', 2],
    ],
  )
  assert.equal(state.captureHistory.length, 5)
  assert.deepEqual(
    state.captureHistory.map((item) => item.status),
    ['completed', 'completed', 'completed', 'empty', 'failed'],
  )
  assert.equal(state.pluginCandidates.length, 6)
  assert.equal(state.settings.limit, 5)
  assert.equal(state.materialView, 'task')
  assert.equal(state.persistImages, false)

  // 每次初始状态都是独立副本，不共享可变嵌套数组/对象。
  const again = model.createInitialExtensionState()
  assert.notEqual(again.materials, state.materials)
  assert.notEqual(again.materials[0], state.materials[0])
  assert.notEqual(again.materials[0]!.tags, state.materials[0]!.tags)
  assert.notEqual(again.materials[0]!.media.images, state.materials[0]!.media.images)
  assert.notEqual(again.settings, state.settings)
  assert.notEqual(again.accounts, state.accounts)
  assert.notEqual(again.captureHistory, state.captureHistory)
  state.materials[0]!.tags.push('本地修改')
  state.settings.limit = 99
  assert.equal(model.createInitialExtensionState().materials[0]!.tags.includes('本地修改'), false)
  assert.equal(model.createInitialExtensionState().settings.limit, 5)
})

test('U13 素材筛选、媒体口径与任务/日期分组保持确定性', () => {
  const materials = fixtures.createInitialMaterials()
  assert.equal(materials.length, 9)
  assert.equal(model.isVideoMaterial(materials.find((item) => item.id === 'm-links-1')!), true)
  assert.equal(model.isVideoMaterial(materials.find((item) => item.id === 'm-coffee-1')!), false)
  assert.equal(model.mediaCountLabel(materials.find((item) => item.id === 'm-links-1')!), '视频')
  assert.equal(model.mediaCountLabel(materials.find((item) => item.id === 'm-coffee-1')!), '2 图')
  assert.equal(model.defaultMediaTab(materials.find((item) => item.id === 'm-links-1')!), 'video')
  assert.equal(model.defaultMediaTab(materials.find((item) => item.id === 'm-coffee-1')!), 'image')
  assert.equal(model.defaultMediaTab({ ...materials[0]!, media: { images: [], videos: [], covers: [materials[0]!.media.covers[0]!] } }), 'cover')
  assert.equal(model.getMaterialById(materials, 'm-coffee-3')?.author, '增长头马')
  assert.equal(model.getMaterialById(materials, 'missing'), undefined)

  const xhs = model.filterMaterials(materials, 'xiaohongshu', '')
  assert.ok(xhs.length >= 4)
  assert.ok(xhs.every((material) => material.platformId === 'xiaohongshu'))
  assert.deepEqual(model.filterMaterials(materials, 'weixin', ''), [])
  assert.equal(model.filterMaterials(materials, 'all', 'AI超级助理').some((material) => material.id === 'm-links-1'), true)
  assert.equal(model.filterMaterials(materials, 'all', '  AI落地  ').length, 7)
  assert.equal(model.filterMaterials(materials, 'all', '不存在的检索词').length, 0)
  assert.equal(model.filterMaterials(materials, 'all', '增长头马').some((material) => material.id === 'm-coffee-3'), true)
  assert.equal(model.filterMaterials(materials, 'douyin', 'AI落地').length, 2)
  assert.deepEqual(model.filterMaterials(materials, 'douyin', '推不动').map((material) => material.id), ['m-stretch-1'])

  // 过滤不修改原数组。
  const snapshot = JSON.stringify(materials)
  model.filterMaterials(materials, 'douyin', '咖啡')
  assert.equal(JSON.stringify(materials), snapshot)

  const taskGroups = model.groupMaterialsByTask(materials)
  assert.equal(taskGroups[0]!.captureKeyword, 'AI落地')
  assert.equal(taskGroups[1]!.captureKeyword, undefined)
  assert.equal(taskGroups[2]!.items[0]!.platformId, 'douyin')
  assert.equal(model.groupHasMaterials(materials, 'batch-kw-stretch'), true)
  assert.equal(model.groupHasMaterials(materials, 'batch-missing'), false)

  const imported = materials.map((material) => ({ ...material, batchId: 'batch-plugin-import-demo', batchTitle: '插件素材导入（示例）', captureType: 'plugin_import' as const }))
  const merged = [...imported.slice(0, 1), ...materials]
  const dateGroups = model.groupMaterialsByDate(merged)
  assert.equal(dateGroups[0]!.dateKey, '2026-12-16')
  assert.equal(dateGroups[0]!.items.length, 5)
})

test('U13 从插件导入：分页候选项、勾选计算、跳过重复、失败计数且不改动原数组', () => {
  const state = model.createInitialExtensionState()
  const candidates = state.pluginCandidates
  assert.deepEqual(candidates.slice(0, fixtures.EXT_IMPORT_PAGE_SIZE).map((entry) => entry.id), [
    'import-douyin-pour',
    'import-xhs-focus',
    'import-bili-coldtea',
  ])
  assert.deepEqual(candidates.slice(fixtures.EXT_IMPORT_PAGE_SIZE).map((entry) => entry.id), [
    'm-coffee-2',
    'import-xhs-desk',
    'import-douyin-breath',
  ])
  const before = JSON.stringify(state.materials)
  const first = model.computeMaterialImport(state.materials, candidates.slice(0, 3))
  assert.deepEqual([first.saved, first.skipped, first.failed], [3, 0, 0])
  assert.equal(first.tone, 'ok')
  assert.deepEqual(first.createdIds, ['import-douyin-pour', 'import-xhs-focus', 'import-bili-coldtea'])
  assert.equal(first.nextMaterials.length, 12)
  assert.equal(JSON.stringify(state.materials), before, '导入计算不得修改原素材数组')
  assert.equal(first.nextMaterials[0]!.batchId, fixtures.EXT_IMPORT_BATCH_ID)
  assert.equal(first.nextMaterials[0]!.batchTitle, fixtures.EXT_IMPORT_BATCH_TITLE)
  assert.equal(first.nextMaterials[0]!.captureType, 'plugin_import')
  assert.ok(first.message.includes('成功 3 条'))
  assert.ok(first.message.includes('不写入真实存储'))

  // 重复导入已存在候选（m-coffee-2）与刚导入的候选：全部跳过。
  const duplicateOnly = model.computeMaterialImport(state.materials, candidates.filter((entry) => entry.id === 'm-coffee-2'))
  assert.deepEqual([duplicateOnly.saved, duplicateOnly.skipped, duplicateOnly.failed], [0, 1, 0])
  assert.equal(duplicateOnly.nextMaterials.length, 9)
  assert.equal(duplicateOnly.tone, 'ok')

  const mixed = model.computeMaterialImport(state.materials, candidates.slice(2))
  assert.deepEqual([mixed.saved, mixed.skipped, mixed.failed], [3, 1, 0], 'bili-coldtea / desk / breath 新增，m-coffee-2 跳过')
  assert.equal(mixed.nextMaterials.length, 12)

  const again = model.computeMaterialImport(first.nextMaterials, candidates.slice(0, 3))
  assert.deepEqual([again.saved, again.skipped, again.failed], [0, 3, 0])

  const invalid = model.computeMaterialImport(state.materials, [
    { ...candidates[0]!, id: 'broken-title', title: '' },
    { ...candidates[0]!, id: 'broken-platform', platformId: 'nope' as never },
  ])
  assert.deepEqual([invalid.saved, invalid.skipped, invalid.failed], [0, 0, 2])
  assert.equal(invalid.tone, 'error')
  const empty = model.computeMaterialImport(state.materials, [])
  assert.deepEqual([empty.saved, empty.skipped, empty.failed], [0, 0, 0])
  assert.equal(empty.tone, 'error')
  assert.equal(empty.nextMaterials.length, 9)
})

test('U13 采集条件选项、摘要与条数夹取随平台变化', () => {
  assert.deepEqual(model.sortOptionsFor('xiaohongshu').map((item) => item.value), ['most_liked', 'general', 'latest'])
  assert.deepEqual(model.sortOptionsFor('douyin').map((item) => item.value), ['most-liked', 'latest', 'comprehensive'])
  assert.equal(model.sortOptionsFor('bilibili').length, 5)
  assert.equal(model.defaultSortFor('xiaohongshu'), 'most_liked')
  assert.equal(model.defaultSortFor('douyin'), 'most-liked')
  assert.equal(model.defaultSortFor('bilibili'), 'click')
  assert.equal(model.publishTimeOptionsFor('bilibili').at(-1)?.value, 'one-month')
  assert.equal(model.publishTimeOptionsFor('xiaohongshu').at(-1)?.value, 'half-year')
  assert.equal(model.optionLabel(fixtures.STRATEGY_OPTIONS, 'api'), 'API 极速采集（推荐）')
  assert.equal(model.optionLabel(fixtures.STRATEGY_OPTIONS, 'missing'), 'missing')
  assert.equal(model.clampCaptureLimit(0), 1)
  assert.equal(model.clampCaptureLimit(99), 10)
  assert.equal(model.clampCaptureLimit(Number.NaN), 5)
  assert.equal(model.clampCaptureLimit(5.6), 6)
  assert.equal(
    model.captureSettingsSummary({ ...fixtures.DEFAULT_CAPTURE_SETTINGS, limit: 5, strategy: 'auto', sortType: 'most_liked', publishTime: 'all' }, 'xiaohongshu'),
    '5 篇 · 智能混合 · 最多点赞 · 不限时间',
  )
  assert.equal(model.platformBadgeClass('xiaohongshu'), 'extref-platform-badge--xhs')
  assert.equal(model.platformBadgeClass('douyin'), 'extref-platform-badge--dy')
  assert.equal(model.platformBadgeClass('bilibili'), 'extref-platform-badge--bili')
  assert.equal(model.platformBadgeClass('weixin'), 'extref-platform-badge--wx')
})

/* -------------------------------------------------------------------------- */
/* 关键词 / 链接采集与 reducer 状态机                                             */
/* -------------------------------------------------------------------------- */

test('U13 关键词采集校验：空关键词、未连接、待更新、未登录平台与无结果示例', () => {
  const base = model.createInitialExtensionState()
  const empty = model.executeKeywordCapture(base)
  assert.equal(empty.ok, false)
  assert.ok(empty.error.includes('请输入要抓取的关键词'))
  assert.equal(model.canStartKeywordCapture(base), false)

  const disconnected = model.executeKeywordCapture(apply(base, { type: 'set-keyword', keyword: 'AI落地' }, { type: 'set-connection', connection: 'disconnected' }))
  assert.equal(disconnected.ok, false)
  assert.ok(disconnected.error.includes('插件未连接'))
  const outdated = model.executeKeywordCapture(apply(base, { type: 'set-keyword', keyword: 'AI落地' }, { type: 'set-connection', connection: 'outdated' }))
  assert.ok(outdated.error.includes('v3.7.6 过旧'))

  const locked = model.executeKeywordCapture({ ...base, keyword: 'AI落地', capturePlatform: 'bilibili' })
  assert.equal(locked.ok, false)
  assert.ok(locked.error.includes('未登录'))

  const noResult = model.executeKeywordCapture(apply(base, { type: 'set-keyword', keyword: '冷门手作关键词' }))
  assert.equal(noResult.ok, false)
  assert.ok(noResult.error.includes('未找到'))
  assert.equal(noResult.materials.length, 0)

  const ready = apply(base, { type: 'set-keyword', keyword: 'AI落地' })
  assert.equal(model.canStartKeywordCapture(ready), true)
  const success = model.executeKeywordCapture(ready)
  assert.equal(success.ok, true)
  assert.equal(success.successCount, 5)
  assert.equal(success.materials.length, 5)
  assert.equal(success.result?.title, '小红书: "AI落地" (5)')
  assert.equal(success.result?.count, 5)
  assert.equal(success.historyItem?.status, 'completed')
  assert.equal(success.historyItem?.keyword, 'AI落地')
  assert.equal(success.nextBatchSeq, 2)
  assert.equal(success.clearUrlInput, false)
  assert.ok(success.materials.every((material) => material.batchId === 'batch-kw-demo-1' && material.platformId === 'xiaohongshu'))
  assert.ok(success.materials.every((material) => material.media.images.every((image) => image.startsWith('data:image/svg+xml'))))

  // 超过示例内容条数时确定性循环并追加示例副本标记。
  const many = model.executeKeywordCapture({ ...ready, settings: { ...ready.settings, limit: 8 } })
  assert.equal(many.materials.length, 8)
  assert.equal(new Set(many.materials.map((material) => material.id)).size, 8)
  assert.ok(many.materials.some((material) => material.title.includes('示例副本 2')))
  assert.equal(many.result?.title, '小红书: "AI落地" (8)')
})

test('U13 链接采集：示例编号解析、单条 / 批量、部分失败与全部失败', () => {
  assert.deepEqual(model.parseLinkLines(' xhs:note-1 \n\n  dy:video-2  \n'), ['xhs:note-1', 'dy:video-2'])
  assert.equal(model.classifyLinkLine('xhs:note-coffee-01'), 'xiaohongshu')
  assert.equal(model.classifyLinkLine('XHS:NOTE-1'), 'xiaohongshu')
  assert.equal(model.classifyLinkLine('dy:video-stretch-02'), 'douyin')
  assert.equal(model.classifyLinkLine('douyin:video-stretch-02'), 'douyin')
  assert.equal(model.classifyLinkLine('bili:BV1demo996'), 'bilibili')
  assert.equal(model.classifyLinkLine('BV1demo996'), 'bilibili')
  assert.equal(model.classifyLinkLine('随便一行文字'), null)
  assert.equal(model.classifyLinkLine(''), null)

  const base = model.createInitialExtensionState()
  assert.equal(model.canStartLinksCapture(base), false)
  const empty = model.executeLinksCapture(base)
  assert.equal(empty.ok, false)
  assert.ok(empty.error.includes('至少一条'))

  const single = model.executeLinksCapture(apply(base, { type: 'set-url-input', urlInput: 'xhs:note-coffee-01' }))
  assert.equal(single.ok, true)
  assert.equal(single.materials.length, 1)
  assert.equal(single.materials[0]!.captureType, 'single_url')
  assert.ok(single.result?.title.startsWith('单篇作品采集 · '))
  assert.equal(single.clearUrlInput, true)
  assert.equal(single.failedCount, 0)

  const batchInput = 'xhs:note-coffee-01\ndy:video-stretch-02\nbili:BV1demo996\n无效链接\n'
  const batch = model.executeLinksCapture(apply(base, { type: 'set-url-input', urlInput: batchInput }))
  assert.equal(batch.ok, true)
  assert.equal(batch.successCount, 2)
  assert.equal(batch.failedCount, 2, '无效链接与未登录的 B 站各计一条失败')
  assert.deepEqual(batch.materials.map((material) => material.platformId), ['xiaohongshu', 'douyin'])
  assert.equal(batch.materials[0]!.captureType, 'batch_urls')
  assert.equal(batch.result?.title, '链接批量采集 (2)')
  assert.equal(batch.result?.failedCount, 2)
  assert.equal(batch.historyItem?.platformLabel, '多平台')

  const allFail = model.executeLinksCapture(apply(base, { type: 'set-url-input', urlInput: '无效一行\n无效二行' }))
  assert.equal(allFail.ok, false)
  assert.ok(allFail.error.includes('所有输入的链接均未能解析'))
  assert.equal(allFail.failedCount, 2)
  assert.equal(allFail.materials.length, 0)

  const tooMany = Array.from({ length: 21 }, (_, index) => `xhs:note-${index}`).join('\n')
  const over = model.executeLinksCapture(apply(base, { type: 'set-url-input', urlInput: tooMany }))
  assert.equal(over.ok, false)
  assert.ok(over.error.includes('最多解析 20 条'))

  const disconnected = model.executeLinksCapture(apply(base, { type: 'set-url-input', urlInput: 'xhs:note-1' }, { type: 'set-connection', connection: 'disconnected' }))
  assert.equal(disconnected.ok, false)
})

test('U13 reducer：连接/页签/平台切换、设置更新与采集结果追加历史只改当前状态', () => {
  const initial = model.createInitialExtensionState()
  const snapshot = JSON.stringify(initial)

  let state = apply(initial, { type: 'set-tab', tab: 'capture' }, { type: 'set-capture-mode', mode: 'links' })
  assert.equal(state.tab, 'capture')
  assert.equal(state.captureMode, 'links')
  state = apply(state, { type: 'set-keyword', keyword: 'abc' })
  assert.equal(state.keyword, 'abc')
  assert.equal(state.error, '')

  state = apply(state, { type: 'set-capture-platform', platform: 'bilibili' })
  assert.equal(state.capturePlatform, 'xiaohongshu', '未登录平台不得被设为采集目标')
  assert.ok(state.error.includes('未登录'))
  state = apply(state, { type: 'set-capture-platform', platform: 'douyin' }, { type: 'update-settings', patch: { sortType: 'latest', limit: 3 } })
  assert.equal(state.capturePlatform, 'douyin')
  assert.equal(state.settings.sortType, 'latest')
  assert.equal(state.settings.limit, 3)
  state = apply(state, { type: 'toggle-settings' })
  assert.equal(state.settingsOpen, true)

  const beforeCapture = apply(initial, { type: 'set-tab', tab: 'capture' }, { type: 'set-keyword', keyword: 'AI落地' })
  const afterKeyword = apply(beforeCapture, { type: 'run-keyword-capture' })
  assert.equal(afterKeyword.materials.length, 14)
  assert.equal(afterKeyword.lastBatchResult?.count, 5)
  assert.equal(afterKeyword.focusedBatchId, 'batch-kw-demo-1')
  assert.equal(afterKeyword.captureHistory.length, 6)
  assert.equal(afterKeyword.captureHistory[0]!.title, '小红书: "AI落地" (5)')
  assert.equal(afterKeyword.error, '')

  const afterLinks = apply(
    apply(afterKeyword, { type: 'set-capture-mode', mode: 'links' }, { type: 'set-url-input', urlInput: 'xhs:note-coffee-01\ndy:video-stretch-02' }),
    { type: 'run-links-capture' },
  )
  assert.equal(afterLinks.materials.length, 16)
  assert.equal(afterLinks.urlInput, '')
  assert.equal(afterLinks.lastBatchResult?.mode, 'links')
  assert.equal(afterLinks.nextBatchSeq, 3)
  assert.equal(afterLinks.captureHistory.length, 7)
  assert.equal(afterLinks.captureHistory[0]!.title, '链接批量采集 (2)')

  const failed = apply(apply(beforeCapture, { type: 'set-keyword', keyword: '冷门关键词' }), { type: 'run-keyword-capture' })
  assert.ok(failed.error.includes('未找到'))
  assert.equal(failed.materials.length, 9)
  const clearedResult = apply(afterKeyword, { type: 'begin-capture' })
  assert.equal(clearedResult.lastBatchResult, null)
  assert.equal(clearedResult.materials.length, 14)
  assert.equal(clearedResult.captureHistory.length, 6)
  assert.equal(apply(failed, { type: 'clear-capture-error' }).error, '')
  assert.equal(apply(failed, { type: 'set-keyword', keyword: '下一个词' }).error, '')

  // 原始初始状态没有被 reducer 调用修改。
  assert.equal(JSON.stringify(initial), snapshot)
})

test('U13 reducer：素材库视图、筛选、折叠、勾选、批量删除、清空与恢复', () => {
  let state = apply(
    model.createInitialExtensionState(),
    { type: 'set-tab', tab: 'materials' },
    { type: 'focus-batch-materials', batchId: 'batch-kw-coffee' },
  )
  assert.equal(state.tab, 'materials')
  assert.equal(state.focusedBatchId, 'batch-kw-coffee')
  assert.equal(state.detailId, null)

  state = apply(state, { type: 'set-material-view', view: 'date' }, { type: 'set-material-platform', platform: 'douyin' }, { type: 'set-material-search', search: '推不动' })
  assert.equal(state.materialView, 'date')
  assert.equal(state.materialPlatform, 'douyin')
  assert.equal(state.materialSearch, '推不动')
  assert.deepEqual(model.filterMaterials(state.materials, state.materialPlatform, state.materialSearch).map((material) => material.id), ['m-stretch-1'])
  state = apply(state, { type: 'clear-material-filters' })
  assert.equal(state.materialPlatform, 'all')
  assert.equal(state.materialSearch, '')

  state = apply(state, { type: 'toggle-group-collapsed', groupId: 'batch-kw-coffee' })
  assert.deepEqual(state.collapsedGroups, ['batch-kw-coffee'])
  state = apply(state, { type: 'toggle-group-collapsed', groupId: 'batch-kw-coffee' })
  assert.deepEqual(state.collapsedGroups, [])

  state = apply(state, { type: 'toggle-material-selection', id: 'm-coffee-1' }, { type: 'toggle-material-selection', id: 'm-coffee-2' })
  assert.deepEqual(state.selectedMaterialIds, ['m-coffee-1', 'm-coffee-2'])
  state = apply(state, { type: 'toggle-material-selection', id: 'missing-id' })
  assert.deepEqual(state.selectedMaterialIds, ['m-coffee-1', 'm-coffee-2'])
  state = apply(state, { type: 'set-group-selection', ids: ['m-coffee-2', 'm-coffee-3', 'm-coffee-4'], selected: true })
  assert.deepEqual(model.normalizeSelection(state.selectedMaterialIds), ['m-coffee-1', 'm-coffee-2', 'm-coffee-3', 'm-coffee-4'])
  assert.equal(model.idSelectionEquals(state.selectedMaterialIds, ['m-coffee-1', 'm-coffee-2', 'm-coffee-3', 'm-coffee-4']), true)
  state = apply(state, { type: 'set-group-selection', ids: ['m-coffee-2', 'm-coffee-3', 'm-coffee-4'], selected: false })
  assert.deepEqual(state.selectedMaterialIds, ['m-coffee-1'])
  state = apply(state, { type: 'toggle-material-selection', id: 'm-coffee-2' })
  assert.deepEqual(state.selectedMaterialIds, ['m-coffee-1', 'm-coffee-2'])

  // 打开详情、切换详情、关闭详情。
  state = apply(state, { type: 'open-material-detail', id: 'm-links-1' })
  assert.equal(state.detailId, 'm-links-1')
  assert.equal(apply(state, { type: 'open-material-detail', id: 'missing' }).detailId, 'm-links-1')
  assert.equal(apply(state, { type: 'close-material-detail' }).detailId, null)
  state = apply(state, { type: 'open-material-detail', id: 'm-coffee-1' })

  // 删除选中的素材：清理选择、关闭被删除的详情，不影响其它批次。
  state = apply(state, { type: 'delete-materials', ids: ['m-coffee-1', 'm-coffee-2'] })
  assert.equal(state.materials.length, 7)
  assert.equal(state.materials.some((material) => material.id === 'm-coffee-1'), false)
  assert.deepEqual(state.selectedMaterialIds, [])
  assert.equal(state.detailId, null)
  assert.equal(state.focusedBatchId, 'batch-kw-coffee')
  assert.equal(model.historyMaterials(state.materials, state.captureHistory[0]!).length, 2)

  // 删除整批后焦点与历史关联状态更新。
  state = apply(state, { type: 'set-material-view', view: 'flat' }, { type: 'delete-materials', ids: ['m-coffee-3', 'm-coffee-4'] })
  assert.equal(state.focusedBatchId, undefined)
  assert.equal(model.groupHasMaterials(state.materials, 'batch-kw-coffee'), false)
  assert.equal(state.materialView, 'flat')

  state = apply(state, { type: 'clear-all-materials' })
  assert.equal(state.materials.length, 0)
  assert.equal(state.selectedMaterialIds.length, 0)
  assert.equal(state.captureHistory.length, 5, '清空素材不删除采集历史记录')
  assert.equal(model.historyMaterials(state.materials, state.captureHistory[0]!).length, 0)

  state = apply(state, { type: 'restore-sample-materials' })
  assert.equal(state.materials.length, 9)
  assert.equal(state.materialPlatform, 'all')
  assert.equal(state.materialSearch, '')
  assert.deepEqual(state.collapsedGroups, [])

  state = apply(state, { type: 'set-persist-images', value: true })
  assert.equal(state.persistImages, true)

  // 导入素材进入当前状态。
  const computation = model.computeMaterialImport(state.materials, state.pluginCandidates.slice(0, 2))
  state = apply(state, { type: 'import-materials', computation })
  assert.equal(state.materials.length, 11)
  assert.equal(state.materials[0]!.batchId, fixtures.EXT_IMPORT_BATCH_ID)
  assert.equal(state.selectedMaterialIds.length, 0)
})

test('U13 历史素材关联与空素材批次处理', () => {
  const state = model.createInitialExtensionState()
  const completed = state.captureHistory.find((item) => item.id === 'history-kw-coffee')!
  assert.equal(model.historyMaterials(state.materials, completed).length, 4)
  const empty = state.captureHistory.find((item) => item.id === 'history-empty-craft')!
  assert.deepEqual(model.historyMaterials(state.materials, empty), [])
  const failed = state.captureHistory.find((item) => item.id === 'history-failed-links')!
  assert.deepEqual(model.historyMaterials(state.materials, failed), [])
  assert.equal(fixtures.CAPTURE_MODE_LABELS.keyword, '关键词抓取')
  assert.equal(fixtures.CAPTURE_MODE_LABELS.links, '链接采集')
  assert.equal(fixtures.platformLabelOf('weixin'), '微信公众号')
})

/* -------------------------------------------------------------------------- */
/* SSR 渲染：各主要页面状态与文本安全转义                                         */
/* -------------------------------------------------------------------------- */

test('U13 采集默认页：已连接示例、账号登录态、CTA 与页脚 UI 预览标识', async () => {
  const html = await render()
  assert.ok(html.includes('data-testid="extension-reference-page"'))
  assert.ok(html.includes('extref-root'))
  assert.ok(html.includes('采集与素材'))
  assert.ok(html.includes('UI 预览'))
  assert.ok(html.includes('安装与状态'))
  assert.ok(html.includes('爆款采集'))
  assert.ok(html.includes('本机素材库 (9)'))
  assert.ok(html.includes('data-testid="extension-install-view"'))
  assert.ok(html.includes('知源扩展已正常运行（示例）'))
  assert.ok(html.includes('已成功连接插件 (v3.7.9) · 示例'))
  assert.ok(html.includes('平台账号登录态（示例）'))
  assert.ok(html.includes('四海--AI落地创业者（示例账号）'))
  assert.ok(html.includes('未登录（示例）'))
  assert.ok(html.includes('前往爆款采集'))
  assert.ok(html.includes('未连接真实插件'))
  assert.ok(html.includes('生成、上传、导出与历史均为界面演示'))
  assert.equal(html.includes('<a '), false)
  assert.equal(html.includes('download='), false)
})

test('U13 采集安装状态：未连接教程、待更新提示、查看教程切换与复制反馈文案', async () => {
  const disconnected = await render(initialWith({ type: 'set-tab', tab: 'install' }, { type: 'set-connection', connection: 'disconnected' }))
  assert.ok(disconnected.includes('安装插件，开始找爆款（示例）'))
  assert.ok(disconnected.includes('检测安装状态（示例）'))
  assert.ok(disconnected.includes('下载安装包（ZIP，示例）'))
  assert.ok(disconnected.includes('复制 chrome://extensions/'))
  assert.ok(disconnected.includes('进入扩展程序页'))
  assert.ok(disconnected.includes('打开右上角开关'))
  assert.ok(disconnected.includes('拖拽安装插件（或解压加载）'))
  assert.ok(disconnected.includes('zhiyuan-extension.zip'))
  assert.ok(disconnected.includes('若浏览器提示【无法直接加载压缩文件】或未响应'))
  assert.equal(disconnected.includes('<a '), false)
  assert.equal(disconnected.includes('download='), false)
  assert.equal(disconnected.includes('<iframe'), false)

  const tutorialFromConnected = await render(initialWith({ type: 'set-tab', tab: 'install' }, { type: 'toggle-tutorial' }))
  assert.ok(tutorialFromConnected.includes('返回连接状态'))
  assert.ok(tutorialFromConnected.includes('进入扩展程序页'))
  assert.ok(tutorialFromConnected.includes('检测连接状态（示例）'))

  const outdated = await render(initialWith({ type: 'set-tab', tab: 'install' }, { type: 'set-connection', connection: 'outdated' }))
  assert.ok(outdated.includes('知源扩展需要更新（示例）'))
  assert.ok(outdated.includes('当前 v3.7.6，请更新到 v3.7.9（示例）'))
  assert.ok(outdated.includes('下载 v3.7.9 安装包（示例）'))
  assert.ok(outdated.includes('待更新示例'))
  assert.ok(outdated.includes('刚安装'))
})

test('U13 采集关键词页：默认条件摘要、展开设置字段、平台动态字段与错误态', async () => {
  const html = await render(initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-keyword', keyword: 'AI落地' }))
  assert.ok(html.includes('data-testid="extension-capture-view"'))
  assert.ok(html.includes('采集条件'))
  assert.ok(html.includes('data-testid="capture-settings-summary"'))
  assert.ok(html.includes('5 篇 · 智能混合 · 最多点赞 · 不限时间'))
  assert.ok(html.includes('关键词抓取'))
  assert.ok(html.includes('链接采集'))
  assert.ok(html.includes('选择采集目标平台'))
  assert.ok(html.includes('小红书'))
  assert.ok(html.includes('抖音'))
  assert.ok(html.includes('B站'))
  assert.ok(html.includes('去登录'))
  assert.ok(html.includes('开始抓取'))
  assert.ok(html.includes('最近采集记录'))
  assert.ok(html.includes('小红书: &quot;AI落地&quot; (4)'))
  assert.ok(html.includes('极小手作') === false)
  assert.ok(html.includes('极小众手作'))
  assert.ok(html.includes('未找到'))
  assert.ok(html.includes('失败'))
  assert.ok(html.includes('查看素材'))
  assert.ok(html.includes('清空输入') === false)

  const expanded = await render(
    initialWith(
      { type: 'set-tab', tab: 'capture' },
      { type: 'toggle-settings' },
    ),
  )
  for (const label of ['条数', '策略', '排序', '时间', '点赞', '评论', '笔记', '范围']) {
    assert.ok(expanded.includes(`aria-label="${label}"`), `展开设置应包含字段 ${label}`)
  }
  assert.ok(expanded.includes('aria-expanded="true"'))
  assert.ok(expanded.includes('不限笔记形式'))

  const douyin = await render(
    initialWith(
      { type: 'set-tab', tab: 'capture' },
      { type: 'set-capture-platform', platform: 'douyin' },
      { type: 'toggle-settings' },
    ),
  )
  assert.ok(douyin.includes('aria-label="内容形式"'))
  assert.ok(douyin.includes('aria-label="视频时长"'))
  assert.ok(douyin.includes('不限内容形式'))
  assert.equal(douyin.includes('aria-label="笔记"'), false)

  const bilibiliState = apply(initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'toggle-settings' }), { type: 'set-capture-platform', platform: 'douyin' })
  const bilibili = await render({
    ...bilibiliState,
    capturePlatform: 'bilibili',
    accounts: bilibiliState.accounts.map((account) => account.platformId === 'bilibili' ? { ...account, status: 'logged_in' as const } : account),
  })
  assert.ok(bilibili.includes('aria-label="视频时长"'))
  assert.ok(bilibili.includes('60 分钟以上'))
  assert.equal(bilibili.includes('aria-label="内容形式"'), false)

  const errorState = apply(
    initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-keyword', keyword: '冷门手作' }),
    { type: 'run-keyword-capture' },
  )
  const errorHtml = await render(errorState)
  assert.ok(errorHtml.includes('data-testid="capture-error"'))
  assert.ok(errorHtml.includes('未找到与关键词“冷门手作”相关的热门作品'))
  assert.equal(errorHtml.includes('data-testid="capture-result-card"'), false)

  const disconnected = await render(initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-connection', connection: 'disconnected' }))
  assert.ok(disconnected.includes('抓取入口不可用'))
  assert.ok(disconnected.includes('去安装与状态'))
})

test('U13 采集关键词结果与链接模式：结果卡片、历史新增、进度/输入控件与长文本安全转义', async () => {
  const succeeded = apply(
    initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-keyword', keyword: 'AI落地' }),
    { type: 'run-keyword-capture' },
  )
  const successHtml = await render(succeeded)
  assert.ok(successHtml.includes('data-testid="capture-result-card"'))
  assert.ok(successHtml.includes('成功沉淀 5 篇示例素材'))
  assert.ok(successHtml.includes('查看本次素材'))
  assert.ok(successHtml.includes('示例历史 · 6 条'))
  assert.ok(successHtml.includes('刚刚（示例）'))

  const links = await render(initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-capture-mode', mode: 'links' }, { type: 'set-url-input', urlInput: 'xhs:note-coffee-01\ndy:video-stretch-02' }))
  assert.ok(links.includes('作品链接直接采集（单条 / 多行批量示例）'))
  assert.ok(links.includes('id="extref-links-input"'))
  assert.ok(links.includes('已输入 2 条示例链接编号'))
  assert.ok(links.includes('xhs:note-coffee-01'))
  assert.ok(links.includes('开始采集'))
  assert.equal(links.includes('id="extref-keyword-input"'), false)
  assert.ok(links.includes('清空输入'))

  const xssKeyword = '<img src=x onerror=alert(1)>'
  const escaped = await render(initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-keyword', keyword: xssKeyword }))
  assert.equal(escaped.includes('<img src=x'), false)
  assert.ok(escaped.includes('&lt;img src=x onerror=alert(1)&gt;'))
  const xssLink = '<script>alert(1)</script>'
  const escapedLink = await render(initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-capture-mode', mode: 'links' }, { type: 'set-url-input', urlInput: xssLink }))
  assert.equal(escapedLink.includes('<script>alert(1)</script>'), false)
  assert.ok(escapedLink.includes('&lt;script&gt;alert(1)&lt;/script&gt;'))
})

test('U13 采集素材库：按任务/日期/平铺、搜索空态、清空空态、导入入口与选中批量条', async () => {
  const taskHtml = await render(initialWith({ type: 'set-tab', tab: 'materials' }))
  assert.ok(taskHtml.includes('data-testid="extension-material-library"'))
  assert.ok(taskHtml.includes('从插件导入'))
  assert.ok(taskHtml.includes('data-testid="extension-capture-view"') === false)
  assert.ok(taskHtml.includes('data-testid="material-group-batch-kw-coffee"'))
  assert.ok(taskHtml.includes('小红书: &quot;AI落地&quot; (4)'))
  assert.ok(taskHtml.includes('关键词: AI落地'))
  assert.ok(taskHtml.includes('4 篇'))
  assert.ok(taskHtml.includes('全选本组'))
  assert.ok(taskHtml.includes('删除该任务'))
  assert.ok(taskHtml.includes('按任务'))
  assert.ok(taskHtml.includes('按日期'))
  assert.ok(taskHtml.includes('平铺'))
  assert.ok(taskHtml.includes('共 9 条，当前筛选显示 9 条'))
  assert.ok(taskHtml.includes('打开素材详情：老板用 AI 写朋友圈｜3 步出第一版初稿'))
  assert.ok(taskHtml.includes('选择素材：一人公司的工位改造，把资料都收进一个资料夹'))

  const dateHtml = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'set-material-view', view: 'date' }))
  assert.ok(dateHtml.includes('2026-12-16'))
  assert.ok(dateHtml.includes('2026-12-15'))
  assert.ok(dateHtml.includes('2026-12-12'))
  assert.ok(dateHtml.includes('共 4 篇'))
  assert.ok(dateHtml.includes('按采集日期归档（示例日期）'))

  const flatHtml = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'set-material-view', view: 'flat' }))
  assert.ok(flatHtml.includes('data-testid="material-group-batch-kw-coffee"') === false)
  assert.ok(flatHtml.includes('打开素材详情：老板用 AI 写朋友圈｜3 步出第一版初稿'))
  assert.equal((flatHtml.match(/<li class="extref-item/g) ?? []).length, 9)

  const collapsedHtml = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'toggle-group-collapsed', groupId: 'batch-kw-coffee' }))
  assert.ok(collapsedHtml.includes('aria-expanded="false"'))
  assert.equal(collapsedHtml.includes('打开素材详情：老板用 AI 写朋友圈｜3 步出第一版初稿'), false)
  assert.ok(collapsedHtml.includes('data-testid="material-group-batch-links-drinks"'))

  const filteredEmpty = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'set-material-search', search: '彻底不存在的词' }))
  assert.ok(filteredEmpty.includes('data-testid="material-empty-state"'))
  assert.ok(filteredEmpty.includes('暂无匹配的本机素材'))
  assert.ok(filteredEmpty.includes('清空筛选'))
  assert.equal(filteredEmpty.includes('data-testid="material-group-batch-kw-coffee"'), false)

  const platformEmpty = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'set-material-platform', platform: 'weixin' }))
  assert.ok(platformEmpty.includes('暂无匹配的本机素材'))
  assert.ok(platformEmpty.includes('当前筛选显示 0 条'))

  const cleared = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'clear-all-materials' }))
  assert.ok(cleared.includes('素材库为空（示例）'))
  assert.ok(cleared.includes('恢复示例素材'))
  assert.ok(cleared.includes('从插件导入'))

  const selected = await render(
    initialWith(
      { type: 'set-tab', tab: 'materials' },
      { type: 'toggle-material-selection', id: 'm-coffee-1' },
      { type: 'toggle-material-selection', id: 'm-stretch-1' },
    ),
  )
  assert.ok(selected.includes('已选 2 条'))
  assert.ok(selected.includes('删除选中 (2)'))
  assert.ok(selected.includes('取消选择'))

  const focusedAfterCapture = apply(
    initialWith({ type: 'set-tab', tab: 'capture' }, { type: 'set-keyword', keyword: 'AI落地' }),
    { type: 'run-keyword-capture' },
  )
  const focusedHtml = await render(apply(focusedAfterCapture, { type: 'focus-batch-materials', batchId: 'batch-kw-demo-1' }))
  assert.ok(focusedHtml.includes('data-testid="material-group-batch-kw-demo-1"'))
  assert.ok(focusedHtml.includes('is-focused'))
  assert.ok(focusedHtml.includes('本次采集'))
  assert.ok(focusedHtml.includes('刚刚（示例）'))
})

test('U13 采集素材详情：图片/视频/封面页签、附件、正文、空媒体与安全渲染', async () => {
  const imageHtml = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'open-material-detail', id: 'm-coffee-1' }))
  assert.ok(imageHtml.includes('data-testid="material-detail-view"'))
  assert.ok(imageHtml.includes('返回素材库'))
  assert.ok(imageHtml.includes('复制原帖链接'))
  assert.ok(imageHtml.includes('打开原文'))
  assert.ok(imageHtml.includes('图片 2'))
  assert.ok(imageHtml.includes('视频 0'))
  assert.ok(imageHtml.includes('封面 1'))
  assert.ok(imageHtml.includes('附件'))
  assert.ok(imageHtml.includes('图片 1'))
  assert.ok(imageHtml.includes('图片 2'))
  assert.ok(imageHtml.includes('1/2'))
  assert.ok(imageHtml.includes('赞 1286'))
  assert.ok(imageHtml.includes('评 64'))
  assert.ok(imageHtml.includes('藏 532'))
  assert.ok(imageHtml.includes('老板用 AI 写朋友圈｜3 步出第一版初稿'))
  assert.ok(imageHtml.includes('来自：小红书: &quot;AI落地&quot; (4)'))
  assert.ok(imageHtml.includes('#AI落地'))
  assert.ok(imageHtml.includes('采集时间：2026-12-16 17:30'))
  assert.equal(imageHtml.includes('<a '), false)
  assert.equal(imageHtml.includes('data-testid="extension-material-library"'), false)

  const videoHtml = await render(initialWith({ type: 'set-tab', tab: 'materials' }, { type: 'open-material-detail', id: 'm-links-1' }))
  assert.ok(videoHtml.includes('视频 1'))
  assert.ok(videoHtml.includes('点击播放（示例）'))
  assert.ok(videoHtml.includes('aria-label="播放视频示例"'))
  assert.ok(videoHtml.includes('图片 0'))
  assert.ok(videoHtml.includes('视频封面（示例）'))
  assert.equal(videoHtml.includes('<video'), false)
  assert.equal(videoHtml.includes('<a '), false)
})

test('U13 采集默认导出与源码包含完整原版页签/操作标签，无未实现占位文案', () => {
  const combined = featureFiles('.tsx').map((file) => read(file)).join('\n')
  for (const label of [
    '安装与状态',
    '爆款采集',
    '本机素材库',
    '关键词抓取',
    '链接采集',
    '采集条件',
    '从插件导入',
    '保存图片到本机',
    '清除图片缓存',
    '清空素材库',
    '按任务',
    '按日期',
    '平铺',
    '最近采集记录',
    '返回素材库',
    '点击播放（示例）',
  ]) {
    assert.ok(combined.includes(label), `页面应包含原版/预览标签：${label}`)
  }
  for (const fake of ['TODO', 'FIXME', 'placeholder only', '即将上线']) {
    assert.equal(/TODO|FIXME/.test(combined), false)
    assert.equal(combined.includes(fake), false, `不应出现未实现占位：${fake}`)
  }
})
