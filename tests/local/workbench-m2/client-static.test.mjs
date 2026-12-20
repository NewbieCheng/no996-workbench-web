/**
 * M2 QA · static checks on the built no996-workbench-memory Client artifact
 * and its source: the input-area toggle is registered at the public
 * `conversation.input.right` slot (id no996.memory.toggle), the native session
 * right rail section and main panel/traces hooks are present, user-facing
 * copy uses 「记忆」 and the new M2 states, and stale "not connected" wording
 * has been removed. The live browser mounting is covered separately by
 * browser-e2e.mjs (not claimed here).
 *
 * Run: node_modules/node/bin/node.exe --experimental-strip-types --test tests/local/workbench-m2/client-static.test.mjs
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
const clientSrc = await readFile(join(pluginDir, 'src', 'client', 'index.tsx'), 'utf8')
const css = await readFile(join(pluginDir, 'src', 'client', 'panel.css'), 'utf8')

/** esbuild emits non-ASCII as \uXXXX / \u{XXXXX}; decode a copy for text checks. */
const decoded = client
  .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
  .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

const count = (text, regex) => (text.match(regex) ?? []).length

test('manifest: official web bundle with client entry and shared-module externals', () => {
  assert.equal(pkg.name, 'no996-workbench-memory')
  assert.equal(pkg.type, 'module')
  assert.equal(pkg.main, './lib/host.js')
  assert.equal(pkg.exports['./client'], './lib/client.js')
  assert.equal(pkg.dsh?.manifestVersion, 1)
  assert.equal(pkg.dsh?.client?.platform, 'web')
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-conversation'))
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-layout'))
  assert.ok(pkg.dsh?.client?.inject?.includes('@deepseek-ai/dsh-client-ui-session-panel'), 'session panel activity service injected')
  assert.ok(pkg.files.includes('lib/client.js') && pkg.files.includes('lib/host.js'))
})

