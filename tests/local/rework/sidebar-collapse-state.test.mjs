/**
 * Sidebar collapse contract: read only the official layout persistence key,
 * restore collapsed state once via the official toggle on desktop, never
 * mutate narrow layouts, and keep Stage3/Panorama full-width responsive.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import {
  OFFICIAL_SIDEBAR_WIDTHS_STORAGE_KEY,
  SIDEBAR_NARROW_BREAKPOINT,
  parseOfficialLayoutWidths,
  readOfficialSidebarCollapsed,
  readOfficialSidebarWidth,
  shouldRestoreCollapsedSidebar,
} from '../../../plugins/workbench-sidebar/src/client/sidebar/collapse-state.ts'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')
const storageWith = (raw) => ({ getItem: (key) => (key === OFFICIAL_SIDEBAR_WIDTHS_STORAGE_KEY ? raw : null) })

test('official layout key is the only collapse source and parses collapsed width 0', () => {
  assert.equal(OFFICIAL_SIDEBAR_WIDTHS_STORAGE_KEY, 'dsh.layout.widths')
  assert.deepEqual(parseOfficialLayoutWidths('{"sidebar":0,"rightbar":null}'), { sidebar: 0, rightbar: null })
  assert.deepEqual(parseOfficialLayoutWidths('{"sidebar":320,"rightbar":480}'), { sidebar: 320, rightbar: 480 })
  assert.equal(readOfficialSidebarWidth(storageWith('{"sidebar":0,"rightbar":null}')), 0)
  assert.equal(readOfficialSidebarCollapsed(storageWith('{"sidebar":0,"rightbar":null}')), true)
  assert.equal(readOfficialSidebarCollapsed(storageWith('{"sidebar":280,"rightbar":null}')), false)
})

test('malformed or missing official storage never forces a collapse', () => {
  for (const raw of [null, '', 'not-json', '[]', '"x"', '{"sidebar":"0"}', '{"rightbar":null}', '{"sidebar":null}']) {
    assert.equal(readOfficialSidebarWidth(storageWith(raw)), null)
    assert.equal(readOfficialSidebarCollapsed(storageWith(raw)), false)
  }
  const throwing = { getItem: () => { throw new Error('denied') } }
  assert.equal(readOfficialSidebarWidth(throwing), null)
  assert.equal(readOfficialSidebarCollapsed(throwing), false)
})

test('restore decision replays the official toggle only for persisted desktop collapse', () => {
  assert.equal(SIDEBAR_NARROW_BREAKPOINT, 1024)
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: 0, viewportWidth: 1440, collapsed: false }), true)
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: 0, viewportWidth: 1024, collapsed: false }), true)
  // Already collapsed, expanded persisted, missing key, invalid key -> no replay.
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: 0, viewportWidth: 1440, collapsed: true }), false)
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: 280, viewportWidth: 1440, collapsed: false }), false)
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: null, viewportWidth: 1440, collapsed: false }), false)
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: Number.NaN, viewportWidth: 1440, collapsed: false }), false)
  // Narrow layouts (<1024) default collapsed via transient narrowExpanded.
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: 0, viewportWidth: 820, collapsed: false }), false)
  assert.equal(shouldRestoreCollapsedSidebar({ storedWidth: 0, viewportWidth: 820, collapsed: true }), false)
})

test('SidebarRoot restores through the injected official toggle before paint and exposes stable labels', () => {
  const root = read('plugins/workbench-sidebar/src/client/SidebarRoot.tsx')
  assert.ok(root.includes("from './sidebar/collapse-state.ts'"))
  assert.ok(root.includes('useIsomorphicLayoutEffect'))
  assert.ok(root.includes('restoredCollapseRef.current = true'))
  assert.ok(root.includes('toggleSidebarRef.current'))
  assert.ok(root.includes('readOfficialSidebarWidth()'))
  assert.ok(root.includes('window.addEventListener(\'resize\', tryRestore)'))
  assert.ok(root.includes('id="no996-l4-sidebar"'))
  const topbar = read('plugins/workbench-sidebar/src/client/sidebar/SidebarTopbar.tsx')
  assert.ok(topbar.includes("aria-label={wide ? '收起侧边栏' : '展开侧边栏'}"))
  assert.ok(topbar.includes("title={wide ? '收起侧边栏' : '展开侧边栏'}"))
  assert.ok(topbar.includes('aria-expanded={wide}'))
  assert.ok(topbar.includes('aria-controls="no996-l4-sidebar"'))
  const header = read('plugins/workbench-sidebar/src/client/sidebar/SidebarHeader.tsx')
  assert.ok(header.includes('aria-label="展开侧边栏"'))
  assert.ok(header.includes('title="展开侧边栏"'))
  assert.ok(header.includes('aria-expanded={false}'))
  assert.ok(header.includes('aria-controls="no996-l4-sidebar"'))
})

test('Stage3 home and panorama stay width-fluid so official sidebar grid changes resize the canvas', () => {
  const stage3Css = read('plugins/workbench-brand/src/client/stage3/stage3.css')
  const s3Rule = stage3Css.match(/\.no996-s3\s*\{[^}]*\}/)?.[0] ?? ''
  assert.match(s3Rule, /width:\s*100%;/)
  assert.match(s3Rule, /height:\s*100%;/)
  assert.match(s3Rule, /min-height:\s*0;/)
  const s3Main = stage3Css.match(/\.no996-s3__main\s*\{[^}]*\}/)?.[0] ?? ''
  assert.match(s3Main, /position:\s*absolute;/)
  assert.match(s3Main, /inset:\s*0;/)
  const brandCss = read('plugins/workbench-brand/src/client/brand.css')
  const wbRule = brandCss.match(/\.no996-wb\s*\{[^}]*\}/)?.[0] ?? ''
  assert.match(wbRule, /width:\s*100%;/)
  assert.match(wbRule, /height:\s*100%;/)
  assert.match(wbRule, /min-width:\s*0;/)
  const views = read('plugins/workbench-brand/src/client/views.tsx')
  assert.ok(views.includes("container: 'no996-stage / inline-size'"))
  assert.ok(views.includes("width: '100%'"))
  const panoCss = read('plugins/workbench-brand/src/client/stage3/panorama/panorama.css')
  const panoRule = panoCss.match(/\.no996-pano\s*\{[^}]*\}/)?.[0] ?? ''
  assert.match(panoRule, /width:\s*100%;/)
  assert.match(panoRule, /container-type:\s*inline-size;/)
  assert.match(panoRule, /container-name:\s*pano-root;/)
  const pano = read('plugins/workbench-brand/src/client/stage3/panorama/PanoramaCanvas.tsx')
  assert.ok(pano.includes('new ResizeObserver(() => measureEdges())'))
  assert.ok(pano.includes('ro.observe(el)'))
})
