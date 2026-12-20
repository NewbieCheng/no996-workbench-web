/**
 * Static checks on the built no996-workbench-memory artifacts: unified naming
 * "记忆" (never "我的记忆"), native sidebar + main panel + Session panel section
 * registration ids, and the Host build carrying /config. Runs against lib/*.js
 * exactly as bundled for DSH; no browser needed here (browser E2E is separate).
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-memory-native/client-static.test.mjs
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const pluginDir = resolve(here, '..', '..', '..', 'plugins', 'workbench-memory')
const pkg = JSON.parse(await readFile(join(pluginDir, 'package.json'), 'utf8'))
const client = await readFile(join(pluginDir, 'lib', 'client.js'), 'utf8')
const host = await readFile(join(pluginDir, 'lib', 'host.js'), 'utf8')
const clientSrc = await readFile(join(pluginDir, 'src', 'client', 'index.tsx'), 'utf8')

const countMatches = (text, regex) => (text.match(regex) ?? []).length
/** esbuild emits non-ASCII as \uXXXX / \u{XXXXX} escapes; decode a copy for text assertions. */
const decodeEscapes = (text) => text
  .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
const clientText = decodeEscapes(client)
const hostText = decodeEscapes(host)
/** esbuild prints JSX data props as "data-x": "y"; normalize for hook assertions. */
const clientAttr = clientText.replace(/"(data-[a-z0-9-]+)":\s*/g, '$1=')

test('manifest: official bundle + client entry for no996-workbench-memory', () => {
  assert.equal(pkg.name, 'no996-workbench-memory')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, './lib/host.js')
  assert.equal(pkg.exports['.'], './lib/host.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh?.manifestVersion, 1)
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-conversation'))
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-session-panel'), 'session panel activity service injected')
  assert.ok(pkg.files.includes('lib/host.js') && pkg.files.includes('lib/client.js'))
})

