/**
 * Knowledge UI mode contract (user mode default / developer mode opt-in).
 *
 * Covers the pure mode helpers (five shared tabs, plain vs technical header
 * status, home visibility, settings facts) and source + built-client guards
 * for the mode preference, settings page, gear hook and compact home cards.
 * The mode is a UI preference only; permission/data behavior is unchanged.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  KNOWLEDGE_TAB_DEFS,
  knowledgeConnectionState,
  knowledgeDefaultTab,
  knowledgeHeaderStatus,
  knowledgeHomeView,
  knowledgePermissionState,
  knowledgeRootSourceLabel,
} from '../../../plugins/workbench-knowledge/src/client/ui-mode-model.ts'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..', '..', '..')
const pluginDir = join(root, 'plugins', 'workbench-knowledge')
const read = (path) => readFile(join(pluginDir, path), 'utf8')

async function knowledgeClientSources() {
  const files = []
  async function walk(rel) {
    for (const entry of await readdir(join(pluginDir, rel), { withFileTypes: true })) {
      const child = `${rel}/${entry.name}`
      if (entry.isDirectory()) await walk(child)
      else if (/\.(ts|tsx)$/.test(entry.name)) files.push(child)
    }
  }
  await walk('src/client')
  return files.sort()
}

const decodeEscapes = (text) => text
  .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))

test('mode helpers: both modes keep the same five knowledge tabs and labels', () => {
  assert.deepEqual(KNOWLEDGE_TAB_DEFS.map((tab) => tab.id), ['home', 'library', 'projects', 'skills', 'recent'])
  assert.deepEqual(KNOWLEDGE_TAB_DEFS.map((tab) => tab.label), ['总控台', '资料库', '业务项目', '技能库', '最近更新'])
  assert.equal(knowledgeDefaultTab('user'), 'projects', 'user ordinary first entry lands on the project hall')
  assert.equal(knowledgeDefaultTab('developer'), 'home', 'developer ordinary first entry lands on the overview')
  assert.equal(knowledgeHeaderStatus({ watcher: 'fs.watch', readOnly: true }, 'user').label, '只读')
  assert.equal(knowledgeHeaderStatus({ watcher: 'fs.watch', lockConflict: { pid: 7 } }, 'user').label, '只读')
})

test('mode helpers: user header uses plain sync state, developer keeps technical wording', () => {
  const fsMeta = { watcher: 'fs.watch' }
  const userFs = knowledgeHeaderStatus(fsMeta, 'user')
  assert.equal(userFs.label, '已同步')
  assert.equal(userFs.tone, 'ok')
  assert.equal(userFs.watcher, 'fs.watch')
  assert.equal(/自动同步|文件监听|轮询/.test(userFs.label), false)

  const devFs = knowledgeHeaderStatus(fsMeta, 'developer')
  assert.equal(devFs.label, '自动同步 · 文件监听')
  assert.equal(devFs.tone, 'ok')

  assert.equal(knowledgeHeaderStatus({ watcher: 'poll' }, 'user').label, '已同步')
  assert.equal(knowledgeHeaderStatus({ watcher: 'poll' }, 'user').tone, 'ok')
  assert.equal(knowledgeHeaderStatus({ watcher: 'poll' }, 'developer').label, '自动同步 · 轮询')
  assert.equal(knowledgeHeaderStatus({ watcher: 'off' }, 'user').label, '同步已暂停')
  assert.equal(knowledgeHeaderStatus({ watcher: 'off' }, 'user').tone, 'warn')
  assert.equal(knowledgeHeaderStatus({ watcher: 'off' }, 'developer').label, '自动同步已停止')
  assert.equal(knowledgeHeaderStatus({}, 'user').watcher, 'off')

  const offline = { watcher: 'fs.watch', missingRoot: true }
  assert.equal(knowledgeHeaderStatus(offline, 'user').label, '暂时离线')
  assert.equal(knowledgeHeaderStatus(offline, 'user').tone, 'warn')
  assert.equal(knowledgeHeaderStatus(offline, 'developer').label, '根目录离线')
  assert.equal(knowledgeHeaderStatus(offline, 'developer').tone, 'warn')
})

test('mode helpers: home visibility and settings facts stay truthful per mode', () => {
  assert.deepEqual(knowledgeHomeView('user'), { showGuideNote: false, showBoards: false, compactProjects: true })
  assert.deepEqual(knowledgeHomeView('developer'), { showGuideNote: true, showBoards: true, compactProjects: false })

  assert.deepEqual(knowledgeConnectionState({ configured: true, root: 'D:/库' }), { label: '已连接', tone: 'ok', rootText: 'D:/库' })
  assert.deepEqual(knowledgeConnectionState({ configured: true, root: 'D:/库', missingRoot: true }), { label: '暂时离线', tone: 'warn', rootText: 'D:/库' })
  assert.deepEqual(knowledgeConnectionState({ configured: false }), { label: '未连接', tone: 'warn', rootText: '未连接' })
  assert.deepEqual(knowledgeConnectionState({ configured: true, root: '' }), { label: '未连接', tone: 'warn', rootText: '未连接' })
  assert.deepEqual(knowledgeConnectionState(null), { label: '未连接', tone: 'warn', rootText: '未连接' })

  assert.equal(knowledgePermissionState(null).key, 'unknown')
  assert.equal(knowledgePermissionState({ missingRoot: true }).key, 'offline')
  assert.equal(knowledgePermissionState({ readOnly: true }).key, 'readonly')
  const locked = knowledgePermissionState({ lockConflict: { pid: 4321 } })
  assert.equal(locked.key, 'locked')
  assert.match(locked.label, /PID 4321/)
  assert.equal(knowledgePermissionState({ readOnly: false }).key, 'readwrite')

  assert.equal(knowledgeRootSourceLabel(undefined), '未记录')
  assert.equal(knowledgeRootSourceLabel('settings'), '面板设置（settings）')
  assert.equal(knowledgeRootSourceLabel('config'), '工作台配置（config）')
  assert.equal(knowledgeRootSourceLabel('workbench'), '工作台默认（workbench）')
  assert.equal(knowledgeRootSourceLabel('env:NO996_KNOWLEDGE_DATA_ROOT'), '环境变量（env:NO996_KNOWLEDGE_DATA_ROOT）')
  assert.equal(knowledgeRootSourceLabel('custom'), 'custom')
})

test('source + built client: mode switch, settings page, gear and compact home', async () => {
  const [indexOnly, modeSrc, css, builtRaw, settingsSrc, panelChromeSrc, editorHookSrc] = await Promise.all([
    read('src/client/index.tsx'),
    read('src/client/ui-mode-model.ts'),
    read('src/client/styles.css'),
    read('lib/client.js'),
    read('src/client/knowledge/settings-view.tsx'),
    read('src/client/knowledge/panel-chrome.tsx'),
    read('src/client/knowledge/use-knowledge-editor.ts'),
  ])
  const indexSrc = (await Promise.all((await knowledgeClientSources()).map(read))).join('\n')
  const built = decodeEscapes(builtRaw)
  const blockBetween = (source, startMarker, endMarker) => {
    const start = source.indexOf(startMarker)
    const end = source.indexOf(endMarker, start + startMarker.length)
    assert.ok(start >= 0 && end > start, `source block present: ${startMarker}`)
    return source.slice(start, end)
  }

  // Shared mode layer + root preference attributes.
  assert.ok(indexSrc.includes("shared/workbench-ui/client/ui-mode"), 'imports shared ui-mode helpers')
  assert.ok(indexSrc.includes("useUiMode(uiModeStorageKey('knowledge'))"), 'uses the per-plugin knowledge storage key')
  assert.ok(indexSrc.includes("'data-nkb-ui-mode': uiMode"), 'root exposes data-nkb-ui-mode')
  assert.ok(indexSrc.includes("'data-nkb-settings-open': settingsOpen ? 'true' : 'false'"), 'root exposes settings open state')
  assert.ok(indexSrc.includes('const [settingsOpen, setSettingsOpen] = useState(false)'), 'independent settingsOpen state')

  // The header status menu opens the settings page, not the reconfigure wizard.
  const gearStart = panelChromeSrc.indexOf("label: '知识库设置'")
  assert.ok(gearStart > 0, 'status menu uses the settings label')
  const gearBlock = panelChromeSrc.slice(gearStart, gearStart + 500)
  assert.ok(gearBlock.includes('onSelect: () => openSettings()'), 'menu item opens settings')
  assert.ok(gearBlock.includes("'data-nkb-open-settings': ''"), 'settings hook kept on the menu item')
  assert.equal(gearBlock.includes('data-nkb-reconfigure'), false, 'menu entry is not the reconfigure trigger')
  assert.equal(gearBlock.includes('setReconfiguring'), false, 'menu entry does not enter reconfigure directly')
  assert.ok(indexSrc.includes("'data-nkb-status-menu': ''"), 'header status is a menu trigger')
  const openSettingsBlock = blockBetween(indexOnly, 'const openSettings = () => {', 'const closeSettings = () => {')
  assert.ok(openSettingsBlock.includes('setSettingsOpen(true)'))
  assert.equal(openSettingsBlock.includes('setReconfiguring'), false)

  // Settings page chrome: same title, back instead of tabs, hidden header actions.
  assert.ok(panelChromeSrc.includes("back={showSettings ? { label: '返回知识库', onClick: onBack, data: { 'data-nkb-settings-back': '' } } : undefined}"), 'settings header shows back')
  assert.ok(indexOnly.includes('onBack={closeSettings}'), 'settings header back restores focus via closeSettings')
  assert.match(indexSrc, /const showTabs =[^\n]*!settingsOpen/, 'settings hides the tab strip')
  assert.ok(indexSrc.includes('actions={showSettings ? undefined : headerActions}'), 'settings hides duplicate header actions')
  assert.ok(indexSrc.includes("actions={showSettings ? undefined : headerActions}"))

  // Settings body: mode switch first, truthful connection/user info, developer audit facts.
  const settingsBlock = settingsSrc
  assert.ok(settingsBlock.includes('<UiModeSwitch'), 'settings page always renders UiModeSwitch')
  assert.ok(settingsBlock.includes('mode={uiMode}') && settingsBlock.includes('onChange={setUiMode}') && settingsBlock.includes('pluginLabel="知识库"'), 'mode switch is wired to the knowledge preference')
  assert.ok(settingsBlock.includes('知识库设置'), 'user-facing settings title')
  assert.ok(settingsBlock.includes('data-nkb-settings-root=""'), 'shows current root or unconnected text')
  assert.ok(settingsBlock.includes('data-nkb-settings-status={connection.tone}'), 'shows connection state')
  assert.ok(settingsBlock.includes('data-nkb-reconfigure=""'), 'settings keeps the reconfigure trigger')
  assert.ok(settingsBlock.includes('data-nkb-settings-open-library=""'), 'settings offers open library')
  assert.ok(settingsBlock.includes('data-nkb-settings-return=""'), 'user settings offers return')
  const devSettingsStart = settingsBlock.indexOf("uiMode === 'developer' ? (")
  assert.ok(devSettingsStart > 0, 'developer-only settings section is gated')
  const devSettings = settingsBlock.slice(devSettingsStart)
  for (const hook of [
    'data-nkb-settings-section="developer"',
    'data-nkb-settings-sync=""',
    'data-nkb-settings-viewer=""',
    'data-nkb-settings-watcher=""',
    'data-nkb-settings-last-scan=""',
    'data-nkb-settings-last-change=""',
    'data-nkb-settings-revision=""',
    'data-nkb-settings-library=""',
    'data-nkb-settings-root-source={rootSourceRaw',
    'data-nkb-settings-permission={permission.key}',
    'data-nkb-sync=""',
    '立即同步',
  ]) {
    assert.ok(devSettings.includes(hook), `developer settings contains ${hook}`)
  }
  const userSettings = settingsBlock.slice(0, devSettingsStart)
  for (const technical of ['data-nkb-settings-last-scan', 'data-nkb-settings-revision', 'data-nkb-settings-root-source', 'data-nkb-settings-permission', '立即同步']) {
    assert.equal(userSettings.includes(technical), false, `user settings hides technical detail: ${technical}`)
  }

  // Existing reconfigure/onboarding flow stays intact, with unsaved-doc confirmation.
  assert.ok(indexSrc.includes('mode="reconfigure"') && indexSrc.includes('onDone={handleSetupDone}'), 'existing SetupView flow preserved')
  assert.ok(indexSrc.includes('<KnowledgeOnboarding'), 'onboarding flow preserved')
  const reconfigureBlock = blockBetween(indexOnly, 'const startReconfigureFromSettings = () => {', 'const closeSetupLanding = () => {')
  assert.ok(reconfigureBlock.includes("window.confirm('当前文档有未保存更改，重新配置知识库位置将离开当前文档。继续吗？')"), 'unsaved document confirmation preserved')
  assert.ok(reconfigureBlock.includes('setReconfiguring(true)') && reconfigureBlock.includes('setSettingsOpen(false)'))

  // Escape closes settings back to the previous tab before editor/tab handling.
  const keydownBlock = blockBetween(indexOnly, 'const handleRootKeyDown = (event: any) => {', 'useEffect(() => {\n    if (!showSetup) return')
  const escapeSettings = keydownBlock.indexOf('if (settingsOpen) {')
  assert.ok(escapeSettings > 0, 'Escape handles open settings')
  assert.ok(keydownBlock.slice(escapeSettings, escapeSettings + 220).includes('closeSettings()'))
  assert.ok(keydownBlock.indexOf('if (showSetup) {') < escapeSettings, 'setup keeps Escape priority')
  assert.ok(escapeSettings < keydownBlock.indexOf('if (editorRef.current) {'), 'settings Escape precedes editor Escape')
  const escapeDetail = keydownBlock.indexOf('if (selectedProjectId && !showNewProject) {')
  assert.ok(escapeDetail > keydownBlock.indexOf('if (editorRef.current) {'), 'project detail Escape follows editor Escape')
  assert.ok(keydownBlock.slice(escapeDetail, escapeDetail + 220).includes('closeProjectDetail()'), 'Escape returns from the project detail')
  const closeSettingsBlock = blockBetween(indexOnly, 'const closeSettings = () => {', 'const openProjectFromHome =')
  assert.ok(closeSettingsBlock.includes("querySelector('[data-nkb-open-settings]')"), 'closing settings restores focus to the gear')

  // Navigation closes settings.
  for (const [name, source, startMarker, endMarker] of [
    ['openDoc', editorHookSrc, 'const openDoc = useCallback(async (rel: string) => {', 'const reloadDoc = useCallback(async () => {'],
    ['switchTab', editorHookSrc, 'const switchTab = useCallback((next: Tab): boolean => {', '  return { openDoc'],
    ['openEntry', indexOnly, 'const openEntry = (key: KnowledgeCategory) => {', 'const openAddMaterial = () => {'],
  ]) {
    const block = blockBetween(source, startMarker, endMarker)
    assert.ok(block.includes('setSettingsOpen(false)'), `${name} closes settings`)
  }

  // Header: mode-aware status in both modes, technical sync only in developer.
  const headerBlock = blockBetween(panelChromeSrc, 'const headerActions =', '\n    <PageHeader')
  assert.ok(panelChromeSrc.includes('knowledgeHeaderStatus(meta || {}, uiMode)'), 'header status uses mode helper')
  assert.ok(headerBlock.includes('{headerStatusLabel}'), 'header renders mode-aware status label')
  assert.ok(panelChromeSrc.includes("readOnly ? '只读' : headerStatus.label"), 'read-only libraries read as 只读 in the header')
  assert.ok(headerBlock.includes('data-nkb-watcher={headerStatus.watcher}'), 'header keeps data-nkb-watcher')
  assert.ok(headerBlock.includes("'data-nkb-action': 'add-material'"), 'add material stays reachable from the header menu')
  assert.ok(headerBlock.includes("'data-nkb-open-settings': ''"), 'settings stays reachable from the header menu')
  assert.ok(headerBlock.includes("'data-nkb-project-new-menu': ''"), 'new project reachable from the header menu')
  const devSyncGate = headerBlock.indexOf("uiMode === 'developer' ? (")
  assert.ok(devSyncGate > 0 && devSyncGate < headerBlock.indexOf('data-nkb-sync=""'), 'sync button only rendered in developer mode')
  assert.equal(headerBlock.includes('const watcherLabel'), false)

  // Home: technical panels are developer-only; the project area is the same
  // top-5 whole-row list in both modes (detail keeps owner/next/drafts).
  assert.ok(indexSrc.includes('knowledgeHomeView(uiMode)'), 'home visibility uses mode helper')
  assert.ok(indexSrc.includes('{homeView.showGuideNote ? ('), '总控台说明 is gated')
  assert.ok(indexSrc.includes('{homeView.showBoards ? ('), '11 大知识板块 is gated')
  const homeProjectsStart = indexSrc.indexOf('data-nkb-home-project-list')
  const homeProjectsEnd = indexSrc.indexOf('{homeView.showBoards ? (', homeProjectsStart)
  assert.ok(homeProjectsStart > 0 && homeProjectsEnd > homeProjectsStart, 'home project list present')
  const homeBlock = indexSrc.slice(homeProjectsStart, homeProjectsEnd)
  assert.ok(homeBlock.includes('topProjects(projects, starredProjects, 5)'), 'home shows the starred-first top 5')
  assert.ok(homeBlock.includes('data-nkb-project-card={p.id}'), 'home row keeps project hook')
  assert.ok(homeBlock.includes('data-nkb-home-open-project={p.id}'), 'whole home row opens the project detail')
  assert.ok(homeBlock.includes('deliveryLabelOf(p)'), 'home row shows the real delivery label')
  assert.ok(homeBlock.includes('nkb-home-project-head'), 'home rows carry the 项目/当前目标/最新交付 header')
  for (const hidden of ['data-nkb-field="owner"', 'data-nkb-field="next"', 'data-nkb-drafts', 'data-nkb-draft']) {
    assert.equal(homeBlock.includes(hidden), false, `home row hides ${hidden}`)
  }
  const detailStart = indexSrc.indexOf('data-nkb-project-detail')
  assert.ok(detailStart > 0, 'project detail present')
  const detailBlock = indexSrc.slice(detailStart, detailStart + 8000)
  for (const full of ['data-nkb-edit-project-doc={p.id}', 'data-nkb-set-delivery={p.id}', 'data-nkb-drafts={p.id}']) {
    assert.ok(detailBlock.includes(full), `project detail keeps management path ${full}`)
  }

  // Tabs reuse the shared defs; page uses shared controls and theme tokens only.
  assert.ok(indexOnly.includes('...KNOWLEDGE_TAB_DEFS'), 'tab defs come from the mode helper')
  assert.equal(indexOnly.includes("id: 'projects', label: '项目'"), false, 'old 项目 label removed')
  assert.equal(indexSrc.match(/<(select|option|input|textarea|button)(?=[\s>/])/g), null, 'no native form controls in index.tsx')
  assert.equal(/#[0-9a-fA-F]{3,8}\b/.test(`${indexSrc}\n${modeSrc}\n${css}`), false, 'no hardcoded hex colors')
  assert.equal(/\b(?:rgba?|hsla?)\(/.test(`${indexSrc}\n${css}`), false, 'no hardcoded rgb/hsl colors')
  assert.ok(css.includes('.nkb-settings') && css.includes('.nkb-home-project-row'), 'settings and compact card CSS present')
  assert.ok(css.includes('var(--nkb-') && css.includes('var(--wb-'), 'new CSS uses existing tokens')

  // Built client carries the mode contract and labels.
  for (const marker of [
    'data-nkb-ui-mode',
    'data-nkb-settings-open',
    'data-nkb-open-settings',
    'data-nkb-settings',
    'data-nkb-settings-root',
    'data-nkb-settings-status',
    'data-nkb-settings-last-scan',
    'data-nkb-settings-last-change',
    'data-nkb-settings-revision',
    'data-nkb-settings-root-source',
    'data-nkb-settings-permission',
    'data-nkb-reconfigure',
    'data-nkb-sync',
    'data-nkb-home-project-list',
    'data-nkb-home-open-project',
    'data-nkb-home-guide',
    'data-nkb-home-boards',
    'useUiMode',
    'UiModeSwitch',
    'wb-mode-card',
  ]) {
    assert.ok(built.includes(marker), `built client carries ${marker}`)
  }
  for (const text of [
    '总控台',
    '资料库',
    '业务项目',
    '技能库',
    '最近更新',
    '用户模式',
    '开发者模式',
    '知识库设置',
    '更换知识库位置',
    '已同步',
    '同步已暂停',
    '暂时离线',
    '立即同步',
    '数据根与同步',
  ]) {
    assert.ok(built.includes(text), `built client carries label: ${text}`)
  }
})
