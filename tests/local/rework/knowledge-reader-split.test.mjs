/**
 * Static contract checks for the UI v2 knowledge reader:
 * - official MarkdownText + image rewriting (no hand-written parser)
 * - read-only raw image route in the Host bundle
 * - native DSH right-sidebar tab type + slots + cleanup
 * - shared workbench UI layer present in both built clients
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/rework/knowledge-reader-split.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const kb = join(root, 'plugins', 'workbench-knowledge')
const mem = join(root, 'plugins', 'workbench-memory')
const read = (path) => readFile(path, 'utf8')

async function collectClientSources(dir) {
  const files = []
  async function walk(current) {
    for (const entry of await readdir(current, { withFileTypes: true })) {
      const child = join(current, entry.name)
      if (entry.isDirectory()) await walk(child)
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(child)
    }
  }
  await walk(dir)
  return files.sort()
}
const kbSources = await collectClientSources(join(kb, 'src', 'client'))
const kbSrc = (await Promise.all(kbSources.map(read))).join('\n')
const kbBuilt = await read(join(kb, 'lib', 'client.js'))
const kbHostSrc = await read(join(kb, 'src', 'host.js'))
const kbHostBuilt = await read(join(kb, 'lib', 'host.js'))
const kbPkg = JSON.parse(await read(join(kb, 'package.json')))
const memBuilt = await read(join(mem, 'lib', 'client.js'))
const memSrc = await read(join(mem, 'src', 'client', 'index.tsx'))
const sharedCss = await read(join(root, 'shared', 'workbench-ui', 'client', 'tokens.css'))

test('knowledge reader uses the official MarkdownText renderer and rewrites relative images to the raw route', () => {
  assert.ok(kbSrc.includes('MarkdownText') && kbSrc.includes('MarkdownDelegateProvider'), 'official Markdown primitives imported')
  assert.ok(kbSrc.includes('pathImages'), 'pathImages resolver wired')
  assert.ok(kbSrc.includes('fileImages'), 'official image lightbox delegate wired')
  assert.ok(kbSrc.includes("/api/workbench-knowledge/raw?rel="), 'relative images map to the Host raw route')
  assert.ok(kbSrc.includes('data-nkb-reader'), 'reader root hook present')
  assert.equal(/<iframe|createElement\(['"]iframe['"]\)/.test(kbBuilt), false, 'no iframe surrogate')
  assert.ok(kbBuilt.includes('@deepseek-ai/dsh-client-ui-primitives'), 'official primitives stayed external in the built client')
})

test('knowledge host exposes a guarded read-only raw image route', () => {
  assert.ok(kbHostSrc.includes("case 'GET raw'"), 'raw route in source')
  assert.ok(kbHostBuilt.includes('ASSET_NOT_FOUND') && kbHostBuilt.includes('OVERSIZED_ASSET'), 'raw route error codes in built host')
  assert.ok(kbHostSrc.includes('IMAGE_MIME') && kbHostSrc.includes('looksLikeImage'), 'mime + magic-byte validation present')
  assert.ok(kbHostSrc.includes('x-content-type-options') && kbHostSrc.includes("cache-control': 'private"), 'safe response headers present')
  assert.ok(kbHostSrc.includes('MAX_IMAGE_BYTES'), 'size cap present')
})

test('knowledge splits reading into the native DSH right sidebar', () => {
  assert.ok(kbPkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar-right'), 'manifest injects the official right-sidebar package')
  assert.ok(kbSrc.includes('ctx.inject([\'sidebarRight\', \'sidebarRightTabs\']'), 'optional service injection')
  assert.ok(kbSrc.includes('sidebarRightTabs.register'), 'tab type registered')
  assert.ok(kbSrc.includes("name: 'sidebar.right.pane.tab'") && kbSrc.includes("name: 'sidebar.right.pane.tab.title'"), 'body and title seats registered')
  assert.ok(kbSrc.includes("kind: READER_KIND") && kbSrc.includes('keepMounted: true'), 'reader tab kind + keepMounted')
  assert.ok(kbSrc.includes('openContent(READER_KIND'), 'reader opens through the native right-sidebar controller')
  assert.ok(kbSrc.includes('closeIn?.(') && kbSrc.includes("tab.kind !== READER_KIND"), 'teardown closes only this plugin kind')
  assert.ok(kbSrc.includes('data-nkb-split'), 'split button hook present')
  assert.ok(kbSrc.includes('NO_SESSION_SPLIT_MESSAGE'), 'no-session fallback message present')
  assert.ok(kbBuilt.includes('no996-knowledge-reader') && kbBuilt.includes('no996.workbench-knowledge/reader'), 'reader ids survive the build')
})

test('memory and knowledge share the thin workbench UI layer and reuse official controls', () => {
  assert.ok(memSrc.includes("shared/workbench-ui/client/ui"), 'memory imports the shared layout layer')
  assert.ok(memSrc.includes("shared/workbench-ui/client/api"), 'memory imports the shared API/error layer')
  assert.ok(memBuilt.includes('--wb-radius') || memBuilt.includes('wb-header'), 'shared CSS bundled into memory client')
  assert.ok(kbBuilt.includes('--wb-radius') || kbBuilt.includes('wb-header'), 'shared CSS bundled into knowledge client')
  assert.ok(memSrc.includes("from '@deepseek-ai/dsh-client-ui-primitives'"), 'memory reuses official primitives')
  assert.ok(sharedCss.includes('--dsw-alias-brand-primary'), 'shared tokens follow DSH semantic brand tokens')
})