test('built lib/client.js: ModuleLoader wrapper, unified 记忆 naming, native slot ids only', () => {
  assert.ok(client.startsWith('window.__ModuleLoader__.load('), 'official __ModuleLoader__ wrapper')
  assert.match(client, /id:\s*"no996-workbench-memory"/)
  assert.ok(client.trimEnd().endsWith('});') || client.includes('return module.exports; } });'))

  // Names: "记忆" everywhere, never the old "我的记忆" (decoded: the bundler escapes non-ASCII).
  assert.equal(clientText.includes('我的记忆'), false, 'built client must not contain the legacy name 我的记忆')
  assert.equal(clientSrc.includes('我的记忆'), false, 'client source must not contain the legacy name 我的记忆')
  assert.ok(clientText.includes('记忆'), 'unified name 记忆 present')
  assert.match(clientText, /label:\s*\(\)\s*=>\s*"记忆"/, 'sidebar label is literally 记忆')
  assert.equal(countMatches(clientText, /label:\s*\(\)\s*=>\s*"记忆"/g), 1, 'sidebar entry label is 记忆')
  assert.ok(clientText.includes('title: "记忆"') && clientText.includes('title: "召回"') && clientText.includes('title: "运行"'), 'native activity titles are 记忆 / 召回 / 运行')

  // Registrations used by the official slots.
  assert.ok(client.includes('sidebar.panellist'), 'sidebar.panellist registered')
  assert.ok(client.includes('sessionPanelActivities'), 'native sessionPanelActivities service used')
  assert.ok(client.includes('conversation.session.panel.activity.item.content'), 'native activity content slot registered')
  assert.ok(client.includes('conversation.session.panel.activity.item.actions'), 'native activity actions slot registered')
  assert.ok(countMatches(client, /id:\s*["']no996\.memory\.summary["']/g) >= 1, 'summary section id no996.memory.summary')
  // The bundle keeps the panel key in a constant (PANEL_KEY = "no996.workbench-memory") referenced by main key + sidebar id.
  assert.ok(clientText.includes('no996.workbench-memory'), 'panel key no996.workbench-memory present')
  assert.match(clientText, /name:\s*"main",\s*key:\s*(?:"no996\.workbench-memory"|PANEL_KEY)/, 'main panel keyed by no996.workbench-memory')
  assert.match(clientText, /name:\s*"sidebar\.panellist",\s*id:\s*(?:"no996\.workbench-memory"|PANEL_KEY)[\s\S]{0,120}?order:\s*40/, 'sidebar entry keeps id + order 40')
  assert.ok(clientText.includes('no996.memory.summary') && clientText.includes('memory-recall') && clientText.includes('memory-run'), 'three native session activities registered')
  assert.ok(clientText.includes('showOnIsland: false'), 'session panel activities stay out of the session island')
  assert.match(clientText, /var PANEL_KEY = "no996\.workbench-memory";/, 'PANEL_KEY constant defined')

  // M2 composer entry: additive session-scoped toggle only, never replaces native regions.
  assert.match(
    clientText,
    /name:\s*"conversation\.input\.right",\s*id:\s*"no996\.memory\.toggle"[\s\S]{0,80}?order:\s*80/,
    'composer toggle registered as no996.memory.toggle at order 80',
  )
  // Must not replace/hijack other native regions.
  for (const forbidden of ['conversation.chat.aside', 'sidebar.workspaces', 'sidebar.session.action']) {
    assert.equal(client.includes(`'${forbidden}'`), false, `client must not register ${forbidden}`)
    assert.equal(client.includes(`"${forbidden}"`), false, `client must not register ${forbidden}`)
  }
  // M2: native per-turn recall is connected; stale "not connected" copy must be gone.
  assert.equal(clientText.includes('自动召回未接入'), false, 'stale not-connected notice removed')
  assert.equal(clientText.includes('尚未接入本插件'), false, 'stale native-injection disclaimer removed')
  assert.equal(clientText.includes('自动召回尚未接入'), false, 'stale pause-disabled disclaimer removed')
  assert.equal(clientText.includes('当前官方 Host 未接入每轮注入'), false, 'stale traces disclaimer removed')
  // Native auto API surface used by the client.
  assert.ok(clientText.includes('/auto/overview'), 'overview GET used')
  assert.ok(clientText.includes('/auto/pause'), 'pause POST used')
  assert.ok(clientText.includes('/auto/aggregate'), 'aggregate POST used')
  assert.ok(clientText.includes('/auto/settings'), 'settings POST used')
  assert.ok(clientText.includes('/auto/restore'), 'knowledge source restore POST used')
  assert.equal(clientText.includes('召回执行器未挂载'), false, 'legacy heartbeat "unmounted" status removed from M2 panel')
  assert.equal(clientText.includes('召回执行器在线'), false, 'legacy heartbeat online status removed from M2 panel')
  assert.equal(clientText.includes('UUID 格式'), false, 'official session-* ids are bindable; no UUID-only wording')
  assert.ok(clientText.includes('本轮原生自动记忆'), 'native traces section present')
  assert.ok(clientText.includes('自动记忆设置'), 'auto settings card present')
  assert.ok(clientText.includes('本轮原生自动记忆') && clientText.includes('检索命中') && clientText.includes('已实际携带') && clientText.includes('回答引用'), 'real per-stage labels present')
  assert.ok(clientText.includes('auto_aggregate_off'), 'aggregate default-off reason mapped')
  assert.ok(clientText.includes('成功回执缺少真实附件引用'), 'missing attachment is not treated as delivered')
  assert.ok(clientText.includes('按真实') || clientText.includes('分别计数'), 'assembled/carried distinction explained')
  // data-* hooks for M2 UI and tests.
  for (const hook of [
    'data-workbench-memory-toggle',
    'data-nwm-action="toggle-pause"',
    'data-nwm-side="native-chain"',
    'data-nwm-side="auto-turn"',
    'data-nwm-side="notes"',
    'data-nwm-side="receipts"',
    'data-nwm-side="aggregate"',
    'data-nwm-side="sources-review"',
    'data-nwm-side-action="pause"',
    'data-nwm-side-control="aggregate"',
    'data-nwm-action="restore-source"',
    'data-nwm-panel-native-status',
    'data-workbench-memory-auto',
    'data-workbench-memory-auto-settings',
    'data-nwm-action="save-auto-settings"',
    'data-nwm-auto-setting="autoRecall"',
    'data-nwm-auto-setting="shortNotes"',
    'data-nwm-auto-setting="autoAggregate"',
    'data-nwm-auto-setting="retentionDays"',
  ]) {
    assert.ok(clientAttr.includes(hook), `M2 hook present: ${hook}`)
  }
  assert.ok(clientAttr.includes('data-nwm-stage=step.key') && clientAttr.includes('data-nwm-count=step.key'), 'per-stage count attributes emitted from retrieved/assembled/carried/referenced steps')
  assert.ok(clientSrc.includes("data-nwm-stage={step.key}") && clientSrc.includes("data-nwm-count={step.key}"), 'stage hooks in source')
  assert.ok(client.includes('data-workbench-memory-panel'), 'main panel test hook present')
  assert.ok(client.includes('data-workbench-memory-summary'), 'session summary hook present')
  // No iframes or sample data masquerading as real memories.
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(client), false, 'no iframe surrogate')
})

test('built lib/host.js: carries the config route and root lock codes', () => {
  assert.ok(hostText.includes('/api/workbench-memory'), 'API prefix present')
  assert.ok(hostText.includes('/config'), 'config route present')
  assert.ok(hostText.includes('ROOT_LOCKED'), 'root lock error code present')
  assert.ok(hostText.includes('SETTINGS_STORE_UNAVAILABLE'), 'missing settings store code present')
  assert.ok(hostText.includes('no996-workbench-memory.json'), 'persisted settings file name present')
  assert.ok(hostText.includes('NO996_MEMORY_SETTINGS_DIR'), 'explicit settings dir env present')
  assert.equal(hostText.includes('我的记忆'), false, 'host never emits legacy name')
})

test('source: client registers one main panel, one sidebar entry, native session activities and one composer toggle via ctx.effect', () => {
  assert.equal(countMatches(clientSrc, /slots\.register\(\s*\{\s*name:\s*'main'/g), 1, 'one main registration')
  assert.equal(countMatches(clientSrc, /name:\s*'sidebar\.panellist'/g), 1, 'one sidebar registration')
  assert.equal(countMatches(clientSrc, /name:\s*'conversation\.session\.panel\.section'/g), 0, 'old custom session panel section removed')
  assert.equal(countMatches(clientSrc, /name:\s*'conversation\.session\.panel\.activity\.item\.content'/g), 1, 'activity content slot injected once')
  assert.equal(countMatches(clientSrc, /name:\s*'conversation\.session\.panel\.activity\.item\.actions'/g), 1, 'activity actions slot injected once')
  assert.ok(clientSrc.includes("ctx.inject(['sessionPanelActivities']"), 'native sessionPanelActivities service injected')
  for (const activity of [
    "{ id: 'no996.memory.summary', order: 140, title: '记忆' }",
    "{ id: 'memory-recall', order: 150, title: '召回' }",
    "{ id: 'memory-run', order: 160, title: '运行' }",
  ]) {
    assert.ok(clientSrc.includes(activity), `activity registration present: ${activity}`)
  }
  assert.equal(countMatches(clientSrc, /name:\s*'conversation\.input\.right'/g), 1, 'one composer toggle registration')
  assert.ok(clientSrc.includes("id: 'no996.memory.toggle'"), 'composer toggle id')
  assert.match(clientSrc, /id:\s*'no996\.memory\.toggle',\s*order:\s*80/, 'composer toggle order 80')
  assert.equal(countMatches(clientSrc, /slots\.inject\('conversation\.input\.right'/g), 1, 'composer injection declared once')
  assert.ok(clientSrc.includes('/^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/'), 'bindable session IDs mirror backend MEMORY_CONVERSATION_ID')
  assert.ok(clientSrc.includes("data-nwm-action=\"restore-source\""), 'explicit source restore button present')
  assert.ok(clientSrc.includes("api('/auto/restore'"), 'restore calls /auto/restore')
  assert.ok(clientSrc.includes("label: () => '记忆'"), 'label is 记忆')
  // Style is scoped to the plugin and removed on unload.
  assert.ok(clientSrc.includes("style.setAttribute('data-plugin', 'no996-workbench-memory')"))
  assert.ok(clientSrc.includes('style.remove()'))
  // Auto polling/listeners are visibility-aware and cleaned up on unmount.
  assert.ok(clientSrc.includes("document.visibilityState === 'hidden'") && clientSrc.includes("ticks % 5 !== 0"), 'hidden polling downshift')
  assert.ok(clientSrc.includes('clearInterval(entry.timer)') && clientSrc.includes('clearInterval(timer)'), 'store/toggle timers cleared')
  assert.ok(clientSrc.includes('disposeMemorySessionEntries'), 'shared session store disposed on unload')
  assert.ok(clientSrc.includes('offSignal()'), 'module-level signal subscription disposed')
})
