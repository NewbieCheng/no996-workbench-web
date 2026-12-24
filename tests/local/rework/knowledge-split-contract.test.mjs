/**
 * Knowledge client split contract (pure Node; no browser, Host, network or model).
 *
 * Guards the entry/controller/view/slot boundary:
 *  - entry <=1500 lines; every new module <=500 lines and never imports entry
 *  - all knowledge client TSX avoids native controls / raw colors
 *  - fresh bundle keeps the public hooks, Markdown reader and rightbar ids
 *  - createApply (dependency-injected slot registration) registers all seats
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const clientDir = join(root, 'plugins/workbench-knowledge/src/client')
const readFile = (rel) => readFileSync(join(clientDir, rel), 'utf8')
const lineCount = (text) => text.replace(/\s+$/, '').split(/\r?\n/).length

const NEW_MODULES = [
  'knowledge/constants.ts',
  'knowledge/transport.ts',
  'knowledge/glyphs.tsx',
  'knowledge/reader.tsx',
  'knowledge/setup-view.tsx',
  'knowledge/tree-branch.tsx',
  'knowledge/editor-pane.tsx',
  'knowledge/home-view.tsx',
  'knowledge/library-tree-view.tsx',
  'knowledge/library-dialogs.tsx',
  'knowledge/projects-view.tsx',
  'knowledge/skills-view.tsx',
  'knowledge/recent-view.tsx',
  'knowledge/settings-view.tsx',
  'knowledge/panel-chrome.tsx',
  'knowledge/sidebar-panel.tsx',
  'knowledge/sidebar-view.tsx',
  'knowledge/reader-tab.tsx',
  'knowledge/plugin-slots.tsx',
  'knowledge/use-knowledge-editor.ts',
  'knowledge/knowledge-editor-types.ts',
]

function walkTsx(dir) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkTsx(full))
    else if (entry.name.endsWith('.tsx')) out.push(full)
  }
  return out.sort()
}

test('entry delegates to <=500-line modules with one-way imports', () => {
  const index = readFile('index.tsx')
  assert.ok(lineCount(index) <= 1500, `knowledge index stays <=1500 lines (got ${lineCount(index)})`)
  for (const rel of NEW_MODULES) {
    const source = readFile(rel)
    assert.ok(lineCount(source) <= 500, `${rel} stays <=500 lines (got ${lineCount(source)})`)
    assert.equal(/from\s+['"](?:\.\.?\/)+index(?:\.tsx)?['"]/.test(source), false, `${rel} must not import the entry`)
  }
  for (const imported of [
    './knowledge/transport', './knowledge/constants', './knowledge/reader',
    './knowledge/setup-view', './knowledge/tree-branch', './knowledge/editor-pane',
    './knowledge/home-view', './knowledge/library-tree-view', './knowledge/library-dialogs',
    './knowledge/projects-view', './knowledge/skills-view', './knowledge/recent-view',
    './knowledge/settings-view', './knowledge/panel-chrome', './knowledge/sidebar-panel',
    './knowledge/reader-tab', './knowledge/use-knowledge-editor', './knowledge/plugin-slots',
  ]) {
    assert.ok(index.includes(`from '${imported}'`), `index imports ${imported}`)
  }
  assert.ok(index.includes("export const name = 'no996-workbench-knowledge-client'"))
  assert.ok(index.includes("export const inject = ['slots', 'layout']"))
  assert.ok(index.includes('export const apply = createApply({'))
})

test('all knowledge client TSX avoids native form controls and raw colors', () => {
  for (const file of walkTsx(clientDir)) {
    const source = readFileSync(file, 'utf8')
    const name = relative(clientDir, file)
    const native = source.match(/<(select|option|input|textarea|button)(?=[\s>/])/g)
    assert.equal(native, null, `${name} uses shared controls/Pressable (found ${native?.join(', ')})`)
    assert.equal(/createElement\(\s*['"](select|option|input|textarea|button)['"]/.test(source), false, `${name} builds no native controls`)
    assert.equal(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/.test(source), false, `${name} uses theme tokens only`)
  }
})

test('fresh bundle keeps shared reader, side panels and mode/settings hooks', async () => {
  const result = await build({
    entryPoints: [join(clientDir, 'index.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: 'es2022',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', '@deepseek-ai/dsh-client-ui-primitives', '@deepseek-ai/cordis'],
    jsx: 'automatic',
    logLevel: 'silent',
  })
  const decoded = result.outputFiles[0].text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  for (const marker of [
    'data-workbench-knowledge-panel', 'data-nkb-overview', 'data-nkb-tree', 'data-nkb-editor',
    'data-nkb-reader', 'data-nkb-summary', 'data-nkb-sidebar-reader',
    'data-nkb-project-detail', 'data-nkb-settings', 'data-nkb-settings-root',
    'data-nkb-search-input', 'data-nkb-toggle-new-folder',
    'data-nkb-action": "add-material', '@deepseek-ai/dsh-client-ui-primitives',
  ]) {
    const attrs = decoded.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
    assert.ok(decoded.includes(marker) || attrs.includes(marker), `fresh bundle carries ${marker}`)
  }
  assert.equal(decoded.includes('MarkdownText') && decoded.includes('MarkdownDelegateProvider'), true, 'fresh bundle keeps official Markdown reader')
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(decoded), false)
})

test('createApply registers the same additive slots and rightbar tab types with injected components', async () => {
  const stubPlugin = {
    name: 'knowledge-slot-stubs',
    setup(buildApi) {
      buildApi.onResolve({ filter: /shared\/workbench-ui\/client\/ui$/ }, () => ({ path: 'stub-ui', namespace: 'slot-stub' }))
      buildApi.onLoad({ filter: /.*/, namespace: 'slot-stub' }, () => ({
        contents: 'export function acquireSharedStyle() { return function release() {} }',
        loader: 'js',
      }))
    },
  }
  const result = await build({
    entryPoints: [join(clientDir, 'knowledge/plugin-slots.tsx')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'node',
    target: 'node20',
    loader: { '.css': 'text' },
    external: ['react', 'react/jsx-runtime'],
    plugins: [stubPlugin],
    jsx: 'automatic',
    logLevel: 'silent',
  })
  const require = createRequire(resolve(root, 'package.json'))
  const mod = { exports: {} }
  new Function('require', 'module', 'exports', result.outputFiles[0].text)(require, mod, mod.exports)

  const calls = []
  const tabs = []
  const slots = []
  const service = {
    mounted: { getSnapshot: () => null },
    openContent: (...args) => calls.push(['openContent', ...args]),
    openTabs: { getSnapshot: () => [] },
    closeIn: (...args) => calls.push(['closeIn', ...args]),
  }
  const registerSlot = (meta, component) => {
    slots.push({ meta, component })
    return () => {}
  }
  const scope = {
    effect(fn) { fn(); return () => {} },
    sidebarRight: service,
    sidebarRightTabs: { register(def) { tabs.push(def); return () => {} } },
    slots: { inject: (_name, fn) => fn(), register: registerSlot },
  }
  const ctx = {
    get() { return null },
    effect(fn) { fn(); return () => {} },
    inject(_deps, cb) { cb(scope) },
    slots: { inject: (_name, fn) => fn(), register: registerSlot },
    layout: { selectPanel() {} },
  }
  const components = {
    KnowledgePanel: function Panel() {}, KnowledgeGlyph: function Glyph() {}, KnowledgeSummary: function Summary() {},
    KnowledgePanelTab: function PanelTab() {}, KnowledgeComposerButton: function Composer() {},
    KnowledgeSourcesTail: function Sources() {}, ReaderTab: function Reader() {}, ReaderTabTitle: function Title() {},
  }
  mod.exports.createApply(components)(ctx)

  const slotIndex = (name) => slots.find((entry) => entry.meta.name === name)
  assert.equal(slotIndex('main').meta.key, 'no996.workbench-knowledge')
  assert.equal(typeof slotIndex('main').component, 'function', 'main slot renders the injected panel through its wrapper')
  assert.equal(slotIndex('sidebar.panellist').meta.id, 'no996.workbench-knowledge')
  assert.equal(slotIndex('sidebar.panellist').component, components.KnowledgeGlyph)
  assert.equal(slotIndex('conversation.session.panel.section').meta.id, 'no996.knowledge.summary')
  assert.equal(slotIndex('conversation.input.right').meta.id, 'no996.knowledge.toggle')
  assert.equal(slotIndex('conversation.chat.turnTail').meta.id, 'no996.knowledge.sources')
  assert.ok(tabs.some((tab) => tab.kind === 'no996-knowledge-reader' && tab.keepMounted === true), 'reader tab type registered')
  assert.ok(tabs.some((tab) => tab.kind === 'no996-knowledge-panel'), 'conversation panel tab type registered')
  assert.equal(slots.filter((entry) => entry.meta.name === 'sidebar.right.pane.tab').length, 2, 'reader + panel bodies registered')
  assert.ok(slots.some((entry) => entry.meta.name === 'sidebar.right.pane.tab.title' && entry.component === components.ReaderTabTitle), 'reader title registered')
})
