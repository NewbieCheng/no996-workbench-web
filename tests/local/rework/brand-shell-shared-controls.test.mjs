/**
 * Pure Node guard for the brand shell/sidebar/settings/chat control migration.
 * Every interactive control in these owned surfaces is a shared
 * `shared/workbench-ui/client/ui.tsx` primitive; no native form tags or
 * design-kit/restored wrappers remain.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const read = (relative) => readFileSync(resolve(repoRoot, relative), 'utf8')

const MIGRATED_SURFACES = [
  'plugins/workbench-brand/src/client/index.tsx',
  'plugins/workbench-brand/src/client/views.tsx',
  'plugins/workbench-brand/src/client/sidebar/AgentsPanel.tsx',
  'plugins/workbench-brand/src/client/sidebar/ProjectsPanel.tsx',
  'plugins/workbench-brand/src/client/sidebar/ToolsPanel.tsx',
  'plugins/workbench-brand/src/client/sidebar/AboutFooterAction.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/AboutDialog.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/AgentsCards.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/ProjectsCards.tsx',
  'plugins/workbench-brand/src/client/sidebar/panels/ToolsCards.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/GroupPicker.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/NavEditorAddSection.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/NavEditorEntriesSection.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/NavEditorFooter.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/NavEditorGroupsSection.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/NavEditorHeader.tsx',
  'plugins/workbench-brand/src/client/sidebar/nav-editor/NavEditorStatus.tsx',
  'plugins/workbench-brand/src/client/providers/ProvidersSection.tsx',
  'plugins/workbench-brand/src/client/providers/panels/ExtensionsChrome.tsx',
  'plugins/workbench-brand/src/client/providers/panels/ExtensionsRows.tsx',
  'plugins/workbench-brand/src/client/shell/UiModeControl.tsx',
  'plugins/workbench-brand/src/client/chat/NativeChatDock.tsx',
  'plugins/workbench-brand/src/client/chat/SessionMetaBar.tsx',
  'plugins/workbench-brand/src/client/chat/OfficialSessionPanelBridge.tsx',
]

const SHARED_UI_IMPORT = "shared/workbench-ui/client/ui.tsx"

test('brand shell surfaces have no native form controls or legacy wrappers', () => {
  for (const relative of MIGRATED_SURFACES) {
    const source = read(relative)
    assert.equal(
      /<(?:button|input|textarea|select|option)\b/.test(source),
      false,
      `${relative} keeps no native form controls`,
    )
    assert.equal(
      /\bKitButton\b|Restored[A-Za-z]*(?:Button|Select|Input|TextArea)\b|design-kit\/Button/.test(source),
      false,
      `${relative} imports no legacy wrappers`,
    )
  }
})

test('migrated surfaces import shared primitives and keep their behavior hooks', () => {
  for (const relative of MIGRATED_SURFACES) {
    if (relative.endsWith('/index.tsx') || relative.endsWith('/views.tsx')) continue
    assert.ok(read(relative).includes(SHARED_UI_IMPORT), `${relative} imports shared workbench-ui`)
  }
  const agents = read(MIGRATED_SURFACES.find((path) => path.endsWith('/AgentsPanel.tsx')))
  assert.ok(agents.includes('data-no996-side-refresh="agents"'))
  assert.ok(agents.includes('data-no996-side-session-select'))
  assert.ok(agents.includes('variant="field"'), 'root-session select uses the shared field Select')

  const entries = read(MIGRATED_SURFACES.find((path) => path.endsWith('/NavEditorEntriesSection.tsx')))
  for (const hook of ['data-no996-nav-item=', 'data-no996-nav-drag=', 'data-no996-nav-entry-group=', 'aria-checked={!hidden}']) {
    assert.ok(entries.includes(hook), `NavEditor entries keep ${hook}`)
  }
  const footer = read(MIGRATED_SURFACES.find((path) => path.endsWith('/NavEditorFooter.tsx')))
  for (const hook of ['data-no996-nav-action="reset"', 'data-no996-nav-action="cancel"', 'data-no996-nav-action="done"']) {
    assert.ok(footer.includes(hook), `NavEditor footer keeps ${hook}`)
  }
  const chat = read(MIGRATED_SURFACES.find((path) => path.endsWith('/NativeChatDock.tsx')))
  assert.ok(chat.includes('data-no996-chat-action="toggle-presentation"'))
  assert.ok(chat.includes('data-no996-chat-action="restore-main"'))
  assert.ok(chat.includes('data-no996-chat-action="close"'))
})

test('brand entry acquires the shared stylesheet before its own theme overrides', () => {
  const indexSource = read('plugins/workbench-brand/src/client/index.tsx')
  assert.ok(indexSource.includes('acquireSharedStyle()'), 'shared stylesheet is reference-counted')
  assert.ok(
    indexSource.indexOf('acquireSharedStyle()') < indexSource.indexOf('style.textContent'),
    'shared styles load before brand rules so legacy class adaptations win ties',
  )
  assert.equal(/design-kit\/button\.css|design-kit\/Button|KitButton/.test(indexSource), false)
})
