/**
 * Phase 1 restored UI contract tests.
 *
 * The 11 restored pages keep main-branch look and local-only interactions:
 * no network, model, background task, browser storage or publishing claims.
 */
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { visualUiStub } from './visual-ui-stub.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(here, '../../..')
const require = createRequire(resolve(repoRoot, 'package.json'))
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const readPageSource = (file) => {
  const entry = read(`${RESTORED_DIR}/${file}.tsx`)
  const directory = resolve(repoRoot, `${RESTORED_DIR}/${file}`)
  try {
    const nested = readdirSync(directory, { recursive: true })
      .filter((name) => typeof name === 'string' && /\.(ts|tsx)$/.test(name))
      .sort()
      .map((name) => read(`${RESTORED_DIR}/${file}/${name}`))
    return [entry, ...nested].join('\n')
  } catch {
    return entry
  }
}

const STUDIOS_DIR = 'plugins/workbench-brand/src/client/studios'
const RESTORED_DIR = `${STUDIOS_DIR}/restored`

const RESTORED_PAGES = [
  ['titles', 'RestoredTitlesStudio', '爆款标题'],
  ['moments', 'RestoredMomentsStudio', '朋友圈快捷创作'],
  ['video-script', 'RestoredVideoScriptStudio', '短视频创作'],
  ['live-script', 'RestoredLiveScriptStudio', '直播脚本'],
  ['persona', 'RestoredPersonaStudio', '建立人设'],
  ['xiaohongshu', 'RestoredXiaohongshuStudio', '小红书快捷创作'],
  ['wechat-article', 'RestoredWechatStudio', '公众号快捷创作'],
  ['voice', 'RestoredVoiceStudio', '配音工坊'],
  ['digital-human', 'RestoredDigitalHumanStudio', '数字人'],
  ['extension', 'RestoredExtensionStudio', '采集与素材'],
]

async function loadRestoredBundle() {
  const result = await build({
    entryPoints: [resolve(repoRoot, `${STUDIOS_DIR}/index.ts`)],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    jsx: 'automatic',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    plugins: [visualUiStub()],
    metafile: true,
    logLevel: 'silent',
  })
  const code = result.outputFiles[0].text
  const module = { exports: {} }
  new Function('require', 'module', 'exports', code)(require, module, module.exports)
  return module.exports
}

const studioUi = await loadRestoredBundle()
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
const renderHost = (props) => renderToStaticMarkup(React.createElement(studioUi.StudioHost, props))

test('StudioHost serves the restored components for all 11 restored pages', () => {
  const hostSource = read(`${STUDIOS_DIR}/StudioHost.tsx`)
  for (const [pageId, component] of RESTORED_PAGES) {
    assert.ok(hostSource.includes(component), `StudioHost missing ${component}`)
    const file = pageId === 'video-script' || pageId === 'live-script' ? 'script-lab' : pageId === 'wechat-article' ? 'wechat-article' : pageId
    assert.ok(read(`${RESTORED_DIR}/${file}.tsx`).includes(`export function ${component}`))
  }
  // The restored pages are not placeholders.
  for (const [pageId] of RESTORED_PAGES) {
    const html = renderHost({ pageId, context: { spaceId: 'test-space' } })
    assert.ok(html.includes('data-no996-studio-root=""'), `${pageId} missing root marker`)
    assert.ok(html.includes('data-no996-restored=""'), `${pageId} missing restored marker`)
    assert.ok(html.includes(`data-studio-page="${pageId}"`), `${pageId} missing page marker`)
    assert.equal(html.includes('data-studio-placeholder="true"'), false)
  }
})

test('titles SSR shows real empty-state summary without placeholder metrics, relay round or chart tab', () => {
  const html = renderHost({ pageId: 'titles', context: { spaceId: 'test-space' } })
  for (const expected of ['创作状态', '标题候选', '尚无标题草稿', '尚未运行 AI', '仅带到 AI 对话']) {
    assert.ok(html.includes(expected), `titles SSR missing ${expected}`)
  }
  for (const placeholder of [
    '进化图', '尚无生成结果', '第 0 轮', '待接入', '首选综合分',
    '预估点击率', '可信度', '最优曲线', '迭代轮次', '—',
  ]) {
    assert.equal(html.includes(placeholder), false, `titles SSR still renders placeholder ${placeholder}`)
  }
})