test('built lib/client.js: official ModuleLoader wrapper with M2 input toggle + right rail + main panel hooks', () => {
  assert.ok(client.startsWith('window.__ModuleLoader__.load('), 'official __ModuleLoader__ wrapper')
  assert.match(client, /id:\s*"no996-workbench-memory"/)
  assert.ok(client.trimEnd().endsWith('});') || client.includes('return module.exports; } });'))

  for (const marker of [
    'conversation.input.right',
    'no996.memory.toggle',
    'data-workbench-memory-toggle',
    'data-nwm-action',
    'toggle-pause',
    'data-nwm-auto-state',
    'data-nwm-side-action',
    'restore-source',
    'conversation.session.panel.activity.item.content',
    'conversation.session.panel.activity.item.actions',
    'sessionPanelActivities',
    'no996.memory.summary',
    'data-workbench-memory-summary',
    'data-workbench-memory-panel',
    'data-workbench-memory-auto',
    'data-workbench-memory-auto-settings',
    'data-nwm-side-control',
  ]) {
    assert.ok(decoded.includes(marker), `built client carries ${marker}`)
  }
  for (const copy of [
    '记忆已开启 · 点击暂停',
    '记忆已暂停 · 点击恢复',
    '记忆已开启 · 自动召回关闭',
    '记忆未连接，请先配置数据根',
    '记忆未连接 · 状态未知',
    '已暂停（本次不用）',
    '暂停本次',
    '恢复本轮',
    '原生每轮注入',
    '召回结果',
    '规则短摘记',
    '知识源待复核',
    '自动记忆设置已保存。',
    '召回 traces · 只读审计',
  ]) {
    assert.ok(decoded.includes(copy), `built client carries copy ${copy}`)
  }
  assert.equal(decoded.includes('我的记忆'), false, 'legacy name 我的记忆 removed')
  assert.equal(decoded.includes('自动召回未接入'), false, 'stale not-connected notice removed')
  assert.equal(decoded.includes('召回执行器未挂载'), false, 'stale legacy heartbeat wording removed')
  assert.equal(/<iframe|createElement\(["']iframe["']\)/.test(client), false, 'no iframe surrogate')
})

test('source: composer toggle is registered inside conversation.input.right via ctx.effect + slots.inject', () => {
  assert.equal(count(clientSrc, /name:\s*'conversation\.input\.right'/g), 1, 'exactly one input.right registration')
  assert.equal(count(clientSrc, /id:\s*'no996\.memory\.toggle'/g), 1, 'toggle id constant used once')
  assert.match(
    clientSrc,
    /ctx\.effect\(\s*\(\)\s*=>\s*ctx\.slots\.inject\('conversation\.input\.right',\s*\(\)\s*=>\s*ctx\.slots\.register\(\s*\{\s*name:\s*'conversation\.input\.right',\s*id:\s*'no996\.memory\.toggle',\s*order:\s*80,\s*\}/,
    'input.right slot registration shape',
  )
  assert.ok(clientSrc.includes("data-workbench-memory-toggle"), 'toggle test hook present in source')
  assert.ok(clientSrc.includes('aria-pressed={paused}'), 'toggle exposes aria-pressed from paused state')
  assert.ok(clientSrc.includes("api('/auto/pause', { method: 'POST', body: { sessionId: sessionKey, paused: nextPaused } })"), 'toggle writes through official /auto/pause route')
  assert.ok(clientSrc.includes("publishAutoSignal({ sessionId: sessionKey, paused: serverPaused })"), 'toggle publishes shared auto signal')
  assert.ok(clientSrc.includes('function MemoryBrainGlyph') && clientSrc.includes('<MemoryBrainGlyph />'), 'composer toggle renders an inline brain SVG')
  assert.ok(clientSrc.includes('data-nwm-connection') && clientSrc.includes('记忆已开启') && clientSrc.includes('记忆未连接'), 'composer toggle exposes connection state and concise tooltip copy')
  assert.ok(clientSrc.includes('IconPauseOutlineRegular') && clientSrc.includes('IconPlayOutlineRegular') && clientSrc.includes('Tooltip,'), 'composer imports the native DSH Tooltip + icon primitives')
  assert.ok(clientSrc.includes('<Tooltip label={tooltipLabel} side="top" delayMs={250} portal maxWidth={240}>'), 'composer tooltip uses native DSH Tooltip')
  assert.ok(clientSrc.includes('记忆未连接，请先配置数据根'), 'unconfigured tooltip present')
  assert.ok(clientSrc.includes('记忆未开启 ·') === false && clientSrc.includes('记忆已连接 · 本轮') === false, 'long legacy tooltip copy removed')
  assert.equal(clientSrc.includes('记忆：开启'), false, 'composer toggle no longer renders visible state text')

  // The right rail uses native session-panel activities (记忆 / 召回 / 运行)
  // instead of a custom section, with the expanded drawer rendered via the
  // official activity content slot.
  assert.equal(count(clientSrc, /name:\s*'conversation\.session\.panel\.section'/g), 0, 'old custom summary section removed')
  assert.equal(count(clientSrc, /name:\s*'conversation\.session\.panel\.activity\.item\.content'/g), 1, 'native activity content slot registration')
  assert.equal(count(clientSrc, /name:\s*'conversation\.session\.panel\.activity\.item\.actions'/g), 1, 'native activity actions slot registration')
  assert.ok(clientSrc.includes("ctx.inject(['sessionPanelActivities']"), 'native sessionPanelActivities service injected')
  for (const activity of [
    "{ id: 'no996.memory.summary', order: 140, title: '记忆' }",
    "{ id: 'memory-recall', order: 150, title: '召回' }",
    "{ id: 'memory-run', order: 160, title: '运行' }",
  ]) {
    assert.ok(clientSrc.includes(activity), `native activity registered: ${activity}`)
  }
  assert.ok(clientSrc.includes("observe: (sessionId: string) => memoryActivityObservable(activity.id, sessionId, openMain)"), 'activity observer wired to shared session store')
  // Main panel + single sidebar entry keep the shared key.
  assert.equal(count(clientSrc, /name:\s*'sidebar\.panellist'/g), 1)
  assert.equal(count(clientSrc, /name:\s*'main'/g), 1)
  assert.ok(clientSrc.includes("label: () => '记忆'"))
  assert.ok(clientSrc.includes("style.setAttribute('data-plugin', 'no996-workbench-memory')"))
  assert.ok(clientSrc.includes('style.remove()'))
  // Never replace/hijack other native regions.
  for (const forbidden of ["name: 'conversation.chat.aside'", "name: 'sidebar.workspaces'", "name: 'sidebar.session.action'", "name: 'sidebar.workspaces.session.row.action'"]) {
    assert.equal(clientSrc.includes(forbidden), false, `client must not register ${forbidden}`)
  }
  // Main panel native auto section and settings hooks exist in source.
  for (const hook of ['data-workbench-memory-auto', 'data-workbench-memory-auto-settings', 'data-nwm-auto-setting', 'data-nwm-turn-aggregate', 'data-nwm-review-source', 'data-nwm-action="restore-source"']) {
    assert.ok(clientSrc.includes(hook), `source carries ${hook}`)
  }
})

test('scoped stylesheet: plugin-scoped selectors for the input toggle and new auto panel', () => {
  for (const selector of ['.nwm-input', '.nwm-input__toggle', '.nwm-side__', '.nwm-auto-turn', '.nwm-auto-form', '.nwm-auto-chain']) {
    assert.ok(css.includes(selector), `panel.css styles ${selector}`)
  }
  assert.equal(/(^|\n)\s*body\s*\{/.test(css), false, 'panel.css does not restyle the global body')
  assert.equal(/(^|\n)\s*:root\s*\{/.test(css), false, 'panel.css does not override root tokens')
})
