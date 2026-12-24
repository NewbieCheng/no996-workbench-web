/**
 * UI v3 design contract guards (记忆 / 知识库).
 *
 * Enforces the agreed v3 rules at source and built-artifact level:
 *  - shared PageShell/PageHeader is the only page header (64px, topbar)
 *  - no native select/option/input/textarea/button tags inside page TSX
 *  - no knowledge footer / version / data-root strip
 *  - no hardcoded colors in plugin CSS/TSX
 *  - shared Select is a custom combobox (no native select) with portal listbox
 *  - key data-* hooks stay present
 *  - plugins do not import official Button/Input/Modal/SegmentedControl directly
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/rework/ui-v3-design-contract.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const read = (rel) => readFile(join(root, rel), 'utf8')

const sharedUi = await read('shared/workbench-ui/client/ui.tsx')
const sharedCss = await read('shared/workbench-ui/client/tokens.css')

const memIndexFile = await read('plugins/workbench-memory/src/client/index.tsx')
const memOverview = await read('plugins/workbench-memory/src/client/overview.tsx')
const memCss = await read('plugins/workbench-memory/src/client/panel.css')
const memBuilt = await read('plugins/workbench-memory/lib/client.js')

const kbIndexFile = await read('plugins/workbench-knowledge/src/client/index.tsx')
const kbOverview = await read('plugins/workbench-knowledge/src/client/overview.tsx')
const kbCss = await read('plugins/workbench-knowledge/src/client/styles.css')
const kbBuilt = await read('plugins/workbench-knowledge/lib/client.js')

async function collectClientSources(dirRel) {
  const found = []
  async function walk(rel) {
    for (const entry of await readdir(join(root, rel), { withFileTypes: true })) {
      const child = join(rel, entry.name)
      if (entry.isDirectory()) await walk(child)
      else if (/\.(ts|tsx)$/.test(entry.name)) found.push(child)
    }
  }
  await walk(dirRel)
  return found.sort()
}
const memSourceFiles = await collectClientSources('plugins/workbench-memory/src/client')
const kbSourceFiles = await collectClientSources('plugins/workbench-knowledge/src/client')
const memIndex = (await Promise.all(memSourceFiles.map(read))).join('\n')
const kbIndex = (await Promise.all(kbSourceFiles.map(read))).join('\n')

const shellSources = {
  'memory/index.tsx': memIndexFile,
  'memory/overview.tsx': memOverview,
  'knowledge/index.tsx': kbIndexFile,
  'knowledge/overview.tsx': kbOverview,
}
const pageSources = {}
for (const rel of [...memSourceFiles, ...kbSourceFiles]) {
  if (!rel.endsWith('.tsx')) continue
  const name = rel.replace('plugins/workbench-memory/src/client/', 'memory/').replace('plugins/workbench-knowledge/src/client/', 'knowledge/')
  pageSources[name] = await read(rel)
}
const cssSources = {
  'memory/panel.css': memCss,
  'knowledge/styles.css': kbCss,
}
const allPageTsx = Object.values(pageSources).join('\n')
const allPageCss = Object.values(cssSources).join('\n')
const allSources = `${allPageTsx}\n${allPageCss}`

function decodeEscapes(text) {
  return text
    .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
}
const memAttr = decodeEscapes(memBuilt).replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')
const kbAttr = decodeEscapes(kbBuilt).replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')

function primitiveImports(source) {
  const blocks = [...source.matchAll(/import\s*\{([\s\S]*?)\}\s*from\s*['"]@deepseek-ai\/dsh-client-ui-primitives['"]/g)]
  return blocks.map((match) => match[1])
}

test('shared layer: PageShell/PageHeader/PageBody + custom Select exist and use no native select', () => {
  for (const name of ['PageShell', 'PageHeader', 'PageBody', 'Button', 'IconButton', 'Pressable', 'Select', 'SearchField', 'Input', 'TextArea', 'Segmented', 'MenuButton', 'Dialog', 'ConfirmDialog', 'SideSheet', 'StatsStrip', 'NavRow', 'Chip', 'Banner', 'EmptyState', 'Skeleton', 'SkeletonRows', 'InfoHelp']) {
    assert.ok(sharedUi.includes(`export function ${name}`) || sharedUi.includes(`export const ${name}`), `shared ui exports ${name}`)
  }
  assert.equal(/<select[\s>]/.test(sharedUi), false, 'shared ui has no native select')
  assert.equal(/<option[\s>]/.test(sharedUi), false, 'shared ui has no native option')
  assert.ok(sharedUi.includes('role="combobox"'), 'custom combobox trigger')
  assert.ok(sharedUi.includes('role="listbox"'), 'custom listbox menu')
  assert.ok(sharedUi.includes('role="option"'), 'custom option rows')
  assert.ok(sharedUi.includes('aria-expanded={open}'), 'combobox exposes aria-expanded')
  assert.ok(sharedUi.includes('data-wb-option={option.value}'), 'stable option hook for E2E')
  assert.ok(sharedUi.includes("key === 'ArrowDown'") && sharedUi.includes("key === 'Escape'"), 'select keyboard support')
  assert.ok(sharedUi.includes('createPortal'), 'popup portals render outside clipping containers')
  assert.ok(sharedUi.includes('IconChevronDownOutlineRegular'), 'single SVG chevron in trigger')
  assert.ok(sharedCss.includes('.wb-page {') && sharedCss.includes('.wb-topbar {') && sharedCss.includes('--wb-topbar-h: 64px'), 'shared page shell + 64px topbar tokens')
  assert.ok(sharedCss.includes('.wb-select__menu') && sharedCss.includes('.wb-btn--primary') && sharedCss.includes('.wb-stats'), 'shared v3 control CSS present')
  assert.equal(/\.wb-select\s+select\b/.test(sharedCss), false, 'no native select styling remains')
  assert.equal(/(^|\n)\s*(:root|body|html)\s*\{/.test(sharedCss), false, 'shared CSS never targets root elements')
  assert.ok(sharedCss.includes('--dsw-alias-brand-primary'), 'shared tokens follow DSH semantic brand tokens')
})

test('shared stylesheet is acquired once instead of re-injected by every plugin', () => {
  assert.ok(sharedUi.includes('export function acquireSharedStyle'), 'shared layer exports acquireSharedStyle')
  assert.ok(sharedUi.includes('data-workbench-ui-shared') && sharedUi.includes('data-refs'), 'shared stylesheet is reference-counted in the DOM')
  for (const [name, source] of [['memory', memIndex], ['knowledge', kbIndex]]) {
    assert.ok(source.includes('acquireSharedStyle'), `${name} acquires the shared stylesheet`)
    assert.equal(source.includes('SHARED_CSS'), false, `${name} must not re-inject its own copy of SHARED_CSS (would override the other plugin's CSS)`)
  }
})

test('pages use shared PageShell/PageHeader and no old header/footer markup', () => {
  for (const [name, source] of Object.entries(shellSources)) {
    assert.ok(source.includes('shared/workbench-ui/client/ui'), `${name} imports the shared UI layer`)
  }
  for (const [name, source] of [['memory', `${memIndex}\n${memOverview}`], ['knowledge', `${kbIndex}\n${kbOverview}`]]) {
    assert.ok(source.includes('PageShell') && source.includes('PageHeader'), `${name} renders shared PageShell/PageHeader`)
    assert.ok(source.includes('PageBody'), `${name} renders shared PageBody`)
    assert.ok(!source.includes('nkb-footer') && !source.includes('nwm-footer'), `${name} has no footer component`)
    assert.equal(/className=["'`][^"'`]*\b(?:nkb-header|wb-header|nwm-page-head)\b/.test(source), false, `${name} has no old custom header classes`)
  }
  for (const [name, source] of Object.entries(cssSources)) {
    assert.equal(/\bnkb-footer\b/.test(source), false, `${name} has no footer CSS`)
    assert.equal(/\.(nkb-header|wb-header|nwm-page-head)\b/.test(source), false, `${name} has no old header CSS`)
  }
  assert.equal(/插件 no996-workbench-knowledge v/.test(allSources), false, 'knowledge plugin version footer text removed')
  assert.equal(/停用或卸载插件不会删除知识库文件/.test(allSources), false, 'knowledge footer explanation removed')
  assert.ok(memBuilt.includes('wb-topbar') && kbBuilt.includes('wb-topbar'), 'both built clients ship the shared topbar')
})

test('page TSX contains no native form controls or raw buttons', () => {
  for (const [name, source] of Object.entries(pageSources)) {
    const native = source.match(/<(select|option|input|textarea|button)(?=[\s>/])/g)
    assert.equal(native, null, `${name} must use shared controls / Pressable instead of native: ${native?.join(', ')}`)
    assert.equal(/createElement\(\s*['"](select|option|input|textarea|button)['"]/.test(source), false, `${name} must not build native controls via createElement`)
  }
  assert.equal(/<select[\s>]/.test(allPageTsx), false, 'no native select in page TSX')
})

test('plugins do not import official Button/Input/Modal/SegmentedControl directly', () => {
  for (const [name, source] of Object.entries(pageSources)) {
    const imports = primitiveImports(source).join(',')
    for (const banned of ['Button', 'Input', 'Modal', 'SegmentedControl', 'SelectField']) {
      const pattern = new RegExp(`(^|[\\s,{])${banned}([\\s,}]|$)`)
      assert.equal(pattern.test(imports), false, `${name} should not import official ${banned}; use shared components`)
    }
  }
})

test('no hardcoded colors in plugin TSX/CSS', () => {
  for (const [name, source] of Object.entries({ ...pageSources, ...cssSources })) {
    const hex = source.match(/#[0-9a-fA-F]{3,8}\b/g)
    assert.equal(hex, null, `${name} contains hardcoded hex colors: ${hex?.join(', ')}`)
    const rgb = source.match(/\b(?:rgba?|hsla?)\(/g)
    assert.equal(rgb, null, `${name} contains hardcoded rgb/hsl colors: ${rgb?.join(', ')}`)
  }
})

test('key data hooks survive in source and built clients', () => {
  const memNeed = [
    'data-workbench-memory-panel', 'data-nwm-overview', 'data-nwm-stat', 'data-nwm-tab', 'data-nwm-field="search"',
    'data-nwm-action="new-memory"', 'data-nwm-action="setup-root"', 'data-nwm-action="save-document"',
    'data-nwm-action="accept"', 'data-nwm-action="reject"', 'data-nwm-action="save-auto-settings"',
    'data-nwm-action="lookup-binding"', 'data-workbench-memory-summary', 'data-workbench-memory-toggle',
    'data-nwm-field="category"', 'data-nwm-field="scope"', 'data-nwm-field="title"', 'data-nwm-field="body"',
    'data-nwm-secondary-back', '设置记忆位置', '未分类',
  ]
  const memCombined = `${memIndex}\n${memOverview}`
  for (const marker of memNeed) assert.ok(memCombined.includes(marker), `memory source keeps ${marker}`)
  for (const marker of ['data-workbench-memory-panel', 'data-nwm-overview', 'data-nwm-stat', 'data-nwm-tab', 'data-nwm-field', 'data-workbench-memory-summary', 'data-workbench-memory-toggle']) {
    assert.ok(memAttr.includes(marker), `memory built client keeps ${marker}`)
  }

  const kbNeed = [
    'data-workbench-knowledge-panel', 'data-nkb-overview', 'data-nkb-stat', 'data-nkb-tab', 'data-nkb-search-input',
    'data-nkb-tree', 'data-nkb-editor', 'data-nkb-reader', 'data-nkb-split', 'data-nkb-sidebar-reader',
    'data-nkb-reconfigure', 'data-nkb-sync', 'data-nkb-project-id',
    'data-nkb-skill', 'data-nkb-sidebar-summary', 'data-nkb-search-results', 'data-nkb-search-result',
    'data-nkb-category-bar', 'data-nkb-clear-category', 'data-nkb-category-empty', 'data-nkb-search-btn',
  ]
  const kbCombined = `${kbIndex}\n${kbOverview}`
  for (const marker of kbNeed) assert.ok(kbCombined.includes(marker), `knowledge source keeps ${marker}`)
  assert.ok(
    kbCombined.includes('data-nkb-action="add-material"') || kbCombined.includes("'data-nkb-action': 'add-material'"),
    'knowledge source keeps data-nkb-action="add-material" (JSX or menu item form)',
  )
  for (const marker of ['data-workbench-knowledge-panel', 'data-nkb-overview', 'data-nkb-tab', 'data-nkb-search-input', 'data-nkb-tree', 'data-nkb-reader', 'data-nkb-sidebar-reader', 'data-nkb-split']) {
    assert.ok(kbAttr.includes(marker), `knowledge built client keeps ${marker}`)
  }
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(memBuilt + kbBuilt), false, 'no iframe in built clients')
})

test('shared primitives stay external and Markdown/rightbar contract intact', () => {
  assert.ok(memBuilt.includes('@deepseek-ai/dsh-client-ui-primitives') && kbBuilt.includes('@deepseek-ai/dsh-client-ui-primitives'), 'official primitives stay external')
  assert.ok(kbIndex.includes('MarkdownText') && kbIndex.includes('MarkdownDelegateProvider'), 'knowledge keeps official MarkdownText')
  assert.ok(kbIndex.includes('sidebarRightTabs.register') && kbIndex.includes('openContent(READER_KIND'), 'rightbar split registration intact')
  assert.ok(kbIndex.includes('data-nkb-edit-toggle') && kbIndex.includes('data-nkb-sidebar-reader'), 'reader/editor hooks intact')
})