test('all 17 studios omit obsolete draft footers with and without AI handoff', () => {
  const ids = new Set(studioUi.STUDIO_PAGE_IDS)
  assert.equal(ids.size, 17)
  const connected = { bringToConversation: () => assert.fail('render must not send') }
  for (const pageId of ids) {
    for (const actions of [undefined, connected]) {
      const html = renderHost({ pageId, context: { spaceId: 'footer-test' }, actions })
      // `position` now merges into 产品中心 and renders the product-hub workspace.
      const renderedPageId = pageId === 'position' ? 'product-hub' : pageId
      assert.ok(html.includes(`data-studio-page="${renderedPageId}"`), pageId)
      assert.doesNotMatch(html, /本地草稿预览|本地草稿状态|未连接任何后端|不调用模型或后端|第一阶段仅界面复原|persona-footnote|pp-footnote|no996-restored__footnote|slr-note--foot/, pageId)
      if (actions) assert.doesNotMatch(html, /已提供「带到 AI 对话」|本页仅保存本地草稿|AI 对话暂不可用/, pageId)
    }
  }
})

test('restored pages SSR honestly without a host handoff and stay local-only', () => {
  for (const [pageId, , label] of RESTORED_PAGES) {
    const html = renderHost({ pageId, context: { spaceId: 'test-space' } })
    assert.ok(html.includes(label), `${pageId} should show its title ${label}`)
    assert.match(html, /本地|草稿|待接入/, `${pageId} should state local draft / pending boundary`)
    assert.equal(/(已生成|生成成功|发布成功|已发布|已排期)/.test(html), false, `${pageId} must not claim generated/published results`)
    const withoutSvgNs = html.replaceAll('http://www.w3.org/2000/svg', '')
    assert.equal(/https?:\/\//.test(withoutSvgNs), false, `${pageId} must not embed remote URLs`)
    assert.equal(/<(img|video|audio)\b/i.test(html), false, `${pageId} must not render fabricated media`)
  }
})

test('restored pages expose a working host handoff when the host provides one', () => {
  const calls = []
  const context = {
    spaceId: 'sp',
    projectId: 'proj',
    products: [{ id: 'p1', label: '春茶礼盒', version: 'v1' }],
    personas: [{ id: 'a1', label: '茶店老板', version: 'v2' }],
    materials: [{ id: 'm1', label: '春茶产品资料', version: 'v3' }],
  }
  const actions = {
    bringToConversation: (handoff) => { calls.push(handoff) },
    notify: () => {},
  }
  for (const pageId of ['titles', 'video-script', 'xiaohongshu', 'voice']) {
    const html = renderHost({ pageId, context, actions })
    assert.ok(html.includes('带到 AI 对话') || html.includes('生成'), `${pageId} missing action`)
  }
  assert.equal(calls.length, 0, 'SSR rendering must never trigger handoff; only a user gesture may')
})

test('legacy restored source and all restored CSS stay inside scope; only the official visual channel talks to sessions', () => {
  const files = []
  const walk = (dir) => {
    for (const entry of readdirSync(resolve(repoRoot, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`
      if (entry.isDirectory()) walk(rel)
      else if (/\.(ts|tsx|css)$/.test(entry.name)) files.push(rel)
    }
  }
  walk(RESTORED_DIR)
  assert.ok(files.length >= 22, `expected restored source/css files, got ${files.length}`)

  // The three visual studios use the bounded official-session channel in
  // visual-chat/ (session RPC + temporary sessionId pointer, never model or
  // business-data persistence). Its own tests pin that boundary; older
  // text-only restored pages below remain free of network/storage APIs.
  const source = files
    .filter((f) => (f.endsWith('.tsx') || f.endsWith('.ts')) && !f.includes('/visual-chat/'))
    .map(read)
    .join('\n')
  for (const forbidden of [
    'fetch(',
    'XMLHttpRequest',
    'WebSocket',
    'EventSource',
    'sendBeacon',
    'localStorage',
    'sessionStorage',
    'indexedDB',
    'document.cookie',
    'window.open',
    'location.href',
    'dangerouslySetInnerHTML',
    '.innerHTML',
    'eval(',
    'new Function',
    'src/features/',
    '@no996/ui',
    'react-router',
    'sonner',
    'i18next',
  ]) {
    assert.equal(source.includes(forbidden), false, `forbidden restored source surface: ${forbidden}`)
  }

  for (const file of files.filter((f) => f.endsWith('.css'))) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '')
    assert.equal(css.includes(':root'), false, `${file}: bare :root not allowed`)
    assert.equal(/(^|\n)\s*(html|body)\s*\{/.test(css), false, `${file}: bare html/body selector not allowed`)
    assert.equal(/@import\s+url\(/.test(css), false, `${file}: remote import not allowed`)
    assert.equal(/https?:\/\//.test(css), false, `${file}: remote URL not allowed`)
    assert.equal(/@tailwind\b/.test(css), false, `${file}: tailwind directive not allowed`)
    // Walk rule preludes instead of regex-splitting the whole file: native CSS
    // nesting puts declarations between braces, which are not selectors. Only
    // absolute (non-nested) style-rule preludes need the restored scope prefix;
    // nested selectors inherit that prefix from their enclosing rule, while
    // keyframe steps are not element selectors at all.
    const stack = []
    let buffer = ''
    let quote = null
    let escaped = false
    const assertScoped = (selector) => {
      const scoped = selector.split(',').every((part) => {
        const s = part.trim()
        return s.startsWith('.no996-restored') ||
          s.startsWith('body[data-ds-dark-theme] .no996-restored') ||
          s.startsWith('html.dark .no996-restored')
      })
      assert.ok(scoped, `${file}: unscoped selector: ${selector}`)
    }
    for (let i = 0; i < css.length; i += 1) {
      const ch = css[i]
      if (quote) {
        buffer += ch
        if (escaped) escaped = false
        else if (ch === '\\') escaped = true
        else if (ch === quote) quote = null
        continue
      }
      if (ch === '"' || ch === "'") {
        quote = ch
        buffer += ch
        continue
      }
      if (ch === '{') {
        const prelude = buffer.trim().replace(/\s+/g, ' ')
        buffer = ''
        const insideRule = stack.some((frame) => frame.kind === 'rule')
        const insideKeyframes = stack.some((frame) => frame.kind === 'at' && /^@(?:-\w+-)?keyframes\b/.test(frame.prelude))
        if (prelude.startsWith('@')) {
          stack.push({ kind: 'at', prelude })
        } else {
          if (!insideRule && !insideKeyframes && prelude) assertScoped(prelude)
          stack.push({ kind: 'rule', prelude })
        }
        continue
      }
      if (ch === ';') {
        buffer = ''
        continue
      }
      if (ch === '}') {
        stack.pop()
        buffer = ''
        continue
      }
      buffer += ch
    }
  }
})

test('all restored pages share one main-branch topbar, centered body and drag handles', () => {
  const sharedCss = read(`${RESTORED_DIR}/shared/restored.css`)
  const sharedTsx = read(`${RESTORED_DIR}/shared/restored.tsx`)
  for (const token of [
    '--restored-gutter: clamp(16px, 2.5vw, 36px)',
    '--restored-content-width: 1120px',
    '--restored-gap: 16px',
    'container-name: no996-topbar',
    '.no996-restored__pageHeadRow',
    '.no996-restored__topbarCompact',
    '.no996-restored__widthHandle',
    '.no996-restored__colDivider',
    '.no996-topbarSeg',
    '.no996-seg',
  ]) {
    assert.ok(sharedCss.includes(token), `shared frame missing ${token}`)
  }
  // Shared primitives really implement draggable content-width handles and
  // resizable column dividers (pointer + keyboard + reset), not decoration.
  for (const token of [
    'export function RestoredBody',
    'export function RestoredColumnDivider',
    'data-no996-width-handle',
    'onPointerDown',
    'onKeyDown',
    'onDoubleClick',
    'ResizeObserver',
  ]) {
    assert.ok(sharedTsx.includes(token), `shared drag implementation missing ${token}`)
  }

  const pageFiles = {
    titles: 'titles',
    moments: 'moments',
    'video-script': 'script-lab',
    'live-script': 'script-lab',
    persona: 'persona',
    xiaohongshu: 'xiaohongshu',
    'wechat-article': 'wechat-article',
    voice: 'voice',
    'digital-human': 'digital-human',
    extension: 'extension',
  }
  // wechat-article follows the six-page prototype instead: a fixed left
  // input column and right preview column with no resizable divider.
  const dividerPages = new Set(['video-script', 'xiaohongshu', 'voice', 'digital-human'])

  for (const [pageId, file] of Object.entries(pageFiles)) {
    const tsx = readPageSource(file)
    const css = read(`${RESTORED_DIR}/${file}.css`)
    assert.ok(tsx.includes('<RestoredHeader'), `${pageId} must use the shared plain topbar`)
    assert.ok(tsx.includes('<RestoredBody'), `${pageId} must wrap content in the shared centered body`)
    assert.equal(/\bsubtitle=/.test(tsx), false, `${pageId} must not render a second-line subtitle`)
    assert.equal(tsx.includes('<span className="no996-restored__pageHeadIcon"'), false, `${pageId} must not show the old leading icon`)
    assert.equal(tsx.includes('资料 · 已引用'), false, `${pageId} must not render the orphan reference-count chip`)
    assert.equal(css.includes('var(--restored-page-pad-x)'), false, `${pageId} still uses the old root padding token`)
    if (dividerPages.has(pageId)) {
      assert.ok(tsx.includes('<RestoredColumnDivider'), `${pageId} must include its resizable column divider`)
    }
    // SSR output carries the two side width handles, and no leading SVG icon box.
    const html = renderHost({ pageId, context: { spaceId: 'test-space' } })
    assert.ok(html.includes('data-no996-width-handle="left"'), `${pageId} missing left content-width handle`)
    assert.ok(html.includes('data-no996-width-handle="right"'), `${pageId} missing right content-width handle`)
    assert.equal(html.includes('no996-restored__pageHeadIcon'), false, `${pageId} still renders the old leading icon`)
    assert.equal(html.includes('no996-restored__pageSub'), false, `${pageId} still renders the old subtitle line`)
  }

  const sharedUi = read('shared/workbench-ui/client/ui.tsx')
  const sharedForms = read('shared/workbench-ui/client/ui/forms.tsx')
  const sharedTokens = read('shared/workbench-ui/client/tokens.css')
  for (const token of [
    'role="combobox"',
    'role="listbox"',
    'aria-activedescendant',
    'aria-selected',
    'wb-select__menu',
  ]) {
    assert.ok(sharedUi.includes(token), `shared Select facade missing ${token}`)
  }
  assert.ok(sharedForms.includes('export type WbInputProps'))
  assert.ok(sharedForms.includes('export type WbSwitchProps'))
  for (const token of [
    '.wb-btn',
    '.wb-btn--primary',
    '.wb-input',
    '.wb-textarea',
    '.wb-checkbox',
    '.wb-switch',
    '.wb-select__menu',
    'position: fixed',
    'z-index: var(--wb-z-popover, 1000)',
  ]) {
    assert.ok(sharedTokens.includes(token), `shared UI tokens missing ${token}`)
  }
  assert.match(
    sharedCss,
    /\.no996-restored__colDivider::after\s*\{[^}]*opacity:\s*0;/,
    'column divider line must stay hidden until hovered, focused or dragged',
  )
  assert.ok(sharedCss.includes('.no996-restored__colDivider:hover::after'))
  assert.equal(/<select[\s>]/.test(sharedUi), false, 'shared select must not be a native <select>')
  assert.equal(/<option[\s>]/.test(sharedUi), false, 'shared select must not render native <option> elements')
  assert.ok(sharedUi.includes('selectMenuStyle('), 'shared select menu must use fixed popup geometry')
  assert.ok(sharedUi.includes('minWidth: minMenuWidth'), 'shared select menu must preserve its minimum width')
  // Every page consumes the single approved shared UI facade; the old
  // per-domain button/pill/select wrappers must stay gone.
  for (const [pageId, file] of Object.entries(pageFiles)) {
    const source = readPageSource(file)
    assert.ok(source.includes('shared/workbench-ui/client/ui.tsx'), `${pageId} must consume shared workbench-ui`)
    for (const legacy of [
      'RestoredTopbarButton', 'RestoredTopbarBind', 'RestoredTopbarStatus',
      'RestoredSelect', 'KitButton', 'shared/controls.tsx', '/controls.tsx',
    ]) {
      assert.equal(source.includes(legacy), false, `${pageId} still references legacy control ${legacy}`)
    }
  }
  for (const file of new Set(Object.values(pageFiles))) {
    const source = readPageSource(file)
    assert.equal(/<select\b/.test(source), false, `${file} still renders a native <select>`)
    assert.equal(/<option\b/.test(source), false, `${file} still renders a native <option>`)
    assert.equal(source.includes('HTMLSelectElement'), false, `${file} still relies on HTMLSelectElement`)
  }
  // Titles removed its secondary result tabs together with the unbacked chart
  // view; digital-human still carries the shared secondary tab class.
  for (const [file, token] of [
    ['digital-human', 'no996-seg'],
  ]) {
    assert.ok(readPageSource(file).includes(token), `${file} missing shared secondary tab class ${token}`)
  }
  assert.ok(readPageSource('extension').includes('rext-viewMode'), 'extension must use the shared Button controls for view modes')
  assert.equal(readPageSource('extension').includes('no996-seg'), false, 'extension must not keep the legacy no996-seg class')
  assert.ok(readPageSource('voice').includes('<Segmented'), 'voice must use the shared Segmented control')
  assert.equal(readPageSource('voice').includes('no996-seg'), false, 'voice must not keep the legacy no996-seg class')

  for (const [pageId, file] of [
    ['video-script', 'script-lab'],
    ['live-script', 'script-lab'],
  ]) {
    const html = renderHost({ pageId, context: { spaceId: 'test-space' } })
    assert.ok(html.includes('data-no996-width-handle="left"'), `${pageId} missing left width handle`)
    assert.ok(html.includes('data-no996-width-handle="right"'), `${pageId} missing right width handle`)
    assert.ok(readPageSource(file).includes('<RestoredBody'))
  }
})
